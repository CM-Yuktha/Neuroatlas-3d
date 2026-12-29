<p align="center">
  <img src="./assets/banner.svg" alt="NeuroAtlas 3D — Interactive 3D Brain Atlas, Adaptive EEG Tutor & Local Muse Lab" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_19-0b1120?style=flat-square&logo=react&logoColor=38bdf8" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-0b1120?style=flat-square&logo=typescript&logoColor=38bdf8" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js_%2B_R3F-0b1120?style=flat-square&logo=threedotjs&logoColor=f8fafc" alt="Three.js + React Three Fiber" />
  <img src="https://img.shields.io/badge/Vite-0b1120?style=flat-square&logo=vite&logoColor=a78bfa" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-0b1120?style=flat-square&logo=tailwindcss&logoColor=2dd4bf" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Python_%2B_MNE-0b1120?style=flat-square&logo=python&logoColor=38bdf8" alt="Python + MNE-Python" />
  <img src="https://img.shields.io/badge/scikit--learn-0b1120?style=flat-square&logo=scikitlearn&logoColor=fb923c" alt="scikit-learn" />
  <img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="MIT License" />
</p>

---

**NeuroAtlas 3D** combines an interactive **52-structure 3D brain anatomy explorer** (upgraded with 26 real FreeSurfer `fsaverage` cortical & subcortical `.glb` meshes), an **adaptive EEG montage tutor**, and a **100% local, privacy-first Muse EEG Lab** powered by in-browser FFT analysis and offline `scikit-learn` / `MNE-Python` modeling.

<p align="center">
  <img src="./research/temporal-chain.png" alt="3D Cortical Brain Render with Temporal Chain Electrodes (P7, T7, F7)" width="68%" />
  <br/>
  <sub><i>Interactive 3D FreeSurfer cortical surface with temporal-chain scalp electrode overlay (P7 – T7 – F7)</i></sub>
</p>

> [!IMPORTANT]
> **Education and research only.** The content, signal-quality heuristics, and feedback policy have not been clinically validated. Do not use this app to diagnose epilepsy, assess stress, locate brain activity, make treatment decisions, or plan surgery. The EEG tutor uses synthetic simulations; Muse Lab replays recordings offline with no live headset connection.

---

## Three Integrated Workspaces

<table>
  <tr>
    <td width="33.3%" valign="top">
      <h3>1 · EEG Tutor (<code>#tutor</code>)</h3>
      <p>Explore how a potential change at one scalp electrode propagates across <b>Bipolar</b> and <b>Referential</b> montages.</p>
      <ul>
        <li>Interactive cursor with <b>Show math</b> derivation</li>
        <li>16-case synthetic curriculum (8 cases/round)</li>
        <li>Confidence-calibrated adaptive recommendations</li>
      </ul>
    </td>
    <td width="33.3%" valign="top">
      <h3>2 · Muse Lab (<code>#lab</code>)</h3>
      <p>Import consented, de-identified 4-channel Muse CSV recordings (<code>TP9, AF7, AF8, TP10</code>) completely offline.</p>
      <ul>
        <li>Web Worker <b>FFT.js</b> + <b>Papa Parse</b> pipeline</li>
        <li>Fixed vs. Personalized artifact &amp; hold rules</li>
        <li>Public task-comparison ML model details &amp; manual review export</li>
      </ul>
    </td>
    <td width="33.3%" valign="top">
      <h3>3 · 3D Anatomy (<code>#atlas</code>)</h3>
      <p>Explore <b>52 neuroanatomical structures</b> across 9 layers with axial/coronal/sagittal clipping planes.</p>
      <ul>
        <li>26 real FreeSurfer <code>fsaverage</code> GLB meshes</li>
        <li>White-matter tracts, Circle of Willis &amp; Cranial Nerves I–XII</li>
        <li>Instant fuzzy search (<code>Fuse.js</code>) &amp; per-structure toggles</li>
      </ul>
    </td>
  </tr>
</table>

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend & 3D** | **React 19**, **TypeScript**, **Vite**, **Tailwind CSS**, **Three.js**, **React Three Fiber** (`@react-three/fiber` + `@react-three/drei`), **Zustand**, Fuse.js, Lucide Icons |
| **AI/ML & EEG Processing** | **Python**, **NumPy**, **SciPy**, **scikit-learn** (`StandardScaler` + **Logistic Regression** with Leave-One-Group-Out CV), **MNE-Python**, **FFT.js**, **Papa Parse** |
| **3D Neuroimaging Assets** | FreeSurfer `fsaverage` cortical/subcortical surfaces converted via `tools/build_meshes.py` & `tools/build_eeg_template.py` (inspired by [ashemag/human-atlas](https://github.com/ashemag/human-atlas)) |

---

## Quick Start

### Development (Node.js 24 + npm)

```bash
npm ci
npm run dev        # Start Vite dev server
npm test           # Run deterministic offline numerical & EEG tests
npm run build      # Typecheck & production bundle into dist/
npm run preview -- --host 127.0.0.1
```

> **Windows 1-click launch:** Double-click **`Start NeuroAtlas.cmd`** to serve the built app on loopback (`http://127.0.0.1:53172/`) and open it in your browser. Keep the terminal window open and press `Ctrl+C` to stop. Always serve `dist/` over HTTP so the Web Worker and `.glb` mesh loader work properly.

---

## Try the Combined Workflow

1. **EEG Tutor (`#tutor`)**: Start with the temporal chain. Select `T7`, toggle between **Bipolar** and **Referential**, scrub the cursor, and click **Show math**. Answer with your confidence level to drive adaptive next-case recommendations.
2. **Simulated Muse Replay**: Jump to **Explore a Muse simulation**—inspect the two frontal channels at `8s`, compare faster behind-the-ear bursts at `16s`, and step through interference, clipping, and signal-loss flags with **Next flag** and **Summary**.
3. **Muse Lab (`#lab`)**: Click **Open CSV** to load a local 4-channel recording. Confirm sensor mapping, reference, and units (`µV`, `mV`, or `V`), compare **Fixed** vs. **Personalized** rules, inspect **Model details**, and export manual review labels.
4. **3D Anatomy (`#atlas`)**: Jump straight from an electrode contact to its corresponding lobe for spatial orientation *(note: scalp positions do not imply a cortical source directly underneath the electrode)*.

### Keyboard Shortcuts (`#atlas`)
`R` Reset view · `Esc` Deselect · `B` Toggle sidebar · `I` Toggle info panel · `1`–`9` Toggle anatomy layers

---

## AI/ML, Signal Processing & Privacy

- **100% Local Processing**: CSV parsing (`Papa Parse`), spectral feature extraction (`FFT.js` in a dedicated Web Worker), and reviewer-model scoring run entirely in the browser—no cloud backend or API keys required.
- **Offline ML Pipeline (`research/train_muse_tasks.py`)**: Uses **MNE-Python**, **NumPy**, **SciPy**, and **scikit-learn** (`StandardScaler` + balanced **Logistic Regression** with participant-independent `LeaveOneGroupOut` cross-validation) to benchmark 4-channel Muse 2 artifact/task classes (`Rest`, `Blink`, `Jaw clench`, `Head movement`).
- **Supported CSV Format**: Continuous raw EEG recording (`512–1,000,000` samples, up to `48 MiB`, `230–280 Hz`), increasing timestamps (seconds, ms, or ISO), and four distinct voltage columns (comma, semicolon, or tab separated), e.g.:
  ```text
  lsl_timestamp,0,1,2,3
  ```
  Default mapping for `0,1,2,3` is `TP9,AF7,AF8,TP10` (`RAW_AF7`-style headers are also supported).
- **Privacy by Default**: Closing/reloading the tab or clicking **Clear CSV** discards raw samples. Review exports omit filenames, absolute timestamps, and raw waveforms. Practice history (up to 500 responses) stays in browser `localStorage` and can be cleared anytime from **Progress**.

### Research & Reproducibility
- [Methods, validation results, limitations & reproduction](research/implementation.md)
- [AI/ML & EEG Processing report (PDF)](research/NeuroAtlas-AIML-and-EEG-Processing.pdf)
- [Research report (PDF)](research/NeuroAtlas-Research.pdf) & [editable research notes](research/medical-ai-ideas.md)
- End-to-end smoke test: `python tests/browser_smoke.py http://127.0.0.1:53172` (Python Playwright + Chrome)

---

## 52-Structure 3D Anatomy Index

<details>
<summary><strong>View all 52 structures across 9 layers (26 real FreeSurfer GLB meshes + procedural Catmull-Rom paths)</strong></summary>

| Category | Structures |
| :--- | :--- |
| **Lobes** | Frontal, parietal, temporal, occipital, insula |
| **Gyri & Sulci** | Precentral, postcentral, superior temporal, Broca's area, Wernicke's area, angular |
| **Brodmann Areas** | BA4, BA3/1/2, BA17, BA44, BA22 |
| **Deep Structures** | Thalamus, hypothalamus, hippocampus, amygdala, caudate, putamen, globus pallidus |
| **Brainstem & Cerebellum** | Brainstem, cerebellum |
| **Ventricles** | Lateral, third, fourth |
| **White-Matter Tracts** | Internal capsule, corticospinal tract, arcuate fasciculus, optic radiation (Meyer's loop), fornix |
| **Blood Supply** | Circle of Willis, ACA, MCA, PCA, basilar (+ vertebrals), superior sagittal sinus |
| **Cranial Nerves (I–XII)** | I Olfactory · II Optic · III Oculomotor · IV Trochlear · V Trigeminal (3 divisions) · VI Abducens · VII Facial · VIII Vestibulocochlear · IX Glossopharyngeal · X Vagus · XI Accessory · XII Hypoglossal |

</details>

---

## Project Layout

```text
Neuroatlas-3d/
├── assets/
│   └── banner.svg             # Custom animated header banner
├── public/
│   └── meshes/                # 26 FreeSurfer fsaverage .glb meshes + manifest.json
├── src/
│   ├── eeg/                   # EEG Tutor, Muse Lab, Web Worker, FFT & signal features
│   ├── components/            # 3D Viewer, Sidebar, InfoPanel, TopBar, ViewControls
│   ├── data/                  # structures.json (52 entries) + schema TEMPLATE.md
│   ├── loaders/               # GLB mesh loader with procedural placeholder fallback
│   └── store/useStore.ts      # Zustand state & layer registry
├── research/                  # Python MNE/scikit-learn scripts, PDFs & validation docs
├── tools/                     # FreeSurfer mesh & EEG template builders (Python/Node)
├── tests/                     # Offline numerical tests (eeg.test.mjs) & Playwright smoke test
├── LICENSE                    # MIT license (code)
└── LICENSES.md                # Per-source mesh & dataset attributions
```

---

## Roadmap

- ✅ **3D Viewer & Layer System** — 52 structures across 9 toggleable layers + axial/coronal/sagittal clipping planes
- ✅ **Real Neuroimaging Meshes** — 26 structures upgraded from FreeSurfer `fsaverage` via `tools/build_meshes.py`
- ✅ **Adaptive EEG Tutor** — 16 synthetic cases, Bipolar/Referential math inspector, confidence-based adaptation
- ✅ **Offline Muse Lab & ML Pipeline** — Local Web Worker FFT + Papa Parse CSV analysis, artifact/task logistic regression via `MNE-Python` + `scikit-learn`

---

## Content Policy & License

All anatomical descriptions are original writing created for this project (standard neuroanatomy textbooks are cited as study references only; no passages are reproduced).
- **Code:** MIT License ([`LICENSE`](LICENSE))
- **3D Assets & Derived Model Weights:** Per-source licenses documented in [`LICENSES.md`](LICENSES.md)
