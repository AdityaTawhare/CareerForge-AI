import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import styles from './Improvement.module.css';
import { ROUTES } from '@/lib/constants';

// ─── Types ───────────────────────────────────────────────────────────────────

interface MockSummary {
  _id:          string;
  overallScore: number;
  roundType:    string;
  completedAt:  string;
}

interface DeltaItem {
  topic:      string;
  mock1Score: number;
  mock2Score: number;
  delta:      number;
  significant: boolean;
  verdict:    'improved' | 'declined' | 'no_change';
}

interface ComparisonData {
  available:       boolean;
  mock1:           MockSummary | null;
  mock2:           MockSummary | null;
  overallDelta:    number;
  deltas:          DeltaItem[];
  verdict:         string;
  explanation:     string;
  minimumDelta:    number;
  statisticalNote: string;
  note?:           string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function verdictLabel(v: string) {
  if (v === 'improved')             return { text: '✅ Improved',             cls: styles.verdictImproved };
  if (v === 'not_improved')         return { text: '❌ Not Improved',          cls: styles.verdictNotImproved };
  if (v === 'mixed')                return { text: '📊 Mixed Results',         cls: styles.verdictMixed };
  if (v === 'no_significant_change') return { text: '➖ No Significant Change', cls: styles.verdictNoChange };
  return { text: '—', cls: styles.verdictNoChange };
}

function deltaClass(delta: number, sig: boolean) {
  if (!sig)  return styles.deltaZero;
  if (delta > 0) return styles.deltaPos;
  return styles.deltaNeg;
}

function deltaSign(delta: number) {
  if (delta > 0) return `+${delta.toFixed(2)}`;
  return delta.toFixed(2);
}

function overallDeltaClass(d: number) {
  if (d > 0) return styles.overallDeltaPos;
  if (d < 0) return styles.overallDeltaNeg;
  return styles.overallDeltaZero;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function Comparison() {
  const [data,       setData]       = useState<ComparisonData | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [loopResult, setLoopResult] = useState<any>(null);
  const [loopLoading, setLoopLoading] = useState(false);
  const [loopIteration, setLoopIteration] = useState(1);

  useEffect(() => {
    fetchComparison();
  }, []);

  const fetchComparison = async () => {
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/analytics/comparison', { credentials: 'include' });
      const json = await res.json();
      if (json.success) setData(json.data);
      else setError(json.message || 'Failed to load comparison.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleImprovementLoop = async () => {
    if (!data) return;
    setLoopLoading(true);
    try {
      const res  = await fetch('/api/analytics/improvement-loop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ comparisonData: data, loopIteration }),
      });
      const json = await res.json();
      if (json.success) {
        setLoopResult(json.data);
        setLoopIteration(prev => prev + 1);
      }
    } catch {
      setError('Failed to process improvement loop.');
    } finally {
      setLoopLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>Comparing your mock sessions...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>📊 Mock Comparison</h1>
      <p className={styles.subtitle}>
        Side-by-side performance analysis between your most recent mock sessions with per-skill delta bars.
      </p>

      {error && <div className={styles.error}>{error}</div>}

      {/* Not enough data */}
      {data && !data.available && (
        <div className={styles.empty}>
          <div style={{ fontSize: '2rem', marginBottom: 16 }}>📋</div>
          <div style={{ marginBottom: 12 }}>{data.note}</div>
          <Link to={ROUTES.MOCK_SETUP} className={styles.btnPrimary}>🎤 Take Another Mock</Link>
        </div>
      )}

      {data?.available && (
        <>
          {/* Comparison header cards */}
          <div className={styles.comparisonHeader}>
            <div className={styles.compMockBox}>
              <div className={styles.compMockLabel}>Mock 1 (Baseline)</div>
              <div className={styles.compMockScore}
                style={{ color: data.mock1?.overallScore && data.mock1.overallScore >= 7.5 ? '#10b981' : data.mock1?.overallScore && data.mock1.overallScore >= 5 ? '#f59e0b' : '#ef4444' }}>
                {data.mock1?.overallScore?.toFixed(1) ?? '—'}
              </div>
              <div className={styles.compMockMeta}>
                {data.mock1?.roundType} ·{' '}
                {data.mock1?.completedAt ? new Date(data.mock1.completedAt).toLocaleDateString('en-IN') : ''}
              </div>
            </div>

            <div className={styles.compDeltaBox}>
              <div className={`${styles.verdictBadge} ${verdictLabel(data.verdict).cls}`}>
                {verdictLabel(data.verdict).text}
              </div>
              <div className={`${styles.overallDeltaVal} ${overallDeltaClass(data.overallDelta)}`}>
                {data.overallDelta > 0 ? '+' : ''}{data.overallDelta.toFixed(2)} pts
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>overall change</div>
            </div>

            <div className={styles.compMockBox}>
              <div className={styles.compMockLabel}>Mock 2 (Latest)</div>
              <div className={styles.compMockScore}
                style={{ color: data.mock2?.overallScore && data.mock2.overallScore >= 7.5 ? '#10b981' : data.mock2?.overallScore && data.mock2.overallScore >= 5 ? '#f59e0b' : '#ef4444' }}>
                {data.mock2?.overallScore?.toFixed(1) ?? '—'}
              </div>
              <div className={styles.compMockMeta}>
                {data.mock2?.roundType} ·{' '}
                {data.mock2?.completedAt ? new Date(data.mock2.completedAt).toLocaleDateString('en-IN') : ''}
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className={styles.explanationBox}>
            💬 {data.explanation}
          </div>

          {/* Per-skill delta bars */}
          {data.deltas.length > 0 && (
            <div className={styles.card}>
              <div className={styles.cardTitle}>📉 Per-Topic Delta</div>

              <div className={styles.deltaBarLegend} style={{ marginBottom: 14 }}>
                <span><span className={`${styles.deltaBarLegendDot} ${styles.m1Dot}`} />Mock 1</span>
                <span><span className={`${styles.deltaBarLegendDot} ${styles.m2Dot}`} />Mock 2</span>
              </div>

              <div className={styles.deltaList}>
                {data.deltas.map(d => {
                  const m1Pct = (d.mock1Score / 10) * 100;
                  const m2Pct = (d.mock2Score / 10) * 100;
                  return (
                    <div key={d.topic} className={styles.deltaRow}>
                      <div className={styles.deltaTopicRow}>
                        <span className={styles.deltaTopic}>{d.topic}</span>
                        <span className={`${styles.deltaValBadge} ${deltaClass(d.delta, d.significant)}`}>
                          {d.significant ? deltaSign(d.delta) : '≈ no change'}
                        </span>
                      </div>

                      {/* Stacked dual bars */}
                      <div className={styles.deltaBarContainer}>
                        <div className={styles.deltaBarM1} style={{ width: `${m1Pct}%` }} title={`Mock 1: ${d.mock1Score}`} />
                      </div>
                      <div className={styles.deltaBarContainer} style={{ marginTop: 3 }}>
                        <div className={styles.deltaBarM2} style={{ width: `${m2Pct}%` }} title={`Mock 2: ${d.mock2Score}`} />
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                        <span>M1: {d.mock1Score}/10</span>
                        <span>M2: {d.mock2Score}/10</span>
                      </div>

                      {!d.significant && (
                        <div className={styles.deltaInsigNote}>
                          Δ &lt; ±{data.minimumDelta} — not statistically significant
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={styles.statNote}>{data.statisticalNote}</div>
            </div>
          )}

          {/* Improvement Loop */}
          {loopResult && (
            <div className={`${styles.loopBanner} ${
              loopResult.action === 'next_weakness'    ? styles.loopBannerImproved :
              loopResult.action === 'max_iterations_reached' ? styles.loopBannerMax :
              styles.loopBannerRegen
            }`}>
              <span style={{ fontSize: '1.4rem' }}>
                {loopResult.action === 'next_weakness'    ? '🎉' :
                 loopResult.action === 'max_iterations_reached' ? '🏁' : '🔄'}
              </span>
              <div>
                <strong>{loopResult.message}</strong>
                {loopResult.recommendation && (
                  <div style={{ fontSize: '0.8rem', marginTop: 4 }}>
                    Recommendation: <strong>{loopResult.recommendation?.replace(/_/g, ' ')}</strong>
                  </div>
                )}
                {loopResult.strategy && (
                  <div style={{ fontSize: '0.8rem', marginTop: 2 }}>
                    Next strategy: <strong>{loopResult.strategy?.replace(/_/g, ' ')}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
            <button className={styles.btnPrimary}
              onClick={handleImprovementLoop}
              disabled={loopLoading || loopResult?.action === 'max_iterations_reached'}
              id="btn-improvement-loop">
              {loopLoading
                ? <><div className={styles.spinnerSm} /> Processing...</>
                : data.verdict === 'improved' ? '➡️ Next Weakness' : '🔄 Regenerate Plan'}
            </button>
            <Link to={ROUTES.MOCK_SETUP}  className={styles.btnOutline}>🎤 Take Mock 2</Link>
            <Link to={ROUTES.IMPROVEMENT_ROADMAP} className={styles.btnOutline}>🗺️ Improvement Roadmap</Link>
          </div>
        </>
      )}

      {/* Nav */}
      <div style={{ display: 'flex', gap: 10, marginTop: 28, flexWrap: 'wrap', borderTop: '1px solid var(--color-border)', paddingTop: 20 }}>
        <Link to="/app/analytics" className={styles.btnOutline}>📈 Performance Dashboard</Link>
        <Link to={ROUTES.MOCK_SETUP}  className={styles.btnOutline}>🎤 New Mock</Link>
      </div>
    </div>
  );
}
