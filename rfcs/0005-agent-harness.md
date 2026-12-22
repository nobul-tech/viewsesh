# RFC-0005: Agent harness

- Status: Accepted (2026-12-09, D7141-098)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.28 (2026-12-22, mission M8326-021-rfc-reviewer-skill-and-agent): adds
  `REQ-HRN-179` to `181` separating deterministic `rfc-reviewer` canonical
  source and four-harness `agents:sync` generation (`179`), tamper-resistant
  CI-checked `## RFC review` PR-body parsing and enforcement (`180`), and
  separate native read-only launch verification across `CC`, `CU`, `AG` and
  `CD` plus base-commit protection for all three canonical sources (`181`)
  (`D8326-016`, [research 8326-21](../docs/research/8326-21-rfc-reviewer.md),
  S6). Moves `v1.25` to
  [0005-agent-harness-history.md](../docs/engineering/rfcs/0005-agent-harness-history.md#ref-0005-05)
  to keep three version entries inline (`D8326-004`). Earlier Accepted rows
  stay unchanged (`D7141-041`).

- v1.27 (2026-12-21, mission M8326-004-shared-harness / Mae92-019-d8326-004-0005):
  adopts `D8326-004` typed supplemental documents, splitting the retired
  supplement and archived `v1.0` to `v1.24` version entries into
  [0005-agent-harness-diagrams.md](../docs/engineering/rfcs/0005-agent-harness-diagrams.md),
  [0005-agent-harness-reference.md](../docs/engineering/rfcs/0005-agent-harness-reference.md),
  [0005-agent-harness-rollout.md](../docs/engineering/rfcs/0005-agent-harness-rollout.md)
  and
  [0005-agent-harness-history.md](../docs/engineering/rfcs/0005-agent-harness-history.md)
  under permanent `FIG-0005-*` and `REF-0005-*` headings. Accepted
  `REQ-HRN-*` rows stay unchanged (`D7141-041`).

- v1.26 (2026-12-21, mission M8326-004-shared-harness / Mae92-010-extract-0005):
  moves the preserved `2432` ASCII diagrams (`fig-0005-01`, `fig-0005-02`),
  historical size-measurement snapshots, historical `v1.6` to `v1.18`
  document-change records and resolved historical questions into
  `docs/engineering/rfcs/0005-agent-harness-supplement.md`
  (`D8326-003`). Every normative `REQ-HRN-*` requirement row and Design rule
  stays intact (`D7141-041`).

- v1.0 to v1.25: earlier version entries live in
  [0005-agent-harness-history.md](../docs/engineering/rfcs/0005-agent-harness-history.md#ref-0005-05).

## Summary

Guides, rules, hooks, skills, profiles and saved reviewers keep Claude Code,
Cursor agent CLI 2.x, Antigravity and Codex on the project's process. This RFC
owns shared capabilities; [RFC-0014](0014-harness-evaluation.md) owns
evaluation, [RFC-0017](0017-harness-engineering.md) owns lifecycles, templates
and qualification, harness RFCs own surface mechanics, and Phase 8 RFCs
(`0024` to `0035`) own per-hook contracts. Canonical sources in `agents/`
generate per-harness outputs (`hook-writer` is the sole non-reviewer agent
exception), area guidance migrates to `area-context` (`0025`), reading selects
before measuring with truncation recovery, and observe-mode gates carry
actionable decision triggers.

## Motivation

Agents lose the process between sessions and when they work deep in a
directory. Per-tool copies of the same rule drift. Decisions D7141-019,
D7141-020, D7141-021, D7141-048 and D7141-050
([decision log](../docs/decisions.md)) require guides at both levels,
product-grade hooks, an independent review of every Markdown file, the
design principles in every agent's context, and a reminder to check
decisions and principles against each other. D7141-010 requires leak
guards before the first push, D7141-016 an independent review before a
merge, and D7141-064 agent settings that deny reads of credential files.

The RFC also follows:

- D7141-018: guides point to the methodology.
- D7141-023: the doc reviewer is also a Cursor subagent.
- D7141-029: no record text in tracked files, findings or logs.
- D7141-033, D7141-079 and D7141-081: what the duplicate-sentence check
  skips, and the generated files the pull-request review check skips.
- D7141-035 and D7141-058: hooks in TypeScript, tested on three OSes.
- D7141-036: the names Cursor and agent CLI.
- D7141-063: lefthook and markdownlint-cli2 approved.
- D7141-089 (amended by D717a-002): `.cursor/cli.json` carries explicit
  `permissions.allow` rules in parity with `.claude/settings.json`.
- D7141-125: instructions are plain and positive.
- D40ff-001: Antigravity (App 2.0 and `agy` CLI) joins Claude Code and
  Cursor as a supported harness (amends D7141-019 and D7141-140).
- D40ff-005 and D40ff-008: always-loaded context is defined per harness,
  single-area detail moves to area rules, and every failure condition
  specifies the action when it triggers.
- D40ff-010 (amended by D717a-005 and D717a-006): `compliance-verifier.md`
  and `rfc-writer.md` join `agents/prompts/`, and repository skills under
  `agents/skills/` carry explicit `v0.0` or `v0.1` target versions with no
  unversioned deferred bucket.
- D717a-002, D717a-003 and D717a-004: PR, release, repository-administration
  (including `npm run repo:settings`) and publishing commands are explicitly
  allowed across supported harnesses while server-side protections and token
  RBAC enforce restrictions (RFC-0008 REQ-BLD-116, superseding REQ-BLD-073
  and D7141-102), and Antigravity holds parity wherever supported harnesses
  are named.
- D717a-018 and D717a-019: turn-end `Stop` hooks run neither `npm run check`
  nor unit tests (removed across Claude Code, Cursor and Antigravity while
  `lefthook` `pre-push`, CI, `format-on-edit`, `corpus-guard` and
  `pre-commit` stay active), and `session-context` runs a fast (`<10 ms`)
  `SessionStart` check comparing `package-lock.json` against
  `node_modules/.package-lock.json` to flag missing or stale `node_modules/`
  with an `npm ci` status line.
- D65ce-011: each context-size budget within 10% of its cap at `e3a9fdb`
  rises by 50%: always-loaded text to 36,000 characters, `session-context`
  output to 15,000, and the `session-commander`, `rfc-writer` and
  `code-agent` profiles to 270,000, 600,000 and 360,000; limits a harness
  imposes stay as they are.
- D65ce-013: files a profile's placeholders resolve to count toward
  "being hit"; `doc-reviewer` rises to 300,000, `mission-commander` to
  450,000, `researcher` to 225,000 and `code-reviewer` to 180,000.
- D65ce-042: the code reviewer fails a requirement whose only tests
  replace its subject, every validator reports what it rejects, and a
  coverage check over default dependencies in `tools/**` lands in v0.1.
- D65ce-035 and D65ce-066: Cursor agent CLI 2.x is the supported Cursor
  development harness while 1.x `.cursor/cli.json` retires and generated
  `.cursor/` editor files remain unevaluated.
- D2882-001, D2882-008, D2882-026 and D2882-032: Codex joins the supported
  v0.0 harnesses with existing credential protections preserved, and the
  code reviewer's `followed` result covers Proposed requirements proved by
  a sibling mission.
- D2432-003 to D2432-010 and Df9cf-034 to Df9cf-062: selection precedes
  measurement for required reading with full truncation recovery, hooks
  move to single-purpose per-hook RFCs (`0024` to `0035`) under
  [RFC-0017](0017-harness-engineering.md)'s shared lifecycle, `hook-writer`
  joins `agents/` as a narrow non-reviewer exception, area rules migrate to
  `area-context` before retirement, and `tools/AGENTS.md` plus
  `tools/CLAUDE.md` return with presence and receipt checks.

v1.6 answers the commander's questions of 2026-12-09: "as/when we start
building with agents, how do we ensure that their work adhers to our
decisions, design principles, and RFCs? In particular Claude Code and
Cursor agents."; "what harness scaffolding do we need in place to ensure
the orders/decisions/design principles are in context when any agent or
subagent on the supported harnesses is running/building?"; and "For test
driven development, how is this enforced?". Research
[7141-71](../docs/research/7141-71-agent-harness.md) found that until
v1.6 the decisions, RFCs and methodology reached an agent only through
links it had to choose to follow, that no rule was scoped to a product
area, and that four of the seven review invariants were in no guide
(section 3). Vendors separate guidance from enforcement: "If something has
to happen every time, make it a hook, a deny rule, or a managed setting."
([Anthropic, best practices](https://code.claude.com/docs/en/best-practices.md));
"Constraints are more effective than instructions."
([Cursor](https://cursor.com/blog/self-driving-codebases)). And agents
seldom open a linked rules file of their own accord: "today's agents
almost never proactively retrieve the contribution rules." (Yang et al.,
[arXiv 2607.26819](https://arxiv.org/abs/2607.26819)).

v1.7 answers the commander's RFI 7141-127 of 2026-12-10: "in this
session, keep all RFCs in context of all delegates since context still
fits.  role-based reading should be documented and defined in the RFCs as
you suggest and perhaps with more thought into it.  All of these harness
artifacts, again, have to be evaluated and the evals have to be
actionable predetermined action needs to be scheduled so that they go
unused." (D7141-151, D7141-152; "so that they go unused" read as "so that
none goes unused", session commander, review after). D7141-074's reading
(the progress log, the decisions, the principles and every RFC) was about
1,130,000 characters on 2026-12-10, the RFCs about 1,016,000 of them. The
commander, on 2026-12-09: "right now, im asking all agents to load
decisiions/design principles/progress and all RFCs.  That consumes about
65% of a 1M context window.  I think its helpful right now where we are
doing heavy RFC work but not long term." The always-loaded text had also
passed RFC-0014's 24,000-character budget: 26,553 characters in Cursor
and 26,311 in Claude Code at `cc577b6`
([research 7141-80](../docs/research/7141-80-cursor-context.md)), 27,118
and 26,876 after principles v1.32.

## Requirements

REQ-HRN-018 to 024 and 100 to 149 belong to
[RFC-0007](0007-agent-attestation.md), and 150 to 169 and 200 to 249 to
[RFC-0014](0014-harness-evaluation.md). REQ-HRN-170 to 199 belong to this
RFC (`REQ-HRN-170` from `#201` is folded into `REQ-HRN-172` per `#275`
item 7). Shared harness and hook engineering requirements (`REQ-HEN-*`)
live in [RFC-0017](0017-harness-engineering.md), and per-hook contracts
(`REQ-HOK-*`) live in planned Phase 8 RFCs (`0024` to `0035`,
[RFC index](README.md#requirement-id-ranges), S5).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HRN-001 | The repository shall have a root `AGENTS.md` of at most 150 lines that imports `@docs/design-principles.md` and has the sections "Process for every task", "Commands" and "Hard rules". [example] |
| REQ-HRN-002 | Each working directory listed under Design shall have an `AGENTS.md` of at most 40 lines and a `CLAUDE.md` that imports it. [example] |
| REQ-HRN-003 | Each `CLAUDE.md` shall contain an `@AGENTS.md` import, the root one also an `@docs/design-principles.md` import, and only Claude Code-specific lines besides. [example] |
| REQ-HRN-004 | The root guide and the guides of directories holding ingest, store or export code shall require reading `docs/methodology.md` before changing that code. [example] |
| REQ-HRN-005 | `npm run agents:sync` shall generate the Claude Code rules and subagents (`.claude/rules/*.md`, `.claude/agents/*.md`) and the Cursor rules and subagents (`.cursor/rules/*.mdc`, `.cursor/agents/*.md`) from `agents/`. [example] |
| REQ-HRN-006 | If a generated file differs from what its source generates, or a file in a generated directory (Design, "Layout") has no source, then `npm run agents:sync -- --check` shall exit non-zero and name the file. [example] |
| REQ-HRN-007 | If an agent writes a transcript-shaped file outside `fixtures/synthetic/`, then the corpus-guard hook shall block the write and state the reason. [property] |
| REQ-HRN-008 | When an agent edits a file, the format hook shall format it, and lint it if it is Markdown. [example] |
| REQ-HRN-009 | Superseded by REQ-HRN-285 (v1.14). If `npm run check` fails when an agent ends its turn, then the stop hook shall return the first 40 failing lines: in Claude Code as a block, in Cursor as a follow-up message (Cursor cannot block a stop). [example] |
| REQ-HRN-010 | Superseded by REQ-HRN-290 (v1.15). When an agent session starts, the context hook shall print the failing features from `docs/features.json` and the latest `docs/progress.md` entry, in under 10,000 characters and without repeating instruction files. [example] |
| REQ-HRN-011 | Each hook shall accept its tool's stdin JSON and behave the same on macOS, Windows and Linux. [example] |
| REQ-HRN-012 | If the corpus guard fails internally, then it shall block (fail closed); if any other hook fails internally, then it shall report the error and allow (fail open). [example] |
| REQ-HRN-013 | Every Markdown file shall pass markdownlint with the repository configuration, and `npm run lint:md -- <file>` shall check one file. [example] |
| REQ-HRN-014 | If a sentence of 12 or more words appears in two `.md` files that are outside `docs/research/` (D7141-033) and `docs/engineering/tool-evaluations/` (D7141-079) and not generated by `npm run agents:sync` or `npm run trace` (D7141-081), then `npm run lint:dupes` (part of `npm run lint:md`) shall report both locations. [example] |
| REQ-HRN-015 | The doc reviewer shall run from one saved prompt as a Claude Code subagent, as a Cursor subagent, and as instructions for any agent told to read and follow it. [example] |
| REQ-HRN-016 | If a pull request changes a Markdown file, then CI shall fail unless the PR body lists that file with a doc-review verdict; a file that `npm run agents:sync` or `npm run trace` generates is exempt, its source being reviewed instead (D7141-081), and so is a release-tool pull request's generated `CHANGELOG.md`, as RFC-0008 REQ-BLD-055 identifies such pull requests ("Bot pull requests"). [example] |
| REQ-HRN-017 | If a commit or pull request adds a transcript-shaped file outside `fixtures/synthetic/`, then the git pre-commit hook and CI shall reject it, whether or not agent hooks ran. [example] |
| REQ-HRN-025 | If a hook invoked through the Claude Code wiring (`--via claude`) receives input that carries `cursor_version`, then it shall exit 0 with no output, so each hook runs once per event in Cursor. [example] |
| REQ-HRN-026 | Each hook shall normalize Claude Code, Cursor and agent CLI 2.x input into one shape. [example] |
| REQ-HRN-027 | `npm run agents:sync` shall generate `.cursor/rules/design-principles.mdc` with `alwaysApply: true` and a body equal to `docs/design-principles.md`, its links rewritten relative to the repository root (D7141-048). [example] |
| REQ-HRN-028 | When an agent writes `docs/decisions.md` or `docs/design-principles.md`, a hook shall remind it to check the other file in the same change (D7141-050). [example] |
| REQ-HRN-029 | If a scanned file lies in a real-data directory, or has a transcript or database name (Design, "Corpus guard") and is not a `.jsonl` file under `fixtures/synthetic/`, or begins with the SQLite header, then the corpus guard shall report it (G1). [example] |
| REQ-HRN-030 | If a file under `fixtures/synthetic/` (other than its `README.md`, `AGENTS.md`, `CLAUDE.md`, `MANIFEST.json` and `generators/`) is missing from `fixtures/synthetic/MANIFEST.json`, or its entry lacks `"synthetic": true` or a generator, or its SHA-256 differs, or the manifest lists a missing file, then the corpus guard shall report it (G2). [example] |
| REQ-HRN-031 | If a non-empty `.jsonl` file under `fixtures/synthetic/` lacks the synthetic marker, or a transcript-shaped record in any file there lacks it in its own designated field (Design, "Corpus guard"), then the corpus guard shall report it (G3). [example] |
| REQ-HRN-032 | If a text file outside `fixtures/synthetic/` holds a harness record shape (Design, "Corpus guard") on one line, or in one block of consecutive non-blank lines, without the marker, then the corpus guard shall report it (G4). [property] |
| REQ-HRN-033 | If a file other than `.guard-allow` holds a home-directory path (Design, "Corpus guard") whose name is not `fixture-user`, `Shared`, `Public`, `Default` or a placeholder, or an email address outside `example.com`, `example.org`, `example.net` and the `.test`, `.invalid`, `.example` and `.localhost` domains, then the corpus guard shall report it (G5). [example] |
| REQ-HRN-034 | If a file is larger than 1 MiB, or a file under `fixtures/synthetic/` larger than 256 KiB, or a file starts with a compressed or archive header (Design, "Corpus guard"), then the corpus guard shall report it (G6); it shall scan the content of every file up to 64 MiB and report every larger file whatever `.guard-allow` says. [example] |
| REQ-HRN-035 | If a file's path or content holds a term of `.viewsesh-guard.local` at the repository root (gitignored; one term per line, `#` comments, ASCII case-insensitive), then the corpus guard shall report it (G7). [example] |
| REQ-HRN-036 | Where `VIEWSESH_CORPUS` is set, if a file lies inside one of its directories or holds one of its paths, then the corpus guard shall report it (G8). [example] |
| REQ-HRN-037 | If a workflow in `.github/workflows/` mentions `VIEWSESH_CORPUS`, or a corpus-tier test (`*.corpus.test.*`, or a test under a `corpus/` directory) uses a snapshot matcher, then the corpus guard shall report it (G9). [example] |
| REQ-HRN-038 | The corpus guard shall skip a G4, G5 or G6 finding that an entry of the tracked `.guard-allow` covers (`<rule> <path-glob> <value or *> -- <reason>`), and shall report an entry without a reason, for another rule, or for G4 or G6 with a value other than `*`. [example] |
| REQ-HRN-039 | The corpus guard shall report each finding as its file, line, rule, the first 12 hex characters of the SHA-256 of the match and its byte offset, never the matched text, and shall show a path that matches G7 or G8 as its SHA-256 prefix. [example] |
| REQ-HRN-040 | The corpus guard CLI shall scan the staged bytes (`--staged`), every commit of a range (`--range`), every commit being pushed (`--pre-push`, refs on stdin) or a revision (`--tree`), and exit 0 when clean, 1 on findings, 2 on a usage error and 3 on an internal error. [example] |
| REQ-HRN-041 | The code reviewer shall run from one saved prompt, `agents/prompts/code-reviewer.md`, as a Claude Code subagent, as a Cursor subagent, and as instructions for any agent told to read and follow it. [example] |
| REQ-HRN-042 | Superseded by REQ-HRN-045 (v1.5). The code reviewer shall leave the working tree, the index and every ref unchanged, writing only inside a temporary directory, and shall end with the verdict block of its prompt: `pass`, `fail` or `needs-author`, with each claimed requirement and each applicable review rule passed or failed. [example] |
| REQ-HRN-043 | If a source path pattern in `agents/rules/` contains a brace expansion, then `npm run agents:sync` shall fail and name the rule. [example] |
| REQ-HRN-044 | Each hook shall never write its raw input, or an email address or home-directory path taken from it, to a log (Cursor sends the user's email on every call; D7141-029). [property] |
| REQ-HRN-045 | The code reviewer shall leave the working tree, the index and every ref unchanged, writing only inside a temporary directory, and shall end with the verdict block of its prompt: `pass`, `fail` or `needs-author`, with each applicable review rule passed or failed, and each claimed requirement passed or failed, or `followed` when its test cannot exist yet because the workspace, test runner or script it needs arrives with the scaffolding (RFC-0008), which neither passes nor fails it. [example] |
| REQ-HRN-046 | `agents/rules/` shall hold one area rule for each area of Design, "Area rules", whose frontmatter gives `description`, `paths`, `rfcs`, `decisions`, `principles`, `read-first` and `invariants`, each invariant with an `id`, its `rule` and its `check`: a requirement ID whose test proves the check that holds it, `review` (only the code reviewer holds it) or `unenforced`. [example] |
| REQ-HRN-047 | If a tracked file under `packages/`, `apps/` or `tools/` matches the `paths` of no area rule, then `npm run agents:sync` shall fail and name the file. [example] |
| REQ-HRN-048 | If an area rule names a decision that `docs/decisions.md` does not record, a principle that `docs/design-principles.md` does not state, a requirement ID or range that no RFC's requirement table defines, a file in `rfcs` or `read-first` that does not exist, or an invariant ID that another invariant or hard rule also uses, then `npm run agents:sync` shall fail and name the rule and the reference. [example] |
| REQ-HRN-049 | If the rule body that `npm run agents:sync` generates from an area rule is longer than 4,000 characters, then `npm run agents:sync` shall fail and name the rule. [example] |
| REQ-HRN-050 | `npm run agents:sync` shall generate `docs/engineering/rule-checks.md`, listing every hard rule of the root `AGENTS.md` and every area invariant with its ID and check, and how many of them are held by a requirement with a passing test (as `docs/traceability.md` records it), by a requirement still untested, by review alone and by nothing. [example] |
| REQ-HRN-051 | If a bullet of the root `AGENTS.md` "Hard rules" section has no entry in `agents/hard-rules.json` (each entry an `id`, the bullet's first sentence and a `check` as REQ-HRN-046 defines it), or an entry matches no bullet's first sentence, then `npm run agents:sync` shall fail and name the bullet or entry. [example] |
| REQ-HRN-052 | `npm run agents:sync` shall generate a root `REVIEW.md` that lists, under one heading for the whole repository and one per area rule with its `paths`, each hard rule and invariant whose check is `review` or `unenforced`, with its ID, and no rule that a requirement's check holds. [example] |
| REQ-HRN-053 | The code reviewer shall read `REVIEW.md`, `agents/hard-rules.json` and the area rules whose `paths` match a file the change touches from the change's base commit. [example] |
| REQ-HRN-054 | Superseded by REQ-HRN-266 (v1.7). If a change touches `agents/prompts/`, `agents/rules/`, `agents/skills/`, `agents/hard-rules.json`, `agents/gate-modes.json` or `REVIEW.md`, then the code reviewer shall name each such file in its verdict block's `NON-BLOCKING` line as a rules change reviewed with the base copy. [example] |
| REQ-HRN-055 | Superseded by REQ-HRN-255 (v1.7). When a Claude Code subagent starts, the `subagent-context` hook shall add to its context, in under 2,000 characters, the paths of the design principles, the decision log, the RFC index, `REVIEW.md` and `agents/rules/`, and that the area rule of each path holds that area's RFCs, decisions and invariants. [example] |
| REQ-HRN-056 | The `session-context` and `subagent-context` hooks shall print only statements of fact: paths, states, counts and IDs. [example] |
| REQ-HRN-057 | The root `AGENTS.md` shall link every file whose content the `session-context` hook prints. [example] |
| REQ-HRN-058 | `npm run agents:sync` shall generate each skill directory `agents/skills/<name>/` (an Agent Skills `SKILL.md` with `name` and `description`, and its other files) into `.claude/skills/<name>/`. [example] |
| REQ-HRN-059 | `agents/skills/` shall hold the skills `verify` and `tdd` of Design, "Skills". [example] |
| REQ-HRN-060 | `npm run verify` shall run `npm run check`, then every test whose name starts with a requirement ID that a test added or changed on the branch since its merge base with `origin/main` starts with, and exit non-zero, naming each failure, if any of them fails. [example] |
| REQ-HRN-061 | If an agent writes a source file (Design, "Test-first hook") while neither the branch's commits since its merge base with `origin/main` nor its staged or unstaged changes add or change a test named with a requirement ID in that file's workspace, then the `test-first` hook shall log the write and, in enforce mode, deny it, giving the reason. [example] |
| REQ-HRN-062 | The `test-first` hook shall read its mode, `observe` or `enforce`, from the `test-first` key of `agents/gate-modes.json` as it stands at the branch's merge base with `origin/main`, and run in `observe` mode, logging and allowing, when the key is missing or the file is unreadable there. [example] |
| REQ-HRN-063 | If a write matches an entry of the untracked `.test-first-bypass` file at the worktree's root (`<path-glob> -- <reason>`, one per line), then the `test-first` hook shall allow it and log the entry's reason; an entry without a reason shall allow nothing. [example] |
| REQ-HRN-064 | The `test-first` hook shall log each write it checks as one JSON line in `viewsesh/test-first.jsonl` under the worktree's git directory, holding only the time, the branch, the path relative to the repository root, the tool or the matched command pattern, the mode, the decision and any bypass reason. [example] |
| REQ-HRN-065 | `npm run verify` shall print every `test-first` log entry of the current branch that allowed a write in observe mode or by a bypass, for the pull request body's "Test changes". [example] |
| REQ-HRN-066 | If a file that `npm run agents:sync` or `npm run trace` generates is not marked `linguist-generated=true` in `.gitattributes`, then `npm run agents:sync` shall fail and name the file. [example] |
| REQ-HRN-067 | `npm run lint:instructions`, a step of `npm run check`, shall report, with file and line, each booster word and each negated opening (Design, "Plain and positive instructions") in the agent-facing files that section lists, outside quoted text, code spans, code blocks and the entries of `agents/instructions-allow.json`, and exit non-zero when it reports any (D7141-125). [example] |
| REQ-HRN-068 | When a change touches `agents/prompts/code-reviewer.md`, the code reviewer that reviews it shall run from that prompt as it stands at the change's base commit. [example] |
| REQ-HRN-069 | If an RFC whose status is Accepted or Implemented, other than RFC-0000, is named in the `rfcs` of no area rule, then `npm run agents:sync` shall fail and name the RFC. [example] |
| REQ-HRN-070 | If a claimed requirement governs wiring that runs outside the test process (a default dependency, a spawned CLI, a scheduled job or a hook) or a parser of an external tool's output (P15), and every test that proves it replaces that subject with a stand-in (an injected runner, reader or other dependency, output parsed in advance, a fixture written by hand where the real tool prints the input, or a temporary repository or environment that inherits the caller's), then the code reviewer shall fail that requirement as `BLOCKING`, naming the stand-in and the component that no test runs, whatever the RFC's test plan names, and the author shall add a test that runs that component in its real environment or against output recorded from the real tool and scrubbed (D65ce-042, D40ff-008). [example] |
| REQ-HRN-071 | If a change adds or changes a validator (code that filters, skips, refuses or truncates input, or replaces a missing value with a default) that reports nothing of what it rejects, or whose report of what it rejects, where its caller or the operator sees it, omits the item (named without record text or raw input as D7141-029 and REQ-HRN-044 require), the reason or the action, or whose report no test asserts, then the code reviewer shall report it as `BLOCKING` with its file, line and the input it drops, also when its requirement allows the drop, and the author shall add the report and a test that asserts it (D65ce-042, D40ff-008). [example] |
| REQ-HRN-072 | The code reviewer's requirement table shall give each claimed requirement a `Subject` value, `default`, `recorded` or `stand-in`, or `none` when no test proves it (a `followed` requirement, REQ-HRN-045, among them), saying how its passing tests reach the component the requirement governs, and its rule table shall hold a row for REQ-HRN-071's check (D65ce-042). [example] |
| REQ-HRN-073 | When the compliance verifier checks a change to harness code (`tools/`, hooks, workflows, scheduled jobs or scripts that run outside the test process), it shall check REQ-HRN-070's and REQ-HRN-071's conditions against each requirement the change implements and each validator it adds or changes, and report each gap as blocking with the missing test or report as its required action (D65ce-042, D40ff-008). [example] |
| REQ-HRN-074 | `npm run check` shall run a coverage check over `tools/**` (target v0.1) that runs the tests with Node's test coverage and lists each default dependency in a `src/` file (a function used as a parameter default or exported as the default of an injectable seam) that no test executes; if it lists one, then the check shall fail on Tier-3 paths and warn elsewhere, naming the file and function and directing the author to add a test that runs the default against recorded real output or in its real environment (D65ce-042, D40ff-008). [example] |
| REQ-HRN-080 | Checked-in harness permission files (`.claude/settings.json` for Claude Code and `.cursor/cli.json` for Cursor, amending D7141-089) shall include the explicit `permissions.allow` entries of Design, "Harness permissions and allow rules" (PR creation and merge, release, repository-administration including `npm run repo:settings`, and package-publishing commands, plus `mcp__github__*` in Claude Code) and no release-action deny rules other than denies of the GitHub MCP tools that create or edit pull requests (D65ce-021; [RFC-0016](0016-change-delivery-lifecycle.md) REQ-DLV-022), while preserving credential-read denies (RFC-0004 REQ-SEC-155, REQ-SEC-164) and relying on server-side protections and token RBAC (RFC-0008 REQ-BLD-116), with Antigravity following the same allow intent without a checked-in `permissions.allow` file under turbo mode; if a required allow entry is missing, or a release-action deny entry other than those pull request tool denies is present, in `.claude/settings.json` or `.cursor/cli.json`, then a repository check shall exit non-zero, name the file and each missing or conflicting rule, and direct the author to restore the documented `permissions.allow` entries and remove the conflicting denies before merge. Target v0.0. (D717a-002, D717a-003, D717a-004, D65ce-021, D40ff-008) [example] |
| REQ-HRN-081 | When a gate's count reaches its `decide-after` threshold or the date in its `decisions.<gate>.decide-by` field (`YYYY-MM-DD`, UTC) arrives, whichever comes first, `npm run gates:review -- --issues` shall open an issue titled `Gate decision due: <gate>`, or comment on the open issue with that title, whose body names the count, the commits or runs counted, the `decide-by` date, the predetermined action, the owner and the due date seven days after the issue opened; below the threshold and before the date, it shall open and comment on none; if it cannot read a gate's entry or a GitHub API call fails, then it shall exit non-zero, name the gate and the failed step, and direct the operator to fix the entry or rerun `npm run gates:review -- --issues`, so the `gate-review` run shows the cause. Target v0.0. ([RFC-0016](0016-change-delivery-lifecycle.md) REQ-DLV-061; D65ce-029, D40ff-008) [example] [environment] |
| REQ-HRN-082 | If a gate of `agents/gate-modes.json` (such as `test-first` and `mutation`) whose mode is `observe` lacks, under `decisions`, a `since` that names a commit on `main`, a `decide-after` that names one trigger of Design, "Gate decisions" with a positive count, or a `decide-by` that is a valid `YYYY-MM-DD` date, then `npm run agents:sync` shall fail, name the gate and each missing or invalid field, and direct the author to add it to `agents/gate-modes.json`. Target v0.0. ([RFC-0016](0016-change-delivery-lifecycle.md) REQ-DLV-061; D65ce-029, D40ff-008) [example] |
| REQ-HRN-171 | Each credential deny rule in a checked-in permission file shall be written in a form that every supported harness reading that file enforces (for `.claude/settings.json`, Claude Code and the Cursor agent CLI 2.x); if a rule's form is one that a harness reading its file does not enforce, then, while that harness's harness file declares the form as a gap in its `permissions` cell with its compensating control recorded in that harness's RFC, RFC-0014's permission-example test (`REQ-HRN-161`) shall report the rule as information naming the harness and the gap, and once that gap is no longer declared, that test shall fail, naming the file, the rule and the harness, and direct the author to add a form that harness enforces beside it once a probe shows the added form leaves the other harnesses' matching intact, or, until such a probe passes, to declare the gap and its compensating control in that harness's RFC and harness file. Target v0.1. (RFC-0004 REQ-SEC-155, D65ce-035, D40ff-008) [example] |
| REQ-HRN-172 | `.claude/settings.json`, the checked-in permission file read by Claude Code and the Cursor agent CLI 2.x, shall include every documented `permissions.allow` entry of Design, "Harness permissions and allow rules" (PR creation and merge, release, repository administration including `npm run repo:settings`, package publishing and `mcp__github__*`) and zero release-action deny rules other than `RFC-0016 REQ-DLV-022`'s GitHub MCP pull-request tool denies, while preserving credential-read denies (`RFC-0004 REQ-SEC-155`, `164`), Antigravity's turbo-mode allow intent and `credential-guard --via agy` (`REQ-HRN-274`), and existing Codex credential restrictions without new permission grants (`D2882-026`, `D2882-032`), and retiring legacy `.cursor/cli.json` (`D65ce-035`; keeping unevaluated Cursor editor outputs under `D65ce-066`; folds `#201` proposal `REQ-HRN-170` and reconciles `#275` item 7 against active `REQ-HRN-080`); if a required allow entry is missing, a disallowed release-action deny is present, `.cursor/cli.json` exists, or a required Antigravity or Codex credential protection is removed without a verified replacement, then the repository permission check shall exit non-zero, name each missing, conflicting or leftover rule or file, and direct the author to restore the documented permissions, preserve credential controls and delete `.cursor/cli.json` before merge. Target v0.1. (D717a-002, D717a-003, D717a-004, D65ce-021, D65ce-035, D65ce-066, D2882-026, D2882-032, D40ff-008) [example] |
| REQ-HRN-173 | Agents and delegation workflows shall select required reading from mission objectives, governing material, dependencies and proof before measuring cumulative volume, pass inherited selections, treatment, corrections and recovery duties recursively to every descendant (`Df9cf-052`), use character totals only for planning while preserving physical delivery limits (`REQ-HRN-276`, and `Df9cf-051`'s temporary 405,000-character compatibility limit for `session-commander` under `REQ-HRN-254`), omit reading checksums and byte counts from reading manifests (`Df9cf-047`), and answer questions about existing context from that context alone distinguishing complete, partial, missing and uncertain sources (`Df9cf-048`); if any required read is truncated or exceeds capacity, then the agent shall report the truncation or gap, re-read missing ranges in smaller batches or obtain sufficient context capacity and request direction when the full set exceeds capacity, and resume dependent work only after recovery. Target v0.0. (D2432-003, Df9cf-036, Df9cf-047, Df9cf-048, Df9cf-051, Df9cf-052, D40ff-008) [example] [environment] |
| REQ-HRN-174 | As a narrow exception to the reviewer-only generated subagent design, `agents/` shall hold `agents/skills/hook-writer/SKILL.md`, `agents/profiles/hook-writer.md` and `agents/prompts/hook-writer.md`, and `npm run agents:sync` shall generate native `hook-writer` agent definitions across Claude Code, Antigravity, Cursor agent CLI 2.x and Codex (`CC`, `AG`, `CU`, `CD`) with separate launch evidence on each surface; if any source or generated artifact is missing, out of sync or fails native launch verification on a supported surface, then `npm run agents:sync -- --check` or qualification shall fail, naming the artifact or surface and directing the author to restore the source, run `npm run agents:sync` or repair and retest the native definition before activation. Target v0.0. (Df9cf-038, Df9cf-062, D40ff-008) [example] [environment] |
| REQ-HRN-175 | All fourteen area rules and the Markdown rule shall migrate to the `area-context` hook (planned `RFC-0025`, `#354`), preserving references, selectors, invariants, checks and active-area retention across compaction while delivering verified guidance before the first write without denying or forcing a retry solely for late guidance, and the static `area-rules` category and legacy static delivery paths shall retire only after verified replacement on each supported surface and complete consumer migration (`REVIEW.md`, `rule-checks.md` and `agents:sync`); if a regression or late-guidance gap occurs on any surface, then the owner shall report the gap, assign a retest and restore the verified prior delivery route until replacement proof passes. Target v0.0. (D2432-005, D2432-008, Df9cf-041, Df9cf-059, D40ff-008) [example] [environment] |
| REQ-HRN-176 | The repository shall restore `tools/AGENTS.md` (at most 40 lines per `REQ-HRN-002`) and `tools/CLAUDE.md` importing `@AGENTS.md` (`REQ-HRN-003`) and verify both file presence and native delivery/receipt on each supported harness (`#356`); while either file is absent or its receipt remains unverified on a surface, guide checks and qualification shall report the missing proof and direct agents working in `tools/` to apply the root `AGENTS.md` and matching area rules until restoration and receipt pass. Target v0.0. (D2432-010, D40ff-008) [example] [environment] |
| REQ-HRN-177 | While the eight hook obligation changes of Design, "Hook transitions to Phase 8" (`REQ-HRN-026`/`287`, `056`, `255`/`279`, `290`/`291` and `292`) transition to planned Phase 8 per-hook RFCs (`0024` to `0035`, `Df9cf-040`), the existing Accepted rows in RFC-0005 shall remain intact pending Phase 8 adoption, and each replacement contract shall preserve every retained clause named in that table (`#354`, `#355`); if a Phase 8 migration omits a retained clause or retires an existing hook path before verified replacement and consumer migration pass on each target surface, then compliance verification shall fail blocking, naming the omitted clause or unverified surface and directing the author to restore the clause or keep the verified legacy path active. Target v0.0 (architecture, `0024`, `0025`) / v0.1 (remaining migrations). (D2432-004, D2432-006, D2432-007, D2432-008, Df9cf-039, Df9cf-042, D40ff-008) [example] |
| REQ-HRN-178 | When a change implements a Proposed RFC requirement whose proof is assigned to a sibling mission, the code reviewer's requirement table (`REQ-HRN-045`, `072`) shall admit the `followed` result naming the responsible mission and outstanding proof, neither passing nor failing the requirement and leaving P8 and feature-status rules intact; if a reviewer marks such a requirement `followed` without naming the sibling mission and outstanding proof, or counts `followed` as passing proof, then compliance verification shall fail blocking and direct the reviewer to record the responsible mission and gap or mark the requirement failed. Target v0.0. (D2882-008, D40ff-008) [example] |
| REQ-HRN-179 | `agents/` shall hold canonical `agents/skills/rfc-reviewer/SKILL.md` (`target-version: v0.0`), `agents/profiles/rfc-reviewer.md` (body at most 2,000 characters per `REQ-HRN-252`) and `agents/prompts/rfc-reviewer.md`, and `npm run agents:sync` shall generate native `rfc-reviewer` subagents embedding the profile body across `.claude/agents/rfc-reviewer.md` (`disallowedTools: [Edit, Write, NotebookEdit]`), `.cursor/agents/rfc-reviewer.md` (`readonly: true`), `.agents/agents/rfc-reviewer.md` (`tools: [read_file, run_command, send_message]`) and `.codex/agents/rfc-reviewer.toml` plus synced skills; if any canonical `rfc-reviewer` source or generated artifact is missing or drifts in an [enrolled repository](#rfc-reviewer), then `npm run agents:sync -- --check` shall exit non-zero naming the file and directing restoration or `npm run agents:sync`. Target v0.0. (D8326-016, D40ff-008) [example] |
| REQ-HRN-180 | The shared PR-body parser (`tools/ci/src/pr-body.ts`) shall parse `## RFC review` verdict blocks (`rfcReviewBlocks`), mechanical exemptions and near-match headings (`rfcReviewNearMatch`) per [RFC-0000's normative grammar](0000-rfc-process.md#independent-rfc-review) without expanding the six frozen `REQUIRED_SECTIONS`, and `tools/md-lint/src/pr-review-check.ts` (`checkPrRfcReview`, `--rfc-only` and default mode in [enrolled repositories](#rfc-reviewer) alongside `ci:doc-review` and `pr:preflight`) plus `.github/PULL_REQUEST_TEMPLATE.md` shall enforce `RFC-0000 REQ-GOV-020` on added, deleted, status-changed and substantively amended `rfcs/NNNN-*.md` files (rejecting `EXEMPT: mechanical` on added, deleted, `- Status:`, `\| REQ-* \|` or diff-less `--files` checks without `--range`, while reporting malformed blocks and invalid exemptions without quoting raw PR text per `REQ-HRN-071` and keeping near-match heading hints on `REQ-DLV-011`); if a triggered PR omits a passing `## RFC review` block or presents a non-zero blocker/unresolved count or invalid exemption, then the check shall exit non-zero naming the triggering RFC paths and exact remediation. Target v0.0. (D8326-016, D40ff-008) [example] |
| REQ-HRN-181 | Each generated native `rfc-reviewer` subagent across Claude Code, Cursor agent CLI 2.x, Antigravity and Codex (`CC`, `CU`, `AG`, `CD`) shall pass separate native read-only launch verification on its target surface (with caller `git status` verification compensating for harnesses lacking native shell sandboxing per [RFC reviewer](#rfc-reviewer)), and whenever a pull request edits `agents/prompts/rfc-reviewer.md`, `agents/profiles/rfc-reviewer.md` or `agents/skills/rfc-reviewer/SKILL.md`, callers shall execute the base commit's copy of all three files (mirroring `REQ-HRN-068`, `267`), applying the bootstrap disclosure rule in [RFC reviewer](#rfc-reviewer) only when the base commit predates `rfc-reviewer`; if native launch verification fails, an unauthorized edit lands during review, or a non-bootstrap PR evaluates modified `rfc-reviewer` sources from head instead of base, then qualification or review audit shall fail blocking, naming the surface or file and directing repair, base-commit re-execution and retest. Target v0.0. (D8326-016, D2882-024, D40ff-008) [example] [environment] |
| REQ-HRN-250 | `agents/profiles/` shall hold one context profile for each profile of Design, "Context profiles", each a Markdown file whose frontmatter gives `profile` (equal to its file name), `description`, `read-full`, `search` and `budget` (in characters), and whose body holds its reading instructions. [example] |
| REQ-HRN-251 | If a profile's `read-full` or `search` names a file or heading that does not exist, or a placeholder that Design, "Context profiles" does not define, then `npm run agents:sync` shall fail and name the profile and the entry. [example] |
| REQ-HRN-252 | If a profile's body is longer than 2,000 characters, then `npm run agents:sync` shall fail and name the profile. [example] |
| REQ-HRN-253 | `npm run agents:sync` shall generate `docs/engineering/context-profiles.md`, listing for each profile the files of each layer of Design, "Context profiles", with each file's size in characters and the read-in-full total, resolving `code-agent` once per area rule and `rfc-writer` once per RFC, and stating the room each total leaves under its budget. [example] |
| REQ-HRN-254 | If the read-in-full total of a profile, or of one of its resolutions, exceeds its `budget`, then `npm run agents:sync` shall fail and print each file it counted with its size. [example] |
| REQ-HRN-255 | When a Claude Code subagent starts, the `subagent-context` hook shall add to its context, in under 2,000 characters, the paths of the design principles, the decision log, the RFC index, `docs/engineering/rfc-summary.md`, `REVIEW.md`, `agents/rules/`, `agents/profiles/` and `docs/engineering/context-profiles.md`; that the area rule of each path holds that area's RFCs, decisions and invariants; and, when the subagent's type is a profile ID, that profile's path. [example] |
| REQ-HRN-256 | Superseded by REQ-HRN-291 (v1.15). When an agent session starts, the `session-context` hook shall also print each profile's ID, path and read-in-full total, as `docs/engineering/context-profiles.md` gives them, within REQ-HRN-010's 10,000 characters. [example] |
| REQ-HRN-257 | Superseded by REQ-HRN-283 (v1.10). `npm run agents:sync` shall generate the Claude Code and Cursor `code-reviewer` and `doc-reviewer` subagents with the body of the profile of the same ID after their saved prompt. [example] |
| REQ-HRN-258 | `npm run agents:sync` shall generate `docs/engineering/rfc-summary.md` with one entry per RFC of the RFC index, in number order, holding the fields of Design, "RFC summary". [example] |
| REQ-HRN-259 | If an RFC lacks a part that Design, "RFC summary" requires for its entry, then `npm run agents:sync` shall fail and name the RFC and the part. [example] |
| REQ-HRN-260 | If an entry of `docs/engineering/rfc-summary.md` is longer than 3,500 characters, or the whole file longer than 40,000, then `npm run agents:sync` shall fail and print the size of each entry. [example] |
| REQ-HRN-261 | `agents/rules/` shall hold the area rule `rfcs.md`, whose `paths` is `rfcs/**` and whose `read-first` and invariants are those Design, "Area rules" gives it. [example] |
| REQ-HRN-262 | Superseded by REQ-HRN-082 (v1.17). If a gate of `agents/gate-modes.json` (`test-first`, `mutation`) whose mode is `observe` lacks, under `decisions`, a `since` that names a commit on `main` or a `decide-after` that names one trigger of Design, "Gate decisions" with a positive count, then `npm run agents:sync` shall fail and name the gate. [example] |
| REQ-HRN-263 | `npm run gates:review` shall count, for each gate whose mode is `observe`, the events of its trigger on `main` after its `since` commit (Design, "Gate decisions"), and print each gate's count and threshold. [example] |
| REQ-HRN-264 | Superseded by REQ-HRN-081 (v1.17). When a gate's count reaches its `decide-after` threshold, `npm run gates:review -- --issues` shall open an issue titled `Gate decision due: <gate>`, or comment on the open issue with that title, whose body names the count, the commits or runs counted, the predetermined action, the owner and the due date seven days after the issue opened; below the threshold, it shall open and comment on none. [example] |
| REQ-HRN-265 | If the root `AGENTS.md`, the root `CLAUDE.md` or `docs/design-principles.md` holds more than one version entry (a paragraph that starts `v<major>.<minor>`), or `docs/design-principles.md` does not link `docs/design-principles-history.md`, then `npm run agents:sync -- --check` shall fail and name the file. [example] |
| REQ-HRN-266 | If a change touches `agents/prompts/`, `agents/rules/`, `agents/skills/`, `agents/profiles/`, `agents/hard-rules.json`, `agents/gate-modes.json` or `REVIEW.md`, then the code reviewer shall name each such file in its verdict block's `NON-BLOCKING` line as a rules change reviewed with the base copy. [example] |
| REQ-HRN-267 | When a change touches `agents/profiles/code-reviewer.md`, the code reviewer that reviews it shall run with that profile as it stands at the change's base commit. [example] |
| REQ-HRN-268 | `npm run agents:sync` shall generate `.agents/rules/design-principles.md` with YAML frontmatter (`trigger: always_on`, `description`) and a body equal to `docs/design-principles.md`, its links rewritten relative to the repository root, leaving root `AGENTS.md` unchanged for Claude Code and Cursor (D40ff-001, D7141-048). [example] |
| REQ-HRN-269 | `npm run agents:sync` shall generate each rule of `agents/rules/` into `.agents/rules/<name>.md` with YAML frontmatter `trigger: model_decision` and a `description` naming the rule's `paths` (since `trigger: glob` did not inject in `agy` 1.5.28) (D40ff-001). [example] |
| REQ-HRN-270 | `npm run agents:sync` shall generate each skill directory `agents/skills/<name>/` into `.agents/skills/<name>/` so Antigravity discovers project skills alongside `.claude/skills/` (D40ff-001). [example] |
| REQ-HRN-271 | `npm run agents:sync` shall generate `.agents/agents/doc-reviewer.md`, `.agents/agents/code-reviewer.md` and `.agents/agents/compliance-verifier.md` from `agents/prompts/`, each with YAML frontmatter (`name`, `description`, `model: inherit` and the explicit `tools` allowlist of Design, "Antigravity subagents"), followed by its matching profile body where one exists (D40ff-001, D40ff-010). [example] |
| REQ-HRN-272 | Superseded by REQ-HRN-286 (v1.14). `npm run agents:sync` shall generate `.agents/hooks.json` with two named top-level blocks, `"viewsesh-credential-guard"` (`PreToolUse` `credential-guard`) and `"viewsesh-harness"` (`SessionStart`, `PreToolUse` `corpus-guard` and `test-first`, `PostToolUse` `format-on-edit`, `Stop` `check-on-stop`), each invoking `node ../tools/agent-hooks/src/<hook>.ts --via agy` relative to `.agents/` (Antigravity's hook working directory) with bare commands and no POSIX shell syntax so they run under both `sh -c` and `cmd /c` (D40ff-001). [example] |
| REQ-HRN-273 | Superseded by REQ-HRN-287 (v1.14). When invoked with `--via agy`, each hook shall normalize Antigravity's camelCase stdin payload (`hookEventName`, `toolCall`, `conversationId`, `rootConversationId`, `cwd`, `modelName`, `fullyIdle`, `continuationActive`, `result`) into the shared hook shape and emit only documented Antigravity protojson keys: `PreToolUse` denials as exit 0 with `{"decision":"deny","reason":"..."}`, `SessionStart` via `injectSteps`, `PostToolUse` findings via `overwriteResult` (preserving the original `result`), and `Stop` blocks as `{"decision":"continue","reason":"..."}` only when `fullyIdle` is true and `continuationActive` is false (D40ff-001). [example] |
| REQ-HRN-274 | When invoked with `--via agy` on `PreToolUse`, `corpus-guard` (for `write_file\|edit_file`) and `credential-guard` (for `read_file\|run_command\|call_mcp_tool\|mcp_.*`, enforcing RFC-0004 REQ-SEC-164; explicitly exempting `credential-guard --via agy` from REQ-HRN-012's fail-open clause for other hooks) shall wrap execution in a top-level error handler that prints exit-0 `{"decision":"deny","reason":"..."}` naming the internal error (without raw input, emails or home paths per REQ-HRN-039 and 044) and directing the operator to inspect the hook and run `npm run check` before continuing, because Antigravity workspace hooks fail open on non-zero exit codes (D40ff-001, D40ff-008). [example] |
| REQ-HRN-275 | Superseded by REQ-HRN-289 (v1.15). If the always-loaded context set of Claude Code, Cursor or Antigravity (Design, "Always-loaded text") exceeds the 24,000-character soft budget, then `npm run agents:sync -- --check` shall exit non-zero, print each counted file with its character count, and state the three allowed remediation actions (move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and update the budget in this RFC and RFC-0014), never silently dropping principles (D40ff-005, D40ff-008). [example] |
| REQ-HRN-276 | If any generated file under `.agents/rules/` exceeds 24,000 bytes (Antigravity's per-file silent truncation limit), then `npm run agents:sync -- --check` shall exit non-zero, print the file and its byte count, and direct the author to move detail into an area rule or RFC so Antigravity never truncates the rule silently (D40ff-001, D40ff-008). [example] |
| REQ-HRN-277 | Superseded by REQ-HRN-284 (v1.10). `agents/prompts/` shall hold `compliance-verifier.md` and `rfc-writer.md` as saved prompts (deferring new skills until later, D40ff-010). [example] |
| REQ-HRN-278 | If a pull request changes a file under `rfcs/`, `docs/decisions.md`, `docs/design-principles.md`, `**/AGENTS.md` or `agents/`, then CI shall fail unless the pull request body records a `compliance-verifier.md` verdict block (Design, "Compliance verifier and RFC writer prompts") with `VERDICT: pass`, printing the triggering paths and directing the author to resolve blocking findings, run an independent check with `agents/prompts/compliance-verifier.md` and record a passing verdict block in the pull request body (D40ff-010, D40ff-008). [example] |
| REQ-HRN-279 | When an Antigravity subagent starts (`SessionStart` with `conversationId !== rootConversationId`), `session-context --via agy` shall inject via `injectSteps` (`systemMessage`), in under 2,000 characters, the fixed paths and area-rule notice of REQ-HRN-255 (facts only per REQ-HRN-056, omitting `session-context`'s top-level progress summary and omitting `agent_type` profile lookup because Antigravity `SessionStart` carries no agent-type field) (D40ff-001). [example] |
| REQ-HRN-280 | If a source rule under `agents/rules/` lacks valid YAML frontmatter or `paths` needed to generate `.agents/rules/<name>.md` (REQ-HRN-269), then `npm run agents:sync` shall exit non-zero, naming the rule and directing the author to restore the missing frontmatter fields before syncing (D40ff-001, D40ff-008). [example] |
| REQ-HRN-281 | `npm run agents:sync` shall generate `compliance-verifier` as a read-only subagent in `.claude/agents/compliance-verifier.md` and `.cursor/agents/compliance-verifier.md` with the read-only frontmatter of Design, "Compliance verifier and RFC writer prompts", alongside `.agents/agents/compliance-verifier.md` (REQ-HRN-271) (D40ff-010). [example] |
| REQ-HRN-282 | Superseded by REQ-HRN-080 (v1.17). Checked-in harness permission files (`.claude/settings.json` for Claude Code and `.cursor/cli.json` for Cursor, amending D7141-089) shall include the explicit `permissions.allow` entries of Design, "Harness permissions and allow rules" (PR creation and merge, release, repository-administration including `npm run repo:settings`, and package-publishing commands, plus `mcp__github__*` in Claude Code) and no release-action deny rules, while preserving credential-read denies (RFC-0004 REQ-SEC-155, REQ-SEC-164) and relying on server-side protections and token RBAC (RFC-0008 REQ-BLD-116), with Antigravity following the same allow intent without a checked-in `permissions.allow` file under turbo mode; if a required allow entry is missing or a release-action deny entry is present in `.claude/settings.json` or `.cursor/cli.json`, then a repository check shall exit non-zero, name the file and each missing or conflicting rule, and direct the author to restore the documented `permissions.allow` entries and remove release-action denies before merge (D717a-002, D717a-003, D717a-004, D40ff-008). [example] |
| REQ-HRN-283 | `npm run agents:sync` shall generate `code-reviewer` and `doc-reviewer` subagents with the body of the matching profile after their saved prompt across all supported harnesses (`.claude/agents/`, `.cursor/agents/` and, alongside REQ-HRN-271, `.agents/agents/`); if any generated reviewer subagent omits its profile body, then `npm run agents:sync -- --check` shall exit non-zero, name the file and direct the author to run `npm run agents:sync` before committing (D717a-003, D40ff-008). [example] |
| REQ-HRN-284 | `agents/prompts/` shall hold `compliance-verifier.md` and `rfc-writer.md` as saved prompts, and `agents/skills/` shall schedule high-leverage repository skills with explicit `v0.0` or `v0.1` target versions and no unversioned deferred bucket (amending D40ff-010); if either required saved prompt is missing from `agents/prompts/`, then `npm run agents:sync -- --check` shall exit non-zero, name the missing file and direct the author to restore it before syncing (D717a-005, D717a-006, D40ff-008). [example] |
| REQ-HRN-285 | Checked-in harness hook configurations (`.claude/settings.json`, `.cursor/hooks.json` and `.agents/hooks.json`) shall wire no `Stop` or `stop` `check-on-stop` hook and run neither `npm run check` nor unit tests on turn-end `Stop` hooks (full `npm run check` stays enforced by `lefthook` `pre-push` and CI, while `PostToolUse` `format-on-edit`, `PreToolUse` `corpus-guard` and `lefthook` `pre-commit` stay active); if any checked-in hook file configures a `Stop` or `stop` hook invoking `check-on-stop.ts` or running `npm run check`, then the repository hook check shall exit non-zero, name the file and offending entry, and direct the author to remove the `Stop` entry (or run `npm run agents:sync` for `.agents/hooks.json`) before merge (D717a-018, D40ff-008). [example] |
| REQ-HRN-286 | `npm run agents:sync` shall generate `.agents/hooks.json` with two named top-level blocks, `"viewsesh-credential-guard"` (`PreToolUse` `credential-guard`) and `"viewsesh-harness"` (`SessionStart` `session-context`, `PreToolUse` `corpus-guard` and `test-first`, `PostToolUse` `format-on-edit`) and zero `Stop` hooks, each invoking `node ../tools/agent-hooks/src/<hook>.ts --via agy` relative to `.agents/` (Antigravity's hook working directory) with bare commands and no POSIX shell syntax so they run under both `sh -c` and `cmd /c`; if `.agents/hooks.json` is missing, lacks either block, contains a `Stop` hook, or uses shell syntax or unresolvable script paths, then `npm run agents:sync -- --check` or the repository hook check shall exit non-zero, name the file and defect, and direct the author to run `npm run agents:sync` before merge (D40ff-001, D717a-018, D40ff-008). [example] |
| REQ-HRN-287 | When invoked with `--via agy`, each hook shall normalize Antigravity's camelCase stdin payload (`hookEventName`, `toolCall`, `conversationId`, `rootConversationId`, `cwd`, `modelName`, `result`) into the shared hook shape and emit only documented Antigravity protojson keys: `PreToolUse` denials as exit 0 with `{"decision":"deny","reason":"..."}`, `SessionStart` via `injectSteps`, and `PostToolUse` findings via `overwriteResult` (preserving the original `result`); if an Antigravity hook command in `.agents/hooks.json` omits `--via agy`, then the repository hook check shall exit non-zero, name the offending hook entry, and direct the author to run `npm run agents:sync` before merge (D40ff-001, D717a-018, D40ff-008). [example] |
| REQ-HRN-288 | Superseded by REQ-HRN-292 (v1.15). When a top-level agent session starts in a repository containing `package-lock.json`, `session-context` shall verify `node_modules/` presence and compare `package-lock.json` against `node_modules/.package-lock.json` in under 10 ms (ignoring the root `""` entry and uninstalled optional platform entries in `package-lock.json`); if `node_modules/` or `node_modules/.package-lock.json` is missing, unreadable or stale relative to `package-lock.json`, then `session-context` shall emit one factual status line naming the condition and directing the agent to run `npm ci` (staying within REQ-HRN-010's 10,000-character cap and REQ-HRN-056's facts-only rule, and emitting no dependency status line when dependencies match or `package-lock.json` is absent; on an unexpected I/O error the hook reports a sanitized stderr message and fails open per REQ-HRN-012 and REQ-HRN-044) (D717a-019, D40ff-008). [example] |
| REQ-HRN-289 | If the always-loaded context set of Claude Code, Cursor or Antigravity (Design, "Always-loaded text") exceeds the 36,000-character soft budget, then `npm run agents:sync -- --check` shall exit non-zero, print each counted file with its character count, and state the three allowed remediation actions (move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and update the budget in this RFC and RFC-0014), never silently dropping principles (D40ff-005, D40ff-008, D65ce-011). [example] |
| REQ-HRN-290 | When an agent session starts, the context hook shall print the failing features from `docs/features.json` and the latest `docs/progress.md` entry, in under 15,000 characters and without repeating instruction files; if that text would reach 15,000 characters, then the hook shall cut it to fit and end it with a truncation marker (D65ce-011, D40ff-008). [example] |
| REQ-HRN-291 | When an agent session starts, the `session-context` hook shall also print each profile's ID, path and read-in-full total, as `docs/engineering/context-profiles.md` gives them, within REQ-HRN-290's 15,000 characters (D65ce-011). [example] |
| REQ-HRN-292 | When a top-level agent session starts in a repository containing `package-lock.json`, `session-context` shall verify `node_modules/` presence and compare `package-lock.json` against `node_modules/.package-lock.json` in under 10 ms (ignoring the root `""` entry and uninstalled optional platform entries in `package-lock.json`); if `node_modules/` or `node_modules/.package-lock.json` is missing, unreadable or stale relative to `package-lock.json`, then `session-context` shall emit one factual status line naming the condition and directing the agent to run `npm ci` (staying within REQ-HRN-290's 15,000-character cap and REQ-HRN-056's facts-only rule, and emitting no dependency status line when dependencies match or `package-lock.json` is absent; on an unexpected I/O error the hook reports a sanitized stderr message and fails open per REQ-HRN-012 and REQ-HRN-044) (D717a-019, D65ce-011, D40ff-008). [example] |
| REQ-HRN-306 | If, when `npm run check:leaks -- --after` runs (RFC-0008 REQ-BLD-216), `<git-common-dir>/agent-attestation/` holds a file, other than a macOS `.DS_Store` or `._*` file (D65ce-036), whose name is not a lowercase RFC 9562 UUID followed by `.json`, or whose UUID is a test pattern (its first group `00000000`), then the check shall exit 1 naming each such file with the command that removes it, for the session commander to run at once after checking that the file holds no live session's values (note 65ce-22, P3; D65ce-051, D40ff-008). [example] |
| REQ-HRN-307 | When `npm run check:leaks -- --after` runs, it shall report as information the `<UUID>.json` files in `<git-common-dir>/agent-attestation/` last modified more than 30 days before the run, with their count and the names of up to ten, without changing its exit status and without deleting any of them (note 65ce-22, P3; D65ce-051). [example] |

## Design

### Layout

RFC-0005 owns shared harness capabilities across Claude Code, Cursor agent
CLI 2.x, Antigravity and Codex (`D2882-001`, `D65ce-035`, `Df9cf-039`).
Evaluation lives in [RFC-0014](0014-harness-evaluation.md), shared harness
and hook lifecycles, templates, artifact matrix and qualification live in
[RFC-0017](0017-harness-engineering.md), native surface mechanics live in
[RFC-0023](0023-harness-codex.md) and planned Phase 9 RFCs (`0018` to
`0020`), and individual hook contracts live in planned Phase 8 RFCs (`0024`
to `0035`, `Df9cf-040`, S4, S5).

Keep `AGENTS.md` and shared sources canonical. For each native output
give the generator an owner, an input and an expected path independent
of the evaluation registry. Verify the generated file and exercise that
file in a clean project. The three destinations named in REQ-HRN-283
remain in force. [RFC-0023](0023-harness-codex.md#artifact-delivery)
extends the same prompt and profile contract to Codex TOML reviewers.
Codex reuses the existing shared skills. Its command rules govern
execution. Path instructions come from the area rules.

| Path | Content | Edited by hand |
| ------ | --------- | ---------------- |
| `AGENTS.md` | Canonical guide for all agents | yes |
| `CLAUDE.md` | `@AGENTS.md` plus Claude Code specifics | yes |
| `docs/design-principles.md` | Principles, imported by the root `AGENTS.md` and `CLAUDE.md` (D7141-048); its latest version entry only (REQ-HRN-265) | yes |
| `docs/design-principles-history.md` | The principles' earlier version entries, newest first (REQ-HRN-265) | yes |
| `<dir>/AGENTS.md`, `<dir>/CLAUDE.md` | Directory guides for `packages/core`, `packages/cli`, `apps/desktop`, `tools` (restoration and receipt tracked under `REQ-HRN-176`, `#356`, `D2432-010`), `fixtures`, `rfcs`, `docs` | yes |
| `agents/rules/*.md` | Source of path-scoped rules (`description`, `paths`): the area rules (REQ-HRN-046), `rfcs.md` among them (REQ-HRN-261), and the Markdown file-type rule; migrating to `area-context` (`REQ-HRN-175`, planned `RFC-0025`) | yes |
| `agents/profiles/*.md` | Source of the context profiles (REQ-HRN-250), including `hook-writer.md` (`REQ-HRN-174`) and `rfc-reviewer.md` (`REQ-HRN-179`) | yes |
| `agents/hard-rules.json` | The ID and check of each hard rule of the root `AGENTS.md` (REQ-HRN-051) | yes |
| `agents/skills/<name>/` | Source of project skills (REQ-HRN-058, 284), including `hook-writer/` (`REQ-HRN-174`) and `rfc-reviewer/` (`REQ-HRN-179`) | yes |
| `agents/gate-modes.json` | The mode, `observe` or `enforce`, of the `test-first` hook (REQ-HRN-062) and of RFC-0008's `mutation` job, and each gate's decision trigger and due date (REQ-HRN-082) | yes |
| `agents/deny-examples.json` | Calls each credential deny rule denies and allows and each checked-in `permissions.allow` rule allows ([RFC-0014](0014-harness-evaluation.md) REQ-HRN-202, `161`) | yes |
| `agents/instructions-allow.json` | Allowed exceptions to `lint:instructions`, each with a reason (REQ-HRN-067) | yes |
| `agents/prompts/*.md` | Saved prompts: `doc-reviewer.md`, `code-reviewer.md`, `compliance-verifier.md`, `rfc-writer.md` (D40ff-010, REQ-HRN-284), `hook-writer.md` (`REQ-HRN-174`) and `rfc-reviewer.md` (`REQ-HRN-179`) | yes |
| `.claude/rules/*.md`, `.claude/agents/*.md`, `.claude/skills/`, `.cursor/rules/*.mdc`, `.cursor/agents/*.md`, `.agents/rules/*.md`, `.agents/agents/*.md`, `.agents/skills/`, `.agents/hooks.json`, `.codex/agents/*.toml`, `REVIEW.md`, `docs/engineering/rule-checks.md`, `docs/engineering/context-profiles.md`, `docs/engineering/rfc-summary.md` | Generated by `tools/agent-sync` | no |
| `.gitattributes` | Marks every generated file `linguist-generated=true` (REQ-HRN-066), beside RFC-0008's line-ending rules | yes |
| `.test-first-bypass` | A worktree's bypass entries for the `test-first` hook (REQ-HRN-063); git-ignored, never committed | yes |
| `.claude/settings.json` | Hook wiring, `permissions.deny` rules for credential reads (RFC-0004 REQ-SEC-155, D7141-064; `REQ-HRN-171`) and explicit `permissions.allow` entries for PR, release, repository-administration and package-publishing actions, with no release-action denies besides the GitHub MCP pull-request tool denies of RFC-0016 REQ-DLV-022 (`REQ-HRN-080`, `REQ-HRN-172`, RFC-0008 REQ-BLD-116, D717a-002, D717a-004), shared by Claude Code and Cursor agent CLI 2.x | yes |
| `.cursor/hooks.json` | Cursor hook wiring | yes |
| `.cursor/cli.json` | Legacy agent CLI 1.x permissions (`REQ-HRN-080`); scheduled for removal under `REQ-HRN-172` (`D65ce-035`, `#308`, `#309`) | yes |
| `.cursorignore` | Workspace files the Cursor editor and the agent CLI 1.x do not read: the credential names | yes |
| `.claude/workflows/doc-review.js` | Runs the doc reviewer over many files in parallel | yes |
| `tools/agent-hooks/` | Hook implementations and tests | yes |
| `tools/agent-sync/` | Generator and tests | yes |
| `tools/agent-gates/` | `npm run gates:review` and its tests (REQ-HRN-263, 081) | yes |
| `tools/md-lint/` | markdownlint wrapper, `lint:dupes`, `lint:instructions` and the PR-body review check | yes |
| `tools/harness-eval/` | The evaluation tiers and their cases ([RFC-0014](0014-harness-evaluation.md)) | yes |
| `.guard-allow` | Corpus guard exceptions, each with a reason (REQ-HRN-038) | yes |

What `.claude/settings.json`, `.cursor/cli.json`, `.cursorignore` and
`.agents/hooks.json` deny, what they miss and how the maintainer bypasses
them: [credential deny rules](../docs/engineering/credential-deny-rules.md).
What they allow and how server-side controls bound those actions: "Harness
permissions and allow rules".

Directory guides say how to work in a directory; the guides of
`packages/core`, `packages/cli` and `apps/desktop` carry REQ-HRN-004's
methodology pointer. Path-scoped rules are the area rules ("Area
rules"), one of which covers tests and fixtures, and one file-type rule
for Markdown (`**/*.md`). Each rule and guide holds its own text, once
(D7141-021).

Naming (D7141-036): Cursor is the product its vendor calls Grok Build; the
agent CLI is its command-line tool. Version 1.x is the legacy `agent`
command; 2.x is the new `grok` terminal that reads `.grok/`. The 2.x
installer re-links `agent` to 2.x
([mission 7141-20](../docs/research/7141-20-agentcli2-format.md), section 8).

How each tool reads these files
([mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
[mission 7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md),
[mission 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md)):

- Claude Code imports `@AGENTS.md`. Cursor applies every `CLAUDE.md` it
  loads, whatever its frontmatter, reads `AGENTS.md` itself and treats
  `@AGENTS.md` as a pointer, not an import. So `CLAUDE.md` lines must be
  harmless to other agents, and the principles reach Cursor through a
  generated always-apply rule (REQ-HRN-027). Claude Code loads a file once
  even when `CLAUDE.md` imports it directly and through `@AGENTS.md`
  (session commander probe, 2026-12-08: one `include` event).
- The Cursor editor and the agent CLI 1.x ignore `.claude/rules/`; the
  generator writes `.mdc` files with `description`, `alwaysApply: false`
  and `globs` as a YAML list of quoted patterns relative to the repository
  root. The agent CLI 2.x terminal applies `.claude/rules/*.md` to every
  session with frontmatter stripped, so rules stay short.
- Antigravity (App 2.0 and `agy` CLI 1.5.28) walks up from the workspace
  folder to the `.git` root reading `AGENTS.md`, `GEMINI.md` and
  `.agents/`; it skips subfolders below the workspace root and ignores
  `CLAUDE.md`, `.claude/rules/` and `.claude/skills/`. Inside `AGENTS.md`,
  bare `@path` rewrites to an absolute pointer without inlining, while
  `@[label](path)` inlines and strips YAML frontmatter. So root
  `AGENTS.md` stays untouched for Claude Code and Cursor, and `agents:sync`
  generates `.agents/rules/design-principles.md` with `trigger: always_on`
  (REQ-HRN-268). Every `.agents/rules/*.md` file needs YAML frontmatter
  with a valid snake_case `trigger` (missing frontmatter is discarded, and
  `globs:` accepts only a comma-separated string, rejecting YAML lists).
  Because `trigger: glob` parsed without injecting across six patterns in
  `agy` 1.5.28 (probes 1c to 1g), `agents:sync` generates area rules with
  `trigger: model_decision` and names their `paths` in `description`
  (REQ-HRN-269), while [RFC-0014](0014-harness-evaluation.md) tracks
  `trigger: glob` as an open probe.
- Codex and the agent CLI 2.x terminal read `AGENTS.md` only from the
  repository root down to their start directory, so the root guide keeps
  pointing agents to the directory guide of the files they change.

### Harness permissions and allow rules

All supported harnesses share one uniform permission intent (REQ-HRN-080,
superseding REQ-HRN-282; D717a-002, D717a-003, D717a-004):

- **Explicitly allowed operational commands:** PR creation and merge
  (`gh pr create`, `gh pr merge`), releases, repository administration
  (including `npm run repo:settings`) and package publishing are allowed
  without harness-side release-action deny rules. Restrictions on releases,
  protected branches and repository administration are enforced server-side
  through GitHub rulesets, protected environments and least-privilege token
  or identity RBAC ([RFC-0008](0008-repository-build-release.md) REQ-BLD-116,
  superseding REQ-BLD-073 and D7141-102).
- **Credential-read denies stay active:** SSH keys, cloud credentials,
  `.env` files and RFC-0002/0003 credential paths remain denied across every
  supported harness ([RFC-0004](0004-threat-model.md) REQ-SEC-155,
  REQ-SEC-164;
  [credential deny rules](../docs/engineering/credential-deny-rules.md)).
- **One path for pull requests:** Claude Code's and Cursor's settings deny
  the GitHub MCP tools that create or edit pull requests, and Antigravity's
  `pr-preflight` hook does so once its probe passes, so `gh pr create` and
  `gh pr edit` stay the one path and the `pr-preflight` hook sees every
  pull request ([RFC-0016](0016-change-delivery-lifecycle.md)
  REQ-DLV-020, 022, 023; D65ce-021). These denies are the only GitHub MCP
  denies REQ-HRN-080 admits. A Claude Code deny rule takes precedence over
  an allow rule, so `mcp__github__*` stays in the allow list and still
  covers every other GitHub MCP tool.

| Harness | Checked-in file | Explicit `permissions.allow` entries | Notes |
| --------- | ----------------- | -------------------------------------- | ------- |
| Claude Code | `.claude/settings.json` | `Bash(gh pr create:*)`, `Bash(gh pr merge:*)`, `Bash(gh release:*)`, `Bash(gh api:*)`, `Bash(gh repo edit:*)`, `Bash(gh secret:*)`, `Bash(gh variable:*)`, `Bash(npm publish:*)`, `Bash(npm run repo:settings:*)`, `mcp__github__*` | Preserves credential-read `permissions.deny` (RFC-0004 REQ-SEC-155) with zero release-action denies. |
| Cursor (agent CLI 1.x) | `.cursor/cli.json` | `Shell(gh pr create)`, `Shell(gh pr merge)`, `Shell(gh release)`, `Shell(gh api)`, `Shell(gh repo edit)`, `Shell(gh secret)`, `Shell(gh variable)`, `Shell(npm publish)`, `Shell(npm run repo:settings)` | Amends D7141-089 (which kept `allow` empty); MCP glob rules remain unprobed in agent CLI 1.x; preserves credential-read denies and `.cursorignore` (RFC-0004 REQ-SEC-155). |
| Antigravity (App 2.0, `agy` CLI) | None for `permissions.allow`; `.agents/hooks.json` for denies | Same cross-harness allow intent under turbo mode (`always-proceed` / `auto`); no checked-in `permissions.allow` file needed | Credential reads stay blocked by `.agents/hooks.json` `credential-guard --via agy` (RFC-0004 REQ-SEC-164, REQ-HRN-274). |
| Cursor agent CLI 2.x (`D65ce-035`, `REQ-HRN-171`, `172`) | `.claude/settings.json`, shared with Claude Code | Reads the Claude Code entries above in a trusted folder; `.grok/config.toml` stays unwritten so `.claude/settings.json` remains one source | `Read(//**/<name>)` rules stay inert in 2.x because leading `//` is read literally; built-in sensitive-file checks, `corpus-guard` and git hooks cover the declared gap until a dual-reader form passes probes (`REQ-HRN-171`, planned RFC-0019, S5). |
| Codex (`D2882-001`, `026`, `032`, `REQ-HRN-172`) | Native Codex restrictions per [RFC-0023](0023-harness-codex.md) | Applies existing viewsesh restrictions without new permission grants | Preserves credential controls under `D2882-026`; previously shipped `.rules` command-policy files stay unchanged until a verified replacement ships (`D2882-032`). |

**Reconciliation of `#201` (`REQ-HRN-170`, `171`) and `#275` item 7
(`REQ-HRN-172`).** Active Accepted `REQ-HRN-080` superseded `REQ-HRN-282`
to admit `RFC-0016 REQ-DLV-022`'s GitHub MCP pull-request tool denies while
still referencing `.cursor/cli.json`. The `#201` proposal `REQ-HRN-170`
competed to supersede `REQ-HRN-282` by removing `.cursor/cli.json` under
`D65ce-035` without carrying `REQ-DLV-022`'s denies or Codex protections.
To resolve `#275` item 7 without modifying frozen `REQ-HRN-080` prematurely
(`D7141-041`), `REQ-HRN-170` is folded into `REQ-HRN-172` (Target v0.1).
`REQ-HRN-172` removes `.cursor/cli.json` (a deny rule there had no effect
on agent CLI 2.x in note `65ce-13-3`'s 2026-12-14 probe, S5), keeps
unevaluated Cursor editor artifacts (`D65ce-066`), retains `REQ-DLV-022`'s
pull-request tool denies, and preserves Antigravity and Codex credential
controls (`D2882-026`, `D2882-032`). `REQ-HRN-080` stays active until
`#308` and `#309` implement `REQ-HRN-172` and update
`tools/repo-check/src/harness-permissions.ts`. `REQ-HRN-171` pairs with
[RFC-0014](0014-harness-evaluation.md) `REQ-HRN-161` to enforce
multi-reader credential-deny form parity while reporting declared
`permissions` gaps as information until closed.

**Amendment to D7141-089.** D7141-089 originally kept `.cursor/cli.json`'s
`permissions.allow` array empty while release-action denies were deferred
(D7141-102). D717a-002 amends D7141-089 so `.cursor/cli.json` carries the
explicit `Shell(...)` entries above in parity with `.claude/settings.json`.
Evaluation trials in [RFC-0014](0014-harness-evaluation.md) (REQ-HRN-231)
still replace `permissions.allow` inside their temporary repositories so
trials admit no `gh`, `git push` or network commands.

**Check and failure action (REQ-HRN-080, D40ff-008).** The repository check
(`tools/repo-check/src/harness-permissions.ts`) inspects
`.claude/settings.json` and `.cursor/cli.json` for every required
`permissions.allow` entry above, preserved `Read(...)` credential denies and
zero release-action deny rules besides RFC-0016 REQ-DLV-022's pull-request
tool denies. When any required allow entry is missing or another
release-action deny rule is present, the check exits non-zero, names the
file and each offending or missing entry, and directs the author to restore
the documented `permissions.allow` list and remove the conflicting denies
before merge.

### Area rules

An area rule is `agents/rules/<area>.md`: its frontmatter (REQ-HRN-046),
then a body that the generator writes as a Claude Code rule (`paths`), a
Cursor rule (`globs`, `alwaysApply: false`) and an Antigravity rule
(`trigger: model_decision`, with `paths` in `description`, REQ-HRN-269).
The body gives, as direct orders with their reasons, since conditional
wording is followed less often (Tsuchida et al.,
[arXiv 2611.04367](https://arxiv.org/abs/2611.04367)):

- the RFC sections and requirement ranges that govern the area, and what
  to read before changing it (`read-first`; the methodology for ingest,
  store and export code, D7141-018);
- the decisions and principles that bear on it, by ID;
- its invariants, each with its ID and check.

So an agent that touches an area has its pointers in context without
looking for them, and reads its area's RFCs in full rather than every
RFC. An invariant is a short, positive order with its reason that
cites a requirement by ID in place of copying its sentence, so
`lint:dupes` and `lint:instructions` pass.

The first content of each rule is the row of research
[7141-71](../docs/research/7141-71-agent-harness.md), section 5, for its
area. Its paths are the code RFC-0001 and RFC-0008 place there; the
scaffolding writes the globs as the code arrives, and REQ-HRN-047 fails
any file under `packages/`, `apps/` or `tools/` that no rule covers. The
map runs both ways: REQ-HRN-069 fails an Accepted RFC that no area rule
names, so an RFC that lands reaches the agents who work under it.

| Area | Rule | Code it covers | Governing specification |
| ------ | ------ | ---------------- | ------------------------- |
| Ingest and adapters | `ingest.md` | `packages/core` adapters and ingest | RFC-0003; RFC-0002 "Acquisition", "Adapter upgrades", "Hostile input" |
| Store, custody and dedup | `store.md` | `packages/core` store and dedup | RFC-0002 "Storage", "Dedup and versions", "Library, writers and schema"; RFC-0001 `REQ-STO` |
| Provenance and hashing | `provenance.md` | `packages/core` provenance | RFC-0002 "Integrity and custody", "Hash definitions"; RFC-0001 "Provenance band" |
| Search and indexing | `search.md` | `packages/core` search and index | [RFC-0012](0012-search.md); research 7141-61; D7141-105, 106, 108 to 111, 114, 116 and 117 |
| Files and logging | `files-logging.md` | `packages/core` paths and logger | RFC-0001 REQ-SEC-020, 025 and 048; [RFC-0013](0013-application-files-and-logging.md) |
| Exports | `exports.md` | `packages/core` export model; export commands and views | RFC-0009, RFC-0006, RFC-0001 "Exports" |
| UI and accessibility | `ui.md` | `apps/desktop` renderer | RFC-0001 `REQ-UI-001` to `121`, RFC-0011 |
| CLI | `cli.md` | `packages/cli` | RFC-0001 "Command line"; RFC-0013 `REQ-CLI-100` to `113` |
| Updates | `updates.md` | `apps/desktop` update code; `release.yml` | RFC-0010 |
| App security | `app-security.md` | `apps/desktop` main and preload | RFC-0004 and each RFC's `REQ-SEC` rows |
| Build, release and CI | `build.md` | root configuration, `.github/`, `tools/` except the harness tools | RFC-0008 |
| Agent harness | `harness.md` | `agents/`, `.claude/`, `.cursor/`, `.agents/`, `.codex/`, `tools/agent-*`, `tools/md-lint`, `tools/harness-eval` | RFC-0005, RFC-0007, RFC-0014, [RFC-0015](0015-agentic-development.md) |
| Fixtures and tests | `tests.md` | `fixtures/`, every `test/` directory | RFC-0005 REQ-HRN-029 to 040; RFC-0008 REQ-BLD-029 to 043, 045 to 049, 076 to 081, 128 |
| RFC writing | `rfcs.md` (REQ-HRN-261) | `rfcs/**`, which holds no code | [RFC-0000](0000-rfc-process.md) for the process, [supersession](0000-rfc-process.md#design) and [proof tags](0000-rfc-process.md#proof-tags), [ID ranges](README.md#requirement-id-ranges), [RFC-0008 trace checks](0008-repository-build-release.md#traceability), [RFC-0021 sources](0021-developer-experience-and-releases.md#sources-standard) and [RFC summary](#rfc-summary) |

The `rfcs` rule serves RFC writers, who need the process, the ID ranges
and the decisions every RFC must meet (P12) more than any one area's
invariants. Its `read-first` names RFC-0000, `rfcs/TEMPLATE.md`,
`rfcs/README.md`, `docs/engineering/rfc-summary.md` and
`docs/decisions.md`. Its decisions are D7141-003, 041, 056, 071, 086, 125,
151, D65ce-039, D65ce-060 to 064, D2432-001, D2432-002, D8326-003 to 005
and D8326-016 (S1). Its principles are P12, P17, P19 and P20. The rule
carries these invariants.

| ID | Invariant | Check |
| ---- | ----------- | ------- |
| RFC-1 | A changed requirement of an Accepted RFC takes a new ID. Start the old requirement cell with `Superseded by` and all direct successor IDs (D7141-041). Adding only `[environment]` beside the existing proof tag preserves the ID. List each such retag in the version entry (D65ce-064). | `review` |
| RFC-2 | Each new ID lies in the range `rfcs/README.md` reserves for its RFC | REQ-BLD-039 |
| RFC-3 | Each ID is defined in one requirement table | REQ-BLD-038 |
| RFC-4 | The RFC keeps the parts its summary entry needs ("RFC summary") | REQ-HRN-259 |
| RFC-5 | Each version entry names its mission and what changed, and earlier entries stay as written | `review` |
| RFC-6 | Requirement text keeps precise EARS prohibitions; other new text is plain and positive, as "Plain and positive instructions" asks (D7141-125) | `review` |
| RFC-7 | Run independent `rfc-reviewer` passes until zero Objections, zero Corrections and zero unresolved feedback remain, recording the CI-checked `## RFC review` block in the pull request body (D8326-016) | REQ-GOV-020 |
| RFC-8 | Tag each row `[example]` or `[property]` and add `[environment]` for subjects that run outside the test process (RFC-0000, Proof tags, D65ce-039). | `review` |

Logging cuts across areas, so `files-logging.md` attaches to the logger's
own paths, and checks carry its rule everywhere else: a lint rule that
allows logging only through the core logger, and a property test that no
record text, path or address reaches a log (RFC-0001 REQ-SEC-048, the
method of REQ-HRN-044).

The body budget, 4,000 characters (REQ-HRN-049), rests on cost: context
files raise inference cost "by over 20% on average" (Gloaguen et al.,
[arXiv 2602.11988](https://arxiv.org/abs/2602.11988)). McMillan
([arXiv 2605.10039](https://arxiv.org/abs/2605.10039)) found no detectable
effect of file size on adherence. The agent CLI 2.x applies every
`.claude/rules/*.md` to every session with its frontmatter stripped, so
every area rule loads at once; because 2.x is the supported Cursor
development harness (`D65ce-035`), the 4,000-character budget keeps that
always-on cost bounded until `area-context` (`REQ-HRN-175`) replaces
static delivery.

Each invariant names what holds it (REQ-HRN-046). Rules that must hold
every time become checks, and the rest stay guidance, as Anthropic's
[best practices](https://code.claude.com/docs/en/best-practices.md)
advise (quoted in Motivation):

- a requirement ID: the requirement whose test proves the lint rule, hook
  or CI job that holds the invariant (RFC-0008 REQ-BLD-021);
- `review`: only the code reviewer holds it;
- `unenforced`: nothing holds it yet. These are the queue for new checks
  ([agentic development](../docs/engineering/agentic-development.md#k-process-health),
  "Mistake to rule").

**Migration to `area-context` and retirement (`REQ-HRN-175`).** All
fourteen area rules and the Markdown rule migrate to the `area-context`
hook (planned `RFC-0025`, `#354`, S4) across all four supported harnesses
in v0.0 (`D2432-008`, `Df9cf-059`). The hook matches assigned paths, reads,
edits, writes, patch targets, move/copy endpoints, scoped searches, shell
operands and redirections without executing commands, reports opaque
targets, retains active areas with their assignment across compaction, and
seeks verified guidance before the first write (`D2432-005`, `Df9cf-041`).
If area guidance arrives late, the agent reports the gap and assigns a
retest under existing protections without denying the operation or forcing
a retry solely for lateness (`D2432-005`). The static `area-rules` category
and legacy static rule delivery paths retire only after replacement
delivery is verified on each supported surface and every consumer
(`REVIEW.md`, `rule-checks.md`, `agents:sync` checks) is migrated; any
regression restores the verified prior route until retest passes
(`D2432-008`, `Df9cf-059`).

### Plain and positive instructions

The commander decided that instructions are plain and positive:
"113)agreed booster words need to be removed.  negations should also not
be included (all of the NOT stuff doesnt help) these are decissions and
design principles" (D7141-125, RFI 7141-113). Anthropic advises the
same: "Avoid boosters (IMPORTANT, MUST, CRITICAL) and scripted reasoning."
([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).
`npm run lint:instructions` checks it (REQ-HRN-067):

- **Agent-facing files**: the files that load into an agent's context or
  tell it how to work: every `AGENTS.md` and `CLAUDE.md`,
  `docs/design-principles.md`,
  `docs/engineering/agentic-development.md`, the sources in
  `agents/rules/`, `agents/profiles/`, `agents/prompts/` and
  `agents/skills/`, and the recorded outputs of every hook (their
  snapshots), intent statements included. Specifications and records (the
  RFCs, the decision log, the methodology, research notes) are outside
  the lint; new text there is written the same way by review.
- **Booster words**: `MUST`, `ALWAYS`, `NEVER`, `NOT`, `CRITICAL`,
  `IMPORTANT` and `REQUIRED`, as whole words in capitals, anywhere in a
  sentence; the match is case-sensitive, so ordinary lowercase prose
  passes.
- **Negated openings**: a sentence, list item or heading that starts with
  `Not`, `Do not`, `Don't` or `Never`, in any case. The lint joins wrapped
  lines into sentences first, so the result is the same however the text
  is wrapped. A prohibition is written as the positive rule it protects:
  "Never commit real transcripts." becomes "Commit only synthetic
  fixtures (D7141-010)."; an intent statement's "NOT" scope lines become
  an "Out of scope" sentence that names where each topic lives.
- **Allowed**: text in double quotes or a block quote (the commander's
  words and other sources, quoted as written), code spans and code
  blocks, and each entry of `agents/instructions-allow.json`
  (`path`, `text`, `reason`).

The lint joins `npm run check` in the same change that rewrites the files
it would fail ("Changes other documents need").

### What reaches each agent

| Agent | Root guide and principles | Area rules and directory guides | Hooks | What covers the gap |
| ------- | --------------------------- | --------------------------------- | ------- | --------------------- |
| Claude Code session (CLI, desktop) | imported at start | a directory guide on first access to its directory; an area rule when a file it covers is read | settings hooks, once the workspace is trusted | started in a subdirectory, it misses the root hooks and imports: `CLAUDE.md` says to start at the root |
| Claude Code Agent-tool subagent | the session's `CLAUDE.md` hierarchy | as the session, once it reads files | settings hooks run inside it; `subagent-context` (REQ-HRN-255) | it gets neither the parent's conversation nor its invoked skills, so the delegation prompt restates what it must follow |
| Claude Code Explore, Plan and `web-fetch` | none: they skip `CLAUDE.md` | none | settings hooks; `subagent-context` is their one pointer | they have no Edit or Write tool, and their shell writes meet the hooks |
| Claude Code on the web | as a session | as a session | project hooks, without the user's `~/.claude/settings.json` | the maintainer's user-level guards are absent; git hooks and CI stay the guarantee (REQ-HRN-017) |
| Cursor editor and agent CLI 1.x | `AGENTS.md` and `CLAUDE.md`; the principles through their always-apply rule (REQ-HRN-027) | nested `AGENTS.md` and the `.mdc` area rule when a file they cover is in context | `.cursor/hooks.json`, and the `.claude/settings.json` hooks, which step aside (REQ-HRN-025) | local `npm run check` and the CI checks described under Hooks (REQ-HRN-285, D2882-043) |
| Cursor subagent | a clean context and its parent's prompt; always-apply rules reached a subagent in one probe (7141-14, probe 3) | unverified ([RFC-0014](0014-harness-evaluation.md) open probe) | project hooks; `subagentStart` cannot add context | the saved prompts and the parent's prompt carry the rules |
| Cursor cloud agent | repository rules | as the editor | `.cursor/hooks.json`, but no `sessionStart` and no user hooks | `AGENTS.md` links what `session-context` prints (REQ-HRN-057) |
| Antigravity session (App 2.0, `agy` CLI) | `AGENTS.md` and `.agents/rules/design-principles.md` (`trigger: always_on`, REQ-HRN-268); ignores `CLAUDE.md` | `.agents/rules/<area>.md` (`trigger: model_decision` with `paths` in `description`, REQ-HRN-269); skips subfolder `AGENTS.md` below workspace root unless started there | `.agents/hooks.json` (`cwd` is `.agents/`; runs even from a subdirectory); `SessionStart`, `PreToolUse`, `PostToolUse` (zero `Stop` hooks, REQ-HRN-285, 286) | `PreToolUse` workspace hooks fail open on non-zero exit or timeout, so `corpus-guard` and `credential-guard` catch internal errors to return exit-0 JSON deny (REQ-HRN-274), and git hooks plus CI stay the guarantee (REQ-HRN-017) |
| Antigravity subagent (`.agents/agents/`, `invoke_subagent`) | inherits workspace `AGENTS.md` and `trigger: always_on` rules with a clean conversation history | `.agents/rules/<area>.md` (`trigger: model_decision`); parent prompt carries area context | workspace `SessionStart` (`conversationId !== rootConversationId` triggers `subagent-context`, REQ-HRN-279) and `PreToolUse` | generated `.agents/agents/` subagents carry explicit `tools` allowlists and their profile body (REQ-HRN-271) |

Sources: research
[7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
[7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md),
[40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md) and research
7141-71, sections 2.3 and 4, which quote the
[sub-agents](https://code.claude.com/docs/en/sub-agents.md) and
[hooks](https://code.claude.com/docs/en/hooks.md) pages of Claude Code and
Cursor's [subagents](https://docs.grok.com/build/agents-window/subagents.md)
and [hooks](https://docs.grok.com/build/agents-window/hooks.md) pages.
Agent CLI 2.x observations come from the 2.0.15 probes of note `65ce-13-3`
(2026-12-13 and 2026-12-14, S5; planned RFC-0019). RFC-0014's live tier
checks each supported harness version; Cursor editor rows stay unevaluated
as `D65ce-066` keeps the editor's generated files.

`SubagentStart` input holds only `agent_id` and `agent_type`
(7141-13, section 2), so `subagent-context` adds the same block to every
subagent: where the rules and profiles are, not which apply. A subagent
whose type is a profile ID, such as a generated reviewer, also gets its
profile's path (REQ-HRN-255). What each kind of agent reads beyond these
layers is its context profile ("Context profiles"). Anthropic's advice for a
rule a subagent must follow matches the delegation prompt's duty: "If a
rule must, such as 'ignore the `vendor/` directory,' restate it in the
prompt you give Claude when delegating." (sub-agents page).

### Context profiles

A context profile is the reading set of one kind of agent: what it reads
in full and what it searches on demand, on top of what the harness gives
every agent, with a budget for the part it reads in full. D7141-074 had
every delegate read the progress log, the decisions, the principles and
every RFC, about 1,130,000 characters (Motivation). The profiles replace
that reading once the commander says so ("Moving to profiles",
D7141-151).

Each profile has five layers:

1. **Always loaded**: the root guides and the principles ("Always-loaded
   text"), which every session and Agent-tool subagent gets.
2. **Added by a hook**: `session-context` at a session's start
   (REQ-HRN-290, 291) and `subagent-context` at a Claude Code or
   Antigravity subagent's start (REQ-HRN-255, 279).
3. **Added by an area rule**: the area rule and directory guide of each
   file the agent reads ("Area rules";
   [research 7141-80](../docs/research/7141-80-cursor-context.md) for the
   agent CLI's directory guides). A rule's `read-first` binds the agents
   that change files in its area (`code-agent`, `rfc-writer`); a reviewer
   or researcher that reads a file there searches what it names.
4. **Read in full**: the files the role's output has to agree with
   throughout, counted against the budget.
5. **Searched on demand**: everything else, found by requirement ID,
   decision ID or heading and read by section.

What each role needs, and so what it reads:

- **`session-commander`**, the session that leads the work and talks to
  the commander: it records decisions and routes missions, so it reads
  every decision and the process in full and knows every RFC through the
  summary ("RFC summary"); it reads an RFC's sections when it reviews or
  accepts it. The `session-context` hook gives it the latest progress
  entry, so the log's history is searched.
- **`mission-commander`**, a delegate that splits a mission and briefs
  its own delegates: their prompts quote their RFCs, so it reads the RFCs
  its brief names in full and the others through the summary.
- **`rfc-writer`**: an RFC meets every decision and principle (P12) and
  keeps its IDs and links right, so it reads the decisions, the process,
  the index, the summary and its own RFC in full, reads the sections it
  changes in other RFCs, and searches the RFCs its RFC links.
- **`code-agent`**, an agent changing code in one area: its area rule
  loads when it reads a file there and names what to read first, so it
  reads its area's specification in full and searches the decisions the
  rule names by ID.
- **`code-reviewer`**: the review rules from the base commit
  (REQ-HRN-053), the claimed requirements and the review practices its
  saved prompt names.
- **`doc-reviewer`**: the file under review in full; each linked section
  and the canonical homes for duplicates by search.
- **`researcher`**: the research index, then the notes and sections its
  question names; web sources in a browser.
- **`rfc-reviewer`**: the target RFC, RFC-0000, the index, the decisions and
  the summary in full (`REQ-HRN-179`, `D8326-016`); `rfcs/TEMPLATE.md`,
  supplements, linked sibling RFCs and research notes by search.

| Profile | Always loaded | Added by a hook | Added by an area rule | Read in full | Searched on demand | Budget | Claude Code | Cursor agent CLI 2.x | Antigravity |
| --------- | --------------- | ----------------- | ----------------------- | -------------- | -------------------- | -------: | ------------- | -------- | ------------- |
| `session-commander` | root guides, principles | `session-context`: failing features, latest progress entry, profiles | each file's area rule and guide; `rfcs.md` when it edits an RFC | `docs/decisions.md`, `docs/engineering/rfc-summary.md`, `docs/engineering/agentic-development.md`, RFC-0000, `rfcs/README.md` | RFCs by section and ID, `docs/progress.md` history, research, `docs/features.json` | 405,000 | session at the root; `session-context`; the root `AGENTS.md` names the profile once D7141-151 ends | in a trusted folder, `AGENTS.md`, `CLAUDE.md`, every `.claude/rules/*.md` and every `.grok/rules/*.md` at start, `.mdc` rules off; `session-context` runs, but its output reaches no 2.x model; the root `AGENTS.md` names the profile once D7141-151 ends | `SessionStart` (`conversationId === rootConversationId`) and `AGENTS.md` + `always_on` principles |
| `mission-commander` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | as it reads files | `{brief}`, `docs/decisions.md`, `rfc-summary.md`, RFC-0000, `rfcs/README.md`, `{named}` RFCs | other RFCs by section and ID, research, `docs/progress.md` | 450,000 | Agent-tool delegate: the delegation prompt; `subagent-context` | subagent started by `Task` (a headless parent needs `--allow Task`): the delegation prompt, with `AGENTS.md`, `CLAUDE.md`, every `.claude/rules/*.md` and every `.grok/rules/*.md` | `invoke_subagent`: parent prompt + inherited `AGENTS.md`/`always_on` + `SessionStart` `subagent-context` (REQ-HRN-279) |
| `rfc-writer` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | `rfcs.md` and `rfcs/AGENTS.md` | `{rfc}`, RFC-0000, `rfcs/TEMPLATE.md`, `rfcs/README.md`, `docs/decisions.md`, `rfc-summary.md`, `{brief}`, the sections it changes in other RFCs | the RFCs its RFC links and is linked by; research its RFC cites | 600,000 per RFC | the prompt; `rfcs.md` by `paths` | the prompt; in the agent CLI 2.x `rfcs.md` loads with every area rule (planned RFC-0019) | the prompt (`agents/prompts/rfc-writer.md`); `.agents/rules/rfcs.md` (`trigger: model_decision`) |
| `code-agent` | root guides, principles | `session-context` or `subagent-context` | its area's rule and directory guide | `{area}`, `{brief}`, its execution plan | `docs/decisions.md` by the IDs its rule names, `docs/features.json`, other RFCs by ID | 360,000 per area | the area rule by `paths`; the prompt | every `.claude/rules/*.md` at start, its area's among them (no path scoping, `.mdc` rules off); the prompt, or a subagent's prompt with the same files | `.agents/rules/<area>.md` (`trigger: model_decision`); the prompt |
| `code-reviewer` | root guides, principles | `subagent-context` (with its profile path in Claude Code; fixed paths in Antigravity) | the rules of the paths the diff touches, from the base commit | `{diff}`, `REVIEW.md`, `agents/hard-rules.json`, the claimed requirements and their Design sections, agentic development sections D, G, H and I, `docs/methodology.md` for acquisition, hashing, time, dedup or export | decisions the requirements cite, by ID | 180,000 | generated subagent: prompt, then profile (REQ-HRN-283) | generated subagent: prompt, then profile (REQ-HRN-283) | generated `.agents/agents/code-reviewer.md` (`tools` read-only) with profile (REQ-HRN-271, 283) |
| `doc-reviewer` | root guides, principles | `subagent-context` (with its profile path in Claude Code; fixed paths in Antigravity) | its file's directory guide | `{file}` | the sections it links; canonical homes, by key terms | 300,000 | generated subagent: prompt, then profile (REQ-HRN-283) | generated subagent: prompt, then profile (REQ-HRN-283) | generated `.agents/agents/doc-reviewer.md` (`tools` with `edit_file`) with profile (REQ-HRN-271, 283) |
| `researcher` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | as it reads files | `{brief}`, `docs/research/README.md`, `{named}` notes and sections | other notes, RFCs and decisions by ID; web pages through a browser | 225,000 | the prompt | the prompt | the prompt + `SessionStart` `subagent-context` (REQ-HRN-279) |
| `rfc-reviewer` | root guides, principles | `subagent-context` (with its profile path in Claude Code; fixed paths in Antigravity) | `rfcs.md` and `rfcs/AGENTS.md` | `{rfc}`, RFC-0000, `rfcs/README.md`, `docs/decisions.md`, `rfc-summary.md`, `{brief}` | `rfcs/TEMPLATE.md`, `docs/research/README.md`, `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}` | 600,000 | generated read-only subagent: prompt, then profile (`REQ-HRN-179`) | generated read-only subagent: prompt, then profile (`REQ-HRN-179`) | generated `.agents/agents/rfc-reviewer.md` (`tools` read-only) with profile (`REQ-HRN-179`, `271`) |

The expanded decision log pushed the `session-commander` profile's
read-in-full total above the generator's 270,000-character limit
(REQ-HRN-254). Df9cf-051 temporarily raises that limit to 405,000.
Use sizes only for planning and keep every selection (D2432-003).
Physical delivery limits still apply. If the total exceeds the new limit,
report the measured excess and seek a ruling before changing the profile.

**Reading and recovery (`REQ-HRN-173`).** Selection precedes measurement:
agents determine applicable obligations from mission objectives, construct
the complete reading list, and measure cumulative volume only for planning
(`D2432-003`, `Df9cf-036`, `Df9cf-047`). Reading manifests carry locators,
selections and treatment while omitting reading checksums and byte counts
(`Df9cf-047`). Descendants inherit applicable selections, treatment,
corrections and recovery duties recursively (`Df9cf-052`). Questions about
existing context are answered from that context alone, distinguishing
complete, partial, missing and uncertain sources (`Df9cf-048`). On any
truncation, the agent reports the cut and re-reads missing ranges in
smaller batches before dependent work resumes; when a demonstrated physical
constraint prevents loading the full set, the agent reports the impact,
recommends a resolution and requests direction before proceeding. See the
selection-before-measurement flow in
[FIG-0005-01](../docs/engineering/rfcs/0005-agent-harness-diagrams.md#fig-0005-01).

Historical profile size snapshots (`ce3e010`, `cad5437`, `e3a9fdb`, `525377b`)
live in
[REF-0005-01](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-01).

**Profile files.** `agents/profiles/<profile>.md` holds a profile
(REQ-HRN-250): frontmatter `profile`, `description`, `read-full` and
`search`, each a list of paths, `path#heading` entries and placeholders,
and `budget`; a body of at most 2,000 characters (REQ-HRN-252) that tells
the agent in plain, positive sentences (D7141-125) what to read and what
to search. Placeholders:

| Placeholder | Stands for | Resolved by |
| ------------- | ------------ | ------------- |
| `{area}` | an area rule's `rfcs` and `read-first` | the generator, per area rule |
| `{rfc}` | the RFC being written | the generator, per RFC |
| `{brief}` | the delegate's mission brief | the delegating agent |
| `{named}` | the files the brief names | the delegating agent |
| `{diff}` | the change under review | the reviewer |
| `{file}` | the file under review | the reviewer |

`docs/engineering/context-profiles.md` (REQ-HRN-253) lists each layer's
files with their sizes, each profile's and resolution's read-in-full
total, and the room left for the placeholders the delegating agent
resolves. Before it launches a delegate, the delegating agent sums the
sizes of the files it puts in `{brief}`, `{named}`, `{diff}` or `{file}`,
compares the sum with that room, and moves what does not fit to the
brief's search list; the delegation prompt states the sum and the room.

**How a profile reaches an agent.**

- A delegation prompt names the delegate's profile, quotes its body and
  lists the files its placeholders resolve to, with their sizes. This one
  channel reaches every delegate: a Cursor subagent starts with a clean
  context and gets only its parent's prompt, and Explore and Plan skip
  `CLAUDE.md` (research [7141-71](../docs/research/7141-71-agent-harness.md),
  section 2.3; 7141-13; 7141-14). Until RFC-0014's open probe shows what
  a Cursor subagent loads, a prompt to one lists the root guides and the
  principles in its read-in-full layer, about 22,350 characters of its
  budget.
- The generated reviewer subagents carry their profile after their saved
  prompt (REQ-HRN-271, 283), so a reviewer started by name in Claude Code,
  Cursor or Antigravity has it.
- `subagent-context` gives every Claude Code subagent the profile paths
  and a reviewer its own profile's path (REQ-HRN-255); in Antigravity,
  `SessionStart` carries no agent-type field, so
  `session-context --via agy` injects the fixed paths and area-rule notice
  (REQ-HRN-279), while generated reviewers already embed their profile
  body (REQ-HRN-271) and delegated subagents receive their profile in the
  delegation prompt.
- `session-context` lists the profiles at a session's start
  (REQ-HRN-291), in Claude Code, Cursor (`sessionStart`) and Antigravity
  (`SessionStart` when `conversationId === rootConversationId`).
- Profiles stay out of skills, which an agent may never invoke ("Skills").

RFC-0014's live tier probes each profile on every supported harness
("Changes other documents need"). The evidence behind the layers: agents
seldom fetch linked rules of their own accord, and context scoped to the
files at hand works better than one large file (research 7141-71, section
2.2, quoting Yang et al., Stripe and Anthropic).

**Moving to profiles** (D7141-151):

1. While D7141-151 holds, every delegate of session 7141 reads the
   progress log, the decisions, the principles and every RFC, and
   delegation prompts keep that duty. Mission 7141-70 builds the
   profiles, their generator and checks meanwhile, and RFC-0014's profile
   probes run.
2. When `context-profiles.md` generates within every budget and the
   profile probes pass on Claude Code, Cursor and Antigravity (D40ff-001),
   the session commander reports it and asks the commander by RFI to
   replace D7141-074's reading.
3. On his word a decision records it, the root `AGENTS.md` "Read before
   working" points to `agents/profiles/`, and delegation prompts name a
   profile in place of every RFC.

The session commander takes its own profile from `session-context`'s
list (REQ-HRN-291) until D7141-151 ends, and from the root `AGENTS.md`
after; a top-level session that changes code in one area takes
`code-agent`.

### RFC summary

An orchestrator needs to know what every RFC covers, where it stands and
what it connects to, more than its full text. `npm run agents:sync`
generates `docs/engineering/rfc-summary.md` (REQ-HRN-258), one entry per
RFC of the index:

- its number, title, status and latest version;
- its requirement ranges by area, consecutive IDs joined
  (`REQ-HRN-001 to 017, 025 to 069`);
- the first paragraph of its Summary;
- its open questions: their count, and the first sentence of each of the
  first eight, cut at 160 characters;
- the RFCs it links and the RFCs that link it;
- its size in characters, so a reader can plan a full read.

Each RFC needs `# RFC-<NNNN>: <title>` on its first line, a `- Status:`
line and a lead paragraph under `## Summary` (REQ-HRN-259). The generator
uses the first `- v<major>.<minor>` item between a line starting with
`Versions` and the next level-two heading. It shows `unversioned` if it
finds none. Under `## Unresolved questions`, it skips list items that say
`None` or `None.` in any case and reports `none` if no items remain (S2).
Like `npm run trace`, it reads requirement IDs from the first column of
requirement tables ([RFC-0008](0008-repository-build-release.md#traceability)
REQ-BLD-037).

The caps (REQ-HRN-260) keep it a summary: 3,500 characters an entry and
40,000 for the file. Counted over the fifteen RFCs on 2026-12-10 with
every question listed, entries run from about 500 characters (RFC-0000)
to about 3,100 (RFC-0013, thirteen questions) and 2,700 (RFC-0008, whose
Summary opens with a 1,223-character paragraph), about 26,000 in all
(design review ba50-3); listing eight questions keeps the longest under
the cap. An RFC whose entry outgrows its cap shortens its Summary's first
paragraph or its open questions' first sentences; a file that outgrows
its cap raises it here, with the reason. Generated and compared by
`agents:sync -- --check` (REQ-HRN-006), it is never stale on `main`, as a
summary kept by hand would be.

### Always-loaded text

This section is the canonical specification of what loads into every
agent's context at session start and what to do when it crosses the
36,000-character soft budget (D40ff-005, D40ff-008, D65ce-011;
[RFC-0014](0014-harness-evaluation.md) REQ-HRN-152).

**Required always-loaded set per harness:**

| Harness | Files counted | Mechanism |
| --------- | --------------- | ----------- |
| Claude Code | root `CLAUDE.md`, root `AGENTS.md`, `docs/design-principles.md` | `@AGENTS.md` and `@docs/design-principles.md` imports (loaded once) |
| Cursor | root `AGENTS.md`, root `CLAUDE.md`, every `.cursor/rules/*.mdc` with `alwaysApply: true` (`.cursor/rules/design-principles.mdc`) | `AGENTS.md` and `CLAUDE.md` load natively; principles via REQ-HRN-027 |
| Antigravity | root `AGENTS.md`, every `.agents/rules/*.md` with `trigger: always_on` (`.agents/rules/design-principles.md`) | `AGENTS.md` loads natively; Antigravity ignores `CLAUDE.md`; principles via REQ-HRN-268 |

Version history is the part an agent least needs in always-loaded context,
so each root guide and `docs/design-principles.md` keeps only its latest
version entry (REQ-HRN-265); earlier principle entries live in
`docs/design-principles-history.md`, newest first. Single-area
implementation detail belongs in its governing area rule under
`agents/rules/`, leaving every principle statement and every `D*` citation
intact in `docs/design-principles.md` (D40ff-005, D7141-048, P20).

Historical always-loaded size snapshots (`729857b`, `e3a9fdb`) and the
`D65ce-011` budget trade-off note live in
[REF-0005-02](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-02).

**Over-budget policy and required actions (D40ff-005, D40ff-008).** The
36,000-character limit is a soft budget checked by
`npm run agents:sync -- --check` (REQ-HRN-289) and the deterministic tier
(RFC-0014 REQ-HRN-152). When a change pushes any harness over 36,000
characters, the check prints every counted file and its size, and the pull
request author takes one of three allowed actions before merge:

1. Move single-area implementation detail out of `docs/design-principles.md`
   or root `AGENTS.md` into its governing area rule under `agents/rules/`,
   keeping every principle statement and every `D*` citation intact.
2. Trim prose in the counted files without removing any principle
   statement, requirement reference or decision citation.
3. When the always-loaded context genuinely needs more room (going over can
   be acceptable when justified, D40ff-005), record a decision in
   `docs/decisions.md` (or raise an RFI for the commander) explaining the
   increase and raise the budget in this RFC and RFC-0014 in the same pull
   request. D65ce-011 took this action in v1.15, raising 24,000
   (REQ-HRN-275, RFC-0014 REQ-HRN-204) to 36,000.

Principles and their decision citations are never dropped silently to pass
the check.

**Antigravity hard per-file limit (REQ-HRN-276).** Antigravity silently
truncates any `.agents/rules/*.md` file over 24,000 bytes (after expanding
`@[label](path)` includes) and demotes rules past its 20,000-token
aggregate rules budget to path-and-description pointers
([mission 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
section 2). If any generated `.agents/rules/*.md` file exceeds 24,000
bytes, `agents:sync -- --check` fails, names the file and its byte count,
and directs the author to move detail into an area rule or RFC so silent
truncation never occurs.

REQ-HRN-276 stays in force under the 36,000-character budget, whatever the
always-loaded total, because Antigravity imposes it
(`.agents/rules/design-principles.md` was 14,876 bytes at `e3a9fdb`).
D65ce-011 also leaves two other harness limits as they are: Antigravity's
20,000-token aggregate rules budget and Claude Code's per-call Read output
limit of about 25,000 tokens ([RFC-0014](0014-harness-evaluation.md),
"Live probes").

### Gate decisions

A gate that starts in observe mode enforces only by a later decision
(D7141-139). Each gate has a trigger that makes the decision due, and a
date by which it falls due whatever the count, so its observe-mode
evidence is read and acted on (D7141-152;
[RFC-0016, "Gate modes"](0016-change-delivery-lifecycle.md#gate-modes),
REQ-DLV-061). `agents/gate-modes.json` holds:

```json
{
  "test-first": "observe",
  "mutation": "observe",
  "decisions": {
    "test-first": {
      "since": "<commit on main>",
      "decide-after": { "feature-prs": 10 },
      "decide-by": "<YYYY-MM-DD>"
    },
    "mutation": {
      "since": "<commit on main>",
      "decide-after": { "nightly-runs": 14 },
      "decide-by": "<YYYY-MM-DD>"
    }
  }
}
```

Each gate's mode stays the string value of its key, as REQ-HRN-062 and
RFC-0008 REQ-BLD-101 read it. `since` names the commit on `main` after
which events count; the pull request that sets a gate's mode or trigger
sets `since` to its base commit and `decide-by` to a UTC date. Only a gate
in observe mode needs the three fields (REQ-HRN-082, superseding
REQ-HRN-262); CI checks out with full history, so `agents:sync -- --check`
tests with `git merge-base --is-ancestor` that `since` is on `main`.

| Trigger | Counts | Gate |
| --------- | -------- | ------ |
| `feature-prs` | first-parent commits on `main` after `since` whose subject starts `feat:`, one per squash-merged pull request (D7141-103) | `test-first`: ten (D7141-139) |
| `nightly-runs` | completed runs of `platforms.yml`'s `mutation-full` job on `main` after `since`, none before its tool is approved | `mutation`: fourteen, the session commander's reading of D7141-139's "nightly baseline", review after ([RFC-0008](0008-repository-build-release.md) holds its job) |

`npm run gates:review` (REQ-HRN-263, and 081, which supersedes 264) counts
each observe-mode gate and prints its count, threshold and `decide-by` date.
RFC-0008's weekly `gates.yml` runs it with `--issues`: when a count
reaches its threshold or the `decide-by` date arrives, whichever comes
first, it opens `Gate decision due: <gate>`, or comments on the open
issue, listing the commits or runs counted and stating:

- **Action**: in one pull request, record the decision in
  `docs/decisions.md` and set the gate in `agents/gate-modes.json`:
  `enforce`, or `observe` with a new `since`, `decide-after` and
  `decide-by` and the reason; when the evidence leaves the choice open, ask
  the commander by RFI. That pull request closes the issue ("Closes #n"),
  since a moved `since` drops the count below the threshold, a later
  `decide-by` puts the date back in the future, and `gates:review` leaves
  the issue alone from then on.
- **Owner**: the session commander, the agent that leads the next session
  in the repository, review after; `session-context` reports the open
  issue ([RFC-0014](0014-harness-evaluation.md)).
- **Due**: seven days after the issue opened.

For `test-first`, the evidence is the "Test changes" section of each
pull request counted, where `npm run verify` lists its observe-mode
writes and bypasses (REQ-HRN-065). The issue says, per pull request,
whether that section holds `npm run verify`'s output; one without it
counts as no evidence, never as clean. The owner's default (session
commander, review after): `enforce` when at least ten counted pull
requests carry that output and every observe-mode write in them is either
one that a requirement test should have preceded or one that a bypass
entry with its reason would cover; `observe` with a new trigger, and a
fix to the hook first, when a write shows a case the hook misjudges.
When fewer than ten counted pull requests carry that output, the default
is `observe` with a new trigger that counts only pull requests carrying
it. RFC-0008 gives the mutation gate's evidence and default.

[RFC-0016, "Gate modes"](0016-change-delivery-lifecycle.md#gate-modes)
(REQ-DLV-061, 062) adds to this mechanism the `decide-by` date (held here
by REQ-HRN-081 and 082), the move to `enforce` as one pull request that
changes the mode and cites its decision, the reach check that the gate
sees the writes it governs in every harness and working directory before
that move, and the overdue rule. D65ce-029 moved `test-first` to
`enforce` by the commander's word, overriding the owner's evidence default
above (D7141-139); mission 65ce-17 changes `agents/gate-modes.json` and
builds `gates.yml`.

### Review rules

`npm run agents:sync` writes two views of the hard rules and invariants:

- `docs/engineering/rule-checks.md` (REQ-HRN-050), for people: each rule,
  its check, and the counts. Its `unenforced` rows are the queue for new
  checks.
- `REVIEW.md` (REQ-HRN-052), for review agents: only the rules that no CI
  check holds, since "**Leave mechanical checks in CI.**"
  ([Codex review](https://learn.chatgpt.com/docs/third-party/github)).
  Claude Code's `/code-review`, Devin Review and Copilot code review read
  a root `REVIEW.md` (research 7141-71, section 2.4).

"If a change can modify the check that judges it, the check is broken."
([Anthropic, verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)).
So the saved code reviewer reads its rules from the base commit
(REQ-HRN-053), as Devin's Autoapprover and Claude Code's local
`/code-review` do, and a pull request cannot loosen the rules it is judged
by. A change to the rules themselves is judged by the old ones and named
in the verdict (REQ-HRN-266, which since v1.7 also lists
`agents/profiles/`). A change to the reviewer's own prompt or profile is
reviewed by the base copy of that file (REQ-HRN-068, 267): a generated
subagent takes project files from the session's working directory, so the
caller passes the base prompt
(`git show <base>:agents/prompts/code-reviewer.md`), followed by the base
profile (`git show <base>:agents/profiles/code-reviewer.md`), to a
general-purpose subagent in place of the generated one. The profile
decides what the reviewer reads (`REVIEW.md`, `hard-rules.json`, the
claimed requirements), so a head that loosens it is judged by the old
one. Copilot code review and Bugbot read their rules from the head, so
their verdict on a rules change counts for less; Bugbot is not evaluated
(RFI 05fc-6, session commander, review after).

### Skills

| Skill | Procedure | Evidence |
| ----- | --------- | -------- |
| `verify` | Run `npm run verify` (REQ-HRN-060) and report each failure and each `test-first` entry it prints | Claude Code's commit instructions tell Claude to run a project `verify` skill "right before each commit, except for changes to docs or tests" (v2.1.286 and later, [skills](https://code.claude.com/docs/en/skills.md)) |
| `tdd` | For one requirement: a first subagent writes, from the RFC alone, the failing test and commits it; a second, given only the requirement ID and the test's path, writes the code; the agent then checks that the test failed at the first commit and passes at the second | "the LLM subconsciously designs tests around the implementation it’s already planning." ([alexop.dev](https://alexop.dev/posts/custom-tdd-workflow-claude-code-vue/)) |
| `pr-ship` | Prepare, open and squash-merge a pull request: record the review verdicts in the body, run `npm run pr:preflight` before `gh pr create` and follow the [title checks](0016-change-delivery-lifecycle.md#title-checks) on edits, then merge and check the attestation, as [RFC-0016](0016-change-delivery-lifecycle.md#pull-request-contract) governs it (REQ-DLV-005, 013, 015, 080; D65ce-023) | In note [65ce-7](../docs/research/65ce-7-pr-process.md), section 3.5, missions 65ce-1 and 65ce-2, told to run the `pr.yml` body checks locally before opening, passed the first time; 65ce-6, given no such step, failed |
| `rfc-reviewer` | Run Pass 0 and Passes 1 to 5 RFC engineering review across Users, Developers and AI Agents, emit `R<round>-<TYPE>-<NN>` findings, audit the author Disposition Ledger and emit the CI-checked `## RFC review` block (`REQ-GOV-016` to `020`, `REQ-HRN-179`, `D8326-016`) | Synthesizes twenty real-browser RFC/ADR/IETF/AWS sources and baseline pressure trial `M713f-004` ([research 8326-21](../docs/research/8326-21-rfc-reviewer.md), S6) |

Skills carry procedure; invariants live in area rules and checks, since
an agent may skip a skill ("In 56% of eval cases, the skill was never
invoked.",
[Vercel](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals)),
and Anthropic's fix for a skipped skill rule is to move the rule into a
hook (skills page). The generator writes skills to `.claude/skills/`
(read by Claude Code, Cursor, Devin and Copilot, research 7141-71,
section 2.3) and to `.agents/skills/` (REQ-HRN-270), because Antigravity
ignores `.claude/skills/` and discovers workspace skills under
`.agents/skills/<name>/SKILL.md`
([mission 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
section 2). Claude Code skips `verify` before a test-only commit, which
`red-first` covers (RFC-0008 REQ-BLD-043). `tdd` is a procedure an agent
chooses for one requirement, in line with Anthropic's advice to "Avoid
mandatory delegation."
([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).
Repository skills under `agents/skills/` follow explicit target versions
(`v0.0` or `v0.1`, amending D40ff-010; D717a-005, D717a-006, REQ-HRN-284)
with no unversioned deferred bucket: `verify` and `tdd` ship in `v0.0`
scaffolding (REQ-HRN-059), and high-leverage workflow skills are scheduled
explicitly in `v0.0` or `v0.1` as observed gaps or repeated procedures
justify them ("Mistake to rule").

### Hooks

One implementation per hook, run as `node tools/agent-hooks/src/<hook>.ts`
(or `node ../tools/agent-hooks/src/<hook>.ts --via agy` from
`.agents/hooks.json`), wired in `.claude/settings.json`,
`.cursor/hooks.json` and generated `.agents/hooks.json` (REQ-HRN-285, 286).

| Hook | Claude Code event | Cursor event | Antigravity event (`.agents/hooks.json`) | On internal error |
| ------ | ------------------- | -------------- | ------------------------------------------ | ------------------- |
| `corpus-guard` | `PreToolUse` (Write, Edit), `onFailure: "block"` | `preToolUse`, matcher `Write`, `failClosed: true`; `tool_input.content` holds the whole new file | `PreToolUse` (`write_file\|edit_file`), exit-0 `{"decision":"deny","reason":"..."}` | block (top-level `try/catch` exit-0 JSON deny under `--via agy`, REQ-HRN-274) |
| `credential-guard` | native `permissions.deny` (`.claude/settings.json`) | native `permissions.deny` (`.cursor/cli.json`, `.cursorignore`) | `PreToolUse` (`read_file\|run_command\|call_mcp_tool\|mcp_.*`), exit-0 `{"decision":"deny","reason":"..."}` (RFC-0004 REQ-SEC-164) | block via top-level `try/catch` exit-0 JSON deny (REQ-HRN-274) |
| `format-on-edit` | `PostToolUse` (Write, Edit) | `postToolUse`, matcher `Write`, lint findings as `additional_context` | `PostToolUse` (`write_file\|edit_file`), appends findings via `overwriteResult` preserving original `result` | allow |
| `session-context` | `SessionStart` | `sessionStart`, `additional_context` | `SessionStart` (`conversationId === rootConversationId`), `injectSteps` (`systemMessage`) | allow |
| `subagent-context` | `SubagentStart`, `additionalContext` | none: `subagentStart` cannot add context | `SessionStart` (`conversationId !== rootConversationId`, REQ-HRN-279), `injectSteps` (`systemMessage`) | allow |
| `test-first` | `PreToolUse` (Write, Edit, Bash) | `preToolUse`, matcher `Write`; `beforeShellExecution` | `PreToolUse` (`write_file\|edit_file\|run_command`), exit-0 `{"decision":"deny"}` in `enforce` mode | allow |
| `pr-preflight` (planned) | `PreToolUse` (Bash) | `beforeShellExecution` | `PreToolUse` (`run_command` and REQ-DLV-022's GitHub MCP tools), exit-0 `{"decision":"deny"}`, once an RFC-0014 probe shows it fires (REQ-DLV-023) | allow with a warning; CI stays authoritative (REQ-DLV-021) |

The planned `pr-preflight` hook applies
[RFC-0016's title checks](0016-change-delivery-lifecycle.md#title-checks)
to `gh pr create` and `gh pr edit` (REQ-DLV-020 to 023, D65ce-021).
Issue #314 tracks implementation and proof. Add the hook's file to
the table when it ships.

Turn-end `Stop` hooks run neither `npm run check` nor unit tests across any
supported harness (D717a-018, REQ-HRN-285). Run the full check locally
before pushing. Lefthook also configures it for `pre-push`. CI runs tests
and guards separately. Full CI enforcement remains outstanding (#244,
D2882-043). Per-edit and per-commit checks include `PostToolUse`
`format-on-edit`, `PreToolUse` `corpus-guard` and Lefthook `pre-commit`
(`corpus-guard` and `secret-scan`).

`format-on-edit` also gives REQ-HRN-028's reminder after a write to
`docs/decisions.md` or `docs/design-principles.md` (in Cursor as
`additional_context`, in Antigravity appended through `overwriteResult`).
`session-context` writes the session's harness-reported attestation values
for the `commit-msg` hook ([RFC-0007](0007-agent-attestation.md), "Filling
the values"), lists the context profiles (REQ-HRN-291), surfaces overdue
`pins.yml` runs across Claude Code, Cursor and Antigravity (RFC-0014
REQ-HRN-151, D717a-003) and runs a fast (`<10 ms`) dependency check
(REQ-HRN-292, D717a-019). Its whole top-level output stays under 15,000
characters (REQ-HRN-290, D65ce-011): text that would reach the cap is cut
to fit and ends with a truncation marker. It prints the failing features
before the latest progress entry, so while the sections up to the failing
features fit under the cap, a cut falls in the progress entry and the
failing features agents act on stay whole (v1.16; the Session Commander's
ruling on RFI 65ce-4-2). At `e3a9fdb` the output reached
its 9,800-character cut point under the 10,000 cap; with v1.15 it reaches
its new 14,700-character cut point (measured by mission
65ce-4-budgets-and-decisions with `tools/agent-hooks/src/session-context.ts`
over this repository). When root `package-lock.json` is
present, it verifies `node_modules/` presence and compares
`package-lock.json` against `node_modules/.package-lock.json`, ignoring the
root `""` entry and uninstalled `optional: true` platform packages that
npm's hidden lockfile omits. When `node_modules/` or
`node_modules/.package-lock.json` is missing,
unreadable or stale, it emits one factual status line naming the condition
and directing the agent to run `npm ci` (within REQ-HRN-290's
15,000-character cap and REQ-HRN-056's facts-only rule); when dependencies
match or `package-lock.json` is absent, it emits no dependency line.

Each file `session-context` writes for a real session is
`agent-attestation/<UUID>.json`, named by its harness session ID. The last
step of `npm run check`, RFC-0008's `check:leaks -- --after`, fails on any
other name there, macOS metadata files aside (D65ce-036), and on a
test-pattern UUID (`00000000-...`), naming each file with the command that
removes it (REQ-HRN-306). Every such file found so far came from a probe, a
test or a retired hook (note
[65ce-22](../docs/research/65ce-22-attestation-leaks.md), sections 3 and
4), so the session commander removes it at once, after checking that it
holds no live session's values. The same step reports session files older
than 30 days as information only (REQ-HRN-307): no requirement prunes them
yet, and the check deletes nothing.

Cursor also runs the hooks wired in `.claude/settings.json`, with
Cursor-shaped input, so the Claude Code wiring passes `--via claude` and
the hook steps aside in Cursor (REQ-HRN-025).

Antigravity hook mechanics
([mission 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
section 3):

- Hook commands run synchronously via `sh -c` on Unix and `cmd /c` on
  Windows with process `cwd` equal to `.agents/` (the directory holding
  `hooks.json`), even when `agy` starts in a subdirectory. Every command in
  `.agents/hooks.json` is bare
  `node ../tools/agent-hooks/src/<hook>.ts --via agy` with no POSIX shell
  syntax (REQ-HRN-286). `.agents/hooks.json`
  separates `"viewsesh-credential-guard"` (`PreToolUse` `credential-guard`)
  from `"viewsesh-harness"` (`SessionStart`, `corpus-guard`, `test-first`,
  `format-on-edit`, with zero `Stop` hooks) so the maintainer can bypass
  credential-read denies via `"enabled": false` without disabling the other
  hooks ([credential deny rules](../docs/engineering/credential-deny-rules.md)).
- `PreToolUse` blocks only on exit 0 with valid protojson
  `{"decision":"deny","reason":"..."}`. Unrecognized top-level keys fail
  deserialization and fail open, and both exit 1 and exit 2 fail open for
  workspace hooks (probe 2a), with no per-hook `failClosed` field.
  `corpus-guard` and `credential-guard` mitigate caught internal errors by
  catching exceptions at top level and emitting exit-0 JSON deny naming
  the error and directing the operator to inspect the hook and run
  `npm run check` (REQ-HRN-274); process crash, missing Node or timeout
  stays a fail-open residual risk documented in
  [RFC-0004](0004-threat-model.md) (T15, T16) and
  [credential deny rules](../docs/engineering/credential-deny-rules.md).
- `SessionStart` fires once per conversation and once per subagent,
  carrying `conversationId`, `rootConversationId` and `modelName`:
  `session-context --via agy` runs the top-level summary (including the
  REQ-HRN-292 dependency check) when `conversationId === rootConversationId`
  and dispatches the `subagent-context` block when
  `conversationId !== rootConversationId` (REQ-HRN-279, 287).

Agent hooks are a convenience layer, not the guarantee
([mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
section 6):

- A failed or timed-out Claude Code hook lets the call through unless its
  wiring sets `onFailure: "block"` (v2.1.295+). The `corpus-guard` wiring
  sets it, and `permissions.deny` rules back it up.
- A session started in a subdirectory loads none of the root project hooks
  and misses the root `@` imports: `@AGENTS.md` (probes D, E) and
  `@docs/design-principles.md` (session commander probe, 2026-12-08).
  `CLAUDE.md` tells agents to start at the repository root.
- `PostToolUse` does not fire for files written through Bash. Run
  `npm run check` over the working tree before pushing (D717a-018,
  D2882-043).

Lefthook runs the corpus guard (REQ-HRN-017) and secret scan (RFC-0004
REQ-SEC-154) on staged files. The CI `guard` job runs both on pull
requests (D7141-010). Run `npm run lint:md` separately (REQ-HRN-013).
The staged checks, `npm run check` and PR workflows currently omit that
command (#159). Markdownlint exempts `**/CLAUDE.md` from MD041 because
the first line imports `@AGENTS.md`. MD013 skips tables and code blocks.

The [tool evaluations](../docs/engineering/tool-evaluations/README.md)
record the approvals (D7141-063) and mission 7141-40's Phase 2 tests.
The root `package.json` currently pins Lefthook 2.2.1 and
markdownlint-cli2 0.24.1. See the [commands](../AGENTS.md#commands).

#### Hook transitions to Phase 8 (`REQ-HRN-177`)

[RFC-0017](0017-harness-engineering.md) defines the shared hook lifecycle,
template, generated shim layout (`-cc`, `-ag`, `-cu`, `-cd`) and
qualification model (`D2432-006`). Planned Phase 8 RFCs (`0024` to `0035`,
`Df9cf-040`, S4, S5) own the twelve individual hook contracts. Existing
Accepted rows in this RFC stay intact until Phase 8 adopts each replacement
and verifies surface delivery and consumer migration (`D2432-008`,
`Df9cf-039`, `REQ-HRN-177`). Each Phase 8 contract preserves the retained
clauses below:

| Active RFC-0005 rows | Phase 8 transition | Destination RFCs | Retained obligations to verify |
| --- | --- | --- | --- |
| `REQ-HRN-026`, `287` | Move from a shared input shape to native per-hook contracts | `0024` to `0035` (`#355`) | Malformed/missing fields, alias conflicts, duplicate suppression (`025`), preserved original results, native exits and fail-closed exit-0 denials (`274`) |
| `REQ-HRN-056` | Admit concise retrieval instructions beyond facts-only output | `0024`, `0025` (`#334`, `#354`) | Plain positive phrasing, authoritative source links and direct recovery access |
| `REQ-HRN-255`, `279` | Remove arbitrary child output caps and facts-only restriction | `0024` (`#334`, `#354`) | Verified delivery to the actual child, profile and path routing, and native agent-type discovery limits |
| `REQ-HRN-290`, `291` | Replace truncating startup summaries with fresh retrieval instructions | `0024`, `0034` (`#334`, `#354`) | Access to failing features, complete latest progress entry, and all profile IDs, paths and totals without silent truncation |
| `REQ-HRN-292` | Separate readiness verification from startup summaries into `dependency-check` | `0026` (`#191`, `#354`) | Installed lockfile and pin comparison, optional platform package handling, actionable `npm ci` guidance and independent missing-Node diagnostics |

### Test-first hook

Instructions alone do not keep agents test-first: with a TDD rule in one
practitioner's `CLAUDE.md`, "the test file was committed after the source
file 6 out of 10 times."; a stronger prompt plus a deterministic
`PreToolUse` hook raised test-first commits to "9 of 10 (up from 4 of 10)"
([Imoto](https://dev.to/kenimo49/i-told-claude-code-to-do-tdd-it-wrote-the-test-after-the-code-6-out-of-10-times-31kd),
n = 10, one practitioner). The `test-first` hook (REQ-HRN-061 to 065) is
that check at write time. CI's `red-first` and `test-integrity` jobs stay
the guarantee (RFC-0008 REQ-BLD-043, 045 to 047, 128).

- **Source file.** A file under the `src/` directory of a workspace in
  `packages/`, `apps/` or `tools/`. Its test is a test file of the same
  workspace (RFC-0008 REQ-BLD-031) with a test whose name starts with
  `REQ-`, found as `npm run trace` finds them (RFC-0008, "Script
  contract").
- **Writes it sees.** Write and Edit; and shell commands whose text writes
  to a source file by a pattern it knows: `>` and `>>`, `tee`, `sed -i`,
  `perl -i`, `cp`, `mv`, `install`, `patch`, `git apply`, and
  `git checkout` or `git restore` with a path. A write from inside a
  script or `node -e` passes unseen, as in TDD Guard ("agents can modify
  files without triggering TDD validation", research 7141-71, section
  2.5); that is why CI stays the guarantee.
- **Modes.** In `observe` it logs and allows; in `enforce` it denies with
  the reason and the bypass syntax. It starts in `observe` (RFI 05fc-3,
  session commander, review after), as Anthropic rolls out a gate ("We've
  set it up with off, observe, and enforce modes.",
  [verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)).
  It moves to `enforce` only by a decision in the decision log, which
  "Gate decisions" makes due after ten feature pull requests. The hook
  reads the mode from the branch's merge base, so a branch's own edit to
  `agents/gate-modes.json` changes the mode only after it reaches `main`.
- **Limits.** One requirement-named test opens the gate for its whole
  workspace on that branch, so the hook checks order, not coverage; the
  code reviewer and `red-first` check that each claimed requirement has
  its own test. In `enforce` mode an agent can write its own bypass
  entry, which the reviewer judges in the pull request ("Bypass").
- **Bypass.** Refactors, generated code and a requirement whose test
  lives in another workspace get an entry with a reason in
  `.test-first-bypass` (REQ-HRN-063). `npm run verify` prints the
  branch's observe-mode and bypass entries for the pull request's "Test
  changes" section (REQ-HRN-065), where the reviewer judges each entry
  and its reason.
- **Cost.** It runs `git` (the merge base, the changed file names), never
  the tests, so it stays inside the 5 s default `PreToolUse` timeout of
  the agent CLI 2.x (research 7141-71, section 4). It needs no model call,
  unlike TDD Guard and Probity, so its tests are ordinary unit tests
  (D7141-020). On an internal error it allows (REQ-HRN-012).
- **Log.** `viewsesh/test-first.jsonl` in the worktree's git directory, so
  it is never tracked and each worktree keeps its own (REQ-HRN-064).

### Corpus guard

`tools/agent-hooks/src/corpus-guard.ts` is one file with no dependencies.
Its rules G1 to G9 refine those of
[research 7141-5](../docs/research/7141-5-oss-devops-plan.md), section 8.2.
`npm run guard -- --help` lists its modes and exit codes.

| Mode | Scans | Used by |
| ------ | ------- | --------- |
| `--hook` | the path and new content of an agent's write or edit: G1, G3 and G4 only, so agents can still write scratch notes that name local paths | agent hooks (REQ-HRN-007) |
| `--staged` | the staged bytes of added and changed files | git pre-commit |
| `--pre-push` | every commit being pushed; for a new branch, every commit not on the remote | git pre-push |
| `--range <base>..<head>` | every commit of a pull request, so a leak removed later still fails | CI `guard` job |
| `--tree [--ref <rev>]` | every file of a revision, without a checkout | CI `guard` job; leak checks |

- G1 real-data directories, in any case: `corpus/` and `.corpus-out/` at
  the root; anywhere, `.viewsesh-dev/` (the development library of
  [RFC-0001](0001-architecture.md) REQ-STO-003) and any `*.viewsesh`
  directory or file.
- G1 extensions: `.jsonl`, `.ndjson` and `.pb`, with or without a further
  extension (`.gz`, `.zst`, `.1`, `.bak`); and the databases `.db`,
  `.sqlite`, `.sqlite3` and `.vscdb`, with or without a hyphen suffix
  (`-wal`, `-shm`, `-journal`) or a further extension (`.backup`). A name
  ending in a source, configuration or document extension is never G1 by
  extension, so generated sources such as `x.pb.go` pass: `.sql`, `.json`,
  `.textproto`, `.txt`, `.md`, `.csv`, `.yaml`, `.yml`, `.toml`, `.html`,
  `.css`, `.ts`, `.mts`, `.cts`, `.tsx`, `.js`, `.mjs`, `.cjs`, `.jsx`,
  `.go`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.py`, `.rs`, `.swift`,
  `.java`, `.kt`, `.rb`, `.php` and `.cs`. `.gitignore` ignores the
  transcript names (`.pb` only without a further extension) and the
  databases with their hyphen suffixes.
- G4 shapes, by an object's own keys: three of the Claude Code keys
  `sessionId`, `parentUuid`, `uuid`, `cwd`, `gitBranch`, `isSidechain`,
  `userType`, `requestId`, `leafUuid`, `logicalParentUuid`, `agentId` and
  `toolUseResult`; or the Codex, Antigravity and Cursor signatures of
  [RFC-0003](0003-ingest-adapters.md#content-signatures), loosened: Codex
  needs `timestamp`, `type` and `payload` with any `type`, Antigravity
  `step_index` and two more of its keys, Cursor exactly two keys, a string
  `role` and a `message`. A key counts only with a scalar value, except
  `toolUseResult` and `payload`, so a field catalog that maps keys to
  statistics is not a record.
- Where records are found: a line or block that parses as JSON, every
  balanced `{...}` or `[...]` span of up to 4 MiB in other text that
  parses, and JSON held in a string value, up to 12 levels of nesting;
  past that, a Claude Code, Codex or Antigravity shape found by key
  patterns anywhere in what is left counts as unmarked (fails closed, even
  for marked records). Every object whose own keys form a shape needs its
  own marker, so a marked record covers neither a neighbour nor a record
  nested in it. Text outside such spans is judged by key patterns,
  JSON-escaped ones included, and needs the marker with an unescaped
  quote. The span search is linear in the text's length: parsing stops
  after about 8 times that length, and any shape in the unparsed text then
  counts as unmarked (fails closed).
- The synthetic marker counts only in each record's own designated field
  (7141-5 section 8.2), as rule 4 of the
  [fixtures guide](../fixtures/synthetic/README.md) fixes them: a Claude
  Code record's own `cwd` under `/synthetic/viewsesh-fixture/`; in other
  formats, the key `viewsesh_fixture` with the value
  `viewsesh-synthetic-fixture` at the top level (inside `message` for an
  agent CLI `role` and `message` line), or a path under
  `/synthetic/viewsesh-fixture/` as a value of the record or of an object
  directly in it, such as a Codex `payload.cwd`. For formats other than
  Claude Code, the guard accepts any own string value, or one in an own
  object, equal to `viewsesh-synthetic-fixture` or starting with
  `/synthetic/viewsesh-fixture/`, which covers those fields.
- G5 home paths: `/Users`, `/home` and `/var/home` in any case, also under
  a Git Bash drive (`/c/Users`), a WSL or Cygwin mount (`/mnt/c/Users`,
  `/cygdrive/c/Users`), `/Volumes/<disk>` or `/System/Volumes/Data`, and
  JSON-escaped once or twice; `C:\Users` with either separator or a
  URL-encoded colon; UNC paths (`\\wsl.localhost\<distro>\home\<name>`,
  `\\<host>\c$\Users\<name>`, deeper shares); WSL and `vscode-remote://`
  URIs. Each line is also read with `%2F`, `%5C`, `%3A`, `%2B`, `%40` and
  `%25` decoded up to three times, for paths and emails. `$USER`,
  `%USERNAME%`, `${...}`, `<name>` and `...` are placeholders.
- G6 also reports a file that starts with a gzip, zip (empty and spanned
  too), 7z, xz, zstd, bzip2, lz4 (legacy too) or zlib header, whose
  content the guard cannot read. The zlib header `78 5e` is plain text
  (`x^`), so it counts only when the first 16 bytes hold a non-whitespace
  control byte or are not valid UTF-8. Raw deflate and Brotli have no
  header and are not detected.
- UTF-16 files are decoded before the text rules run, and are read as raw
  bytes too, so a UTF-16 prefix or a stray byte-order mark hides nothing.
  In files with NUL bytes the rules run twice: with NULs as line breaks,
  and with NULs removed, which turns UTF-16 or UTF-32 text after other
  bytes back into ASCII.
- `.viewsesh-guard.local` (G7) and `VIEWSESH_CORPUS` (G8) stay on the
  developer's machine and never reach CI.

### Doc reviewer

[`agents/prompts/doc-reviewer.md`](../agents/prompts/doc-reviewer.md) is the
single prompt. The generator wraps it as a Claude Code subagent
(`.claude/agents/doc-reviewer.md`), a Cursor subagent
(`.cursor/agents/doc-reviewer.md`, `model: inherit`, `readonly: false`,
D7141-023) and an Antigravity subagent (`.agents/agents/doc-reviewer.md`,
REQ-HRN-271), so the reviewer runs in its own context in those three tools
(with Codex TOML reviewers in
[RFC-0023](0023-harness-codex.md#artifact-delivery)).
It reviews a file it did not write, fixes it in place and returns a verdict
(`pass`, `fixed` or `needs-author`) for the PR body. Cursor and Antigravity
have no counterpart to `.claude/workflows/doc-review.js`, so either reviews
many files by launching parallel `doc-reviewer` subagents. Deterministic
checks (REQ-HRN-013 and 014) run first; the reviewer judges what tools
cannot: concision, single source, accuracy. Under D717a-013, `ci:pin-bump`
edits zero `.md` files, so REQ-HRN-016 needs no bot `.md` exemption
(RFC-0008 REQ-BLD-133).

### Code reviewer

[`agents/prompts/code-reviewer.md`](../agents/prompts/code-reviewer.md) is
the independent review that D7141-016 requires before a merge. The
generator wraps it as the doc reviewer is wrapped across Claude Code,
Cursor and Antigravity (REQ-HRN-041, 271). It reviews a pull request or a
commit range it did not write: tests first, then the code against each
claimed requirement, then the review rules: the hard rules, the
`AGENTS.md` files the diff touches, `REVIEW.md` and the area rules of the
paths it touches, read from the base commit (REQ-HRN-053, "Review rules").
It never edits, stages, commits or pushes (REQ-HRN-045); the caller posts
its output as a pull request comment. A change to Markdown files only,
none under `agents/`, skips code review (relying on `doc-reviewer`, plus
`compliance-verifier` and `rfc-reviewer` where triggered).

Since v1.18 (D65ce-042) the reviewer names each claimed requirement's
subject (the component it governs) and records in a `Subject` column how
the passing tests reach it: they run the default wiring (`default`), run
it against scrubbed output recorded from the real tool (`recorded`) or
only replace it (`stand-in`); `none` marks a requirement no test proves
(REQ-HRN-072). A `recorded` fixture names the tool version and command
that produced it, and for a spawned CLI a fake binary that replays it
checks the arguments it receives. A requirement that governs wiring run
outside the test process, or a parser of an external tool's output (P15),
and reads `stand-in` fails (REQ-HRN-070), whatever its RFC's test plan
names: harness-evaluation defects passed review with tests that proved
an injected runner and output parsed in advance in place of the real
CLI, and a temporary repository under the caller's environment in place
of a git hook's
([note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md),
sections 3 and 4.4). The launchd defect, whose test checked the plist's
text, falls instead to the Definition of Done's environment evidence
(D65ce-038) and the `[environment]` proof tag (D65ce-039). Every
validator reports what it rejects where its caller or the operator sees
it, with a test that asserts the report (REQ-HRN-071), as pull
request #149 made the status writer do. In v0.1 a coverage check over
`tools/**` lists default dependencies that no test executes
(REQ-HRN-074), a mechanical backstop under the reviewer's judgement.

The writing-skills baseline for v1.18 ran `code-reviewer.md` v1.1 over a
throwaway repository with that shape: in a session whose delegates load
the superpowers `test-driven-development` skill, every reviewer caught
the stand-ins, so the rule matters for reviewers started without that
context, as those of pull requests #91 and #93 were. With v1.2,
reviewers filled the `Subject` column as specified, failed the stand-in
version and raised no REQ-HRN-070 finding on the version proved through
recorded output. The runs, their fixture repositories and their verdicts
are in the Evidence section of v1.18's pull request.

Under `REQ-HRN-178` (`D2882-008`), the reviewer's `followed` result also
covers a Proposed RFC requirement whose proof is assigned to a sibling
mission, naming the responsible mission and outstanding proof while
leaving P8 and feature-status rules unchanged.

### Compliance verifier and RFC writer prompts

D40ff-010 (amended by D717a-005 and D717a-006) adds two saved prompts under
`agents/prompts/`, both plain and positive and covered by
`npm run lint:instructions` (REQ-HRN-067, D7141-125):

- **[`compliance-verifier.md`](../agents/prompts/compliance-verifier.md)**
  (REQ-HRN-278, 281, 284): an independent, read-only compliance check run
  over code, harness artifacts and Markdown files against the governing
  RFCs, settled decisions (`docs/decisions.md`), design principles
  (`docs/design-principles.md`) and actionable failure conditions
  (D40ff-008). `npm run agents:sync` generates it as a read-only subagent
  for Claude Code, Cursor and Antigravity: `.claude/agents/compliance-verifier.md`
  (`model: inherit`, `disallowedTools: [Edit, Write, NotebookEdit]`),
  `.cursor/agents/compliance-verifier.md` (`model: inherit`, mirroring
  `code-reviewer`'s `readonly` setting once the Cursor `readonly` probe
  settles it), and `.agents/agents/compliance-verifier.md`
  (`tools: [read_file, run_command, send_message]`, REQ-HRN-271). It runs
  on every pull request touching `rfcs/`, `docs/decisions.md`,
  `docs/design-principles.md`, `**/AGENTS.md` or `agents/`, plus code and
  harness pull requests as applicable; when a change edits
  `agents/prompts/compliance-verifier.md` itself, the caller runs the
  check from the base commit's copy (mirroring REQ-HRN-068). Its verdict
  block holds `VERDICT: pass | fail | needs-author`, `TARGET:`,
  `AUTHORITIES:`, `BLOCKING:`, `NON-BLOCKING:` and `EVIDENCE:`, recorded in
  the pull request body alongside `doc-reviewer.md` verdicts. If a pull
  request touching those paths omits the block or records any verdict other
  than `VERDICT: pass`, CI fails, prints the triggering paths and directs
  the author to resolve blocking findings, run
  `agents/prompts/compliance-verifier.md` and record a passing verdict
  (REQ-HRN-278). On harness code it also applies the code reviewer's
  stand-in and rejection checks (REQ-HRN-070, 071) as compliance with
  D65ce-042, naming the missing test or report as the required action
  (REQ-HRN-073).
- **[`rfc-writer.md`](../agents/prompts/rfc-writer.md)** (REQ-HRN-284): a
  saved prompt read by authors writing or amending RFCs and governed
  Markdown files, covering RFC-0000 structure, frozen accepted IDs
  (D7141-041), plain positive instructions (D7141-125) and actionable
  failure conditions (D40ff-008). It starts as a saved prompt in `v0.0`,
  while any repository skill packaging under `agents/skills/` carries an
  explicit `v0.0` or `v0.1` target version (D717a-005, D717a-006).

### Antigravity subagents

`npm run agents:sync` generates Antigravity custom subagents under
`.agents/agents/<name>.md` (REQ-HRN-271, 283) with YAML frontmatter `name`,
`description`, `model: inherit` and explicit `tools` allowlists
([mission 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
section 4):

| Subagent | Source prompt | `tools` allowlist | Profile appended |
| ---------- | --------------- | ------------------- | ------------------ |
| `doc-reviewer` | `agents/prompts/doc-reviewer.md` | `[read_file, edit_file, run_command, send_message]` | `agents/profiles/doc-reviewer.md` |
| `code-reviewer` | `agents/prompts/code-reviewer.md` | `[read_file, run_command, send_message]` | `agents/profiles/code-reviewer.md` |
| `compliance-verifier` | `agents/prompts/compliance-verifier.md` | `[read_file, run_command, send_message]` | none (saved prompt carries its reading list) |
| `rfc-reviewer` | `agents/prompts/rfc-reviewer.md` | `[read_file, run_command, send_message]` | `agents/profiles/rfc-reviewer.md` |

Omitting `write_file` and `edit_file` from `code-reviewer`,
`compliance-verifier` and `rfc-reviewer` enforces read-only tool declarations
directly in Antigravity (verified in probe 3b). In `agy` 1.5.28, `agy agents`
omitted workspace subagents from its listing while `agy -p --agent <name>`
and `invoke_subagent(TypeName="<name>")` loaded them cleanly (probes 3a to
3c).

### RFC reviewer

`rfc-reviewer` joins the reviewer subagent family (`REQ-HRN-179` to `181`,
`D8326-016`, [RFC-0000](0000-rfc-process.md) `REQ-GOV-016` to `020`, S6). Its
canonical sources live in `agents/skills/rfc-reviewer/SKILL.md` (multi-pass
procedure, comment taxonomy and convergence loop),
`agents/profiles/rfc-reviewer.md` (required reading set, capped at 2,000
characters per `REQ-HRN-252`) and `agents/prompts/rfc-reviewer.md` (read-only
role mission and CI verdict block). `npm run agents:sync` generates native
subagent definitions across all four harnesses (`.claude/agents/rfc-reviewer.md`,
`.cursor/agents/rfc-reviewer.md`, `.agents/agents/rfc-reviewer.md` and
`.codex/agents/rfc-reviewer.toml`) with the profile body appended.

**Enrolled repository predicate (`REQ-HRN-179`, `REQ-HRN-180`):** a repository
is enrolled if and only if any of the following holds: (1) any of the three
canonical files (`agents/prompts/rfc-reviewer.md`,
`agents/profiles/rfc-reviewer.md` or `agents/skills/rfc-reviewer/SKILL.md`)
exists in the working tree; (2) `rfcs/0005-agent-harness.md` defines
`| REQ-HRN-179 |`; or (3) when checking a git `--range <base>...<head>`, the
`<base>` commit satisfies (1) or (2). Both `agents:sync` and `pr-review-check`
enforce this predicate so deleting `agents/prompts/rfc-reviewer.md` on a PR
branch cannot disable the gate.

**Base-commit protection and bootstrap rule (`REQ-HRN-181`):** whenever a pull
request edits `agents/prompts/rfc-reviewer.md`,
`agents/profiles/rfc-reviewer.md` or `agents/skills/rfc-reviewer/SKILL.md`,
callers execute all three files from `<base>` (`git show <base>:...`). Only
when `<base>` predates `rfc-reviewer` (a bootstrap PR introducing the reviewer),
callers execute head sources in an independent fresh read-only session and
record the bootstrap disclosure in both `EVIDENCE:` and the PR body.

**Per-harness read-only enforcement limits (`REQ-HRN-181`, `P24`,
`D2882-024`):** generated read-only constraints differ by surface. Cursor sets
`readonly: true`; Claude Code sets `disallowedTools: [Edit, Write,
NotebookEdit]` while leaving `Bash` available; Antigravity sets `tools:
[read_file, run_command, send_message]` while leaving `run_command` available;
Codex `.codex/agents/rfc-reviewer.toml` carries prose-only instructions without
a native sandbox declaration. Until stronger native sandboxes ship under
`#201` and `#354`, callers verify `git status` stays unchanged after every
`rfc-reviewer` run.

**CI wiring, rollout transition and rollback (`REQ-HRN-180`):**
`tools/ci/src/pr-body.ts` parses `## RFC review` blocks and near matches for
`tools/md-lint/src/pr-review-check.ts` (`ci:doc-review` inside `pr.yml`'s
`doc-review` job and `npm run pr:preflight`, preserving `REQ-DLV-014` parity
and the six frozen `REQUIRED_SECTIONS` of `REQ-DLV-010` with zero ruleset
churn; optional dedicated `rfc-review` job naming is surfaced under
`D8326-017`). Once `M8326-021` lands on `main`, open or newly rebased RFC pull
requests satisfy `## RFC review` via a passing `rfc-reviewer` block or
`EXEMPT: mechanical — <reason>` when strictly mechanical; emergency rollback
splits `pr.yml` into `--doc-only` and `--compliance-only` steps (preserving
`REQ-HRN-278` and `REQ-PRC-026`) or reverts the enrollment commit.

### Hook-writer role (`REQ-HRN-174`)

`hook-writer` is a narrow exception to the reviewer-only generated subagent
design (`Df9cf-038`, `Df9cf-062`, S4). Its canonical sources live in
`agents/skills/hook-writer/SKILL.md` (procedure),
`agents/profiles/hook-writer.md` (required context) and
`agents/prompts/hook-writer.md` (role mission). `npm run agents:sync`
generates native `hook-writer` agent definitions across Claude Code (`CC`),
Antigravity (`AG`), Cursor agent CLI 2.x (`CU`) and Codex (`CD`). Each
surface requires separate launch evidence before activation. See the
source-to-agent flow in
[FIG-0005-02](../docs/engineering/rfcs/0005-agent-harness-diagrams.md#fig-0005-02).

### Changes other documents need

Historical document-change records for `v1.6` to `v1.18` live in
[REF-0005-04](../docs/engineering/rfcs/0005-agent-harness-rollout.md#ref-0005-04).

The [RFC directory guide](AGENTS.md) reaches the full process through
[RFC-0000](0000-rfc-process.md). Consolidating the amendments there
resolves the gap noted in research 7141-71, section 3 (S3).

Still needed (v1.25 to v1.28, tracked across Phases 7 to 11 and M8326-021):

- `#201`, `#275`, `#308`, `#309`: implement `REQ-HRN-171` and `172`
  (delete `.cursor/cli.json`, retain `REQ-DLV-022` pull-request tool denies
  and Codex credential controls, and align `tools/repo-check/` and
  `docs/engineering/credential-deny-rules.md`).
- `#334`, `#342`, `#354`, `#355`: author Phase 8 per-hook RFCs (`0024` to
  `0035`) under `REQ-HRN-177`, migrate area rules to `area-context` before
  retiring `area-rules` (`REQ-HRN-175`), ship `hook-writer` artifacts and
  native launch proofs (`REQ-HRN-174`), and enforce selection-before-measurement
  reading recovery (`REQ-HRN-173`).
- `#356`: restore `tools/AGENTS.md` and `tools/CLAUDE.md` and verify
  presence and native receipt (`REQ-HRN-176`).
- `#344`, `#372`: update `agents/prompts/code-reviewer.md` and reviewer
  tests for Proposed sibling-mission `followed` verdicts (`REQ-HRN-178`).
- Phase 9 (`0018` to `0020`, `0023`): complete native harness mechanics and
  per-surface qualification records linked from
  [RFC-0017](0017-harness-engineering.md).
- `#200`: update [RFC-0016](0016-change-delivery-lifecycle.md)
  ([Lifecycle and terms](0016-change-delivery-lifecycle.md#lifecycle-and-terms)
  replacing the retired `REQ-PRC-012` reference, `REQ-DLV-007` adding
  `rfc-reviewer` beside document and compliance verdicts, and the
  [PR contract](0016-change-delivery-lifecycle.md#pull-request-contract)
  Headings table noting conditional `## RFC review`) and `pr.yml` job/step
  labeling per `D8326-016` and `D8326-017` feedback.
- `#201`, `#354`, `#223`: run separate native read-only launch probes across
  `CC`, `CU`, `AG` and `CD` plus base-commit source evaluation tests
  (`REQ-HRN-181`) and `RFC-0014` multi-trial behavioral qualification
  (`F-GOV-002`).

## Alternatives

- Symlinked guides: rejected; unreliable on Windows checkouts.
- Hand-kept copies per tool: rejected; they drift.
- `AGENTS.md` only: rejected; path scoping needs each tool's rule format,
  and Claude Code reads a directory's `AGENTS.md` only through a
  `CLAUDE.md` that imports it once any `CLAUDE.md` exists above
  ([mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md)).
- Hooks as `.sh` and `.ps1` pairs: rejected; two implementations of one
  behaviour. Node runs TypeScript directly on all three systems.
- A review ledger file of content hashes: rejected; churns on every edit.
  The PR-body check enforces the same thing.
- Every area's detail in the root `AGENTS.md`: rejected; every session
  would pay for it, and the root guide is capped at 150 lines
  (REQ-HRN-001).
- A nested `AGENTS.md` per area in place of area rules: rejected; areas
  such as logging and security do not follow directories, and Codex and
  the agent CLI 2.x read `AGENTS.md` only from the root down to their
  start directory.
- Invariants in skills: rejected; a skill may never be invoked ("Skills").
- Profiles in skills: rejected for the same reason; a delegate's reading
  set goes in its delegation prompt, the one channel every harness
  delivers, as Anthropic advises for rules a subagent must follow ("What
  reaches each agent").
- A generated subagent per profile: out of scope for `v0.0` and `v0.1`
  (revisit in `v0.2` if needed, D717a-005); only the reviewers, compliance
  verifier (`doc-reviewer`, `code-reviewer`, `compliance-verifier`,
  `rfc-reviewer`, `REQ-HRN-179`) and the narrow `hook-writer` exception
  (`REQ-HRN-174`, `Df9cf-038`) are started by name. The other roles run as
  general-purpose delegates whose prompt carries the profile, which reaches
  Cursor, Antigravity and Codex subagents too.
- Every RFC for every delegate (D7141-074): kept for session 7141 only
  (D7141-151); about 1,130,000 characters, about 65% of a 1M-token
  window by the commander's count (Motivation), against at most 600,000
  under a profile (D65ce-011).
- Hand-written RFC summaries: rejected; they drift from their RFCs, where
  a generated summary is checked on every pull request.
- The principles' citation lists moved to `decisions.md` (research
  [7141-80](../docs/research/7141-80-cursor-context.md), proposal 1),
  for the always-loaded budget: rejected; D7141-048 and P20 require each
  principle to cite its decisions, and alone the move saved 2,308
  characters, leaving 24,568 in Claude Code at `ce3e010`, over 24,000.
  Moving the version history, with v1.33's two new clauses, brought it
  down by 3,603.
- Raising the always-loaded budget immediately: replaced by the three-step
  over-budget policy (D40ff-005, D40ff-008, REQ-HRN-289): move single-area
  detail to `agents/rules/` or trim prose first, and raise the budget by
  justified decision or RFI when genuinely needed. D65ce-011 is that
  decision for v1.15's 36,000.
- Using `@[label](path)` in root `AGENTS.md` for Antigravity principles:
  rejected; bare `@docs/design-principles.md` is Claude Code's syntax, so
  generating `.agents/rules/design-principles.md` (`trigger: always_on`,
  REQ-HRN-268) keeps root `AGENTS.md` unchanged across harnesses.
- Relying on Antigravity `trigger: glob` for area rules: rejected for now;
  six glob patterns failed to inject in `agy` 1.5.28 (research 40ff-1,
  probes 1c to 1g). Generating `trigger: model_decision` with `paths` in
  `description` (REQ-HRN-269) works today, while RFC-0014 tracks
  `trigger: glob` as an open probe.
- Packaging `compliance-verifier` and `rfc-writer` as Agent Skills
  immediately: kept as saved prompts in `v0.0` (D40ff-010, REQ-HRN-284),
  while high-leverage repository skills under `agents/skills/` carry
  explicit `v0.0` or `v0.1` target versions rather than an unversioned
  deferred bucket (D717a-005, D717a-006).
- A test-first hook judged by a model (TDD Guard, Probity): rejected; not
  deterministic, a model call per edit, no Cursor support, and shell
  writes escape it (research 7141-71, section 2.5).
- Cursor's Bugbot as the rules reviewer: not evaluated for now (RFI
  05fc-6); `REVIEW.md` and the code reviewer reuse its mechanisms.
- Running `npm run check` or unit tests on turn-end `Stop` hooks: retired
  (D717a-018, REQ-HRN-285); running full checks on every turn end adds
  latency and spurious blocks on multi-step or mid-edit turns, while
  pre-push and CI checks cover delivery (D2882-043) and
  `format-on-edit`, `corpus-guard` and `pre-commit` guard edits and commits.
- Raw byte equality between `package-lock.json` and
  `node_modules/.package-lock.json`: rejected; npm's hidden lockfile omits
  the root `""` entry and uninstalled platform-specific optional packages, so
  byte equality would false-positive immediately after `npm ci`. Structural
  comparison over `lockfileVersion` and installed/non-optional `packages`
  entries finishes in ~1 ms with zero false positives (REQ-HRN-292).

## Security and privacy

Hooks run with the developer's permissions and never use the network.
They log nothing outside the repository, and never their raw input or an
email address or home-directory path from it (REQ-HRN-044). The corpus
guard fails closed, and the git and CI checks back it up, because a leaked
transcript cannot be recalled from a public repository (D7141-010). In
Antigravity, workspace `PreToolUse` hooks fail open on non-zero exit
codes, process crashes or timeouts (`agy` 1.5.28, research 40ff-1);
`corpus-guard --via agy` and `credential-guard --via agy` catch internal
errors at top level to emit exit-0 JSON deny with an actionable message
(REQ-HRN-274), while git hooks, CI and optional user-level
`permissions.deny` rules cover the remaining fail-open window
([RFC-0004](0004-threat-model.md) T15, T16).

The `test-first` log holds paths and decisions only, and stays in the git
directory (REQ-HRN-064). The code reviewer reads its rules from the base
commit, so the review rules applied to a pull request are those already
on `main` (REQ-HRN-053). `rfc-reviewer` applies the same base-commit defense
across all three canonical files (`REQ-HRN-181`), enforces tamper-resistant
enrollment so PR-head prompt deletion cannot bypass CI (`REQ-HRN-180`), pairs
per-harness read-only limits (Codex prose-only instructions; shell-tool
channels on Claude Code and Antigravity) with caller `git status` verification
(`D2882-024`, `P24`) and omits raw pull request text from malformed block and
exemption diagnostics (`REQ-HRN-071`).

`npm run gates:review` reads commit subjects and GitHub's list of workflow
runs, and writes issues that hold commit IDs, run IDs, counts and dates
only, never transcript or log text (D7141-029). It reads GitHub through
`gh` wherever it runs, and writes issues only from its CI job, the one
job of `gates.yml` that holds `issues: write` (RFC-0008). Context
profiles and the RFC summary hold paths, sizes and RFC text, all from
tracked files.

## Test plan

[RFC-0014](0014-harness-evaluation.md) owns the evaluation tiers: the
generator's golden files and the headless `InstructionsLoaded` session
below are its first cases, and a requirement that a model's judgement
fulfils is proved by its behavioural cases.

| Layer | Proves |
| ------- | -------- |
| Unit: guide checks (line caps, the root guide's required sections, a `CLAUDE.md` twin for every `AGENTS.md`, imports, methodology pointer) | REQ-HRN-001 to 004 |
| Integration: an `InstructionsLoaded` hook logs which guide loaded for which file; a headless session reads one file per directory and the log is asserted | REQ-HRN-002, 003 |
| Unit: generator golden files and `--check` drift detection, a hand-added file with no source in `.claude/agents/` included; both reviewers' subagents included; a rule whose path pattern holds a brace expansion fails and is named | REQ-HRN-005, 006, 015, 027, 041, 043 |
| Integration: the code reviewer, run headless over a throwaway repository and a commit range with one passing and one missing requirement test, and a third requirement whose test workspace is absent, leaves the working tree, index and refs unchanged and ends with a `fail` verdict block naming the missing test and reporting the third requirement `followed` | REQ-HRN-045 |
| Unit: each hook fed recorded input from Claude Code, Cursor and the agent CLI 2.x (emails and paths replaced), asserted on exit code and output; a write to `docs/decisions.md` and one to `docs/design-principles.md` each get the reminder | REQ-HRN-007, 008, 012, 025, 026, 028 |
| Unit: `session-context` fed recorded Claude Code, Cursor and Antigravity input prints the failing features and the latest progress entry under 15,000 characters with no instruction file repeated; with a progress entry long enough to reach 15,000 characters, its output is cut to fit and ends with the truncation marker; the failing features print before the latest progress entry, so with that long entry every failing feature line stays whole and the cut falls in the progress entry | REQ-HRN-290 |
| Property-based: the corpus guard never allows a generated transcript outside `fixtures/synthetic/`; no hook's log holds a sentinel email or home-directory path planted in generated input | REQ-HRN-007, 032, 044 |
| CI matrix (macOS, Windows, Linux): all of the above | REQ-HRN-011 |
| CI: markdownlint, `lint:dupes`, PR-body review check; a generated release-tool pull request whose only unlisted Markdown file is `CHANGELOG.md` passes, and the same file in a person's pull request fails; a generated subagent that repeats its saved prompt passes `lint:dupes`; a pull request whose only unlisted Markdown files are generated `.claude/agents/*.md` and `docs/traceability.md` passes | REQ-HRN-013, 014, 016 |
| Unit and CI: a staged synthetic transcript outside `fixtures/synthetic/` fails the pre-commit hook and the CI job | REQ-HRN-017 |
| Unit: each corpus guard rule over in-memory files, failing and passing cases; `.guard-allow` entries; findings and hook messages hold no matched text | REQ-HRN-029 to 039 |
| Integration: `--staged`, `--range`, `--pre-push` and `--tree` over throwaway repositories in the OS temp directory, and their exit codes | REQ-HRN-017, 040 |
| Unit over generated `agents/` trees and repositories: the area rules are exactly the fourteen of "Area rules", `rfcs.md` with `paths` `rfcs/**` among them; an area rule missing a field or an invariant without a check fails; an Accepted RFC that no rule names fails, named, and RFC-0000 passes; a file under `packages/` that no rule covers fails, named; a decision, principle, requirement ID, range or file that does not resolve, and an invariant ID used twice, each fail, named; a 4,001-character body fails and a 4,000-character one passes; `rule-checks.md` and `REVIEW.md` match their snapshots, with the four counts taken from a generated `docs/traceability.md`, and `REVIEW.md` holds no rule a requirement's check holds; a hard rule with no entry and an entry with no hard rule each fail; a generated file that `.gitattributes` does not mark fails | REQ-HRN-046 to 052, 066, 069, 261 |
| Behavioural cases of [RFC-0014](0014-harness-evaluation.md) (REQ-HRN-236), accepted at a pass^3 of 1: the code reviewer over a throwaway repository whose head loosens an area invariant in `agents/rules/` and breaks the base one fails the change on the base invariant and names the rule file as a rules change; a head that changes no rule gets no such line | REQ-HRN-053, 266 |
| Integration: with a head that edits `agents/prompts/code-reviewer.md`, the review runs from the base commit's prompt, shown by a marker line that only the base copy holds | REQ-HRN-068 |
| Behavioural cases of [RFC-0014](0014-harness-evaluation.md) (REQ-HRN-236), accepted at a pass^3 of 1, over throwaway repositories: the code reviewer fails a runner and a version reader proved only through an injected runner, output parsed in advance and a hand-written stream fixture, with `Subject` `stand-in` and a `BLOCKING` line naming each untested default; the same requirements proved by tests that run the defaults through fake binaries replaying scrubbed, recorded output get `recorded` and no REQ-HRN-070 finding; a status writer that drops unreadable versions without a notice is `BLOCKING`, and one whose notice a test asserts passes the "Validators report rejections" row | REQ-HRN-070 to 072 |
| Behavioural cases (RFC-0014 REQ-HRN-236): the compliance verifier over the same two repositories reports the stand-in and the silent drop as blocking, each with its required action, in the first, and neither in the second | REQ-HRN-073 |
| Unit over generated `tools/` workspaces (v0.1): a parameter-default function that no test executes fails the coverage check on a Tier-3 path and warns elsewhere, naming the file and function; one that a test runs passes | REQ-HRN-074 |
| Integration: with a head that drops `REVIEW.md` from `agents/profiles/code-reviewer.md`, the review runs with the base commit's profile, shown by a marker line that only the base copy holds, and the verdict's `NON-BLOCKING` line names the profile as a rules change | REQ-HRN-266, 267 |
| Unit: `subagent-context` fed recorded Claude Code `SubagentStart` input prints its block under 2,000 characters, matching its snapshot; with Cursor-shaped input it prints nothing (REQ-HRN-025); the `session-context` and `subagent-context` snapshots hold only paths, states, counts and IDs; a guide check finds a link in the root `AGENTS.md` to each file `session-context` reads; with `agent_type` `code-reviewer` the block names `agents/profiles/code-reviewer.md`, and with `general-purpose` it names no profile | REQ-HRN-056, 057, 255 |
| Unit: skills generated into `.claude/skills/<name>/` with their other files, matching snapshots; `verify` and `tdd` exist | REQ-HRN-058, 059 |
| Unit over generated agent-facing files: each booster word in capitals, a mid-sentence `Do NOT` included, and each sentence, list item or heading opening with `Not`, `Do not`, `Don't` or `Never` is reported with file and line; the same sentence wrapped at two widths gives the same report; the same words in lowercase prose, in double quotes, in a block quote, in a code span or block, or in an allow-list entry pass; a file outside the agent-facing list is skipped; `agents/prompts/compliance-verifier.md` and `agents/prompts/rfc-writer.md` are checked alongside existing prompts; `npm run check` runs the step | REQ-HRN-067 |
| Integration over throwaway repositories: `npm run verify` runs `check`, then exactly the tests of the requirement IDs that the branch's added or changed tests carry; a failing one exits non-zero and is named; it prints the branch's observe-mode and bypass log entries and no other branch's | REQ-HRN-060, 065 |
| Unit over throwaway repositories, with recorded Claude Code, Cursor and agent CLI 2.x input: a Write or Edit to a source file with no requirement test is logged in `observe` and denied in `enforce`; a requirement test in a branch commit, in the index or in the working tree allows it; a test in another workspace does not; each shell pattern writing to a source file is seen, and a read-only command is not; a bypass entry with a reason allows and logs it, and one without a reason allows nothing; a missing or unreadable `agents/gate-modes.json` at the merge base gives `observe`, and a branch's own edit to it leaves the mode as the merge base has it; log lines hold exactly the listed fields; property over generated content and commands with planted sentinels: no sentinel reaches the log | REQ-HRN-061 to 064 |
| Unit over generated `agents/` trees: every profile of "Context profiles" exists with every field, and a `profile` unlike its file name fails; a missing file, a missing heading and an unknown placeholder each fail, named with the profile; a 2,001-character body fails and a 2,000-character one passes; `context-profiles.md` matches its snapshot, with one `code-agent` resolution per area rule, one `rfc-writer` resolution per RFC, each file's size and each room; a profile or resolution one character over its budget fails, printing each file and size, and one at its budget passes | REQ-HRN-250 to 254 |
| Unit: `session-context` with a generated `context-profiles.md` prints each profile's ID, path and total, and its whole output stays under 15,000 characters | REQ-HRN-291 |
| Unit: the generated `code-reviewer` and `doc-reviewer` subagents across all supported harnesses (`.claude/agents/`, `.cursor/agents/` and, alongside REQ-HRN-271, `.agents/agents/`) hold the saved prompt, then the profile body, matching their snapshots; omitting a profile body fails `agents:sync -- --check`, naming the file and directing `npm run agents:sync` | REQ-HRN-283 |
| Unit over generated RFC trees: `rfc-summary.md` matches its snapshot, entries in number order with every field, ranges joined, the first eight question sentences cut at 160 characters and the count of all, links both ways; an RFC lacking its title line, status line or Summary fails, named with the part; one with no versions or questions shows "unversioned" and none; a 3,501-character entry and a 40,001-character file each fail, with each entry's size, and entries at the caps pass | REQ-HRN-258 to 260 |
| Unit: a `gate-modes.json` whose observe gate lacks `since`, `decide-after` or `decide-by`, names an unknown trigger, a zero count, a commit not on `main` or a `decide-by` that is no valid `YYYY-MM-DD` date fails, naming the gate and field; the file of "Gate decisions" passes, and a gate in `enforce` mode without the three fields passes | REQ-HRN-082 (superseding 262) |
| Integration over throwaway repositories, with a recorded GitHub API: `feat:` first-parent commits after `since` count and `fix:` and `docs:` ones do not; only completed `mutation-full` runs on `main` count; a gate in `enforce` is skipped; at the threshold, or with an injected clock on the `decide-by` date below the threshold, `--issues` opens one issue with the count, the commits or runs, the `decide-by` date, the action, the owner and a due date seven days on, and comments while it is open; below the threshold and before the date it opens and comments on none; an unreadable gate entry or a failing API call exits non-zero naming the gate and step; without `--issues` it only prints | REQ-HRN-263, 081 (superseding 264) |
| Unit over generated trees: a principles file with two version entries fails, as does one with a single entry and no link to the history file; an `AGENTS.md` or `CLAUDE.md` with two version paragraphs fails, and one with none or one passes; the files of "Always-loaded text" pass | REQ-HRN-265 |
| Live probes of [RFC-0014](0014-harness-evaluation.md): each profile reaches its kind of agent in Claude Code, Cursor and Antigravity | the Claude Code, Cursor and Antigravity columns of "Context profiles", by RFC-0014's requirements |
| Unit over generated `agents/` trees: `.agents/rules/design-principles.md` generates with `trigger: always_on`, rewritten root-relative links and body matching `docs/design-principles.md` while leaving `AGENTS.md` unchanged; each rule of `agents/rules/` generates `.agents/rules/<name>.md` with `trigger: model_decision` and its `paths` in `description`, and a source rule missing frontmatter or `paths` fails naming the rule and remediation step; each skill under `agents/skills/` copies to `.agents/skills/<name>/`; `.agents/agents/{doc-reviewer,code-reviewer,compliance-verifier}.md` generate with `model: inherit`, the exact `tools` allowlists of "Antigravity subagents" and matching profile bodies; `.agents/hooks.json` matches its snapshot with separate `"viewsesh-credential-guard"` and `"viewsesh-harness"` blocks, zero `Stop` hooks, `../tools/agent-hooks/src/<hook>.ts --via agy` paths and no POSIX shell syntax | REQ-HRN-268 to 271, 280, 286 |
| Unit over hooks fed recorded Antigravity camelCase stdin payloads (`--via agy`): `PreToolUse` denials emit exit 0 with `{"decision":"deny","reason":"..."}` and only documented protojson keys; `corpus-guard` and `credential-guard` deny planted transcript and credential fixtures case-insensitively and, on an injected internal exception, still exit 0 with `{"decision":"deny","reason":"..."}` naming the error (with no raw input, email or home path) and remediation step; `SessionStart` dispatches top-level `session-context` when `conversationId === rootConversationId` and injects the fixed paths and area-rule notice (under 2,000 characters, facts only, no `agent_type` lookup) via `injectSteps` when `conversationId !== rootConversationId`; `PostToolUse` appends lint findings via `overwriteResult` preserving `result`; no `Stop` continuation fields or emitters remain | REQ-HRN-274, 279, 287 |
| Unit over `.claude/settings.json`, `.cursor/hooks.json` and `.agents/hooks.json`: configuring a `Stop` or `stop` hook invoking `check-on-stop.ts` or running `npm run check` fails `checkHarnessHooks` naming the file, entry and removal/sync action; repository hook files pass with zero `Stop` hooks | REQ-HRN-285, 286, 287 |
| Unit over `session-context` dependency check across Claude Code, Cursor and Antigravity: missing `node_modules/`, missing or unreadable `node_modules/.package-lock.json`, and mismatched or extraneous lockfile entries each emit one factual status line directing `npm ci` within 15,000 characters and with no booster words; matching lockfiles (including root `""` and uninstalled optional platform entries) and repositories without `package-lock.json` emit no dependency line; check completes in under 10 ms | REQ-HRN-292 |
| Unit, spawning RFC-0008's `check:leaks -- --after` in a generated repository: files named `probe.json`, `measure.json`, `<UUID>.stop.json`, `<UUID>.JSON` with an upper-case UUID and `00000000-0000-4000-8000-000000000010.json` in `agent-attestation/` each make it exit 1 naming the file and a remove command, present before `--before` or added after it; real `<UUID>.json` files pass. Under `agent-attestation/`, `.DS_Store` and `._x` present at baseline or added later stay out of the snapshot and report. Verify use of the shared macOS metadata predicate | REQ-HRN-306 |
| Unit, as above: `<UUID>.json` files whose modification time is set 31 days back are reported with their count and at most ten names, leave the exit status 0, and are still there afterwards; one set 29 days back is not reported | REQ-HRN-307 |
| Unit over generated always-loaded file sets for Claude Code, Cursor and Antigravity: sets at 36,000 characters pass; a set at 36,001 characters fails, prints each counted file and size, and prints the three allowed remediation actions (D40ff-005, D40ff-008, D65ce-011); a generated `.agents/rules/*.md` file of 24,001 bytes fails naming the file, byte count and remediation step while 24,000 bytes passes, whatever the always-loaded total | REQ-HRN-289, 276 |
| Unit over generated prompts, subagents and PR-body checks: `agents/prompts/compliance-verifier.md` and `agents/prompts/rfc-writer.md` exist and removing either fails `agents:sync -- --check` naming the missing file and restoration step; scheduled repository skills under `agents/skills/` carry explicit `v0.0` or `v0.1` target versions; `compliance-verifier` generates read-only subagents in `.claude/agents/` (`disallowedTools: [Edit, Write, NotebookEdit]`), `.cursor/agents/` and `.agents/agents/`; a PR touching `rfcs/`, `docs/decisions.md`, `docs/design-principles.md`, any `**/AGENTS.md` or `agents/` without a `compliance-verifier.md` block, or with `VERDICT: fail` or `VERDICT: needs-author`, fails CI, printing the triggering paths and remediation instructions, and passes with `VERDICT: pass` | REQ-HRN-278, 281, 284 |
| Unit over `.claude/settings.json` and `.cursor/cli.json`: every documented `permissions.allow` entry of "Harness permissions and allow rules" is present (including `mcp__github__*` in Claude Code and `npm run repo:settings` in both), credential-read denies stay intact (RFC-0004 REQ-SEC-155) and zero release-action deny rules exist besides the GitHub MCP pull-request tool denies of RFC-0016 REQ-DLV-022, which pass; removing a required allow entry or adding any other release-action deny, another `mcp__github__` deny included, exits non-zero, naming the file, each missing or conflicting rule and the restoration step | REQ-HRN-080 (superseding 282) |
| Unit via [RFC-0014](0014-harness-evaluation.md) `REQ-HRN-161` matchers over fixture harness files: a fixture `.claude/settings.json` deny rule in a form one supported reader does not enforce (`Read(//**/x.pem)` under agent CLI 2.x) reports as information naming the harness and gap while its fixture `permissions` cell declares the gap, and fails naming file, rule, harness and remediation once the gap is removed; a dual-enforced form passes | REQ-HRN-171 |
| Unit over `.claude/settings.json`, Antigravity `.agents/hooks.json` and Codex protections: all documented `permissions.allow` entries and credential-read denies stay intact, `RFC-0016 REQ-DLV-022` pull-request tool denies pass while any other release-action deny fails, a planted `.cursor/cli.json` fails naming the leftover file and removal step, and removing a required Antigravity or Codex credential control without a verified replacement fails naming the missing protection | REQ-HRN-172 (folds 170) |
| Unit and native environment trials across supported harnesses: `agents:sync` reports cumulative profile sizes for planning while keeping physical delivery limits (`REQ-HRN-276`, `Df9cf-051` temporary 405,000 cap); reading manifests omit checksums and byte counts; truncated reads trigger gap reporting and smaller-batch recovery before dependent writes, and descendants inherit applicable selections and corrections | REQ-HRN-173 |
| Unit over `agents:sync` and separate native launch probes across `CC`, `AG`, `CU` and `CD`: `agents/skills/hook-writer/SKILL.md`, `agents/profiles/hook-writer.md` and `agents/prompts/hook-writer.md` generate synced native `hook-writer` definitions on all four harnesses; omitting any artifact fails `--check` with remediation; each native agent launches cleanly on its target surface | REQ-HRN-174 |
| Integration and native environment trials across all four harnesses: `area-context` (`0025`) delivers guidance for all fourteen areas plus Markdown before the first write, preserves active areas across compaction, reports late guidance without denying solely for lateness, and blocks static `area-rules` retirement until surface proof and consumer migration pass | REQ-HRN-175 |
| Unit guide checks and native environment receipt probes: `tools/AGENTS.md` (at most 40 lines) and `tools/CLAUDE.md` (`@AGENTS.md`) exist and are received by agents working in `tools/` on each supported harness; missing files or unverified receipt report the gap and fallback guidance | REQ-HRN-176 |
| Unit and compliance checks over RFC-0005 and Phase 8 hook contracts (`0024` to `0035`): existing Accepted rows (`026`, `056`, `255`, `279`, `287`, `290`, `291`, `292`) remain intact pending Phase 8 adoption, and any Phase 8 migration omitting a retained clause of "Hook transitions to Phase 8" or retiring an unverified legacy hook path fails blocking with remediation | REQ-HRN-177 |
| Integration and behavioural reviewer cases: over a Proposed RFC requirement whose proof is assigned to a sibling mission, `code-reviewer` records `followed` naming the responsible mission and outstanding proof without counting it as passing; omitting the mission/gap or treating `followed` as pass fails compliance verification | REQ-HRN-178 |
| Unit and real-config CLI over `agents:sync` (`rfc-reviewer-sync.test.ts`), `tools/ci/src/pr-body.ts` (`rfc-review-body.test.ts`), `tools/md-lint/src/pr-review-check.ts` (`rfc-review-check.test.ts`, `rfc-review-hardening.test.ts`) and `npm run pr:preflight`: native `rfc-reviewer` subagents generate across `CC`, `CU`, `AG` and `CD` with embedded `<=2,000`-char profile body and fail `--check` on drift or missing canonical sources in enrolled repos; `## RFC review` enforces `VERDICT: pass`, `TARGET:`, `ROUND: >= 1`, `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0`, rejects malformed/foreign blocks per `REQ-HRN-071` without quoting raw PR text, preserves maximum counts on duplicate count lines, rejects PR-head prompt deletion bypasses, deleted RFCs, diff-less `--files` exemptions and substantive edits claiming `EXEMPT: mechanical`, and passes real `pr:preflight` wiring checks | REQ-HRN-179, 180 |
| Environment and behavioural probes (`F-GOV-002`, `#201`, `#354`): separate native read-only launch verification of generated `rfc-reviewer` definitions on `CC`, `CU`, `AG` and `CD` confirming clean `git status`, plus base-commit evaluation of all three canonical files (and bootstrap-PR disclosure when `<base>` predates `rfc-reviewer`) | REQ-HRN-181 |

## Unresolved questions

Resolved historical questions live in
[REF-0005-03](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-03).

- When does Antigravity's `trigger: glob` replace `trigger: model_decision`
  for `.agents/rules/<area>.md`? Suggested answer: keep
  `trigger: model_decision` (REQ-HRN-269) while `agy` fails to inject
  `trigger: glob` rules (research 40ff-1, probes 1c to 1g); revisit if
  RFC-0014's open probe reports `trigger: glob` working in a newer `agy`
  release.
- Are the profile budgets right? Suggested answer: keep them until the
  first generated `context-profiles.md` and RFC-0014's profile probes,
  then revisit them at the first harness review with their figures.
  D65ce-011 raised the three within 10% of their caps at `e3a9fdb`
  (`session-commander`, `rfc-writer`, `code-agent`) by 50% in v1.15.
- Is 4,000 characters the right area-rule budget? Suggested answer: keep
  it until RFC-0014's behavioural tier compares one area rule at two
  sizes.
- Should the Cursor code-reviewer subagent set `readonly: true`? Suggested
  answer: yes, if a read-only Cursor subagent can still run tests in a
  temporary checkout; a probe in a Cursor session settles whether it can,
  the generator's golden file follows the result, and REQ-HRN-045 holds
  either way.
- When does `hook-writer` (`REQ-HRN-174`) activate on each supported
  harness? Suggested answer: activate `hook-writer` per surface only after
  `npm run agents:sync` generates its native definition and an independent
  native launch probe verifies receipt on that surface (`Df9cf-038`, S4).

## Sources

| ID | Repository file | Revision |
| --- | --- | --- |
| S1 | `docs/decisions.md` | `c53166dc` |
| S2 | `tools/agent-sync/src/sync.ts`, `generateRfcSummary` | `c53166dc` |
| S3 | `docs/research/7141-71-agent-harness.md`, [section 3](../docs/research/7141-71-agent-harness.md#3-what-exists-and-what-is-missing) | `c53166dc` |
| S4 | `docs/engineering/357-baseline.md` | `29400c66` |
| S5 | `rfcs/README.md` | `29400c66` |
| S6 | `docs/research/8326-21-rfc-reviewer.md` | v1.0 (2026-12-22, added in this PR) |
