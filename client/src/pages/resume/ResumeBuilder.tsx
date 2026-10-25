import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import styles from './ResumeBuilder.module.css';
import { ResumePreview, type TemplateType } from './ResumePreview';
import { exportResumeToDocx, type ResumeData } from './exportDocx';

// ── Types ──────────────────────────────────────────────────────────────────────

const EMPTY_RESUME: ResumeData = {
  contact: { name: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '' },
  summary: '',
  education: [],
  skills: [],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
};

const STEPS = [
  { id: 'contact',      label: '👤 Contact' },
  { id: 'summary',      label: '📝 Summary' },
  { id: 'education',    label: '🎓 Education' },
  { id: 'skills',       label: '🛠 Skills' },
  { id: 'experience',   label: '💼 Experience' },
  { id: 'projects',     label: '🚀 Projects' },
  { id: 'certifications', label: '🏅 Certs' },
  { id: 'achievements', label: '🏆 Awards' },
];

const TEMPLATES: { id: TemplateType; name: string }[] = [
  { id: 'modern',       name: 'Modern' },
  { id: 'professional', name: 'Professional' },
  { id: 'minimal',      name: 'Minimal' },
  { id: 'academic',     name: 'Academic' },
];

const API = '/api';

const apiFetch = async (path: string, opts?: RequestInit) => {
  const res = await fetch(`${API}${path}`, { credentials: 'include', ...opts });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
};

// ── Main Component ─────────────────────────────────────────────────────────────

export default function ResumeBuilder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resumeIdParam = searchParams.get('id');

  const [resumeId, setResumeId]       = useState<string | null>(resumeIdParam);
  const [data, setData]               = useState<ResumeData>(EMPTY_RESUME);
  const [label, setLabel]             = useState('My Resume');
  const [step, setStep]               = useState('contact');
  const [template, setTemplate]       = useState<TemplateType>('modern');
  const [saving, setSaving]           = useState(false);
  const [saveMsg, setSaveMsg]         = useState('');
  const [loading, setLoading]         = useState(Boolean(resumeIdParam));
  const [aiLoading, setAiLoading]     = useState(false);
  const [aiModal, setAiModal]         = useState<{ type: string; context?: string } | null>(null);
  const [aiResult, setAiResult]       = useState('');
  const [skillInput, setSkillInput]   = useState('');
  const autosaveRef                   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Load existing resume ───────────────────────────────────────────────────

  useEffect(() => {
    if (!resumeIdParam) {
      // Create a new blank resume on mount
      apiFetch('/resumes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label }) })
        .then(json => setResumeId(json.data.resume._id))
        .catch(() => {});
      return;
    }
    apiFetch(`/resumes/${resumeIdParam}`)
      .then(json => {
        const r = json.data.resume;
        setData(r.parsedData || EMPTY_RESUME);
        setLabel(r.label || 'My Resume');
        setResumeId(r._id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [resumeIdParam]);

  // ── Autosave every 30s ─────────────────────────────────────────────────────

  const save = useCallback(async (silent = false) => {
    if (!resumeId) return;
    if (!silent) setSaving(true);
    try {
      await apiFetch(`/resumes/${resumeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, parsedData: data }),
      });
      setSaveMsg('Saved ✓');
      setTimeout(() => setSaveMsg(''), 3000);
    } catch { /* ignore */ }
    finally { setSaving(false); }
  }, [resumeId, label, data]);

  useEffect(() => {
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    autosaveRef.current = setTimeout(() => save(true), 30_000);
    return () => { if (autosaveRef.current) clearTimeout(autosaveRef.current); };
  }, [data, label, save]);

  // ── Generic field updater ──────────────────────────────────────────────────

  const update = useCallback(<K extends keyof ResumeData>(key: K, value: ResumeData[K]) => {
    setData(prev => ({ ...prev, [key]: value }));
  }, []);

  // ── AI helper ─────────────────────────────────────────────────────────────

  const callAI = async (promptName: string, variables: Record<string, unknown>) => {
    setAiLoading(true);
    setAiResult('');
    try {
      const res = await apiFetch('/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptName, promptVersion: 'v1', variables, cacheTTL: 0 }),
      });
      setAiResult(res.data?.text || res.data?.result || '');
    } catch (e: unknown) {
      setAiResult(`⚠️ ${(e as Error).message}`);
    } finally {
      setAiLoading(false);
    }
  };

  const applyAIResult = () => {
    if (!aiResult || !aiModal) return;
    if (aiModal.type === 'summary') {
      update('summary', aiResult);
    } else if (aiModal.type === 'skills') {
      try {
        const suggested: string[] = JSON.parse(aiResult);
        const existing = data.skills.map(s => s.name.toLowerCase());
        const toAdd = suggested
          .filter(s => !existing.includes(s.toLowerCase()))
          .map(s => ({ name: s, category: 'general', level: '' }));
        update('skills', [...data.skills, ...toAdd]);
      } catch { /* ignore bad json */ }
    } else if (aiModal.type === 'bullet' && aiModal.context !== undefined) {
      const [expIdx, _] = aiModal.context.split(':').map(Number);
      const updated = [...data.experience];
      const lines = updated[expIdx].description ? updated[expIdx].description.split('\n') : [];
      lines[0] = aiResult;
      updated[expIdx] = { ...updated[expIdx], description: lines.join('\n') };
      update('experience', updated);
    } else if (aiModal.type === 'star' && aiModal.context !== undefined) {
      const projIdx = parseInt(aiModal.context, 10);
      const updated = [...data.projects];
      updated[projIdx] = { ...updated[projIdx], description: aiResult };
      update('projects', updated);
    }
    setAiModal(null);
    setAiResult('');
  };

  // ── PDF Export (browser print) ─────────────────────────────────────────────

  const exportPDF = () => { window.print(); };

  // ── DOCX Export ────────────────────────────────────────────────────────────

  const exportDOCX = async () => {
    try {
      await exportResumeToDocx(data, `${label.replace(/\s+/g, '_')}.docx`);
    } catch (e: unknown) {
      alert(`Export failed: ${(e as Error).message}`);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', color: 'var(--color-text-secondary)' }}>
      Loading resume…
    </div>
  );

  // ── Step Renderers ─────────────────────────────────────────────────────────

  const renderContact = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Contact Information</h2>
      </div>
      <div className={styles.formGrid2}>
        {(['name', 'email', 'phone', 'location', 'linkedin', 'github', 'portfolio'] as const).map(field => (
          <div className={styles.fieldGroup} key={field}>
            <label className={styles.fieldLabel}>{field.charAt(0).toUpperCase() + field.slice(1)}</label>
            <input
              className={styles.input}
              value={data.contact[field] || ''}
              onChange={e => update('contact', { ...data.contact, [field]: e.target.value })}
              placeholder={field}
              id={`contact-${field}`}
            />
          </div>
        ))}
      </div>
    </div>
  );

  const renderSummary = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Professional Summary</h2>
        <button
          className={styles.aiButton}
          id="ai-generate-summary-btn"
          onClick={() => {
            setAiModal({ type: 'summary' });
            callAI('resume_summary', {
              targetRole: 'Software Engineer',
              skills: data.skills.map(s => s.name).join(', '),
              experience: data.experience.map(e => `${e.title} at ${e.company}`).join('; '),
              projects: data.projects.map(p => p.name).join(', '),
            });
          }}
        >
          ✨ Generate with AI
        </button>
      </div>
      <textarea
        className={styles.textarea}
        rows={6}
        value={data.summary}
        onChange={e => update('summary', e.target.value)}
        placeholder="A compelling 2–3 sentence summary of your professional background and goals…"
        id="summary-textarea"
      />
    </div>
  );

  const renderEducation = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Education</h2>
      </div>
      {data.education.map((edu, i) => (
        <div key={i} className={styles.cardItem}>
          <div className={styles.cardHeader}>
            <span className={styles.cardIndex}>#{i + 1}</span>
            <button className={styles.btnRemove} onClick={() => update('education', data.education.filter((_, j) => j !== i))}>✕ Remove</button>
          </div>
          <div className={styles.formGrid2}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Institution</label>
              <input className={styles.input} value={edu.institution} onChange={e => { const u = [...data.education]; u[i] = {...u[i], institution: e.target.value}; update('education', u); }} id={`edu-inst-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Degree</label>
              <input className={styles.input} value={edu.degree} onChange={e => { const u = [...data.education]; u[i] = {...u[i], degree: e.target.value}; update('education', u); }} id={`edu-deg-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Field / Branch</label>
              <input className={styles.input} value={edu.field} onChange={e => { const u = [...data.education]; u[i] = {...u[i], field: e.target.value}; update('education', u); }} id={`edu-field-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Year</label>
              <input className={styles.input} type="number" value={edu.year ?? ''} onChange={e => { const u = [...data.education]; u[i] = {...u[i], year: Number(e.target.value)}; update('education', u); }} id={`edu-year-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>CGPA / %</label>
              <input className={styles.input} type="number" step="0.01" value={edu.cgpa ?? ''} onChange={e => { const u = [...data.education]; u[i] = {...u[i], cgpa: Number(e.target.value)}; update('education', u); }} id={`edu-cgpa-${i}`} />
            </div>
          </div>
        </div>
      ))}
      <button className={styles.btnAdd} id="add-education-btn" onClick={() => update('education', [...data.education, { institution: '', degree: '', field: '', year: null, cgpa: null }])}>+ Add Education</button>
    </div>
  );

  const renderSkills = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Skills</h2>
        <button
          className={styles.aiButton}
          id="ai-suggest-skills-btn"
          disabled={aiLoading}
          onClick={() => {
            setAiModal({ type: 'skills' });
            callAI('resume_suggest_skills', {
              targetRole: 'Software Engineer',
              existingSkills: data.skills.map(s => s.name).join(', '),
            });
          }}
        >
          ✨ Suggest with AI
        </button>
      </div>
      <div className={styles.formGrid2}>
        <div className={styles.fieldGroup} style={{ gridColumn: 'span 2' }}>
          <label className={styles.fieldLabel}>Add Skill (press Enter)</label>
          <input
            className={styles.input}
            value={skillInput}
            onChange={e => setSkillInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && skillInput.trim()) {
                update('skills', [...data.skills, { name: skillInput.trim(), category: 'general', level: '' }]);
                setSkillInput('');
              }
            }}
            placeholder="e.g. React, Python, Docker…"
            id="skill-input"
          />
        </div>
      </div>
      <div className={styles.skillsContainer}>
        {data.skills.map((skill, i) => (
          <span key={i} className={styles.skillBadge}>
            {skill.name}
            <button className={styles.skillRemove} onClick={() => update('skills', data.skills.filter((_, j) => j !== i))}>✕</button>
          </span>
        ))}
      </div>
    </div>
  );

  const renderExperience = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Work Experience</h2>
      </div>
      {data.experience.map((exp, i) => (
        <div key={i} className={styles.cardItem}>
          <div className={styles.cardHeader}>
            <span className={styles.cardIndex}>#{i + 1}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className={styles.aiButton} style={{ fontSize: '11px', padding: '4px 8px' }} disabled={aiLoading}
                id={`ai-rewrite-bullet-${i}`}
                onClick={() => {
                  const firstLine = exp.description?.split('\n')[0] || '';
                  setAiModal({ type: 'bullet', context: `${i}:0` });
                  callAI('resume_bullet_rewrite', { bullet: firstLine || 'built a web app', role: exp.title || 'Software Engineer' });
                }}>✨ Rewrite</button>
              <button className={styles.btnRemove} onClick={() => update('experience', data.experience.filter((_, j) => j !== i))}>✕</button>
            </div>
          </div>
          <div className={styles.formGrid2}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Job Title</label>
              <input className={styles.input} value={exp.title} onChange={e => { const u = [...data.experience]; u[i] = {...u[i], title: e.target.value}; update('experience', u); }} id={`exp-title-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Company</label>
              <input className={styles.input} value={exp.company} onChange={e => { const u = [...data.experience]; u[i] = {...u[i], company: e.target.value}; update('experience', u); }} id={`exp-company-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Start Date</label>
              <input className={styles.input} value={exp.startDate} onChange={e => { const u = [...data.experience]; u[i] = {...u[i], startDate: e.target.value}; update('experience', u); }} placeholder="Jun 2023" id={`exp-start-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>End Date</label>
              <input className={styles.input} value={exp.endDate} onChange={e => { const u = [...data.experience]; u[i] = {...u[i], endDate: e.target.value}; update('experience', u); }} placeholder="Present" id={`exp-end-${i}`} />
            </div>
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Description (one bullet per line)</label>
            <textarea className={styles.textarea} rows={4} value={exp.description}
              onChange={e => { const u = [...data.experience]; u[i] = {...u[i], description: e.target.value}; update('experience', u); }}
              placeholder="• Built scalable APIs serving 50k+ users&#10;• Reduced latency by 40% using caching"
              id={`exp-desc-${i}`} />
          </div>
        </div>
      ))}
      <button className={styles.btnAdd} id="add-experience-btn" onClick={() => update('experience', [...data.experience, { title: '', company: '', startDate: '', endDate: '', isCurrent: false, description: '', tech: [] }])}>+ Add Experience</button>
    </div>
  );

  const renderProjects = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Projects</h2>
      </div>
      {data.projects.map((proj, i) => (
        <div key={i} className={styles.cardItem}>
          <div className={styles.cardHeader}>
            <span className={styles.cardIndex}>#{i + 1}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className={styles.aiButton} style={{ fontSize: '11px', padding: '4px 8px' }} disabled={aiLoading}
                id={`ai-star-project-${i}`}
                onClick={() => {
                  setAiModal({ type: 'star', context: `${i}` });
                  callAI('resume_star_project', {
                    projectName: proj.name || 'My Project',
                    rawDescription: proj.description || 'A web application',
                    techStack: (proj.tech || []).join(', '),
                  });
                }}>✨ STAR Format</button>
              <button className={styles.btnRemove} onClick={() => update('projects', data.projects.filter((_, j) => j !== i))}>✕</button>
            </div>
          </div>
          <div className={styles.formGrid2}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Project Name</label>
              <input className={styles.input} value={proj.name} onChange={e => { const u = [...data.projects]; u[i] = {...u[i], name: e.target.value}; update('projects', u); }} id={`proj-name-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>GitHub URL</label>
              <input className={styles.input} value={proj.github || ''} onChange={e => { const u = [...data.projects]; u[i] = {...u[i], github: e.target.value}; update('projects', u); }} id={`proj-github-${i}`} />
            </div>
            <div className={styles.fieldGroup} style={{ gridColumn: 'span 2' }}>
              <label className={styles.fieldLabel}>Technologies (comma separated)</label>
              <input className={styles.input} value={(proj.tech || []).join(', ')} onChange={e => { const u = [...data.projects]; u[i] = {...u[i], tech: e.target.value.split(',').map(t => t.trim()).filter(Boolean)}; update('projects', u); }} id={`proj-tech-${i}`} />
            </div>
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Description (one bullet per line)</label>
            <textarea className={styles.textarea} rows={4} value={proj.description}
              onChange={e => { const u = [...data.projects]; u[i] = {...u[i], description: e.target.value}; update('projects', u); }}
              placeholder="• Built a full-stack career platform with AI-powered features"
              id={`proj-desc-${i}`} />
          </div>
        </div>
      ))}
      <button className={styles.btnAdd} id="add-project-btn" onClick={() => update('projects', [...data.projects, { name: '', description: '', tech: [], url: '', github: '' }])}>+ Add Project</button>
    </div>
  );

  const renderCertifications = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Certifications</h2>
      </div>
      {(data.certifications || []).map((cert, i) => (
        <div key={i} className={styles.cardItem}>
          <div className={styles.cardHeader}>
            <span className={styles.cardIndex}>#{i + 1}</span>
            <button className={styles.btnRemove} onClick={() => update('certifications', (data.certifications || []).filter((_, j) => j !== i))}>✕</button>
          </div>
          <div className={styles.formGrid2}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Certification Name</label>
              <input className={styles.input} value={cert.name} onChange={e => { const u = [...(data.certifications || [])]; u[i] = {...u[i], name: e.target.value}; update('certifications', u); }} id={`cert-name-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Issuer</label>
              <input className={styles.input} value={cert.issuer} onChange={e => { const u = [...(data.certifications || [])]; u[i] = {...u[i], issuer: e.target.value}; update('certifications', u); }} id={`cert-issuer-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Date</label>
              <input className={styles.input} value={cert.date} onChange={e => { const u = [...(data.certifications || [])]; u[i] = {...u[i], date: e.target.value}; update('certifications', u); }} id={`cert-date-${i}`} />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>URL</label>
              <input className={styles.input} value={cert.url || ''} onChange={e => { const u = [...(data.certifications || [])]; u[i] = {...u[i], url: e.target.value}; update('certifications', u); }} id={`cert-url-${i}`} />
            </div>
          </div>
        </div>
      ))}
      <button className={styles.btnAdd} id="add-cert-btn" onClick={() => update('certifications', [...(data.certifications || []), { name: '', issuer: '', date: '', url: '' }])}>+ Add Certification</button>
    </div>
  );

  const renderAchievements = () => (
    <div className={styles.formContent}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Achievements & Awards</h2>
      </div>
      {(data.achievements || []).map((ach, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className={styles.input} style={{ flex: 1 }} value={ach}
            onChange={e => { const u = [...(data.achievements || [])]; u[i] = e.target.value; update('achievements', u); }}
            placeholder="e.g. Smart India Hackathon Winner 2023"
            id={`ach-${i}`} />
          <button className={styles.btnRemove} onClick={() => update('achievements', (data.achievements || []).filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button className={styles.btnAdd} id="add-achievement-btn" onClick={() => update('achievements', [...(data.achievements || []), ''])}>+ Add Achievement</button>
    </div>
  );

  const STEP_RENDERERS: Record<string, () => JSX.Element> = {
    contact:        renderContact,
    summary:        renderSummary,
    education:      renderEducation,
    skills:         renderSkills,
    experience:     renderExperience,
    projects:       renderProjects,
    certifications: renderCertifications,
    achievements:   renderAchievements,
  };

  return (
    <div className={styles.container} id="resume-builder-page">
      {/* Top Bar */}
      <div className={styles.topBar}>
        <div className={styles.topLeft}>
          <button className={styles.btnBack} onClick={() => navigate('/app/resume')} id="builder-back-btn">← Hub</button>
          <input
            className={styles.labelInput}
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="Resume Label"
            id="builder-label-input"
          />
          <span className={styles.saveStatus}>
            {saving ? '⏳ Saving…' : saveMsg || 'Auto-saves every 30s'}
          </span>
        </div>

        {/* Template Selector */}
        <div className={styles.templateSelector}>
          {TEMPLATES.map(t => (
            <button
              key={t.id}
              className={`${styles.templateBtn} ${template === t.id ? styles.templateBtnActive : ''}`}
              onClick={() => setTemplate(t.id)}
              id={`template-${t.id}`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className={styles.topActions}>
          <button className={styles.btnAction} onClick={() => save()} id="builder-save-btn" disabled={saving}>💾 Save</button>
          <button className={styles.btnAction} onClick={exportDOCX} id="builder-export-docx-btn">📄 DOCX</button>
          <button className={`${styles.btnAction} ${styles.btnPrimary}`} onClick={exportPDF} id="builder-export-pdf-btn">🖨 PDF</button>
        </div>
      </div>

      {/* Main Split */}
      <div className={styles.mainSplit}>
        {/* Left — Form */}
        <div className={styles.formPane}>
          {/* Step Tabs */}
          <div className={styles.stepBar}>
            {STEPS.map(s => (
              <button
                key={s.id}
                className={`${styles.stepTab} ${step === s.id ? styles.stepTabActive : ''}`}
                onClick={() => setStep(s.id)}
                id={`step-tab-${s.id}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          {/* Active Step */}
          {STEP_RENDERERS[step]?.()}
        </div>

        {/* Right — Live Preview */}
        <div className={styles.previewPane} id="resume-live-preview">
          <ResumePreview data={data} template={template} />
        </div>
      </div>

      {/* AI Helper Modal */}
      {aiModal && (
        <div className={styles.aiModalOverlay} onClick={() => { setAiModal(null); setAiResult(''); }}>
          <div className={styles.aiModal} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>
              ✨ AI {aiModal.type === 'summary' ? 'Summary' : aiModal.type === 'skills' ? 'Skill Suggestions' : aiModal.type === 'bullet' ? 'Bullet Rewrite' : 'STAR Project'} Helper
            </h3>

            {aiLoading ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>Generating with AI…</p>
            ) : aiResult ? (
              <>
                <div className={styles.aiResultBox}>{aiResult}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className={`${styles.btnAction} ${styles.btnPrimary}`} onClick={applyAIResult} id="ai-apply-btn">Apply to Resume</button>
                  <button className={styles.btnAction} onClick={() => callAI(
                    aiModal.type === 'summary' ? 'resume_summary' :
                    aiModal.type === 'skills'  ? 'resume_suggest_skills' :
                    aiModal.type === 'bullet'  ? 'resume_bullet_rewrite' : 'resume_star_project',
                    {}
                  )} id="ai-regenerate-btn">Regenerate</button>
                  <button className={styles.btnAction} onClick={() => { setAiModal(null); setAiResult(''); }} id="ai-cancel-btn">Cancel</button>
                </div>
              </>
            ) : (
              <p style={{ color: 'var(--color-text-secondary)' }}>Waiting for AI…</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
