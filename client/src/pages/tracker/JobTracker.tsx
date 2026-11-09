import { useEffect, useState } from 'react';
import styles from '../readiness/Readiness.module.css';

// ── Types ────────────────────────────────────────────────────────────────────

type AppStatus =
  | 'wishlist' | 'applied' | 'screening'
  | 'interview' | 'offer' | 'rejected' | 'accepted';

interface Application {
  _id: string;
  companyName: string;
  role: string;
  status: AppStatus;
  appliedDate?: string;
  nextActionDate?: string;
  notes?: string;
}

interface KanbanData {
  [col: string]: Application[];
}

const COLUMNS: { key: AppStatus; label: string; color: string }[] = [
  { key: 'wishlist',  label: 'Wishlist',   color: '#718096' },
  { key: 'applied',   label: 'Applied',    color: '#667eea' },
  { key: 'screening', label: 'Screening',  color: '#ecc94b' },
  { key: 'interview', label: 'Interview',  color: '#ed8936' },
  { key: 'offer',     label: 'Offer',      color: '#48bb78' },
  { key: 'rejected',  label: 'Rejected',   color: '#fc814a' },
  { key: 'accepted',  label: 'Accepted',   color: '#38b2ac' },
];

const EMPTY_FORM = {
  companyName: '', role: '',
  status: 'wishlist' as AppStatus,
  appliedDate: '', nextActionDate: '', notes: '',
};

// ── Component ────────────────────────────────────────────────────────────────

export default function JobTracker() {
  const [kanban, setKanban]         = useState<KanbanData>({});
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');

  // Modal state
  const [showModal, setShowModal]   = useState(false);
  const [editApp, setEditApp]       = useState<Application | null>(null);
  const [form, setForm]             = useState({ ...EMPTY_FORM });
  const [saving, setSaving]         = useState(false);
  const [deleting, setDeleting]     = useState<string | null>(null);

  // Default column for new card
  const [defaultCol, setDefaultCol] = useState<AppStatus>('wishlist');

  const fetchKanban = async () => {
    try {
      const res = await fetch('/api/tracker', { credentials: 'include' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Failed to load');
      setKanban(d.data ?? {});
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchKanban(); }, []);

  const openAdd = (col: AppStatus) => {
    setEditApp(null);
    setDefaultCol(col);
    setForm({ ...EMPTY_FORM, status: col });
    setShowModal(true);
  };

  const openEdit = (app: Application) => {
    setEditApp(app);
    setForm({
      companyName:    app.companyName,
      role:           app.role,
      status:         app.status,
      appliedDate:    app.appliedDate ? app.appliedDate.slice(0, 10) : '',
      nextActionDate: app.nextActionDate ? app.nextActionDate.slice(0, 10) : '',
      notes:          app.notes ?? '',
    });
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditApp(null); };

  const handleSave = async () => {
    if (!form.companyName || !form.role) return;
    setSaving(true);
    try {
      const url   = editApp ? `/api/tracker/${editApp._id}` : '/api/tracker';
      const method = editApp ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || 'Save failed');
      }
      closeModal();
      await fetchKanban();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    setDeleting(id);
    try {
      await fetch(`/api/tracker/${id}`, { method: 'DELETE', credentials: 'include' });
      await fetchKanban();
    } catch (_e) {
      setError('Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  const handleMove = async (id: string, newStatus: AppStatus) => {
    try {
      await fetch(`/api/tracker/${id}/move`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      await fetchKanban();
    } catch (_e) {
      setError('Move failed');
    }
  };

  if (loading) {
    return (
      <div className={styles.page} style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <div className={styles.spinner} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem' }}>
        <h1>Job Tracker</h1>
        <button
          className={`${styles.btn} ${styles.btnPrimary}`}
          style={{ marginLeft: 'auto' }}
          onClick={() => openAdd('wishlist')}
        >
          + Add Application
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {/* ── Kanban Board ── */}
      <div className={styles.kanban}>
        {COLUMNS.map(col => {
          const cards: Application[] = kanban[col.key] ?? [];
          return (
            <div className={styles.kanbanCol} key={col.key}>
              <div className={styles.kanbanColHeader}>
                <span className={styles.kanbanColTitle} style={{ color: col.color }}>
                  {col.label}
                </span>
                <span className={styles.kanbanBadge}>{cards.length}</span>
              </div>

              <div className={styles.kanbanCards}>
                {cards.length === 0 && (
                  <div className={styles.emptyState} style={{ padding: '1rem' }}>
                    No applications
                  </div>
                )}
                {cards.map(app => (
                  <div className={styles.appCard} key={app._id}>
                    <div className={styles.appCardCompany}>{app.companyName}</div>
                    <div className={styles.appCardRole}>{app.role}</div>
                    <div className={styles.appCardMeta}>
                      {app.appliedDate && (
                        <span className={styles.dateBadge}>
                          Applied: {new Date(app.appliedDate).toLocaleDateString()}
                        </span>
                      )}
                      {app.nextActionDate && (
                        <span className={styles.dateBadge}>
                          Next: {new Date(app.nextActionDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {app.notes && (
                      <div style={{ fontSize: '0.78rem', color: '#718096', marginBottom: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {app.notes}
                      </div>
                    )}
                    <div className={styles.appCardActions}>
                      <button className={styles.iconBtn} onClick={() => openEdit(app)}>✏️ Edit</button>
                      <button
                        className={styles.iconBtn}
                        onClick={() => handleDelete(app._id)}
                        disabled={deleting === app._id}
                      >
                        {deleting === app._id ? '…' : '🗑️ Del'}
                      </button>
                      {/* Quick move buttons */}
                      {col.key !== 'applied' && (
                        <button className={styles.iconBtn} onClick={() => handleMove(app._id, 'applied')}>→ Applied</button>
                      )}
                      {col.key !== 'interview' && (
                        <button className={styles.iconBtn} onClick={() => handleMove(app._id, 'interview')}>→ Interview</button>
                      )}
                      {col.key !== 'offer' && (
                        <button className={styles.iconBtn} onClick={() => handleMove(app._id, 'offer')}>→ Offer</button>
                      )}
                      {col.key !== 'rejected' && (
                        <button className={styles.iconBtn} onClick={() => handleMove(app._id, 'rejected')}>→ Reject</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button className={styles.addBtn} onClick={() => openAdd(col.key)}>
                + Add
              </button>
            </div>
          );
        })}
      </div>

      {/* ── Add / Edit Modal ── */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal} style={{ maxWidth: '540px' }}>
            <h3 style={{ marginBottom: '1rem', color: '#e2e8f0' }}>
              {editApp ? 'Edit Application' : `Add Application — ${defaultCol}`}
            </h3>
            <div className={styles.appForm}>
              <div className={styles.formRow}>
                <div>
                  <label className={styles.formLabel}>Company *</label>
                  <input
                    className={styles.formInput}
                    placeholder="Google"
                    value={form.companyName}
                    onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={styles.formLabel}>Role *</label>
                  <input
                    className={styles.formInput}
                    placeholder="Software Engineer"
                    value={form.role}
                    onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className={styles.formLabel}>Status</label>
                <select
                  className={styles.formSelect}
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as AppStatus }))}
                >
                  {COLUMNS.map(c => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className={styles.formRow}>
                <div>
                  <label className={styles.formLabel}>Applied Date</label>
                  <input
                    type="date"
                    className={styles.formInput}
                    value={form.appliedDate}
                    onChange={e => setForm(f => ({ ...f, appliedDate: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={styles.formLabel}>Next Action Date</label>
                  <input
                    type="date"
                    className={styles.formInput}
                    value={form.nextActionDate}
                    onChange={e => setForm(f => ({ ...f, nextActionDate: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className={styles.formLabel}>Notes</label>
                <textarea
                  className={styles.clTextarea}
                  rows={3}
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  style={{ minHeight: '70px' }}
                />
              </div>
            </div>
            <div className={styles.modalActions} style={{ marginTop: '1.25rem' }}>
              <button className={`${styles.btn} ${styles.btnOutline}`} onClick={closeModal}>
                Cancel
              </button>
              <button
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={handleSave}
                disabled={saving || !form.companyName || !form.role}
              >
                {saving ? <span className={styles.spinner} /> : editApp ? 'Save Changes' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
