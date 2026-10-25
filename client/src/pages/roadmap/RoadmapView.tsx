import { useState, useEffect, useCallback } from 'react';
import styles from './RoadmapView.module.css';
import KnowledgeGraph from '@/components/charts/KnowledgeGraph';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Task {
  _id:              string;
  track:            string;
  topic:            string;
  title:            string;
  description:      string;
  taskType:         string;
  difficulty:       number;
  estimatedMinutes: number;
  scheduledDate:    string | null;
  status:           'pending' | 'in_progress' | 'completed' | 'skipped';
  feedback:         string | null;
  order:            number;
}

interface TrackProgress {
  total: number; completed: number; inProgress: number; skipped: number;
}

interface RoadmapData {
  roadmap:      any;
  tasks:        Task[];
  progressPercent: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const TRACK_CLASS: Record<string, string> = {
  Technical: styles.trackTechnical,
  Aptitude:  styles.trackAptitude,
  HR:        styles.trackHR,
};

const STATUS_CLASS: Record<string, string> = {
  pending:     styles.statusPending,
  in_progress: styles.statusInProgress,
  completed:   styles.statusCompleted,
  skipped:     styles.statusSkipped,
};

const STATUS_LABEL: Record<string, string> = {
  pending:     'Pending',
  in_progress: 'In Progress',
  completed:   '✅ Done',
  skipped:     'Skipped',
};

const TRACK_COLOR: Record<string, string> = {
  Technical: '#6366f1',
  Aptitude:  '#f59e0b',
  HR:        '#ec4899',
};

function DiffDots({ n }: { n: number }) {
  return (
    <span className={styles.diffDots}>
      {[1,2,3,4,5].map(i => (
        <span key={i} className={`${styles.dot} ${i <= n ? styles.dotFilled : ''}`} />
      ))}
    </span>
  );
}

// ─── Task Card ────────────────────────────────────────────────────────────────

function TaskCard({ task, onUpdate }: { task: Task; onUpdate: (id: string, status: string, feedback?: string) => void }) {
  const [expanding, setExpanding] = useState(false);

  const handleStatus = async (status: string) => {
    setExpanding(true);
    await onUpdate(task._id, status);
    setExpanding(false);
  };

  const handleFeedback = async (feedback: string) => {
    await onUpdate(task._id, task.status, feedback);
  };

  const isDone = task.status === 'completed';

  return (
    <div className={`${styles.taskCard} ${isDone ? styles.taskCardCompleted : ''}`}>
      <span className={`${styles.trackBadge} ${TRACK_CLASS[task.track] || ''}`}>{task.track}</span>

      <div className={styles.taskHeader}>
        <span className={styles.taskTitle}>{task.title}</span>
        <span className={`${styles.statusBadge} ${STATUS_CLASS[task.status]}`}>
          {STATUS_LABEL[task.status]}
        </span>
      </div>

      <div className={styles.taskMeta}>
        <span>⏱ {task.estimatedMinutes}m</span>
        <DiffDots n={task.difficulty} />
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.72rem' }}>{task.topic}</span>
      </div>

      {task.description && (
        <p className={styles.taskDesc}>{task.description}</p>
      )}

      <div className={styles.taskActions}>
        {task.status !== 'completed' && (
          <button className={styles.btnSmOutline} onClick={() => handleStatus('completed')} disabled={expanding}
            id={`task-complete-${task._id}`}>
            {expanding ? '...' : '✅ Done'}
          </button>
        )}
        {task.status === 'pending' && (
          <button className={styles.btnSmOutline} onClick={() => handleStatus('in_progress')}
            id={`task-start-${task._id}`}>
            ▶ Start
          </button>
        )}
        {task.status !== 'skipped' && task.status !== 'completed' && (
          <button className={`${styles.btnSmOutline} ${styles.btnSmDanger}`} onClick={() => handleStatus('skipped')}
            id={`task-skip-${task._id}`}>
            ⤵ Skip
          </button>
        )}
      </div>

      {task.status === 'completed' && !task.feedback && (
        <div className={styles.feedbackRow}>
          <span style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)', marginRight: 4 }}>Rate:</span>
          <button className={`${styles.fbBtn} ${styles.fbEasy}`}  onClick={() => handleFeedback('too_easy')}>😊 Easy</button>
          <button className={`${styles.fbBtn} ${styles.fbRight}`} onClick={() => handleFeedback('just_right')}>👍 Good</button>
          <button className={`${styles.fbBtn} ${styles.fbHard}`}  onClick={() => handleFeedback('too_hard')}>😰 Hard</button>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS = ['Tasks', 'Dependency Graph', 'Projects', 'Coding Plan'];

export default function RoadmapView() {
  const [loading,    setLoading]    = useState(true);
  const [generating, setGenerating] = useState(false);
  const [replanning, setReplanning] = useState(false);
  const [data,       setData]       = useState<RoadmapData | null>(null);
  const [graphData,  setGraphData]  = useState<any>(null);
  const [aiPlan,     setAiPlan]     = useState<any>(null);
  const [activeTab,  setActiveTab]  = useState(0);
  const [error,      setError]      = useState('');
  const [dailyHours, setDailyHours] = useState(2);
  const [deadline,   setDeadline]   = useState('');
  const [progress,   setProgress]   = useState<{ overall: number; byTrack: Record<string, TrackProgress> } | null>(null);

  useEffect(() => { loadRoadmap(); }, []);

  const loadRoadmap = async () => {
    setLoading(true);
    try {
      const res  = await fetch('/api/roadmaps/me', { credentials: 'include' });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        loadProgress(json.data.roadmap._id);
        loadGraph(json.data.roadmap._id);
      }
    } catch { /* no existing roadmap */ }
    finally { setLoading(false); }
  };

  const loadProgress = async (roadmapId: string) => {
    try {
      const res  = await fetch(`/api/roadmaps/${roadmapId}/progress`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setProgress(json.data);
    } catch { /* ignore */ }
  };

  const loadGraph = async (roadmapId: string) => {
    try {
      const res  = await fetch(`/api/roadmaps/${roadmapId}/graph`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setGraphData(json.data);
    } catch { /* ignore */ }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const res  = await fetch('/api/roadmaps/generate', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ dailyHours, deadline: deadline || undefined }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Generation failed');
      setAiPlan(json.data.aiPlan);
      await loadRoadmap();
    } catch (err: any) {
      setError(err.message || 'Failed to generate roadmap');
    } finally {
      setGenerating(false);
    }
  };

  const handleReplan = async () => {
    if (!data?.roadmap?._id) return;
    setReplanning(true);
    try {
      await fetch(`/api/roadmaps/${data.roadmap._id}/replan`, { method: 'POST', credentials: 'include' });
      await loadRoadmap();
    } finally { setReplanning(false); }
  };

  const handleTaskUpdate = useCallback(async (taskId: string, status: string, feedback?: string) => {
    if (!data?.roadmap?._id) return;
    const body: any = { status };
    if (feedback) body.feedback = feedback;
    const res  = await fetch(`/api/roadmaps/${data.roadmap._id}/task/${taskId}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (json.success) {
      setData(prev => prev ? ({
        ...prev,
        tasks: prev.tasks.map(t => t._id === taskId ? { ...t, status: status as any, feedback: feedback || t.feedback } : t),
        progressPercent: json.data.progress,
      }) : prev);
      if (data?.roadmap?._id) loadProgress(data.roadmap._id);
    }
  }, [data]);

  // Group tasks by track → topic
  const grouped: Record<string, Record<string, Task[]>> = {};
  for (const t of (data?.tasks || [])) {
    if (!grouped[t.track]) grouped[t.track] = {};
    if (!grouped[t.track][t.topic]) grouped[t.track][t.topic] = [];
    grouped[t.track][t.topic].push(t);
  }

  const overallPct = progress?.overall ?? data?.progressPercent ?? 0;

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>Loading roadmap...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>🗺 Placement Roadmap</h1>
          <p className={styles.subtitle}>
            {data ? `${data.tasks.length} tasks · ${data.roadmap?.dailyHours || 2}h/day` : 'Generate your personalized preparation roadmap'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {data && (
            <button className={styles.btnOutline} onClick={handleReplan} disabled={replanning} id="btn-replan">
              {replanning ? <><div className={styles.spinnerSm} /> Replanning...</> : '🔄 Re-Plan'}
            </button>
          )}
          <button className={styles.btnPrimary} onClick={handleGenerate} disabled={generating} id="btn-generate">
            {generating ? <><div className={styles.spinnerSm} /> Generating...</> : data ? '🔄 Regenerate' : '🚀 Generate Roadmap'}
          </button>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {/* No roadmap yet */}
      {!data && !generating && (
        <div className={styles.generateBanner}>
          <div className={styles.bannerIcon}>🗺</div>
          <h2 className={styles.bannerTitle}>Generate Your Placement Roadmap</h2>
          <p className={styles.bannerSub}>
            We'll create a personalized 3-track plan (Technical, Aptitude, HR)<br />
            with daily tasks, resource links, project recommendations, and coding practice.
          </p>
          <div className={styles.setupRow}>
            <div className={styles.setupField}>
              <label className={styles.setupLabel} htmlFor="inp-daily-hours">Hours/day</label>
              <input
                id="inp-daily-hours"
                type="number" min={1} max={8}
                value={dailyHours}
                onChange={e => setDailyHours(+e.target.value)}
                className={styles.setupInput}
              />
            </div>
            <div className={styles.setupField}>
              <label className={styles.setupLabel} htmlFor="inp-deadline">Target date</label>
              <input
                id="inp-deadline"
                type="date"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                className={styles.setupInput}
              />
            </div>
          </div>
          <button className={styles.btnPrimary} onClick={handleGenerate} disabled={generating} id="btn-start-generate">
            🚀 Generate Roadmap
          </button>
        </div>
      )}

      {data && (
        <>
          {/* Progress summary */}
          <div className={styles.progressRow}>
            <div className={styles.progressCard}>
              <div className={styles.progressCardLabel}>Overall Progress</div>
              <div className={styles.progressBarTrack}>
                <div className={styles.progressBarFill} style={{ width: `${overallPct}%`, background: overallPct >= 75 ? '#10b981' : overallPct >= 40 ? '#f59e0b' : '#6366f1' }} />
              </div>
              <div className={`${styles.progressPct}`} style={{ color: overallPct >= 75 ? '#10b981' : '#6366f1' }}>{overallPct}%</div>
            </div>
            {progress?.byTrack && Object.entries(progress.byTrack).map(([track, tp]) => {
              const pct = tp.total > 0 ? Math.round(tp.completed / tp.total * 100) : 0;
              return (
                <div key={track} className={styles.progressCard}>
                  <div className={styles.progressCardLabel}>{track}</div>
                  <div className={styles.progressBarTrack}>
                    <div className={styles.progressBarFill} style={{ width: `${pct}%`, background: TRACK_COLOR[track] || '#6366f1' }} />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                    {tp.completed}/{tp.total} tasks
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tabs */}
          <div className={styles.tabs}>
            {TABS.map((tab, i) => (
              <button
                key={tab}
                className={`${styles.tab} ${activeTab === i ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(i)}
                id={`tab-roadmap-${tab.toLowerCase().replace(/\s/g, '-')}`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab: Tasks */}
          {activeTab === 0 && (
            <div>
              {Object.keys(grouped).length === 0 && (
                <div className={styles.empty}>No tasks yet. Generate your roadmap first.</div>
              )}
              {Object.entries(grouped).map(([track, topics]) => (
                <div key={track} className={styles.taskSection}>
                  <div className={styles.taskSectionTitle}>
                    <span className={`${styles.trackBadge} ${TRACK_CLASS[track] || ''}`}>{track} Track</span>
                  </div>
                  {Object.entries(topics).map(([topic, tasks]) => (
                    <div key={topic} style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                        📌 {topic}
                      </div>
                      <div className={styles.taskGrid}>
                        {tasks.map(t => (
                          <TaskCard key={t._id} task={t} onUpdate={handleTaskUpdate} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* Tab: Dependency Graph */}
          {activeTab === 1 && (
            <div className={styles.graphContainer}>
              {graphData
                ? <KnowledgeGraph graphData={graphData} height={500} />
                : <div className={styles.empty}>Loading dependency graph...</div>
              }
            </div>
          )}

          {/* Tab: Projects */}
          {activeTab === 2 && (
            <div>
              {(aiPlan?.projectRecommendations || []).length === 0
                ? <div className={styles.empty}>No project recommendations yet. Regenerate roadmap to get projects.</div>
                : (
                  <div className={styles.projGrid}>
                    {(aiPlan?.projectRecommendations || []).map((proj: any, i: number) => (
                      <div key={i} className={styles.projCard}>
                        <h3 className={styles.projTitle}>{proj.name}</h3>
                        <p className={styles.projScope}>{proj.scope}</p>
                        <div className={styles.projStackList}>
                          {(proj.stack || []).map((s: string, j: number) => (
                            <span key={j} className={styles.projStackTag}>{s}</span>
                          ))}
                        </div>
                        <div className={styles.projGap}>
                          ✅ Addresses: {proj.addressesGap}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: 6 }}>
                          ⏱ ~{proj.estimatedHours}h · Difficulty: {proj.difficulty}/5
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
            </div>
          )}

          {/* Tab: Coding Plan */}
          {activeTab === 3 && (
            <div>
              {(aiPlan?.codingPracticePlan || []).length === 0
                ? <div className={styles.empty}>No coding plan yet. Regenerate roadmap to get a coding schedule.</div>
                : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(aiPlan?.codingPracticePlan || []).map((plan: any, i: number) => (
                      <div key={i} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                          <span style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>💻 {plan.topic}</span>
                          <span style={{ fontSize: '0.78rem', color: '#f59e0b' }}>{plan.difficulty}</span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                          Target: {plan.targetProblems} problems
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {(plan.links || []).map((link: string, j: number) => (
                            <a key={j} href={link} target="_blank" rel="noopener noreferrer"
                              style={{ fontSize: '0.78rem', color: 'var(--color-primary)', textDecoration: 'underline' }}>
                              Practice →
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
            </div>
          )}
        </>
      )}
    </div>
  );
}
