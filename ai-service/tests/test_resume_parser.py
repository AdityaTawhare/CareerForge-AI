"""
Phase 6 — Unit tests for resume_parser.py
Tests regex extraction, is_resume detection, and scanned PDF detection
on varied resume text samples without needing any external model.
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

import pytest
from app.services.resume_parser import (
    extract_contact,
    extract_skills_regex,
    is_resume,
    parse_resume,
    SCANNED_TEXT_THRESHOLD,
)


# ── Sample resume texts ────────────────────────────────────────────────────────

RESUME_FULL = """
ADITYA TAWHARE
aditya@example.com | +91 9876543210 | Pune, Maharashtra
linkedin.com/in/aditya-tawhare | github.com/AdityaTawhare

EDUCATION
B.E. Computer Engineering — DY Patil College of Engineering, Pune
2021–2025 | CGPA: 8.7

SKILLS
Python, JavaScript, React, Node.js, MongoDB, FastAPI, Git, Docker

EXPERIENCE
Software Development Intern — TechCorp Pvt. Ltd.
June 2024 – Aug 2024
- Built REST APIs using FastAPI and MongoDB
- Reduced API latency by 30% using Redis caching

PROJECTS
CareerForge AI | github.com/AdityaTawhare/CareerForge-AI
AI-powered career management platform using LLMs, Sentence-BERT, spaCy

CERTIFICATIONS
AWS Cloud Practitioner — Amazon Web Services, 2024

ACHIEVEMENTS
- 1st Place, Smart India Hackathon 2023
- Google DSC Lead 2023–24
"""

RESUME_MINIMAL = """
John Doe
john@test.com
Skills: Java, Spring Boot
Education: B.Tech CSE 2023
"""

RESUME_INDIAN = """
Rahul Sharma
rahul.sharma@gmail.com
Phone: 9812345678
Location: Bengaluru, Karnataka
LinkedIn: linkedin.com/in/rahul-sharma-dev

EDUCATION
M.Tech Computer Science — IIT Bombay, 2024, CGPA: 9.1

TECHNICAL SKILLS
Languages: C++, Python, Java
Frameworks: Django, TensorFlow, PyTorch
Tools: Git, Docker, Kubernetes

WORK EXPERIENCE
Backend Developer — Infosys Limited
July 2022 – Present
- Developed microservices architecture for banking application

PROJECTS
1. Smart Traffic System — Computer Vision, YOLOv8, Python
2. NLP Sentiment Analyzer — BERT, HuggingFace, FastAPI
"""

NOT_A_RESUME = """
This is a cover letter.
Dear Hiring Manager,
I am writing to express my strong interest in the Software Engineer position.
I believe my skills align well with your requirements.
Sincerely, John
"""

EMPTY_TEXT = ""
SCANNED_TEXT = "S c a n n e d"   # garbled, < threshold

RESUME_WITH_PORTFOLIO = """
Jane Smith | jane@dev.io | +1-555-123-4567
Portfolio: https://janesmith.dev | GitHub: github.com/janesmith

EDUCATION
BS Computer Science — MIT, 2023, GPA: 3.9

SKILLS
TypeScript, React, Next.js, GraphQL, PostgreSQL, AWS

EXPERIENCE
Full Stack Engineer — Stripe
Jan 2023 – Present
Built payment dashboard handling $2M daily transactions

PROJECTS
Open Source CLI Tool — 500+ GitHub stars
Tech: Rust, WASM
"""

RESUME_DOCX_STYLE = """
Personal Information
Name: Priya Patel
Email: priya.patel@outlook.com
Contact: +91-8765432109

Qualifications
B.E. Electronics — Sardar Patel University, 2022

Technical Competencies
Embedded C, MATLAB, Python, IoT, Arduino, Raspberry Pi

Professional Experience
Junior Engineer — ISRO, Ahmedabad
2022–Present

Academic Projects
Smart Irrigation System using IoT Sensors
Autonomous Drone Navigation — Python, OpenCV
"""

RESUME_WITH_PAN_AADHAAR = """
RESUME

Contact: test@mail.com | 9999888877
PAN: ABCDE1234F | Aadhaar: 1234 5678 9012

Education
B.Sc Mathematics — Delhi University, 2021

Skills
R, Python, SQL, Tableau, Excel

Projects
Sales Forecasting Dashboard
"""

RESUME_FRESH_GRAD = """
CURRICULUM VITAE

Personal Details
Name: Sneha Kulkarni
Email: sneha.k@student.edu
Phone: 7788996655

Academic Background
B.Tech Information Technology — VIT Pune, 2024 (CGPA: 7.8)
12th: 89.6% | 10th: 92%

Skills & Technologies
Frontend: HTML, CSS, JavaScript, React
Backend: Node.js, Express
Database: MySQL, MongoDB

Internships
Web Development Intern — StartupXYZ (Remote), May 2023

Academic Projects
E-Commerce Website — MERN Stack
Attendance Management System — Python, Flask, SQLite

Extracurricular
- NSS Volunteer
- Technical Fest Organizer
"""

RESUME_DATA_SCIENTIST = """
Dr. Ananya Bose
ananya.bose@research.org | +91-9000011111
github.com/ananya-bose | linkedin.com/in/ananya-bose-phd

EDUCATION
PhD Data Science — IISc Bangalore, 2023
M.Sc Statistics — Calcutta University, 2018

SKILLS
Python, R, PyTorch, TensorFlow, scikit-learn, SQL, Spark, Hadoop

RESEARCH EXPERIENCE
Research Associate — TIFR Mumbai
2019–2023

PUBLICATIONS
"Deep Learning for Genomics" — Nature Machine Intelligence, 2022

CERTIFICATIONS
Google Professional Data Engineer, 2023

AWARDS
Best Paper Award — NeurIPS 2022 Workshop
"""

RESUME_SHORT_ONE_PAGE = """
Vijay Menon | vijay@email.com | 9555444333 | Chennai

Education: BCA — Madras Christian College, 2024, CGPA 7.2

Skills: PHP, Laravel, MySQL, jQuery, Bootstrap

Projects:
- Hospital Management System (PHP, MySQL)
- Blog Platform (Laravel, Vue.js)

Achievements: District-level Coding Olympiad winner
"""


# ── Tests ──────────────────────────────────────────────────────────────────────

class TestExtractContact:
    def test_email_extracted(self):
        data, conf = extract_contact(RESUME_FULL)
        assert data.get("email") == "aditya@example.com"
        assert conf.get("email") == "high"

    def test_indian_phone(self):
        data, conf = extract_contact(RESUME_FULL)
        assert "9876543210" in (data.get("phone") or "")
        assert conf.get("phone") == "high"

    def test_linkedin_extracted(self):
        data, conf = extract_contact(RESUME_FULL)
        assert "linkedin.com/in/aditya-tawhare" in (data.get("linkedin") or "")

    def test_github_extracted(self):
        data, conf = extract_contact(RESUME_FULL)
        assert "github.com/AdityaTawhare" in (data.get("github") or "")

    def test_portfolio_url(self):
        data, _ = extract_contact(RESUME_WITH_PORTFOLIO)
        assert data.get("portfolio") is not None

    def test_cgpa_extracted(self):
        data, conf = extract_contact(RESUME_FULL)
        assert data.get("cgpa") == 8.7
        assert conf.get("cgpa") == "high"

    def test_no_contact_in_empty(self):
        data, conf = extract_contact(EMPTY_TEXT)
        assert data.get("email") is None

    def test_phone_without_plus91(self):
        data, _ = extract_contact(RESUME_INDIAN)
        assert data.get("phone") is not None


class TestIsResume:
    def test_full_resume_detected(self):
        valid, sections = is_resume(RESUME_FULL)
        assert valid is True
        assert len(sections) >= 4

    def test_minimal_resume_detected(self):
        valid, sections = is_resume(RESUME_MINIMAL)
        assert valid is True

    def test_not_a_resume(self):
        valid, _ = is_resume(NOT_A_RESUME)
        assert valid is False

    def test_empty_text_not_resume(self):
        valid, _ = is_resume(EMPTY_TEXT)
        assert valid is False

    def test_indian_resume(self):
        valid, sections = is_resume(RESUME_INDIAN)
        assert valid is True
        assert "skills" in sections

    def test_data_scientist_resume(self):
        valid, _ = is_resume(RESUME_DATA_SCIENTIST)
        assert valid is True

    def test_fresh_grad_resume(self):
        valid, sections = is_resume(RESUME_FRESH_GRAD)
        assert valid is True


class TestExtractSkills:
    def test_skills_from_full_resume(self):
        skills = extract_skills_regex(RESUME_FULL)
        assert len(skills) > 0
        # At least one common skill should be found
        skill_names_lower = [s.lower() for s in skills]
        assert any("python" in s or "react" in s or "node" in s for s in skill_names_lower)

    def test_skills_from_indian_resume(self):
        skills = extract_skills_regex(RESUME_INDIAN)
        assert len(skills) > 0

    def test_skills_from_data_scientist(self):
        skills = extract_skills_regex(RESUME_DATA_SCIENTIST)
        assert len(skills) > 0

    def test_no_skills_section(self):
        skills = extract_skills_regex(NOT_A_RESUME)
        assert isinstance(skills, list)  # returns empty list, not error


class TestParseResume:
    def test_full_parse_returns_structure(self):
        result = parse_resume(RESUME_FULL, use_llm_fallback=False)
        assert "parsed" in result
        assert "confidence" in result
        assert "sections_found" in result
        parsed = result["parsed"]
        assert "contact" in parsed
        assert "skills" in parsed
        assert "education" in parsed

    def test_contact_in_parse(self):
        result = parse_resume(RESUME_FULL, use_llm_fallback=False)
        contact = result["parsed"]["contact"]
        assert contact.get("email") == "aditya@example.com"

    def test_overall_confidence_is_number(self):
        result = parse_resume(RESUME_FULL, use_llm_fallback=False)
        overall = result["confidence"]["overall"]
        assert isinstance(overall, (int, float))
        assert 0 <= overall <= 100

    def test_scanned_text_short(self):
        """Scanned text below threshold should still parse without crash."""
        result = parse_resume(SCANNED_TEXT, use_llm_fallback=False)
        assert result is not None

    def test_indian_resume_parses(self):
        result = parse_resume(RESUME_INDIAN, use_llm_fallback=False)
        assert result["parsed"]["contact"]["email"] == "rahul.sharma@gmail.com"

    def test_portfolio_resume_parses(self):
        result = parse_resume(RESUME_WITH_PORTFOLIO, use_llm_fallback=False)
        assert result["parsed"]["contact"].get("portfolio") is not None

    def test_fresh_grad_parses(self):
        result = parse_resume(RESUME_FRESH_GRAD, use_llm_fallback=False)
        assert result is not None
        assert len(result["sections_found"]) >= 2

    def test_data_scientist_parses(self):
        result = parse_resume(RESUME_DATA_SCIENTIST, use_llm_fallback=False)
        contact = result["parsed"]["contact"]
        assert "ananya.bose@research.org" in (contact.get("email") or "")

    def test_short_resume_parses(self):
        result = parse_resume(RESUME_SHORT_ONE_PAGE, use_llm_fallback=False)
        assert result is not None

    def test_docx_style_parses(self):
        result = parse_resume(RESUME_DOCX_STYLE, use_llm_fallback=False)
        assert result["parsed"]["contact"].get("email") == "priya.patel@outlook.com"

    def test_parse_with_pan_aadhaar_text(self):
        """Should not crash even if PAN/Aadhaar are in text (masking is done at gateway level)."""
        result = parse_resume(RESUME_WITH_PAN_AADHAAR, use_llm_fallback=False)
        assert result is not None
