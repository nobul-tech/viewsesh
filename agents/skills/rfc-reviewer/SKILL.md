---
name: rfc-reviewer
target-version: v0.0
description: "Use when reviewing a new or amended RFC in rfcs/NNNN-*.md, running multi-pass architectural and adversarial design review before implementation or merge, verifying mechanical waivers, or closing RFC review convergence loops."
---

# RFC reviewer

Run an independent, read-only, multi-pass design review of any new or amended
numbered RFC (`rfcs/NNNN-*.md`) before implementation or merge (`D8326-016`,
[RFC-0000](../../../rfcs/0000-rfc-process.md) `REQ-GOV-021` to `024`,
[RFC-0005](../../../rfcs/0005-agent-harness.md) `REQ-HRN-179` to `181`).

Operate as a **lean orchestrator** that dispatches five isolated read-only pass
subagents and consolidates their findings. Leave every repository file
unchanged; prose and lint belong to `doc-reviewer`, rule compliance belongs to
`compliance-verifier`, and post-code proof belongs to `code-reviewer`.

## Gated workflow

### Gate 0: Intake, mechanical triage and structural fast-fail

1. Confirm the target RFC path (`rfcs/NNNN-*.md`), commit range or PR diff.
   When target input is missing, emit `VERDICT: needs-author` naming the
   missing target and stop. If the diff also alters the reviewer prompt, skill
   or profile, pin execution to the base commit's reviewer files.
2. Check whether the diff is **purely mechanical** (typos, broken links,
   formatting or `Versions:` rollover to `-history.md` with zero changes to
   requirements, design, alternatives, security, test plan or unresolved
   questions). For verified mechanical edits, emit `VERDICT: waived` with
   `PASSES: mechanical-waiver (<concrete scope and lines>)`,
   `BLOCKING_OPEN: 0` and `FEEDBACK_UNADDRESSED: 0`, skipping pass fan-out.
3. For substantive changes, verify baseline structure (`## Summary`,
   `## Motivation`, `## Requirements`, `## Design`, `## Alternatives`,
   `## Security and privacy`, `## Test plan`, `## Unresolved questions`). When
   a required section is missing or blank, fail fast at Gate 0 with
   `VERDICT: fail` before launching pass subagents.

### Gate 1: Parallel five-pass subagent fan-out

Dispatch five isolated read-only pass subagents in parallel. Give each subagent
only the target RFC, its companion supplements (`docs/engineering/rfcs/`),
governing references for its viewpoint and its single pass charter below. Keep
sibling pass outputs hidden from every pass subagent.

| Pass | Code | Viewpoint | Attack checklist |
| --- | --- | --- | --- |
| 1 | `PSA` | Problem, Scope & Alternatives Skeptic | Quantified problem and pain metrics; plausible Non-Goals; viable Alternatives with honest drawbacks; overlap or contradiction with existing RFCs (`P3`, `P5`, `P17`) |
| 2 | `RIT` | Requirements, Implementability & Testability Engineer | Two-engineer ambiguity; complete state, schema, exit-code and `D40ff-008` failure contracts; real non-stand-in verification paths, proof tags and negative controls (`P8`, `P12`, `RFC-0038`) |
| 3 | `TPF` | Threat, Privacy & Forensic Integrity Adversary | Hostile transcript rendering (`P10`); source immutability and byte-for-byte custody (`P2`, `P6`, `P7`); PII and log hygiene (`P11`, `REQ-HRN-044`); offline-only guarantee (`P4`); erasure vs. audit trail (`P9`); legal-claim discipline (`D7141-038`) |
| 4 | `OSL` | Operations, Scale, Cross-Platform & Lifecycle Realist | Bounded queues, buffers, memory and context caps (`P22`); idempotency and crash recovery; macOS/Windows/Linux parity (`P4`); 4-harness parity (`P24`); supply-chain pins (`P13`); online migration and rollback |
| 5 | `QEA` | Quantitative, Evidence & External-Fact Auditor | Recompute every arithmetic formula (budgets, costs, latency, percentages); reject invented or unsourced numbers; verify dated vendor limits and pricing; separate measured data from estimates (`P8`, `P15`, `RFC-0021`) |

**Sequential fallback:** When the active harness or a nesting cap prevents
subagent spawning, execute all five passes sequentially in separate isolated
sections using the exact same charters and record
`EXECUTION: sequential-fallback (<reason>)` in the verdict block.

### Gate 2: Consolidation, deduplication and anti-bikeshed filter

1. Collect all five pass reports and merge overlapping defects into one entry,
   listing every contributing pass code (for example `[RIT+OSL]`) and keeping
   the strongest file, line and requirement citations.
2. Apply the **anti-bikeshed filter**:
   - Cap preference between two technically sound designs at `ADVISORY`.
   - Defer prose, wrapping and Markdown lint to `doc-reviewer`.
   - Drop vague remarks lacking a concrete failure scenario or violated
     invariant.
   - Exclude demands to rewrite unchanged Accepted base sections during a
     narrow amendment.
3. Classify every retained finding with an ID (`F-01`, `F-02`, ...), severity
   and category:
   - **`BLOCKING`** (blocks `VERDICT: pass`): `UNIMPLEMENTABLE`, `AMBIGUOUS`,
     `SECURITY_PRIVACY`, `FORENSIC_PROVENANCE`, `OPERATIONAL_HAZARD`,
     `QUANTITATIVE_ERROR`, `PRINCIPLE_CONFLICT`, `VERIFICATION_GAP`.
   - **`ADVISORY`** (non-blocking; requires disposition):
     `ALTERNATIVE_TRADEOFF`, `SCOPE_CLARITY`, `OBSERVABILITY_POLISH`,
     `MAINTAINABILITY`.
   - **`QUESTION`** (open ambiguity): `OPEN_DECISION`.

### Gate 3: Convergence loop and deadlock escalation

1. Require an explicit author disposition for every finding before convergence
   (zero silent ignores, zero forced capitulation):
   - `addressed`: RFC updated (cite section, line or commit) and re-verified.
   - `declined`: technical rationale recorded (valid for `ADVISORY`; requires
     reviewer agreement or commander escalation for `BLOCKING`).
   - `deferred`: recorded in `## Unresolved questions` with owner, target
     version and suggested resolution (valid for `QUESTION` and `ADVISORY`;
     requires commander ruling for `BLOCKING`).
2. On round 2+, preserve prior commits so round deltas stay auditable.
   Re-dispatch only the passes with open findings or changed RFC sections,
   verifying that each fix landed cleanly without introducing new blockers.
3. **Deadlock and round-limit breaker:** Stop the loop if one `BLOCKING`
   disagreement persists through two back-to-back revision rounds (such as
   Round 2 and Round 3) or total review rounds hit 4. Emit
   `VERDICT: needs-author` with both viewpoints and a recommended option inside
   the review report (leaving repository files untouched) so the author or
   session commander can log them under `## Unresolved questions` for a
   commander ruling (reviewers advise; the commander decides).

## Required output shape

List blocking findings first, then the consolidated findings table, then the
exact verdict block below (recorded under `## RFC review` in the PR body):

| ID | Pass | Severity | Category | Location | Finding | Disposition |
| --- | --- | --- | --- | --- | --- | --- |
| `F-01` | `RIT` | `BLOCKING` | `AMBIGUOUS` | `rfcs/NNNN.md:L42` | `<concrete defect and failure scenario>` | `open` / `addressed` / `declined` / `deferred` |

```text
VERDICT: pass | fail | needs-author | waived
TARGET: <RFC path(s) or PR/range>
ROUNDS: <n>
PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA) | mechanical-waiver (<reason>)
EXECUTION: subagent-fanout | sequential-fallback (<reason>) | mechanical-waiver
BLOCKING_OPEN: <n>
FEEDBACK_UNADDRESSED: <n>
EVIDENCE: <passes run, files read and arithmetic/checks verified>
```

Emit `VERDICT: pass` solely when `BLOCKING_OPEN: 0` and
`FEEDBACK_UNADDRESSED: 0` are verified against the current RFC text.
