---
rfc: "0005"
status: Accepted
accepted_date: "2026-12-09"
accepted_by: D7141-098
created: "2026-12-08"
version: "1.39"
target:
  - v0.0
  - v0.1
description: "Shared harness guides, area rules, hooks, skills, profiles and saved reviewers generated from canonical sources in agents/."
authors:
  - "session commander 7141 (Claude Code), for the maintainer"
requires:
  - "0000"
supersedes: []
superseded_by: []
---

# RFC-0005: Agent harness

Versions:

- v1.39 (2027-01-02, `#477`; no requirement changed; citation-only cleanup
  under `D1062-001`, zero normative changes): points the `## Requirements`
  range sentence at [ID ranges](README.md#requirement-id-ranges) for every
  `REQ-HRN-*` range instead of restating a partial list of this RFC's
  slots and the RFC-0007 and RFC-0014 ranges, which span superseded
  `REQ-HRN-100`, `101`, `106`, `107` and `204`; cites RFC-0008 `REQ-BLD-242`
  for superseded `REQ-BLD-079` in the `tests.md` row of "Area rules" and
  `REQ-GOV-077` for superseded `REQ-GOV-071` in "RFC summary"; and archives
  `v1.36` in `0005-agent-harness-history.md` (`REQ-GOV-016`).

- v1.38 (2027-01-01, session 2f16, `#475`) supersedes four rows that
  Proposed RFC-0044 rows narrow; each successor carries the surviving
  clauses: `REQ-HRN-179` by `REQ-HRN-186` (Antigravity `tools`
  literal, `REQ-AGT-003`), `REQ-HRN-183` by `REQ-HRN-187` (OpenCode
  generation deferred to `#431`, `REQ-AGT-001`; the role list becomes the
  roster and the prompt citation `REQ-HRN-187`), `REQ-HRN-271` by
  `REQ-HRN-188` (`tools` allowlist of Design, `REQ-AGT-003`) and
  `REQ-HRN-281` by `REQ-HRN-189` (`model: inherit` on Claude Code and
  Cursor, `REQ-AGT-005`), leaving out of `186` and `189` the read-only
  clauses `REQ-HRN-183` narrowed; moves citations in `REQ-HRN-283` and
  Design to the successors (`D1062-001`); moves RFC-0041 citations of
  superseded `REQ-ISS-016` to `REQ-ISS-018` (`D1062-001`); adds
  `.grok/agents/` and `.opencode/agents/` to "Layout"; points "Antigravity
  subagents" to `REF-0044-02`, its table moved to `REF-0005-09`; records the
  rollback gap for the two directories; updates `TC-0005-04`, `27`, `33`,
  `41`, `51` and `55`; and archives `v1.35` in
  `0005-agent-harness-history.md` (`REQ-GOV-016`).

- v1.37 (2027-01-01, `#528`, `D2f16-048`) adds to "Context profiles" who
  reads the overflow record and when a standing row is reviewed, and to
  `REF-0005-12` the vendor's dated context-window figure for the measured
  model, with zero normative changes; and archives `v1.34` in
  `0005-agent-harness-history.md` (`REQ-GOV-016`).

- Older versions (v1.0 to v1.36): see
  [version history](../docs/engineering/rfcs/0005-agent-harness-history.md#versions).

## Summary

Guides, rules, hooks, skills, profiles and saved reviewers keep Claude Code,
Cursor agent CLI 2.x, Antigravity and Codex on the project's process. This RFC
owns shared capabilities; [RFC-0014](0014-harness-evaluation.md) owns
evaluation, [RFC-0017](0017-harness-engineering.md) owns lifecycles, templates
and qualification, harness RFCs own surface mechanics, and Phase 8 RFCs
(`0024` to `0035`) own per-hook contracts. Canonical sources in `agents/`
generate per-harness outputs (`hook-writer` and `RFC-0041` `REQ-ISS-018`
`issue-writer` are the two narrow non-reviewer agent exceptions), area guidance
migrates to `area-context` (`0025`), reading selects before measuring with
truncation recovery, and observe-mode gates carry actionable decision triggers.

## Motivation

Agents lose the process between sessions and when they work deep in a
directory. Per-tool copies of the same rule drift. Decisions D7141-019,
D7141-020, D7141-021, D7141-048 and D2ffd-002
([decision log](../docs/decisions.md)) require guides at both levels,
product-grade hooks, an independent review of every Markdown file, and the
design principles in every agent's context as a standalone constitution
(retiring the legacy two-file parity reminder under `REQ-HRN-182`).
D7141-010 requires leak guards before the first push, D7141-016 an
independent review before a merge, and D7141-064 agent settings that deny
reads of credential files. `D8efc-002` lets every generated agent type write
its own durable work product, so a review verdict stays tied to its evidence
while the calling session commits it, across the harnesses `D8efc-004`
extends to OpenCode (`REQ-HRN-184`, `185` and `187`). `D2f16-048` makes
profile budgets and the research summary cap soft limits (`REQ-HRN-294` to
`296`, S10).

The further decisions this RFC follows, and the commander's questions
that v1.6 and v1.7 answered with their research evidence and measured
reading sizes, are in
[REF-0005-07](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-07).

## Requirements

[ID ranges](README.md#requirement-id-ranges) assigns every `REQ-HRN-*`
range, including this RFC's and those of
[RFC-0007](0007-agent-attestation.md) and
[RFC-0014](0014-harness-evaluation.md). Slot `170` from `#201` stays
unallocated, folded into `REQ-HRN-172` per `#275` item 7. Shared harness
and hook engineering requirements (`REQ-HEN-*`) live in Proposed
[RFC-0017](0017-harness-engineering.md), and per-hook contracts
(`REQ-HOK-*`) live in per-hook RFCs (Proposed `0024` to `0031` and `0033`
to `0035`, plus Accepted `0042`, excluding Rejected `0032`;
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
| REQ-HRN-028 | Superseded by REQ-HRN-182 (v1.31). When an agent writes `docs/decisions.md` or `docs/design-principles.md`, a hook shall remind it to check the other file in the same change (D7141-050). [example] |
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
| REQ-HRN-080 | Checked-in harness permission files (`.claude/settings.json` for Claude Code and `.cursor/cli.json` for Cursor, superseding D7141-089) shall include the explicit `permissions.allow` entries of Design, "Harness permissions and allow rules" (PR creation and merge, release, repository-administration including `npm run repo:settings`, and package-publishing commands, plus `mcp__github__*` in Claude Code) and no release-action deny rules other than denies of the GitHub MCP tools that create or edit pull requests (D65ce-021; [RFC-0016](0016-change-delivery-lifecycle.md) REQ-DLV-022), while preserving credential-read denies (RFC-0004 REQ-SEC-155, REQ-SEC-164) and relying on server-side protections and token RBAC (RFC-0008 REQ-BLD-116), with Antigravity following the same allow intent without a checked-in `permissions.allow` file under turbo mode; if a required allow entry is missing, or a release-action deny entry other than those pull request tool denies is present, in `.claude/settings.json` or `.cursor/cli.json`, then a repository check shall exit non-zero, name the file and each missing or conflicting rule, and direct the author to restore the documented `permissions.allow` entries and remove the conflicting denies before merge. Target v0.0. (D717a-002, D717a-003, D717a-004, D65ce-021, D40ff-008) [example] |
| REQ-HRN-081 | When a gate's count reaches its `decide-after` threshold or the date in its `decisions.<gate>.decide-by` field (`YYYY-MM-DD`, UTC) arrives, whichever comes first, `npm run gates:review -- --issues` shall open an issue titled `Gate decision due: <gate>`, or comment on the open issue with that title, whose body names the count, the commits or runs counted, the `decide-by` date, the predetermined action, the owner and the due date seven days after the issue opened; below the threshold and before the date, it shall open and comment on none; if it cannot read a gate's entry or a GitHub API call fails, then it shall exit non-zero, name the gate and the failed step, and direct the operator to fix the entry or rerun `npm run gates:review -- --issues`, so the `gate-review` run shows the cause. Target v0.0. ([RFC-0016](0016-change-delivery-lifecycle.md) REQ-DLV-061; D65ce-029, D40ff-008) [example] [environment] |
| REQ-HRN-082 | If a gate of `agents/gate-modes.json` (such as `test-first` and `mutation`) whose mode is `observe` lacks, under `decisions`, a `since` that names a commit on `main`, a `decide-after` that names one trigger of Design, "Gate decisions" with a positive count, or a `decide-by` that is a valid `YYYY-MM-DD` date, then `npm run agents:sync` shall fail, name the gate and each missing or invalid field, and direct the author to add it to `agents/gate-modes.json`. Target v0.0. ([RFC-0016](0016-change-delivery-lifecycle.md) REQ-DLV-061; D65ce-029, D40ff-008) [example] |
| REQ-HRN-171 | Each credential deny rule in a checked-in permission file shall be written in a form that every supported harness reading that file enforces (for `.claude/settings.json`, Claude Code and the Cursor agent CLI 2.x); if a rule's form is one that a harness reading its file does not enforce, then, while that harness's harness file declares the form as a gap in its `permissions` cell with its compensating control recorded in that harness's RFC, RFC-0014's permission-example test (`REQ-HRN-161`) shall report the rule as information naming the harness and the gap, and once that gap is no longer declared, that test shall fail, naming the file, the rule and the harness, and direct the author to add a form that harness enforces beside it once a probe shows the added form leaves the other harnesses' matching intact, or, until such a probe passes, to declare the gap and its compensating control in that harness's RFC and harness file. Target v0.1. (RFC-0004 REQ-SEC-155, D65ce-035, D40ff-008) [example] |
| REQ-HRN-172 | `.claude/settings.json`, the checked-in permission file read by Claude Code and the Cursor agent CLI 2.x, shall include every documented `permissions.allow` entry of Design, "Harness permissions and allow rules" (PR creation and merge, release, repository administration including `npm run repo:settings`, package publishing and `mcp__github__*`) and zero release-action deny rules other than `RFC-0016 REQ-DLV-022`'s GitHub MCP pull-request tool denies, while preserving credential-read denies (`RFC-0004 REQ-SEC-155`, `164`), Antigravity's turbo-mode allow intent and `credential-guard --via agy` (`REQ-HRN-274`), and existing Codex credential restrictions without new permission grants (`D2882-026`, `D2882-032`), and retiring legacy `.cursor/cli.json` (`D65ce-035`; keeping unevaluated Cursor editor outputs under `D65ce-066`; folds the unallocated `#201` slot-`170` proposal and reconciles `#275` item 7 against active `REQ-HRN-080`); if a required allow entry is missing, a disallowed release-action deny is present, `.cursor/cli.json` exists, or a required Antigravity or Codex credential protection is removed without a verified replacement, then the repository permission check shall exit non-zero, name each missing, conflicting or leftover rule or file, and direct the author to restore the documented permissions, preserve credential controls and delete `.cursor/cli.json` before merge. Target v0.1. (D717a-002, D717a-003, D717a-004, D65ce-021, D65ce-035, D65ce-066, D2882-026, D2882-032, D40ff-008) [example] |
| REQ-HRN-173 | Agents and delegation workflows shall select required reading from mission objectives, governing material, dependencies and proof before measuring cumulative volume, pass inherited selections, treatment, corrections and recovery duties recursively to every descendant (`Df9cf-052`), use character totals only for planning while preserving physical delivery limits (`REQ-HRN-276`, and `Df9cf-051`'s temporary 405,000-character compatibility limit for `session-commander` under `REQ-HRN-294`), omit reading checksums and byte counts from reading manifests (`Df9cf-047`), and answer questions about existing context from that context alone distinguishing complete, partial, missing and uncertain sources (`Df9cf-048`); if any required read is truncated or exceeds capacity, then the agent shall report the truncation or gap, re-read missing ranges in smaller batches or obtain sufficient context capacity and request direction when the full set exceeds capacity, and resume dependent work only after recovery. Target v0.0. (D2432-003, Df9cf-036, Df9cf-047, Df9cf-048, Df9cf-051, Df9cf-052, D40ff-008) [example] [environment] |
| REQ-HRN-174 | As a narrow exception to the reviewer-only generated subagent design, `agents/` shall hold `agents/skills/hook-writer/SKILL.md`, `agents/profiles/hook-writer.md` and `agents/prompts/hook-writer.md`, and `npm run agents:sync` shall generate native `hook-writer` agent definitions across Claude Code, Antigravity, Cursor agent CLI 2.x and Codex (`CC`, `AG`, `CU`, `CD`) with separate launch evidence on each surface; if any source or generated artifact is missing, out of sync or fails native launch verification on a supported surface, then `npm run agents:sync -- --check` or qualification shall fail, naming the artifact or surface and directing the author to restore the source, run `npm run agents:sync` or repair and retest the native definition before activation. Target v0.0. (Df9cf-038, Df9cf-062, D40ff-008) [example] [environment] |
| REQ-HRN-175 | All fourteen area rules and the Markdown rule shall migrate to the `area-context` hook (planned `RFC-0025`, `#354`), preserving references, selectors, invariants, checks and active-area retention across compaction while delivering verified guidance before the first write without denying or forcing a retry solely for late guidance, and the static `area-rules` category and legacy static delivery paths shall retire only after verified replacement on each supported surface and complete consumer migration (`REVIEW.md`, `rule-checks.md` and `agents:sync`); if a regression or late-guidance gap occurs on any surface, then the owner shall report the gap, assign a retest and restore the verified prior delivery route until replacement proof passes. Target v0.0. (D2432-005, D2432-008, Df9cf-041, Df9cf-059, D40ff-008) [example] [environment] |
| REQ-HRN-176 | The repository shall restore `tools/AGENTS.md` (at most 40 lines per `REQ-HRN-002`) and `tools/CLAUDE.md` importing `@AGENTS.md` (`REQ-HRN-003`) and verify both file presence and native delivery/receipt on each supported harness (`#356`); while either file is absent or its receipt remains unverified on a surface, guide checks and qualification shall report the missing proof and direct agents working in `tools/` to apply the root `AGENTS.md` and matching area rules until restoration and receipt pass. Target v0.0. (D2432-010, D40ff-008) [example] [environment] |
| REQ-HRN-177 | While the eight hook obligation changes of Design, "Hook transitions to Phase 8" (`REQ-HRN-026`/`287`, `056`, `255`/`279`, `290`/`291` and `292`) transition to planned Phase 8 per-hook RFCs (`0024` to `0035`, `Df9cf-040`), the existing Accepted rows in RFC-0005 shall remain intact pending Phase 8 adoption, and each replacement contract shall preserve every retained clause named in that table (`#354`, `#355`); if a Phase 8 migration omits a retained clause or retires an existing hook path before verified replacement and consumer migration pass on each target surface, then compliance verification shall fail blocking, naming the omitted clause or unverified surface and directing the author to restore the clause or keep the verified legacy path active. Target v0.0 (architecture, `0024`, `0025`) / v0.1 (remaining migrations). (D2432-004, D2432-006, D2432-007, D2432-008, Df9cf-039, Df9cf-042, D40ff-008) [example] |
| REQ-HRN-178 | When a change implements a Proposed RFC requirement whose proof is assigned to a sibling mission, the code reviewer's requirement table (`REQ-HRN-045`, `072`) shall admit the `followed` result naming the responsible mission and outstanding proof, neither passing nor failing the requirement and leaving P8 and feature-status rules intact; if a reviewer marks such a requirement `followed` without naming the sibling mission and outstanding proof, or counts `followed` as passing proof, then compliance verification shall fail blocking and direct the reviewer to record the responsible mission and gap or mark the requirement failed. Target v0.0. (D2882-008, D40ff-008) [example] |
| REQ-HRN-179 | Superseded by REQ-HRN-186 (v1.38). `agents/` shall hold the canonical `rfc-reviewer` skill (`agents/skills/rfc-reviewer/SKILL.md`), context profile (`agents/profiles/rfc-reviewer.md`) and saved prompt (`agents/prompts/rfc-reviewer.md`), and `npm run agents:sync` shall generate read-only native `rfc-reviewer` subagent definitions across Claude Code (`.claude/agents/rfc-reviewer.md` with `disallowedTools: [Edit, Write, NotebookEdit]`), Cursor (`.cursor/agents/rfc-reviewer.md` with `readonly: true`), Antigravity (`.agents/agents/rfc-reviewer.md` with `tools: [read_file, run_command, send_message, invoke_subagent]`) and Codex (`.codex/agents/rfc-reviewer.toml`, noting the Codex native read-only field gap under `P24` with compensating read-only developer instructions, read-only pass subagents and `REQ-HRN-045` working-tree/index/ref immutability) plus synced skills, with separate native launch and orchestration/fallback qualification on each supported surface; if any canonical source or generated artifact is missing, out of sync or fails native launch or immutability qualification, then `npm run agents:sync -- --check` or qualification shall fail naming the artifact or surface and directing the author to restore the source, rerun `npm run agents:sync` or repair and retest the native definition. Target v0.0. (`D8326-016`, `D40ff-008`) [example] [environment] |
| REQ-HRN-180 | The shared PR-body parser (`tools/ci/src/pr-body.ts`) and PR review checker (`tools/md-lint/src/pr-review-check.ts`) shall enforce `RFC-0000` `REQ-GOV-025` and its [RFC review contract](0000-rfc-process.md#rfc-review-contract) on every non-bot PR touching `rfcs/NNNN-*.md` and report every rejected block or `## RFC review` near-match heading by line number and expected heading without echoing raw PR text (`REQ-HRN-071`, narrow `P19` exception to `RFC-0016` `REQ-DLV-011` for `## RFC review` headings); if the gate fails, then `npm run ci:doc-review` shall exit non-zero naming the missing or invalid field and directing the author to run `rfc-reviewer`, record its passing verdict and rerun `npm run ci:doc-review`. Target v0.0. (`D8326-016`, `REQ-HRN-071`, `D40ff-008`) [example] [environment] |
| REQ-HRN-181 | When a pull request edits `agents/skills/rfc-reviewer/**`, `agents/profiles/rfc-reviewer.md` or `agents/prompts/rfc-reviewer.md`, independent review shall run the base commit's copy of every file present at `<base>` (`git show <base>:...`), falling back per-file to the PR copy solely for files absent at `<base>` (partial bootstrap) and disclosing bootstrap status in `EVIDENCE:` solely when `<base>` predates those files, verified deterministically via `git` against `<base>`; if an author self-reviews, uses the PR copy where a `<base>` copy exists or makes a false bootstrap claim, then compliance verification shall emit `fail` directing an independent base-commit rerun. Target v0.0. (`D8326-016`, `D40ff-008`) [example] |
| REQ-HRN-182 | `format-on-edit` and repository hooks shall omit any mandatory two-file `docs/decisions.md`/`docs/design-principles.md` edit parity reminder (`D2ffd-002`, retiring `REQ-HRN-028` and Rejected `RFC-0032`), leaving `docs/design-principles.md` as a standalone constitution enforced by `REQ-HRN-276`'s 24,000-byte `.agents/rules/design-principles.md` cap and reference-integrity checks; if `.agents/rules/design-principles.md` exceeds 24,000 bytes or a retired `REQ-HRN-028` reminder remains active after `#424` implementation, then `npm run agents:sync -- --check` or hook unit tests shall fail naming the file, owner and repair (removing the retired reminder or tightening prose) and direct a rerun (`D40ff-008`). Target v0.0. [example] |
| REQ-HRN-183 | Superseded by REQ-HRN-187 (v1.38). Narrowing `REQ-HRN-005`, `041`, `045`, `179`, `271` and `281` under `P19` (`D8efc-002`, `D8efc-004`), `npm run agents:sync` shall give every subagent it generates (`doc-reviewer`, `code-reviewer`, `compliance-verifier`, `rfc-reviewer` and `issue-writer`, `hook-writer` once `#354` activates its sync, and each role added later) file-write permission on Claude Code, Cursor, Antigravity and Codex — no `disallowedTools` key in `.claude/agents/*.md`, `readonly: false` in `.cursor/agents/*.md`, `write_file` and `edit_file` in the `tools` allowlist of `.agents/agents/*.md`, and no `sandbox_mode` key, bare or quoted, whose value holds `read-only` in `.codex/agents/*.toml` (OpenCode native generation follows in `#431` / Proposed `RFC-0039`) — and the canonical prompt of each generated role (`agents/prompts/<role>.md`) shall state the role's write boundary, citing `REQ-HRN-183`, and that `git add`, `commit` and `push` stay with the calling session or mission: `code-reviewer`, `compliance-verifier` and `rfc-reviewer` write only review records under `docs/engineering/reviews/` or the caller's scratch directory, `doc-reviewer` edits the Markdown file under review in place (`D7141-049`), and `issue-writer` writes issue bodies in scratch; `npm run agents:sync -- --check` shall assert these write-permission invariants on both the output it expects to generate and the file on disk; if the expected output or the on-disk file of a generated subagent carries a restricting field named in this row, or the on-disk file drifts from its canonical source, then `npm run agents:sync -- --check` shall exit non-zero naming the file and the restricting field or drift and direct the author to repair the sync template or source, run `npm run agents:sync` and rerun `npm run agents:sync -- --check`; if the body of a generated role's canonical prompt, read after its YAML frontmatter with each whitespace run collapsed to one space, holds no `REQ-HRN-183` or no sentence in which `` `git add`, `commit` and `push` `` precede `calling session`, then `npm run agents:sync` and `npm run agents:sync -- --check` shall each exit non-zero and write no file, naming the prompt and the missing statement and directing the author to restore it and rerun `npm run agents:sync -- --check` (`D40ff-008`). Target v0.0. [example] [environment] |
| REQ-HRN-184 | Extending `REQ-HRN-014` under `P19` (`D8efc-002`), `tools/md-lint/src/generated.ts` (`isDupesExempt`) and `npm run lint:dupes` shall exempt every Markdown file under `docs/engineering/reviews/` (the review records in `rfcs/`, `compliance/`, `code/` and `docs/`, and the shared templates and `README.md` beside them), matching that directory prefix exactly so a sibling such as `docs/engineering/reviews-other/` stays checked, while keeping duplicate 12-word sentence enforcement active across all other non-exempt Markdown files, whether or not a copy of the sentence also lies inside the exempt tree; if two non-exempt Markdown files repeat a 12-word sentence, then `npm run lint:dupes` shall exit non-zero naming each file and line and direct the author to link to the canonical source and rerun `npm run lint:dupes`; if a regression stops exempting a path under `docs/engineering/reviews/` or exempts a path outside it, then the `tools/md-lint` unit tests shall fail naming the path and direct the author to restore the prefix boundary in `isDupesExempt` and rerun those tests (`D40ff-008`). Target v0.0. [example] |
| REQ-HRN-185 | Extending `REQ-HRN-016` under `P19` (`D8efc-002`, `D1062-001`), `tools/md-lint/src/pr-review-check.ts` shall exempt persisted review records under `docs/engineering/reviews/rfcs/`, `docs/engineering/reviews/compliance/`, `docs/engineering/reviews/code/` and `docs/engineering/reviews/docs/` from the `## Doc review` per-file verdict listing, while `docs/engineering/reviews/RRR-TEMPLATE.md`, `docs/engineering/reviews/README.md` and every other Markdown path outside those four directories that `REQ-HRN-016`, another active requirement or the existing code exemption for a release-tool pull request that changes only `docs/progress.md` and `docs/progress-history/YYYY-MM.md` files (granted by no active requirement; owner `#509`) does not already exempt, lookalike prefixes such as `docs/engineering/reviews-other/` included, stay listed, and exempt records shall still pass `npm run lint:md` and `npm run check:review`; if a pull request changes a Markdown file that stays listed and its body records no doc-review verdict for it, then `npm run ci:doc-review` shall exit non-zero naming the file and direct the author to run `agents/prompts/doc-reviewer.md` on it, record the verdict and rerun `npm run ci:doc-review`; if a regression drops a file that stays listed or stops exempting a persisted review record, then the `tools/md-lint` unit tests for `pr-review-check.ts` shall fail naming the path and direct the author to restore the four-directory boundary and rerun those tests (`D40ff-008`). Target v0.0. [example] |
| REQ-HRN-186 | `agents/` shall hold the canonical `rfc-reviewer` skill (`agents/skills/rfc-reviewer/SKILL.md`), context profile (`agents/profiles/rfc-reviewer.md`) and saved prompt (`agents/prompts/rfc-reviewer.md`), and `npm run agents:sync` shall generate native `rfc-reviewer` subagent definitions across Claude Code (`.claude/agents/rfc-reviewer.md`), Cursor (`.cursor/agents/rfc-reviewer.md`), Antigravity (`.agents/agents/rfc-reviewer.md`, with the `tools` list that `REQ-AGT-003` of RFC-0044 gives) and Codex (`.codex/agents/rfc-reviewer.toml`), each with the write permission of `REQ-HRN-187`, plus synced skills, with separate native launch and orchestration/fallback qualification on each supported surface, in which the working tree, index and refs stay unchanged apart from the reviewer's own report (`REQ-HRN-045`, `REQ-HRN-187`); if any canonical source or generated artifact is missing, out of sync or fails native launch or immutability qualification, then `npm run agents:sync -- --check` or qualification shall fail naming the artifact or surface and directing the author to restore the source, rerun `npm run agents:sync` or repair and retest the native definition. Target v0.0. (`D8326-016`, `D40ff-008`) [example] [environment] |
| REQ-HRN-187 | Narrowing `REQ-HRN-005`, `041` and `045` under `P19` (`D8efc-002`, `D8efc-004`), `npm run agents:sync` shall give every subagent it generates (each type of the roster of `REQ-AGT-001` of RFC-0044) file-write permission on Claude Code, Cursor, Antigravity and Codex — no `disallowedTools` key in `.claude/agents/*.md`, `readonly: false` in `.cursor/agents/*.md`, `write_file` and `edit_file` in the `tools` allowlist of `.agents/agents/*.md`, and no `sandbox_mode` key, bare or quoted, whose value holds `read-only` in `.codex/agents/*.toml` (`REQ-AGT-003` of that RFC states the keys of `.grok/agents/*.md` and `.opencode/agents/*.md`) — and the canonical prompt of each generated role (`agents/prompts/<role>.md`) shall state the role's write boundary, citing `REQ-HRN-187`, and that `git add`, `commit` and `push` stay with the calling session or mission: `code-reviewer`, `compliance-verifier` and `rfc-reviewer` write only review records under `docs/engineering/reviews/` or the caller's scratch directory, `doc-reviewer` edits the Markdown file under review in place (`D7141-049`), and `issue-writer` writes issue bodies in scratch; `npm run agents:sync -- --check` shall assert these write-permission invariants on both the output it expects to generate and the file on disk; if the expected output or the on-disk file of a generated subagent carries a restricting field named in this row, or the on-disk file drifts from its canonical source, then `npm run agents:sync -- --check` shall exit non-zero naming the file and the restricting field or drift and direct the author to repair the sync template or source, run `npm run agents:sync` and rerun `npm run agents:sync -- --check`; if the body of a generated role's canonical prompt, read after its YAML frontmatter with each whitespace run collapsed to one space, holds no `REQ-HRN-187` or no sentence in which `` `git add`, `commit` and `push` `` precede `calling session`, then `npm run agents:sync` and `npm run agents:sync -- --check` shall each exit non-zero and write no file, naming the prompt and the missing statement and directing the author to restore it and rerun `npm run agents:sync -- --check` (`D40ff-008`). Target v0.0. [example] [environment] |
| REQ-HRN-188 | `npm run agents:sync` shall generate `.agents/agents/doc-reviewer.md`, `.agents/agents/code-reviewer.md` and `.agents/agents/compliance-verifier.md` from `agents/prompts/`, each with YAML frontmatter (`name`, `description`, `model: inherit` and the `tools` list that `REQ-AGT-003` of RFC-0044 gives), followed by its matching profile body where one exists (D40ff-001, D40ff-010). Target v0.0. [example] |
| REQ-HRN-189 | `npm run agents:sync` shall generate `compliance-verifier` as a subagent in `.claude/agents/compliance-verifier.md` and `.cursor/agents/compliance-verifier.md` with the write permission of `REQ-HRN-187` and, for the `model` key, what `REQ-AGT-005` of RFC-0044 gives each directory, alongside `.agents/agents/compliance-verifier.md` (`REQ-HRN-188`) (D40ff-010). Target v0.0. [example] |
| REQ-HRN-250 | `agents/profiles/` shall hold one context profile for each profile of Design, "Context profiles", each a Markdown file whose frontmatter gives `profile` (equal to its file name), `description`, `read-full`, `search` and `budget` (in characters), and whose body holds its reading instructions. [example] |
| REQ-HRN-251 | If a profile's `read-full` or `search` names a file or heading that does not exist, or a placeholder that Design, "Context profiles" does not define, then `npm run agents:sync` shall fail and name the profile and the entry. [example] |
| REQ-HRN-252 | If a profile's body is longer than 2,000 characters, then `npm run agents:sync` shall fail and name the profile. [example] |
| REQ-HRN-253 | `npm run agents:sync` shall generate `docs/engineering/context-profiles.md`, listing for each profile the files of each layer of Design, "Context profiles", with each file's size in characters and the read-in-full total, resolving `code-agent` once per area rule and `rfc-writer` once per RFC, and stating the room each total leaves under its budget. [example] |
| REQ-HRN-254 | Superseded by REQ-HRN-294 and REQ-HRN-295 (v1.36). If the read-in-full total of a profile, or of one of its resolutions, exceeds its `budget`, then `npm run agents:sync` shall fail and print each file it counted with its size. [example] |
| REQ-HRN-255 | When a Claude Code subagent starts, the `subagent-context` hook shall add to its context, in under 2,000 characters, the paths of the design principles, the decision log, the RFC index, `docs/engineering/rfc-summary.md`, `REVIEW.md`, `agents/rules/`, `agents/profiles/` and `docs/engineering/context-profiles.md`; that the area rule of each path holds that area's RFCs, decisions and invariants; and, when the subagent's type is a profile ID, that profile's path. [example] |
| REQ-HRN-256 | Superseded by REQ-HRN-291 (v1.15). When an agent session starts, the `session-context` hook shall also print each profile's ID, path and read-in-full total, as `docs/engineering/context-profiles.md` gives them, within REQ-HRN-010's 10,000 characters. [example] |
| REQ-HRN-257 | Superseded by REQ-HRN-283 (v1.10). `npm run agents:sync` shall generate the Claude Code and Cursor `code-reviewer` and `doc-reviewer` subagents with the body of the profile of the same ID after their saved prompt. [example] |
| REQ-HRN-258 | Superseded by RFC-0040 REQ-GOV-070, REQ-GOV-071, REQ-GOV-072 and REQ-GOV-076 (v1.32, D2ffd-004, D1062-002). `npm run agents:sync` shall generate `docs/engineering/rfc-summary.md` with one entry per RFC of the RFC index, in number order, holding the fields of Design, "RFC summary". [example] |
| REQ-HRN-259 | Superseded by RFC-0040 REQ-GOV-060, REQ-GOV-071 and REQ-GOV-075 (v1.32, D2ffd-004, D1062-002). If an RFC lacks a part that Design, "RFC summary" requires for its entry, then `npm run agents:sync` shall fail and name the RFC and the part. [example] |
| REQ-HRN-260 | Superseded by RFC-0040 REQ-GOV-071 (v1.32, D2ffd-004, D8326-013, D1062-002). If an entry of `docs/engineering/rfc-summary.md` is longer than 3,500 characters, or the whole file longer than 40,000, then `npm run agents:sync` shall fail and print the size of each entry. [example] |
| REQ-HRN-261 | Superseded by REQ-HRN-293 (v1.28). `agents/rules/` shall hold the area rule `rfcs.md`, whose `paths` is `rfcs/**` and whose `read-first` and invariants are those Design, "Area rules" gives it. [example] |
| REQ-HRN-262 | Superseded by REQ-HRN-082 (v1.17). If a gate of `agents/gate-modes.json` (`test-first`, `mutation`) whose mode is `observe` lacks, under `decisions`, a `since` that names a commit on `main` or a `decide-after` that names one trigger of Design, "Gate decisions" with a positive count, then `npm run agents:sync` shall fail and name the gate. [example] |
| REQ-HRN-263 | `npm run gates:review` shall count, for each gate whose mode is `observe`, the events of its trigger on `main` after its `since` commit (Design, "Gate decisions"), and print each gate's count and threshold. [example] |
| REQ-HRN-264 | Superseded by REQ-HRN-081 (v1.17). When a gate's count reaches its `decide-after` threshold, `npm run gates:review -- --issues` shall open an issue titled `Gate decision due: <gate>`, or comment on the open issue with that title, whose body names the count, the commits or runs counted, the predetermined action, the owner and the due date seven days after the issue opened; below the threshold, it shall open and comment on none. [example] |
| REQ-HRN-265 | If the root `AGENTS.md`, the root `CLAUDE.md` or `docs/design-principles.md` holds more than one version entry (a paragraph that starts `v<major>.<minor>`), or `docs/design-principles.md` does not link `docs/design-principles-history.md`, then `npm run agents:sync -- --check` shall fail and name the file. [example] |
| REQ-HRN-266 | If a change touches `agents/prompts/`, `agents/rules/`, `agents/skills/`, `agents/profiles/`, `agents/hard-rules.json`, `agents/gate-modes.json` or `REVIEW.md`, then the code reviewer shall name each such file in its verdict block's `NON-BLOCKING` line as a rules change reviewed with the base copy. [example] |
| REQ-HRN-267 | When a change touches `agents/profiles/code-reviewer.md`, the code reviewer that reviews it shall run with that profile as it stands at the change's base commit. [example] |
| REQ-HRN-268 | `npm run agents:sync` shall generate `.agents/rules/design-principles.md` with YAML frontmatter (`trigger: always_on`, `description`) and a body equal to `docs/design-principles.md`, its links rewritten relative to the repository root, leaving root `AGENTS.md` unchanged for Claude Code and Cursor (D40ff-001, D7141-048). [example] |
| REQ-HRN-269 | `npm run agents:sync` shall generate each rule of `agents/rules/` into `.agents/rules/<name>.md` with YAML frontmatter `trigger: model_decision` and a `description` naming the rule's `paths` (since `trigger: glob` did not inject in `agy` 1.5.28) (D40ff-001). [example] |
| REQ-HRN-270 | `npm run agents:sync` shall generate each skill directory `agents/skills/<name>/` into `.agents/skills/<name>/` so Antigravity discovers project skills alongside `.claude/skills/` (D40ff-001). [example] |
| REQ-HRN-271 | Superseded by REQ-HRN-188 (v1.38). `npm run agents:sync` shall generate `.agents/agents/doc-reviewer.md`, `.agents/agents/code-reviewer.md` and `.agents/agents/compliance-verifier.md` from `agents/prompts/`, each with YAML frontmatter (`name`, `description`, `model: inherit` and the explicit `tools` allowlist of Design, "Antigravity subagents"), followed by its matching profile body where one exists (D40ff-001, D40ff-010). [example] |
| REQ-HRN-272 | Superseded by REQ-HRN-286 (v1.14). `npm run agents:sync` shall generate `.agents/hooks.json` with two named top-level blocks, `"viewsesh-credential-guard"` (`PreToolUse` `credential-guard`) and `"viewsesh-harness"` (`SessionStart`, `PreToolUse` `corpus-guard` and `test-first`, `PostToolUse` `format-on-edit`, `Stop` `check-on-stop`), each invoking `node ../tools/agent-hooks/src/<hook>.ts --via agy` relative to `.agents/` (Antigravity's hook working directory) with bare commands and no POSIX shell syntax so they run under both `sh -c` and `cmd /c` (D40ff-001). [example] |
| REQ-HRN-273 | Superseded by REQ-HRN-287 (v1.14). When invoked with `--via agy`, each hook shall normalize Antigravity's camelCase stdin payload (`hookEventName`, `toolCall`, `conversationId`, `rootConversationId`, `cwd`, `modelName`, `fullyIdle`, `continuationActive`, `result`) into the shared hook shape and emit only documented Antigravity protojson keys: `PreToolUse` denials as exit 0 with `{"decision":"deny","reason":"..."}`, `SessionStart` via `injectSteps`, `PostToolUse` findings via `overwriteResult` (preserving the original `result`), and `Stop` blocks as `{"decision":"continue","reason":"..."}` only when `fullyIdle` is true and `continuationActive` is false (D40ff-001). [example] |
| REQ-HRN-274 | When invoked with `--via agy` on `PreToolUse`, `corpus-guard` (for `write_file\|edit_file`) and `credential-guard` (for `read_file\|run_command\|call_mcp_tool\|mcp_.*`, enforcing RFC-0004 REQ-SEC-164; explicitly exempting `credential-guard --via agy` from REQ-HRN-012's fail-open clause for other hooks) shall wrap execution in a top-level error handler that prints exit-0 `{"decision":"deny","reason":"..."}` naming the internal error (without raw input, emails or home paths per REQ-HRN-039 and 044) and directing the operator to inspect the hook and run `npm run check` before continuing, because Antigravity workspace hooks fail open on non-zero exit codes (D40ff-001, D40ff-008). [example] |
| REQ-HRN-275 | Superseded by REQ-HRN-289 (v1.15). If the always-loaded context set of Claude Code, Cursor or Antigravity (Design, "Always-loaded text") exceeds the 24,000-character soft budget, then `npm run agents:sync -- --check` shall exit non-zero, print each counted file with its character count, and state the three allowed remediation actions (move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and update the budget in this RFC and RFC-0014), never silently dropping principles (D40ff-005, D40ff-008). [example] |
| REQ-HRN-276 | If any generated file under `.agents/rules/` exceeds 24,000 bytes (Antigravity's per-file silent truncation limit), then `npm run agents:sync -- --check` shall exit non-zero, print the file and its byte count, and direct the author to move detail into an area rule or RFC so Antigravity never truncates the rule silently (D40ff-001, D40ff-008). [example] |
| REQ-HRN-277 | Superseded by REQ-HRN-284 (v1.10). `agents/prompts/` shall hold `compliance-verifier.md` and `rfc-writer.md` as saved prompts (deferring new skills until later, D40ff-010). [example] |
| REQ-HRN-278 | If a pull request changes a file under `rfcs/`, `docs/decisions.md`, `docs/design-principles.md`, `**/AGENTS.md` or `agents/`, then CI shall fail unless the pull request body records a `compliance-verifier.md` verdict block (Design, "Compliance verifier and RFC writer prompts") with `VERDICT: pass`, printing the triggering paths and directing the author to resolve blocking findings, run an independent check with `agents/prompts/compliance-verifier.md` and record a passing verdict block in the pull request body (D40ff-010, D40ff-008). [example] |
| REQ-HRN-279 | When an Antigravity subagent starts (`SessionStart` with `conversationId !== rootConversationId`), `session-context --via agy` shall inject via `injectSteps` (`systemMessage`), in under 2,000 characters, the fixed paths and area-rule notice of REQ-HRN-255 (facts only per REQ-HRN-056, omitting `session-context`'s top-level progress summary and omitting `agent_type` profile lookup because Antigravity `SessionStart` carries no agent-type field) (D40ff-001). [example] |
| REQ-HRN-280 | If a source rule under `agents/rules/` lacks valid YAML frontmatter or `paths` needed to generate `.agents/rules/<name>.md` (REQ-HRN-269), then `npm run agents:sync` shall exit non-zero, naming the rule and directing the author to restore the missing frontmatter fields before syncing (D40ff-001, D40ff-008). [example] |
| REQ-HRN-281 | Superseded by REQ-HRN-189 (v1.38). `npm run agents:sync` shall generate `compliance-verifier` as a read-only subagent in `.claude/agents/compliance-verifier.md` and `.cursor/agents/compliance-verifier.md` with the read-only frontmatter of Design, "Compliance verifier and RFC writer prompts", alongside `.agents/agents/compliance-verifier.md` (REQ-HRN-271) (D40ff-010). [example] |
| REQ-HRN-282 | Superseded by REQ-HRN-080 (v1.17). Checked-in harness permission files (`.claude/settings.json` for Claude Code and `.cursor/cli.json` for Cursor, amending D7141-089) shall include the explicit `permissions.allow` entries of Design, "Harness permissions and allow rules" (PR creation and merge, release, repository-administration including `npm run repo:settings`, and package-publishing commands, plus `mcp__github__*` in Claude Code) and no release-action deny rules, while preserving credential-read denies (RFC-0004 REQ-SEC-155, REQ-SEC-164) and relying on server-side protections and token RBAC (RFC-0008 REQ-BLD-116), with Antigravity following the same allow intent without a checked-in `permissions.allow` file under turbo mode; if a required allow entry is missing or a release-action deny entry is present in `.claude/settings.json` or `.cursor/cli.json`, then a repository check shall exit non-zero, name the file and each missing or conflicting rule, and direct the author to restore the documented `permissions.allow` entries and remove release-action denies before merge (D717a-002, D717a-003, D717a-004, D40ff-008). [example] |
| REQ-HRN-283 | `npm run agents:sync` shall generate `code-reviewer` and `doc-reviewer` subagents with the body of the matching profile after their saved prompt across all supported harnesses (`.claude/agents/`, `.cursor/agents/` and, alongside REQ-HRN-188, `.agents/agents/`); if any generated reviewer subagent omits its profile body, then `npm run agents:sync -- --check` shall exit non-zero, name the file and direct the author to run `npm run agents:sync` before committing (D717a-003, D40ff-008). [example] |
| REQ-HRN-284 | `agents/prompts/` shall hold `compliance-verifier.md` and `rfc-writer.md` as saved prompts, and `agents/skills/` shall schedule high-leverage repository skills with explicit `v0.0` or `v0.1` target versions and no unversioned deferred bucket (amending D40ff-010); if either required saved prompt is missing from `agents/prompts/`, then `npm run agents:sync -- --check` shall exit non-zero, name the missing file and direct the author to restore it before syncing (D717a-005, D717a-006, D40ff-008). [example] |
| REQ-HRN-285 | Checked-in harness hook configurations (`.claude/settings.json`, `.cursor/hooks.json` and `.agents/hooks.json`) shall wire no `Stop` or `stop` `check-on-stop` hook and run neither `npm run check` nor unit tests on turn-end `Stop` hooks (full `npm run check` stays enforced by `lefthook` `pre-push` and CI, while `PostToolUse` `format-on-edit`, `PreToolUse` `corpus-guard` and `lefthook` `pre-commit` stay active); if any checked-in hook file configures a `Stop` or `stop` hook invoking `check-on-stop.ts` or running `npm run check`, then the repository hook check shall exit non-zero, name the file and offending entry, and direct the author to remove the `Stop` entry (or run `npm run agents:sync` for `.agents/hooks.json`) before merge (D717a-018, D40ff-008). [example] |
| REQ-HRN-286 | `npm run agents:sync` shall generate `.agents/hooks.json` with two named top-level blocks, `"viewsesh-credential-guard"` (`PreToolUse` `credential-guard`) and `"viewsesh-harness"` (`SessionStart` `session-context`, `PreToolUse` `corpus-guard` and `test-first`, `PostToolUse` `format-on-edit`) and zero `Stop` hooks, each invoking `node ../tools/agent-hooks/src/<hook>.ts --via agy` relative to `.agents/` (Antigravity's hook working directory) with bare commands and no POSIX shell syntax so they run under both `sh -c` and `cmd /c`; if `.agents/hooks.json` is missing, lacks either block, contains a `Stop` hook, or uses shell syntax or unresolvable script paths, then `npm run agents:sync -- --check` or the repository hook check shall exit non-zero, name the file and defect, and direct the author to run `npm run agents:sync` before merge (D40ff-001, D717a-018, D40ff-008). [example] |
| REQ-HRN-287 | When invoked with `--via agy`, each hook shall normalize Antigravity's camelCase stdin payload (`hookEventName`, `toolCall`, `conversationId`, `rootConversationId`, `cwd`, `modelName`, `result`) into the shared hook shape and emit only documented Antigravity protojson keys: `PreToolUse` denials as exit 0 with `{"decision":"deny","reason":"..."}`, `SessionStart` via `injectSteps`, and `PostToolUse` findings via `overwriteResult` (preserving the original `result`); if an Antigravity hook command in `.agents/hooks.json` omits `--via agy`, then the repository hook check shall exit non-zero, name the offending hook entry, and direct the author to run `npm run agents:sync` before merge (D40ff-001, D717a-018, D40ff-008). [example] |
| REQ-HRN-288 | Superseded by REQ-HRN-292 (v1.15). When a top-level agent session starts in a repository containing `package-lock.json`, `session-context` shall verify `node_modules/` presence and compare `package-lock.json` against `node_modules/.package-lock.json` in under 10 ms (ignoring the root `""` entry and uninstalled optional platform entries in `package-lock.json`); if `node_modules/` or `node_modules/.package-lock.json` is missing, unreadable or stale relative to `package-lock.json`, then `session-context` shall emit one factual status line naming the condition and directing the agent to run `npm ci` (staying within REQ-HRN-010's 10,000-character cap and REQ-HRN-056's facts-only rule, and emitting no dependency status line when dependencies match or `package-lock.json` is absent; on an unexpected I/O error the hook reports a sanitized stderr message and fails open per REQ-HRN-012 and REQ-HRN-044) (D717a-019, D40ff-008). [example] |
| REQ-HRN-289 | If the always-loaded context set of Claude Code, Cursor or Antigravity (Design, "Always-loaded text") exceeds the 36,000-character soft budget, then `npm run agents:sync -- --check` shall exit non-zero, print each counted file with its character count, and state the three allowed remediation actions (move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and update the budget in this RFC and RFC-0014), never silently dropping principles (D40ff-005, D40ff-008, D2f16-048). [example] |
| REQ-HRN-290 | When an agent session starts, the context hook shall print the failing features from `docs/features.json` and the latest `docs/progress.md` entry, in under 15,000 characters and without repeating instruction files; if that text would reach 15,000 characters, then the hook shall cut it to fit and end it with a truncation marker (D2f16-048, D40ff-008). [example] |
| REQ-HRN-291 | When an agent session starts, the `session-context` hook shall also print each profile's ID, path and read-in-full total, as `docs/engineering/context-profiles.md` gives them, within REQ-HRN-290's 15,000 characters (D2f16-048). [example] |
| REQ-HRN-292 | When a top-level agent session starts in a repository containing `package-lock.json`, `session-context` shall verify `node_modules/` presence and compare `package-lock.json` against `node_modules/.package-lock.json` in under 10 ms (ignoring the root `""` entry and uninstalled optional platform entries in `package-lock.json`); if `node_modules/` or `node_modules/.package-lock.json` is missing, unreadable or stale relative to `package-lock.json`, then `session-context` shall emit one factual status line naming the condition and directing the agent to run `npm ci` (staying within REQ-HRN-290's 15,000-character cap and REQ-HRN-056's facts-only rule, and emitting no dependency status line when dependencies match or `package-lock.json` is absent; on an unexpected I/O error the hook reports a sanitized stderr message and fails open per REQ-HRN-012 and REQ-HRN-044) (D717a-019, D2f16-048, D40ff-008). [example] |
| REQ-HRN-293 | `agents/rules/` shall hold the area rule `rfcs.md`, whose `paths` is `["rfcs/**", "docs/engineering/rfcs/**"]` and whose `read-first` and invariants are those Design, "Area rules" gives it; if `agents/rules/rfcs.md` is missing or its `paths` differ from `["rfcs/**", "docs/engineering/rfcs/**"]`, then `npm run agents:sync` shall fail naming `agents/rules/rfcs.md` and direct the author to restore the rule or set `paths` to `["rfcs/**", "docs/engineering/rfcs/**"]` and rerun `npm run agents:sync` (D8326-014, D40ff-008). [example] |
| REQ-HRN-294 | While the read-in-full total of a profile, or of one of its resolutions, exceeds its `budget` and is at most the context-window bound of 1,750,000 characters (`(W - B) x r`, `REF-0005-12`), `npm run agents:sync` and `npm run agents:sync -- --check` shall exit 0 when nothing else fails, print one line that names the profile or resolution, its total, its `budget` and the excess and directs moving non-normative text to supplements (`D8326-004`), and hold the overflow as a row of the record (`REQ-HRN-295`); if the total exceeds the bound, then both shall exit 1 and print the profile or resolution, its total, each file counted with its size and the two remediation actions (move non-normative text to supplements or read by section), and the profile's owner shall take one and rerun `npm run agents:sync` (`D2f16-048`, `D40ff-008`). [property] |
| REQ-HRN-295 | `npm run agents:sync` shall generate in `docs/engineering/context-profiles.md` an `## Overflows` table, present only while a subject is over its limit, with one row per profile or resolution over its `budget` (`REQ-HRN-294`) and per file over its soft cap (`REQ-HRN-296`), in the columns `Subject` (the profile, the profile with its resolution in parentheses, or the file path), `Size`, `Limit`, `Excess` and `Since`, where `Since` is the first 12 lowercase hexadecimal characters of the commit `HEAD` names at the run that first writes the row, or `none` when `HEAD` names no commit, later runs carry a valid one forward unchanged and otherwise write it anew while the subject stays over, and the row goes once the subject is within its limit; `npm run agents:sync -- --check` shall compare the table on disk with the regenerated one in every cell except `Since`, which it shall accept as `none` or 12 lowercase hexadecimal characters; if a row is missing or stale, or a `Since` is missing or malformed, then `--check` shall exit 1 naming the subject and direct the author to rerun `npm run agents:sync` and commit the result (`D2f16-048`, `D40ff-008`). [example] |
| REQ-HRN-296 | While the `docs/engineering/research-summary.md` that `npm run agents:sync` generates is longer than its 8,000-character soft cap, `npm run agents:sync` and `npm run agents:sync -- --check` shall exit 0 when nothing else fails, print one line that names the file, its size, the cap and the excess and directs the author to shorten rows of `docs/research/README.md` or move its older rows to `docs/research/README-history.md`, and hold the overflow as a row of the record (`REQ-HRN-295`) (`D2f16-048`). [example] |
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
| `agents/rules/*.md` | Source of path-scoped rules (`description`, `paths`): the area rules (REQ-HRN-046), `rfcs.md` among them (REQ-HRN-293, superseding REQ-HRN-261), and the Markdown file-type rule; migrating to `area-context` (`REQ-HRN-175`, planned `RFC-0025`) | yes |
| `agents/profiles/*.md` | Source of the context profiles (REQ-HRN-250), including `hook-writer.md` (`REQ-HRN-174`), `rfc-reviewer.md` (`REQ-HRN-186`) and `issue-writer.md` ([RFC-0041](0041-github-issue-governance.md) `REQ-ISS-018`) | yes |
| `agents/hard-rules.json` | The ID and check of each hard rule of the root `AGENTS.md` (REQ-HRN-051) | yes |
| `agents/skills/<name>/` | Source of project skills (REQ-HRN-058, 284), including `hook-writer/` (`REQ-HRN-174`), `rfc-reviewer/` (`REQ-HRN-186`) and `issue-writer/` (`RFC-0041` `REQ-ISS-018`) | yes |
| `agents/gate-modes.json` | The mode, `observe` or `enforce`, of the `test-first` hook (REQ-HRN-062) and of RFC-0008's `mutation` job, and each gate's decision trigger and due date (REQ-HRN-082) | yes |
| `agents/deny-examples.json` | Calls each credential deny rule denies and allows and each checked-in `permissions.allow` rule allows ([RFC-0014](0014-harness-evaluation.md) REQ-HRN-202, `161`) | yes |
| `agents/instructions-allow.json` | Allowed exceptions to `lint:instructions`, each with a reason (REQ-HRN-067) | yes |
| `agents/prompts/*.md` | Saved prompts: `doc-reviewer.md`, `code-reviewer.md`, `compliance-verifier.md`, `rfc-writer.md` (D40ff-010, REQ-HRN-284), `hook-writer.md` (`REQ-HRN-174`), `rfc-reviewer.md` (`REQ-HRN-186`) and `issue-writer.md` (`RFC-0041` `REQ-ISS-018`) | yes |
| `.claude/rules/*.md`, `.claude/agents/*.md`, `.claude/skills/`, `.cursor/rules/*.mdc`, `.cursor/agents/*.md`, `.agents/rules/*.md`, `.agents/agents/*.md`, `.agents/skills/`, `.agents/hooks.json`, `REVIEW.md`, `docs/engineering/rule-checks.md`, `docs/engineering/context-profiles.md` | Generated by `tools/agent-sync` | no |
| `.codex/agents/*.toml` | Generated Codex subagents by `tools/agent-sync` (Proposed [RFC-0023](0023-harness-codex.md), `RFC-0041` `REQ-ISS-018`) | no |
| `.grok/agents/*.md`, `.opencode/agents/*.md` | Generated Cursor agent CLI 2.x and OpenCode subagents by `tools/agent-sync` (`REQ-AGT-001` of RFC-0044) | no |
| `docs/engineering/rfc-summary.md`, `docs/engineering/rfc-index.json`, `docs/engineering/active-decisions.md`, `docs/engineering/governance-index.json` | Generated by `tools/governance/` (`npm run governance:sync`, [RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-070`, `072`, `074`, `077` and `078`) | no |
| `.gitattributes` | Marks every generated file `linguist-generated=true` (REQ-HRN-066), beside RFC-0008's line-ending rules | yes |
| `.test-first-bypass` | A worktree's bypass entries for the `test-first` hook (REQ-HRN-063); git-ignored, never committed | yes |
| `.claude/settings.json` | Hook wiring, `permissions.deny` rules for credential reads (RFC-0004 REQ-SEC-155, D7141-064; `REQ-HRN-171`) and explicit `permissions.allow` entries for PR, release, repository-administration and package-publishing actions, with no release-action denies besides the four-tool GitHub MCP policy allow-list (live issue denies per RFC-0042 REQ-HOK-606; planned PR denies in `#314` per RFC-0016 REQ-DLV-022; RFC-0041 REQ-ISS-015(1)) (`REQ-HRN-080`, `REQ-HRN-172`, RFC-0008 REQ-BLD-116, D717a-002, D717a-004, D2ffd-006), shared by Claude Code and Cursor agent CLI 2.x | yes |
| `.cursor/hooks.json` | Cursor hook wiring | yes |
| `.cursor/cli.json` | Legacy agent CLI 1.x permissions (`REQ-HRN-080`); scheduled for removal under `REQ-HRN-172` (`D65ce-035`, `#308`, `#309`) | yes |
| `.cursorignore` | Workspace files the Cursor editor and the agent CLI 1.x do not read: the credential names | yes |
| `opencode.jsonc` | Hand-edited `#425` OpenCode baseline: `instructions` and GitHub MCP issue-mutation denies (`RFC-0041` `REQ-ISS-018`, `RFC-0042` `REQ-HOK-606`; full sync/plugin in `#431`) | yes |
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

How Claude Code, Cursor, Antigravity, Codex and the agent CLI 2.x read
these files, as research observed it, is in
[REF-0005-08](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-08).
Two consequences shape this layout: `CLAUDE.md` lines stay harmless to
other agents, and the root guide points agents to the directory guide of
the files they change.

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
  superseding REQ-BLD-073 and superseding D7141-102).
- **Credential-read denies stay active:** SSH keys, cloud credentials,
  `.env` files and RFC-0002/0003 credential paths remain denied across every
  supported harness ([RFC-0004](0004-threat-model.md) REQ-SEC-155,
  REQ-SEC-164;
  [credential deny rules](../docs/engineering/credential-deny-rules.md)).
- **One path for pull requests and issues:** Under `P19`, `D2ffd-006`,
  Accepted [RFC-0041](0041-github-issue-governance.md) (`REQ-ISS-015(1)`) and
  [RFC-0042](0042-hook-issue-preflight.md) (`REQ-HOK-606`) separate two scopes
  while keeping frozen `REQ-HRN-080`, `REQ-HRN-172` and unaffected clauses
  intact (`D1062-003`, `D1062-004`, S8): (1) the exact four-tool GitHub MCP
  policy allow-list (`create_pull_request`, `update_pull_request`,
  `create_issue`, `update_issue`; widening
  [RFC-0016](0016-change-delivery-lifecycle.md) `REQ-DLV-020`, `022`, `023`,
  `D65ce-021`) checked by `schema.ts` (`.claude/settings.json`,
  `.cursor/cli.json`, optional `.agents/settings.json`) and
  `harness-permissions.ts`; and (2) the live two-tool issue-mutation denies
  (`create_issue`, `update_issue`) enforced across all five harnesses
  (`.claude/settings.json`, `.cursor/cli.json`, `.agents/hooks.json`,
  `.codex/hooks.json`/`codex.ts`, `opencode.jsonc`) under `REQ-HOK-606`,
  while PR denies and `pr-preflight` stay planned in `#314` and OpenCode's
  native shell plugin follows in `#431`. Claude Code denies override allows,
  so `mcp__github__*` stays allowed for non-denied tools.

| Harness | Checked-in file | Explicit `permissions.allow` entries | Notes |
| --------- | ----------------- | -------------------------------------- | ------- |
| Claude Code | `.claude/settings.json` | `Bash(gh pr create:*)`, `Bash(gh pr merge:*)`, `Bash(gh release:*)`, `Bash(gh api:*)`, `Bash(gh repo edit:*)`, `Bash(gh secret:*)`, `Bash(gh variable:*)`, `Bash(npm publish:*)`, `Bash(npm run repo:settings:*)`, `mcp__github__*` | Preserves credential-read `permissions.deny` (RFC-0004 REQ-SEC-155) with zero release-action denies. |
| Cursor (agent CLI 1.x) | `.cursor/cli.json` | `Shell(gh pr create)`, `Shell(gh pr merge)`, `Shell(gh release)`, `Shell(gh api)`, `Shell(gh repo edit)`, `Shell(gh secret)`, `Shell(gh variable)`, `Shell(npm publish)`, `Shell(npm run repo:settings)` | Supersedes D7141-089 (which kept `allow` empty) via D717a-002; MCP glob rules remain unprobed in agent CLI 1.x; preserves credential-read denies and `.cursorignore` (RFC-0004 REQ-SEC-155). |
| Antigravity (App 2.0, `agy` CLI) | None for `permissions.allow`; `.agents/hooks.json` for denies | Same cross-harness allow intent under turbo mode (`always-proceed` / `auto`); no checked-in `permissions.allow` file needed | Credential reads stay blocked by `.agents/hooks.json` `credential-guard --via agy` (RFC-0004 REQ-SEC-164, REQ-HRN-274). |
| Cursor agent CLI 2.x (`D65ce-035`, `REQ-HRN-171`, `172`) | `.claude/settings.json`, shared with Claude Code | Reads the Claude Code entries above in a trusted folder; `.grok/config.toml` stays unwritten so `.claude/settings.json` remains one source | `Read(//**/<name>)` rules stay inert in 2.x because leading `//` is read literally; built-in sensitive-file checks, `corpus-guard` and git hooks cover the declared gap until a dual-reader form passes probes (`REQ-HRN-171`, planned RFC-0019, S5). |
| Codex (`D2882-001`, `026`, `032`, `REQ-HRN-172`) | Native Codex restrictions per [RFC-0023](0023-harness-codex.md) | Applies existing viewsesh restrictions without new permission grants | Preserves credential controls under `D2882-026`; previously shipped `.rules` command-policy files stay unchanged until a verified replacement ships (`D2882-032`). |
| OpenCode (`#425` baseline; `#431` / queued `RFC-0039`) | `opencode.jsonc` | Shared allow intent (no allow overrides yet) | Denies `mcp__github__create_issue`/`update_issue` (`RFC-0042` `REQ-HOK-606`); native shell plugin follows in `#431`. |

`REQ-HRN-080` stays active until `#308` and `#309` implement
`REQ-HRN-172` and update `tools/repo-check/src/harness-permissions.ts`.
`REQ-HRN-171` pairs with [RFC-0014](0014-harness-evaluation.md)
`REQ-HRN-161` to enforce multi-reader credential-deny form parity while
reporting declared `permissions` gaps as information until closed. The
reconciliation of `#201` and `#275` item 7 behind `REQ-HRN-172` is in
[REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).

Under `D717a-002`, `.cursor/cli.json` carries the explicit `Shell(...)`
entries above in parity with `.claude/settings.json`. Evaluation trials
overwrite `permissions.allow` in disposable checkouts
([RFC-0014](0014-harness-evaluation.md) `REQ-HRN-231`), with the offline
issue-governance exception of `RFC-0041` `REQ-ISS-017` and `RFC-0042`
`REQ-HOK-610`; the supersession history and that exception's setup are in
`REF-0005-09`.

**Check and failure action (REQ-HRN-080, D40ff-008).** The repository check
(`tools/repo-check/src/harness-permissions.ts`, importing the canonical
allow-list from `tools/repo-settings/src/schema.ts`, which also checks
optional `.agents/settings.json`) inspects `.claude/settings.json` and
`.cursor/cli.json` for every required `permissions.allow` entry above,
preserved `Read(...)` credential denies and zero release-action denies
outside the four-tool GitHub MCP policy allow-list (`RFC-0041`
`REQ-ISS-015(1)`). When any required allow entry is missing or another
release-action or MCP deny is present, the check exits non-zero, names the
file and each offending or missing entry, and directs the author to restore
`permissions.allow` and remove conflicting denies before merge.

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
| Updates | `updates.md` | `apps/desktop` update code; `release.yml` | [RFC-0010](0010-updates.md) |
| App security | `app-security.md` | `apps/desktop` main and preload | RFC-0004 and each RFC's `REQ-SEC` rows |
| Build, release and CI | `build.md` | root configuration, `.github/`, `tools/` except the harness tools | RFC-0008 |
| Agent harness | `harness.md` | `agents/`, `.claude/`, `.cursor/`, `.agents/`, `.codex/`, `tools/agent-*`, `tools/md-lint`, `tools/harness-eval` | RFC-0005, RFC-0007, RFC-0014, [RFC-0015](0015-agentic-development.md) |
| Fixtures and tests | `tests.md` | `fixtures/`, every `test/` directory | RFC-0005 REQ-HRN-029 to 040; RFC-0008 REQ-BLD-029 to 035, 037 to 043, 045 to 049, 076 to 078, 080, 081, 110, 128, 242 |
| RFC writing | `rfcs.md` (REQ-HRN-293) | `rfcs/**` and `docs/engineering/rfcs/**`, which hold no code | [RFC-0000](0000-rfc-process.md) for the process, [supersession](0000-rfc-process.md#design), [supplements](0000-rfc-process.md#companion-supplements-and-version-history) and [proof tags](0000-rfc-process.md#proof-tags), [ID ranges](README.md#requirement-id-ranges), [RFC-0008 trace checks](0008-repository-build-release.md#traceability), [RFC-0021 sources](0021-developer-experience-and-releases.md#sources-standard) and [RFC summary](#rfc-summary) |

The `rfcs` rule serves RFC writers, who need the process, the ID ranges
and the decisions every RFC must meet (P12) more than any one area's
invariants. Its `read-first` names RFC-0000, `rfcs/TEMPLATE.md`,
`rfcs/README.md`, `docs/engineering/rfc-summary.md`,
`docs/engineering/active-decisions.md` (`REQ-GOV-079`) and
`agents/prompts/rfc-writer.md`. Its decisions are D7141-003, 041, 056, 071,
125, 157, D40ff-008, D65ce-039, D65ce-060 to 064, D2432-001, D8326-003 to 005,
D8326-010, D8326-014, D8326-016, D8326-024, D8efc-001, D8efc-002,
D2ffd-001, D2ffd-002, D2ffd-004, D1062-001, D1062-002, D1062-006 and
D2f16-048, which supersedes D8326-013 (S1, S6, S7, S8, S9, S10). Its
principles are P12, P17, P19, P20 and P25. The rule carries these
invariants.

| ID | Invariant | Check |
| ---- | ----------- | ------- |
| RFC-1 | A changed requirement of an Accepted RFC takes a new ID. Start the old requirement cell with `Superseded by` and all direct successor IDs (D7141-041). Adding only `[environment]` beside the existing proof tag (D65ce-064) or applying non-behavioral legacy RFI/superseded-ID reference cleanup (`D1062-001`, `REQ-GOV-026`) preserves the ID; list each retained ID in the version entry. | `review` |
| RFC-2 | Each new ID lies in the range `rfcs/README.md` reserves for its RFC. | REQ-BLD-039 |
| RFC-3 | Each ID is defined in one requirement table. | REQ-BLD-038 |
| RFC-4 | The RFC keeps the YAML frontmatter and summary parts required for compilation ("RFC summary"; [RFC-0040](0040-governance-lifecycle.md) REQ-GOV-060, 075, 077). | REQ-GOV-077 |
| RFC-5 | Each version entry names its mission and changes, retaining at most the latest three inline and archiving older entries verbatim in `-history.md` with one trailing archive pointer (REQ-GOV-016, D8326-004). | `review` |
| RFC-6 | Requirement text keeps precise EARS prohibitions; other new text is plain and positive, as "Plain and positive instructions" asks (D7141-125). | `review` |
| RFC-7 | Commit new `D*` rows in `docs/decisions.md` before review (`REQ-GOV-034`). Run the independent subagent-orchestrating `rfc-reviewer` convergence loop until 0 `OBJ`, 0 `COR` and 0 unresolved feedback remain (with deadlock breaker escalating via `## Unresolved questions` and session RFI), persist each round's report under `docs/engineering/reviews/rfcs/` per `RRR-TEMPLATE.md` (`npm run check:review`, `npm run audit:reviews`) and record the passing 14-field `## RFC review` verdict block with `REPORT:` or a valid mechanical exemption (`D8326-016`, `D8efc-002`, `REQ-GOV-021` to `025`, `030` to `034`). | REQ-GOV-025 |
| RFC-8 | Tag each row `[example]` or `[property]` and add `[environment]` for subjects that run outside the test process (RFC-0000, Proof tags, D65ce-039). | `review` |
| RFC-9 | Companion supplements under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` use the closed six-kind taxonomy, `## Supplements` listing, three-line non-normative header, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, or `## Versions` for `history`), zero `## Sources` H2 and zero normative `REQ-*` tables (REQ-GOV-017 to 019, REQ-RDR-013, D8326-010, D8326-014). | `review` |

Logging cuts across areas, so `files-logging.md` attaches to the logger's
own paths, and checks carry its rule everywhere else: a lint rule that
allows logging only through the core logger, and a property test that no
record text, path or address reaches a log (RFC-0001 REQ-SEC-048, the
method of REQ-HRN-044).

The body budget, 4,000 characters (REQ-HRN-049), bounds the always-on
cost of the agent CLI 2.x, which loads every area rule in every session,
until `area-context` (`REQ-HRN-175`) replaces static delivery; the cost
evidence is in
[REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).

Each invariant names what holds it (REQ-HRN-046). Rules that must hold
every time become checks, and the rest stay guidance, as Anthropic's
[best practices](https://code.claude.com/docs/en/best-practices.md)
advise (quoted in `REF-0005-07`):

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
design principles" (D7141-125). Anthropic advises the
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
| Antigravity subagent (`.agents/agents/`, `invoke_subagent`) | inherits workspace `AGENTS.md` and `trigger: always_on` rules with a clean conversation history | `.agents/rules/<area>.md` (`trigger: model_decision`); parent prompt carries area context | workspace `SessionStart` (`conversationId !== rootConversationId` triggers `subagent-context`, REQ-HRN-279) and `PreToolUse` | generated `.agents/agents/` subagents carry explicit `tools` allowlists and their profile body (REQ-HRN-188) |

The research behind this table is listed in
[REF-0005-08](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-08).
RFC-0014's live tier checks each supported harness version; Cursor editor
rows stay unevaluated as `D65ce-066` keeps the editor's generated files.

`SubagentStart` input holds only `agent_id` and `agent_type`
(7141-13, section 2), so `subagent-context` adds the same block to every
subagent: where the rules and profiles are, not which apply. A subagent
whose type is a profile ID, such as a generated reviewer, also gets its
profile's path (REQ-HRN-255). What each kind of agent reads beyond these
layers is its context profile ("Context profiles"). The delegation prompt
restates each rule a subagent must follow (advice quoted in `REF-0005-09`).

### Context profiles

A context profile is the reading set of one kind of agent: what it reads
in full and what it searches on demand, on top of what the harness gives
every agent, with a budget for the part it reads in full. D7141-074 had
every delegate read the progress log, the decisions, the principles and
every RFC, about 1,130,000 characters (`REF-0005-07`). D7141-157 (superseding
D7141-151) replaces that all-RFC reading with role-based profiles
("Moving to profiles").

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
- **`rfc-reviewer`**: lean orchestrator reading the target `{rfc}`, RFC-0000,
  `agents/skills/rfc-reviewer/SKILL.md` and
  `docs/engineering/reviews/RRR-TEMPLATE.md` in full while dispatching narrow
  domain authorities to isolated pass subagents; uses `npm run rfc` section
  scoping (`D8326-005`, `P22`) and `REQ-HRN-173` truncation recovery when
  reviewing multi-RFC PRs or large Pass 3/Pass 4 authority sets (`REQ-HRN-186`).
- **`researcher`**: the research index, then the notes and sections its
  question names; web sources in a browser.

| Profile | Always loaded | Added by a hook | Added by an area rule | Read in full | Searched on demand | Budget | Claude Code | Cursor agent CLI 2.x | Antigravity |
| --------- | --------------- | ----------------- | ----------------------- | -------------- | -------------------- | -------: | ------------- | -------- | ------------- |
| `session-commander` | root guides, principles | `session-context`: failing features, latest progress entry, profiles | each file's area rule and guide; `rfcs.md` when it edits an RFC | `docs/engineering/active-decisions.md` (`REQ-GOV-079`), `docs/engineering/rfc-summary.md`, `docs/engineering/agentic-development.md`, RFC-0000, `rfcs/README.md` | `docs/decisions.md`, RFCs by section and ID, `docs/progress.md` history, research, `docs/features.json` | 405,000 | session at the root; `session-context`; the root `AGENTS.md` names the profile under D7141-157 | in a trusted folder, `AGENTS.md`, `CLAUDE.md`, every `.claude/rules/*.md` and every `.grok/rules/*.md` at start, `.mdc` rules off; `session-context` runs, but its output reaches no 2.x model; the root `AGENTS.md` names the profile under D7141-157 | `SessionStart` (`conversationId === rootConversationId`) and `AGENTS.md` + `always_on` principles |
| `mission-commander` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | as it reads files | `{brief}`, `docs/engineering/active-decisions.md` (`REQ-GOV-079`), `rfc-summary.md`, RFC-0000, `rfcs/README.md`, `{named}` RFCs | `docs/decisions.md`, other RFCs by section and ID, research, `docs/progress.md` | 450,000 | Agent-tool delegate: the delegation prompt; `subagent-context` | subagent started by `Task` (a headless parent needs `--allow Task`): the delegation prompt, with `AGENTS.md`, `CLAUDE.md`, every `.claude/rules/*.md` and every `.grok/rules/*.md` | `invoke_subagent`: parent prompt + inherited `AGENTS.md`/`always_on` + `SessionStart` `subagent-context` (REQ-HRN-279) |
| `rfc-writer` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | `rfcs.md` and `rfcs/AGENTS.md` | `{rfc}`, RFC-0000, `rfcs/TEMPLATE.md`, `rfcs/README.md`, `docs/engineering/active-decisions.md` (`REQ-GOV-079`), `rfc-summary.md`, `{brief}`, the sections it changes in other RFCs | `docs/decisions.md`, the RFCs its RFC links and is linked by; research its RFC cites | 600,000 per RFC | the prompt; `rfcs.md` by `paths` | the prompt; in the agent CLI 2.x `rfcs.md` loads with every area rule (planned RFC-0019) | the prompt (`agents/prompts/rfc-writer.md`); `.agents/rules/rfcs.md` (`trigger: model_decision`) |
| `code-agent` | root guides, principles | `session-context` or `subagent-context` | its area's rule and directory guide | `{area}`, `{brief}`, its execution plan | `docs/decisions.md` by the IDs its rule names, `docs/features.json`, other RFCs by ID | 360,000 per area | the area rule by `paths`; the prompt | every `.claude/rules/*.md` at start, its area's among them (no path scoping, `.mdc` rules off); the prompt, or a subagent's prompt with the same files | `.agents/rules/<area>.md` (`trigger: model_decision`); the prompt |
| `code-reviewer` | root guides, principles | `subagent-context` (with its profile path in Claude Code; fixed paths in Antigravity) | the rules of the paths the diff touches, from the base commit | `{diff}`, `REVIEW.md`, `agents/hard-rules.json`, the claimed requirements and their Design sections, agentic development sections D, G, H and I, `docs/methodology.md` for acquisition, hashing, time, dedup or export | decisions the requirements cite, by ID | 180,000 | generated subagent: prompt, then profile (REQ-HRN-283) | generated subagent: prompt, then profile (REQ-HRN-283) | generated `.agents/agents/code-reviewer.md` (`tools` with `write_file` and `edit_file`, `REQ-HRN-187`) with profile (REQ-HRN-188, 283) |
| `doc-reviewer` | root guides, principles | `subagent-context` (with its profile path in Claude Code; fixed paths in Antigravity) | its file's directory guide | `{file}` | the sections it links; canonical homes, by key terms | 300,000 | generated subagent: prompt, then profile (REQ-HRN-283) | generated subagent: prompt, then profile (REQ-HRN-283) | generated `.agents/agents/doc-reviewer.md` (`tools` with `edit_file`) with profile (REQ-HRN-188, 283) |
| `rfc-reviewer` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | `rfcs.md` when reading RFCs | `{rfc}`, RFC-0000, `agents/skills/rfc-reviewer/SKILL.md`, `docs/engineering/reviews/RRR-TEMPLATE.md` | `docs/decisions.md`, `rfcs/README.md`, `rfc-summary.md`, `research-summary.md`, `docs/methodology.md` (narrow domain slices via `npm run rfc` in pass subagents) | 360,000 per RFC | generated `.claude/agents/rfc-reviewer.md` (no `disallowedTools`) with profile (`REQ-HRN-186`, `187`) | generated `.cursor/agents/rfc-reviewer.md` (`readonly: false`) with profile (`REQ-HRN-186`, `187`) | generated `.agents/agents/rfc-reviewer.md` (`tools` of "Antigravity subagents") with profile (`REQ-HRN-186`, `187`) |
| `researcher` | root guides, principles | `subagent-context` (Claude Code, Antigravity) | as it reads files | `{brief}`, `docs/research/README.md`, `{named}` notes and sections | other notes, RFCs and decisions by ID; web pages through a browser | 225,000 | the prompt | the prompt | the prompt + `SessionStart` `subagent-context` (REQ-HRN-279) |

Specialist non-reviewer profiles `hook-writer` (`REQ-HRN-174`) and
`issue-writer` (`RFC-0041` `REQ-ISS-018`) extend this table by reference
(`P17`).

**Soft budgets and the overflow record (`REQ-HRN-294` to `296`,
`D2f16-048`).** A `budget`, like the research summary's 8,000-character cap,
keeps its figure and blocks nothing: a total over it is reported and listed
under `## Overflows` in `docs/engineering/context-profiles.md` until
non-normative text moves to supplements (`D8326-004`). A profile's work stops
only above the context-window bound, derived in `REF-0005-12` for the default window.
The author of each change reads the overflow lines a run prints, and
whenever a change moves a subject's size, the `--check` form of
`REQ-HRN-295` makes its author regenerate the row, which is when the
profile's owner named in `REQ-HRN-294`, or for the research summary that
author, reviews a standing row against its `Since`.

The expanded decision log pushed the `session-commander` profile's
read-in-full total above its 270,000-character budget. Df9cf-051
temporarily raises that budget to 405,000. Use sizes only for planning and
keep every selection (D2432-003). Physical delivery limits still apply.

**Residual risk (`code-agent` `harness` headroom).** Counting full
`rfcs/0005-agent-harness.md` against the `360,000` `code-agent` budget
(`REQ-HRN-294`) keeps `harness` room tight (owner: `session commander`;
revisit trigger: before `#431` / queued `RFC-0039` registration or any edit
lowering `harness` room below `5,000` chars, section-slice
`rfcs/0005-agent-harness.md` in `agents/rules/harness.md` or move
non-normative prose to supplements per `D8326-004`, then rerun
`npm run agents:sync -- --check`). v1.35 applied this remedy (`REF-0005-07`
to `09`); `docs/engineering/context-profiles.md` gives the current figure.
The `rfc-reviewer` profile's room is a separate residual risk, recorded in
RFC-0000
[Thresholds and residual risks](0000-rfc-process.md#thresholds-and-residual-risks)
(owner: session commander; revisit before `#476` starts; `#499` moves
RFC-0008 bulk into supplements).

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
| `{rfc}` | the RFC being written or reviewed | the generator, per RFC |
| `{brief}` | the delegate's mission brief | the delegating agent |
| `{named}` | the files the brief names | the delegating agent |
| `{diff}` | the change under review | the reviewer |
| `{file}` | the file under review | the reviewer |

`docs/engineering/context-profiles.md` (REQ-HRN-253) lists each layer's
files with their sizes, each profile's and resolution's read-in-full
total, and the room left for the placeholders the delegating agent
resolves. Before it launches a delegate, the delegating agent sums the
sizes of the files it puts in `{brief}`, `{named}`, `{diff}` or `{file}`
and states the sum and that room in the delegation prompt; what the brief
names stays selected up to the bound of `REF-0005-12` (`D2432-003`,
`D2f16-048`).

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
  prompt (REQ-HRN-188, 283), so a reviewer started by name in Claude Code,
  Cursor or Antigravity has it.
- `subagent-context` gives every Claude Code subagent the profile paths
  and a reviewer its own profile's path (REQ-HRN-255); in Antigravity,
  `SessionStart` carries no agent-type field, so
  `session-context --via agy` injects the fixed paths and area-rule notice
  (REQ-HRN-279), while generated reviewers already embed their profile
  body (REQ-HRN-188) and delegated subagents receive their profile in the
  delegation prompt.
- `session-context` lists the profiles at a session's start
  (REQ-HRN-291), in Claude Code, Cursor (`sessionStart`) and Antigravity
  (`SessionStart` when `conversationId === rootConversationId`).
- Profiles stay out of skills, which an agent may never invoke ("Skills").

RFC-0014's live tier probes each profile on every supported harness; the
evidence behind the layers is research 7141-71, section 2.2.

**Moving to profiles** (D7141-157, superseding D7141-151). Each delegate
reads the RFCs governing its task and its role's profile, the root
`AGENTS.md` "Read before working" points to `agents/profiles/`, and
delegation prompts name a profile in place of every RFC. The two steps
that led here are in
[REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).

The session commander takes its own profile from `session-context`'s
list (REQ-HRN-291) and from the root `AGENTS.md` under D7141-157; a
top-level session that changes code in one area takes `code-agent`.

### RFC summary

Accepted [RFC-0040](0040-governance-lifecycle.md) (`REQ-GOV-060`, `070`,
`072`, `075` to `077`, `D2ffd-004`, `D1062-002`, S8; superseding `REQ-HRN-258`,
superseding `REQ-HRN-259` and superseding `REQ-HRN-260`) moves RFC
frontmatter validation and derived summary compilation out of
`tools/agent-sync/` into `tools/governance/` (`npm run governance:sync`),
replacing `F-HRN-258` with `F-GOV-003` (`#424`).

`npm run governance:sync -- --check` (`REQ-GOV-075`) runs ahead of
`agents:sync -- --check`, which reads `rfc-index.json` for `REQ-HRN-069`,
and `RFC-4` in `agents/rules/rfcs.md` maps to `REQ-GOV-077` (`REQ-GOV-079`).
The summary's columns, caps and frontmatter rules are RFC-0040's; this
section's earlier account of them is in
[REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).

### Always-loaded text

This section is the canonical specification of what loads into every
agent's context at session start and what to do when it crosses the
36,000-character budget (D40ff-005, D40ff-008, D2f16-048;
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
`agents/rules/`, leaving every standalone principle statement intact in
`docs/design-principles.md` free of parenthetical `(D*)` walls (`D40ff-005`,
`D7141-048`, `D2ffd-002`, `P20`, Accepted `RFC-0040` `REQ-GOV-050`).

Historical always-loaded size snapshots (`729857b`, `e3a9fdb`) and the
budget trade-off note of superseded `D65ce-011` live in
[REF-0005-02](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-02).

**Over-budget policy and required actions (D40ff-005, D40ff-008).** The
36,000-character limit is a budget checked by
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
   request, as superseded D65ce-011 did in v1.15 (`REF-0005-02`).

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
always-loaded total, because Antigravity imposes it (`REF-0005-02`).
D2f16-048 also leaves two other harness limits as they are: Antigravity's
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
general-purpose subagent in place of the generated one. `REQ-HRN-181` applies
the same base-copy rule to `rfc-reviewer` (`agents/skills/rfc-reviewer/**`,
`agents/profiles/rfc-reviewer.md`, `agents/prompts/rfc-reviewer.md`). The
profile decides what the reviewer reads (`REVIEW.md`, `hard-rules.json`, the
claimed requirements), so a head that loosens it is judged by the old one.
Copilot code review and Bugbot read their rules from the head, so their
verdict on a rules change counts for less; Bugbot is not evaluated
(D7141-141).

Under `P19`, Accepted [RFC-0040](0040-governance-lifecycle.md) (`REQ-GOV-063`,
`090`, `092`, `D1062-002`) narrows frozen `REQ-HRN-180`'s `"non-bot"` overlap
in `tools/md-lint/src/pr-review-check.ts`: `.github/bot-authors.json` loads
from `<mergeBase>` and bot exemptions are revoked on edits to core governance
files (`docs/design-principles.md`, `docs/decisions.md`, `rfcs/NNNN-*.md`,
`docs/features.json`) or `.github/bot-authors.json`, preserving non-governance
bot behavior and `REQ-HRN-071` sanitized diagnostics (S8).

### Skills

| Skill | Procedure |
| ----- | --------- |
| `verify` | Run `npm run verify` (REQ-HRN-060) and report each failure and each `test-first` entry it prints |
| `tdd` | For one requirement: a first subagent writes, from the RFC alone, the failing test and commits it; a second, given only the requirement ID and the test's path, writes the code; the agent then checks that the test failed at the first commit and passes at the second |
| `pr-ship` | Prepare, open and squash-merge a pull request: record the review verdicts in the body, run `npm run pr:preflight` before `gh pr create` and follow the [title checks](0016-change-delivery-lifecycle.md#title-checks) on edits, then merge and check the attestation, as [RFC-0016](0016-change-delivery-lifecycle.md#pull-request-contract) governs it (REQ-DLV-005, 013, 015, 080; D65ce-023) |
| `rfc-reviewer` | Orchestrate isolated Pass 0 and Passes 1 to 4 read-only pass subagents, consolidate findings under the four-code taxonomy (`OBJ`, `COR`, `RISK`, `REC`), audit Round `2+` Disposition Ledgers, persist each round's report under `docs/engineering/reviews/rfcs/` per `RRR-TEMPLATE.md` (`npm run check:review`, `npm run audit:reviews`) and emit the CI-checked 14-field `## RFC review` verdict block with `REPORT:` (`REQ-GOV-021` to `025`, `030` to `034`, `REQ-HRN-180`, `181`, `186`, `187`, `D8326-016`, `D8efc-002`) |
| `issue-writer` | Draft issues from `REF-0041-03`, run `npm run check:issue`, file via `gh issue create --body-file` with native metadata and inspect via `npm run issue:view` (`RFC-0041` `REQ-ISS-018`, `D2ffd-006`) |

Skills carry procedure; invariants live in area rules and checks, since
an agent may skip a skill. The generator writes skills to
`.claude/skills/` and to `.agents/skills/` (REQ-HRN-270), where
Antigravity discovers them. `red-first` covers the test-only commit that
`verify` skips (RFC-0008 REQ-BLD-043), and `tdd` stays a procedure an
agent chooses for one requirement. The evidence is in
[REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).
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
| `issue-preflight` | `PreToolUse` (`Bash\|PowerShell`); GitHub MCP issue denies in `.claude/settings.json` | `.claude/settings.json` `PreToolUse` (`Bash\|PowerShell`, `cursor_version` deduplication per `REQ-HRN-025`) and `mcp__github__create_issue`/`update_issue` denies (pending `#275` precedence proof), plus `.cursor/hooks.json` `beforeShellExecution` and legacy `.cursor/cli.json` | `PreToolUse` (`run_command\|call_mcp_tool\|mcp_.*`), exit-0 `{"decision":"deny","reason":"..."}` ([RFC-0042](0042-hook-issue-preflight.md) `REQ-HOK-600` to `610`) | fail-closed on credential, body-file or schema violations; warn-and-allow to `.github/workflows/issues.yml` on internal error or timeout (`REQ-HOK-604`) |

The planned `pr-preflight` hook applies
[RFC-0016's title checks](0016-change-delivery-lifecycle.md#title-checks)
to `gh pr create` and `gh pr edit` (REQ-DLV-020 to 023, D65ce-021).
Issue #314 tracks implementation and proof. Add the hook's file to
the table when it ships.

`issue-preflight` (`tools/agent-hooks/src/issue-preflight.ts`, `RFC-0042`
`REQ-HOK-600` to `610`) also wires Codex `PreToolUse` inside
`tools/agent-hooks/src/codex.ts` and denies GitHub MCP issue mutations in
`opencode.jsonc` ahead of `#431`'s native OpenCode plugin.

Turn-end `Stop` hooks run neither `npm run check` nor unit tests across any
supported harness (D717a-018, REQ-HRN-285). Run the full check locally
before pushing. Lefthook also configures it for `pre-push`. CI runs tests
and guards separately. Full CI enforcement remains outstanding (#244,
D2882-043). Per-edit and per-commit checks include `PostToolUse`
`format-on-edit`, `PreToolUse` `corpus-guard` and Lefthook `pre-commit`
(`corpus-guard` and `secret-scan`).

`REQ-HRN-182` (`D2ffd-002`, retiring `REQ-HRN-028`) removes the legacy
two-file `docs/decisions.md`/`docs/design-principles.md` reminder from
`format-on-edit` (formerly emitted as `additional_context` in Cursor and via
`overwriteResult` in Antigravity) under `#424`.
`session-context` writes the session's harness-reported attestation values
for the `commit-msg` hook ([RFC-0007](0007-agent-attestation.md), "Filling
the values"), lists the context profiles (REQ-HRN-291), surfaces overdue
`pins.yml` runs across Claude Code, Cursor and Antigravity (RFC-0014
REQ-HRN-151, D717a-003) and runs a fast (`<10 ms`) dependency check
(REQ-HRN-292, D717a-019). Its whole top-level output stays under 15,000
characters (REQ-HRN-290, D2f16-048): text that would reach the cap is cut
to fit and ends with a truncation marker. It prints the failing features
before the latest progress entry, so while the sections up to the failing
features fit under the cap, a cut falls in the progress entry and the
failing features agents act on stay whole (v1.16, D2f16-048; measured cut
points in `REF-0005-09`). Its dependency check compares `package-lock.json`
with `node_modules/.package-lock.json` and emits one `npm ci` status line
only when they differ, as REQ-HRN-292 specifies.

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

Antigravity runs each hook command with `cwd` equal to `.agents/`, blocks
a `PreToolUse` call only on exit 0 with a valid JSON deny, fails open on
any other exit, and fires `SessionStart` once per conversation and once
per subagent. The observed mechanics behind REQ-HRN-274, 279, 286 and 287
and the fail-open residual risk ([RFC-0004](0004-threat-model.md) T15,
T16) are in
[REF-0005-08](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-08).

Agent hooks are a convenience layer; git hooks and CI are the guarantee
(REQ-HRN-017). The `corpus-guard` wiring sets `onFailure: "block"`,
`CLAUDE.md` tells agents to start at the repository root, where the
project hooks load, and `npm run check` covers files written through
Bash before a push (D717a-018, D2882-043). The observations behind these
three rules are in
[REF-0005-08](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-08).

Lefthook runs the corpus guard (REQ-HRN-017) and secret scan (RFC-0004
REQ-SEC-154) on staged files. The CI `guard` job runs both on pull
requests (D7141-010). Run `npm run lint:md` separately (REQ-HRN-013).
The staged checks, `npm run check` and PR workflows currently omit that
command (#159). Markdownlint exempts `**/CLAUDE.md` from MD041 because
the first line imports `@AGENTS.md`. MD013 skips tables and code blocks.

The [tool evaluations](../docs/engineering/tool-evaluations/README.md)
record the Lefthook and markdownlint-cli2 approvals (D7141-063); the root
`package.json` holds their pins. See the [commands](../AGENTS.md#commands).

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

The `test-first` hook (REQ-HRN-061 to 065) checks test-first order at
write time, because instructions alone do not hold it (evidence in
`REF-0005-09`). CI's `red-first` and `test-integrity` jobs stay the
guarantee (RFC-0008 REQ-BLD-043, 045 to 047, 128).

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
  the reason and the bypass syntax. It starts in `observe` (D7141-139; moved
  to `enforce` by D65ce-029), as Anthropic rolls out a gate ("We've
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
(`.cursor/agents/doc-reviewer.md`, `readonly: false`, D7141-023; `model` as
`REQ-AGT-005` of RFC-0044 gives it) and an Antigravity subagent
(`.agents/agents/doc-reviewer.md`, REQ-HRN-188), so the reviewer runs in its
own context in those three tools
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
Cursor and Antigravity (REQ-HRN-041, 188). It reviews a pull request or a
commit range it did not write: tests first, then the code against each
claimed requirement, then the review rules: the hard rules, the
`AGENTS.md` files the diff touches, `REVIEW.md` and the area rules of the
paths it touches, read from the base commit (REQ-HRN-053, "Review rules").
It leaves the change under review, the index and every ref as they are
(REQ-HRN-045) and writes only the scratch findings file its caller names
or, once `#476` lands the template, its own review record (`REQ-HRN-187`,
"Review-record writes"); the caller posts its output as a pull request
comment. A change to Markdown files only, none under `agents/`, gets the
doc reviewer's verdicts instead.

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
names; the defects that led to this rule and the v1.18 baseline runs are in
`REF-0005-09`. Every validator reports what it rejects where its caller or
the operator sees it, with a test that asserts the report (REQ-HRN-071). In
v0.1 a coverage check over
`tools/**` lists default dependencies that no test executes
(REQ-HRN-074), a mechanical backstop under the reviewer's judgement.

Under `REQ-HRN-178` (`D2882-008`), the reviewer's `followed` result also
covers a Proposed RFC requirement whose proof is assigned to a sibling
mission, naming the responsible mission and outstanding proof while
leaving P8 and feature-status rules unchanged.

### Compliance verifier and RFC writer prompts

D40ff-010 (amended by D717a-005 and D717a-006) adds two saved prompts under
`agents/prompts/`, both plain and positive and covered by
`npm run lint:instructions` (REQ-HRN-067, D7141-125):

- **[`compliance-verifier.md`](../agents/prompts/compliance-verifier.md)**
  (REQ-HRN-278, 189, 284): an independent compliance check, which leaves
  the change to its author, run over code, harness artifacts and Markdown
  files against the governing RFCs, settled decisions (`docs/decisions.md`),
  design principles (`docs/design-principles.md`) and actionable failure
  conditions (D40ff-008). `npm run agents:sync` generates it for Claude
  Code, Cursor, Antigravity and Codex (`model` under `REQ-HRN-188` and
  `189`) with file-write permission for its own review record
  (`REQ-HRN-187`, "Review-record writes"). History: before v1.35 these
  definitions were read-only (`disallowedTools` in Claude Code, no write
  tools in Antigravity), as superseded `REQ-HRN-281` still records. It runs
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
  (D7141-041), plain positive instructions (D7141-125), actionable failure
  conditions (D40ff-008), pre-review `docs/decisions.md` commitment with
  standalone `docs/design-principles.md` (`RFC-0000` `REQ-GOV-034`,
  `D1062-001`, `D2ffd-002`), single-source
  [RRR-TEMPLATE.md](../docs/engineering/reviews/RRR-TEMPLATE.md) references
  (`REQ-GOV-031`) and `npm run check:review` / `npm run audit:reviews`
  (`REQ-GOV-032`, `D1062-001`). It starts as a saved prompt in `v0.0`,
  while any repository skill packaging under `agents/skills/` carries an
  explicit `v0.0` or `v0.1` target version (D717a-005, D717a-006).

### Antigravity subagents

`npm run agents:sync` generates Antigravity custom subagents under
`.agents/agents/<name>.md` (REQ-HRN-188, 283) with YAML frontmatter `name`,
`description`, `model: inherit` and a `tools` list
([mission 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
section 4).
[REF-0044-02](../docs/engineering/rfcs/0044-agent-types-reference.md#ref-0044-02)
of RFC-0044 gives that list and the roster, which names each
subagent's prompt and profile.

Generated `.agents/agents/issue-writer.md` is specified in `RFC-0041`
`REQ-ISS-018` (`P17`) and receives `write_file` and `edit_file` under
`REQ-HRN-187`.

The v1.35 table, earlier allowlists and the `agy` 1.5.28 launch probes are in
[REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).

### Review-record writes (`REQ-HRN-184`, `185`, `187`)

Under `P19` (`D8efc-002`, `D8efc-004`, S9), `REQ-HRN-187` narrows the
read-only clauses of `REQ-HRN-005`, `041` and `045` for
one purpose: a generated subagent saves its own work product. The frozen
rows keep every other clause; under `REQ-HRN-045` the working tree, index
and refs stay unchanged apart from the code reviewer's one permitted write:
the scratch findings file its caller names until `#476` lands the code
review template, and its own record under `docs/engineering/reviews/code/`
after that. The rule covers every subagent
`npm run agents:sync` generates.

| Role | Writes |
| --- | --- |
| `code-reviewer`, `compliance-verifier`, `rfc-reviewer` | Review records under `docs/engineering/reviews/<type>/`, or findings in the caller's scratch directory |
| `doc-reviewer` | The Markdown file under review, in place (`D7141-049`) |
| `issue-writer` | Issue bodies in scratch (`RFC-0041` `REQ-ISS-018`) |

`rfc-reviewer` persists each round under `docs/engineering/reviews/rfcs/`
per [RRR-TEMPLATE.md](../docs/engineering/reviews/RRR-TEMPLATE.md). Until
the `compliance/`, `code/` and `docs/` templates land (`#476`), the other
reviewers return their verdict blocks in the hand-back and the pull request
body and keep full findings in scratch. The calling session or mission runs
the write-scope check of "Security and privacy", validates the record,
stages, commits and pushes.

`npm run agents:sync -- --check` tests the write-permission fields on the
output it would generate and on the file on disk, so a sync-template
regression fails even when no file drifts. Both sync modes also stop,
writing nothing, when a role prompt's body after its frontmatter holds no
`REQ-HRN-187` or no calling-session sentence. That test finds a prompt that
drops either text; whether the citation sits in the boundary statement and
what the boundary says are held by `doc-reviewer` and `compliance-verifier`
review. The live acceptance criterion per harness and role,
run under [RFC-0014](0014-harness-evaluation.md) qualification, is case
`TC-0005-55` of the
[test plan](../docs/engineering/rfcs/0005-agent-harness-test-plan.md#tc-0005-01).

**OpenCode interim (`P24`).** `REQ-AGT-001` of RFC-0044 generates
`.opencode/agents/`. Until `#431` (Proposed `RFC-0039`) observes an OpenCode
launch of those definitions, an OpenCode review runs from the canonical
prompt, read by path. `AGENTS.md` links `agents/prompts/doc-reviewer.md` and
`compliance-verifier.md`; nothing OpenCode loads links the `rfc-reviewer`
or `code-reviewer` prompt, so the caller names that path
(`agents/prompts/rfc-reviewer.md`, `agents/prompts/code-reviewer.md`) in
the launch instruction. `opencode.jsonc` `instructions` loads RFC-0000,
which links `RRR-TEMPLATE.md`. Each prompt carries its write boundary, and
the calling-session checks apply to every run. Residual risk: a launch that
omits the prompt path runs without the boundary text and is held by the
write-scope check alone. Owner: `#431`; revisit when `#431` is implemented.

`REQ-HRN-184` keeps the records and their templates out of `lint:dupes`.
`REQ-HRN-185` keeps persisted records out of the `## Doc review` listing
(`REQ-HRN-016`): a record is a reviewer's output that `npm run check:review`
validates, while `RRR-TEMPLATE.md` and `README.md` stay listed and reviewed.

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
[REF-0005-04](../docs/engineering/rfcs/0005-agent-harness-rollout.md#ref-0005-04),
and the `v1.25` and S3 rollout checklist lives in
[REF-0005-06](../docs/engineering/rfcs/0005-agent-harness-rollout.md#ref-0005-06).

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
  `rfc-reviewer` under `REQ-HRN-186` and `D8326-016` for subagent-orchestrated
  RFC review) and two narrow non-reviewer exceptions (`hook-writer`,
  `REQ-HRN-174`, `Df9cf-038`; `issue-writer`, `RFC-0041` `REQ-ISS-018`)
  are started by name. The other roles run as general-purpose delegates
  whose prompt carries the profile, reaching Cursor, Antigravity and Codex
  subagents too.
- Alternatives weighed before `v1.35` for context profiles, RFC
  summaries, always-loaded text, Antigravity rules, saved prompts, the
  test-first hook, hosted review bots, turn-end checks and the lockfile
  comparison keep their outcomes and reasons in
  [REF-0005-09](../docs/engineering/rfcs/0005-agent-harness-reference.md#ref-0005-09).
- The calling session writes every review report (Do Nothing for
  `REQ-HRN-187`): superseded by `D8efc-002`; a reviewer's full findings
  passed through the caller's context, where they were retyped or cut, and
  no file tied a verdict to its evidence. Drawback of the chosen design:
  prompt-level write boundaries replace tool-level ones ("Security and
  privacy"). Reversal trigger (owner: session commander): a reviewer write
  outside its boundary reaches a commit past the write-scope check.
- Write permission for `rfc-reviewer` alone: rejected; `D8efc-002` covers
  every generated agent type, compliance, code and doc reviews gain the same
  records (`#476`), and a per-role sync template would need a second change.
- A `PreToolUse` path-allowlist hook for subagent writes: set aside for
  v0.0; no probe here shows a subagent type in `PreToolUse` input on any
  harness (Claude Code documents `agent_type` inside subagents, research
  7141-13; Cursor documents `subagent_type` on `subagentStart` and
  `subagentStop` only, research 7141-14; Antigravity input carries none,
  research 40ff-1; Codex, research 2882-39, and OpenCode have no record of
  a child's `PreToolUse` input), and Antigravity workspace hooks fail open,
  while the write-scope check works on all five harnesses where writes become
  commits, within the blind spots "Security and privacy" records. Revisit
  (owner: session commander) with the per-hook RFCs (`0024` to `0035`) when
  an RFC-0014 probe shows the subagent type in `PreToolUse` input on all
  five supported harnesses.
- Review records under `lint:dupes` (Do Nothing for `REQ-HRN-184`):
  rejected; reports quote findings, ledgers and RFC sentences across rounds,
  so a second-round report would fail the check.
- Exempting only the four record directories from `lint:dupes`: rejected;
  `D8efc-002` names `docs/engineering/reviews/**`, and this RFC follows the
  decision's glob. Drawback: template prose pasted once into one other file
  passes `lint:dupes`, because the exempt copy is never indexed; independent
  review (`rfc-reviewer`, `compliance-verifier`) holds that case, as RFC-0000
  `REQ-GOV-031` states. Reversal trigger (owner: session commander): the
  first review finding that reports a sentence of `RRR-TEMPLATE.md` or the
  reviews `README.md` copied into a file outside that directory.
- Persisted review records listed under `## Doc review` (Do Nothing for
  `REQ-HRN-185`): rejected; a record is another reviewer's evidence, which a
  doc reviewer fixing it in place would alter, and each round would add
  files that need verdicts before the pull request opens. Exempting all of
  `docs/engineering/reviews/**`: rejected; `RRR-TEMPLATE.md` and `README.md`
  are canonical prose that needs review. Drawback of the chosen exemption:
  a persisted record gets no doc-review verdict, so `npm run lint:md` and
  `npm run check:review` alone check its prose. Reversal trigger (owner:
  session commander): `npm run check:review` stops validating a directory
  that holds records.
- Hard profile budgets and research summary cap (Do Nothing for
  `REQ-HRN-294` to `296`): superseded by `D2f16-048`; a few characters over
  a figure stopped work while the window held far more. Raising the figures:
  rejected (`D8326-003`). Drawback: an overflow can persist; `Since`, checked
  by form only, can name a commit absent from `main`. Reversal trigger
  (owner: session commander): an agent reports truncated required context
  for a profile within the bound.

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
on `main` (REQ-HRN-053).

`npm run gates:review` reads commit subjects and GitHub's list of workflow
runs, and writes issues that hold commit IDs, run IDs, counts and dates
only, never transcript or log text (D7141-029). It reads GitHub through
`gh` wherever it runs, and writes issues only from its CI job, the one
job of `gates.yml` that holds `issues: write` (RFC-0008). Context
profiles and the RFC summary hold paths, sizes and RFC text, all from
tracked files.

**Subagent writes (`REQ-HRN-187`).** `D8efc-002` removes the tool-level
read-only barrier from generated subagents, so a reviewer that follows text
injected into an RFC, diff or Disposition Ledger could write outside its
record ([RFC-0004](0004-threat-model.md) T16). No supported harness scopes a
subagent's writes by path. These controls reduce the exposure and leave the
residual risk recorded below (`D2432-008`):

- **Hooks, where the harness runs project hooks inside subagents:**
  `credential-guard` and the credential deny rules, `corpus-guard`, and
  `test-first` for `src/` files of `packages/`, `apps/` and `tools/`. This
  coverage is unproved per harness: Cursor agent CLI 2.x project-hook
  loading is open (`#219`), Antigravity `PreToolUse` fails open (above),
  and Codex subagent hook firing awaits qualification (`#216`). Those
  gaps and paths outside the `test-first` scope (`rfcs/`, `docs/`,
  `agents/`, `.github/`) rely on the next control.
- **Write-scope check by the calling session:** before staging a round's
  reports, run `git status --porcelain` and `git diff --stat` over the whole
  tree. Any change other than the assigned report paths is reverted and the
  run counts as failed: the calling session lists the reverted paths in its
  hand-back, removes that run's report and reruns it at a later-minute path
  (`D40ff-008`). A `doc-reviewer` run is checked the same way against its
  file under review and an `issue-writer` run against its scratch directory.
  The caller workflow of
  [RRR-TEMPLATE.md](../docs/engineering/reviews/RRR-TEMPLATE.md), the
  reviews `README.md` and the `rfc-reviewer` skill carry this check.
- **Read-only pass workers:** workers that read untrusted RFC text are
  `research` workers where the harness offers them; in Claude Code they are
  `general-purpose` workers, read-only by instruction alone. In
  Antigravity a pass worker launched as `TypeName: "rfc-reviewer"` inherits
  `write_file` and `edit_file`, so the `self` orchestrator with `research`
  workers stays preferred and the write-scope check covers the alternative.
- **Unchanged controls:** RFC text, diffs and ledgers are treated as data,
  review rules load from the base commit (REQ-HRN-053, 181), and commit,
  push and merge stay with the calling session.

Rollback (owner: session commander). Trigger: a reviewer write outside its
boundary reaches a commit past the write-scope check, or qualification shows
a generated subagent writing outside its boundary. The reversal is one pull
request under a new requirement ID that supersedes `REQ-HRN-187`
(`D7141-041`), with its test plan row and `docs/features.json` mapping:

1. In `tools/agent-sync/src/sync.ts`, set `readonly: true` on the affected
   roles among `code-reviewer`, `compliance-verifier` and `rfc-reviewer`
   (read-only before v1.35; `doc-reviewer` and `issue-writer` stay
   writable), restoring `disallowedTools: [Edit, Write, NotebookEdit]` in
   Claude Code and `readonly: true` in Cursor, and remove `write_file` and
   `edit_file` from their Antigravity `tools` and `write_file` from those of
   `doc-reviewer`, as before v1.35. Codex is prompt-only: its generated TOML
   sets no `sandbox_mode`, so step 3 carries the Codex restriction.
2. In the same file, invert the Claude Code, Cursor and Antigravity
   branches of `subagentWritePermissionDefect` for those roles, and its
   Antigravity branch for `doc-reviewer`, so `--check` requires what step 1
   restores, and keep its Codex branch.
   Retarget `promptBoundaryDefects` and its `TC-0005-55` control (8) test
   from `REQ-HRN-187` to the superseding ID, or retire that check and test.
   Change `tools/agent-sync/test/agent-write-perms.test.ts` and the
   writable-frontmatter assertions of `tools/agent-sync/test/sync.test.ts`
   to match, listed under `## Test changes`.
3. Revert the write sentences in the affected role prompts,
   `agents/skills/rfc-reviewer/SKILL.md` and the caller workflow of
   `RRR-TEMPLATE.md`, so the reviewer returns its report text and the
   calling session writes the file. Move every active citation of
   `REQ-HRN-187` to the superseding ID (prompts, profiles, skill, RFC-0000,
   `RRR-TEMPLATE.md`, code and tests; `git grep -n REQ-HRN-187` names each,
   strings and `.toml` fixtures included). Each
   generated role's prompt then cites that ID and keeps its sentence that
   `git add`, `commit` and `push` stay with the calling session or mission,
   the two texts the retargeted check reads; an affected role's prompt
   states under that ID that the role writes no file.
4. Run `npm run agents:sync`, `npm run governance:sync` and `npm run trace`,
   then `npm run agents:sync -- --check`, `npm test` and `npm run check`;
   each exits 0 before the pull request opens.

Residual risk (rollback reach; owner: session commander). Steps 1 and 2 name
neither `.grok/agents/` nor `.opencode/agents/`, where `REQ-AGT-003` of
RFC-0044 forbids the keys a read-only definition needs, and on
Antigravity step 1 leaves a `tools` list that lacks names that row requires.
After those steps alone the Cursor agent CLI 2.x, which reads
`.grok/agents/` ahead of `.claude/agents/`, and OpenCode still launch a
writable reviewer. Trigger: any rollback under the steps above. Action:
after a commander decision amending `D2f16-002` and `D2f16-046`, the
rollback pull request's superseding requirement also supersedes those
clauses of `REQ-AGT-003` for the affected roles and extends steps 1 and 2 to
both directories.

Residual risk (T16, unconfined subagent writes): owner session commander.
The write-scope check does not see git-ignored paths (`.scratch/`,
`.test-first-bypass`), files under `.git/`, paths outside the repository,
a commit the reviewer makes itself or a change to a file already modified
at dispatch (the caller workflow starts each round from a clean tree or a
recorded status); shell writes to these existed before v1.35, and the
`pre-commit` guard, `pre-push` `npm run check` and pull request CI are the
backstop. A write under `.git/` can switch off the two local ones, which
leaves pull request CI as the independent control there. Revisit when a
harness ships path-scoped write allowlists for subagents, when the
write-scope check reverts a write outside a reviewer's boundary (the
calling session reports each revert in its hand-back and the session
commander files an issue), or when `#431` observes an
OpenCode launch of a generated definition. The generated Codex TOML sets no
`sandbox_mode`, the
one field `REQ-HRN-187` treats as restricting writes there (`P24`), so the
same controls apply, and because Codex evaluation launches use
`--sandbox read-only`, live Codex write qualification waits for a
disposable-checkout probe (owner: `#216` and `#431`; trigger: the first
Codex write-qualification run; compensating control: the `--check`
invariant of `REQ-HRN-187`, which runs in `npm run check` at `pre-push`
and, through the tests of `tools/agent-sync/test/sync.test.ts` that run
`--check` on the repository, under `npm test` in pull request CI;
`npm run check` itself, `audit:reviews` included, runs in Linux pull
request CI once the `check` job of `#244` lands).

## Test plan

Verification cases mapping `REQ-HRN-*` to test layers live in
[TC-0005-01](../docs/engineering/rfcs/0005-agent-harness-test-plan.md#tc-0005-01)
(`D8326-010`).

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
  then revisit them at the first harness review with their figures
  (`REF-0005-01` holds the v1.15 raise).
- Is 4,000 characters the right area-rule budget? Suggested answer: keep
  it until RFC-0014's behavioural tier compares one area rule at two
  sizes.
- When does `hook-writer` (`REQ-HRN-174`) activate on each supported
  harness? Suggested answer: activate `hook-writer` per surface only after
  `npm run agents:sync` generates its native definition and an independent
  native launch probe verifies receipt on that surface (`Df9cf-038`, S4).

## Supplements

- [0005-agent-harness-diagrams.md](../docs/engineering/rfcs/0005-agent-harness-diagrams.md):
  selection-before-measurement reading recovery (`FIG-0005-01`) and
  `hook-writer` source-to-agent flow (`FIG-0005-02`).
- [0005-agent-harness-reference.md](../docs/engineering/rfcs/0005-agent-harness-reference.md):
  historical profile size snapshots (`REF-0005-01`), historical always-loaded
  size snapshots (`REF-0005-02`), resolved historical questions
  (`REF-0005-03`), Motivation background (`REF-0005-07`), observed harness
  mechanics (`REF-0005-08`), Design and Alternatives history
  (`REF-0005-09`) and the context-window bound (`REF-0005-12`).
- [0005-agent-harness-rollout.md](../docs/engineering/rfcs/0005-agent-harness-rollout.md):
  historical `v1.6` to `v1.18` document-change checklists (`REF-0005-04`) and
  the `v1.25` and S3 rollout checklist (`REF-0005-06`).
- [0005-agent-harness-test-plan.md](../docs/engineering/rfcs/0005-agent-harness-test-plan.md):
  verification cases (`TC-0005-01`) mapping `REQ-HRN-*` to test layers.
- [0005-agent-harness-history.md](../docs/engineering/rfcs/0005-agent-harness-history.md):
  archived version history (`v1.0` to `v1.36`).

## Sources

| ID | Repository file | Revision |
| --- | --- | --- |
| S1 | `docs/decisions.md` | `c53166dc` |
| S2 | `tools/agent-sync/src/sync.ts`, `generateRfcSummary` | `c53166dc` |
| S3 | `docs/research/7141-71-agent-harness.md`, [section 3](../docs/research/7141-71-agent-harness.md#3-what-exists-and-what-is-missing) | `c53166dc` |
| S4 | `docs/engineering/357-baseline.md` | `29400c66` |
| S5 | `rfcs/README.md` | `29400c66` |
| S6 | `docs/decisions.md` (`D8326-003` to `005`, `D8326-010`, `D8326-013`, `D8326-014`) | `40d1fcf7` |
| S7 | `docs/research/8326-21-rfc-reviewer.md` v2.0 and `docs/decisions.md` (`D8326-016`, `2026-12-22`) | `5fa8b4c8` |
| S8 | `docs/decisions.md` v1.78 (`D2ffd-002`, `D2ffd-004` to `006`, `D1062-002` to `004`, `2026-12-28`) | `9ae8974d` plus `D1062-002` to `004` |
| S9 | `docs/decisions.md` v1.81 (`D8efc-002`, `D8efc-004`, `D1062-001` superseding `D2ffd-003`, which superseded `D8326-021`, `D1062-007`) and issue `#426` | `3daf5793` |
| S10 | `docs/decisions.md` (`D2f16-034`, `D2f16-044`, `D2f16-048`) and issue `#528` | `e7df09c3` plus `D2f16-048` |
