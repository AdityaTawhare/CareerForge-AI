import { useState, useCallback, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Sun, Moon, Bell, Search, Menu } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import CommandPalette from './CommandPalette';
import styles from './TopBar.module.css';

interface TopBarProps {
  onMenuClick?: () => void;
}

/** Generate breadcrumb labels from pathname */
function useBreadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.replace('/app/', '').split('/').filter(Boolean);
  return parts.map((part, i) => ({
    label: part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' '),
    href:  '/app/' + parts.slice(0, i + 1).join('/'),
    isLast: i === parts.length - 1,
  }));
}

export default function TopBar({ onMenuClick }: TopBarProps) {
  const { isDark, toggleTheme } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const breadcrumbs = useBreadcrumbs();
  // Notifications
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen]     = useState(false);
  const [notifications, setNotifications] = useState<{ _id: string; title: string; message: string; isRead: boolean; createdAt: string }[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const res = await fetch('/api/notifications', { credentials: 'include' });
        if (!res.ok) return;
        const d = await res.json();
        setUnreadCount(d.data?.unreadCount ?? 0);
        setNotifications(d.data?.notifications ?? []);
      } catch (_e) { /* not logged in */ }
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 60000); // poll every 60s
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    await fetch('/api/notifications/read-all', { method: 'PUT', credentials: 'include' });
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const openPalette = useCallback(() => setPaletteOpen(true), []);
  useKeyboardShortcut('k', openPalette, { ctrlKey: true });

  return (
    <>
      <header className={styles.topbar} role="banner">
        {/* Mobile hamburger */}
        <button
          className={styles.menuBtn}
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        {/* Breadcrumbs */}
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <span className={styles.breadcrumbHome}>CareerForge</span>
          {breadcrumbs.map(({ label, isLast }) => (
            <span key={label}>
              <span className={styles.breadcrumbSep} aria-hidden="true">/</span>
              <span className={isLast ? styles.breadcrumbCurrent : styles.breadcrumbLink}>
                {label}
              </span>
            </span>
          ))}
        </nav>

        <div className={styles.actions}>
          {/* Command palette trigger */}
          <button
            id="cmd-palette-trigger"
            className={styles.searchBtn}
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette (Ctrl+K)"
          >
            <Search size={16} />
            <span className={styles.searchLabel}>Search…</span>
            <kbd className={styles.kbd}>Ctrl K</kbd>
          </button>

          {/* Notifications */}
          <div ref={notifRef} style={{ position: 'relative' }}>
            <button
              className={styles.iconBtn}
              aria-label="View notifications"
              onClick={() => setNotifOpen(o => !o)}
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span style={{ position: 'absolute', top: 2, right: 2, background: '#fc814a', color: '#fff', borderRadius: '999px', fontSize: '0.65rem', padding: '1px 4px', fontWeight: 700, lineHeight: 1 }}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div style={{ position: 'absolute', right: 0, top: '110%', width: '320px', background: '#1a202c', border: '1px solid #2d3748', borderRadius: '0.75rem', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', zIndex: 1000, maxHeight: '400px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #2d3748', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} style={{ fontSize: '0.75rem', color: '#667eea', background: 'none', border: 'none', cursor: 'pointer' }}>
                      Mark all read
                    </button>
                  )}
                </div>
                <div style={{ overflowY: 'auto', flex: 1 }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '1.5rem', textAlign: 'center', color: '#718096', fontSize: '0.88rem' }}>No notifications</div>
                  ) : (
                    notifications.slice(0, 10).map(n => (
                      <div key={n._id} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #2d3748', background: n.isRead ? 'transparent' : 'rgba(102,126,234,0.07)' }}>
                        <div style={{ fontWeight: n.isRead ? 400 : 600, fontSize: '0.88rem', marginBottom: '0.2rem' }}>{n.title}</div>
                        <div style={{ fontSize: '0.8rem', color: '#a0aec0' }}>{n.message}</div>
                        <div style={{ fontSize: '0.72rem', color: '#718096', marginTop: '0.2rem' }}>{new Date(n.createdAt).toLocaleString()}</div>
                      </div>
                    ))
                  )}
                </div>
                <div style={{ padding: '0.5rem 1rem', borderTop: '1px solid #2d3748' }}>
                  <Link to="/app/settings" style={{ fontSize: '0.78rem', color: '#667eea' }} onClick={() => setNotifOpen(false)}>
                    Notification settings →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            id="theme-toggle"
            className={styles.iconBtn}
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Avatar */}
          <button className={styles.avatar} aria-label="Open user menu">
            <span aria-hidden="true">AM</span>
          </button>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
