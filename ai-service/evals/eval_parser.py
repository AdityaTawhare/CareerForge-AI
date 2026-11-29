"""
Phase 19 — Resume Parser Evaluation (Real Deterministic Parser Run)
Evaluates app.services.resume_parser.parse_resume(..., use_llm_fallback=False)
and is_resume() over 30 labeled raw-text resumes.
Run:  python -m evals.eval_parser   (from ai-service/)
"""

import json
import sys
import time
import re
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.resume_parser import is_resume, parse_resume, extract_contact

DATASET = Path(__file__).parent / "datasets" / "labeled_resumes" / "ground_truth.json"
RESULTS = Path(__file__).parent / "results" / "parser_results.json"


def _norm(val: str) -> str:
    return re.sub(r"\s+", " ", str(val or "").strip().lower())


def _norm_phone(val: str) -> str:
    digits = re.sub(r"\D", "", str(val or ""))
    return digits[-10:] if len(digits) >= 10 else digits


def _norm_skill(s: str) -> str:
    s = _norm(s)
    aliases = {
        "js": "javascript",
        "ts": "typescript",
        "node": "node.js",
        "nodejs": "node.js",
        "reactjs": "react",
        "react.js": "react",
        "nextjs": "next.js",
        "postgres": "postgresql",
        "scikit-learn": "scikit-learn",
        "sklearn": "scikit-learn",
        "html5": "html",
        "css3": "css",
        "rest apis": "rest api",
    }
    return aliases.get(s, s)


def precision_recall_f1(predicted: set, actual: set):
    if not predicted and not actual:
        return 1.0, 1.0, 1.0
    if not predicted:
        return 0.0, 0.0, 0.0
    if not actual:
        return 0.0, 1.0, 0.0
    tp = len(predicted & actual)
    p = tp / len(predicted)
    r = tp / len(actual)
    f1 = (2 * p * r / (p + r)) if (p + r) > 0 else 0.0
    return round(p, 4), round(r, 4), round(f1, 4)


def evaluate_single(sample: dict) -> dict:
    raw_text = sample["raw_text"]
    gt = sample["ground_truth"]

    t0 = time.perf_counter()
    is_res, sections_found = is_resume(raw_text)
    contact_extra, _ = extract_contact(raw_text)
    parsed_out = parse_resume(raw_text, use_llm_fallback=False)
    latency_ms = round((time.perf_counter() - t0) * 1000, 3)

    parsed = parsed_out["parsed"]
    contact = parsed.get("contact", {})

    # Name exact match
    gt_name = _norm(gt.get("name", ""))
    pr_name = _norm(contact.get("name", ""))
    name_match = gt_name == pr_name

    # Email exact match
    gt_email = _norm(gt.get("email", ""))
    pr_email = _norm(contact.get("email", ""))
    email_match = gt_email == pr_email

    # Phone exact match (last 10 digits)
    gt_phone = _norm_phone(gt.get("phone", ""))
    pr_phone = _norm_phone(contact.get("phone", ""))
    phone_match = gt_phone == pr_phone

    # CGPA match (when present in ground truth)
    gt_cgpa = gt.get("cgpa")
    pr_cgpa = contact_extra.get("cgpa")
    cgpa_match = (gt_cgpa is None) or (pr_cgpa is not None and abs(float(gt_cgpa) - float(pr_cgpa)) < 0.05)

    # Skills Precision / Recall / F1
    gt_skills = {_norm_skill(s) for s in gt.get("skills", []) if s}
    pr_skills = {_norm_skill(s.get("name", "") if isinstance(s, dict) else s) for s in parsed.get("skills", [])}
    pr_skills.discard("")
    sk_p, sk_r, sk_f1 = precision_recall_f1(pr_skills, gt_skills)

    # Sections detected vs ground truth sections
    gt_sections = {_norm(sec) for sec in gt.get("sections", [])}
    pr_sections = {_norm(sec) for sec in sections_found}
    sec_p, sec_r, sec_f1 = precision_recall_f1(pr_sections, gt_sections)

    failure_reasons = []
    if not name_match:
        failure_reasons.append(f"name mismatch (got '{pr_name}', expected '{gt_name}')")
    if not phone_match:
        failure_reasons.append(f"phone mismatch (got '{pr_phone}', expected '{gt_phone}')")
    if sk_f1 < 1.0:
        missed = sorted(gt_skills - pr_skills)
        extra = sorted(pr_skills - gt_skills)
        if missed:
            failure_reasons.append(f"missed skills: {missed}")
        if extra:
            failure_reasons.append(f"extra false-positive skills: {extra}")

    return {
        "id": sample["id"],
        "format": sample.get("format", "unknown"),
        "is_resume_detected": is_res,
        "latency_ms": latency_ms,
        "name": {"match": name_match, "gt": gt_name, "predicted": pr_name},
        "email": {"match": email_match, "gt": gt_email, "predicted": pr_email},
        "phone": {"match": phone_match, "gt": gt_phone, "predicted": pr_phone},
        "cgpa": {"match": cgpa_match, "gt": gt_cgpa, "predicted": pr_cgpa},
        "skills": {
            "precision": sk_p,
            "recall": sk_r,
            "f1": sk_f1,
            "gt_count": len(gt_skills),
            "predicted_count": len(pr_skills),
        },
        "sections": {"precision": sec_p, "recall": sec_r, "f1": sec_f1},
        "failure_reasons": failure_reasons,
    }


def run_evaluation():
    with open(DATASET, encoding="utf-8") as f:
        dataset = json.load(f)

    all_results = [evaluate_single(sample) for sample in dataset]
    n = len(all_results)

    summary = {}
    for field in ["name", "email", "phone", "cgpa"]:
        correct = sum(1 for r in all_results if r[field]["match"])
        summary[field] = {
            "accuracy": round(correct / n, 4),
            "correct": correct,
            "total": n,
        }

    for field in ["skills", "sections"]:
        avg_p = sum(r[field]["precision"] for r in all_results) / n
        avg_r = sum(r[field]["recall"] for r in all_results) / n
        avg_f1 = sum(r[field]["f1"] for r in all_results) / n
        summary[field] = {
            "precision": round(avg_p, 4),
            "recall": round(avg_r, 4),
            "f1": round(avg_f1, 4),
        }

    is_resume_rate = sum(1 for r in all_results if r["is_resume_detected"]) / n
    latencies = sorted(r["latency_ms"] for r in all_results)
    avg_latency = round(sum(latencies) / n, 3)

    # Note: Deep block fields (education, experience, projects) require LLM fallback (_llm_parse)
    summary["is_resume_detection_rate"] = round(is_resume_rate, 4)
    summary["overall_exact_accuracy"] = round(
        (summary["name"]["accuracy"] + summary["email"]["accuracy"] + summary["phone"]["accuracy"]) / 3, 4
    )
    summary["overall_f1"] = round(
        (summary["skills"]["f1"] + summary["sections"]["f1"]) / 2, 4
    )
    summary["avg_latency_ms"] = avg_latency
    summary["llm_fallback_used"] = False
    summary["notes"] = (
        "Evaluated deterministic regex/heuristic stage (use_llm_fallback=False). "
        "Structured arrays (education, experience, projects) depend on LLM fallback in production."
    )

    confusion_cases = [
        {"id": r["id"], "format": r["format"], "reasons": r["failure_reasons"]}
        for r in all_results
        if r["failure_reasons"]
    ]

    output = {
        "mode": "real_code_execution",
        "dataset_size": n,
        "summary": summary,
        "confusion_cases": confusion_cases,
        "per_sample": all_results,
    }

    RESULTS.parent.mkdir(parents=True, exist_ok=True)
    with open(RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print("=" * 64)
    print("RESUME PARSER EVALUATION RESULTS (REAL CODE EXECUTION)")
    print("=" * 64)
    print(f"Dataset size: {n} resumes | Mean latency: {avg_latency} ms\n")
    print("Exact-match contact fields:")
    for field in ["name", "email", "phone", "cgpa"]:
        s = summary[field]
        print(f"  {field:12s}: {s['accuracy']*100:5.1f}% ({s['correct']}/{s['total']})")

    print("\nSet-comparison fields (Precision / Recall / F1):")
    for field in ["skills", "sections"]:
        s = summary[field]
        print(f"  {field:12s}: P={s['precision']:.3f}  R={s['recall']:.3f}  F1={s['f1']:.3f}")

    print(f"\n  is_resume detection:    {is_resume_rate*100:.1f}%")
    print(f"  Overall Exact Accuracy: {summary['overall_exact_accuracy']:.3f}")
    print(f"  Overall F1 (set fields):{summary['overall_f1']:.3f}")
    print(f"  Edge-case failures:     {len(confusion_cases)}/{n} resumes had >=1 imperfect field")
    print(f"\nResults saved to: {RESULTS}")
    return output


if __name__ == "__main__":
    run_evaluation()
