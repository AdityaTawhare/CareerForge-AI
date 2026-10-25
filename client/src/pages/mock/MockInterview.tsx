import { useState, useEffect, useRef, useCallback } from 'react';
import styles from './Mock.module.css';

// ─── Types ────────────────────────────────────────────────────────────────────

type RoundType = 'technical' | 'hr' | 'aptitude';
type Mode = 'standard' | 'project';

interface MockQuestion {
  index: number;
  question: string;
  type: string;
  source: string;
}

interface MockState {
  phase: 'setup' | 'ready' | 'in_progress' | 'evaluating' | 'results' | 'history';
}

interface EvalAnswer {
  questionIndex: number;
  question: string;
  answer: string;
  score: number;
  rubricScores: Record<string, number>;
  feedback: string;
  improvementTip: string;
  modelAnswer: string;
  evidenceQuotes: string[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ROUND_TYPES: { value: RoundType; label: string; emoji: string }[] = [
  { value: 'technical', label: 'Technical',  emoji: '💻' },
  { value: 'hr',        label: 'HR',         emoji: '🤝' },
  { value: 'aptitude',  label: 'Aptitude',   emoji: '🧮' },
];

const MODES: { value: Mode; emoji: string; name: string; desc: string }[] = [
  { value: 'standard', emoji: '🎯', name: 'Standard',     desc: 'Mixed questions from bank + AI' },
  { value: 'project',  emoji: '🏗',  name: 'Project Grill', desc: 'Questions about YOUR resume projects' },
];

function scoreColor(score: number) {
  if (score >= 7.5) return '#10b981';
  if (score >= 5)   return '#f59e0b';
  return '#ef4444';
}

function scoreClass(score: number) {
  if (score >= 7.5) return styles.scoreHigh;
  if (score >= 5)   return styles.scoreMed;
  return styles.scoreLow;
}

function typeClass(type: string) {
  if (type === 'technical') return styles.typeTechnical;
  if (type === 'hr')        return styles.typeHr;
  if (type === 'aptitude')  return styles.typeAptitude;
  return styles.typeProject;
}

function formatTime(secs: number) {
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ─── Timer ────────────────────────────────────────────────────────────────────

function Timer({ totalSecs, onExpire }: { totalSecs: number; onExpire: () => void }) {
  const [rem, setRem] = useState(totalSecs);
  const firedRef = useRef(false);
  useEffect(() => {
    if (rem <= 0 && !firedRef.current) { firedRef.current = true; onExpire(); return; }
    const t = setTimeout(() => setRem(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [rem, onExpire]);
  return (
    <span className={`${styles.timer} ${rem < 120 ? styles.timerWarn : ''}`}>
      ⏱ {formatTime(rem)}
    </span>
  );
}

// ─── Main Mock Interview Component ───────────────────────────────────────────

export default function MockInterview() {
  // Setup state
  const [roundType,    setRoundType]    = useState<RoundType>('technical');
  const [mode,         setMode]         = useState<Mode>('standard');
  const [difficulty,   setDifficulty]   = useState(3);
  const [duration,     setDuration]     = useState(30);
  const [questionCount, setQCount]      = useState(8);

  // Session state
  const [phase,        setPhase]        = useState<MockState['phase']>('setup');
  const [sessionId,    setSessionId]    = useState('');
  const [questions,    setQuestions]    = useState<MockQuestion[]>([]);
  const [currentIdx,   setCurrentIdx]   = useState(0);
  const [answer,       setAnswer]       = useState('');
  const [answers,      setAnswers]      = useState<Record<number, string>>({});
  const [startedAt,    setStartedAt]    = useState<Date | null>(null);

  // Results state
  const [evalData,     setEvalData]     = useState<any>(null);
  const [history,      setHistory]      = useState<any[]>([]);

  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');

  const handleSetup = async () => {
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/mocks/setup', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ roundType, mode, difficulty, duration, questionCount }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Setup failed');
      setSessionId(json.data.session._id);
      setQuestions(json.data.questions || []);
      setPhase('ready');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    try {
      await fetch(`/api/mocks/${sessionId}/start`, { method: 'POST', credentials: 'include' });
      setStartedAt(new Date());
      setPhase('in_progress');
      setCurrentIdx(0);
      setAnswer(answers[0] || '');
    } finally { setLoading(false); }
  };

  const handleSubmitAnswer = async (skip = false) => {
    const q = questions[currentIdx];
    if (!q) return;

    const ans = skip ? '' : answer;
    const elapsed = startedAt ? Math.round((Date.now() - startedAt.getTime()) / 1000) : 0;

    setAnswers(prev => ({ ...prev, [currentIdx]: ans }));
    setAnswer(answers[currentIdx + 1] || '');

    // Send to backend (non-blocking)
    fetch(`/api/mocks/${sessionId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ questionIndex: q.index, question: q.question, answer: ans, timeTaken: elapsed }),
    }).catch(() => {});

    if (currentIdx < questions.length - 1) {
      setCurrentIdx(i => i + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = useCallback(async () => {
    setPhase('evaluating');
    try {
      const res  = await fetch(`/api/mocks/${sessionId}/complete`, {
        method: 'POST',
        credentials: 'include',
      });
      const json = await res.json();
      if (json.success) {
        setEvalData(json.data);
        setPhase('results');
      }
    } catch (err: any) {
      setError('Evaluation failed. Please try again.');
      setPhase('in_progress');
    }
  }, [sessionId]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res  = await fetch('/api/mocks/history', { credentials: 'include' });
      const json = await res.json();
      if (json.success) setHistory(json.data.sessions || []);
    } finally { setLoading(false); }
  };

  const handleTimerExpire = useCallback(() => {
    handleComplete();
  }, [handleComplete]);

  const currentQ = questions[currentIdx];
  const wordCount = answer.split(/\s+/).filter(Boolean).length;

  // ── Phase: Setup ──────────────────────────────────────────────────────────
  if (phase === 'setup') {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>🎤 Mock Interview</h1>
        <p className={styles.subtitle}>Practice with AI-powered evaluation, rubric scores, and model answers.</p>

        <div className={styles.setupCard}>
          <h2 className={styles.setupTitle}>Configure Your Mock</h2>

          {/* Round type */}
          <div style={{ marginBottom: 20 }}>
            <div className={styles.setupLabel} style={{ marginBottom: 10 }}>Round Type</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {ROUND_TYPES.map(rt => (
                <button key={rt.value}
                  className={`${styles.btnOutline} ${roundType === rt.value ? styles.btnPrimary : ''}`}
                  onClick={() => setRoundType(rt.value)}
                  id={`btn-rt-${rt.value}`}>
                  {rt.emoji} {rt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode */}
          <div style={{ marginBottom: 20 }}>
            <div className={styles.setupLabel} style={{ marginBottom: 10 }}>Mode</div>
            <div className={styles.modeGrid}>
              {MODES.map(m => (
                <div key={m.value}
                  className={`${styles.modeCard} ${mode === m.value ? styles.modeCardActive : ''}`}
                  onClick={() => setMode(m.value)}>
                  <div className={styles.modeEmoji}>{m.emoji}</div>
                  <div className={styles.modeName}>{m.name}</div>
                  <div className={styles.modeDesc}>{m.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Settings */}
          <div className={styles.setupGrid}>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Difficulty (1–5)</label>
              <input id="inp-difficulty" type="number" min={1} max={5}
                className={styles.setupInput} value={difficulty}
                onChange={e => setDifficulty(+e.target.value)} />
            </div>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Duration (min)</label>
              <select id="sel-duration" className={styles.setupSelect} value={duration}
                onChange={e => setDuration(+e.target.value)}>
                {[15, 30, 45, 60].map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Questions</label>
              <input id="inp-qcount" type="number" min={3} max={15}
                className={styles.setupInput} value={questionCount}
                onChange={e => setQCount(+e.target.value)} />
            </div>
          </div>

          {/* Preview */}
          <div className={styles.previewBox}>
            📌 You'll get ~{questionCount} {roundType} questions
            {mode === 'project' ? ' about your resume projects' : ''} at difficulty {difficulty}/5 ({duration} min)
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className={styles.btnPrimary} onClick={handleSetup} disabled={loading} id="btn-setup">
              {loading ? <><div className={styles.spinnerSm} /> Preparing...</> : '🚀 Prepare Questions'}
            </button>
            <button className={styles.btnOutline} onClick={() => { setPhase('history'); loadHistory(); }}
              id="btn-history">📋 History</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Phase: Ready ──────────────────────────────────────────────────────────
  if (phase === 'ready') {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>🎤 Mock Interview — Ready</h1>
        <div className={styles.setupCard}>
          <h2 className={styles.setupTitle}>✅ Questions Ready ({questions.length})</h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: 20, lineHeight: 1.6 }}>
            You'll have {duration} minutes. Take a deep breath. Answer each question in the text box.
            Good luck!
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className={styles.btnPrimary} onClick={handleStart} disabled={loading} id="btn-start-mock">
              {loading ? '...' : '▶ Start Interview'}
            </button>
            <button className={styles.btnOutline} onClick={() => setPhase('setup')} id="btn-back-setup">← Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Phase: In Progress ────────────────────────────────────────────────────
  if (phase === 'in_progress' && currentQ) {
    return (
      <div className={styles.container}>
        <div className={styles.roomLayout}>
          {/* Question Panel */}
          <div className={styles.questionPanel}>
            <div className={styles.qPanelHeader}>
              <span className={styles.qCounter}>Q {currentIdx + 1} / {questions.length}</span>
              {startedAt && (
                <Timer totalSecs={duration * 60} onExpire={handleTimerExpire} />
              )}
            </div>
            <div className={styles.qProgressBar}>
              <div className={styles.qProgressFill}
                style={{ width: `${((currentIdx) / questions.length) * 100}%` }} />
            </div>
            <span className={`${styles.typeBadge} ${typeClass(currentQ.type)}`}>
              {currentQ.type}
            </span>
            <p className={styles.questionText}>{currentQ.question}</p>
          </div>

          {/* Answer Panel */}
          <div className={styles.answerPanel}>
            <div className={styles.answerLabel}>Your Answer</div>
            <textarea
              id="inp-answer"
              className={styles.answerTextarea}
              placeholder="Type your answer here. Be specific, use examples, and structure your response clearly..."
              value={answer}
              onChange={e => setAnswer(e.target.value)}
            />
            <div className={styles.answerWordCount}>{wordCount} words</div>
            <div className={styles.answerActions}>
              <button className={styles.btnOutline} onClick={() => handleSubmitAnswer(true)} id="btn-skip">
                ⤵ Skip
              </button>
              <button className={styles.btnPrimary}
                onClick={() => handleSubmitAnswer(false)}
                id="btn-next-answer">
                {currentIdx < questions.length - 1 ? 'Next Question →' : '✅ Submit All'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Phase: Evaluating ─────────────────────────────────────────────────────
  if (phase === 'evaluating') {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>🤖 AI is evaluating your answers...</p>
        <p style={{ fontSize: '0.8rem' }}>This may take 15–30 seconds</p>
      </div>
    );
  }

  // ── Phase: Results ────────────────────────────────────────────────────────
  if (phase === 'results' && evalData) {
    const overall = evalData.overallScore || 0;
    return (
      <div className={styles.container}>
        {/* Score header */}
        <div className={styles.scoreHeader}>
          <div className={styles.scoreBig} style={{ color: scoreColor(overall) }}>
            {overall.toFixed(1)}
          </div>
          <div className={styles.scoreDetails}>
            <div className={styles.scoreTitle}>Interview Complete</div>
            <div className={styles.scoreSubtitle}>
              {evalData.totalAnswered}/{evalData.totalQuestions} answered · {evalData.feedback}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className={styles.btnPrimary} onClick={() => setPhase('setup')} id="btn-new-mock">
              🔄 New Mock
            </button>
            <button className={styles.btnOutline} onClick={() => { setPhase('history'); loadHistory(); }}
              id="btn-see-history">📋 History</button>
          </div>
        </div>

        {/* Per-answer breakdown */}
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 14 }}>
          📋 Answer Review
        </h2>
        <div className={styles.answerReviewList}>
          {(evalData.answers || []).map((ans: EvalAnswer, i: number) => (
            <div key={i} className={styles.answerReviewCard}>
              <div className={styles.arQuestion}>Q{i + 1}: {ans.question}</div>

              {/* Rubric */}
              {ans.rubricScores && (
                <div className={styles.rubricGrid}>
                  {Object.entries(ans.rubricScores).map(([key, val]) => (
                    val !== null && (
                      <div key={key} className={styles.rubricItem}>
                        <div className={styles.rubricVal} style={{ color: scoreColor(val as number) }}>{val}</div>
                        <div className={styles.rubricLabel}>{key}</div>
                      </div>
                    )
                  ))}
                </div>
              )}

              <div className={styles.arAnswer}>{ans.answer || '(not answered)'}</div>
              {ans.feedback      && <div className={styles.arFeedback}>💬 {ans.feedback}</div>}
              {ans.improvementTip && <div className={styles.arTip}>💡 {ans.improvementTip}</div>}
              {ans.modelAnswer   && <div className={styles.arModel}>✨ Model: {ans.modelAnswer}</div>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Phase: History ────────────────────────────────────────────────────────
  if (phase === 'history') {
    return (
      <div className={styles.container}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 className={styles.title}>📋 Mock History</h1>
            <p className={styles.subtitle}>Your past interview sessions</p>
          </div>
          <button className={styles.btnPrimary} onClick={() => setPhase('setup')} id="btn-new-mock-from-hist">
            + New Mock
          </button>
        </div>

        {loading && <div className={styles.loadingCenter}><div className={styles.spinner} /></div>}

        {!loading && history.length === 0 && (
          <div className={styles.empty}>No past mocks yet. Start your first mock interview above.</div>
        )}

        {!loading && history.length > 0 && (
          <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <table className={styles.historyTable}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Round Type</th>
                  <th>Difficulty</th>
                  <th>Duration</th>
                  <th>Score</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((s, i) => (
                  <tr key={i}>
                    <td>{new Date(s.completedAt || s.createdAt).toLocaleDateString('en-IN')}</td>
                    <td style={{ textTransform: 'capitalize' }}>{s.roundType}</td>
                    <td>{s.difficulty}/5</td>
                    <td>{s.duration} min</td>
                    <td>
                      {s.overallScore !== null ? (
                        <span className={`${styles.scorePill} ${scoreClass(s.overallScore)}`}>
                          {s.overallScore.toFixed(1)}/10
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ textTransform: 'capitalize', color: 'var(--color-text-secondary)' }}>
                      {s.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return null;
}
