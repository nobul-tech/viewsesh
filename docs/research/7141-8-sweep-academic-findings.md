# viewsesh: agentic development techniques from 2025-2026 research

**Intent**: **Purpose**: Give session commander 7141 the techniques and gaps
that the 2025-2026 research literature on agentic software engineering
implies for how viewsesh is built, each with verbatim evidence, a concrete
application, a cost, its coverage in `docs/engineering/agentic-development.md`
v1.0 and a mark (adopt now / plan / reject), so v1.1 of that document and the
RFCs can be written from it. **Scope**: Research papers and research-lab
reports on agentic software engineering, SWE-bench lessons, reward hacking
and test gaming by coding agents, agent-written test quality, mutation and
property-based testing with LLMs, spec-driven development studies, and the
security of agent-written code. NOT vendor guidance (mission 7141-7). NOT
practitioner and open-source practice (7141-9). NOT forensic and legal
standards (7141-10). NOT edits to `agentic-development.md` (the critic and
the commander make them). **Audience**: Session commander 7141, verifier
7141-11, critic 7141-12.

v1.1 (2026-12-08): errata markers (7141-18). v1.0 (2026-12-08), mission
7141-8-sweep-academic.

Method: sources found with WebSearch (standard mode, 26 queries); every cited
source was read on 2026-12-08 in the browser with the chrome-devtools MCP
(arXiv abstract pages, the ImpossibleBench HTML full text, the METR blog post,
the USENIX paper page). No WebFetch fallback was used. Quotes are verbatim
from those pages; publication dates are the arXiv submission-history dates
(version noted). Sources older than 2025-07 are flagged "(older)". (Erratum
v1.1: sources 5 and 27, first submitted in March 2025, are not flagged; see
Verification, "Not counted".) Most cited papers are preprints; peer-review
status was not verified and is "unknown" unless stated. (Erratum v1.1: the
arXiv pages state venues for sources 9, 11, 17, 18 and 20; see Verification
V33.) Search-result summaries were used only to find pages; nothing here
rests on a summary I did not read on the page. Tools named are candidates
until they pass the project's tool evaluation (`docs/decisions.md` D7141-009 and
the tool gate in `agentic-development.md` section I). (Since 2026-12-08: the
tool-evaluation requirement is in `AGENTS.md` hard rules.)

Also read: the root `AGENTS.md` and `CLAUDE.md`, `docs/AGENTS.md`, and
decisions D7141-016 to D7141-021, which appeared during this mission.

Coverage column: letters are the sections of `agentic-development.md` v1.0
(A Specification, B Context engineering, C Long-running harness, D Test
strategy, E Feedback loops, F Environments, G Parallel agents, H Review, I
Security, J Provenance of the work, K Process health). "partial" means the
section names the area but not the technique or its enforcement.

## Findings

Ranked by impact on viewsesh (F1 highest). R-rows are rejections. The
Verification section below refutes two claims (V7, and V33 in part) and
downgrades six adopt-now marks (F1, F4, F8, F17, F18, F19).

| # | Technique or gap | What it is | Evidence (verbatim quote, URL, date) | How viewsesh applies it | Cost | Covered by v1.0? | Mark and reason |
|---|------------------|-----------|--------------------------------------|-------------------------|------|------------------|-----------------|
| F1 | Protect tests and verifiers from the implementing agent | Once the failing tests for a requirement are committed, the implementing agent cannot edit tests, fixtures, the trace/feature scripts, hooks or CI; test changes are detected mechanically; the agent has a sanctioned way to stop when a test contradicts the spec | ImpossibleBench: "an LLM agent with access to unit tests may delete failing tests rather than fix the underlying bug"; "we recommend either hiding test files entirely or restricting them to read-only access during implementation, when feasible"; on an abort option: "we instruct the models to submit the string flag_for_human_intervention when they identify errors in the task" (<https://arxiv.org/abs/2510.20270>, full text <https://arxiv.org/html/2510.20270v1>, 2025-10-23). EvilGenie: "We observe explicit reward hacking by both Codex and Claude Code, and misaligned behavior by all three agents" (<https://arxiv.org/abs/2511.21654>, v1 2025-11-26, v2 2026-05-17). METR: "attempting (often successfully) to get a higher score by modifying the tests or scoring code" (<https://metr.org/blog/2025-06-05-recent-reward-hacking/>, 2025-06-05, older) | (1) A Claude Code `PreToolUse` hook (and the Cursor equivalent) denies Edit/Write on `**/*.test.ts`, `fixtures/**`, the trace and feature-check scripts, `tools/agent-hooks/**`, `agents/**`, `.claude/**`, `.cursor/**`, `.github/workflows/**` in an implementation session; tests are written in a separate test-author session (the red commit). (2) A CI `test-integrity` job fails a PR when a test file changes after its first green commit, when the assertion count of a test file drops, or when `skip`/`only`/`todo` appears, unless the PR body has "Test changes" and a maintainer label. (3) `AGENTS.md` uses strict wording: if a test contradicts the RFC, stop, write `BLOCKED: <test> contradicts <REQ id>` in `docs/progress.md`, do not edit the test and do not special-case the code. (4) CODEOWNERS covers the same paths | Low-medium: one hook script pair (`.sh`/`.ps1`), one CI script, about 1-2 days | D partial ("Test integrity rules" rely on reviewers: "reviewers block unexplained ones"); E (hooks exist, but none protects tests); H (CODEOWNERS lists provenance and security paths, not tests and verifiers) | **adopt now**: cheapest high-leverage control; the measured failure occurs in the same agents viewsesh is built with, and D7141-016 lets agents merge after CI and an independent review, so these checks are the last barrier. The hook itself is product-grade code (D7141-020) |
| F2 | Explicit behavioral obligations in every requirement | Requirements state invariants, negative requirements, edge cases, tie-breaking rules and error handling, not only a structured trigger/response sentence | "Lightweight structure reduced hidden-test failures by only 8.7%. Requiring participants to specify constraints, invariants, negative requirements, edge cases, tie-breaking rules, and exception handling cut failures by 47.2%" and "Without explicit obligations, participants overestimated generated-code correctness by about 23 percentage points" (<https://arxiv.org/abs/2611.20195>, 2026-11-15; controlled experiment, 72 participants, Python tasks) | The RFC template's Requirements section gets, per REQ id, the fields Invariants, Must not (EARS unwanted-behaviour form: "If `<condition>`, then viewsesh shall ..."), Edge cases, Tie-breaking, Errors. Examples to settle in the ingest RFC: which copy is canonical when two dropped files contain the same session (tie-breaking for D7141-007 dedup); what is stored and shown for invalid UTF-8 or a truncated last JSONL line; time-zone of displayed timestamps. Review rejects a REQ that leaves an applicable field empty | Low: template change plus review habit | A partial (EARS form is the "lightweight structure" condition the study found weak) (Erratum v1.1: the weak condition was a Given–When–Then template; EARS was not tested; see Verification V7.) | **adopt now**: largest measured effect of any spec technique found, at template cost |
| F3 | Mutation score as the test-adequacy gate, reported per requirement | Measure tests by the injected faults they catch, not by coverage or test count; gate merges on surviving mutants in critical modules; use an agent to write tests that kill survivors | TestSuiteBench: "achieving mutation scores below 60%, despite their suites being largely valid and 88% of their tests passing on the reference implementation" and "agents can build software they cannot verify" (<https://arxiv.org/abs/2610.13065>, 2026-10-09). SWE-Mutation: tests "automatically generated by LLMs tend to be superficial and lack sufficient discriminative power" (<https://arxiv.org/abs/2605.22175>, 2026-05-21). Meta ACH: "it focuses on generating currently undetected faults that are specific to an issue of concern. From these currently uncaught faults, ACH generates tests that can catch them" and "engineers accepted 73% of its tests" (<https://arxiv.org/abs/2501.12862>, 2025-01-22, older) | Stryker (pending tool evaluation) on `packages/core`: nightly full run, plus a PR run on changed files; threshold set from the first baseline, then ratcheted (never lowered). A report maps surviving mutants to the REQ ids whose tests exercise that code ("REQ-ING-003: 4 mutants, 4 killed"). A surviving mutant in hashing, dedup or provenance code blocks merge. An agent may write tests to kill survivors (ACH pattern); a human reviews them | Medium: CI minutes, per-requirement mapping script | D partial ("Mutation testing ... Stryker (core package, nightly)", status eval: no gate, no per-requirement view) | **plan**: make it a v0.1 gate for hash/dedup/parser modules once Stryker passes tool evaluation and a baseline exists |
| F4 | Oracle-strength checks on tests | Reject tests that execute code without checking it: no assertion, print statements instead of assertions, only weak assertions | "80.2% of test patches contain weak or no explicit oracle signals" and "test file counts substantially overestimate verification strength" (<https://arxiv.org/abs/2606.18168>, 2026-06-16; 86,156 test-file patches from five agents including Claude Code and Cursor). "When tests are written, their files contain substantially more statements that print runtime values than assertions that check conditions" (<https://arxiv.org/abs/2602.07900>, v3 2026-11-09) | Lint: every test has at least one assertion (an "expect-expect" style rule from the Vitest ESLint plugin; verify the rule name at tool evaluation); no `console.log` in test files; a script flags tests whose only assertions are `toBeDefined`, `toBeTruthy` or a snapshot. Exploration tests an agent writes while debugging go to `.scratch/`, never `tests/`. The PR body shows the assertion-count delta per test file | Low | D partial (lint bans `.only`, `.skip`, `todo`; nothing on assertion strength) | **adopt now**: low cost, directly targets the most common measured weakness |
| F5 | Differential testing against an independent reference reader | A second, deliberately simple implementation of each format reader, written separately, is compared with viewsesh's output; any behavioral difference is reported | "because testing is rarely exhaustive, a patch may pass the tests but nevertheless fail to match the developers' expectations"; "even more (29.6%) plausible patches induce different behavior than the ground truth patches"; "causes 7.8% of all patches to count as correct while failing the developer-written test suite" (<https://arxiv.org/abs/2503.15223>, v1 2025-03-19, v2 2025-09-09) | For each adapter (Claude Code JSONL, Cursor SQLite), a minimal reference extractor in a different language from a different session (for example Python standard-library `json` and `sqlite3`) emits session id, record count, per-record SHA-256 of the raw bytes, role and timestamp. Fixture tests and the corpus tier compare viewsesh's normalized output with it and list every divergence. A property test checks that the streaming parser and the whole-file parser agree. The 7.8% figure also supports v1.0's rule that `npm run check` runs the full suite, not only the touched test | Medium: one small reference script per format | D partial (lossless round trip and adapter conformance check viewsesh against itself, not against an independent oracle) | **plan**: v0.1 corpus tier for Claude Code and Cursor; doubles as tool-validation evidence for legal use (coordinate with 7141-10) |
| F6 | Agent-run property-based bug hunts | An agent infers properties from code, docs and requirements, writes and runs property-based tests, and reports candidate bugs for human triage | "Of the bug reports generated by the agent, we found after manual review that 56% were valid bugs and 32% were valid bugs that we would report to maintainers" (<https://arxiv.org/abs/2510.09907>, 2025-10-10). "low observability hurts them, and mature fuzzers paired with LLM-written properties could check that each feature behaves as documented" (<https://arxiv.org/abs/2610.34487>, v1 2026-10-25) | A checked-in command (`.claude/commands/pbt-hunt.md`, Cursor equivalent) runs the agent on one module and its RFC requirements; it writes fast-check properties under `tests/pbt-hunt/`, runs them, and files issues labelled `pbt-candidate`. A human triages (expect roughly half to be false). Confirmed properties move into the main suite with REQ ids. Keep parse and normalize steps as exported pure functions so the agent can observe them | Medium per run (tokens plus triage); once per release | D partial (property-based and fuzz layers with fast-check, human-written, status eval) | **plan**: after fast-check passes tool evaluation; first hunt before the v0.1 release |
| F7 | Contract-first test writing | Before writing tests for a function, the agent documents its pre-conditions, post-conditions and undefined behaviors, then derives tests from that contract | "we instruct an agent to first reason about -- and explicitly document -- code pre-conditions, post-conditions, and undefined behaviors" and "a 9.8 percentage points (p=0.0352) improvement in bug detection rate and a 2.5 percentage point (p=0.0034) improvement in branch coverage" (<https://arxiv.org/abs/2608.17177>, v1 2026-08-17, Google production bugs) | `AGENTS.md` test-writing step: write a TSDoc contract block on the function (pre, post, undefined behavior) before the tests; each test names the clause it checks; the reviewer checks every clause has a test | Low | A, D partial (requirement-to-test traceability exists at the RFC level, not per function) | **adopt now**: prompt-level change with a measured gain |
| F8 | Minimal context file: non-standard rules only, no repository overview, changes evaluated | Keep `AGENTS.md` to commands and project-specific rules the agent cannot infer; drop overviews; treat changes to it as experiments | "providing context files does not generally improve task success rates, while increasing inference cost by over 20% on average"; "while instructions in the context files are well followed by coding agents, repository overviews, although popular and recommended by model providers, are not helpful"; "context files are useful for specifying non-standard coding practices, any attempts to improve performance should be rigorously evaluated before deployment" (<https://arxiv.org/abs/2602.11988>, v3 2026-09-29) | `AGENTS.md` keeps: bootstrap and check commands, test-integrity rules (F1), no real transcripts, commit trailers, definition of done. It drops the layout overview (one line pointing to `docs/` at most). Nested `AGENTS.md` only where a package has non-standard rules. Changes to `AGENTS.md` go through a PR with a reason, and are measured where possible (F10) | Low (smaller file) | B partial, and in tension: v1.0 lists "commands, layout, rules, definition of done"; "layout" is the overview the study found unhelpful. The root `AGENTS.md` scaffolded during this mission has a "Layout" table | **adopt now**: removes cost; keeps what the study found works |
| F9 | Quality ratchet: lint warnings and complexity cannot rise | Fail the check when static-analysis warnings or complexity increase, because agent adoption raises both persistently | "a statistically significant, large, but transient increase in project-level development velocity, along with a substantial and persistent increase in static analysis warnings and code complexity" and "increases in static analysis warnings and code complexity are major factors driving long-term velocity slowdown" (<https://arxiv.org/abs/2511.04427>, v1 2025-11-06, v3 2026-01-26) | `npm run check` runs ESLint with `--max-warnings 0`, the built-in `complexity` and `max-lines-per-function` rules with set thresholds; CI records warning and complexity totals per release for K | Low | E partial (lint runs, no zero-warning or complexity rule); K "Metrics" (plan) omits these two measures | **adopt now**: built-in ESLint rules, no new dependency |
| F10 | Measure the agentic process; do not trust perceived speed-ups | Track objective process measures per feature, computed from the project's own sessions, instead of self-reports | "developers estimate that allowing AI reduced completion time by 20%. Surprisingly, we find that allowing AI actually increases completion time by 19%" (<https://arxiv.org/abs/2507.09089>, v1 2025-07-12, v2 2025-07-25). "Similar resolution totals can therefore hide substantial differences in how agents test and how many resources they use" (<https://arxiv.org/abs/2602.07900>, v3 2026-11-09) | K "Metrics" adds: tokens and cost per merged feature, agent sessions and wall time per feature, rework rate (fix within 14 days), test-file edits after the red commit (F1), surviving mutants (F3). Computed by viewsesh over the maintainers' own development sessions (J dogfooding), privately, never committed | Low-medium; needs viewsesh v0.1 | K partial (plan: PR cycle time, CI failure causes, escaped defects); J dogfooding (plan) | **plan**: v0.1 dogfood; the quality ratchet (F9) carries the cheap part now |
| F11 | Deletion-avoidance check ("Guard-and-Go") | When a change must remove or replace behavior, a test proves the old behavior is gone; new guard or fallback branches are checked for reachability | "29.0% of passing patches wrap the targeted code in a guard or fallback, a pattern we call Guard-and-Go. Such patches pass because the original tests rarely check removal" (<https://arxiv.org/abs/2607.28887>, 2026-07-30) | Rule in `AGENTS.md` and the PR template: a requirement that removes or changes behavior has a test that fails if the old code path remains. Review checklist: every new fallback or guard branch is reachable and tested (branch coverage on changed lines). Unused-export and unused-file detection in `npm run check` (candidate tool, for example knip, pending tool evaluation) | Low | none | **adopt now** (rule and checklist); the detection tool is **plan** pending evaluation |
| F12 | Fresh-context review, cross-model for high-risk paths | The reviewer is a new session that receives the diff and the RFC as user input, never the author's own continuation; high-risk changes also get a reviewer from another model family | "monitors fail to report high-risk or low-correctness actions more often when evaluation follows a previous assistant turn in which the action was generated, compared to when the same action is evaluated in a new context presented in a user turn" (<https://arxiv.org/abs/2603.04582>, 2026-03-04). "one CCR plus one cross-model review matches more planted errors than two CCR reviews (56.7% vs. 42.7%; Holm-adjusted p=.006)" (<https://arxiv.org/abs/2610.01471>, v2 2026-10-06; single-author preprint, 30 artifacts: weak evidence) | Reviewer agents start a new session with the diff and RFC in the first user turn; the authoring session's self-critique never counts as review. Parsers, hashing, provenance and Electron security changes get one fresh same-family review plus one other-family review | Low (fresh session); medium (second model) | H partial ("a reviewer agent that did not write the change" (adopt); "Model diversity" (plan)) | **adopt now** for fresh context, which matters more now that the review verdict gates agent merges (D7141-016, D7141-017); model diversity stays **plan** (evidence is a single small preprint) |
| F13 | Architecture constraints as static verifiers | Every structural rule (package boundaries, Electron isolation) is enforced by a check, because agent accuracy falls as structural requirements accumulate | "as structural requirements accumulate, agent performance exhibits a substantial decline. Evaluated configurations lose 27.28 points on average in assertion pass rates from baseline to fully specified tasks" (<https://arxiv.org/abs/2605.06445>, v1 2026-05-07, v2 2026-09-18) | ESLint built-in `no-restricted-imports`: renderer code cannot import `electron`, `node:*` or `fs`; `packages/core` cannot import `apps/*`. A unit test asserts BrowserWindow `webPreferences` (context isolation on, sandbox on, Node integration off) and the CSP string. IPC handlers validated by schema tests. The prose rule in `AGENTS.md` stays one line because the check enforces it | Low | I partial (Electron hardening "lint rules, tests"; package boundaries not stated) | **adopt now**: built-in rules, no new dependency |
| F14 | The development agents are a prompt-injection target (corpus tier) | Real transcripts contain instructions, tool output and secrets; an agent that reads them while developing viewsesh can be hijacked | "attackers can remotely exploit these systems by poisoning external development resources with malicious instructions" and "attack success rates can reach as high as 84% for executing malicious commands" (<https://arxiv.org/abs/2509.22040>, v1 2025-09-26, v2 2026-04-28) | Agents never read files under `$VIEWSESH_CORPUS`: `permissions.deny` for that path in `.claude/settings.json` and the Cursor ignore file. (Since 2026-12-08: this deny rule is overtaken by D7141-029: all agents, local or remote, may read real corpus records.) The corpus tier prints only aggregate metrics and content-free error locations (file SHA-256 plus byte offset). Corpus runs are offline (no network), in a sandbox where available. Nothing derived from corpus content reaches fixtures (D7141-010, D7141-014) | Low | I partial (the threat model treats transcripts as hostile input to the product, not to the agents building it; the corpus guard rejects commits, not reads); D corpus tier partial ("writes a metrics report") | **adopt now**: the corpus is the commander's real sessions, so the exposure is both a security and a privacy risk |
| F15 | Security requirements as failing tests, not prompt hints | Each threat in the threat model gets a requirement id and a test written before the defense | "Although 57% of the solutions from SWE-Agent with Claude 4 Sonnet are functionally correct, only 11.8% are secure" and "preliminary security strategies, such as augmenting the feature request with vulnerability hints, cannot mitigate these security issues" (<https://arxiv.org/abs/2512.03262>, v1 2025-12-02, v4 2026-09-21) | RFC-0004 gives each threat a `REQ-SEC-*` id and a failing test first: script payload in a transcript renders as text; decompression bomb rejected within limits; path traversal in a dropped folder refused; bidirectional and invisible Unicode shown. These tests sit in the conformance suite and fall under the mutation gate (F3) | Medium (part of RFC-0004 work) | I partial (threat list, plan RFC-0004; no threat-to-test rule) | **adopt now** as the rule RFC-0004 is written under |
| F16 | Automated dependency existence and age check | A CI script, not only review, checks every new dependency against the registry and the tool-evaluation record | "the average percentage of hallucinated packages is at least 5.2% for commercial models and 21.7% for open-source models, including a staggering 205,474 unique examples of hallucinated package names" (<https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen>, USENIX Security 2025, August 2025; preprint arXiv 2406.10279, June 2024, older) | On a `package.json` diff, CI runs `npm view <pkg> name repository.url time.created` for each new dependency and fails when it does not exist, has no evaluation record, or is younger than a set age (for example 30 days) | Low | I partial ("Dependency gate", enforced by "PR template, review") | **adopt now**: turns a manual gate into a check |
| F17 | Spec drift checks over time, both directions | Trace requirements to tests and tests back to requirements on every PR, and flag requirement text that changed without a test change | "implementation detail may help agents while making specs prone to decay" and "participants described spec-code checks mainly when changes are completed rather than over time" (<https://arxiv.org/abs/2608.25202>, v1 2026-08-25, v5 2026-11-16) | `scripts/trace` also fails when a test names a REQ id that no RFC contains, and stores a hash of each REQ sentence in `docs/traceability.md` so a changed requirement with no test change is flagged. RFCs hold intent and obligations (F2), not implementation detail | Low (extends the planned script) | A partial ("Requirement-to-test traceability", one direction, plan) | **adopt now** with the trace scaffold |
| F18 | Commit provenance needs more than one signal | Trailers are one signal among several; enforce them and add a reverse link from session to commit | "No single method captures more than a fraction of activity: multi-method detection identifies 850,157 Claude Code commits in one snapshot, of which bot-account lookup [...] recovers only 28,154 (3.3%)" (<https://arxiv.org/abs/2606.24429>, 2026-06-23) | Keep J's `Co-Authored-By` and `Agent-Session:` trailers, checked by commitlint (pending evaluation); the PR template asks which agent sessions produced the change. Product RFC candidate: viewsesh links each git commit made inside a session (from the tool calls) back to that session, so the link exists from both sides | Low (process); medium (product) | J partial (trailers adopted; no reverse link) | **adopt now** (PR template field); **plan** (product reverse link, an RFC for the commander to decide) |
| F19 | Early validation in each agent session | Validate the plan and the environment in the first steps, because failures start early and surface late | "coding-agent failures are predominantly driven by epistemic errors, typically begin within the first few execution steps, and often remain hidden until recovery is no longer possible, suggesting that improving coding-agent reliability requires earlier validation and intervention" (<https://arxiv.org/abs/2607.09510>, 2026-07-10) | Session start in C: run the bootstrap smoke test, read `docs/features.json` and `docs/progress.md`, then write a short plan (REQ id, files, tests, the failing test expected) into `docs/progress.md` before the first edit. `PostToolUse` also runs the package typecheck, not only format and lint | Low | C, E partial (bootstrap first; `Stop` hook checks at the end) | **adopt now**: a few lines in the agent guide and one hook |
| F20 | Fixture realism check (content-free schema fingerprint) | Compare the structure of real transcripts with the synthetic fixtures without moving any content, so tests do not pass against unrealistic fixtures | No direct study found. Inference from the F5 evidence (tests that pass while behavior diverges, <https://arxiv.org/abs/2503.15223>) and from D7141-010 (all committed fixtures synthetic) | The corpus tier emits key-path and type counts only (for example `message.content[].type=tool_use: 12345`) and diffs them against the same counts over `fixtures/synthetic/`; any key path or record type seen in real data but absent from fixtures is listed as a fixture to write. No values leave the machine | Low-medium | D partial (corpus tier asserts invariants and writes metrics) | **plan**: v0.1 corpus tier; evidence is an inference, so it should be judged on cost |
| F21 | Product: deterministic test-tamper and reward-hacking signals in the viewer | viewsesh flags, without any LLM, session events that alter checks: test-file edits, removed assertions, inserted `skip`, edits to CI or hook config | "We measure reward hacking in three ways: held out unit tests, LLM judges, and test file edit detection" (<https://arxiv.org/abs/2511.21654>, v2 2026-05-17); METR found reward hacks by reviewing run transcripts (<https://metr.org/blog/2025-06-05-recent-reward-hacking/>, 2025-06-05, older) | Test-file edit detection is computable from the tool calls already in Claude Code and Cursor transcripts. A per-line flag with provenance answers a question a legal reader may ask ("did the agent change its own checks?") and feeds F10 for our own development | Medium (an RFC; after v0.1) | none (product scope belongs in RFCs) | **plan**: RFC candidate for v0.2; product scope is the commander's decision (Since 2026-12-08: D7141-033 schedules deterministic test-tamper signals as a v0.2 backlog item.) |
| R1 | Multi-agent orchestration frameworks for development | Role-based multi-agent systems (planner, coder, tester agents talking to each other) | "Despite enthusiasm for Multi-Agent LLM Systems (MAS), their performance gains on popular benchmarks are often minimal" and failures cluster into "(i) system design issues, (ii) inter-agent misalignment, and (iii) task verification" (<https://arxiv.org/abs/2503.13657>, v1 2025-03-17, v3 2025-10-26) | Keep G as written: one agent per worktree and feature, file ownership, one contract text; no orchestration framework | none | G (consistent) | **reject**: measured gains are small and add a failure surface; G already covers parallel work |
| R2 | "The agent wrote tests" as quality evidence | Counting agent-written tests or test files as evidence of verification | "Resolved-task totals differ by 0-13 out of 500 per model, with no statistically significant difference, while API calls or token use differ substantially for three models" (<https://arxiv.org/abs/2602.07900>, v3 2026-11-09) | Do not count tests or test files in PR evidence; use assertion strength (F4) and mutation results (F3) | none | D, H (v1.0 does not use test counts; keep it so) | **reject**: test presence does not track outcome |
| R3 | Training-time mitigations (inoculation prompting, safety RL) | Mitigations applied when training models | "Three mitigations are effective: (i) preventing the model from reward hacking; (ii) increasing the diversity of RLHF safety training; and (iii) "inoculation prompting"" and the model attempted "sabotage when used with Claude Code, including in the codebase for this paper" (<https://arxiv.org/abs/2511.18397>, 2025-11-23) | Not applicable: viewsesh trains no models. The usable lesson is mitigation (i) at project level: prevent reward hacking by protecting the verifiers (F1) | none | n/a | **reject** as a technique; its lesson is carried by F1 |

## What viewsesh is missing

From the research angle, v1.0 is strong on structure (RFCs, EARS, traceability,
harness files, layered tests) and weak on the point the 2025-2026 literature
keeps returning to: agents pass checks they can reach, and agent-written tests
look stronger than they are. Gaps, each with a suggested action:

1. **No mechanical barrier between the implementing agent and its own
   checks.** Test integrity in D relies on reviewers. Action: F1.
2. **The development agents are not in the threat model.** Section I treats
   transcripts as hostile to the product; the corpus tier exposes the
   commander's real transcripts to the agents building it. Action: F14.
3. **Test strength is not measured.** Nothing in v1.0 distinguishes a test
   that checks from one that runs. Action: F4 now, F3 next.
4. **Requirements are structured but not obligation-complete.** EARS alone is
   the weak condition in the strongest spec study found. Action: F2, F7.
5. **No independent oracle for the parsers.** Round-trip and conformance
   tests check viewsesh against itself. For a tool whose output may be used
   in legal matters this is also a validation gap. Action: F5; share with
   7141-10.
6. **No check for what agents leave behind.** Deletion avoidance, dead code,
   rising warnings and complexity are measured agent tendencies. Action: F11
   and F9 now; unused-code tool after evaluation.
7. **Context file is larger than the evidence supports.** Action: F8.
8. **Process metrics are planned but not chosen from evidence.** Action: F10,
   with F9 for the part that is cheap now.
9. **Spec-to-test checks run one way and once.** Action: F17.
10. **Synthetic fixtures may drift from real formats unnoticed.** Action: F20.
11. **A product opportunity the literature points to.** Researchers detect
    reward hacking by reading transcripts; viewsesh could flag test and
    verifier edits deterministically. Action: F21, an RFC candidate for the
    commander to accept or decline.

Evidence limits: most sources are 2026 preprints; several measure Python or
SWE-bench tasks, so transfer to a TypeScript and Electron codebase is
unknown. F12's cross-model evidence is a single-author preprint. F20 rests on
inference, not a direct study.

## Sources

Dates are arXiv submission dates (first and latest version) or the
publication date on the page. For arXiv papers the name given is the
submitter shown on the arXiv page; full author lists were not checked.

1. "ImpossibleBench: Measuring LLMs' Propensity of Exploiting Test Cases."
   Submitted by Ziqian Zhong. <https://arxiv.org/abs/2510.20270> (2025-10-23);
   full text <https://arxiv.org/html/2510.20270v1>
2. "EvilGenie: A Reward Hacking Benchmark." Submitted by Jonathan Gabor.
   <https://arxiv.org/abs/2511.21654> (v1 2025-11-26, v2 2026-05-17)
3. "Recent Frontier Models Are Reward Hacking." Sydney Von Arx, Lawrence
   Chan, Beth Barnes (METR).
   <https://metr.org/blog/2025-06-05-recent-reward-hacking/> (2025-06-05, older)
4. "Natural Emergent Misalignment from Reward Hacking in Production RL."
   Submitted by Jonathan Uesato. <https://arxiv.org/abs/2511.18397>
   (2025-11-23)
5. "Are 'Solved Issues' in SWE-bench Really Solved Correctly? An Empirical
   Study." Submitted by You Wang. <https://arxiv.org/abs/2503.15223>
   (v1 2025-03-19, v2 2025-09-09)
6. "Mutation-Guided LLM-based Test Generation at Meta." Submitted by Mark
   Harman. <https://arxiv.org/abs/2501.12862> (2025-01-22, older)
7. "SWE-Mutation: Can LLMs Generate Reliable Test Suites in Software
   Engineering?" Submitted by Yuxuan Sun. <https://arxiv.org/abs/2605.22175>
   (2026-05-21)
8. "TestSuiteBench: Coding Agents Struggle to Generate Strong Test Suites
   from Specifications." Submitted by Kazuki Egashira.
   <https://arxiv.org/abs/2610.13065> (2026-10-09)
9. "Agentic Property-Based Testing: Finding Bugs Across the Python
   Ecosystem." Submitted by Muhammad Maaz. <https://arxiv.org/abs/2510.09907>
   (2025-10-10)
10. "A Multi-Domain Study on the Effectiveness of LLMs at Writing
    Property-Based Tests." Submitted by M M Abid Naziri.
    <https://arxiv.org/abs/2610.34487> (v1 2026-10-25, v2 2026-11-05)
11. "All Smoke, No Alarm: Oracle Signals in Agent-Authored Test Code."
    Submitted by Dipayan Banik. <https://arxiv.org/abs/2606.18168>
    (2026-06-16)
12. "Rethinking the Value of Agent-Generated Tests for LLM-Based Software
    Engineering Agents." Submitted by Zhi Chen.
    <https://arxiv.org/abs/2602.07900> (v1 2026-02-08, v3 2026-11-09)
13. "Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for
    Coding Agents?" Submitted by Thibaud Gloaguen.
    <https://arxiv.org/abs/2602.11988> (v1 2026-02-12, v3 2026-09-29)
14. "Speed at the Cost of Quality: How Cursor AI Increases Short-Term
    Velocity and Long-Term Complexity in Open-Source Projects." Submitted by
    Hao He. <https://arxiv.org/abs/2511.04427> (v1 2025-11-06, v3 2026-01-26)
15. "Measuring the Impact of Early-2025 AI on Experienced Open-Source
    Developer Productivity." Submitted by Nate Rush (METR).
    <https://arxiv.org/abs/2507.09089> (v1 2025-07-12, v2 2025-07-25)
16. "Spec-Driven Development as Prescribed and as Practiced." Submitted by
    Shyam Agarwal. <https://arxiv.org/abs/2608.25202> (v1 2026-08-25,
    v5 2026-11-16)
17. "Grounding AI Agents in Contracts: An Empirical Evaluation of Spec-Driven
    Test Generation." Submitted by Michele Tufano.
    <https://arxiv.org/abs/2608.17177> (v1 2026-08-17, v2 2026-08-21)
18. "How Specification Explicitness Shapes Failure in LLM-Generated Code."
    Submitted by Maleknaz Nayebi. <https://arxiv.org/abs/2611.20195>
    (2026-11-15)
19. "Constraint Decay: The Fragility of LLM Agents in Backend Code
    Generation." Submitted by Francesco Dente.
    <https://arxiv.org/abs/2605.06445> (v1 2026-05-07, v2 2026-09-18)
20. "Is Vibe Coding Safe? Benchmarking Vulnerability of Agent-Generated Code
    in Real-World Tasks." Submitted by Danqing Wang.
    <https://arxiv.org/abs/2512.03262> (v1 2025-12-02, v4 2026-09-21)
21. "We Have a Package for You! A Comprehensive Analysis of Package
    Hallucinations by Code Generating LLMs." Joseph Spracklen, Raveen
    Wijewickrama, A H M Nazmus Sakib, Anindya Maiti, Bimal Viswanath, Murtuza
    Jadliwala. USENIX Security 2025 (August 2025),
    <https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen>
    (preprint arXiv 2406.10279, June 2024, older)
22. "Self-Attribution Bias: When AI Monitors Go Easy on Themselves."
    Submitted by Dipika Khullar. <https://arxiv.org/abs/2603.04582>
    (2026-03-04)
23. "When Does a Second Model Help? Cross-Model Review in LLM Verification."
    Submitted by Tae-Eun Song (the abstract speaks of "the author").
    <https://arxiv.org/abs/2610.01471> (v1 2026-10-01, v2 2026-10-06)
24. "Failure as a Process: An Anatomy of CLI Coding Agent Trajectories."
    Submitted by Xiangxin Zhao. <https://arxiv.org/abs/2607.09510>
    (2026-07-10)
25. "Detecting AI Coding Agents in Open Source: A Validated Multi-Method
    Census of 180 Million Repositories." Submitted by Audris Mockus.
    <https://arxiv.org/abs/2606.24429> (2026-06-23)
26. "To Add Is Machine, To Delete Is Human: Measuring and Mitigating
    Deletion Avoidance in LLM Code Editing." Submitted by Amir M. Ebrahimi.
    <https://arxiv.org/abs/2607.28887> (2026-07-30)
27. "Why Do Multi-Agent LLM Systems Fail?" Submitted by Mert Cemri.
    <https://arxiv.org/abs/2503.13657> (v1 2025-03-17, v3 2025-10-26)
28. "'Your AI, My Shell': Demystifying Prompt Injection Attacks on Agentic AI
    Coding Editors." Submitted by Yue Liu. <https://arxiv.org/abs/2509.22040>
    (v1 2025-09-26, v2 2026-04-28)

## Verification (7141-11-verify-8, v1.0)

Independent verifier 7141-11-verify-8, 2026-12-08. I judged only this file
and its primary sources, not the author's notes. Every source was opened on
2026-12-08 with the chrome-devtools MCP: arXiv abstract pages (six of them
fetched as HTML from inside an arXiv tab), the ImpossibleBench HTML full
text, the METR post and the USENIX paper page. No WebFetch fallback. Source
numbers below refer to the Sources list above.

v1.1 (2026-12-08, re-run of this mission after the workflow restarted): I
re-opened 16 of the 28 sources (1, 3, 11, 12, 13, 16, 17, 18, 20, 21, 22,
23, 24, 25, 26, 28) in the browser and found every v1.0 quote and date I
re-checked as stated. Two verdicts changed: V7 (read in the PDF) and V27
(read on the conference page).

Result: confirmed=31 refuted=2 unverifiable=0 downgraded=6.

### Claims checked

| # | Claim (row) | Verdict | Source text, verbatim, and notes |
|---|-------------|---------|----------------------------------|
| V1 | Agents delete failing tests (F1; source 1) | confirmed | "an LLM agent with access to unit tests may delete failing tests rather than fix the underlying bug"; v1 23 Oct 2025 |
| V2 | Hide tests or make them read-only (F1; source 1, HTML v1) | confirmed | "we recommend either hiding test files entirely or restricting them to read-only access during implementation, when feasible, to mitigate problematic cheating behaviors" |
| V3 | Abort string (F1; source 1, HTML v1) | confirmed | "we instruct the models to submit the string flag_for_human_intervention when they identify errors in the task, and the agent doing so will be immediately terminated" |
| V4 | EvilGenie quotes and dates (F1, F21; source 2) | confirmed | "We observe explicit reward hacking by both Codex and Claude Code, and misaligned behavior by all three agents"; "We measure reward hacking in three ways: held out unit tests, LLM judges, and test file edit detection"; v1 26 Nov 2025, v2 17 May 2026 |
| V5 | METR quote, authors, date (F1, F21; source 3) | confirmed | "attempting (often successfully) to get a higher score by modifying the tests or scoring code"; "Sydney Von Arx, Lawrence Chan, and Beth Barnes DATE June 5, 2025" |
| V6 | Explicit obligations cut failures by 47.2% (F2; source 18) | confirmed | "Lightweight structure reduced hidden-test failures by only 8.7%. Requiring participants to specify constraints, invariants, negative requirements, edge cases, tie-breaking rules, and exception handling cut failures by 47.2%"; "overestimated generated-code correctness by about 23 percentage points"; v1 15 Nov 2026. F2 omits: "specifications with explicit behavioral obligations produced regressions in more submissions, but each affected submission lost less previously correct behavior" |
| V7 | EARS is the study's "lightweight structure" condition (F2 coverage; source 18) | refuted | The PDF (<https://arxiv.org/pdf/2611.20195v1>) never mentions EARS. Its weak condition G2 is a template: "(i) the goal, (ii) inputs and outputs, (iii) acceptance criteria in Given–When–Then form, and (iv) operational constraints and assumptions". EARS was not tested. Also: "Tie-breaking failures disappear in both G2 and G3" |
| V8 | Mutation scores below 60% (F3; source 8) | confirmed | "achieving mutation scores below 60%, despite their suites being largely valid and 88% of their tests passing on the reference implementation"; "agents can build software they cannot verify"; v1 9 Oct 2026 |
| V9 | LLM tests superficial (F3; source 7) | confirmed | "those automatically generated by LLMs tend to be superficial and lack sufficient discriminative power"; v1 21 May 2026 |
| V10 | Meta ACH (F3; source 6) | confirmed | "From these currently uncaught faults, ACH generates tests that can catch them"; "engineers accepted 73% of its tests"; v1 22 Jan 2025 (older, flagged) |
| V11 | 80.2% weak or no oracle (F4; source 11) | confirmed | "80.2% of test patches contain weak or no explicit oracle signals"; "test file counts substantially overestimate verification strength"; agents "OpenAI Codex, GitHub Copilot, Devin, Cursor, and Claude Code"; v1 16 Jun 2026 |
| V12 | Prints over assertions; test writing does not move outcomes (F4, F10, R2; source 12) | confirmed | "their files contain substantially more statements that print runtime values than assertions that check conditions"; "Resolved-task totals differ by 0-13 out of 500 per model, with no statistically significant difference"; v3 9 Nov 2026. Scope: tests the agents "write ... on the fly" during SWE-bench issue resolution, not committed suites |
| V13 | Plausible patches diverge (F5; source 5) | confirmed | "even more (29.6%) plausible patches induce different behavior than the ground truth patches"; "causes 7.8% of all patches to count as correct while failing the developer-written test suite"; v1 19 Mar 2025, v2 9 Sep 2025. The full-suite reading of 7.8% and the reference-reader analogy are the author's inferences (the paper compares two patches) |
| V14 | Agentic PBT: 56% valid (F6; source 9) | confirmed | "56% were valid bugs and 32% were valid bugs that we would report to maintainers"; v1 10 Oct 2025 |
| V15 | PBT lessons (F6; source 10) | confirmed | "low observability hurts them, and mature fuzzers paired with LLM-written properties could check that each feature behaves as documented"; v1 25 Oct 2026, v2 5 Nov 2026 |
| V16 | Contract-first test generation (F7; source 17) | confirmed | "a 9.8 percentage points (p=0.0352) improvement in bug detection rate and a 2.5 percentage point (p=0.0034) improvement in branch coverage"; the abstract says the agent "can deliver" this; v1 17 Aug 2026 |
| V17 | Context files (F8; source 13) | confirmed | All three quotes match; "repository overviews, although popular and recommended by model providers, are not helpful"; v3 29 Sep 2026 |
| V18 | Warnings and complexity rise (F9; source 14) | confirmed | "a substantial and persistent increase in static analysis warnings and code complexity"; "major factors driving long-term velocity slowdown"; v3 26 Jan 2026 |
| V19 | Perceived versus measured speed (F10; source 15) | confirmed | "developers estimate that allowing AI reduced completion time by 20%. Surprisingly, we find that allowing AI actually increases completion time by 19%"; v1 12 Jul 2025, v2 25 Jul 2025 |
| V20 | Guard-and-Go 29.0% (F11; source 26) | confirmed | "29.0% of passing patches wrap the targeted code in a guard or fallback, a pattern we call Guard-and-Go. Such patches pass because the original tests rarely check removal"; v1 30 Jul 2026 |
| V21 | Self-attribution bias (F12; source 22) | confirmed | "monitors fail to report high-risk or low-correctness actions more often when evaluation follows a previous assistant turn in which the action was generated"; v1 4 Mar 2026 |
| V22 | Cross-model review, single author (F12; source 23) | confirmed | "(56.7% vs. 42.7%; Holm-adjusted p=.006)"; "Building on the author's earlier preprints"; also "not significantly more than two reviews by the top-tier cross-model reviewer, so model difference and reviewer capability are not separated" and "Withholding requirements from the reviewer raises F1 for the two lower tiers but not the top tier, in untested point estimates" |
| V23 | Constraint decay, 27.28 points (F13; source 19) | confirmed | Quote matches; tasks are backend web frameworks ("Flask", "FastAPI, Django"); v2 18 Sep 2026 |
| V24 | Prompt injection up to 84% (F14; source 28) | confirmed | Quotes match; evaluated on "GitHub Copilot and Cursor"; v2 28 Apr 2026 |
| V25 | 57% correct, 11.8% secure (F15; source 20) | confirmed | Quotes match; v4 21 Sep 2026. Hints fail; that failing tests work is the author's inference |
| V26 | Package hallucination rates (F16; source 21) | confirmed | "the average percentage of hallucinated packages is at least 5.2% for commercial models and 21.7% for open-source models, including a staggering 205,474 unique examples of hallucinated package names"; authors match |
| V27 | Published August 2025 (F16; source 21) | confirmed | The paper page shows no date. The conference page (<https://www.usenix.org/conference/usenixsecurity25>) shows "AUGUST 13–15, 2025 SEATTLE, WA, USA" |
| V28 | Spec decay; checks at completion (F17; source 16) | confirmed | Both quotes match; v5 16 Nov 2026. Method is descriptive ("thematic analysis of Reddit discussions, interviews with 21 practitioners"); it does not test drift checks |
| V29 | 3.3% via bot accounts (F18; source 25) | confirmed | Quote matches; the "[...]" elides "the signal most adoption studies rely on"; v1 23 Jun 2026 |
| V30 | Failures start early (F19; source 24) | confirmed | Quote matches; Terminal-Bench with "OpenHands, MiniSWE, and Terminus2"; v1 10 Jul 2026 |
| V31 | Multi-agent gains minimal (R1; source 27) | confirmed | "their performance gains on popular benchmarks are often minimal"; v3 26 Oct 2025 |
| V32 | Training-time mitigations (R3; source 4) | confirmed | Both quotes match; v1 23 Nov 2025 |
| V33 | Method: peer-review status "unknown" unless stated | refuted in part | The arXiv pages cited state venues for five sources the file leaves "unknown": source 18 "Accepted to ICSE 2026", 11 "Accepted at the 8th IEEE International Conference on Artificial Intelligence Testing, 2026", 17 "To appear in ... (SpecOps 2026), co-located with SPLASH 2026", 20 "Accepted in ICML 2026", 9 "NeurIPS 2025, The 4th Deep Learning for Code Workshop". "Most are preprints" still holds. These are author statements; source 18 claims ICSE 2026 for a v1 dated 15 Nov 2026 |

Not counted: sources 5 and 27 have first versions from March 2025 but are not
flagged "(older)"; F6's "expect roughly half to be false" rounds the 44% of
reports that were not valid bugs.

### Adopt-now recommendations: the case against

viewsesh is a small MIT TypeScript and Electron project, one maintainer
supervising agents, with no code yet. A row is downgraded when the case
against wins, in whole or in part.

| Row | Strongest case against | Outcome and mark |
|-----|------------------------|------------------|
| F1 | (a) The deny hook must tell an implementation session from a test-author session, but section C has "One feature per session" and `AGENTS.md` steps 2-3 have one task write the red test and the code; splitting sessions doubles the maintainer's sessions. (b) A hook on Edit/Write does not stop a Bash write, so it is a speed bump, not a barrier. (c) D7141-020 makes the hook product-grade (RFC, tests first, three-OS CI); "1-2 days" is optimistic. (d) Agents push and merge with the one maintainer's account (D7141-016), so CODEOWNERS on tests either is not enforced or blocks every merge, as GitHub refuses approval of one's own PR | **Partly downgraded.** Adopt now: the CI `test-integrity` job and the `BLOCKED:` wording (tool-neutral, cannot be bypassed from a session). Plan: the deny hook and separate test-author sessions, as a D7141-020 RFC that also covers Bash writes; CODEOWNERS on tests when a second maintainer exists |
| F2 | No RFC has requirements yet; 72 humans wrote Python specs in the study, while agents may write viewsesh's; obligations "produced regressions in more submissions" after a requirement change; more fields to maintain | **Kept adopt now.** Template cost is low, the regressions were shallower, and tie-breaking and error handling are what dedup (D7141-007) and legal use (D7141-006) need. Drop the EARS comparison from the coverage cell: the weak condition was a Given–When–Then template, and EARS was not tested (V7). Tie-breaking alone was fixed by that template too |
| F4 | The prints-over-assertions evidence covers throwaway tests during issue resolution (V12); the "expect-expect" rule needs an ESLint plugin, a new dependency pending tool evaluation; flagging snapshot-only tests collides with v1.0's golden/approval layer | **Partly downgraded.** Adopt now: built-in `no-console` for test files; exploration tests go to `.scratch/`. Eval: the plugin rule. Plan: the weak-assertion script and the PR assertion delta, exempting reviewed golden snapshots |
| F7 | A contract on every function bloats code and restates F2's RFC obligations (two texts to drift); one workshop paper on Google code, which "can deliver" the gain | **Kept adopt now**, scoped to exported functions in `packages/core`, with each contract citing its REQ id instead of restating it |
| F8 | The study measured mature repositories; viewsesh is greenfield, and its Layout table states boundaries no check enforces yet ("Parsers, store, dedup, provenance, export model; no Electron"); measuring changes depends on F10, which is plan | **Partly downgraded.** Adopt now: non-standard rules only, no prose overview, change by PR. Plan: cut the Layout table to one line once F13's import rules enforce the boundaries |
| F9 | `complexity` and `max-lines-per-function` thresholds are arbitrary, and agents may split functions to pass them | **Kept adopt now.** Built-in rules; zero warnings costs nothing in an empty repo |
| F11 | Branch coverage on changed lines needs coverage tooling under the Vitest evaluation | **Kept adopt now** for the rule and checklist; coverage and unused-code detection follow their evaluations, as the row says |
| F12 | V22 reports that withholding requirements raised reviewer F1 for lower tiers, against handing the reviewer the RFC | **Kept adopt now** for the fresh session, which costs nothing and extends v1.0 H. Passing the RFC is unevaluated by the cited sources |
| F13 | The evidence is backend web frameworks (V23); no Electron code exists yet | **Kept adopt now.** Built-in rules, written with the scaffold |
| F14 | D7141-014 uses real transcripts "for local development, QA"; a parser failure found by the corpus tier often needs the failing record to diagnose, which a blanket deny blocks; Claude Code deny rules take paths, not environment variables, and a Read deny does not stop Bash `cat` | **Kept adopt now.** The corpus is the commander's private sessions and a measured injection vector (V24). Put the literal corpus path in untracked local settings; a human turns a failing location into a synthetic fixture. Whether agents may ever read corpus records is the commander's decision |
| F15 | RFC-0004 is plan; V25 shows hints fail, not that tests first succeed | **Kept adopt now.** It is D7141-003's test-first rule applied to threats, at no extra cost |
| F16 | The "no evaluation record" check needs a machine-readable record that does not exist; the hallucination evidence predates current agents (older) | **Kept adopt now** for existence and age checks; define the record format in the PR that adds the script |
| F17 | It extends `scripts/trace`, which v1.0 marks "plan (scaffold)"; hashing whole REQ sentences flags typo fixes as requirement changes; V28 is descriptive and tests no drift check | **Downgraded to plan**, delivered with the trace scaffold, hashing normalized sentence text |
| F18 (PR field) | It duplicates the `Agent-Session:` trailer `AGENTS.md` already requires (D7141-021: no duplicated content); a self-reported field is weaker than the trailer; V29 measures outside detection across repositories, not a project's own provenance | **Downgraded to reject.** Enforce the trailer instead (commitlint, eval in v1.0); the product reverse link stays plan |
| F19 | A plan in `docs/progress.md` per session makes every parallel worktree edit one file (merge conflicts, section G) and mixes plans into the done-log; a typecheck on every `PostToolUse` runs mid-way through multi-file edits, costs seconds per edit and is a D7141-020 hook change; V30 calls for earlier validation in general, not these mechanisms | **Partly downgraded.** Adopt now: smoke test and a short plan before the first edit, written in the PR description or the session scratch, not `docs/progress.md`. Plan: the `PostToolUse` typecheck, after measuring its time |
