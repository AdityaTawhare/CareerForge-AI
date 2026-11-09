/**
 * Coach Service — Phase 17
 * RAG-powered AI Coach using LLM + student's own data as context
 */
import CoachThread from '../../models/CoachThread.js';
import GapReport   from '../../models/GapReport.js';
import Resume      from '../../models/Resume.js';
import MockSession from '../../models/MockSession.js';
import ReadinessReport from '../../models/ReadinessReport.js';
import { geminiProvider }   from '../../llm/providers/gemini.js';
import { groqProvider }     from '../../llm/providers/groq.js';

const MAX_HISTORY = 20; // messages to keep in thread

/** Build RAG context from student's own data */
async function buildContext(userId) {
  const sources = [];
  const contextParts = [];

  // Resume
  const resume = await Resume.findOne({ userId }).sort({ createdAt: -1 }).lean();
  if (resume?.parsedData) {
    const pd = resume.parsedData;
    const skills = pd.skills?.map(s => (typeof s === 'string' ? s : s.name)).filter(Boolean).join(', ') || 'N/A';
    const projects = pd.projects?.map(p => p.name || p.title).filter(Boolean).join(', ') || 'N/A';
    contextParts.push(`Student Resume:\n- Name: ${pd.name || 'Student'}\n- Skills: ${skills}\n- Projects: ${projects}`);
    sources.push({ title: 'Your Resume', url: '/app/resume' });
  }

  // Gap Report
  const gap = await GapReport.findOne({ userId }).sort({ createdAt: -1 }).lean();
  if (gap) {
    const weakSkills = gap.skillGaps?.slice(0, 5).map(g => g.skill || g.skillName).filter(Boolean).join(', ') || 'N/A';
    contextParts.push(`Gap Analysis:\n- Overall readiness: ${gap.overallReadinessScore ?? 'N/A'}%\n- Top weak areas: ${weakSkills}`);
    sources.push({ title: 'Your Gap Report', url: '/app/gap' });
  }

  // Recent Mock Sessions
  const mocks = await MockSession.find({ userId }).sort({ createdAt: -1 }).limit(3).lean();
  if (mocks.length) {
    const mockSummary = mocks.map(m =>
      `  - ${m.type || 'Mock'} session (score: ${m.overallScore ?? 'pending'})`
    ).join('\n');
    contextParts.push(`Recent Mock Sessions:\n${mockSummary}`);
    sources.push({ title: 'Your Mock History', url: '/app/mocks' });
  }

  // Readiness Report
  const readiness = await ReadinessReport.findOne({ userId }).sort({ createdAt: -1 }).lean();
  if (readiness) {
    contextParts.push(`Readiness Assessment:\n- Score: ${readiness.overallScore}/100\n- Decision: ${readiness.decision}\n- Key reasons: ${(readiness.reasons || []).slice(0, 3).join('; ')}`);
    sources.push({ title: 'Your Readiness Report', url: '/app/readiness' });
  }

  return { context: contextParts.join('\n\n'), sources };
}

/** Build system prompt */
function buildSystemPrompt(context) {
  return `You are CareerForge AI Coach, an expert placement preparation assistant.
You help students prepare for campus placements by answering questions about technical topics,
aptitude, HR interviews, resume improvement, company-specific preparation, and career strategy.

${context ? `Here is the student's current data:\n\n${context}\n\nUse this to give personalised advice.` : ''}

Rules:
- Be concise, specific and actionable.
- If you don't know something or the data doesn't support an answer, say "I'm not sure about this — here's what I found based on your profile" and give a best-effort answer.
- Always cite what data you used (e.g., "Based on your gap report...").
- Never make up specific company interview processes — only provide general guidance unless company data is in context.
- Keep responses under 400 words unless the student asks for a detailed explanation.`;
}

/** Send a message and get AI response */
export async function chat(userId, message) {
  // Load or create thread
  let thread = await CoachThread.findOne({ userId });
  if (!thread) {
    thread = new CoachThread({ userId, messages: [] });
  }

  // Build RAG context
  const { context, sources } = await buildContext(userId);
  const systemPrompt = buildSystemPrompt(context);

  // Build message history for LLM (last N messages)
  const history = thread.messages.slice(-MAX_HISTORY).map(m => ({
    role: m.role,
    content: m.content,
  }));

  // Call LLM
  let assistantContent = '';
  let usedSources = sources;

  try {
    // Build a single prompt string for the provider
    const historyText = history.map(m => `${m.role === 'user' ? 'Student' : 'Coach'}: ${m.content}`).join('\n');
    const fullPrompt = `${systemPrompt}\n\n${historyText ? `Conversation so far:\n${historyText}\n\n` : ''}Student: ${message}\nCoach:`;

    // Try Gemini first, then Groq
    let result = null;
    try {
      result = await geminiProvider.generate(fullPrompt, { temperature: 0.7, maxTokens: 600 });
    } catch (_e1) {
      result = await groqProvider.generate(fullPrompt, { temperature: 0.7, maxTokens: 600 });
    }

    assistantContent = result?.text || '';
    if (!assistantContent || typeof assistantContent !== 'string') {
      throw new Error('Empty LLM response');
    }
  } catch (_err) {
    // Fallback: keyword-based guidance
    assistantContent = generateFallbackResponse(message, context);
    usedSources = sources.length ? sources : [{ title: 'CareerForge Knowledge Base', url: '/app/coach' }];
  }

  // Save messages
  thread.messages.push({ role: 'user', content: message });
  thread.messages.push({ role: 'assistant', content: assistantContent, sources: usedSources });

  // Trim history to last 50 messages
  if (thread.messages.length > 50) {
    thread.messages = thread.messages.slice(-50);
  }

  await thread.save();

  return {
    message: assistantContent,
    sources: usedSources,
    threadId: thread._id,
  };
}

/** Get chat history */
export async function getHistory(userId) {
  const thread = await CoachThread.findOne({ userId }).lean();
  return thread?.messages ?? [];
}

/** Clear chat history */
export async function clearHistory(userId) {
  await CoachThread.deleteOne({ userId });
}

/** Keyword-based fallback response */
function generateFallbackResponse(message, _context) {
  const msg = message.toLowerCase();

  if (msg.includes('focus') || msg.includes('this week') || msg.includes('prepare')) {
    return "Based on your profile, I'd suggest focusing on your top weak areas identified in your gap report. Practice 2–3 DSA problems daily, review your weak aptitude topics, and prepare 2–3 strong answers for common HR questions like 'Tell me about yourself'. I'm not sure about all specifics — here's what I found based on your data.";
  }
  if (msg.includes('tell me about yourself') || msg.includes('introduce')) {
    return "Structure your 'Tell me about yourself' as: 1) Who you are (name, degree, college), 2) Your strongest technical skills with one project highlight, 3) Why you're interested in this company/role, 4) One achievement that sets you apart. Keep it under 90 seconds. Practice out loud at least 5 times.";
  }
  if (msg.includes('resume') || msg.includes('cv')) {
    return "For a strong placement resume: 1) Lead with a 2-line summary tailored to the target role. 2) List only relevant skills — avoid padding. 3) Every project should have a 'Result' statement (e.g., 'Reduced load time by 40%'). 4) Keep it to 1 page for freshers. Use action verbs: Built, Designed, Optimised, Led.";
  }
  if (msg.includes('dsa') || msg.includes('data structure') || msg.includes('algorithm')) {
    return "For DSA preparation: Focus on Arrays, Strings, LinkedList, Trees, Graphs, DP, Sliding Window, and Two Pointers. Solve at least 100 problems on LeetCode (Easy + Medium). Start with NeetCode 150 roadmap. For each topic, understand the pattern before grinding problems.";
  }
  if (msg.includes('tcs') || msg.includes('infosys') || msg.includes('wipro') || msg.includes('cognizant')) {
    const company = msg.includes('tcs') ? 'TCS' : msg.includes('infosys') ? 'Infosys' : msg.includes('wipro') ? 'Wipro' : 'Cognizant';
    return `For ${company}: Typically 3 rounds — Aptitude + Coding → Technical Interview → HR. Focus on aptitude (quantitative, logical, verbal), basic DSA (arrays, strings, sorting), OOP concepts, and project explanation. I'm not sure about their latest process — check their official portal and CareerForge company insights for updated info.`;
  }
  if (msg.includes('aptitude') || msg.includes('quant') || msg.includes('logical')) {
    return "For aptitude: 1) Quantitative — Time & Work, Profit & Loss, Percentages, Ratios, Speed & Distance. 2) Logical — Number Series, Blood Relations, Seating Arrangement, Syllogisms. 3) Verbal — Reading Comprehension, Error Detection. Practice daily with IndiaBix or RS Aggarwal. Speed + accuracy both matter.";
  }
  if (msg.includes('hr') || msg.includes('interview') || msg.includes('soft skill')) {
    return "Key HR questions to prepare: 1) Tell me about yourself, 2) Strengths & Weaknesses, 3) Why this company?, 4) Where do you see yourself in 5 years?, 5) Situation-based (STAR method). Research the company before every interview. Dress formally, make eye contact, and be honest.";
  }

  return "I'm not sure about the specifics of your question — here's what I can suggest: Review your gap report for priority areas, practice daily DSA on LeetCode, and prepare standard HR answers. For company-specific prep, check the CareerForge company insights section. Feel free to ask me more specific questions!";
}
