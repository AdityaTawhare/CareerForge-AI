import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './GapReport.module.css';
import SkillRadarChart from '@/components/charts/RadarChart';
import KnowledgeGraph  from '@/components/charts/KnowledgeGraph';

interface SectionScores {
  resume:    number;
  technical: number;
  aptitude:  number;
  hr:        number;
  projects:  number;
}

interface Readiness {
  overallMatch:  number;
  sectionScores: SectionScores;
  formula:       string;
}

interface SkillMatch {
  matched:  string[];
  missing:  string[];
  coverage: number;
}

interface GapData {
  readiness:        Readiness;
  mustHaveMatch:    SkillMatch;
  niceToHaveMatch:  SkillMatch;
  roundGaps:        Array<{
    roundName:  string;
    roundType:  string;
    coverage:   number;
    gaps:       Array<{ skill: string; severity: string }>;
  }>;
  eligibilityFlags: Array<{ type: string; message: string; severity: string }>;
  isEligible:       boolean;
  strengths:        string[];
  weaknesses:       string[];
  recommendations:  string[];
  graphData:        any;
  company:          { name: string; industry: string } | null;
}

function scoreColor(score: number) {
  if (score >= 75) return styles.scoreGreen;
  if (score >= 50) return styles.scoreYellow;
  return styles.scoreRed;
}

function barColor(score: number) {
  if (score >= 75) return '#10b981';
  if (score >= 50) return '#f59e0b';
  return '#ef4444';
}

function coverageClass(n: number) {
  if (n >= 75) return styles.coverageHigh;
  if (n >= 50) return styles.coverageMed;
  return styles.coverageLow;
}

const SECTION_LABELS: Record<string, string> = {
  resume:    'Resume Match',
  technical: 'Technical',
  aptitude:  'Aptitude',
  hr:        'HR / Soft Skills',
  projects:  'Project Evidence',
};



export default function GapReport() {
  const navigate = useNavigate();
  const [loading,   setLoading]   = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [data,      setData]      = useState<GapData | null>(null);
  const [error,     setError]     = useState('');

  // Try to load existing report on mount
  useEffect(() => {
    loadExistingReport();
  }, []);

  const loadExistingReport = async () => {
    setLoading(true);
    try {
      const res  = await fetch('/api/gap/me', { credentials: 'include' });
      const json = await res.json();
      if (json.success) setData(json.data.report as any);
    } catch {
      // No existing report — that's fine
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const res  = await fetch('/api/gap/analyze', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Analysis failed');
      setData(json.data);
    } catch (err: any) {
      setError(err.message || 'Gap analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>Loading gap report...</p>
      </div>
    );
  }

  const readiness = data?.readiness;
  const overall   = readiness?.overallMatch ?? (data as any)?.overallMatch ?? 0;

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>📊 Gap Analysis Report</h1>
          <p className={styles.subtitle}>
            {data?.company ? `Target: ${data.company.name}` : 'Resume ↔ JD skill gap analysis with readiness score.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className={styles.btnPrimary}
            onClick={handleAnalyze}
            disabled={analyzing}
            id="btn-run-analysis"
          >
            {analyzing ? <><div className={styles.spinnerSm} /> Analyzing...</> : data ? '🔄 Re-Analyze' : '🚀 Run Analysis'}
          </button>
          {data && (
            <button
              className={styles.btnOutline}
              onClick={() => navigate('/app/roadmap')}
              id="btn-go-roadmap"
            >
              View Roadmap →
            </button>
          )}
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {/* No data yet */}
      {!data && !analyzing && (
        <div className={styles.analyzeBanner}>
          <div className={styles.analyzeIcon}>🎯</div>
          <h2 className={styles.analyzeTitle}>Run Your Gap Analysis</h2>
          <p className={styles.analyzeSubtitle}>
            We'll compare your skills and profile against the JD requirements and company round data<br />
            to compute a transparent readiness score with round-wise gaps.
          </p>
          <button className={styles.btnPrimary} onClick={handleAnalyze} id="btn-start-analysis">
            🚀 Start Analysis
          </button>
        </div>
      )}

      {data && (
        <>
          {/* Eligibility Flags */}
          {(data.eligibilityFlags || []).length > 0 && (
            <div className={styles.flagList}>
              {data.eligibilityFlags.map((flag, i) => (
                <div
                  key={i}
                  className={`${styles.flagItem} ${
                    flag.severity === 'critical' ? styles.flagCritical :
                    flag.severity === 'warning'  ? styles.flagWarning  : styles.flagInfo
                  }`}
                >
                  {flag.severity === 'critical' ? '🚫' : flag.severity === 'warning' ? '⚠️' : 'ℹ️'}
                  {flag.message}
                </div>
              ))}
            </div>
          )}

          {/* Top metrics */}
          <div className={styles.metricsRow}>
            <div className={styles.metricCard}>
              <div className={`${styles.metricValue} ${scoreColor(overall)}`}>{overall}%</div>
              <div className={styles.metricLabel}>Overall Readiness</div>
            </div>
            {readiness?.sectionScores && Object.entries(readiness.sectionScores).map(([key, val]) => (
              <div key={key} className={styles.metricCard}>
                <div className={`${styles.metricValue} ${scoreColor(val as number)}`}>{val as number}%</div>
                <div className={styles.metricLabel}>{SECTION_LABELS[key] || key}</div>
              </div>
            ))}
          </div>

          {/* Main 2-col grid */}
          <div className={styles.mainGrid}>
            {/* Readiness Breakdown */}
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>📐 Readiness Formula</h2>
              {readiness?.formula && (
                <div className={styles.formulaBox}>{readiness.formula}</div>
              )}
              <div className={styles.scoreBarList}>
                {readiness?.sectionScores && Object.entries(readiness.sectionScores).map(([key, val]) => (
                  <div key={key} className={styles.scoreBarRow}>
                    <span className={styles.scoreBarLabel}>{SECTION_LABELS[key] || key}</span>
                    <div className={styles.scoreBarTrack}>
                      <div
                        className={styles.scoreBarFill}
                        style={{ width: `${val}%`, background: barColor(val as number) }}
                      />
                    </div>
                    <span className={styles.scoreBarNum}>{val}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Must-have Skill Match */}
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>🎯 Must-Have Skills</h2>
              {data.mustHaveMatch?.matched?.length > 0 && (
                <div className={styles.tagSection}>
                  <div className={styles.tagSectionLabel}>✅ You Have ({data.mustHaveMatch.matched.length})</div>
                  <div className={styles.tagList}>
                    {data.mustHaveMatch.matched.map((s, i) => (
                      <span key={i} className={styles.tagMatch}>{s}</span>
                    ))}
                  </div>
                </div>
              )}
              {data.mustHaveMatch?.missing?.length > 0 && (
                <div className={styles.tagSection}>
                  <div className={styles.tagSectionLabel}>❌ Missing ({data.mustHaveMatch.missing.length})</div>
                  <div className={styles.tagList}>
                    {data.mustHaveMatch.missing.map((s, i) => (
                      <span key={i} className={styles.tagMissing}>{s}</span>
                    ))}
                  </div>
                </div>
              )}
              {(!data.mustHaveMatch?.matched?.length && !data.mustHaveMatch?.missing?.length) && (
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem' }}>
                  No JD skills to compare. Add a Job Description from the Target page.
                </p>
              )}
            </div>

            {/* Round-wise Gaps */}
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>🗓 Round-wise Coverage</h2>
              {(data.roundGaps || []).length === 0 && (
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem' }}>
                  No round data available. Select a company with rounds in Target Selection.
                </p>
              )}
              <div className={styles.roundGapList}>
                {(data.roundGaps || []).map((rg, i) => (
                  <div key={i} className={styles.roundGapItem}>
                    <div className={styles.roundGapHeader}>
                      <span className={styles.roundGapName}>{rg.roundName}</span>
                      <span className={`${styles.roundGapCoverage} ${coverageClass(rg.coverage)}`}>
                        {rg.coverage}%
                      </span>
                    </div>
                    <div className={styles.miniBar}>
                      <div
                        className={styles.miniBarFill}
                        style={{ width: `${rg.coverage}%`, background: barColor(rg.coverage) }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>⚡ Strengths & Gaps</h2>
              {data.strengths?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div className={styles.tagSectionLabel}>💪 Strengths</div>
                  <div className={styles.swList}>
                    {data.strengths.map((s, i) => (
                      <div key={i} className={styles.swItem}>
                        <span className={styles.swItemIcon}>✅</span>
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {data.weaknesses?.length > 0 && (
                <div>
                  <div className={styles.tagSectionLabel}>⚠️ Gaps</div>
                  <div className={styles.swList}>
                    {data.weaknesses.map((w, i) => (
                      <div key={i} className={styles.swItem}>
                        <span className={styles.swItemIcon}>❌</span>
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Radar Chart — Skill Coverage */}
          {data.readiness?.sectionScores && (
            <div className={styles.fullCard}>
              <h2 className={styles.cardTitle}>📡 Skill Coverage Radar</h2>
              <SkillRadarChart
                data={[
                  { skill: 'Resume Match',   score: data.readiness.sectionScores.resume,    target: 75 },
                  { skill: 'Technical',      score: data.readiness.sectionScores.technical,  target: 75 },
                  { skill: 'Aptitude',       score: data.readiness.sectionScores.aptitude,   target: 75 },
                  { skill: 'HR / Soft',      score: data.readiness.sectionScores.hr,         target: 75 },
                  { skill: 'Projects',       score: data.readiness.sectionScores.projects,   target: 75 },
                ]}
                height={300}
              />
            </div>
          )}

          {/* Recommendations */}
          {data.recommendations?.length > 0 && (
            <div className={styles.fullCard}>
              <h2 className={styles.cardTitle}>💡 Prioritized Recommendations</h2>
              <div className={styles.recList}>
                {data.recommendations.map((rec, i) => (
                  <div key={i} className={styles.recItem}>
                    <span className={styles.recNum}>{i + 1}</span>
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Knowledge Graph */}
          {data.graphData && (
            <div className={styles.fullCard}>
              <h2 className={styles.cardTitle}>🕸 Knowledge Graph — Skills ↔ Rounds ↔ Company</h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: 14 }}>
                Green = covered · Red = gap · Click nodes to explore connections
              </p>
              <KnowledgeGraph graphData={data.graphData} height={440} />
            </div>
          )}

          {/* CTA */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button className={styles.btnOutline} onClick={() => navigate('/app/target')} id="btn-back-target">
              ← Update Target
            </button>
            <button className={styles.btnPrimary} onClick={() => navigate('/app/roadmap')} id="btn-to-roadmap">
              Generate Roadmap →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
