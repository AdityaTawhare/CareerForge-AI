import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './StudentProfile.module.css';

interface TopRepo {
  name: string;
  description: string;
  language: string;
  stars: number;
  url: string;
}

interface StudentProfileData {
  user: {
    _id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
  };
  profile: {
    college: string;
    branch: string;
    year: number | null;
    cgpa: number | null;
    headline: string;
    bio: string;
    location: string;
    linkedIn: string;
    github: string;
    portfolio: string;
    skillsWithEvidence?: Array<{
      skillName: string;
      category: string;
      proficiency: string;
      score: number;
      isVerified: boolean;
    }>;
    githubData?: {
      username: string;
      publicRepos: number;
      languages: string[];
      topRepos: TopRepo[];
      importedAt: string;
    };
  };
  latestResume?: {
    _id: string;
    label: string;
    version: number;
    atsScore: number | null;
    updatedAt: string;
  };
}

export default function StudentProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importingGit, setImportingGit] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [data, setData] = useState<StudentProfileData | null>(null);
  const [githubInput, setGithubInput] = useState('');

  // Form state
  const [form, setForm] = useState({
    headline: '',
    bio: '',
    college: '',
    branch: '',
    year: '',
    cgpa: '',
    location: '',
    linkedIn: '',
    github: '',
    portfolio: '',
  });

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/profiles/me', { credentials: 'include' });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);

      setData(json.data);
      const p = json.data.profile;
      setForm({
        headline: p.headline || '',
        bio: p.bio || '',
        college: p.college || '',
        branch: p.branch || '',
        year: p.year ? String(p.year) : '',
        cgpa: p.cgpa ? String(p.cgpa) : '',
        location: p.location || '',
        linkedIn: p.linkedIn || '',
        github: p.github || '',
        portfolio: p.portfolio || '',
      });
      if (p.githubData?.username) {
        setGithubInput(p.githubData.username);
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to load profile' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...form,
          year: form.year ? parseInt(form.year) : null,
          cgpa: form.cgpa ? parseFloat(form.cgpa) : null,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setMsg({ type: 'success', text: 'Profile successfully updated!' });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to save changes' });
    } finally {
      setSaving(false);
    }
  };

  const handleGitHubImport = async () => {
    if (!githubInput.trim()) {
      setMsg({ type: 'error', text: 'Please enter a GitHub username.' });
      return;
    }
    setImportingGit(true);
    setMsg(null);
    try {
      const res = await fetch('/api/profiles/github-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ githubUsername: githubInput }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setMsg({
        type: 'success',
        text: `GitHub connected! Imported ${json.data.githubData.languages.length} languages and updated your Skill Passport.`,
      });
      await loadProfile();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'GitHub import failed' });
    } finally {
      setImportingGit(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 20px' }}>
        <div className={styles.spinner} />
      </div>
    );
  }

  const user = data?.user;
  const profile = data?.profile;
  const github = profile?.githubData;
  const skills = profile?.skillsWithEvidence || [];

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Student Profile & Evidence</h1>
          <p className={styles.subtitle}>
            Your unified academic background, verified skill evidence, and development portfolio.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.btnSecondary}
            onClick={() => navigate('/app/profile/passport')}
            id="btn-view-passport"
          >
            🛡️ View Skill Passport
          </button>
          <button
            className={styles.btnPrimary}
            onClick={handleSave}
            disabled={saving}
            id="btn-save-profile"
          >
            {saving ? 'Saving...' : '💾 Save Profile'}
          </button>
        </div>
      </div>

      {msg && (
        <div className={msg.type === 'success' ? styles.msgSuccess : styles.msgError}>
          {msg.text}
        </div>
      )}

      <div className={styles.grid}>
        {/* Left Column: Profile Form */}
        <div>
          <div className={styles.card}>
            <div className={styles.userBanner}>
              <div className={styles.avatar}>
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <h2 className={styles.userName}>{user?.name}</h2>
                <p className={styles.userEmail}>{user?.email}</p>
                <p className={styles.userHeadline}>
                  {form.headline || 'Add a professional headline...'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSave}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Headline</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="e.g. Full-Stack Engineer | CS Student @ Stanford"
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Bio / Summary</label>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  placeholder="Tell recruiters about your interests, passions, and background..."
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>College / University</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. MIT, IIT Bombay"
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Degree & Branch</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. B.Tech Computer Science"
                    value={form.branch}
                    onChange={(e) => setForm({ ...form, branch: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Graduation Year</label>
                  <input
                    type="number"
                    className={styles.input}
                    placeholder="2026"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>CGPA / GPA (out of 10 or 4.0)</label>
                  <input
                    type="number"
                    step="0.01"
                    className={styles.input}
                    placeholder="8.9"
                    value={form.cgpa}
                    onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Location</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="San Francisco, CA"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Portfolio / Website</label>
                  <input
                    type="url"
                    className={styles.input}
                    placeholder="https://myportfolio.dev"
                    value={form.portfolio}
                    onChange={(e) => setForm({ ...form, portfolio: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>LinkedIn Profile</label>
                  <input
                    type="url"
                    className={styles.input}
                    placeholder="https://linkedin.com/in/username"
                    value={form.linkedIn}
                    onChange={(e) => setForm({ ...form, linkedIn: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>GitHub Profile</label>
                  <input
                    type="url"
                    className={styles.input}
                    placeholder="https://github.com/username"
                    value={form.github}
                    onChange={(e) => setForm({ ...form, github: e.target.value })}
                  />
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: GitHub & Skill Passport Cards */}
        <div>
          {/* GitHub Import Card */}
          <div className={styles.githubCard}>
            <div className={styles.githubHeader}>
              <h3 className={styles.cardTitle} style={{ margin: 0 }}>
                🐙 GitHub Sync
              </h3>
              {github?.username && (
                <span className={styles.repoBadge}>{github.publicRepos} Repos</span>
              )}
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '12px' }}>
              Import public repos to verify coding competencies and back your skills with repository evidence.
            </p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <input
                type="text"
                className={styles.input}
                style={{ flex: 1, padding: '8px 12px' }}
                placeholder="GitHub username"
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                id="input-github-username"
              />
              <button
                type="button"
                className={styles.btnPrimary}
                style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                onClick={handleGitHubImport}
                disabled={importingGit}
                id="btn-import-github"
              >
                {importingGit ? 'Syncing...' : 'Sync'}
              </button>
            </div>

            {github?.languages && github.languages.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Verified Code Languages:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {github.languages.map((l, i) => (
                    <span key={i} className={styles.langPill}>{l}</span>
                  ))}
                </div>
              </div>
            )}

            {github?.topRepos && github.topRepos.length > 0 && (
              <div className={styles.repoList}>
                {github.topRepos.slice(0, 3).map((r, i) => (
                  <div key={i} className={styles.repoItem}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className={styles.repoName}>
                      {r.name}
                    </a>
                    <span className={styles.repoDesc}>{r.description}</span>
                    <div className={styles.repoMeta}>
                      <span>{r.language}</span>
                      <span>★ {r.stars}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Skill Passport Sneak Peek Card */}
          <div className={styles.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 className={styles.cardTitle} style={{ margin: 0 }}>
                🛡️ Skill Passport
              </h3>
              <button
                className={styles.btnSecondary}
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={() => navigate('/app/profile/passport')}
              >
                Expand
              </button>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '14px' }}>
              {skills.length} skills backed by resume, project, or GitHub evidence.
            </p>

            <div className={styles.skillTags}>
              {skills.slice(0, 10).map((s, idx) => (
                <div key={idx} className={styles.skillBadge}>
                  <span>{s.skillName}</span>
                  <span className={styles.skillProf}>{s.proficiency}</span>
                </div>
              ))}
              {skills.length === 0 && (
                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                  Upload a resume or sync GitHub to populate verified skills.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
