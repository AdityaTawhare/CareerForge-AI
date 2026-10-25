import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import styles from './ParsedResumeEditor.module.css';

// ── Types ──────────────────────────────────────────────────────────────────────

type Confidence = 'high' | 'medium' | 'low';

interface ParsedContact {
  name: string; email: string; phone: string;
  location: string; linkedin: string; github: string; portfolio: string;
}
interface Education   { institution: string; degree: string; field: string; year: number | null; cgpa: number | null; }
interface Skill       { name: string; category: string; level: string; }
interface Experience  { title: string; company: string; startDate: string; endDate: string; isCurrent: boolean; description: string; tech: string[]; }
interface Project     { name: string; description: string; tech: string[]; url: string; github: string; }
interface Cert        { name: string; issuer: string; date: string; url: string; }

interface ParsedData {
  contact: ParsedContact;
  summary: string;
  education: Education[];
  skills: Skill[];
  experience: Experience[];
  projects: Project[];
  certifications: Cert[];
  achievements: string[];
  links: { label: string; url: string }[];
}

interface PerField { [key: string]: Confidence; }

// ── Helpers ────────────────────────────────────────────────────────────────────

const API = import.meta.env.VITE_API_URL || '/api';

const apiFetch = async (path: string, opts?: RequestInit) => {
  const res = await fetch(`${API}${path}`, { credentials: 'include', ...opts });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
};

const confidenceBadge = (c: Confidence) => {
  const map: Record<Confidence, { label: string; cls: string }> = {
    high:   { label: 'High',   cls: styles.confHigh   },
    medium: { label: 'Medium', cls: styles.confMedium },
    low:    { label: 'Low',    cls: styles.confLow    },
  };
  return map[c] || map.low;
};

// ── Section wrapper ────────────────────────────────────────────────────────────

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}><span>{icon}</span>{title}</h2>
      {children}
    </div>
  );
}

// ── Field wrapper — shows confidence badge ─────────────────────────────────────

function Field({
  label, confidence, children,
}: { label: string; confidence?: Confidence; children: React.ReactNode }) {
  const badge = confidence ? confidenceBadge(confidence) : null;
  return (
    <div className={`${styles.field} ${confidence === 'low' ? styles.fieldLow : ''}`}>
      <div className={styles.fieldHeader}>
        <label className={styles.fieldLabel}>{label}</label>
        {badge && (
          <span className={`${styles.confBadge} ${badge.cls}`}>{badge.label} confidence</span>
        )}
      </div>
      {children}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function ParsedResumeEditor() {
  const [searchParams] = useSearchParams();
  const navigate       = useNavigate();
  const resumeId       = searchParams.get('id');

  const [parsed,    setParsed]    = useState<ParsedData | null>(null);
  const [perField,  setPerField]  = useState<PerField>({});
  const [overall,   setOverall]   = useState<number>(0);
  const [label,     setLabel]     = useState('');
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [error,     setError]     = useState('');

  // Fetch resume
  useEffect(() => {
    if (!resumeId) { setError('No resume ID provided.'); setLoading(false); return; }
    apiFetch(`/resumes/${resumeId}`)
      .then(json => {
        const r = json.data.resume;
        setParsed(r.parsedData);
        setPerField(r.parseConfidence?.perField || {});
        setOverall(r.parseConfidence?.overall   || 0);
        setLabel(r.label || 'My Resume');
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [resumeId]);

  // Generic field updater
  const update = useCallback((path: string[], value: unknown) => {
    setParsed(prev => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      let obj: Record<string, unknown> = next as unknown as Record<string, unknown>;
      for (let i = 0; i < path.length - 1; i++) obj = obj[path[i]] as Record<string, unknown>;
      obj[path[path.length - 1]] = value;
      return next;
    });
  }, []);

  // Save corrections
  const save = async () => {
    if (!resumeId || !parsed) return;
    setSaving(true);
    try {
      await apiFetch(`/resumes/${resumeId}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ parsedData: parsed, label }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  // ── Loading / error states ─────────────────────────────────────────────────

  if (loading) return (
    <div className={styles.centered}>
      <div className={styles.spinner} />
      <p>Loading resume…</p>
    </div>
  );

  if (error || !parsed) return (
    <div className={styles.centered}>
      <span className={styles.errorIcon}>⚠️</span>
      <p>{error || 'Resume not found.'}</p>
      <button className={styles.btnBack} onClick={() => navigate('/app/resume')}>← Back to Resume Hub</button>
    </div>
  );

  const lowFields = Object.values(perField).filter(v => v === 'low').length;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <button className={styles.btnBack} onClick={() => navigate('/app/resume')}>← Resume Hub</button>
        <div className={styles.headerCenter}>
          <input
            className={styles.labelInput}
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="Resume label"
            id="resume-label-input"
          />
          <div className={styles.scoreBar}>
            <span className={styles.scoreLabel}>Parse confidence:</span>
            <div className={styles.scoreTrack}>
              <div
                className={styles.scoreFill}
                style={{
                  width: `${overall}%`,
                  background: overall >= 70 ? 'var(--color-success)' : overall >= 40 ? 'var(--color-warning)' : 'var(--color-error)',
                }}
              />
            </div>
            <strong>{overall}%</strong>
          </div>
          {lowFields > 0 && (
            <p className={styles.lowAlert}>
              ⚠️ <strong>{lowFields}</strong> field{lowFields > 1 ? 's' : ''} have <span style={{ color: 'var(--color-warning)' }}>low confidence</span> — review the amber fields below.
            </p>
          )}
        </div>
        <button
          className={`${styles.btnSave} ${saved ? styles.btnSaved : ''}`}
          onClick={save}
          disabled={saving}
          id="save-resume-btn"
        >
          {saving ? '⏳ Saving…' : saved ? '✅ Saved!' : '💾 Save Corrections'}
        </button>
      </div>

      <div className={styles.editor}>
        {/* Contact */}
        <Section title="Contact Information" icon="👤">
          <div className={styles.grid2}>
            {(Object.keys(parsed.contact) as (keyof ParsedContact)[]).map(key => (
              <Field key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} confidence={perField[key] as Confidence}>
                <input
                  className={`${styles.input} ${perField[key] === 'low' ? styles.inputLow : ''}`}
                  value={parsed.contact[key]}
                  onChange={e => update(['contact', key], e.target.value)}
                  placeholder={key}
                  id={`contact-${key}`}
                />
              </Field>
            ))}
          </div>
        </Section>

        {/* Summary */}
        <Section title="Summary / Objective" icon="📝">
          <Field label="Summary" confidence={perField.summary as Confidence}>
            <textarea
              className={`${styles.textarea} ${perField.summary === 'low' ? styles.inputLow : ''}`}
              value={parsed.summary}
              onChange={e => update(['summary'], e.target.value)}
              rows={4}
              placeholder="Write or paste your summary here…"
              id="summary-textarea"
            />
          </Field>
        </Section>

        {/* Education */}
        <Section title="Education" icon="🎓">
          {parsed.education.length === 0 && (
            <p className={styles.empty}>No education extracted. Add it manually.</p>
          )}
          {parsed.education.map((edu, i) => (
            <div key={i} className={`${styles.entryCard} ${perField.education === 'low' ? styles.entryCardLow : ''}`}>
              <div className={styles.entryHeader}>
                <span className={styles.entryNum}>#{i + 1}</span>
                {perField.education === 'low' && <span className={`${styles.confBadge} ${styles.confLow}`}>Low confidence</span>}
                <button className={styles.btnRemove} onClick={() => {
                  setParsed(prev => prev ? { ...prev, education: prev.education.filter((_, j) => j !== i) } : prev);
                }}>✕</button>
              </div>
              <div className={styles.grid2}>
                <Field label="Institution"><input className={styles.input} value={edu.institution} onChange={e => update(['education', String(i), 'institution'], e.target.value)} id={`edu-institution-${i}`} /></Field>
                <Field label="Degree"><input className={styles.input} value={edu.degree} onChange={e => update(['education', String(i), 'degree'], e.target.value)} id={`edu-degree-${i}`} /></Field>
                <Field label="Field / Branch"><input className={styles.input} value={edu.field} onChange={e => update(['education', String(i), 'field'], e.target.value)} id={`edu-field-${i}`} /></Field>
                <Field label="Year"><input className={styles.input} type="number" value={edu.year ?? ''} onChange={e => update(['education', String(i), 'year'], Number(e.target.value))} id={`edu-year-${i}`} /></Field>
                <Field label="CGPA / %"><input className={styles.input} type="number" step="0.01" value={edu.cgpa ?? ''} onChange={e => update(['education', String(i), 'cgpa'], Number(e.target.value))} id={`edu-cgpa-${i}`} /></Field>
              </div>
            </div>
          ))}
          <button className={styles.btnAdd} onClick={() => setParsed(prev => prev ? {
            ...prev, education: [...prev.education, { institution: '', degree: '', field: '', year: null, cgpa: null }]
          } : prev)} id="add-education-btn">+ Add Education</button>
        </Section>

        {/* Skills */}
        <Section title="Skills" icon="🛠️">
          <div className={styles.skillsGrid}>
            {parsed.skills.map((skill, i) => (
              <div key={i} className={`${styles.skillChip} ${perField.skills === 'low' ? styles.skillChipLow : ''}`}>
                <input
                  className={styles.skillInput}
                  value={skill.name}
                  onChange={e => update(['skills', String(i), 'name'], e.target.value)}
                  id={`skill-name-${i}`}
                />
                <button className={styles.skillRemove} onClick={() => {
                  setParsed(prev => prev ? { ...prev, skills: prev.skills.filter((_, j) => j !== i) } : prev);
                }}>✕</button>
              </div>
            ))}
            <button className={styles.skillAddBtn} onClick={() => setParsed(prev => prev ? {
              ...prev, skills: [...prev.skills, { name: '', category: 'general', level: '' }]
            } : prev)} id="add-skill-btn">+ Add Skill</button>
          </div>
        </Section>

        {/* Experience */}
        <Section title="Work Experience" icon="💼">
          {parsed.experience.length === 0 && (
            <p className={styles.empty}>No experience extracted. Add it manually.</p>
          )}
          {parsed.experience.map((exp, i) => (
            <div key={i} className={`${styles.entryCard} ${perField.experience === 'low' ? styles.entryCardLow : ''}`}>
              <div className={styles.entryHeader}>
                <span className={styles.entryNum}>#{i + 1}</span>
                {perField.experience === 'low' && <span className={`${styles.confBadge} ${styles.confLow}`}>Low confidence</span>}
                <button className={styles.btnRemove} onClick={() => {
                  setParsed(prev => prev ? { ...prev, experience: prev.experience.filter((_, j) => j !== i) } : prev);
                }}>✕</button>
              </div>
              <div className={styles.grid2}>
                <Field label="Job Title"><input className={styles.input} value={exp.title} onChange={e => update(['experience', String(i), 'title'], e.target.value)} id={`exp-title-${i}`} /></Field>
                <Field label="Company"><input className={styles.input} value={exp.company} onChange={e => update(['experience', String(i), 'company'], e.target.value)} id={`exp-company-${i}`} /></Field>
                <Field label="Start Date"><input className={styles.input} value={exp.startDate} onChange={e => update(['experience', String(i), 'startDate'], e.target.value)} id={`exp-start-${i}`} /></Field>
                <Field label="End Date"><input className={styles.input} value={exp.endDate} onChange={e => update(['experience', String(i), 'endDate'], e.target.value)} id={`exp-end-${i}`} /></Field>
              </div>
              <Field label="Description">
                <textarea className={styles.textarea} rows={3} value={exp.description} onChange={e => update(['experience', String(i), 'description'], e.target.value)} id={`exp-desc-${i}`} />
              </Field>
            </div>
          ))}
          <button className={styles.btnAdd} onClick={() => setParsed(prev => prev ? {
            ...prev, experience: [...prev.experience, { title: '', company: '', startDate: '', endDate: '', isCurrent: false, description: '', tech: [] }]
          } : prev)} id="add-experience-btn">+ Add Experience</button>
        </Section>

        {/* Projects */}
        <Section title="Projects" icon="🚀">
          {parsed.projects.length === 0 && (
            <p className={styles.empty}>No projects extracted. Add them manually.</p>
          )}
          {parsed.projects.map((proj, i) => (
            <div key={i} className={`${styles.entryCard} ${perField.projects === 'low' ? styles.entryCardLow : ''}`}>
              <div className={styles.entryHeader}>
                <span className={styles.entryNum}>#{i + 1}</span>
                <button className={styles.btnRemove} onClick={() => {
                  setParsed(prev => prev ? { ...prev, projects: prev.projects.filter((_, j) => j !== i) } : prev);
                }}>✕</button>
              </div>
              <div className={styles.grid2}>
                <Field label="Project Name"><input className={styles.input} value={proj.name} onChange={e => update(['projects', String(i), 'name'], e.target.value)} id={`proj-name-${i}`} /></Field>
                <Field label="GitHub URL"><input className={styles.input} value={proj.github} onChange={e => update(['projects', String(i), 'github'], e.target.value)} id={`proj-github-${i}`} /></Field>
              </div>
              <Field label="Description">
                <textarea className={styles.textarea} rows={3} value={proj.description} onChange={e => update(['projects', String(i), 'description'], e.target.value)} id={`proj-desc-${i}`} />
              </Field>
              <Field label="Technologies (comma separated)">
                <input className={styles.input} value={proj.tech.join(', ')} onChange={e => update(['projects', String(i), 'tech'], e.target.value.split(',').map(t => t.trim()).filter(Boolean))} id={`proj-tech-${i}`} />
              </Field>
            </div>
          ))}
          <button className={styles.btnAdd} onClick={() => setParsed(prev => prev ? {
            ...prev, projects: [...prev.projects, { name: '', description: '', tech: [], url: '', github: '' }]
          } : prev)} id="add-project-btn">+ Add Project</button>
        </Section>

        {/* Certifications */}
        <Section title="Certifications" icon="🏅">
          {parsed.certifications.map((cert, i) => (
            <div key={i} className={styles.entryCard}>
              <div className={styles.entryHeader}>
                <span className={styles.entryNum}>#{i + 1}</span>
                <button className={styles.btnRemove} onClick={() => {
                  setParsed(prev => prev ? { ...prev, certifications: prev.certifications.filter((_, j) => j !== i) } : prev);
                }}>✕</button>
              </div>
              <div className={styles.grid2}>
                <Field label="Name"><input className={styles.input} value={cert.name} onChange={e => update(['certifications', String(i), 'name'], e.target.value)} id={`cert-name-${i}`} /></Field>
                <Field label="Issuer"><input className={styles.input} value={cert.issuer} onChange={e => update(['certifications', String(i), 'issuer'], e.target.value)} id={`cert-issuer-${i}`} /></Field>
                <Field label="Date"><input className={styles.input} value={cert.date} onChange={e => update(['certifications', String(i), 'date'], e.target.value)} id={`cert-date-${i}`} /></Field>
                <Field label="URL"><input className={styles.input} value={cert.url} onChange={e => update(['certifications', String(i), 'url'], e.target.value)} id={`cert-url-${i}`} /></Field>
              </div>
            </div>
          ))}
          <button className={styles.btnAdd} onClick={() => setParsed(prev => prev ? {
            ...prev, certifications: [...prev.certifications, { name: '', issuer: '', date: '', url: '' }]
          } : prev)} id="add-cert-btn">+ Add Certification</button>
        </Section>

        {/* Achievements */}
        <Section title="Achievements & Awards" icon="🏆">
          {parsed.achievements.map((ach, i) => (
            <div key={i} className={styles.achieveRow}>
              <input className={styles.input} value={ach} onChange={e => update(['achievements', String(i)], e.target.value)} id={`ach-${i}`} />
              <button className={styles.btnRemove} onClick={() => {
                setParsed(prev => prev ? { ...prev, achievements: prev.achievements.filter((_, j) => j !== i) } : prev);
              }}>✕</button>
            </div>
          ))}
          <button className={styles.btnAdd} onClick={() => setParsed(prev => prev ? {
            ...prev, achievements: [...prev.achievements, '']
          } : prev)} id="add-achievement-btn">+ Add Achievement</button>
        </Section>
      </div>

      {/* Sticky save bar */}
      <div className={styles.saveBar}>
        <button className={styles.btnBack} onClick={() => navigate('/app/resume')}>← Back</button>
        <button
          className={`${styles.btnSave} ${saved ? styles.btnSaved : ''}`}
          onClick={save}
          disabled={saving}
          id="save-resume-bottom-btn"
        >
          {saving ? '⏳ Saving…' : saved ? '✅ Saved!' : '💾 Save Corrections'}
        </button>
      </div>
    </div>
  );
}
