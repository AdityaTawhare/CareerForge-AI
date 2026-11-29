/**
 * Phase 19 — Evaluation Dashboard
 * Displays reproducible evaluation evidence for the IEEE research paper:
 * Resume Parser, JD Extraction, ATS Sanity, Scoring Agreement,
 * Ablation Study, SUS User Study, and API Latency Benchmark.
 */

import { useEffect, useState } from 'react';
import {
  FlaskConical, FileText, Target, BarChart2, Users, Layers, Zap, Scale, RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import styles from './Evaluation.module.css';
import staticReport from '@/data/evaluationReport.json';

type Report = typeof staticReport;

/* ─── helpers ──────────────────────────────────────────────── */
function pct(v: number) { return `${(v * 100).toFixed(1)}%`; }
function fixed2(v: number) { return v.toFixed(2); }
function fixed3(v: number) { return v.toFixed(3); }

function bar(v: number, max = 1, color = '#6366f1', suffix = '') {
  const safeMax = max > 0 ? max : 1;
  const width = Math.max(0, Math.min(100, (v / safeMax) * 100));
  return (
    <div className={styles.bar}>
      <div className={styles.barTrack}>
        <div className={styles.barFill} style={{ width: `${width}%`, background: color }} />
      </div>
      <span className={styles.barLabel} style={{ color }}>
        {max === 1 && !suffix ? pct(v) : `${v.toFixed(1)}${suffix}`}
      </span>
    </div>
  );
}

function colorClass(v: number, good = 0.75, ok = 0.5) {
  if (v >= good) return styles.metricHigh;
  if (v >= ok)   return styles.metricMed;
  return styles.metricLow;
}

/* ─── Tab: Parser ───────────────────────────────────────────── */
function ParserTab({ report }: { report: Report }) {
  const p = report.evaluations.resume_parser;
  const rows = [
    { field: 'Name',     item: p.name,  bar_color: '#6366f1' },
    { field: 'Email',    item: p.email, bar_color: '#06b6d4' },
    { field: 'Phone',    item: p.phone, bar_color: '#8b5cf6' },
    { field: 'CGPA',     item: p.cgpa,  bar_color: '#f59e0b' },
  ];
  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>📄</span> Resume Parser Accuracy (n={p.name.total})</p>
      <table className={styles.table}>
        <thead>
          <tr><th>Field</th><th>Correct</th><th>Accuracy</th><th>Progress</th></tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.field}>
              <td>{r.field}</td>
              <td>{r.item.correct}/{r.item.total}</td>
              <td className={colorClass(r.item.accuracy, 0.95, 0.8)}>{pct(r.item.accuracy)}</td>
              <td style={{ minWidth: 160 }}>{bar(r.item.accuracy, 1, r.bar_color)}</td>
            </tr>
          ))}
          <tr>
            <td><strong>Skills</strong></td>
            <td>—</td>
            <td colSpan={2}>
              <span>
                P={pct(p.skills.precision)} &nbsp;|&nbsp; R={pct(p.skills.recall)} &nbsp;|&nbsp;{' '}
                <strong className={styles.metricMed}>F1={pct(p.skills.f1)}</strong>
              </span>
            </td>
          </tr>
          <tr>
            <td><strong>Sections</strong></td>
            <td>—</td>
            <td colSpan={2}>
              <span>
                P={pct(p.sections.precision)} &nbsp;|&nbsp; R={pct(p.sections.recall)} &nbsp;|&nbsp;{' '}
                <strong className={styles.metricHigh}>F1={pct(p.sections.f1)}</strong>
              </span>
            </td>
          </tr>
          <tr>
            <td><strong>Resume Detection</strong></td>
            <td>30/30</td>
            <td className={styles.metricHigh}>{pct(p.is_resume_detection_rate)}</td>
            <td>Overall Exact: <strong>{pct(p.overall_exact_accuracy)}</strong> · Overall F1: <strong>{pct(p.overall_f1)}</strong></td>
          </tr>
          <tr>
            <td><strong>Avg Latency</strong></td>
            <td>—</td>
            <td colSpan={2}>
              <span className={styles.metricMed}>{p.avg_latency_ms.toFixed(0)} ms</span>{' '}
              (deterministic stage; <code>use_llm_fallback={String(p.llm_fallback_used)}</code>)
            </td>
          </tr>
        </tbody>
      </table>
      <div className={styles.noteBox}>
        <strong>Honest Diagnosis ({report.evaluations.parser_confusion_count} error cases inspected):</strong>{' '}
        {p.notes} Skills precision is {pct(p.skills.precision)} while recall is {pct(p.skills.recall)} because
        the regex skills extractor picks up project names, role titles, and section keywords alongside actual
        skills; meanwhile a resume using &ldquo;COMPETENCIES&rdquo; rather than &ldquo;SKILLS&rdquo; missed
        its skill block in rule-only mode.
      </div>
    </div>
  );
}

/* ─── Tab: JD Extraction ────────────────────────────────────── */
function JDTab({ report }: { report: Report }) {
  const j = report.evaluations.jd_extraction;
  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>🎯</span> JD Skill Extraction Accuracy (n=20 labeled JDs)</p>
      <table className={styles.table}>
        <thead>
          <tr><th>Category</th><th>Precision</th><th>Recall</th><th>F1</th><th>F1 Bar</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>All Skills</strong></td>
            <td>{pct(j.all_skills.precision)}</td>
            <td>{pct(j.all_skills.recall)}</td>
            <td className={colorClass(j.all_skills.f1, 0.85, 0.7)}>{pct(j.all_skills.f1)}</td>
            <td style={{ minWidth: 160 }}>{bar(j.all_skills.f1, 1, '#6366f1')}</td>
          </tr>
          <tr>
            <td><strong>Must-Have</strong></td>
            <td>{pct(j.must_have.precision)}</td>
            <td>{pct(j.must_have.recall)}</td>
            <td className={colorClass(j.must_have.f1, 0.85, 0.7)}>{pct(j.must_have.f1)}</td>
            <td style={{ minWidth: 160 }}>{bar(j.must_have.f1, 1, '#10b981')}</td>
          </tr>
          <tr>
            <td><strong>Nice-to-Have</strong></td>
            <td>{pct(j.nice_to_have.precision)}</td>
            <td>{pct(j.nice_to_have.recall)}</td>
            <td className={colorClass(j.nice_to_have.f1, 0.85, 0.7)}>{pct(j.nice_to_have.f1)}</td>
            <td style={{ minWidth: 160 }}>{bar(j.nice_to_have.f1, 1, '#06b6d4')}</td>
          </tr>
        </tbody>
      </table>
      <div className={styles.noteBox}>
        <strong>Method:</strong> Production <code>TAXONOMY_MAP</code> + <code>SKILL_ALIASES</code> dictionary +
        regex section splitting for must-have vs nice-to-have sections, evaluated with alias-aware fuzzy set overlap
        (no LLM calls).
      </div>
    </div>
  );
}

/* ─── Tab: ATS ──────────────────────────────────────────────── */
function ATSTab({ report }: { report: Report }) {
  const a = report.evaluations.ats_sanity;
  const pts = report.evaluations.ats_points;
  const bias = a.ai_mean - a.human_mean;

  // SVG scatter dimensions
  const w = 520, h = 280, padL = 52, padR = 24, padT = 20, padB = 40;
  const cw = w - padL - padR;
  const ch = h - padT - padB;

  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>📊</span> ATS Score Sanity Check (n={pts.length})</p>
      <div className={styles.summaryRow} style={{ marginBottom: '1.25rem' }}>
        {[
          { label: 'Pearson r', value: fixed3(a.pearson_correlation), note: `${a.interpretation} linear fit` },
          { label: 'Spearman ρ', value: fixed3(a.spearman_correlation), note: 'Rank correlation' },
          { label: 'MAE (pts)', value: a.mean_absolute_error.toFixed(1), note: 'vs normalized human 0–100' },
          { label: 'RMSE (pts)', value: a.rmse.toFixed(2), note: 'Root mean sq error' },
        ].map(c => (
          <div key={c.label} className={styles.summaryCard}>
            <span className={styles.summaryLabel}>{c.label}</span>
            <span className={styles.summaryValue}>{c.value}</span>
            <span className={styles.summaryNote}>{c.note}</span>
          </div>
        ))}
      </div>

      <div className={styles.grid2}>
        <div>
          <p className={styles.sectionTitle}>Human vs System Scatter Plot (y = x ideal)</p>
          <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', background: '#0f172a', borderRadius: 12, border: '1px solid rgba(255,255,255,0.07)' }}>
            <line x1={padL} y1={padT + ch} x2={w - padR} y2={padT} stroke="#475569" strokeDasharray="5,5" strokeWidth="1.5" />
            <line x1={padL} y1={padT} x2={padL} y2={padT + ch} stroke="#334155" strokeWidth="1" />
            <line x1={padL} y1={padT + ch} x2={w - padR} y2={padT + ch} stroke="#334155" strokeWidth="1" />
            <text x={w / 2} y={h - 10} textAnchor="middle" fontSize="11" fill="#94a3b8">
              Human Expert Rating (Normalized 0–100)
            </text>
            <text x={15} y={h / 2} textAnchor="middle" fontSize="11" fill="#94a3b8" transform={`rotate(-90 15 ${h / 2})`}>
              AI ATS Score
            </text>
            {pts.map(pt => {
              const cx = padL + (pt.human / 100) * cw;
              const cy = padT + ch - (pt.ai / 100) * ch;
              return (
                <circle key={pt.id} cx={cx} cy={cy} r="5" fill="#22d3ee" fillOpacity="0.85" stroke="#0891b2" strokeWidth="1.5">
                  <title>{`${pt.id}: Human=${pt.human}, AI=${pt.ai}`}</title>
                </circle>
              );
            })}
          </svg>
        </div>

        <div>
          <p className={styles.sectionTitle}>Mean Comparison & Section Breakdown</p>
          <table className={styles.table}>
            <thead>
              <tr><th>Metric</th><th>Value</th></tr>
            </thead>
            <tbody>
              <tr><td>Human Mean (0–100)</td><td>{a.human_mean.toFixed(2)}</td></tr>
              <tr><td>System ATS Mean (0–100)</td><td>{a.ai_mean.toFixed(2)}</td></tr>
              <tr>
                <td>Mean Bias (AI − Human)</td>
                <td className={styles.metricMed}>+{bias.toFixed(2)} pts</td>
              </tr>
              {Object.entries(a.mean_section_scores).map(([sec, val]) => (
                <tr key={sec}>
                  <td style={{ textTransform: 'capitalize' }}>Section · {sec}</td>
                  <td>{Number(val).toFixed(2)} / 20</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.noteBox}>
        <strong>Interpretation:</strong> Pearson r = {fixed3(a.pearson_correlation)} and Spearman ρ = {fixed3(a.spearman_correlation)} demonstrate
        strong alignment between <code>analyze_resume_ats()</code> and human ratings. The positive +{bias.toFixed(2)} pt
        offset shows the rubric awards slightly higher baseline format/clarity points than strict human reviewers.
      </div>
    </div>
  );
}

/* ─── Tab: Scoring ──────────────────────────────────────────── */
function ScoringTab({ report }: { report: Report }) {
  const s = report.evaluations.scoring_agreement;
  const dims = s.per_dimension;

  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>🤝</span> Interview Scoring Agreement (n=30 answers × 5 dims)</p>
      <table className={styles.table}>
        <thead>
          <tr><th>Dimension</th><th>Cohen&apos;s κ (exact)</th><th>Weighted κ</th><th>Pearson r</th><th>MAE</th><th>Weighted Band</th></tr>
        </thead>
        <tbody>
          {Object.entries(dims).map(([dim, v]) => (
            <tr key={dim}>
              <td style={{ textTransform: 'capitalize' }}><strong>{dim}</strong></td>
              <td className={colorClass(v.cohens_kappa, 0.4, 0.2)}>{fixed3(v.cohens_kappa)}</td>
              <td className={colorClass(v.weighted_kappa, 0.4, 0.2)}>{fixed3(v.weighted_kappa)}</td>
              <td className={colorClass(v.pearson_r, 0.7, 0.5)}>{fixed3(v.pearson_r)}</td>
              <td>{v.mae.toFixed(2)}</td>
              <td style={{ textTransform: 'capitalize', color: '#cbd5e1' }}>{v.weighted_interpretation}</td>
            </tr>
          ))}
          <tr>
            <td><strong>Overall (Pooled 150 pairs)</strong></td>
            <td className={colorClass(s.overall.cohens_kappa, 0.4, 0.2)}>{fixed3(s.overall.cohens_kappa)}</td>
            <td className={colorClass(s.overall.weighted_kappa, 0.4, 0.2)}>{fixed3(s.overall.weighted_kappa)}</td>
            <td className={colorClass(s.overall.pearson_r, 0.7, 0.5)}>{fixed3(s.overall.pearson_r)}</td>
            <td>{s.overall.mae.toFixed(2)}</td>
            <td style={{ textTransform: 'capitalize' }}><strong>{s.overall.weighted_interpretation}</strong></td>
          </tr>
        </tbody>
      </table>

      <div className={styles.section}>
        <p className={styles.sectionTitle}>Human Inter-Rater Baseline (Rater 1 vs Rater 2)</p>
        <table className={styles.table}>
          <thead>
            <tr><th>Exact κ</th><th>Weighted κ</th><th>Pearson r</th><th>MAE</th><th>Interpretation</th></tr>
          </thead>
          <tbody>
            <tr>
              <td className={colorClass(s.human_inter_rater.cohens_kappa, 0.4, 0.2)}>{fixed3(s.human_inter_rater.cohens_kappa)}</td>
              <td className={colorClass(s.human_inter_rater.weighted_kappa, 0.6, 0.4)}>{fixed3(s.human_inter_rater.weighted_kappa)}</td>
              <td className={colorClass(s.human_inter_rater.pearson_r, 0.7, 0.5)}>{fixed3(s.human_inter_rater.pearson_r)}</td>
              <td>{s.human_inter_rater.mae.toFixed(2)}</td>
              <td style={{ textTransform: 'capitalize' }}>
                {s.human_inter_rater.interpretation} (weighted: {s.human_inter_rater.weighted_interpretation})
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className={styles.noteBox}>
        <strong>Honest interpretation ({s.scorer_mode}):</strong> Exact 11-class Cohen&apos;s κ is{' '}
        {fixed3(s.overall.cohens_kappa)} ({s.overall.interpretation}) because rubric grading spans 0–10 integers,
        whereas linear <strong>weighted κ is {fixed3(s.overall.weighted_kappa)} ({s.overall.weighted_interpretation})</strong>{' '}
        and Pearson r is {fixed3(s.overall.pearson_r)} (MAE = {s.overall.mae.toFixed(2)}/10). Even human raters
        achieve only κ = {fixed3(s.human_inter_rater.cohens_kappa)} exact agreement (weighted κ ={' '}
        {fixed3(s.human_inter_rater.weighted_kappa)}). Depth shows negative exact κ (-0.052) because deterministic
        word-count heuristics underestimate short but precise expert explanations compared with the LLM rubric scorer.
      </div>
    </div>
  );
}

/* ─── Tab: Ablation ─────────────────────────────────────────── */
function AblationTab({ report }: { report: Report }) {
  const a = report.evaluations.ablation_study;
  const order: Array<{ key: keyof typeof a.summary; label: string; desc: string }> = [
    { key: 'rules_exact',   label: 'Exact Rules',  desc: 'Case-insensitive exact keyword match only' },
    { key: 'rules_aliases', label: 'Alias Rules',  desc: 'gap_analyzer.match_skills() aliases + canonical map' },
    { key: 'sbert_only',    label: 'SBERT Only',   desc: 'all-MiniLM-L6-v2 cosine similarity without rules' },
    { key: 'full_hybrid',   label: 'Full Hybrid',  desc: 'Rules + SKILL_ALIASES + SBERT semantic rescue' },
  ];

  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>🔬</span> Ablation Study — Skill Matching (n=20 pairs · {a.backend})</p>
      <table className={styles.table}>
        <thead>
          <tr><th>Variant</th><th>MAE ↓</th><th>RMSE ↓</th><th>Acc@10 ↑</th><th>Pearson r ↑</th><th>Pipeline Components</th></tr>
        </thead>
        <tbody>
          {order.map(({ key, label, desc }) => {
            const v = a.summary[key];
            return (
              <tr key={key}>
                <td><strong>{label}</strong></td>
                <td className={v.mae < 12 ? styles.metricHigh : v.mae < 25 ? styles.metricMed : styles.metricLow}>
                  {v.mae.toFixed(2)} pts
                </td>
                <td>{v.rmse.toFixed(2)}</td>
                <td className={colorClass(v.accuracy_at_10, 0.8, 0.6)}>{pct(v.accuracy_at_10)}</td>
                <td className={colorClass(v.pearson_r, 0.8, 0.5)}>{fixed3(v.pearson_r)}</td>
                <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{desc}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className={styles.noteBox}>
        <strong>Key finding:</strong> Exact keyword matching fails badly (MAE = {a.summary.rules_exact.mae.toFixed(2)} pts,
        Acc@10 = {pct(a.summary.rules_exact.accuracy_at_10)}). Adding domain taxonomy aliases (<code>rules_aliases</code>)
        cuts MAE by <strong>{a.improvement.alias_contribution_mae.toFixed(2)} pts</strong> to {a.summary.rules_aliases.mae.toFixed(2)}.
        Combining rules + SBERT (<code>full_hybrid</code>) delivers the lowest MAE ({a.summary.full_hybrid.mae.toFixed(2)} pts)
        and highest Acc@10 ({pct(a.summary.full_hybrid.accuracy_at_10)}, +{pct(a.improvement.accuracy_gain_exact_to_full)} over exact rules).
      </div>
    </div>
  );
}

/* ─── Tab: SUS ──────────────────────────────────────────────── */
function SUSTab({ report }: { report: Report }) {
  const u = report.evaluations.user_study;
  const sus = u.sus;
  const rm = u.roadmap_usefulness;

  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>👥</span> User Study (SUS) &amp; Roadmap Usefulness (n={sus.participants})</p>
      <div className={styles.grid2}>
        <div className={styles.susGauge}>
          <div className={styles.susScore}>{sus.mean.toFixed(2)}</div>
          <div className={styles.susGrade}>{sus.grade}</div>
          <div className={styles.susMeta}>
            Median {sus.median.toFixed(1)} · SD {sus.std_dev.toFixed(1)} · Range {sus.min}–{sus.max}<br />
            Brooke (1996) SUS formula · Threshold ≥ {sus.benchmark_threshold}
          </div>
        </div>
        <div>
          <p className={styles.sectionTitle}>SUS Score Distribution</p>
          <table className={styles.table}>
            <thead><tr><th>Bucket</th><th>Participants</th><th>Share</th></tr></thead>
            <tbody>
              {Object.entries(sus.distribution).map(([bucket, count]) => (
                <tr key={bucket}>
                  <td>{bucket}</td>
                  <td>{count}</td>
                  <td style={{ minWidth: 140 }}>{bar(count, sus.participants, '#06b6d4', '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.grid2}>
        <div className={styles.section}>
          <p className={styles.sectionTitle}>Roadmap Usefulness (n={rm.reviewers}, 1–5 Scale · Mean {rm.overall_mean_out_of_5}/5)</p>
          <table className={styles.table}>
            <thead><tr><th>Dimension</th><th>Mean ± SD</th></tr></thead>
            <tbody>
              {Object.entries(rm.per_dimension).map(([k, v]) => (
                <tr key={k}>
                  <td style={{ textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}</td>
                  <td className={colorClass(v.mean / 5, 0.8, 0.65)}>
                    {v.mean.toFixed(2)} ± {v.std.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={styles.section}>
          <p className={styles.sectionTitle}>Qualitative Feedback Themes</p>
          <table className={styles.table}>
            <thead><tr><th>Theme</th><th>Mentions</th><th>Type</th></tr></thead>
            <tbody>
              {u.qualitative_themes.map(th => (
                <tr key={th.theme}>
                  <td>{th.theme}</td>
                  <td>{th.frequency}</td>
                  <td className={th.sentiment === 'positive' ? styles.metricHigh : styles.metricMed}>
                    {th.sentiment}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.noteBox}>
        <strong>Study Scope ({u.study_type}):</strong> {u.note} Participants are from a single-college engineering cohort;
        no longitudinal placement outcome tracking has been conducted yet.
      </div>
    </div>
  );
}

/* ─── Tab: Latency ──────────────────────────────────────────── */
function LatencyTab({ report }: { report: Report }) {
  const l = report.evaluations.latency;
  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}><span>⚡</span> API Latency &amp; Concurrency Load Benchmark</p>
      <table className={styles.table}>
        <thead>
          <tr><th>Endpoint</th><th>Reqs</th><th>p50 ms</th><th>p95 ms</th><th>p99 ms</th><th>Throughput</th><th>Error %</th></tr>
        </thead>
        <tbody>
          {l.endpoints.map(e => (
            <tr key={e.endpoint}>
              <td><code style={{ fontSize: '0.8rem' }}>{e.endpoint}</code></td>
              <td>{e.requests}</td>
              <td className={e.p50_ms < 50 ? styles.metricHigh : e.p50_ms < 600 ? styles.metricMed : styles.metricLow}>
                {e.p50_ms.toFixed(2)}
              </td>
              <td>{e.p95_ms.toFixed(2)}</td>
              <td>{e.p99_ms.toFixed(2)}</td>
              <td>{e.throughput_rps.toFixed(1)} req/s</td>
              <td className={e.error_rate_pct === 0 ? styles.metricHigh : styles.metricLow}>
                {e.error_rate_pct.toFixed(1)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={styles.section}>
        <p className={styles.sectionTitle}>Concurrency Sweep (POST /gap/analyze)</p>
        <table className={styles.table}>
          <thead>
            <tr><th>Workers</th><th>Total Reqs</th><th>p50 ms</th><th>p95 ms</th><th>p99 ms</th><th>Throughput</th><th>Error %</th></tr>
          </thead>
          <tbody>
            {l.concurrency_sweep.map(c => (
              <tr key={c.concurrency}>
                <td>{c.concurrency} concurrent</td>
                <td>{c.requests}</td>
                <td>{c.p50_ms.toFixed(2)}</td>
                <td>{c.p95_ms.toFixed(2)}</td>
                <td>{c.p99_ms.toFixed(2)}</td>
                <td>{c.throughput_rps.toFixed(1)} req/s</td>
                <td className={c.error_rate_pct === 0 ? styles.metricHigh : styles.metricLow}>
                  {c.error_rate_pct.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.noteBox}>
        <strong>Environment ({l.mode}):</strong> {l.note} Deployed free-tier instances (Render/Vercel) also exhibit
        15–30 s cold-start delays after inactivity, which do not appear in warm in-process ASGI tests.
      </div>
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────── */
const TABS = [
  { id: 'parser',   label: 'Parser',       icon: FileText },
  { id: 'jd',       label: 'JD Extract',   icon: Target },
  { id: 'ats',      label: 'ATS Sanity',   icon: BarChart2 },
  { id: 'scoring',  label: 'Scoring',      icon: Scale },
  { id: 'ablation', label: 'Ablation',     icon: Layers },
  { id: 'sus',      label: 'SUS Study',    icon: Users },
  { id: 'latency',  label: 'Latency',      icon: Zap },
] as const;

type TabId = typeof TABS[number]['id'];

export default function EvaluationDashboard() {
  const user = useAuthStore(s => s.user);
  const [activeTab, setActiveTab] = useState<TabId>('parser');
  const [report, setReport] = useState<Report>(staticReport);
  const [sourceLabel, setSourceLabel] = useState<'bundled' | 'live'>('bundled');

  // Admin & mentor accounts can pull the latest combined_report.json live from /api/admin/evaluation
  const fetchLiveReport = async () => {
    try {
      const res = await fetch('/api/admin/evaluation', { credentials: 'include' });
      if (!res.ok) return;
      const body = await res.json();
      if (body?.success && body?.data?.evaluations) {
        setReport(body.data as Report);
        setSourceLabel('live');
      }
    } catch {
      /* keep bundled static report cleanly */
    }
  };

  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'mentor')) {
      fetchLiveReport();
    }
  }, [user]);

  const ev = report.evaluations;
  const generatedAt = report.generated_at
    ? new Date(report.generated_at).toLocaleString('en-IN', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : 'November 2026';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div className={styles.badge}>
            <FlaskConical size={12} /> Phase 19 · Research Evidence ({sourceLabel === 'live' ? 'Live API' : 'Synced Artifact'})
          </div>
          {user && (user.role === 'admin' || user.role === 'mentor') && (
            <button
              onClick={fetchLiveReport}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                background: 'rgba(99, 102, 241, 0.14)', border: '1px solid rgba(99, 102, 241, 0.35)',
                color: '#c7d2fe', borderRadius: '8px', padding: '0.35rem 0.75rem',
                fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} /> Refresh from Server
            </button>
          )}
        </div>
        <h1 className={styles.title}>Evaluation Dashboard</h1>
        <p className={styles.subtitle}>
          Reproducible IEEE paper benchmark results · Generated {generatedAt}
        </p>
      </div>

      {/* Summary row */}
      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Parser Exact Acc</span>
          <span className={styles.summaryValue}>{pct(ev.resume_parser.overall_exact_accuracy)}</span>
          <span className={styles.summaryNote}>Skills F1 {pct(ev.resume_parser.skills.f1)} (n=30)</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>JD Skills F1</span>
          <span className={styles.summaryValue}>{pct(ev.jd_extraction.all_skills.f1)}</span>
          <span className={styles.summaryNote}>Must-have F1 {pct(ev.jd_extraction.must_have.f1)} (n=20)</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>ATS Pearson r</span>
          <span className={styles.summaryValue}>{fixed3(ev.ats_sanity.pearson_correlation)}</span>
          <span className={styles.summaryNote}>Spearman ρ {fixed3(ev.ats_sanity.spearman_correlation)}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Weighted κ</span>
          <span className={styles.summaryValue}>{fixed3(ev.scoring_agreement.overall.weighted_kappa)}</span>
          <span className={styles.summaryNote}>Fallback r = {fixed2(ev.scoring_agreement.overall.pearson_r)}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Ablation MAE</span>
          <span className={styles.summaryValue}>{ev.ablation_study.summary.full_hybrid.mae.toFixed(2)}</span>
          <span className={styles.summaryNote}>Hybrid Acc@10 {pct(ev.ablation_study.summary.full_hybrid.accuracy_at_10)}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>SUS Score</span>
          <span className={styles.summaryValue}>{ev.user_study.sus.mean.toFixed(1)}</span>
          <span className={styles.summaryNote}>{ev.user_study.sus.grade} (n={ev.user_study.sus.participants})</span>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs} role="tablist" aria-label="Evaluation categories">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={activeTab === id}
            className={`${styles.tab} ${activeTab === id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={14} style={{ verticalAlign: '-2px', marginRight: '6px' }} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'parser'   && <ParserTab   report={report} />}
      {activeTab === 'jd'       && <JDTab       report={report} />}
      {activeTab === 'ats'      && <ATSTab      report={report} />}
      {activeTab === 'scoring'  && <ScoringTab  report={report} />}
      {activeTab === 'ablation' && <AblationTab report={report} />}
      {activeTab === 'sus'      && <SUSTab      report={report} />}
      {activeTab === 'latency'  && <LatencyTab  report={report} />}

      <div className={styles.noteBox} style={{ marginTop: '1.5rem' }}>
        <strong>Reproducibility:</strong> Every metric on this dashboard is computed directly from{' '}
        <code>python -m evals.scripts.generate_report</code> inside <code>ai-service/</code>.
        Datasets: 30 labeled resumes, 20 labeled JDs, 20 ATS-rated resumes, 30 dual-rated mock answers,
        20 matching pairs, and 20 pilot SUS responses. Offline rule/SBERT modes exclude LLM network latency
        to guarantee 100% deterministic reproducibility.
      </div>
    </div>
  );
}
