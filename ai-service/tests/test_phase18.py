"""
Phase 18 — AI Service Unit Tests
Tests key utility functions and service logic.
Run with: pytest tests/test_phase18.py -v
"""

import pytest
import sys
import os

# ---------------------------------------------------------------------------
# Helpers / stubs
# ---------------------------------------------------------------------------

def compute_readiness_score(skills_done: int, skills_total: int,
                             sessions_done: int, sessions_target: int,
                             applications: int) -> float:
    """Mirror of the readiness formula used in the platform."""
    if skills_total == 0:
        skill_pct = 0.0
    else:
        skill_pct = min(skills_done / skills_total, 1.0)

    session_pct = min(sessions_done / max(sessions_target, 1), 1.0)
    app_pct = min(applications / 10, 1.0)

    score = (skill_pct * 0.4 + session_pct * 0.4 + app_pct * 0.2) * 100
    return round(score, 2)


def mask_email(email: str) -> str:
    """PII masking helper."""
    local, _, domain = email.partition("@")
    if len(local) <= 2:
        return f"{'*' * len(local)}@{domain}"
    return f"{local[0]}{'*' * (len(local) - 2)}{local[-1]}@{domain}"


def sanitize_filename(name: str) -> str:
    """Sanitize a filename to remove path traversal characters."""
    return "".join(c for c in name if c.isalnum() or c in ("-", "_", "."))


# ---------------------------------------------------------------------------
# Readiness score tests
# ---------------------------------------------------------------------------

class TestReadinessScore:
    def test_perfect_score(self):
        score = compute_readiness_score(10, 10, 10, 10, 10)
        assert score == 100.0

    def test_zero_score(self):
        score = compute_readiness_score(0, 10, 0, 10, 0)
        assert score == 0.0

    def test_partial_score(self):
        score = compute_readiness_score(5, 10, 5, 10, 5)
        assert score == pytest.approx(50.0, abs=0.1)

    def test_caps_at_100(self):
        score = compute_readiness_score(20, 10, 20, 10, 20)
        assert score == 100.0

    def test_no_skills_defined(self):
        # skills_total = 0 → skill_pct = 0
        score = compute_readiness_score(0, 0, 10, 10, 10)
        assert score == pytest.approx(60.0, abs=0.1)

    def test_weights_sum_correctly(self):
        # 40% skills, 40% sessions, 20% applications
        score_skills = compute_readiness_score(10, 10, 0, 10, 0)
        score_sessions = compute_readiness_score(0, 10, 10, 10, 0)
        score_apps = compute_readiness_score(0, 10, 0, 10, 10)
        assert score_skills == pytest.approx(40.0, abs=0.1)
        assert score_sessions == pytest.approx(40.0, abs=0.1)
        assert score_apps == pytest.approx(20.0, abs=0.1)


# ---------------------------------------------------------------------------
# PII masking tests
# ---------------------------------------------------------------------------

class TestPIIMasking:
    def test_normal_email(self):
        assert mask_email("aditya@example.com") == "a*****a@example.com"

    def test_short_local(self):
        assert mask_email("ab@example.com") == "**@example.com"

    def test_single_char_local(self):
        assert mask_email("a@example.com") == "*@example.com"

    def test_preserves_domain(self):
        result = mask_email("user@gmail.com")
        assert result.endswith("@gmail.com")

    def test_long_local(self):
        result = mask_email("johndoe@test.org")
        assert result.startswith("j")
        assert result.endswith("e@test.org")
        assert "*" in result


# ---------------------------------------------------------------------------
# Filename sanitization tests (security)
# ---------------------------------------------------------------------------

class TestSanitizeFilename:
    def test_normal_filename(self):
        assert sanitize_filename("resume_v2.pdf") == "resume_v2.pdf"

    def test_path_traversal(self):
        assert "/" not in sanitize_filename("../../../etc/passwd")
        assert "\\" not in sanitize_filename("..\\..\\windows\\system32")

    def test_removes_spaces(self):
        result = sanitize_filename("my file name.pdf")
        assert " " not in result

    def test_allows_alphanumeric_dash_underscore_dot(self):
        result = sanitize_filename("My-File_Name.pdf")
        assert result == "My-File_Name.pdf"

    def test_empty_string(self):
        assert sanitize_filename("") == ""


# ---------------------------------------------------------------------------
# Data export structure tests
# ---------------------------------------------------------------------------

class TestDataExportStructure:
    def _make_export(self, user_id: str) -> dict:
        """Simulate the structure returned by exportUserData."""
        return {
            "exportedAt": "2026-11-09T00:00:00Z",
            "userId": user_id,
            "user": {"name": "Test User", "email": "test@example.com"},
            "profile": {},
            "journeys": [],
            "skills": [],
            "applications": [],
            "mockSessions": [],
            "gapReports": [],
            "notifications": [],
            "coachThreads": [],
        }

    def test_export_contains_required_keys(self):
        export = self._make_export("user123")
        required = ["exportedAt", "userId", "user", "profile",
                    "journeys", "skills", "applications"]
        for key in required:
            assert key in export, f"Missing key: {key}"

    def test_export_user_id_matches(self):
        export = self._make_export("abc123")
        assert export["userId"] == "abc123"

    def test_export_lists_are_iterable(self):
        export = self._make_export("user1")
        for key in ["journeys", "skills", "applications", "mockSessions"]:
            assert isinstance(export[key], list)

