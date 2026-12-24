"""Train the model, choose cut-offs on the validation set, report on the test set, export for the browser.

Usage: python train/train.py      (needs Train.csv, Val.csv and Test.csv in data/, see data/README.md)
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score
from sklearn.multiclass import OneVsRestClassifier

from features import features

ROOT = Path(__file__).resolve().parent.parent
LABELS = ["Love", "Joy", "Surprise", "Anger", "Sadness", "Fear"]
MAX_FEATURES = 24000


def load():
    parts = {s: pd.read_csv(ROOT / "data" / f"{s}.csv") for s in ("Train", "Val", "Test")}
    for d in parts.values():                      # the two column names are swapped, see check_labels.py
        d.rename(columns={"Anger": "Sadness", "Sadness": "Anger"}, inplace=True)
    key = {s: d.Data.astype(str).str.normalize("NFC").str.split().str.join(" ") for s, d in parts.items()}
    held_out = set(key["Val"]) | set(key["Test"])
    leaked = key["Train"].isin(held_out)          # the same comment must not be in two parts
    print(f"Removed {leaked.sum()} training comments that also appear in validation or test")
    parts["Train"] = parts["Train"][~leaked]
    return parts


def fit(train, vocabulary=None, **kinds):
    vec = TfidfVectorizer(analyzer=lambda t: [f for f, _ in features(t, **kinds)], sublinear_tf=True,
                          min_df=3 if vocabulary is None else 1, vocabulary=vocabulary)
    x = vec.fit_transform(train.Data)
    clf = OneVsRestClassifier(LogisticRegression(C=1, class_weight="balanced", solver="liblinear"))
    return vec, clf.fit(x, train[LABELS].values)


def cutoffs(p, y):
    grid = np.arange(0.05, 0.96, 0.01)
    return np.array([grid[np.argmax([f1_score(y[:, k], p[:, k] >= t, zero_division=0) for t in grid])]
                     for k in range(len(LABELS))])


def macro(y, guess):
    return round(float(f1_score(y, guess, average="macro", zero_division=0)), 3)


def main():
    parts = load()
    y_val, y_test = parts["Val"][LABELS].values, parts["Test"][LABELS].values

    vec, clf = fit(parts["Train"])
    weights = np.vstack([e.coef_[0] for e in clf.estimators_])
    keep = np.argsort(-np.abs(weights).max(axis=0))[:MAX_FEATURES]
    names = sorted(vec.get_feature_names_out()[keep])
    vec, clf = fit(parts["Train"], vocabulary=names)

    cut = cutoffs(clf.predict_proba(vec.transform(parts["Val"].Data)), y_val)
    guess = clf.predict_proba(vec.transform(parts["Test"].Data)) >= cut

    wvec, wclf = fit(parts["Train"], chars=False)
    wcut = cutoffs(wclf.predict_proba(wvec.transform(parts["Val"].Data)), y_val)
    words_only = wclf.predict_proba(wvec.transform(parts["Test"].Data)) >= wcut
    rate = parts["Train"][LABELS].mean().values
    random = np.mean([f1_score(y_test, np.random.default_rng(s).random(y_test.shape) < rate,
                               average="macro", zero_division=0) for s in range(20)])

    metrics = {
        "test_comments": len(y_test), "train_comments": len(parts["Train"]), "features": len(names),
        "macro_f1": {"model": macro(y_test, guess), "words_only": macro(y_test, words_only),
                     "always_yes": macro(y_test, np.ones_like(y_test)), "random": round(float(random), 3)},
        "per_emotion": {l: {"f1": round(float(f1_score(y_test[:, k], guess[:, k])), 3),
                            "precision": round(float(precision_score(y_test[:, k], guess[:, k])), 3),
                            "recall": round(float(recall_score(y_test[:, k], guess[:, k])), 3),
                            "train_examples": int(parts["Train"][l].sum()),
                            "test_examples": int(y_test[:, k].sum())} for k, l in enumerate(LABELS)},
    }
    (ROOT / "docs" / "metrics.json").write_text(json.dumps(metrics, indent=1))
    print(json.dumps(metrics, indent=1))

    weights = np.vstack([e.coef_[0] for e in clf.estimators_])
    model = {"labels": LABELS, "cutoffs": [round(float(c), 2) for c in cut],
             "bias": [round(float(e.intercept_[0]), 4) for e in clf.estimators_],
             "names": "\n".join(names), "idf": [round(float(v), 2) for v in vec.idf_],
             "weights": [[int(v) for v in np.round(row * 100)] for row in weights]}
    out = ROOT / "docs" / "model.json"
    out.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")))
    print("Browser model:", round(out.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    main()
