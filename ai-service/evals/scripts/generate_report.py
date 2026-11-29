"""
Phase 19 — Full Evaluation Runner & SVG Chart Generator
Runs all 7 reproducible evaluation pipelines, writes combined_report.json,
copies report data to client/src/data/evaluationReport.json, and generates
publication-ready SVG charts in ai-service/evals/results/charts/.
Run:  python -m evals.scripts.generate_report   (from ai-service/)
"""

import json
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

EVAL_DIR    = Path(__file__).parent.parent
RESULTS_DIR = EVAL_DIR / "results"
CHARTS_DIR  = RESULTS_DIR / "charts"
CLIENT_DATA = EVAL_DIR.parent.parent / "client" / "src" / "data" / "evaluationReport.json"


def _bar_chart_svg(title: str, labels: list[str], values: list[float], max_val: float, unit: str = "", color: str = "#6366f1") -> str:
    w, h = 640, 320
    pad_l, pad_r, pad_t, pad_b = 65, 30, 50, 60
    cw = w - pad_l - pad_r
    ch = h - pad_t - pad_b
    n = max(1, len(labels))
    bar_w = max(24, int(cw / n * 0.55))
    step = cw / n

    bars = []
    for i, (lbl, val) in enumerate(zip(labels, values)):
        bh = (val / max_val) * ch if max_val > 0 else 0
        x = pad_l + i * step + (step - bar_w) / 2
        y = pad_t + ch - bh
        bars.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{bar_w}" height="{bh:.1f}" rx="5" fill="{color}" />'
            f'<text x="{x + bar_w/2:.1f}" y="{y - 6:.1f}" text-anchor="middle" font-size="11" fill="#e2e8f0" font-weight="600">{val}{unit}</text>'
            f'<text x="{x + bar_w/2:.1f}" y="{h - 22}" text-anchor="middle" font-size="11" fill="#cbd5e1">{lbl}</text>'
        )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" style="background:#0f172a;font-family:system-ui,sans-serif">
  <text x="{w/2}" y="28" text-anchor="middle" font-size="15" font-weight="700" fill="#f8fafc">{title}</text>
  <line x1="{pad_l}" y1="{pad_t}" x2="{pad_l}" y2="{pad_t+ch}" stroke="#334155" stroke-width="1"/>
  <line x1="{pad_l}" y1="{pad_t+ch}" x2="{w-pad_r}" y2="{pad_t+ch}" stroke="#334155" stroke-width="1"/>
  {"".join(bars)}
</svg>'''


def _scatter_svg(title: str, points: list[tuple[float, float]]) -> str:
    w, h = 520, 360
    pad_l, pad_r, pad_t, pad_b = 60, 30, 50, 50
    cw = w - pad_l - pad_r
    ch = h - pad_t - pad_b

    dots = []
    for hx, ay in points:
        cx = pad_l + (hx / 100.0) * cw
        cy = pad_t + ch - (ay / 100.0) * ch
        dots.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="5" fill="#22d3ee" fill-opacity="0.85" stroke="#0891b2" stroke-width="1.5"/>')

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" style="background:#0f172a;font-family:system-ui,sans-serif">
  <text x="{w/2}" y="28" text-anchor="middle" font-size="15" font-weight="700" fill="#f8fafc">{title}</text>
  <line x1="{pad_l}" y1="{pad_t+ch}" x2="{w-pad_r}" y2="{pad_t}" stroke="#475569" stroke-dasharray="5,5" stroke-width="1.5"/>
  <line x1="{pad_l}" y1="{pad_t}" x2="{pad_l}" y2="{pad_t+ch}" stroke="#334155" stroke-width="1"/>
  <line x1="{pad_l}" y1="{pad_t+ch}" x2="{w-pad_r}" y2="{pad_t+ch}" stroke="#334155" stroke-width="1"/>
  <text x="{w/2}" y="{h-12}" text-anchor="middle" font-size="11" fill="#94a3b8">Human Expert Rating (Normalized 0-100)</text>
  <text x="18" y="{h/2}" text-anchor="middle" font-size="11" fill="#94a3b8" transform="rotate(-90 18 {h/2})">AI ATS Score (0-100)</text>
  {"".join(dots)}
</svg>'''


def generate_charts(results: dict):
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Parser per-field metrics
    ps = results["parser"]["summary"]
    (CHARTS_DIR / "parser_metrics.svg").write_text(
        _bar_chart_svg(
            "Resume Parser Field Accuracy & F1 (%)",
            ["Name Acc", "Email Acc", "Phone Acc", "CGPA Acc", "Skills F1", "Sections F1"],
            [
                round(ps["name"]["accuracy"] * 100, 1),
                round(ps["email"]["accuracy"] * 100, 1),
                round(ps["phone"]["accuracy"] * 100, 1),
                round(ps["cgpa"]["accuracy"] * 100, 1),
                round(ps["skills"]["f1"] * 100, 1),
                round(ps["sections"]["f1"] * 100, 1),
            ],
            100.0, "%", "#10b981"
        ),
        encoding="utf-8",
    )

    # 2. Ablation MAE (lower is better)
    ab = results["ablation"]["summary"]
    variants = ["rules_exact", "rules_aliases", "sbert_only", "full_hybrid"]
    (CHARTS_DIR / "ablation_mae.svg").write_text(
        _bar_chart_svg(
            "Ablation Study: Mean Absolute Error vs Ground Truth (Lower = Better)",
            ["Exact Rules", "Alias Rules", "SBERT Only", "Full Hybrid"],
            [ab[v]["mae"] for v in variants],
            max(ab[v]["mae"] for v in variants) * 1.25, " pts", "#f59e0b"
        ),
        encoding="utf-8",
    )

    # 3. ATS Human vs AI scatter
    pts = [(r["human_score_normalized"], r["ai_score"]) for r in results["ats"]["per_sample"]]
    (CHARTS_DIR / "ats_scatter.svg").write_text(
        _scatter_svg("ATS Score Sanity: Human Rating vs System ATS Engine", pts),
        encoding="utf-8",
    )

    # 4. Cohen's weighted kappa per dimension
    dims = ["relevance", "depth", "communication", "structure", "confidence"]
    pd_k = results["scoring"]["summary"]["per_dimension"]
    (CHARTS_DIR / "scoring_kappa.svg").write_text(
        _bar_chart_svg(
            "Mock Answer Evaluation: Weighted Kappa by Rubric Dimension",
            [d.capitalize() for d in dims],
            [round(pd_k[d]["weighted_kappa"], 3) for d in dims],
            1.0, "", "#8b5cf6"
        ),
        encoding="utf-8",
    )


def run_all_evaluations():
    print("=" * 72)
    print("  CareerForge AI — Full Reproducible Evaluation Suite (Phase 19)")
    print(f"  Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 72)

    from evals.eval_parser     import run_evaluation as eval_parser
    from evals.eval_jd         import run_evaluation as eval_jd
    from evals.eval_ats        import run_evaluation as eval_ats
    from evals.eval_scoring    import run_evaluation as eval_scoring
    from evals.eval_ablation   import run_evaluation as eval_ablation
    from evals.eval_user_study import run_evaluation as eval_user_study
    from evals.eval_latency    import run_evaluation as eval_latency

    results = {}

    print("\n[1/7] Resume Parser Evaluation")
    results["parser"] = eval_parser()

    print("\n[2/7] JD Skill Extraction Evaluation")
    results["jd"] = eval_jd()

    print("\n[3/7] ATS Score Sanity Check")
    results["ats"] = eval_ats()

    print("\n[4/7] Interview Scoring Agreement (Cohen's Kappa)")
    results["scoring"] = eval_scoring()

    print("\n[5/7] Ablation Study")
    results["ablation"] = eval_ablation()

    print("\n[6/7] User Study (SUS) & Roadmap Usefulness")
    results["user_study"] = eval_user_study()

    print("\n[7/7] API Latency & Concurrency Load Benchmark")
    results["latency"] = eval_latency()

    generate_charts(results)

    combined = {
        "generated_at": datetime.now().isoformat(),
        "evaluations": {
            "resume_parser":     results["parser"]["summary"],
            "parser_confusion_count": len(results["parser"].get("confusion_cases", [])),
            "jd_extraction":     results["jd"]["summary"],
            "ats_sanity":        results["ats"]["summary"],
            "ats_points":        [
                {"id": p["id"], "human": p["human_score_normalized"], "ai": p["ai_score"]}
                for p in results["ats"]["per_sample"]
            ],
            "scoring_agreement": results["scoring"]["summary"],
            "ablation_study":    {
                "backend":     results["ablation"]["semantic_backend"],
                "summary":     results["ablation"]["summary"],
                "improvement": results["ablation"]["improvement"],
            },
            "user_study":        results["user_study"],
            "latency":           results["latency"],
        },
    }

    combined_path = RESULTS_DIR / "combined_report.json"
    with open(combined_path, "w", encoding="utf-8") as f:
        json.dump(combined, f, indent=2)

    CLIENT_DATA.parent.mkdir(parents=True, exist_ok=True)
    with open(CLIENT_DATA, "w", encoding="utf-8") as f:
        json.dump(combined, f, indent=2)

    print("\n" + "=" * 72)
    print("  ALL 7 EVALUATIONS & CHARTS GENERATED SUCCESSFULLY")
    print(f"  Combined report: {combined_path}")
    print(f"  Client data sync:{CLIENT_DATA}")
    print(f"  Charts dir:      {CHARTS_DIR}")
    print("=" * 72)

    return combined


if __name__ == "__main__":
    run_all_evaluations()
