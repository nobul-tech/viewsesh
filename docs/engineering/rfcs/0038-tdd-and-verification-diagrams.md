# RFC-0038 Diagrams: Test-driven development and verification architecture

- Supplement to: [RFC-0038](../../../rfcs/0038-tdd-and-verification.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0038)

ASCII architecture and flow figures separated from `RFC-0038` (`FIG-0038-01`
through `FIG-0038-04`).

## FIG-0038-01

WHAT-vs-HOW document separation (`D8326-004`, `D8326-010`, `D8326-014`) and
tooling boundary between normative RFCs and companion verification catalogs.

```text
  NORMATIVE LAYER (WHAT)                    NON-NORMATIVE SUPPLEMENTS (HOW)
  rfcs/<NNNN>-<slug>.md                     docs/engineering/rfcs/<NNNN>-<slug>-*.md
  +-----------------------------------+     +---------------------------------------+
  | ## Requirements                   |     | -test-plan.md  (TC-NNNN-NN catalog)   |
  |   REQ-<AREA>-<NNN> (EARS)         |<--->| -diagrams.md   (FIG-NNNN-NN)          |
  |   [example|property] [environment]|     | -examples.md   (EX-NNNN-NN)           |
  |   D40ff-008 failure action        |     | -reference.md  (REF-NNNN-NN)          |
  | ## Design / Security / Sources    |     | -rollout.md / -history.md             |
  | ## Test plan (concise pointer) ---+---->| Zero REQ-* tables; zero ## Sources H2 |
  +-----------------------------------+     +---------------------------------------+
                 |                                             |
                 v                                             v
     npm run rfc v2 (RFC-0036)                     npm run trace -- --check
     (--toc, --req, --section)                     (forward + reverse + TC check)
```

## FIG-0038-02

Four-stage independent adversarial verification pipeline (`REQ-TDD-007` to
`014`), isolating spec review, pre-implementation test review, implementation
and final verification.

```text
  [Stage 1: Spec Review]
    Independent doc-reviewer + compliance-verifier
    Checks: EARS, proof tags, D40ff-008 actions, -test-plan.md link
          |
          v (pass)
  [Stage 2: Pre-Implementation TDD & Adversarial Test Review]
    (2a) Isolated Test Author writes failing REQ-* tests -> commit (RED)
    (2b) Independent Adversarial Reviewer attacks -test-plan.md + tests:
         weak assertions? stub-passable? missing negative control?
         production helper coupling (REQ-BLD-098)? stand-in env (REQ-HRN-070)?
          |
          v (pass; blocks Stage 3 on any blocking defect)
  [Stage 3: Isolated Implementation]
    Implementer gets ONLY REQ IDs + Design + committed failing tests
    Enforced locally by test-first hook (RFC-0029, D8326-015)
    Contradicting test? -> STOP + "BLOCKED:" (REQ-PRC-017)
          |
          v (GREEN; committed test assertions intact)
  [Stage 4: Final Independent Review & Automated Gates]
    npm run check + Linux CI (red-first, pr/test-integrity, trace, features:check)
    Independent code-reviewer (tests-first, Subject, validators, D2882-013 swap)
          |
          v (VERDICT: pass + green CI)
     Squash merge (RFC-0007 attestation)
```

## FIG-0038-03

Machine-checked bidirectional provenance graph (`REQ-TDD-015` to `019`) linking
requirements, test-plan cases, executable tests and features.

```text
  rfcs/<NNNN>-<slug>.md               docs/engineering/rfcs/*-test-plan.md
  (REQ-<AREA>-<NNN> + Proof Tag) <---> (TC-<NNNN>-<NN> + Negative Control)
               |                                      |
               | Forward: REQ -> Tests, TCs           | Linkage check
               v                                      v
  +---------------------------------------------------------------------------------+
  |              npm run trace -- --json (traceability-index.json v1)               |
  |  Forward: reqId -> { rfc, proofTags[], tcIds[], tests[], features[] }           |
  |  Reverse: testId -> { file, line, reqIds[], area, tier, oracleType, proofKind } |
  +---------------------------------------------------------------------------------+
               ^                                      ^
               | Reverse: Test -> [REQ-*, Area,       | Feature proof gate
               |          Tier, Oracle, ProofKind]    | (REQ-BLD-138/139/201/203)
  <workspace>/test/*.test.ts                  docs/features.json
  (leading REQ-* + metadata)                  (npm run features:check)
```

## FIG-0038-04

Seven-stage evidence separation ladder (`D2882-019`, `REQ-GOV-010`,
`REQ-TDD-023` to `025`). Each rung requires independent evidence; earlier rungs
leave later rungs unproved.

```text
  7. Operational verification  (live CI, launchd, packaged app, post-merge OS)
         ^
  6. Subject proof             (default/recorded run of actual subject, not stand-in)
         ^
  5. Execution by revision     (passing run pinned to exact commit SHA)
         ^
  4. Test existence            (named REQ-* test matching all proof tags)
         ^
  3. Implementation            (production code committed in Stage 3)
         ^
  2. Acceptance                (recorded commander / delegated acceptance, D7141-071)
         ^
  1. Specification             (Proposed RFC + -test-plan.md, Stage 1 pass)
```
