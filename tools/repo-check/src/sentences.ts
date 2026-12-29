// Unified linear O(n) ReDoS-free sentence counter
// (RFC-0041 REQ-ISS-005, REQ-ISS-015(5); RFC-0040 REQ-GOV-051, REQ-GOV-070; D1062-005).
//
// Zero-dependency acyclic leaf helper (Node built-ins only; no external packages).

function isAsciiAlnum(code: number): boolean {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isContentChar(code: number): boolean {
  return isAsciiAlnum(code) || code >= 0xc0;
}

function isSentencePunct(code: number): boolean {
  return code === 46 || code === 33 || code === 63; // . ! ?
}

function isClosingWrapper(code: number): boolean {
  return code === 34 || code === 39 || code === 41 || code === 93; // " ' ) ]
}

function isWhitespace(code: number): boolean {
  return code === 32 || code === 9 || code === 10 || code === 13 || code === 11 || code === 12 || code === 0xa0;
}

/**
 * Strips matched inline backtick code spans (replaced with the neutral token
 * `code`) and Markdown link targets `](...)` (replaced with `]`) in strictly
 * linear O(n) worst-case time using pre-indexed backtick-run length buckets
 * with monotonic cursors and a single-pass link-target scanner.
 */
function stripCodeAndLinks(text: string): string {
  const n = text.length;
  const buckets = new Map<number, Array<{ start: number; end: number }>>();

  for (let i = 0; i < n; ) {
    if (text.charCodeAt(i) !== 96) {
      i += 1;
      continue;
    }
    let end = i + 1;
    while (end < n && text.charCodeAt(end) === 96) end += 1;
    const len = end - i;
    const list = buckets.get(len);
    if (list === undefined) buckets.set(len, [{ start: i, end }]);
    else list.push({ start: i, end });
    i = end;
  }

  const cursors = new Map<number, number>();
  const out: string[] = [];
  let noMoreCloseParen = false;

  for (let i = 0; i < n; ) {
    const ch = text.charCodeAt(i);
    if (ch === 96) {
      let runEnd = i + 1;
      while (runEnd < n && text.charCodeAt(runEnd) === 96) runEnd += 1;
      const len = runEnd - i;
      const bucket = buckets.get(len);
      if (bucket !== undefined) {
        let cursor = cursors.get(len) ?? 0;
        while (cursor < bucket.length && bucket[cursor].start < runEnd) cursor += 1;
        if (cursor < bucket.length) {
          const close = bucket[cursor];
          cursors.set(len, cursor + 1);
          out.push('code');
          i = close.end;
          continue;
        }
        cursors.set(len, cursor);
      }
      out.push(text.slice(i, runEnd));
      i = runEnd;
      continue;
    }

    if (!noMoreCloseParen && ch === 93 && i + 1 < n && text.charCodeAt(i + 1) === 40) {
      const close = text.indexOf(')', i + 2);
      if (close === -1) {
        noMoreCloseParen = true;
        out.push(']');
        i += 1;
      } else {
        out.push(']');
        i = close + 1;
      }
      continue;
    }

    let j = i + 1;
    while (j < n) {
      const next = text.charCodeAt(j);
      if (next === 96 || (!noMoreCloseParen && next === 93 && j + 1 < n && text.charCodeAt(j + 1) === 40)) break;
      j += 1;
    }
    out.push(text.slice(i, j));
    i = j;
  }

  return out.join('');
}

/**
 * Counts sentences in `text` in strictly linear O(n) worst-case time:
 * - strips matched inline code spans and Markdown link targets `](...)`;
 * - masks the six standard abbreviations (`e.g.`, `i.e.`, `etc.`, `vs.`, `incl.`, `cf.`);
 * - masks internal dots inside versions, decimals and dotted filenames (`v0.1`, `9.05x`, `config.yml`);
 * - counts terminal runs of `[.!?]+["')\]]*` followed by whitespace or end-of-string
 *   when preceded by word/alphanumeric content, plus a final unpunctuated sentence.
 */
export function countSentences(text: string): number {
  if (text.length === 0) return 0;

  const masked = stripCodeAndLinks(text)
    .replace(/\b(?:e\.g|i\.e)\./gi, 'eg')
    .replace(/\b(?:etc|vs|incl|cf)\./gi, 'etc')
    .replace(/(?<=[A-Za-z0-9])\.(?=[A-Za-z0-9])/g, '_');

  const n = masked.length;
  let count = 0;
  let hasContent = false;

  for (let i = 0; i < n; ) {
    const code = masked.charCodeAt(i);
    if (isSentencePunct(code)) {
      let j = i + 1;
      while (j < n && isSentencePunct(masked.charCodeAt(j))) j += 1;
      let k = j;
      while (k < n && isClosingWrapper(masked.charCodeAt(k))) k += 1;
      if (k === n || isWhitespace(masked.charCodeAt(k))) {
        if (hasContent) {
          count += 1;
          hasContent = false;
        }
      }
      i = k;
      continue;
    }
    if (isContentChar(code)) hasContent = true;
    i += 1;
  }

  if (hasContent) count += 1;
  return count;
}
