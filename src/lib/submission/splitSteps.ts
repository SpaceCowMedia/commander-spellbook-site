import normalizeQuotes from 'lib/text/normalizeQuotes';

// 1. or 1) or (1) or 1: or 1 - or Step 1:
const LEADING_NUMBER = /^(?:step\s*)?\(?\d{1,3}(?:[.):](?!\d)|\s*[-–—](?=\s))\s*/i;
// A line that starts with a lowercase letter goes on with the step above it, unless that one ends with a full stop.
const WRAP = /(?<!\s|\.["')]?)\s*\n\s*(?=\p{Ll})(?!step\s*\(?\d)/gu;

/* The steps of a whole combo description, without the numbers they may start with. */
export default function splitSteps(description: string): string[] {
  return normalizeQuotes(description)
    .replace(WRAP, ' ')
    .split('\n')
    .map((step) => step.trim().replace(LEADING_NUMBER, ''))
    .filter(Boolean);
}
