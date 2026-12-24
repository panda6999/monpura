"""Are the Anger and Sadness columns in EmoNoBa swapped?

If the names are right, comments with grief words should mostly be marked Sadness and comments
with outrage words mostly Anger. The published files show the opposite in all three parts.

Usage: python train/check_labels.py
"""
import unicodedata
from pathlib import Path

import pandas as pd

DATA = Path(__file__).resolve().parent.parent / "data"
GRIEF = ["কষ্ট", "দুঃখ", "কান্না", "কাঁদ", "চোখে পানি", "বেদনা", "মিস করি"]
OUTRAGE = ["চোর", "দালাল", "দুর্নীতি", "ফালতু", "লজ্জা", "মিথ্যা", "শাস্তি", "বয়কট"]


def nfc(t):
    return unicodedata.normalize("NFC", str(t))


print(f"{'part':6} {'words':8} {'comments':>8} {'Anger column':>13} {'Sadness column':>15}")
for part in ("Train", "Val", "Test"):
    d = pd.read_csv(DATA / f"{part}.csv")
    text = d.Data.map(nfc)
    for name, words in (("grief", GRIEF), ("outrage", OUTRAGE)):
        hit = text.map(lambda t: any(nfc(w) in t for w in words))
        print(f"{part:6} {name:8} {hit.sum():8} {d[hit].Anger.mean():13.0%} {d[hit].Sadness.mean():15.0%}")
