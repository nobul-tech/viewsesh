// Test utility for the REQ-DLV-010 property test (RFC-0016 "Pre-flight, parser
// and hook"; mission 65ce-12-2's shared contract v1.1, section 9.7): a
// deterministic generator of PR bodies built from heading variants, the
// reading each PR-body consumer should share with tools/ci/src/pr-body.ts,
// and the comparison that names every consumer whose reading differs. It holds
// no requirement-named tests and stays out of production code.

import fs from 'node:fs';
import path from 'node:path';
import { parseComplianceVerdicts, parseDocReviewVerdicts } from '../../md-lint/src/pr-review-check.ts';
import { checkPrTemplate } from '../../repo-check/src/codeowners.ts';
import { extractTestChangesSection } from '../src/features-diff.ts';
import {
  complianceBlocks,
  docReviewEntries,
  nearMatchMessage,
  parsePrBody,
  REQUIRED_SECTIONS,
  type SectionName,
  sectionContentDefects,
} from '../src/pr-body.ts';
import { sectionFindings } from '../src/pr-metadata.ts';
import { testChangesLines } from '../src/red-first.ts';
import { extractTestChanges } from '../src/test-integrity.ts';

/** One reader of PR bodies: what it reads (`read`) and what pr-body.ts says it should read (`expect`). */
export type Consumer = { name: string; part: string; read: (body: string) => unknown; expect: (body: string) => unknown };

/** A body on which a consumer's reading differs from the module's. */
export type Divergence = { consumer: string; part: string; body: string; module: string; reading: string };

/** How one required section's heading is written in a generated body. */
export type VariantKind =
  | 'exact'
  | 'lowercase'
  | 'uppercase'
  | 'closing-hashes'
  | 'level-1'
  | 'level-3'
  | 'trailing-text'
  | 'colon'
  | 'parenthetical'
  | 'plural'
  | 'inline'
  | 'bold'
  | 'fenced'
  | 'commented';

/** A generated body and, per required section, the variant its heading uses. */
export type GeneratedBody = { body: string; variants: Map<SectionName, VariantKind> };

/** The variants that write an exact level-2 heading outside fences and comments, so they open the section. */
export const OPENING_VARIANTS: ReadonlySet<VariantKind> = new Set<VariantKind>(['exact', 'lowercase', 'uppercase', 'closing-hashes']);

export const VARIANT_KINDS: readonly VariantKind[] = [
  'exact',
  'lowercase',
  'uppercase',
  'closing-hashes',
  'level-1',
  'level-3',
  'trailing-text',
  'colon',
  'parenthetical',
  'plural',
  'inline',
  'bold',
  'fenced',
  'commented',
];

const SESSION = '00000000-0000-4000-8000-000000000000';
const TEMPLATE = '.github/PULL_REQUEST_TEMPLATE.md';

/** Content choices per section; none of them is a bare "None", so the Test changes readers need no none rule here. */
const CONTENT: Record<SectionName, readonly (readonly string[])[]> = {
  Summary: [
    ['Adds the shared parser.', 'Depends on: none', `Agent-Session: ${SESSION}`],
    ['Depends on: #12', `- Agent-Session: ${SESSION}`],
    ['Moves the update checks.'],
    [],
  ],
  Requirements: [['- RFC-0016 REQ-DLV-008, REQ-DLV-010'], ['Issue #161'], []],
  Tests: [['- node --test tools/ci/test/pr-body.test.ts'], ['npm run check'], []],
  'Test changes': [
    ['- tools/ci/test/pr-body.test.ts: split one case into two'],
    ['- F-TST-001: retired feature', '- `tools/ci/test/a.test.ts`: renamed for clarity'],
    ['### Sub', '- F-TST-002: moved to REQ-TST-099'],
    [],
  ],
  'Review after': [['- rfcs/0016-change-delivery-lifecycle.md v1.1 -> v1.2'], ['Depends on: none'], []],
  Evidence: [['- `npm run check`: pass locally'], ['CI run linked after opening', `Agent-Session: ${SESSION}`], []],
  'Doc review': [
    ['- docs/guide.md: pass'],
    ['| docs/b.md | fixed |'],
    ['1. `docs/c.md` -> needs-author'],
    ['- docs/a.md: needs-author', '', 'FILE: docs/a.md', 'VERDICT: pass'],
    [],
  ],
  'Compliance review': [
    ['VERDICT: pass', 'TARGET: this pull request at its head commit', 'AUTHORITIES: RFC-0016, RFC-0015 REQ-PRC-026'],
    ['VERDICT: fail', 'TARGET: rfcs/0016-change-delivery-lifecycle.md', '#160 is the earlier pull request', 'AUTHORITIES: RFC-0015'],
    ['```text', 'VERDICT: pass', 'TARGET: tools/ci/src/pr-body.ts', 'AUTHORITIES: RFC-0000', '```'],
    ['VERDICT: pass', 'TARGET: the template', '### Sub', 'AUTHORITIES: RFC-0016'],
    ['VERDICT: pass (round 2)', 'TARGET: this pull request', 'AUTHORITIES: RFC-0016'],
    [],
  ],
  'RFC review': [['EXEMPT: mechanical \u2014 fix typo in summary prose'], []],
  'Decision rollout': [['None \u2014 synthetic zero-impact ruling for property test.'], []],
  'AI assistance': [['Harness: antigravity-app/2.42.0', 'Model: synthetic-model-medium', 'Scope: Shared parser contract test.'], ['None'], []],
};

const OTHER_BLOCKS: readonly (readonly string[])[] = [['## Checklist', '- [x] npm run check'], ['FILE: docs/z.md', 'VERDICT: fixed'], ['Depends on: none']];

/** The heading and content lines of one section written as `kind`. */
function sectionLines(name: SectionName, kind: VariantKind, content: readonly string[]): string[] {
  switch (kind) {
    case 'exact':
      return [`## ${name}`, ...content];
    case 'lowercase':
      return [`## ${name.toLowerCase()}`, ...content];
    case 'uppercase':
      return [`## ${name.toUpperCase()}`, ...content];
    case 'closing-hashes':
      return [`## ${name} ##`, ...content];
    case 'level-1':
      return [`# ${name}`, ...content];
    case 'level-3':
      return [`### ${name}`, ...content];
    case 'trailing-text':
      return [`## ${name} notes`, ...content];
    case 'colon':
      return [`## ${name}:`, ...content];
    case 'parenthetical':
      return [`## ${name} (old -> new)`, ...content];
    case 'plural':
      return [`## ${name}s`, ...content];
    case 'inline':
      return [`${name}: see below`, ...content];
    case 'bold':
      return [`**${name}**`, ...content];
    case 'fenced':
      return ['~~~~md', `## ${name}`, ...content, '~~~~'];
    case 'commented':
      return ['<!--', `## ${name}`, ...content, '-->'];
  }
}

/** A linear congruential generator: the same seed gives the same sequence on every platform. */
function lcg(seed: number): (n: number) => number {
  let state = seed >>> 0;
  return (n: number): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 8) % n;
  };
}

/**
 * `count` PR bodies built deterministically from `seed`: each required section
 * once, its heading in one variant and its content one of the choices above,
 * in a shuffled order among other sections, stray verdict blocks and field
 * lines. The variant kinds cycle so every kind appears for every section.
 */
export function generateBodies(count: number, seed = 0x65ce0012): GeneratedBody[] {
  const next = lcg(seed);
  const bodies: GeneratedBody[] = [];
  for (let i = 0; i < count; i += 1) {
    const variants = new Map<SectionName, VariantKind>();
    const blocks: string[][] = [];
    REQUIRED_SECTIONS.forEach((name, s) => {
      const kind = VARIANT_KINDS[(i + s * 5 + next(3)) % VARIANT_KINDS.length] ?? 'exact';
      const choices = CONTENT[name];
      variants.set(name, kind);
      blocks.push(sectionLines(name, kind, choices[next(choices.length)] ?? []));
    });
    const extra = next(OTHER_BLOCKS.length + 1);
    for (let k = 0; k < extra; k += 1) blocks.push([...(OTHER_BLOCKS[next(OTHER_BLOCKS.length)] ?? [])]);
    for (let k = blocks.length - 1; k > 0; k -= 1) {
      const j = next(k + 1);
      [blocks[k], blocks[j]] = [blocks[j] ?? [], blocks[k] ?? []];
    }
    const fence = i % 2 === 0 ? '~~~~' : '````';
    const inner = i % 4 < 2 ? '```' : '~~~';
    blocks.push(['## Notes', fence, inner, 'Depends on: invalid', 'Agent-Session: short', fence]);
    bodies.push({ body: `${blocks.map((lines) => lines.join('\n')).join('\n\n')}\n`, variants });
  }
  return bodies;
}

const nonBlank = (lines: readonly string[]): string[] => lines.map((line) => line.trim()).filter((line) => line !== '');

/** The module's Test changes section: its non-blank lines, trimmed. */
function moduleTestChanges(body: string): string[] {
  return nonBlank(parsePrBody(body).sections.get('Test changes') ?? []);
}

/** The required-heading messages the template check should print for `text`, by the module's parse. */
function moduleTemplateHeadings(text: string): string[] {
  const parsed = parsePrBody(text);
  return REQUIRED_SECTIONS.filter((name) => !parsed.sections.has(name)).map((name) => {
    const near = parsed.nearMisses.find((miss) => miss.section === name);
    return `missing required heading "## ${name}"${near === undefined ? '' : `: ${nearMatchMessage(near)}`}`;
  });
}

/** Read the required-heading or field messages, with the remediation removed. */
function templateMessages(root: string, text: string, kind: 'heading' | 'prompt'): string[] {
  const file = path.join(root, ...TEMPLATE.split('/'));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return checkPrTemplate(root)
    .findings.map((f) => f.message)
    .filter((message) => message.startsWith(`missing required ${kind}`))
    .map((message) => {
      const cut = message.lastIndexOf('; update ');
      return cut === -1 ? message : message.slice(0, cut);
    });
}

const sortedEntries = (map: Map<string, string>): [string, string][] => [...map].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

/**
 * The PR-body readings of contract section 9.7, each with the reading
 * pr-body.ts gives for the same body. `templateRoot` is a scratch directory
 * that the template check reads its PR template from.
 */
export function prBodyConsumers(templateRoot: string): Consumer[] {
  return [
    { name: 'red-first testChangesLines', part: 'Test changes', read: (b) => testChangesLines(b), expect: moduleTestChanges },
    { name: 'test-integrity extractTestChanges', part: 'Test changes', read: (b) => nonBlank(extractTestChanges(b).split('\n')), expect: moduleTestChanges },
    {
      name: 'features-diff extractTestChangesSection',
      part: 'Test changes',
      read: (b) => extractTestChangesSection(b),
      expect: (b) => (parsePrBody(b).sections.get('Test changes') ?? []).join('\n'),
    },
    {
      name: 'pr-metadata sectionFindings',
      part: 'Summary, Requirements, Tests, Test changes, Review after, Evidence and AI assistance',
      read: (b) => sectionFindings(b).map((f) => `${f.req} ${f.defect}`),
      expect: (b) =>
        sectionContentDefects(parsePrBody(b)).map(
          (d) => `${d.section === 'Requirements' || d.section === 'Tests' || d.section === 'AI assistance' ? 'REQ-DLV-008' : 'REQ-PRC-003'} ${d.defect}`,
        ),
    },
    {
      name: 'pr-review-check parseDocReviewVerdicts',
      part: 'Doc review entries',
      read: (b) => sortedEntries(parseDocReviewVerdicts(b)),
      expect: (b) => sortedEntries(docReviewEntries(b)),
    },
    {
      name: 'pr-review-check parseComplianceVerdicts',
      part: 'Compliance review blocks',
      read: (b) => parseComplianceVerdicts(b),
      expect: (b) => complianceBlocks(b),
    },
    {
      name: 'repo-check checkPrTemplate',
      part: 'required headings',
      read: (b) => templateMessages(templateRoot, b, 'heading'),
      expect: moduleTemplateHeadings,
    },
    {
      name: 'repo-check checkPrTemplate',
      part: 'Depends on: and Agent-Session:',
      read: (b) => templateMessages(templateRoot, b, 'prompt'),
      expect: (b) => {
        const { depends, sessions } = parsePrBody(b);
        const missing = [];
        if (!depends.length) missing.push('missing required prompt "Depends on:"');
        if (!sessions.length) missing.push('missing required prompt "Agent-Session:"');
        return missing;
      },
    },
  ];
}

/** Every body and consumer on which the consumer's reading differs from the module's, in body order. */
export function compareConsumers(bodies: readonly string[], consumers: readonly Consumer[]): Divergence[] {
  const divergences: Divergence[] = [];
  for (const body of bodies) {
    for (const c of consumers) {
      const module = JSON.stringify(c.expect(body));
      const reading = JSON.stringify(c.read(body));
      if (module !== reading) divergences.push({ consumer: c.name, part: c.part, body, module, reading });
    }
  }
  return divergences;
}

/** One divergence as the failure text names it: the consumer, the heading or field, both readings and the body. */
export function formatDivergence(d: Divergence): string {
  const body = d.body
    .split('\n')
    .map((line) => `    | ${line}`)
    .join('\n');
  return `${d.consumer} reads ${d.part} differently from tools/ci/src/pr-body.ts; route it through the module\n  module:   ${d.module}\n  consumer: ${d.reading}\n  body:\n${body}`;
}
