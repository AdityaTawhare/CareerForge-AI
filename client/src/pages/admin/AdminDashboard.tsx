import { useEffect, useState } from 'react';
import styles from '../coach/Phase17.module.css';

interface HeatmapCell {
  userId: string;
  name: string;
  score: number;
  decision: string;
  branch: string;
  year: number | null;
  targetCompany: string;
}

interface CohortData {
  totalStudents: number;
  activeStudents: number;
  avgReadiness: number;
  readyCount: number;
  notReadyCount: number;
  totalMocks: number;
  heatmap: HeatmapCell[];
}

interface WeakTopic {
  topic: string;
  count: number;
}

interface StudentRow {
  _id: string;
  name: string;
  email: string;
  branch: string;
  year: number | null;
  targetCompany: string;
  readinessScore: number | null;
  decision: string | null;
}

function scoreToColor(score: number): string {
  if (score >= 75) return '#48bb78';
  if (score >= 60) return '#ecc94b';
  if (score >= 40) return '#ed8936';
  return '#fc814a';
}

export default function AdminDashboard() {
  const [cohort, setCohort]         = useState<CohortData | null>(null);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [students, setStudents]     = useState<StudentRow[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [tooltip, setTooltip]       = useState<{ id: string; name: string; score: number } | null>(null);

  // Filters
  const [filterBranch, setFilterBranch]     = useState('');
  const [filterCompany, setFilterCompany]   = useState('');
  const [filterMinScore, setFilterMinScore] = useState('');
  const [tab, setTab]                       = useState<'overview' | 'students' | 'topics'>('overview');

  useEffect(() => {
    (async () => {
      try {
        const [cRes, tRes, sRes] = await Promise.all([
          fetch('/api/admin/cohort/analytics', { credentials: 'include' }),
          fetch('/api/admin/cohort/weak-topics', { credentials: 'include' }),
          fetch('/api/admin/cohort/students', { credentials: 'include' }),
        ]);
        const [cD, tD, sD] = await Promise.all([cRes.json(), tRes.json(), sRes.json()]);
        if (!cRes.ok) throw new Error(cD.message || 'Failed to load analytics');
        setCohort(cD.data);
        setWeakTopics(tD.data ?? []);
        setStudents(sD.data ?? []);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally { setLoading(false); }
    })();
  }, []);

  const applyFilters = async () => {
    const params = new URLSearchParams();
    if (filterBranch)   params.set('branch', filterBranch);
    if (filterCompany)  params.set('targetCompany', filterCompany);
    if (filterMinScore) params.set('minReadiness', filterMinScore);
    const res = await fetch(`/api/admin/cohort/students?${params}`, { credentials: 'include' });
    const d   = await res.json();
    setStudents(d.data ?? []);
  };

  if (loading) return (
    <div className={styles.page} style={{ textAlign: 'center', paddingTop: '4rem' }}>
      <div className={styles.spinner} />
    </div>
  );

  if (error) return <div className={styles.page}><p className={styles.error}>{error}</p></div>;

  const maxCount = weakTopics[0]?.count || 1;

  return (
    <div className={styles.page}>
      <h1 style={{ marginBottom: '1.5rem' }}>Admin Dashboard</h1>

      {/* Tab Nav */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #2d3748', paddingBottom: '0.75rem' }}>
        {(['overview', 'students', 'topics'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              background: tab === t ? '#667eea' : 'transparent',
              border: tab === t ? 'none' : '1px solid #4a5568',
              color: tab === t ? '#fff' : '#a0aec0',
              borderRadius: '0.5rem',
              padding: '0.4rem 1rem',
              cursor: 'pointer',
              fontWeight: tab === t ? 600 : 400,
              fontSize: '0.88rem',
            }}
          >
            {t === 'overview' ? '📊 Overview' : t === 'students' ? '👥 Students' : '📋 Weak Topics'}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ── */}
      {tab === 'overview' && cohort && (
        <>
          {/* Stats */}
          <div className={styles.statsRow}>
            {[
              { label: 'Total Students', val: cohort.totalStudents },
              { label: 'Active Students', val: cohort.activeStudents },
              { label: 'Avg Readiness', val: `${cohort.avgReadiness}/100` },
              { label: 'READY', val: cohort.readyCount },
              { label: 'NOT READY', val: cohort.notReadyCount },
              { label: 'Total Mocks', val: cohort.totalMocks },
            ].map(s => (
              <div className={styles.statCard} key={s.label}>
                <div className={styles.statVal}>{s.val}</div>
                <div className={styles.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Heatmap */}
          <div className={styles.section}>
            <h3>Readiness Heatmap</h3>
            <p style={{ fontSize: '0.82rem', color: '#718096', marginBottom: '0.75rem' }}>
              Each cell = one student. Color: 🟢 ≥75 · 🟡 60–74 · 🟠 40–59 · 🔴 &lt;40
            </p>
            {cohort.heatmap.length === 0 ? (
              <div className={styles.emptyState}>No readiness data yet.</div>
            ) : (
              <div className={styles.heatmapGrid}>
                {cohort.heatmap.map(cell => (
                  <div
                    key={cell.userId.toString()}
                    className={styles.heatmapCell}
                    style={{ background: scoreToColor(cell.score || 0), color: '#fff' }}
                    onMouseEnter={() => setTooltip({ id: cell.userId.toString(), name: cell.name, score: cell.score })}
                    onMouseLeave={() => setTooltip(null)}
                  >
                    {Math.round(cell.score || 0)}
                    {tooltip?.id === cell.userId.toString() && (
                      <div className={styles.heatmapTooltip}>
                        {cell.name}<br />{cell.targetCompany} · {cell.branch}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Students Tab ── */}
      {tab === 'students' && (
        <>
          <div className={styles.filterBar}>
            <input className={styles.filterInput} placeholder="Branch" value={filterBranch} onChange={e => setFilterBranch(e.target.value)} />
            <input className={styles.filterInput} placeholder="Target Company" value={filterCompany} onChange={e => setFilterCompany(e.target.value)} />
            <input className={styles.filterInput} placeholder="Min Readiness" type="number" value={filterMinScore} onChange={e => setFilterMinScore(e.target.value)} style={{ width: '130px' }} />
            <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={applyFilters}>Apply</button>
          </div>

          {students.length === 0 ? (
            <div className={styles.emptyState}>No students found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #2d3748', color: '#718096' }}>
                    {['Name', 'Branch', 'Year', 'Target Company', 'Readiness', 'Status'].map(h => (
                      <th key={h} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => (
                    <tr key={s._id} style={{ borderBottom: '1px solid #1a202c' }}>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        <div style={{ fontWeight: 500 }}>{s.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#718096' }}>{s.email}</div>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#a0aec0' }}>{s.branch}</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#a0aec0' }}>{s.year ?? '—'}</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#a0aec0' }}>{s.targetCompany}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        {s.readinessScore !== null ? (
                          <span style={{ color: scoreToColor(s.readinessScore), fontWeight: 600 }}>
                            {s.readinessScore}/100
                          </span>
                        ) : '—'}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>
                        {s.decision === 'READY' ? (
                          <span className={`${styles.readinessBadge} ${styles.badgeReady}`}>READY</span>
                        ) : s.decision === 'NOT_READY' ? (
                          <span className={`${styles.readinessBadge} ${styles.badgeNotReady}`}>NOT READY</span>
                        ) : (
                          <span className={`${styles.readinessBadge} ${styles.badgeNeutral}`}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ── Weak Topics Tab ── */}
      {tab === 'topics' && (
        <div className={styles.section}>
          <h3>Most Common Weak Topics (Cohort)</h3>
          {weakTopics.length === 0 ? (
            <div className={styles.emptyState}>No gap data available yet.</div>
          ) : (
            <div className={styles.barChart}>
              {weakTopics.map(t => (
                <div className={styles.barRow} key={t.topic}>
                  <span className={styles.barLabel}>{t.topic}</span>
                  <div className={styles.barOuter}>
                    <div className={styles.barInner} style={{ width: `${(t.count / maxCount) * 100}%` }} />
                  </div>
                  <span className={styles.barCount}>{t.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
