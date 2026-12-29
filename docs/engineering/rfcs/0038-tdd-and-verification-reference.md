# RFC-0038 Reference: Test-driven development and verification architecture

- Supplement to: [RFC-0038](../../../rfcs/0038-tdd-and-verification.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0038)

Standards crosswalk, Stage 2 adversarial review checklist, seven-stage
evidence matrix and `D1062-006` rejection disposition crosswalk separated from
`RFC-0038` (`REF-0038-01` through `REF-0038-04`).

## REF-0038-01

Crosswalk mapping IEEE 29148 and ISO/IEC/IEEE 29119-3 concepts onto `viewsesh`
artifacts and `RFC-0038` requirements.

| Standard concept | viewsesh artifact | Governing RFC-0038 IDs |
| --- | --- | --- |
| IEEE 29148 singular, unambiguous requirement | One EARS row per `REQ-<AREA>-<NNN>` in `rfcs/NNNN-*.md` | `REQ-TDD-001`, `004` |
| IEEE 29148 verifiable acceptance criteria | Observable outcome + `[example]`/`[property]`/`[environment]` + `D40ff-008` action | `REQ-TDD-004`, `006` |
| ISO/IEC/IEEE 29119-3 test plan and test design | `docs/engineering/rfcs/<NNNN>-<slug>-test-plan.md` | `REQ-TDD-002`, `003` |
| ISO/IEC/IEEE 29119-3 test case specification | `TC-<NNNN>-<NN>` row (area, tier, oracle, fixture, expected, negative control) | `REQ-TDD-005`, `006` |
| ISO/IEC/IEEE 29119-3 bidirectional traceability | `npm run trace -- --json` forward and reverse provenance graph | `REQ-TDD-015` to `019` |
| Independent verification and validation (IV&V) | Four-stage pipeline with distinct authors and reviewers | `REQ-TDD-007` to `014` |

## REF-0038-02

Stage 2 pre-implementation adversarial test review checklist (`REQ-TDD-010`)
executed before Stage 3 implementation begins.

| Attack vector | Question the Stage 2 reviewer asks | Blocking failure condition |
| --- | --- | --- |
| Stub-passable oracle | Could a trivial stub (`return true`, empty array, no-op) pass this test? | Test passes against a stub or asserts only exit `0` / non-null return |
| Production-helper coupling | Does the test import a helper from the module under test to compute expected output? | Expected value derived from production code (`REQ-BLD-098`, `REQ-TDD-020`) |
| Missing negative control | Does every `If ... then ...` failure clause have a failing/boundary input case? | Failure clause lacks concrete invalid input and diagnostic assertion (`REQ-TDD-006`) |
| Stand-in environment | Does an `[environment]` test mock the CLI, hook, launchd job or git repo? | External wiring replaced by injected stand-in (`REQ-HRN-070`, `REQ-TDD-024`) |
| Silent validator drops | Does a validator test assert the reported item, reason and action? | Validator filters/skips/defaults input without asserted rejection report (`REQ-HRN-071`) |
| Fake property test | Does a `[property]` test run a deterministic seeded generator (`>= 100` runs)? | Property tag backed only by hardcoded examples or unlogged random seed (`REQ-TDD-026`) |
| Non-assertion `RED` | Did commit 1 fail because the obligation is unimplemented? | Commit 1 passes already or fails only on syntax/import error (`REQ-TDD-009`) |
| Disputed RFC clause | Does an existing test contradict the governing RFC? | Agent edited the existing test instead of emitting `BLOCKED:` (`REQ-PRC-017`, `REQ-TDD-012`) |

## REF-0038-03

Seven-stage evidence separation matrix (`D2882-019`, `REQ-GOV-010`,
`REQ-TDD-023`) showing what each stage establishes and what it leaves unproved.

| Stage | Evidence artifact | What it establishes | What remains unproved |
| --- | --- | --- | --- |
| 1. Specification | `rfcs/NNNN-*.md` + `-test-plan.md` + Stage 1 `pass` | Testable EARS obligations exist | Acceptance, code, tests, execution |
| 2. Acceptance | `docs/decisions.md` entry + `Status: Accepted` | Obligations bind | Code, tests, execution, proof |
| 3. Implementation | Production commit(s) in Stage 3 | Code exists for the obligations | Test coverage, runtime pass, proof |
| 4. Test existence | Committed `REQ-*` test matching proof tags | Named test exists in tree | Passing run, subject fidelity |
| 5. Execution by revision | Passing test log pinned to commit SHA | Test ran and passed at that SHA | Whether test reached actual subject |
| 6. Subject proof | Stage 4 `default`/`recorded` verdict + `features:check` | Actual subject satisfies obligation | Live operational stability |
| 7. Operational verification | `## Environment evidence` + post-merge OS CI / live canary | Verified in real operating environment | Ongoing regression (covered by CI) |

## REF-0038-04

Complete 36-row `D1062-006` rejection disposition crosswalk mapping every
`REQ-TDD-001` through `REQ-TDD-036` row of Rejected `RFC-0038` to its audit
category (`16` fully duplicated, `7` partially duplicated, `10` conflicted or
superseded, `3` folded = `36`), existing authoritative counterparts and exact
disposition (`2026-12-28`, baseline `9006eeee`).

| Row | Requirement | Category | Existing authoritative counterpart(s) or conflict | Disposition |
| --- | --- | --- | --- | --- |
| 01 | `REQ-TDD-001` | Duplicate (Accepted) | Accepted `RFC-0000 REQ-GOV-019`, Proposed `RFC-0036 REQ-RDR-013`, `D8326-014`, `tools/trace/src/trace.ts` | Dropped |
| 02 | `REQ-TDD-002` | Partial duplicate | Accepted `RFC-0000 REQ-GOV-017`–`018`, Accepted `RFC-0040 REQ-GOV-083(a)`, `D8326-010` | Dropped wrapper; forward check deferred (`Row 18`) |
| 03 | `REQ-TDD-003` | Duplicate (Accepted) | Accepted `RFC-0000 REQ-GOV-017`–`018`, `D8326-004`, `D8326-014` | Dropped |
| 04 | `REQ-TDD-004` | Duplicate (Accepted) | Accepted `RFC-0000` `## Requirements`/`## Proof tags`/`REQ-GOV-020`–`021`, `RFC-0015 REQ-PRC-015`, `RFC-0008 REQ-BLD-139`/`201` | Dropped |
| 05 | `REQ-TDD-005` | Conflicted | 9-col ISO 29119-3 table conflicts with 37 of 38 live `*-test-plan.md` files incl. Accepted `RFC-0040`–`0042` (`P17`, `P22`) | Dropped |
| 06 | `REQ-TDD-006` | **Net-new (Folded)** | Advisory only in `rfcs/TEMPLATE.md`; already cited by `agents/skills/rfc-reviewer/SKILL.md` Pass 0 | **Folded** -> Accepted `RFC-0000 REQ-GOV-029` (`F-GOV-001`) |
| 07 | `REQ-TDD-007` | Partial duplicate | Accepted `RFC-0015 REQ-PRC-127`/`009`–`013`, `RFC-0000 REQ-GOV-021`–`025`, `RFC-0016` SDLC; tension with `D2ffd-005` | Dropped wrapper; pre-impl check folded (`Row 10`) |
| 08 | `REQ-TDD-008` | Duplicate (Accepted) | Accepted `RFC-0000 REQ-GOV-021`–`025`, `RFC-0015 REQ-PRC-009`/`011`/`026`; omits `D8326-016` `rfc-reviewer` | Dropped |
| 09 | `REQ-TDD-009` | Partial duplicate | Accepted `RFC-0015 REQ-PRC-127`, `RFC-0008 REQ-BLD-043`, `RFC-0005 REQ-HRN-059`/`061`, `tools/ci/src/red-first.ts` | Dropped row; 2-line polish added to `agents/skills/tdd/SKILL.md` |
| 10 | `REQ-TDD-010` | **Net-new (Folded)** | Post-implementation checks exist (`REQ-BLD-098`, `REQ-HRN-070`–`073`), but zero pre-implementation adversarial test review existed | **Folded** -> Accepted `RFC-0015 REQ-PRC-134` (`F-PRC-018`), `code-reviewer.md`, `tdd/SKILL.md` |
| 11 | `REQ-TDD-011` | Duplicate (Accepted) | Accepted `RFC-0015 REQ-PRC-127`, `RFC-0008 REQ-BLD-045`–`047`/`097`, `RFC-0016 REQ-DLV-002` | Dropped |
| 12 | `REQ-TDD-012` | Duplicate (Accepted) | Accepted `RFC-0015 REQ-PRC-017` (verbatim), `tdd/SKILL.md`, `code-reviewer.md` | Dropped |
| 13 | `REQ-TDD-013` | Duplicate (Accepted) | Accepted `RFC-0005 REQ-HRN-041`/`045`/`070`–`072`, `RFC-0015 REQ-PRC-010`/`013`/`014`/`131`, `RFC-0008 REQ-BLD-040`–`049` | Dropped |
| 14 | `REQ-TDD-014` | Duplicate (Accepted) | Accepted `RFC-0005 REQ-HRN-178`/`045`, `D2882-008`, `RFC-0015 REQ-PRC-009`–`011`/`127` (`"solely"` broke `REQ-HRN-045`) | Dropped |
| 15 | `REQ-TDD-015` | Partial duplicate | Accepted `RFC-0008 REQ-BLD-037`/`041`/`042`/`137`/`200`, Accepted `RFC-0040 REQ-GOV-070`/`072`/`073` (volatile `:line` conflicts) | Dropped |
| 16 | `REQ-TDD-016` | Conflicted / Superseded | Manual `// @tdd` pragmas violate `P17`, `P25` (`D1062-001` upward-only) and Accepted `RFC-0040 REQ-GOV-052`/`081` | Dropped |
| 17 | `REQ-TDD-017` | Conflicted / Superseded | Separate `traceability-index.json` superseded by Accepted `RFC-0040 REQ-GOV-073`/`075` (`governance-index.json`) | Dropped |
| 18 | `REQ-TDD-018` | Conflicted / Deferred | Defined/superseded checks superseded by `RFC-0040 REQ-GOV-081`; per-row `TC-*` conflicts with 17/38 files; forward coverage deferred | Deferred non-goal (schema-agnostic forward check tracked post-`#424`, see residual risks) |
| 19 | `REQ-TDD-019` | Conflicted / Superseded | Accepted `RFC-0008 REQ-BLD-049`/`137`–`139`/`200`–`203`, `RFC-0000 REQ-GOV-028`, `RFC-0040 REQ-GOV-053`; cites superseded `REQ-GOV-012` | Dropped |
| 20 | `REQ-TDD-020` | Partial duplicate | Accepted `RFC-0008 REQ-BLD-077`/`078`/`098`, `RFC-0005 REQ-HRN-070`, `agents/rules/tests.md` (`TST-5`) | Dropped (Stage 2 timing folded via `REQ-PRC-134`) |
| 21 | `REQ-TDD-021` | Duplicate (Proposed + Accepted) | Proposed `RFC-0036 REQ-RDR-006`–`011`, Accepted `RFC-0040 REQ-GOV-064`/`070`, `RFC-0005 REQ-HRN-173`/`254`, `RFC-0015 REQ-PRC-122`/`129` | Dropped |
| 22 | `REQ-TDD-022` | Duplicate (Accepted) | Accepted `RFC-0008 REQ-BLD-080`/`210`–`219`, `agents/rules/tests.md` (`TST-4`/`6`/`7`), `tools/repo-check/` | Dropped |
| 23 | `REQ-TDD-023` | Conflicted / Superseded | Accepted `RFC-0040 REQ-GOV-052`/`073`, `RFC-0015 REQ-PRC-128`, `RFC-0000` `### Evidence model`; cites superseded `REQ-GOV-010` | Dropped |
| 24 | `REQ-TDD-024` | Duplicate (Accepted) | Accepted `RFC-0016 REQ-DLV-081`, `RFC-0005 REQ-HRN-070`/`073`, `RFC-0008 REQ-BLD-200`–`202`, `D65ce-038`/`039` | Dropped |
| 25 | `REQ-TDD-025` | Partial duplicate | All 5 evidence-challenge rules already live in `code-reviewer.md` and `compliance-verifier.md`; `REQ-HRN-162`/`175`, `REQ-PRC-126` | Dropped |
| 26 | `REQ-TDD-026` | **Net-new (Folded)** | Only syntactic `property:` prefix checked (`REQ-BLD-137`/`138`); needed enforceable seed, failing-seed print, `>= 100` floor and finite-domain carve-out | **Folded** -> Accepted `RFC-0008 REQ-BLD-236` (`F-BLD-043`), `code-reviewer.md`, `tdd/SKILL.md` |
| 27 | `REQ-TDD-027` | Duplicate (Accepted) | Accepted `RFC-0005 REQ-HRN-007`/`017`/`030`–`032`, `RFC-0008 REQ-BLD-006`/`033`–`035`, `agents/rules/tests.md` (`TST-1`/`2`) | Dropped |
| 28 | `REQ-TDD-028` | Duplicate (Proposed + Accepted) | Accepted `RFC-0005 REQ-HRN-061`–`062`, Proposed `RFC-0029 REQ-HOK-250`–`252` (`P23`); omits 5th harness `opencode` (`D8efc-004`) | Dropped |
| 29 | `REQ-TDD-029` | Conflicted (Proposed) | Duplicated by Proposed `RFC-0029` v1.1 `REQ-HOK-253`–`254` (`D8326-015`, `P23`); embeds banned session `RFI` violating `P25`/`REQ-GOV-082` | Dropped |
| 30 | `REQ-TDD-030` | Duplicate (Proposed + Accepted) | Duplicated by Proposed `RFC-0029` v1.1 `REQ-HOK-257`/`259` and Accepted `RFC-0005 REQ-HRN-044`/`064` (`D8326-015`, `P23`) | Dropped |
| 31 | `REQ-TDD-031` | Duplicate (Proposed + Accepted) | Accepted `RFC-0005 REQ-HRN-063`/`065`, Proposed `RFC-0029 REQ-HOK-256`/`257`, `RFC-0016 REQ-DLV-002`, `tdd`/`verify` skills | Dropped |
| 32 | `REQ-TDD-032` | Conflicted | Inverts `P17` by claiming sole TDD authority over Accepted RFCs and misstates `lint:dupes` (`MIN_DUPE_WORDS = 12`) | Dropped |
| 33 | `REQ-TDD-033` | Partial duplicate / Deferred | Accepted `RFC-0008 REQ-BLD-216`/`217`, `RFC-0016`, `RFC-0040 REQ-GOV-064`/`075`/`080`; 24 live `tools/` CLIs already exit `0/1/2/3` | Deferred non-goal (optional atomic `trace.ts` write noted post-`#424`) |
| 34 | `REQ-TDD-034` | Conflicted / Stale | Accepted `RFC-0008 REQ-BLD-029`/`030`/`050`/`051`/`079`/`095`, `RFC-0015`/`0016`/`0040`; stale CI snapshot misplacing `lint:md` | Dropped |
| 35 | `REQ-TDD-035` | Conflicted / Superseded | Triple conflict with Accepted `RFC-0040 REQ-GOV-060`/`070`–`072`: cites superseded `REQ-HRN-260`, binds to `agents:sync` and wrong headers | Dropped |
| 36 | `REQ-TDD-036` | Duplicate (Accepted) | Self-referential `Proposed` rollout clause (`RFC-0000 REQ-GOV-001`/`028`, `RFC-0040 REQ-GOV-053`/`091`) | Dropped |

Residual risks recorded under `D1062-006`:

- **Pre-`#424` context-profile headroom (`P22`, `REQ-HRN-254`):** Owner: session
  commander. `rfc-writer` (`RFC-0008`) and `code-agent` (`rfcs`) sit within 1%
  of their character caps until `#424` Milestone 3 cuts over to compact
  `docs/engineering/active-decisions.md`; revisit on `#424` Milestone 3 or if
  any edit drops headroom below 500 chars.
- **Deferred forward `-test-plan.md` coverage check (`REQ-TDD-018` Part B):**
  Owner: governance tooling (`#424`). Forward verification that every active
  parent `REQ-*` appears in its companion `-test-plan.md` stays manual in
  `rfc-reviewer` Pass 4; revisit after `#424` lands `tools/governance/` or if
  any merged RFC omits a `-test-plan.md` row.
- **`F-TDD-001`–`004` interim `"failing"` retention (`REQ-GOV-028`,
  `REQ-GOV-053`):** Owner: `#424` implementer. Retained as `"failing"` noting
  `D1062-006` (matching `F-HRN-258`) until `#424` Milestone 2 enables
  `"status": "retired"` in `tools/features/src/features-check.ts`; revisit at
  `#424` Milestone 2 cutover.
