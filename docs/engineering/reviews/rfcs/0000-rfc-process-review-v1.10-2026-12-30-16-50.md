# RFC-0000 Review: RFC-lite process (v1.10)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md (v1.10, 3daf5793..7b70e668, #426)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 8
CORRECTIONS: 9
RISKS: 4 (0 resolved, 4 unresolved)
RECOMMENDATIONS: 2 (0 resolved, 2 unresolved)
UNRESOLVED-FEEDBACK: 6
DISPOSITION-LEDGER: none
BLOCKING: R1-OBJ-01..08 (Alternatives/Do-Nothing, multi-RFC REPORT:, HH-MM collision, mergeBase template authority, hostile-input bounds/symlinks, REV-01 verdict/version binding, 13-to-14 rollout/rollback, REQ-HRN-016 Doc-review conflict); R1-COR-01..09 (S10 lineage/unused D1062-007, REQ-GOV-030/032 EARS/negative controls, REQ-GOV-031 oracle, REQ-GOV-034 check:refs vs pinned-SHA, proof-tag/cross-OS, REPORT: non-passing schema, repo-check/ci cycle, Security section & P11 stderr echo, RFC-0008/CI audit:reviews gap)
EVIDENCE: base 3daf5793 agents/{prompts,profiles,skills/rfc-reviewer}/ (REQ-HRN-181), pinned HEAD 7b70e668ff0cf7030452173a4f0af9736b0c855d17f3a6908a6d8ad96378b3c6, rfcs/0000-rfc-process.md v1.10, docs/engineering/rfcs/0000-rfc-process-{history,test-plan}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, docs/decisions.md (D8efc-002, D8efc-004, D2ffd-002, D2ffd-003, D1062-001, D1062-006, D1062-007, D40ff-008), sibling RFC-0004/0005/0008/0016/0021/0040, tools/{repo-check,md-lint,ci}/
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-30-16-50.md
```

## REV-0000-02: Subagent dispatch and consolidation

- **Pinned revision:** `7b70e668ff0cf7030452173a4f0af9736b0c855d17f3a6908a6d8ad96378b3c6`
  (diff range `3daf5793..7b70e668`, `#426`).
- **Base-commit bootstrap (`REQ-HRN-181`):** Orchestrator loaded `3daf5793`
  copies of `agents/prompts/rfc-reviewer.md`,
  `agents/profiles/rfc-reviewer.md` and `agents/skills/rfc-reviewer/SKILL.md`
  via `git show 3daf5793:...`, pairing them with worktree
  `docs/engineering/reviews/RRR-TEMPLATE.md` for persisted report schema
  dogfooding.
- **Dispatch:** `5 dispatched, 5 completed` isolated read-only `research` pass
  workers (Pass 0 pre-gate completed with `PROCEED`; Passes 1 through 4 then
  ran concurrently with zero cross-pass anchoring; zero retries required).
- **Duplicates merged (31 raw `RFC-0000` findings -> 23 consolidated):**
  - `PASS0-COR-02` + `PASS0-COR-04` + `PASS2-OBJ-04` (items 1/4) +
    `PASS4-COR-02` (item 2) -> `R1-COR-02`.
  - `PASS0-COR-03` + `PASS4-COR-02` (item 3) -> `R1-COR-03`.
  - `PASS0-COR-05` + `PASS2-COR-03` + `PASS4-COR-02` (item 4) -> `R1-COR-04`.
  - `PASS0-COR-06` + `PASS4-COR-02` (item 1) -> `R1-COR-05`.
  - `PASS1-COR-01` + `PASS0-RISK-01` + `PASS2-COR-02` -> `R1-COR-06`.
  - `PASS3-OBJ-01` + `PASS2-OBJ-04` (item 3b) -> `R1-OBJ-04`.
  - `PASS3-OBJ-02` + `PASS2-OBJ-03` (items 1–3) + `PASS2-OBJ-04` (item 4) ->
    `R1-OBJ-05`.
  - `PASS3-OBJ-03` + `PASS2-OBJ-04` (item 3a) -> `R1-OBJ-06`.
  - `PASS4-OBJ-02` + `PASS2-RISK-01` -> `R1-OBJ-08` (elevated to `OBJ` because
    `ci:doc-review` deterministically fails on every committed report without a
    documented `REQ-HRN-016` resolution).
  - `PASS4-RISK-01` + `PASS2-OBJ-04` (item 2) -> `R1-RISK-03`.
  - `PASS4-RISK-02` + `PASS2-OBJ-03` (item 4) -> `R1-RISK-04`.
- **Anti-bikeshed filtering (`REQ-GOV-022`):** Zero prose style nits required
  routing to `doc-reviewer`; untouched legacy `RFC-0036` label omissions stayed
  strictly non-blocking (`R1-REC-01`), and `## Writing and review` / H2 nesting
  improvement stayed `R1-REC-02`.

## REV-0000-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R1-COR-01] Pass 0 | rfcs/0000-rfc-process.md:33,589-590 | Authority: RFC-0000 REQ-GOV-005, REQ-GOV-022, P25, RFC-0021 #sources-standard, docs/decisions.md:434,446,449
Finding: Versions: v1.10 (L33) and Sources S10 (L589-590) misstate the direct supersession edge as "`D1062-001` superseding `D8326-021`", skipping intermediate decision `D2ffd-003`; S10 also cites unused `D1062-007` (absent everywhere else in RFC-0000 and 0000-rfc-process-test-plan.md) and omits a pinned base commit SHA.
Evidence: In docs/decisions.md, D8326-021 (L434) has `superseded_by: D2ffd-003` and D2ffd-003 (L446) has `superseded_by: D1062-001`. S9 immediately above S10 (L587) writes "`D1062-001` superseding `D2ffd-003`", contradicting S10. `D1062-007` appears solely at L590, and S1-S7 / RFC-0005 S9 pin repository sources with `at <commit>`.
Resolution condition: Update L33 and L589-590 to cite exact lineage (`D1062-001` superseding `D2ffd-003` and transitively `D8326-021`, or `D1062-001` superseding `D2ffd-003`), remove unused `D1062-007` from S10, and pin S10 to `3daf5793`.
```

```text
[R1-COR-02] Pass 0 | rfcs/0000-rfc-process.md:165,167,470-476; docs/engineering/reviews/RRR-TEMPLATE.md:29-36,45-99,177-178; docs/engineering/rfcs/0000-rfc-process-test-plan.md:28 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029, D1062-006, D40ff-008
Finding: [ambiguity] [ears] REQ-GOV-030, REQ-GOV-032, RRR-TEMPLATE.md and 0000-rfc-process-test-plan.md:28 have four test-oracle and paired negative-control gaps: (a) REQ-GOV-030 defines an `unlisted directory` failure clause with zero paired negative control in 0000-rfc-process-test-plan.md:28 (which also omits multi-RFC partial coverage and missing-template controls in `pr-review-check.ts`); (b) `audit:reviews` scope over `compliance/`, `code/` and `docs/` vs `rfcs/` and top-level file allowlist (`README.md`, `*-TEMPLATE.md`) is unspecified; (c) strict template-skeleton parsing boundaries (scoping strictly to one `markdown` fence under `## Report skeleton`, rejecting unclosed fences, multiple skeleton blocks, duplicate or non-sequential template IDs with exit `2`, plus CLI usage exit `2` vs missing target file exit `1`) are unspecified; and (d) exact H1 `(v<M.N>)` / `Review of:` `<slug>` parity, `01`-based contiguous `REV-<NNNN>-<NN>` numbering, non-`REV-` H2 rejection and `<NN>` vs `<Title>` section matching are underspecified.
Evidence: rfcs/0000-rfc-process.md:165,167 refer broadly to "a persisted review record" while RRR-TEMPLATE.md:177-178 scopes `audit:reviews` to `docs/engineering/reviews/rfcs/`. `tools/repo-check/src/review-reports.ts:180-237,449-458,500-541` merges all `markdown` fences across `RRR-TEMPLATE.md`, ignores unclosed fences, silently skips non-directory top-level files (`L503`) and `compliance/`/`code/`/`docs/` contents (`L526`), and matches required sections by `<NN>` seq only. Controls (1)-(5) in 0000-rfc-process-test-plan.md:28 omit `unlisted directory`.
Resolution condition: Specify all four deterministic boundaries explicitly in REQ-GOV-032, `## Durable review records` and RRR-TEMPLATE.md (top-level file allowlist, `rfcs/` vs planned sibling-dir scope, strict single-skeleton parsing and exit `2` vs `1` map, exact header/H2 matching rules), and add paired negative controls in 0000-rfc-process-test-plan.md:28 for `unlisted directory`, malformed/skeleton-less template, multi-RFC partial coverage and missing-template `pr-review-check.ts`.
```

```text
[R1-COR-03] Pass 0 | rfcs/0000-rfc-process.md:166; docs/engineering/rfcs/0000-rfc-process-test-plan.md:28 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029, D1062-006, D40ff-008, P17
Finding: [ambiguity] [ears] REQ-GOV-031 lacks an observable test oracle separating prohibited "duplicating template definitions" from permitted field-name references, its paired negative control (7) in 0000-rfc-process-test-plan.md:28 omits both concrete invalid input and expected exit/verdict outcome, and its "or lint checks" claim is contradicted by RFC-0005 REQ-HRN-184 exempting `docs/engineering/reviews/RRR-TEMPLATE.md` from `npm run lint:dupes`.
Evidence: rfcs/0000-rfc-process.md:166 states "independent review or lint checks shall fail", and 0000-rfc-process-test-plan.md:28 control (7) says only "(7) duplicated review-template schema outside `RRR-TEMPLATE.md` -> flagged by review/lint directing link replacement". Because `tools/md-lint/src/generated.ts:80` and `dupes.ts:278` skip `docs/engineering/reviews/**`, single-file copying from `RRR-TEMPLATE.md` into an RFC or prompt passes `lint:dupes` exit `0`.
Resolution condition: Define observable duplication criteria and exact responsible checkers in REQ-GOV-031 / `## Durable review records` (hardcoded `REV-*` lists in `review-reports.ts` caught by dynamic `REV-<NNNN>-06` test; duplicated schema tables/prose caught by `rfc-reviewer`/`compliance-verifier` blocking `COR`/`VERDICT: fail`, and `lint:dupes` exit `1` solely where non-exempt), and replace control (7) in 0000-rfc-process-test-plan.md:28 with concrete invalid inputs and exact exit/verdict outcomes.
```

```text
[R1-COR-04] Pass 0 | rfcs/0000-rfc-process.md:169,488-491; docs/engineering/rfcs/0000-rfc-process-test-plan.md:28 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-021, REQ-GOV-029, D1062-001, D40ff-008
Finding: [ambiguity] [ears] REQ-GOV-034 conflates an uncommitted working-tree edit to `docs/decisions.md` (absent at the pinned review commit SHA) with an ID absent on disk when stating "`rfc-reviewer` Pass 0 or `npm run check:refs` shall fail naming the missing decision ID", and omits the Pass 0 finding code (`COR`) from the normative row.
Evidence: `tools/repo-check/src/doc-refs.ts:1112-1116` reads `docs/decisions.md` from the working tree on disk (`readUtf8Safe`), so an uncommitted working-tree row passes `npm run check:refs` with exit `0`; only `rfc-reviewer` Pass 0 reading `git show <pinned-sha>:docs/decisions.md` (`REQ-GOV-021`) detects uncommitted rows. Meanwhile 0000-rfc-process-test-plan.md:28 control (9) names blocking `COR`, which is absent from REQ-GOV-034.
Resolution condition: Clarify REQ-GOV-034 and 0000-rfc-process-test-plan.md:28 control (9) with disjoint oracles: `rfc-reviewer` Pass 0 verifies cited `D*` IDs against `git show <pinned-sha>:docs/decisions.md` and emits blocking `COR` on missing or uncommitted IDs, while `npm run check:refs` exits `1` when a cited `D*` ID is absent from `docs/decisions.md` on disk.
```

```text
[R1-COR-05] Pass 0 | rfcs/0000-rfc-process.md:167-168; docs/engineering/rfcs/0000-rfc-process-test-plan.md:28; docs/engineering/reviews/RRR-TEMPLATE.md:41,125 | Authority: RFC-0000 ## Proof tags, P4, P8, D65ce-039, D8326-010, RFC-0008 REQ-BLD-201
Finding: [ears] Proof-tag and cross-OS verification alignment gaps across REQ-GOV-032 and REQ-GOV-033: (a) REQ-GOV-033 carries `[example] [environment]`, yet 0000-rfc-process-test-plan.md:28 omits both an explicit `environment:` test case (real CI / `npm run ci:doc-review`) and `P4` cross-OS verification (`Apple-silicon macOS`, `Windows 11` CRLF/backslash paths, `Ubuntu LTS`, contrast L26); (b) `tools/repo-check/src/review-reports.ts:468,500` sorts with locale-dependent `localeCompare` and `L91` silently normalizes Windows `\` via `toPosix` despite `RRR-TEMPLATE.md:41` specifying POSIX paths; and (c) REQ-GOV-032 specifies CLI commands wired into `npm run check` yet carries `[example]`-only, diverging from sibling `RFC-0040 REQ-GOV-080` and `REQ-GOV-019` (`[example] [environment]`).
Evidence: rfcs/0000-rfc-process.md:167 (`[example]`), L168 (`[example] [environment]`), 0000-rfc-process-test-plan.md:26 vs L28, `docs/features.json:49`, `tools/repo-check/src/review-reports.ts:91,468,500`, and zero CRLF/backslash tests in `review-reports.test.ts` / `pr-review-report.test.ts`.
Resolution condition: Add an explicit `environment:` verification entry and `P4` cross-OS coverage (`macOS`, `Windows 11` CRLF/paths, `Ubuntu LTS`), deterministic code-unit sorting, and an explicit POSIX-only vs normalized backslash `REPORT:` contract in 0000-rfc-process-test-plan.md:28 / RRR-TEMPLATE.md; and either add `[environment]` to REQ-GOV-032 (matching `REQ-GOV-080`) or justify `[example]`-only explicitly in `## Test plan`.
```

```text
[R1-REC-01] Pass 0 | rfcs/0000-rfc-process.md:151,154,399 | Authority: P19, RFC-0000 REQ-GOV-022, REQ-GOV-026
Finding: Untouched legacy lines in RFC-0000 omit the explicit `Proposed` label on `RFC-0036` citations (L151 `RFC-0036 REQ-RDR-012`, L154 `RFC-0036 REQ-RDR-013`, L399 `REQ-RDR-013`), whereas L227, L373, L406 and 0000-rfc-process-test-plan.md:25 carry `Proposed`. Routed strictly as non-blocking REC per REQ-GOV-022.
Evidence: rfcs/0000-rfc-process.md:151,154,399; rfcs/README.md:60 (`0036` Status: `Proposed`).
Resolution condition: Answer or defer to a follow-up `REQ-GOV-026` non-behavioral cleanup or `RFC-0036` promotion.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R1-OBJ-01] Pass 1 | rfcs/0000-rfc-process.md:518-523 | Authority: rfcs/TEMPLATE.md (## Alternatives), RFC-0000 REQ-GOV-030..034, D8efc-002, D1062-001
Finding: `## Alternatives` for v1.10 omits a Do Nothing evaluation, concrete operational drawbacks, and owner-bound reversal triggers for report persistence and the 14th `REPORT:` PR gate (`REQ-GOV-030`–`033`), and omits `REQ-GOV-034` (pre-review `docs/decisions.md` commitment) entirely.
Evidence: Lines 518-523 hold the sole v1.10 bullet, comparing only `docs/engineering/reviews/` vs `docs/engineering/rfcs/reviews/` and schema-driven vs hardcoded TypeScript headings. Unlike v1.5 (L499) and v1.8 (L514), it omits Do Nothing (ephemeral PR/transcript reviews), concrete drawbacks (Git history growth, calling-session commit step per round, 13-to-14-field PR cutover friction), an owner-bound reversal trigger for persistence/PR-gate friction, and any alternatives/drawbacks/triggers for `REQ-GOV-034` (pre-convergence decision-row churn).
Resolution condition: Add `## Alternatives` entries in rfcs/0000-rfc-process.md covering Do Nothing, concrete drawbacks and owner-bound reversal triggers for both `REQ-GOV-030`–`033` and `REQ-GOV-034`.
```

```text
[R1-COR-06] Pass 1 | rfcs/0000-rfc-process.md:168,417-423; docs/engineering/reviews/RRR-TEMPLATE.md:60-75,102-125 | Authority: P17, RFC-0000 REQ-GOV-021, REQ-GOV-025, REQ-GOV-030, REQ-GOV-033, RFC-0016 REQ-DLV-010
Finding: Internal contradiction across REQ-GOV-033, `### RFC review contract`, RRR-TEMPLATE.md and `tools/ci/src/pr-body.ts` on per-round vs final-passing verdict blocks and `REPORT:` grammar on non-passing or missing-target `needs-author` verdicts.
Evidence: REQ-GOV-030 persists *each* run (including Round 1 `VERDICT: fail` or `needs-author`), and RRR-TEMPLATE.md:61 allows `pass | fail | needs-author`, yet RRR-TEMPLATE.md:102-104 says "Record the final passing verdict block both inside ## REV-<NNNN>-01 of the persisted report and under ## RFC review". Meanwhile REQ-GOV-033 (L168) specifies `REPORT:` for "every passing `## RFC review` verdict block", whereas RRR-TEMPLATE.md:125 and `tools/ci/src/pr-body.ts:678,837-845` require a valid `<NNNN>-<slug>-review-...md` `REPORT:` path on every parsed verdict (even missing-target `needs-author` halts where no `<NNNN>`/`<slug>` exists), and neither clarifies whether `REV-<NNNN>-01` names its own report path or whether PR `REPORT:` omits intermediate non-passing round reports. REQ-GOV-033 also omits fail-closed handling when `RRR-TEMPLATE.md` is missing during `ci:doc-review`.
Resolution condition: Align REQ-GOV-033, `### RFC review contract`, RRR-TEMPLATE.md:102-125 and `pr-body.ts` to distinguish per-round persisted blocks (`pass | fail | needs-author`, with `REPORT:` naming the persisted path or `none` solely on missing-target halts) from PR `## RFC review` (requiring `VERDICT: pass` and committed passing report path(s), clarifying whether prior non-passing rounds are optional/omitted, and stating fail-closed missing-template behavior).
```

```text
[R1-RISK-01] Pass 1 | rfcs/0000-rfc-process.md:165,457-462; docs/engineering/reviews/README.md:15-17 | Authority: P17, RFC-0000 REQ-GOV-030, D8efc-002
Finding: Unbounded interim scope and AI-agent UX gap for `docs/engineering/reviews/{compliance,code,docs}/` before their shared templates exist.
Evidence: REQ-GOV-030 and `## Durable review records` establish `compliance/`, `code/` and `docs/` alongside `rfcs/`, and `#426` already updated `agents/prompts/code-reviewer.md:10-14` and `agents/prompts/compliance-verifier.md:14-17` to write durable review records there, yet `docs/engineering/reviews/README.md:15-17` lists all three as `(shared template planned)` with no tracking issue `#NNN`, filename grammar, validation rule or interim agent behavior.
Resolution condition: State explicitly in rfcs/0000-rfc-process.md (`## Durable review records` or `## Unresolved questions`) and `docs/engineering/reviews/README.md:15-17` that shared templates, filenames and linters for `compliance/`, `code/` and `docs/` are tracked in a named follow-up issue `#NNN` (with owner and revisit trigger), and define the unambiguous interim write rule for `code-reviewer`, `compliance-verifier` and `doc-reviewer`.
```

```text
[R1-REC-02] Pass 1 | rfcs/0000-rfc-process.md:229-235,457 | Authority: rfcs/TEMPLATE.md, P22, D8326-005
Finding: `## Writing and review` step 3 (L229-235) still cites only `REQ-GOV-021` to `025` (omitting `REQ-GOV-030`–`034`), and `## Durable review records` (L457) is a top-level H2 outside `## Design`, so `npm run --silent rfc -- --section Design 0000` omits it.
Evidence: rfcs/0000-rfc-process.md:229-235, 239, 409, 457.
Resolution condition: Update `## Writing and review` step 3 to include `REQ-GOV-030`–`034` and demote `## Durable review records` to `### Durable review records` under `## Design` (or record rationale in `Answered`).
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R1-OBJ-02] Pass 2 | rfcs/0000-rfc-process.md:168; docs/engineering/reviews/RRR-TEMPLATE.md:17,102-104,125 (ripple: tools/md-lint/src/pr-review-check.ts:387-429) | Authority: P17, P18, D8efc-002, RFC-0000 REQ-GOV-025/030/033, RFC-0016 REQ-DLV-010
Finding: Multi-RFC PR verdict-block and `REPORT:` coverage contract is internally contradictory between per-RFC report persistence and per-block PR-gate validation.
Evidence: REQ-GOV-030 and RRR-TEMPLATE.md:17,33-36 bind each persisted report file to one `<NNNN>-<slug>` and `v<M.N>`, so a multi-RFC PR (such as `#426`, amending RFC-0000 and RFC-0005) produces one report per RFC. However, REQ-GOV-033 requires "every passing `## RFC review` verdict block" to cover "each triggered RFC number", and `tools/md-lint/src/pr-review-check.ts:387-429` evaluates `triggeredRfcNums.filter((n) => !coveredRfcs.has(n))` inside each individual verdict block rather than across the union of passing blocks. Pasting two per-RFC passing verdict blocks fails `ci:doc-review`, while collapsing two RFCs that converged on different rounds (e.g., Round 1 `DISPOSITION-LEDGER: none` vs Round 2 `DISPOSITION-LEDGER: complete`) into one combined block violates mutually exclusive round invariants and breaks parity with each report's `REV-<NNNN>-01`.
Resolution condition: Specify an unambiguous multi-RFC PR contract in REQ-GOV-033 and RRR-TEMPLATE.md: either aggregate `REPORT:` RFC coverage across the union of passing verdict blocks in `## RFC review` (allowing one block per reviewed RFC alongside the combined comma-separated form), or mandate one synchronized multi-RFC review round with an explicit per-report `REV-<NNNN>-01` `REPORT:` convention; align `pr-review-check.ts` and tests.
```

```text
[R1-OBJ-03] Pass 2 | rfcs/0000-rfc-process.md:165,457-491; docs/engineering/reviews/RRR-TEMPLATE.md:11-26,168-178 (ripple: tools/repo-check/src/review-reports.ts:117-122) | Authority: P2, P6, D8efc-002, RFC-0000 REQ-GOV-020/030
Finding: Same-minute UTC `HH-MM` filename collision, overwrite/immutability and partial-write recovery semantics are unspecified despite forbidding numeric suffixes.
Evidence: REQ-GOV-030 (L165) and RRR-TEMPLATE.md:13-18 mandate minute-granularity UTC filenames (`<YYYY>-<MM>-<DD>-<HH>-<MM>`) and reject numeric suffixes (`-1`, `-2`; `review-reports.ts:117-122`). Neither document defines behavior when a rapid Round 1 -> Round 2 run, concurrent run or post-crash retry computes an already-existing UTC `HH-MM` path for the same `<NNNN>-<slug>-review-v<M.N>`, risking silent overwrite of a prior-round audit report or leftover truncated files blocking `audit:reviews`.
Resolution condition: Define deterministic collision, immutability and partial-write recovery rules in REQ-GOV-030, `## Durable review records` and RRR-TEMPLATE.md: never overwrite committed or prior-round reports (wait for the next UTC minute boundary on collision), allow in-place repair only on uncommitted current-round reports flagged by `check:review`, and specify cleanup/rewrite recovery for partial uncommitted writes before commit.
```

```text
[R1-COR-07] Pass 2 | rfcs/0000-rfc-process.md:167-168,470-482 (ripple: tools/ci/src/pr-body.ts:13, tools/repo-check/src/codeowners.ts:10, tools/md-lint/src/pr-review-check.ts:31-37) | Authority: RFC-0008 REQ-BLD-003, RFC-0040 FIG-0040-02, RFC-0016 REQ-DLV-010, P23
Finding: Importing `tools/repo-check/src/review-reports.ts` from `tools/ci/src/pr-body.ts` introduces a bidirectional workspace dependency cycle between `tools/repo-check/` and `tools/ci/`.
Evidence: `tools/repo-check/src/codeowners.ts:10` imports `../../ci/src/pr-body.ts` (`@viewsesh/repo-check -> @viewsesh/ci`), while `#426` adds `import { parseRfcReviewFilename } from '../../repo-check/src/review-reports.ts'` at `tools/ci/src/pr-body.ts:13` (`@viewsesh/ci -> @viewsesh/repo-check`), violating `RFC-0008 REQ-BLD-003` and `RFC-0040 FIG-0040-02` (acyclic leaf parsers in `tools/governance/`).
Resolution condition: Keep CLI entrypoints (`check:review`, `audit:reviews`) in `tools/repo-check/src/review-reports.ts` per `D1062-001`, and extract pure zero-I/O parser helpers (`parseRfcReviewFilename`, `parseTemplateSections`, `validateReviewReportContent`) into acyclic leaf `tools/governance/` (documenting the shared leaf boundary in `## Durable review records`) so `pr-body.ts`, `pr-review-check.ts` and `review-reports.ts` import unidirectionally.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R1-OBJ-04] Pass 3 | rfcs/0000-rfc-process.md:168,477-482,525-529 (ripple: tools/md-lint/src/pr-review-check.ts:43-50,375-381) | Authority: RFC-0004 T14, P10, RFC-0005 REQ-HRN-053/REQ-HRN-181, RFC-0040 REQ-GOV-063(a)
Finding: `REQ-GOV-033` does not pin which Git revision supplies `docs/engineering/reviews/RRR-TEMPLATE.md` during `--range` PR validation and leaves `RRR-TEMPLATE.md` outside `COMPLIANCE_TRIGGER_PREFIXES` and `GOVERNANCE_OR_BOT_EXACT`, allowing an RFC PR to self-weaken `RRR-TEMPLATE.md` in `<head>` (or rely on a working-tree fallback) and pass `ci:doc-review` with a hollow stub.
Evidence: rfcs/0000-rfc-process.md:168,477-482 specify checking `REPORT:` at `<head>` without pinning template authority. In `tools/md-lint/src/pr-review-check.ts:375-381`, `RRR-TEMPLATE.md` is loaded from `headSha` with silent fallback to working-tree `root`, and `L43-50` omits `RRR-TEMPLATE.md` from compliance/governance triggers, breaking the base-commit authority invariant of `REQ-HRN-053`, `REQ-HRN-181` and `REQ-GOV-063(a)`.
Resolution condition: Amend REQ-GOV-033, `## Durable review records` and `## Security and privacy` so `--range` loads `RRR-TEMPLATE.md` from `<mergeBase>` (falling back to `<head>` strictly as partial bootstrap when absent at `<mergeBase>`, never to working-tree `root`), add a paired negative control in 0000-rfc-process-test-plan.md:28 stripping a required section from `<head>` `RRR-TEMPLATE.md`, and add `RRR-TEMPLATE.md` to compliance/governance triggers (or record the bounded `T14` residual risk with owner and revisit trigger).
```

```text
[R1-OBJ-05] Pass 3 | rfcs/0000-rfc-process.md:167-168,470-487,525-529; docs/engineering/rfcs/0000-rfc-process-test-plan.md:28 (ripple: tools/repo-check/src/review-reports.ts:244,463-481,503,533,551-558, tools/md-lint/src/pr-review-check.ts:359-424) | Authority: P10, P14, RFC-0004 T4/T5/T14, RFC-0005 REQ-HRN-071, RFC-0040 REQ-GOV-080/092(2)
Finding: `REQ-GOV-032` and `REQ-GOV-033` omit hostile-input containment and resource bounds required elsewhere in `tools/repo-check/`: non-symlink regular-file and `realpath` root containment, Git blob tree-entry mode verification (`100644`/`100755` rejecting `120000`/`160000`), Git invocation hardening (`shell: false`, `/^GIT_/i` stripping, `--end-of-options`), per-file/blob byte-size cap, and deduplicated `REPORT:` token/subprocess bounds.
Evidence: `tools/repo-check/src/review-reports.ts:474,533` explicitly collects `entry.isSymbolicLink()` and calls unbounded `fs.readFileSync`; `L244,551-558` and `pr-review-check.ts:408-412` follow symlinks outside `root`; `review-reports.ts:503` silently skips symlink directories and rogue top-level files (`REQ-HRN-071`); `pr-review-check.ts:359-365` omits Git tree-entry mode checks, `--end-of-options`, and a pre-read byte cap; and `L388-423` spawns two `git` subprocesses per raw `REPORT:` token without deduplication or count bound.
Resolution condition: Amend REQ-GOV-032, REQ-GOV-033, `## Security and privacy` and 0000-rfc-process-test-plan.md:28 to mandate: (a) component-wise non-symlink regular-file checks and `realpath` root containment (exit `1` on report/dir symlink/escape or unlisted top-level entry; exit `2` on template symlink/escape); (b) Git mode `100644`/`100755` verification + `shell: false`, `/^GIT_/i` stripping, `--end-of-options`; (c) explicit file/blob size cap (e.g., `<= 1 MiB` matching `REQ-GOV-080`) and deduplicated `REPORT:` token cap; and (d) paired negative controls for symlink escape, `120000` git symlink blob, rogue top-level entry and oversized input.
```

```text
[R1-OBJ-06] Pass 3 | rfcs/0000-rfc-process.md:168,477-482; docs/engineering/reviews/RRR-TEMPLATE.md:100-125 (ripple: tools/repo-check/src/review-reports.ts:252-461, tools/md-lint/src/pr-review-check.ts:372-432) | Authority: P7, P8, RFC-0004 T14
Finding: `REQ-GOV-033` forensic-integrity bypass: validates only filename `<NNNN>` and H2 sequence presence without verifying that `## REV-<NNNN>-01` inside each cited `REPORT:` file holds a passing 14-field verdict block (`VERDICT: pass`, zero blockers/unresolved feedback, matching `ROUND:`) or binding `<slug>` and `v<M.N>` to the `<head>` RFC revision.
Evidence: `review-reports.ts:252-461` never parses section bodies or `## REV-<NNNN>-01` verdict fields, and `pr-review-check.ts:372-432` checks only 4-digit `parsed.parsed.rfc` against `triggeredRfcNums`. A PR claiming `VERDICT: pass` therefore passes CI while citing a Round 1 `VERDICT: fail` report, an empty 5-heading stub, a mismatched `<slug>`, or a stale prior-version report (`v1.10`) replayed against an unreviewed `v1.11` amendment.
Resolution condition: Amend REQ-GOV-033, `## Durable review records` and 0000-rfc-process-test-plan.md:28 to require each `REPORT:` cited by a passing PR verdict to contain a valid passing 14-field verdict block in `## REV-<NNNN>-01` matching `ROUND:` (while `audit:reviews` continues permitting persisted `fail`/`needs-author` records), and bind `<slug>` and `v<M.N>` to the triggered `<head>` RFC (or record stale-version replay as a bounded residual risk with owner and revisit trigger); add paired negative controls for a `VERDICT: fail` report and stale-version report linked from a passing PR.
```

```text
[R1-COR-08] Pass 3 | rfcs/0000-rfc-process.md:168,525-529; docs/engineering/rfcs/0000-rfc-process-test-plan.md:28 (ripple: tools/md-lint/src/pr-review-check.ts:403,409,418,586, tools/repo-check/src/review-reports.ts:632,654) | Authority: P10, P11, RFC-0005 REQ-HRN-071, D7141-029
Finding: `v1.10` left `## Security and privacy` (L525-529) unchanged despite adding dynamic template parsing and PR `REPORT:` Git lookups, and `REQ-GOV-033`'s zero raw-PR-text echo rule (`REQ-HRN-071`) is breached on two unpinned paths: an absent syntactically valid `REPORT:` echoes the PR-supplied `<slug>` verbatim to stderr (`pr-review-check.ts:403,409`), forwarded template titles skip `P11` home-path/email redaction (`pr-review-check.ts:418,586`), and `review-reports.ts:632,654` exit-2 usage errors bypass `sanitizeReviewDiagnostic`.
Evidence: `git diff 3daf5793..7b70e668 -- rfcs/0000-rfc-process.md` makes zero edits to L525-529; `pr-review-check.ts:403,409` interpolates unverified `reportRel`; `review-reports.ts:632,654` writes raw `arg` directly to stderr.
Resolution condition: Update `## Security and privacy` (L525-529) for `#426`'s untrusted-input boundaries and `P11` diagnostic redaction across all exit paths (including exit `2`); specify in REQ-GOV-033 that absent `REPORT:` diagnostics cite only entry index and parsed RFC number (omitting unverified `<slug>` text) and redact forwarded template diagnostics; and add a paired negative control in 0000-rfc-process-test-plan.md:28 asserting an absent-slug sentinel does not appear in stderr.
```

```text
[R1-RISK-02] Pass 3 | rfcs/0000-rfc-process.md:165,167; docs/engineering/reviews/RRR-TEMPLATE.md:38-40 (ripple: tools/repo-check/src/review-reports.ts:180-237,370-447) | Authority: P10, RFC-0004 T7
Finding: Unclosed fenced code blocks in persisted review reports or `RRR-TEMPLATE.md` are not rejected fail-closed; `review-reports.ts:180-237,370-447` exits EOF without checking `fence !== null`, treating all trailing lines as fenced and risking `T7` parser-confusion divergence.
Evidence: `tools/repo-check/src/review-reports.ts:180-237,370-447`.
Resolution condition: Amend REQ-GOV-032 to reject unclosed fenced code blocks in review reports (exit `1`) and `RRR-TEMPLATE.md` (exit `2`) with a paired negative control, or record a formal residual risk with owner and revisit trigger in `## Security and privacy`.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R1-OBJ-07] Pass 4 | rfcs/0000-rfc-process.md:167-168,440-448,470-482 | Authority: D40ff-008, RFC-0000 REQ-GOV-020, RFC-0016 REQ-DLV-061/064
Finding: `#426` makes the 14th `REPORT:` field an immediate hard PR-CI gate (`REQ-GOV-033`) and wires `npm run audit:reviews` into `npm run check` (`REQ-GOV-032`), but omits both an in-flight RFC PR migration contract for the 13-to-14-field cutover and explicit rollback procedures for `REQ-GOV-032` and `REQ-GOV-033`.
Evidence: rfcs/0000-rfc-process.md:440-448 covers only pre-`REQ-GOV-025` PRs and `REQ-GOV-025` rollback, while `pr-body.ts:678,696-703` and `pr-review-check.ts:466-490` immediately reject any open RFC PR with a valid 13-field block. Neither `### RFC review contract` nor `## Durable review records` names rollback owner, revert/advisory-downgrade mechanism or recovery retest commands (`check:review`, `audit:reviews`, `review-reports.test.ts`, `pr-review-report.test.ts`).
Resolution condition: Update rfcs/0000-rfc-process.md:440-448 (and `## Durable review records`) with (1) the explicit cutover/migration rule for open in-flight RFC PRs holding 13-field blocks (or two-phase rollout separating `REQ-GOV-030`–`032` from `REQ-GOV-033`), and (2) explicit rollback procedures (owner, action, verification commands) for both `REQ-GOV-032` and `REQ-GOV-033`.
```

```text
[R1-OBJ-08] Pass 4 | rfcs/0000-rfc-process.md:168,457-487; docs/engineering/reviews/RRR-TEMPLATE.md:168-178 (ripple: tools/md-lint/src/generated.ts:68-72, tools/md-lint/src/pr-review-check.ts:306-334) | Authority: RFC-0005 REQ-HRN-016, RFC-0000 REQ-GOV-033, P6, P14, P18, D8efc-002, D40ff-008
Finding: Following the documented report-persistence workflow deterministically fails `ci:doc-review` (`REQ-HRN-016`) because persisted review records under `docs/engineering/reviews/rfcs/*.md` are not exempt from `## Doc review`, yet neither `RFC-0000` nor `RRR-TEMPLATE.md` documents a `doc-reviewer` step or an exemption (and running `doc-reviewer` with edit permission risks mutating an independent review record).
Evidence: `tools/md-lint/src/generated.ts:68-72` (`isGeneratedMarkdownPath`) does not exempt `docs/engineering/reviews/**`, so `pr-review-check.ts:306-326` fails `ci:doc-review` unless every committed report carries a `## Doc review` verdict (`tools/md-lint/test/pr-review-report.test.ts:254` injects `report1` into `## Doc review` to pass). Neither rfcs/0000-rfc-process.md:457-487 nor RRR-TEMPLATE.md:168-178 mentions `doc-reviewer` or a `REQ-HRN-016` exemption.
Resolution condition: Resolve the `REQ-HRN-016` interaction in rfcs/0000-rfc-process.md (`## Durable review records`) and RRR-TEMPLATE.md:168-178 by either (a) documenting mandatory non-mutating `doc-reviewer` verification under `## Doc review` for committed review reports before PR open/update, or (b) adding an explicit `P19` exemption of schema-validated `docs/engineering/reviews/**` reports from `REQ-HRN-016` in `RFC-0005` and `pr-review-check.ts` with paired positive/negative tests.
```

```text
[R1-COR-09] Pass 4 | rfcs/0000-rfc-process.md:167,470-476,536 (ripple: rfcs/0008-repository-build-release.md, .github/workflows/ci.yml:46-97, docs/features.json:49) | Authority: RFC-0000:71, RFC-0008 REQ-BLD-030, RFC-0016 REQ-DLV-064, P14
Finding: `REQ-GOV-032` introduces contract scripts `check:review` and `audit:reviews` wired into `npm run check`, yet `rfcs/0008-repository-build-release.md` `### Script contract` is unupdated and `.github/workflows/ci.yml` `guard` omits `npm run audit:reviews` without tracking the Linux PR CI enforcement gap.
Evidence: `package.json:18,37-38` and `tools/repo-check/src/workflows.ts:150-151` add both scripts, while `rfcs/0008-repository-build-release.md` `### Script contract` has zero references to them and `.github/workflows/ci.yml:46-97` omits `npm run audit:reviews`, allowing PRs editing `RRR-TEMPLATE.md` or `docs/engineering/reviews/` without touching `rfcs/` to bypass Linux PR CI until `#244`.
Resolution condition: Either update `rfcs/0008-repository-build-release.md` `### Script contract` and add `npm run audit:reviews` to `.github/workflows/ci.yml` `guard`, or record the tracked follow-up issue and owner (`#244` or dedicated issue) in rfcs/0000-rfc-process.md and `docs/features.json` (`F-GOV-002.note`).
```

```text
[R1-RISK-03] Pass 4 | rfcs/0000-rfc-process.md:167,470-476,518-523; docs/engineering/reviews/RRR-TEMPLATE.md:45-49,177-178 | Authority: P6, P8, D8efc-002, D40ff-008
Finding: Dynamic `audit:reviews` validation against live `RRR-TEMPLATE.md` has no schema-evolution or grandfathering policy, so adding or renaming any required `REV-<NNNN>-<NN>` heading retroactively breaks `npm run check` across immutable historical committed review reports.
Evidence: `tools/repo-check/test/review-reports.test.ts:188-221` demonstrates adding `REV-<NNNN>-06` immediately fails valid 5-section reports, and rfcs/0000-rfc-process.md:521-522 notes the drawback without a migration, version-pinning or cutoff rule.
Resolution condition: Define the template schema-evolution/grandfathering contract in rfcs/0000-rfc-process.md (`## Durable review records`) and RRR-TEMPLATE.md, or record a formal `Residual risk recorded` naming owner, revisit trigger (first skeleton H2 change) and mitigation.
```

```text
[R1-RISK-04] Pass 4 | rfcs/0000-rfc-process.md:167,483-487 | Authority: RFC-0008 REQ-BLD-110, P14
Finding: Wiring repo-wide `npm run audit:reviews` over "unbounded per-run records" (`L484-485`) into `npm run check` specifies no elapsed-time or report-count investigation threshold against the 60 s `npm run check` budget.
Evidence: rfcs/0000-rfc-process.md:167,484-485 define no latency or volume trigger as review archives accumulate across `rfcs/`, `compliance/`, `code/` and `docs/`.
Resolution condition: Record a concrete investigation threshold (e.g., `audit:reviews > 2 s` or `> 500` reports) with responsible owner and revisit trigger in rfcs/0000-rfc-process.md, or record a formal residual risk.
```

## REV-0000-04: Disposition Ledger

None (Round 1)

## REV-0000-05: Verification evidence

- **Pinned revision verified:** `git rev-parse HEAD` returned
  `7b70e668ff0cf7030452173a4f0af9736b0c855d17f3a6908a6d8ad96378b3c6` against
  base `3daf5793`.
- **Base-commit reviewer sources (`REQ-HRN-181`):** Verified via
  `git show 3daf5793:agents/prompts/rfc-reviewer.md`,
  `3daf5793:agents/profiles/rfc-reviewer.md` and
  `3daf5793:agents/skills/rfc-reviewer/SKILL.md`.
- **Diff and specifications inspected:** `git diff 3daf5793..7b70e668` across
  `rfcs/0000-rfc-process.md`, `rfcs/0005-agent-harness.md`,
  `docs/engineering/rfcs/0000-rfc-process-{history,test-plan}.md`,
  `docs/engineering/rfcs/0005-agent-harness-{history,test-plan}.md`,
  `docs/engineering/reviews/{RRR-TEMPLATE,README}.md`, `docs/decisions.md`
  (`D8efc-001`–`004`, `D2ffd-001`–`006`, `D1062-001`–`007`, `D8326-016`–`021`),
  `docs/features.json`, `rfcs/README.md`, `rfcs/TEMPLATE.md`, and sibling RFCs
  (`0004`, `0007`, `0008`, `0014`, `0016`, `0021`, `0040`, `0041`) via
  `npm run --silent rfc`.
- **Corroborating implementation/test files inspected (read-only):**
  `tools/repo-check/src/{review-reports,doc-refs,codeowners,workflows}.ts`,
  `tools/md-lint/src/{pr-review-check,generated,dupes}.ts`,
  `tools/ci/src/{pr-body,pr-preflight}.ts`,
  `tools/governance/src/rfc-reader.ts` (verified byte-identical),
  `package.json`, `.github/workflows/ci.yml`,
  `tools/repo-check/test/review-reports.test.ts` and
  `tools/md-lint/test/pr-review-report.test.ts`.
- **Clean spot-checks confirmed:** Zero untestable adjectives or unproven
  numeric figures in v1.10; exact `REQ-GOV-016` `Versions:` rollover (`v1.7`
  verbatim in `0000-rfc-process-history.md`); all cited `D*` IDs present in
  `docs/decisions.md` at `7b70e668`; `P4` offline/zero-telemetry and `P13`
  zero-new-dependency invariants intact; `corpus-guard` scans
  `docs/engineering/reviews/**`; `tools/governance/src/rfc-reader.ts`
  unchanged.
- **Report validation:** Verified post-write via `npm run check:review` and
  `npm run lint:md` (calling session owns `git add`, `commit` and `push` per
  `D8efc-002`).
