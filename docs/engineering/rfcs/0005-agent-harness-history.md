# RFC-0005 History: Agent harness

- Supplement to: [RFC-0005](../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0005)

Archived `Versions:` entries (`v1.0` to `v1.36`) from
[RFC-0005](../../../rfcs/0005-agent-harness.md) (`D8326-004`). At most the
latest three version entries stay in RFC-0005 (`REQ-GOV-016`).

## Versions

- v1.36 (2026-12-31, mission Mb6ba-001-rfc-writer-soft-budgets, `#528`,
  `D2f16-048`) supersedes `REQ-HRN-254` with `REQ-HRN-294` (soft profile
  budgets under the context-window bound of `REF-0005-12`) and `REQ-HRN-295`
  (the `## Overflows` record); adds `REQ-HRN-296` (soft research summary
  cap) and `TC-0005-58` to `60`; updates "Context profiles", Alternatives and
  RFC-0040 successor citations `REQ-GOV-077` to `079`; and keeps
  `REQ-HRN-173` and `289` to `292` through citation-only cleanups of
  superseded `REQ-HRN-254` and `D65ce-011` (`D1062-001`).
- v1.35 (2026-12-30, missions M4589-001-docs-and-rfcs,
  Ma642-002-rfc0005-delta, Ma642-013-r3-rfc0005-delta,
  M3159-003-r4-rfc0005-delta and M3159-012-r5-rfc0005-delta, `#426`) adds
  `REQ-HRN-183` (file-write permission for every subagent
  `npm run agents:sync` generates, per-role write boundaries in each role
  prompt, calling-session commit ownership and a sync invariant,
  narrowing `REQ-HRN-005`, `041`, `045`, `179`, `271` and `281` under `P19`,
  `D8efc-002`, `D8efc-004`), `REQ-HRN-184` (exempting
  `docs/engineering/reviews/**` from `lint:dupes`, extending `REQ-HRN-014`)
  and `REQ-HRN-185` (exempting persisted review records from the
  `## Doc review` listing, extending `REQ-HRN-016`, `D1062-001`), refined in
  place during review (`D2f16-017`); adds Design "Review-record writes", one
  Motivation sentence, the write-scope check, a per-harness rollback
  (`D2f16-023`) and `T16` residual risk in Security and privacy, and six
  Alternatives entries; reconciles earlier read-only statements; moves
  Motivation background, the Antigravity allowlist history, two
  "Always-loaded text" history clauses, "RFC summary" detail and eleven
  Alternatives entries weighed before `v1.35` to
  `REF-0005-02` and `REF-0005-07` to `09` to restore `code-agent` `harness`
  room (`D8326-004`); updates `TC-0005-04`,
  `41`, `51` and `52` and adds `TC-0005-55` to `57` (`REQ-GOV-029`); leaves
  all frozen Accepted rows intact (`D7141-041`); and archives `v1.32` and
  `v1.33` in `0005-agent-harness-history.md`.
- v1.34 (2026-12-30, `#425`; no requirement changed, `D7141-041`): separates
  the four-tool GitHub MCP policy allow-list (`RFC-0041` `REQ-ISS-015(1)`)
  from live five-harness issue denies (`RFC-0042` `REQ-HOK-606`) and notes
  offline `iss-*.json` trials, registers `issue-preflight`, `opencode.jsonc`,
  `.codex/agents/*.toml`, `issue-writer` (`REQ-ISS-016`) and `code-agent`
  `harness` headroom risk, leaves every frozen `REQ-HRN-*` row intact, and
  archives `v1.31` in `0005-agent-harness-history.md`.
- v1.33 (2026-12-29, mission M914e-002-rfcs-0004-and-0005, `#424`;
  non-behavioral retained-ID cleanup per `D1062-001`): updates active
  citations across Motivation, Requirements (`REQ-HRN-080` lineage wording,
  `REQ-HRN-172` slot-`170` note without changing normative behavior, and
  Proposed/active per-hook RFC labels excluding Rejected `0032`), Layout
  (`tools/governance/` outputs), Harness permissions, Area rules (`RFC-1`
  `D1062-001` exception, `RFC-4` -> `REQ-GOV-071`, `rfcs.md`
  `active-decisions.md` read-first and `REQ-BLD-029` active subset), Plain
  and positive instructions, Context profiles (`active-decisions.md` per
  `REQ-GOV-093`), RFC summary (`RFC-0040` `REQ-GOV-060`, `070` to `072`,
  `075`, `076`, `..` range syntax, Proposed `RFC-0036` label and `F-GOV-003`),
  Always-loaded text, Review rules (live `REQ-HRN-180` `<mergeBase>`
  bot-exemption narrowing), Hooks, Test-first hook and Alternatives; replaces
  legacy `RFI` citations with permanent decision IDs (`D7141-125`, `139`,
  `141`, `152`, `D65ce-011`, `029`), aligns backfilled superseded decision
  links (`D7141-089`/`102` -> `D717a-002`, `D7141-151` -> `D7141-157`,
  `D7141-050` -> `D2ffd-002`, `D2432-002` -> `D2ffd-001`), resolves undefined
  `REQ-HRN-170` references as the unallocated `#201` slot `170` folded into
  `REQ-HRN-172`, and archives `v1.30` in `0005-agent-harness-history.md`.
- v1.32 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) marks
  `REQ-HRN-258` to `260` superseded by Accepted `RFC-0040` (`REQ-GOV-060`,
  `070` to `072`, `075`, `076`, `D2ffd-004`, `D1062-002`; recording the bounded
  interim `F-HRN-258`/`RFC-4` residual risk until `#424` Milestones 2–4),
  aligns "Always-loaded text" with `P20` (`D2ffd-002`, `REQ-GOV-050`), notes
  `P19` overlap on `REQ-HRN-080`/`172` with Accepted `RFC-0041`/`0042`
  (`D2ffd-006`, `D1062-003`, `D1062-004`), updates `RFC-0040` status references
  in Design (leaving `REQ-HRN-180` active until `#424` implements
  `REQ-GOV-063`), and archives `v1.29` in `0005-agent-harness-history.md`.
- v1.31 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) supersedes
  `REQ-HRN-028` with `REQ-HRN-182` retiring the mandatory two-file
  `decisions.md`/`design-principles.md` edit parity reminder per `D2ffd-002`
  while keeping `docs/design-principles.md` within `REQ-HRN-276`'s 24,000-byte
  cap, and records `D2ffd-004`/`D2ffd-005`'s overriding-decision transitions
  keeping `REQ-HRN-258` to `260` and `REQ-HRN-180`'s `"non-bot"` wording intact
  pending Proposed `RFC-0040` acceptance (moving 5-column `rfc-summary.md` and
  `rfc-index.json` compilation to `tools/governance/` and narrowing bot
  exemption on governance or `.github/bot-authors.json` edits). Archives `v1.28`
  in `0005-agent-harness-history.md`.
- v1.30 (2026-12-22, mission M8326-037-rfc-reviewer-adversarial-redesign) adds
  `REQ-HRN-179` to `181` (`D8326-016`) for the canonical subagent-orchestrating
  `rfc-reviewer` skill, profile, prompt and four-harness native subagent sync
  (including `invoke_subagent` orchestration tool), CI-checked `## RFC review`
  gate wiring in `tools/ci/src/pr-body.ts` and
  `tools/md-lint/src/pr-review-check.ts`, and base-commit self-review rules.
  Archives `v1.27` in `0005-agent-harness-history.md`.
- v1.29 (2026-12-22, mission M8326-019-lean-rfc-heavyweights) refactors
  RFC-0005 to a lean RFC under `D8326-004`, `D8326-010`, `D8326-014` and
  `RFC-0000` v1.4 (`REQ-GOV-016` to `020`) with zero normative changes (all
  124 `REQ-HRN-*` rows stay byte-for-byte unchanged): extracts `## Test plan`
  to
  [0005-agent-harness-test-plan.md](0005-agent-harness-test-plan.md)
  (`TC-0005-01`), moves the `v1.25` rollout checklist to
  [0005-agent-harness-rollout.md](0005-agent-harness-rollout.md)
  (`REF-0005-06`), archives `v1.26` in
  [0005-agent-harness-history.md](0005-agent-harness-history.md),
  updates `## Supplements` and restores the inline `RFC-0010` link.
- v1.28 (2026-12-22, mission M8326-017-rfc0000-governance-and-rules) supersedes
  `REQ-HRN-261` with `REQ-HRN-293` to expand `agents/rules/rfcs.md` `paths:` to
  `["rfcs/**", "docs/engineering/rfcs/**"]` (`D8326-014`), updates `RFC-5` for
  the latest-three-versions rollover (`REQ-GOV-016`, `D8326-004`), adds `RFC-9`
  for companion supplements (`REQ-GOV-017` to `019`, `REQ-RDR-013`, `D8326-010`,
  `D8326-014`), lists RFC-0005's four supplements under `## Supplements` and
  archives `v1.25` in `0005-agent-harness-history.md` to stay within the
  three-version cap.
- v1.27 (2026-12-21, mission M8326-004-shared-harness / Mae92-019-d8326-004-0005):
  adopts `D8326-004` typed supplemental documents, splitting the retired
  supplement and archived `v1.0` to `v1.24` version entries into
  [0005-agent-harness-diagrams.md](0005-agent-harness-diagrams.md),
  [0005-agent-harness-reference.md](0005-agent-harness-reference.md),
  [0005-agent-harness-rollout.md](0005-agent-harness-rollout.md)
  and
  [0005-agent-harness-history.md](0005-agent-harness-history.md)
  under permanent `FIG-0005-*` and `REF-0005-*` headings. Accepted
  `REQ-HRN-*` rows stay unchanged (`D7141-041`).
- v1.26 (2026-12-21, mission M8326-004-shared-harness / Mae92-010-extract-0005):
  moves the preserved `2432` ASCII diagrams (`fig-0005-01`, `fig-0005-02`),
  historical size-measurement snapshots, historical `v1.6` to `v1.18`
  document-change records and resolved historical questions into
  `docs/engineering/rfcs/0005-agent-harness-supplement.md`
  (`D8326-003`). Every normative `REQ-HRN-*` requirement row and Design rule
  stays intact (`D7141-041`).
- v1.25 (2026-12-21, mission M8326-004-shared-harness / Mae92-003-rfc0005):
  consolidates RFC-0005 as the owner of shared harness capabilities across
  Claude Code, Cursor agent CLI 2.x, Antigravity and Codex (D2882-001,
  D65ce-035, Df9cf-039), linking evaluation to
  [RFC-0014](../../../rfcs/0014-harness-evaluation.md), shared lifecycles,
  templates and qualification to
  [RFC-0017](../../../rfcs/0017-harness-engineering.md), native harness
  mechanics to [RFC-0023](../../../rfcs/0023-harness-codex.md) and planned
  Phase 9 RFCs (0018 to 0020), and per-hook contracts to planned Phase 8 RFCs
  (0024 to 0035, Df9cf-040). Reconciles `#201` shared proposals (`REQ-HRN-170`,
  `171`), `#275` item 7 (`REQ-HRN-080` vs `170`), and Codex credential
  protections (`D2882-026`, `D2882-032`): keeps active Accepted `REQ-HRN-080`
  intact pending implementation, defines `REQ-HRN-171` (multi-reader
  credential-deny form parity and declared gap reporting, v0.1) and
  `REQ-HRN-172` (v0.1, folding `REQ-HRN-170` into `REQ-HRN-172` to retire
  `.cursor/cli.json` under `D65ce-035` while keeping `REQ-DLV-022` pull-request
  tool denies and Codex credential protections), and incorporates the `65ce-13`
  Cursor agent CLI 2.x profile updates. Allocates `REQ-HRN-173` to `178` for
  selection-before-measurement reading and truncation recovery (`D2432-003`),
  the `hook-writer` role exception (`Df9cf-038`, `Df9cf-062`), area-rules
  migration to `area-context` and verified retirement (`D2432-005`, `D2432-008`,
  `Df9cf-041`, `Df9cf-059`), restoration and receipt verification of
  `tools/AGENTS.md` and `tools/CLAUDE.md` (`D2432-010`, `#356`), the transition
  contract for the eight hook changes to Phase 8 `0024` to `0035` (`Df9cf-039`,
  `Df9cf-042`, `D2432-004`, `006`, `007`), and `followed` verdicts for Proposed
  requirements proved by a sibling mission (`D2882-008`). Preserves the `2432`
  handoff ASCII diagrams for reading recovery and hook-writer relationships,
  and updates Design, Alternatives, Test plan, Unresolved questions and
  Sources. Earlier Accepted requirement rows stay unchanged (`D7141-041`).
- v1.24 (2026-12-19, mission 6105-5-author-guidance) updates RFC writing
  guidance for the process consolidation (#195, reported by 65ce-29-A)
  and full and partial supersession (#357). It corrects the example of
  an unversioned RFC. Accepted requirement rows stay unchanged.
- v1.23 (2026-12-19, mission 560b-1-phase-one-baseline) temporarily raises
  the `session-commander` profile budget from 270,000 to 405,000 characters
  (Df9cf-051). Reading selections and requirement rows stay unchanged.
- v1.22 (2026-12-16, mission 2882-111-pr-title-contract) links the
  planned hook and `pr-ship` guidance to RFC-0016's title checks
  (D2882-044).
- v1.21 (2026-12-16, mission 2882-109-governance) aligns the RFC writing
  invariants with the proof tags in RFC-0000 (D65ce-039, D65ce-064)
  and distinguishes required CI enforcement from current coverage
  (D2882-043). Accepted requirement rows stay unchanged.
- v1.20 (2026-12-15, missions 65ce-31-test-isolation and
  2882-56-isolation), by pull request
  (D7141-056): D65ce-051 (commander, RFI 65ce-30: "30) yes as suggested")
  adopts P3 of note [65ce-22](../../research/65ce-22-attestation-leaks.md)
  into [RFC-0008](../../../rfcs/0008-repository-build-release.md)'s leak check
  (REQ-BLD-214 to 218, D65ce-043). Adds REQ-HRN-306, under which
  `check:leaks -- --after` fails on each file in
  `<git-common-dir>/agent-attestation/`, macOS metadata files aside
  (D65ce-036), that is not a `<UUID>.json` session file or has a
  test-pattern UUID, naming the command that removes it, and
  REQ-HRN-307, which reports session files older than 30 days as
  information only; with them, a Hooks paragraph and two Test plan rows.
  Note 65ce-22's P1 and P2 are tracked in issue #177.
- v1.19 (2026-12-15, mission 2882, review after) maps the existing
  cross-harness reviewer obligation to Codex (D2882-025).
- v1.18 (2026-12-14, mission 65ce-30-reviewer-rules), by pull request
  (D7141-056); earlier accepted requirements stay frozen (D7141-041), and
  the new IDs take `REQ-HRN-070` to `074` from the range `rfcs/README.md`
  reserves for this mission. D65ce-042 (note
  [65ce-16](../../research/65ce-16-shipped-broken-harness.md), E5 and
  E9):
  - Allocates REQ-HRN-070: the code reviewer fails a requirement that
    governs wiring run outside the test process, or a parser of an
    external tool's output (P15), when every test reaches it through a
    stand-in.
  - Allocates REQ-HRN-071: the code reviewer blocks a validator that
    drops input without a report a test asserts. Counting a default that
    replaces a missing value as a rejection is this mission's reading of
    D65ce-042 (note 65ce-16, section 4.7, pattern D: a runner whose zeros
    look like data), review after.
  - Allocates REQ-HRN-072 (the reviewer's `Subject` column) and
    REQ-HRN-073 (the compliance verifier applies both checks to harness
    code).
  - Allocates REQ-HRN-074, target v0.1: a coverage check over `tools/**`
    lists default dependencies no test executes.
  - Updates Motivation, "Code reviewer", "Compliance verifier and RFC
    writer prompts", Changes other documents need and Test plan. Numbered
    v1.18 because mission 65ce-13's branch carries v1.17.
- v1.17 (2026-12-13, mission 65ce-12-1-rfc-0016, writer
  65ce-12-1-3-amend-0005-0008-0004), by pull request (D7141-056); earlier
  accepted requirements stay frozen (D7141-041), and new IDs start at
  REQ-HRN-080. Links
  [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md), the
  change delivery lifecycle (D65ce-019, recorded by mission 65ce-11):
  - Supersedes REQ-HRN-282 with REQ-HRN-080, which keeps every allow entry
    and credential-read deny and admits the GitHub MCP pull-request tool
    denies that RFC-0016 REQ-DLV-022 requires (D65ce-021, recorded by
    mission 65ce-11), so `gh` stays the one path ("Harness permissions and
    allow rules", Layout, Test plan).
  - Hooks: the table gains RFC-0016's planned `pr-preflight` hook
    (REQ-DLV-020 to 023).
  - Supersedes REQ-HRN-264 with REQ-HRN-081, which opens
    `Gate decision due: <gate>` at the `decide-after` threshold or the
    `decide-by` date, whichever comes first, and REQ-HRN-262 with
    REQ-HRN-082, which also requires `decide-by` for every observe gate
    (RFC-0016 REQ-DLV-061; design review 65ce-12-1-4, round 1);
    REQ-HRN-081 carries `[environment]`, since `gates:review --issues`
    runs against GitHub (RFC-0000 "Proof tags").
  - "Gate decisions": the `gate-modes.json` example and text gain
    `decide-by`; links RFC-0016's due date, reach check and one-PR move
    (REQ-DLV-061, 062) and records that D65ce-029 (recorded by mission
    65ce-11) moved `test-first` to `enforce` by the commander's word,
    overriding the evidence default. Layout and Test plan follow.
  - Skills: the table gains `pr-ship`, rewritten around
    `npm run pr:preflight` (D65ce-023, recorded by mission 65ce-11) and
    governed by RFC-0016.
  - Adds the v1.17 list to "Changes other documents need".
  - Spaces every table separator row, so `npm run lint:md` passes MD060
    on this file, and keeps the requirement rows in numeric order
    (cosmetic, D7141-049).
- v1.16 (2026-12-13, mission 65ce-4-budgets-and-decisions), by pull request
  (D7141-056); no requirement row changes (D7141-041):
  - Raises the `mission-commander`, `doc-reviewer`, `researcher` and
    `code-reviewer` profile budgets from 300,000, 200,000, 150,000 and
    120,000 to 450,000, 300,000, 225,000 and 180,000 characters under
    D65ce-013, which counts placeholder files toward "being hit" and
    amends D65ce-011 for these four ("Context profiles": the profile
    table, the budget-derivation table and the paragraph after it).
  - Orders `session-context`'s top-level output so the failing features
    print before the latest progress entry, and a cut at REQ-HRN-290's cap
    drops progress text while the failing features stay whole (Hooks, Test
    plan; Session Commander ruling on RFI 65ce-4-2).
  - Adds the v1.16 list to "Changes other documents need".
- v1.15 (2026-12-13, mission 65ce-4-budgets-and-decisions), by pull request
  (D7141-056); earlier accepted requirements stay frozen (D7141-041), and
  new IDs start at REQ-HRN-289. Each context-size budget within 10% of its
  cap at `e3a9fdb` rises by 50% (D65ce-011, D40ff-008):
  - Supersedes REQ-HRN-275 with REQ-HRN-289, raising the always-loaded soft
    budget of Claude Code, Cursor and Antigravity from 24,000 to 36,000
    characters.
  - Supersedes REQ-HRN-010 with REQ-HRN-290, raising the `session-context`
    output cap from 10,000 to 15,000 characters and cutting longer text to
    fit with a truncation marker; supersedes REQ-HRN-256 with REQ-HRN-291
    and REQ-HRN-288 with REQ-HRN-292, which keep their text within
    REQ-HRN-290's 15,000 characters.
  - Raises the `session-commander`, `rfc-writer` and `code-agent` profile
    budgets from 180,000, 400,000 and 240,000 to 270,000, 600,000 and
    360,000 characters ("Context profiles").
  - Keeps the limits a harness imposes: Antigravity's 24,000-byte per-file
    rule truncation (REQ-HRN-276, unchanged), its 20,000-token aggregate
    rules budget and Claude Code's per-call Read output limit.
  - Updates Motivation, Context profiles, Always-loaded text (the `e3a9fdb`
    measurement, the cost trade-off and REQ-HRN-276 under the new budget),
    Hooks, Changes other documents need, Alternatives, Test plan and
    Unresolved questions.
- v1.14 (2026-12-13, mission 717a-39-remove-stop-hook-and-stale-deps-check),
  by pull request (D7141-056); earlier accepted requirements stay frozen
  (D7141-041), and new IDs start at REQ-HRN-285:
  - Supersedes REQ-HRN-009 with REQ-HRN-285, removing the `check-on-stop`
    turn-end `Stop` hook across Claude Code, Cursor and Antigravity
    (D717a-018, D40ff-008): full `npm run check` remains enforced by
    `lefthook` `pre-push` and CI (`ci.yml`), while `PostToolUse`
    `format-on-edit`, `PreToolUse` `corpus-guard` and `lefthook` `pre-commit`
    remain active.
  - Supersedes REQ-HRN-272 with REQ-HRN-286 (generating `.agents/hooks.json`
    with two top-level blocks and zero `Stop` hooks) and supersedes
    REQ-HRN-273 with REQ-HRN-287 (`--via agy` normalization and protojson
    emitters without `Stop` continuation fields) (D717a-018, D40ff-008).
  - Allocates REQ-HRN-288 for a fast (`<10 ms`) `SessionStart` dependency
    check in `session-context` comparing `package-lock.json` against
    `node_modules/.package-lock.json` and checking `node_modules/` presence,
    emitting one factual status line directing `npm ci` when missing,
    unreadable or stale (D717a-019, D40ff-008).
  - Updates Motivation, What reaches each agent, Hooks, Changes other
    documents need, Alternatives and Test plan.
- v1.13 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions), by
  pull request (D7141-056); zero changes to frozen `REQ-HRN-*` requirement rows
  (D7141-041):
  - Adds `agents/profiles/` to "Plain and positive instructions" alongside
    `agents/rules/`, `agents/prompts/` and `agents/skills/` (717a-21).
  - Syncs "Area rules", "Hooks", "Test-first hook" and "Doc reviewer" with
    D717a-013 (`ci:pin-bump` edits zero `.md` files, so REQ-HRN-016 needs no
    bot `.md` exemption), D717a-016 (`REQ-BLD-128` superseding `REQ-BLD-044`)
    and RFC-0014 REQ-HRN-151 (`session-context` surfaces overdue `pins.yml`
    runs across Claude Code, Cursor and Antigravity, D717a-003).
- v1.12 (2026-12-12, mission 717a-17-accept-rfcs), by pull request
  (D7141-056); zero changes to frozen `REQ-HRN-*` requirement rows
  (D7141-041):
  - Aligns the Requirements intro range prose with `rfcs/README.md` to
    note that `REQ-HRN-150` to `169` (as well as `200` to `249`) belong
    to [RFC-0014](../../../rfcs/0014-harness-evaluation.md).
  - Doc review 39bc-1-docrev-rfcs-a: updates Design Layout and "Area
    rules" citations for accepted RFC-0012, RFC-0014 and RFC-0015
    (D717a-009 to 011) and aligns the UI and CLI rows with their area
    rules (`REQ-UI-001` to `121`; RFC-0013 `REQ-CLI-100` to `113`).
- v1.11 (2026-12-12, mission 717a-10-rules-profiles-skills), by pull request
  (D7141-056); zero changes to frozen `REQ-HRN-*` requirement rows (D7141-041):
  - Raises the `rfc-writer` context profile budget in Design, "Context
    profiles" and Alternatives from 320,000 to 400,000 characters based on
    `cad5437` measurements (`docs/decisions.md` 80,545,
    `rfcs/0008-repository-build-release.md` 264,023 and
    `rfcs/0012-search.md` 235,226).
- v1.10 (2026-12-12, mission 717a-2-decisions-allow-rules, delegate
  104d-3-rfc5-rfc4-rfc14), by pull request (D7141-056); earlier accepted
  requirements stay frozen (D7141-041), and new IDs start at REQ-HRN-282:
  - Allocates REQ-HRN-282 for uniform cross-harness allow-rule intent and
    checked-in `permissions.allow` rules in `.claude/settings.json` and
    `.cursor/cli.json` (amending D7141-089) with zero release-action denies,
    preserving credential-read denies (RFC-0004 REQ-SEC-155, REQ-SEC-164)
    and relying on server-side rulesets, protected environments and token
    RBAC (RFC-0008 REQ-BLD-116, superseding REQ-BLD-073 and D7141-102),
    while Antigravity follows the same allow intent under turbo mode without
    a checked-in allow file (D717a-002, D717a-003, D717a-004, D40ff-008).
  - Supersedes REQ-HRN-257 with REQ-HRN-283 for first-class Antigravity
    parity across generated `code-reviewer` and `doc-reviewer` subagents
    alongside REQ-HRN-271 (D717a-003, D40ff-008).
  - Supersedes REQ-HRN-277 with REQ-HRN-284, keeping `compliance-verifier.md`
    and `rfc-writer.md` as saved prompts in `agents/prompts/` while
    scheduling high-leverage repository skills in `agents/skills/` with
    explicit `v0.0` or `v0.1` target versions and no unversioned deferred
    bucket (amending D40ff-010; D717a-005, D717a-006, D40ff-008).
  - Adds Design subsection "Harness permissions and allow rules", updates
    Motivation, Layout, Context profiles, Skills, Compliance verifier and
    RFC writer prompts, Changes other documents need (including D717a-003
    parity), Alternatives and Test plan.
- v1.9 (2026-12-11, mission 40ff-12-rfc5-4-14-agy), by pull request
  (D7141-056); earlier requirements stay as they were (D7141-041), and
  new IDs start at REQ-HRN-268.
  - Antigravity (Antigravity 2.0 App and `agy` CLI) joins Claude Code and
    Cursor as a supported harness (D40ff-001; research
    [40ff-1](../../research/40ff-1-agy-mech-mechanisms.md)).
    `npm run agents:sync` generates `.agents/rules/design-principles.md`
    (`trigger: always_on`), `.agents/rules/<area>.md`
    (`trigger: model_decision` with `paths` in `description`, since
    `trigger: glob` did not inject in `agy` 1.5.28; missing frontmatter
    or `paths` fails sync), `.agents/skills/<name>/`, `.agents/agents/`
    custom subagents with explicit `tools` allowlists, and
    `.agents/hooks.json` (`cwd` is `.agents/`, separate
    `"viewsesh-credential-guard"` and `"viewsesh-harness"` blocks,
    `--via agy` camelCase normalization, exit-0 JSON deny for
    `corpus-guard` and `credential-guard` including MCP argument-path
    scanning, `SessionStart` `rootConversationId` subagent dispatch
    omitting `agent_type`, `PostToolUse` `overwriteResult`, and `Stop`
    continuation gated on `fullyIdle`) (REQ-HRN-268 to 274, 276, 279,
    280).
  - Always-loaded context and actionable over-budget policy (D40ff-005,
    D40ff-008): defines the exact always-loaded file set per harness
    (Claude Code, Cursor, Antigravity), updates counts at `729857b` after
    principles v1.36, and specifies the three allowed actions when over
    the 24,000-character soft budget (REQ-HRN-275) plus Antigravity's
    24,000-byte per-file rule cap (REQ-HRN-276).
  - Saved prompts (D40ff-010): adds `agents/prompts/compliance-verifier.md`
    (generated as a read-only subagent across Claude Code, Cursor and
    Antigravity; PR-body `VERDICT: pass` required on governance and
    harness paths including `**/AGENTS.md`) and
    `agents/prompts/rfc-writer.md` (saved prompt; skills deferred), both
    covered by `lint:instructions` (REQ-HRN-277, 278, 281; REQ-HRN-067).
  - Design review 2b3f-1-desrev-agy round 1 (accept after fixes) applied:
    split compound obligations (REQ-HRN-269/280 and REQ-HRN-277/281),
    clarified MCP argument-path scanning and the isolated
    `"viewsesh-credential-guard"` block, specified Claude Code and Cursor
    read-only subagent config and `compliance-verifier.md`'s passing
    verdict check, removed `agent_type` from Antigravity `SessionStart`
    (REQ-HRN-279), rewrote REQ-HRN-275 as EARS Unwanted, and updated stale
    two-harness prose. Compliance verification 2b3f-6-compver-agy: added
    explicit REQ-HRN-012 exception clause to REQ-HRN-274 for
    `credential-guard --via agy`. Every new failure condition states its
    required or recommended action (D40ff-008), with matching Test plan
    rows.
- v1.8 (2026-12-10, mission 7141-83-accept), by pull request (D7141-056),
  citation only: the "Area rules" row for files and logging cites
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md), accepted in
  the same change, in place of "the RFC research 7141-69 proposes, once on
  `main`". No requirement changed.
- v1.7 (2026-12-10, mission ba50-1-rfc5-profiles of 7141-81-context-evals),
  by pull request (D7141-056); earlier requirements stay as they were, and
  new IDs start at REQ-HRN-250.
  - The commander's RFI 7141-127 (D7141-151, D7141-152). "Context profiles"
    gives seven kinds of agent each a reading set in five layers with a
    budget, generated into `docs/engineering/context-profiles.md` and
    checked (REQ-HRN-250 to 254, 256, 257). REQ-HRN-255 supersedes
    REQ-HRN-055 and adds the profile paths to `subagent-context`.
  - "RFC summary": a generated, capped and checked entry per RFC for
    orchestrators (REQ-HRN-258 to 260). "Area rules" gains a fourteenth
    rule, `rfcs.md`, for RFC writers (REQ-HRN-261).
  - "Gate decisions": each observe-mode gate has a decision trigger in
    `agents/gate-modes.json`, and `npm run gates:review` opens a decision
    issue naming its action, owner and due date (REQ-HRN-262 to 264). It
    answers the `test-first` question of "Unresolved questions".
  - "Always-loaded text": each always-loaded file holds at most one version
    entry (REQ-HRN-265). The principles' earlier entries move to
    `docs/design-principles-history.md`, which brings the always-loaded
    text from 26,876 to 23,273 characters in Claude Code and from 27,118 to
    23,505 in Cursor, under RFC-0014's 24,000 (REQ-HRN-204).
  - Design review ba50-3 round 1 (accept after fixes) applied: REQ-HRN-266
    supersedes REQ-HRN-054 and lists `agents/profiles/`, and REQ-HRN-267
    has a change to the code reviewer's profile judged by the base copy;
    D7141-152 and P14 keep the commander's "every harness artifact is
    evaluated"; its notes 1 to 8 and 10 to 14 applied (who `read-first`
    binds, Cursor subagents, the room check, the gate issue's lifecycle
    and evidence, the summary's estimate and eight questions, figures,
    the session commander's own profile). Note 9 (citation groups as
    ranges) was left out: profiles search decisions by their full ID.
  - Doc review ba50-6-docrev-1: wording and layout; no requirement
    changed.
- v1.6 (2026-12-09, mission 7141-73-harness-rfcs), by pull request
  (D7141-056); earlier requirements stay as they were.
  - Research [7141-71](../../research/7141-71-agent-harness.md)'s
    proposals A1 to A8, as REQ-HRN-046 to 066: an area rule per product
    area that carries its specification, decisions, principles and
    invariants to agents working there, each invariant with the check that
    holds it ("Area rules"); the rule-to-check map and `REVIEW.md`,
    generated from them and read by the code reviewer from the base commit
    ("Review rules"); a `subagent-context` hook; the project skills
    `verify` and `tdd` ("Skills"); a `test-first` hook, in observe mode
    until a decision (RFI 05fc-3, "Test-first hook"); generated files
    marked `linguist-generated`.
  - The commander's D7141-125 (instructions plain and positive), as
    REQ-HRN-067's `lint:instructions` ("Plain and positive
    instructions").
  - Design review e44a-3's findings (round 1, accept after fixes): the
    code reviewer runs from the base commit's prompt (REQ-HRN-068), every
    Accepted RFC maps to an area rule (REQ-HRN-069), the `test-first` mode
    is read from the merge base, and model-judged requirements are proved
    by RFC-0014's behavioural cases.
  - "What reaches each agent" says which of these reach each kind of
    Claude Code and Cursor agent. The tests and evaluations of every
    harness artifact are
    [RFC-0014](../../../rfcs/0014-harness-evaluation.md)'s, which
    takes `REQ-HRN-200` to `249` from this RFC's range.
  - Doc review e44a-5a: wording and layout; no requirement changed.
- v1.5 (2026-12-09, mission 7141-59-accepted-fixes), by pull request
  (D7141-056): REQ-HRN-045 supersedes REQ-HRN-042, whose ID stays frozen
  (D7141-041), and adds the code reviewer's `followed` result for a
  claimed requirement whose test arrives with the scaffolding, as
  `code-reviewer.md` already reports it; "Code reviewer", the test plan
  and the `readonly` question name REQ-HRN-045. Layout: RFC-0008
  REQ-BLD-073's release-action deny rules are not in the agent settings
  until the commander decides (D7141-102).
- v1.4 (2026-12-09, mission 7141-51-accept-fixes): requirement fixes from
  acceptance review 7141-50 (RFIs 7141-50-1 to 3). Files that
  `npm run agents:sync` or `npm run trace` generates leave `lint:dupes`
  (REQ-HRN-014) and the pull-request review check (REQ-HRN-016), their
  sources being reviewed instead (D7141-081), and REQ-HRN-006 also fails a
  file in a generated directory that has no source; REQ-HRN-001 names the
  root guide's required sections in place of "no prose overview";
  REQ-HRN-005's brace-expansion clause becomes REQ-HRN-043, and
  REQ-HRN-026's log clause REQ-HRN-044, which also names emails and home
  paths; MD013 skips code blocks. `format-on-edit` gives REQ-HRN-028's
  reminder; Layout gains `tools/md-lint/` and names the guides that carry
  REQ-HRN-004's pointer, and `.cursor/cli.json`'s allow list stays empty
  (D7141-089); a probe in a Cursor session, not the generator's test,
  settles the code reviewer's `readonly` question. Design reviews 6868-1
  and 6868-3; doc review 6868-4 (Motivation's decisions as a list, Hooks'
  paragraphs regrouped, REQ-HRN-044 in Security and privacy).
- v1.3 (2026-12-09, mission 7141-50-accept-review): wording fixes from
  acceptance review 806b-1 and doc review 806b-7, no requirement changed.
  The Summary names the code reviewer; Motivation cites the decisions the
  RFC already follows; Hooks says the `session-context` hook also writes
  RFC-0007's attestation values; the D7141-010 guarantee covers committed
  transcripts, and RFC-0004 REQ-SEC-154 the secret scan; the guard's
  rules refine research 7141-5's; the reminder test names both files.
- v1.2 (2026-12-09, mission 7141-44-rfc-sync): the saved code reviewer
  (REQ-HRN-041, 042; D7141-016); REQ-HRN-016 exempts the release tool's
  generated `CHANGELOG.md` (RFC-0008 REQ-BLD-055); Layout rows for the
  credential deny rules (D7141-064); the synthetic marker's fields as the
  fixtures guide fixes them; lefthook and markdownlint-cli2 are approved
  (D7141-063), and lefthook's wiring follows in the scaffolding;
  `lint:dupes` also skips `docs/engineering/tool-evaluations/`
  (D7141-079).
- v1.1 (2026-12-09, mission 7141-26): REQ-HRN-029 to 040 (the corpus
  guard's rules, allowlist, output and modes) and the Design section
  "Corpus guard".
- v1.0 (2026-12-08): first version.
