import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './SkillPassport.module.css';
import p17styles from '../coach/Phase17.module.css';

interface EvidenceItem {
  type: 'resume' | 'github' | 'mock' | 'quiz' | 'self';
  source: string;
  detail: string;
  date?: string;
}

interface SkillItem {
  skillName: string;
  category: string;
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  score: number;
  evidence: EvidenceItem[];
  isVerified: boolean;
}

interface PassportData {
  totalSkills: number;
  verifiedSkills: number;
  overallScore: number;
  categories: Record<string, SkillItem[]>;
  skills: SkillItem[];
  githubConnected: boolean;
  lastUpdated?: string;
}

export default function SkillPassport() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PassportData | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  // Phase 17 — Share link
  const [shareUrl, setShareUrl]     = useState('');
  const [shareLoading, setShareLoading] = useState(false);
  const [copied, setCopied]         = useState(false);

  const loadPassport = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/profiles/skill-passport', { credentials: 'include' });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setData(json.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load Skill Passport');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPassport();
  }, []);

  const generateShareLink = async () => {
    setShareLoading(true);
    try {
      const res = await fetch('/api/passport/generate', { method: 'POST', credentials: 'include' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Failed');
      const url = `${window.location.origin}/public/passport/${d.data.token}`;
      setShareUrl(url);
    } catch (_e) { /* handle silently */ }
    finally { setShareLoading(false); }
  };

  const copyLink = () => {
    if (shareUrl) { navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '100px 20px' }}>
        <div className={styles.spinner} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>🛡️ Verified Skill Passport</h1>
            <p className={styles.subtitle}>{error || 'Unable to load Skill Passport.'}</p>
          </div>
          <button className={styles.btnPrimary} onClick={() => navigate('/app/profile')}>
            Back to Profile
          </button>
        </div>
      </div>
    );
  }

  const categoryList = ['all', ...Object.keys(data.categories || {})];

  const filteredSkills = data.skills.filter((s) => {
    if (activeCategory === 'all') return true;
    return s.category === activeCategory;
  });

  const getProfColor = (prof: string) => {
    switch (prof) {
      case 'expert': return '#10b981';
      case 'advanced': return '#6366f1';
      case 'intermediate': return '#3b82f6';
      case 'beginner': return '#f59e0b';
      default: return '#6366f1';
    }
  };

  const getEvidenceIcon = (type: string) => {
    switch (type) {
      case 'github': return '🐙';
      case 'mock': return '🎯';
      case 'quiz': return '📝';
      case 'self': return '👤';
      case 'resume':
      default: return '📄';
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>🛡️ Verified Skill Passport</h1>
          <p className={styles.subtitle}>
            Verifiable, evidence-backed proof of technical competencies from your resumes, GitHub, and mock sessions.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.btnSecondary}
            onClick={() => navigate('/app/profile')}
            id="btn-edit-profile"
          >
            👤 Edit Profile
          </button>
          <button
            className={styles.btnPrimary}
            onClick={() => navigate('/app/resume')}
            id="btn-sync-resume"
          >
            📄 Sync Resume
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(99, 102, 241, 0.12)' }}>
            🎯
          </div>
          <div>
            <div className={styles.statVal}>{data.totalSkills}</div>
            <div className={styles.statLabel}>Total Detected Skills</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(16, 185, 129, 0.12)' }}>
            ✅
          </div>
          <div>
            <div className={styles.statVal}>{data.verifiedSkills}</div>
            <div className={styles.statLabel}>Evidence-Verified Skills</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(59, 130, 246, 0.12)' }}>
            📊
          </div>
          <div>
            <div className={styles.statVal}>{data.overallScore}%</div>
            <div className={styles.statLabel}>Passport Readiness Index</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(245, 158, 11, 0.12)' }}>
            🐙
          </div>
          <div>
            <div className={styles.statVal}>
              {data.githubConnected ? 'Linked' : 'Not Linked'}
            </div>
            <div className={styles.statLabel}>GitHub Code Verification</div>
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className={styles.filterBar}>
        {categoryList.map((cat) => (
          <button
            key={cat}
            className={`${styles.filterBtn} ${activeCategory === cat ? styles.filterBtnActive : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat === 'all' ? 'All Skills' : cat}
          </button>
        ))}
      </div>

      {/* Skills Grid */}
      {filteredSkills.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No skills found in this category</h3>
          <p>Upload a resume or connect your GitHub profile to unlock your Skill Passport credentials.</p>
        </div>
      ) : (
        <div className={styles.skillsGrid}>
          {filteredSkills.map((skill, index) => {
            const color = getProfColor(skill.proficiency);
            return (
              <div key={index} className={styles.skillCard}>
                <div className={styles.cardTop}>
                  <div>
                    <h3 className={styles.skillName}>{skill.skillName}</h3>
                    <span className={styles.skillCat}>{skill.category}</span>
                  </div>
                  {skill.isVerified ? (
                    <span className={styles.badgeVerified}>✓ Verified</span>
                  ) : (
                    <span className={styles.badgeUnverified}>Self-Rated</span>
                  )}
                </div>

                {/* Proficiency Meter */}
                <div className={styles.profMeter}>
                  <div className={styles.profHeader}>
                    <span className={styles.profLevel} style={{ color }}>
                      {skill.proficiency}
                    </span>
                    <span className={styles.profScore}>{skill.score} / 100</span>
                  </div>
                  <div className={styles.barBg}>
                    <div
                      className={styles.barFill}
                      style={{
                        width: `${skill.score}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>

                {/* Evidence Proofs */}
                {skill.evidence && skill.evidence.length > 0 && (
                  <div className={styles.evidenceBox}>
                    <div className={styles.evidenceTitle}>
                      <span>Proof & Evidence ({skill.evidence.length})</span>
                    </div>
                    {skill.evidence.slice(0, 3).map((ev, i) => (
                      <div key={i} className={styles.evidenceItem}>
                        <span>{getEvidenceIcon(ev.type)}</span>
                        <span>
                          <strong>{ev.source}:</strong> {ev.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Phase 17 — Share Skill Passport */}
      <div className={p17styles.shareBox}>
        <span style={{ fontSize: '0.88rem', color: '#a0aec0' }}>🔗 Share your Skill Passport:</span>
        {shareUrl ? (
          <>
            <span className={p17styles.shareUrl}>{shareUrl}</span>
            <button className={`${p17styles.btn} ${p17styles.btnOutline}`} onClick={copyLink}>
              {copied ? '✅ Copied!' : '📋 Copy'}
            </button>
          </>
        ) : (
          <button
            className={`${p17styles.btn} ${p17styles.btnPrimary}`}
            onClick={generateShareLink}
            disabled={shareLoading}
          >
            {shareLoading ? <span className={p17styles.spinner} /> : '🔗 Generate Link'}
          </button>
        )}
        <span style={{ fontSize: '0.75rem', color: '#718096' }}>Valid 30 days · No login required to view</span>
      </div>
    </div>
  );
}
