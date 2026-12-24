"""The browser code and the Python code must give the same answer. Run: python -m pytest tests"""
import json
import math
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "train"))
from features import features, tokenize  # noqa: E402

MODEL = json.loads((ROOT / "docs" / "model.json").read_text())
INDEX = {n: i for i, n in enumerate(MODEL["names"].split("\n"))}
SAMPLES = ["আমি আজ খুব খুশি", "মনটা খুব খারাপ, কিছুই ভালো লাগছে না।", "এত রাগ হচ্ছে কেন!!", "ওয়াও! এটা আশা করিনি 😮",
           "তোমাকে অনেক ভালোবাসি ❤️", "রাতে একা থাকতে ভয় লাগে", "", "hello", "পড়া বড় কঠিন"]


def python_scores(text):
    counts = Counter(INDEX[f] for f, _ in features(text) if f in INDEX)
    values = {i: (1 + math.log(c)) * MODEL["idf"][i] for i, c in counts.items()}
    norm = math.sqrt(sum(v * v for v in values.values())) or 1
    return [1 / (1 + math.exp(-(b + sum(v / norm * w[i] / 100 for i, v in values.items()))))
            for b, w in zip(MODEL["bias"], MODEL["weights"])]


def browser_scores(texts):
    run = subprocess.run(["node", str(ROOT / "tests" / "score.js")], input=json.dumps(texts),
                         capture_output=True, text=True, check=True)
    return json.loads(run.stdout)


def texts():
    test = ROOT / "data" / "Test.csv"
    if test.exists():
        import pandas as pd
        return SAMPLES + pd.read_csv(test).Data.astype(str).tolist()
    return SAMPLES


def test_browser_matches_python():
    batch = texts()
    for text, got in zip(batch, browser_scores(batch)):
        assert all(abs(a - b) < 1e-9 for a, b in zip(python_scores(text), got)), text


def test_tokenizer():
    assert tokenize("আমি, খুশি!!!") == ["আমি", "খুশি", "!"]


def test_clear_sentences():
    want = ["Joy", "Sadness", "Anger", None, "Love", "Fear"]
    for text, label, row in zip(SAMPLES, want, browser_scores(SAMPLES)):
        if label:
            k = MODEL["labels"].index(label)
            assert row[k] >= MODEL["cutoffs"][k], f"{text}: {label} not found"
