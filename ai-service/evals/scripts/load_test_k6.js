import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Phase 19 — k6 HTTP Load Test for CareerForge AI
 * Run against running services (Node :5000, AI Service :8000):
 *   k6 run ai-service/evals/scripts/load_test_k6.js
 */
export const options = {
  stages: [
    { duration: '15s', target: 5 },   // Warm up to 5 concurrent users
    { duration: '20s', target: 10 },  // Ramp to 10 concurrent users
    { duration: '20s', target: 20 },  // Peak at 20 concurrent users
    { duration: '10s', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.05'],
  },
};

const NODE_URL = __ENV.NODE_URL || 'http://localhost:5000';
const AI_URL   = __ENV.AI_URL   || 'http://localhost:8000';

export default function () {
  const healthNode = http.get(`${NODE_URL}/api/health`);
  check(healthNode, { 'node health 200': (r) => r.status === 200 });

  const healthAi = http.get(`${AI_URL}/health`);
  check(healthAi, { 'ai health 200': (r) => r.status === 200 });

  const gapPayload = JSON.stringify({
    studentSkills: ['Python', 'React', 'SQL', 'Docker'],
    jdMustHave: ['Python', 'React', 'TypeScript', 'SQL', 'Docker'],
    jdNiceToHave: ['Kubernetes', 'AWS'],
    jdTools: ['Git', 'Docker'],
    rounds: [],
    companyName: 'TestCorp',
    projectCount: 2,
  });

  const gapRes = http.post(`${AI_URL}/gap/analyze`, gapPayload, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(gapRes, { 'gap analyze 200': (r) => r.status === 200 });

  sleep(0.5);
}

