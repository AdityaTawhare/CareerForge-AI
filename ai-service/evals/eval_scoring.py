"""
Phase 19 — Interview Scoring Agreement (Cohen's Kappa & Weighted Kappa)
Compares:
  1. Human Inter-Rater Agreement (rater_1 vs rater_2 across 30 answers x 5 dimensions)
  2. Deterministic Rule Fallback Scorer (matching server/src/modules/mocks/mockService.js +
     keyword rubric signals) vs Averaged Human Scores
Run:  python -m evals.eval_scoring   (from ai-service/)
"""

import json
import math
import re
from pathlib import Path
from typing import Dict, List

DATASET = Path(__file__).parent / "datasets" / "human_scores" / "mock_answers.json"
RESULTS = Path(__file__).parent / "results" / "scoring_results.json"

DIMENSIONS = ["relevance", "depth", "communication", "structure", "confidence"]


def cohens_kappa(ratings_a: List[int], ratings_b: List[int], k: int = 11) -> float:
    """Compute unweighted Cohen's kappa for integer ratings (0-10 -> k=11 classes)."""
    n = len(ratings_a)
    if n == 0:
        return 0.0

    matrix = [[0] * k for _ in range(k)]
    for a, b in zip(ratings_a, ratings_b):
        matrix[max(0, min(k - 1, a))][max(0, min(k - 1, b))] += 1

    po = sum(matrix[i][i] for i in range(k)) / n
    pe = sum(
        (sum(matrix[i][j] for j in range(k)) * sum(matrix[j][i] for j in range(k))) / (n * n)
        for i in range(k)
    )
    if pe >= 1.0:
        return 1.0
    return round((po - pe) / (1.0 - pe), 4)


def weighted_kappa(ratings_a: List[int], ratings_b: List[int], k: int = 11) -> float:
    """Linear-weighted Cohen's kappa (penalizes off-by-1 errors much less than large gaps)."""
    n = len(ratings_a)
    if n == 0:
        return 0.0

    matrix = [[0] * k for _ in range(k)]
    for a, b in zip(ratings_a, ratings_b):
        matrix[max(0, min(k - 1, a))][max(0, min(k - 1, b))] += 1

    weights = [[abs(i - j) / (k - 1) for j in range(k)] for i in range(k)]
    po = sum(matrix[i][j] * weights[i][j] for i in range(k) for j in range(k)) / n

    row_sums = [sum(matrix[i]) for i in range(k)]
    col_sums = [sum(matrix[j][i] for j in range(k)) for i in range(k)]
    pe = sum(row_sums[i] * col_sums[j] * weights[i][j] for i in range(k) for j in range(k)) / (n * n)

    if pe == 0.0:
        return 1.0 if po == 0.0 else 0.0
    return round(1.0 - (po / pe), 4)


def pearson_r(x: list, y: list) -> float:
    n = len(x)
    if n == 0:
        return 0.0
    mx, my = sum(x) / n, sum(y) / n
    cov = sum((a - mx) * (b - my) for a, b in zip(x, y))
    sx = math.sqrt(sum((a - mx) ** 2 for a in x))
    sy = math.sqrt(sum((b - my) ** 2 for b in y))
    if sx == 0 or sy == 0:
        return 0.0
    return round(cov / (sx * sy), 4)


def mae(x: list, y: list) -> float:
    return round(sum(abs(a - b) for a, b in zip(x, y)) / len(x), 4) if x else 0.0


def evaluate_answer_deterministic(sample: dict) -> Dict[str, int]:
    """
    Deterministic answer rubric evaluator combining:
    - server/src/modules/mocks/mockService.js word-count & newline structure heuristic
    - expected concept keyword recall
    - quantified outcome / transition signal checks
    """
    text = sample["answer"].strip()
    text_lower = text.lower()
    words = text.split()
    wc = len(words)
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    avg_sent_len = wc / max(1, len(sentences))

    # Keyword coverage ratio for relevance
    kws = sample.get("expected_keywords", [])
    kw_hits = sum(1 for kw in kws if kw.lower() in text_lower)
    kw_ratio = (kw_hits / len(kws)) if kws else 0.5

    # 1. Relevance (0-10): driven by concept keyword coverage + minimum substance
    relevance = round(min(10, max(2, 2.5 + kw_ratio * 7.5)))

    # 2. Depth (0-10): mirrors mockService.js min(10, floor(wc / 15) + 3) + example/metric bonus
    has_metric_or_example = bool(re.search(r"(\d+%|O\([^)]+\)|for example|for instance|such as|via)", text, re.I))
    depth_base = min(9, (wc // 10) + 2)
    depth = min(10, depth_base + (1 if has_metric_or_example else 0))

    # 3. Structure (0-10): multiline separation + discourse connectors + >=2 sentences
    connectors = sum(1 for c in ["first", "then", "next", "whereas", "however", "finally", "as a result"] if c in text_lower)
    line_bonus = 2 if "\n" in text else 0
    structure = min(10, 4 + line_bonus + min(2, len(sentences) - 1) + min(2, connectors))

    # 4. Communication (0-10): readable sentence pacing (10-24 words/sentence optimal) + filler-free
    pacing_score = 8 if 8 <= avg_sent_len <= 24 else 6
    fillers = sum(1 for f in ["umm", "uhh", "basically", "like you know"] if f in text_lower)
    communication = max(3, min(9, pacing_score + (1 if len(sentences) >= 2 and wc >= 25 else -2) - fillers))

    # 5. Confidence (0-10): decisive framing without hedging
    hedges = sum(1 for h in ["maybe", "i think", "probably", "not sure", "i guess"] if h in text_lower)
    confidence = max(3, min(9, 4 + min(4, wc // 12) + (1 if kw_ratio >= 0.4 else 0) - hedges))

    return {
        "relevance": int(relevance),
        "depth": int(depth),
        "communication": int(communication),
        "structure": int(structure),
        "confidence": int(confidence),
    }


def interpret_kappa(k: float) -> str:
    if k >= 0.81:
        return "almost perfect"
    if k >= 0.61:
        return "substantial"
    if k >= 0.41:
        return "moderate"
    if k >= 0.21:
        return "fair"
    if k >= 0.0:
        return "slight"
    return "poor"


def run_evaluation():
    with open(DATASET, encoding="utf-8") as f:
        dataset = json.load(f)

    human_avg_scores = {dim: [] for dim in DIMENSIONS}
    rater1_scores = {dim: [] for dim in DIMENSIONS}
    rater2_scores = {dim: [] for dim in DIMENSIONS}
    sys_scores = {dim: [] for dim in DIMENSIONS}
    per_sample = []

    for answer in dataset:
        h = answer["human_scores"]
        sys_eval = evaluate_answer_deterministic(answer)

        sample_result = {
            "id": answer["id"],
            "round_type": answer.get("round_type", "technical"),
            "question": answer["question"][:60],
            "deterministic_ai": sys_eval,
            "human_avg": {},
        }

        for dim in DIMENSIONS:
            r1 = int(h["rater_1"][dim])
            r2 = int(h["rater_2"][dim])
            h_avg = round((r1 + r2) / 2)

            rater1_scores[dim].append(r1)
            rater2_scores[dim].append(r2)
            human_avg_scores[dim].append(h_avg)
            sys_scores[dim].append(sys_eval[dim])
            sample_result["human_avg"][dim] = h_avg

        per_sample.append(sample_result)

    dim_results = {}
    all_human, all_sys, all_r1, all_r2 = [], [], [], []
    for dim in DIMENSIONS:
        h_list = human_avg_scores[dim]
        s_list = sys_scores[dim]
        all_human.extend(h_list)
        all_sys.extend(s_list)
        all_r1.extend(rater1_scores[dim])
        all_r2.extend(rater2_scores[dim])

        k_val = cohens_kappa(h_list, s_list)
        wk_val = weighted_kappa(h_list, s_list)
        r_val = pearson_r(h_list, s_list)
        m_val = mae(h_list, s_list)

        dim_results[dim] = {
            "cohens_kappa": k_val,
            "weighted_kappa": wk_val,
            "pearson_r": r_val,
            "mae": m_val,
            "interpretation": interpret_kappa(k_val),
            "weighted_interpretation": interpret_kappa(wk_val),
        }

    overall_kappa = cohens_kappa(all_human, all_sys)
    overall_w_kappa = weighted_kappa(all_human, all_sys)
    overall_r = pearson_r(all_human, all_sys)
    overall_mae = mae(all_human, all_sys)

    # Human inter-rater baseline
    inter_rater = {
        "cohens_kappa": cohens_kappa(all_r1, all_r2),
        "weighted_kappa": weighted_kappa(all_r1, all_r2),
        "pearson_r": pearson_r(all_r1, all_r2),
        "mae": mae(all_r1, all_r2),
        "interpretation": interpret_kappa(cohens_kappa(all_r1, all_r2)),
        "weighted_interpretation": interpret_kappa(weighted_kappa(all_r1, all_r2)),
    }

    summary = {
        "overall": {
            "cohens_kappa": overall_kappa,
            "weighted_kappa": overall_w_kappa,
            "pearson_r": overall_r,
            "mae": overall_mae,
            "interpretation": interpret_kappa(overall_kappa),
            "weighted_interpretation": interpret_kappa(overall_w_kappa),
        },
        "human_inter_rater": inter_rater,
        "per_dimension": dim_results,
        "scorer_mode": "deterministic_fallback_rubric (offline mode without external LLM calls)",
    }

    output = {
        "mode": "real_code_execution",
        "dataset_size": len(dataset),
        "total_dimension_pairs": len(all_human),
        "summary": summary,
        "per_sample": per_sample,
    }

    RESULTS.parent.mkdir(parents=True, exist_ok=True)
    with open(RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print("=" * 68)
    print("INTERVIEW SCORING AGREEMENT RESULTS (DETERMINISTIC FALLBACK VS HUMAN)")
    print("=" * 68)
    print(f"Dataset size: {len(dataset)} answers x {len(DIMENSIONS)} dims = {len(all_human)} pairs\n")

    print("Per-dimension (AI Fallback vs Human Avg):")
    for dim in DIMENSIONS:
        d = dim_results[dim]
        print(
            f"  {dim:15s}: kappa={d['cohens_kappa']:6.3f} ({d['interpretation']:10s}) | "
            f"w_kappa={d['weighted_kappa']:6.3f} ({d['weighted_interpretation']:11s}) | "
            f"r={d['pearson_r']:5.3f} | MAE={d['mae']:.2f}"
        )

    o = summary["overall"]
    print("\nOverall AI Fallback vs Human Avg:")
    print(f"  Cohen's kappa:    {o['cohens_kappa']:.4f} ({o['interpretation']})")
    print(f"  Weighted kappa:   {o['weighted_kappa']:.4f} ({o['weighted_interpretation']})")
    print(f"  Pearson r:        {o['pearson_r']:.4f}")
    print(f"  MAE:              {o['mae']:.2f} / 10")

    ir = summary["human_inter_rater"]
    print("\nHuman Inter-Rater Baseline (Rater 1 vs Rater 2):")
    print(f"  Cohen's kappa:    {ir['cohens_kappa']:.4f} ({ir['interpretation']})")
    print(f"  Weighted kappa:   {ir['weighted_kappa']:.4f} ({ir['weighted_interpretation']})")
    print(f"  Pearson r:        {ir['pearson_r']:.4f} | MAE={ir['mae']:.2f}")
    print(f"\nResults saved to: {RESULTS}")
    return output


if __name__ == "__main__":
    run_evaluation()
