import { useEffect, useState } from 'react';
import styles from '../coach/Phase17.module.css';

interface ConsentLog {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  aiProcessing: boolean;
  consentDate: string | null;
  piiMaskingActive: boolean;
}

export default function PrivacyCenter() {
  const [consent, setConsent]       = useState<ConsentLog | null>(null);
  const [loading, setLoading]       = useState(true);
  const [exporting, setExporting]   = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [password, setPassword]     = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteSuccess, setDeleteSuccess] = useState(false);
  const [copied, setCopied]         = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/privacy/consent-log', { credentials: 'include' });
        const d   = await res.json();
        if (res.ok) setConsent(d.data);
      } catch (_e) { /* ignore */ }
      finally { setLoading(false); }
    })();
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/privacy/export', { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `careerforge-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (_e) {
      alert('Export failed. Please try again.');
    } finally { setExporting(false); }
  };

  const handleDelete = async () => {
    if (!password) { setDeleteError('Password is required'); return; }
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch('/api/privacy/delete', {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Deletion failed');
      setDeleteSuccess(true);
      setTimeout(() => { window.location.href = '/'; }, 3000);
    } catch (e: unknown) {
      setDeleteError(e instanceof Error ? e.message : 'Deletion failed');
    } finally { setDeleting(false); }
  };

  const copyEmail = () => {
    navigator.clipboard.writeText('privacy@careerforge.ai');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (deleteSuccess) return (
    <div className={styles.page} style={{ textAlign: 'center', paddingTop: '4rem' }}>
      <h2 style={{ color: '#48bb78' }}>✅ Account deleted</h2>
      <p style={{ color: '#718096' }}>All your data has been permanently removed. Redirecting...</p>
    </div>
  );

  return (
    <div className={styles.page}>
      <h1 style={{ marginBottom: '0.5rem' }}>🔒 Privacy Center</h1>
      <p style={{ color: '#718096', fontSize: '0.9rem', marginBottom: '2rem' }}>
        Manage your data, review consent, export or delete your account.
      </p>

      {/* Consent Log */}
      <div className={styles.section}>
        <h3>📋 Consent Log</h3>
        {loading ? <div className={styles.spinner} /> : consent ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              { label: 'Terms & Conditions Accepted', val: consent.termsAccepted },
              { label: 'Privacy Policy Accepted',      val: consent.privacyAccepted },
              { label: 'AI Data Processing Consent',   val: consent.aiProcessing },
              { label: 'PII Masking Active',           val: consent.piiMaskingActive },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #2d3748' }}>
                <span style={{ fontSize: '0.9rem', color: '#a0aec0' }}>{item.label}</span>
                <span style={{ fontWeight: 600, color: item.val ? '#48bb78' : '#fc814a' }}>
                  {item.val ? '✅ Yes' : '❌ No'}
                </span>
              </div>
            ))}
            {consent.consentDate && (
              <div style={{ fontSize: '0.8rem', color: '#718096', marginTop: '0.25rem' }}>
                Last updated: {new Date(consent.consentDate).toLocaleString()}
              </div>
            )}
          </div>
        ) : (
          <p className={styles.emptyState}>No consent data found.</p>
        )}
      </div>

      {/* PII Masking Info */}
      <div className={styles.section}>
        <h3>🛡️ PII Masking</h3>
        <p style={{ fontSize: '0.88rem', color: '#a0aec0', lineHeight: 1.6 }}>
          CareerForge AI automatically masks personally identifiable information (names, emails, phone numbers, Aadhaar numbers) before sending any data to external AI providers. Your raw PII is <strong>never</strong> transmitted to LLM providers. Masked tokens are restored in the response before display.
        </p>
        <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['Names', 'Emails', 'Phone Numbers', 'Aadhaar/PAN', 'Addresses'].map(tag => (
            <span key={tag} style={{ background: 'rgba(72,187,120,0.12)', border: '1px solid #48bb78', color: '#48bb78', borderRadius: '999px', padding: '0.2rem 0.6rem', fontSize: '0.78rem' }}>
              🔒 {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Export Data */}
      <div className={styles.section}>
        <h3>📥 Export My Data</h3>
        <p style={{ fontSize: '0.88rem', color: '#a0aec0', marginBottom: '1rem', lineHeight: 1.6 }}>
          Download a complete copy of all your data — profile, resumes, mock sessions, gap reports, roadmaps, coach history, and more — as a JSON file.
        </p>
        <button
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? <span className={styles.spinner} /> : '⬇️ Download My Data'}
        </button>
        <p style={{ fontSize: '0.78rem', color: '#718096', marginTop: '0.5rem' }}>
          Format: JSON · Includes all data since account creation
        </p>
      </div>

      {/* OWASP Security */}
      <div className={styles.section}>
        <h3>🔐 Security Measures</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem' }}>
          {[
            ['MongoDB Sanitization', 'Prevents NoSQL injection attacks'],
            ['httpOnly Cookies', 'JWT tokens not accessible via JavaScript'],
            ['Helmet.js Headers', 'CSP, HSTS, X-Frame-Options enabled'],
            ['Rate Limiting', '200 req/15min global, 10 req/15min on auth'],
            ['Zod Validation', 'All inputs validated against strict schemas'],
            ['RBAC Authorization', 'Role-based access for student/mentor/admin'],
            ['CORS Whitelist', 'Only client origin allowed'],
            ['PII Masking', 'No raw PII sent to external AI providers'],
            ['Audit Logging', 'Sensitive actions logged with user & timestamp'],
            ['File Type Validation', 'PDF/DOCX only, magic byte check + size limit'],
          ].map(([title, desc]) => (
            <div key={title} style={{ background: '#2d3748', borderRadius: '0.5rem', padding: '0.6rem 0.75rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.2rem' }}>✅ {title}</div>
              <div style={{ fontSize: '0.75rem', color: '#718096' }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact */}
      <div className={styles.section}>
        <h3>✉️ Privacy Contact</h3>
        <p style={{ fontSize: '0.88rem', color: '#a0aec0', marginBottom: '0.75rem' }}>
          For any privacy concerns, data rectification requests, or questions about how your data is used, contact our privacy team:
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <code style={{ background: '#2d3748', padding: '0.3rem 0.6rem', borderRadius: '0.4rem', fontSize: '0.88rem' }}>
            privacy@careerforge.ai
          </code>
          <button className={`${styles.btn} ${styles.btnOutline}`} onClick={copyEmail} style={{ fontSize: '0.8rem' }}>
            {copied ? '✅ Copied' : '📋 Copy'}
          </button>
        </div>
      </div>

      {/* Delete Account */}
      <div className={styles.section} style={{ border: '1px solid rgba(252,129,74,0.3)' }}>
        <h3 style={{ color: '#fc814a' }}>⚠️ Delete My Account</h3>
        <p style={{ fontSize: '0.88rem', color: '#a0aec0', marginBottom: '1rem', lineHeight: 1.6 }}>
          Permanently delete your account and <strong>all associated data</strong> — profile, resumes, mock sessions, gap reports, roadmaps, job applications, chat history, and notifications. This action is <strong>irreversible</strong>.
        </p>
        <button
          className={`${styles.btn} ${styles.btnDanger}`}
          onClick={() => setShowDeleteModal(true)}
        >
          🗑️ Delete My Account
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#1a202c', border: '1px solid #fc814a', borderRadius: '1rem', padding: '2rem', maxWidth: '460px', width: '90%' }}>
            <h3 style={{ color: '#fc814a', marginBottom: '0.75rem' }}>⚠️ Confirm Account Deletion</h3>
            <div style={{ background: 'rgba(252,129,74,0.1)', border: '1px solid #fc814a', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', fontSize: '0.85rem', color: '#fc814a' }}>
              This will permanently delete ALL your data. This cannot be undone.
            </div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#718096', marginBottom: '0.4rem' }}>
              Enter your password to confirm:
            </label>
            <input
              type="password"
              style={{ width: '100%', background: '#2d3748', border: '1px solid #4a5568', borderRadius: '0.5rem', color: '#e2e8f0', padding: '0.5rem 0.75rem', fontSize: '0.9rem', boxSizing: 'border-box' }}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
            />
            {deleteError && <p style={{ color: '#fc814a', fontSize: '0.82rem', marginTop: '0.5rem' }}>{deleteError}</p>}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
              <button
                className={`${styles.btn} ${styles.btnOutline}`}
                onClick={() => { setShowDeleteModal(false); setPassword(''); setDeleteError(''); }}
              >
                Cancel
              </button>
              <button
                className={`${styles.btn} ${styles.btnDanger}`}
                onClick={handleDelete}
                disabled={deleting || !password}
              >
                {deleting ? <span className={styles.spinner} /> : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
