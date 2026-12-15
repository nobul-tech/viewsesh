// RFC-0023 REQ-HCD-012. The hook's working directory selects the checkout.
// Event arguments select guidance, never the file whose text we inject.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { cleanGitEnv } from './agy-hook.ts';
import { buildSubagentContext } from './subagent-context.ts';

/** Check each component before descending, including the existing part of a new file's path. */
export function localFile(root: string, file: string, existing = false): boolean {
  const rel = path.relative(root, file);
  if (!rel || path.isAbsolute(rel) || rel.split(path.sep).some((p) => p === '..' || p.toLowerCase() === '.git')) return false;
  let current = root;
  for (const part of rel.split(path.sep)) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!stat) return !existing;
    if (stat.isSymbolicLink()) return false;
    if (current === file) return stat.isFile() && stat.nlink === 1;
    if (!stat.isDirectory()) return false;
  }
  return false;
}

function source(root: string, rel: string): string {
  const file = path.join(root, rel);
  if (!localFile(root, file, true)) throw new Error('unavailable guidance');
  return fs.readFileSync(file, 'utf8');
}

export function startContext(root: string, role: unknown): string {
  const list = buildSubagentContext(typeof role === 'string' ? role : undefined);
  return [list, source(root, 'docs/design-principles.md')].join('\n\n');
}

// Canonical area rules use a block sequence of globs. Match only the paths
// field in frontmatter, leaving example globs in the body inert.
function matchingBody(raw: string, targets: string[]): string {
  const rule = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw.replaceAll('\r\n', '\n'));
  const paths = rule && /^paths:[ \t]*((?:\n[ \t]+-[ \t]+.*)+)/m.exec(rule[1]);
  if (!rule || !paths) throw new Error('invalid area rule');
  for (const line of paths[1].trim().split('\n')) {
    const glob = line
      .trim()
      .slice(1)
      .trim()
      .replace(/^(['"])(.*)\1$/, '$2');
    if (targets.some((file) => path.posix.matchesGlob(file, glob))) return rule[2].trim();
  }
  return '';
}

export function areaContext(root: string, files: string[]): string {
  if (!files.length) return '';
  const targets = files.map((file) => path.relative(root, file).split(path.sep).join('/'));
  // Enumerate from the repository, excluding ignored trees and nested repositories.
  // The fixed pathspecs also keep shell text and patch paths out of Git arguments.
  const inventory = execFileSync('git', ['ls-files', '-coz', '--exclude-standard', '--', 'agents/rules/*.md', '**/AGENTS.md'], {
    cwd: root,
    env: cleanGitEnv(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const blocks: string[] = [];
  for (const file of new Set(inventory.split('\0').sort())) {
    if (/^agents\/rules\/[^/]+\.md$/.test(file)) {
      const body = matchingBody(source(root, file), targets);
      if (body) blocks.push(body);
    } else if (file.endsWith('/AGENTS.md') && targets.some((target) => target.startsWith(path.posix.dirname(file) + '/'))) {
      blocks.push(source(root, file));
    }
  }
  return blocks.join('\n\n');
}
