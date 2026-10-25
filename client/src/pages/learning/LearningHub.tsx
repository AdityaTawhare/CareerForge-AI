import { useState, useEffect, useRef, useCallback } from 'react';
import styles from './LearningHub.module.css';
import CodingPractice from './CodingPractice';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Question {
  _id: string;
  question: string;
  options: string[];
  type: string;
  topic: string;
  difficulty: number;
  timeLimitMinutes?: number;
}

interface QuizSession {
  sessionId: string;
  questions: Question[];
  timeLimitMinutes: number;
  startedAt: string;
}

interface QuizResult {
  score: number;
  total: number;
  percent: number;
  timeTaken: number;
  results: Array<{
    questionId: string;
    question: string;
    options: string[];
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
    topic: string;
  }>;
}

interface TopicStat {
  topic: string;
  total: number;
  correct: number;
  accuracy: number;
  mastery: string;
}

interface FlashCard {
  id: string;
  front: string;
  back: string;
  topic: string;
  difficulty: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function masteryColor(level: string) {
  if (level === 'master')     return '#10b981';
  if (level === 'proficient') return '#6366f1';
  if (level === 'learning')   return '#f59e0b';
  return '#9ca3af';
}

function masteryClass(level: string) {
  if (level === 'master')     return styles.lvlMaster;
  if (level === 'proficient') return styles.lvlProficient;
  if (level === 'learning')   return styles.lvlLearning;
  return styles.lvlNovice;
}

const SCORE_COLOR = (pct: number) => pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

const TABS = ['📚 Quiz', '💻 Coding', '🧠 Mastery', '🃏 Flashcards', '📊 Analytics'];

const QUIZ_TOPICS: Record<string, string[]> = {
  aptitude:  ['Quantitative', 'Logical Reasoning', 'Verbal Ability'],
  technical: ['DSA', 'DBMS', 'Operating Systems', 'Computer Networks', 'OOP', 'SQL', 'System Design'],
  hr:        ['Behavioural'],
};

// ─── Timer Component ──────────────────────────────────────────────────────────

function Timer({ totalSeconds, onExpire }: { totalSeconds: number; onExpire: () => void }) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const expiredRef = useRef(false);

  useEffect(() => {
    if (remaining <= 0 && !expiredRef.current) {
      expiredRef.current = true;
      onExpire();
      return;
    }
    const t = setTimeout(() => setRemaining(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining, onExpire]);

  const isWarning = remaining < 60;
  return (
    <span className={`${styles.timer} ${isWarning ? styles.timerWarning : ''}`}>
      ⏱ {formatTime(remaining)}
    </span>
  );
}

// ─── Quiz Tab ─────────────────────────────────────────────────────────────────

function QuizTab() {
  const [quizType,     setQuizType]     = useState('aptitude');
  const [quizTopic,    setQuizTopic]    = useState('');
  const [quizCount,    setQuizCount]    = useState(10);
  const [quizTime,     setQuizTime]     = useState(15);
  const [loading,      setLoading]      = useState(false);
  const [session,      setSession]      = useState<QuizSession | null>(null);
  const [current,      setCurrent]      = useState(0);
  const [answers,      setAnswers]      = useState<Record<string, string>>({});
  const [result,       setResult]       = useState<QuizResult | null>(null);
  const [submitting,   setSubmitting]   = useState(false);
  const [error,        setError]        = useState('');

  const topics = QUIZ_TOPICS[quizType] || [];

  const handleStart = async () => {
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/practice/start-quiz', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ type: quizType, topic: quizTopic || undefined, count: quizCount, timeLimitMinutes: quizTime }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Failed to start quiz');
      setSession(json.data);
      setCurrent(0);
      setAnswers({});
      setResult(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async (qId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [qId]: answer }));
    try {
      await fetch('/api/practice/submit-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId: session!.sessionId, questionId: qId, answer }),
      });
    } catch { /* continue */ }
  };

  const handleSubmit = useCallback(async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    try {
      const res  = await fetch('/api/practice/submit-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId: session.sessionId }),
      });
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
        setSession(null);
      }
    } catch (err: any) {
      setError('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  }, [session, submitting]);

  // Setup screen
  if (!session && !result) {
    return (
      <div>
        <div className={styles.setupCard}>
          <h2 className={styles.setupTitle}>🎯 Start a Quiz</h2>
          <div className={styles.setupGrid}>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Type</label>
              <select className={styles.setupSelect} value={quizType} onChange={e => { setQuizType(e.target.value); setQuizTopic(''); }}
                id="sel-quiz-type">
                <option value="aptitude">Aptitude</option>
                <option value="technical">Technical</option>
                <option value="hr">HR</option>
              </select>
            </div>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Topic</label>
              <select className={styles.setupSelect} value={quizTopic} onChange={e => setQuizTopic(e.target.value)}
                id="sel-quiz-topic">
                <option value="">All Topics</option>
                {topics.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Questions</label>
              <input className={styles.setupInput} type="number" min={5} max={30} value={quizCount}
                onChange={e => setQuizCount(+e.target.value)} id="inp-quiz-count" />
            </div>
            <div className={styles.setupField}>
              <label className={styles.setupLabel}>Time (min)</label>
              <input className={styles.setupInput} type="number" min={5} max={60} value={quizTime}
                onChange={e => setQuizTime(+e.target.value)} id="inp-quiz-time" />
            </div>
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <button className={styles.btnPrimary} onClick={handleStart} disabled={loading} id="btn-start-quiz">
            {loading ? <><div className={styles.spinnerSm} /> Starting...</> : '🚀 Start Quiz'}
          </button>
        </div>
      </div>
    );
  }

  // Result screen
  if (result) {
    return (
      <div className={styles.resultsCard}>
        <div className={styles.scoreRing}>
          <div className={styles.scoreBig} style={{ color: SCORE_COLOR(result.percent) }}>
            {result.percent}%
          </div>
          <div className={styles.scoreLabel}>
            {result.score}/{result.total} correct · {formatTime(result.timeTaken)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 24, justifyContent: 'center' }}>
          <button className={styles.btnPrimary} onClick={() => { setResult(null); setSession(null); }} id="btn-retake">
            🔄 Take Another Quiz
          </button>
        </div>

        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 14 }}>
          📋 Review
        </h3>
        <div className={styles.resultsList}>
          {result.results.map((r, i) => (
            <div key={i} className={`${styles.resultItem} ${r.isCorrect ? styles.resultItemCorrect : styles.resultItemWrong}`}>
              <div className={styles.resultQ}>{i + 1}. {r.question}</div>
              <div className={r.isCorrect ? styles.resultCorrect : styles.resultWrong}>
                Your answer: {r.userAnswer || '(not answered)'} {r.isCorrect ? '✅' : '❌'}
              </div>
              {!r.isCorrect && (
                <div className={styles.resultCorrect}>Correct: {r.correctAnswer}</div>
              )}
              {r.explanation && (
                <div className={styles.resultExplanation}>💡 {r.explanation}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Active quiz
  if (!session) return null;
  const q = session.questions[current];

  return (
    <div className={styles.quizArea}>
      <div className={styles.quizHeader}>
        <span className={styles.quizProgress}>Q {current + 1} of {session.questions.length}</span>
        <Timer
          totalSeconds={session.timeLimitMinutes * 60}
          onExpire={handleSubmit}
        />
      </div>

      {/* Progress bar */}
      <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2, marginBottom: 24, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${((current + 1) / session.questions.length) * 100}%`, background: 'var(--color-primary)', borderRadius: 2, transition: 'width 0.3s ease' }} />
      </div>

      <p className={styles.questionText}>{q.question}</p>

      <div className={styles.optionsList}>
        {(q.options || []).map((opt, i) => {
          const isSelected = answers[q._id] === opt;
          return (
            <button
              key={i}
              className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
              onClick={() => handleAnswer(q._id, opt)}
              id={`opt-${i}`}
            >
              <span className={styles.optionKey}>{OPTION_KEYS[i]}</span>
              {opt}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {current > 0 && (
            <button className={styles.btnOutline} onClick={() => setCurrent(c => c - 1)} id="btn-prev">← Prev</button>
          )}
          {current < session.questions.length - 1 && (
            <button className={styles.btnPrimary} onClick={() => setCurrent(c => c + 1)} id="btn-next">Next →</button>
          )}
        </div>
        <button className={styles.btnPrimary} onClick={handleSubmit} disabled={submitting} id="btn-submit-quiz"
          style={{ background: '#10b981' }}>
          {submitting ? 'Submitting...' : '✅ Submit Quiz'}
        </button>
      </div>
    </div>
  );
}

// ─── Mastery Tab ──────────────────────────────────────────────────────────────

function MasteryTab() {
  const [stats,   setStats]   = useState<{ total: number; correct: number; overall: number; topicStats: TopicStat[]; weakTopics: string[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/practice/stats', { credentials: 'include' })
      .then(r => r.json())
      .then(json => { if (json.success) setStats(json.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className={styles.loadingCenter}><div className={styles.spinner} /></div>;

  if (!stats || stats.total === 0) {
    return <div className={styles.empty}>No attempts yet. Take a quiz first to see mastery tracking.</div>;
  }

  return (
    <div>
      {/* Overall stats */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statVal}>{stats.total}</div>
          <div className={styles.statLabel}>Total Attempts</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statVal} style={{ color: SCORE_COLOR(stats.overall) }}>{stats.overall}%</div>
          <div className={styles.statLabel}>Overall Accuracy</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statVal} style={{ color: '#ef4444' }}>{stats.weakTopics.length}</div>
          <div className={styles.statLabel}>Weak Topics</div>
        </div>
      </div>

      {/* Weak topics */}
      {stats.weakTopics.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 10 }}>
            ⚠️ Focus Areas (accuracy &lt; 60%)
          </h3>
          <div className={styles.weakTopicList}>
            {stats.weakTopics.map(t => <span key={t} className={styles.weakTag}>{t}</span>)}
          </div>
        </div>
      )}

      {/* Per-topic mastery */}
      <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 14 }}>
        📊 Topic Mastery
      </h3>
      <div className={styles.masteryGrid}>
        {stats.topicStats.map(ts => (
          <div key={ts.topic} className={styles.masteryCard}>
            <div className={styles.masteryTopic}>{ts.topic}</div>
            <div className={`${styles.masteryLevel} ${masteryClass(ts.mastery)}`}>{ts.mastery.toUpperCase()}</div>
            <div className={styles.masteryBar}>
              <div className={styles.masteryBarFill} style={{ width: `${ts.accuracy}%`, background: masteryColor(ts.mastery) }} />
            </div>
            <div className={styles.masteryPct}>{ts.correct}/{ts.total} correct ({ts.accuracy}%)</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Flashcards Tab ───────────────────────────────────────────────────────────

function FlashcardsTab() {
  const [cards,   setCards]   = useState<FlashCard[]>([]);
  const [idx,     setIdx]     = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [topic,   setTopic]   = useState('');
  const [loading, setLoading] = useState(false);

  const loadCards = async () => {
    setLoading(true);
    setFlipped(false);
    setIdx(0);
    try {
      const qs  = topic ? `?topic=${encodeURIComponent(topic)}&count=20` : '?count=20';
      const res = await fetch(`/api/practice/flashcards${qs}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setCards(json.data.cards);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadCards(); }, []);

  const next = () => { setFlipped(false); setTimeout(() => setIdx(i => Math.min(i + 1, cards.length - 1)), 150); };
  const prev = () => { setFlipped(false); setTimeout(() => setIdx(i => Math.max(i - 1, 0)), 150); };

  const TECHNICAL_TOPICS = ['DSA', 'DBMS', 'Operating Systems', 'Computer Networks', 'OOP', 'SQL'];

  return (
    <div>
      {/* Topic filter */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
        <select className={styles.setupSelect} style={{ width: 200 }} value={topic}
          onChange={e => setTopic(e.target.value)} id="sel-fc-topic">
          <option value="">All Topics</option>
          {TECHNICAL_TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button className={styles.btnPrimary} onClick={loadCards} disabled={loading} id="btn-load-cards">
          {loading ? '...' : '🔄 Load Cards'}
        </button>
      </div>

      {cards.length === 0 && !loading && (
        <div className={styles.empty}>No flashcards available. Try a different topic.</div>
      )}

      {cards.length > 0 && (
        <>
          <div className={styles.flashcardArea}>
            <div
              className={`${styles.flashcard} ${flipped ? styles.flashcardFlipped : ''}`}
              onClick={() => setFlipped(f => !f)}
            >
              <div className={styles.flashcardFace}>
                <div className={styles.flashcardFaceLabel}>QUESTION</div>
                <div className={styles.flashcardText}>{cards[idx].front}</div>
                <div className={styles.flashcardHint}>Click to reveal answer</div>
              </div>
              <div className={`${styles.flashcardFace} ${styles.flashcardBack}`}>
                <div className={styles.flashcardFaceLabel}>ANSWER</div>
                <div className={styles.flashcardText}>{cards[idx].back}</div>
              </div>
            </div>
          </div>

          <div className={styles.flashcardNav}>
            <button className={styles.btnOutline} onClick={prev} disabled={idx === 0} id="btn-fc-prev">← Prev</button>
            <span className={styles.flashcardCount}>{idx + 1} / {cards.length}</span>
            <button className={styles.btnOutline} onClick={next} disabled={idx === cards.length - 1} id="btn-fc-next">Next →</button>
          </div>

          <div style={{ textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '0.8rem' }}>
            Topic: {cards[idx].topic} · Difficulty: {cards[idx].difficulty}/5
          </div>
        </>
      )}
    </div>
  );
}

// ─── Analytics Tab ────────────────────────────────────────────────────────────

function AnalyticsTab() {
  return <MasteryTab />;  // Reuse mastery data for analytics view
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TAB_COMPONENTS = [QuizTab, CodingPractice, MasteryTab, FlashcardsTab, AnalyticsTab];

export default function LearningHub() {
  const [activeTab, setActiveTab] = useState(0);
  const ActiveComp = TAB_COMPONENTS[activeTab];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>📚 Learning Hub</h1>
        <p className={styles.subtitle}>
          Aptitude quizzes · Coding practice (JS & Python) · Topic mastery · Flashcards
        </p>
      </div>

      <div className={styles.tabs}>
        {TABS.map((tab, i) => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === i ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(i)}
            id={`tab-hub-${i}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <ActiveComp />
    </div>
  );
}
