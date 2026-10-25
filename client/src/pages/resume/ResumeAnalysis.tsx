import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import styles from './ResumeAnalysis.module.css';

interface SectionScores {
  format: number;
  keywords: number;
  impact: number;
  clarity: number;
  completeness: number;
}

interface Issue {
  section: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  fix: string;
}

interface AnalysisData {
  overall_score: number;
  section_scores: SectionScores;
  issues: Issue[];
  explanations: Record<string, string>;
  stats?: {
    total_skills?: number;
    total_bullets?: number;
    metric_bullets?: number;
    action_verb_bullets?: number;
  };
}

export default function ResumeAnalysis() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const resumeId = params.get('id');

  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [resumeLabel, setResumeLabel] = useState<string>('My Resume');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'warning' | 'info'>('all');

  // Load analysis
  const fetchAnalysis = async (triggerFresh = false) => {
    if (!resumeId) {
      // If no ID passed, try to fetch user's latest resume
      try {
        const listRes = await fetch('/api/resumes', { credentials: 'include' });
        const listJson = await listRes.json();
        if (listJson.success && listJson.data.resumes?.length > 0) {
          const latest = listJson.data.resumes[0];
          navigate(`/app/resume/analysis?id=${latest._id}`, { replace: true });
          return;
        } else {
          setError('No resumes found. Please upload or build a resume first.');
          setLoading(false);
          return;
        }
      } catch (e: any) {
        setError('Failed to load resumes: ' + e.message);
        setLoading(false);
        return;
      }
    }

    try {
      if (triggerFresh) setAnalyzing(true);
      else setLoading(true);

      const endpoint = triggerFresh
        ? `/api/resumes/${resumeId}/analyze`
        : `/api/resumes/${resumeId}/analysis`;

      const method = triggerFresh ? 'POST' : 'GET';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });

      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Analysis failed');

      const data = json.data.atsAnalysis || json.data;
      setAnalysis({
        overall_score: data.overallScore ?? data.overall_score ?? 0,
        section_scores: data.sectionScores ?? data.section_scores ?? {
          format: 0, keywords: 0, impact: 0, clarity: 0, completeness: 0
        },
        issues: data.issues || [],
        explanations: data.explanations || {},
        stats: data.stats || {},
      });

      if (json.data.label) setResumeLabel(json.data.label);
    } catch (err: any) {
      setError(err.message || 'Could not load resume analysis');
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, [resumeId]);

  if (loading) {
    return (
      <div className={styles.loadingBox}>
        <div className={styles.spinner} />
        <p>Analyzing resume against ATS standards...</p>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Resume ATS Analysis</h1>
            <p className={styles.subtitle}>{error || 'Unable to analyze resume.'}</p>
          </div>
          <button className={styles.btnPrimary} onClick={() => navigate('/app/resume')}>
            Back to Resume Hub
          </button>
        </div>
      </div>
    );
  }

  const overall = analysis.overall_score;
  let scoreColor = '#ef4444';
  let badgeClass = styles.badgePoor;
  let badgeLabel = 'Needs Urgent Work';

  if (overall >= 85) {
    scoreColor = '#10b981';
    badgeClass = styles.badgeExcellent;
    badgeLabel = 'ATS Optimized';
  } else if (overall >= 70) {
    scoreColor = '#3b82f6';
    badgeClass = styles.badgeGood;
    badgeLabel = 'Competitive';
  } else if (overall >= 50) {
    scoreColor = '#f59e0b';
    badgeClass = styles.badgeFair;
    badgeLabel = 'Needs Improvement';
  }

  const scoreDeg = (overall / 100) * 360;

  const filteredIssues = analysis.issues.filter((issue) => {
    if (filterSeverity === 'all') return true;
    return issue.severity === filterSeverity;
  });

  const sections = [
    { key: 'keywords', label: 'Keywords & Taxonomy', max: 25, score: analysis.section_scores.keywords, color: '#6366f1' },
    { key: 'format', label: 'ATS Format & Structure', max: 20, score: analysis.section_scores.format, color: '#3b82f6' },
    { key: 'impact', label: 'Impact & Quantified Metrics', max: 20, score: analysis.section_scores.impact, color: '#10b981' },
    { key: 'clarity', label: 'Clarity & Action Verbs', max: 20, score: analysis.section_scores.clarity, color: '#f59e0b' },
    { key: 'completeness', label: 'Section Completeness', max: 15, score: analysis.section_scores.completeness, color: '#ec4899' },
  ];

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>ATS Score & Resume Analysis</h1>
          <p className={styles.subtitle}>
            Evaluating <strong>{resumeLabel}</strong> against industry recruiting algorithms and parsers.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.btnSecondary}
            onClick={() => fetchAnalysis(true)}
            disabled={analyzing}
            id="btn-reanalyze"
          >
            {analyzing ? 'Evaluating...' : '🔄 Re-run Analysis'}
          </button>
          <button
            className={styles.btnPrimary}
            onClick={() => navigate(`/app/resume/builder?id=${resumeId}`)}
            id="btn-fix-in-builder"
          >
            ✏️ Fix in Builder
          </button>
        </div>
      </div>

      {/* Hero card: Gauge & breakdown */}
      <div className={styles.heroCard}>
        <div className={styles.scoreCircleWrapper}>
          <div
            className={styles.scoreCircle}
            style={{
              ['--score-color' as any]: scoreColor,
              ['--score-deg' as any]: scoreDeg,
            }}
          >
            <div className={styles.scoreCircleInner}>
              <span className={styles.scoreNumber}>{overall}</span>
              <span className={styles.scoreOutOf}>OUT OF 100</span>
            </div>
          </div>
          <span className={`${styles.scoreBadge} ${badgeClass}`}>{badgeLabel}</span>
        </div>

        <div className={styles.breakdownSection}>
          <h2 className={styles.breakdownTitle}>Section-by-Section Score Breakdown</h2>
          {sections.map((sec) => {
            const pct = Math.round((sec.score / sec.max) * 100);
            return (
              <div key={sec.key} className={styles.breakdownRow}>
                <div className={styles.breakdownHeader}>
                  <span>{sec.label}</span>
                  <span className={styles.breakdownWeight}>
                    {sec.score} / {sec.max} pts ({pct}%)
                  </span>
                </div>
                <div className={styles.progressBarBg}>
                  <div
                    className={styles.progressBarFill}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: sec.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Metrics */}
      <div className={styles.quickMetrics}>
        <div className={styles.metricCard}>
          <span className={styles.metricVal}>{analysis.stats?.total_skills ?? 0}</span>
          <span className={styles.metricLabel}>Technical Skills Detected</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricVal}>{analysis.stats?.metric_bullets ?? 0}</span>
          <span className={styles.metricLabel}>Quantified Metric Bullets</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricVal}>{analysis.stats?.action_verb_bullets ?? 0}</span>
          <span className={styles.metricLabel}>Active Power Verbs</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricVal}>{analysis.issues.length}</span>
          <span className={styles.metricLabel}>Actionable Improvements</span>
        </div>
      </div>

      {/* Actionable Issues List */}
      <div className={styles.issuesContainer}>
        <div className={styles.issuesHeader}>
          <h2 className={styles.issuesTitle}>Detected Issues & Recommendations</h2>
          <div className={styles.filterTabs}>
            {(['all', 'critical', 'warning', 'info'] as const).map((tab) => (
              <button
                key={tab}
                className={`${styles.tabBtn} ${filterSeverity === tab ? styles.tabBtnActive : ''}`}
                onClick={() => setFilterSeverity(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {filteredIssues.length === 0 ? (
          <div className={styles.emptyIssues}>
            <p>🎉 No {filterSeverity !== 'all' ? filterSeverity : ''} issues detected! Your resume passes this criteria cleanly.</p>
          </div>
        ) : (
          <div className={styles.issueList}>
            {filteredIssues.map((issue, idx) => {
              const sevClass =
                issue.severity === 'critical'
                  ? styles.sevCritical
                  : issue.severity === 'warning'
                  ? styles.sevWarning
                  : styles.sevInfo;

              const cardClass =
                issue.severity === 'critical'
                  ? styles.issueCardCritical
                  : issue.severity === 'warning'
                  ? styles.issueCardWarning
                  : styles.issueCardInfo;

              const icon =
                issue.severity === 'critical' ? '🚨' : issue.severity === 'warning' ? '⚠️' : '💡';

              return (
                <div key={idx} className={`${styles.issueCard} ${cardClass}`}>
                  <span className={styles.issueIcon}>{icon}</span>
                  <div className={styles.issueContent}>
                    <div className={styles.issueMeta}>
                      <span className={styles.issueSection}>{issue.section}</span>
                      <span className={`${styles.issueSeverity} ${sevClass}`}>
                        {issue.severity}
                      </span>
                    </div>
                    <div className={styles.issueMsg}>{issue.message}</div>
                    <div className={styles.issueFix}>
                      <strong>Suggested Fix:</strong> {issue.fix}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
