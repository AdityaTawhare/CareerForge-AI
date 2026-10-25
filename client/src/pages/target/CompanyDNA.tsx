import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import styles from './CompanyDNA.module.css';

interface Round {
  _id?: string;
  roundNumber: number;
  roundType: string;
  name: string;
  format?: string;
  duration?: number;
  topics: string[];
  skills?: string[];
  difficulty?: number;
  tips?: string[];
  commonQuestions?: string[];
  confidence?: string;
  votes?: { correct: number; incorrect: number };
}

interface CompanyInfo {
  _id?: string;
  name: string;
  industry: string;
  description?: string;
  isVerified: boolean;
  confidence: string;
  packageRange?: { min: number; max: number; currency: string };
  eligibility?: { minCgpa: number; branches: string[]; noActiveBacklogs: boolean };
  typicalRoles?: string[];
  votes?: { correct: number; incorrect: number };
  source?: string;
}

const ROUND_TYPE_LABELS: Record<string, { label: string; emoji: string; color: string }> = {
  aptitude:         { label: 'Aptitude',       emoji: '🧮', color: '#6366f1' },
  coding:           { label: 'Coding',         emoji: '💻', color: '#3b82f6' },
  technical:        { label: 'Technical',      emoji: '🔧', color: '#f59e0b' },
  system_design:    { label: 'System Design',  emoji: '🏗',  color: '#10b981' },
  hr:               { label: 'HR',             emoji: '🤝', color: '#ec4899' },
  group_discussion: { label: 'Group Discussion', emoji: '👥', color: '#8b5cf6' },
  other:            { label: 'Other',          emoji: '📋', color: '#6b7280' },
};

function DifficultyStars({ level = 3 }: { level: number }) {
  return (
    <div className={styles.stars}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < level ? styles.starFilled : styles.starEmpty}>★</span>
      ))}
    </div>
  );
}

export default function CompanyDNA() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const companyId   = params.get('companyId') || '';
  const companyName = params.get('name') || '';
  const role        = params.get('role') || 'Software Engineer';
  const isDraft     = params.get('isDraft') === 'true';
  const jdId        = params.get('jdId') || '';

  const [loading, setLoading]     = useState(true);
  const [company, setCompany]     = useState<CompanyInfo | null>(null);
  const [rounds, setRounds]       = useState<Round[]>([]);
  const [isAIDraft, setIsAIDraft] = useState(isDraft);
  const [activeRound, setActiveRound] = useState(0);
  const [voting, setVoting]       = useState<string | null>(null);
  const [error, setError]         = useState('');

  const loadCompanyDNA = async () => {
    setLoading(true);
    setError('');
    try {
      if (companyId && companyId !== '__new__') {
        // Fetch from KB
        const res = await fetch(`/api/companies/${companyId}`, { credentials: 'include' });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        setCompany(json.data.company);
        setRounds(json.data.rounds);
        setIsAIDraft(!json.data.company.isVerified);
      } else {
        // Unknown company — trigger AI draft via search endpoint
        const res = await fetch(
          `/api/companies/search?name=${encodeURIComponent(companyName)}&role=${encodeURIComponent(role)}`,
          { credentials: 'include' }
        );
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        setCompany(json.data.company);
        setRounds(json.data.rounds);
        setIsAIDraft(json.data.isDraft);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load company data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanyDNA();
  }, []);

  const handleVote = async (vote: 'correct' | 'incorrect') => {
    if (!company?._id || isAIDraft) return;
    setVoting(vote);
    try {
      const res = await fetch(`/api/companies/${company._id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ vote }),
      });
      const json = await res.json();
      if (json.success && company) {
        setCompany({ ...company, votes: json.data.votes });
      }
    } finally {
      setVoting(null);
    }
  };

  const handleProceedToGap = () => {
    const qp = new URLSearchParams();
    if (companyId && companyId !== '__new__') qp.set('companyId', companyId);
    if (jdId) qp.set('jdId', jdId);
    qp.set('role', role);
    navigate(`/app/gap?${qp.toString()}`);
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <div className={styles.spinner} />
        <p>Loading Company DNA{isAIDraft || isDraft ? ' (AI Draft)' : ''}...</p>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className={styles.container}>
        <h1 className={styles.title}>Company DNA</h1>
        <p className={styles.errorMsg}>{error || 'Company data unavailable.'}</p>
        <button className={styles.btnPrimary} onClick={() => navigate('/app/target')}>
          ← Back to Target Selection
        </button>
      </div>
    );
  }

  const activeRoundData = rounds[activeRound];

  return (
    <div className={styles.container}>
      {/* Draft Banner */}
      {isAIDraft && (
        <div className={styles.draftBanner}>
          <span>⚠️</span>
          <div>
            <strong>Unverified — AI Draft Data</strong>
            <span> · </span>
            This Company DNA was generated by AI and has NOT been verified by the team or students. 
            Information may be inaccurate. Verify before your actual interview.
          </div>
        </div>
      )}

      {/* Company Overview */}
      <div className={styles.companyCard}>
        <div className={styles.companyHeader}>
          <div className={styles.companyLogo}>{company.name.charAt(0)}</div>
          <div className={styles.companyInfo}>
            <h1 className={styles.companyName}>{company.name}</h1>
            <p className={styles.companyMeta}>
              {company.industry}
              {company.packageRange?.min
                ? ` · ₹${company.packageRange.min}–${company.packageRange.max} ${company.packageRange.currency}`
                : ''}
            </p>
            {company.description && (
              <p className={styles.companyDesc}>{company.description}</p>
            )}
          </div>
          <div className={styles.companyBadges}>
            <span className={company.isVerified ? styles.verifiedBadge : styles.draftBadge}>
              {company.isVerified ? '✓ Verified' : '⚠ AI Draft'}
            </span>
            <span className={styles.confidenceBadge}>
              {company.confidence?.toUpperCase()} CONFIDENCE
            </span>
          </div>
        </div>

        {/* Eligibility & Stats */}
        <div className={styles.eligibilityRow}>
          {company.eligibility && (
            <>
              <div className={styles.eligStat}>
                <span className={styles.eligLabel}>Min CGPA</span>
                <span className={styles.eligValue}>{company.eligibility.minCgpa}</span>
              </div>
              <div className={styles.eligStat}>
                <span className={styles.eligLabel}>Active Backlogs</span>
                <span className={styles.eligValue}>{company.eligibility.noActiveBacklogs ? 'Not Allowed' : 'Allowed'}</span>
              </div>
              <div className={styles.eligStat}>
                <span className={styles.eligLabel}>Eligible Branches</span>
                <span className={styles.eligValue}>{company.eligibility.branches.join(', ')}</span>
              </div>
            </>
          )}
          <div className={styles.eligStat}>
            <span className={styles.eligLabel}>Total Rounds</span>
            <span className={styles.eligValue}>{rounds.length}</span>
          </div>
        </div>

        {/* Vote on data accuracy */}
        {!isAIDraft && company._id && (
          <div className={styles.voteRow}>
            <span className={styles.voteLabel}>Is this data accurate?</span>
            <button
              className={`${styles.voteBtn} ${styles.voteBtnYes}`}
              onClick={() => handleVote('correct')}
              disabled={!!voting}
            >
              👍 Yes ({company.votes?.correct || 0})
            </button>
            <button
              className={`${styles.voteBtn} ${styles.voteBtnNo}`}
              onClick={() => handleVote('incorrect')}
              disabled={!!voting}
            >
              👎 No ({company.votes?.incorrect || 0})
            </button>
          </div>
        )}
      </div>

      {/* Interview Rounds */}
      <div className={styles.roundsSection}>
        <h2 className={styles.roundsTitle}>🗓 Interview Process — {rounds.length} Rounds</h2>

        {rounds.length === 0 && (
          <div className={styles.emptyRounds}>No round data available for this company.</div>
        )}

        {rounds.length > 0 && (
          <div className={styles.roundsLayout}>
            {/* Round tabs */}
            <div className={styles.roundTabs}>
              {rounds.map((r, i) => {
                const meta = ROUND_TYPE_LABELS[r.roundType] || ROUND_TYPE_LABELS['other'];
                return (
                  <button
                    key={i}
                    className={`${styles.roundTab} ${i === activeRound ? styles.roundTabActive : ''}`}
                    onClick={() => setActiveRound(i)}
                    style={{ '--round-color': meta.color } as any}
                  >
                    <span className={styles.roundEmoji}>{meta.emoji}</span>
                    <div>
                      <div className={styles.roundTabName}>Round {r.roundNumber}</div>
                      <div className={styles.roundTabType}>{meta.label}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Round detail */}
            {activeRoundData && (() => {
              const meta = ROUND_TYPE_LABELS[activeRoundData.roundType] || ROUND_TYPE_LABELS['other'];
              return (
                <div className={styles.roundDetail}>
                  <div className={styles.roundDetailHeader}>
                    <div>
                      <span className={styles.roundDetailEmoji}>{meta.emoji}</span>
                      <h3 className={styles.roundDetailName}>{activeRoundData.name || `Round ${activeRoundData.roundNumber}`}</h3>
                    </div>
                    <div className={styles.roundDetailMeta}>
                      <span>⏱ {activeRoundData.duration} min</span>
                      <DifficultyStars level={activeRoundData.difficulty || 3} />
                    </div>
                  </div>

                  {activeRoundData.topics.length > 0 && (
                    <div className={styles.detailSection}>
                      <h4 className={styles.detailSectionTitle}>📚 Topics Covered</h4>
                      <div className={styles.topicTags}>
                        {activeRoundData.topics.map((t, i) => (
                          <span key={i} className={styles.topicTag}>{t}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeRoundData.skills && activeRoundData.skills.length > 0 && (
                    <div className={styles.detailSection}>
                      <h4 className={styles.detailSectionTitle}>🛠 Skills Tested</h4>
                      <div className={styles.topicTags}>
                        {activeRoundData.skills.map((s, i) => (
                          <span key={i} className={styles.skillTag}>{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeRoundData.tips && activeRoundData.tips.length > 0 && (
                    <div className={styles.detailSection}>
                      <h4 className={styles.detailSectionTitle}>💡 Preparation Tips</h4>
                      <ul className={styles.tipList}>
                        {activeRoundData.tips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeRoundData.commonQuestions && activeRoundData.commonQuestions.length > 0 && (
                    <div className={styles.detailSection}>
                      <h4 className={styles.detailSectionTitle}>❓ Common Questions</h4>
                      <ul className={styles.questionList}>
                        {activeRoundData.commonQuestions.map((q, i) => (
                          <li key={i}>"{q}"</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className={styles.roundConfidence}>
                    Confidence: <strong>{activeRoundData.confidence?.toUpperCase() || 'MEDIUM'}</strong>
                    {activeRoundData.votes && (
                      <span> · 👍 {activeRoundData.votes.correct} · 👎 {activeRoundData.votes.incorrect}</span>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Proceed CTA */}
      <div className={styles.proceedRow}>
        <button className={styles.btnOutline} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <button className={styles.btnPrimary} onClick={handleProceedToGap} id="btn-proceed-gap">
          Proceed to Gap Analysis →
        </button>
      </div>
    </div>
  );
}
