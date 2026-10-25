/**
 * Profile Service — Phase 8
 * Business logic for Student Profile, GitHub Import, and Skill Passport v1.
 */
import axios from 'axios';
import Profile from '../../models/Profile.js';
import User from '../../models/User.js';
import Resume from '../../models/Resume.js';
import { ApiError } from '../../utils/ApiError.js';

// Common tech keywords mapping for GitHub repos
const GITHUB_LANG_CATEGORY_MAP = {
  javascript: { canonical: 'JavaScript', category: 'Languages' },
  typescript: { canonical: 'TypeScript', category: 'Languages' },
  python:     { canonical: 'Python', category: 'Languages' },
  java:       { canonical: 'Java', category: 'Languages' },
  'c++':      { canonical: 'C++', category: 'Languages' },
  c:          { canonical: 'C', category: 'Languages' },
  'c#':       { canonical: 'C#', category: 'Languages' },
  go:         { canonical: 'Go', category: 'Languages' },
  rust:       { canonical: 'Rust', category: 'Languages' },
  html:       { canonical: 'HTML5', category: 'Frontend' },
  css:        { canonical: 'CSS3', category: 'Frontend' },
  shell:      { canonical: 'Linux', category: 'Cloud & DevOps' },
  dockerfile: { canonical: 'Docker', category: 'Cloud & DevOps' },
};

/**
 * Get aggregated student profile for logged-in user.
 */
export const getStudentProfile = async (userId) => {
  let profile = await Profile.findOne({ userId });
  if (!profile) {
    profile = await Profile.create({ userId });
  }

  const user = await User.findById(userId).select('name email role avatar').lean();
  const latestResume = await Resume.findOne({ userId, isActive: true })
    .sort({ version: -1 })
    .select('label version atsScore atsAnalysis parsedData updatedAt')
    .lean();

  return {
    user,
    profile,
    latestResume,
  };
};

/**
 * Update student profile.
 */
export const updateStudentProfile = async (userId, updates) => {
  const allowedFields = [
    'college', 'branch', 'year', 'cgpa', 'headline', 'bio',
    'goals', 'preferredRoles', 'location', 'linkedIn', 'github', 'portfolio', 'languages'
  ];

  const filteredUpdates = {};
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      filteredUpdates[field] = updates[field];
    }
  }

  const profile = await Profile.findOneAndUpdate(
    { userId },
    { $set: filteredUpdates },
    { new: true, upsert: true }
  );

  return profile;
};

/**
 * Import public data from GitHub API.
 */
export const importGitHubData = async (userId, { githubUsername, token }) => {
  if (!githubUsername || !githubUsername.trim()) {
    throw ApiError.badRequest('GitHub username is required.');
  }

  const username = githubUsername.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');

  const headers = {
    'User-Agent': 'CareerForge-AI',
    Accept: 'application/vnd.github.v3+json',
  };
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  try {
    // 1. Fetch user public repos
    const repoRes = await axios.get(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=30&sort=updated`, {
      headers,
      timeout: 15_000,
    });

    const repos = repoRes.data || [];
    const languageSet = new Set();
    const topRepos = [];

    repos.slice(0, 10).forEach((repo) => {
      if (repo.language) languageSet.add(repo.language);
      topRepos.push({
        name:        repo.name,
        description: repo.description || 'No description provided.',
        language:    repo.language || 'Unknown',
        stars:       repo.stargazers_count || 0,
        url:         repo.html_url,
      });
    });

    const languages = Array.from(languageSet);

    // 2. Map discovered languages to skillsWithEvidence in Profile
    const profile = await Profile.findOne({ userId });
    if (!profile) throw ApiError.notFound('Profile not found.');

    const skillMap = new Map();
    (profile.skillsWithEvidence || []).forEach((s) => {
      skillMap.set(s.skillName.toLowerCase(), s.toObject ? s.toObject() : s);
    });

    for (const repo of repos) {
      if (!repo.language) continue;
      const langLower = repo.language.toLowerCase();
      const mapped = GITHUB_LANG_CATEGORY_MAP[langLower] || { canonical: repo.language, category: 'Languages' };
      const key = mapped.canonical.toLowerCase();

      const evidenceItem = {
        type: 'github',
        source: `Repository: ${repo.name}`,
        detail: repo.description ? `${repo.description} (${repo.stargazers_count} ★)` : `${mapped.canonical} code repository`,
        date: new Date(),
      };

      if (skillMap.has(key)) {
        const item = skillMap.get(key);
        item.isVerified = true;
        item.score = Math.min(100, (item.score || 50) + 10);
        if (item.score >= 80) item.proficiency = 'advanced';
        else if (item.score >= 65) item.proficiency = 'intermediate';

        const evKeys = new Set((item.evidence || []).map((e) => `${e.type}-${e.source}`));
        if (!evKeys.has(`${evidenceItem.type}-${evidenceItem.source}`)) {
          item.evidence.push(evidenceItem);
        }
      } else {
        skillMap.set(key, {
          skillName:   mapped.canonical,
          category:    mapped.category,
          proficiency: 'intermediate',
          score:       65,
          evidence:    [evidenceItem],
          isVerified:  true,
        });
      }
    }

    profile.github = `https://github.com/${username}`;
    profile.githubData = {
      username,
      publicRepos: repos.length,
      languages,
      topRepos,
      importedAt: new Date(),
    };
    profile.skillsWithEvidence = Array.from(skillMap.values());
    await profile.save();

    return {
      githubData: profile.githubData,
      totalSkillsUpdated: profile.skillsWithEvidence.length,
    };
  } catch (err) {
    if (err.response?.status === 404) {
      throw ApiError.notFound(`GitHub user '${username}' not found.`);
    }
    if (err.response?.status === 403) {
      throw ApiError.badRequest('GitHub API rate limit exceeded. Please provide a Personal Access Token or try again later.');
    }
    throw ApiError.internal(`GitHub import failed: ${err.message}`);
  }
};

/**
 * Get Skill Passport for logged-in user.
 */
export const getSkillPassport = async (userId) => {
  const profile = await Profile.findOne({ userId }).lean();
  if (!profile) throw ApiError.notFound('Profile not found.');

  const skills = profile.skillsWithEvidence || [];

  // Group by category
  const categories = {};
  let verifiedCount = 0;

  for (const s of skills) {
    const cat = s.category || 'General';
    if (!categories[cat]) {
      categories[cat] = [];
    }
    if (s.isVerified) verifiedCount++;
    categories[cat].push(s);
  }

  // Calculate overall passport rating
  const avgScore = skills.length > 0
    ? Math.round(skills.reduce((acc, curr) => acc + (curr.score || 50), 0) / skills.length)
    : 0;

  return {
    totalSkills: skills.length,
    verifiedSkills: verifiedCount,
    overallScore: avgScore,
    categories,
    skills,
    githubConnected: !!(profile.githubData && profile.githubData.username),
    lastUpdated: profile.updatedAt,
  };
};
