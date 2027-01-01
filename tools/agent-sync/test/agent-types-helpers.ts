// Shared fixtures and oracles for the RFC-0044 tests (TC-0044-01) and the RFC-0005 and RFC-0041 amendment tests.
// Every helper drives the command-line entry point of tools/agent-sync/src/sync.ts over a temporary fixture tree, with a
// temporary HOME and no GIT_* variables, and reads the requirement's obligations from the files and diagnostics it leaves.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';

export const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
export const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');
export const ROSTER_REL = 'agents/agent-types.json';

/** The six definition directories of REQ-AGT-001, in the order REF-0044-02 lists them. */
export const AGENT_DIRS = {
  claude: '.claude/agents',
  cursor: '.cursor/agents',
  grok: '.grok/agents',
  antigravity: '.agents/agents',
  codex: '.codex/agents',
  opencode: '.opencode/agents',
} as const;
export type Harness = keyof typeof AGENT_DIRS;

/** The Antigravity base set of D2f16-046 in the order and spelling REF-0044-02 gives. */
export const BASE_TOOLS = ['read_file', 'write_file', 'edit_file', 'grep_search', 'run_command', 'invoke_subagent', 'send_message', 'run_workflow'] as const;
export const BASE_TOOLS_LINE = `tools: [${BASE_TOOLS.join(', ')}]`;
export const CARBON_SENTENCE = 'Launch from a session on Carbon at high effort.';
export const NEON_SENTENCE = 'Launch from a session on Neon at high effort.';
/** The types REQ-AGT-008 exempts from naming an agent RFC. */
export const TYPES_WITHOUT_AGENT_RFC = [
  'doc-reviewer',
  'code-reviewer',
  'compliance-verifier',
  'rfc-reviewer',
  'issue-writer',
  'rfc-writer',
  'hook-writer',
] as const;

export type RosterEntry = { name: string; prompt: string; profile?: string; antigravityTools?: string[]; rfc?: string };

/** A roster entry whose prompt sits at `agents/prompts/<name>.md`; `profile: true` names `agents/profiles/<name>.md`. */
export function entry(name: string, extra: { profile?: boolean; antigravityTools?: string[]; rfc?: string } = {}): RosterEntry {
  return {
    name,
    prompt: `agents/prompts/${name}.md`,
    ...(extra.profile === true ? { profile: `agents/profiles/${name}.md` } : {}),
    ...(extra.antigravityTools !== undefined ? { antigravityTools: extra.antigravityTools } : {}),
    ...(extra.rfc !== undefined ? { rfc: extra.rfc } : {}),
  };
}

export function rosterText(types: readonly unknown[]): string {
  return `${JSON.stringify({ types }, null, 2)}\n`;
}

/** The definition path of `name` on one harness. */
export function definitionPath(harness: Harness, name: string): string {
  return `${AGENT_DIRS[harness]}/${name}.${harness === 'codex' ? 'toml' : 'md'}`;
}

/** The definition paths of `name`: six where the tree holds `agents/codex.json`, five otherwise (REQ-AGT-001). */
export function definitionPaths(name: string, codex = true): string[] {
  return (Object.keys(AGENT_DIRS) as Harness[]).filter((h) => codex || h !== 'codex').map((h) => definitionPath(h, name));
}

const CODEX_CONFIG = `${JSON.stringify(
  {
    schemaVersion: 1,
    events: { SessionStart: '*', SubagentStart: '*', PreToolUse: '*', PostToolUse: '^apply_patch$', PreCompact: '*', PostCompact: '*' },
    additionalContextLimit: 12000,
    timeout: 30,
    forbiddenReadPrefixes: [
      ['cat', '.env'],
      ['cat', 'auth.json'],
      ['cat', 'credentials.json'],
      ['cat', 'secrets.json'],
    ],
  },
  null,
  2,
)}\n`;

/**
 * A fixture role prompt. Its body states the write boundary, citing `REQ-HRN-187`, which supersedes `REQ-HRN-183`, and the
 * calling-session `git add`, `commit` and `push` statement, so the prompt passes the boundary oracle of the generator
 * before and after the successor row is implemented. `lines` are appended to the body, one per line, from line 10 on.
 */
export function makePrompt(name: string, opts: { description?: string; lines?: readonly string[]; citation?: string; callingSession?: boolean } = {}): string {
  const citation = opts.citation ?? ' (`REQ-HRN-187`, which supersedes `REQ-HRN-183`)';
  const sentences = [`Write scratch drafts${citation}.`];
  if (opts.callingSession !== false) sentences.push('Leave `git add`, `commit` and `push` to the calling session or mission.');
  const head = ['---', `name: ${name}`, `description: ${opts.description ?? `Fixture ${name} role.`}`, '---', '', `# ${name}`, '', sentences.join(' '), ''];
  return `${[...head, ...(opts.lines ?? [])].join('\n')}\n`;
}

export function makeProfile(name: string): string {
  return `---\nprofile: ${name}\ndescription: Context profile for ${name}.\nread-full: []\nsearch: []\nbudget: 100000\n---\n\n## Context profile: ${name}\n\nFollow the role prompt.\n`;
}

export type Run = { status: number | null; stdout: string; stderr: string };

export type Tree = {
  dir: string;
  home: string;
  /** Runs `node tools/agent-sync/src/sync.ts --root <dir> ...args`; `preload` is passed through `--import`. */
  run: (args?: readonly string[], preload?: string) => Run;
  sync: (preload?: string) => Run;
  check: (preload?: string) => Run;
  write: (rel: string, text: string) => void;
  /** The file's text, or undefined where it is absent. */
  read: (rel: string) => string | undefined;
  remove: (rel: string) => void;
  exists: (rel: string) => boolean;
  /** Every file of the tree as `<path> <sha256>`, sorted; two equal snapshots mean no file was written, changed or removed. */
  snapshot: () => string[];
  /** The files under the six definition directories, sorted. */
  definitions: () => string[];
};

const ROLE_NAMES = ['doc-reviewer', 'code-reviewer', 'compliance-verifier', 'rfc-reviewer', 'issue-writer', 'rfc-writer'] as const;

/**
 * A temporary fixture tree in the generator's standalone mode (no `agents/hard-rules.json`): guides, design principles,
 * the saved prompts of six roles, profiles for five, and the files the caller adds. `roster` is the roster as a value
 * (written as `{ "types": [...] }`), as raw text, or `null` for a tree without a roster. `codex: false` leaves
 * `agents/codex.json` out, so the tree gets no Codex definition. A `null` file value leaves that base file out.
 */
export function makeTree(t: TestContext, opts: { roster: readonly unknown[] | string | null; files?: Record<string, string | null>; codex?: boolean }): Tree {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agent-types-'));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agent-types-home-'));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
  });
  const abs = (rel: string): string => path.join(dir, ...rel.split('/'));
  const write = (rel: string, text: string): void => {
    fs.mkdirSync(path.dirname(abs(rel)), { recursive: true });
    fs.writeFileSync(abs(rel), text, 'utf8');
  };

  const files: Record<string, string | null> = {
    'AGENTS.md': '# viewsesh agent guide\n\n@docs/design-principles.md\n',
    'CLAUDE.md': '@AGENTS.md\n@docs/design-principles.md\n',
    'docs/design-principles.md':
      '# viewsesh design principles\n\nv1.1 (2026-12-30): fixture.\n\nHistory: [design-principles-history.md](design-principles-history.md).\n',
    'docs/design-principles-history.md': '# History\n',
  };
  if (opts.codex !== false) files['agents/codex.json'] = CODEX_CONFIG;
  for (const name of ROLE_NAMES) {
    files[`agents/prompts/${name}.md`] = makePrompt(name);
    if (name !== 'rfc-writer') files[`agents/profiles/${name}.md`] = makeProfile(name);
  }
  if (typeof opts.roster === 'string') files[ROSTER_REL] = opts.roster;
  else if (opts.roster !== null) files[ROSTER_REL] = rosterText(opts.roster);
  Object.assign(files, opts.files ?? {});
  for (const [rel, text] of Object.entries(files)) if (text !== null) write(rel, text);

  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  env.HOME = home;
  env.USERPROFILE = home;
  const run = (args: readonly string[] = [], preload?: string): Run => {
    const nodeArgs = preload === undefined ? [] : ['--import', pathToFileURL(preload).href];
    const r = spawnSync(process.execPath, [...nodeArgs, SYNC_SCRIPT, '--root', dir, ...args], { encoding: 'utf8', env, maxBuffer: 16 * 1024 * 1024 });
    return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
  };
  const listFiles = (relDir: string): string[] => {
    const base = abs(relDir);
    if (!fs.existsSync(base)) return [];
    return (fs.readdirSync(base, { recursive: true, withFileTypes: true }) as fs.Dirent[])
      .filter((e) => e.isFile())
      .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
      .sort();
  };
  return {
    dir,
    home,
    run,
    sync: (preload) => run([], preload),
    check: (preload) => run(['--check'], preload),
    write,
    read: (rel) => (fs.existsSync(abs(rel)) ? fs.readFileSync(abs(rel), 'utf8') : undefined),
    remove: (rel) => fs.rmSync(abs(rel), { force: true }),
    exists: (rel) => fs.existsSync(abs(rel)),
    snapshot: () =>
      listFiles('.').map(
        (rel) =>
          `${rel} ${createHash('sha256')
            .update(fs.readFileSync(abs(rel)))
            .digest('hex')}`,
      ),
    definitions: () =>
      Object.values(AGENT_DIRS)
        .flatMap((d) => listFiles(d))
        .sort(),
  };
}

/**
 * Collects unmet expectations so that one test reports every clause and control it covers, then fails by one assertion.
 * A test calls `assertNone` as its last statement.
 */
export class Expectations {
  readonly unmet: string[] = [];

  ok(condition: boolean, message: string): void {
    if (!condition) this.unmet.push(message);
  }

  /** The command exited 0. */
  passes(label: string, run: Run): void {
    this.ok(run.status === 0, `${label}: expected exit 0, got ${run.status}; stderr:\n${run.stderr}`);
  }

  /**
   * The command failed (a non-zero exit that is neither a signal nor the internal-error status 3) and one diagnostic line
   * on stderr holds every needle: a path, key, value, type or line number the requirement row says the check names.
   */
  failsNaming(label: string, run: Run, needles: readonly (string | RegExp)[]): void {
    this.ok(run.status !== 0 && run.status !== null && run.status !== 3, `${label}: expected a failing exit, got ${run.status}; stderr:\n${run.stderr}`);
    const hit = run.stderr.split(/\r?\n/).some((line) => needles.every((n) => (typeof n === 'string' ? line.includes(n) : n.test(line))));
    this.ok(hit, `${label}: expected one diagnostic line naming ${needles.map((n) => String(n)).join(' and ')}; stderr:\n${run.stderr}`);
  }

  assertNone(): void {
    assert.equal(this.unmet.length, 0, `${this.unmet.length} expectation(s) not met:\n- ${this.unmet.join('\n- ')}`);
  }
}

/**
 * A key, value or type named as a whole word: `tools` matches `tools` and not `antigravityTools`, and not the path segment
 * of `tools/agent-sync/src/`, which a repair hint may print on the same line as the file.
 */
export function word(text: string): RegExp {
  return new RegExp(`(?<![A-Za-z0-9_])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_/])`);
}

/**
 * A type named as a word outside any path: like `word`, and a `-`, `.` or `/` on either side does not count, so `researcher`
 * matches `type researcher` and `researcher.` at the end of a sentence, and not `rfcs/9001-agent-researcher.md` or
 * `agents/prompts/researcher.md`.
 */
export function typeWord(text: string): RegExp {
  return new RegExp(`(?<![A-Za-z0-9_./-])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_/-]|\\.[A-Za-z0-9_])`);
}

/** A line number named as a whole number: 12 matches `:12` and `line 12`, and not `112` or the digits that end a requirement ID. */
export function lineNumber(n: number): RegExp {
  return new RegExp(`(?<![0-9A-Za-z-])${n}(?![0-9])`);
}

/** The 1-based number of the first line of `text` that holds `needle`, or 0. */
export function lineOf(text: string, needle: string): number {
  return (
    text
      .replace(/\r\n/g, '\n')
      .split('\n')
      .findIndex((line) => line.includes(needle)) + 1
  );
}

/** The lines of the YAML frontmatter of a Markdown definition, or an empty list where it has none. */
export function frontmatterLines(text: string | undefined): string[] {
  const m = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec((text ?? '').replace(/\r\n/g, '\n'));
  return m === null ? [] : m[1].split('\n');
}

/** The top-level frontmatter keys of a Markdown definition. */
export function frontmatterKeys(text: string | undefined): string[] {
  return frontmatterLines(text).flatMap((line) => /^([A-Za-z_][\w-]*):/.exec(line)?.[1] ?? []);
}

/** The scalar value of a frontmatter key with its YAML quotes removed, or undefined. */
export function frontmatterValue(text: string | undefined, key: string): string | undefined {
  const line = frontmatterLines(text).find((l) => l.startsWith(`${key}:`));
  if (line === undefined) return undefined;
  const raw = line.slice(key.length + 1).trim();
  if (raw.startsWith('"')) {
    try {
      return String(JSON.parse(raw));
    } catch {
      return raw;
    }
  }
  return raw.startsWith("'") && raw.endsWith("'") ? raw.slice(1, -1).replaceAll("''", "'") : raw;
}

/** The top-level keys, bare or quoted, of a Codex role file, read outside multi-line strings. */
export function tomlTopLevelKeys(text: string | undefined): string[] {
  const keys: string[] = [];
  let inTable = false;
  for (const line of (text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '""')
    .split('\n')) {
    if (/^\s*\[/.test(line)) inTable = true;
    const m = /^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\s*=/.exec(line);
    if (m !== null && !inTable) keys.push(m[1] ?? m[2] ?? m[3]);
    const table = /^\s*\[+\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))/.exec(line);
    if (table !== null) keys.push(table[1] ?? table[2] ?? table[3]);
  }
  return keys;
}

/** `text` with `line` added as the last line of its YAML frontmatter, after removing any line of `removeKey`. */
export function withFrontmatterLine(text: string, line: string, removeKey?: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const close = lines.indexOf('---', 1);
  if (lines[0] !== '---' || close < 0) return text;
  const head = lines.slice(1, close).filter((l) => removeKey === undefined || !l.startsWith(`${removeKey}:`));
  return ['---', ...head, line, ...lines.slice(close)].join('\n');
}

/** `text` without the frontmatter line of `key`. */
export function withoutFrontmatterKey(text: string, key: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const close = lines.indexOf('---', 1);
  if (lines[0] !== '---' || close < 0) return text;
  return [...lines.slice(0, close).filter((l, i) => i === 0 || !l.startsWith(`${key}:`)), ...lines.slice(close)].join('\n');
}

export type ArtifactEdit = { rel: string; removeKey?: string; addLine?: string; replace?: [string, string] };

/**
 * A preload module that stands in for an altered generator template (TC-0044-01 cases 03, 05a, 05b and 06). The generator
 * collects each file it expects in a `Map<string, Buffer>` keyed by repository-relative path before it writes or checks;
 * the preload rewrites the text of the named paths as they enter that map, so sync writes the altered text and the check
 * expects the same altered text. The file on disk then equals the generated text, which is the state those controls name.
 * Returns the path to pass as `preload` to `Tree.run`.
 */
export function alteredTemplatePreload(tree: Tree, edits: readonly ArtifactEdit[]): string {
  const file = path.join(tree.home, `altered-template-${createHash('sha256').update(JSON.stringify(edits)).digest('hex').slice(0, 12)}.mts`);
  fs.writeFileSync(
    file,
    [
      `const edits = ${JSON.stringify(edits)};`,
      'const set = Map.prototype.set;',
      'function alter(text, edit) {',
      "  const lines = text.split('\\n');",
      "  const close = lines.indexOf('---', 1);",
      "  if (lines[0] === '---' && close > 0 && (edit.removeKey !== undefined || edit.addLine !== undefined)) {",
      "    const head = lines.slice(1, close).filter((l) => edit.removeKey === undefined || !l.startsWith(edit.removeKey + ':'));",
      '    if (edit.addLine !== undefined) head.push(edit.addLine);',
      "    text = ['---', ...head, ...lines.slice(close)].join('\\n');",
      '  }',
      '  return edit.replace === undefined ? text : text.split(edit.replace[0]).join(edit.replace[1]);',
      '}',
      'Map.prototype.set = function (key, value) {',
      "  if (typeof key === 'string' && Buffer.isBuffer(value)) {",
      '    for (const edit of edits) {',
      "      if (edit.rel === key) value = Buffer.from(alter(value.toString('utf8'), edit), 'utf8');",
      '    }',
      '  }',
      '  return set.call(this, key, value);',
      '};',
      '',
    ].join('\n'),
    'utf8',
  );
  return file;
}

/** The roster of a repository, read by assertion: a missing or unreadable roster fails the calling test. */
export function readRoster(root: string): RosterEntry[] {
  const file = path.join(root, ...ROSTER_REL.split('/'));
  assert.ok(fs.existsSync(file), `${ROSTER_REL} must exist: it is the one roster of generated agent types (REQ-AGT-001)`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    assert.fail(`${ROSTER_REL} must hold valid JSON (REQ-AGT-001): ${err instanceof Error ? err.message : String(err)}`);
  }
  const types = (parsed as { types?: unknown }).types;
  assert.ok(Array.isArray(types), `${ROSTER_REL} must hold a "types" list (REQ-AGT-001)`);
  for (const item of types) {
    const e = item as Partial<RosterEntry>;
    assert.ok(typeof e.name === 'string' && typeof e.prompt === 'string', `${ROSTER_REL}: every entry names its type and its saved prompt (REQ-AGT-001)`);
  }
  return types as RosterEntry[];
}

/**
 * Repository oracles for the "Real sources" tests of TC-0044-01. Each reads a repository as it stands on disk against its
 * roster and returns one line per breach of the requirement it is named for; an empty list means the requirement holds.
 */
export const repositoryOracles = {
  /** REQ-AGT-001: one definition per roster type at each path, and no definition without a roster type. */
  definitions(root: string, roster: readonly RosterEntry[]): string[] {
    const codex = fs.existsSync(path.join(root, 'agents', 'codex.json'));
    const expected = new Set(roster.flatMap((e) => definitionPaths(e.name, codex)));
    const problems = [...expected].filter((rel) => readRepoFile(root, rel) === undefined).map((rel) => `${rel}: the definition of a roster type is missing`);
    for (const dir of Object.values(AGENT_DIRS)) {
      const base = path.join(root, ...dir.split('/'));
      if (!fs.existsSync(base)) continue;
      for (const name of fs.readdirSync(base).sort()) {
        if (!name.startsWith('._') && !expected.has(`${dir}/${name}`)) problems.push(`${dir}/${name}: a definition with no roster type`);
      }
    }
    return problems;
  },

  /** REQ-AGT-002: every dispatch reference under the four source directories names a roster type. */
  dispatchReferences(root: string, roster: readonly RosterEntry[]): string[] {
    const names = new Set(roster.map((e) => e.name));
    return ['agents/prompts', 'agents/profiles', 'agents/skills', 'agents/rules']
      .flatMap((dir) => markdownFilesUnder(root, dir))
      .flatMap((rel) =>
        dispatchReferences(readRepoFile(root, rel) ?? '')
          .filter((ref) => !names.has(ref.type))
          .map((ref) => `${rel}:${ref.line}: the dispatch reference names ${ref.type}, which is no roster type`),
      );
  },

  /** REQ-AGT-003: the tool keys of each definition path. */
  toolKeys(root: string, roster: readonly RosterEntry[]): string[] {
    const problems: string[] = [];
    const forbid = (rel: string, keys: readonly string[], found: readonly string[]): void => {
      for (const key of keys) if (found.includes(key)) problems.push(`${rel}: carries a ${key} key`);
    };
    for (const e of roster) {
      forbid(definitionPath('claude', e.name), ['tools'], frontmatterKeys(readRepoFile(root, definitionPath('claude', e.name))));
      forbid(definitionPath('cursor', e.name), ['tools'], frontmatterKeys(readRepoFile(root, definitionPath('cursor', e.name))));
      forbid(definitionPath('grok', e.name), ['readonly', 'tools', 'disallowedTools'], frontmatterKeys(readRepoFile(root, definitionPath('grok', e.name))));
      forbid(
        definitionPath('opencode', e.name),
        ['permissions', 'permission', 'tools'],
        frontmatterKeys(readRepoFile(root, definitionPath('opencode', e.name))),
      );
      forbid(definitionPath('codex', e.name), ['features'], tomlTopLevelKeys(readRepoFile(root, definitionPath('codex', e.name))));
      const agyRel = definitionPath('antigravity', e.name);
      const want = `tools: [${[...BASE_TOOLS, ...(e.antigravityTools ?? [])].join(', ')}]`;
      const found = frontmatterLines(readRepoFile(root, agyRel)).filter((l) => l.startsWith('tools:'));
      if (found.length !== 1 || found[0] !== want) problems.push(`${agyRel}: expected the one line "${want}"; found ${JSON.stringify(found)}`);
    }
    return problems;
  },

  /** REQ-AGT-005: the model value or its absence on each definition path. */
  models(root: string, roster: readonly RosterEntry[]): string[] {
    const problems: string[] = [];
    for (const e of roster) {
      const want = e.name === 'rfc-writer' || e.name === 'rfc-reviewer' ? 'fable' : 'opus';
      const claude = frontmatterValue(readRepoFile(root, definitionPath('claude', e.name)), 'model');
      if (claude !== want) problems.push(`${definitionPath('claude', e.name)}: expected model: ${want}; found ${claude ?? 'no model key'}`);
      const agy = frontmatterValue(readRepoFile(root, definitionPath('antigravity', e.name)), 'model');
      if (agy !== 'inherit') problems.push(`${definitionPath('antigravity', e.name)}: expected model: inherit; found ${agy ?? 'no model key'}`);
      for (const harness of ['cursor', 'grok', 'opencode'] as const) {
        const rel = definitionPath(harness, e.name);
        if (frontmatterKeys(readRepoFile(root, rel)).includes('model')) problems.push(`${rel}: carries a model key`);
      }
      const codexRel = definitionPath('codex', e.name);
      if (tomlTopLevelKeys(readRepoFile(root, codexRel)).includes('model')) problems.push(`${codexRel}: carries a model key`);
    }
    return problems;
  },

  /** REQ-AGT-006: the launch sentence that ends each Antigravity description. */
  launchSentences(root: string, roster: readonly RosterEntry[]): string[] {
    return roster.flatMap((e) => {
      const rel = definitionPath('antigravity', e.name);
      const want = e.name === 'rfc-writer' || e.name === 'rfc-reviewer' ? CARBON_SENTENCE : NEON_SENTENCE;
      const description = frontmatterValue(readRepoFile(root, rel), 'description') ?? '';
      return description.endsWith(want) ? [] : [`${rel}: the description must end with "${want}"; found "${description}"`];
    });
  },

  /** REQ-AGT-007: no inline link in a type's saved prompt or profile resolves to that prompt or profile. */
  selfReads(root: string, roster: readonly RosterEntry[]): string[] {
    return roster.flatMap((e) => {
      const inlined = [e.prompt, ...(e.profile === undefined ? [] : [e.profile])];
      return inlined.flatMap((source) =>
        inlineLinks(readRepoFile(root, source) ?? '')
          .filter((link) => !/^[a-z][a-z0-9+.-]*:/i.test(link.target) && inlined.includes(resolveLink(source, link.target)))
          .map((link) => `${source}:${link.line}: the link to ${link.target} resolves to a file the ${e.name} definitions inline`),
      );
    });
  },

  /** REQ-AGT-008: each new type names its own existing agent RFC. */
  agentRfcs(root: string, roster: readonly RosterEntry[]): string[] {
    return roster
      .filter((e) => !(TYPES_WITHOUT_AGENT_RFC as readonly string[]).includes(e.name))
      .flatMap((e) => {
        if (e.rfc === undefined) return [`${e.name}: the roster entry names no agent RFC`];
        if (!new RegExp(`^rfcs/\\d{4}-agent-${e.name}\\.md$`).test(e.rfc)) return [`${e.name}: ${e.rfc} is not of the form rfcs/<NNNN>-agent-${e.name}.md`];
        return readRepoFile(root, e.rfc) === undefined ? [`${e.name}: ${e.rfc} does not exist`] : [];
      });
  },
};

/** The text of a repository file, or undefined where it is absent. */
export function readRepoFile(root: string, rel: string): string | undefined {
  const file = path.join(root, ...rel.split('/'));
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
}

/** Every `.md` file under a repository directory, as sorted repository-relative paths. */
export function markdownFilesUnder(root: string, relDir: string): string[] {
  const base = path.join(root, ...relDir.split('/'));
  if (!fs.existsSync(base)) return [];
  return (fs.readdirSync(base, { recursive: true, withFileTypes: true }) as fs.Dirent[])
    .filter((e) => e.isFile() && e.name.endsWith('.md') && !e.name.startsWith('._'))
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
    .sort();
}

export type Span = { line: number; text: string };

/**
 * The code spans of a Markdown text outside fenced code blocks, each with its 1-based line. A carriage return before a
 * line feed is dropped, so the lines are the same on every system (TC-0044-01). Spans are read within one line.
 */
export function codeSpans(markdown: string): Span[] {
  const spans: Span[] = [];
  let fence: string | undefined;
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && lines[i].trim() === open[1]) fence = undefined;
      continue;
    }
    if (open !== null) {
      fence = open[1];
      continue;
    }
    for (const m of lines[i].matchAll(/(`+)(.+?)\1(?!`)/g)) spans.push({ line: i + 1, text: m[2].trim() });
  }
  return spans;
}

/** The dispatch references of a Markdown text (RFC-0044, "Dispatch references"): code spans that start with `agent:`. */
export function dispatchReferences(markdown: string): Array<Span & { type: string }> {
  return codeSpans(markdown)
    .filter((s) => s.text.startsWith('agent:'))
    .map((s) => ({ ...s, type: s.text.slice('agent:'.length) }));
}

/** The type spans of a Markdown text that name `type`: a code span equal to the name or holding it between double quotes. */
export function typeSpans(markdown: string, type: string): Span[] {
  return codeSpans(markdown).filter((s) => s.text === type || s.text.includes(`"${type}"`));
}

/** The 1-based first and last line of the skill section "Antigravity pass-worker runtime notes", or undefined. */
export function antigravitySection(markdown: string): { first: number; last: number } | undefined {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => l.startsWith('### Antigravity pass-worker runtime notes'));
  if (start < 0) return undefined;
  const next = lines.findIndex((l, i) => i > start && /^#{1,6}\s/.test(l));
  return { first: start + 1, last: next < 0 ? lines.length : next };
}

/** The two files REQ-AGT-010 holds to the dispatch-reference form. */
export const RFC_REVIEWER_PROMPT = 'agents/prompts/rfc-reviewer.md';
export const RFC_REVIEWER_SKILL = 'agents/skills/rfc-reviewer/SKILL.md';

/**
 * The REQ-AGT-010 findings of one file for one type, each as `<file>:<line>: type span <span> names <type>`. With
 * `outsideAntigravitySection`, spans inside the skill section "Antigravity pass-worker runtime notes" are left out.
 */
export function typeSpanFindings(rel: string, markdown: string, type: string, outsideAntigravitySection = false): string[] {
  const section = outsideAntigravitySection ? antigravitySection(markdown) : undefined;
  return typeSpans(markdown, type)
    .filter((s) => section === undefined || s.line < section.first || s.line > section.last)
    .map((s) => `${rel}:${s.line}: type span \`${s.text}\` names ${type}`);
}

/** The REQ-AGT-010 finding of a file that holds no dispatch reference, or an empty list. */
export function missingDispatchReference(rel: string, markdown: string): string[] {
  return dispatchReferences(markdown).length > 0 ? [] : [`${rel}: holds no dispatch reference (a code span that starts with agent:)`];
}

/** The frozen copies of the rfc-reviewer prompt and skill as at 410b444a (TC-0044-01 case 10, control 1). */
export function frozenRfcReviewerSources(): Record<string, string> {
  const file = path.join(import.meta.dirname, 'fixtures', 'rfc-reviewer-sources-410b444a.json');
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { files: Record<string, string[]> };
  return Object.fromEntries(Object.entries(parsed.files).map(([rel, lines]) => [rel, `${lines.join('\n')}\n`]));
}

/** `markdown` with `line` inserted so that it becomes line `at` (1-based). */
export function withLineAt(markdown: string, at: number, line: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  lines.splice(at - 1, 0, line);
  return lines.join('\n');
}

/** The inline Markdown links of a text outside fenced code blocks and code spans, each with its 1-based line and target. */
export function inlineLinks(markdown: string): Array<{ line: number; target: string }> {
  const links: Array<{ line: number; target: string }> = [];
  let fence: string | undefined;
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && lines[i].trim() === open[1]) fence = undefined;
      continue;
    }
    if (open !== null) {
      fence = open[1];
      continue;
    }
    const prose = lines[i].replace(/(`+).+?\1(?!`)/g, (m) => ' '.repeat(m.length));
    for (const m of prose.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) links.push({ line: i + 1, target: m[1] });
  }
  return links;
}

/** A link target resolved against the directory of the source file that holds it, with any `#fragment` dropped. */
export function resolveLink(sourceRel: string, target: string): string {
  return path.posix.normalize(path.posix.join(path.posix.dirname(sourceRel), target.split('#')[0]));
}
