import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Mail, Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { useAuthStore, authApi } from '@/stores/authStore';
import styles from './Auth.module.css';

export default function Signup() {
  const navigate  = useNavigate();
  const setUser   = useAuthStore((s) => s.setUser);

  const [showPwd, setShowPwd]       = useState(false);
  const [firstName, setFirstName]   = useState('');
  const [lastName, setLastName]     = useState('');
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [error, setError]           = useState<string | null>(null);
  const [loading, setLoading]       = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name.');
      return;
    }
    setLoading(true);
    try {
      const user = await authApi.signup({ firstName, lastName, email, password });
      setUser(user);
      navigate(ROUTES.ONBOARDING, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Signup failed');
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
          <div className={styles.featureList}>
            {[
              'AI-powered gap analysis in minutes',
              'Company-specific preparation roadmap',
              'Round-wise mock interviews with feedback',
              '100% free — no credit card needed',
            ].map(f => (
              <div key={f} className={styles.featureItem}>
                <span className={styles.check}>✓</span>
                {f}
              </div>
            ))}
          </div>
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
          <h1 className={styles.heading}>Create your account</h1>
          <p className={styles.subheading}>Start your placement journey in 60 seconds.</p>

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
            {/* First + Last name row */}
            <div className={styles.nameRow}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>First name</span>
                <div className={styles.inputWrap}>
                  <User size={16} className={styles.inputIcon} />
                  <input
                    id="signup-firstname"
                    className={styles.input}
                    type="text"
                    placeholder="Arjun"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Last name</span>
                <div className={styles.inputWrap}>
                  <input
                    id="signup-lastname"
                    className={styles.input}
                    type="text"
                    placeholder="Mehta"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    style={{ paddingLeft: '0.875rem' }}
                  />
                </div>
              </label>
            </div>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>College email</span>
              <div className={styles.inputWrap}>
                <Mail size={16} className={styles.inputIcon} />
                <input
                  id="signup-email"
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
                  id="signup-password"
                  className={styles.input}
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Min. 8 chars + 1 uppercase + 1 number"
                  autoComplete="new-password"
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

          <p className={styles.terms}>
            By creating an account you agree to our{' '}
            <a href="#" className={styles.switchLink}>Terms</a> and{' '}
            <a href="#" className={styles.switchLink}>Privacy Policy</a>.
          </p>

          <button id="signup-submit" className={styles.submitBtn} disabled={loading} type="submit">
            {loading
              ? <><Loader2 size={16} className={styles.spinner} /> Creating account…</>
              : <>Create free account <ArrowRight size={16} /></>
            }
          </button>

          <p className={styles.switchText}>
            Already have an account?{' '}
            <Link to={ROUTES.LOGIN} className={styles.switchLink}>Sign in</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
