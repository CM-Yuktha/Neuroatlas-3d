"""Build a lightweight scalp-map backdrop from installed fsaverage GLBs.

Only for illustration. Original, full-resolution meshes are unchanged.
Dependencies: numpy, open3d, trimesh. Attribution: see LICENSES.md.
"""
from pathlib import Path

import numpy as np
import open3d as o3d
import trimesh


root = Path(__file__).resolve().parents[1] / "public" / "meshes"
scene = trimesh.Scene()
for key, ids, target in [
    ("cortex", ["frontal-lobe", "temporal-lobe", "occipital-lobe", "parietal-lobe", "insula"], 90000),
    ("posterior", ["brainstem", "cerebellum"], 15000),
]:
    combined = trimesh.util.concatenate([trimesh.load(root / f"{id}.glb", force="mesh") for id in ids])
    combined.merge_vertices(merge_norm=True)
    m = o3d.geometry.TriangleMesh(
        o3d.utility.Vector3dVector(np.asarray(combined.vertices)),
        o3d.utility.Vector3iVector(np.asarray(combined.faces, dtype=np.int32)),
    ).simplify_quadric_decimation(target)
    m.compute_vertex_normals()
    mesh = trimesh.Trimesh(np.asarray(m.vertices), np.asarray(m.triangles),
                           vertex_normals=np.asarray(m.vertex_normals), process=False)
    scene.add_geometry(mesh, node_name=key, geom_name=key)
scene.export(root / "eeg-template.glb")
