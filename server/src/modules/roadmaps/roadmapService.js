/**
 * Roadmap Service — Phase 11
 * Orchestrates roadmap generation, task management, progress tracking, and re-planning.
 */
import Roadmap        from '../../models/Roadmap.js';
import RoadmapTask    from '../../models/RoadmapTask.js';
import GapReport      from '../../models/GapReport.js';
import Journey        from '../../models/Journey.js';
import Company        from '../../models/Company.js';
import CompanyRound   from '../../models/CompanyRound.js';
import Profile        from '../../models/Profile.js';
import { ApiError }   from '../../utils/ApiError.js';
import logger         from '../../utils/logger.js';
import { updateWeights, prioritizeTasks, DEFAULT_WEIGHTS } from './adaptiveWeights.js';

const AI_SERVICE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function weeksUntil(deadline) {
  if (!deadline) return 8; // default 8 weeks
  const ms = new Date(deadline) - new Date();
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24 * 7)));
}

function scheduleTask(baseDate, taskIndex, dailyMinutes, runningMinutes) {
  const daysOffset = Math.floor(runningMinutes / dailyMinutes);
  const d = new Date(baseDate);
  d.setDate(d.getDate() + daysOffset);
  return d;
}

/**
 * Curated resource catalog fallback (used when no LLM or as supplement).
 * Resources keyed by topic keyword for quick lookup.
 */
const RESOURCE_CATALOG = {
  'arrays':        { title: 'LeetCode Array Explore', url: 'https://leetcode.com/explore/learn/card/array-and-string/', type: 'problem set', platform: 'LeetCode' },
  'trees':         { title: 'LeetCode Binary Tree',   url: 'https://leetcode.com/explore/learn/card/data-structure-tree/', type: 'problem set', platform: 'LeetCode' },
  'graphs':        { title: 'LeetCode Graph',         url: 'https://leetcode.com/explore/learn/card/graph/', type: 'problem set', platform: 'LeetCode' },
  'dynamic programming': { title: 'LeetCode DP',      url: 'https://leetcode.com/explore/learn/card/dynamic-programming/', type: 'problem set', platform: 'LeetCode' },
  'sorting':       { title: 'GfG Sorting',            url: 'https://www.geeksforgeeks.org/sorting-algorithms/', type: 'article', platform: 'GeeksforGeeks' },
  'linked list':   { title: 'LeetCode Linked List',   url: 'https://leetcode.com/explore/learn/card/linked-list/', type: 'problem set', platform: 'LeetCode' },
  'stack queue':   { title: 'LeetCode Stack Queue',   url: 'https://leetcode.com/explore/learn/card/queue-stack/', type: 'problem set', platform: 'LeetCode' },
  'dbms':          { title: 'NPTEL DBMS Course',      url: 'https://nptel.ac.in/courses/106/105/106105175/', type: 'course', platform: 'NPTEL' },
  'sql':           { title: 'LeetCode SQL',            url: 'https://leetcode.com/problemset/database/', type: 'problem set', platform: 'LeetCode' },
  'os':            { title: 'GfG Operating Systems',  url: 'https://www.geeksforgeeks.org/operating-systems/', type: 'article', platform: 'GeeksforGeeks' },
  'system design': { title: 'System Design Primer',   url: 'https://github.com/donnemartin/system-design-primer', type: 'article', platform: 'GitHub' },
  'oops':          { title: 'GfG OOP Concepts',       url: 'https://www.geeksforgeeks.org/object-oriented-programming-oops-concept-in-java/', type: 'article', platform: 'GeeksforGeeks' },
  'networking':    { title: 'GfG Computer Networks',  url: 'https://www.geeksforgeeks.org/computer-network-tutorials/', type: 'article', platform: 'GeeksforGeeks' },
  'aptitude':      { title: 'IndiaBix Aptitude',      url: 'https://www.indiabix.com/aptitude/questions-and-answers/', type: 'problem set', platform: 'IndiaBix' },
  'reasoning':     { title: 'IndiaBix Reasoning',     url: 'https://www.indiabix.com/logical-reasoning/questions-and-answers/', type: 'problem set', platform: 'IndiaBix' },
  'verbal':        { title: 'IndiaBix Verbal',        url: 'https://www.indiabix.com/verbal-ability/questions-and-answers/', type: 'problem set', platform: 'IndiaBix' },
  'star method':   { title: 'STAR Method Guide',      url: 'https://www.themuse.com/advice/star-interview-method', type: 'article', platform: 'TheMuse' },
  'behavioral':    { title: 'Top HR Questions',       url: 'https://www.interviewbit.com/hr-interview-questions/', type: 'article', platform: 'InterviewBit' },
  'react':         { title: 'React Official Docs',    url: 'https://react.dev/learn', type: 'docs', platform: 'React' },
  'node':          { title: 'Node.js Docs',           url: 'https://nodejs.org/en/docs/', type: 'docs', platform: 'Node.js' },
  'python':        { title: 'Python Official Docs',   url: 'https://docs.python.org/3/', type: 'docs', platform: 'Python' },
  'java':          { title: 'Java Tutorials',         url: 'https://dev.java/learn/', type: 'docs', platform: 'Java' },
  'two pointer':   { title: 'LeetCode Two Pointers',  url: 'https://leetcode.com/tag/two-pointers/', type: 'problem set', platform: 'LeetCode' },
  'binary search': { title: 'LeetCode Binary Search', url: 'https://leetcode.com/explore/learn/card/binary-search/', type: 'problem set', platform: 'LeetCode' },
};

function lookupResources(query = '') {
  const q = query.toLowerCase();
  const results = [];
  for (const [key, res] of Object.entries(RESOURCE_CATALOG)) {
    if (q.includes(key) || key.includes(q.split(' ')[0])) {
      results.push(res);
    }
  }
  return results.slice(0, 2);
}

// ─── Main Service Functions ───────────────────────────────────────────────────

/**
 * Generate a full personalized roadmap for a journey.
 */
export const generateRoadmap = async (userId, { journeyId, dailyHours = 2, deadline } = {}) => {
  // 1. Resolve journey
  const journey = await Journey.findOne(
    journeyId ? { _id: journeyId, userId } : { userId, isActive: true }
  ).lean();
  if (!journey) throw ApiError.notFound('No active journey found');

  // 2. Fetch gap report
  const gapReport = await GapReport.findOne({ journeyId: journey._id, userId }).lean();

  // 3. Fetch company + rounds
  const company = journey.companyId
    ? await Company.findById(journey.companyId).lean()
    : null;
  const rounds = company
    ? await CompanyRound.find({ companyId: company._id }).sort({ roundNumber: 1 }).lean()
    : [];

  // 4. Fetch student profile
  const profile = await Profile.findOne({ userId }).lean();
  const studentSkills = (profile?.skills || []).map(s => (typeof s === 'string' ? s : s.name || ''));

  // 5. Compute timeline budget
  const weeksLeft       = weeksUntil(deadline || journey.deadline);
  const totalMinutes    = weeksLeft * dailyHours * 60 * 7;
  const deadlineDate    = deadline || journey.deadline || null;

  // 6. Call AI service or use fallback
  let aiPlan = null;
  try {
    const res = await fetch(`${AI_SERVICE}/roadmap/generate`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName:       profile?.firstName || 'Student',
        companyName:       company?.name || 'Target Company',
        targetRole:        journey.role || 'Software Engineer',
        hoursPerWeek:      dailyHours * 7,
        weeksToDeadline:   weeksLeft,
        totalBudgetMinutes: totalMinutes,
        gapReport: {
          overallReadiness:    gapReport?.overallMatch        || 60,
          missingMustHaveSkills: [],
          weakRounds:          (gapReport?.roundWiseGaps || [])
            .filter(r => (r.gaps?.length || 0) > 0)
            .map(r => r.roundType),
          strengths:           gapReport?.strengths || [],
        },
        companyRounds: rounds.map(r => ({ type: r.roundType, topics: r.topics || [] })),
        studentSkills,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      aiPlan = json.data;
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'AI roadmap generation failed — using fallback');
  }

  // 7. Fallback plan if AI unavailable
  if (!aiPlan) {
    aiPlan = buildFallbackPlan(rounds, gapReport, weeksLeft, totalMinutes, company);
  }

  // 8. Deactivate old roadmaps
  await Roadmap.updateMany({ journeyId: journey._id, userId }, { $set: { isActive: false } });

  // 9. Create Roadmap document (tracks stored as simple strings for now)
  const simpleTracks = (aiPlan.tracks || []).map(t => ({
    name:   t.name,
    topics: (t.topics || []).map(tp => tp.name),
  }));

  const roadmap = await Roadmap.create({
    journeyId:       journey._id,
    userId,
    type:            'placement',
    version:         1,
    tracks:          simpleTracks,
    dailyHours,
    deadline:        deadlineDate,
    adaptiveWeights: { ...DEFAULT_WEIGHTS },
  });

  // 10. Create RoadmapTask documents from plan
  const tasks = [];
  let taskOrder   = 0;
  let runningMin  = 0;
  const baseDate  = new Date();

  for (const track of (aiPlan.tracks || [])) {
    for (const topic of (track.topics || [])) {
      for (const task of (topic.tasks || [])) {
        const resources = lookupResources(task.resourceQuery || topic.name);
        const scheduledDate = scheduleTask(baseDate, taskOrder, dailyHours * 60, runningMin);

        tasks.push({
          roadmapId:        roadmap._id,
          track:            track.name,
          topic:            topic.name,
          title:            task.title,
          description:      task.description || '',
          taskType:         task.type || 'learn',
          difficulty:       Math.min(5, Math.max(1, task.difficulty || 3)),
          estimatedMinutes: Math.min(120, task.estimatedMinutes || 30),
          scheduledDate,
          order:            taskOrder++,
          status:           'pending',
          // Store resource URLs as misc field (resourceIds for actual Resource docs)
          resourceIds:      [],
        });
        runningMin += Math.min(120, task.estimatedMinutes || 30);
      }
    }
  }

  const created = await RoadmapTask.insertMany(tasks);

  // 11. Update roadmap totals
  await Roadmap.findByIdAndUpdate(roadmap._id, { $set: { totalTasks: created.length } });

  // 12. Advance journey
  await Journey.findByIdAndUpdate(journey._id, { $set: { state: 'ROADMAP_ACTIVE' } });

  return {
    roadmap:              { ...roadmap.toObject(), totalTasks: created.length },
    aiPlan,
    taskCount:            created.length,
    weeksToDeadline:      weeksLeft,
    totalBudgetMinutes:   totalMinutes,
  };
};

/**
 * Fallback roadmap plan (rule-based, no AI needed).
 */
function buildFallbackPlan(rounds, gapReport, weeks, totalMinutes, company) {
  const perTrack = Math.floor(totalMinutes / 3);

  const technicalTopics = [
    { name: 'DSA Fundamentals', dependencies: [], estimatedMinutes: 180, tasks: [
      { title: 'Arrays & Strings', type: 'learn',    description: 'Master array manipulation patterns', difficulty: 2, estimatedMinutes: 45, resourceQuery: 'arrays', codingLinks: ['https://leetcode.com/explore/learn/card/array-and-string/'] },
      { title: 'Linked Lists',     type: 'practice', description: 'Practice common linked list problems', difficulty: 2, estimatedMinutes: 45, resourceQuery: 'linked list', codingLinks: ['https://leetcode.com/explore/learn/card/linked-list/'] },
      { title: 'Trees & BFS/DFS', type: 'learn',    description: 'Tree traversals and graph algorithms', difficulty: 3, estimatedMinutes: 60, resourceQuery: 'trees', codingLinks: ['https://leetcode.com/explore/learn/card/data-structure-tree/'] },
      { title: 'Dynamic Programming', type: 'practice', description: 'Top 20 DP patterns', difficulty: 4, estimatedMinutes: 90, resourceQuery: 'dynamic programming', codingLinks: ['https://leetcode.com/explore/learn/card/dynamic-programming/'] },
    ]},
    { name: 'Core CS Subjects', dependencies: ['DSA Fundamentals'], estimatedMinutes: 120, tasks: [
      { title: 'DBMS & SQL',      type: 'learn',    description: 'Normalization, indexing, SQL queries', difficulty: 2, estimatedMinutes: 60, resourceQuery: 'dbms sql', codingLinks: ['https://leetcode.com/problemset/database/'] },
      { title: 'OS Concepts',     type: 'learn',    description: 'Processes, threads, memory, deadlock', difficulty: 3, estimatedMinutes: 45, resourceQuery: 'os' },
      { title: 'System Design',   type: 'learn',    description: 'HLD basics, scalability patterns', difficulty: 4, estimatedMinutes: 60, resourceQuery: 'system design' },
    ]},
  ];

  const aptitudeTopics = [
    { name: 'Quantitative Aptitude', dependencies: [], estimatedMinutes: 90, tasks: [
      { title: 'Number Systems',  type: 'practice', description: 'Speed math and number theory', difficulty: 2, estimatedMinutes: 30, resourceQuery: 'aptitude' },
      { title: 'Percentages & Profit', type: 'practice', description: 'Business math problems', difficulty: 2, estimatedMinutes: 30, resourceQuery: 'aptitude' },
    ]},
    { name: 'Logical Reasoning', dependencies: [], estimatedMinutes: 90, tasks: [
      { title: 'Syllogisms',     type: 'practice', description: 'Logical deduction problems', difficulty: 2, estimatedMinutes: 30, resourceQuery: 'reasoning' },
      { title: 'Seating Arrangement', type: 'practice', description: 'Arrangement puzzles', difficulty: 3, estimatedMinutes: 40, resourceQuery: 'reasoning' },
    ]},
    { name: 'Verbal Ability', dependencies: [], estimatedMinutes: 60, tasks: [
      { title: 'Reading Comprehension', type: 'practice', description: 'RC passages and vocabulary', difficulty: 2, estimatedMinutes: 30, resourceQuery: 'verbal' },
    ]},
  ];

  const hrTopics = [
    { name: 'Self Introduction', dependencies: [], estimatedMinutes: 30, tasks: [
      { title: 'Craft Your Introduction', type: 'learn', description: 'Write and practice your 2-minute intro', difficulty: 1, estimatedMinutes: 30, resourceQuery: 'behavioral' },
    ]},
    { name: 'STAR Method', dependencies: [], estimatedMinutes: 60, tasks: [
      { title: 'STAR Framework',  type: 'learn',    description: 'Learn Situation, Task, Action, Result framework', difficulty: 1, estimatedMinutes: 30, resourceQuery: 'star method' },
      { title: 'Top 20 HR Questions', type: 'practice', description: 'Prepare answers to common HR questions', difficulty: 2, estimatedMinutes: 45, resourceQuery: 'behavioral' },
    ]},
    { name: 'Company Research', dependencies: [], estimatedMinutes: 30, tasks: [
      { title: `Research ${company?.name || 'Target Company'}`, type: 'learn', description: 'Products, culture, recent news, values', difficulty: 1, estimatedMinutes: 30, resourceQuery: 'behavioral' },
    ]},
  ];

  return {
    tracks: [
      { name: 'Technical', estimatedMinutes: perTrack, topics: technicalTopics },
      { name: 'Aptitude',  estimatedMinutes: Math.floor(perTrack * 0.7), topics: aptitudeTopics },
      { name: 'HR',        estimatedMinutes: Math.floor(perTrack * 0.3), topics: hrTopics },
    ],
    projectRecommendations: [
      { name: 'CRUD REST API', scope: 'Build a REST API with Node.js + Express + MongoDB', stack: ['Node.js', 'Express', 'MongoDB'], addressesGap: 'Backend development skills', estimatedHours: 10, difficulty: 2 },
      { name: 'Algorithm Visualizer', scope: 'Visualize sorting/graph algorithms in React', stack: ['React', 'TypeScript'], addressesGap: 'DSA + Frontend skills', estimatedHours: 15, difficulty: 3 },
    ],
    codingPracticePlan: [
      { topic: 'Arrays & Strings',      difficulty: 'Easy-Medium', links: ['https://leetcode.com/explore/learn/card/array-and-string/'], targetProblems: 20 },
      { topic: 'Trees & Graphs',        difficulty: 'Medium',      links: ['https://leetcode.com/explore/learn/card/data-structure-tree/'], targetProblems: 15 },
      { topic: 'Dynamic Programming',   difficulty: 'Medium-Hard', links: ['https://leetcode.com/explore/learn/card/dynamic-programming/'], targetProblems: 10 },
      { topic: 'SQL',                   difficulty: 'Easy-Medium', links: ['https://leetcode.com/problemset/database/'], targetProblems: 15 },
    ],
  };
}

// ─── Get Roadmap ─────────────────────────────────────────────────────────────

export const getRoadmap = async (userId, journeyId) => {
  const query = journeyId ? { journeyId, userId, isActive: true } : { userId, isActive: true };
  const roadmap = await Roadmap.findOne(query).sort({ createdAt: -1 }).lean();
  if (!roadmap) throw ApiError.notFound('No active roadmap found. Generate one from the Gap Analysis page.');

  const tasks = await RoadmapTask.find({ roadmapId: roadmap._id }).sort({ order: 1 }).lean();
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const progressPercent = tasks.length > 0 ? Math.round(completedCount / tasks.length * 100) : 0;

  return { roadmap, tasks, progressPercent };
};

// ─── Update Task ──────────────────────────────────────────────────────────────

export const updateTask = async (userId, roadmapId, taskId, { status, feedback, timeSpent }) => {
  const roadmap = await Roadmap.findOne({ _id: roadmapId, userId });
  if (!roadmap) throw ApiError.notFound('Roadmap not found');

  const update = {};
  if (status)   { update.status = status; if (status === 'completed') update.completedAt = new Date(); }
  if (feedback) { update.feedback = feedback; }

  await RoadmapTask.findOneAndUpdate({ _id: taskId, roadmapId }, { $set: update });

  // Update adaptive weights on feedback
  if (feedback) {
    const task      = await RoadmapTask.findById(taskId).lean();
    const newWeights = updateWeights(roadmap.adaptiveWeights || DEFAULT_WEIGHTS, task.track, feedback);
    await Roadmap.findByIdAndUpdate(roadmapId, { $set: { adaptiveWeights: newWeights } });
  }

  // Recalculate progress
  const allTasks     = await RoadmapTask.find({ roadmapId }).lean();
  const completed    = allTasks.filter(t => t.status === 'completed').length;
  const progress     = Math.round(completed / allTasks.length * 100);
  await Roadmap.findByIdAndUpdate(roadmapId, { $set: { completedTasks: completed, progressPercent: progress } });

  return { progress };
};

// ─── Re-plan ─────────────────────────────────────────────────────────────────

export const replan = async (userId, roadmapId) => {
  const roadmap = await Roadmap.findOne({ _id: roadmapId, userId }).lean();
  if (!roadmap) throw ApiError.notFound('Roadmap not found');

  // Get pending/skipped tasks and reschedule from today
  const tasks = await RoadmapTask.find({
    roadmapId,
    status: { $in: ['pending', 'skipped', 'in_progress'] },
  }).sort({ order: 1 }).lean();

  const baseDate     = new Date();
  const dailyMinutes = (roadmap.dailyHours || 2) * 60;

  // Reorder by adaptive weights
  const weights    = roadmap.adaptiveWeights || DEFAULT_WEIGHTS;
  const reordered  = prioritizeTasks(tasks, weights);

  let runningMin = 0;
  const bulkOps  = reordered.map((task, i) => {
    const newDate = scheduleTask(baseDate, i, dailyMinutes, runningMin);
    runningMin += task.estimatedMinutes || 30;
    return {
      updateOne: {
        filter: { _id: task._id },
        update: { $set: { scheduledDate: newDate, order: i, status: task.status === 'skipped' ? 'pending' : task.status } },
      },
    };
  });

  if (bulkOps.length) await RoadmapTask.bulkWrite(bulkOps);
  return { rescheduled: bulkOps.length };
};

// ─── Progress Summary ─────────────────────────────────────────────────────────

export const getProgress = async (userId, roadmapId) => {
  const roadmap = await Roadmap.findOne({ _id: roadmapId, userId }).lean();
  if (!roadmap) throw ApiError.notFound('Roadmap not found');

  const tasks = await RoadmapTask.find({ roadmapId }).lean();

  const byTrack = {};
  for (const t of tasks) {
    if (!byTrack[t.track]) byTrack[t.track] = { total: 0, completed: 0, inProgress: 0, skipped: 0 };
    byTrack[t.track].total++;
    if (t.status === 'completed')  byTrack[t.track].completed++;
    if (t.status === 'in_progress') byTrack[t.track].inProgress++;
    if (t.status === 'skipped')    byTrack[t.track].skipped++;
  }

  const overall = tasks.length > 0
    ? Math.round(tasks.filter(t => t.status === 'completed').length / tasks.length * 100)
    : 0;

  return { overall, byTrack, adaptiveWeights: roadmap.adaptiveWeights };
};

// ─── Dependency Graph Data ────────────────────────────────────────────────────

export const getDependencyGraph = async (userId, roadmapId) => {
  const roadmap = await Roadmap.findOne({ _id: roadmapId, userId }).lean();
  if (!roadmap) throw ApiError.notFound('Roadmap not found');

  const tasks = await RoadmapTask.find({ roadmapId }).lean();

  // Group by topic
  const topicMap = {};
  for (const t of tasks) {
    if (!topicMap[t.topic]) {
      topicMap[t.topic] = { tasks: [], track: t.track, statuses: [] };
    }
    topicMap[t.topic].tasks.push(t);
    topicMap[t.topic].statuses.push(t.status);
  }

  const nodes = Object.entries(topicMap).map(([topic, data], i) => {
    const allDone  = data.statuses.every(s => s === 'completed');
    const anyProg  = data.statuses.some(s => s === 'in_progress');
    const nodeStatus = allDone ? 'completed' : anyProg ? 'in_progress' : 'not_started';
    return {
      id:   `topic-${i}`,
      label: topic,
      data: { track: data.track, status: nodeStatus, taskCount: data.tasks.length },
    };
  });

  // Simple linear dependency edges within each track
  const edges = [];
  const trackNodes = {};
  for (const n of nodes) {
    if (!trackNodes[n.data.track]) trackNodes[n.data.track] = [];
    trackNodes[n.data.track].push(n.id);
  }
  for (const trackNodeList of Object.values(trackNodes)) {
    for (let i = 0; i < trackNodeList.length - 1; i++) {
      edges.push({
        id:     `e-${trackNodeList[i]}-${trackNodeList[i + 1]}`,
        source: trackNodeList[i],
        target: trackNodeList[i + 1],
        label:  'then',
      });
    }
  }

  return { nodes, edges };
};

// ── Phase 15: Improvement Roadmap (Roadmap 2) ─────────────────────────────────

/**
 * Generate a focused Roadmap 2 (improvement plan) based on mock performance weaknesses.
 * Uses a different approach if strategy !== 'standard' (loop iteration 2+).
 */
export const generateImprovementRoadmap = async (userId, {
  weaknesses = [],         // top ranked weak topics [{topic, avgScore, severity}]
  mockSessionId,           // source mock session for context
  strategy = 'standard',  // 'standard' | 'different_resources' | 'spaced_repetition' | 'expert_mentoring'
  loopIteration = 1,
} = {}) => {
  if (!weaknesses || weaknesses.length === 0) {
    throw ApiError.badRequest('weaknesses array is required');
  }

  const topWeaknesses = weaknesses.slice(0, 3);

  // Build task list focused on the weak areas — shorter/more focused than Roadmap 1
  const strategyLabel = {
    standard:           'Review concepts, then targeted practice problems',
    different_resources: 'Using alternative resources and explanations',
    spaced_repetition:  'Spaced repetition drill (15 problems/day per topic)',
    expert_mentoring:   'Focus on model answers and expert explanations',
  }[strategy] || 'Review and practice';

  const IMPROVEMENT_TASK_TEMPLATES = {
    technical: [
      { type: 'concept_revision',  durationMins: 45, label: 'Concept Revision', desc: 'Re-read core theory and worked examples.' },
      { type: 'practice_problems', durationMins: 60, label: 'Practice Problems', desc: '5 targeted problems, increasing difficulty.' },
      { type: 'mock_answer_rewrite', durationMins: 30, label: 'Answer Rewrite', desc: 'Rewrite your previous weak answers using the model answer as a guide.' },
    ],
    hr: [
      { type: 'answer_rewrite',   durationMins: 30, label: 'STAR Answer Rewrite', desc: 'Rewrite your answers using the STAR method.' },
      { type: 'speaking_practice', durationMins: 45, label: 'Speaking Practice', desc: 'Practice speaking your answers aloud, record yourself.' },
    ],
    aptitude: [
      { type: 'concept_revision',  durationMins: 30, label: 'Formula Revision', desc: 'Revise key formulas and shortcut techniques.' },
      { type: 'practice_problems', durationMins: 60, label: 'Timed Practice', desc: '20 aptitude problems with 1-minute timer each.' },
    ],
    general: [
      { type: 'concept_revision',  durationMins: 45, label: 'Review', desc: 'Review this topic from first principles.' },
      { type: 'practice_problems', durationMins: 60, label: 'Practice', desc: 'Work through 5–10 problems on this topic.' },
    ],
  };

  const tasks = [];
  let totalMins = 0;
  const startDate = new Date();

  for (const weakness of topWeaknesses) {
    const topicType = weakness.topic.includes('hr') || weakness.topic === 'hr' ? 'hr'
      : weakness.topic === 'aptitude' ? 'aptitude'
      : weakness.topic.includes('technical') ? 'technical'
      : 'general';

    const templates = IMPROVEMENT_TASK_TEMPLATES[topicType] || IMPROVEMENT_TASK_TEMPLATES.general;
    const resources = lookupResources(weakness.topic);

    // For non-standard strategies, add extra repetition or context
    const extraReps = strategy === 'spaced_repetition' ? 2 : 1;

    for (let rep = 0; rep < extraReps; rep++) {
      for (const tmpl of templates) {
        const scheduledDate = new Date(startDate);
        scheduledDate.setDate(startDate.getDate() + Math.floor(totalMins / (2 * 60)));

        tasks.push({
          topic:        weakness.topic,
          track:        topicType === 'hr' ? 'HR' : topicType === 'aptitude' ? 'Aptitude' : 'Technical',
          taskType:     tmpl.type,
          title:        `${weakness.topic} — ${tmpl.label}${rep > 0 ? ` (Repeat ${rep + 1})` : ''}`,
          description:  `${tmpl.desc}\n\nStrategy: ${strategyLabel}${resources.length > 0 ? `\n\nResource: ${resources[0].title} (${resources[0].url})` : ''}`,
          durationMins: tmpl.durationMins,
          difficulty:   weakness.severity === 'critical' ? 'hard' : weakness.severity === 'moderate' ? 'medium' : 'easy',
          scheduledDate,
          status:       'not_started',
          source:       'improvement_roadmap',
          resources:    resources.length > 0 ? [resources[0]] : [],
        });
        totalMins += tmpl.durationMins;
      }
    }
  }

  // Create a Roadmap document (type: 'improvement')
  let roadmap;
  try {
    roadmap = await Roadmap.create({
      userId,
      type:         'improvement',
      status:       'active',
      strategy,
      loopIteration,
      sourceSessionId: mockSessionId || null,
      weaknesses:   topWeaknesses,
      totalTasks:   tasks.length,
      completedTasks: 0,
      estimatedHours: Math.ceil(totalMins / 60),
    });
  } catch (err) {
    logger.warn({ err: err.message }, 'Could not persist improvement roadmap — returning in-memory plan');
    return {
      type: 'improvement',
      strategy,
      loopIteration,
      tasks,
      totalTasks:     tasks.length,
      estimatedHours: Math.ceil(totalMins / 60),
      weaknesses:     topWeaknesses,
      note: 'Roadmap generated in-memory (DB save skipped).',
    };
  }

  // Persist tasks
  let savedTasks = [];
  try {
    savedTasks = await RoadmapTask.insertMany(tasks.map(t => ({ ...t, roadmapId: roadmap._id, userId })));
  } catch (err) {
    logger.warn({ err: err.message }, 'Could not persist roadmap tasks');
    savedTasks = tasks;
  }

  return {
    roadmap,
    tasks: savedTasks,
    totalTasks:     tasks.length,
    estimatedHours: Math.ceil(totalMins / 60),
    weaknesses:     topWeaknesses,
    strategy,
    strategyLabel,
    loopIteration,
  };
};
