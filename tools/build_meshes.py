"""
Build per-structure GLB meshes for NeuroAtlas 3D from the FreeSurfer fsaverage
average subject.

Sources (all inside tools/_data/fsaverage):
  surf/lh.pial, surf/rh.pial       cortical surfaces (Desikan-Killiany gyri
                                   via label/?h.aparc.annot, Destrieux via
                                   ?h.aparc.a2009s.annot, Brodmann exvivo
                                   labels via label/?h.BA*.label, V1)
  mri/aseg.mgz                     subcortical segmentation (voxel labels,
                                   identified empirically - see ASEG below)

Coordinate conventions:
  fsaverage: x = right, y = anterior, z = superior  (RAS, mm)
  app:       X = right, Y = superior, Z = anterior  (mm-ish, centred at 0)

  transform: (x, y, z) -> (x, z, y)  - swapping y/z is a reflection, so face
  winding is reversed to keep outward normals. All meshes share ONE centre and
  scale so they stay mutually aligned.

Usage:  python tools/build_meshes.py
Output: public/meshes/<id>.glb  +  public/meshes/manifest.json
"""

import json
import os

import mne
import nibabel as nib
import numpy as np
import trimesh
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes

mne.set_log_level("ERROR")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FS = os.path.join(ROOT, "tools", "_data", "fsaverage")
OUT = os.path.join(ROOT, "public", "meshes")

# --------------------------------------------------------------------------- #
# Global centre + scale, computed once from the aseg brain bounding box so
# every mesh (surface and volume) lands in the same app-space frame.
# --------------------------------------------------------------------------- #
aseg_img = nib.load(os.path.join(FS, "mri", "aseg.mgz"))
aseg = np.asanyarray(aseg_img.dataobj).astype(np.int32)
# Use tkrRAS (vox2ras_tkr) so volume coords match the surface files' coords.
VOX2RAS = aseg_img.header.get_vox2ras_tkr()

nz = np.argwhere(aseg > 0)
mm = nib.affines.apply_affine(VOX2RAS, nz)
bb_min, bb_max = mm.min(0), mm.max(0)
CENTER_FS = (bb_min + bb_max) / 2.0            # RAS mm, centre of the brain
AP_EXTENT = bb_max[1] - bb_min[1]              # anterior-posterior extent
SCALE = 134.0 / AP_EXTENT                      # target AP span ~ 134 units

print(f"brain bbox mm  x[{bb_min[0]:.0f},{bb_max[0]:.0f}] "
      f"y[{bb_min[1]:.0f},{bb_max[1]:.0f}] z[{bb_min[2]:.0f},{bb_max[2]:.0f}]")
print(f"scale = {SCALE:.3f}  centre = {np.round(CENTER_FS, 1)}")


def to_app(v: np.ndarray) -> np.ndarray:
    """FS RAS (n,3) -> app coords: X=right, Y=superior, Z=anterior."""
    out = v[:, [0, 2, 1]]                      # (x, y, z) -> (x, z, y)
    return SCALE * (out - CENTER_FS[[0, 2, 1]])


def finalize(verts: np.ndarray, faces: np.ndarray):
    """Apply the app transform, fix winding, return cleaned trimesh."""
    v = to_app(verts.astype(np.float64))
    f = faces[:, [0, 2, 1]].astype(np.int64)   # reflection -> reverse winding
    m = trimesh.Trimesh(vertices=v, faces=f, process=True)
    m.remove_unreferenced_vertices()
    _ = m.vertex_normals  # force normal computation for GLB export
    return m


def save_glb(sid: str, mesh: trimesh.Trimesh) -> int:
    path = os.path.join(OUT, f"{sid}.glb")
    with open(path, "wb") as fh:
        fh.write(trimesh.exchange.gltf.export_glb(mesh))
    return os.path.getsize(path)


# --------------------------------------------------------------------------- #
# Cortical surfaces + parcellations
# --------------------------------------------------------------------------- #
surfs = {}
for hemi in ("lh", "rh"):
    verts, faces = nib.freesurfer.read_geometry(os.path.join(FS, "surf", f"{hemi}.pial"))
    surfs[hemi] = (np.asarray(verts, dtype=np.float64), np.asarray(faces, dtype=np.int64))
    print(f"loaded {hemi}.pial: {verts.shape[0]} verts / {faces.shape[0]} faces")


def region_vertices(names: list[str], parc: str = "aparc") -> dict[str, np.ndarray]:
    """Map region name -> vertex indices per hemisphere."""
    labels = mne.read_labels_from_annot("fsaverage", parc=parc,
                                        subjects_dir=os.path.dirname(FS))
    out = {}
    for hemi in ("lh", "rh"):
        keep = np.zeros(surfs[hemi][0].shape[0], dtype=bool)
        for name in names:
            for lab in labels:
                base = lab.name.rsplit("-", 1)[0]
                if base == name and lab.name.endswith(hemi) and lab.name != f"unknown-{hemi}":
                    keep[lab.vertices] = True
        out[hemi] = keep
    return out


def label_vertices(files: list[str]) -> dict[str, np.ndarray]:
    """Map hemisphere -> bool mask from FreeSurfer .label files."""
    out = {}
    for hemi in ("lh", "rh"):
        keep = np.zeros(surfs[hemi][0].shape[0], dtype=bool)
        for fname in files:
            path = os.path.join(FS, "label", f"{hemi}.{fname}.label")
            if not os.path.exists(path):
                print(f"  ! missing {path}")
                continue
            lab = mne.read_label(path)
            keep[lab.vertices] = True
        out[hemi] = keep
    return out


def surface_mesh(sid: str, masks: dict[str, np.ndarray]) -> int | None:
    """Extract sub-meshes (faces fully inside the mask) and merge hemispheres."""
    all_v, all_f, offset = [], [], 0
    for hemi in ("lh", "rh"):
        v, f = surfs[hemi]
        keep = masks[hemi]
        if not keep.any():
            print(f"  ! {sid}: no vertices for {hemi}")
            continue
        fm = keep[f].all(axis=1)
        faces = f[fm]
        if faces.size == 0:
            continue
        used = np.unique(faces)
        remap = -np.ones(len(v), dtype=np.int64)
        remap[used] = np.arange(len(used))
        all_v.append(v[used])
        all_f.append(remap[faces] + offset)
        offset += len(used)
    if not all_v:
        print(f"  ! {sid}: empty")
        return None
    verts = np.vstack(all_v)
    faces = np.vstack(all_f)
    size = save_glb(sid, finalize(verts, faces))
    print(f"  {sid}: {len(verts)} verts, {len(faces)} faces, {size/1e6:.1f} MB")
    return size


# --- gyri / lobes from Desikan-Killiany ----------------------------------- #
DK = {
    "frontal-lobe": ["superiorfrontal", "rostralmiddlefrontal", "caudalmiddlefrontal",
                     "parsopercularis", "parstriangularis", "parsorbitalis",
                     "lateralorbitofrontal", "medialorbitofrontal", "frontalpole",
                     "precentral", "paracentral"],
    "parietal-lobe": ["superiorparietal", "inferiorparietal", "precuneus",
                      "supramarginal", "postcentral"],
    "temporal-lobe": ["superiortemporal", "middletemporal", "inferiortemporal",
                      "fusiform", "bankssts", "transversetemporal", "temporalpole",
                      "entorhinal", "parahippocampal"],
    "occipital-lobe": ["lateraloccipital", "cuneus", "lingual", "pericalcarine"],
    "insula": ["insula"],
    "precentral-gyrus": ["precentral"],
    "postcentral-gyrus": ["postcentral"],
    "superior-temporal-gyrus": ["superiortemporal"],
    "broca-area": ["parsopercularis", "parstriangularis"],
    "wernicke-area": ["superiortemporal", "bankssts"],
}

print("\n-- cortical regions (aparc) --")
manifest = []
for sid, names in DK.items():
    masks = region_vertices(names)
    n = surface_mesh(sid, masks)
    if n:
        manifest.append(sid)

# --- angular gyrus from the Destrieux (a2009s) parcellation ---------------- #
print("\n-- cortical regions (aparc.a2009s) --")
masks = region_vertices(["G_pariet_inf-Angular"], parc="aparc.a2009s")
if surface_mesh("angular-gyrus", masks):
    manifest.append("angular-gyrus")

# --- Brodmann areas from exvivo labels ------------------------------------ #
print("\n-- Brodmann areas --")
BA = {
    "ba4": ["BA4a", "BA4p"],
    "ba312": ["BA1", "BA2", "BA3a", "BA3b"],
    "ba17": ["V1"],
    "ba44": ["BA44"],
}
for sid, files in BA.items():
    masks = label_vertices(files)
    if surface_mesh(sid, masks):
        manifest.append(sid)

# --------------------------------------------------------------------------- #
# Subcortical structures from aseg.mgz (labels identified empirically by
# centroid position - this fsaverage's numbering is not the standard LUT).
# --------------------------------------------------------------------------- #
print("\n-- subcortical (aseg) --")
ASEG = {
    "thalamus": [10, 49],
    "caudate": [11, 50],
    "putamen": [12, 51],
    "globus-pallidus": [13, 52],
    "hippocampus": [17, 53],
    "amygdala": [18, 54],
    "brainstem": [16, 28, 60],        # incl. ventral diencephalon (midbrain)
    "cerebellum": [7, 8, 46, 47],     # cortex + white matter, both sides
    "lateral-ventricle": [4, 43, 5, 44],
    "third-ventricle": [24],
    "fourth-ventricle": [15],
}


def volume_mesh(sid: str, labels: list[int], smooth: float = 1.0) -> int | None:
    mask = np.isin(aseg, labels).astype(np.float32)
    if mask.sum() == 0:
        print(f"  ! {sid}: no voxels")
        return None
    if smooth > 0:
        mask = gaussian_filter(mask, sigma=smooth)
    verts, faces, _, _ = marching_cubes(mask, level=0.5)
    verts_mm = nib.affines.apply_affine(VOX2RAS, verts)
    size = save_glb(sid, finalize(verts_mm, faces))
    print(f"  {sid}: {len(verts)} verts, {len(faces)} faces, {size/1e6:.1f} MB")
    return size


for sid, labels in ASEG.items():
    if volume_mesh(sid, labels):
        manifest.append(sid)

# --------------------------------------------------------------------------- #
manifest.sort()
with open(os.path.join(OUT, "manifest.json"), "w") as fh:
    json.dump({"structures": manifest}, fh, indent=2)

total = sum(os.path.getsize(os.path.join(OUT, f"{s}.glb")) for s in manifest)
print(f"\n{len(manifest)} meshes written ({total/1e6:.1f} MB total):")
print("  " + ", ".join(manifest))
