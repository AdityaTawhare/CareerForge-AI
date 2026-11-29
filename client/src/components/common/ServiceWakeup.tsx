import { useEffect, useState } from 'react';
import { Loader2, X, Wifi } from 'lucide-react';

/**
 * Cold-start status banner for free-tier Render / HF Spaces hosting.
 * Checks /api/health on mount: if the request takes > 3s or returns 502/503/504,
 * shows a dismissible notice and polls until the backend is warm.
 */
export default function ServiceWakeup() {
  const [status, setStatus] = useState<'checking' | 'waking' | 'ready' | 'dismissed'>('checking');

  useEffect(() => {
    let active = true;
    let pollTimer: number | undefined;

    const checkHealth = async () => {
      const slowTimer = window.setTimeout(() => {
        if (active) setStatus((prev) => (prev === 'checking' ? 'waking' : prev));
      }, 3000);

      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        window.clearTimeout(slowTimer);
        if (!active) return;

        if (res.status === 502 || res.status === 503 || res.status === 504) {
          setStatus('waking');
          pollTimer = window.setTimeout(checkHealth, 4000);
          return;
        }
        setStatus('ready');
      } catch {
        window.clearTimeout(slowTimer);
        if (!active) return;
        setStatus('waking');
        pollTimer = window.setTimeout(checkHealth, 5000);
      }
    };

    checkHealth();

    return () => {
      active = false;
      if (pollTimer) window.clearTimeout(pollTimer);
    };
  }, []);

  if (status !== 'waking') return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '10px 16px',
        margin: '12px 24px 0',
        borderRadius: 'var(--radius-md)',
        background: 'rgba(245, 158, 11, 0.12)',
        border: '1px solid rgba(245, 158, 11, 0.35)',
        color: 'var(--text-primary)',
        fontSize: '0.875rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Loader2 size={16} className="animate-spin" style={{ color: 'var(--color-warning)' }} />
        <span>
          <strong>Service waking up…</strong> Free-tier backend instances sleep after 15 minutes of inactivity and usually resume in ~15 seconds.
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <Wifi size={13} /> Retrying
        </span>
        <button
          type="button"
          onClick={() => setStatus('dismissed')}
          aria-label="Dismiss service wake-up notice"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            padding: '2px',
          }}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

