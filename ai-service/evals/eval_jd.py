"""
Phase 19 — JD Skill Extraction Evaluation (Real Taxonomy & Alias Matching)
Uses app.services.skill_extractor.TAXONOMY_MAP and app.services.gap_analyzer.SKILL_ALIASES
plus section-header splitting to extract must-have and nice-to-have skills from raw JD text.
Run:  python -m evals.eval_jd   (from ai-service/)
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.skill_extractor import TAXONOMY_MAP
from app.services.gap_analyzer import SKILL_ALIASES, skills_overlap

DATASET = Path(__file__).parent / "datasets" / "labeled_jds" / "ground_truth.json"
RESULTS = Path(__file__).parent / "results" / "jd_results.json"


# Build comprehensive phrase lexicon from production TAXONOMY_MAP + SKILL_ALIASES
EXTRA_JD_TERMS = {
    "ci/cd", "rest api", "microservices", "distributed systems", "spark", "kafka",
    "terraform", "ansible", "jenkins", "tableau", "a/b testing", "linear algebra",
    "research papers", "distributed training", "mlops", "jetpack compose",
    "coroutines", "graphql", "webpack", "jest", "playwright", "selenium",
    "junit", "owasp", "cryptography", "penetration testing", "siem", "agile",
    "rtos", "spi", "i2c", "grpc", "rust", "nginx", "airflow", "langchain",
    "vector databases", "performance optimization", "performance testing",
    "statistics", "monitoring", "security", "android", "mvvm", "junit",
    "framer motion", "figma", "storybook", "redux", "next.js", "tailwind css",
    "html5", "css3", "express.js", "fastapi", "spring boot", "postgresql", "mysql",
}

ALL_KNOWN_TERMS = set(TAXONOMY_MAP.keys()) | set(EXTRA_JD_TERMS)
for canon, aliases in SKILL_ALIASES.items():
    ALL_KNOWN_TERMS.add(canon.replace("_", " "))
    for a in aliases:
        ALL_KNOWN_TERMS.add(a.lower())


def extract_skills_from_text(segment: str) -> list[str]:
    """Deterministically match taxonomy/alias skill phrases inside raw JD text."""
    seg_lower = " " + segment.lower() + " "
    found = []
    # Sort longest-first so multi-word skills match cleanly before single words
    for term in sorted(ALL_KNOWN_TERMS, key=len, reverse=True):
        if len(term) <= 1 and term not in {"c", "r"}:
            continue
        escaped = re.escape(term)
        # Word boundary match allowing C++, C#, Node.js, CI/CD, etc.
        pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
        if re.search(pattern, seg_lower):
            # Map back to readable canonical if in TAXONOMY_MAP
            canon = TAXONOMY_MAP[term]["canonical"] if term in TAXONOMY_MAP else term
            found.append(canon)
    return list(dict.fromkeys(found))


def split_jd_sections(raw_text: str) -> tuple[str, str]:
    """Split JD raw text into must-have and nice-to-have sections by heading markers."""
    nice_markers = (
        r"(?:preferred(?:\s+qualifications?)?|nice\s+to\s+have|good\s+to\s+have|"
        r"bonus(?:\s+skills)?|optional|desirable(?:\s+skills)?)\s*:"
    )
    match = re.search(nice_markers, raw_text, re.IGNORECASE)
    if not match:
        return raw_text, ""
    return raw_text[:match.start()], raw_text[match.end():]


def fuzzy_set_prf1(predicted: list[str], actual: list[str]) -> tuple[float, float, float, list[str], list[str]]:
    if not predicted and not actual:
        return 1.0, 1.0, 1.0, [], []
    if not predicted:
        return 0.0, 0.0, 0.0, [], list(actual)
    if not actual:
        return 0.0, 1.0, 0.0, list(predicted), []

    matched_actual = set()
    matched_pred = set()
    for i, p in enumerate(predicted):
        for j, a in enumerate(actual):
            if j in matched_actual:
                continue
            if skills_overlap(p, a) or p.lower() == a.lower():
                matched_actual.add(j)
                matched_pred.add(i)
                break

    tp = len(matched_actual)
    p_score = tp / len(predicted)
    r_score = tp / len(actual)
    f1 = (2 * p_score * r_score / (p_score + r_score)) if (p_score + r_score) > 0 else 0.0

    fps = [predicted[i] for i in range(len(predicted)) if i not in matched_pred]
    fns = [actual[j] for j in range(len(actual)) if j not in matched_actual]
    return round(p_score, 4), round(r_score, 4), round(f1, 4), fps, fns


def run_evaluation():
    with open(DATASET, encoding="utf-8") as f:
        dataset = json.load(f)

    results = []
    for sample in dataset:
        raw_text = sample["raw_text"]
        gt = sample["ground_truth_skills"]

        must_text, nice_text = split_jd_sections(raw_text)
        ex_must = extract_skills_from_text(must_text)
        ex_nice = extract_skills_from_text(nice_text)
        ex_all = list(dict.fromkeys(ex_must + ex_nice))

        gt_must = gt["must_have"]
        gt_nice = gt["nice_to_have"]
        gt_all = list(dict.fromkeys(gt_must + gt_nice))

        p_all, r_all, f1_all, fp_all, fn_all = fuzzy_set_prf1(ex_all, gt_all)
        p_must, r_must, f1_must, _, _ = fuzzy_set_prf1(ex_must, gt_must)
        p_nice, r_nice, f1_nice, _, _ = fuzzy_set_prf1(ex_nice, gt_nice)

        results.append({
            "id": sample["id"],
            "title": sample["title"],
            "all_skills": {
                "precision": p_all, "recall": r_all, "f1": f1_all,
                "false_positives": fp_all, "false_negatives": fn_all,
            },
            "must_have": {"precision": p_must, "recall": r_must, "f1": f1_must},
            "nice_to_have": {"precision": p_nice, "recall": r_nice, "f1": f1_nice},
        })

    n = len(results)
    summary = {}
    for cat in ["all_skills", "must_have", "nice_to_have"]:
        summary[cat] = {
            "precision": round(sum(r[cat]["precision"] for r in results) / n, 4),
            "recall": round(sum(r[cat]["recall"] for r in results) / n, 4),
            "f1": round(sum(r[cat]["f1"] for r in results) / n, 4),
        }

    output = {
        "mode": "real_code_execution",
        "dataset_size": n,
        "summary": summary,
        "per_sample": results,
    }

    RESULTS.parent.mkdir(parents=True, exist_ok=True)
    with open(RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print("=" * 64)
    print("JD SKILL EXTRACTION EVALUATION RESULTS (REAL CODE EXECUTION)")
    print("=" * 64)
    print(f"Dataset size: {n} JDs\n")
    for cat in ["all_skills", "must_have", "nice_to_have"]:
        s = summary[cat]
        print(f"  {cat:16s}: P={s['precision']:.3f}  R={s['recall']:.3f}  F1={s['f1']:.3f}")
    print(f"\nResults saved to: {RESULTS}")
    return output


if __name__ == "__main__":
    run_evaluation()
