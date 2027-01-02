import normalizeQuotes from 'lib/text/normalizeQuotes';

// 1. or 1) or (1) or 1: or 1 - or Step 1:
const NUMBER = String.raw`(?:step\s*)?\(?\d{1,3}(?:[.):](?!\d)|\s*[-–—](?=\s))`;
const LEADING_NUMBER = new RegExp(String.raw`^\s*${NUMBER}\s*`, 'i');
// A step ends with a full stop at the end of a line, or before a numbered line. Other line breaks only wrap its text.
const STEP_BREAK = new RegExp(String.raw`(?<=\.["')]?)\s*\n\s*|\s*\n\s*(?=${NUMBER})`, 'i');

/* The steps of a whole combo description, without the numbers they may start with. */
export default function splitSteps(description: string): string[] {
  return normalizeQuotes(description)
    .split(STEP_BREAK)
    .map((step) =>
      step
        .replace(LEADING_NUMBER, '')
        .replace(/\s*\n\s*/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}
