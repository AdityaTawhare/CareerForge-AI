import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Readiness.module.css';
import { ROUTES } from '@/lib/constants';

// ── Types ────────────────────────────────────────────────────────────────────

interface RevisionSheet {
  [roundType: string]: string[];
}

interface TopQuestions {
  [roundType: string]: string[];
}

interface ChecklistItem {
  id: string;
  label: string;
}

interface ChecklistGroup {
  category: string;
  items: ChecklistItem[];
}

interface TimelineEvent {
  time: string;
  task: string;
}

interface FinalPrepData {
  revisionSheet: RevisionSheet;
  topQuestions: TopQuestions;
  dayBefore: ChecklistGroup[];
  timeline: TimelineEvent[];
}

// ── Component ────────────────────────────────────────────────────────────────

export default function InterviewPlan() {
  const [data, setData] = useState<FinalPrepData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cover letter state
  const [clCompany, setClCompany]   = useState('');
  const [clRole, setClRole]         = useState('');
  const [clJd, setClJd]             = useState('');
  const [clContent, setClContent]   = useState('');
  const [clLoading, setClLoading]   = useState(false);
  const [clError, setClError]       = useState('');
  const [clGenerated, setClGenerated] = useState(false);

  // Tabs
  const [activeTab, setActiveTab]   = useState('');
  // Accordion
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  // Checklist checked items
  const [checked, setChecked]       = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/readiness/final-prep', { credentials: 'include' });
        const d = await res.json();
        if (!res.ok) throw new Error(d.message || 'Failed to load');
        setData(d.data);
        // Set default tab to first round type
        const tabs = Object.keys(d.data?.revisionSheet ?? {});
        if (tabs.length) setActiveTab(tabs[0]);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load final prep data');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggleCheck = (id: string) =>
    setChecked(prev => ({ ...prev, [id]: !prev[id] }));

  const generateCoverLetter = async () => {
    if (!clCompany || !clRole) {
      setClError('Company and Role are required');
      return;
    }
    setClLoading(true);
    setClError('');
    try {
      const res = await fetch('/api/readiness/cover-letter', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company: clCompany, role: clRole, jdSummary: clJd }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Generation failed');
      setClContent(d.data?.coverLetter ?? '');
      setClGenerated(true);
    } catch (e: unknown) {
      setClError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setClLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (clContent) navigator.clipboard.writeText(clContent);
  };

  if (loading) {
    return (
      <div className={styles.page} style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <div className={styles.spinner} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>{error}</p>
        <p style={{ color: '#718096', fontSize: '0.88rem' }}>
          Complete the readiness assessment first from the{' '}
          <Link to={ROUTES.FINAL_READINESS} style={{ color: '#667eea' }}>Readiness page</Link>.
        </p>
      </div>
    );
  }

  const revisionTabs = Object.keys(data?.revisionSheet ?? {});
  const questionTabs = Object.keys(data?.topQuestions ?? {});

  return (
    <div className={styles.page}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1>Final Prep Plan</h1>
        <Link
          to={ROUTES.JOB_TRACKER}
          className={`${styles.btn} ${styles.btnOutline}`}
          style={{ textDecoration: 'none', marginLeft: 'auto' }}
        >
          📌 Job Tracker
        </Link>
      </div>

      {/* ── Revision Sheet ── */}
      <div className={styles.section}>
        <h3>📚 Revision Sheet</h3>
        {revisionTabs.length > 0 && (
          <>
            <div className={styles.tabRow}>
              {revisionTabs.map(tab => (
                <button
                  key={tab}
                  className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
            <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {(data?.revisionSheet[activeTab] ?? []).map((topic, i) => (
                <li key={i} style={{ fontSize: '0.9rem', color: '#a0aec0' }}>{topic}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* ── Top Questions ── */}
      <div className={styles.section}>
        <h3>❓ Top Interview Questions</h3>
        <div className={styles.questionsAccordion}>
          {questionTabs.map(tab => (
            <div className={styles.accordionItem} key={tab}>
              <button
                className={styles.accordionHeader}
                onClick={() => setOpenAccordion(openAccordion === tab ? null : tab)}
              >
                <span>{tab}</span>
                <span>{openAccordion === tab ? '▲' : '▼'}</span>
              </button>
              {openAccordion === tab && (
                <div className={styles.accordionBody}>
                  <ol>
                    {(data?.topQuestions[tab] ?? []).map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Day-Before Checklist ── */}
      {data?.dayBefore && data.dayBefore.length > 0 && (
        <div className={styles.section}>
          <h3>✅ Day-Before Checklist</h3>
          <div className={styles.checklistGrid}>
            {data.dayBefore.map(group => (
              <div className={styles.checklistCategory} key={group.category}>
                <h4>{group.category}</h4>
                {group.items.map(item => (
                  <label key={item.id} className={styles.checklistItem}>
                    <input
                      type="checkbox"
                      checked={!!checked[item.id]}
                      onChange={() => toggleCheck(item.id)}
                    />
                    <span style={{ textDecoration: checked[item.id] ? 'line-through' : 'none', color: checked[item.id] ? '#718096' : undefined }}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Interview Timeline ── */}
      {data?.timeline && data.timeline.length > 0 && (
        <div className={styles.section}>
          <h3>⏰ Interview Day Timeline</h3>
          <div className={styles.timeline}>
            {data.timeline.map((step, i) => (
              <div className={styles.timelineStep} key={i}>
                <div className={styles.timelineTime}>{step.time}</div>
                <div className={styles.timelineDot} />
                <div className={styles.timelineContent}>{step.task}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Cover Letter Generator ── */}
      <div className={styles.section}>
        <h3>✉️ Cover Letter Generator</h3>
        <div className={styles.clForm}>
          <div className={styles.clInputRow}>
            <div>
              <label className={styles.formLabel}>Company *</label>
              <input
                className={styles.clInput}
                placeholder="e.g. Google"
                value={clCompany}
                onChange={e => setClCompany(e.target.value)}
              />
            </div>
            <div>
              <label className={styles.formLabel}>Role *</label>
              <input
                className={styles.clInput}
                placeholder="e.g. Software Engineer"
                value={clRole}
                onChange={e => setClRole(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={styles.formLabel}>JD Summary (optional)</label>
            <textarea
              className={styles.clTextarea}
              rows={3}
              placeholder="Paste key JD highlights..."
              value={clJd}
              onChange={e => setClJd(e.target.value)}
              style={{ minHeight: '80px' }}
            />
          </div>
          {clError && <p className={styles.error} style={{ margin: 0 }}>{clError}</p>}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={generateCoverLetter}
              disabled={clLoading}
            >
              {clLoading ? <span className={styles.spinner} /> : '✨ Generate'}
            </button>
            {clGenerated && (
              <span className={styles.clDisclaimer}>🤖 AI-generated draft</span>
            )}
          </div>

          {clContent && (
            <>
              <div>
                <label className={styles.formLabel}>Cover Letter (editable)</label>
                <textarea
                  className={styles.clTextarea}
                  value={clContent}
                  onChange={e => setClContent(e.target.value)}
                  rows={12}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button className={`${styles.btn} ${styles.btnOutline}`} onClick={copyToClipboard}>
                  📋 Copy
                </button>
                <span style={{ fontSize: '0.78rem', color: '#718096', alignSelf: 'center' }}>
                  Review and personalise before sending.
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
