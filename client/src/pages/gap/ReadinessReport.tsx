import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './ReadinessReport.module.css';

interface SectionScore {
  label:   string;
  score:   number;
  weight:  number;
  emoji:   string;
}

const SECTION_META: Record<string, { label: string; emoji: string; tip: string }> = {
  resume:    { label: 'Resume Match',     emoji: '📄', tip: 'How well your resume matches the JD must-have skills and tools.' },
  technical: { label: 'Technical Skills', emoji: '💻', tip: 'Your coverage of technical round topics (DSA, System Design, etc.).' },
  aptitude:  { label: 'Aptitude',         emoji: '🧮', tip: 'Coverage of aptitude test topics (Quant, Reasoning, Verbal).' },
  hr:        { label: 'HR / Soft Skills', emoji: '🤝', tip: 'Communication, leadership, teamwork, and behavioural skills.' },
  projects:  { label: 'Project Evidence', emoji: '🏗',  tip: 'Evidence from your GitHub / portfolio projects.' },
};

function Ring({ score }: { score: number }) {
  const r   = 54;
  const circ = 2 * Math.PI * r;
  const dash = circ * (score / 100);
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" />
      <circle
        cx="70" cy="70" r={r} fill="none"
        stroke={color} strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circ}`}
        strokeDashoffset={circ / 4}
        style={{ transition: 'stroke-dasharray 1s ease' }}
      />
      <text x="70" y="65" textAnchor="middle" fontSize="28" fontWeight="800" fill={color}>{score}</text>
      <text x="70" y="85" textAnchor="middle" fontSize="12" fill="rgba(255,255,255,0.5)">/ 100</text>
    </svg>
  );
}

export default function ReadinessReport() {
  const navigate = useNavigate();
  const [loading,  setLoading]  = useState(true);
  const [report,   setReport]   = useState<any>(null);
  const [error,    setError]    = useState('');
  const [hovered,  setHovered]  = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res  = await fetch('/api/gap/me', { credentials: 'include' });
      const json = await res.json();
      if (json.success) setReport(json.data.report);
      else setError('No readiness report found. Run Gap Analysis first.');
    } catch {
      setError('Failed to load report.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>Loading readiness report...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>🏆 Readiness Report</h1>
        <div className={styles.error}>{error || 'No data available'}</div>
        <button className={styles.btnPrimary} onClick={() => navigate('/app/gap')} id="btn-go-gap">
          ← Run Gap Analysis
        </button>
      </div>
    );
  }

  const overall: number = report.overallMatch || 0;
  const sectionScores: Record<string, number> = report.sectionScores || {};
  const isReady = overall >= 75;

  const sections: SectionScore[] = Object.entries(sectionScores).map(([key, val]) => ({
    label:  SECTION_META[key]?.label  || key,
    score:  val as number,
    weight: key === 'resume' ? 25 : key === 'technical' ? 25 : key === 'aptitude' ? 15 : key === 'hr' ? 15 : 20,
    emoji:  SECTION_META[key]?.emoji  || '📊',
  }));

  const scoreColor = (s: number) => s >= 75 ? '#10b981' : s >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>🏆 Readiness Report</h1>
          <p className={styles.subtitle}>
            Transparent readiness formula with per-section breakdown and next steps.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className={styles.btnOutline} onClick={() => navigate('/app/gap')} id="btn-back-gap">
            ← Gap Analysis
          </button>
          <button className={styles.btnPrimary} onClick={() => navigate('/app/roadmap')} id="btn-to-roadmap">
            View Roadmap →
          </button>
        </div>
      </div>

      {/* Readiness Ring + Verdict */}
      <div className={styles.verdictCard}>
        <div className={styles.ringArea}>
          <Ring score={overall} />
          <div className={styles.ringLabel}>
            {isReady ? 'Ready to Apply ✅' : overall >= 50 ? 'Getting There 🔄' : 'Needs Work 📚'}
          </div>
        </div>
        <div className={styles.verdictDetails}>
          <h2 className={styles.verdictTitle}>
            {isReady ? '🎉 You\'re Interview-Ready!' : '📈 Keep Preparing'}
          </h2>
          <p className={styles.verdictDesc}>
            {isReady
              ? `Your overall readiness score of ${overall}% meets the threshold of 75%. You're ready to apply and prepare for interviews.`
              : `Your current readiness score is ${overall}%. Focus on the sections below to reach the 75% threshold.`}
          </p>
          <div className={styles.thresholdBar}>
            <div className={styles.thresholdTrack}>
              <div
                className={styles.thresholdFill}
                style={{ width: `${overall}%`, background: scoreColor(overall) }}
              />
              <div className={styles.thresholdMarker} style={{ left: '75%' }}>
                <span className={styles.thresholdLabel}>75% threshold</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section cards */}
      <h2 className={styles.sectionTitle}>📐 Breakdown by Section</h2>
      <div className={styles.sectionGrid}>
        {sections.map((sec) => {
          const meta = SECTION_META[Object.keys(SECTION_META).find(k => SECTION_META[k].label === sec.label) || ''];
          const col  = scoreColor(sec.score);
          return (
            <div
              key={sec.label}
              className={`${styles.sectionCard} ${hovered === sec.label ? styles.sectionCardHovered : ''}`}
              onMouseEnter={() => setHovered(sec.label)}
              onMouseLeave={() => setHovered(null)}
              style={{ '--accent': col } as any}
            >
              <div className={styles.sectionEmoji}>{sec.emoji}</div>
              <div className={styles.sectionInfo}>
                <div className={styles.sectionLabel}>{sec.label}</div>
                <div className={styles.sectionWeight}>Weight: {sec.weight}%</div>
              </div>
              <div className={styles.sectionScore} style={{ color: col }}>{sec.score}%</div>
              <div className={styles.sectionBarWrap}>
                <div className={styles.sectionBar}>
                  <div className={styles.sectionBarFill} style={{ width: `${sec.score}%`, background: col }} />
                </div>
              </div>
              {hovered === sec.label && meta && (
                <div className={styles.sectionTooltip}>{meta.tip}</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Formula */}
      <div className={styles.formulaCard}>
        <h3 className={styles.formulaTitle}>🧮 Transparent Formula</h3>
        <div className={styles.formulaText}>
          ReadinessScore = <span style={{ color: '#6366f1' }}>0.25 × resumeMatch</span> +&nbsp;
          <span style={{ color: '#3b82f6' }}>0.25 × technicalCoverage</span> +&nbsp;
          <span style={{ color: '#f59e0b' }}>0.15 × aptitudeCoverage</span> +&nbsp;
          <span style={{ color: '#ec4899' }}>0.15 × hrCoverage</span> +&nbsp;
          <span style={{ color: '#10b981' }}>0.20 × projectEvidence</span>
        </div>
        <p className={styles.formulaNote}>
          Minimum per-round threshold: 60% · Overall pass threshold: 75%
        </p>
      </div>

      {/* Recommendations */}
      {report.recommendations?.length > 0 && (
        <div className={styles.recsCard}>
          <h3 className={styles.recsTitle}>💡 Next Steps to Improve Readiness</h3>
          <div className={styles.recsList}>
            {report.recommendations.map((rec: string, i: number) => (
              <div key={i} className={styles.recItem}>
                <span className={styles.recNum}>{i + 1}</span>
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
