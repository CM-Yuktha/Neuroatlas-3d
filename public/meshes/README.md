# Real brain meshes

**26 real meshes are installed** (generated from the FreeSurfer fsaverage
average subject — see `LICENSES.md`). `manifest.json` lists every structure id
that has a `<id>.glb` in this folder; the loader
(`src/loaders/meshLoader.tsx`) renders the GLB instead of the procedural
placeholder for those structures, and falls back to the placeholder if a file
is missing or corrupt.

| Group | Structures |
| --- | --- |
| Lobes | frontal, parietal, temporal, occipital, insula |
| Gyri | precentral, postcentral, superior-temporal, broca-area, wernicke-area, angular |
| Brodmann areas | ba4, ba312, ba17, ba44 |
| Deep | thalamus, caudate, putamen, globus-pallidus, hippocampus, amygdala |
| Brainstem & cerebellum | brainstem, cerebellum |
| Ventricles | lateral, third, fourth |

Structures **not** in the manifest (tracts, vessels, cranial nerves,
hypothalamus, corpus callosum, ba22) still use their procedural placeholders.

## Regenerating

```bash
python tools/build_meshes.py
```

Requires the fsaverage subject in `tools/_data/fsaverage/` (see the script
header for the download URL) and Python packages `nibabel`, `mne`, `numpy`,
`trimesh`, `scikit-image`, `scipy`.

## Adding or replacing a mesh

1. Export the structure as **GLB** (binary glTF 2.0), e.g. `hippocampus.glb`.
2. Put the file in this folder, named exactly `<structure-id>.glb`
   (ids come from `src/data/structures.json`).
3. Add the id to `manifest.json`:

   ```json
   { "structures": ["hippocampus"] }
   ```

4. Reload — the loader renders your GLB with the structure's colour, opacity,
   hover highlight and clipping-plane support.

## Coordinate convention (important)

Real meshes must match the app's world axes so they line up with the
placeholder layout:

- `+X` = anatomical **right**
- `+Y` = **superior** (up)
- `+Z` = **anterior** (front of the brain)
- Units ≈ millimetres; the whole brain spans roughly 134 units
  anterior–posterior, centred near the origin.

You can convert meshes in Blender: `Object → Apply Rotation`, then export GLB
with `+Y up` and manually swap axes if your source uses LPI/RAS conventions.

## Good free sources

| Source | License | Notes |
| --- | --- | --- |
| FreeSurfer fsaverage (installed) | FreeSurfer — free for research/educational use | Surfaces + parcellations + aseg |
| BodyParts3D / Anatomography (CNS parts) | CC BY-SA 2.1 JP | OBJ per structure |
| Harvard-Oxford / Juelich probabilistic atlases (FSL) | Free for non-commercial; see FSL licence | Threshold + `mri_tessellate` → STL → GLB |
| Allen Human Brain Atlas meshes | Allen Institute terms | Check per-file terms |

Record every file you add in the top-level `LICENSES.md`.
