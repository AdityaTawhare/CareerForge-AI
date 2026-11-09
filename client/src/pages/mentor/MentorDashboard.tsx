import { useEffect, useState } from 'react';
import styles from '../coach/Phase17.module.css';

interface MentorNote {
  note: string;
  addedAt: string;
}

interface Student {
  _id: string;
  name: string;
  email: string;
  targetCompany: string;
  journeyState: string;
  readinessScore: number | null;
  readinessDecision: string | null;
  lastActivity: string;
  riskFlags: string[];
  mentorNotes: MentorNote[];
}

interface StudentJourney {
  student: { _id: string; name: string; email: string };
  journey: Record<string, unknown> | null;
  gap: Record<string, unknown> | null;
  readiness: { overallScore: number; decision: string; reasons: string[] } | null;
  recentMocks: { type: string; overallScore: number; createdAt: string }[];
  mentorNotes: MentorNote[];
}

export default function MentorDashboard() {
  const [students, setStudents]       = useState<Student[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [selected, setSelected]       = useState<Student | null>(null);
  const [journey, setJourney]         = useState<StudentJourney | null>(null);
  const [journeyLoading, setJourneyLoading] = useState(false);
  const [noteText, setNoteText]       = useState('');
  const [savingNote, setSavingNote]   = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/mentor/students', { credentials: 'include' });
        const d   = await res.json();
        if (!res.ok) throw new Error(d.message || 'Failed to load students');
        setStudents(d.data ?? []);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally { setLoading(false); }
    })();
  }, []);

  const openStudent = async (s: Student) => {
    setSelected(s);
    setJourney(null);
    setNoteText('');
    setJourneyLoading(true);
    try {
      const res = await fetch(`/api/mentor/students/${s._id}/journey`, { credentials: 'include' });
      const d   = await res.json();
      if (!res.ok) throw new Error(d.message || 'Failed');
      setJourney(d.data);
    } catch (_e) { /* non-critical */ }
    finally { setJourneyLoading(false); }
  };

  const submitNote = async () => {
    if (!noteText.trim() || !selected) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/mentor/students/${selected._id}/feedback`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: noteText.trim() }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Failed');
      setJourney(prev => prev ? { ...prev, mentorNotes: d.data } : prev);
      setNoteText('');
    } catch (_e) { /* handle silently */ }
    finally { setSavingNote(false); }
  };

  const getReadinessBadgeClass = (decision: string | null) => {
    if (decision === 'READY') return styles.badgeReady;
    if (decision === 'NOT_READY') return styles.badgeNotReady;
    return styles.badgeNeutral;
  };

  if (loading) return (
    <div className={styles.page} style={{ textAlign: 'center', paddingTop: '4rem' }}>
      <div className={styles.spinner} />
    </div>
  );

  // ── Detail View ───────────────────────────────────────────────────────────
  if (selected) {
    return (
      <div className={styles.page}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <button className={`${styles.btn} ${styles.btnOutline}`} onClick={() => setSelected(null)}>
            ← Back
          </button>
          <h2 style={{ margin: 0 }}>{selected.name}</h2>
          <span style={{ fontSize: '0.82rem', color: '#718096' }}>{selected.email}</span>
        </div>

        {selected.riskFlags.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            {selected.riskFlags.map((f, i) => (
              <span key={i} className={styles.riskFlag}>⚠️ {f}</span>
            ))}
          </div>
        )}

        {journeyLoading && <div className={styles.spinner} />}

        {journey && (
          <>
            {/* Readiness */}
            {journey.readiness && (
              <div className={styles.section}>
                <h3>Readiness Score</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 700 }}>
                    {journey.readiness.overallScore}/100
                  </span>
                  <span className={`${styles.readinessBadge} ${getReadinessBadgeClass(journey.readiness.decision)}`}>
                    {journey.readiness.decision === 'READY' ? '✅ READY' : '❌ NOT READY'}
                  </span>
                </div>
                {journey.readiness.reasons?.length > 0 && (
                  <ul style={{ marginTop: '0.75rem', paddingLeft: '1.25rem', color: '#a0aec0', fontSize: '0.88rem' }}>
                    {journey.readiness.reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                )}
              </div>
            )}

            {/* Recent Mocks */}
            {journey.recentMocks?.length > 0 && (
              <div className={styles.section}>
                <h3>Recent Mock Sessions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {journey.recentMocks.map((m, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#a0aec0', padding: '0.4rem 0', borderBottom: '1px solid #2d3748' }}>
                      <span>{m.type || 'Mock'}</span>
                      <span style={{ fontWeight: 600, color: '#e2e8f0' }}>Score: {m.overallScore ?? 'Pending'}</span>
                      <span>{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mentor Notes */}
            <div className={styles.section}>
              <h3>Mentor Feedback</h3>
              {journey.mentorNotes?.map((n, i) => (
                <div key={i} style={{ padding: '0.6rem 0.75rem', background: '#2d3748', borderRadius: '0.5rem', marginBottom: '0.5rem', fontSize: '0.88rem' }}>
                  <div>{n.note}</div>
                  <div style={{ fontSize: '0.75rem', color: '#718096', marginTop: '0.25rem' }}>
                    {new Date(n.addedAt).toLocaleString()}
                  </div>
                </div>
              ))}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                <textarea
                  style={{ flex: 1, background: '#2d3748', border: '1px solid #4a5568', borderRadius: '0.5rem', color: '#e2e8f0', padding: '0.5rem 0.75rem', fontSize: '0.88rem', resize: 'vertical', minHeight: '70px' }}
                  placeholder="Add feedback or guidance note..."
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                />
                <button
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  style={{ alignSelf: 'flex-end' }}
                  onClick={submitNote}
                  disabled={savingNote || !noteText.trim()}
                >
                  {savingNote ? <span className={styles.spinner} /> : 'Add'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // ── List View ─────────────────────────────────────────────────────────────
  return (
    <div className={styles.page}>
      <h1 style={{ marginBottom: '0.5rem' }}>Mentor Dashboard</h1>
      <p style={{ color: '#718096', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
        {students.length} assigned student{students.length !== 1 ? 's' : ''}
      </p>

      {error && <p className={styles.error}>{error}</p>}

      {students.length === 0 && !error && (
        <div className={styles.emptyState}>No students assigned to you yet.</div>
      )}

      <div className={styles.studentGrid}>
        {students.map(s => (
          <div key={s._id} className={styles.studentCard} onClick={() => openStudent(s)}>
            <div className={styles.studentName}>{s.name}</div>
            <div className={styles.studentMeta}>
              {s.targetCompany !== 'N/A' ? `🎯 ${s.targetCompany}` : '🎯 Target: TBD'} · {s.journeyState}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {s.readinessScore !== null ? (
                <span className={`${styles.readinessBadge} ${getReadinessBadgeClass(s.readinessDecision)}`}>
                  {s.readinessScore}/100
                </span>
              ) : (
                <span className={`${styles.readinessBadge} ${styles.badgeNeutral}`}>Not assessed</span>
              )}
              {s.riskFlags.map((f, i) => (
                <span key={i} className={styles.riskFlag}>⚠️ {f}</span>
              ))}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#718096', marginTop: '0.5rem' }}>
              Last active: {new Date(s.lastActivity).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
