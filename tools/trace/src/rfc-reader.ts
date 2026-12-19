// RFC-0036. Only the compact header is regenerated. Every other view is a slice of the source.
import { isUtf8 } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

const usage = `Usage: npm run --silent rfc -- [RFC-]<number> [--header | --full]
  Use one to four digits. The default view shortens the change log.
  --header  Print the original header up to the Summary heading.
  --full    Print the complete file.
  --help    Show this help.
`;

function compactHeader(header: Buffer, number: string): string | undefined {
  if (!isUtf8(header)) return;
  const text = header.toString();
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  if (/[\r\n]/.test(text.replaceAll(newline, ''))) return;
  const [title, metadata, introduction, ...history] = text.split(newline + newline);
  if (!title.startsWith(`# RFC-${number}: `) || !/^# RFC-\d{4}: \S.*$/.test(title)) return;
  if (!metadata || !introduction || !history.length) return;

  const [status, created, authors, ...rest] = metadata.split(newline);
  if (!/^- Status: \S/.test(status) || !/^- Created: \d{4}-\d{2}-\d{2}$/.test(created) || !/^- Authors: \S/.test(authors)) return;
  const kept = [title, '', status];
  let index = 0;
  // An indented list item may introduce another field. Only omit plain author continuations.
  while (rest[index]?.startsWith('  ')) {
    if (/^\s*(?:[-+*]|\d+[.)])(?:\s|$)/.test(rest[index])) return;
    index++;
  }
  for (const field of ['- Supersedes:', '- Superseded by:']) {
    const line = rest[index];
    if (line?.startsWith(field)) {
      if (line.slice(field.length).trim()) kept.push(line);
      index++;
    }
  }
  if (index !== rest.length) return;

  // RFC-0001 and RFC-0002 introduce the list with a wrapped parenthetical.
  if (introduction !== 'Versions:' && !/^Versions \([^()]+\):?$/.test(introduction)) return;
  const version = /^- (v\d+\.\d+)(?= |:|$)/;
  const entries = history.join(newline + newline).split(newline);
  const latest = version.exec(entries[0])?.[1];
  if (!latest || entries.some((line) => line !== '' && !line.startsWith('  ') && !version.test(line))) return;

  const summary = text.split(newline).length;
  kept.push(
    `- Latest version: ${latest}`,
    `- Summary starts at line ${summary}. Read the original header with \`npm run --silent rfc -- ${number} --header\`.`,
    '',
    '',
  );
  return kept.join(newline);
}

function readRfc(number: string): Buffer {
  const matches = fs
    .readdirSync('rfcs', { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.startsWith(`${number}-`) && entry.name.endsWith('.md'));
  if (matches.length !== 1) throw new Error(`Found ${matches.length} files. Ensure exactly one rfcs/${number}-*.md exists.`);
  return fs.readFileSync(path.join('rfcs', matches[0].name));
}

function summaryOffset(source: Buffer): number | undefined {
  // Latin-1 keeps line indices equal to byte offsets, including for UTF-8 and malformed headers.
  let fence = '';
  let comment = false;
  for (const match of source.toString('latin1').matchAll(/^.*$/gm)) {
    const line = match[0];
    if (comment) {
      if (line.includes('-->')) comment = false;
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = '';
    } else if (marker) {
      fence = marker[1];
    } else if (/^ {0,3}<!--/.test(line)) {
      comment = !line.includes('-->');
    } else if (/^ {0,3}##(?:[ \t]|$)/.test(line)) {
      return line === '## Summary' ? match.index : undefined;
    }
  }
}

function view(args: string[]): Buffer | string {
  if (args.length === 1 && args[0] === '--help') return usage;
  const mode = args.find((arg) => arg === '--header' || arg === '--full');
  const input = args.find((arg) => arg !== mode) ?? '';
  const digits = /^(?:RFC-)?(\d{1,4})$/.exec(input)?.[1];
  if (!digits || args.length !== (mode ? 2 : 1)) throw new Error(`Invalid arguments.\n${usage}`);
  const number = digits.padStart(4, '0');
  let source: Buffer;
  try {
    source = readRfc(number);
  } catch (error) {
    throw new Error(`Cannot read RFC-${number}. Check rfcs/ and file permissions. ${error}`);
  }
  if (mode === '--full') return source;

  const offset = summaryOffset(source);
  if (offset !== undefined) {
    const header = source.subarray(0, offset);
    if (mode === '--header') return header;
    const compact = compactHeader(header, number);
    if (compact) return Buffer.concat([Buffer.from(compact), source.subarray(offset)]);
  } else if (mode === '--header') {
    throw new Error(`RFC-${number} has no safe Summary boundary. Use --full.`);
  }
  process.stderr.write(`RFC-${number} has an unfamiliar header. Showing the full file.\n`);
  return source;
}

process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE') return;
  process.stderr.write(`Cannot write RFC output. Check the destination. ${error}\n`);
  process.exitCode = 1;
});

try {
  process.stdout.write(view(process.argv.slice(2)));
} catch (error) {
  process.stderr.write(`${error}\n`);
  process.exitCode = 1;
}
