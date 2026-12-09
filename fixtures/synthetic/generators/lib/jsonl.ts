// JSON Lines bytes for fixtures: records serialized with JSON.stringify (key
// order as written), with raw lines for malformed input (README rule 1).

/** A line written byte for byte, for malformed or hand-shaped input. */
export class RawLine {
  readonly bytes: Buffer;
  constructor(bytes: Buffer | string) {
    this.bytes = Buffer.isBuffer(bytes) ? Buffer.from(bytes) : Buffer.from(bytes, 'utf8');
  }
}

export interface JsonlOptions {
  /** Line ending; default LF. */
  eol?: '\n' | '\r\n';
  /** Start the file with a UTF-8 byte-order mark. */
  bom?: boolean;
  /** End the last line with the line ending; default true. */
  finalNewline?: boolean;
}

/** One record per line: objects through JSON.stringify, RawLine as its bytes. */
export function jsonl(lines: unknown[], opts: JsonlOptions = {}): Buffer {
  const eol = Buffer.from(opts.eol ?? '\n', 'utf8');
  const parts: Buffer[] = [];
  if (opts.bom === true) parts.push(Buffer.from([0xef, 0xbb, 0xbf]));
  lines.forEach((line, i) => {
    if (i > 0) parts.push(eol);
    parts.push(line instanceof RawLine ? line.bytes : Buffer.from(JSON.stringify(line), 'utf8'));
  });
  if (lines.length > 0 && opts.finalNewline !== false) parts.push(eol);
  return Buffer.concat(parts);
}
