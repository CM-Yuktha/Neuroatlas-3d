# NeuroAtlas 3D: EEG Tutor and Muse Lab

This document describes the built research prototype. The earlier
[research report](NeuroAtlas-Research.pdf) covers the clinical motivation
and additional project ideas. Start with the [application guide](../README.md).

## Learning workflow

An eight-case round draws from 16 original simulations covering montage and
polarity, normal variants, sharp transients, movement and recording quality.
Five simulated potentials (Fp1, F7, T7, P7, O1) share a reference. The
bipolar view subtracts adjacent potentials. The calculator uses the actual
samples under the cursor. Negative voltages are plotted upward.

For each skill, the tutor starts with one pseudo-count each for correct and
incorrect answers. Every correct answer adds 1 to the first count. Misses
add 1, 1.25 or 1.5 to the second count as confidence increases. The resulting
weighted error fraction, a short-term review bonus and exposure penalties
rank subsequent cases. A question is scored once per round. The browser
retains up to 500 responses. This transparent ranking rule has not been
shown to improve learner outcomes. The earlier resident-response analysis
in `analyze_responses.py` is a separate exploratory study.

Each explanation links to a Muse simulation. A flagged interval can also
open a related synthetic lesson. The two views deliberately use different
montages. The Muse data never substitute for clinical electrodes. Contact
labels can remain visible on the far side during rotation; reset the map
to restore the initial orientation. The lobes are educational references.

## Feedback during recorded playback

The importer validates the timestamp column, the four-channel mapping,
numeric values and sampling rate. It discards the clock origin, converts
voltages to µV and analyzes nonoverlapping 512-sample blocks. At 256 Hz each
block lasts two seconds. Analysis is retrospective: all samples in the
block and, for personalization, statistics across the file are available
before playback. The interface never controls a headset or delivers therapy.

1. Demean each channel, apply a periodic Hann window and calculate normalized
   one-sided power with a 512-point FFT. Bands include the lower edge and
   exclude the upper edge. The plot still shows the original voltage samples.
2. Hold the entire update on any technical fault: an incomplete block;
   intervals shorter than 0.2 or longer than 1.8 estimated sampling periods;
   voltage range under 0.5 or over 450 µV; at least 1% of values at absolute
   voltage ≥724.9 µV; or at least 50% of 1–100 Hz power within 47–53 or
   57–63 Hz. The clipping limit is provisional and device-dependent.
3. **Fixed**: hold for frontal 1–4 Hz RMS above 20 µV, any channel's
   30–44 Hz RMS above 10 µV, 1–4 Hz RMS above 32 µV anywhere, a range above
   240 µV, insufficient total band power, or an explicit reviewer hold.
4. **Personalized**: for each sensor with eight or more technically eligible
   blocks, use median + 5 × 1.4826 × median absolute deviation, bounded to
   12–20 µV for the frontal slow band and 6–10 µV for the fast band. Otherwise
   use the fixed limits. The public task comparison and optional local model
   can add holds. This policy can only reduce or preserve time retained
   relative to Fixed for the same marks.
5. While eligible, display `100 × sum(8–13 Hz power) / sum(4–30 Hz power)`
   across all four sensors. Blank this value on held blocks, including in the
   export. The ratio is a spectral demonstration. It cannot measure anxiety,
   relaxation, attention or treatment success.

The **Summary** groups blocks by their first hold reason. Different sensors
can have different flags in the same block. The exported review gives
per-sensor flags, band RMS, line fraction, amplitude range, task scores,
local model score, reviewer label and playback decision. Missing scores
indicate that a comparison was skipped. Treat even derived data as sensitive.

## Public task model

Source: Yeeun Lee and Minkyu Ahn, [EEG dataset of consumer- and research-grade
systems, v1](https://doi.org/10.6084/m9.figshare.30162868.v1), CC BY 4.0.
Of 30 study participants, 27 are represented in the 102 available raw Muse 2
EDFs: 26 blink, 26 jaw, 25 eyes-open and 25 eyes-closed movement recordings.
The release omits some noisy sessions.

The script reads the first four EDF channels by name, checks the 256 Hz rate
and extracts 20 blocks from 0.5 s before to 1.5 s after each task cue, plus
ten controls from each rest phase per recording. Eye-open and eye-closed
head movements share one class. Of 4,080 candidate windows, 3,085 pass
the feature screen for narrowband mains dominance, constant signals and
degenerate features. This is a narrower screen than the app's full quality
policy. EDF physical units were unspecified, so all 15 features use ratios,
normalized waveform shape or correlations. They include front and ear
summaries of slow and fast power, peak-to-peak range, successive differences,
brief high-energy segments, bilateral asymmetry and correlation.

The classifier is a class-balanced multinomial logistic regression with
standardized inputs and L2 regularization. For each evaluation fold the
scaler and the classifier are fitted without any session from the held-out
participant. The bundled `muse-tasks.json` is refitted on all eligible public
windows. Neither the user's CSVs nor local review marks entered this fit.

**Leave-one-participant-out results.** Rows are protocol labels. The first
four numeric columns are highest-scoring classes, before applying the
display threshold. The last column counts pauses from the public-model
rule alone and is separate from the classification counts.

| Protocol | Rest | Blink | Jaw | Head | Reference holds / windows |
|---|---:|---:|---:|---:|---:|
| Rest | 997 | 112 | 58 | 87 | 141 / 1,254 |
| Blink | 28 | 404 | 9 | 26 | 337 / 467 |
| Jaw clench | 27 | 7 | 392 | 6 | 372 / 432 |
| Head movement | 68 | 27 | 11 | 826 | 731 / 932 |

Balanced accuracy (mean recall across the four task labels) was **86.35%**.
Task cues do not verify behavior.
Participants may move during rest or miss cues. Timed task windows differ
from arbitrary windows in a home recording, and windows from one participant
are correlated. These results do not establish clinical sensitivity,
specificity or diagnostic accuracy.

In Personalized mode the public model adds a hold if a movement class scores
at least 0.80 or any feature is more than four training standard deviations
from its mean. Below the score threshold the comparison is inconclusive.
The rule alone held 141 of 1,254 rest windows (11.2%). This illustrates
possible loss of usable data. Scores are uncalibrated. The model is skipped
on technical failures and the synthetic demo. Fixed mode shows comparisons
for eligible imports but ignores them when deciding whether to show feedback.

## Recording-specific review model

In Personalized mode, after three technically eligible `Usable` marks and
three eligible interference marks, a regularized binary logistic regression
fits inside the tab. It uses log-transformed maxima of frontal slow RMS,
fast RMS, amplitude range and mains fraction. `Uncertain` holds feedback
and is excluded from fitting. On unmarked blocks a score of at least 0.70
adds a hold. Changing labels refits the model. Labels can be biased by
displayed predictions. No independent performance estimate exists for this
small local fit. The marks, coefficients and EEG are discarded on replacement,
clear or reload; exported marks are for external review.

## Local replay checks

Assuming numbered columns correspond to TP9, AF7, AF8 and TP10 in µV,
the application parser accepted all 29 approved recordings. Counts below
include a final partial block when present. They use no manual marks.

| Folder | Files | Blocks | Passed technical checks | Fixed shown | Personalized shown |
|---|---:|---:|---:|---:|---:|
| Main | 13 | 1,359 | 12 | 1 | 1 |
| Nested raw | 16 | 1,766 | 803 | 650 | 541 |

The main folder had 1,132 blocks with possible clipping as the first hold
reason. In the nested folder, 867 had 50 Hz interference first. The app
uses additional holds beyond the two preliminary checks in the original
research report. Its displayed time coverage is duration-weighted.

These counts measure policy behavior only. Verify column order, reference
and units before interpreting any file. Six participant IDs recur between
folders; no assumption of independent cohorts is warranted. Calm preceded
the movement session in every pair, and event timing is uncertain. The app
does not learn mental state or movement labels from filenames. No videos
or identifiable recordings are distributed.

## Reproduction

Run from the project root with dependencies installed. The app needs no
Python runtime. For the optional public model rebuild, use the Figshare
v1 `sourcedata.zip` archive and the following commands. The script reads
only Muse 2 EDF entries, uses the same TypeScript feature extractor as
the browser, and prints aggregate results. Add `--write` only when replacing
the bundled parameters, then rebuild the web app.

```powershell
npm test
npm run build
python -m pip install numpy==2.2.6 scikit-learn==1.5.2 mne==1.13.2
python research/train_muse_tasks.py "path\to\sourcedata.zip"
node research/check_app.mjs "path\to\videos_of_muse"
```

The last command is an optional local-only check of the two original
folder layouts. It prints aggregate counts and asserts that the display
stays blank on held blocks. The installation used Node 24 and Python 3.12.
`tools/build_eeg_template.py` uses Open3D, NumPy and trimesh to derive the
lightweight EEG map from the installed full-resolution meshes. Refresh
asset notices with `node tools/credits.mjs` when licensing changes.

## What requires independent validation

- Have clinical neurophysiologists review all simulated cases and rationales.
  Compare adaptive versus fixed practice on unseen, expert-rated clinical
  EEG examples with a delayed test. Track false-positive interpretations
  and sensitivity together, and report expert disagreement.
- Collect new counterbalanced sessions with synchronized eye and muscle
  references, head movement, speech, chewing and resting controls. Blind
  reviewers to suggestions. Assess missed artifacts and unnecessary holds
  at matched coverage on independent participants and recording days.
- Test whether cross-training in the lab improves transfer to the tutor.
  The application and the present analyses do not establish that benefit.
