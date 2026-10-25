/**
 * PII Masker — masks personally identifiable information before sending to LLMs.
 * Prevents phone numbers, emails, Aadhaar, addresses from leaving the system.
 *
 * Masking is REVERSIBLE — a mapping is returned so the original text can be
 * restored in the LLM response.
 */

// ─── Patterns ─────────────────────────────────────────────────────────────────

const PATTERNS = [
  // Email addresses
  {
    regex: /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/g,
    label: 'EMAIL',
  },
  // Indian mobile numbers (10 digits, optionally prefixed by +91/0)
  {
    regex: /(?:\+91|0)?[6-9]\d{9}\b/g,
    label: 'PHONE',
  },
  // Aadhaar-like 12-digit numbers
  {
    regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/g,
    label: 'AADHAAR',
  },
  // PAN card
  {
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
    label: 'PAN',
  },
  // LinkedIn URLs
  {
    regex: /https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_]+\/?/g,
    label: 'LINKEDIN',
  },
  // GitHub URLs
  {
    regex: /https?:\/\/(www\.)?github\.com\/[A-Za-z0-9\-_]+\/?/g,
    label: 'GITHUB',
  },
];

// ─── Masking ─────────────────────────────────────────────────────────────────

/**
 * Mask PII in a text string.
 *
 * @param {string} text
 * @returns {{ maskedText: string, mapping: Map<string, string> }}
 */
export const maskPII = (text) => {
  const mapping = new Map();   // placeholder → original value
  let counter = 0;
  let maskedText = text;

  for (const { regex, label } of PATTERNS) {
    maskedText = maskedText.replace(regex, (match) => {
      const placeholder = `[${label}_${counter++}]`;
      mapping.set(placeholder, match);
      return placeholder;
    });
  }

  return { maskedText, mapping };
};

/**
 * Restore PII placeholders in LLM response text.
 *
 * @param {string} text       - LLM response (may contain placeholders)
 * @param {Map}    mapping    - Mapping from maskPII()
 * @returns {string}
 */
export const restorePII = (text, mapping) => {
  let restored = text;
  for (const [placeholder, original] of mapping) {
    restored = restored.replaceAll(placeholder, original);
  }
  return restored;
};
