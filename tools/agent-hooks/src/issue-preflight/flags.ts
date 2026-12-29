// Flag grammar parser, validator, and issue-lint argv builder for
// `gh issue create`/`new` (REQ-HOK-601) and `gh issue edit` (REQ-HOK-602)
// (RFC-0042; D2ffd-006, D40ff-008).

import type { ShellToken } from './parse.ts';

export type FlagValidationResult =
  | { kind: 'deny'; ruleId: 'REQ-HOK-601' | 'REQ-HOK-602'; reason: string }
  | { kind: 'allow-metadata' }
  | {
      kind: 'lint-body';
      mode: 'create' | 'edit';
      bodyFileRaw: string;
      lintArgs: string[];
    }
  | {
      kind: 'lint-edit-title';
      targetNumbers: number[];
      baseLintArgs: string[];
    };

const ISSUE_REF_URL_RE = /^https?:\/\/github\.com\/[^/\s]+\/[^/\s]+\/issues\/([1-9]\d*)(?:[/?#].*)?$/i;
const WIN_ENV_VAR_RE = /%[A-Za-z_][A-Za-z0-9_]*%/;

const LONG_VALUE_FLAGS: ReadonlySet<string> = new Set([
  '--repo',
  '--title',
  '--body',
  '--body-file',
  '--label',
  '--add-label',
  '--remove-label',
  '--milestone',
  '--type',
  '--assignee',
  '--add-assignee',
  '--remove-assignee',
  '--project',
  '--add-project',
  '--remove-project',
  '--template',
  '--recover',
  '--attach',
  '--blocked-by',
  '--blocking',
  '--parent',
  '--add-blocked-by',
  '--remove-blocked-by',
  '--add-blocking',
  '--remove-blocking',
  '--add-sub-issue',
  '--remove-sub-issue',
]);

const LONG_BOOL_FLAGS: ReadonlySet<string> = new Set([
  '--help',
  '--web',
  '--editor',
  '--remove-milestone',
  '--remove-type',
  '--remove-parent',
  '--fill',
  '--fill-first',
  '--fill-verbose',
  '--no-maintainer-edit',
]);

const SHORT_VALUE_FLAGS: ReadonlySet<string> = new Set(['R', 't', 'b', 'F', 'l', 'm', 'a', 'p', 'T']);
const SHORT_BOOL_FLAGS: ReadonlySet<string> = new Set(['h', 'w', 'e']);

interface FlagOccurrence {
  canonical: string;
  rawFlag: string;
  value?: string;
  hasVar?: boolean;
  boolValue?: boolean;
  missingValue?: boolean;
  invalidBool?: boolean;
  invalidClusterChar?: boolean;
}

function hasShellVariableRef(occ: FlagOccurrence): boolean {
  return occ.hasVar === true || WIN_ENV_VAR_RE.test(occ.value ?? '');
}

function canonicalizeShort(ch: string): string {
  switch (ch) {
    case 'R':
      return '--repo';
    case 't':
      return '--title';
    case 'b':
      return '--body';
    case 'F':
      return '--body-file';
    case 'l':
      return '--label';
    case 'm':
      return '--milestone';
    case 'a':
      return '--assignee';
    case 'p':
      return '--project';
    case 'T':
      return '--template';
    case 'h':
      return '--help';
    case 'w':
      return '--web';
    case 'e':
      return '--editor';
    default:
      return `-${ch}`;
  }
}

interface ParsedFlags {
  occurrences: FlagOccurrence[];
  positionals: string[];
}

function parseSubcommandFlags(tokens: readonly ShellToken[]): ParsedFlags {
  const occurrences: FlagOccurrence[] = [];
  const positionals: string[] = [];
  let afterDoubleDash = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    const v = t.value;

    if (afterDoubleDash) {
      positionals.push(v);
      continue;
    }

    if (v === '--') {
      afterDoubleDash = true;
      continue;
    }

    if (v.startsWith('--') && v.length > 2) {
      const eq = v.indexOf('=');
      const name = eq === -1 ? v : v.slice(0, eq);
      const hasEq = eq !== -1;
      const inlineVal = hasEq ? v.slice(eq + 1) : undefined;

      if (LONG_BOOL_FLAGS.has(name)) {
        if (!hasEq) {
          occurrences.push({ canonical: name, rawFlag: name, boolValue: true });
        } else if (inlineVal?.toLowerCase() === 'true') {
          occurrences.push({ canonical: name, rawFlag: name, boolValue: true });
        } else if (inlineVal?.toLowerCase() === 'false') {
          occurrences.push({ canonical: name, rawFlag: name, boolValue: false });
        } else {
          occurrences.push({ canonical: name, rawFlag: name, invalidBool: true });
        }
        continue;
      }

      if (LONG_VALUE_FLAGS.has(name)) {
        if (hasEq) {
          occurrences.push({ canonical: name, rawFlag: name, value: inlineVal ?? '', hasVar: t.hasVar });
        } else if (i + 1 < tokens.length) {
          i += 1;
          occurrences.push({ canonical: name, rawFlag: name, value: tokens[i].value, hasVar: tokens[i].hasVar });
        } else {
          occurrences.push({ canonical: name, rawFlag: name, missingValue: true });
        }
        continue;
      }

      // Unknown long flag: record neutrally.
      occurrences.push({ canonical: name, rawFlag: name, value: inlineVal });
      continue;
    }

    if (v.startsWith('-') && v.length >= 2) {
      const ch = v[1];
      const canonical = canonicalizeShort(ch);

      if (SHORT_VALUE_FLAGS.has(ch)) {
        if (v.length > 2) {
          occurrences.push({ canonical, rawFlag: `-${ch}`, value: v.slice(2), hasVar: t.hasVar });
        } else if (t.hadQuotes) {
          // e.g. -t"" produced token "-t" with hadQuotes=true (attached empty string).
          occurrences.push({ canonical, rawFlag: `-${ch}`, value: '', hasVar: t.hasVar });
        } else if (i + 1 < tokens.length) {
          i += 1;
          occurrences.push({ canonical, rawFlag: `-${ch}`, value: tokens[i].value, hasVar: tokens[i].hasVar });
        } else {
          occurrences.push({ canonical, rawFlag: `-${ch}`, missingValue: true });
        }
        continue;
      }

      if (SHORT_BOOL_FLAGS.has(ch)) {
        const rest = v.slice(2);
        if (rest === '' || rest.toLowerCase() === '=true') {
          occurrences.push({ canonical, rawFlag: `-${ch}`, boolValue: true });
        } else if (rest.toLowerCase() === '=false') {
          occurrences.push({ canonical, rawFlag: `-${ch}`, boolValue: false });
        } else if (rest.startsWith('=')) {
          occurrences.push({ canonical, rawFlag: `-${ch}`, invalidBool: true });
        } else {
          // Bundled short flag cluster (e.g. -we, -hb"inline", -hF-, -hTbug.yml, -hx).
          for (let k = 1; k < v.length; k += 1) {
            const bCh = v[k];
            if (SHORT_BOOL_FLAGS.has(bCh)) {
              if (k + 1 < v.length && v[k + 1] === '=') {
                const eqRest = v.slice(k + 1).toLowerCase();
                if (eqRest === '=true') {
                  occurrences.push({ canonical: canonicalizeShort(bCh), rawFlag: `-${bCh}`, boolValue: true });
                } else if (eqRest === '=false') {
                  occurrences.push({ canonical: canonicalizeShort(bCh), rawFlag: `-${bCh}`, boolValue: false });
                } else {
                  occurrences.push({ canonical: canonicalizeShort(bCh), rawFlag: `-${bCh}`, invalidBool: true });
                }
                break;
              }
              occurrences.push({ canonical: canonicalizeShort(bCh), rawFlag: `-${bCh}`, boolValue: true });
            } else if (SHORT_VALUE_FLAGS.has(bCh)) {
              const bCanonical = canonicalizeShort(bCh);
              if (k + 1 < v.length) {
                occurrences.push({ canonical: bCanonical, rawFlag: `-${bCh}`, value: v.slice(k + 1), hasVar: t.hasVar });
              } else if (t.hadQuotes) {
                occurrences.push({ canonical: bCanonical, rawFlag: `-${bCh}`, value: '', hasVar: t.hasVar });
              } else if (i + 1 < tokens.length) {
                i += 1;
                occurrences.push({ canonical: bCanonical, rawFlag: `-${bCh}`, value: tokens[i].value, hasVar: tokens[i].hasVar });
              } else {
                occurrences.push({ canonical: bCanonical, rawFlag: `-${bCh}`, missingValue: true });
              }
              break;
            } else {
              const safeFlag = /^[A-Za-z0-9?]$/.test(bCh) ? `-${bCh}` : '<unknown>';
              occurrences.push({ canonical: safeFlag, rawFlag: safeFlag, invalidClusterChar: true });
            }
          }
        }
        continue;
      }

      occurrences.push({ canonical, rawFlag: v });
      continue;
    }

    positionals.push(v);
  }

  return { occurrences, positionals };
}

function parseSingleIssueRef(raw: string): number | null {
  const trimmed = raw.trim();
  if (/^[1-9]\d*$/.test(trimmed)) return Number(trimmed);
  const hash = /^#([1-9]\d*)$/.exec(trimmed);
  if (hash !== null) return Number(hash[1]);
  const url = ISSUE_REF_URL_RE.exec(trimmed);
  if (url !== null) return Number(url[1]);
  return null;
}

function parseIssueRefList(rawValues: readonly string[]): { nums: number[]; invalid: string[] } {
  const nums: number[] = [];
  const invalid: string[] = [];
  for (const raw of rawValues) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (trimmed === '') {
        invalid.push('(empty)');
        continue;
      }
      const n = parseSingleIssueRef(trimmed);
      if (n === null) invalid.push(trimmed);
      else nums.push(n);
    }
  }
  return { nums, invalid };
}

function parseCommaLabels(rawValues: readonly string[]): { labels: string[]; invalid: number } {
  const labels: string[] = [];
  let invalid = 0;
  for (const raw of rawValues) {
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (trimmed === '') invalid += 1;
      else labels.push(trimmed);
    }
  }
  return { labels, invalid };
}

function pushInvalidFlagDefects(occurrences: readonly FlagOccurrence[], defects: string[]): void {
  const seenInvalidBool = new Set<string>();
  const seenInvalidCluster = new Set<string>();
  for (const occ of occurrences) {
    if (occ.invalidBool === true) {
      const flagLabel = occ.canonical !== occ.rawFlag ? `${occ.canonical}/${occ.rawFlag}` : occ.canonical;
      if (!seenInvalidBool.has(flagLabel)) {
        seenInvalidBool.add(flagLabel);
        defects.push(`${flagLabel} requires a boolean value (true or false)`);
      }
    }
    if (occ.invalidClusterChar === true) {
      if (!seenInvalidCluster.has(occ.rawFlag)) {
        seenInvalidCluster.add(occ.rawFlag);
        const detail = occ.rawFlag === '<unknown>' ? 'unrecognized short flag in flag cluster' : `unrecognized short flag ${occ.rawFlag} in flag cluster`;
        defects.push(detail);
      }
    }
  }
}

function findOverlap(a: readonly number[], b: readonly number[]): number[] {
  const setB = new Set(b);
  const overlap: number[] = [];
  for (const n of a) {
    if (setB.has(n) && !overlap.includes(n)) overlap.push(n);
  }
  return overlap;
}

function byCanonical(occurrences: readonly FlagOccurrence[], canonical: string): FlagOccurrence[] {
  return occurrences.filter((o) => o.canonical === canonical);
}

function formatCreateDeny(defects: readonly string[]): FlagValidationResult {
  return {
    kind: 'deny',
    ruleId: 'REQ-HOK-601',
    reason:
      `issue-preflight (REQ-HOK-601): invalid gh issue create flags: ${defects.join('; ')}. ` +
      'Owner: author. Fix: run gh issue create --type <Task|Bug|Feature> --milestone <v0.0|v0.1|v0.2> --title "<area>: <summary>" --body-file <body-file>. ' +
      'Retest: npm run check:issue.',
  };
}

function formatEditDeny(defects: readonly string[]): FlagValidationResult {
  return {
    kind: 'deny',
    ruleId: 'REQ-HOK-602',
    reason:
      `issue-preflight (REQ-HOK-602): invalid gh issue edit flags: ${defects.join('; ')}. ` +
      'Owner: author. Fix: run single-target gh issue edit <number> --body-file <body-file> (or valid metadata/title flags without forbidden removals or self-edges). ' +
      'Retest: npm run check:issue.',
  };
}

/** Validates `gh issue create`/`new` flags and builds `issue-lint` argv (REQ-HOK-601). */
export function validateCreateFlags(tokens: readonly ShellToken[]): FlagValidationResult {
  const parsed = parseSubcommandFlags(tokens);
  const defects: string[] = [];

  pushInvalidFlagDefects(parsed.occurrences, defects);

  // Forbidden body/interactive/upload flags.
  if (byCanonical(parsed.occurrences, '--body').length > 0) {
    defects.push('inline --body/-b is forbidden (write body to a file and pass --body-file)');
  }
  if (byCanonical(parsed.occurrences, '--web').some((o) => o.boolValue === true)) {
    defects.push('--web/-w is forbidden for agent issue creation');
  }
  if (byCanonical(parsed.occurrences, '--editor').some((o) => o.boolValue === true)) {
    defects.push('--editor/-e is forbidden for agent issue creation');
  }
  if (byCanonical(parsed.occurrences, '--template').length > 0) {
    defects.push('--template/-T is forbidden (use --body-file)');
  }
  if (byCanonical(parsed.occurrences, '--recover').length > 0) {
    defects.push('--recover is forbidden (use --body-file)');
  }
  if (byCanonical(parsed.occurrences, '--attach').length > 0) {
    defects.push('--attach is forbidden (closes unscanned file uploads)');
  }

  // Required single-occurrence flags: --title, --body-file, --type, --milestone.
  const titles = byCanonical(parsed.occurrences, '--title');
  if (titles.length === 0) defects.push('missing required --title/-t');
  else if (titles.length > 1) defects.push('repeated --title/-t is not allowed');
  else if (titles[0].missingValue) defects.push('--title/-t is missing its value');
  else if ((titles[0].value ?? '').trim() === '') defects.push('--title/-t must not be blank');

  const bodyFiles = byCanonical(parsed.occurrences, '--body-file');
  if (bodyFiles.length === 0) defects.push('missing required --body-file/-F');
  else if (bodyFiles.length > 1) defects.push('repeated --body-file/-F is not allowed');
  else if (bodyFiles[0].missingValue) defects.push('--body-file/-F is missing its value');
  else if ((bodyFiles[0].value ?? '').trim() === '-') defects.push('stdin --body-file/-F "-" is forbidden');
  else if ((bodyFiles[0].value ?? '').trim() === '') defects.push('--body-file/-F must not be blank');
  else if (hasShellVariableRef(bodyFiles[0])) {
    defects.push('--body-file/-F requires a literal file path without shell variable references');
  }

  const types = byCanonical(parsed.occurrences, '--type');
  if (types.length === 0) defects.push('missing required --type');
  else if (types.length > 1) defects.push('repeated --type is not allowed');
  else if (types[0].missingValue) defects.push('--type is missing its value');
  else if ((types[0].value ?? '').trim() === '') defects.push('--type must not be blank');

  const milestones = byCanonical(parsed.occurrences, '--milestone');
  if (milestones.length === 0) defects.push('missing required --milestone/-m');
  else if (milestones.length > 1) defects.push('repeated --milestone/-m is not allowed');
  else if (milestones[0].missingValue) defects.push('--milestone/-m is missing its value');
  else if ((milestones[0].value ?? '').trim() === '') defects.push('--milestone/-m must not be blank');

  // Labels (comma-separated, disallow empty segments and `rfi`).
  const labelOccs = byCanonical(parsed.occurrences, '--label');
  if (labelOccs.some((o) => o.missingValue)) defects.push('--label/-l is missing its value');
  const labelParsed = parseCommaLabels(labelOccs.filter((o) => !o.missingValue).map((o) => o.value ?? ''));
  if (labelParsed.invalid > 0) defects.push('--label/-l contains an empty or blank label segment');
  const labels = labelParsed.labels;
  if (labels.some((l) => l.toLowerCase() === 'rfi')) {
    defects.push('--label rfi is retired (D2ffd-006)');
  }

  // Dependencies: --blocked-by, --blocking, --parent.
  const blockedByOccs = byCanonical(parsed.occurrences, '--blocked-by');
  if (blockedByOccs.some((o) => o.missingValue)) defects.push('--blocked-by is missing its value');
  const blockedByParsed = parseIssueRefList(blockedByOccs.map((o) => o.value ?? ''));
  if (blockedByParsed.invalid.length > 0) defects.push('--blocked-by contains an invalid issue reference');

  const blockingOccs = byCanonical(parsed.occurrences, '--blocking');
  if (blockingOccs.some((o) => o.missingValue)) defects.push('--blocking is missing its value');
  const blockingParsed = parseIssueRefList(blockingOccs.map((o) => o.value ?? ''));
  if (blockingParsed.invalid.length > 0) defects.push('--blocking contains an invalid issue reference');

  const parentOccs = byCanonical(parsed.occurrences, '--parent');
  if (parentOccs.length > 1) defects.push('repeated --parent is not allowed');
  if (parentOccs.some((o) => o.missingValue)) defects.push('--parent is missing its value');
  const parentParsed = parseIssueRefList(parentOccs.map((o) => o.value ?? ''));
  if (parentParsed.invalid.length > 0 || parentParsed.nums.length > 1) {
    defects.push('--parent must be a single issue number or URL');
  }

  const contradictory = findOverlap(blockedByParsed.nums, blockingParsed.nums);
  if (contradictory.length > 0) {
    defects.push(`contradictory --blocked-by and --blocking edge on #${contradictory[0]}`);
  }

  if (defects.length > 0) return formatCreateDeny(defects);

  const lintArgs: string[] = [
    '--mode',
    'create',
    '--require-agent-session',
    '--json',
    '--body-file',
    '-',
    '--title',
    titles[0].value ?? '',
    '--type',
    types[0].value ?? '',
    '--milestone',
    milestones[0].value ?? '',
  ];

  for (const l of labels) lintArgs.push('--label', l);
  for (const n of blockedByParsed.nums) lintArgs.push('--blocked-by', String(n));
  for (const n of blockingParsed.nums) lintArgs.push('--blocking', String(n));
  if (parentParsed.nums.length === 1) lintArgs.push('--parent', String(parentParsed.nums[0]));

  return {
    kind: 'lint-body',
    mode: 'create',
    bodyFileRaw: bodyFiles[0].value ?? '',
    lintArgs,
  };
}

/** Validates `gh issue edit` flags and routes branch (a)/(b)/(c)/(d) (REQ-HOK-602). */
export function validateEditFlags(tokens: readonly ShellToken[]): FlagValidationResult {
  const parsed = parseSubcommandFlags(tokens);
  const defects: string[] = [];

  // Parse positional targets {<numbers> | <urls>}.
  const targetNumbers: number[] = [];
  if (parsed.positionals.length === 0) {
    defects.push('missing positional issue number or URL target');
  } else {
    for (const pos of parsed.positionals) {
      const n = parseSingleIssueRef(pos);
      if (n === null) {
        defects.push('invalid positional issue target (expected positive integer or GitHub issue URL)');
      } else {
        targetNumbers.push(n);
      }
    }
  }

  pushInvalidFlagDefects(parsed.occurrences, defects);

  // Branch (d): forbidden body/title/upload/repeated forms.
  if (byCanonical(parsed.occurrences, '--body').length > 0) {
    defects.push('inline --body/-b is forbidden (write body to a file and pass --body-file)');
  }
  if (byCanonical(parsed.occurrences, '--attach').length > 0) {
    defects.push('--attach is forbidden (closes unscanned file uploads)');
  }

  const bodyFiles = byCanonical(parsed.occurrences, '--body-file');
  if (bodyFiles.length > 1) defects.push('repeated --body-file/-F is not allowed');
  else if (bodyFiles.length === 1) {
    if (bodyFiles[0].missingValue) defects.push('--body-file/-F is missing its value');
    else if ((bodyFiles[0].value ?? '').trim() === '-') defects.push('stdin --body-file/-F "-" is forbidden');
    else if ((bodyFiles[0].value ?? '').trim() === '') defects.push('--body-file/-F must not be blank');
    else if (hasShellVariableRef(bodyFiles[0])) {
      defects.push('--body-file/-F requires a literal file path without shell variable references');
    }
  }

  const titles = byCanonical(parsed.occurrences, '--title');
  if (titles.length > 1) defects.push('repeated --title/-t is not allowed');
  else if (titles.length === 1) {
    if (titles[0].missingValue) defects.push('--title/-t is missing its value');
    else if ((titles[0].value ?? '').trim() === '') defects.push('--title/-t must not be blank');
  }

  const types = byCanonical(parsed.occurrences, '--type');
  if (types.length > 1) defects.push('repeated --type is not allowed');
  else if (types.length === 1) {
    if (types[0].missingValue) defects.push('--type is missing its value');
    else if ((types[0].value ?? '').trim() === '') defects.push('--type must not be blank');
  }

  const milestones = byCanonical(parsed.occurrences, '--milestone');
  if (milestones.length > 1) defects.push('repeated --milestone/-m is not allowed');
  else if (milestones.length === 1) {
    if (milestones[0].missingValue) defects.push('--milestone/-m is missing its value');
    else if ((milestones[0].value ?? '').trim() === '') defects.push('--milestone/-m must not be blank');
  }

  // Consistent forbidden metadata checks across ALL edit branches (a, b, c).
  if (byCanonical(parsed.occurrences, '--remove-milestone').some((o) => o.boolValue === true)) {
    defects.push('--remove-milestone is forbidden on viewsesh issues');
  }
  if (byCanonical(parsed.occurrences, '--remove-type').some((o) => o.boolValue === true)) {
    defects.push('--remove-type is forbidden on viewsesh issues');
  }

  const addLabelOccs = [...byCanonical(parsed.occurrences, '--add-label'), ...byCanonical(parsed.occurrences, '--label')];
  if (addLabelOccs.some((o) => o.missingValue)) defects.push('--add-label is missing its value');
  const addLabelParsed = parseCommaLabels(addLabelOccs.filter((o) => !o.missingValue).map((o) => o.value ?? ''));
  if (addLabelParsed.invalid > 0) defects.push('--add-label contains an empty or blank label segment');
  const addLabels = addLabelParsed.labels;
  if (addLabels.some((l) => l.toLowerCase() === 'rfi')) {
    defects.push('--add-label rfi is retired (D2ffd-006)');
  }

  const addBlockedByOccs = [...byCanonical(parsed.occurrences, '--add-blocked-by'), ...byCanonical(parsed.occurrences, '--blocked-by')];
  if (addBlockedByOccs.some((o) => o.missingValue)) defects.push('--add-blocked-by is missing its value');
  const addBlockedBy = parseIssueRefList(addBlockedByOccs.map((o) => o.value ?? ''));
  if (addBlockedBy.invalid.length > 0) defects.push('--add-blocked-by contains an invalid issue reference');

  const addBlockingOccs = [...byCanonical(parsed.occurrences, '--add-blocking'), ...byCanonical(parsed.occurrences, '--blocking')];
  if (addBlockingOccs.some((o) => o.missingValue)) defects.push('--add-blocking is missing its value');
  const addBlocking = parseIssueRefList(addBlockingOccs.map((o) => o.value ?? ''));
  if (addBlocking.invalid.length > 0) defects.push('--add-blocking contains an invalid issue reference');

  const parentOccs = byCanonical(parsed.occurrences, '--parent');
  if (parentOccs.length > 1) defects.push('repeated --parent is not allowed');
  if (parentOccs.some((o) => o.missingValue)) defects.push('--parent is missing its value');
  const parentParsed = parseIssueRefList(parentOccs.map((o) => o.value ?? ''));
  if (parentParsed.invalid.length > 0 || parentParsed.nums.length > 1) {
    defects.push('--parent must be a single issue number or URL');
  }

  const addSubOccs = byCanonical(parsed.occurrences, '--add-sub-issue');
  if (addSubOccs.some((o) => o.missingValue)) defects.push('--add-sub-issue is missing its value');
  const addSubIssues = parseIssueRefList(addSubOccs.map((o) => o.value ?? ''));
  if (addSubIssues.invalid.length > 0) defects.push('--add-sub-issue contains an invalid issue reference');

  // Self-edge checks across all positional targets.
  const targetSet = new Set(targetNumbers);
  for (const [flagName, nums] of [
    ['--add-blocked-by', addBlockedBy.nums],
    ['--add-blocking', addBlocking.nums],
    ['--parent', parentParsed.nums],
    ['--add-sub-issue', addSubIssues.nums],
  ] as const) {
    for (const n of nums) {
      if (targetSet.has(n)) {
        defects.push(`self-edge in ${flagName} referencing target issue #${n}`);
      }
    }
  }

  // Contradictory edge check.
  const contradictory = findOverlap(addBlockedBy.nums, addBlocking.nums);
  if (contradictory.length > 0) {
    defects.push(`contradictory --add-blocked-by and --add-blocking edge on #${contradictory[0]}`);
  }

  // Branch (a): multi-target --body-file denial.
  if (bodyFiles.length === 1 && targetNumbers.length > 1) {
    defects.push('--body-file edit requires a single positional issue target');
  }

  if (defects.length > 0) return formatEditDeny(defects);

  // Branch (a): single-target body-file edit.
  if (bodyFiles.length === 1) {
    const lintArgs: string[] = ['--mode', 'edit', '--require-agent-session', '--json', '--body-file', '-', '--issue-number', String(targetNumbers[0])];
    if (titles.length === 1) lintArgs.push('--title', titles[0].value ?? '');
    if (types.length === 1) lintArgs.push('--type', types[0].value ?? '');
    if (milestones.length === 1) lintArgs.push('--milestone', milestones[0].value ?? '');
    for (const l of addLabels) lintArgs.push('--label', l);
    for (const n of addBlockedBy.nums) lintArgs.push('--blocked-by', String(n));
    for (const n of addBlocking.nums) lintArgs.push('--blocking', String(n));
    if (parentParsed.nums.length === 1) lintArgs.push('--parent', String(parentParsed.nums[0]));
    for (const n of addSubIssues.nums) lintArgs.push('--sub-issue', String(n));

    return {
      kind: 'lint-body',
      mode: 'edit',
      bodyFileRaw: bodyFiles[0].value ?? '',
      lintArgs,
    };
  }

  // Branch (b): title-only edit (forwards --title and co-occurring metadata to --mode edit-title).
  if (titles.length === 1) {
    const baseLintArgs: string[] = ['--mode', 'edit-title', '--json', '--title', titles[0].value ?? ''];
    if (types.length === 1) baseLintArgs.push('--type', types[0].value ?? '');
    if (milestones.length === 1) baseLintArgs.push('--milestone', milestones[0].value ?? '');
    for (const l of addLabels) baseLintArgs.push('--label', l);
    for (const n of addBlockedBy.nums) baseLintArgs.push('--blocked-by', String(n));
    for (const n of addBlocking.nums) baseLintArgs.push('--blocking', String(n));
    if (parentParsed.nums.length === 1) baseLintArgs.push('--parent', String(parentParsed.nums[0]));
    for (const n of addSubIssues.nums) baseLintArgs.push('--sub-issue', String(n));

    return {
      kind: 'lint-edit-title',
      targetNumbers,
      baseLintArgs,
    };
  }

  // Branch (c): pure metadata-only edit passes valid updates without --body-file.
  return { kind: 'allow-metadata' };
}
