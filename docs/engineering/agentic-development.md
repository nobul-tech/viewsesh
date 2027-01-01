# Agentic development at viewsesh

**Intent**: **Purpose**: Provide non-authoritative reference material
(suggestions, rationale and background only) on how viewsesh is built by
coding agents supervised by humans; binding engineering process
requirements live in [RFC-0015](../../rfcs/0015-agentic-development.md)
(Accepted, D40ff-006, D717a-011), with harness, attestation, CI and evaluation
mechanics in [RFC-0005](../../rfcs/0005-agent-harness.md),
[RFC-0007](../../rfcs/0007-agent-attestation.md),
[RFC-0008](../../rfcs/0008-repository-build-release.md) and
[RFC-0014](../../rfcs/0014-harness-evaluation.md). **Scope**: Background
practice catalog and suggestions for this repository (specification,
context, harness, testing, feedback loops, environments, parallelism,
review, security, provenance, release). Binding requirements live in the
RFCs (`rfcs/`), settled decisions in `docs/decisions.md`, and tool
selection detail in research (`docs/research/`). **Audience**: Maintainers,
contributors and coding agents reading background context on this
repository's practices.

v1.23 (2026-12-30, M2f16-003): the "Pipeline responsibility", "OS parity"
and "Merge" rows follow D1062-009: pull requests still wait only on Linux
checks, Windows and Ubuntu runs after a merge and nightly open an issue when
they fail, and macOS runs best effort beside a local macOS check. The "OS
parity" row cites REQ-BLD-242, and the v1.7 entry names its superseding
decision.

v1.22 (2026-12-15, session 2882) adds monthly API planning guidance to K.

v1.21 (2026-12-14, mission 65ce-29-environment-proof-tag): section A's
requirements row names `[environment]` beside the proof tag and links
RFC-0000's "Proof tags" (RFC-0000 v1.1; D65ce-039, recorded by mission
65ce-28), and section C's feature-list row names the proof-tag checks of
`features:check` (RFC-0008 REQ-BLD-137 to 139, 200, 201); both tables take
the `| --- |` divider (`MD060`). Earlier version entries stay as written.

v1.20 (2026-12-13, mission 65ce-4-budgets-and-decisions): the "Session
start" row cites REQ-HRN-290, which supersedes REQ-HRN-010 (superseded
D65ce-011). Doc review 65ce-4-7d: the "Unattended runs", "Agent hooks" and
"Git hooks" rows follow the `Stop` hook's removal (D717a-018), and the "Git
hooks" and "Agent attestation" rows mark the `commit-msg` hook planned
(RFC-0007 REQ-HRN-018). Earlier version entries stay as written.

v1.19 (2026-12-12, mission 717a-17-accept-rfcs): updates Intent for Accepted
RFC-0015 (D717a-011), marks section C's "One feature per session" dropped
(removed from root `AGENTS.md` in pull request #67; sessions run scoped
parallel missions), and adds Antigravity `.agents/hooks.json` parity to
section E ("Agent hooks") and section I ("Credential deny rules", REQ-SEC-164,
D40ff-001, D717a-003). Earlier version entries stay as written.

v1.18 (2026-12-11, mission 40ff-13-rfc15-process): marked this document
non-authoritative reference material (suggestions and background only),
pointing binding engineering process requirements to
[RFC-0015](../../rfcs/0015-agentic-development.md) (D40ff-006); updated
section G's PR size row to point to RFC-0015's raised soft thresholds
(1,500 general / 800 tier-3, D40ff-007, D40ff-011) and cited RFC-0015 in
its risk-tiers row; updated section I's "Threat model" status from plan
(Proposed) to adopt (Accepted, D7141-161). Doc review 6c4f-4-docrev-agentic:
merged the redundant post-Intent notice into the Intent paragraph, tightened
section G's "PR size" row (exclusions and enforcers), and refilled the
catalog status legend. Earlier version entries stay as written.

v1.17 (2026-12-10, mission ba50-2-rfc14-actions of 7141-81): section K
follows RFC-0014 v1.2, where every harness evaluation runs on a schedule
and each outcome has a predetermined action, owner and deadline
(D7141-152). "Harness review" runs every 4 weeks, at each release and
after each change of a model the evaluations use, from the issue that CI
or the release workflow opens; it reads the status issue and the outcome
issues and records each overdue action. "Mistake to rule" counts a rule
below its adherence target as a miss, the second one turning the rule
into a check, and "Rule-to-check map" gives each rule held by review or
by nothing behavioural cases with an adherence target. Every other row
stays as it was. Doc review ba50-10-2: this entry refilled; "Mistake to
rule" and "Harness review" reworded, with no practice changed.

v1.16 (2026-12-09, mission 7141-73): instructions plain and positive
(D7141-125). Each prohibition is now the positive rule it protects, the
scope's "NOT" lines say where each topic lives, and "What we deliberately
do not do" is "Deliberate limits"; every practice keeps its meaning, as
the independent meaning check e44a-4 confirmed after its eight fixes. Two
rows say more than before: the review rules' network invariant names the
update exception D7141-061 already made, and "Source unchanged" states
that the source tree keeps exactly its files, the positive form of
"creates or deletes". The last limit names the bundled search model
(D7141-108), which v0.1 ships, and the mutation testing row cites RFC-0008
REQ-BLD-099 to 102. Doc review e44a-5d: wrapping, `immutable` off, the
cloud agent row's "only" restored, the overnight builds trigger; its
questions applied (the threat model's status, the search model). Version
entries below stay as written.

v1.15 (2026-12-09, mission 7141-73): corrections from research
[7141-71](../research/7141-71-agent-harness.md), section 7. The cloud agent
row names `.cursor/environment.json` as verified; the threat model cites
RFC-0004 (Proposed); the rule-to-check map is planned as a file RFC-0005
REQ-HRN-050 generates; the readiness review counts Factory's nine pillars.

v1.14 (2026-12-09, mission 7141-71): the "Harness review" row links the
[agentic development resources](agentic-resources.md).

v1.13 (2026-12-09, mission 7141-60): the "Merge" and "Agent attestation"
rows name the address the commander chose for the merging account
(D7141-104) in place of its GitHub noreply address, which GitHub refused.
Doc review 9615-9 round 3: each row cites D7141-104 once.

v1.12 (2026-12-09, mission 7141-60): the "Merge" and "Agent attestation"
rows follow D7141-104: a squash commit of a pull request with any agent
commit is by the merging account's GitHub noreply address. Doc review
9615-9 round 2: the "Merge" row names the allow-listed bot's pull request
beside the person's.

v1.11 (2026-12-09, mission 7141-60): the "Merge" row says agents merge by
squash only, with RFC-0007's `attest` tool, and the `trailers` job checks
each commit pushed to `main` (D7141-103; the since-superseded REQ-HRN-101,
now REQ-HRN-102). Doc review 9615-9: the "Merge" row names the ruleset's
squash-only method; the "Agent attestation" row says a squash commit by the
agent identity keeps the sign-offs of the people whose commits it squashed
(RFC-0007 v1.3).

v1.10 (2026-12-09, mission 7141-59): the "Code reviewer" row cites
REQ-HRN-045, which supersedes REQ-HRN-042 (RFC-0005 v1.5).

v1.9 (2026-12-09, mission 7141-54): the `AGENTS.md` row names the import and
sections that RFC-0005 v1.4's REQ-HRN-001 requires, in place of "no prose
overview". Doc review 2c6d-5: the bootstrap row says RFC-0008 v1.2 settled that
bootstrap installs no toolchain; `check:full` also runs `npm test`; pre-commit
runs the secret scan (REQ-BLD-092); the rows name the `pin-bump` job (the
since-superseded REQ-BLD-094, now REQ-BLD-133), `agents/risk-tiers.json`, the
lockfile age check (the since-superseded REQ-BLD-087, now REQ-BLD-233), the
Cursor deny files with their record and D7141-064, and the `pr-title` job
(REQ-BLD-052), which replaces commitlint, named by no RFC or tool record; the
code reviewer changes nothing (the since-superseded REQ-HRN-042, now
REQ-HRN-045) and may report a requirement `followed`; the test integrity rules
cite REQ-BLD-043, REQ-BLD-045 to 047 and the since-superseded REQ-BLD-044 (now
REQ-BLD-128); Dependabot cites D7141-094 too. v1.8: the Supply chain row
records Dependabot (D7141-075) and the Actions' exception (D7141-093). v1.7:
pull requests wait only on Linux CI and a local `npm run check`; macOS and
Windows run after a merge and nightly (D1062-009 supersedes D7141-095); agents
merge whenever a merge makes sense (D7141-087); pins move by automated pull
requests (D7141-094); the language exceptions (D7141-083). v1.6: languages
and OS parity (D7141-058); the feature-list, bootstrap and cloud-agent rows
follow RFC-0008; the lint rows name Biome (the Biome record's proposals 1 to 3);
lefthook, gitleaks and npm sbom approved (D7141-063); Biome, Vitest and
Playwright approved (D7141-069), so their rows adopt; the review rules allow
the content renderer's elements (D7141-072). v1.5: the research index is built
(backlog row removed); v1.2's source range narrowed to the missions 7141-12
merged. v1.4 (2026-12-08): tampered fixtures adopted in RFC-0002's test plan.
v1.3: agent sandbox dropped; overnight builds no longer wait on it
(D7141-052).

v1.2 (2026-12-08): research sweeps 7141-7 to 7141-10 and their
verification (7141-11), merged and ranked in
[7141-12-critic-gaps.md](../research/7141-12-critic-gaps.md); decisions
D7141-029 to D7141-033.

## Principles

1. **Verification over generation.** Agents write code cheaply; the scarce
   thing is evidence that it is right. Every practice below exists to
   produce or check evidence.
2. **The environment is the product's first user.** Agents succeed when the
   repo tells them what to do, gives fast, legible feedback, and makes the
   wrong thing hard. We invest in the harness before features.
3. **Small, closed loops.** One requirement, one failing test, one change,
   one green check, one commit.
4. **Provenance of the work itself.** viewsesh exists to prove what an agent
   did. We hold our own development to the same standard: every change is
   traceable to a requirement, a test, a session and a reviewer.
5. **Checks over instructions.** A rule an agent can forget becomes a check
   that runs every time: lint rule, structural test, hook or CI job.

## Practice catalog

Status: **adopt** = in place from the v0.1 scaffolding; **plan** =
scheduled, with the RFC or milestone that delivers it; **eval** = the named
tool awaits tool evaluation or the commander's Phase 2 approval of it;
**dropped** = left out, by the decision cited. Every named tool, in any
status, is a candidate until it passes tool evaluation.

### A. Specification: RFC-lite plus testable requirements

| Practice | What we do | Enforced by | Status |
| --- | --- | --- | --- |
| RFC-lite | Every non-trivial feature starts as a numbered RFC in `rfcs/`, copied from [the template](../../rfcs/TEMPLATE.md) | PR template; [RFC-0000](../../rfcs/0000-rfc-process.md) | adopt |
| Requirements with explicit obligations | EARS sentences with IDs ([RFC-0000](../../rfcs/0000-rfc-process.md#requirements)), each with the obligations and its [proof tags](../../rfcs/0000-rfc-process.md#proof-tags) (`[example]` or `[property]`, with `[environment]` beside it where it applies); each unwanted behaviour uses the EARS unwanted form | RFC template; review | adopt |
| Contracts before tests | Before testing an exported function in `packages/core`, the agent writes its contract (pre-conditions, post-conditions, undefined behaviour) as a TSDoc block citing the requirement ID; each test names the clause it checks | code reviewer | adopt |
| Requirement-to-test traceability | Each test name starts with the requirement ID it proves ([RFC-0000](../../rfcs/0000-rfc-process.md#traceability)) | `npm run trace` in CI | plan (scaffold) |
| Decision log | Settled decisions with date, author and source | [`docs/decisions.md`](../decisions.md) | adopt |

### B. Context engineering

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| `AGENTS.md` as the canonical agent guide | At most 150 lines, with the design-principles import and the sections "Process for every task", "Commands" and "Hard rules" (REQ-HRN-001), holding only what an agent would miss by reading the rest of the repository: commands, non-standard rules, hard rules, definition of done. Changes only by PR with a reason. `CLAUDE.md` imports it and adds Claude Code specifics only (REQ-HRN-003); every other vendor file holds a pointer at most | review; guide tests (F-HRN-001); `lint:md` | adopt |
| Nested guides | Each working directory in [RFC-0005](../../rfcs/0005-agent-harness.md#layout) has its own guide pair: `AGENTS.md` (at most 40 lines) and an importing `CLAUDE.md` (REQ-HRN-002) | guide tests (F-HRN-001) | adopt |
| Progressive disclosure | Guides point to `docs/` and RFCs instead of inlining them | review | adopt |
| Checked-in agent tooling | One source in `agents/` for rules and saved prompts, generated per tool; shared TypeScript hooks ([RFC-0005](../../rfcs/0005-agent-harness.md)) | `npm run agents:sync -- --check` in CI | adopt |
| `llms.txt` | The docs site publishes `llms.txt` for agents reading the docs | docs build | plan (docs site) |

### C. Long-running agent harness

Agents lose memory between sessions and machines. The repo carries the state.

| Practice | What we do | Enforced by | Status |
| --- | --- | --- | --- |
| Feature list | `docs/features.json`: each feature with ID, requirement IDs, status and the tests that prove it | the `features-diff` CI job fails a PR that removes a feature or edits its requirement IDs or test paths, unless the PR body lists the change under "Test changes"; `npm run features:check` fails while a `passing` feature has a missing or failing test, or lacks a test of the kind each listed requirement's proof tag names ([RFC-0008](../../rfcs/0008-repository-build-release.md) REQ-BLD-048, 049, 137 to 139, 200, 201) | adopt |
| Progress log | `docs/progress.md`: dated entries of what was done, what is next, what is blocked | definition of done | adopt |
| Execution plans | Work spanning more than one session gets `docs/plans/<issue>-<slug>.md` (steps, progress, decisions, requirement IDs), moved to `docs/plans/completed/` when done. Technical debt lives in GitHub issues under a label | definition of done | adopt |
| Bootstrap script | `scripts/bootstrap.sh` and `scripts/bootstrap.ps1` check that the installed Node is the `.node-version` release, and if not exit non-zero, naming the required release and the official Node.js download page; then they run `npm ci` and `npm run smoke` (REQ-BLD-071, 072). They check the toolchain and leave installing it to whoever sets up the machine (RFC-0008 v1.2, "Unresolved questions") | the `bootstrap` CI job on all three OSes | adopt |
| Session start | Read `git log --oneline -20`, `docs/progress.md` and the active plan; run the bootstrap; fix a red smoke test before anything else; write a short plan (requirement ID, files, the failing test expected) in the PR description or session scratch before the first edit | session-context hook (REQ-HRN-290) | adopt |
| One feature per session | Replaced by scoped parallel missions in dedicated worktrees (see G; removed from root `AGENTS.md` in PR #67) | none | dropped (PR #67) |
| Pipeline responsibility | After a push, the agent watches the PR checks until they pass and fixes failures before it reports done; a Windows or Ubuntu failure after a merge or in the nightly run opens an issue, and macOS runs best effort beside a local macOS check (D1062-009) | definition of done; the failure issue | adopt |
| Unattended runs | An unattended run has a feature ID and its test as the done condition, its own worktree, a turn or spend cap, and ends in a PR under the D7141-016 merge gate. Turn-end `Stop` hooks run no checks (D717a-018), so `lefthook` `pre-push` and CI stay the gate | harness settings; `lefthook` `pre-push`; CI | adopt |

### D. Test strategy: tests are the oracle

| Layer | What it proves | Tooling | Status |
| ------- | ---------------- | --------- | -------- |
| Unit | Functions behave per requirement | Vitest | adopt; Vitest approved (D7141-069) |
| Property-based | Parser and dedup invariants hold for generated inputs (idempotent ingest, order independence, dedup keeps every distinct record); each property test names its requirement | fast-check | eval |
| Fuzz | Parsers return records or parse errors on malformed input (truncated lines, invalid UTF-8, huge lines, deep nesting), and each fuzz case ends inside the CI time box | fast-check generators, time-boxed in CI | eval |
| Lossless round trip | The stored copy reproduces the original source bytes exactly (SHA-256 equal) for every fixture and corpus file | Vitest | adopt |
| Source unchanged | Ingest only reads a source and leaves everything beside it as it was: every file of a synthetic source tree, SQLite `-wal` and `-shm` included, keeps its hash, size and modification time, and the tree keeps exactly the files it had; SQLite opens originals with `immutable` off | Vitest; adapter conformance suite | adopt |
| Adapter conformance | Every harness adapter passes one shared suite whose cases are data: `fixtures/synthetic/<harness>/<case>/` holds the input, the expected normalized records (JSON lines) and the expected manifest; one runner per adapter | Vitest | adopt |
| Exemplar tests | One reviewed exemplar per layer (unit with a requirement ID, property, approved-fixture case, round trip); `AGENTS.md` names them as the patterns to follow | maintainer review | adopt |
| Golden / approval | Normalized output and rendered HTML match reviewed snapshots | Vitest snapshots | eval |
| Assertion strength | Every test asserts; test files report through assertions alone, and `console.log` belongs to exploration tests written while debugging, which stay in `.scratch/` | Biome `noConsole` for tests; Biome `useExpect` as the assertion rule; a weak-assertion report in the PR body (reviewed snapshots exempt) | adopt (Biome `noConsole`, `useExpect`; Biome approved, D7141-069); plan (report) |
| Removal is tested | A changed or removed behaviour has a test that fails if the old path remains; every new guard or fallback branch is reachable and tested | code reviewer; branch coverage on changed lines | adopt (rule); plan (coverage) |
| Mutation testing | Tests catch injected faults: nightly full run and incremental PR runs on `packages/core`; survivors reported per requirement; a survivor in hashing, dedup or parser code blocks merge once a baseline exists ([RFC-0008](../../rfcs/0008-repository-build-release.md) REQ-BLD-099 to 102) | Stryker | eval (tool); plan (gate) |
| Corpus tier (opt-in) | Ingest over one or more real local corpora (`VIEWSESH_CORPUS`, an OS path list: the dotprofile archive and `~/.claude/projects`, D7141-027), asserting invariants. Output is aggregate metrics (files, records, parse errors, dedup ratio, timing) and content-free error locations (file SHA-256, byte offset); runs only on a developer's machine, outside public CI; its figures are internal evidence for the validation report | `npm run test:corpus`; `-- --fast` runs a seeded sample | adopt |
| Fixture realism | The corpus tier counts only key paths and record types, leaving values out, and lists those seen in real data but missing from `fixtures/synthetic/` | corpus tier | plan (v0.1) |
| Differential oracle | A minimal reference reader per format, written separately in Python 3 with the standard library only (`json`, `sqlite3`; D7141-058), reports session IDs, record counts and boundaries and per-record SHA-256; fixture tests and the corpus tier list every divergence | reference readers, run by the TypeScript tests that use them (REQ-BLD-078) | plan (v0.1) |
| Tampered fixtures | Consistency checks report edited, reordered or inconsistent records as observations, leaving conclusions to people, calibrated on the corpus baseline | Vitest; synthetic tampered fixtures | adopt ([RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) test plan) |
| E2E | The desktop app ingests a dropped folder and renders a session | Playwright (Electron) | adopt; Playwright approved (D7141-069) |
| Visual regression | Screenshots match per-OS baselines; screenshots are a product output | Playwright screenshots | adopt; Playwright approved (D7141-069) |
| Accessibility | Core views pass axe with zero violations, in light and dark themes | axe-core | eval |
| Performance budgets | Ingest throughput and scroll performance stay within budget | Vitest bench | plan |
| Validation report | Each tagged release publishes results per requirement, a synthetic reference dataset with known answers, the error rates measured on it, and known limitations | release workflow; `docs/methodology.md` | plan (first tagged release) |

Test integrity rules for agents:

- **Red first.** The `red-first` CI job runs the tests named with the PR's
  requirement IDs at the PR's test commit and requires them to fail by an
  assertion, as opposed to a compile error, then requires them to pass at
  the head. It is a required check and posts a PR comment, so the proof
  survives squash merges (REQ-BLD-043, REQ-BLD-128).
- **Tests are protected.** The `test-integrity` CI job fails a PR that edits
  a test file after its first passing commit, lowers a test file's assertion
  count, or adds `.only`, `.skip` or `todo`, unless the PR body lists the
  change under "Test changes" (REQ-BLD-045 to 047).
- **The oracle changes in the open.** When a test contradicts its RFC, the
  agent leaves the test as it is, writes
  `BLOCKED: <test> contradicts <REQ id>` in the PR description and stops;
  the maintainer decides what changes.
- **Git isolation.** A temporary home protects user configuration. Git
  commands can still find the original checkout. Use the
  [private runner](../../rfcs/0008-repository-build-release.md#protecting-git-state)
  for explicit macOS trials. Run history replays in independent clones.
- Reviewers read test diffs before implementation diffs.
- Structural and behavioural changes go in separate PRs; a PR labelled
  `structural` keeps every assertion and fixture expectation as it was.
- Tests are deterministic: offline, with a frozen clock, seeded randomness
  and synthetic fixtures only.

### E. Fast, deterministic feedback loops

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| One check command | `npm run check` finishes in under 60 s; `npm run check:full` adds `npm test` and E2E ([commands](../../AGENTS.md#commands)) | package scripts | adopt |
| Same checks everywhere | Local hooks, agent hooks and CI call the same scripts, and CI keeps all its logic in those scripts | CI config review | adopt |
| Agent hooks | Corpus guard, format on edit and session context, which also flags stale dependencies (D717a-019); the check-on-stop hook is removed (D717a-018). One TypeScript implementation each, tested like product code (D7141-020). A convenience layer; git hooks and CI are the guarantee ([RFC-0005](../../rfcs/0005-agent-harness.md#hooks)) | `.claude/settings.json`, `.cursor/hooks.json`, `.agents/hooks.json` | adopt |
| Git hooks | pre-commit: corpus guard and secret scan (REQ-BLD-092) on staged files; pre-push: `npm run check` (D717a-018); commit-msg: provenance attestation ([RFC-0007](../../rfcs/0007-agent-attestation.md) REQ-HRN-018) | lefthook | adopt (pre-commit, pre-push; lefthook approved, D7141-063); plan (commit-msg, v0.1) |
| Legible errors | One summary line per stage, full output in a log file. Each failure is one line, `ERROR <file>:<line> <reason>`, then the rule's reason (decision or requirement ID), the fix and the command to reproduce; the runner's bail option stops at the first failure | review; script tests | adopt |
| Quality ratchet | Biome (`biome ci --error-on-warnings`) with `noExcessiveCognitiveComplexity` and `noExcessiveLinesPerFunction` at level error; totals recorded at each release | `npm run check`; metrics (K) | adopt; Biome approved (D7141-069) |
| Doc checks | `npm run lint:md` also fails on a broken relative link and an RFC missing from the index; `npm run trace` also fails on a test citing an unknown requirement ID (REQ-BLD-037) and flags a requirement whose text changed while its tests stayed the same | `npm run check` | adopt (links, index); plan (trace checks) |
| Test-file write guard | In implementation sessions a hook denies edits to tests, fixtures, check scripts, hooks and CI configuration, Bash writes included | a hook RFC (D7141-020); tests on three OSes | plan |

### F. Reproducible environments

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| Pinned toolchain | `.node-version` and `packageManager` in `package.json`; `.python-version` for the test oracles; lockfile committed; `npm ci`. Pins stay exact, and an automated pull request moves each to the newest release the day it meets REQ-SEC-199's 30-day age, or at once for a security release (D7141-070); agents merge it (D7141-094) | CI; Dependabot for npm and Actions; the `pin-bump` job for the other pins (REQ-BLD-133) | adopt |
| Languages | Product, CLI, app and repository code is TypeScript; independent test oracles are Python 3 with the standard library only, under `<workspace>/test/oracles/`; the only other code is the bootstrap twins, JavaScript files a tool requires (on the language check's allow-list) and the one-line packaged launchers (D7141-058, D7141-083) | a check fails on code in another language (REQ-BLD-076) and on a Python import outside the standard library (REQ-BLD-077); CI runs every oracle with `-I` under the `.python-version` release on all three OSes (REQ-BLD-078) | adopt |
| Per-worktree app state | In development and test the app keeps its store and logs under `VIEWSESH_DATA_DIR` (default `<worktree>/.viewsesh-dev/`), separate from the default app-data directory; one JSON-lines log per run; a `--smoke` launch mode for the bootstrap smoke test | `app.setPath('userData', ...)` in dev and test builds; E2E | adopt |
| Cloud agent setup | Claude Code web, Cursor cloud and Copilot cloud agents set Node to the `.node-version` release in their environment setup, then run `scripts/bootstrap.sh`; a devcontainer provides the same | `.devcontainer/`, `.cursor/environment.json` (read only when the cloud environment points at it), `.github/workflows/copilot-setup-steps.yml` | plan |
| OS parity | Every CLI and app script is written, tested and evaluated on macOS, Windows and Linux (D7141-058): the `check` and `test` CI jobs run the tests of every workspace, `tools/` included, and of the fixture generators on all three: on Linux for every PR, and on Windows after each merge and nightly, opening an issue when they fail, with macOS best effort beside a local macOS check; `npm run check` runs locally before each push; tool-evaluation Phase 2 tests run locally on the commander's Mac, Windows machine and an Ubuntu container (D1062-009); a test skips an OS only through the platform-skip helper, which records the OS and a reason; a new dependency's evaluation record names all three platforms | CI matrix (REQ-BLD-242, 080); the `dependency-gate` job (REQ-BLD-081) | adopt |

### G. Parallel agents and risk

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| Worktree per agent | Each agent works only in its own git worktree and branch; the main checkout stays as the maintainer left it | agent guide | adopt |
| File ownership | Each file is edited by at most one parallel task at a time; shared interfaces get one contract text in both tasks | task planning | adopt |
| Risk tiers | Tier 3: hashing, manifest, dedup, parsers, Electron security, leak guards. Tier 2: the rest of the product and the docs site. Tier 1: typos and grouped dependency updates with green CI. Review depth follows the tier | path list in `agents/risk-tiers.json` ([RFC-0015](../../rfcs/0015-agentic-development.md) REQ-PRC-006; RFC-0008 REQ-BLD-070); code reviewer | adopt |
| PR size | Soft thresholds of 1,500 changed lines overall and 800 on tier-3 paths, excluding `package-lock.json`, generated files and synthetic fixtures, with non-failing CI notices and `NON-BLOCKING` review guidance ([RFC-0015](../../rfcs/0015-agentic-development.md) REQ-PRC-007, 008; D40ff-007, D40ff-011); base is `main` (REQ-PRC-004) | `npm run ci:pr-size` and `pr-base` in `pr.yml`; PR template; code reviewer | adopt |
| Agent-ready issues | Issues state the requirement IDs, acceptance criteria and the files in scope | issue template | adopt |

### H. Review

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| Review rules | `AGENTS.md` (root and `packages/core`) lists the invariants, each with its safe path: transcript text renders only as text or as the allow-listed elements the one content renderer builds ([RFC-0001](../../rfcs/0001-architecture.md) REQ-UI-007, 057); hashes are computed over the original source bytes; ingest only reads a source; dedup keeps every record whose bytes differ and every location that held a copy; timestamps keep the original text beside the parsed instant; the product's one network access is the update process fetching its own updates (D7141-061); fixtures are synthetic. PRs touching acquisition, hashing, time, dedup or export are also checked against `docs/methodology.md` | code reviewer, one pass per rule on PRs touching the paths it governs | adopt |
| Code reviewer | Saved prompt `agents/prompts/code-reviewer.md`, generated as a subagent that leaves the working tree, index and refs unchanged (REQ-HRN-041, 045). It starts a fresh session with the diff, the requirement IDs and the review rules, reads test diffs first, reports pass or fail per rule and per requirement, or `followed` for a requirement whose test arrives with the scaffolding, and skips style. Only the independent verdict counts; the author's self-critique stays out of the review. Verdict posted as a PR comment | `npm run agents:sync`; merge gate (D7141-016) | adopt |
| Doc review | Every changed `.md` file is reviewed with [`agents/prompts/doc-reviewer.md`](../../agents/prompts/doc-reviewer.md); verdicts go in the PR body | CI PR-body check (REQ-HRN-016) | adopt |
| Model diversity | A second model family reviews tier-3 changes where available | process | plan |
| Evidence in PRs | The PR body holds what [AGENTS.md step 6](../../AGENTS.md#process-for-every-task) lists; it links the CI run instead of pasting output, and UI screenshots use synthetic fixtures | PR template | adopt |
| Merge | Agents merge every tier whenever a merge makes sense, before and after the repository's first push to GitHub, once the required checks pass (Linux only, D1062-009) and an independent reviewer has posted its verdict (D7141-016, D7141-030, D7141-087). They merge by squash only, with the message that RFC-0007's `npm run attest -- squash-body` builds; a pull request with any agent commit is squashed under the address the commander chose for the merging account (D7141-104), its message carrying the agents' attestations, and one whose commits are all by one person or one allow-listed bot keeps that author. They check `main`'s new commit with `npm run attest -- check-commit` (D7141-103; [RFC-0007, "Squash merges"](../../rfcs/0007-agent-attestation.md#squash-merges)); pull request reviews stay session-driven, with no CI review action (D717a-001) | ruleset: required checks, squash merges only; the `trailers` CI job on each push to `main` (REQ-HRN-102) | adopt |
| CODEOWNERS | Tier-3 paths name the maintainer, for notification. A required approval waits for a second human maintainer: GitHub refuses an approval from the PR's own account | `.github/CODEOWNERS` | adopt (notify); plan (required approval) |
| Practitioner review | The outside practitioner review that [D7141-030](../decisions.md) requires before legal use | release checklist | plan (before legal use) |

### I. Security: the product and the agents that build it

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| Threat model | An RFC models transcripts as hostile input to the product: script injection into the renderer (and from there to the host), size and decompression bombs, path traversal, query injection in search, terminal escapes, invisible or bidirectional Unicode (Trojan Source), which the viewer makes visible. It also models the agents that build viewsesh: transcripts can carry prompt injection, and an agent session holds private data, reaches the network and can push to a public repository. Each threat gets a `REQ-SEC-*` requirement and a failing test before its defence | [RFC-0004](../../rfcs/0004-threat-model.md) | adopt (RFC-0004, Accepted, D7141-161) |
| Corpus handling | Agents read real corpus records under the terms of [D7141-029](../decisions.md); corpus-tier output is aggregate and content-free | corpus guard; corpus-tier output format; review | adopt |
| Credential deny rules | Checked-in agent settings deny reads of SSH keys, cloud credentials and `.env` files (D7141-064, D40ff-001, D717a-003, REQ-SEC-164; [what they deny and miss](credential-deny-rules.md)) | `.claude/settings.json` `permissions.deny`; `.cursor/cli.json`; `.cursorignore`; `.agents/hooks.json` (`credential-guard`) | adopt |
| Agent sandbox | Development agents, unattended and background runs included, run unsandboxed, with open network egress, for now. A sandbox would be considered only as one that serves every harness and environment alike | none | dropped ([D7141-052](../decisions.md)) |
| Electron hardening | Context isolation, sandbox, Node kept out of renderers, strict CSP, local content only, schema-validated IPC | architecture boundaries; tests | adopt |
| Architecture boundaries | Electron, DOM and network modules stay out of `packages/core`; Node built-ins and `innerHTML` assignment stay out of renderer code; only the provenance module imports the hash API. Each rule's message names the allowed path. Full layer order follows RFC-0001 | Biome `noRestrictedImports`, `noRestrictedGlobals` and `noNodejsModules`, and GritQL plugins with must-fail fixtures; a unit test asserts every `BrowserWindow`'s `webPreferences` and the CSP | adopt (the four boundaries, Biome approved, D7141-069; the unit test); plan (layer order) |
| Dependency gate | Prefer the platform's built-ins, then a tested in-repo helper, then a dependency. For each new `package.json` entry, CI checks that the package exists on the registry, has a tool-evaluation record and is older than 30 days (agents invent package names); every version a lockfile adds, transitive ones included, meets the same age (REQ-BLD-233) | the `dependency-gate` job; PR template | adopt |
| Supply chain | Lockfile, Actions pinned by commit SHA, Dependabot, OSV scan, CodeQL, gitleaks, OpenSSF Scorecard | CI | eval; gitleaks approved (D7141-063); Dependabot on (D7141-075, D7141-094); checkout, setup-node and setup-python approved by exception (D7141-093) |
| Corpus guard | Only synthetic transcripts reach a commit: gitignore, and pre-commit and CI checks that reject transcript-shaped files outside `fixtures/synthetic/` (REQ-HRN-017) | git hooks; CI | adopt |

### J. Provenance of the work

| Practice | What we do | Enforced by | Status |
| ---------- | ----------- | ------------- | -------- |
| Agent attestation | Agent commits use the project identity (D7141-022) and carry a standard attestation of harness, model, settings such as effort when known, environment and OS, plus `Agent-Session` (D7141-031, D7141-033). Only people add `Signed-off-by`; agents' commits carry the attestation in its place. A squash commit of a pull request with any agent commit is by the address the commander chose for the merging account (D7141-104), in place of the project identity: its attestations record the agents, and it keeps the sign-offs of the people whose commits it squashed ([RFC-0007, "Squash merges"](../../rfcs/0007-agent-attestation.md#squash-merges), REQ-HRN-102) | trailers written by agents until the `commit-msg` hook exists ([RFC-0007](../../rfcs/0007-agent-attestation.md) REQ-HRN-018); the `trailers` CI job on `main` (REQ-HRN-102) | adopt (trailers); plan (`commit-msg` hook, v0.1) |
| Conventional Commits | Commit messages and pull request titles follow Conventional Commits | the `pr-title` job for titles (RFC-0008 REQ-BLD-052); review for commits | adopt |
| AI contribution policy | `CONTRIBUTING.md` asks outside contributors to disclose the tool and extent of AI help, keep a human responsible, and send AI-assisted PRs only against accepted issues | PR template; review | adopt |
| Dogfooding | Maintainers view the project's own development sessions in viewsesh, privately | practice | plan (v0.1) |
| Build provenance | Release artifacts carry GitHub artifact attestations (SLSA provenance) and an SBOM | release workflow | eval (attestations); SBOM by npm sbom, approved (D7141-063) |
| Generated release notes | Release notes and changelog are generated from commits | release tooling | eval |

### K. Process health

Monthly API planning guidance as of 2026-12-15
([D2882-004 and D2882-005](../decisions.md)):

| Provider | Approximate monthly spend to plan for |
| -------- | ------------------------------------- |
| Anthropic | US$200 |
| OpenAI | US$500 |

Use this table for estimates. Provider settings and available funds govern
actual spending. Revise the figures and date here when plans change.
Keep per-run controls separate. If a provider reports exhausted funds,
stop affected calls, report the work left outstanding and continue
independent work (D2882-012).

| Practice | What we do | Status |
| ---------- | ----------- | -------- |
| Flaky test quarantine | A flaky test is quarantined with an issue within one day, in place of being retried silently | adopt |
| Mistake to rule | The second time agents make the same mistake, one line goes into the nearest `AGENTS.md` or the review rules; the third time it becomes a lint rule, structural test or hook. The PR cites the earlier occurrences. A rule the behavioural tier finds below its adherence target counts as a miss: within 14 days the session commander rewords it and compares the two wordings; at the second miss (the first below-target result after that comparison) it turns the rule into a check ([RFC-0014](../../rfcs/0014-harness-evaluation.md#actions) REQ-HRN-247) | adopt |
| Feedback flywheel | Each session's report (after action review or progress entry) names the friction the agent hit and any harness change it proposes; at each release the maintainer reviews them and removes rules as well as adding them | adopt |
| Rule-to-check map | `docs/engineering/rule-checks.md`, which `npm run agents:sync` generates from the area rules and `agents/hard-rules.json`, maps each hard rule and area invariant to the check that holds it, or marks it unenforced; unenforced rules are the queue for new checks ([RFC-0005](../../rfcs/0005-agent-harness.md) REQ-HRN-050). Each rule held by review or by nothing gets behavioural cases with an adherence target, so its misses reach "Mistake to rule" ([RFC-0014](../../rfcs/0014-harness-evaluation.md#behavioural-cases) REQ-HRN-220, 247) | plan (scaffold) |
| Harness review | Every 4 weeks, at each release and after each change of a model the evaluations use, from the `Harness review due` issue that CI or the release workflow opens ([RFC-0014](../../rfcs/0014-harness-evaluation.md#actions) REQ-HRN-208, 249). The session commander reads the `Harness evaluation status` issue and every open outcome and gate issue; for each overdue action it records why and sets a new due date, or reverts the change behind it; it reads the cost totals and the share of rules each kind of check holds. It then runs Claude Code `/doctor prompt-audit` on the guides, rules and agents, and reviews this catalog against current vendor guidance, read from the [agentic development resources](agentic-resources.md); each vendor-specific row records its doc URL and last-verified date; removals go in `docs/decisions.md`. The session commander closes the issue with the record, and the maintainer reads it | adopt (at each release); plan (the 4-week issue, RFC-0014) |
| Metrics | At each release: PR cycle time, CI failure causes, escaped defects, lint and complexity totals, rework within 14 days, test edits after the red commit, surviving mutants, agent tokens and spend per merged feature, computed by viewsesh over our own sessions, privately. The share of AI-written code is recorded as provenance only, kept separate from targets | plan |

### Backlog

Confirmed by research and scheduled; each starts when its trigger is met.

| Practice | What we do | Trigger |
| ---------- | ----------- | --------- |
| Evaluator agent | Agrees done criteria in the issue before code, then drives the Electron app on synthetic folders and fails work that misses a threshold; records before and after videos for UI fixes | after the E2E layer |
| Agentic property hunts | Once per release an agent writes property tests for one module against its RFC and files candidate bugs for triage | after fast-check passes evaluation |
| Debug protocol | Project skill: reproduce with a failing test, list hypotheses, add temporary structured logs, confirm one cause, fix, remove the logs; real-corpus failures get a synthetic reproduction first | first hard parser bug |
| Spikes | Time-boxed throwaway spikes for RFC choices that are costly to reverse (store format, virtualized renderer, Cursor reader), with measurements attached to the RFC | RFC-0001 to RFC-0003 |
| Semantic review of prose | PRs changing `rfcs/` or `docs/decisions.md` get a comment listing changed requirements and contradictions with decisions | first revision of an accepted RFC |
| Visual plans | The UI RFC carries an HTML wireframe built from synthetic data | first UI RFC |
| Agent Skills | Project skills in the Agent Skills format, generated per harness from `agents/` | RFC-0005 revision |
| Requirements register | Generated register of current requirement text and status | first change to an accepted requirement |
| Maintenance agents | Weekly scheduled agent opens small PRs for stale docs and duplicate helpers | after v0.1 |
| Readiness review | The v0.1 release review scores the repository against Factory's nine agent-readiness pillars ([agent readiness](https://docs.factory.com/agent-readiness/overview)) | v0.1 |
| Harness canaries | Nightly run of every check's must-fail fixture, if a check depends on something outside PRs | when such a check exists |
| Typecheck after edit | `PostToolUse` runs the package typecheck, once its time is measured | after scaffolding |
| Test-tamper signals | Product feature: flag, by deterministic rules alone, session events that alter checks (test edits, removed assertions, added skips, CI or hook edits), labelled derived observations (D7141-033) | v0.2 RFC |
| Overnight builds | An agent takes a feature-sized task unattended and leaves a tested PR | after the scaffolding; the agent sandbox is dropped (D7141-052) |

## Definition of done

The steps in
[AGENTS.md, "Process for every task"](../../AGENTS.md#process-for-every-task).

## Deliberate limits

The [AGENTS.md hard rules](../../AGENTS.md#hard-rules) apply. In addition:

- Generative language models serve the agents that build viewsesh. The
  product's one model is the bundled semantic search model (D7141-108,
  D7141-111), and the product stays deterministic, offline software
  (D7141-024) whose output has to be reproducible.
- Issue assignment and file ownership (G) coordinate parallel work, in
  place of a multi-agent orchestration framework, task-lock files or an
  agent task graph.
- Counts of tests and test files stay out of the evidence of
  verification.
- RFC-lite (D7141-003) and the decision log hold specs and principles, in
  place of a Spec Kit layout.
- Every PR is based on `main`, in place of stacked PRs.
