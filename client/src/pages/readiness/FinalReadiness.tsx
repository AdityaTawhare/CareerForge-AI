import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Readiness.module.css';
import { ROUTES } from '@/lib/constants';

// ── Types ────────────────────────────────────────────────────────────────────

interface RoundScores {
  technical?: number;
  aptitude?: number;
  hr?: number;
  resumeMatch?: number;
  projects?: number;
}

interface FormulaEntry {
  component: string;
  raw: number;
  weight: string;
  weighted: number;
}

interface ReadinessReport {
  _id: string;
  overallScore: number;
  roundScores: RoundScores;
  formulaBreakdown: FormulaEntry[];
  decision: 'READY' | 'NOT_READY';
  reasons: string[];
  nextSteps: string[];
  threshold: number;
  overridden: boolean;
}

const ROUND_LABEL: Record<string, string> = {
  technical: 'Technical',
  aptitude: 'Aptitude',
  hr: 'HR',
  resumeMatch: 'Resume Match',
  projects: 'Projects',
};

const ROUND_MIN = 60;

function ScoreRing({ score }: { score: number }) {
  const r = 60;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const color = pct >= 75 ? '#48bb78' : pct >= 60 ? '#ecc94b' : '#fc814a';
  return (
    <div className={styles.ringWrap}>
      <svg className={styles.ring} width="160" height="160" viewBox="0 0 160 160">
        <circle className={styles.ringBg} cx="80" cy="80" r={r} />
        <circle
          className={styles.ringProgress}
          cx="80" cy="80" r={r}
          style={{ stroke: color, strokeDasharray: circ, strokeDashoffset: offset }}
        />
      </svg>
      <div className={styles.ringLabel}>
        <span className={styles.bigScore} style={{ color }}>{Math.round(pct)}</span>
        <span className={styles.scoreMax}>/100</span>
      </div>
    </div>
  );
}

// ── Component ────────────────────────────────────────────────────────────────

export default function FinalReadiness() {
  const [report, setReport] = useState<ReadinessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [assessing, setAssessing] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = async () => {
    try {
      const res = await fetch('/api/readiness', { credentials: 'include' });
      if (res.ok) {
        const d = await res.json();
        if (d.data) setReport(d.data);
      }
    } catch (_e) {
      // no existing report yet
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, []);

  const handleAssess = async () => {
    setAssessing(true);
    setError('');
    try {
      const res = await fetch('/api/readiness/assess', {
        method: 'POST',
        credentials: 'include',
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Assessment failed');
      setReport(d.data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Assessment failed');
    } finally {
      setAssessing(false);
    }
  };

  const handleOverride = async () => {
    setOverriding(true);
    setError('');
    try {
      const res = await fetch('/api/readiness/override', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Manual override by user' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Override failed');
      setReport(d.data);
      setShowModal(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Override failed');
    } finally {
      setOverriding(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.page} style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <div className={styles.spinner} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 style={{ marginBottom: '1.5rem' }}>Company Readiness Check</h1>

      {error && <p className={styles.error}>{error}</p>}

      {!report ? (
        <div className={styles.emptyState}>
          <p>No readiness assessment found. Run your first assessment to get your score.</p>
          <br />
          <button
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={handleAssess}
            disabled={assessing}
          >
            {assessing ? <span className={styles.spinner} /> : '🚀 Run Assessment'}
          </button>
        </div>
      ) : (
        <>
          {/* Score Ring */}
          <div className={styles.scoreSection}>
            <ScoreRing score={report.overallScore} />
            {report.overridden && (
              <span style={{ fontSize: '0.78rem', color: '#ecc94b' }}>
                ⚠️ Score overridden manually
              </span>
            )}
          </div>

          {/* Decision Banner */}
          <div
            className={`${styles.banner} ${report.decision === 'READY' ? styles.bannerReady : styles.bannerNotReady}`}
          >
            {report.decision === 'READY' ? '✅ READY for Interview' : '❌ NOT READY — gaps detected'}
            <span style={{ marginLeft: 'auto', fontSize: '0.8rem', opacity: 0.8 }}>
              Threshold: ≥{report.threshold} overall, ≥{ROUND_MIN} each round
            </span>
          </div>

          {/* Formula Breakdown */}
          {report.formulaBreakdown?.length > 0 && (
            <div className={styles.formulaCard}>
              <h3>Score Formula</h3>
              <table className={styles.formulaTable}>
                <thead>
                  <tr>
                    <th>Component</th>
                    <th>Score (0-10)</th>
                    <th>Weight</th>
                    <th>Contribution</th>
                  </tr>
                </thead>
                <tbody>
                  {report.formulaBreakdown.map((row) => (
                    <tr key={row.component}>
                      <td>{row.component}</td>
                      <td>{row.raw?.toFixed(1)}</td>
                      <td>{row.weight}</td>
                      <td>{row.weighted?.toFixed(1)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3}>Overall Score</td>
                    <td>{report.overallScore?.toFixed(1)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Per-Round Cards */}
          {report.roundScores && Object.keys(report.roundScores).length > 0 && (
            <div className={styles.roundsGrid}>
              {Object.entries(report.roundScores).map(([k, v]) => {
                const val = typeof v === 'number' ? v : 0;
                const pass = val >= ROUND_MIN;
                return (
                  <div className={styles.roundCard} key={k}>
                    <h4>{ROUND_LABEL[k] ?? k}</h4>
                    <div className={styles.roundScore} style={{ color: pass ? '#48bb78' : '#fc814a' }}>
                      {val.toFixed(0)}
                    </div>
                    <div className={styles.scoreBar}>
                      <div
                        className={`${styles.scoreBarFill} ${pass ? styles.barPass : styles.barFail}`}
                        style={{ width: `${val}%` }}
                      />
                    </div>
                    <div className={styles.roundStatus} style={{ color: pass ? '#48bb78' : '#fc814a' }}>
                      {pass ? '✓ Above threshold' : `✗ Below ${ROUND_MIN}`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Reasons (if NOT READY) */}
          {report.decision === 'NOT_READY' && report.reasons?.length > 0 && (
            <div className={styles.listCard}>
              <h3>Why Not Ready</h3>
              <ul>
                {report.reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}

          {/* Next Steps */}
          {report.nextSteps?.length > 0 && (
            <div className={styles.listCard}>
              <h3>Next Steps</h3>
              <ul>
                {report.nextSteps.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className={styles.actions}>
            <button
              className={`${styles.btn} ${styles.btnOutline}`}
              onClick={handleAssess}
              disabled={assessing}
            >
              {assessing ? <span className={styles.spinner} /> : '🔄 Re-Assess'}
            </button>

            {report.decision === 'READY' && (
              <Link
                to={ROUTES.INTERVIEW_PLAN}
                className={`${styles.btn} ${styles.btnSuccess}`}
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              >
                📋 View Final Prep →
              </Link>
            )}

            {report.decision === 'NOT_READY' && !report.overridden && (
              <button
                className={`${styles.btn} ${styles.btnDanger}`}
                onClick={() => setShowModal(true)}
              >
                ⚡ Override to READY
              </button>
            )}

            <Link
              to={ROUTES.JOB_TRACKER}
              className={`${styles.btn} ${styles.btnOutline}`}
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              📌 Job Tracker
            </Link>
          </div>
        </>
      )}

      {/* Override Confirmation Modal */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>⚠️ Override Readiness Score</h3>
            <div className={styles.warningBox}>
              <strong>Warning:</strong> Your score ({report?.overallScore?.toFixed(0)}) is below the
              threshold of {report?.threshold}. Overriding will mark you as READY despite unresolved
              gaps. This action is logged in the audit trail.
            </div>
            <p style={{ fontSize: '0.88rem', color: '#a0aec0', marginBottom: '1rem' }}>
              Are you sure you want to proceed? This cannot be undone automatically.
            </p>
            <div className={styles.modalActions}>
              <button
                className={`${styles.btn} ${styles.btnOutline}`}
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button
                className={`${styles.btn} ${styles.btnDanger}`}
                onClick={handleOverride}
                disabled={overriding}
              >
                {overriding ? <span className={styles.spinner} /> : 'Yes, Override'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
