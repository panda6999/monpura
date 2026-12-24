"""Turn Bangla text into features. docs/model.js holds the same steps in JavaScript.

tests/test_parity.py checks that both give identical scores, so change them together.
"""
import re
import unicodedata

TOKEN = re.compile(r"[\u0980-\u09FF\u200c\u200d]+|[a-z]+|[!?]+|[\u2600-\u27BF\U0001F300-\U0001FAFF]")
JOINERS = re.compile("[\u200c\u200d]")


def tokenize(text):
    text = unicodedata.normalize("NFC", str(text)).lower()
    out = []
    for t in TOKEN.findall(text):
        t = JOINERS.sub("", t)
        if t and t != "\u0964":
            out.append(t[0] if t[0] in "!?" else t)
    return out


def features(text, words=True, chars=True):
    """Return a list of (feature, word positions it covers)."""
    tokens = tokenize(text)
    out = []
    for i, t in enumerate(tokens):
        if words:
            out.append(("w:" + t, (i,)))
            if i + 1 < len(tokens):
                out.append(("w:" + t + " " + tokens[i + 1], (i, i + 1)))
        if chars and len(t) > 1:
            padded = "_" + t + "_"
            for n in (3, 4, 5):
                for j in range(len(padded) - n + 1):
                    out.append(("c:" + padded[j:j + n], (i,)))
    return out
