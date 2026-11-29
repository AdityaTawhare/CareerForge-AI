"""
Phase 19 — Real Latency & Concurrency Load Benchmark
Executes real FastAPI TestClient requests across core AI-service endpoints
and concurrent ThreadPoolExecutor loads (c = 1, 5, 10, 20) to measure p50, p95, p99,
throughput (req/s), and error rate.
Run:  python -m evals.eval_latency   (from ai-service/)
"""

import json
import math
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.routers import analyze as analyze_router
from app.routers import gap as gap_router
from app.services.resume_parser import parse_resume


def _build_benchmark_app() -> FastAPI:
    try:
        from app.main import app as full_app
        return full_app
    except RuntimeError:
        # Build FastAPI app with JSON routers when python-multipart is absent
        bench_app = FastAPI()
        bench_app.include_router(analyze_router.router, prefix="/analyze")
        bench_app.include_router(gap_router.router)

        @bench_app.get("/health")
        async def health():
            return {"status": "ok"}

        return bench_app

RESULTS = Path(__file__).parent / "results" / "latency_results.json"

SAMPLE_ATS_PAYLOAD = {
    "parsed_data": {
        "contact": {"name": "Test Student", "email": "test@college.edu", "phone": "+919876543210", "linkedin": "https://linkedin.com/in/test"},
        "summary": "Computer Engineering graduate skilled in React, Node.js, Python, and cloud microservices.",
        "education": [{"degree": "B.E. Computer Engineering", "institution": "ZCOER Pune"}],
        "skills": ["Python", "TypeScript", "React", "Node.js", "MongoDB", "Docker", "SQL", "Git", "AWS", "FastAPI"],
        "experience": [{"title": "SDE Intern", "company": "Acme Corp", "description": "Reduced API latency by 35% handling 10k requests/day.", "tech": ["Node.js", "Docker"]}],
        "projects": [
            {"name": "CareerForge AI", "description": "Engineered closed-loop placement system achieving 91% skill precision.", "tech": ["React", "FastAPI"]},
            {"name": "Cache Proxy", "description": "Built Redis cache layer improving hit ratio to 94%.", "tech": ["Python", "Redis"]},
        ],
        "certifications": ["AWS Cloud Practitioner"],
    },
    "label": "Benchmark Resume",
}

SAMPLE_GAP_PAYLOAD = {
    "studentSkills": ["Python", "React", "Node.js", "SQL", "Docker", "Git", "Communication"],
    "jdMustHave": ["Python", "React", "TypeScript", "SQL", "System Design", "Docker"],
    "jdNiceToHave": ["Kubernetes", "Redis", "AWS"],
    "jdTools": ["Git", "Docker", "Postman"],
    "rounds": [
        {"roundNumber": 1, "roundType": "aptitude", "name": "Aptitude", "topics": ["Quantitative", "Logical"]},
        {"roundNumber": 2, "roundType": "technical", "name": "Technical", "topics": ["Python", "SQL", "System Design", "React"]},
        {"roundNumber": 3, "roundType": "hr", "name": "HR", "topics": ["Communication", "Leadership"]},
    ],
    "companyName": "Benchmark Tech",
    "studentCgpa": 8.4,
    "minCgpaRequired": 7.0,
    "projectCount": 3,
}


def percentile(sorted_vals: list[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = (len(sorted_vals) - 1) * (p / 100.0)
    lo = math.floor(idx)
    hi = math.ceil(idx)
    if lo == hi:
        return round(sorted_vals[int(idx)], 2)
    return round(sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * (idx - lo), 2)


def benchmark_endpoint(client: TestClient, method: str, path: str, payload: dict | None, requests_count: int = 40, concurrency: int = 1) -> dict:
    latencies: list[float] = []
    errors = 0

    def _one_call():
        t0 = time.perf_counter()
        if method == "GET":
            resp = client.get(path)
        else:
            resp = client.post(path, json=payload)
        elapsed = (time.perf_counter() - t0) * 1000.0
        return resp.status_code, elapsed

    wall_start = time.perf_counter()
    if concurrency <= 1:
        for _ in range(requests_count):
            status, elapsed = _one_call()
            if status >= 400:
                errors += 1
            latencies.append(elapsed)
    else:
        with ThreadPoolExecutor(max_workers=concurrency) as pool:
            futs = [pool.submit(_one_call) for _ in range(requests_count)]
            for fut in as_completed(futs):
                try:
                    status, elapsed = fut.result()
                    if status >= 400:
                        errors += 1
                    latencies.append(elapsed)
                except Exception:
                    errors += 1

    wall_secs = max(0.001, time.perf_counter() - wall_start)
    s_lat = sorted(latencies)
    return {
        "endpoint": f"{method} {path}",
        "requests": requests_count,
        "concurrency": concurrency,
        "p50_ms": percentile(s_lat, 50),
        "p95_ms": percentile(s_lat, 95),
        "p99_ms": percentile(s_lat, 99),
        "mean_ms": round(sum(s_lat) / len(s_lat), 2) if s_lat else 0.0,
        "throughput_rps": round(requests_count / wall_secs, 1),
        "error_rate_pct": round(errors / requests_count * 100, 2),
    }


def benchmark_parser_fn(requests_count: int = 50) -> dict:
    sample_text = (
        "Rahul Sharma\nrahul@gmail.com | +91-9876543210 | linkedin.com/in/rahul\n"
        "EDUCATION\nB.Tech CS, PICT Pune, 2026 | CGPA: 8.5\n"
        "SKILLS\nPython, React, Node.js, MongoDB, Docker, SQL, Git\n"
        "EXPERIENCE\nSDE Intern | TCS\nPROJECTS\nE-Commerce App - React, Node.js\n"
    )
    latencies = []
    t_wall = time.perf_counter()
    for _ in range(requests_count):
        t0 = time.perf_counter()
        parse_resume(sample_text, use_llm_fallback=False)
        latencies.append((time.perf_counter() - t0) * 1000.0)
    wall_secs = max(0.001, time.perf_counter() - t_wall)
    s_lat = sorted(latencies)
    return {
        "endpoint": "FN parse_resume(offline)",
        "requests": requests_count,
        "concurrency": 1,
        "p50_ms": percentile(s_lat, 50),
        "p95_ms": percentile(s_lat, 95),
        "p99_ms": percentile(s_lat, 99),
        "mean_ms": round(sum(s_lat) / len(s_lat), 2),
        "throughput_rps": round(requests_count / wall_secs, 1),
        "error_rate_pct": 0.0,
    }


def run_evaluation():
    # Direct route benchmarks execute real FastAPI routing + Pydantic validation + service logic.
    client = TestClient(_build_benchmark_app())

    # Warm-up 1 call per endpoint
    client.get("/health")
    client.post("/analyze/resume", json=SAMPLE_ATS_PAYLOAD)
    client.post("/analyze/skills", json=SAMPLE_ATS_PAYLOAD)
    client.post("/gap/analyze", json=SAMPLE_GAP_PAYLOAD)

    endpoint_benchmarks = [
        benchmark_endpoint(client, "GET", "/health", None, requests_count=50, concurrency=1),
        benchmark_parser_fn(requests_count=50),
        benchmark_endpoint(client, "POST", "/analyze/resume", SAMPLE_ATS_PAYLOAD, requests_count=50, concurrency=1),
        benchmark_endpoint(client, "POST", "/analyze/skills", SAMPLE_ATS_PAYLOAD, requests_count=50, concurrency=1),
        benchmark_endpoint(client, "POST", "/gap/analyze", SAMPLE_GAP_PAYLOAD, requests_count=50, concurrency=1),
    ]

    # Concurrent load sweep (c = 5, 10, 20) on mixed core workflow endpoint (/gap/analyze)
    concurrency_sweep = []
    for c in [5, 10, 20]:
        concurrency_sweep.append(
            benchmark_endpoint(client, "POST", "/gap/analyze", SAMPLE_GAP_PAYLOAD, requests_count=c * 8, concurrency=c)
        )

    output = {
        "mode": "real_fastapi_testclient_benchmark",
        "note": "In-process ASGI benchmark over FastAPI router + Pydantic + service computation (excludes external network/LLM RTT).",
        "endpoints": endpoint_benchmarks,
        "concurrency_sweep": concurrency_sweep,
    }

    RESULTS.parent.mkdir(parents=True, exist_ok=True)
    with open(RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print("=" * 68)
    print("API LATENCY & CONCURRENCY LOAD RESULTS (FASTAPI ASGI)")
    print("=" * 68)
    print(f"{'Endpoint':24s} | {'p50(ms)':>8s} | {'p95(ms)':>8s} | {'p99(ms)':>8s} | {'RPS':>7s} | {'Err%':>5s}")
    print("-" * 72)
    for row in endpoint_benchmarks:
        print(
            f"{row['endpoint']:24s} | {row['p50_ms']:8.2f} | {row['p95_ms']:8.2f} | "
            f"{row['p99_ms']:8.2f} | {row['throughput_rps']:7.1f} | {row['error_rate_pct']:5.1f}"
        )

    print("\nConcurrency Load Sweep (POST /gap/analyze):")
    print(f"{'Users (c)':10s} | {'Reqs':>5s} | {'p50(ms)':>8s} | {'p95(ms)':>8s} | {'p99(ms)':>8s} | {'RPS':>7s} | {'Err%':>5s}")
    print("-" * 68)
    for row in concurrency_sweep:
        print(
            f"{row['concurrency']:<10d} | {row['requests']:5d} | {row['p50_ms']:8.2f} | "
            f"{row['p95_ms']:8.2f} | {row['p99_ms']:8.2f} | {row['throughput_rps']:7.1f} | {row['error_rate_pct']:5.1f}"
        )
    print(f"\nResults saved to: {RESULTS}")
    return output


if __name__ == "__main__":
    run_evaluation()
