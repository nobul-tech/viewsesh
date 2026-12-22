---
name: rfc-reviewer
target-version: v0.0
description: "Use when conducting an independent, CI-checked subagent-orchestrated engineering and specification review of a viewsesh RFC (new RFC, Status promotion, or substantive amendment), dispatching Pass 0 and Passes 1 to 4 specialist subagents, consolidating findings under the four-code taxonomy, or auditing a Round 2+ Disposition Ledger."
---

# Independent RFC engineering review

Canonical workflow for independent, read-only, subagent-orchestrated RFC
engineering and specification review (`D8326-016`,
[RFC-0000](../../../rfcs/0000-rfc-process.md) `REQ-GOV-021` to `025`,
[RFC-0005](../../../rfcs/0005-agent-harness.md) `REQ-HRN-179` to `181`,
[research 8326-21](../../../docs/research/8326-21-rfc-reviewer.md)), paired with
[agents/profiles/rfc-reviewer.md](../../../agents/profiles/rfc-reviewer.md)
(context profile) and
[agents/prompts/rfc-reviewer.md](../../../agents/prompts/rfc-reviewer.md) (role
prompt).

## Role boundary

Keep responsibilities disjoint across the viewsesh review stack (`P17`, `P18`,
`P23`):

- `rfc-reviewer` acts as a lean, read-only **orchestrator** that dispatches
  isolated pass subagents, consolidates and deduplicates their findings,
  resolves cross-pass conflicts, enforces anti-bikeshed guardrails, audits
  Round `2+` Disposition Ledgers and emits the CI-checked `## RFC review`
  verdict block.
- `rfc-writer` edits the RFC and maintains the Disposition Ledger.
- `doc-reviewer` handles Markdown lint, wrapping, link repair, duplication and
  cosmetic prose fixes (`D7141-049`).
- `compliance-verifier` runs the separate mechanical repository-wide audit
  (`D*`, `P1`–`P24`, template order, frozen IDs, `RFC-0021`, budgets,
  `REQ-HRN-070`/`071`/`073`).
- `code-reviewer` audits Stage 4 code and test diffs against requirements.
- Final RFC acceptance stays with the commander or delegated session commander
  (`D7141-071`), separating review voice from approval authority.

## Orchestrator and subagent topology

Keep the orchestrator context lean (`P22`, `P23`). Dispatch isolated, read-only
pass subagents with narrow domain focus and zero cross-pass anchoring instead
of running every pass inside one monolithic context:

1. **Intake (Orchestrator):** Read the target RFC(s), `rfcs/0000-rfc-process.md`
   and `docs/design-principles.md` (plus the author's Disposition Ledger on
   Round `2+`).
2. **Pass 0 Pre-Gate Subagent (runs first, isolated):** Audits specification
   precision, dated evidence and EARS verifiability across every `REQ-*` row.
   When Pass 0 findings are localized, record them and proceed immediately to
   Step 3 so the author receives one batched round. Halt after Pass 0 with
   `VERDICT: needs-author` (`PASSES: 0`) solely when pervasive ambiguity makes
   domain review speculative without guessing.
3. **Passes 1 to 4 Specialist Subagents (parallel fan-out, isolated):** Launch
   four read-only subagents concurrently, each receiving only the target RFC(s),
   its pass rubric below and its narrow authority list. Each pass evaluates
   affected actors (Users, Developers, AI Agents) where that RFC actually
   impacts them, omitting inapplicable boilerplate.
4. **Consolidation and Anti-Bikeshed Filter (Orchestrator):** Collect raw
   subagent outputs, merge duplicates, resolve cross-pass trade-off conflicts
   against `P1`–`P24` and `P19`, demote or drop IESG Non-Criteria (style nits
   to `doc-reviewer`, preferences between compliant designs to `REC`, zero
   vague placeholders or unchanged-text churn), assign canonical origin IDs
   `R<origin-round>-<OBJ|COR|RISK|REC>-<NN>` and emit the CI-checked verdict
   block.
5. **Explicit fallback (`P24`):** Only when a harness or launch context
   physically lacks subagent spawning, run Pass 0 then Passes 1 to 4
   sequentially with explicit per-pass scope boundaries and disclose
   `SUBAGENTS: sequential-fallback` in the verdict block.

## Specialist pass rubrics

### Pass 0: Specification precision, evidence and EARS verifiability

Narrow authorities: `rfcs/0000-rfc-process.md`, `rfcs/0038-tdd-and-verification.md`
(Proposed), `docs/decisions.md` (`D40ff-008`, `D65ce-039`, `D8326-010`).

- Flag untestable adjectives (`fast`, `robust`, `scalable`, `gracefully`,
  `appropriate`) lacking observable thresholds or conditions.
- Require explicit measurement boundaries (counted hops/events, data source,
  time window, per-OS scope) and separate SLO targets from investigation
  triggers.
- Verify every cost, quota, throughput or latency number exposes redoable
  arithmetic backed by a dated vendor/plan source or benchmark rather than an
  undated or model-estimated figure.
- Check Stage 2 oracle determinacy (Proposed `RFC-0038`): verify two isolated
  test authors would derive the same failing test from each `REQ-*` row, proof
  tags (`[example]`, `[property]`, `[environment]`) match the actual subject,
  every failure clause names a `D40ff-008` action, owner and retest paired with
  a concrete negative control (Proposed `REQ-TDD-006`), and `Proposed` RFC
  citations are labeled explicitly (`P19`).

### Pass 1: Problem framing, scope, UX and alternatives

Narrow authorities: `docs/design-principles.md` (`P1`, `P2`, `P5`, `P17`,
`P22`), `rfcs/0000-rfc-process.md`, `rfcs/0011-user-interface.md` (when UI
touched).

- Confirm a concrete problem backed by tracked evidence and verify the change
  warrants an RFC (`RFC-0000`), with clear Goals and plausible Non-Goals.
- Audit `## Alternatives` for honesty (including Do Nothing, concrete drawbacks
  and reversal triggers) and absence of unmotivated technology choices.
- Where Users are affected, audit viewer clarity (`P1`), WCAG 2.2 AA
  accessibility, toggleable provenance (`P2`), error states and onboarding load.
- Verify shared core and CLI `--json` programmatic boundaries (`P5`) and
  lean-RFC discipline (bulky tables/diagrams in `docs/engineering/rfcs/`,
  latest three `Versions:` entries inline, `D8326-003`/`004`/`010`).

### Pass 2: Architecture, data model, interfaces and bounded paths

Narrow authorities: `rfcs/0001-architecture.md`,
`rfcs/0002-data-model-provenance-dedup.md`, `docs/methodology.md` (when
acquisition, hashing, storage, dedup or export is touched), `P2`, `P3`, `P5`,
`P6`, `P23`, `P24`.

- Audit concrete schemas, IPC/CLI contracts, single-copy deduplication (`P3`),
  per-line provenance and adapter version bump triggers (`P2`), and
  byte-for-byte source immutability (`P6`).
- Require explicit bounds on every queue, render, index, memory, retry or
  context path (such as 100k+ row rendering and 1 GiB hostile lines), honest
  crash-window semantics and per-operation idempotency.
- Where AI Agents or harness interfaces are touched, verify context-window
  efficiency (`P22`), single-purpose hook/tool scope (`P23`) and cross-harness
  parity (`P24`).

### Pass 3: Security, hostile input, privacy and forensic integrity

Narrow authorities: `rfcs/0004-threat-model.md`, `rfcs/0007-agent-attestation.md`,
`rfcs/0013-application-files-and-logging.md`, `rfcs/0022-api-policy-and-budgets.md`
(Proposed, when engineering APIs touched), `P4`, `P7`–`P11`, `P13`, `P14`,
`D7141-038`.

- Audit hostile transcript defenses (`P10`): allow-listed renderer, raw HTML as
  text, unloaded external links/images, hidden bidi/zero-width character
  handling and prompt-injection isolation for coding agents.
- Enforce viewsesh's strict offline, zero-telemetry invariant (`P4`: network
  limited to GitHub Releases updates only; local bundled models), offline
  integrity verification (`P7`) and `P9` non-destructive preservation and
  secret reporting.
- Verify `P11` public-repo hygiene (zero real-corpus/PII/personal-email
  leakage, pseudonymous SHA-256 log paths, crash reporting off), `D7141-038`
  claim boundaries (describe behavior and tests; leave admissibility to
  judges), `P13` MIT/OSS and 30-day tool-pin rules, real Git / temp-`HOME` test
  isolation (`P14`) and Proposed `RFC-0022` caps for metered engineering APIs.

### Pass 4: Operability, rollout, migration and verification

Narrow authorities: `rfcs/0008-repository-build-release.md`,
`rfcs/0014-harness-evaluation.md`, `rfcs/0016-change-delivery-lifecycle.md`,
`P2`, `P4`, `P8`, `P14`, `P24`, `D2432-008`, `D8326-010`.

- Check independent-value phasing resilient to fat-tail schedule overruns,
  user-controlled reparse/migration safety (`P2`/`P6`) and explicit rollback.
- Enforce verified replacement and consumer migration before retiring any
  protection (`D2432-008`, `P24`).
- Audit cross-OS operability (Apple-silicon macOS, Windows 11, Ubuntu LTS,
  `P4`), cross-harness qualification (Claude Code, Cursor agent CLI 2.x,
  Antigravity, Codex, `P24`), diagnostic observability (SLO vs investigation
  threshold, zero raw-text logs) and companion `-test-plan.md` / `TC-*` /
  negative-control coverage (`D8326-010`, `P8`).

## Four-code taxonomy and anti-bikeshed guardrails

Assign every consolidated finding a stable origin ID
`R<origin-round>-<OBJ|COR|RISK|REC>-<NN>` using per-type `01`-based numbering
(`R1-OBJ-01`, `R1-COR-01`, `R1-RISK-01`, `R1-REC-01`), retaining that origin ID
verbatim across follow-up rounds while open:

```text
[R<origin-round>-<OBJ|COR|RISK|REC>-<NN>] Pass <0..4> | <file>:<line or section> | Authority: <D*/P*/REQ-*/engineering>
Finding: <[ambiguity] | [ears] | [late-catch] prefix when applicable> <concrete defect, risk or recommendation>
Evidence: <exact line, arithmetic or contradiction>
Resolution condition: <observable condition that closes this item>
```

| Category | Code | Class | Required author disposition |
| --- | --- | --- | --- |
| `Objection` | `OBJ` | Blocking | `Fixed` in RFC text or `Ruled` by Commander / Session Commander `D*` |
| `Correction` | `COR` | Blocking | `Fixed` in RFC text (factual, EARS, citation, ID or arithmetic error) |
| `Risk` | `RISK` | Mandatory disposition | `Fixed` with mitigation or `Residual risk recorded` with owner and revisit trigger |
| `Recommendation` | `REC` | Mandatory disposition | `Fixed`/`Adopted`, `Answered` with written technical rationale (recording viable pivots in `## Alternatives`), or `Deferred` to tracked issue/open question |

Filter every raw subagent finding during consolidation (`REQ-GOV-022`):

- Route prose wrapping, spelling and Markdown lint nits to `doc-reviewer`
  instead of blocking categories.
- Classify preferences between two compliant designs as `REC` rather than
  `OBJ` or `COR`.
- Require exact file/line, failure mechanism and observable resolution
  condition on every blocker (zero vague placeholders or unverified pastes).
- Scope narrow-amendment reviews to changed behavior and ripple effects, filing
  untouched base-RFC ideas as `REC` or follow-up issues.
- Tag any newly exposed contradiction, security flaw or missed authority on
  unchanged text across re-reviews as `[late-catch]`.

## Convergence loop and Disposition Ledger (`D8326-016`)

1. Run Round 1 independently (when editing `agents/skills/rfc-reviewer/SKILL.md`,
   `agents/profiles/rfc-reviewer.md` or `agents/prompts/rfc-reviewer.md`, run
   all three from `<base>` per `REQ-HRN-181`, disclosing bootstrap status in
   `EVIDENCE:` solely when `<base>` predates `rfc-reviewer`).
2. Author pushes non-squashed delta commits (`REQ-GOV-024`) and provides a
   Disposition Ledger covering every Round `N` ID within its allowed
   dispositions while keeping private paths and real transcripts out (`P11`).
3. On Round `N+1`, the orchestrator audits the Disposition Ledger and
   dispatches targeted verification subagents for passes with open or modified
   findings, verifying every `Fixed` blocker directly on disk (`P8`), retaining
   origin IDs on still-open items and checking every `Answered` rationale for
   direct technical engagement.
4. Loop until `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0`
   (`REQ-GOV-023`).
5. **Deadlock circuit-breaker:** Halt with `VERDICT: needs-author` whenever any
   open finding ID stays open at Round `origin + 2`, or three consecutive
   review rounds pass without strictly decreasing
   `OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK`. Direct recording the
   trade-off and suggested resolution in `## Unresolved questions` and raising a
   session RFI (`D7141-071`).

## CI-checked PR verdict block and mechanical exemptions

Record the final passing block under `## RFC review` in the PR body as bare
consecutive lines (zero internal blank lines) or inside a `text` fenced block
(`REQ-GOV-025`, `REQ-HRN-180`):

```text
VERDICT: pass | fail | needs-author
TARGET: <PR number, commit range, or rfcs/NNNN-*.md paths>
ROUND: <positive integer>
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: <n dispatched, n completed | sequential-fallback>
OBJECTIONS: <non-negative integer>
CORRECTIONS: <non-negative integer>
RISKS: <total> (<resolved> resolved, <unresolved> unresolved)
RECOMMENDATIONS: <total> (<resolved> resolved, <unresolved> unresolved)
UNRESOLVED-FEEDBACK: <unresolved(RISKS) + unresolved(RECOMMENDATIONS)>
DISPOSITION-LEDGER: complete | incomplete | none
BLOCKING: <single line of open OBJ/COR IDs and summaries> | none
EVIDENCE: <files, sibling RFCs, D* IDs and checks inspected>
```

Keep field semantics deterministic:

- `SUBAGENTS` reports actual isolated pass subagents dispatched and completed
  (for example `5 dispatched, 5 completed` in Round 1), or
  `sequential-fallback` solely when the active surface cannot nest subagents.
- `UNRESOLVED-FEEDBACK` equals `unresolved(RISKS) + unresolved(RECOMMENDATIONS)`.
- `DISPOSITION-LEDGER` is `none` on Round 1, `complete` on Round `2+` once
  every prior-round ID verifies on disk, and `incomplete` when any ID is
  missing, evaded or contradicted.
- Purely mechanical edits to an existing RFC (zero `- Status:` changes, zero
  `| REQ-* |` table-row changes and zero normative behavior changes) may record
  one line under `## RFC review`: `EXEMPT: mechanical — <reason>` (at least
  five non-placeholder characters, verified against git diff).

## Baseline rationalizations to reject (`Df9cf-035`)

| Rationalization or omission | Required countermeasure |
| --- | --- |
| "Running all passes myself in one context is faster than spawning subagents." | Dispatch isolated read-only pass subagents so Pass 0 and Passes 1 to 4 run without cross-pass anchoring; use `sequential-fallback` solely when nesting is unavailable. |
| "Apply a generic cloud-SaaS checklist (GDPR/CCPA, AI Act, rate limits)." | Evaluate viewsesh's real offline Electron + CLI legal-provenance invariants (`P1`–`P24`) instead of SaaS boilerplate. |
| "The multiplication `$0.10/1,000 × 1.2M = $120` checks out." | Verify dated source provenance too; undated vendor figures trigger a blocking `COR`. |
| "Leave minor critiques unstructured so the review stays short." | Assign every `RISK` and `REC` an origin ID so the Disposition Ledger verifies 100% engagement (`UNRESOLVED-FEEDBACK: 0`). |
| "Pass 0 found issues, so stop immediately to save tokens." | Continue through Passes 1 to 4 whenever core design or `P1`–`P24` flaws are readable; short-circuit solely when architecture cannot be evaluated without guessing. |
