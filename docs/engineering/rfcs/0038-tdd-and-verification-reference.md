# RFC-0038 Reference: Test-driven development and verification architecture

- Supplement to: [RFC-0038](../../../rfcs/0038-tdd-and-verification.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0038)

Standards crosswalk, Stage 2 adversarial review checklist and seven-stage
evidence matrix separated from `RFC-0038` (`REF-0038-01` through `REF-0038-03`).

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
