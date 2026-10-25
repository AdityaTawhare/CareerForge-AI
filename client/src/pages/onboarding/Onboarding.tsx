import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, BookOpen, Target, Brain,
  Palette, ShieldCheck, ArrowRight, ArrowLeft, CheckCircle2, Loader2,
} from 'lucide-react';
import { useAuthStore, authApi } from '@/stores/authStore';
import { ROUTES } from '@/lib/constants';
import styles from './Onboarding.module.css';

// ─── Step definitions ─────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: 'Personal',    icon: User },
  { id: 2, label: 'Academic',    icon: BookOpen },
  { id: 3, label: 'Goals',       icon: Target },
  { id: 4, label: 'Skills',      icon: Brain },
  { id: 5, label: 'Preferences', icon: Palette },
  { id: 6, label: 'Consent',     icon: ShieldCheck },
];

const SAMPLE_ROLES   = ['Software Engineer', 'Data Scientist', 'Product Manager', 'DevOps Engineer', 'Frontend Engineer', 'Backend Engineer', 'ML Engineer', 'Full Stack Engineer'];
const SAMPLE_COMPANIES = ['Google', 'Microsoft', 'Amazon', 'Flipkart', 'Infosys', 'TCS', 'Wipro', 'Zomato', 'Swiggy', 'Meesho'];
const SAMPLE_SKILLS  = ['Data Structures', 'Algorithms', 'System Design', 'SQL', 'Python', 'Java', 'JavaScript', 'React', 'Node.js', 'Machine Learning'];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();

  const [step, setStep]     = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState<string | null>(null);

  // Form state
  const [college, setCollege]   = useState('');
  const [branch, setBranch]     = useState('');
  const [year, setYear]         = useState<number>(2);
  const [cgpa, setCgpa]         = useState<number>(7.0);
  const [backlogs, setBacklogs] = useState<number>(0);
  const [roles, setRoles]       = useState<string[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [skills, setSkills]     = useState<Record<string, number>>({});
  const [theme, setTheme]       = useState<'light' | 'dark' | 'system'>('system');
  const [terms, setTerms]       = useState(false);
  const [privacy, setPrivacy]   = useState(false);
  const [aiConsent, setAiConsent] = useState(false);

  const toggleMulti = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter(x => x !== val) : [...list, val]);
  };

  const next = () => { setError(null); setStep(s => Math.min(s + 1, 6)); };
  const back = () => { setError(null); setStep(s => Math.max(s - 1, 1)); };

  const submit = async () => {
    if (!terms || !privacy) {
      setError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authApi.submitOnboarding({
        college, branch, year,
        cgpa, backlogs,
        preferredRoles: roles,
        targetCompanies: companies,
        selfAssessedSkills: skills,
        theme, language: 'en',
        termsAccepted: terms,
        privacyAccepted: privacy,
        aiProcessing: aiConsent,
      });
      // Update local user to reflect isOnboarded
      if (user) setUser({ ...user, isOnboarded: true, preferences: { ...user.preferences, theme } });
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className={styles.page}>
      {/* ── Left: progress stepper ── */}
      <div className={styles.sidebar}>
        <div className={styles.sidebarLogo}>
          <div className={styles.logoMark}>CF</div>
          <span>CareerForge AI</span>
        </div>

        <div className={styles.steps}>
          {STEPS.map(s => {
            const Icon = s.icon;
            const state = s.id < step ? 'done' : s.id === step ? 'active' : 'pending';
            return (
              <div key={s.id} className={`${styles.stepItem} ${styles[state]}`}>
                <div className={styles.stepIcon}>
                  {state === 'done' ? <CheckCircle2 size={16} /> : <Icon size={16} />}
                </div>
                <span className={styles.stepLabel}>{s.label}</span>
              </div>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className={styles.progressTrack}>
          <motion.div
            className={styles.progressFill}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
          />
        </div>
        <p className={styles.progressText}>Step {step} of {STEPS.length}</p>
      </div>

      {/* ── Right: step content ── */}
      <div className={styles.content}>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            className={styles.stepContent}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
          >
            {step === 1 && (
              <StepPersonal
                college={college} setCollege={setCollege}
                branch={branch}   setBranch={setBranch}
                year={year}       setYear={setYear}
              />
            )}
            {step === 2 && (
              <StepAcademic
                cgpa={cgpa} setCgpa={setCgpa}
                backlogs={backlogs} setBacklogs={setBacklogs}
              />
            )}
            {step === 3 && (
              <StepGoals
                roles={roles}     toggleRole={(r: string) => toggleMulti(roles, setRoles, r)}
                companies={companies} toggleCompany={(c: string) => toggleMulti(companies, setCompanies, c)}
              />
            )}
            {step === 4 && (
              <StepSkills skills={skills} setSkills={setSkills} />
            )}
            {step === 5 && (
              <StepPreferences theme={theme} setTheme={setTheme} />
            )}
            {step === 6 && (
              <StepConsent
                terms={terms} setTerms={setTerms}
                privacy={privacy} setPrivacy={setPrivacy}
                aiConsent={aiConsent} setAiConsent={setAiConsent}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {error && (
          <motion.p className={styles.error} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {error}
          </motion.p>
        )}

        {/* Navigation buttons */}
        <div className={styles.nav}>
          {step > 1 && (
            <button className={styles.backBtn} onClick={back} disabled={loading}>
              <ArrowLeft size={16} /> Back
            </button>
          )}
          <div style={{ flex: 1 }} />
          {step < 6
            ? <button className={styles.nextBtn} onClick={next}>{STEPS[step].label} <ArrowRight size={16} /></button>
            : <button className={styles.nextBtn} onClick={submit} disabled={loading}>
                {loading
                  ? <><Loader2 size={16} className={styles.spinner} /> Saving…</>
                  : <>Complete Setup <CheckCircle2 size={16} /></>
                }
              </button>
          }
        </div>
      </div>
    </div>
  );
}

// ─── Step sub-components ──────────────────────────────────────────────────────

function StepPersonal({ college, setCollege, branch, setBranch, year, setYear }: any) {
  return (
    <div className={styles.form}>
      <h2 className={styles.stepTitle}>Tell us about yourself</h2>
      <p className={styles.stepDesc}>This helps us personalise your preparation.</p>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>College / University</span>
          <input className={styles.input} value={college} onChange={e => setCollege(e.target.value)} placeholder="e.g. Zeal College of Engineering" />
        </label>
        <label className={styles.field}>
          <span>Branch / Major</span>
          <input className={styles.input} value={branch} onChange={e => setBranch(e.target.value)} placeholder="e.g. Computer Engineering" />
        </label>
        <label className={styles.field}>
          <span>Current Year</span>
          <select className={styles.input} value={year} onChange={e => setYear(Number(e.target.value))}>
            {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}

function StepAcademic({ cgpa, setCgpa, backlogs, setBacklogs }: any) {
  return (
    <div className={styles.form}>
      <h2 className={styles.stepTitle}>Academic record</h2>
      <p className={styles.stepDesc}>Companies use these for eligibility screening.</p>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>CGPA (out of 10)</span>
          <input className={styles.input} type="number" min={0} max={10} step={0.01} value={cgpa}
            onChange={e => setCgpa(parseFloat(e.target.value))} />
        </label>
        <label className={styles.field}>
          <span>Active backlogs</span>
          <input className={styles.input} type="number" min={0} max={20} value={backlogs}
            onChange={e => setBacklogs(parseInt(e.target.value, 10))} />
        </label>
      </div>
    </div>
  );
}

function StepGoals({ roles, toggleRole, companies, toggleCompany }: any) {
  return (
    <div className={styles.form}>
      <h2 className={styles.stepTitle}>Your goals</h2>
      <p className={styles.stepDesc}>Select all that apply — you can update these later.</p>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Target roles</h3>
        <div className={styles.chips}>
          {SAMPLE_ROLES.map(r => (
            <button key={r} type="button"
              className={`${styles.chip} ${roles.includes(r) ? styles.chipActive : ''}`}
              onClick={() => toggleRole(r)}>{r}</button>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Dream companies</h3>
        <div className={styles.chips}>
          {SAMPLE_COMPANIES.map(c => (
            <button key={c} type="button"
              className={`${styles.chip} ${companies.includes(c) ? styles.chipActive : ''}`}
              onClick={() => toggleCompany(c)}>{c}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepSkills({ skills, setSkills }: any) {
  const rate = (skill: string, val: number) => setSkills((prev: Record<string, number>) => ({ ...prev, [skill]: val }));
  return (
    <div className={styles.form}>
      <h2 className={styles.stepTitle}>Self-assess your skills</h2>
      <p className={styles.stepDesc}>Rate yourself 1–5. Be honest — this calibrates your roadmap.</p>
      <div className={styles.skillGrid}>
        {SAMPLE_SKILLS.map(s => (
          <div key={s} className={styles.skillRow}>
            <span className={styles.skillName}>{s}</span>
            <div className={styles.stars}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button"
                  className={`${styles.star} ${(skills[s] || 0) >= n ? styles.starFilled : ''}`}
                  onClick={() => rate(s, n)}>★</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepPreferences({ theme, setTheme }: any) {
  const options = [
    { val: 'light', label: '☀️ Light', desc: 'Clean and bright' },
    { val: 'dark',  label: '🌙 Dark',  desc: 'Easy on the eyes' },
    { val: 'system',label: '💻 System',desc: 'Follow OS preference' },
  ];
  return (
    <div className={styles.form}>
      <h2 className={styles.stepTitle}>Your preferences</h2>
      <p className={styles.stepDesc}>Personalise how CareerForge looks for you.</p>
      <div className={styles.themeGrid}>
        {options.map(o => (
          <button key={o.val} type="button"
            className={`${styles.themeCard} ${theme === o.val ? styles.themeActive : ''}`}
            onClick={() => setTheme(o.val)}>
            <span className={styles.themeLabel}>{o.label}</span>
            <span className={styles.themeDesc}>{o.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepConsent({ terms, setTerms, privacy, setPrivacy, aiConsent, setAiConsent }: any) {
  return (
    <div className={styles.form}>
      <h2 className={styles.stepTitle}>Almost done!</h2>
      <p className={styles.stepDesc}>Please review and accept to activate your account.</p>
      <div className={styles.consentList}>
        {[
          { checked: terms, set: setTerms, label: 'I accept the Terms of Service', required: true },
          { checked: privacy, set: setPrivacy, label: 'I accept the Privacy Policy', required: true },
          { checked: aiConsent, set: setAiConsent, label: 'I allow CareerForge AI to process my resume and activity data for personalised insights', required: false },
        ].map(item => (
          <label key={item.label} className={styles.consentItem}>
            <input type="checkbox" checked={item.checked} onChange={e => item.set(e.target.checked)} />
            <span>{item.label}{item.required && <span className={styles.required}> *</span>}</span>
          </label>
        ))}
      </div>
      <p className={styles.consentNote}>
        * Required. Your data is never sold. You can delete your account and all data at any time from Settings → Privacy Center.
      </p>
    </div>
  );
}
