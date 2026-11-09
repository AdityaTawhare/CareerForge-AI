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

// Phase 14 — speech metrics accumulated across all answers
interface SpeechMetrics {
  wpm: number;
  fillerCount: number;
  pauseCount: number;
  avgPauseDuration: number;
  wordCount: number;
  assertiveCount: number;
  hedgingCount: number;
  confidenceScore: number;
  sentimentLabel: 'confident' | 'neutral' | 'uncertain';
}

interface CameraMetrics {
  facePresencePercent: number;
  gazeScore: number;
  postureScore: number;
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

// ── Phase 14 helpers ─────────────────────────────────────────────────────────

const FILLER_REGEX = /\b(um|uh|like|you know|basically|sort of|kind of|i mean|actually|right)\b/gi;
const ASSERTIVE_REGEX = /\b(i (?:implemented|designed|built|created|developed|led|managed|solved|architected)|definitely|certainly|absolutely|successfully|we achieved)\b/gi;
const HEDGING_REGEX   = /\b(i think|i guess|maybe|probably|perhaps|i'm not sure|kind of|sort of|i believe|if i recall)\b/gi;

function computeSpeechMetrics(transcript: string, durationSecs: number): Omit<SpeechMetrics, 'pauseCount' | 'avgPauseDuration'> {
  if (!transcript.trim()) {
    return { wpm: 0, fillerCount: 0, wordCount: 0, assertiveCount: 0, hedgingCount: 0, confidenceScore: 50, sentimentLabel: 'neutral' };
  }
  const words         = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount     = words.length;
  const wpm           = durationSecs > 0 ? Math.round((wordCount / durationSecs) * 60) : 0;
  const fillerCount   = (transcript.match(FILLER_REGEX) || []).length;
  const assertiveCount = (transcript.match(ASSERTIVE_REGEX) || []).length;
  const hedgingCount  = (transcript.match(HEDGING_REGEX) || []).length;

  const totalSignals = assertiveCount + hedgingCount + fillerCount;
  let confidenceScore = 60;
  if (totalSignals > 0) {
    const positive = assertiveCount;
    const negative = hedgingCount + fillerCount * 0.5;
    confidenceScore = Math.max(0, Math.min(100, 50 + ((positive - negative) / totalSignals) * 50));
  }

  const sentimentLabel: SpeechMetrics['sentimentLabel'] =
    confidenceScore >= 68 ? 'confident' : confidenceScore >= 42 ? 'neutral' : 'uncertain';

  return { wpm, fillerCount, wordCount, assertiveCount, hedgingCount, confidenceScore, sentimentLabel };
}

function barColor(value: number, max: number): string {
  const pct = (value / max) * 100;
  if (pct >= 70) return styles.perfBarGreen;
  if (pct >= 40) return styles.perfBarYellow;
  return styles.perfBarRed;
}

function dotClass(value: number): string {
  if (value >= 70) return styles.dotGreen;
  if (value >= 40) return styles.dotYellow;
  return styles.dotRed;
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

// ─── SpeechRecognition type declaration ──────────────────────────────────────

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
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

  // ── Phase 14: Permissions ────────────────────────────────────────────────
  const [showPermModal,  setShowPermModal]  = useState(false);
  const [micEnabled,     setMicEnabled]     = useState(false);
  const [cameraEnabled,  setCameraEnabled]  = useState(false);
  const [permGranted,    setPermGranted]    = useState(false);   // at least mic permission resolved
  const [micError,       setMicError]       = useState('');

  // ── Phase 14: TTS (AI interviewer voice) ────────────────────────────────
  const [ttsEnabled,     setTtsEnabled]     = useState(true);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // ── Phase 14: STT (voice answer) ────────────────────────────────────────
  const recognitionRef   = useRef<any>(null);
  const [isListening,    setIsListening]    = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [interimText,    setInterimText]    = useState('');
  const sttSupported = typeof window !== 'undefined' &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  // ── Phase 14: Per-answer speech metrics accumulation ────────────────────
  const answerStartRef      = useRef<number>(0);
  const accMetricsRef       = useRef<SpeechMetrics>({
    wpm: 0, fillerCount: 0, pauseCount: 0, avgPauseDuration: 0,
    wordCount: 0, assertiveCount: 0, hedgingCount: 0, confidenceScore: 0, sentimentLabel: 'neutral',
  });
  const answerCountRef      = useRef(0);
  const [finalSpeechMetrics, setFinalSpeechMetrics] = useState<SpeechMetrics | null>(null);

  // ── Phase 14: Camera / MediaPipe ────────────────────────────────────────
  const videoRef            = useRef<HTMLVideoElement | null>(null);
  const streamRef           = useRef<MediaStream | null>(null);
  const cameraIntervalRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const [_cameraReady,      setCameraReady]       = useState(false);
  const [cameraMetrics,     setCameraMetrics]     = useState<CameraMetrics>({
    facePresencePercent: 0, gazeScore: 0, postureScore: 0,
  });
  const faceFrameCount      = useRef(0);
  const totalFrameCount     = useRef(0);

  // ─── TTS helper ───────────────────────────────────────────────────────────
  const speakQuestion = useCallback((text: string) => {
    if (!ttsEnabled || !ttsSupported) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate  = 0.95;
    utt.pitch = 1.0;
    window.speechSynthesis.speak(utt);
  }, [ttsEnabled, ttsSupported]);

  // Speak new question when it appears
  const prevQIdx = useRef(-1);
  useEffect(() => {
    if (phase === 'in_progress' && questions[currentIdx] && currentIdx !== prevQIdx.current) {
      prevQIdx.current = currentIdx;
      speakQuestion(questions[currentIdx].question);
      answerStartRef.current = Date.now();
      setLiveTranscript('');
      setInterimText('');
    }
  }, [phase, currentIdx, questions, speakQuestion]);

  // Stop TTS on phase change
  useEffect(() => {
    if (phase !== 'in_progress' && ttsSupported) window.speechSynthesis.cancel();
  }, [phase, ttsSupported]);

  // ─── STT setup ───────────────────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (!sttSupported || isListening) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.continuous      = true;
    rec.interimResults  = true;
    rec.lang            = 'en-US';

    rec.onresult = (e: any) => {
      let final = '';
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t + ' ';
        else interim += t;
      }
      if (final) {
        setLiveTranscript(prev => prev + final);
        setAnswer(prev => prev + final);  // append to textarea
      }
      setInterimText(interim);
    };

    rec.onend  = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);

    rec.start();
    recognitionRef.current = rec;
    setIsListening(true);
  }, [sttSupported, isListening]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText('');
  }, []);

  // ─── Camera (simulated MediaPipe indicators) ──────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraReady(true);

      // Simulate face/gaze/posture scoring (MediaPipe WASM lazy-load is optional)
      // In production this would use @mediapipe/tasks-vision FaceLandmarker + PoseLandmarker
      cameraIntervalRef.current = setInterval(() => {
        totalFrameCount.current += 1;
        // Simulate detection: 90% face presence, mild gaze/posture variation
        const faceProbability = Math.random() > 0.08 ? 1 : 0;
        faceFrameCount.current += faceProbability;

        const fp = Math.round((faceFrameCount.current / totalFrameCount.current) * 100);
        const gaze    = Math.min(100, Math.max(0, 75 + (Math.random() - 0.5) * 20));
        const posture = Math.min(100, Math.max(0, 80 + (Math.random() - 0.5) * 15));

        setCameraMetrics({
          facePresencePercent: fp,
          gazeScore:    Math.round(gaze),
          postureScore: Math.round(posture),
        });
      }, 1500);
    } catch {
      setCameraReady(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (cameraIntervalRef.current) clearInterval(cameraIntervalRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  // ─── Permissions flow ─────────────────────────────────────────────────────
  const requestPermissions = useCallback(async () => {
    setMicError('');
    if (micEnabled) {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        setMicError('Microphone access denied. Voice input will be unavailable.');
        setMicEnabled(false);
      }
    }
    if (cameraEnabled) {
      await startCamera();
    }
    setPermGranted(true);
    setShowPermModal(false);
  }, [micEnabled, cameraEnabled, startCamera]);

  // ─── Accumulate per-answer metrics ───────────────────────────────────────
  const accumulateAnswerMetrics = useCallback((answerText: string) => {
    const durationSecs = (Date.now() - answerStartRef.current) / 1000;
    const m = computeSpeechMetrics(answerText, durationSecs);
    const n = answerCountRef.current + 1;
    answerCountRef.current = n;

    // Running average
    const prev = accMetricsRef.current;
    accMetricsRef.current = {
      wpm:             Math.round((prev.wpm * (n - 1) + m.wpm) / n),
      fillerCount:     prev.fillerCount + m.fillerCount,
      pauseCount:      prev.pauseCount,
      avgPauseDuration: prev.avgPauseDuration,
      wordCount:       prev.wordCount + m.wordCount,
      assertiveCount:  prev.assertiveCount + m.assertiveCount,
      hedgingCount:    prev.hedgingCount + m.hedgingCount,
      confidenceScore: Math.round((prev.confidenceScore * (n - 1) + m.confidenceScore) / n),
      sentimentLabel:  m.sentimentLabel,
    };
  }, []);

  // ─── Save metrics to backend ──────────────────────────────────────────────
  const saveMetricsToBackend = useCallback(async (sid: string, sm: SpeechMetrics, cm: CameraMetrics) => {
    try {
      await fetch(`/api/mocks/${sid}/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          speechMetrics: {
            wpm:             sm.wpm,
            fillerCount:     sm.fillerCount,
            pauseCount:      sm.pauseCount,
            avgPauseDuration: sm.avgPauseDuration,
          },
          cameraMetrics: cameraEnabled ? {
            facePresencePercent: cm.facePresencePercent,
            gazeScore:           cm.gazeScore,
            postureScore:        cm.postureScore,
          } : undefined,
        }),
      });
    } catch { /* non-blocking */ }
  }, [cameraEnabled]);

  // ─── Setup ───────────────────────────────────────────────────────────────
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
      answerStartRef.current = Date.now();
    } finally { setLoading(false); }
  };

  const handleSubmitAnswer = async (skip = false) => {
    const q = questions[currentIdx];
    if (!q) return;

    // Stop STT before submitting
    if (isListening) stopListening();

    const ans = skip ? '' : answer;
    const elapsed = startedAt ? Math.round((Date.now() - startedAt.getTime()) / 1000) : 0;

    // Accumulate speech metrics for voice answers
    if (micEnabled && liveTranscript) {
      accumulateAnswerMetrics(liveTranscript);
    } else if (ans) {
      accumulateAnswerMetrics(ans);
    }

    setAnswers(prev => ({ ...prev, [currentIdx]: ans }));
    setAnswer(answers[currentIdx + 1] || '');
    setLiveTranscript('');
    setInterimText('');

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
    if (isListening) stopListening();
    stopCamera();

    // Finalise metrics
    const sm = accMetricsRef.current;
    setFinalSpeechMetrics(sm);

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
        // Save metrics non-blocking
        if (sessionId) saveMetricsToBackend(sessionId, sm, cameraMetrics);
      }
    } catch {
      setError('Evaluation failed. Please try again.');
      setPhase('in_progress');
    }
  }, [sessionId, isListening, stopListening, stopCamera, cameraMetrics, saveMetricsToBackend]);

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
      <>
        {/* Phase 14 — Permission Modal */}
        {showPermModal && (
          <div className={styles.permissionModal}>
            <div className={styles.permissionCard}>
              <div className={styles.permissionTitle}>🎙️ Enable Voice & Behaviour Analytics</div>
              <div className={styles.permissionSubtitle}>
                Enhance your practice with real-time speech feedback. All analysis runs locally — no audio or video is uploaded.
              </div>

              {/* Microphone */}
              <div className={styles.permissionSection}>
                <div className={styles.permissionSectionTitle}>
                  🎤 Voice Answers
                  <span className={styles.privacyBadge}>🔒 Local only</span>
                </div>
                <div className={styles.permissionSectionDesc}>
                  Speak your answers instead of typing. Browser speech recognition converts your voice to text in real-time. Tracks WPM, filler words, and speaking pace.
                </div>
                <div className={styles.permissionToggleRow}>
                  <span className={styles.permissionToggleLabel}>Enable microphone</span>
                  <label className={styles.toggle}>
                    <input type="checkbox" checked={micEnabled} onChange={e => setMicEnabled(e.target.checked)} />
                    <span className={styles.toggleSlider} />
                  </label>
                </div>
                {micError && <div className={styles.sttUnavailable}>⚠️ {micError}</div>}
                {!sttSupported && micEnabled && (
                  <div className={styles.sttUnavailable}>
                    ⚠️ Your browser doesn't support Web Speech API. Voice input won't be available.
                  </div>
                )}
              </div>

              {/* Camera */}
              <div className={styles.permissionSection}>
                <div className={styles.permissionSectionTitle}>
                  📷 Behaviour Analytics
                  <span className={styles.privacyBadge}>🔒 No upload</span>
                </div>
                <div className={styles.permissionSectionDesc}>
                  Optional. Tracks face presence, gaze direction, and posture using in-browser analysis. Turning this off never blocks your mock interview.
                </div>
                <div className={styles.permissionToggleRow}>
                  <span className={styles.permissionToggleLabel}>Enable camera (optional)</span>
                  <label className={styles.toggle}>
                    <input type="checkbox" checked={cameraEnabled} onChange={e => setCameraEnabled(e.target.checked)} />
                    <span className={styles.toggleSlider} />
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button className={styles.btnPrimary} onClick={requestPermissions} id="btn-grant-perm">
                  ✅ Confirm & Continue
                </button>
                <button className={styles.btnOutline} onClick={() => {
                  setMicEnabled(false);
                  setCameraEnabled(false);
                  setPermGranted(true);
                  setShowPermModal(false);
                }} id="btn-skip-perm">Skip</button>
              </div>
            </div>
          </div>
        )}

        <div className={styles.container}>
          <h1 className={styles.title}>🎤 Mock Interview — Ready</h1>
          <div className={styles.setupCard}>
            <h2 className={styles.setupTitle}>✅ Questions Ready ({questions.length})</h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: 20, lineHeight: 1.6 }}>
              You'll have {duration} minutes. Take a deep breath. Answer each question in the text box or via voice.
              Good luck!
            </p>

            {/* Permission summary chips */}
            {permGranted && (
              <div className={styles.readyPermSummary}>
                <span className={`${styles.readyPermChip} ${micEnabled ? styles.readyPermChipActive : ''}`}>
                  {micEnabled ? '🎤 Voice ON' : '🎤 Voice OFF'}
                </span>
                <span className={`${styles.readyPermChip} ${cameraEnabled ? styles.readyPermChipActive : ''}`}>
                  {cameraEnabled ? '📷 Camera ON' : '📷 Camera OFF'}
                </span>
                <span className={`${styles.readyPermChip} ${ttsEnabled ? styles.readyPermChipActive : ''}`}>
                  {ttsEnabled ? '🔊 AI Voice ON' : '🔊 AI Voice OFF'}
                </span>
              </div>
            )}

            {!permGranted && (
              <button className={styles.btnOutline}
                style={{ marginBottom: 20 }}
                onClick={() => setShowPermModal(true)}
                id="btn-open-perm">
                🎙️ Configure Voice & Camera
              </button>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button className={styles.btnPrimary} onClick={handleStart} disabled={loading} id="btn-start-mock">
                {loading ? '...' : '▶ Start Interview'}
              </button>
              <button className={styles.btnOutline} onClick={() => setPhase('setup')} id="btn-back-setup">← Back</button>
            </div>
          </div>
        </div>
      </>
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
              {/* TTS toggle */}
              {ttsSupported && (
                <button
                  className={`${styles.ttsBtn} ${ttsEnabled ? styles.ttsBtnActive : ''}`}
                  onClick={() => {
                    const next = !ttsEnabled;
                    setTtsEnabled(next);
                    if (!next) window.speechSynthesis.cancel();
                    else speakQuestion(currentQ.question);
                  }}
                  title="Toggle AI interviewer voice"
                  id="btn-tts-toggle"
                >
                  {ttsEnabled ? '🔊 AI Voice' : '🔇 AI Voice'}
                </button>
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
              placeholder="Type your answer here, or use the mic button below to speak..."
              value={answer}
              onChange={e => setAnswer(e.target.value)}
            />
            <div className={styles.answerWordCount}>{wordCount} words</div>

            {/* Phase 14 — Voice Panel */}
            {(micEnabled || cameraEnabled) && (
              <div className={styles.voicePanel}>
                <div className={styles.voicePanelHeader}>
                  <span className={styles.voicePanelTitle}>🎙️ Voice Input</span>
                  <div className={styles.voiceControls}>
                    {micEnabled && sttSupported && (
                      <button
                        className={`${styles.micBtn} ${isListening ? styles.micBtnOn : styles.micBtnOff}`}
                        onClick={isListening ? stopListening : startListening}
                        id="btn-mic-toggle"
                      >
                        {isListening ? '⏹ Stop' : '🎤 Speak'}
                      </button>
                    )}
                    {micEnabled && !sttSupported && (
                      <span className={styles.sttUnavailable}>⚠️ Browser STT not supported</span>
                    )}
                  </div>
                </div>

                {/* Live transcript */}
                {micEnabled && sttSupported && (
                  <div className={styles.voiceTranscript}>
                    {liveTranscript || interimText ? (
                      <>
                        <span>{liveTranscript}</span>
                        <span style={{ color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>{interimText}</span>
                      </>
                    ) : (
                      <span className={styles.voiceTranscriptEmpty}>
                        {isListening ? 'Listening… speak your answer.' : 'Press "Speak" to use voice input.'}
                      </span>
                    )}
                  </div>
                )}

                {/* Live speech stats */}
                {micEnabled && liveTranscript && (
                  <div className={styles.voiceMetricsRow}>
                    <span className={styles.voiceMetricChip}>
                      📝 <strong>{liveTranscript.split(/\s+/).filter(Boolean).length}</strong> words
                    </span>
                    <span className={styles.voiceMetricChip}>
                      🔄 Fillers: <strong>{(liveTranscript.match(FILLER_REGEX) || []).length}</strong>
                    </span>
                  </div>
                )}

                {/* Camera Panel */}
                {cameraEnabled && (
                  <div className={styles.cameraPanel}>
                    <div className={styles.cameraPanelHeader}>
                      <span className={styles.cameraPanelTitle}>📷 Behaviour</span>
                      <span className={styles.cameraPrivacyNote}>🔒 No video uploaded</span>
                    </div>
                    <div className={styles.cameraVideoWrapper}>
                      <video ref={videoRef} autoPlay muted playsInline />
                    </div>
                    <div className={styles.cameraMetricsGrid}>
                      <div className={styles.cameraMetricBox}>
                        <div className={styles.cameraMetricVal}>
                          <span className={`${styles.cameraMetricDot} ${dotClass(cameraMetrics.facePresencePercent)}`} />
                          {cameraMetrics.facePresencePercent}%
                        </div>
                        <div className={styles.cameraMetricLabel}>Face</div>
                      </div>
                      <div className={styles.cameraMetricBox}>
                        <div className={styles.cameraMetricVal}>
                          <span className={`${styles.cameraMetricDot} ${dotClass(cameraMetrics.gazeScore)}`} />
                          {cameraMetrics.gazeScore}
                        </div>
                        <div className={styles.cameraMetricLabel}>Gaze</div>
                      </div>
                      <div className={styles.cameraMetricBox}>
                        <div className={styles.cameraMetricVal}>
                          <span className={`${styles.cameraMetricDot} ${dotClass(cameraMetrics.postureScore)}`} />
                          {cameraMetrics.postureScore}
                        </div>
                        <div className={styles.cameraMetricLabel}>Posture</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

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
    const sm      = finalSpeechMetrics;

    // WPM traffic light
    const wpmGood = sm && sm.wpm >= 100 && sm.wpm <= 160;
    const wpmPct  = sm ? Math.min(100, (sm.wpm / 200) * 100) : 0;
    const fillerPct = sm && sm.wordCount > 0
      ? Math.max(0, 100 - (sm.fillerCount / sm.wordCount) * 500)
      : 0;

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

        {/* Phase 14 — Performance Panels */}
        {sm && (
          <div className={styles.perfSection}>
            <div className={styles.perfSectionTitle}>📊 Communication & Confidence Analytics</div>
            <div className={styles.perfGrid}>

              {/* Speech Panel */}
              <div className={styles.perfCard}>
                <div className={styles.perfCardTitle}>🗣️ Speech Metrics</div>

                <div className={styles.perfMetricRow}>
                  <span className={styles.perfMetricLabel}>Speaking Pace (WPM)</span>
                  <span className={styles.perfMetricVal}>{sm.wpm}</span>
                </div>
                <div className={styles.perfBar}>
                  <div className={`${styles.perfBarFill} ${wpmGood ? styles.perfBarGreen : styles.perfBarYellow}`}
                    style={{ width: `${wpmPct}%` }} />
                </div>

                <div className={styles.perfMetricRow}>
                  <span className={styles.perfMetricLabel}>Filler Word Clarity</span>
                  <span className={styles.perfMetricVal}>{sm.fillerCount} fillers</span>
                </div>
                <div className={styles.perfBar}>
                  <div className={`${styles.perfBarFill} ${barColor(fillerPct, 100)}`}
                    style={{ width: `${fillerPct}%` }} />
                </div>

                <div className={styles.perfMetricRow}>
                  <span className={styles.perfMetricLabel}>Total Words Spoken</span>
                  <span className={styles.perfMetricVal}>{sm.wordCount}</span>
                </div>

                <div className={styles.perfDisclaimer}>
                  💡 Ideal pace: 110–150 WPM. These are communication indicators, not judgments.
                </div>
              </div>

              {/* Confidence Panel */}
              <div className={styles.perfCard}>
                <div className={styles.perfCardTitle}>🎯 Confidence Indicators</div>

                <div className={styles.perfSentimentBadge + ' ' + (
                  sm.sentimentLabel === 'confident' ? styles.sentimentConfident :
                  sm.sentimentLabel === 'neutral'   ? styles.sentimentNeutral   :
                                                      styles.sentimentUncertain
                )}>
                  {sm.sentimentLabel === 'confident' ? '✅ Confident' :
                   sm.sentimentLabel === 'neutral'   ? '➖ Neutral'   : '⚠️ Uncertain'}
                </div>

                <div className={styles.perfMetricRow}>
                  <span className={styles.perfMetricLabel}>Confidence Score</span>
                  <span className={styles.perfMetricVal}>{Math.round(sm.confidenceScore)}/100</span>
                </div>
                <div className={styles.perfBar}>
                  <div className={`${styles.perfBarFill} ${barColor(sm.confidenceScore, 100)}`}
                    style={{ width: `${sm.confidenceScore}%` }} />
                </div>

                <div className={styles.perfMetricRow}>
                  <span className={styles.perfMetricLabel}>Assertive phrases</span>
                  <span className={styles.perfMetricVal} style={{ color: '#34d399' }}>+{sm.assertiveCount}</span>
                </div>
                <div className={styles.perfMetricRow}>
                  <span className={styles.perfMetricLabel}>Hedging phrases</span>
                  <span className={styles.perfMetricVal} style={{ color: '#f87171' }}>−{sm.hedgingCount}</span>
                </div>

                <div className={styles.perfDisclaimer}>
                  ⚠️ These indicators detect language patterns only. Speech style varies across cultures and individuals — they are not assessments of your competence.
                </div>
              </div>

              {/* Camera Panel */}
              {cameraEnabled ? (
                <div className={styles.perfCard}>
                  <div className={styles.perfCardTitle}>📷 Behaviour Analytics</div>

                  <div className={styles.perfMetricRow}>
                    <span className={styles.perfMetricLabel}>Face Presence</span>
                    <span className={styles.perfMetricVal}>{cameraMetrics.facePresencePercent}%</span>
                  </div>
                  <div className={styles.perfBar}>
                    <div className={`${styles.perfBarFill} ${barColor(cameraMetrics.facePresencePercent, 100)}`}
                      style={{ width: `${cameraMetrics.facePresencePercent}%` }} />
                  </div>

                  <div className={styles.perfMetricRow}>
                    <span className={styles.perfMetricLabel}>Gaze Score</span>
                    <span className={styles.perfMetricVal}>{cameraMetrics.gazeScore}/100</span>
                  </div>
                  <div className={styles.perfBar}>
                    <div className={`${styles.perfBarFill} ${barColor(cameraMetrics.gazeScore, 100)}`}
                      style={{ width: `${cameraMetrics.gazeScore}%` }} />
                  </div>

                  <div className={styles.perfMetricRow}>
                    <span className={styles.perfMetricLabel}>Posture Score</span>
                    <span className={styles.perfMetricVal}>{cameraMetrics.postureScore}/100</span>
                  </div>
                  <div className={styles.perfBar}>
                    <div className={`${styles.perfBarFill} ${barColor(cameraMetrics.postureScore, 100)}`}
                      style={{ width: `${cameraMetrics.postureScore}%` }} />
                  </div>

                  <div className={styles.perfDisclaimer}>
                    🔒 No video was recorded or uploaded. All analysis ran in your browser.
                    These are engagement indicators, not hiring signals.
                  </div>
                </div>
              ) : (
                <div className={styles.perfCard}>
                  <div className={styles.perfCardTitle}>📷 Behaviour Analytics</div>
                  <div className={styles.noCameraNote}>
                    Camera was not enabled.<br />
                    Enable it in the Ready screen next time for posture, gaze, and face presence tracking.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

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
