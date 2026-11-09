import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import styles from './Improvement.module.css';
import { ROUTES } from '@/lib/constants';

const TASK_ICONS: Record<string, string> = {
  concept_revision:    '📖',
  practice_problems:   '💻',
  mock_answer_rewrite: '✍️',
  answer_rewrite:      '✍️',
  speaking_practice:   '🎤',
};

const STRATEGY_LABELS: Record<string, string> = {
  standard:            'Standard Review & Practice',
  different_resources: 'Different Resources & Perspectives',
  spaced_repetition:   'Spaced Repetition Drills',
  expert_mentoring:    'Expert Explanation Focus',
};

export default function ImprovementRoadmap() {
  const [weaknesses, setWeaknesses] = useState<any[]>([]);
  const [roadmap,    setRoadmap]    = useState<any>(null);
  const [loading,    setLoading]    = useState(false);
  const [fetchWkLoad, setFetchWkLoad] = useState(true);
  const [error,      setError]      = useState('');
  const [strategy,   setStrategy]   = useState('standard');
  const [loopIter,   setLoopIter]   = useState(1);
  const [loopResult, setLoopResult] = useState<any>(null);
  const [loopLoad,   setLoopLoad]   = useState(false);

  useEffect(() => {
    fetchWeaknesses();
  }, []);

  const fetchWeaknesses = async () => {
    setFetchWkLoad(true);
    try {
      const res  = await fetch('/api/analytics/weaknesses', { credentials: 'include' });
      const json = await res.json();
      if (json.success) setWeaknesses(json.data.weaknesses || []);
    } finally {
      setFetchWkLoad(false);
    }
  };

  const handleGenerate = async () => {
    if (!weaknesses.length) return;
    setLoading(true);
    setError('');
    setRoadmap(null);
    setLoopResult(null);
    try {
      const res  = await fetch('/api/roadmaps/improvement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          weaknesses:    weaknesses.slice(0, 3),
          strategy,
          loopIteration: loopIter,
        }),
      });
      const json = await res.json();
      if (json.success) setRoadmap(json.data);
      else setError(json.message || 'Failed to generate roadmap.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateWithNewStrategy = async (newStrategy: string) => {
    setStrategy(newStrategy);
    setLoopIter(prev => prev + 1);
    setLoopLoad(true);
    setError('');
    try {
      const res  = await fetch('/api/roadmaps/improvement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          weaknesses:    weaknesses.slice(0, 3),
          strategy:      newStrategy,
          loopIteration: loopIter + 1,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setRoadmap(json.data);
        setLoopResult({ message: `Regenerated with "${STRATEGY_LABELS[newStrategy]}" strategy.` });
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoopLoad(false);
    }
  };

  const tasks: any[]  = roadmap?.tasks || [];
  const groups: Record<string, any[]> = {};
  for (const t of tasks) {
    if (!groups[t.topic]) groups[t.topic] = [];
    groups[t.topic].push(t);
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>🗺️ Improvement Roadmap</h1>
      <p className={styles.subtitle}>
        A focused, personalised plan targeting your weakest interview areas.
        Shorter and more targeted than your main roadmap.
      </p>

      {error && <div className={styles.error}>{error}</div>}

      {fetchWkLoad && (
        <div className={styles.loadingCenter} style={{ minHeight: 120 }}>
          <div className={styles.spinner} />
        </div>
      )}

      {!fetchWkLoad && weaknesses.length === 0 && (
        <div className={styles.empty}>
          No weakness data yet — complete a mock interview to generate an improvement roadmap.<br /><br />
          <Link to={ROUTES.MOCK_SETUP} className={styles.btnPrimary}>🎤 Start Mock Interview</Link>
        </div>
      )}

      {!fetchWkLoad && weaknesses.length > 0 && !roadmap && (
        <div className={styles.card}>
          <div className={styles.cardTitle}>⚙️ Configure Improvement Plan</div>

          {/* Detected weaknesses */}
          <div style={{ marginBottom: 18 }}>
            <div className={styles.sectionTitle} style={{ marginBottom: 10 }}>📋 Top Weak Areas (auto-detected)</div>
            <div className={styles.irWeaknessChips}>
              {weaknesses.slice(0, 3).map((w: any) => (
                <span key={w.topic} className={styles.irWeaknessChip}>{w.topic} ({w.avgScore}/10)</span>
              ))}
            </div>
          </div>

          {/* Strategy */}
          <div style={{ marginBottom: 20 }}>
            <div className={styles.sectionTitle} style={{ marginBottom: 10 }}>🎯 Learning Strategy</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(STRATEGY_LABELS).map(([k, v]) => (
                <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="radio" name="strategy" value={k}
                    checked={strategy === k}
                    onChange={() => setStrategy(k)}
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <span style={{ fontSize: '0.88rem', color: 'var(--color-text-primary)' }}>
                    <strong>{k.replace(/_/g, ' ')}</strong> — {v}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <button className={styles.btnPrimary}
            onClick={handleGenerate}
            disabled={loading}
            id="btn-gen-ir">
            {loading ? <><div className={styles.spinnerSm} /> Generating...</> : '🗺️ Generate Improvement Plan'}
          </button>
        </div>
      )}

      {/* Roadmap result */}
      {roadmap && (
        <>
          {loopResult && (
            <div className={`${styles.loopBanner} ${styles.loopBannerImproved}`}>
              🔄 {loopResult.message}
            </div>
          )}

          <div className={styles.irHeader}>
            <div className={styles.irTitle}>
              🗺️ Your Improvement Plan
              {loopIter > 1 && <span style={{ fontSize: '0.78rem', marginLeft: 8, color: 'var(--color-text-secondary)' }}>(Loop {loopIter})</span>}
            </div>
            <div className={styles.irMeta}>
              Focused on your top {roadmap.weaknesses?.length || 3} weak areas.
              Complete these tasks before taking Mock 2.
            </div>
            <div className={styles.irStrategyBadge}>
              ⚡ {STRATEGY_LABELS[roadmap.strategy] || 'Standard'}
            </div>
            <div className={styles.irWeaknessChips}>
              {(roadmap.weaknesses || []).map((w: any) => (
                <span key={w.topic} className={styles.irWeaknessChip}>{w.topic}</span>
              ))}
            </div>
            <div className={styles.irSummaryRow}>
              <span className={styles.irSummaryChip}>📋 {roadmap.totalTasks} tasks</span>
              <span className={styles.irSummaryChip}>⏱ ~{roadmap.estimatedHours}h total</span>
            </div>
          </div>

          {Object.entries(groups).map(([topic, topicTasks]) => (
            <div key={topic} className={styles.taskGroup}>
              <div className={styles.taskGroupTitle}>{topic}</div>
              {topicTasks.map((t: any, i: number) => (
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
                      {t.resources?.[0] && (
                        <a href={t.resources[0].url} target="_blank" rel="noreferrer"
                          className={styles.taskMetaChip}
                          style={{ color: 'var(--color-primary)', textDecoration: 'none' }}>
                          🔗 {t.resources[0].title}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}

          {/* Actions */}
          <div style={{ marginTop: 24 }}>
            <div className={styles.sectionTitle}>🔄 Not Improving? Try a Different Strategy</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
              {Object.entries(STRATEGY_LABELS)
                .filter(([k]) => k !== strategy)
                .map(([k]) => (
                  <button key={k} className={styles.btnOutline}
                    onClick={() => handleRegenerateWithNewStrategy(k)}
                    disabled={loopLoad}>
                    ⚡ {k.replace(/_/g, ' ')}
                  </button>
                ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <Link to={ROUTES.MOCK_SETUP}  className={styles.btnPrimary}>🎤 Take Mock 2</Link>
            <Link to={ROUTES.COMPARISON}  className={styles.btnOutline}>📊 Compare Sessions</Link>
            <button className={styles.btnOutline} onClick={handleGenerate} disabled={loading}>
              🔄 Regenerate
            </button>
          </div>
        </>
      )}
    </div>
  );
}
