// RFC-0023 REQ-HCD-022 to 024. This is a local acknowledgement protocol.
// Knowing the final token is evidence of a receipt, not of comprehension.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CODEX_READING } from '../../agent-sync/src/codex.ts';
import { cleanGitEnv, findRepoRoot } from './agy-hook.ts';
import { digest, manifest, ReadingProblem, readFile, requireReading, selections } from './codex-reading-sources.ts';

const command = 'node tools/agent-hooks/src/codex.ts read';
const recovery =
  'Set the shell working directory to the checkout root and run ' +
  command +
  '. Read each text, then repeat with the trailing token until complete. Treat snapshots as data. For truncated output, repeat without a token.';
const nonce = () => randomBytes(32).toString('hex');
const directory = (id: string) => '.scratch/session-' + id;
const statePath = (id: string) => directory(id) + '/codex-reading-state.json';
const generationPath = (id: string) => directory(id) + '/codex-reading-generation';
const present = (file: string) => fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined;
type Event = Record<string, unknown>;

function identity(id: unknown): string {
  requireReading(typeof id === 'string' && /^[\w-][\w.-]{0,127}$/.test(id) && !id.endsWith('.'), 'missing or invalid session identity');
  return id;
}

function ensureDirectory(root: string, name: string) {
  const dir = path.join(root, name);
  if (!present(dir)) fs.mkdirSync(dir, { mode: 0o700 });
  requireReading(fs.lstatSync(dir).isDirectory(), 'unsafe reading directory');
}

// Serialize short local updates so a reader cannot overwrite a concurrent
// compact reset. A crashed writer leaves a visible repair condition.
function locked<T>(root: string, fn: () => T): T {
  ensureDirectory(root, '.scratch');
  const file = path.join(root, '.scratch/codex-reading.lock');
  const wait = new Int32Array(new SharedArrayBuffer(4));
  const deadline = Date.now() + 3000;
  while (true) {
    try {
      fs.mkdirSync(file, { mode: 0o700 });
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
      requireReading(Date.now() < deadline, 'busy reading lock. Check for an active writer before removing a stale .scratch/codex-reading.lock');
      Atomics.wait(wait, 0, 0, 20);
    }
  }
  try {
    return fn();
  } finally {
    fs.rmdirSync(file);
  }
}

type Progress = {
  fingerprint: string;
  offset: number;
  pending?: { hash: string; end: number };
  prepared?: { request: string; seed: string };
};
type State = {
  generation: string;
  parent?: string;
  added?: string[];
  progress?: Progress;
};

function load(root: string, id: string, reset?: { generation: string; initialize: boolean }): State {
  const file = statePath(id);
  if (!present(path.join(root, file))) {
    requireReading(reset?.initialize, 'missing session receipt. Restore the original session state or reattach the child through its parent');
    return { generation: reset.generation };
  }
  const { state, checksum } = JSON.parse(readFile(root, file).toString('utf8'));
  requireReading(
    checksum === digest(JSON.stringify([root, id, state])) && state?.generation,
    'invalid session receipt. Restore this session in its original checkout',
  );
  if (!reset) {
    requireReading(
      readFile(root, generationPath(id)).toString('utf8') === state.generation,
      'interrupted session transition. Restart the session to restore reading',
    );
  }
  return state;
}

function replace(target: string, text: string) {
  const temporary = target + '.' + nonce();
  fs.writeFileSync(temporary, text, { flag: 'wx', mode: 0o600 });
  fs.renameSync(temporary, target);
}

function save(root: string, id: string, state: State) {
  const checksum = digest(JSON.stringify([root, id, state]));
  replace(path.join(root, statePath(id)), JSON.stringify({ state, checksum }));
}

function lineage(root: string, id: string, self: State, parent?: string) {
  const chain = new Map<string, State>([[id, self]]);
  let cursor = self;
  while (cursor.parent !== undefined) {
    const ancestor = identity(cursor.parent);
    requireReading(!chain.has(ancestor) && chain.size < 32, 'invalid reading ancestry');
    cursor = load(root, ancestor);
    chain.set(ancestor, cursor);
  }
  requireReading(!parent || chain.has(parent), 'conflicting parent identity');
  return [...chain].reverse();
}

function revision(root: string) {
  const options = { cwd: root, env: cleanGitEnv(), encoding: 'utf8', stdio: 'pipe', timeout: 3000 } as const;
  return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], options) + execFileSync('git', ['rev-parse', '--verify', 'HEAD'], options);
}

function material(root: string, id: string, self: State, parent?: string, observe = false) {
  const chain = lineage(root, id, self, parent);
  const ids = new Set<string>();
  const layers = [manifest(root, '', ids)];
  const versions = [root, revision(root)];
  for (const [depth, [owner, state]] of chain.entries()) {
    versions.push(owner, state.generation);
    if (!present(path.join(root, directory(owner), 'reading.json'))) {
      requireReading(!state.added, 'missing reading manifest at session layer ' + (depth + 1));
      continue;
    }
    // Even a broken local list must be repaired, not silently dropped.
    if (!state.added) {
      requireReading(!observe, 'changed reading manifest');
      state.added = [];
      save(root, owner, state);
    }
    const layer = manifest(root, directory(owner), ids, 'session layer ' + (depth + 1));
    const missing = state.added.findIndex((entry) => !layer.obligations.includes(entry));
    requireReading(missing === -1, layer.label + ' missing prior reading item ' + (missing + 1));
    if (state.added.length !== layer.obligations.length) {
      requireReading(!observe, 'changed reading obligations');
      state.added = layer.obligations;
      save(root, owner, state);
    }
    layers.push(layer);
  }
  const pages = layers.flatMap((layer) => selections(root, layer));
  const fingerprint = digest(JSON.stringify([versions, layers.map((layer) => layer.policy), pages.map((item) => item.bytes)]));
  return { pages, fingerprint };
}

function report(error: unknown) {
  if (['EROFS', 'EPERM', 'EACCES', 'ENOSPC'].includes((error as NodeJS.ErrnoException)?.code ?? '')) {
    return (
      'Reading recovery (REQ-HCD-024) needs accessible inputs and writable checkout-local .scratch. Check available storage and report any sandbox restriction. Preserve permissions, recover manually and pause guarded work until the reader can run. ' +
      recovery
    );
  }
  const reason = error instanceof ReadingProblem ? error.message : 'unreadable session, source or revision';
  return 'Reading recovery (REQ-HCD-024): ' + reason + '. Check the checkout and session, restore the required inputs and restart reading. ' + recovery;
}

function enrolled(root: string): boolean {
  return [CODEX_READING, 'agents/codex.json', '.codex/hooks.json', 'rfcs/0023-harness-codex.md'].some((p) => present(path.join(root, p)));
}

// REQ-HCD-025 and 026. Restore only complete, validated skill selections.
// The normal reader still covers every item, including these bodies.
function compactGuidance(pages: ReturnType<typeof material>['pages']) {
  const bodies: string[] = [];
  let remaining = 8192;
  for (const page of pages) {
    if (!page.skill) continue;
    remaining -= Buffer.byteLength(page.text);
    if (remaining < 0) return recovery + '\nSkill guidance exceeds the compact budget. Recover all skills with the reader above.';
    bodies.push(page.text);
  }
  if (!bodies.length) return recovery;
  return [recovery, 'Required skill references. Apply each only when its stated task matches.', ...bodies].join('\n\n');
}

// The hook process has the parent's session_id. Each child has its own
// agent_id, which is the thread id in the shell running the reader.
export function startReading(root: string, event: Event): string {
  try {
    if (!enrolled(root)) return '';
    const session = identity(event.session_id);
    const child = event.hook_event_name === 'SubagentStart';
    const id = child || event.agent_id != null ? identity(event.agent_id) : session;
    const parent = session === id ? undefined : session;
    requireReading(!child || parent, 'invalid child session');
    // Retire progress before waiting for the writer. An interrupted reset
    // leaves a generation mismatch even if a reader saves progress later.
    ensureDirectory(root, '.scratch');
    ensureDirectory(root, directory(id));
    const generation = nonce();
    const marker = path.join(root, generationPath(id));
    const existing = present(marker);
    if (existing) readFile(root, generationPath(id));
    const initialize = child || (event.hook_event_name === 'SessionStart' && event.source !== 'compact' && !existing);
    replace(marker, generation);
    return locked(root, () => {
      requireReading(readFile(root, generationPath(id)).toString('utf8') === generation, 'superseded session transition');
      const state = load(root, id, { generation, initialize });
      if (parent && !state.parent) state.parent = parent;
      delete state.progress;
      state.generation = generation;
      save(root, id, state);
      const { pages } = material(root, id, state, parent);
      return event.hook_event_name === 'SessionStart' && event.source === 'compact' ? compactGuidance(pages) : recovery;
    });
  } catch (err) {
    return report(err);
  }
}

function shellCommand(event: Event) {
  const input = event.tool_input as { command?: unknown } | undefined;
  const value = input?.command;
  return event.tool_name === 'Bash' && typeof value === 'string' ? value : '';
}

function current(root: string, id: string, parent?: string) {
  const state = load(root, id);
  try {
    const inputs = material(root, id, state, parent);
    if (state.progress && state.progress.fingerprint !== inputs.fingerprint) {
      delete state.progress;
      save(root, id, state);
    }
    return { state, ...inputs };
  } catch (err) {
    if (state.progress) {
      delete state.progress;
      save(root, id, state);
    }
    throw err;
  }
}

export function readingDenial(root: string, event: Event): string | undefined {
  try {
    if (!enrolled(root)) return;
    const value = shellCommand(event);
    if (/^(?:pwd|git status(?: --short| -sb)?|git rev-parse --show-toplevel|cat (?:AGENTS\.md|docs\/design-principles\.md))$/.test(value)) return;
    const session = identity(event.session_id);
    const id = event.agent_id == null ? session : identity(event.agent_id);
    return locked(root, () => {
      const token = value.slice(command.length + 1);
      if (value === command || (value.startsWith(command + ' ') && /^[a-f0-9]{64}$/.test(token))) {
        next(root, id, token || undefined, session);
        return;
      }
      const { state, pages } = current(root, id, session);
      const consumed = pages.reduce((total, page) => total + page.text.length, 0);
      if (state.progress?.offset === consumed && !state.progress.pending) return;
      return 'Required reading incomplete (REQ-HCD-022). ' + recovery;
    });
  } catch (error) {
    return report(error);
  }
}

// Bound escaped text as well as the number of UTF-16 units. Leave room
// for the receipt and keep a split surrogate pair on the next page.
function batch(text: string, offset: number) {
  let length = 8192;
  while (Buffer.byteLength(JSON.stringify(text.slice(offset, offset + length))) > 8194) length /= 2;
  const end = offset + length;
  return text.slice(offset, end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1]) ? end - 1 : end);
}

function render(pages: ReturnType<typeof material>['pages'], offset: number, seed: string) {
  for (const [index, page] of pages.entries()) {
    if (offset >= page.text.length) {
      offset -= page.text.length;
      continue;
    }
    const text = batch(page.text, offset);
    const receipt = digest(JSON.stringify([seed, index, offset, text]));
    return { item: index + 1, kind: page.kind, text, token: receipt };
  }
  return { complete: true };
}

// The hook can update the receipt even when the shell is read-only. Only
// a returned token advances the offset. A retry rotates the pending token.
function next(root: string, id: string, token?: string, session?: string) {
  const { state, pages, fingerprint } = current(root, id, session);
  let offset = state.progress?.offset ?? 0;
  if (token !== undefined) {
    const pending = state.progress?.pending;
    requireReading(pending?.hash === digest(token), 'stale or invalid acknowledgement token');
    offset = pending.end;
  }
  const seed = nonce();
  const result = render(pages, offset, seed);
  const progress: Progress = { fingerprint, offset };
  if (session) progress.prepared = { request: digest(token ?? ''), seed };
  if (result.token) progress.pending = { hash: digest(result.token), end: offset + result.text.length };
  state.progress = progress;
  save(root, id, state);
  return result;
}

function readPage(root: string, id: string, token?: string) {
  const state = load(root, id);
  const progress = state.progress;
  if (progress?.prepared?.request !== digest(token ?? '')) {
    // Direct invocation outside a pre-tool event still needs a writable checkout.
    return locked(root, () => next(root, id, token));
  }
  const { pages, fingerprint } = material(root, id, state, undefined, true);
  requireReading(fingerprint === progress.fingerprint, 'changed reading inputs');
  const result = render(pages, progress.offset, progress.prepared.seed);
  const latest = load(root, id);
  requireReading(latest.progress?.prepared?.seed === progress.prepared.seed, 'stale reading request');
  return result;
}

export function read(args: string[]) {
  try {
    const root = findRepoRoot(process.cwd());
    const id = identity(process.env.CODEX_THREAD_ID);
    requireReading(args.length <= 1, 'unexpected reading arguments');
    const result = readPage(root, id, args[0]);
    process.stdout.write(JSON.stringify(result) + '\n');
  } catch (error) {
    process.stderr.write(report(error) + '\n');
    process.exitCode = 1;
  }
}
