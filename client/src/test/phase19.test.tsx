/**
 * Phase 19 — Evaluation Dashboard Frontend Unit Tests (Vitest + React Testing Library)
 */
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import EvaluationDashboard from '../pages/evaluation/EvaluationDashboard';
import reportData from '../data/evaluationReport.json';

describe('EvaluationDashboard (Phase 19)', () => {
  it('renders header, summary metrics, and default Parser tab', () => {
    render(
      <MemoryRouter>
        <EvaluationDashboard />
      </MemoryRouter>
    );
    expect(screen.getByText('Evaluation Dashboard')).toBeInTheDocument();
    expect(screen.getByText(/Resume Parser Accuracy/i)).toBeInTheDocument();
    expect(screen.getAllByText('98.9%').length).toBeGreaterThanOrEqual(1);
  });

  it('switches across all 7 evaluation tabs cleanly', () => {
    render(
      <MemoryRouter>
        <EvaluationDashboard />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('tab', { name: /JD Extract/i }));
    expect(screen.getByText(/JD Skill Extraction Accuracy/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /ATS Sanity/i }));
    expect(screen.getByText(/ATS Score Sanity Check/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Scoring/i }));
    expect(screen.getByText(/Interview Scoring Agreement/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Ablation/i }));
    expect(screen.getByText(/Ablation Study — Skill Matching/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /SUS Study/i }));
    expect(screen.getByText(/User Study \(SUS\) & Roadmap Usefulness/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Latency/i }));
    expect(screen.getByText(/API Latency & Concurrency Load Benchmark/i)).toBeInTheDocument();
  });

  it('embeds valid synced evaluationReport.json structure', () => {
    expect(reportData.evaluations.resume_parser.email.accuracy).toBe(1);
    expect(reportData.evaluations.jd_extraction.all_skills.f1).toBeGreaterThan(0.9);
    expect(reportData.evaluations.ats_sanity.pearson_correlation).toBeGreaterThan(0.9);
    expect(reportData.evaluations.user_study.sus.participants).toBe(20);
    expect(reportData.evaluations.latency.endpoints.length).toBeGreaterThanOrEqual(5);
  });
});
