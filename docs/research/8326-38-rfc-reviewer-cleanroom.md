# Clean-room first-principles design for `rfc-reviewer`

This research note records the clean-room, first-principles architecture of
viewsesh's `rfc-reviewer` skill, agent, findings taxonomy, gated convergence
flow and CI contract (`D8326-016`, `D8326-017`). It builds strictly from the
contemporary industry synthesis (`S1` to `S20`) and viewsesh's existing product,
governance and review stack (`S21` to `S23`), with zero exposure to prior
examples or competing draft PRs.

## 1. Gap in viewsesh's existing review stack

viewsesh runs three independent reviewers (`S23`): `doc-reviewer` (prose,
Markdown lint, single-source links, cosmetics), `compliance-verifier` (settled
decisions, `P1` to `P24`, EARS form, proof tags, `D40ff-008` failure actions,
`D7141-125` phrasing) and `code-reviewer` (post-implementation test-first
proof). None of the three evaluates whether a proposed or amended RFC is
technically sound, implementable, bounded, costed, secure, forensic-grade and
worth building before code hardens wrong assumptions (`S10`, `S18`, `S20`).

## 2. Orchestrator-subagent fan-out architecture

Industry practice pairs multi-perspective critique (`S1` persona pre-review,
`S16` `wise-men-flash` multi-agent Devil's Advocate) with cheap early rejection
(`S5`, `S6`) and single-approver governance (`S13`). A single agent reading an
RFC anchors on the author's framing and mixes architectural, security,
operational and quantitative scrutiny.

`rfc-reviewer` therefore operates as a **lean read-only orchestrator** that
dispatches **five isolated read-only pass subagents** in parallel and
consolidates their reports:

| Pass | Code | Viewpoint | Primary industry and viewsesh basis | Core attack surface |
| --- | --- | --- | --- | --- |
| 1 | `PSA` | Problem, Scope & Alternatives Skeptic | `S1`, `S2`, `S10`, `S11`, `S12`, `S13`, `S14`, `S15`, `P3`, `P5`, `P17` | Quantified pain metrics, plausible Non-Goals, viable Alternatives with honest drawbacks, overlap with existing RFCs |
| 2 | `RIT` | Requirements, Implementability & Testability Engineer | `S18`, `S20`, `RFC-0000`, `RFC-0038`, `P8`, `P12`, `D40ff-008` | Two-engineer divergence, unambiguous state/schema/exit/failure contracts, real non-stand-in verification and negative controls |
| 3 | `TPF` | Threat, Privacy & Forensic Integrity Adversary | `S5`, `S10`, `S18`, `P2`, `P4`, `P6`, `P7`, `P9`, `P10`, `P11`, [docs/methodology.md](../methodology.md) | Hostile transcript rendering, source immutability, byte-for-byte custody, PII/log hygiene, offline-only boundary, erasure vs. audit trail |
| 4 | `OSL` | Operations, Scale, Cross-Platform & Lifecycle Realist | `S3`, `S4`, `S5`, `S6`, `S18`, `P4`, `P13`, `P22`, `P24` | Bounded queues/memory/context caps, idempotency and crash recovery, macOS/Windows/Linux and 4-harness parity, supply-chain pins, migration/rollback |
| 5 | `QEA` | Quantitative, Evidence & External-Fact Auditor | `S1`, `S3`, `S7` to `S9`, `S11`, `P8`, `P15`, `RFC-0021` | Recomputed arithmetic, zero LLM-invented numbers, dated vendor limits and pricing drift, measured data vs. estimates |

### Isolation and non-nesting fallback

- **Isolated fan-out:** Each pass subagent receives only the target RFC, its
  referenced supplements (`docs/engineering/rfcs/<NNNN>-*`) and its single
  viewpoint charter. Sibling pass outputs stay hidden until Gate 2
  consolidation so passes cannot anchor on each other.
- **Explicit sequential fallback:** Where a harness or nesting cap prevents
  subagent spawning, the orchestrator executes the same five viewpoints
  sequentially in isolated sections and records
  `EXECUTION: sequential-fallback (<reason>)` in the verdict block so evidence
  distinguishes true subagent isolation from sequential fallback (`P8`,
  `D2882-019`).

## 3. Findings taxonomy and anti-bikeshed discipline

Grounded directly in IETF process guidance (`S17`), IESG `DISCUSS` Criteria
versus Non-Criteria (`S18`), RFC 7282 rough consensus (`S19`) and `S1`/`S2`
thread resolution, every consolidated finding carries an ID (`F-<NN>`),
contributing pass code(s), severity and category:

| Severity | Gate effect | Categories |
| --- | --- | --- |
| `BLOCKING` | Blocks `VERDICT: pass` until resolved in the RFC or overruled by the Commander (`S18` `DISCUSS` criteria) | `UNIMPLEMENTABLE`, `AMBIGUOUS`, `SECURITY_PRIVACY`, `FORENSIC_PROVENANCE`, `OPERATIONAL_HAZARD`, `QUANTITATIVE_ERROR`, `PRINCIPLE_CONFLICT`, `VERIFICATION_GAP` |
| `ADVISORY` | Non-blocking; requires an explicit author disposition without forcing capitulation (`S1`, `S19`) | `ALTERNATIVE_TRADEOFF`, `SCOPE_CLARITY`, `OBSERVABILITY_POLISH`, `MAINTAINABILITY` |
| `QUESTION` | Open ambiguity requiring an RFC answer or `## Unresolved questions` entry with owner and suggested resolution (`S1`, `S2`, `S13`) | `OPEN_DECISION` |

Gate 2 filters out `S18` Non-Criteria before emitting the findings register:
personal preference between sound designs caps at `ADVISORY`; prose/Markdown
nits defer to `doc-reviewer`; vague comments lacking a concrete failure
scenario or violated invariant are dropped; and rewrites of unchanged Accepted
base text during narrow amendments are out of scope.

Every finding requires one of three author dispositions (`S1`, `S2`, `S19`):
`addressed` (RFC revised and re-verified), `declined` (technical rationale
recorded; valid for `ADVISORY`, requires agreement or Commander escalation for
`BLOCKING`) or `deferred` (moved to `## Unresolved questions` with owner,
target version and suggested resolution).

## 4. Gated flow mechanics and CI contract

1. **Gate 0 — Intake, mechanical triage and structural fast-fail (`S5`, `S6`):**
   Verify target input and classify the diff. Purely mechanical edits (typos,
   broken links, formatting, `Versions:` rollover to `-history.md` with zero
   requirement or design changes) qualify for `VERDICT: waived` with
   `PASSES: mechanical-waiver (<reason>)` citing the exact lines. Substantive
   RFCs missing required template sections fail fast before subagent dispatch.
2. **Gate 1 — Parallel 5-pass subagent fan-out:** Dispatch `PSA`, `RIT`, `TPF`,
   `OSL` and `QEA` in parallel (or explicit sequential fallback).
3. **Gate 2 — Consolidation, deduplication and anti-bikeshed filter:** Merge
   overlapping findings (retaining all contributing pass codes, e.g.
   `[RIT+OSL]`), drop `S18` non-criteria and emit the findings register plus
   the structured verdict block.
4. **Gate 3 — Convergence loop and deadlock escalation (`D8326-016`, `S12`,
   `S13`, `S18`, `S19`):** `VERDICT: pass` requires `BLOCKING_OPEN: 0` and
   `FEEDBACK_UNADDRESSED: 0` verified against the updated RFC (zero IOU clears
   per `S18`; preserve commit history between rounds per `S12`). On follow-up
   rounds, re-dispatch only passes with open findings or changed sections. If
   the same `BLOCKING` dispute survives two consecutive revision rounds (or
   after a four-round total circuit breaker), stop looping, state both
   positions for the author to record in `## Unresolved questions` and escalate
   via `VERDICT: needs-author` to the commander (`S13`: single Approver;
   reviewers have a voice, never a vote).

### CI fitness function (`S4`, `S16`, `D8326-016`)

`S16` notes that a decision record documents the decision while a fitness
function assures it, and `S4` reinforces deterministic PR checks for
documentation-as-infrastructure. `npm run ci:doc-review`
(`tools/md-lint/src/pr-review-check.ts` importing `tools/ci/src/pr-body.ts`)
enforces `## RFC review` on every non-bot PR
creating or modifying `rfcs/NNNN-*.md`. CI requires either `VERDICT: pass`
with `BLOCKING_OPEN: 0` and `FEEDBACK_UNADDRESSED: 0`, or `VERDICT: waived`
with `PASSES: mechanical-waiver (<reason>)` and zero open counts, rejecting
malformed blocks with line numbers and `D40ff-008` recovery actions
(`REQ-HRN-071`).

## Sources

- S1: Ayhan Sipahi, [How to Write an Effective RFC: A Guide for Engineers][s1],
  `sph.sh`, published `2025-09-08`, read `2026-12-22` (real browser: headless
  Google Chrome via pinned `playwright@1.65.1`).
- S2: Ayhan Sipahi,
  [How to Write a Technical RFC: Section-by-Section Guide][s2], `sph.sh`,
  published `2025-09-08`, read `2026-12-22` (real browser: headless Google
  Chrome via pinned `playwright@1.65.1`).
- S3: Ayhan Sipahi, [From RFC to Production][s3], `sph.sh`, published
  `2025-09-08`, read `2026-12-22` (real browser: headless Google Chrome via
  pinned `playwright@1.65.1`).
- S4: Ayhan Sipahi, [Documentation as Infrastructure][s4], `sph.sh`, published
  `2025-09-04`, read `2026-12-22` (real browser: headless Google Chrome via
  pinned `playwright@1.65.1`).
- S5: Ayhan Sipahi, [Building a Scalable User Notification System][s5],
  `sph.sh`, published `2025-09-08`, read `2026-12-22` (real browser: headless
  Google Chrome via pinned `playwright@1.65.1`).
- S6: Ayhan Sipahi, [Debugging Notification Delivery Failures at Scale][s6],
  `sph.sh`, published `2025-09-08`, read `2026-12-22` (real browser: headless
  Google Chrome via pinned `playwright@1.65.1`).
- S7: Amazon Web Services, [Using dead-letter queues in Amazon SQS][s7], AWS
  Documentation, no date shown, read `2026-12-22` (real browser: headless
  Google Chrome via pinned `playwright@1.65.1`).
- S8: Amazon Web Services, [Amazon SQS pricing][s8], AWS, updated `2026-12-16`,
  read `2026-12-22` (real browser: headless Google Chrome via pinned
  `playwright@1.65.1`).
- S9: Amazon Web Services, [Amazon SES pricing][s9], AWS, updated `2026-12-16`,
  read `2026-12-22` (real browser: headless Google Chrome via pinned
  `playwright@1.65.1`).
- S10: Malte Ubl, [Design Docs at Google][s10], Industrial Empathy, published
  `2020-07-06`, read `2026-12-22` (real browser: headless Google Chrome via
  pinned `playwright@1.65.1`).
- S11: Jess Frazelle and Bryan Cantrill, [RFD 1 Requests for Discussion][s11],
  Oxide Computer Company, updated `2026-12-21`, read `2026-12-22` (real
  browser: headless Google Chrome via pinned `playwright@1.65.1`).
- S12: The Rust Project, [Rust RFCs (`README.md`)][s12], GitHub
  `rust-lang/rfcs`, commit `21abb49e2d1942abb598e0d0182a8683e1098193`, read
  `2026-12-22` (real browser: headless Google Chrome via pinned
  `playwright@1.65.1`).
- S13: Atlassian, [DACI: A Decision-Making Framework][s13], Atlassian Team
  Playbook, no date shown, read `2026-12-22` (real browser: headless Google
  Chrome via pinned `playwright@1.65.1`).
- S14: Michael Nygard, [Documenting Architecture Decisions][s14], Cognitect,
  published `2011-11-15`, read `2026-12-22` (real browser: headless Google
  Chrome via pinned `playwright@1.65.1`).
- S15: GitHub `adr` organization, [Home - Architectural Decision Records][s15],
  `adr.github.io`, no date shown, read `2026-12-22` (real browser: headless
  Google Chrome via pinned `playwright@1.65.1`).
- S16: Joel Parker Henderson and contributors,
  [Architecture decision record][s16], GitHub
  `architecture-decision-record/architecture-decision-record`, commit
  `0df435f000456d3919d121975f24f4341bc6d1fd`, read `2026-12-22` (real browser:
  headless Google Chrome via pinned `playwright@1.65.1`).
- S17: Internet Engineering Task Force (Brian Carpenter and Greg Wood),
  [Informal guide to IETF process documents][s17], IETF, revision `2026-08-04`,
  read `2026-12-22` (real browser: headless Google Chrome via pinned
  `playwright@1.65.1`).
- S18: Jon Peterson and Internet Engineering Steering Group,
  [DISCUSS Criteria in IESG Review][s18], IETF Datatracker, published
  `2014-05-07`, read `2026-12-22` (real browser: headless Google Chrome via
  pinned `playwright@1.65.1`).
- S19: Pete Resnick, [RFC 7282: On Consensus and Humming in the IETF][s19],
  IETF, published `2014-06`, read `2026-12-22` (real browser: headless Google
  Chrome via pinned `playwright@1.65.1`).
- S20: Scott O. Bradner,
  [RFC 2026: The Internet Standards Process -- Revision 3][s20], IETF (`BCP 9`),
  published `1996-10`, read `2026-12-22` (real browser: headless Google Chrome
  via pinned `playwright@1.65.1`).
- S21: `rfcs/0000-rfc-process.md`, `rfcs/0005-agent-harness.md`,
  `rfcs/0015-agentic-development.md` and `rfcs/0038-tdd-and-verification.md` at
  `e7935921`.
- S22: `docs/decisions.md` and `docs/design-principles.md` at `e7935921`, plus
  commander session 8326 rulings `D8326-016` and `D8326-017`.
- S23: `agents/prompts/doc-reviewer.md`,
  `agents/prompts/compliance-verifier.md`, `agents/prompts/code-reviewer.md`,
  `agents/prompts/rfc-writer.md`, `tools/agent-sync/src/sync.ts`,
  `tools/ci/src/pr-body.ts` and `tools/md-lint/src/pr-review-check.ts` at
  `e7935921`.

[s1]: https://sph.sh/en/posts/writing-effective-rfcs-principal-engineer-guide/
[s2]: https://sph.sh/en/posts/anatomy-of-technical-rfc/
[s3]: https://sph.sh/en/posts/rfc-to-production-implementation-reality/
[s4]: https://sph.sh/en/posts/documentation-as-infrastructure-scaling-knowledge/
[s5]: https://sph.sh/en/posts/user-notification-system-part-1-architecture/
[s6]: https://sph.sh/en/posts/user-notification-system-part-3-production-debugging/
[s7]: https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html
[s8]: https://aws.amazon.com/sqs/pricing/
[s9]: https://aws.amazon.com/ses/pricing/
[s10]: https://www.industrialempathy.com/posts/design-docs-at-google/
[s11]: https://rfd.shared.oxide.computer/rfd/0001
[s12]: https://github.com/rust-lang/rfcs/blob/21abb49e2d1942abb598e0d0182a8683e1098193/README.md
[s13]: https://www.atlassian.com/team-playbook/plays/daci
[s14]: https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions
[s15]: https://adr.github.io/
[s16]: https://github.com/architecture-decision-record/architecture-decision-record/blob/0df435f000456d3919d121975f24f4341bc6d1fd/README.md
[s17]: https://www.ietf.org/process/informal/
[s18]: https://datatracker.ietf.org/doc/statement-iesg-discuss-criteria-in-iesg-review-20140507/
[s19]: https://datatracker.ietf.org/doc/html/rfc7282
[s20]: https://datatracker.ietf.org/doc/html/rfc2026
