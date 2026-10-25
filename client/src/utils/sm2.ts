/**
 * SM-2 Spaced Repetition Algorithm (simplified)
 * Based on the SuperMemo SM-2 algorithm.
 *
 * quality: 0-5 (0=blackout, 5=perfect)
 * Returns new interval (days) and next easiness factor.
 */
export function sm2(card: { ef: number; interval: number; repetitions: number }, quality: number) {
  // Clamp quality 0–5
  const q = Math.max(0, Math.min(5, quality));

  let { ef, interval, repetitions } = card;

  if (q >= 3) {
    // Correct response
    if (repetitions === 0)      interval = 1;
    else if (repetitions === 1) interval = 6;
    else                        interval = Math.round(interval * ef);
    repetitions += 1;
  } else {
    // Incorrect — reset
    repetitions = 0;
    interval = 1;
  }

  // Update easiness factor
  ef = Math.max(1.3, ef + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));

  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);

  return { ef, interval, repetitions, nextReview };
}

/**
 * Convert a rating button label to SM-2 quality score.
 */
export function ratingToQuality(rating: 'again' | 'hard' | 'good' | 'easy'): number {
  const map = { again: 0, hard: 2, good: 4, easy: 5 };
  return map[rating] ?? 3;
}
