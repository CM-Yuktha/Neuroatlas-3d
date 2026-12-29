# Six medical AI projects for NeuroAtlas 3D

**My pick: teach people when an EEG can mislead them.** Start with a 3D lesson that runs without any uploads. Add a separate research mode that replays Muse recordings and marks when the signal becomes difficult to interpret. Each mode can succeed independently.

### Without a CSV or a headset

| Project | Who benefits | What would count as progress |
| --- | --- | --- |
| **A1 · EEG interpretation tutor** | Neurology residents | Fewer harmless EEG patterns called abnormal, while still recognizing true discharges. |
| **A2 · Stroke neglect simulator** | Stroke and rehabilitation teams | More trainees recognize when a person needs further assessment for one-sided inattention. |
| **A3 · Aphasia conversation practice** | Stroke survivors and speech therapists | A person can use a practiced word to communicate something new in conversation. |

### With the Muse recordings

| Project | Who benefits | What would count as progress |
| --- | --- | --- |
| **B1 · EEG quality monitor** | Relaxation and neurofeedback researchers | Fewer feedback updates based on contaminated signals, while retaining useful data. |
| **B2 · Jaw activity diary** | Dental and orofacial pain researchers | Better distinction between sustained jaw tension and ordinary activities such as talking. |
| **B3 · Blink communication switch** | People with limited movement who can blink voluntarily | More intended selections with fewer accidental activations during ordinary blinking. |

### What the existing project can support

I checked the source, the mesh manifest and the files on disk. NeuroAtlas contains **52 structures, 133 clinical entries and 407 keyword entries**. Its viewer already supports selection, rotation, visibility, slicing and linked explanations. It has 26 installed GLB models and 26 procedural stand-ins. The project itself contains no EEG reader, patient series or trained model.

**Fastest route with no external recordings:** A2 can begin with fictional cases based on the existing anatomy. **Best use of your data:** B1. **Best long-term clinical education study:** A1 with expert-reviewed clinical EEGs. A3, B2 and B3 need specialist partners and new outcome data.

> The atlas represents average anatomy. Four Muse channels cannot establish which deep brain structure is active or diagnose epilepsy, anxiety or a stroke. Keep sensor measurements on the scalp and clinical explanations in a separate teaching layer. [Michel & Brunet, 2019](https://doi.org/10.3389/fneur.2019.00325)

---

## A1 · Teach the EEG mistakes that matter

An EEG can contain a sharp-looking wave that is harmless. If a trainee labels it an interictal epileptiform discharge (IED), the interpretation could contribute to an incorrect epilepsy diagnosis. An IED is a pattern seen between seizures; even a genuine IED must be interpreted in clinical context.

### Evidence for a narrow teaching target

- An Indian EEG laboratory identified benign variants in **223 of 1,862** people. Among **101 prior records available for review**, 31 had been overinterpreted. That denominator is a selected subset. [Rathore et al., 2021](https://doi.org/10.1016/j.eplepsyres.2020.106539)
- In a selected series of 37 misdiagnosed patients, 30 reports described “temporal sharp waves.” This motivates a first lesson on temporal patterns. [Benbadis & Lin, 2008](https://pubmed.ncbi.nlm.nih.gov/18264016/)
- A 2026 review found that **3 of 15** EEG platforms offered personalized expert feedback, all paid. Only one reported progress to a program director. Automated practice could help faculty focus their review time. [Nguyen et al., 2026](https://doi.org/10.1212/NE9.0000000000200356)

### One lesson: why the traces point in opposite directions

![Schematic left-sided scalp electrodes over the existing atlas. The front of the head is on the right.](temporal-chain.png)

**Try a synthetic example.** At one instant, F7 = −5, T7 = −50 and P7 = −5 microvolts against the same reference. The two displayed channels are F7 − T7 = **+45** and T7 − P7 = **−45**. Both use T7. This polarity reversal alone cannot tell us whether a wave is epileptiform. [Gélisse et al., 2024](https://doi.org/10.1007/s00415-024-12440-y)

**Next, compare look-alikes.** The learner changes the electrode pairing, inspects the surrounding trace and compares a benign wicket rhythm, a muscle artifact and a reviewed IED. Ask for a choice, confidence and reason. Then reveal the expert rationale, including background disruption, field, repetition and any following slow wave. No single sign settles the case. [Amin et al., 2023](https://doi.org/10.1002/epd2.20040)

> This is a teaching schematic rendered from the project's FreeSurfer template. Electrode alignment is illustrative. F7, T7 and P7 belong to this clinical lesson; the Muse headband does not record this chain.

---

## Can the tutor adapt to each reader?

**I tested this on public response data.** A randomized pilot involved 21 residents, each answering 500 questions before and 500 after the study. The two practice groups improved discrimination. The difference between groups in false-positive rate change was inconclusive (p = 0.209). [Trial, 2024](https://doi.org/10.1002/epd2.20229) · [Nascimento et al., BDSP data v1.0](https://doi.org/10.60508/zh41-gs70)

### Where readers still disagreed

My reanalysis covered 21,000 binary responses. Among the 13 residents in the two practice groups, post-test disagreement with the majority varied sharply with expert agreement.

| Expert votes that a discharge was present | Disagreements | Share |
| --- | ---: | ---: |
| Unanimous: 0 or 8 of 8 | 92 / 1,300 | 7.1% |
| Closely divided: 3 or 5 of 8 | 529 / 1,300 | 40.7% |

These are individual judgments. A close vote can reflect genuine ambiguity. Use those cases for discussion. Score mastery primarily on adjudicated cases, and allow “need more context.” A 4–4 split was excluded from the disagreement calculation.

### Does personalization help predict the next answer?

I used 50 calibration answers per resident to estimate a tendency to say “yes,” then predicted the other 450 answers. The baseline uses the other 20 readers' pre-test response rates for each expert-vote category, including a separate normal-variant category. The Brier score measures squared probability error; lower is better.

| Held-out answers | Peer baseline | Simple adjustment | Logistic model |
| --- | ---: | ---: | ---: |
| Same pre-test, 21 residents | 0.20327 | 0.18747 | **0.18659** |
| After practice, 13 residents, original profiles | **0.18742** | 0.19101 | 0.19061 |
| After practice, refreshed peers and profiles | 0.17284 | 0.16767 | **0.16724** |

The logistic model beat the baseline for 17 of 21 readers on the pre-test. Its advantage over a simple additive rule was small. Old profiles transferred poorly after practice. The last row is a separate exploratory simulation using 50 new answers and the other 12 trained peers. Both the reference group and the test subset changed.

**Teaching rule to test:** if a trainee confidently overcalls a benign wicket, show a similar-looking confirmed IED next. Update the learner profile after practice. Track missed discharges separately to avoid teaching indiscriminate caution. Faculty own the labels and explanations. A trial must establish whether this approach improves learning.

> Method: 200 seeded, stratified resamples, five answers per category. These repeats do not add residents. The response files do not establish patient-level separation or which items were temporal. Results cannot establish patient benefit.

---

## Two stroke projects that need no EEG

### A2 · Distinguish spatial neglect from visual field loss

**Scenario.** A fictional patient leaves food on the left side of a tray. Another misses objects on the left because part of the visual field is lost. Both problems can coexist. Ask a trainee which assessments would help distinguish them and what else could explain the behavior.

In a study of 428 stroke patients, the NIH Stroke Scale had **31.6% sensitivity** for neglect compared with an Oxford Cognitive Screen cancellation task. A European panel recommended cancellation as the first test when time is limited and multiple tests when feasible. [Moore et al., 2019](https://jnnp.bmj.com/content/90/9/1070) · [European Academy of Neurology, 2022](https://doi.org/10.1111/ene.15381)

**Build it from the atlas.** Connect `parietal-lobe`, `occipital-lobe` and `optic-radiation` to clinician-reviewed fictional cases. Let learners select a proposed explanation, then change one finding and ask if their answer changes. Explain attention networks and visual pathways, including why a single lesion location is insufficient.

**AI and test.** Use a small Bayesian learner model to estimate which distinctions cause repeated errors. Compare adaptive pairs against a fixed case sequence. Measure missed referrals for further assessment and unnecessary referrals in unseen simulations four weeks later. This is training for staff. A [2026 consensus](https://doi.org/10.1177/02692155261465653) cautions against computerized visual-neglect screening in the first two weeks after stroke.

### A3 · Help a practiced word work in conversation

**Scenario.** A stroke survivor can name “water” when shown a picture. Can they ask a new conversation partner for water, specify how much, or correct a misunderstanding?

The **278-person Big CACTUS trial** found improvement in personally relevant word finding with computerized therapy but no corresponding improvement in conversation. A 2026 systematic review also found that transfer to dialogue was infrequent. [Palmer et al., 2019](https://pubmed.ncbi.nlm.nih.gov/31397288/) · [Dialogue review, 2026](https://doi.org/10.1044/2025_AJSLP-25-00285)

**AI and test.** A speech-language therapist approves scenarios and the person chooses meaningful goals. A model selects a new context or reduces cues as the learner succeeds. Support speech, pointing and text. Let a human rate whether the message was understood. Compare with equal-time naming practice using blinded ratings of novel conversations. [ESO guideline, 2025](https://doi.org/10.1177/23969873241311025)

> **Choose A2 for maximum atlas reuse.** A3 is a larger rehabilitation project. The language network view can help families understand the goals, while the communication exercise should remain simple and accessible.

---

## B1 · Flag misleading wearable EEG feedback

**Imagine supervising a relaxation study.** A participant relaxes, briefly peeks, blinks or tightens their jaw. The signal changes. A system that interprets every change as a loss of calm could give the person misleading feedback.

### Why this is a medical research problem

In a controlled neurofeedback study, **7 of 14** people trained to increase a beta band progressively recruited muscle activity. In a separate Muse trial, app scores did not track improvements in reported mindfulness or distress. [Muscle recruitment study, 2017](https://doi.org/10.3389/fnhum.2017.00119) · [Muse randomized trial, 2020](https://doi.org/10.1007/s12671-020-01497-1)

A [2025 meta-analysis](https://doi.org/10.2196/68204) found a modest reduction in distress but no evidence of improved mindfulness or reliable modulation of the target brain measures. A participant can benefit from practice while an EEG score remains a poor measure of that benefit.

### A concrete demonstration

Suppose a teaching display uses the fraction of power in an alpha band. In this synthetic example, a burst adds only high-frequency power. The underlying alpha component stays fixed.

| Synthetic interval | Alpha power | Other power | Alpha share |
| --- | ---: | ---: | ---: |
| Before the burst | 10 | 10 | **50%** |
| During the burst | 10 | 30 | **25%** |

The fraction halves even though alpha power did not change. This toy calculation uses arbitrary units and makes no assumption about Muse's proprietary algorithm. It is an effective first lesson even without a CSV.

### What the software would do

1. **Check the recording.** Show the four sensor traces and flag timing gaps, flat channels, repeated measurement limits and strong electrical interference. Persistent problems prompt a fit or equipment check.
2. **Identify likely interference.** After labeling events, compare fixed rules with logistic models using burst power, duration and channel differences relative to each person's baseline. Allow eye, muscle, mixed and uncertain labels. Track eye opening separately: it can change alpha as well as introduce movement artifacts.
3. **Withhold unreliable updates.** Brief interference produces a quiet pause. Show the reviewer what was skipped, why and how much usable time remains. Avoid a penalty for blinking and never present an inferred stress score.

> Existing tools already flag artifacts. The research question is whether individually calibrated decisions reduce contaminated feedback at the same usable coverage as fixed thresholds. [Wearable EEG review, 2025](https://doi.org/10.3390/s25185770) · [CRED-nf checklist](https://doi.org/10.1093/brain/awaa009)

---

## What the 29 Muse files actually support

I compared the two approved folders locally using numbered `calm` and `disturbed` EEG files and their matching frame-timestamp CSVs. Test files and other directories were excluded. I did not open any video, change the originals or upload the recordings.

### Recording quality differs across folders

| Measurement | Main folder | Nested raw folder |
| --- | ---: | ---: |
| EEG files / participant IDs | 13 / 7 | 16 / 8 |
| IDs with both session labels | 6 | 8 |
| Total recording time | 45.14 min | 58.99 min |
| Estimated rate from timestamps | 253.07–257.09 Hz | 250.95–257.02 Hz |
| Files with a channel dominated by near-50 Hz power | **11 / 13** | **5 / 16** |
| Files with ≥1% of a channel at the observed limits | **12 / 13** | **0 / 16** |
| Blocks passing both checks on all four channels | 65 / 1,346 | 863 / 1,750 |
| Frame and EEG durations differ by over five seconds | 2 / 13 | 1 / 16 |

**How to interpret the checks.** “Dominated” means at least half of 1–100 Hz power in 47–53 Hz on any channel, using a Welch spectrum. Repeated values near the observed limits of approximately ±725 suggest possible clipping. The cause could involve fit, acquisition electronics, interference or decoding. A filter cannot recover detail already lost at a measurement limit.

For a separate, deliberately strict screen I applied the same two rules to nonoverlapping blocks of 512 samples, approximately two seconds, with a Hann periodogram. **4.8% versus 49.3%** passed on every channel. These are provisional engineering thresholds. Passing does not certify a clean EEG, and a flagged channel does not invalidate every other channel.

### Three things to fix before training

- **Identity.** Six IDs and 11 filenames recur across folders. No timestamp spans overlapped across folders and no file-start-aligned 256-sample four-channel blocks matched exactly. Shifted copies and repeat participants remain possible. Keep the sets separate until identities are verified.
- **Order.** Calm ended first in 6/6 main and 8/8 nested pairs. The rule “choose the later file” succeeds in every pair. Randomize or counterbalance future recordings.
- **Timing.** EEG and frame timestamps use incompatible apparent clock origins in all 29 recordings. Three EEGs last only about 85–94 seconds against roughly 230 seconds of frame timestamps. Verify offset and drift with shared markers before pairing any frames to EEG.

> **Use the nested folder first for annotation.** Keep the main folder for testing failure warnings. The CSV columns are numbered 0–3. The local configuration suggests TP9, AF7, AF8, TP10; confirm the device, stream order, reference and units before labeling scalp positions.

---

## Can a model separate the two sessions?

I treated each recording as one example. The target was the assigned session name: relaxation versus a session containing peeking, blinking and jaw movements. There are no verified onset times or independent measures of stress.

### An exploratory test on held-out people

For each folder, I held out both recordings from one ID and trained a regularized logistic regression, including the scaling step, on the remaining IDs. I repeated this for each ID. The table counts matching session labels at a 0.5 threshold.

| Input features | Main · 6 pairs | Nested · 8 pairs |
| --- | ---: | ---: |
| Typical 8–13 and 13–25 Hz power | 7 / 12 | 7 / 16 |
| Strong slow and fast bursts | 8 / 12 | 11 / 16 |
| All four features | 7 / 12 | 12 / 16 |

The 30–44 Hz burst measure rose in the movement session for **8/8 nested pairs** and **4/6 main pairs**. This band can contain muscle and electrical interference. The existing `results_disturbance_v3` report gives 73% accuracy for EEG plus video on individual windows. I scored whole sessions, so the results are not directly comparable. Both analyses lack independent labels for individual movements or distress.

**Robustness checks.** Keeping only files at least 210 seconds long gave 5/8 and 10/14 correct with all features. Requiring ten matched blocks that passed the technical screen left zero main pairs and only four nested pairs. All four retained the higher fast-power pattern. Such a small selected subset cannot validate a detector.

**Method.** Use the 30–210 second interval where available, matching block counts within a pair. These bounds are analysis choices, independent of any confirmed task markers. Take the median over channels and blocks for each typical band. For bursts, take the 95th percentile over blocks of the strongest 1–4 Hz power on columns 1–2 and 30–44 Hz power across all four. Use log power and L2 regularization (C = 1). No technical filtering in the main classifier.

### The experiment worth running next

Collect repeated, randomized blocks on different days: quiet eyes closed, quiet eyes open, ordinary blinks, brief peeks, comfortable jaw movement, speech, swallowing and head turns. Include rest both early and late. Save synchronized cues and observed event times separately. Where possible, record eye movement (EOG) and jaw muscle activity (EMG) as independent references.

> With ethics approval and consent, use two reviewers to label overlapping events and uncertain intervals. Verify that each cued action occurred. Keep all days for each person together during evaluation. Reserve a new group for final testing.

---

## Two ways to use the movements themselves

### B2 · A diary of daytime jaw activity

**The problem.** A person may be unaware of prolonged jaw tension. Many ordinary activities also activate jaw muscles. A useful diary would distinguish sustained clenching or bracing from speech, chewing, yawning and swallowing. [Bracci et al., 2024](https://doi.org/10.1111/joor.13514)

**Prototype.** Use the current data to find candidate bursts for review. For a new study, partner with a dentist and pair the wearable with surface masseter EMG, timed activity labels and brief self-reports. Train a duration-aware classifier against those references. Show a daily timeline and let users correct false entries. The atlas can explain the trigeminal nerve's role; a separate jaw-muscle illustration would be needed.

**Test.** Compare false alerts per hour, event precision and error in estimated minutes of activity on unseen days against an EMG-based reference. Include spontaneous activity before claiming real-world usefulness. These recordings cannot diagnose bruxism, jaw pain or temporomandibular disorders. [Standardised Tool for the Assessment of Bruxism](https://doi.org/10.1111/joor.13411)

### B3 · A blink switch for hands-free communication

**The problem.** Someone with limited motor control may retain deliberate blinking. An ordinary blink mistaken for a selection can send the wrong message.

**Prototype.** Start with a scanning menu of low-stakes choices. Use a personal calibration to distinguish a timed blink pattern from spontaneous blinks, peeks and jaw activity. Add confirmation, cancellation and a “no selection” state. The existing files supply challenging examples once annotated; new instructed selections and long idle periods are essential.

**Test.** Compare against a simple timing rule and an accessible switch or eye tracker. Measure false selections per idle hour, missed commands, time per confirmed choice and fatigue. Co-design with assistive-communication specialists and intended users. A [forehead EOG prototype](https://pubmed.ncbi.nlm.nih.gov/28644398/) provides precedent. Treat this as an ocular signal interface; never rely on a prototype for emergency calls or consent.

### A public dataset that complements your files

[Ahn & Lee, Figshare v1](https://doi.org/10.6084/m9.figshare.30162868.v1) studied 30 people across five devices, including Muse 2, with separate blink, jaw and head-movement tasks and rest. The release omits some noisy recordings. Its task cues can help benchmark features; independently verify actual movements. It contains no labels for intention, distress or clinical jaw disorders.

> The [dataset description](https://doi.org/10.1038/s41597-026-06962-5) and [device evaluation](https://doi.org/10.1038/s41598-026-39056-8) concern structured tasks. The release specifies CC BY 4.0. Check device and sampling differences before testing transfer. I reviewed its documentation; the local experiments above used only your two folders.

---

## How to turn the atlas into a study

**A study connecting both modes:** after a simulated lesson, give half the trainees extra practice with reviewed Muse artifacts and the others equal time with simulations. Do they make fewer false calls on unseen clinical EEGs with movement interference? Keep sensor layouts and labels separate. Only clinical cases can supply the confirmed IED examples.

### Implementation sequence

| Step | What to add | Decision before continuing |
| --- | --- | --- |
| **1 · Teaching demo** | In `Viewer.tsx`, add a scalp layer and electrode selection independent of the brain meshes. Link it to traces, a montage control and the arithmetic example in A1. | Verify left/right, units and reference subtraction. Keep synthetic examples labeled. |
| **2 · Local replay** | Parse a user-selected CSV in a Web Worker. Store the time cursor, channel status and mode in a separate Zustand slice. Expand `InfoPanel.tsx` with the reason a segment was flagged. | Test short, flat, clipped, missing and out-of-order inputs. Keep recordings out of `public/`, logs and remote services. |
| **3 · Expert review** | Save approved cases with source, consent scope, channel map, label, uncertainty, explanation and version. Store wearable annotations separately from teaching answers. | Confirm permitted reuse. Obtain approval for research involving participants or identifiable data. |
| **4 · Compare methods** | Begin with fixed quizzes and transparent quality rules. Add a learner model or event classifier only after the baseline works. | Retain ML only if it improves the chosen outcome on unseen people or cases. |

### Run one primary study at a time

**A1 · Education.** Randomize trainees to equal-time, identical-interface adaptive versus fixed practice. Use new patient cases. Measure false-positive calls on expert-reviewed benign examples at four weeks, with a pre-agreed minimum sensitivity for true IEDs. Also measure confidence calibration and longer-record review. Account for clustering by reader and case. Test the extra value of 3D separately.

**B1 · Signal quality.** Replay the same recordings under three policies: no pause, fixed rules and a personalized classifier. On independently reviewed intervals, count contaminated updates per 100 displayed updates. Compare both filters at matched coverage, and report retained clean time, false pauses per minute and delay. A system that hides everything fails.

> Predefine thresholds and minimum useful improvement with clinicians before a confirmatory study. Use pilot variability to plan sample size. Evaluate benefit, burden and failure rates across people and sites. Clinical efficacy or diagnostic deployment would require a separate prospective program.

---

## Data sources and reproducibility

### What can be used without the Muse CSVs?

| Source | Suitable use and limits |
| --- | --- |
| **Existing atlas and synthetic examples** | Local JSON and generated traces support an offline prototype. Have a clinician review every teaching claim. Confirm anatomical side and coordinate registration before directional lessons. |
| **[Public resident responses](https://doi.org/10.60508/zh41-gs70)** | Nascimento et al. (2025), Brain Data Science Platform v1.0, ODC Attribution 1.0. Public MATLAB response files allow study of learner choices. Cite the [original trial](https://doi.org/10.1002/epd2.20229) as well. |
| **[Spike Test EEG archive](https://doi.org/10.60508/q0h6-9676)** | A separate restricted collection includes 20,521 EEG clips and 3,293 benign-variant stimuli. Registration and a data-use agreement are required. Check permission for teaching display and redistribution. |
| **[vEpiSet v2](https://doi.org/10.6084/m9.figshare.28069568.v2)** | Annotated EEG from 84 patients; 16.9 GB archive, CC BY 4.0. Useful for reviewed IED examples. A background interval is not automatically a verified benign mimic. [Lin et al., 2025](https://doi.org/10.1038/s41597-025-04572-1) |

### Reproduce the two separate analyses

From the project root, run the relevant script. Tested with Python 3.12.4, NumPy 2.2.6 and SciPy 1.14.1. The Muse script also uses pandas 2.2.3 and scikit-learn 1.5.2.

`python research/analyze_responses.py`

This reads the [pinned public archive](https://github.com/bdsp-core/spike-test-pilot-trial/tree/6ca08cb809ac068ca4683ef434ec1afe122ca01e) in memory, or accepts a local ZIP path. It reads 42 response files and executes no downloaded code. The sampling seed is 20261229. The published trial and BDSP description define the interventions.

`python research/analyze_muse.py`

This runs offline. It defaults to `path videos_of_muse` under the user's home or accepts the main folder as an argument. The second location is ` ` beneath it. The script prints aggregate results and saves no recordings, individual predictions or models.

### Scope and attribution

Research brief dated 29 December 2026. This is a targeted evidence review and exploratory analysis. Links throughout lead to the original sources. The projects are proposals; none has been clinically validated here. The application code was left unchanged.

The figure uses NeuroAtlas GLBs derived from FreeSurfer **fsaverage** (Fischl, 2012; Desikan et al., 2006; Destrieux et al., 2010) and an illustrative MNE template montage. See the project's `LICENSES.md` for attribution and terms. The reviewed public response archive and the local Muse data were never combined.
