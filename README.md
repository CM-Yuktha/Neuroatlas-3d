# NeuroAtlas 3D · EEG Tutor and Muse Lab

Explore how a change at one scalp electrode affects several EEG traces.
Practice interpretation with simulated cases, then review the effects of
movement and technical interference in a four-channel Muse recording.
The Anatomy workspace retains the original 52-structure explorer, inspired
by [ashemag/human-atlas](https://github.com/ashemag/human-atlas).

> **Education and research only.** The content and feedback policy have not
> been clinically validated. Do not use them to diagnose epilepsy, assess
> stress, locate brain activity, make treatment decisions or plan surgery.
> The EEG tutor uses simulations. The Muse Lab replays recordings offline;
> it has no live headset connection. Anatomical meshes combine average
> template surfaces and procedural placeholders.

## Quick start

On the configured Windows computer, double-click **Start NeuroAtlas.cmd**.
It starts the built app on loopback, preferring `http://127.0.0.1:53172/`,
and opens the browser. Keep its window open. Close it with Ctrl+C.
Use the same browser and port to resume saved practice.

For development, use Node.js 24 and npm. From the project directory:

```bash
npm ci
npm run dev
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Rebuild after editing the source. Serve `dist/` over HTTP; opening the HTML
directly from disk can block the analysis worker and mesh loading.

## Try the combined workflow

1. **EEG Tutor** (`#tutor`): start with the temporal chain. Select T7,
   switch between Bipolar and Referential, then move the cursor and use
   **Show math**. Select an answer and your confidence. Check the explanation.
   Each round presents eight cases from a library of 16. Wrong answers,
   confidence and prior exposure change subsequent recommendations.
2. **Explore a Muse simulation** opens a related point in the demo. At
   8 seconds inspect the two frontal channels; at 16 seconds compare the
   faster bursts behind the ears. **Next flag** and **Summary** navigate to
   examples of interference, clipping and loss of signal. Playback continues
   while a hold blanks the relative-alpha readout.
3. **Muse Lab** (`#lab`): use **Open CSV** to import a consented, de-identified
   recording. Check sensor mapping, reference and units before confirming.
   Compare Fixed and Personalized rules. The information button explains
   limits. On imported files **Model details** explains each public task
   comparison. Select **Manual review** labels and export before reloading.
4. Use **Practice a related synthetic case** to return to the tutor. The CSV
   and marks remain in this tab. The contact information button opens a
   related lobe in **Anatomy** (`#atlas`) for orientation. Scalp positions
   do not imply a source underneath the electrode.

### Files and privacy

Accepted input: one continuous raw recording, 512–1,000,000 samples, up to
48 MiB, 230–280 Hz, increasing timestamps (seconds, milliseconds or ISO
dates), and four distinct voltage columns in µV, mV or V. Comma, semicolon
and tab separators are supported. Example header:

```text
lsl_timestamp,0,1,2,3
```

The suggested mapping for `0,1,2,3` is `TP9,AF7,AF8,TP10`. Confirm it against
the actual recorder; the file does not specify units or reference. Names such
as `RAW_AF7` also work. Band summaries and camera timestamps are unsuitable.

CSV parsing, analysis and reviewer-model training run locally. A new upload,
**Clear CSV**, closing the tab or reloading discards the imported recording
and marks. The exported review contains relative times, features, labels,
scores and hold decisions. It omits the filename, absolute timestamps and
raw samples. Treat the export as potentially sensitive. Practice history
(up to 500 responses) is stored in browser local storage and can be cleared
from **Progress**. No service account or remote inference API is required.

### Experiments and tests

- [Methods, validation results, limitations and reproduction](research/implementation.md)
- [Earlier research report](research/NeuroAtlas-Research.pdf) and
  [editable research notes](research/medical-ai-ideas.md)
- `npm test`: deterministic offline tests with synthetic data.
- `python tests/browser_smoke.py http://127.0.0.1:53172`: end-to-end test
  against a running local server, with Python Playwright and installed Chrome.
  Uses isolated browser storage and generated CSV content.

## Anatomy explorer

**52 structures** cover nine categories:

- **White-matter tracts** (5): internal capsule, corticospinal tract
  (rendered as a full descending path with decussation), arcuate fasciculus,
  optic radiation (with Meyer's loop sweep), fornix.
- **Blood supply** (6): circle of Willis (closed ring), ACA, MCA (with
  perforator branch), PCA, basilar (+vertebrals), superior sagittal sinus.
- **Cranial nerves I–XII** (12): each rendered as a fibre path from its
  brainstem origin toward its target, with nuclei, course, lesion syndromes
  and surgical notes (CN V includes its three divisions).
- New **tube geometry** in the placeholder system: structures can define a
  Catmull-Rom `path` of waypoints — used by every tract, vessel and nerve, and
  available to any future entry in `structures.json`.

Layer toggles (eye icons in the tree or keys `1`–`9`) show/hide each category;
tracts, vessels and cranial-nerves layers start hidden and stay legible when
sliced with the axial/coronal/sagittal plane. **Every individual structure also
has its own eye toggle** (hover a row in the tree) — hidden parts are dimmed
with a strikethrough, selecting one brings it back, and a "show all" button
appears in the tree header whenever anything is hidden.

Keyboard shortcuts: `R` reset view · `Esc` deselect · `B` toggle sidebar ·
`I` toggle info panel · `1`–`9` toggle layers.

### Structures included

| Category | Structures |
| --- | --- |
| Lobes | frontal, parietal, temporal, occipital, insula |
| Gyri & sulci | precentral, postcentral, superior temporal, Broca's area, Wernicke's area, angular |
| Brodmann areas | BA4, BA3/1/2, BA17, BA44, BA22 |
| Deep structures | thalamus, hypothalamus, hippocampus, amygdala, caudate, putamen, globus pallidus |
| Brainstem & cerebellum | brainstem, cerebellum |
| Ventricles | lateral, third, fourth |
| White-matter tracts | internal capsule, corticospinal tract, arcuate fasciculus, optic radiation, fornix |
| Blood supply | circle of Willis, ACA, MCA, PCA, basilar, superior sagittal sinus |
| Cranial nerves | I olfactory · II optic · III oculomotor · IV trochlear · V trigeminal · VI abducens · VII facial · VIII vestibulocochlear · IX glossopharyngeal · X vagus · XI accessory · XII hypoglossal |

## Tech stack

TypeScript · React 19 · Vite 7 · Three.js (react-three-fiber + drei) · Zustand ·
Tailwind CSS · Fuse.js · Papa Parse · fft.js · scikit-learn for offline model fitting.

## Project layout

```
├── index.html
├── public/
│   └── meshes/            # drop real <structure-id>.glb files here
│       ├── README.md      # how to convert + orient real meshes
│       └── manifest.json  # list of structure ids that have a real GLB
├── src/
│   ├── eeg/                  # tutor, Muse Lab, worker, signal analysis and model
│   ├── data/
│   │   ├── structures.json   # ALL anatomy/clinical content lives here
│   │   └── TEMPLATE.md       # documented schema + writing guidelines
│   ├── loaders/
│   │   └── meshLoader.tsx    # GLB loading w/ placeholder fallback
│   ├── components/           # Viewer, Sidebar, InfoPanel, TopBar, ViewControls, Disclaimer
│   ├── store/useStore.ts     # Zustand state + category registry
│   ├── types.ts              # shared TypeScript types
│   └── App.tsx
├── tests/                 # offline numerical checks and browser smoke test
├── research/              # reports and reproducible analyses
├── LICENSES.md            # sources & licenses for meshes/content
└── README.md
```

## Data schema

One JSON entry per structure — full field-by-field documentation and a copy-paste
template live in **`src/data/TEMPLATE.md`**. Quick reference:

| Field | Purpose |
| --- | --- |
| `id` | kebab-case key; also the expected filename `<id>.glb` for real meshes |
| `name` / `synonyms` / `latin` | naming, shown in tooltip + panel header |
| `category` | `lobes`, `gyri`, `brodmann`, `deep`, `brainstem-cerebellum`, `ventricles`, `tracts`, `vessels`, `cranial-nerves` |
| `function.summary` / `function.detailed` | plain-language first, detail second |
| `location` | description + neighbour list |
| `connections` | `inputs`, `outputs`, `pathways` |
| `bloodSupply`, `innervation` | vascular/nervous supply |
| `clinical[]` | lesion/stroke syndromes — `{ title, description }` |
| `surgicalNotes` | landmarks & risks (education only) |
| `related[]` | chips that jump to other structures |
| `references[]` | textbooks cited (never quoted) |
| `keywords[]` | feeds the Phase-3 symptom search |
| `placeholder.parts[]` | procedural stand-in mesh: `sphere\|box\|capsule\|cylinder\|tube` with `position`, `size`, optional `rotation`, and `path` (waypoints) for tubes |

Coordinate convention: **+X = anatomical right, +Y = superior, +Z = anterior**,
units ≈ mm, brain centred near the origin.

## Adding a new structure

1. Add an entry to `src/data/structures.json` (copy the template from
   `src/data/TEMPLATE.md`). Give it a distinct `color` and a plausible
   `placeholder` position.
2. It appears automatically in the tree, the 3D scene (placeholder), and the
   info panel — no code changes needed.
3. Later, drop a real mesh as `public/meshes/<id>.glb` and add the id to
   `public/meshes/manifest.json`; the loader switches to your GLB and keeps the
   placeholder as a fallback if the file is broken. Record the source in
   `LICENSES.md`.

## Roadmap

- ✅ **Phase 1** — viewer + 10 structures, info panel, opacity/explode/reset
- ✅ **Phase 2** — layer system with per-layer toggles (gyri, Brodmann areas,
  deep structures, ventricles), slice/clipping plane (axial/coronal/sagittal)
- ✅ **Search and EEG practice** — anatomy search, adaptive synthetic cases,
  progress, sensor maps and local artifact-aware replay
- ✅ **Phase 4** — white-matter tracts, Circle of Willis & vascular territories,
  cranial nerves I–XII with nuclei — 52 structures total
- ✅ **Real meshes** — 26 structures upgraded from the FreeSurfer fsaverage
  atlas (cortical lobes, gyri, Brodmann areas, deep nuclei, brainstem,
  cerebellum, ventricles) via `tools/build_meshes.py`; the rest keep
  procedural placeholders (see `public/meshes/README.md`)

Note: tracts, vessels, cranial nerves, hypothalamus and corpus callosum still
use procedural placeholder geometry — the GLB loader upgrades any structure
individually as real data becomes available.

## Content policy

All descriptive text is **original writing** created for this project. Standard
textbooks (Kandel *Principles of Neural Science*, Snell *Clinical Neuroanatomy*,
Duus *Topical Diagnosis in Neurology*, Rhoton *Cranial Anatomy and Surgical
Approaches*, Purves *Neuroscience*) are cited as study references only — no
passages are reproduced. Mesh sources and their licenses are tracked in
[`LICENSES.md`](LICENSES.md).

## License

Code: MIT (see `LICENSE`). 3D assets: per-source licenses documented in
`LICENSES.md`.
