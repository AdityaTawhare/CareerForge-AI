import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import styles from './Improvement.module.css';
import { ROUTES } from '@/lib/constants';

// ─── Types ───────────────────────────────────────────────────────────────────

interface TrendPoint { date: string; score: number; roundType: string; }

interface PerformanceData {
  totalMocks:    number;
  avgScore:      number;
  trend:         TrendPoint[];
  topicBreakdown: Record<string, number>;
  roundTypeAvg:  Record<string, number>;
  communication: { avgWpm: number; avgFillers: number };
  recentSessions: any[];
  note?:         string;
}

interface WeaknessItem {
  rank:        number;
  topic:       string;
  avgScore:    number;
  severity:    'critical' | 'moderate' | 'mild';
  impactLabel: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreColor(score: number) {
  if (score >= 7.5) return '#10b981';
  if (score >= 5)   return '#f59e0b';
  return '#ef4444';
}

function topicBarColor(score: number) {
  if (score >= 7.5) return '#10b981';
  if (score >= 5)   return '#f59e0b';
  return '#ef4444';
}

function rankClass(rank: number) {
  if (rank === 1) return styles.rank1;
  if (rank === 2) return styles.rank2;
  if (rank === 3) return styles.rank3;
  return styles.rankN;
}

function severityClass(s: string) {
  if (s === 'critical') return styles.severityCritical;
  if (s === 'moderate') return styles.severityModerate;
  return styles.severityMild;
}

function badgeClass(s: string) {
  if (s === 'critical') return styles.badgeCritical;
  if (s === 'moderate') return styles.badgeModerate;
  return styles.badgeMild;
}

const TASK_ICONS: Record<string, string> = {
  concept_revision:   '📖',
  practice_problems:  '💻',
  mock_answer_rewrite:'✍️',
  answer_rewrite:     '✍️',
  speaking_practice:  '🎤',
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function PerformanceDashboard() {
  const [tab,          setTab]          = useState<'overview' | 'weaknesses' | 'trend'>('overview');
  const [perfData,     setPerfData]     = useState<PerformanceData | null>(null);
  const [weaknesses,   setWeaknesses]   = useState<WeaknessItem[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [genLoading,   setGenLoading]   = useState(false);
  const [irResult,     setIrResult]     = useState<any>(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [perfRes, weakRes] = await Promise.all([
        fetch('/api/analytics/performance', { credentials: 'include' }),
        fetch('/api/analytics/weaknesses',  { credentials: 'include' }),
      ]);
      const perfJson = await perfRes.json();
      const weakJson = await weakRes.json();
      if (perfJson.success) setPerfData(perfJson.data);
      if (weakJson.success) setWeaknesses(weakJson.data.weaknesses || []);
    } catch {
      setError('Failed to load analytics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateImprovementRoadmap = async () => {
    if (!weaknesses.length) return;
    setGenLoading(true);
    try {
      const res  = await fetch('/api/roadmaps/improvement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ weaknesses: weaknesses.slice(0, 3), strategy: 'standard', loopIteration: 1 }),
      });
      const json = await res.json();
      if (json.success) setIrResult(json.data);
    } catch {
      setError('Failed to generate improvement roadmap.');
    } finally {
      setGenLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>Loading your performance analytics...</p>
      </div>
    );
  }

  const topicEntries = Object.entries(perfData?.topicBreakdown || {})
    .filter(([k]) => !k.includes(':'))
    .sort(([,a],[,b]) => a - b);

  const trendPoints = perfData?.trend || [];

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>📊 Performance Analytics</h1>
      <p className={styles.subtitle}>Track your mock interview progress, identify weaknesses, and generate your personalised improvement plan.</p>

      {error && <div className={styles.error}>{error}</div>}

      {/* Stat cards */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Mocks Completed</div>
          <div className={styles.statValue}>{perfData?.totalMocks ?? 0}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Avg Score</div>
          <div className={styles.statValue} style={{ color: scoreColor(perfData?.avgScore || 0) }}>
            {(perfData?.avgScore || 0).toFixed(1)}
            <span style={{ fontSize: '0.95rem', fontWeight: 400 }}>/10</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Avg WPM (Voice)</div>
          <div className={styles.statValue}>{perfData?.communication.avgWpm ?? '—'}</div>
          <div className={styles.statSub}>Ideal: 110–150</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Avg Fillers</div>
          <div className={styles.statValue}>{perfData?.communication.avgFillers ?? '—'}</div>
          <div className={styles.statSub}>per session</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Top Weakness</div>
          <div className={styles.statValue} style={{ fontSize: '1rem', paddingTop: 4 }}>
            {weaknesses[0]?.topic || '—'}
          </div>
          <div className={styles.statSub} style={{ color: weaknesses[0]?.severity === 'critical' ? '#f87171' : undefined }}>
            {weaknesses[0]?.severity || ''}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabRow}>
        {(['overview', 'weaknesses', 'trend'] as const).map(t => (
          <button key={t}
            className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
            onClick={() => setTab(t)}>
            {t === 'overview' ? '📈 Overview' : t === 'weaknesses' ? '🎯 Weaknesses' : '📉 Trend'}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <>
          {perfData?.note && (
            <div className={styles.empty}>{perfData.note}<br /><br />
              <Link to={ROUTES.MOCK_SETUP} className={styles.btnPrimary}>🎤 Take a Mock Interview</Link>
            </div>
          )}

          {!perfData?.note && (
            <div className={styles.twoCol}>
              {/* Per-topic breakdown */}
              <div className={styles.card}>
                <div className={styles.cardTitle}>📂 Topic Breakdown</div>
                {topicEntries.length === 0 ? (
                  <div className={styles.empty} style={{ padding: '12px 0' }}>No topic data yet.</div>
                ) : (
                  <div className={styles.topicList}>
                    {topicEntries.map(([topic, score]) => (
                      <div key={topic} className={styles.topicRow}>
                        <span className={styles.topicName}>{topic}</span>
                        <div className={styles.topicBarTrack}>
                          <div className={styles.topicBarFill}
                            style={{ width: `${(score / 10) * 100}%`, background: topicBarColor(score) }} />
                        </div>
                        <span className={styles.topicScore}>{score}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Round type averages */}
              <div className={styles.card}>
                <div className={styles.cardTitle}>🏷️ By Round Type</div>
                {Object.keys(perfData?.roundTypeAvg || {}).length === 0 ? (
                  <div className={styles.empty} style={{ padding: '12px 0' }}>No round data yet.</div>
                ) : (
                  <div className={styles.topicList}>
                    {Object.entries(perfData?.roundTypeAvg || {}).map(([rt, avg]) => (
                      <div key={rt} className={styles.topicRow}>
                        <span className={styles.topicName} style={{ textTransform: 'capitalize' }}>{rt}</span>
                        <div className={styles.topicBarTrack}>
                          <div className={styles.topicBarFill}
                            style={{ width: `${(avg / 10) * 100}%`, background: topicBarColor(avg) }} />
                        </div>
                        <span className={styles.topicScore}>{avg}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Weaknesses Tab */}
      {tab === 'weaknesses' && (
        <>
          {weaknesses.length === 0 ? (
            <div className={styles.empty}>
              No weakness data yet. Complete a mock interview to see your priority areas.<br /><br />
              <Link to={ROUTES.MOCK_SETUP} className={styles.btnPrimary}>🎤 Start Mock</Link>
            </div>
          ) : (
            <>
              <div className={styles.card}>
                <div className={styles.cardTitle}>🎯 Priority Weaknesses (Ranked by Impact)</div>
                <div className={styles.weaknessList}>
                  {weaknesses.map(w => (
                    <div key={w.topic} className={styles.weaknessCard}>
                      <div className={`${styles.weaknessRank} ${rankClass(w.rank)}`}>#{w.rank}</div>
                      <div className={styles.weaknessInfo}>
                        <div className={styles.weaknessTopic}>{w.topic}</div>
                        <div className={styles.weaknessImpact}>{w.impactLabel}</div>
                      </div>
                      <div className={`${styles.weaknessScore} ${severityClass(w.severity)}`}>
                        {w.avgScore}/10
                      </div>
                      <span className={`${styles.severityBadge} ${badgeClass(w.severity)}`}>
                        {w.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Generate Improvement Roadmap */}
              {!irResult ? (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <button className={styles.btnPrimary}
                    onClick={handleGenerateImprovementRoadmap}
                    disabled={genLoading}
                    id="btn-gen-ir">
                    {genLoading ? <><div className={styles.spinnerSm} /> Generating...</> : '🗺️ Generate Improvement Roadmap'}
                  </button>
                  <Link to={ROUTES.COMPARISON} className={styles.btnOutline}>
                    📊 Compare Mocks
                  </Link>
                </div>
              ) : (
                <ImprovementRoadmapView data={irResult} />
              )}
            </>
          )}
        </>
      )}

      {/* Trend Tab */}
      {tab === 'trend' && (
        <div className={styles.card}>
          <div className={styles.cardTitle}>📉 Score Trend</div>
          {trendPoints.length === 0 ? (
            <div className={styles.empty} style={{ padding: '12px 0' }}>
              Complete at least 2 mocks to see a trend.
            </div>
          ) : (
            <>
              <div className={styles.trendRow}>
                {trendPoints.map((p, i) => {
                  const h = Math.max(8, (p.score / 10) * 60);
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div title={`${p.roundType}: ${p.score}/10`}
                        className={styles.trendBar}
                        style={{ height: h, background: topicBarColor(p.score) }} />
                      <div className={styles.trendBarLabel}>{(p.score || 0).toFixed(1)}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                <span>{trendPoints.length > 0 ? new Date(trendPoints[0].date).toLocaleDateString('en-IN') : ''}</span>
                <span>{trendPoints.length > 1 ? new Date(trendPoints[trendPoints.length-1].date).toLocaleDateString('en-IN') : ''}</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Nav links */}
      <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
        <Link to={ROUTES.MOCK_SETUP}  className={styles.btnPrimary}>🎤 New Mock</Link>
        <Link to={ROUTES.COMPARISON}  className={styles.btnOutline}>📊 Compare Sessions</Link>
        <Link to={ROUTES.IMPROVEMENT_ROADMAP} className={styles.btnOutline}>🗺️ Improvement Roadmap</Link>
      </div>
    </div>
  );
}

// ─── Inline sub-component: Improvement Roadmap View ──────────────────────────

function ImprovementRoadmapView({ data }: { data: any }) {
  const tasks: any[] = data.tasks || [];

  // Group by topic
  const groups: Record<string, any[]> = {};
  for (const t of tasks) {
    if (!groups[t.topic]) groups[t.topic] = [];
    groups[t.topic].push(t);
  }

  const strategyLabels: Record<string, string> = {
    standard:           'Standard Review',
    different_resources: 'Different Resources',
    spaced_repetition:  'Spaced Repetition',
    expert_mentoring:   'Expert Mentoring',
  };

  return (
    <div style={{ marginTop: 24 }}>
      <div className={styles.irHeader}>
        <div className={styles.irTitle}>🗺️ Improvement Roadmap (Roadmap 2)</div>
        <div className={styles.irMeta}>
          Focused improvement plan targeting your top {data.weaknesses?.length || 3} weak areas.
        </div>
        <div className={styles.irStrategyBadge}>
          ⚡ Strategy: {strategyLabels[data.strategy] || data.strategy || 'Standard'}
        </div>
        <div className={styles.irWeaknessChips}>
          {(data.weaknesses || []).map((w: any) => (
            <span key={w.topic} className={styles.irWeaknessChip}>{w.topic}</span>
          ))}
        </div>
        <div className={styles.irSummaryRow}>
          <span className={styles.irSummaryChip}>📋 {data.totalTasks} tasks</span>
          <span className={styles.irSummaryChip}>⏱ ~{data.estimatedHours}h total</span>
          <span className={styles.irSummaryChip}>🔁 Loop iteration {data.loopIteration || 1}</span>
        </div>
      </div>

      {Object.entries(groups).map(([topic, topicTasks]) => (
        <div key={topic} className={styles.taskGroup}>
          <div className={styles.taskGroupTitle}>{topic}</div>
          {topicTasks.map((t, i) => (
            <div key={i} className={styles.taskCard}>
              <span className={styles.taskIcon}>{TASK_ICONS[t.taskType] || '📌'}</span>
              <div className={styles.taskBody}>
                <div className={styles.taskTitle}>{t.title}</div>
                <div className={styles.taskDesc}>{t.description}</div>
                <div className={styles.taskMeta}>
                  <span className={styles.taskMetaChip}>⏱ {t.durationMins} min</span>
                  <span className={`${styles.taskDiff} ${
                    t.difficulty === 'hard' ? styles.taskDiffHard :
                    t.difficulty === 'medium' ? styles.taskDiffMedium : styles.taskDiffEasy
                  }`}>{t.difficulty}</span>
                  <span className={styles.taskMetaChip}>📌 {t.taskType?.replace(/_/g, ' ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

