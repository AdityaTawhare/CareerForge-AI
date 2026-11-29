"""
Phase 19 — Evaluation Pipeline & Statistical Metric Tests
Verifies Cohen's kappa, weighted kappa, Brooke SUS formula, Pearson/Spearman
correlations, precision/recall/F1, and output dataset integrity.
Run with: pytest tests/test_phase19.py -v
"""

import json
import sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))

from evals.eval_parser import precision_recall_f1
from evals.eval_ats import pearson_correlation, spearman_correlation
from evals.eval_scoring import cohens_kappa, weighted_kappa, interpret_kappa
from evals.eval_user_study import compute_sus_score, bangor_grade


class TestMetricMath:
    def test_prf1_exact_match(self):
        p, r, f1 = precision_recall_f1({"python", "sql"}, {"python", "sql"})
        assert p == 1.0 and r == 1.0 and f1 == 1.0

    def test_prf1_partial_overlap(self):
        p, r, f1 = precision_recall_f1({"python", "java", "c++"}, {"python", "sql"})
        assert p == pytest.approx(0.3333, abs=0.01)
        assert r == pytest.approx(0.5, abs=0.01)
        assert f1 == pytest.approx(0.4, abs=0.01)

    def test_pearson_perfect_positive(self):
        assert pearson_correlation([10, 20, 30, 40], [20, 40, 60, 80]) == 1.0

    def test_spearman_monotonic(self):
        assert spearman_correlation([1, 2, 5, 10], [10, 20, 99, 100]) == 1.0

    def test_cohens_kappa_perfect(self):
        assert cohens_kappa([5, 6, 7, 8, 9], [5, 6, 7, 8, 9]) == 1.0

    def test_weighted_kappa_near_agreement_exceeds_unweighted(self):
        # Off-by-1 scores have low exact kappa, high linear weighted kappa
        r1 = [5, 6, 7, 8, 9, 6, 7, 8]
        r2 = [6, 7, 8, 7, 8, 5, 8, 9]
        assert weighted_kappa(r1, r2) > cohens_kappa(r1, r2)

    def test_interpret_kappa_bands(self):
        assert interpret_kappa(0.85) == "almost perfect"
        assert interpret_kappa(0.65) == "substantial"
        assert interpret_kappa(0.45) == "moderate"
        assert interpret_kappa(0.25) == "fair"
        assert interpret_kappa(0.05) == "slight"
        assert interpret_kappa(-0.1) == "poor"


class TestBrookeSUS:
    def test_sus_maximum_100(self):
        # All odd items 5, all even items 1 => 100.0
        assert compute_sus_score([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]) == 100.0

    def test_sus_minimum_0(self):
        # All odd items 1, all even items 5 => 0.0
        assert compute_sus_score([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]) == 0.0

    def test_sus_midpoint_50(self):
        # All 3s => (2 * 5 + 2 * 5) * 2.5 = 50.0
        assert compute_sus_score([3] * 10) == 50.0

    def test_bangor_grades(self):
        assert bangor_grade(85.0).startswith("A")
        assert bangor_grade(76.0).startswith("B")
        assert bangor_grade(70.0).startswith("C")
        assert bangor_grade(55.0).startswith("D")
        assert bangor_grade(40.0).startswith("F")


class TestDatasetCompleteness:
    def test_datasets_meet_phase19_sizes(self):
        base = Path(__file__).parent.parent / "evals" / "datasets"
        resumes = json.loads((base / "labeled_resumes" / "ground_truth.json").read_text(encoding="utf-8"))
        jds = json.loads((base / "labeled_jds" / "ground_truth.json").read_text(encoding="utf-8"))
        ats = json.loads((base / "ats_ratings" / "ratings.json").read_text(encoding="utf-8"))
        answers = json.loads((base / "human_scores" / "mock_answers.json").read_text(encoding="utf-8"))

        assert len(resumes) >= 30
        assert len(jds) >= 20
        assert len(ats) >= 20
        assert len(answers) >= 30

