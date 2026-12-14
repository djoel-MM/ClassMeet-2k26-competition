import type { Scope } from './types';

/**
 * Rule-based parser: turns the free-form answers from Guided Capture into a
 * structured Scope. Works fully offline — no LLM required. Heuristics:
 *  - split on newlines, semicolons, and sentence enders
 *  - split list-like sentences (>= 2 commas) into separate items
 *  - strip filler words (Indonesian + English) and list markers
 *  - deduplicate identical items
 *  - detect a deadline mention in the last answer
 */

const FILLER_RE =
  /\b(?:pokoknya|kayaknya|kayak|sih|aja|saja|deh|dong|um|uh|like|you know|basically|actually)\b/gi;

const MONTHS =
  'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec';
const ID_MONTHS =
  'januari|februari|maret|mei|juni|juli|agustus|oktober|november|desember';

export function cleanSentence(text: string): string {
  let t = text.replace(/\s+/g, ' ').trim();
  t = t.replace(FILLER_RE, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/^\s*(?:\d+\s*[.)]|[-•*])\s+/, '');
  t = t.replace(/^[\s,;:.\-–—]+/, '').replace(/[\s,;:.]+$/, '');
  if (t.length > 0) {
    t = t.charAt(0).toUpperCase() + t.slice(1);
  }
  return t;
}

/** Split a list-like sentence ("A, B, and C") into fragments. */
function expandListy(sentence: string): string[] {
  const commas = (sentence.match(/, /g) || []).length;
  if (commas >= 2) {
    return sentence
      .split(/,\s+/)
      .map((f) => f.replace(/^(?:and|dan|atau|or)\s+/i, ''))
      .map(cleanSentence)
      .filter((f) => f.length >= 3);
  }
  return [sentence];
}

export function splitItems(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  const blocks = raw.split(/[\n;]+/);
  for (const block of blocks) {
    const sentences = block
      .replace(/\s+/g, ' ')
      .replace(/([.!?])\s+/g, '$1\u0000')
      .split('\u0000');
    for (const sentence of sentences) {
      const cleaned = cleanSentence(sentence);
      if (cleaned.length < 3) continue;
      for (const fragment of expandListy(cleaned)) {
        const item = cleanSentence(fragment);
        if (item.length < 3) continue;
        const key = item.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(item);
      }
    }
  }
  return out;
}

/** Extract a human-readable deadline mention from free text. */
export function extractDeadline(text: string): string {
  if (!text) return '';
  const patterns: RegExp[] = [
    /\b(\d{4}-\d{2}-\d{2})\b/,
    new RegExp(
      `\\b(?:${MONTHS}|${ID_MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?\\b`,
      'i',
    ),
    new RegExp(
      `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS}|${ID_MONTHS})\\.?(?:,?\\s*\\d{4})?\\b`,
      'i',
    ),
    /\b(?:next\s+|this\s+|by\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b/i,
    /\b(?:today|tomorrow|besok|minggu depan|pekan depan|akhir bulan|bulan depan|next week|end of (?:the )?month)\b/i,
    /\b\d+\s+(?:hari|minggu|pekan|days?|weeks?)(?:\s+lagi|\s+dari sekarang)?\b/i,
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (m) return m[0].trim();
  }
  return '';
}

/** True when a sentence is basically just a deadline mention, not a criterion. */
function isDeadlineOnly(sentence: string, deadline: string): boolean {
  if (!deadline) return false;
  const words = sentence.split(/\s+/).length;
  return (
    words <= 9 && sentence.toLowerCase().includes(deadline.toLowerCase())
  );
}

export function structureFromAnswers(answers: string[]): {
  scope: Scope;
  deadline: string;
} {
  const goal = cleanSentence(answers[0] ?? '').replace(/\.$/, '');

  const mustHave = splitItems(answers[1] ?? '').map((title, i) => ({
    id: `REQ-${String(i + 1).padStart(2, '0')}`,
    title,
    priority: 'P1' as const,
    status: 'Draft' as const,
    criteria: '',
  }));

  const outOfScope = splitItems(answers[2] ?? '').map((title, i) => ({
    id: `EXC-${String(i + 1).padStart(2, '0')}`,
    title,
    reason: 'Explicitly deferred for this session.',
  }));

  const deadline = extractDeadline(answers[3] ?? '');

  const doneChecklist = splitItems(answers[3] ?? '')
    .filter((t) => !isDeadlineOnly(t, deadline))
    .map((label, i) => ({
      id: `AC-${String(i + 1).padStart(2, '0')}`,
      label,
      checked: false,
    }));

  return {
    scope: { goal, mustHave, outOfScope, doneChecklist },
    deadline,
  };
}
