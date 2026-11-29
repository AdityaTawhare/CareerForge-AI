"""
Phase 19 — User Study & Roadmap Usefulness Calculator
Computes official Brooke (1996) System Usability Scale (SUS) scores and
4-dimension Roadmap Usefulness averages + std dev.
Supports pilot template validation and real classmate CSV/JSON form imports.
Run:  python -m evals.eval_user_study   (from ai-service/)
"""

import json
import math
import statistics
from pathlib import Path
from typing import List

DATASET = Path(__file__).parent / "datasets" / "user_study" / "pilot_study.json"
RESULTS = Path(__file__).parent / "results" / "user_study_results.json"


def compute_sus_score(items: List[int]) -> float:
    """
    Brooke (1996) SUS scoring formula on 10 Likert items (1-5):
      - Odd items (index 0, 2, 4, 6, 8): score - 1
      - Even items (index 1, 3, 5, 7, 9): 5 - score
      - Total = sum * 2.5 -> range [0, 100]
    """
    if len(items) != 10:
        raise ValueError(f"Expected 10 SUS items, got {len(items)}")
    total = 0
    for idx, val in enumerate(items):
        clamped = max(1, min(5, int(val)))
        if idx % 2 == 0:  # Odd question number (1, 3, 5, 7, 9)
            total += clamped - 1
        else:             # Even question number (2, 4, 6, 8, 10)
            total += 5 - clamped
    return round(total * 2.5, 2)


def bangor_grade(sus: float) -> str:
    if sus >= 80.3: return "A (Excellent)"
    if sus >= 74.0: return "B (Good)"
    if sus >= 68.0: return "C (Above Average / OK)"
    if sus >= 51.0: return "D (Below Average)"
    return "F (Poor)"


def run_evaluation(dataset_path: Path = DATASET):
    with open(dataset_path, encoding="utf-8") as f:
        data = json.load(f)

    sus_scores = []
    for resp in data.get("sus_responses", []):
        score = compute_sus_score(resp["items"])
        sus_scores.append({
            "participant_id": resp["participant_id"],
            "branch": resp.get("branch", "CE"),
            "sus_score": score,
        })

    raw_scores = [r["sus_score"] for r in sus_scores]
    n_sus = len(raw_scores)
    mean_sus = round(statistics.mean(raw_scores), 2) if n_sus else 0.0
    median_sus = round(statistics.median(raw_scores), 2) if n_sus else 0.0
    std_sus = round(statistics.stdev(raw_scores), 2) if n_sus > 1 else 0.0

    # Distribution buckets
    buckets = {
        "<50": sum(1 for s in raw_scores if s < 50),
        "50-67.9": sum(1 for s in raw_scores if 50 <= s < 68),
        "68-79.9": sum(1 for s in raw_scores if 68 <= s < 80),
        "80+": sum(1 for s in raw_scores if s >= 80),
    }

    # Roadmap usefulness (1-5 ratings)
    rm_rows = data.get("roadmap_ratings", [])
    rm_dims = ["relevance", "completeness", "feasibility", "resource_quality"]
    roadmap_summary = {}
    for d in rm_dims:
        vals = [float(r[d]) for r in rm_rows if d in r]
        roadmap_summary[d] = {
            "mean": round(statistics.mean(vals), 2) if vals else 0.0,
            "std": round(statistics.stdev(vals), 2) if len(vals) > 1 else 0.0,
            "n": len(vals),
        }

    overall_rm_mean = round(
        sum(roadmap_summary[d]["mean"] for d in rm_dims) / len(rm_dims), 2
    ) if rm_rows else 0.0

    output = {
        "study_type": data.get("metadata", {}).get("study_type", "pilot_benchmark"),
        "note": data.get("metadata", {}).get("note", ""),
        "sus": {
            "participants": n_sus,
            "mean": mean_sus,
            "median": median_sus,
            "std_dev": std_sus,
            "min": min(raw_scores) if raw_scores else 0,
            "max": max(raw_scores) if raw_scores else 0,
            "benchmark_threshold": 68.0,
            "grade": bangor_grade(mean_sus),
            "distribution": buckets,
            "per_participant": sus_scores,
        },
        "roadmap_usefulness": {
            "reviewers": len(rm_rows),
            "overall_mean_out_of_5": overall_rm_mean,
            "per_dimension": roadmap_summary,
        },
        "qualitative_themes": data.get("qualitative_themes", []),
    }

    RESULTS.parent.mkdir(parents=True, exist_ok=True)
    with open(RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print("=" * 64)
    print("USER STUDY (SUS) & ROADMAP USEFULNESS RESULTS")
    print("=" * 64)
    print(f"Origin: {output['study_type']} | N_SUS={n_sus}, N_Roadmap={len(rm_rows)}\n")
    print(f"  Mean SUS:   {mean_sus} / 100  (Median={median_sus}, SD={std_sus}) -> {bangor_grade(mean_sus)}")
    print(f"  Buckets:    {buckets}")
    print("\nRoadmap Usefulness (1-5 scale):")
    for d in rm_dims:
        r = roadmap_summary[d]
        print(f"  {d:18s}: {r['mean']:.2f} +/- {r['std']:.2f} (n={r['n']})")
    print(f"\nResults saved to: {RESULTS}")
    return output


if __name__ == "__main__":
    run_evaluation()

