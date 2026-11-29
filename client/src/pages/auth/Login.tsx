import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { useAuthStore, authApi } from '@/stores/authStore';
import styles from './Auth.module.css';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);

  const [showPwd, setShowPwd] = useState(false);
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]     = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: Location })?.from?.pathname || ROUTES.DASHBOARD;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await authApi.login({ email, password });
      setUser(user);
      navigate(user.isOnboarded ? from : ROUTES.ONBOARDING, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      {/* ── Left panel ───────────────────────────────── */}
      <div className={styles.left}>
        <div className={styles.brand}>
          <Link to={ROUTES.HOME} className={styles.logo}>
            <div className={styles.logoIcon}><Zap size={18} /></div>
            CareerForge AI
          </Link>
        </div>
        <div className={styles.quoteBlock}>
          <blockquote className={styles.quote}>
            "I went from 0 structured prep to a Google offer in 8 weeks. CareerForge showed me exactly what to fix."
          </blockquote>
          <cite className={styles.citeAuthor}>— Priya Sharma, BITS Pilani → Google L4</cite>
        </div>
      </div>

      {/* ── Right panel (form) ────────────────────────── */}
      <motion.div
        className={styles.right}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <h1 className={styles.heading}>Welcome back</h1>
          <p className={styles.subheading}>Sign in to continue your preparation journey.</p>

          {error && (
            <motion.div
              className={styles.errorBanner}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertCircle size={15} />
              {error}
            </motion.div>
          )}

          <div className={styles.fields}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Email</span>
              <div className={styles.inputWrap}>
                <Mail size={16} className={styles.inputIcon} />
                <input
                  id="login-email"
                  className={styles.input}
                  type="email"
                  placeholder="you@college.edu"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Password</span>
              <div className={styles.inputWrap}>
                <Lock size={16} className={styles.inputIcon} />
                <input
                  id="login-password"
                  className={styles.input}
                  type={showPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPwd(v => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          </div>

          <button
            id="login-submit"
            className={styles.submitBtn}
            disabled={loading}
            type="submit"
          >
            {loading
              ? <><Loader2 size={16} className={styles.spinner} /> Signing in…</>
              : <>Sign in <ArrowRight size={16} /></>
            }
          </button>

          <button
            type="button"
            onClick={() => {
              setEmail('demo@careerforge.ai');
              setPassword('Demo1234!');
              setError(null);
            }}
            style={{
              width: '100%',
              marginTop: '8px',
              padding: '9px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-secondary)',
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            Fill Demo Student Credentials (demo@careerforge.ai)
          </button>

          <p className={styles.switchText}>
            Don't have an account?{' '}
            <Link to={ROUTES.SIGNUP} className={styles.switchLink}>Create one free</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
