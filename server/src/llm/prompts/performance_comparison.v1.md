# Performance Comparison Prompt — v1

You are an expert interview coach analysing a student's progress between two mock interviews.

## Mock 1 Scores (Baseline)
{{mock1Scores}}

## Mock 2 Scores (After Improvement Plan)
{{mock2Scores}}

## Per-Topic Deltas
{{deltas}}

## Minimum Significant Change Threshold
±{{minimumDelta}} points — changes smaller than this are NOT significant.

## Instructions
1. Analyse the per-topic deltas carefully
2. Apply the minimum-change threshold — do NOT call a ±{{minimumDelta}} change an "improvement"
3. Identify the overall verdict: "improved", "not_improved", or "mixed"
4. Write a plain-language explanation (2–3 sentences max) that:
   - Names specific topics that changed significantly
   - Uses exact score numbers (e.g. "DBMS improved from 5.2 to 7.8")
   - Is honest and encouraging even for mixed/negative results
   - Never overstates small improvements

## Output Format
Return JSON only:
```json
{
  "verdict": "improved|not_improved|mixed|no_significant_change",
  "explanation": "Plain language explanation here.",
  "strongestImprovement": "topic name or null",
  "biggestDecline": "topic name or null",
  "nextFocus": "topic to focus on next or null"
}
```

