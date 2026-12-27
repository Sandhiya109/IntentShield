"""Evaluate the saved IntentShield model on the unseen held-out test split.

Ensures strict separation from training data:
- Reconstructs the exact held-out grouped test set recorded in `model_metadata.json`.
- Verifies zero group_id overlap and zero exact text overlap between train and test.
- Reports TF-IDF cosine similarity statistics to audit synthetic similarity.
- Computes multi-label metrics, per-category classification reports, confusion
  matrices, false positive / false negative breakdowns, and normal/hard-negative
  false-alarm counts.
- Explicitly notes that results measure performance on the SYNTHETIC test set
  and do not establish real-world accuracy.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    hamming_loss,
    precision_score,
    recall_score,
)
from sklearn.metrics.pairwise import cosine_similarity

from .config import (
    CATEGORIES,
    CLASSIFIER_PATH,
    DATASET_PATH,
    LABEL_BINARIZER_PATH,
    METADATA_PATH,
    MODELS_DIR,
    NEGATION_SCOPE_WINDOW,
    SYNTHETIC_DATA_DISCLAIMER,
    VECTORIZER_PATH,
)
from .text_preprocessor import preprocess_for_model
from .train_model import _rows_to_label_tuples, load_dataset


def evaluate_saved_model(
    dataset_path: Path = DATASET_PATH,
    models_dir: Path = MODELS_DIR,
    save_report: bool = True,
) -> Dict[str, Any]:
    """Load persisted model artifacts and evaluate on the unseen grouped test set."""
    classifier = joblib.load(models_dir / CLASSIFIER_PATH.name)
    vectorizer = joblib.load(models_dir / VECTORIZER_PATH.name)
    label_binarizer = joblib.load(models_dir / LABEL_BINARIZER_PATH.name)

    with (models_dir / METADATA_PATH.name).open("r", encoding="utf-8") as fp:
        metadata = json.load(fp)

    categories: List[str] = list(label_binarizer.classes_)
    thresholds: Dict[str, float] = metadata["thresholds"]

    df = load_dataset(dataset_path)
    test_group_set = set(metadata["test_group_ids"])
    train_group_set = set(metadata["train_group_ids"])

    # Strict leakage checks
    overlap_groups = train_group_set & test_group_set
    if overlap_groups:
        raise ValueError(f"Data leakage detected: overlapping group_ids={sorted(overlap_groups)[:5]}")

    train_mask = df["group_id"].astype(str).isin(train_group_set)
    test_mask = df["group_id"].astype(str).isin(test_group_set)

    df_train = df[train_mask].reset_index(drop=True)
    df_test = df[test_mask].reset_index(drop=True)

    train_norm_texts = set(df_train["text"].str.lower().str.replace(r"\s+", " ", regex=True))
    test_norm_texts = set(df_test["text"].str.lower().str.replace(r"\s+", " ", regex=True))
    overlap_texts = train_norm_texts & test_norm_texts
    if overlap_texts:
        raise ValueError(f"Data leakage detected: {len(overlap_texts)} exact text overlaps!")

    # Preprocess and vectorize test (and train only for similarity audit)
    neg_window = int(metadata.get("negation_scope_window", NEGATION_SCOPE_WINDOW))
    X_train_audit = vectorizer.transform(
        [preprocess_for_model(t, negation_window=neg_window) for t in df_train["text"].tolist()]
    )
    X_test = vectorizer.transform(
        [preprocess_for_model(t, negation_window=neg_window) for t in df_test["text"].tolist()]
    )
    y_test = label_binarizer.transform(_rows_to_label_tuples(df_test))

    sim_matrix = cosine_similarity(X_test, X_train_audit)
    max_sims = sim_matrix.max(axis=1)

    y_probs = classifier.predict_proba(X_test)
    y_pred = np.zeros_like(y_test, dtype=int)
    for col_idx, category in enumerate(categories):
        y_pred[:, col_idx] = (y_probs[:, col_idx] >= thresholds[category]).astype(int)

    # Multi-label aggregate metrics
    subset_accuracy = float(accuracy_score(y_test, y_pred))
    h_loss = float(hamming_loss(y_test, y_pred))
    hamming_accuracy = 1.0 - h_loss

    agg_metrics = {
        "subset_exact_match_accuracy": round(subset_accuracy, 4),
        "hamming_loss": round(h_loss, 4),
        "hamming_accuracy": round(hamming_accuracy, 4),
        "micro_precision": round(float(precision_score(y_test, y_pred, average="micro", zero_division=0)), 4),
        "micro_recall": round(float(recall_score(y_test, y_pred, average="micro", zero_division=0)), 4),
        "micro_f1": round(float(f1_score(y_test, y_pred, average="micro", zero_division=0)), 4),
        "macro_precision": round(float(precision_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "macro_recall": round(float(recall_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "macro_f1": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "weighted_precision": round(float(precision_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        "weighted_recall": round(float(recall_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        "weighted_f1": round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
        "samples_f1": round(float(f1_score(y_test, y_pred, average="samples", zero_division=0)), 4),
    }

    # Note: samples_f1 treats true-empty == pred-empty as 0 in sklearn; also track all-zero specificity
    normal_mask = (y_test.sum(axis=1) == 0)
    normal_total = int(normal_mask.sum())
    normal_false_alarms = int((y_pred[normal_mask].sum(axis=1) > 0).sum()) if normal_total else 0

    hard_neg_mask = (df_test["example_type"].to_numpy() == "hard_negative")
    hard_neg_total = int(hard_neg_mask.sum())
    hard_neg_false_alarms = int((y_pred[hard_neg_mask].sum(axis=1) > 0).sum()) if hard_neg_total else 0

    per_category: Dict[str, Any] = {}
    false_positives: List[Dict[str, Any]] = []
    false_negatives: List[Dict[str, Any]] = []

    print("=" * 72)
    print("INTENTSHIELD AI/NLP MODEL EVALUATION (SYNTHETIC HELD-OUT TEST SET)")
    print("=" * 72)
    print(f"DISCLAIMER: {SYNTHETIC_DATA_DISCLAIMER}")
    print("-" * 72)
    print(f"Train/Val rows: {len(df_train)} | Held-out Test rows: {len(df_test)}")
    print(f"Group overlap: {len(overlap_groups)} | Exact text overlap: {len(overlap_texts)}")
    print(
        f"Test-to-train TF-IDF cosine similarity: "
        f"mean={float(max_sims.mean()):.3f}, p95={float(np.percentile(max_sims, 95)):.3f}, max={float(max_sims.max()):.3f}"
    )
    print("-" * 72)
    print("Multi-label Aggregate Metrics:")
    for key, val in agg_metrics.items():
        print(f"  {key:<30}: {val:.4f}")
    print(
        f"  Normal/ambiguous test rows    : {normal_total} "
        f"(false alarms: {normal_false_alarms})"
    )
    print(
        f"  Hard-negative test rows       : {hard_neg_total} "
        f"(false alarms: {hard_neg_false_alarms})"
    )
    print("-" * 72)

    for col_idx, category in enumerate(categories):
        yt = y_test[:, col_idx]
        yp = y_pred[:, col_idx]
        pr = y_probs[:, col_idx]
        cm = confusion_matrix(yt, yp, labels=[0, 1])
        tn, fp, fn, tp = (int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1]))
        report_dict = classification_report(
            yt, yp, labels=[0, 1], target_names=["absent", "present"], output_dict=True, zero_division=0
        )

        per_category[category] = {
            "threshold": thresholds[category],
            "support_positive": int(yt.sum()),
            "support_negative": int((yt == 0).sum()),
            "confusion_matrix": {"tn": tn, "fp": fp, "fn": fn, "tp": tp},
            "precision": round(float(precision_score(yt, yp, zero_division=0)), 4),
            "recall": round(float(recall_score(yt, yp, zero_division=0)), 4),
            "f1": round(float(f1_score(yt, yp, zero_division=0)), 4),
            "false_positive_rate": round(fp / max(fp + tn, 1), 4),
            "false_negative_rate": round(fn / max(fn + tp, 1), 4),
            "classification_report": report_dict,
        }

        print(f"\nCategory: {category} (threshold={thresholds[category]:.2f})")
        print(f"  Confusion Matrix -> TN={tn}, FP={fp}, FN={fn}, TP={tp}")
        print(
            classification_report(
                yt, yp, labels=[0, 1], target_names=["absent", "present"], digits=4, zero_division=0
            )
        )

        for row_idx in range(len(df_test)):
            if yt[row_idx] == 0 and yp[row_idx] == 1:
                false_positives.append(
                    {
                        "category": category,
                        "probability": round(float(pr[row_idx]), 4),
                        "threshold": thresholds[category],
                        "example_type": str(df_test.loc[row_idx, "example_type"]),
                        "text": str(df_test.loc[row_idx, "text"]),
                    }
                )
            elif yt[row_idx] == 1 and yp[row_idx] == 0:
                false_negatives.append(
                    {
                        "category": category,
                        "probability": round(float(pr[row_idx]), 4),
                        "threshold": thresholds[category],
                        "example_type": str(df_test.loc[row_idx, "example_type"]),
                        "text": str(df_test.loc[row_idx, "text"]),
                    }
                )

    print("-" * 72)
    print(f"Total False Positives across labels: {len(false_positives)}")
    for item in false_positives:
        print(
            f"  [FP] {item['category']} (p={item['probability']:.3f} >= {item['threshold']:.2f}, "
            f"{item['example_type']}): {item['text']}"
        )

    print(f"\nTotal False Negatives across labels: {len(false_negatives)}")
    for item in false_negatives:
        print(
            f"  [FN] {item['category']} (p={item['probability']:.3f} < {item['threshold']:.2f}, "
            f"{item['example_type']}): {item['text']}"
        )
    print("=" * 72)

    evaluation_summary: Dict[str, Any] = {
        "disclaimer": SYNTHETIC_DATA_DISCLAIMER,
        "dataset_path": str(dataset_path.name),
        "train_val_rows": int(len(df_train)),
        "held_out_test_rows": int(len(df_test)),
        "leakage_audit": {
            "group_id_overlap": len(overlap_groups),
            "exact_text_overlap": len(overlap_texts),
            "max_cosine_similarity_mean": round(float(max_sims.mean()), 4),
            "max_cosine_similarity_p95": round(float(np.percentile(max_sims, 95)), 4),
            "max_cosine_similarity_max": round(float(max_sims.max()), 4),
        },
        "aggregate_metrics": agg_metrics,
        "negative_row_audit": {
            "all_normal_and_hard_negative_rows": normal_total,
            "all_normal_false_alarms": normal_false_alarms,
            "hard_negative_rows": hard_neg_total,
            "hard_negative_false_alarms": hard_neg_false_alarms,
        },
        "per_category": per_category,
        "false_positives": false_positives,
        "false_negatives": false_negatives,
    }

    if save_report:
        report_path = models_dir / "evaluation_report.json"
        with report_path.open("w", encoding="utf-8") as fp:
            json.dump(evaluation_summary, fp, indent=2)
        print(f"Saved detailed evaluation report to {report_path}")

    return evaluation_summary


if __name__ == "__main__":
    evaluate_saved_model()
