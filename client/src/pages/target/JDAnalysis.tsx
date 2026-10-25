import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import styles from './JDAnalysis.module.css';

interface ParsedJD {
  role: string;
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  tools: string[];
  experienceRange: string;
  responsibilities: string[];
  keywords: string[];
  educationReq: string;
  otherReq: string[];
}

export default function JDAnalysis() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const companyId   = params.get('companyId') || '';
  const companyName = params.get('companyName') || 'Unknown Company';
  const role        = params.get('role') || '';

  const [jdText, setJdText]     = useState('');
  const [parsing, setParsing]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [parsed, setParsed]     = useState<ParsedJD | null>(null);
  const [error, setError]       = useState('');
  const [activeTab, setActiveTab] = useState<'paste' | 'url'>('paste');
  const [urlInput, setUrlInput] = useState('');


  const handleParse = async () => {
    const text = jdText.trim();
    if (!text || text.length < 50) {
      setError('Please paste the full job description (minimum 50 characters).');
      return;
    }
    setParsing(true);
    setError('');
    setParsed(null);

    try {
      const res = await fetch('/api/jd/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ rawText: text }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Parsing failed');
      setParsed(json.data.parsed);
    } catch (err: any) {
      setError(err.message || 'JD parsing failed. Please try again.');
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async () => {
    if (!parsed || !companyId) return;
    setSaving(true);
    try {
      const resolvedCompanyId = companyId === '__new__' ? null : companyId;

      if (!resolvedCompanyId) {
        // Unknown company — skip save, go to company DNA
        navigate(`/app/target/company?name=${encodeURIComponent(companyName)}&role=${encodeURIComponent(parsed.role || role)}&isDraft=true`);
        return;
      }

      const res = await fetch('/api/jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          companyId: resolvedCompanyId,
          role: parsed.role || role,
          rawText: jdText,
          parsed,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      const jdId = json.data.jd._id;

      navigate(`/app/target/company?companyId=${companyId}&jdId=${jdId}&role=${encodeURIComponent(parsed.role || role)}`);
    } catch (err: any) {
      setError(err.message || 'Failed to save JD. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>📋 JD Intelligence</h1>
          <p className={styles.subtitle}>
            Paste the job description for <strong>{role}</strong> at <strong>{companyName}</strong>. 
            Our AI will extract must-have skills, responsibilities, and keywords.
          </p>
        </div>
        <button className={styles.btnBack} onClick={() => navigate('/app/target')} id="btn-back-target">
          ← Change Target
        </button>
      </div>

      {/* Tab Switcher */}
      <div className={styles.tabRow}>
        <button
          className={`${styles.tabBtn} ${activeTab === 'paste' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('paste')}
        >
          📋 Paste JD Text
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'url' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('url')}
        >
          🔗 From URL (Beta)
        </button>
      </div>

      {/* Input area */}
      <div className={styles.card}>
        {activeTab === 'paste' ? (
          <>
            <label className={styles.label}>Paste Full Job Description</label>
            <textarea
              className={styles.textarea}
              rows={12}
              placeholder={`Paste the complete job description here...\n\nExample:\nWe are looking for a Software Development Engineer with 2+ years experience in React, Node.js, and AWS. Must have:\n- Strong DSA skills\n- Experience with REST APIs\n- Familiarity with Git/CI-CD`}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              id="textarea-jd-input"
            />
            <div className={styles.charCount}>{jdText.length} characters</div>
          </>
        ) : (
          <>
            <label className={styles.label}>Job Posting URL</label>
            <input
              type="url"
              className={styles.urlInput}
              placeholder="https://careers.company.com/job/12345"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              id="input-jd-url"
            />
            <p className={styles.betaNote}>
              ⚠ URL fetching is in beta. If it fails, please copy-paste the JD text manually.
            </p>
          </>
        )}

        {error && <div className={styles.errorMsg}>{error}</div>}

        <div className={styles.btnRow}>
          <button
            className={styles.btnPrimary}
            onClick={handleParse}
            disabled={parsing || jdText.trim().length < 50}
            id="btn-parse-jd"
          >
            {parsing ? (
              <><div className={styles.spinner} /> Analyzing JD...</>
            ) : (
              '🤖 Analyze with AI'
            )}
          </button>
        </div>
      </div>

      {/* Parsed Results */}
      {parsed && (
        <div className={styles.resultsContainer}>
          <div className={styles.resultsHeader}>
            <h2 className={styles.resultsTitle}>✅ JD Parsed Successfully</h2>
            <span className={styles.roleParsed}>Role: {parsed.role}</span>
          </div>

          <div className={styles.resultsGrid}>
            {/* Must Have Skills */}
            <div className={styles.resultCard}>
              <h3 className={styles.resultCardTitle}>🔴 Must-Have Skills</h3>
              <div className={styles.tagList}>
                {parsed.mustHaveSkills.map((s, i) => (
                  <span key={i} className={`${styles.tag} ${styles.tagMust}`}>{s}</span>
                ))}
                {parsed.mustHaveSkills.length === 0 && <span className={styles.emptyTag}>None detected</span>}
              </div>
            </div>

            {/* Nice to Have */}
            <div className={styles.resultCard}>
              <h3 className={styles.resultCardTitle}>🟡 Nice-to-Have Skills</h3>
              <div className={styles.tagList}>
                {parsed.niceToHaveSkills.map((s, i) => (
                  <span key={i} className={`${styles.tag} ${styles.tagNice}`}>{s}</span>
                ))}
                {parsed.niceToHaveSkills.length === 0 && <span className={styles.emptyTag}>None detected</span>}
              </div>
            </div>

            {/* Tools & Platforms */}
            <div className={styles.resultCard}>
              <h3 className={styles.resultCardTitle}>🛠 Tools & Platforms</h3>
              <div className={styles.tagList}>
                {parsed.tools.map((t, i) => (
                  <span key={i} className={`${styles.tag} ${styles.tagTool}`}>{t}</span>
                ))}
                {parsed.tools.length === 0 && <span className={styles.emptyTag}>None detected</span>}
              </div>
            </div>

            {/* Quick Stats */}
            <div className={styles.resultCard}>
              <h3 className={styles.resultCardTitle}>📊 Quick Info</h3>
              <div className={styles.statList}>
                <div className={styles.statRow}>
                  <span>Experience</span>
                  <strong>{parsed.experienceRange || 'Not specified'}</strong>
                </div>
                <div className={styles.statRow}>
                  <span>Education</span>
                  <strong>{parsed.educationReq || 'Not specified'}</strong>
                </div>
                <div className={styles.statRow}>
                  <span>ATS Keywords</span>
                  <strong>{parsed.keywords.length}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Responsibilities */}
          {parsed.responsibilities.length > 0 && (
            <div className={styles.fullWidthCard}>
              <h3 className={styles.resultCardTitle}>📝 Key Responsibilities</h3>
              <ul className={styles.bulletList}>
                {parsed.responsibilities.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Keywords */}
          {parsed.keywords.length > 0 && (
            <div className={styles.fullWidthCard}>
              <h3 className={styles.resultCardTitle}>🔑 ATS Keywords</h3>
              <div className={styles.tagList}>
                {parsed.keywords.map((k, i) => (
                  <span key={i} className={`${styles.tag} ${styles.tagKeyword}`}>{k}</span>
                ))}
              </div>
            </div>
          )}

          <div className={styles.actionRow}>
            <button className={styles.btnOutline} onClick={() => setParsed(null)} id="btn-reparse">
              ↩ Re-parse
            </button>
            <button
              className={styles.btnPrimary}
              onClick={handleSave}
              disabled={saving}
              id="btn-save-jd"
            >
              {saving ? <><div className={styles.spinner} /> Saving...</> : 'Continue to Company DNA →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
