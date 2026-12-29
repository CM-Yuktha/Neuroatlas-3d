"""Exploratory reanalysis for the NeuroAtlas EEG teaching proposal.

Python 3.10+, NumPy, SciPy. Run: python research/analyze_responses.py
Optional argument: path to a local copy of the pinned repository ZIP.
Otherwise the script reads the public ZIP in memory. It only parses the 42
de-identified response files. No upstream executable code or EEG is used.

Study: Nascimento et al., Epileptic Disorders (2024), doi:10.1002/epd2.20229.
Public data: Nascimento et al., BDSP (2025), doi:10.60508/zh41-gs70.
Data-DeIDed/ in https://github.com/bdsp-core/spike-test-pilot-trial
The separate restricted EEG archive is unnecessary for this analysis.
"""

from io import BytesIO
from pathlib import Path
import re
import sys
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np
from scipy.io import loadmat
from scipy.special import expit, logit


REV = "6ca08cb809ac068ca4683ef434ec1afe122ca01e"
URL = f"https://codeload.github.com/bdsp-core/spike-test-pilot-trial/zip/{REV}"
FILE = re.compile(r".*/Data-DeIDed/(pre|post)-study-test/(G[123])/(R\d+)_scores_\2\.mat$")
GROUPS = {"G1": "Browser", "G2": "App", "G3": "Control"}
BINS = np.arange(-1, 9)  # -1 = separate normal variants; 0..8 = expert yes votes
N = 50  # answers per bin, per session, per resident
K = 5   # calibration answers per bin
REPEATS = 200
SEED = 20261229


def load_counts(source):
    """Return paired pre/post yes counts per resident and bin; never save responses."""
    rows = {}
    with ZipFile(source) as archive:
        for item in archive.infolist():
            match = FILE.fullmatch(item.filename)
            if not match:
                continue
            phase, group, reader = match.groups()
            key = (group, reader)
            if phase in rows.setdefault(key, {}) or item.file_size > 200_000:
                raise ValueError("Unexpected duplicate or oversized file")
            data = loadmat(BytesIO(archive.read(item)), variable_names=("y", "y_human"),
                           squeeze_me=True)
            labels, calls = data["y"], data["y_human"]
            if (calls.shape != (500,) or labels.shape != calls.shape
                    or not np.isin(calls, (0, 1)).all()
                    or not np.array_equal(np.sort(labels), np.repeat(BINS, N))):
                raise ValueError("Unexpected response values or bin counts")
            rows[key][phase] = [int(calls[labels == b].sum()) for b in BINS]
    keys = sorted(rows)
    groups = np.array([g for g, _ in keys])
    if (len(set(r for _, r in keys)) != 21
            or [sum(groups == g) for g in GROUPS] != [6, 7, 8]
            or any(set(row) != {"pre", "post"} for row in rows.values())):
        raise ValueError("Expected 21 paired readers in three arms")
    return groups, *(np.array([rows[k][t] for k in keys]) for t in ("pre", "post"))


def describe(groups, pre, post):
    print("Yes calls by bin: normal variants, then 0 through 8 expert yes votes.")
    print("FPR and sensitivity use the paper's negative (<4) and positive (>4) bins.")
    for arm, name in [*GROUPS.items(), ("both", "Both practice arms")]:
        mask = groups != "G3" if arm == "both" else groups == arm
        for phase, data in (("pre", pre), ("post", post)):
            calls = data[mask].sum(axis=0)
            den = N * mask.sum()
            rates = calls / den
            fp, tp = rates[BINS < 4].mean(), rates[BINS > 4].mean()
            # Educational disagreement with the majority in symmetrical bin pairs.
            # Ties are never scored as errors. The normal-variant set is separate.
            unanimous = calls[BINS == 0].item() + den - calls[BINS == 8].item()
            close = calls[BINS == 3].item() + den - calls[BINS == 5].item()
            print(f"{name:18s} {phase:4s}: {calls.tolist()} / {den} each")
            print(f"  FPR {fp:.2%}, sensitivity {tp:.2%}; majority disagreement: "
                  f"0/8 or 8/8 {unanimous}/{2*den} ({unanimous/(2*den):.2%}); "
                  f"3/8 or 5/8 {close}/{2*den} ({close/(2*den):.2%})")


def personalize(base, observed):
    """Fit a single L2-penalized logistic intercept with peer log odds as offset."""
    offset = logit(base)
    bias = np.zeros((*observed.shape[:-1], 1))
    # Each bin has K trials. Minimize summed logistic loss + bias**2/2.
    for _ in range(30):
        p = expit(offset + bias)
        gradient = (K * p - observed).sum(axis=-1, keepdims=True) + bias
        curvature = (K * p * (1 - p)).sum(axis=-1, keepdims=True) + 1
        if np.max(np.abs(gradient)) < 1e-10:
            return p
        bias -= gradient / curvature
    raise RuntimeError("Logistic intercept failed to converge")


def brier(p, yes, n):
    """Mean squared error of predicted probability of a reader answering 'yes'."""
    return ((yes * (1 - p)**2 + (n - yes) * p**2) / n).mean(axis=-1)


def peer_rates(counts):
    """Jeffreys-smoothed reference rates, excluding each target reader in turn."""
    return (counts.sum(axis=0) - counts + 0.5) / ((len(counts) - 1) * N + 1)


def experiment(groups, pre, post):
    # Leave this reader out of the reference pool; use only the other 20 pre-tests.
    # The reference bin is known in the curated question bank. Even the 4/8 bin
    # has observable reader answers; we predict the choice, never a diagnosis.
    peer = peer_rates(pre)
    rng = np.random.default_rng(SEED)
    # Randomly sample K answers per bin without replacement. With binary calls and
    # no item features the hypergeometric count is equivalent to sampling rows.
    calibration = rng.hypergeometric(pre, N - pre, K, size=(REPEATS, *pre.shape))
    shift = (calibration / K - peer).mean(axis=-1, keepdims=True)
    rule = np.clip(peer + shift, 0, 1)
    logistic = personalize(peer, calibration)
    print(f"\n{REPEATS} stratified splits, seed {SEED}; {10*K} calibration answers each.")
    print("Brier scores for predicting reader choices (lower is better).")
    for title, target, trials, keep in [
        ("Remaining pre-test", pre - calibration, N - K, slice(None)),
        ("All post-tests", post, N, slice(None)),
        ("Post: practice arms", post, N, groups != "G3"),
        ("Post: controls", post, N, groups == "G3"),
    ]:
        # Average resamples within readers first. Repeats do not increase sample size.
        scores = [np.broadcast_to(brier(p, target, trials), (REPEATS, len(pre)))
                  .mean(axis=0)[keep] for p in (peer, rule, logistic)]
        a, b, c = [s.mean() for s in scores]
        size = len(scores[0])
        print(f"{title} (n={size}): peer {a:.5f}, additive rule {b:.5f}, "
              f"logistic {c:.5f}; relative reduction vs peer {1-c/a:.2%}; "
              f"logistic better than peer for {sum(scores[2] < scores[0])}/{size}")

    # Post hoc follow-up. Would refreshing the bias after practice help? Compare
    # on the SAME 450 post-test answers, including a peer reference that knows
    # the response distribution of the other 12 trainees after practice.
    studied = groups != "G3"
    followup = post[studied]
    refresh = rng.hypergeometric(followup, N - followup, K, size=(REPEATS, *followup.shape))
    current = peer_rates(followup)
    updated = personalize(current, refresh)
    current_rule = np.clip(current + (refresh / K - current).mean(axis=-1, keepdims=True), 0, 1)
    print("\nExploratory refresh, practice arms only, 450 held-out post-test answers/reader:")
    for name, p in [("Original peer", peer[studied]), ("Frozen logistic", logistic[:, studied]),
                    ("Refit bias on original peer", personalize(peer[studied], refresh)),
                    ("Post-training peer", current), ("Post-training peer + additive", current_rule),
                    ("Post-training peer + refit logistic", updated)]:
        scores = brier(p, followup - refresh, N - K).mean(axis=0)
        print(f"  {name:36s} {scores.mean():.5f}")
    print("Exploratory simulation: no known patient split, no training intervention tested.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        source = Path(sys.argv[1])
    else:
        with urlopen(URL, timeout=40) as response:
            source = BytesIO(response.read())
    cohort = load_counts(source)
    describe(*cohort)
    experiment(*cohort)
