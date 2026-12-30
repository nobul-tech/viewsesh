// Workflow checks: REQ-BLD-009, 010, 030, 053, 237 to 239 and 244 (RFC-0008,
// "CI workflows").
//
// - REQ-BLD-010: Node comes only from ./.github/actions/setup-node, the
//   composite action that downloads the official archive of the
//   .node-version release and checks its SHA-256 against
//   .github/tool-pins.json; every Node job but `bootstrap` and
//   `bootstrap-macos` runs it before its first Node step, on runners whose
//   platform has a pinned archive.
// - REQ-BLD-009: the action installs the packageManager npm and checks
//   `npm --version`; no workflow step installs Node or npm another way.
// - REQ-BLD-030: workflow steps use only the listed Actions, and every `run`
//   line outside the exempt jobs is a contract script; no workflow `run`
//   downloads a file (the setup action alone downloads Node).
// - REQ-BLD-053: no `run`, in a workflow or a composite action, holds a
//   `${{` expression; values reach scripts through `env:`.
// - REQ-BLD-237 to 239 for platforms.yml (D1062-009), each defect under the
//   one ID and with the repair the defect table of Design "CI workflows"
//   gives: a best-effort job, one on macOS runners (labels starting `xcode-`
//   or `macos-`), sets `continue-on-error: true` and `timeout-minutes: 20`,
//   holds `contents: read` only and runs the steps of its required twin; a
//   required job, every other job but report-failure, sets no
//   `continue-on-error` or `if:`, and no matrix mixes macOS with another OS;
//   report-failure needs exactly the required jobs, reads each one's result
//   as `!= 'success'` under `!cancelled()` with the branch and repository
//   guards, and alone in the workflow holds `issues: write`; `bootstrap`
//   sets `timeout-minutes: 20` (REQ-BLD-238). A `runs-on` the check cannot
//   resolve through the job's matrix keys, `matrix.include` entries
//   included, or a label of no known OS fails closed under REQ-BLD-239.
// - REQ-BLD-244: across the workflows, `issues: write` only on the jobs
//   RFC-0008 lists (`allowIssues` below), never at workflow level, and no
//   `permissions: write-all` anywhere; a platforms.yml job's `issues: write`
//   reports under REQ-BLD-239 instead, so each finding carries one ID.
// - REQ-BLD-050 and RFC-0005 REQ-HRN-081 for gates.yml: weekly and manual
//   events, a main-only versioned Linux job, and one gate-review job with
//   exactly contents: read, actions: read and issues: write that checks out
//   full history and runs npm run gates:review -- --issues (D65ce-029).
//
// Files are parsed with `yaml` 2.9.1 at its defaults (unique keys, strict);
// a file that does not parse is one REQ-BLD-030 finding and is skipped.
// Lookups keyed by names from files use Object.hasOwn.

import fs from 'node:fs';
import { parseDocument } from 'yaml';
import { abs, isObject } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

const REQ_009 = 'REQ-BLD-009';
const REQ_010 = 'REQ-BLD-010';
const REQ_030 = 'REQ-BLD-030';
const REQ_050 = 'REQ-BLD-050';
const REQ_051 = 'REQ-BLD-051';
const REQ_053 = 'REQ-BLD-053';
const REQ_237 = 'REQ-BLD-237';
const REQ_238 = 'REQ-BLD-238';
const REQ_239 = 'REQ-BLD-239';
const REQ_244 = 'REQ-BLD-244';
const REQ_272 = 'REQ-BLD-272';
const REQ_133 = 'REQ-BLD-133';
const REQ_134 = 'REQ-BLD-134';
const REQ_135 = 'REQ-BLD-135';
const REQ_136 = 'REQ-BLD-136';
const REQ_119 = 'REQ-BLD-119';
const REQ_HRN_150 = 'REQ-HRN-150';
const REQ_HRN_208 = 'REQ-HRN-208';
const REQ_HRN_242 = 'REQ-HRN-242';
const REQ_HRN_081 = 'REQ-HRN-081';
const REQ_ISS_012 = 'REQ-ISS-012';
const REQ_ISS_014 = 'REQ-ISS-014';
const REQ_SEC_152 = 'REQ-SEC-152';
const REQ_SEC_160 = 'REQ-SEC-160';
const REQ_SEC_161 = 'REQ-SEC-161';

const PKG = 'package.json';
const NODE_VERSION = '.node-version';
const PINS = '.github/tool-pins.json';
const WORKFLOWS = '.github/workflows';
const ACTIONS = '.github/actions';
const SETUP_ACTION = '.github/actions/setup-node/action.yml';
const SETUP_USES = './.github/actions/setup-node';
const SETUP_NODE_ACTION = 'actions/setup-node@';
const CI = '.github/workflows/ci.yml';
const PR = '.github/workflows/pr.yml';
const PLATFORMS = '.github/workflows/platforms.yml';
const LINUX_RUNNER = /^ubuntu-\d+\.\d+(?:-arm)?$/;
const CODEQL = '.github/workflows/codeql.yml';
const MERGE = '.github/workflows/merge.yml';
const PINS_WF = '.github/workflows/pins.yml';
const HARNESS_EVAL_WF = '.github/workflows/harness-eval.yml';
const RELEASE_WF = '.github/workflows/release.yml';
const GATES_WF = '.github/workflows/gates.yml';
const ISSUES_WF = '.github/workflows/issues.yml';
const ISSUE_MAINT_WF = '.github/workflows/issue-maintenance.yml';
const ISSUES_EVENT_TYPES: readonly string[] = ['opened', 'edited', 'labeled', 'unlabeled', 'milestoned', 'demilestoned'];
const ISSUES_JOBS: ReadonlySet<string> = new Set(['issue-lint', 'issue-comment']);
const ISSUE_MAINT_JOB = 'issue-maintenance';
const ISSUE_MAINT_COMMAND = 'npm run audit:issues -- --network --open-maintenance-issue';
const ISSUE_MAINT_IF = "github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'";
const GATE_JOB = 'gate-review';
const GATES_CRON = '17 6 * * 1';
const GATES_COMMAND = 'npm run gates:review -- --issues';
const GATES_IF = "github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'";
const HARNESS_EXEC_RE = /\b(?:harness:live|harness:eval|claude|agent|agy)\b/;
const DEPENDABOT = '.github/dependabot.yml';
const REQUIRED_NPM_GROUPS: readonly string[] = ['dev-tooling', 'app-runtime', 'test-stack', 'search-runtime'];
const ZIZMOR_ACTION_PKG = 'zizmorcore/zizmor-action';
const CODEQL_ACTION_PKG = 'github/codeql-action*';
/** The Actions ci:pin-bump owns (REQ-BLD-133, REQ-BLD-273), which Dependabot must leave alone (REQ-BLD-272). */
const PIN_BUMP_ACTIONS: readonly string[] = [ZIZMOR_ACTION_PKG, CODEQL_ACTION_PKG];
const DEPENDABOT_REMEDIATION =
  'update .github/dependabot.yml to match RFC-0008 REQ-BLD-272:\nversion: 2\nupdates:\n  - package-ecosystem: npm\n    directory: /\n    schedule: { interval: daily }\n    cooldown: { default-days: 30 }\n    ignore: [{ dependency-name: "*", update-types: ["version-update:semver-major"] }]\n    groups: { dev-tooling: ..., app-runtime: ..., test-stack: ..., search-runtime: ... }\n  - package-ecosystem: github-actions\n    directory: /\n    schedule: { interval: daily }\n    cooldown: { default-days: 30 }\n    ignore: [{ dependency-name: "*", update-types: ["version-update:semver-major"] }, { dependency-name: zizmorcore/zizmor-action }, { dependency-name: "github/codeql-action*" }]\n    groups: { github-actions: { patterns: ["*"], exclude-patterns: ["zizmorcore/zizmor-action", "github/codeql-action*"] } }';
const REPORT_JOB = 'report-failure';
const MERGE_JOBS: ReadonlySet<string> = new Set(['authorize', 'report-block', 'merge']);
const UNTRUSTED_TRIGGERS: ReadonlySet<string> = new Set([
  'pull_request',
  'pull_request_target',
  'issue_comment',
  'issues',
  'pull_request_review',
  'pull_request_review_comment',
]);
const SECRET_REF = /\bsecrets\s*(?:\.|\[|\))/i;
const PR_HEAD_REF = /\bgithub\.(?:event\.pull_request\.head|head_ref)\b/;
const PR_PULL_REF = /\b(?:refs\/)?pull\/(?:\d+|\$\{\{[^}]+\}\})\/(?:head|merge)\b|\brefs\/pull\//i;

/** Jobs whose `run` steps may run more than contract scripts (RFC-0008, "CI workflows"). */
const EXEMPT_JOBS: ReadonlySet<string> = new Set(['ci-ok', 'pr-ok', 'report-failure', 'bootstrap', 'bootstrap-macos']);

/** The jobs that run before any Node setup (REQ-BLD-071): `bootstrap` and its best-effort macOS twin (REQ-BLD-237). */
const BOOTSTRAP_JOBS: ReadonlySet<string> = new Set(['bootstrap', 'bootstrap-macos']);

/** The suffix of a best-effort macOS twin's job id: `<twin>-macos` runs the steps of `<twin>` (REQ-BLD-237). */
const MACOS_TWIN_SUFFIX = '-macos';

/** The `timeout-minutes` of every best-effort job (REQ-BLD-237) and of `bootstrap` (REQ-BLD-238). */
const PLATFORM_TIMEOUT = 20;

/** A macOS runner label: `xcode-<n>` (GitHub names the macOS 27 image after its Xcode) or `macos-<n>` (RFC-0008 Design, "CI workflows"). */
const MAC_RUNNER = /^(?:xcode|macos)-/;

/** A runner label of a known OS: macOS (`xcode-`, `macos-`), Windows (`windows-`) or Linux (`ubuntu-`). */
const KNOWN_OS_RUNNER = /^(?:xcode|macos|windows|ubuntu)-/;

/** The required bootstrap job, whose `timeout-minutes` REQ-BLD-238 fixes. */
const BOOTSTRAP = 'bootstrap';

/** A step's `if:` that gates it to Windows; a macOS twin leaves such steps out. */
const WINDOWS_ONLY_IF = "runner.os == 'Windows'";

/** The remote Actions a workflow step may use (REQ-BLD-030), as prefixes of `uses`; `SETUP_USES` is matched by exact equality. */
const ALLOWED_USES: readonly string[] = [
  'actions/checkout@',
  'actions/setup-python@',
  'zizmorcore/zizmor-action@',
  'github/codeql-action/',
  'actions/attest@',
  'actions/upload-artifact@',
  'actions/download-artifact@',
];

/** RFC-0008 "Script contract", with this pull request's `ci:versions` and `ci:release`. */
const CONTRACT_SCRIPTS: ReadonlySet<string> = new Set([
  'check',
  'check:full',
  'test',
  'test:unit',
  'test:e2e',
  'test:git-preservation',
  'smoke',
  'test:corpus',
  'lint',
  'format',
  'format:check',
  'typecheck',
  'lint:md',
  'lint:instructions',
  'agents:sync',
  'verify',
  'mutation',
  'harness:live',
  'harness:eval',
  'harness:scheduled',
  'harness:status',
  'gates:review',
  'guard',
  'governance:sync',
  'check:refs',
  'audit:refs',
  'check:review',
  'audit:reviews',
  'trace',
  'features:check',
  'build',
  'build-info',
  'package',
  'repo:settings',
  'attest',
  'ci:check',
  'secret-scan',
  'ci:secret-scan',
  'ci:fetch-tool',
  'ci:pin-bump',
  'ci:progress-rotate',
  'ci:workflow-lint',
  'progress:rotate',
  'ci:versions',
  'ci:release',
  'ci:merge',
  'ci:red-first',
  'ci:test-integrity',
  'ci:features-diff',
  'ci:pr-title',
  'ci:pr-provenance',
  'ci:pr-metadata',
  'ci:pr-size',
  'ci:trailers',
  'ci:doc-review',
  'ci:dependency-gate',
  'check:issue',
  'audit:issues',
  'issues:sync',
  'issue:view',
  'ci:issue-lint',
  'ci:issue-comment',
]);

/** Text in a `run` that downloads a file (REQ-BLD-030). */
const DOWNLOADS: readonly string[] = ['curl ', 'wget ', 'Invoke-WebRequest', 'iwr ', 'Start-BitsTransfer', 'gh release download'];

/** Text in a `run` line that installs Node or npm (REQ-BLD-009). */
const INSTALLS: readonly string[] = ['npm install --global', 'npm install -g', 'npm i -g', 'npm i --global'];

/** Line starts of the Node version managers (REQ-BLD-009). */
const MANAGERS: readonly string[] = ['nvm ', 'fnm ', 'volta '];

/** What the setup action's run scripts name, with the requirement each serves. */
const ACTION_TEXTS: readonly [string, string][] = [
  ['.node-version', REQ_010],
  ['.github/tool-pins.json', REQ_010],
  ['sha256', REQ_010],
  ['packageManager', REQ_009],
  ['npm --version', REQ_009],
];

/** The guards REQ-BLD-239 asks of report-failure's `if`, beside one `!= 'success'` clause per required job. */
const REPORT_IF: readonly string[] = ['!cancelled()', "github.ref == 'refs/heads/main'", "github.repository == 'nobul-tech/viewsesh'"];

/** A `needs.<job>.result` reference in an expression; group 1 is the job id. */
const NEEDS_RESULT = /\bneeds\.([A-Za-z0-9_-]+)\.result\b/g;

/** A Node step's `run`: `npm`, `npx` or `node` as a word (`node_modules` is not). */
const NODE_WORD = /\b(npm|npx|node)\b/;

/** `runs-on` that takes its runners from one matrix key, `${{ matrix.<key> }}`; group 1 is the key. */
const MATRIX_KEY = /^\$\{\{\s*matrix\.([A-Za-z0-9_-]+)\s*\}\}$/;

/** A contract-script line: `npm run <script>`, optionally ` -- <args>`. */
const NPM_RUN = /^npm run (\S+)(?: -- .+)?$/;

/** A trailing ` # comment` on a run line. */
const TRAILING_COMMENT = /\s+#.*$/;

/** The first `${{ ... }}` expression of a text. */
const EXPRESSION = /\$\{\{[\s\S]*?\}\}/;

/** A full 40-character lowercase hex commit SHA pin on a remote Action `uses` (REQ-SEC-152). */
const FULL_SHA = /@[0-9a-f]{40}$/;

const APPLE_SIGN_REMEDIATION = 'remove it and sign macOS releases locally via npm run release:sign -- <tag>';

const APPLE_SECRET_RE =
  /\bsecrets\s*(?:\.|\[['"])\s*(?:APPLE_(?:CERT|SIGN|ID|APP_SPECIFIC|API|TEAM|NOTAR|P12|KEY|PASSWORD)|DEVELOPER_ID|NOTAR(?:Y|IZ)|MACOS_(?:SIGN|CERT|KEY|P12|NOTAR)|CSC_(?:LINK|KEY_PASSWORD))[A-Z0-9_]*/i;

const APPLE_FORBIDDEN_COMMANDS: readonly [RegExp, string][] = [
  [/\bxcrun\s+notarytool\b/, 'command xcrun notarytool'],
  [/\bxcrun\s+stapler\s+staple\b/, 'command xcrun stapler staple'],
  [/\bsecurity\s+import\b/, 'command security import'],
  [/\bsecurity\s+create-keychain\b/, 'command security create-keychain'],
  [/\bsecurity\s+unlock-keychain\b/, 'command security unlock-keychain'],
  [/\bosxSign\b/, 'option osxSign'],
  [/\bosxNotarize\b/, 'option osxNotarize'],
];

/** Runner label patterns and the platform key of each (contract 3.2). */
const RUNNER_PLATFORMS: readonly [RegExp, string][] = [
  [/^ubuntu-\d+\.\d+$/, 'linux-x64'],
  [/^ubuntu-\d+\.\d+-arm$/, 'linux-arm64'],
  [/^xcode-\d+$/, 'darwin-arm64'],
  [/^windows-\d{4}$/, 'win32-x64'],
  [/^windows-11-arm$/, 'win32-arm64'],
];

type Json = Record<string, unknown>;

/** One parsed workflow or composite action. */
interface Parsed {
  rel: string;
  value: Json;
}

/** One job of a workflow, with what the rules need of it. */
interface Job {
  id: string;
  value: Json;
  steps: Json[];
}

/** The state of one run of the check. */
interface Run {
  root: string;
  findings: Finding[];
  checked: string[];
  /** The root package.json `scripts` keys. */
  scripts: Set<string>;
  /** The trimmed `.node-version`, or undefined when it is missing. */
  release: string | undefined;
  /** The platform keys of the `.node-version` release's archives in the pins file. */
  archives: Set<string>;
}

function report(run: Run, req: string, path: string, message: string): void {
  run.findings.push({ req, path, message });
}

/** The text of the repository file `rel`, listed in `checked`; undefined when it does not exist. */
function readText(run: Run, rel: string): string | undefined {
  let text: string;
  try {
    text = fs.readFileSync(abs(run.root, rel), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return undefined;
    throw err;
  }
  run.checked.push(rel);
  return text;
}

/** The JSON object in the repository file `rel`; undefined when it is missing or no JSON object. */
function readJson(run: Run, rel: string): Json | undefined {
  const text = readText(run, rel);
  if (text === undefined) return undefined;
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** The names of a directory's entries; none when it does not exist. */
function listDir(root: string, rel: string): string[] {
  try {
    return fs.readdirSync(abs(root, rel)).sort();
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return [];
    throw err;
  }
}

/** The workflow files, `.yml` and `.yaml`, sorted. */
function workflowFiles(root: string): string[] {
  return listDir(root, WORKFLOWS)
    .filter((name) => /\.ya?ml$/.test(name))
    .map((name) => `${WORKFLOWS}/${name}`);
}

/** The composite action files, `.github/actions/<name>/action.yml` or `action.yaml`, sorted. */
function actionFiles(root: string): string[] {
  const files: string[] = [];
  for (const dir of listDir(root, ACTIONS)) {
    for (const name of ['action.yml', 'action.yaml']) {
      const rel = `${ACTIONS}/${dir}/${name}`;
      if (fs.existsSync(abs(root, rel))) files.push(rel);
    }
  }
  return files;
}

function hasNonAdHocCodesign(line: string): boolean {
  const match = /\bcodesign\b/.exec(line);
  if (match === null) return false;
  const tail = line.slice(match.index + match[0].length);
  for (const sign of tail.matchAll(/(?:--sign(?:=|\s+)|-[A-Za-z]*s\s+)(?:"([^"]*)"|'([^']*)'|(\S+))/g)) {
    const identity = sign[1] ?? sign[2] ?? sign[3] ?? '';
    if (identity !== '-') return true;
  }
  return false;
}

/** REQ-BLD-119: no workflow or composite action holds Apple signing secrets or commands. */
function checkAppleSigning(run: Run, rel: string, text: string): void {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const lineNum = i + 1;
    const secret = APPLE_SECRET_RE.exec(trimmed);
    if (secret !== null) {
      report(run, REQ_119, rel, `${rel}: line ${lineNum}: forbidden Apple signing secret reference ${secret[0]}; ${APPLE_SIGN_REMEDIATION}`);
    }
    for (const [pattern, label] of APPLE_FORBIDDEN_COMMANDS) {
      if (pattern.test(trimmed)) {
        report(run, REQ_119, rel, `${rel}: line ${lineNum}: forbidden Apple signing/notarization ${label}; ${APPLE_SIGN_REMEDIATION}`);
      }
    }
    if (hasNonAdHocCodesign(trimmed)) {
      report(run, REQ_119, rel, `${rel}: line ${lineNum}: forbidden non-ad-hoc codesign signing; ${APPLE_SIGN_REMEDIATION}`);
    }
  }
}

/** The parsed YAML file `rel`; undefined (after one REQ-BLD-030 finding) when it does not parse. */
function readYaml(run: Run, rel: string): Parsed | undefined {
  const text = readText(run, rel) ?? '';
  const doc = parseDocument(text);
  const error = doc.errors[0];
  if (error !== undefined) {
    // yaml's pretty errors end their first line with "at line <n>, column <m>:".
    report(run, REQ_030, rel, `${rel}: YAML error ${error.code}: ${error.message.split('\n')[0]}`);
    return undefined;
  }
  checkAppleSigning(run, rel, text);
  const value: unknown = doc.toJS();
  return { rel, value: isObject(value) ? value : {} };
}

/** The steps of a job or composite action: the objects of its `steps` list. */
function stepsOf(value: unknown): Json[] {
  const steps = isObject(value) ? value.steps : undefined;
  return Array.isArray(steps) ? steps.filter(isObject) : [];
}

/** The jobs of a workflow. */
function jobsOf(workflow: Json): Job[] {
  const jobs = workflow.jobs;
  if (!isObject(jobs)) return [];
  const out: Job[] = [];
  for (const [id, value] of Object.entries(jobs)) {
    if (isObject(value)) out.push({ id, value, steps: stepsOf(value) });
  }
  return out;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** How a message names a step: its `name`, else its 1-based index. */
function stepLabel(step: Json, index: number): string {
  const name = str(step.name);
  return name === undefined ? `step ${index + 1}` : `step "${name}"`;
}

function where(rel: string, job: Job, step?: Json, index?: number): string {
  const at = `${rel}: job ${job.id}`;
  return step === undefined || index === undefined ? at : `${at}, ${stepLabel(step, index)}`;
}

function isNodeStep(step: Json): boolean {
  const run = str(step.run);
  return run !== undefined && NODE_WORD.test(run);
}

function usesSetup(step: Json): boolean {
  return str(step.uses) === SETUP_USES;
}

function isNodeJob(job: Job): boolean {
  return job.steps.some((s) => isNodeStep(s) || usesSetup(s));
}

/** A runner label written out: a non-empty string holding no `${{` expression. */
function isLabel(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '' && !value.includes('${{');
}

/**
 * The runner labels a job runs on (REQ-BLD-239): a written-out `runs-on`
 * label or list, or, under `${{ matrix.<key> }}`, every value of that key's
 * list and of the `matrix.include` entries that set the key. Undefined when
 * the labels cannot be read: an expression over anything else, a key the
 * matrix does not define, or a value that is no written-out label.
 */
function resolveRunners(job: Job): string[] | undefined {
  const runsOn = job.value['runs-on'];
  if (isLabel(runsOn)) return [runsOn.trim()];
  if (Array.isArray(runsOn)) return runsOn.length > 0 && runsOn.every(isLabel) ? runsOn.map((l) => l.trim()) : undefined;
  const key = typeof runsOn === 'string' ? MATRIX_KEY.exec(runsOn.trim())?.[1] : undefined;
  const strategy = job.value.strategy;
  const matrix = isObject(strategy) ? strategy.matrix : undefined;
  if (key === undefined || !isObject(matrix)) return undefined;
  const labels: string[] = [];
  if (Object.hasOwn(matrix, key)) {
    const values = matrix[key];
    if (!Array.isArray(values) || !values.every(isLabel)) return undefined;
    labels.push(...values);
  }
  const include = matrix.include;
  if (include !== undefined) {
    if (!Array.isArray(include)) return undefined;
    for (const entry of include) {
      if (!isObject(entry)) return undefined;
      if (!Object.hasOwn(entry, key)) continue;
      const value = entry[key];
      if (!isLabel(value)) return undefined;
      labels.push(value);
    }
  }
  return labels.length === 0 ? undefined : labels.map((l) => l.trim());
}

/** How a message names a job's `runs-on`: as written, JSON-quoted, so an unresolvable value stays visible (REQ-HRN-071). */
function runsOnText(job: Job): string {
  return JSON.stringify(job.value['runs-on'] ?? null);
}

/**
 * The runner labels of a job for the per-runner rules (REQ-BLD-010, 050,
 * REQ-ISS-012, 014): the resolved labels, else a non-matrix `runs-on` string
 * as written, so it is named as a label with no platform, else the string
 * labels of a list. An unresolvable `${{ matrix.<key> }}` gives none, and
 * every caller reports an empty list naming the job's `runs-on`.
 */
function runnersOf(job: Job): string[] {
  const resolved = resolveRunners(job);
  if (resolved !== undefined) return resolved;
  const runsOn = job.value['runs-on'];
  if (typeof runsOn === 'string') return MATRIX_KEY.test(runsOn.trim()) ? [] : [runsOn];
  return Array.isArray(runsOn) ? runsOn.filter((l): l is string => typeof l === 'string') : [];
}

function platformOf(label: string): string | undefined {
  for (const [pattern, platform] of RUNNER_PLATFORMS) if (pattern.test(label)) return platform;
  return undefined;
}

// REQ-BLD-010 and 009 for one workflow's Node jobs.

function checkNodeJob(run: Run, rel: string, job: Job): void {
  if (BOOTSTRAP_JOBS.has(job.id)) return;
  const setup = job.steps.findIndex(usesSetup);
  const firstNode = job.steps.findIndex(isNodeStep);
  if (firstNode >= 0 && (setup < 0 || setup > firstNode)) {
    const step = job.steps[firstNode];
    report(run, REQ_010, rel, `${where(rel, job)}: no step using ${SETUP_USES} comes before the first Node step (${stepLabel(step, firstNode)})`);
  }
  const runners = runnersOf(job);
  if (runners.length === 0) {
    report(
      run,
      REQ_010,
      rel,
      `${where(rel, job)}: runs-on ${runsOnText(job)} names no runner label to map to a Node archive; name the runner by a literal label or a matrix key of the job`,
    );
  }
  for (const label of runners) {
    const platform = platformOf(label);
    if (platform === undefined) {
      report(run, REQ_010, rel, `${where(rel, job)}: runner ${label} maps to no Node archive platform`);
    } else if (!run.archives.has(platform)) {
      const release = run.release ?? `(no ${NODE_VERSION})`;
      report(run, REQ_010, rel, `${where(rel, job)}: runner ${label} (${platform}) has no archive of Node ${release} in ${PINS}`);
    }
  }
}

// REQ-BLD-030 for one workflow step's `run`.

function contractLine(run: Run, line: string): boolean {
  if (line === 'npm ci' || line === 'npm test') return true;
  const m = NPM_RUN.exec(line);
  return m !== null && run.scripts.has(m[1]) && CONTRACT_SCRIPTS.has(m[1]);
}

function checkRunLines(run: Run, rel: string, job: Job, step: Json, index: number, text: string): void {
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    const command = line.replace(TRAILING_COMMENT, '');
    if (!contractLine(run, command)) {
      const message = `run line ${line} is no contract script (npm ci, npm test or npm run <script> of the Script contract)`;
      report(run, REQ_030, rel, `${where(rel, job, step, index)}: ${message}`);
    }
  }
}

function checkWorkflowStep(run: Run, rel: string, job: Job, step: Json, index: number): void {
  const uses = str(step.uses);
  if (uses !== undefined) {
    if (uses.startsWith(SETUP_NODE_ACTION)) {
      report(run, REQ_010, rel, `${where(rel, job, step, index)}: uses ${uses}; Node comes from ${SETUP_USES} (D7141-093)`);
    }
    if (uses !== SETUP_USES && !ALLOWED_USES.some((prefix) => uses.startsWith(prefix))) {
      report(run, REQ_030, rel, `${where(rel, job, step, index)}: uses ${uses}, which is not one of the Actions RFC-0008 "CI workflows" lists`);
    }
  }
  const text = str(step.run);
  if (text === undefined) return;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const install = INSTALLS.find((i) => line.includes(i)) ?? MANAGERS.find((m) => line.startsWith(m));
    if (install !== undefined) {
      const message = `run line ${line} installs Node or npm itself (${install.trim()}); ${SETUP_USES} installs them`;
      report(run, REQ_009, rel, `${where(rel, job, step, index)}: ${message}`);
    }
  }
  const download = DOWNLOADS.find((d) => text.includes(d));
  if (download !== undefined) {
    report(run, REQ_030, rel, `${where(rel, job, step, index)}: run downloads with ${download.trim()}; tools come through npm run ci:fetch-tool`);
  }
  if (!EXEMPT_JOBS.has(job.id)) checkRunLines(run, rel, job, step, index, text);
}

/** REQ-SEC-152: every remote GitHub Action step is pinned by full 40-character commit SHA. */
function checkActionPin(run: Run, rel: string, at: string, step: Json): void {
  const uses = str(step.uses);
  if (uses === undefined || uses.startsWith('./')) return;
  if (!FULL_SHA.test(uses)) {
    report(run, REQ_SEC_152, rel, `${at}: uses ${uses}; pin every GitHub Action by full 40-character commit SHA`);
  }
}

/** REQ-BLD-053: a step's run holds no `${{` expression. */
function checkExpression(run: Run, rel: string, at: string, step: Json): void {
  const text = str(step.run);
  if (text === undefined || !text.includes('${{')) return;
  const expression = EXPRESSION.exec(text)?.[0] ?? '${{';
  report(run, REQ_053, rel, `${at}: run holds the expression ${expression}; pass the value through env:`);
}

// REQ-BLD-244 (and REQ-BLD-239 for a platforms.yml job): who holds issues: write.

/**
 * Checks one `permissions` value. `write-all`, `issues: write` at workflow
 * level and `issues: write` on a job `allowIssues` does not list report under
 * REQ-BLD-244, except `issues: write` on a platforms.yml job, which reports
 * under REQ-BLD-239 (that workflow's one-job limit), so each case carries one ID.
 */
function checkPermissions(run: Run, rel: string, at: string, permissions: unknown, allowIssues: boolean, platformsJob = false): void {
  if (permissions === 'write-all') {
    report(run, REQ_244, rel, `${at}: permissions write-all; name the permissions the job needs`);
  } else if (isObject(permissions) && permissions.issues === 'write' && !allowIssues) {
    if (platformsJob) {
      report(run, REQ_239, rel, `${at}: permissions hold issues: write; in ${PLATFORMS} only the ${REPORT_JOB} job may; remove the permission`);
    } else {
      report(run, REQ_244, rel, `${at}: permissions hold issues: write; only the issue writers RFC-0008 "CI workflows" lists may; remove the permission`);
    }
  }
  if (isObject(permissions) && permissions.workflows === 'write' && rel !== PINS_WF) {
    report(run, REQ_133, rel, `${at}: permissions request workflows: write; only ${PINS_WF} may request workflows: write (D717a-015); remove workflows: write`);
  }
}

// REQ-BLD-237 to 239 for platforms.yml (D1062-009). Each finding carries the
// ID and the repair of its row in the defect table of RFC-0008 Design, "CI
// workflows".

/** A step's identity for comparing twin jobs: its `uses`, else its trimmed `run`, whatever its `if:`. */
function stepKey(step: Json): string {
  const uses = str(step.uses);
  return uses !== undefined ? `uses: ${uses.trim()}` : `run: ${(str(step.run) ?? '').trim()}`;
}

/** How a message names a `timeout-minutes` value: as written, or `(none)`. */
function timeoutText(value: unknown): string {
  return value === undefined ? '(none)' : JSON.stringify(value);
}

/**
 * A required job, one on no macOS runner (a job whose matrix mixes macOS with
 * another OS counts here too, after its REQ-BLD-237 finding, since moving the
 * macOS runner out leaves it required): no `continue-on-error`, no `if:` and
 * no best-effort job under `needs`.
 */
function checkRequiredJob(run: Run, rel: string, job: Job, bestEffort: ReadonlySet<string>): void {
  const at = where(rel, job);
  if (Object.hasOwn(job.value, 'continue-on-error')) {
    const value = JSON.stringify(job.value['continue-on-error']);
    report(run, REQ_237, rel, `${at}: sets continue-on-error: ${value} on a Windows or Linux runner; remove the key`);
  }
  if (Object.hasOwn(job.value, 'if')) {
    report(
      run,
      REQ_239,
      rel,
      `${at}: required job sets if: ${String(job.value.if)}, which would let it end as skipped; remove the if:, or split the work into another job`,
    );
  }
  for (const id of needsList(job.value.needs).filter((n) => bestEffort.has(n))) {
    report(run, REQ_237, rel, `${at}: needs the best-effort job ${id}, which may fail, time out or get no runner; remove it from needs`);
  }
}

/**
 * A best-effort job, one that runs on macOS runners alone:
 * `continue-on-error: true`, `timeout-minutes: 20`, `contents: read` only,
 * and every step of its required twin (`<twin>-macos` runs `<twin>`'s steps
 * that are not gated to Windows). A macOS job with no required twin of that
 * name has no twin steps to run: RFC-0008 gives a twin only to a job that
 * also runs on another OS.
 */
function checkBestEffortJob(run: Run, rel: string, job: Job, jobs: ReadonlyMap<string, Job>, bestEffort: ReadonlySet<string>): void {
  const at = where(rel, job);
  if (job.value['continue-on-error'] !== true) {
    report(run, REQ_237, rel, `${at}: runs on a macOS runner without continue-on-error: true; set continue-on-error: true`);
  }
  const timeout = job.value['timeout-minutes'];
  if (timeout !== PLATFORM_TIMEOUT) {
    report(run, REQ_237, rel, `${at}: best-effort job sets timeout-minutes ${timeoutText(timeout)}; set timeout-minutes: ${PLATFORM_TIMEOUT}`);
  }
  const permissions = job.value.permissions;
  if (isObject(permissions)) {
    if (permissions.contents !== 'read') {
      report(
        run,
        REQ_237,
        rel,
        `${at}: best-effort job holds contents: ${String(permissions.contents ?? '(none)')}; set its permissions to contents: read only`,
      );
    }
    for (const [scope, level] of Object.entries(permissions)) {
      // issues: write on a platforms.yml job reports under REQ-BLD-239 alone.
      if (scope === 'contents' || (scope === 'issues' && level === 'write')) continue;
      report(run, REQ_237, rel, `${at}: best-effort job holds ${scope}: ${String(level)}; set its permissions to contents: read only`);
    }
  } else if (permissions !== 'write-all') {
    // write-all reports under REQ-BLD-244 alone.
    report(run, REQ_237, rel, `${at}: best-effort job holds permissions ${JSON.stringify(permissions ?? null)}; set its permissions to contents: read only`);
  }
  if (!job.id.endsWith(MACOS_TWIN_SUFFIX)) return;
  const twinId = job.id.slice(0, -MACOS_TWIN_SUFFIX.length);
  const twin = jobs.get(twinId);
  if (twin === undefined || bestEffort.has(twinId)) return;
  const own = new Set(job.steps.map(stepKey));
  twin.steps.forEach((step, index) => {
    if (normalizeExpr(str(step.if)) === WINDOWS_ONLY_IF) return;
    const key = stepKey(step);
    if (!own.has(key)) {
      report(run, REQ_237, rel, `${at}: lacks ${stepLabel(step, index)} (${key}) of its required twin ${twinId}; add the step`);
    }
  });
}

/** REQ-BLD-238: `bootstrap` sets `timeout-minutes: 20`; REQ-BLD-237 sets the limit of `bootstrap-macos`. */
function checkBootstrapTimeout(run: Run, rel: string, jobs: ReadonlyMap<string, Job>): void {
  const job = jobs.get(BOOTSTRAP);
  if (job === undefined) return;
  const timeout = job.value['timeout-minutes'];
  if (timeout !== PLATFORM_TIMEOUT) {
    report(run, REQ_238, rel, `${where(rel, job)}: sets timeout-minutes ${timeoutText(timeout)}; set it to ${PLATFORM_TIMEOUT}`);
  }
}

/**
 * REQ-BLD-239: report-failure holds `issues: write`, needs exactly the
 * required jobs, and its `if:` keeps the guards and reads each required job's
 * result, and no other, as `!= 'success'`; the whole condition is then
 * compared with the Design condition built from the required jobs, so `&&`
 * in place of `||`, an added `|| true` or `always() ||`, or bracket syntax
 * reports too. The specific findings name what is missing; the comparison
 * catches every other difference.
 */
function checkReportFailure(run: Run, rel: string, job: Job | undefined, requiredIds: ReadonlySet<string>, bestEffort: ReadonlySet<string>): void {
  if (job === undefined) {
    report(run, REQ_239, rel, `${rel}: no ${REPORT_JOB} job, which opens the failure issue; restore the job as RFC-0008 Design, "CI workflows" describes it`);
    return;
  }
  const at = where(rel, job);
  const permissions = job.value.permissions;
  // write-all grants issues: write and reports under REQ-BLD-244 alone.
  if (permissions !== 'write-all' && (!isObject(permissions) || permissions.issues !== 'write')) {
    report(run, REQ_239, rel, `${at}: permissions lack issues: write, which opening the failure issue needs; add the permission to that job`);
  }
  const condition = str(job.value.if) ?? '';
  const restore = 'restore the condition of RFC-0008 Design, "CI workflows"';
  for (const part of REPORT_IF) {
    if (!condition.includes(part)) report(run, REQ_239, rel, `${at}: if lacks ${part}; ${restore}`);
  }
  const needs = needsList(job.value.needs);
  for (const id of needs) {
    if (requiredIds.has(id)) continue;
    const what = bestEffort.has(id) ? 'the best-effort job' : 'the job';
    report(run, REQ_239, rel, `${at}: needs ${what} ${id}, which is no required job; remove it from needs`);
  }
  const read = new Set(Array.from(condition.matchAll(NEEDS_RESULT), (m) => m[1]));
  for (const id of requiredIds) {
    if (!needs.includes(id)) {
      report(run, REQ_239, rel, `${at}: needs lacks the required job ${id}; add the job to both needs and the condition`);
    }
    const clause = `needs.${id}.result != 'success'`;
    if (condition.includes(clause)) continue;
    if (read.has(id)) {
      report(run, REQ_239, rel, `${at}: if reads needs.${id}.result other than as ${clause}, so some results go unreported; ${restore}`);
    } else {
      report(run, REQ_239, rel, `${at}: if lacks ${clause}; add the job to both needs and the condition`);
    }
  }
  for (const id of read) {
    if (requiredIds.has(id)) continue;
    const what = bestEffort.has(id) ? 'the best-effort job' : 'the job';
    report(run, REQ_239, rel, `${at}: if reads needs.${id}.result of ${what} ${id}, which is no required job; remove it from the condition`);
  }
  if (requiredIds.size > 0 && !matchesDesignCondition(condition, requiredIds)) {
    const expected = designCondition([...requiredIds]);
    report(run, REQ_239, rel, `${at}: if differs from the condition built from the required jobs, ${expected}; ${restore}`);
  }
}

/** An expression without its `${{ }}` wrapper, with runs of whitespace collapsed and none inside parentheses. */
function normalizeCondition(raw: string): string {
  return normalizeExpr(raw).replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
}

/** The guards of report-failure's condition, before and after its result clauses (RFC-0008 Design, "CI workflows"). */
const CONDITION_HEAD = '!cancelled() && ';
const CONDITION_TAIL = " && github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'";

/** The Design condition for the required jobs `ids`, in that order. */
function designCondition(ids: readonly string[]): string {
  const clauses = ids.map((id) => `needs.${id}.result != 'success'`);
  const results = clauses.length === 1 ? clauses[0] : `(${clauses.join(' || ')})`;
  return `${CONDITION_HEAD}${results}${CONDITION_TAIL}`;
}

/**
 * Whether `raw` is the Design condition for `ids`, after whitespace is
 * normalized and with the `!= 'success'` clauses in any order; one clause may
 * stand with or without parentheses.
 */
function matchesDesignCondition(raw: string, ids: ReadonlySet<string>): boolean {
  const condition = normalizeCondition(raw);
  if (!condition.startsWith(CONDITION_HEAD) || !condition.endsWith(CONDITION_TAIL)) return false;
  let results = condition.slice(CONDITION_HEAD.length, condition.length - CONDITION_TAIL.length);
  const grouped = /^\((.*)\)$/.exec(results);
  if (grouped !== null) results = grouped[1];
  else if (ids.size > 1) return false;
  const want = [...ids].map((id) => `needs.${id}.result != 'success'`).sort();
  const got = results.split(' || ').sort();
  return got.length === want.length && got.every((clause, i) => clause === want[i]);
}

/**
 * platforms.yml (REQ-BLD-237 to 239): resolves each job's runners, then sorts
 * the jobs by runner (RFC-0008 Design, "CI workflows"): a job on macOS
 * runners alone is best effort; every other job but report-failure is
 * required, a job whose runners cannot be resolved included, so it fails
 * closed into report-failure's needs.
 */
function checkPlatforms(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const jobs = jobsOf(workflow.value);
  const byId = new Map(jobs.map((j) => [j.id, j] as const));
  const others = jobs.filter((j) => j.id !== REPORT_JOB);
  const literal = 'name the runner by a literal label or a matrix key of the job';
  const bestEffort = new Set<string>();
  // Jobs with a REQ-BLD-239 runner finding: required, so they stay in
  // report-failure's needs, and spared the findings that depend on their
  // runners until the runner is named.
  const unsorted = new Set<string>();
  for (const job of others) {
    const at = where(rel, job);
    const runners = resolveRunners(job);
    if (runners === undefined) {
      report(run, REQ_239, rel, `${at}: cannot resolve runs-on ${runsOnText(job)} to runner labels; ${literal}`);
      unsorted.add(job.id);
      continue;
    }
    const unknown = runners.filter((l) => !KNOWN_OS_RUNNER.test(l));
    for (const label of unknown) {
      report(run, REQ_239, rel, `${at}: runner ${label} is a label of no known OS (xcode-, macos-, windows- or ubuntu-); ${literal}`);
    }
    if (unknown.length > 0) {
      unsorted.add(job.id);
      continue;
    }
    const mac = runners.filter((l) => MAC_RUNNER.test(l));
    if (mac.length === runners.length) {
      bestEffort.add(job.id);
      continue;
    }
    for (const label of mac) {
      report(
        run,
        REQ_237,
        rel,
        `${at}: matrix mixes the macOS runner ${label} with another OS; move the macOS runner into a best-effort twin ${job.id}${MACOS_TWIN_SUFFIX}`,
      );
    }
  }
  const required = others.filter((j) => !bestEffort.has(j.id));
  for (const job of others) {
    if (unsorted.has(job.id)) continue;
    if (bestEffort.has(job.id)) checkBestEffortJob(run, rel, job, byId, bestEffort);
    else checkRequiredJob(run, rel, job, bestEffort);
  }
  checkBootstrapTimeout(run, rel, byId);
  checkReportFailure(run, rel, byId.get(REPORT_JOB), new Set(required.map((j) => j.id)), bestEffort);
}

function exactPerms(permissions: unknown, expected: Record<string, string>): boolean {
  if (!isObject(permissions)) return false;
  const keys = Object.keys(permissions);
  const want = Object.keys(expected);
  if (keys.length !== want.length) return false;
  return want.every((k) => permissions[k] === expected[k]);
}

function needsList(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function hasSecretReference(value: unknown): boolean {
  return SECRET_REF.test(JSON.stringify(value));
}

function workflowTriggers(workflow: Json): string[] {
  const onVal = workflow.on;
  if (typeof onVal === 'string') return [onVal];
  if (Array.isArray(onVal)) return onVal.filter((v): v is string => typeof v === 'string');
  if (isObject(onVal)) return Object.keys(onVal);
  return [];
}

function firstWritePermission(permissions: unknown, allowSecurityEventsWrite: boolean): string | undefined {
  if (permissions === 'write-all') return 'write-all';
  if (!isObject(permissions)) return undefined;
  for (const [scope, level] of Object.entries(permissions)) {
    if (level !== 'write') continue;
    if (allowSecurityEventsWrite && scope === 'security-events') continue;
    return `${scope}: write`;
  }
  return undefined;
}

function normalizeExpr(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  const wrapped = /^\$\{\{([\s\S]*)\}\}$/.exec(trimmed);
  return (wrapped === null ? trimmed : wrapped[1]).trim();
}

function hasRunLine(job: Job, expected: string): boolean {
  return job.steps.some((step) =>
    (str(step.run) ?? '')
      .split('\n')
      .map((l) => l.trim().replace(TRAILING_COMMENT, ''))
      .includes(expected),
  );
}

/** REQ-BLD-134 to 136, REQ-SEC-160 and REQ-SEC-161 for `.github/workflows/merge.yml`. */
function checkMergeWorkflow(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const onVal = workflow.value.on;
  for (const key of workflowTriggers(workflow.value)) {
    if (key !== 'issue_comment') {
      report(run, REQ_134, rel, `${rel}: unexpected trigger ${key} under on: (merge.yml triggers on issue_comment only, D717a-012)`);
    }
  }
  const ic = isObject(onVal) && isObject(onVal.issue_comment) ? onVal.issue_comment : undefined;
  const icTypes = Array.isArray(ic?.types) ? ic.types : [];
  if (ic === undefined || icTypes.length !== 1 || icTypes[0] !== 'created') {
    report(run, REQ_134, rel, `${rel}: on.issue_comment must trigger on types: [created]`);
  }
  if (!exactPerms(workflow.value.permissions, {})) {
    report(run, REQ_134, rel, `${rel}: top-level permissions must be empty ({})`);
  }
  const concurrency = isObject(workflow.value.concurrency) ? workflow.value.concurrency : undefined;
  // biome-ignore lint/suspicious/noTemplateCurlyInString: literal GitHub Actions concurrency group expression (REQ-BLD-134).
  const wantGroup = 'merge-${{ github.event.issue.number }}';
  if (concurrency?.group !== wantGroup || concurrency['cancel-in-progress'] !== false) {
    report(run, REQ_134, rel, `${rel}: concurrency must group by ${wantGroup} with cancel-in-progress: false`);
  }

  const jobs = jobsOf(workflow.value);
  for (const job of jobs) {
    if (!MERGE_JOBS.has(job.id)) {
      report(run, REQ_134, rel, `${where(rel, job)}: unexpected job ${job.id} in merge.yml`);
    }
    const checkouts = job.steps.filter((s) => (str(s.uses) ?? '').startsWith('actions/checkout@'));
    if (checkouts.length === 0) {
      report(run, REQ_134, rel, `${where(rel, job)}: missing actions/checkout step pinned to ref: main`);
    }
    for (const step of checkouts) {
      const withObj = isObject(step.with) ? step.with : undefined;
      if (withObj?.ref !== 'main') {
        report(run, REQ_SEC_161, rel, `${where(rel, job)}: actions/checkout must pin ref: main (never PR head)`);
      }
      const repoVal = str(withObj?.repository);
      if (repoVal !== undefined && PR_HEAD_REF.test(repoVal)) {
        report(
          run,
          REQ_SEC_161,
          rel,
          `${where(rel, job)}: actions/checkout must not check out pull request head repository (${repoVal}); remove the pull-request-head repository override and check out the base repository at ref: main`,
        );
      }
      if (withObj?.['persist-credentials'] !== false) {
        report(run, REQ_134, rel, `${where(rel, job)}: actions/checkout must set persist-credentials: false`);
      }
    }
    if (!hasRunLine(job, 'npm run ci:fetch-tool -- gh')) {
      report(run, REQ_134, rel, `${where(rel, job)}: must fetch pinned gh via npm run ci:fetch-tool -- gh`);
    }
  }

  const authorize = jobs.find((j) => j.id === 'authorize');
  if (authorize === undefined) {
    report(run, REQ_135, rel, `${rel}: missing authorize job`);
  } else {
    const authIf = normalizeExpr(str(authorize.value.if));
    if (authIf !== 'github.event.issue.pull_request != null') {
      report(
        run,
        REQ_135,
        rel,
        `${where(rel, authorize)}: job-level if must be exactly github.event.issue.pull_request != null (no ready-to-merge or pull_request_target filter, D717a-012)`,
      );
    }
    if (hasSecretReference(authorize.value)) {
      report(run, REQ_135, rel, `${where(rel, authorize)}: authorize job must not reference any secrets`);
      report(run, REQ_SEC_160, rel, `${where(rel, authorize)}: untrusted-trigger authorize job must run with no secrets`);
    }
    const authWrite = firstWritePermission(authorize.value.permissions, false);
    if (authWrite !== undefined) {
      report(run, REQ_SEC_160, rel, `${where(rel, authorize)}: untrusted-trigger authorize job must be read-only (got ${authWrite})`);
    }
    if (!exactPerms(authorize.value.permissions, { contents: 'read', 'pull-requests': 'read', checks: 'read', statuses: 'read' })) {
      report(run, REQ_135, rel, `${where(rel, authorize)}: permissions must be exactly contents: read, pull-requests: read, checks: read, statuses: read`);
    }
    if (!hasRunLine(authorize, 'npm run ci:merge -- --authorize')) {
      report(run, REQ_134, rel, `${where(rel, authorize)}: must run npm run ci:merge -- --authorize`);
    }
  }

  const reportBlock = jobs.find((j) => j.id === 'report-block');
  if (reportBlock === undefined) {
    report(run, REQ_135, rel, `${rel}: missing report-block job`);
  } else {
    if (!needsList(reportBlock.value.needs).includes('authorize')) {
      report(run, REQ_135, rel, `${where(rel, reportBlock)}: needs must include authorize`);
    }
    if (normalizeExpr(str(reportBlock.value.if)) !== "needs.authorize.outputs.cleanup == 'true'") {
      report(run, REQ_135, rel, `${where(rel, reportBlock)}: if must be exactly needs.authorize.outputs.cleanup == 'true'`);
    }
    if (hasSecretReference(reportBlock.value)) {
      report(run, REQ_135, rel, `${where(rel, reportBlock)}: report-block job must not reference any secrets`);
      report(run, REQ_SEC_160, rel, `${where(rel, reportBlock)}: report-block job must run with no secrets`);
    }
    if (!exactPerms(reportBlock.value.permissions, { contents: 'read', 'pull-requests': 'write' })) {
      report(run, REQ_135, rel, `${where(rel, reportBlock)}: permissions must be exactly contents: read and pull-requests: write`);
    }
    if (!hasRunLine(reportBlock, 'npm run ci:merge -- --report-block')) {
      report(run, REQ_134, rel, `${where(rel, reportBlock)}: must run npm run ci:merge -- --report-block`);
    }
  }

  const mergeJob = jobs.find((j) => j.id === 'merge');
  if (mergeJob === undefined) {
    report(run, REQ_136, rel, `${rel}: missing merge job`);
  } else {
    if (!needsList(mergeJob.value.needs).includes('authorize')) {
      report(run, REQ_136, rel, `${where(rel, mergeJob)}: needs must include authorize`);
    }
    if (normalizeExpr(str(mergeJob.value.if)) !== "needs.authorize.outputs.authorized == 'true'") {
      report(run, REQ_136, rel, `${where(rel, mergeJob)}: if must be exactly needs.authorize.outputs.authorized == 'true'`);
    }
    if (!exactPerms(mergeJob.value.permissions, { contents: 'read', 'pull-requests': 'write' })) {
      report(run, REQ_136, rel, `${where(rel, mergeJob)}: permissions must be exactly contents: read and pull-requests: write`);
    }
    if (!hasRunLine(mergeJob, 'npm run ci:merge -- --execute')) {
      report(run, REQ_136, rel, `${where(rel, mergeJob)}: must run npm run ci:merge -- --execute`);
    }
  }
}

// Each file.

function checkWorkflow(run: Run, workflow: Parsed): boolean {
  const rel = workflow.rel;
  const triggers = workflowTriggers(workflow.value);
  const runsOnPr = triggers.includes('pull_request');
  const runsOnPrTarget = triggers.includes('pull_request_target');
  const untrustedTrigger = triggers.find((t) => UNTRUSTED_TRIGGERS.has(t));

  checkPermissions(run, rel, `${rel}: workflow`, workflow.value.permissions, false);
  if (runsOnPr) {
    const topWrite = firstWritePermission(workflow.value.permissions, false);
    if (topWrite !== undefined) {
      report(run, REQ_SEC_160, rel, `${rel}: workflow running on pull_request must be read-only (got ${topWrite})`);
    }
  }
  if (untrustedTrigger !== undefined && workflow.value.env !== undefined && hasSecretReference(workflow.value.env)) {
    report(
      run,
      REQ_SEC_160,
      rel,
      `${rel}: workflow running on untrusted trigger ${untrustedTrigger} must not reference secrets in top-level env; remove secret references from top-level env and pass secrets only inside an explicitly authorized job`,
    );
  }

  let hasNodeJob = false;
  for (const job of jobsOf(workflow.value)) {
    const allowIssues =
      (rel === PLATFORMS && job.id === REPORT_JOB) ||
      (rel === HARNESS_EVAL_WF && job.id === 'harness-status') ||
      (rel === RELEASE_WF && job.id === 'harness-review') ||
      (rel === GATES_WF && job.id === GATE_JOB) ||
      (rel === ISSUES_WF && job.id === 'issue-comment') ||
      (rel === ISSUE_MAINT_WF && job.id === ISSUE_MAINT_JOB);
    checkPermissions(run, rel, where(rel, job), job.value.permissions, allowIssues, rel === PLATFORMS);
    if (runsOnPr && normalizeExpr(str(job.value.if)) !== "github.event_name == 'push'") {
      const writePerm = firstWritePermission(job.value.permissions, rel === CODEQL && job.id === 'codeql');
      if (writePerm !== undefined) {
        report(run, REQ_SEC_160, rel, `${where(rel, job)}: pull_request job must hold read-only permissions (got ${writePerm})`);
      }
      if (hasSecretReference(job.value)) {
        report(run, REQ_SEC_160, rel, `${where(rel, job)}: pull_request job must not reference secrets`);
      }
    }
    job.steps.forEach((step, index) => {
      checkWorkflowStep(run, rel, job, step, index);
      checkActionPin(run, rel, where(rel, job, step, index), step);
      checkExpression(run, rel, where(rel, job, step, index), step);
      if (rel !== PINS_WF && isObject(step.with)) {
        const wfScope = step.with['permission-workflows'] ?? step.with.workflows;
        if (wfScope === 'write') {
          report(
            run,
            REQ_133,
            rel,
            `${where(rel, job, step, index)}: step requests workflows: write; only ${PINS_WF} may request workflows: write (D717a-015); remove workflows: write`,
          );
        }
      }
      if (runsOnPrTarget && rel !== MERGE && (str(step.uses) ?? '').startsWith('actions/checkout@')) {
        const withObj = isObject(step.with) ? step.with : undefined;
        const refVal = str(withObj?.ref);
        if (refVal !== undefined && (PR_HEAD_REF.test(refVal) || PR_PULL_REF.test(refVal))) {
          report(
            run,
            REQ_SEC_161,
            rel,
            `${where(rel, job, step, index)}: pull_request_target must never check out pull request head or refs/pull (${refVal}); pin actions/checkout to ref: main or switch the workflow to a read-only pull_request trigger with no secrets`,
          );
        }
        const repoVal = str(withObj?.repository);
        if (repoVal !== undefined && PR_HEAD_REF.test(repoVal)) {
          report(
            run,
            REQ_SEC_161,
            rel,
            `${where(rel, job, step, index)}: pull_request_target must never check out pull request head repository (${repoVal}); remove the pull-request-head repository override and check out the base repository at ref: main`,
          );
        }
      }
    });
    if (isNodeJob(job)) {
      hasNodeJob = true;
      checkNodeJob(run, rel, job);
    }
  }
  return hasNodeJob;
}

function checkAction(run: Run, action: Parsed): void {
  stepsOf(action.value.runs).forEach((step, index) => {
    const at = `${action.rel}: ${stepLabel(step, index)}`;
    checkActionPin(run, action.rel, at, step);
    checkExpression(run, action.rel, at, step);
  });
}

/** REQ-BLD-010 and 009: the setup action exists, is composite, and its run scripts name what the setup reads and checks. */
function checkSetupAction(run: Run, actions: Parsed[], files: string[]): void {
  if (!files.includes(SETUP_ACTION)) {
    report(run, REQ_010, SETUP_ACTION, `${SETUP_ACTION} is missing; every Node job sets up Node through it`);
    return;
  }
  const action = actions.find((a) => a.rel === SETUP_ACTION);
  if (action === undefined) return;
  const runs = action.value.runs;
  const using = isObject(runs) ? runs.using : undefined;
  if (using !== 'composite') {
    report(run, REQ_010, SETUP_ACTION, `${SETUP_ACTION}: runs.using is ${String(using)}, not composite`);
  }
  const text = stepsOf(runs)
    .map((s) => str(s.run) ?? '')
    .join('\n');
  for (const [wanted, req] of ACTION_TEXTS) {
    if (!text.includes(wanted)) report(run, req, SETUP_ACTION, `${SETUP_ACTION}: its run scripts do not name ${wanted}`);
  }
}

/** The platform keys of the archives the pins file holds for `release`. */
function pinnedArchives(pins: Json | undefined, release: string | undefined): Set<string> {
  const node = pins?.node;
  const releases = isObject(node) ? node.releases : undefined;
  if (release === undefined || !isObject(releases) || !Object.hasOwn(releases, release)) return new Set();
  const entry = releases[release];
  const archives = isObject(entry) ? entry.archives : undefined;
  return new Set(isObject(archives) ? Object.keys(archives) : []);
}

/** REQ-BLD-050: pr.yml runs only on versioned Linux runners; platforms.yml never triggers on pull_request. */
function checkWorkflowEventsAndRunners(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  if (rel === PLATFORMS && workflowTriggers(workflow.value).includes('pull_request')) {
    report(run, REQ_050, rel, `${rel}: platforms.yml must not trigger on pull_request (D1062-009); remove pull_request from on:`);
  }
  if (rel === PR) {
    for (const job of jobsOf(workflow.value)) {
      const runners = runnersOf(job);
      if (runners.length === 0) {
        report(
          run,
          REQ_050,
          rel,
          `${where(rel, job)}: runs-on ${runsOnText(job)} names no runner; pr.yml job must declare a versioned Linux runner (e.g. ubuntu-26.04)`,
        );
      }
      for (const label of runners) {
        if (!LINUX_RUNNER.test(label)) {
          report(run, REQ_050, rel, `${where(rel, job)}: runner ${label} is not a versioned Linux runner; use ubuntu-26.04 or ubuntu-24.04`);
        }
      }
    }
  }
}

/** REQ-BLD-051: ci-ok and pr-ok run under if: always() and need every other job of their workflow. */
function checkOkGate(run: Run, workflow: Parsed, okJobId: string): void {
  const rel = workflow.rel;
  const jobs = jobsOf(workflow.value);
  const okJob = jobs.find((j) => j.id === okJobId);
  if (okJob === undefined) {
    report(run, REQ_051, rel, `${rel}: missing aggregating gate job ${okJobId}; add ${okJobId} with if: always() and needs for every other job`);
    return;
  }
  if (normalizeExpr(str(okJob.value.if)) !== 'always()') {
    report(run, REQ_051, rel, `${where(rel, okJob)}: if must be always(); set if: always() so failed or skipped jobs are evaluated`);
  }
  const needs = needsList(okJob.value.needs);
  for (const other of jobs) {
    if (other.id === okJobId) continue;
    if (!needs.includes(other.id)) {
      report(run, REQ_051, rel, `${where(rel, okJob)}: needs lacks job ${other.id}; add ${other.id} to ${okJobId}.needs`);
    }
  }
}

/** REQ-BLD-133 for `.github/workflows/pins.yml` (D717a-015). */
function checkPinsWorkflow(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const fail = (msg: string) => report(run, REQ_133, rel, msg);
  const triggers = workflowTriggers(workflow.value);
  for (const key of triggers)
    if (key !== 'schedule' && key !== 'workflow_dispatch') fail(`${rel}: unexpected trigger ${key} under on:; remove ${key} from on:`);
  if (!triggers.includes('schedule')) fail(`${rel}: on: lacks daily schedule; add schedule cron under on:`);
  if (!triggers.includes('workflow_dispatch')) fail(`${rel}: on: lacks workflow_dispatch; add workflow_dispatch under on:`);
  if (!exactPerms(workflow.value.permissions, {})) fail(`${rel}: top-level permissions must be {}; set permissions: {}`);
  const conc = isObject(workflow.value.concurrency) ? workflow.value.concurrency : undefined;
  if (typeof conc?.group !== 'string' || conc.group.trim() === '' || conc['cancel-in-progress'] !== false)
    fail(`${rel}: concurrency must set group and cancel-in-progress: false; update concurrency block`);
  const jobs = jobsOf(workflow.value);
  for (const job of jobs) if (job.id !== 'pin-bump') fail(`${where(rel, job)}: unexpected job ${job.id}; remove job ${job.id} from pins.yml`);
  const pinJob = jobs.find((j) => j.id === 'pin-bump');
  if (pinJob === undefined) return void fail(`${rel}: missing pin-bump job; add pin-bump job running npm run ci:pin-bump`);
  const at = where(rel, pinJob);
  const ifExpr = normalizeExpr(str(pinJob.value.if));
  if (!ifExpr.includes("github.ref == 'refs/heads/main'") || !ifExpr.includes("github.repository == 'nobul-tech/viewsesh'"))
    fail(`${at}: if must gate to main on nobul-tech/viewsesh; set job-level if condition`);
  if (!exactPerms(pinJob.value.permissions, { contents: 'read' })) fail(`${at}: permissions must be contents: read; set permissions: { contents: read }`);
  const checkouts = pinJob.steps.filter((s) => (str(s.uses) ?? '').startsWith('actions/checkout@'));
  if (checkouts.length === 0) fail(`${at}: missing actions/checkout step; add actions/checkout with ref: main and persist-credentials: false`);
  for (const step of checkouts) {
    const w = isObject(step.with) ? step.with : undefined;
    if (w?.ref !== 'main') fail(`${at}: actions/checkout must pin ref: main; set with.ref: main`);
    if (w?.['persist-credentials'] !== false) fail(`${at}: actions/checkout must set persist-credentials: false; set with.persist-credentials: false`);
  }
  if (!hasRunLine(pinJob, 'npm run ci:pin-bump')) fail(`${at}: missing npm run ci:pin-bump step; add a step running npm run ci:pin-bump`);
}

/** RFC-0014 REQ-HRN-150 and REQ-HRN-242 for `.github/workflows/harness-eval.yml`. */
function checkHarnessEvalWorkflow(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const jobs = jobsOf(workflow.value);
  const evalJob = jobs.find((j) => j.id === 'harness-eval');
  if (evalJob !== undefined) {
    const evalIf = normalizeExpr(str(evalJob.value.if));
    if (!/vars\.HARNESS_EVAL_CI_ENABLED\s*!=\s*'false'/.test(evalIf)) {
      report(
        run,
        REQ_HRN_150,
        rel,
        `${where(rel, evalJob)}: if lacks HARNESS_EVAL_CI_ENABLED Plan B gate; add vars.HARNESS_EVAL_CI_ENABLED != 'false' (D717a-017)`,
      );
    }
  }
  const statusJob = jobs.find((j) => j.id === 'harness-status');
  if (statusJob === undefined) {
    report(
      run,
      REQ_HRN_242,
      rel,
      `${rel}: missing harness-status job; add harness-status with contents: read and issues: write running npm run harness:status -- --issues`,
    );
    return;
  }
  const at = where(rel, statusJob);
  if (!needsList(statusJob.value.needs).includes('harness-eval')) {
    report(run, REQ_HRN_242, rel, `${at}: needs lacks harness-eval; add needs: [harness-eval]`);
  }
  const statusIf = normalizeExpr(str(statusJob.value.if));
  for (const part of REPORT_IF) {
    if (!statusIf.includes(part)) report(run, REQ_HRN_242, rel, `${at}: if lacks ${part}; gate harness-status to !cancelled() on main of nobul-tech/viewsesh`);
  }
  if (statusIf.includes('HARNESS_EVAL_CI_ENABLED')) {
    report(run, REQ_HRN_150, rel, `${at}: if must not gate on HARNESS_EVAL_CI_ENABLED; keep harness-status active under Plan B (D717a-017)`);
  }
  if (!exactPerms(statusJob.value.permissions, { contents: 'read', issues: 'write' })) {
    report(run, REQ_HRN_242, rel, `${at}: permissions must be exactly contents: read and issues: write (no id-token)`);
  }
  if (!hasRunLine(statusJob, 'npm run harness:status -- --issues')) {
    report(run, REQ_HRN_242, rel, `${at}: missing npm run harness:status -- --issues step; add it with GH_TOKEN via env:`);
  }
  if (statusJob.steps.some((s) => HARNESS_EXEC_RE.test(str(s.run) ?? ''))) {
    report(run, REQ_HRN_242, rel, `${at}: harness-status must run no harness; remove harness execution steps`);
  }
}

/** RFC-0014 REQ-HRN-208 for `.github/workflows/release.yml` `harness-review` job. */
function checkReleaseWorkflow(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const jobs = jobsOf(workflow.value);
  const reviewJob = jobs.find((j) => j.id === 'harness-review');
  if (reviewJob === undefined) {
    report(
      run,
      REQ_HRN_208,
      rel,
      `${rel}: missing harness-review job; add non-blocking harness-review running npm run harness:status -- --release "$RELEASE_TAG"`,
    );
    return;
  }
  const at = where(rel, reviewJob);
  if (!exactPerms(reviewJob.value.permissions, { contents: 'read', issues: 'write' })) {
    report(run, REQ_HRN_208, rel, `${at}: permissions must be exactly contents: read and issues: write`);
  }
  const runsReleaseStatus = reviewJob.steps.some((s) => (str(s.run) ?? '').includes('npm run harness:status -- --release '));
  if (!runsReleaseStatus) {
    report(run, REQ_HRN_208, rel, `${at}: missing npm run harness:status -- --release step; invoke harness:status -- --release "$RELEASE_TAG"`);
  }
  if (reviewJob.steps.some((s) => HARNESS_EXEC_RE.test(str(s.run) ?? ''))) {
    report(run, REQ_HRN_208, rel, `${at}: harness-review must run no harness; remove harness execution steps`);
  }
  for (const other of jobs) {
    if (other.id === 'harness-review') continue;
    if (needsList(other.value.needs).includes('harness-review')) {
      report(
        run,
        REQ_HRN_208,
        rel,
        `${where(rel, other)}: needs must not include harness-review; remove harness-review from needs so issue writes never block releases`,
      );
    }
  }
}

/** REQ-BLD-050 for `.github/workflows/gates.yml`: weekly (Monday 06:17 UTC) and manual events only; each job runs only for main of nobul-tech/viewsesh, on a versioned Linux runner. */
function checkGatesEvents(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const triggers = workflowTriggers(workflow.value);
  for (const key of triggers) {
    if (key !== 'schedule' && key !== 'workflow_dispatch') {
      report(run, REQ_050, rel, `${rel}: unexpected trigger ${key} under on:; gates.yml runs on schedule and workflow_dispatch only, so remove ${key}`);
    }
  }
  const onVal = workflow.value.on;
  const schedule = isObject(onVal) && Array.isArray(onVal.schedule) ? onVal.schedule.filter(isObject) : [];
  if (schedule.length === 0) {
    report(run, REQ_050, rel, `${rel}: on: lacks a schedule; add schedule: with cron: '${GATES_CRON}' (Mondays 06:17 UTC)`);
  }
  for (const entry of schedule) {
    if (entry.cron !== GATES_CRON) {
      report(run, REQ_050, rel, `${rel}: schedule cron '${String(entry.cron)}' is not '${GATES_CRON}'; set cron: '${GATES_CRON}' (Mondays 06:17 UTC)`);
    }
  }
  if (!triggers.includes('workflow_dispatch')) {
    report(run, REQ_050, rel, `${rel}: on: lacks workflow_dispatch; add workflow_dispatch under on:`);
  }
  for (const job of jobsOf(workflow.value)) {
    const at = where(rel, job);
    const condition = normalizeExpr(str(job.value.if));
    const mainOnly =
      condition.includes("github.ref == 'refs/heads/main'") && condition.includes("github.repository == 'nobul-tech/viewsesh'") && !condition.includes('||');
    if (!mainOnly) report(run, REQ_050, rel, `${at}: if must run the job only for main of nobul-tech/viewsesh; set if: ${GATES_IF}`);
    const runners = runnersOf(job);
    if (runners.length === 0) report(run, REQ_050, rel, `${at}: runs-on ${runsOnText(job)} names no runner; use ubuntu-24.04 or ubuntu-26.04`);
    for (const label of runners) {
      if (!LINUX_RUNNER.test(label)) report(run, REQ_050, rel, `${at}: runner ${label} is not a versioned Linux runner; use ubuntu-24.04 or ubuntu-26.04`);
    }
  }
}

/** RFC-0005 REQ-HRN-081 for `.github/workflows/gates.yml`: its one job, gate-review, as RFC-0008 "CI workflows" gives it (D65ce-029). */
function checkGatesJob(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const jobs = jobsOf(workflow.value);
  for (const job of jobs) {
    if (job.id !== GATE_JOB) {
      report(run, REQ_HRN_081, rel, `${where(rel, job)}: unexpected job ${job.id}; gates.yml holds one job, ${GATE_JOB}, so remove ${job.id}`);
    }
  }
  const gate = jobs.find((j) => j.id === GATE_JOB);
  if (gate === undefined) {
    report(run, REQ_HRN_081, rel, `${rel}: missing ${GATE_JOB} job; add ${GATE_JOB} running ${GATES_COMMAND}`);
    return;
  }
  const at = where(rel, gate);
  if (!exactPerms(gate.value.permissions, { contents: 'read', actions: 'read', issues: 'write' })) {
    report(run, REQ_HRN_081, rel, `${at}: permissions must be exactly contents: read, actions: read and issues: write`);
  }
  const checkouts = gate.steps.filter((s) => (str(s.uses) ?? '').startsWith('actions/checkout@'));
  if (checkouts.length === 0) {
    report(run, REQ_HRN_081, rel, `${at}: missing actions/checkout step; add one with fetch-depth: 0 and persist-credentials: false`);
  }
  for (const step of checkouts) {
    const w = isObject(step.with) ? step.with : undefined;
    if (w?.['fetch-depth'] !== 0) {
      report(run, REQ_HRN_081, rel, `${at}: actions/checkout must set fetch-depth: 0, the full history the feature-prs trigger counts`);
    }
    if (w?.['persist-credentials'] !== false) {
      report(run, REQ_HRN_081, rel, `${at}: actions/checkout must set persist-credentials: false`);
    }
  }
  const reviewSteps = gate.steps.filter((s) =>
    (str(s.run) ?? '')
      .split('\n')
      .map((l) => l.trim().replace(TRAILING_COMMENT, ''))
      .includes(GATES_COMMAND),
  );
  if (reviewSteps.length === 0) {
    report(run, REQ_HRN_081, rel, `${at}: missing ${GATES_COMMAND} step; add it with GH_TOKEN in its env:`);
  }
  for (const step of reviewSteps) {
    if (!isObject(step.env) || !Object.hasOwn(step.env, 'GH_TOKEN')) {
      report(
        run,
        REQ_HRN_081,
        rel,
        `${at}: the ${GATES_COMMAND} step lacks GH_TOKEN in its env; set GH_TOKEN to the workflow token (github.token) under the step's env:`,
      );
    }
  }
  if (gate.steps.some((s) => HARNESS_EXEC_RE.test(str(s.run) ?? ''))) {
    report(run, REQ_HRN_081, rel, `${at}: ${GATE_JOB} must run no harness; remove harness execution steps`);
  }
}

function isWeeklyOffHourCron(cron: unknown): boolean {
  if (typeof cron !== 'string') return false;
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return false;
  const [min, hour, dom, mon, dow] = parts;
  if (!/^\d{1,2}$/.test(min) || !/^\d{1,2}$/.test(hour)) return false;
  const minNum = Number.parseInt(min, 10);
  const hourNum = Number.parseInt(hour, 10);
  if (minNum < 1 || minNum > 59 || hourNum < 0 || hourNum > 23) return false;
  if (dom !== '*' || mon !== '*') return false;
  return /^(?:[0-7]|sun|mon|tue|wed|thu|fri|sat)$/i.test(dow);
}

/** RFC-0041 REQ-ISS-012 for `.github/workflows/issues.yml`. */
function checkIssuesWorkflow(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const onVal = workflow.value.on;
  for (const key of workflowTriggers(workflow.value)) {
    if (key !== 'issues') {
      report(run, REQ_ISS_012, rel, `${rel}: unexpected trigger ${key} under on:; issues.yml triggers on issues only`);
    }
  }
  const issuesCfg = isObject(onVal) && isObject(onVal.issues) ? onVal.issues : undefined;
  const rawTypes = Array.isArray(issuesCfg?.types) ? issuesCfg.types : undefined;
  const types: string[] = [];
  if (issuesCfg === undefined) {
    report(run, REQ_ISS_012, rel, `${rel}: on.issues must define types: [${ISSUES_EVENT_TYPES.join(', ')}]`);
  } else {
    if (rawTypes !== undefined) {
      let nonStringCount = 0;
      for (const entry of rawTypes) {
        if (typeof entry === 'string') {
          types.push(entry);
        } else {
          nonStringCount += 1;
        }
      }
      if (nonStringCount > 0) {
        report(
          run,
          REQ_ISS_012,
          rel,
          `${rel}: on.issues.types contains ${nonStringCount} non-string ${nonStringCount === 1 ? 'entry' : 'entries'}; remove non-string entries and keep [${ISSUES_EVENT_TYPES.join(', ')}] only`,
        );
      }
    }
    for (const reqType of ISSUES_EVENT_TYPES) {
      if (!types.includes(reqType)) {
        report(run, REQ_ISS_012, rel, `${rel}: on.issues.types lacks ${reqType}; include [${ISSUES_EVENT_TYPES.join(', ')}]`);
      }
    }
    for (const t of types) {
      if (!ISSUES_EVENT_TYPES.includes(t)) {
        report(run, REQ_ISS_012, rel, `${rel}: unexpected on.issues.types entry ${t}; keep [${ISSUES_EVENT_TYPES.join(', ')}] only`);
      }
    }
  }
  if (!exactPerms(workflow.value.permissions, {})) {
    report(run, REQ_ISS_012, rel, `${rel}: top-level permissions must be empty ({}); set permissions: {}`);
  }
  const conc = isObject(workflow.value.concurrency) ? workflow.value.concurrency : undefined;
  // biome-ignore lint/suspicious/noTemplateCurlyInString: literal GitHub Actions concurrency group expression (REQ-ISS-012).
  const wantGroup = 'issues-${{ github.event.issue.number }}';
  if (conc?.group !== wantGroup || conc['cancel-in-progress'] !== false) {
    report(run, REQ_ISS_012, rel, `${rel}: concurrency must group by ${wantGroup} with cancel-in-progress: false`);
  }
  if (workflow.value.env !== undefined && hasSecretReference(workflow.value.env)) {
    report(run, REQ_ISS_012, rel, `${rel}: issues.yml must not reference secrets in top-level env`);
  }

  const jobs = jobsOf(workflow.value);
  for (const job of jobs) {
    const at = where(rel, job);
    if (!ISSUES_JOBS.has(job.id)) {
      report(run, REQ_ISS_012, rel, `${at}: unexpected job ${job.id}; issues.yml defines issue-lint and issue-comment only`);
    }
    if (hasSecretReference(job.value)) {
      report(run, REQ_ISS_012, rel, `${at}: job must not reference secrets; remove all secret references from issues.yml`);
      report(run, REQ_SEC_160, rel, `${at}: untrusted-trigger issues job must run with no secrets`);
    }
    const runners = runnersOf(job);
    if (runners.length === 0) {
      report(run, REQ_ISS_012, rel, `${at}: runs-on ${runsOnText(job)} names no runner label; use ubuntu-24.04 or ubuntu-26.04`);
    }
    for (const label of runners) {
      if (!LINUX_RUNNER.test(label)) {
        report(run, REQ_ISS_012, rel, `${at}: runner ${label} is not a versioned Linux runner; use ubuntu-24.04 or ubuntu-26.04`);
      }
    }
    const checkouts = job.steps.filter((s) => (str(s.uses) ?? '').startsWith('actions/checkout@'));
    if (checkouts.length === 0) {
      report(run, REQ_ISS_012, rel, `${at}: missing actions/checkout step pinned to ref: main with persist-credentials: false`);
    }
    for (const step of checkouts) {
      const w = isObject(step.with) ? step.with : undefined;
      if (w?.ref !== 'main') {
        report(run, REQ_SEC_161, rel, `${at}: actions/checkout must pin ref: main`);
      }
      const repoVal = str(w?.repository);
      if (repoVal !== undefined && PR_HEAD_REF.test(repoVal)) {
        report(run, REQ_SEC_161, rel, `${at}: actions/checkout must not override repository to PR head (${repoVal})`);
      }
      if (w?.['persist-credentials'] !== false) {
        report(run, REQ_ISS_012, rel, `${at}: actions/checkout must set persist-credentials: false`);
      }
    }
    job.steps.forEach((step, index) => {
      const uses = str(step.uses);
      if (uses !== undefined && uses !== SETUP_USES && !uses.startsWith('actions/checkout@')) {
        report(
          run,
          REQ_ISS_012,
          rel,
          `${where(rel, job, step, index)}: uses unapproved Action ${uses}; issues.yml allows only actions/checkout and ${SETUP_USES}`,
        );
      }
    });
  }

  const lintJob = jobs.find((j) => j.id === 'issue-lint');
  if (lintJob === undefined) {
    report(run, REQ_ISS_012, rel, `${rel}: missing issue-lint job; add issue-lint running npm run ci:issue-lint`);
  } else {
    const at = where(rel, lintJob);
    if (!exactPerms(lintJob.value.permissions, { contents: 'read' })) {
      report(run, REQ_ISS_012, rel, `${at}: permissions must be exactly contents: read`);
    }
    const outputs = isObject(lintJob.value.outputs) ? lintJob.value.outputs : undefined;
    const outJson = str(outputs?.result_json) ?? '';
    const outShould = str(outputs?.should_comment) ?? '';
    if (!outJson.includes('.outputs.result_json') || !outShould.includes('.outputs.should_comment')) {
      report(run, REQ_ISS_012, rel, `${at}: outputs must expose result_json and should_comment from the lint step`);
    }
    const lintStep = lintJob.steps.find((s) =>
      (str(s.run) ?? '')
        .split('\n')
        .map((l) => l.trim().replace(TRAILING_COMMENT, ''))
        .includes('npm run ci:issue-lint'),
    );
    if (lintStep === undefined) {
      report(run, REQ_ISS_012, rel, `${at}: missing npm run ci:issue-lint step`);
    } else {
      const stepIf = normalizeExpr(str(lintStep.if));
      if (!stepIf.includes('!cancelled()') || stepIf.includes('||')) {
        report(run, REQ_ISS_012, rel, `${at}: lint step must set if: \${{ !cancelled() }} so GITHUB_OUTPUT handoff runs cleanly`);
      }
    }
  }

  const commentJob = jobs.find((j) => j.id === 'issue-comment');
  if (commentJob === undefined) {
    report(run, REQ_ISS_012, rel, `${rel}: missing issue-comment job; add issue-comment running npm run ci:issue-comment`);
  } else {
    const at = where(rel, commentJob);
    if (!needsList(commentJob.value.needs).includes('issue-lint')) {
      report(run, REQ_ISS_012, rel, `${at}: needs must include issue-lint`);
    }
    if (!exactPerms(commentJob.value.permissions, { contents: 'read', issues: 'write' })) {
      report(run, REQ_ISS_012, rel, `${at}: permissions must be exactly contents: read and issues: write`);
    }
    const commentIf = normalizeExpr(str(commentJob.value.if));
    if (!commentIf.includes('!cancelled()')) {
      report(run, REQ_ISS_012, rel, `${at}: if lacks !cancelled(); keep !cancelled() so failed lint jobs still post static comments`);
    }
    if (!/needs\.issue-lint\.outputs\.should_comment\s*==\s*'true'/.test(commentIf)) {
      report(run, REQ_ISS_012, rel, `${at}: if lacks needs.issue-lint.outputs.should_comment == 'true'`);
    }
    if (!/vars\.ISSUES_LINT_ENABLED\s*!=\s*'false'/.test(commentIf)) {
      report(run, REQ_ISS_012, rel, `${at}: if lacks vars.ISSUES_LINT_ENABLED != 'false' rollback toggle`);
    }
    if (commentIf.includes('||')) {
      report(run, REQ_ISS_012, rel, `${at}: if must join conditions with && rather than ||`);
    }
    if (!hasRunLine(commentJob, 'npm run ci:fetch-tool -- gh')) {
      report(run, REQ_ISS_012, rel, `${at}: must fetch pinned gh via npm run ci:fetch-tool -- gh`);
    }
    const commentStep = commentJob.steps.find((s) =>
      (str(s.run) ?? '')
        .split('\n')
        .map((l) => l.trim().replace(TRAILING_COMMENT, ''))
        .includes('npm run ci:issue-comment'),
    );
    if (commentStep === undefined) {
      report(run, REQ_ISS_012, rel, `${at}: missing npm run ci:issue-comment step`);
    } else {
      const envObj = isObject(commentStep.env) ? commentStep.env : undefined;
      const resultEnv = str(envObj?.RESULT_JSON) ?? '';
      if (!resultEnv.includes('needs.issue-lint.outputs.result_json')) {
        report(run, REQ_ISS_012, rel, `${at}: comment step env must pass RESULT_JSON from needs.issue-lint.outputs.result_json`);
      }
      if (envObj === undefined || !Object.hasOwn(envObj, 'GH_TOKEN')) {
        report(run, REQ_ISS_012, rel, `${at}: comment step env must set GH_TOKEN from github.token`);
      }
    }
  }
}

/** RFC-0041 REQ-ISS-014 for `.github/workflows/issue-maintenance.yml`. */
function checkIssueMaintenanceWorkflow(run: Run, workflow: Parsed): void {
  const rel = workflow.rel;
  const triggers = workflowTriggers(workflow.value);
  for (const key of triggers) {
    if (key !== 'schedule' && key !== 'workflow_dispatch') {
      report(run, REQ_ISS_014, rel, `${rel}: unexpected trigger ${key} under on:; issue-maintenance.yml runs on schedule and workflow_dispatch only`);
    }
  }
  const onVal = workflow.value.on;
  const rawSchedule = isObject(onVal) && Array.isArray(onVal.schedule) ? onVal.schedule : undefined;
  const schedule: Json[] = [];
  if (rawSchedule !== undefined) {
    let nonObjectCount = 0;
    for (const entry of rawSchedule) {
      if (isObject(entry)) {
        schedule.push(entry);
      } else {
        nonObjectCount += 1;
      }
    }
    if (nonObjectCount > 0) {
      report(
        run,
        REQ_ISS_014,
        rel,
        `${rel}: on.schedule contains ${nonObjectCount} non-object ${nonObjectCount === 1 ? 'entry' : 'entries'}; remove non-object entries and use cron objects (e.g. { cron: '23 7 * * 1' })`,
      );
    }
  }
  if (schedule.length === 0) {
    report(run, REQ_ISS_014, rel, `${rel}: on: lacks weekly schedule; add an off-the-hour weekly schedule cron`);
  }
  for (const entry of schedule) {
    if (!isWeeklyOffHourCron(entry.cron)) {
      report(run, REQ_ISS_014, rel, `${rel}: schedule cron '${String(entry.cron)}' must be weekly and off the hour (e.g. '23 7 * * 1')`);
    }
  }
  if (!triggers.includes('workflow_dispatch')) {
    report(run, REQ_ISS_014, rel, `${rel}: on: lacks workflow_dispatch; add workflow_dispatch under on:`);
  }
  if (!exactPerms(workflow.value.permissions, {})) {
    report(run, REQ_ISS_014, rel, `${rel}: top-level permissions must be empty ({}); set permissions: {}`);
  }
  const conc = isObject(workflow.value.concurrency) ? workflow.value.concurrency : undefined;
  // biome-ignore lint/suspicious/noTemplateCurlyInString: literal GitHub Actions concurrency group expression (REQ-ISS-014).
  const wantGroup = 'issue-maintenance-${{ github.ref }}';
  if (conc?.group !== wantGroup || conc['cancel-in-progress'] !== false) {
    report(run, REQ_ISS_014, rel, `${rel}: concurrency must group by ${wantGroup} with cancel-in-progress: false`);
  }
  if (workflow.value.env !== undefined && hasSecretReference(workflow.value.env)) {
    report(run, REQ_ISS_014, rel, `${rel}: issue-maintenance.yml must not reference secrets in top-level env`);
  }

  const jobs = jobsOf(workflow.value);
  for (const job of jobs) {
    if (job.id !== ISSUE_MAINT_JOB) {
      report(run, REQ_ISS_014, rel, `${where(rel, job)}: unexpected job ${job.id}; issue-maintenance.yml defines one job, ${ISSUE_MAINT_JOB}`);
    }
  }
  const maintJob = jobs.find((j) => j.id === ISSUE_MAINT_JOB);
  if (maintJob === undefined) {
    report(run, REQ_ISS_014, rel, `${rel}: missing ${ISSUE_MAINT_JOB} job; add ${ISSUE_MAINT_JOB} running ${ISSUE_MAINT_COMMAND}`);
    return;
  }
  const at = where(rel, maintJob);
  const condition = normalizeExpr(str(maintJob.value.if));
  const mainOnly =
    condition.includes("github.ref == 'refs/heads/main'") && condition.includes("github.repository == 'nobul-tech/viewsesh'") && !condition.includes('||');
  if (!mainOnly) {
    report(run, REQ_ISS_014, rel, `${at}: if must gate strictly to main of nobul-tech/viewsesh; set if: ${ISSUE_MAINT_IF}`);
  }
  const runners = runnersOf(maintJob);
  if (runners.length === 0) report(run, REQ_ISS_014, rel, `${at}: runs-on ${runsOnText(maintJob)} names no runner; use ubuntu-24.04 or ubuntu-26.04`);
  for (const label of runners) {
    if (!LINUX_RUNNER.test(label)) {
      report(run, REQ_ISS_014, rel, `${at}: runner ${label} is not a versioned Linux runner; use ubuntu-24.04 or ubuntu-26.04`);
    }
  }
  if (!exactPerms(maintJob.value.permissions, { contents: 'read', issues: 'write' })) {
    report(run, REQ_ISS_014, rel, `${at}: permissions must be exactly contents: read and issues: write`);
  }
  if (hasSecretReference(maintJob.value)) {
    report(run, REQ_ISS_014, rel, `${at}: job must not reference secrets; remove all secret references from issue-maintenance.yml`);
  }
  const checkouts = maintJob.steps.filter((s) => (str(s.uses) ?? '').startsWith('actions/checkout@'));
  if (checkouts.length === 0) {
    report(run, REQ_ISS_014, rel, `${at}: missing actions/checkout step pinned to ref: main with persist-credentials: false`);
  }
  for (const step of checkouts) {
    const w = isObject(step.with) ? step.with : undefined;
    if (w?.ref !== 'main') {
      report(run, REQ_ISS_014, rel, `${at}: actions/checkout must pin ref: main`);
    }
    if (w?.['persist-credentials'] !== false) {
      report(run, REQ_ISS_014, rel, `${at}: actions/checkout must set persist-credentials: false`);
    }
  }
  if (!hasRunLine(maintJob, 'npm run ci:fetch-tool -- gh')) {
    report(run, REQ_ISS_014, rel, `${at}: must fetch pinned gh via npm run ci:fetch-tool -- gh`);
  }
  const auditSteps = maintJob.steps.filter((s) =>
    (str(s.run) ?? '')
      .split('\n')
      .map((l) => l.trim().replace(TRAILING_COMMENT, ''))
      .includes(ISSUE_MAINT_COMMAND),
  );
  if (auditSteps.length === 0) {
    report(run, REQ_ISS_014, rel, `${at}: missing ${ISSUE_MAINT_COMMAND} step; add it with GH_TOKEN in env:`);
  }
  for (const step of auditSteps) {
    if (!isObject(step.env) || !Object.hasOwn(step.env, 'GH_TOKEN')) {
      report(run, REQ_ISS_014, rel, `${at}: ${ISSUE_MAINT_COMMAND} step lacks GH_TOKEN in env:`);
    }
  }
  if (maintJob.steps.some((s) => HARNESS_EXEC_RE.test(str(s.run) ?? ''))) {
    report(run, REQ_ISS_014, rel, `${at}: ${ISSUE_MAINT_JOB} must run no AI harness; remove harness execution steps`);
  }
}

function checkDependabotEcosystem(run: Run, updates: Json[], eco: 'npm' | 'github-actions'): void {
  const fail = (msg: string) => report(run, REQ_272, DEPENDABOT, `${DEPENDABOT}: ${msg}; ${DEPENDABOT_REMEDIATION}`);
  const entry = updates.find((u) => u['package-ecosystem'] === eco);
  if (entry === undefined) return void fail(`missing ${eco} ecosystem entry`);
  const sched = isObject(entry.schedule) ? entry.schedule : undefined;
  const cd = isObject(entry.cooldown) ? entry.cooldown : undefined;
  const ignores = Array.isArray(entry.ignore) ? entry.ignore.filter(isObject) : [];
  if (sched?.interval !== 'daily') fail(`${eco} schedule.interval must be daily`);
  if (cd?.['default-days'] !== 30) fail(`${eco} cooldown.default-days must be 30`);
  if (cd !== undefined && Object.hasOwn(cd, 'exclude') && cd.exclude !== undefined) fail(`${eco} cooldown must not set exclude`);
  const hasMaj = ignores.some(
    (ig) => ig['dependency-name'] === '*' && Array.isArray(ig['update-types']) && ig['update-types'].includes('version-update:semver-major'),
  );
  if (!hasMaj) fail(`${eco} ignore must set dependency-name: "*" with version-update:semver-major`);
  const groups = isObject(entry.groups) ? entry.groups : undefined;
  if (eco === 'npm') {
    for (const name of REQUIRED_NPM_GROUPS) {
      const grp = groups !== undefined && Object.hasOwn(groups, name) ? groups[name] : undefined;
      if (!isObject(grp) || !Array.isArray(grp.patterns) || grp.patterns.length === 0) fail(`npm groups must define ${name} with patterns`);
    }
    return;
  }
  // REQ-BLD-272: each Action ci:pin-bump owns needs an ignore entry holding dependency-name alone (no update-types, no versions key);
  // only these named entries are read for narrowing, so the dependency-name "*" entry keeps its update-types.
  for (const pkg of PIN_BUMP_ACTIONS) {
    const named = ignores.filter((ig) => ig['dependency-name'] === pkg);
    if (named.length === 0) fail(`github-actions ignore must exclude ${pkg} with a dependency-name entry`);
    for (const ig of named) {
      const keys = ['update-types', 'versions'].filter((k) => Object.hasOwn(ig, k));
      if (keys.length > 0) fail(`github-actions ignore entry for ${pkg} is narrowed by ${keys.join(' and ')}; keep dependency-name alone`);
    }
  }
  if (groups === undefined || Object.keys(groups).length === 0) fail('github-actions must define groups');
  for (const [gName, gVal] of Object.entries(groups ?? {})) {
    if (!isObject(gVal)) continue;
    const patterns = Array.isArray(gVal.patterns) ? gVal.patterns : [];
    const excludes = Array.isArray(gVal['exclude-patterns']) ? gVal['exclude-patterns'] : [];
    for (const pkg of PIN_BUMP_ACTIONS)
      if (patterns.includes('*') && !excludes.includes(pkg)) fail(`github-actions group ${gName} exclude-patterns must list ${pkg}`);
  }
}

/** Checks `.github/dependabot.yml` against REQ-BLD-272. */
export function checkDependabot(root: string): CheckResult {
  const run: Run = { root, findings: [], checked: [], scripts: new Set(), release: undefined, archives: new Set() };
  const text = readText(run, DEPENDABOT);
  if (text === undefined) {
    report(run, REQ_272, DEPENDABOT, `${DEPENDABOT} is missing; ${DEPENDABOT_REMEDIATION}`);
    return { findings: run.findings, checked: run.checked };
  }
  const doc = parseDocument(text);
  if (doc.errors.length > 0) {
    const err = `${doc.errors[0].code}: ${doc.errors[0].message.split('\n')[0]}`;
    report(run, REQ_272, DEPENDABOT, `${DEPENDABOT}: YAML error ${err}; fix YAML syntax and ${DEPENDABOT_REMEDIATION}`);
    return { findings: run.findings, checked: run.checked };
  }
  const value: unknown = doc.toJS();
  if (!isObject(value) || value.version !== 2 || !Array.isArray(value.updates)) {
    report(run, REQ_272, DEPENDABOT, `${DEPENDABOT}: expected version: 2 and updates list; ${DEPENDABOT_REMEDIATION}`);
    return { findings: run.findings, checked: run.checked };
  }
  const updates = value.updates.filter(isObject);
  checkDependabotEcosystem(run, updates, 'npm');
  checkDependabotEcosystem(run, updates, 'github-actions');
  return { findings: run.findings, checked: run.checked };
}

/** Checks the workflows and composite actions of the repository at `root`. */
export function checkWorkflows(root: string): CheckResult {
  const run: Run = { root, findings: [], checked: [], scripts: new Set(), release: undefined, archives: new Set() };
  const pkg = readJson(run, PKG);
  const scripts = pkg?.scripts;
  if (isObject(scripts)) run.scripts = new Set(Object.keys(scripts));
  run.release = readText(run, NODE_VERSION)?.trim();
  run.archives = pinnedArchives(readJson(run, PINS), run.release);

  const actionRels = actionFiles(root);
  const actions: Parsed[] = [];
  for (const rel of actionRels) {
    const parsed = readYaml(run, rel);
    if (parsed !== undefined) actions.push(parsed);
  }
  for (const action of actions) checkAction(run, action);

  const workflowRels = workflowFiles(root);
  let hasNodeJob = false;
  for (const rel of workflowRels) {
    const workflow = readYaml(run, rel);
    if (workflow === undefined) continue;
    if (checkWorkflow(run, workflow)) hasNodeJob = true;
    checkWorkflowEventsAndRunners(run, workflow);
    if (rel === CI) checkOkGate(run, workflow, 'ci-ok');
    if (rel === PR) checkOkGate(run, workflow, 'pr-ok');
    if (rel === PLATFORMS) checkPlatforms(run, workflow);
    if (rel === MERGE) checkMergeWorkflow(run, workflow);
    if (rel === PINS_WF) checkPinsWorkflow(run, workflow);
    if (rel === HARNESS_EVAL_WF) checkHarnessEvalWorkflow(run, workflow);
    if (rel === RELEASE_WF) checkReleaseWorkflow(run, workflow);
    if (rel === GATES_WF) {
      checkGatesEvents(run, workflow);
      checkGatesJob(run, workflow);
    }
    if (rel === ISSUES_WF) checkIssuesWorkflow(run, workflow);
    if (rel === ISSUE_MAINT_WF) checkIssueMaintenanceWorkflow(run, workflow);
  }
  if (!workflowRels.includes(PLATFORMS))
    report(
      run,
      REQ_239,
      PLATFORMS,
      `${PLATFORMS} is missing; its ${REPORT_JOB} job opens the failure issue; restore the workflow as RFC-0008 Design, "CI workflows" describes it`,
    );
  if (hasNodeJob) checkSetupAction(run, actions, actionRels);
  return { findings: run.findings, checked: run.checked };
}
