# Monpura (মনপুরা)

**Write in Bangla and see which emotions a machine learning model finds, word by word.**

**Try it:** https://habibulbashar-dev.github.io/monpura/

![Monpura reading a happy sentence](docs/preview.png)

In Bangla, *mon* means mind or heart, and Monpura is also an island in Bangladesh. A small character changes its face with the feeling, each word takes the colour of the emotion it pushes towards, and you can keep a mood diary. The model runs inside the browser, so nothing you write leaves your device.

## Results

Tested on 2,272 comments the model had never seen:

| Emotion | F1-score | Training examples |
|---|---|---|
| Anger | 0.66 | 4,569 |
| Joy | 0.66 | 8,292 |
| Sadness | 0.53 | 3,540 |
| Love | 0.47 | 3,779 |
| Surprise | 0.36 | 847 |
| Fear | 0.28 | 279 |
| **Average** | **0.49** | |

For comparison, the same model with words only scores 0.47, always answering "yes" scores 0.31, and random guessing scores 0.19.

The dataset's authors report 42.81 (0.43) for their best system. The label counts in my copy differ slightly from their paper, and I tune a cut-off for each emotion, so the two numbers are close but not strictly comparable.

## A labelling error in the data

The Anger and Sadness columns appear to be swapped in the files I used:

| Training comments with... | Marked "Anger" | Marked "Sadness" |
|---|---|---|
| grief words (কষ্ট, দুঃখ, কান্না...) | 73% | 7% |
| outrage words (চোর, দুর্নীতি, শাস্তি...) | 14% | 88% |

The validation and test files show the same pattern. The training script corrects it. Run `python train/check_labels.py` to repeat the check. I used a copy of the dataset from another repository, so please check the official download too before relying on this.

## How it works

1. **Features:** words, word pairs, and runs of 3 to 5 letters inside each word, weighted with TF-IDF. The letter runs help with Bangla spelling variations and word endings.
2. **Model:** one logistic regression per emotion, because a comment can hold several emotions. The 24,000 most useful features are kept.
3. **Cut-offs:** chosen on the validation set only. The test set is used once, for the final score.
4. **Browser:** the model is a 1 MB file. `docs/model.js` repeats the Python steps, and a test checks that both give the same answer on every test comment.
5. **Colours:** in a linear model, each feature's push can be added up per word, so the colours show the model's real reasoning.

## Known limits

- It misreads some simple sentences. "আমার খুব রাগ হচ্ছে" (I am very angry) comes out as sadness.
- Negation is weak: "ভালো লাগছে না" still pushes a little towards joy.
- Training data is social media comments, so diary-style writing is less familiar to it.
- It reads Bangla script only, not Banglish.
- It is a language experiment, not a health tool.

**Next steps:** compare with a fine-tuned BanglaBERT, add negation features, support Banglish.

## Run it

```
python -m http.server -d docs        # open http://localhost:8000
```

To train it again, put the dataset in `data/` (see `data/README.md`), then:

```
pip install -r requirements.txt
python train/train.py
python -m pytest tests               # also needs Node.js
```

## Credits

Project by [Md Habibul Bashar](https://mdhabibulbashar.netlify.app).

Data: Islam, Yuvraz, Islam and Hassan, [EmoNoBa: A Dataset for Analyzing Fine-Grained Emotions on Noisy Bangla Texts](https://aclanthology.org/2022.aacl-short.17/), AACL-IJCNLP 2022, CC BY 4.0. The comments themselves are not included here.

Code: MIT licence.
