import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styles from '../coach/Phase17.module.css';

interface SkillItem {
  skillName: string;
  proficiency: string;
  score: number;
  isVerified: boolean;
  category: string;
}

interface MockRow {
  type: string;
  overallScore: number;
  date: string;
}

interface PassportPublicData {
  name: string;
  college: string;
  branch: string;
  year: number | null;
  headline: string;
  bio: string;
  skills: SkillItem[];
  mockSummary: MockRow[];
  linkedIn: string;
  github: string;
  portfolio: string;
  passportScore: number;
  lastUpdated: string;
}

export default function PublicPassport() {
  const { token } = useParams<{ token: string }>();
  const [data, setData]       = useState<PassportPublicData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/passport/${token}`);
        const d   = await res.json();
        if (!res.ok) throw new Error(d.message || 'Not found');
        setData(d.data);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally { setLoading(false); }
    })();
  }, [token]);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '100px 20px', background: '#0f172a', minHeight: '100vh' }}>
      <div className={styles.spinner} />
    </div>
  );

  if (error || !data) return (
    <div style={{ background: '#0f172a', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', color: '#fc814a' }}>
        <h2>{error || 'Passport not found'}</h2>
        <p style={{ color: '#718096' }}>This link may have expired or is invalid.</p>
      </div>
    </div>
  );

  const initials = data.name ? data.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : '?';
  const verified = data.skills.filter(s => s.isVerified);
  const selfRated = data.skills.filter(s => !s.isVerified);

  return (
    <div style={{ background: '#0f172a', minHeight: '100vh', padding: '2rem 1rem' }}>
      <div className={styles.passportCard}>
        {/* Header */}
        <div className={styles.passportHeader}>
          <div className={styles.passportAvatar}>{initials}</div>
          <div>
            <div className={styles.passportName}>{data.name}</div>
            <div className={styles.passportMeta}>
              {[data.college, data.branch, data.year ? `Year ${data.year}` : ''].filter(Boolean).join(' · ')}
            </div>
            {data.headline && <div style={{ fontSize: '0.88rem', color: '#a0aec0', marginTop: '0.25rem' }}>{data.headline}</div>}
            <div className={styles.passportLinks}>
              {data.linkedIn && <a href={data.linkedIn} className={styles.passportLink} target="_blank" rel="noreferrer">🔗 LinkedIn</a>}
              {data.github && <a href={data.github} className={styles.passportLink} target="_blank" rel="noreferrer">🐙 GitHub</a>}
              {data.portfolio && <a href={data.portfolio} className={styles.passportLink} target="_blank" rel="noreferrer">🌐 Portfolio</a>}
            </div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#48bb78' }}>{data.passportScore}%</div>
            <div style={{ fontSize: '0.75rem', color: '#718096' }}>Passport Score</div>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Total Skills', val: data.skills.length },
            { label: 'Verified Skills', val: verified.length },
            { label: 'Mock Sessions', val: data.mockSummary.length },
          ].map(s => (
            <div key={s.label} style={{ background: '#1a202c', border: '1px solid #2d3748', borderRadius: '0.6rem', padding: '0.75rem 1rem', flex: '1 1 100px', textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
              <div style={{ fontSize: '0.75rem', color: '#718096' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Verified Skills */}
        {verified.length > 0 && (
          <div className={styles.section}>
            <h3>✅ Verified Skills</h3>
            <div className={styles.skillChipGrid}>
              {verified.map((s, i) => (
                <span key={i} className={`${styles.skillChip} ${styles.chipVerified}`}>
                  ✓ {s.skillName} <span style={{ opacity: 0.7 }}>({s.proficiency})</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Self-rated Skills */}
        {selfRated.length > 0 && (
          <div className={styles.section}>
            <h3>🏷️ Self-Rated Skills</h3>
            <div className={styles.skillChipGrid}>
              {selfRated.map((s, i) => (
                <span key={i} className={`${styles.skillChip} ${styles.chipSelf}`}>
                  {s.skillName}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Mock Summary */}
        {data.mockSummary.length > 0 && (
          <div className={styles.section}>
            <h3>🎯 Mock Interview Performance</h3>
            {data.mockSummary.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid #2d3748', fontSize: '0.88rem', color: '#a0aec0' }}>
                <span>{m.type || 'Mock'}</span>
                <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{m.overallScore ?? 'Pending'}/100</span>
                <span>{m.date ? new Date(m.date).toLocaleDateString() : ''}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ fontSize: '0.75rem', color: '#4a5568', textAlign: 'center', marginTop: '1rem' }}>
          Generated by CareerForge AI · Last updated: {data.lastUpdated ? new Date(data.lastUpdated).toLocaleDateString() : 'N/A'}
        </div>
      </div>
    </div>
  );
}

