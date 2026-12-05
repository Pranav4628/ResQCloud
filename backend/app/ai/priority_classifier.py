"""
Emergency Priority Classification module.

Uses a scikit-learn text classification pipeline (TF-IDF vectorizer +
Logistic Regression) trained on a small curated dataset of disaster
descriptions to predict a priority level: LOW, MEDIUM, HIGH, CRITICAL.

The category is folded into the text features (as a prefix token) so the
model can learn category-specific patterns too. A lightweight rule-based
keyword boost is applied on top of the ML prediction to guarantee that
clearly life-threatening language (e.g. "trapped", "not breathing",
"collapsed") is never under-classified — this hybrid approach is common
in real emergency triage systems and also makes the behaviour explainable
for a viva demonstration.
"""
import re
from typing import Tuple

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from app.ai.training_data import TRAINING_SAMPLES

PRIORITY_ORDER = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]

CRITICAL_KEYWORDS = [
    "not breathing", "unconscious", "trapped", "collapsed", "drowning",
    "buried", "sinking", "explosion", "bleeding heavily", "dying",
    "life threatening", "severe burns", "multiple deaths", "swept away",
]

HIGH_KEYWORDS = [
    "severe", "urgent", "spreading", "injured", "injury", "fracture",
    "evacuate", "evacuation", "rising", "stranded", "damage", "risk",
    "chest pain", "labor",
]


def _combine_text(category: str, description: str) -> str:
    return f"category_{category.lower()} {description.lower()}"


class PriorityClassifier:
    def __init__(self):
        self.pipeline = Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=1, stop_words="english")),
            ("clf", LogisticRegression(max_iter=1000)),
        ])
        self._train()

    def _train(self):
        texts = [_combine_text(cat, desc) for cat, desc, label in TRAINING_SAMPLES]
        labels = [label for cat, desc, label in TRAINING_SAMPLES]
        self.pipeline.fit(texts, labels)

    def _keyword_boost(self, description: str, predicted: str) -> Tuple[str, float]:
        text = description.lower()
        for kw in CRITICAL_KEYWORDS:
            if kw in text:
                return "CRITICAL", 0.97
        for kw in HIGH_KEYWORDS:
            if kw in text:
                idx_pred = PRIORITY_ORDER.index(predicted)
                idx_high = PRIORITY_ORDER.index("HIGH")
                if idx_pred < idx_high:
                    return "HIGH", 0.85
        return predicted, None

    def predict(self, category: str, description: str) -> dict:
        text = _combine_text(category, description)
        predicted = self.pipeline.predict([text])[0]
        proba = self.pipeline.predict_proba([text])[0]
        classes = self.pipeline.named_steps["clf"].classes_
        confidence = float(max(proba))

        boosted, boost_conf = self._keyword_boost(description, predicted)
        if boost_conf is not None:
            final_priority = boosted
            confidence = boost_conf
            reason = "keyword-rule-boost"
        else:
            final_priority = predicted
            reason = "ml-model"

        return {
            "priority": final_priority,
            "confidence": round(confidence, 3),
            "method": reason,
            "model_scores": {cls: round(float(p), 3) for cls, p in zip(classes, proba)},
        }


# Singleton instance loaded once at app startup
priority_classifier = PriorityClassifier()
