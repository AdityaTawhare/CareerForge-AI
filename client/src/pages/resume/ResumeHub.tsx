import { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './ResumeHub.module.css';

// ── Types ──────────────────────────────────────────────────────────────────────

interface Resume {
  _id: string;
  label: string;
  version: number;
  fileType: string;
  atsScore: number | null;
  parseConfidence: { overall: number };
  createdAt: string;
  isActive: boolean;
}

// ── API helpers ───────────────────────────────────────────────────────────────

const API = import.meta.env.VITE_API_URL || '/api';

const apiFetch = async (path: string, opts?: RequestInit) => {
  const res = await fetch(`${API}${path}`, { credentials: 'include', ...opts });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
};

// ── Main component ────────────────────────────────────────────────────────────

export default function ResumeHub() {
  const navigate = useNavigate();
  const fileRef  = useRef<HTMLInputElement>(null);

  const [resumes,    setResumes]    = useState<Resume[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [fetchDone,  setFetchDone]  = useState(false);
  const [dragging,   setDragging]   = useState(false);
  const [uploading,  setUploading]  = useState(false);
  const [uploadMsg,  setUploadMsg]  = useState<{ type: 'success' | 'warn' | 'error'; text: string } | null>(null);
  const [label,      setLabel]      = useState('My Resume');

  // Fetch resume list on mount
  const fetchResumes = useCallback(async () => {
    if (fetchDone) return;
    setLoading(true);
    try {
      const json = await apiFetch('/resumes');
      setResumes(json.data.resumes);
    } catch { /* empty on error */ }
    finally   { setLoading(false); setFetchDone(true); }
  }, [fetchDone]);

  // Trigger on first render
  if (!fetchDone && !loading) fetchResumes();

  // ── Upload handler ─────────────────────────────────────────────────────────

  const handleFile = async (file: File) => {
    const allowed = ['application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(pdf|docx)$/i)) {
      setUploadMsg({ type: 'error', text: 'Only PDF and DOCX files are supported.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadMsg({ type: 'error', text: 'File size exceeds 5 MB limit.' });
      return;
    }

    setUploading(true);
    setUploadMsg(null);
    try {
      const form = new FormData();
      form.append('resume', file);
      form.append('label',  label);

      const res = await fetch(`${API}/resumes/upload`, {
        method:      'POST',
        body:        form,
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Upload failed');

      const isScanned = json.data?.parseResult?.is_scanned;
      setUploadMsg({
        type: isScanned ? 'warn' : 'success',
        text: json.message,
      });

      // Refresh list and navigate to edit screen
      setFetchDone(false);
      fetchResumes();
      if (json.data?.resume?._id) {
        navigate(`/app/resume/analysis?id=${json.data.resume._id}`);
      }
    } catch (err: unknown) {
      setUploadMsg({ type: 'error', text: (err as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [label]);

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const deleteResume = async (id: string) => {
    if (!confirm('Delete this resume?')) return;
    try {
      await apiFetch(`/resumes/${id}`, { method: 'DELETE' });
      setResumes(prev => prev.filter(r => r._id !== id));
    } catch { /* ignore */ }
  };

  const confidenceColor = (score: number) =>
    score >= 70 ? 'var(--color-success)' : score >= 40 ? 'var(--color-warning)' : 'var(--color-error)';

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Resume Hub</h1>
          <p className={styles.subtitle}>Upload, parse, and manage your resume versions with AI-powered ATS analysis.</p>
        </div>
        <button
          className={styles.btnBuild}
          onClick={() => navigate('/app/resume/builder')}
          id="start-builder-btn"
        >
          ✏️ Build New Resume
        </button>
      </div>

      {/* Upload card */}
      <div className={styles.uploadCard}>
        <h2 className={styles.sectionTitle}>Upload New Resume</h2>

        <input
          className={styles.labelInput}
          type="text"
          placeholder="Label (e.g. Resume for Google)"
          value={label}
          onChange={e => setLabel(e.target.value)}
        />

        <div
          className={`${styles.dropzone} ${dragging ? styles.dragging : ''} ${uploading ? styles.uploading : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !uploading && fileRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="Drop resume file here or click to browse"
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf"
            className={styles.fileInput}
            onChange={onFileInput}
          />
          {uploading ? (
            <div className={styles.uploadingState}>
              <div className={styles.spinner} />
              <p>Parsing your resume with AI…</p>
              <span>This may take 15–30 seconds</span>
            </div>
          ) : (
            <div className={styles.dropzoneContent}>
              <div className={styles.uploadIcon}>📄</div>
              <p className={styles.dropText}>
                {dragging ? 'Drop it here!' : 'Drag & drop your resume or click to browse'}
              </p>
              <span className={styles.dropHint}>PDF or DOCX · Max 5 MB</span>
            </div>
          )}
        </div>

        {/* Upload status message */}
        {uploadMsg && (
          <div className={`${styles.uploadMsg} ${styles[uploadMsg.type]}`}>
            {uploadMsg.type === 'success' && '✅ '}
            {uploadMsg.type === 'warn'    && '⚠️ '}
            {uploadMsg.type === 'error'   && '❌ '}
            {uploadMsg.text}
          </div>
        )}
      </div>

      {/* Resume list */}
      <div className={styles.listSection}>
        <h2 className={styles.sectionTitle}>
          Your Resumes
          {resumes.length > 0 && <span className={styles.badge}>{resumes.length}</span>}
        </h2>

        {loading && (
          <div className={styles.listLoading}>
            <div className={styles.spinner} /> Loading resumes…
          </div>
        )}

        {!loading && resumes.length === 0 && (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>📋</span>
            <p>No resumes yet. Upload your first one above!</p>
          </div>
        )}

        <div className={styles.resumeGrid}>
          {resumes.map(resume => (
            <div key={resume._id} className={styles.resumeCard}>
              <div className={styles.cardTop}>
                <div className={styles.cardIcon}>{resume.fileType === 'pdf' ? '📄' : '📝'}</div>
                <div className={styles.cardInfo}>
                  <span className={styles.cardLabel}>{resume.label}</span>
                  <span className={styles.cardMeta}>
                    v{resume.version} · {resume.fileType.toUpperCase()} ·{' '}
                    {new Date(resume.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              <div className={styles.cardScores}>
                {resume.atsScore !== null && (
                  <div className={styles.scoreChip} style={{ background: 'var(--color-primary-10)' }}>
                    ATS: <strong>{resume.atsScore}</strong>
                  </div>
                )}
                <div
                  className={styles.scoreChip}
                  style={{ color: confidenceColor(resume.parseConfidence?.overall || 0) }}
                >
                  Parse: <strong>{resume.parseConfidence?.overall || 0}%</strong>
                </div>
              </div>

              <div className={styles.cardActions}>
                <button
                  className={styles.btnView}
                  onClick={() => navigate(`/app/resume/analysis?id=${resume._id}`)}
                  id={`resume-view-${resume._id}`}
                >
                  View & Edit
                </button>
                <button
                  className={styles.btnBuild}
                  style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                  onClick={() => navigate(`/app/resume/builder?id=${resume._id}`)}
                  id={`resume-build-${resume._id}`}
                >
                  ✏️ Builder
                </button>
                <button
                  className={styles.btnDelete}
                  onClick={() => deleteResume(resume._id)}
                  id={`resume-delete-${resume._id}`}
                  aria-label="Delete resume"
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
