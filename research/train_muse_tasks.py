"""Rebuild the public task-comparison model. No network access or private inputs.

Input: sourcedata.zip, https://doi.org/10.6084/m9.figshare.30162868.v1
Yeeun Lee & Minkyu Ahn, CC BY 4.0. Derived weights are shared under CC BY 4.0.
Requires numpy, scikit-learn, mne, Node 24, and the installed project.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import mne
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import balanced_accuracy_score, confusion_matrix
from sklearn.model_selection import LeaveOneGroupOut
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler


ROOT = Path(__file__).resolve().parents[1]
EDF = re.compile(r"sourcedata/sub-(\d+)/sub-\1_task-(EB|BT|MVO|MVC)_acq-Muse2_eeg\.edf")
TASK = {"EB": 1, "BT": 2, "MVO": 3, "MVC": 3}
NAMES = ["Rest", "Blink", "Jaw clench", "Head movement"]


def windows(archive):
    signals, targets, groups = [], [], []
    with TemporaryDirectory() as d, ZipFile(archive) as z:
        tmp = Path(d) / "public.edf"
        for name in sorted(z.namelist()):
            match = EDF.fullmatch(name)
            if not match:
                continue
            group, task = match.groups()
            tmp.write_bytes(z.read(name))
            raw = mne.io.read_raw_edf(tmp, preload=True, verbose="ERROR")
            assert raw.info["sfreq"] == 256 and raw.ch_names[:4] == ["TP9", "AF7", "AF8", "TP10"]
            data = raw.get_data(picks=raw.ch_names[:4])
            times = {i: np.array([t for t, k in zip(raw.annotations.onset, raw.annotations.description)
                                 if k == f"OVTK_StimulationId_Number_0{i}"]) for i in range(5)}
            assert len(times[2]) == 20 and np.all(np.diff(times[2]) == 3)
            # 20 task cues, ten pre-task and ten post-task rest controls.
            # Cue times provide weak labels only. True movements may be absent,
            # off-center or occur spontaneously during rest.
            rest = [t + offset for t in (times[0][0], times[3][0]) for offset in range(3, 53, 5)]
            for code, starts in [(0, rest), (TASK[task], times[2] - .5)]:
                for start in starts:
                    j = round(256 * start)
                    assert 0 <= j <= data.shape[1] - 512
                    signals.append(data[:, j:j + 512])
                    targets.append(code)
                    groups.append(group)
    assert len(signals) == 102 * 40
    result = subprocess.run(["node", str(ROOT / "tools" / "task_features.mjs")],
                            input=np.asarray(signals, dtype="<f4").tobytes(),
                            stdout=subprocess.PIPE, check=True)
    features = json.loads(result.stdout)
    assert len(features) == len(signals)
    keep = np.array([row is not None for row in features])
    x = np.array([row for row in features if row is not None])
    return x, np.array(targets)[keep], np.array(groups)[keep]


def train(archive):
    x, y, groups = windows(archive)
    pipeline = make_pipeline(StandardScaler(), LogisticRegression(
        C=1., class_weight="balanced", max_iter=1000, tol=1e-7))
    # All sessions of the test participant stay out of both scaling and fitting.
    scores = np.zeros((len(y), len(NAMES)))
    outside = np.zeros(len(y), dtype=bool)
    for fit, test in LeaveOneGroupOut().split(x, y, groups):
        pipeline.fit(x[fit], y[fit])
        scores[test] = pipeline.predict_proba(x[test])
        outside[test] = (np.abs(pipeline[0].transform(x[test])) > 4).any(axis=1)
    pred = scores.argmax(axis=1)
    # Isolate the additional public-model rule. These are protocol labels,
    # not adjudicated artifact or signal-quality labels.
    held = outside | ((pred != 0) & (scores.max(axis=1) >= .8))
    stats = {
        "subjects": len(set(groups)), "windows": len(y),
        "balancedAccuracy": round(float(balanced_accuracy_score(y, pred)), 5),
        "confusion": confusion_matrix(y, pred).tolist(),
        "referenceHoldsByTask": np.bincount(y[held], minlength=len(NAMES)).tolist(),
        "outside": int(outside.sum()),
    }
    print(json.dumps(stats, indent=2))
    scaler, model = pipeline.fit(x, y)
    return {
        "source": "Yeeun Lee & Minkyu Ahn, doi:10.6084/m9.figshare.30162868.v1",
        "license": "CC BY 4.0", "classes": NAMES, "leaveOneParticipantOut": stats,
        "mean": scaler.mean_.tolist(), "scale": scaler.scale_.tolist(),
        "weights": model.coef_.tolist(), "intercept": model.intercept_.tolist(),
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("archive", type=Path, help="Public sourcedata.zip from Figshare v1")
    cli.add_argument("--write", action="store_true", help="Replace the bundled task model")
    args = cli.parse_args()
    fitted = train(args.archive)
    if args.write:
        (ROOT / "src" / "eeg" / "muse-tasks.json").write_text(
            json.dumps(fitted, indent=2, allow_nan=False) + "\n", encoding="utf-8")
