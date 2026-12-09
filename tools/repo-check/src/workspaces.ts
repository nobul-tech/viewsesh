// Workspace checks: REQ-BLD-001 to 005 and REQ-BLD-074 (RFC-0008,
// "Repository and workspaces"; Design, "Package boundaries" and "Naming
// conventions").

import {
  EDGE_FIELDS,
  WORKSPACE_GLOBS,
  baseName,
  discoverWorkspaces,
  isObject,
  readManifest,
  trackedFiles,
  workspaceGlobs,
} from './repo.ts';
import type { Manifest, Workspace } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** Lockfile names of npm, Yarn, pnpm and Bun (REQ-BLD-002). */
const LOCKFILES = new Set(['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb']);

/** The only files `scripts/` may hold (REQ-BLD-005, D7141-035). */
const BOOTSTRAP = new Set(['scripts/bootstrap.sh', 'scripts/bootstrap.ps1']);

/** Product workspaces and the workspaces each may depend on (Design, "Package boundaries"). */
const PRODUCT_EDGES: Record<string, readonly string[]> = {
  'packages/core': [],
  'packages/cli': ['packages/core'],
  'apps/desktop': ['packages/core', 'packages/cli'],
};

const PACKAGE_BOUNDARIES = 'Design, "Package boundaries"';

function isTool(dir: string): boolean {
  return dir.startsWith('tools/');
}

// Whether Package boundaries allows the edge `from -> to`: a tools/
// workspace may depend on other tools/ workspaces only, a product workspace
// only on the ones its row names, and a workspace the table does not name
// on none.
function edgeAllowed(from: string, to: string): boolean {
  if (isTool(from)) return isTool(to);
  return (PRODUCT_EDGES[from] ?? []).includes(to);
}

function checkGlobs(root: Manifest | 'missing' | 'invalid', findings: Finding[]): void {
  const req = 'REQ-BLD-001';
  if (root === 'missing') {
    findings.push({ req, path: 'package.json', message: 'package.json is missing at the repository root' });
    return;
  }
  if (root === 'invalid') {
    findings.push({ req, path: 'package.json', message: 'package.json is not a JSON object' });
    return;
  }
  const globs = workspaceGlobs(root);
  if (globs === undefined) {
    const want = WORKSPACE_GLOBS.join(', ');
    findings.push({ req, path: 'package.json', message: `package.json: workspaces is not an array of globs; expected ${want}` });
    return;
  }
  for (const glob of WORKSPACE_GLOBS) {
    if (!globs.includes(glob)) {
      findings.push({ req, path: 'package.json', message: `package.json: workspaces lacks the glob ${glob}` });
    }
  }
  for (const glob of globs) {
    if (!WORKSPACE_GLOBS.includes(glob)) {
      findings.push({ req, path: 'package.json', message: `package.json: workspaces holds the glob ${glob}, not one of ${WORKSPACE_GLOBS.join(', ')}` });
    }
  }
}

function checkTracked(tracked: string[], findings: Finding[]): void {
  for (const file of tracked) {
    if (file !== 'package-lock.json' && LOCKFILES.has(baseName(file))) {
      findings.push({ req: 'REQ-BLD-002', path: file, message: `${file} is a tracked lockfile other than the root package-lock.json` });
    }
    if (file.startsWith('scripts/') && !BOOTSTRAP.has(file)) {
      findings.push({ req: 'REQ-BLD-005', path: file, message: `${file} is in scripts/, which holds only bootstrap.sh and bootstrap.ps1` });
    }
  }
}

interface Edge {
  from: string;
  to: string;
}

// The workspace edges, one per (from, to) pair, from the four dependency
// fields; a dependency counts as an edge when its name is a workspace's name.
function workspaceEdges(workspaces: Workspace[]): Edge[] {
  const byName = new Map<string, string[]>();
  for (const ws of workspaces) {
    const name = ws.manifest?.name;
    if (typeof name !== 'string') continue;
    byName.set(name, [...(byName.get(name) ?? []), ws.dir]);
  }
  const seen = new Set<string>();
  const edges: Edge[] = [];
  for (const ws of workspaces) {
    for (const field of EDGE_FIELDS) {
      const deps = ws.manifest?.[field];
      if (!isObject(deps)) continue;
      for (const dep of Object.keys(deps)) {
        for (const to of byName.get(dep) ?? []) {
          const key = `${ws.dir}\0${to}`;
          if (seen.has(key)) continue;
          seen.add(key);
          edges.push({ from: ws.dir, to });
        }
      }
    }
  }
  return edges;
}

// Strongly connected components of the edge graph (Tarjan); each component
// with more than one workspace, or with an edge to itself, holds a cycle.
function cycles(nodes: string[], edges: Edge[]): string[][] {
  const out = new Map<string, string[]>(nodes.map((n) => [n, []]));
  for (const e of edges) out.get(e.from)?.push(e.to);
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const result: string[][] = [];
  let next = 0;
  const visit = (v: string): void => {
    index.set(v, next);
    low.set(v, next);
    next += 1;
    stack.push(v);
    onStack.add(v);
    for (const w of out.get(v) ?? []) {
      if (!index.has(w)) {
        visit(w);
        low.set(v, Math.min(low.get(v) as number, low.get(w) as number));
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v) as number, index.get(w) as number));
      }
    }
    if (low.get(v) === index.get(v)) {
      const component: string[] = [];
      let w: string;
      do {
        w = stack.pop() as string;
        onStack.delete(w);
        component.push(w);
      } while (w !== v);
      const selfLoop = component.length === 1 && edges.some((e) => e.from === v && e.to === v);
      if (component.length > 1 || selfLoop) result.push(component.sort());
    }
  };
  for (const n of nodes) if (!index.has(n)) visit(n);
  return result;
}

function checkGraph(workspaces: Workspace[], findings: Finding[]): void {
  const req = 'REQ-BLD-003';
  const edges = workspaceEdges(workspaces);
  for (const { from, to } of edges) {
    if (!edgeAllowed(from, to)) {
      findings.push({ req, path: `${from}/package.json`, message: `${from} -> ${to} is an edge ${PACKAGE_BOUNDARIES} does not allow` });
    }
  }
  for (const component of cycles(workspaces.map((w) => w.dir), edges)) {
    const members = new Set(component);
    const inCycle = edges
      .filter((e) => members.has(e.from) && members.has(e.to))
      .map((e) => `${e.from} -> ${e.to}`)
      .sort();
    findings.push({ req, path: `${component[0]}/package.json`, message: `the workspace graph has a cycle: ${inCycle.join(', ')}` });
  }
}

function checkManifests(workspaces: Workspace[], findings: Finding[]): void {
  const byBase = new Map<string, string[]>();
  for (const ws of workspaces) {
    const base = baseName(ws.dir);
    byBase.set(base, [...(byBase.get(base) ?? []), ws.dir]);
    if (ws.manifest === undefined) {
      findings.push({ req: 'REQ-BLD-074', path: ws.manifestPath, message: `${ws.dir}: package.json is not a JSON object` });
      continue;
    }
    if (ws.manifest.private !== true) {
      findings.push({ req: 'REQ-BLD-004', path: ws.manifestPath, message: `${ws.dir}: "private" is not true` });
    }
    const want = `@viewsesh/${base}`;
    if (ws.manifest.name !== want) {
      const got = ws.manifest.name === undefined ? 'no name' : `the name ${JSON.stringify(ws.manifest.name)}`;
      findings.push({ req: 'REQ-BLD-074', path: ws.manifestPath, message: `${ws.dir}: has ${got}, not ${want}` });
    }
  }
  for (const [base, dirs] of byBase) {
    if (dirs.length < 2) continue;
    for (const dir of dirs) {
      const others = dirs.filter((d) => d !== dir).join(', ');
      findings.push({ req: 'REQ-BLD-074', path: `${dir}/package.json`, message: `${dir}: its directory name ${base} is also the directory name of ${others}` });
    }
  }
}

/** Checks the npm workspaces of the repository at `root`. */
export function checkWorkspaces(root: string): CheckResult {
  const findings: Finding[] = [];
  checkGlobs(readManifest(root, 'package.json'), findings);
  checkTracked(trackedFiles(root), findings);
  const workspaces = discoverWorkspaces(root);
  checkGraph(workspaces, findings);
  checkManifests(workspaces, findings);
  return { findings, checked: ['package.json', ...workspaces.map((w) => w.dir), 'scripts/'] };
}
