// RFC-0023 REQ-HCD-021, 024. A selector describes data, never a command.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CODEX_READING, readingProblem } from '../../agent-sync/src/codex.ts';
import { localFile } from './codex-context.ts';
import { matchCredentialPath } from './credential-guard.ts';

export const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
export class ReadingProblem extends Error {}

export function requireReading(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new ReadingProblem(reason);
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// JSON.parse keeps only the last duplicate. Compare the number of member
// separators outside strings with the number of surviving object members.
function parse(text: string): unknown {
  let members = 0;
  let value: unknown;
  try {
    value = JSON.parse(text, (_key, entry) => {
      if (object(entry)) members += Object.keys(entry).length;
      return entry;
    });
  } catch {
    throw new ReadingProblem('unreadable JSON');
  }
  for (const token of text.matchAll(/"(?:\\.|[^"\\])*"|:/g)) if (token[0] === ':') members--;
  requireReading(members === 0, 'duplicate JSON keys');
  return value;
}

function keys(text: string, names: string[]): string {
  parse(text);
  // Locate the original spans in validated JSON. Reserializing selected
  // objects would lose formatting, key order and large integer precision.
  const tokens = /"(?:\\.|[^"\\])*"|[[\]{}]|[^\s,:[\]{}"]+/g;
  const wanted = new Set(names.map((name) => JSON.stringify(name.split('.'))));
  const found = new Map<string, string>();
  const part: string[] = [];
  let size = 0;
  const visit = () => {
    const first = tokens.exec(text);
    requireReading(first && part.length <= 128, 'invalid or deeply nested JSON');
    if (first[0] === '{' || first[0] === '[') {
      let index = 0;
      while (true) {
        const start = tokens.lastIndex;
        const token = tokens.exec(text);
        requireReading(token, 'incomplete JSON');
        if (token[0] === '}' || token[0] === ']') break;
        if (first[0] === '[') tokens.lastIndex = start;
        part.push(first[0] === '[' ? String(index++) : JSON.parse(token[0]));
        visit();
        part.pop();
      }
    }
    const name = JSON.stringify(part);
    if (!wanted.has(name)) return;
    const raw = text.slice(first.index, tokens.lastIndex);
    size += raw.length;
    requireReading(size <= 1024 * 1024, 'oversized JSON selection');
    found.set(name, raw.startsWith('"') ? JSON.parse(raw) : raw);
  };
  visit();
  requireReading(found.size === wanted.size, 'missing selector key');
  return Array.from(wanted, (name) => found.get(name)).join('\n');
}

function section(lines: string[], title: string): string {
  let start = -1;
  let level = 0;
  let end = lines.length;
  let fence = '';
  for (const [index, line] of lines.entries()) {
    const marker = /^ {0,3}(\x60{3,}|~{3,})(.*)/.exec(line);
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = '';
      continue;
    }
    if (marker) {
      fence = marker[1];
      continue;
    }
    const heading = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|\s*$)/.exec(line);
    if (!heading) continue;
    if (heading[1].length <= level) end = Math.min(end, index);
    if (heading[2]?.trim().replace(/[ \t]+#+$/, '') !== title) continue;
    requireReading(start === -1, 'ambiguous section');
    start = index;
    level = heading[1].length;
  }
  requireReading(start !== -1, 'missing section');
  return lines.slice(start, end).join('');
}

type Scope = 'full' | { keys: string[] } | { section: string } | { lines: [number, number] };

// Only a well-formed selector can be retained as a session obligation.
function checkScope(scope: unknown): asserts scope is Scope {
  if (scope === 'full') return;
  requireReading(object(scope) && Object.keys(scope).length === 1, 'missing or ambiguous selector');
  if ('keys' in scope) {
    const names = scope.keys;
    requireReading(Array.isArray(names) && names.length > 0 && new Set(names).size === names.length, 'invalid key list');
    requireReading(
      names.every((name) => typeof name === 'string' && name.split('.').every(Boolean)),
      'invalid key',
    );
  } else if ('section' in scope) {
    requireReading(typeof scope.section === 'string' && scope.section.trim(), 'invalid section title');
  } else {
    const range = scope.lines;
    requireReading(Array.isArray(range) && range.length === 2 && range.every(Number.isSafeInteger), 'unsupported selector');
    requireReading(range[0] > 0 && range[0] <= range[1], 'invalid line range');
  }
}

function select(text: string, scope: Scope): string {
  if (scope === 'full') return text;
  if ('keys' in scope) return keys(text, scope.keys);
  const lines = text.match(/[^\r\n]*(?:\r\n?|\n|$)/g) ?? [];
  if (lines.at(-1) === '') lines.pop();
  if ('section' in scope) return section(lines, scope.section);
  const [first, last] = scope.lines;
  requireReading(last <= lines.length, 'line range outside source');
  return lines.slice(first - 1, last).join('');
}

export function readFile(root: string, relative: string, limit = 128 * 1024): Buffer {
  const file = path.join(root, relative);
  requireReading(localFile(root, file, true), 'missing or unsafe reading file');
  requireReading(fs.statSync(file).size <= limit, 'reading file exceeds size limit');
  return fs.readFileSync(file);
}

const decode = (bytes: Buffer) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
const kinds = ['file', 'pr', 'query', 'session', 'prompt'];
type Item = { id: string; kind: string; path: string; scope: Scope; sha256?: string };

function item(value: unknown, ids: Set<string>, directory: string): Item {
  requireReading(object(value) && Object.keys(value).every((key) => ['id', 'kind', 'path', 'scope', 'sha256'].includes(key)), 'unsupported item fields');
  const { id, kind, path: file, sha256 } = value;
  requireReading(typeof id === 'string' && /^[a-zA-Z0-9._-]+$/.test(id) && !ids.has(id), 'invalid or repeated reading id');
  ids.add(id);
  requireReading(typeof kind === 'string' && kinds.includes(kind), 'unsupported source kind');
  requireReading(
    typeof file === 'string' && file.split('/').every((p) => /^[\w.-]+$/.test(p) && !p.endsWith('.') && !/^(\.DS_Store|\._)/i.test(p)),
    'unsafe source path',
  );
  const local = directory && file.startsWith(directory + '/');
  const project = kind === 'file' && (/^(docs|rfcs|agents)\/.+\.(md|json)$/.test(file) || /^(?:[\w-]+\/)*AGENTS\.md$/.test(file));
  requireReading((project || local) && !/\.(jsonl|ndjson|db|sqlite3?|vscdb|pb)([.-]|$)/i.test(file), 'unapproved source path');
  requireReading(!local || !/^(?:reading\.json|codex-reading-.*)$/i.test(file.slice(directory.length + 1)), 'reserved reading file');
  requireReading(!local || sha256 !== undefined, 'missing snapshot pin');
  requireReading(sha256 === undefined || (typeof sha256 === 'string' && /^[a-f0-9]{64}$/.test(sha256)), 'invalid source pin');
  checkScope(value.scope);
  return { id, kind, path: file, scope: value.scope, sha256 };
}

function source(root: string, entry: Item) {
  requireReading(!matchCredentialPath(entry.path, process.env, root), 'protected source');
  const raw = readFile(root, entry.path, 1024 * 1024);
  const bytes = digest(raw);
  requireReading(entry.sha256 === undefined || bytes === entry.sha256, 'stale source pin');
  const text = select(decode(raw), entry.scope);
  requireReading(text.length > 0, 'empty reading selection');
  const skill = entry.kind === 'file' && entry.scope === 'full' && /^agents\/skills\/[\w.-]+\/SKILL\.md$/.test(entry.path);
  return { kind: entry.kind, text, bytes, skill };
}

function checked<T>(label: string, index: number, fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    const reason = error instanceof ReadingProblem ? error.message : 'unreadable source';
    throw new ReadingProblem(label + ' item ' + (index + 1) + ' has ' + reason);
  }
}

// Capture the complete declaration before opening any selected source.
// A refreshed snapshot pin leaves the source and its selector unchanged.
export function manifest(root: string, directory: string, ids: Set<string>, label = 'repository') {
  const name = directory ? directory + '/reading.json' : CODEX_READING;
  const raw = readFile(root, name);
  if (!directory) {
    const issue = readingProblem(root);
    if (issue) throw new ReadingProblem('repository reading baseline: ' + issue);
  }
  const list = parse(decode(raw));
  requireReading(object(list) && list.version === 1 && Object.keys(list).length === 2 && Array.isArray(list.items), 'invalid reading manifest');
  requireReading(list.items.length > 0 && list.items.length <= 512, 'empty or oversized reading manifest');
  const items = list.items.map((value, index) => checked(label, index, () => item(value, ids, directory)));
  const obligations = items.map((entry) => digest(JSON.stringify([entry.id, entry.kind, entry.path, entry.scope])));
  return { label, policy: digest(raw), obligations, items };
}

export function selections(root: string, layer: ReturnType<typeof manifest>) {
  let total = 0;
  return layer.items.map((entry, index) =>
    checked(layer.label, index, () => {
      const selected = source(root, entry);
      total += selected.text.length;
      requireReading(total <= 8 * 1024 * 1024, 'reading selections exceed size limit');
      return selected;
    }),
  );
}
