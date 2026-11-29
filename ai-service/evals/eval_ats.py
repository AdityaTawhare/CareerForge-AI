"""
Phase 19 — ATS Score Sanity Check (Real ATS Scorer Execution)
Runs app.services.ats_scorer.analyze_resume_ats() on 20 manually rated resumes
and computes Pearson correlation, Spearman rank correlation, MAE, and RMSE.
Run:  python -m evals.eval_ats   (from ai-service/)
"""

import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.ats_scorer import analyze_resume_ats

DATASET = Path(__file__).parent / "datasets" / "ats_ratings" / "ratings.json"
RESULTS = Path(__file__).parent / "results" / "ats_results.json"


def pearson_correlation(x: list, y: list) -> float:
    n = len(x)
    if n == 0:
        return 0.0
    mean_x = sum(x) / n
    mean_y = sum(y) / n
    cov = sum((xi - mean_x) * (yi - mean_y) for xi, yi in zip(x, y))
    std_x = math.sqrt(sum((xi - mean_x) ** 2 for xi in x))
    std_y = math.sqrt(sum((yi - mean_y) ** 2 for yi in y))
    if std_x == 0 or std_y == 0:
        return 0.0
    return round(cov / (std_x * std_y), 4)


def spearman_correlation(x: list, y: list) -> float:
    """Spearman rank correlation handling ties via average ranks."""
    def _rank(vals):
        indexed = sorted(enumerate(vals), key=lambda p: p[1])
        ranks = [0.0] * len(vals)
        i = 0
        while i < len(indexed):
            j = i
            while j + 1 < len(indexed) and indexed[j + 1][1] == indexed[i][1]:
                j += 1
            avg_rank = (i + j) / 2.0 + 1.0
            for k in range(i, j + 1):
                ranks[indexed[k][0]] = avg_rank
            i = j + 1
        return ranks

    return pearson_correlation(_rank(x), _rank(y))


def mean_absolute_error(x: list, y: list) -> float:
    return round(sum(abs(a - b) for a, b in zip(x, y)) / len(x), 4)


def root_mean_squared_error(x: list, y: list) -> float:
    return round(math.sqrt(sum((a - b) ** 2 for a, b in zip(x, y)) / len(x)), 4)


def run_evaluation():
    with open(DATASET, encoding="utf-8") as f:
        dataset = json.load(f)

    human_scores = []
    ai_scores = []
    per_sample = []
    section_totals = {"format": 0, "keywords": 0, "impact": 0, "clarity": 0, "completeness": 0}

    for sample in dataset:
        human_norm = round(sample["human_score"] * 10, 1)
        ats_out = analyze_resume_ats(sample["resume_data"])
        ai_score = float(ats_out["overall_score"])

        human_scores.append(human_norm)
        ai_scores.append(ai_score)

        for k in section_totals:
            section_totals[k] += ats_out["section_scores"][k]

        per_sample.append({
            "id": sample["id"],
            "resume_id": sample["resume_id"],
            "human_score_normalized": human_norm,
            "ai_score": ai_score,
            "section_scores": ats_out["section_scores"],
            "issue_count": len(ats_out["issues"]),
            "diff": round(abs(human_norm - ai_score), 1),
        })

    n = len(dataset)
    pearson = pearson_correlation(human_scores, ai_scores)
    spearman = spearman_correlation(human_scores, ai_scores)
    mae = mean_absolute_error(human_scores, ai_scores)
    rmse = root_mean_squared_error(human_scores, ai_scores)

    summary = {
        "pearson_correlation": pearson,
        "spearman_correlation": spearman,
        "mean_absolute_error": mae,
        "rmse": rmse,
        "interpretation": (
            "strong" if pearson >= 0.7 else
            "moderate" if pearson >= 0.4 else
            "weak"
        ),
        "human_mean": round(sum(human_scores) / n, 2),
        "ai_mean": round(sum(ai_scores) / n, 2),
        "mean_section_scores": {k: round(v / n, 2) for k, v in section_totals.items()},
    }

    output = {
        "mode": "real_code_execution",
        "dataset_size": n,
        "summary": summary,
        "per_sample": per_sample,
    }

    RESULTS.parent.mkdir(parents=True, exist_ok=True)
    with open(RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print("=" * 64)
    print("ATS SCORE SANITY CHECK RESULTS (REAL ATS_SCORER EXECUTION)")
    print("=" * 64)
    print(f"Dataset size: {n} resumes\n")
    print(f"  Pearson correlation:  {pearson:.4f} ({summary['interpretation']})")
    print(f"  Spearman correlation: {spearman:.4f}")
    print(f"  Mean absolute error:  {mae:.2f} points (on 0-100 scale)")
    print(f"  RMSE:                 {rmse:.2f} points")
    print(f"  Human mean:           {summary['human_mean']:.1f}")
    print(f"  AI ATS mean:          {summary['ai_mean']:.1f}")
    print(f"\nResults saved to: {RESULTS}")
    return output


if __name__ == "__main__":
    run_evaluation()
