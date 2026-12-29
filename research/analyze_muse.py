"""Offline checks for the two Muse folders. Reads only numbered-panel CSVs.

Run: python research/analyze_muse.py [path-to-videos_of_muse]
Requires numpy, pandas, scipy and scikit-learn. Prints aggregate results only.
No network, video frames, file writes, model export or clinical inference.
The entire session is the labelled unit. A 'disturbed' session contains a mix
of behaviours; neither a patient's state nor event times are ground truth here.
"""

from dataclasses import dataclass
from pathlib import Path
import re
import sys

import numpy as np
import pandas as pd
from scipy.signal import periodogram, welch
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import LeaveOneGroupOut
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler


NAME = re.compile(r"pathtocsv")
WIDTH = 512  # approximately two seconds at nominal 256 Hz
# Empirical endpoints in these files, consistent with a 14-bit / 1450 span.
# Confirm the actual hardware, decoder and units before applying elsewhere.
LOW, HIGH = np.array([-8192, 8191]) * 1450 / 16383


@dataclass
class Session:
    start: float
    stop: float
    rate: float
    gap: float
    clock_offset: float
    duration_error: float
    end_fraction: np.ndarray
    line_fraction: np.ndarray
    flagged: np.ndarray
    features: np.ndarray
    use: np.ndarray

    @property
    def duration(self):
        return self.stop - self.start


def power(f, density, low, high):
    """Band power with a half-open interval; frequency is the penultimate axis."""
    return density[..., (f >= low) & (f < high), :].sum(axis=-2) * (f[1] - f[0])


def line_ratio(f, density):
    total = power(f, density, 1, 100)
    return np.divide(power(f, density, 47, 53), total,
                     out=np.zeros_like(total), where=total > 0)


def read_file(path, blocks):
    data = pd.read_csv(path, float_precision="round_trip")
    if list(data) != ["lsl_timestamp", "0", "1", "2", "3"]:
        raise ValueError("Unexpected EEG columns")
    values = data.to_numpy(dtype=float)
    t = values[:, 0]
    dt = np.diff(t)
    if len(t) < WIDTH or not np.isfinite(values).all() or (dt <= 0).any():
        raise ValueError("Incomplete, non-finite or misordered EEG")
    eeg = np.ascontiguousarray(values[:, 1:])
    rate = (len(t) - 1) / (t[-1] - t[0])
    if not 240 < rate < 270 or dt.max() > 0.02:
        raise ValueError("Unexpected timing; inspect before spectral analysis")

    # Exact, file-start-aligned chunks, ignoring the timestamp column. Kept
    # only in process memory. This check cannot rule out shifted/edited copies.
    chunks = eeg[:len(eeg) // 256 * 256].reshape(-1, 256, 4)
    blocks.update(chunk.tobytes() for chunk in chunks)
    times = pd.read_csv(path.with_name(path.name.replace("_eeg.csv", "_video_timestamps.csv")),
                        usecols=["lsl_timestamp"]).iloc[:, 0].to_numpy()
    if len(times) < 2 or not np.isfinite(times).all() or (np.diff(times) <= 0).any():
        raise ValueError("Unexpected frame-timestamp sequence")

    endpoints = (abs(eeg - LOW) < 0.001) | (abs(eeg - HIGH) < 0.001)
    f, psd = welch(eeg, fs=rate, window="hann", nperseg=WIDTH, noverlap=WIDTH // 2, axis=0)
    line = line_ratio(f, psd)
    n = len(t) // WIDTH * WIDTH
    windows = eeg[:n].reshape(-1, WIDTH, 4)
    freq, spectra = periodogram(windows, fs=rate, window="hann", axis=1)
    fraction = endpoints[:n].reshape(-1, WIDTH, 4).mean(axis=1)
    # Illustrative technical flags, NOT expert labels or clinical cut-offs.
    flagged = (fraction >= 0.01) | (line_ratio(freq, spectra) >= 0.50)

    def level(lo, hi):
        return 10 * np.log10(np.maximum(power(freq, spectra, lo, hi), 1e-12))

    # Middle channels are tentatively AF7/AF8 per local config. Slow and fast
    # bursts have multiple origins, including movement and electrical noise.
    features = np.column_stack([
        np.median(level(8, 13), axis=1),
        np.median(level(13, 25), axis=1),
        np.max(level(1, 4)[:, 1:3], axis=1),
        np.max(level(30, 44), axis=1),
    ])
    # Remove the initial setup period as an analysis choice, not a verified
    # task boundary. End at 210 s to reduce possible end-of-recording motion.
    relative = (t[:n] - t[0]).reshape(-1, WIDTH)
    use = (relative[:, 0] >= 30) & (relative[:, -1] < 210)
    return Session(t[0], t[-1], rate, dt.max(), t[0] - times[0],
                   (times[-1] - times[0]) - (t[-1] - t[0]),
                   endpoints.mean(axis=0), line, flagged, features, use)


def load(folder):
    data, blocks = {}, set()
    for path in sorted(folder.glob("eeg.csv")):
        match = NAME.fullmatch(path.name)
        if match:
            data[match.groups()] = read_file(path, blocks)
    if not data:
        raise ValueError("No numbered calm/disturbed EEG files found")
    return data, blocks


def describe(name, data):
    sessions = list(data.values())
    ids = {pid for pid, _ in data}
    pairs = [(data[i, "calm"], data[i, "disturbed"]) for i in sorted(ids)
             if (i, "calm") in data and (i, "disturbed") in data]
    rate = [s.rate for s in sessions]
    d = [s.duration for s in sessions]
    end = np.stack([s.end_fraction for s in sessions])
    line = np.stack([s.line_fraction for s in sessions])
    print(f"\n{name}: {len(sessions)} files; {len(ids)} IDs; {len(pairs)} complete pairs")
    print(f"  {sum(d)/60:.2f} min; {min(d):.1f}-{max(d):.1f} s; "
          f"{min(rate):.2f}-{max(rate):.2f} Hz; max step {max(s.gap for s in sessions)*1e3:.2f} ms")
    print(f"  Calm ends before disturbed begins: {sum(a.stop<b.start for a,b in pairs)}/{len(pairs)}")
    print(f"  Frame timestamp start >1e9 s away: {sum(abs(s.clock_offset)>1e9 for s in sessions)}; "
          f"duration mismatch >5 s: {sum(abs(s.duration_error)>5 for s in sessions)}")
    print(f"  At least 1% at empirical endpoints in any channel: {sum(end.max(axis=1)>=.01)}")
    print(f"  47-53 Hz >=50% of 1-100 Hz power in any channel: {sum(line.max(axis=1)>=.5)}")
    print("  Median file-level endpoint % by column:", np.round(np.median(end, axis=0)*100, 3))
    print("  Median file-level 47-53 Hz % by column:", np.round(np.median(line, axis=0)*100, 1))
    flags = np.concatenate([s.flagged for s in sessions])
    for tag, subset in [("all four", flags), ("middle two", flags[:, 1:3])]:
        n_pass = int((~subset.any(axis=1)).sum())
        print(f"  No technical flag on {tag}: {n_pass}/{len(flags)} ({n_pass/len(flags):.1%}) blocks")
    return pairs


def model(pairs):
    """Separate leave-one-ID-out tests. Each session contributes one row."""
    if len(pairs) < 3:
        print("  Too few pairs for the exploratory classifier")
        return
    rows = []
    screened = []
    for pair in pairs:
        n = min(s.use.sum() for s in pair)
        if not n:
            raise ValueError("No matched blocks left")
        # Post hoc sensitivity check: same ordinal block must pass both
        # technical rules on all four channels in both recordings. This does
        # not align individual movements or establish physiological validity.
        common = np.logical_and.reduce([~s.flagged[s.use][:n].any(axis=1) for s in pair])
        if common.sum() >= 10:
            screened.append([np.percentile(s.features[s.use][:n][common, 3], 95) for s in pair])
        for s in pair:
            x = s.features[s.use][:n]
            rows.append([*np.median(x[:, :2], axis=0), *np.percentile(x[:, 2:], 95, axis=0)])
    x = np.asarray(rows)
    group = np.repeat(np.arange(len(pairs)), 2)
    y = np.tile([0, 1], len(pairs))
    delta = x[1::2] - x[::2]
    print("  Median paired change (dB), alpha/beta/slow/fast:", np.round(np.median(delta, axis=0), 2))
    print("  Number with higher feature in disturbed:", (delta > 0).sum(axis=0))
    print(f"  >=10 jointly unflagged blocks: {len(screened)}/{len(pairs)} pairs; "
          f"higher fast feature in {sum(b > a for a,b in screened)} of these")
    for label, selected in [("8-13 + 13-25 Hz", x[:, :2]),
                            ("1-4 + 30-44 Hz bursts", x[:, 2:]),
                            ("All four features", x)]:
        p = np.zeros(len(y))
        for train, test in LeaveOneGroupOut().split(selected, y, group):
            fit = make_pipeline(StandardScaler(), LogisticRegression(C=1, max_iter=1000))
            fit.fit(selected[train], y[train])
            p[test] = fit.predict_proba(selected[test])[:, 1]
        correct = ((p >= 0.5) == y).sum()
        ranked = (p[1::2] > p[::2]).sum()
        print(f"  {label:22s} {correct}/{len(y)} files matched at 0.5; "
              f"disturbed ranked higher in {ranked}/{len(pairs)} pairs")


def main(folder):
    main_set, main_chunks = load(folder)
    nested, nested_chunks = load(folder / "New folder" / "tests" / "data" / "raw")
    shared = main_set.keys() & nested.keys()
    time_overlap = sum(max(a.start, b.start) <= min(a.stop, b.stop)
                       for a in main_set.values() for b in nested.values())
    print("Shared IDs:", len({pid for pid, _ in main_set} & {pid for pid, _ in nested}))
    print("Shared filenames:", len(shared), "; overlapping cross-folder time spans:", time_overlap)
    print("Identical aligned 256-row four-channel blocks across folders:", len(main_chunks & nested_chunks))
    for name, data in [("Main folder", main_set), ("Nested folder", nested)]:
        pairs = describe(name, data)
        print("  Session labels only, leave one ID out, pair-matched block counts:")
        model(pairs)
        full = [pair for pair in pairs if min(s.duration for s in pair) >= 210]
        print(f"  Sensitivity check, both files >=210 s ({len(full)} pairs):")
        model(full)
    print("\nExploratory only. Order is confounded. No event, stress or clinical performance measured.")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Videos" / "Muse")
