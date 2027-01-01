# RFC-0005 Rollout: Agent harness

- Supplement to: [RFC-0005](../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0005)

## REF-0005-04

**Historical changes other documents needed (v1.6 to v1.18).**

Made with v1.6, in the same pull request: RFC-0008 v1.10 (the `verify`
and `lint:instructions` scripts, the code reviewer's test rules
REQ-BLD-097 and 098), RFC-0014 v1.0 and the RFC index (its range).

Still needed, each with the scaffolding that builds it (mission 7141-70)
or in its own change with the review that file requires:

- `agents/`: the fourteen area rules ("Area rules"), `rfcs.md` among them
  since v1.7, into which the tests and fixtures file-type rules fold;
  `hard-rules.json`; `gate-modes.json` with `test-first` and `mutation` at
  `observe` and their decision triggers ("Gate decisions"); the seven
  profiles of "Context profiles"; the `verify` and `tdd` skills;
  `deny-examples.json`; `instructions-allow.json`.
- `agents/prompts/code-reviewer.md`: rules from the base commit
  (REQ-HRN-053, 266) and RFC-0008 REQ-BLD-097 and 098; the callers'
  step that runs the base prompt and profile when a change edits either
  (REQ-HRN-068, 267); and its step 2's name for section D's rule, "No
  silent fixes to the oracle", which agentic development v1.16 calls "The
  oracle changes in the open".
- `.gitignore`: `.test-first-bypass`; `.gitattributes`: the generated
  paths (REQ-HRN-066).
- `AGENTS.md`: step 4 runs `npm run verify` before each push, and the
  Commands table lists it.
- Every agent-facing file of "Plain and positive instructions", rewritten
  without booster words or negated lines, in the change that adds
  `lint:instructions` to `npm run check` (D7141-125). On 2026-12-09 such
  lines were in the root `AGENTS.md` (its decisions link and three hard
  rules), the root `CLAUDE.md`, `fixtures/AGENTS.md` (its "Never"
  section), the intent statement of `docs/design-principles.md` and both
  saved prompts. `docs/engineering/agentic-development.md` is rewritten
  in the v1.6 pull request.
- `docs/features.json`: features for REQ-HRN-046 to 053 and REQ-HRN-056 to
  069, `failing` until their tests pass, and for 054 and 055, since
  superseded by REQ-HRN-266 and REQ-HRN-255.
- [Agentic development](../agentic-development.md): the
  backlog's "Agent Skills" row moves to the catalog under REQ-HRN-058;
  section E gains rows for the `test-first` hook and `lint:instructions`.

Made with v1.7, in the same pull request: decisions D7141-152 and the
since-superseded D7141-151 (successor D7141-157), principles v1.33 (P14,
P16), `docs/design-principles-history.md`, the regenerated
`.cursor/rules/design-principles.mdc`, and the `design-principles.md` row
of `docs/AGENTS.md`, which says that each new version moves its
predecessor's entry to the history file (REQ-HRN-265).

Still needed for v1.7, each in its own change:

- The root `AGENTS.md` "Read before working" points to `agents/profiles/`
  and `docs/engineering/context-profiles.md` once the commander replaces
  D7141-074's reading ("Moving to profiles"), which D7141-157 did, superseding
  D7141-151; until the profiles are on `main` it stays as it is.
- `agents/prompts/doc-reviewer.md`, "Read first" step 3: read the section
  each link targets and search for other files on the topic, as the
  `doc-reviewer` profile says, in place of every linked file in full.
- [RFC-0008](../../../rfcs/0008-repository-build-release.md), Design: the
  `gates:review` row of "Script contract"; a weekly `gates.yml` workflow
  whose one job runs `npm run gates:review -- --issues` on `main` with
  `contents: read`, `actions: read` and `issues: write`; the mutation
  gate's trigger, evidence and default in "Gate decisions" terms; the
  `check` job checks out with full history (`fetch-depth: 0`), so
  `agents:sync -- --check` can test that each `since` is on `main`
  (REQ-HRN-082, superseding REQ-HRN-262).
- [RFC-0004](../../../rfcs/0004-threat-model.md): T14, which maps
  REQ-BLD-239's one issue-writing job, gains `gates.yml`'s job as a second.
- [RFC-0014](../../../rfcs/0014-harness-evaluation.md): a live probe per
  context profile on all supported harnesses (Claude Code, Cursor and
  Antigravity; D717a-003), in its live tier and schedule; in its
  "Always-loaded text", RFC-0005's figures in place of v1.1's 19,400 and
  19,600; the profile-budget outcome in its actions; `session-context`
  reports open and overdue `Gate decision due` issues (its pull
  request #45: REQ-HRN-243, 244); REQ-HRN-214 cites REQ-HRN-255 replacing
  REQ-HRN-055, and "Model-judged requirements" REQ-HRN-266 replacing
  REQ-HRN-054.
- `docs/features.json`: features for REQ-HRN-250 to 253, since-superseded
  REQ-HRN-254, REQ-HRN-255, REQ-HRN-263 and REQ-HRN-265 to 267, `failing`
  until their tests pass, and for 256 to 262 and 264, since superseded by
  REQ-HRN-291, REQ-HRN-283, RFC-0040 REQ-GOV-060, REQ-GOV-070,
  since-superseded REQ-GOV-071, REQ-GOV-072, REQ-GOV-075 and REQ-GOV-076,
  REQ-HRN-293, REQ-HRN-082 and REQ-HRN-081.
- Mission 7141-70 builds `agents/profiles/`, the generator's profile,
  summary and gate checks, `tools/agent-gates/` and the hooks' new output,
  and a script that prints the total size of a delegate's placeholder
  files against the room `context-profiles.md` gives its profile.

Made alongside v1.9, in the same pull request (mission
40ff-12-rfc5-4-14-agy): [RFC-0004](../../../rfcs/0004-threat-model.md) v1.21
(REQ-SEC-164 and Antigravity fail-open residual risk in T15, T16 and T24),
[credential deny rules](../credential-deny-rules.md) v1.5
and [RFC-0014](../../../rfcs/0014-harness-evaluation.md) v1.3 (Antigravity
evaluation tiers, REQ-HRN-209 and always-loaded over-budget actions). Already
on `main` (`729857b`, pull request #57): decisions D40ff-009 to 011,
principles v1.36, `agents/prompts/compliance-verifier.md` and
`agents/prompts/rfc-writer.md`. In parallel missions:
40ff-11-rfc7-8-merge updates RFC-0007, RFC-0008 and root `AGENTS.md`;
40ff-13-rfc15-process creates Proposed RFC-0015.

Still needed for v1.9, in Phase 3 implementation:

- `tools/agent-sync/`: generate `.agents/rules/design-principles.md`,
  `.agents/rules/<area>.md`, `.agents/skills/<name>/`,
  `.agents/agents/{doc-reviewer,code-reviewer,compliance-verifier}.md`,
  `.claude/agents/compliance-verifier.md`,
  `.cursor/agents/compliance-verifier.md` and `.agents/hooks.json`, and
  enforce source-rule frontmatter validation, the 24,000-character
  always-loaded check and the 24,000-byte Antigravity rule cap
  (REQ-HRN-268 to 270, REQ-HRN-188 superseding REQ-HRN-271, REQ-HRN-276,
  280, REQ-HRN-189 superseding REQ-HRN-281, REQ-HRN-286 superseding
  REQ-HRN-272, REQ-HRN-289 superseding REQ-HRN-275, and REQ-HRN-284
  superseding REQ-HRN-277).
- `tools/agent-hooks/`: add `--via agy` normalization, `credential-guard`
  and top-level fail-closed JSON deny wrapper, `SessionStart`
  `rootConversationId` subagent dispatch, `PostToolUse` `overwriteResult`
  and `Stop` `fullyIdle` gating (REQ-HRN-287 superseding REQ-HRN-273,
  REQ-HRN-274, REQ-HRN-279).
- `tools/md-lint/`: add the PR-body `compliance-verifier.md` `VERDICT: pass`
  check for governance and harness paths (REQ-HRN-278).
- `.gitattributes`: mark `.agents/rules/**`, `.agents/agents/**`,
  `.agents/skills/**` and `.agents/hooks.json` as `linguist-generated=true`
  (REQ-HRN-066).
- `docs/features.json`: features for REQ-HRN-268 to 270, REQ-HRN-274,
  REQ-HRN-276 and REQ-HRN-278 to 280, `failing` until their tests pass, and
  for 271, 272, 273, 275, 277 and 281, since superseded by REQ-HRN-188,
  REQ-HRN-286, REQ-HRN-287, REQ-HRN-289, REQ-HRN-284 and REQ-HRN-189.

Made alongside v1.10 (mission 717a-2-decisions-allow-rules, in the same pull
request): `docs/decisions.md` v1.45 (D717a-001 to 007),
`docs/design-principles.md` v1.37 (with `docs/design-principles-history.md`
and regenerated `.cursor/rules/design-principles.mdc` and
`.agents/rules/design-principles.md`),
[RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.20 (REQ-BLD-116
superseding REQ-BLD-073, and D717a-002 superseding D7141-102),
[RFC-0010](../../../rfcs/0010-updates.md) v1.8,
[RFC-0004](../../../rfcs/0004-threat-model.md) v1.22,
[RFC-0014](../../../rfcs/0014-harness-evaluation.md) v1.4,
[credential deny rules](../credential-deny-rules.md) v1.6,
`.claude/settings.json`, `.cursor/cli.json`, the check for REQ-BLD-116 and
the since-superseded REQ-HRN-282, now REQ-HRN-080
(`tools/repo-check/src/harness-permissions.ts` and its test), and
`docs/features.json` (`F-HRN-014` `passing`, `F-HRN-015` `failing` for
REQ-HRN-283 and 284).

Still needed for v1.10, in implementation:

- `tools/agent-sync/`: enforce REQ-HRN-283 (cross-harness reviewer profile
  body check) and REQ-HRN-284 (required saved prompts check), moving
  `F-HRN-015` to `passing` once its tests pass.

Made alongside v1.14 (mission 717a-39-remove-stop-hook-and-stale-deps-check,
in the same pull request): `docs/decisions.md` v1.48 (`D717a-018`,
`D717a-019`), `docs/design-principles.md` v1.40
(`docs/design-principles-history.md`), `AGENTS.md`, `CLAUDE.md`,
`agents/rules/harness.md`,
[credential deny rules](../credential-deny-rules.md) v1.7,
removal of `tools/agent-hooks/src/check-on-stop.ts`,
`tools/agent-hooks/test/check-on-stop.test.ts` and `Stop` hook wiring across
`.claude/settings.json`, `.cursor/hooks.json` and generated
`.agents/hooks.json` (`tools/agent-sync/src/sync.ts`),
`tools/agent-hooks/src/agy-hook.ts`,
`tools/repo-check/src/harness-hooks.ts` (`REQ-HRN-285` to `287`),
`tools/agent-hooks/src/session-context.ts` (the since-superseded
`REQ-HRN-288`, now `REQ-HRN-292`),
`docs/features.json` and `docs/progress.md`.

Made alongside v1.15 (mission 65ce-4-budgets-and-decisions, in the same
pull request; superseded D65ce-011):

- `docs/decisions.md` records superseded D65ce-011, and
  `docs/design-principles.md`
  cites it, as the since-superseded D7141-050 required (D2ffd-002 replaced
  that rule).
- [RFC-0014](../../../rfcs/0014-harness-evaluation.md): REQ-HRN-152 supersedes
  REQ-HRN-204, raising its always-loaded budget from 24,000 to 36,000
  characters to match REQ-HRN-289.
- `agents/profiles/session-commander.md`, `rfc-writer.md` and
  `code-agent.md`: `budget` 270,000, 600,000 and 360,000, and any budget
  their bodies state (such as `rfc-writer.md`'s 400,000); regenerated
  `docs/engineering/context-profiles.md` and
  `docs/engineering/rfc-summary.md`.
- `tools/agent-sync/`: the always-loaded check at 36,000 characters
  (REQ-HRN-289), keeping the 24,000-byte Antigravity rule cap
  (REQ-HRN-276).
- `tools/agent-hooks/src/session-context.ts`: the 15,000-character cap with
  its truncation marker (REQ-HRN-290 to 292).
- `tools/harness-eval/src/eval.ts`: the deterministic tier's always-loaded
  budget at 36,000 characters, tagged RFC-0014 REQ-HRN-152 replacing
  REQ-HRN-204.
- `agents/rules/harness.md` (`HRN-5`) and `agents/prompts/rfc-writer.md`:
  the 36,000-character budget replacing 24,000, and REQ-HRN-289 replacing
  REQ-HRN-275.
- `agents/prompts/compliance-verifier.md`: the 36,000-character budget
  replacing 24,000, and REQ-HRN-289 replacing REQ-HRN-275.
- `tools/repo-check/src/harness-hooks.ts`: `session-context` bindings
  tagged REQ-HRN-290 replacing REQ-HRN-010.
- `docs/engineering/agentic-development.md`: REQ-HRN-290 replacing
  REQ-HRN-010.
- `docs/traceability.md`: regenerated for REQ-HRN-289 to 292 and RFC-0014
  REQ-HRN-152.
- `docs/features.json`: features for REQ-HRN-289 to 292, `failing` until
  their tests pass.

Made alongside v1.16 (mission 65ce-4-budgets-and-decisions, in the same
pull request; superseded D65ce-013):

- `docs/decisions.md` records superseded D65ce-013, and
  `docs/design-principles.md`
  P16 cites it, as the since-superseded D7141-050 required (D2ffd-002
  replaced that rule), its v1.42 entry moved to
  `docs/design-principles-history.md`.
- `agents/profiles/mission-commander.md`, `doc-reviewer.md`,
  `researcher.md` and `code-reviewer.md`: `budget` 450,000, 300,000,
  225,000 and 180,000; regenerated `docs/engineering/context-profiles.md`,
  `docs/engineering/rfc-summary.md` and the generated `doc-reviewer` and
  `code-reviewer` subagents.
- `tools/agent-hooks/src/session-context.ts` and its tests: the failing
  features print before the latest progress entry (REQ-HRN-290).
- `docs/progress.md`: the follow-up's entry.

Made alongside or after v1.17 (mission 65ce-12-1-rfc-0016 and the
missions of RFC-0016, "Changes other documents need"):

- `tools/repo-check/src/harness-permissions.ts` and its test: accept the
  GitHub MCP pull-request tool denies of RFC-0016 REQ-DLV-022 and keep
  failing every other `mcp__github__` deny (REQ-HRN-080), in the same pull
  request that adds those denies to `agents/` and the generated settings
  (mission 65ce-12-5).
- Every other file citing the superseded REQ-HRN-282 as current
  (`docs/features.json`, `docs/engineering/credential-deny-rules.md`,
  RFC-0014, `tools/repo-check`): REQ-HRN-080 in its place (mission
  65ce-12-5, v0.0, with its settings change); `agents/rules/harness.md`
  (`HRN-4`) and RFC-0004 v1.25 (T13, T14, T16 and T24) already do so.
- `tools/agent-hooks/`: the `pr-preflight` hook and its wiring in
  `.claude/settings.json`, `.cursor/hooks.json` and, after its probe,
  `.agents/hooks.json`; the Hooks table names its file (mission
  65ce-12-5).
- `agents/skills/pr-ship/SKILL.md`: rewritten around
  `npm run pr:preflight` (D65ce-023, mission 65ce-12-6).
- `agents/gate-modes.json`, `tools/agent-gates/`, `tools/agent-sync/` and
  their tests (issue #254, since mission 65ce-17's pull requests merged
  first): `decide-by` for every observe gate, the
  date trigger in `gates:review`, the `decide-by` check in `agents:sync`,
  and the gates tests renamed to REQ-HRN-082, replacing REQ-HRN-262, and
  REQ-HRN-081, replacing REQ-HRN-264.
- `docs/engineering/context-profiles.md`, `docs/engineering/rfc-summary.md`
  and `docs/traceability.md`: regenerated.

Made alongside v1.18 (mission 65ce-30-reviewer-rules, in the same pull
request; D65ce-042): `agents/prompts/code-reviewer.md` v1.2
(REQ-HRN-070 to 072), `agents/prompts/compliance-verifier.md` v1.4
(REQ-HRN-073, and the `[environment]` tag relayed from mission 65ce-29),
their generated subagents in `.claude/agents/`, `.cursor/agents/` and
`.agents/agents/`, the regenerated `docs/engineering/rfc-summary.md`,
`docs/engineering/context-profiles.md` and `docs/traceability.md`, and
`docs/features.json` F-HRN-070 (`failing`, REQ-HRN-070 to 074; Session
Commander ruling under D65ce-073, review after). `docs/decisions.md`
records D65ce-042 and `docs/design-principles.md` P8 and P15 cite it
(pull request #199). `agents/profiles/code-reviewer.md` is unchanged:
the rules need no new reading.

Still needed for v1.18, each tracked in the issue queue (D65ce-045) with
the owner the Session Commander assigns there:

- [RFC-0014](../../../rfcs/0014-harness-evaluation.md): the behavioural cases
  of the Test plan rows for REQ-HRN-070 to 073 (v0.0, issue #237), which move
  F-HRN-070's first four requirements to proved.
- `tools/`: the REQ-HRN-074 coverage check (v0.1, issue #238), with its
  row in [RFC-0008](../../../rfcs/0008-repository-build-release.md)'s script
  contract, since it joins `npm run check`.

## REF-0005-06

**Document-change records and rollout checklist (v1.25 and S3).**

The [RFC directory guide](../../../rfcs/AGENTS.md) reaches the full process
through [RFC-0000](../../../rfcs/0000-rfc-process.md). Consolidating the
amendments there resolves the gap noted in research 7141-71, section 3
([RFC-0005 S3](../../../rfcs/0005-agent-harness.md#sources)).

Still needed for v1.25 (tracked across Phases 7 to 11):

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
  [RFC-0017](../../../rfcs/0017-harness-engineering.md).

Made with v1.36:

- `#528`: closed through `#554` (squash `f26c18f4`);
  `docs/plans/completed/528-soft-budgets.md` records the order (failing
  tests, generators, then citations) and the sweep that cleared the
  citations of superseded `REQ-HRN-254`.
