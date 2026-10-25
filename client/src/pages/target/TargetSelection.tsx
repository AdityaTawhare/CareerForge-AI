import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './TargetSelection.module.css';

interface Company {
  _id: string;
  name: string;
  industry: string;
  slug?: string;
  isVerified: boolean;
  confidence: 'high' | 'medium' | 'low';
  typicalRoles: string[];
  packageRange?: { min: number; max: number; currency: string };
}

const ROLE_SUGGESTIONS = [
  'Software Development Engineer (SDE)',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'Machine Learning Engineer',
  'DevOps Engineer',
  'System Engineer',
  'Business Analyst',
  'Product Manager',
];

export default function TargetSelection() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Company | null>(null);
  const [role, setRole] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch companies on search change
  useEffect(() => {
    if (selected) return; // Don't search when already selected

    const timer = setTimeout(async () => {
      if (!search.trim()) { setResults([]); setShowDropdown(false); return; }
      setLoading(true);
      try {
        const res = await fetch(`/api/companies?search=${encodeURIComponent(search)}&limit=10`, {
          credentials: 'include',
        });
        const json = await res.json();
        if (json.success) {
          setResults(json.data.companies || []);
          setShowDropdown(true);
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, selected]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        searchRef.current && !searchRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSelect = (company: Company) => {
    setSelected(company);
    setSearch(company.name);
    setShowDropdown(false);
    // Pre-fill role with typical roles if available
    if (company.typicalRoles?.length > 0 && !role) {
      setRole(company.typicalRoles[0]);
    }
  };

  const handleClear = () => {
    setSelected(null);
    setSearch('');
    setRole('');
    setResults([]);
    setTimeout(() => searchRef.current?.focus(), 50);
  };

  const handleProceed = async () => {
    if (!selected || !role.trim()) return;
    setSubmitting(true);
    try {
      // Navigate to JD Analysis with company context
      navigate(`/app/target/jd?companyId=${selected._id}&companyName=${encodeURIComponent(selected.name)}&role=${encodeURIComponent(role.trim())}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>🎯 Select Target Company & Role</h1>
        <p className={styles.subtitle}>
          Choose the company and job role you're preparing for. We'll fetch their interview DNA,
          help you parse the JD, and generate a personalized preparation roadmap.
        </p>
      </div>

      {/* Step Indicator */}
      <div className={styles.steps}>
        <div className={styles.stepItem}>
          <div className={`${styles.stepCircle} ${styles.stepCircleActive}`}>1</div>
          <span className={`${styles.stepLabel} ${styles.stepLabelActive}`}>Target Company</span>
        </div>
        <div className={styles.stepConnector} />
        <div className={styles.stepItem}>
          <div className={styles.stepCircle}>2</div>
          <span className={styles.stepLabel}>JD Intelligence</span>
        </div>
        <div className={styles.stepConnector} />
        <div className={styles.stepItem}>
          <div className={styles.stepCircle}>3</div>
          <span className={styles.stepLabel}>Company DNA</span>
        </div>
        <div className={styles.stepConnector} />
        <div className={styles.stepItem}>
          <div className={styles.stepCircle}>4</div>
          <span className={styles.stepLabel}>Gap Analysis</span>
        </div>
      </div>

      {/* Company Search Card */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>🏢 Search Company</h2>

        {selected ? (
          <div className={styles.selectedCompany}>
            <div className={styles.companyLogo}>{selected.name.charAt(0).toUpperCase()}</div>
            <div>
              <div className={styles.selectedCompanyName}>{selected.name}</div>
              <div className={styles.selectedCompanyMeta}>
                {selected.industry}
                {selected.packageRange?.min
                  ? ` · ₹${selected.packageRange.min}–${selected.packageRange.max} ${selected.packageRange.currency}`
                  : ''}
              </div>
            </div>
            <span className={selected.isVerified ? styles.verifiedBadge : styles.draftBadge}>
              {selected.isVerified ? '✓ Verified' : '⚠ Unverified'}
            </span>
            <button className={styles.clearBtn} onClick={handleClear} title="Change company">✕</button>
          </div>
        ) : (
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              ref={searchRef}
              type="text"
              className={styles.searchInput}
              placeholder="Type company name... (e.g. Google, TCS, Amazon)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => results.length > 0 && setShowDropdown(true)}
              id="input-company-search"
              autoComplete="off"
            />
          </div>
        )}

        {/* Dropdown */}
        {!selected && showDropdown && (
          <div ref={dropdownRef} className={styles.dropdown}>
            {loading && (
              <div className={styles.loadingRow}>
                <div className={styles.spinner} />
                <span>Searching companies...</span>
              </div>
            )}
            {!loading && results.length === 0 && search.trim() && (
              <div className={styles.dropdownItem} onClick={() => {
                // Allow searching even if not in KB — will trigger AI draft on next page
                setSelected({
                  _id: '__new__',
                  name: search.trim(),
                  industry: 'Unknown',
                  isVerified: false,
                  confidence: 'low',
                  typicalRoles: [],
                });
                setShowDropdown(false);
              }}>
                <div>
                  <div className={styles.companyName}>"{search}" — Continue anyway</div>
                  <div className={styles.companyIndustry}>AI will draft company details</div>
                </div>
                <span className={styles.draftBadge}>AI Draft</span>
              </div>
            )}
            {!loading && results.map((company) => (
              <div key={company._id} className={styles.dropdownItem} onClick={() => handleSelect(company)}>
                <div>
                  <div className={styles.companyName}>{company.name}</div>
                  <div className={styles.companyIndustry}>{company.industry}</div>
                </div>
                <span className={company.isVerified ? styles.verifiedBadge : styles.draftBadge}>
                  {company.isVerified ? '✓ Verified' : '⚠ Draft'}
                </span>
              </div>
            ))}
          </div>
        )}

        {selected && !selected.isVerified && (
          <div className={styles.draftWarning}>
            <span className={styles.draftWarningIcon}>⚠️</span>
            <div>
              <strong>Unverified — AI Draft Data</strong><br />
              Company information for "{selected.name}" has not been verified by our team or student votes.
              Data is AI-generated and may be inaccurate. Use as a starting point and verify before your interview.
            </div>
          </div>
        )}
      </div>

      {/* Role Selection Card */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>💼 Target Role</h2>
        <input
          type="text"
          className={styles.roleInput}
          placeholder="e.g. Software Development Engineer (SDE), Data Scientist..."
          value={role}
          onChange={(e) => setRole(e.target.value)}
          id="input-target-role"
        />
        <div className={styles.roleSuggestions}>
          {ROLE_SUGGESTIONS.map((r) => (
            <button
              key={r}
              type="button"
              className={styles.rolePill}
              onClick={() => setRole(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className={styles.actions}>
        <button
          className={styles.btnPrimary}
          onClick={handleProceed}
          disabled={!selected || !role.trim() || submitting}
          id="btn-proceed-jd"
        >
          {submitting ? <div className={styles.spinner} /> : null}
          Continue to JD Analysis →
        </button>
      </div>
    </div>
  );
}
