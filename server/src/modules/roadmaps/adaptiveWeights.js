/**
 * Adaptive Weights — Phase 11
 * Simple contextual bandit logic that re-weights topic priorities
 * based on student task feedback (too_easy / just_right / too_hard).
 */

const DEFAULT_WEIGHTS = {
  Technical: 0.40,
  Aptitude:  0.30,
  HR:        0.30,
};

const LEARNING_RATE = 0.05;

/**
 * Update adaptive weights based on task feedback.
 * @param {Object} current  - { Technical: 0.4, Aptitude: 0.3, HR: 0.3 }
 * @param {string} track    - Track name the feedback is for
 * @param {string} feedback - 'too_easy' | 'just_right' | 'too_hard'
 * @returns {Object} Updated weights (always sum to 1.0)
 */
export function updateWeights(current = DEFAULT_WEIGHTS, track, feedback) {
  const weights = { ...current };

  if (!weights[track]) return weights;

  if (feedback === 'too_hard') {
    // Increase weight for this track (needs more attention)
    weights[track] = Math.min(0.7, weights[track] + LEARNING_RATE);
  } else if (feedback === 'too_easy') {
    // Decrease weight (student is comfortable here)
    weights[track] = Math.max(0.1, weights[track] - LEARNING_RATE);
  }
  // 'just_right' → no change

  // Renormalize to sum = 1.0
  const total = Object.values(weights).reduce((s, v) => s + v, 0);
  for (const k in weights) weights[k] = +(weights[k] / total).toFixed(4);

  return weights;
}

/**
 * Reorder task list based on adaptive weights.
 * Tasks from higher-weight tracks get lower order numbers (appear first).
 */
export function prioritizeTasks(tasks, weights = DEFAULT_WEIGHTS) {
  return [...tasks].sort((a, b) => {
    const wA = weights[a.track] ?? 0.33;
    const wB = weights[b.track] ?? 0.33;
    if (wB !== wA) return wB - wA;    // Higher weight first
    return (a.order ?? 0) - (b.order ?? 0);  // Then original order
  });
}

export { DEFAULT_WEIGHTS };
