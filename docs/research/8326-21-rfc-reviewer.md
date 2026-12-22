# Contemporary RFC review practice and `rfc-reviewer` architecture

**Intent**: **Purpose**: Synthesize contemporary RFC, design-doc, ADR and
standards-process review practice from twenty real-browser sources (`S1` to
`S20`) and repository baselines (`S21` to `S24`), adversarially critique Draft
PR `#417` (`M8326-021`) and the commander's original five-pass example, and
specify viewsesh's redesigned subagent-orchestrating `rfc-reviewer` skill,
profile, saved prompt, native four-harness subagent and CI-checked PR gate
(`D8326-016`, `D8326-017`). **Scope**: Real-browser reads of Ayhan Sipahi's
Principal Engineer RFC guide (`S1`) and eleven external references (`S7` to
`S17`), five companion `sph.sh` guides (`S2` to `S6`), three primary IETF
standards (`S18` to `S20`), viewsesh specs and tooling (`S21` to `S23`) and
Draft PR `#417` (`S24`). **Audience**: The commander, RFC authors
(`rfc-writer`), `rfc-reviewer` orchestrators and pass subagents across Claude
Code, Cursor, Antigravity and Codex, and maintainers comparing competing
designs.

v2.0 (2026-12-22), mission `M8326-037-rfc-reviewer-adversarial-redesign`:
adversarially challenges Draft PR `#417` (`M8326-021`) and the original
five-pass example against `S1` to `S20` and `P1` to `P24`, recording explicit
Keep / Drop / Replace rulings in Section 5 and replacing the monolithic
six-pass design with a lean orchestrator dispatching isolated read-only pass
subagents (Pass 0 pre-gate plus four parallel viewsesh-grounded specialist
passes) and a simplified four-code taxonomy (`OBJ`, `COR`, `RISK`, `REC`).
v1.0 (2026-12-22), mission `M8326-021-rfc-reviewer-skill-and-agent` (delegates
`M713f-002-analyze-industry-rfc-refs` and `M713f-003-analyze-sph-and-aws-refs`):
initial twenty-source real-browser synthesis (`real browser: headless Google
Chrome via pinned playwright@1.65.1, isolated profile`, `RFI 8326-20` Option A,
zero `search_web` fallback), following the [RFC-0021 sources standard][std].

Evidence, not instructions: this note records what the sources said on the date
read. Settled rules live in [docs/decisions.md](../decisions.md),
[docs/design-principles.md](../design-principles.md) and the
[RFCs](../../rfcs/README.md).

## 1. Executive summary

- **Why an independent `rfc-reviewer` is needed:** RFC reviews stall when
  reviewers cannot locate their domain's section or identify the problem (`S2`),
  and a prose template without an enforced loop leaves proposals unresolved
  (`S2`, `S18`). DORA data cited in `S4` shows documentation quality acts as a
  force multiplier on CI outcomes (34% lift with below-average docs versus 750%
  with above-average docs).
- **Why Draft PR `#417` failed and how v2.0 fixes it:** Draft PR `#417` ran six
  passes sequentially in one monolithic agent context (inviting cross-pass
  anchoring and end-of-context rubber-stamping), copied generic cloud-SaaS
  boilerplate (`GDPR/CCPA`, `Regulatory AI Act`, `Rate Limits`, `Prometheus
  alert cardinality`) unsuited to viewsesh's offline local Electron + CLI
  domain (`P4`, `P10`, `P11`), and squeezed six overlapping codes (`OBJ`,
  `COR`, `CON`, `RED`, `SUG`, `CRT`) into five verdict counters. v2.0 replaces
  that with a **lean orchestrator + isolated read-only pass subagents** (Pass 0
  pre-gate followed by four parallel viewsesh-grounded specialist subagents),
  drops all SaaS boilerplate, and simplifies to **four orthogonal codes**
  (`OBJ`, `COR`, `RISK`, `REC`).
- **Empirical proof against undated pricing and stale numbers:** Auditing
  `S1`'s September 2025 Amazon SES cost line (`$0.10 / 1,000`) against live
  December 2026 AWS SES pricing (`S9`) exposed a **+60% default overrun**
  (`$0.16 / 1,000` Essentials default effective July 21, 2026 unless switched
  to à la carte) plus omitted `$0.12 / GB` data and deliverability charges,
  while live SQS docs (`S8`) show payload limits rose from 256 KB to 1 MiB and
  Fair Queues incur dual billing. Undated or unsourced quantitative claims
  trigger blocking `Correction` (`COR`) findings in Pass 0.
- **Convergence loop with deadlock circuit-breaker (`D8326-016`, `P19`):**
  `rfc-reviewer` loops until zero `OBJ`, zero `COR` and zero unresolved `RISK`
  or `REC` findings remain, superseding the optional two-round cap
  (`D7141-086`, `REQ-PRC-012`) under `P19`. Combining Rust's no-squash delta
  rule (`S12`), IESG's on-disk clearing rule (`S18`), DACI's single Approver
  (`S13`) and RFC 2026's escalation path (`S20`) halts spinning after two
  consecutive author rounds on the same open ID or three non-decreasing rounds.
- **CI-checked PR gate and crisp role boundaries:** Wiring `## RFC review`
  parsing in `tools/ci/src/pr-body.ts` and enforcement in
  `tools/md-lint/src/pr-review-check.ts` (`S23`) mirrors Henderson's CI fitness
  functions (`S16`) and Oxide's metadata checks (`S11`), verifying `SUBAGENTS:`
  execution proof alongside zero blockers and zero unresolved feedback.

## 2. Method and capture audit

Every web URL (`S1` to `S20`) was read on `2026-12-22` in real headless Google
Chrome via viewsesh's pinned `playwright@1.65.1` (`chromium.launch({ channel:
'chrome', headless: true })`, isolated ephemeral profile, `RFI 8326-20`). All
twenty web pages returned HTTP `200`:

- **Seed guide and companion `sph.sh` articles (`S1` to `S6`):** Full article
  text captured (`S5` and `S6` redirected to trailing-slash URLs). `S1` and
  `S3` carry `2025-09-08` publish metadata with inline 2026 edits (SES à la
  carte wording in `S1`, May 2026 Teams updates in `S3`).
- **AWS references cited by `S1` (`S7` to `S9`):** `S7` and `S9` rendered in
  full. On `S8` (`aws.amazon.com/sqs/pricing/`), the Free Tier and metering
  table rendered while the dynamic regional dollar-rate widget did not; `S8` is
  cited strictly for rendered request metering, 1 MiB chunking and Fair Queue
  rules.
- **Industry RFC, ADR, DACI and IETF standards (`S10` to `S20`):** Clicking the
  CSS-hidden `Instructions` tab on `S13` (Atlassian DACI) recovered 5,792
  hidden characters. GitHub redirects were pinned to commit SHAs
  (`REQ-DOC-004`): `rust-lang/rfcs` `21abb49e2d1942abb598e0d0182a8683e1098193`
  (`S12`) and `architecture-decision-record/architecture-decision-record`
  `0df435f000456d3919d121975f24f4341bc6d1fd` (`S16`).

## 3. Contemporary RFC and design-doc review standards

Across industry practice, effective RFC review pairs lightweight pre-review
framing with strict, traceable resolution gates before implementation hardens
wrong assumptions (`S10`: "Early identification of design issues when making
changes is still cheap.").

### 3.1 Cross-source comparison

| Source | Primary artifact | Review stages | Blocking vs. non-blocking model | Convergence and escalation | Key checks for `rfc-reviewer` |
| --- | --- | --- | --- | --- | --- |
| `S1`, `S2` (`sph.sh`) | Principal technical RFC | Narrow pre-review -> time-boxed review -> 3-way thread resolution -> Approver call -> amendments | Every thread resolved by edit, written decline, or Open Question with owner + deadline; single DACI Approver | Approver rules after threads resolve, recording overruled objections and revisit conditions | Four-question Summary, tracked pain metrics, plausible Non-Goals, redoable cost arithmetic, SLO vs. alert split, isolated AI persona sweeps |
| `S3`, `S4` (`sph.sh`) | Production gap audit and docs-as-infra | Signal vs. Drift diff; deterministic PR checks + scheduled link check | Unreasoned divergence defaults to drift; frontmatter/internal links block PRs | Revert system or amend RFC with evidence; DORA 34% vs. 750% CI multiplier | Availability math, external/OS ceilings, 1-in-6 fat-tail schedule risk, safe online migrations, bounded resource paths |
| `S5`, `S6` (`sph.sh`) | Architecture and failure debugging | Concrete baseline and multi-subsystem cascade postmortem | Hard bounds on every unbounded path; cheap rejections before expensive work | 4-level observability hierarchy (User Impact -> Service Health -> Infra -> External) | Idempotency, crash-window honesty, erasure vs. audit trail reconciliation, synchronous escaping, admission control |
| `S10` (Google) | Design doc (1–3 pp mini; 10–20 pp full) | Peer rapid iteration -> wider async/panel review -> update pre-ship | Privacy and security are mandatory launch gates; avoid heavy committees | Consensus when major design shifts become unlikely | Objective context, plausible Non-Goals, honest Alternatives, cross-cutting concerns, 5-question triage |
| `S11` (Oxide RFD 1) | AsciiDoc RFD in Git PR | 6-state machine: `prediscussion` -> `ideation` -> `discussion` -> `published` -> `committed`/`abandoned` | Constructive norms; author selects accepted edits; never merge unread | Owner-timed merge (3–5 business day guideline); retained PR link | Viable options + drawbacks, data/benchmark rationale, CI-enforced metadata |
| `S12` (Rust RFCs) | Markdown RFC PR | Scope gate -> pre-RFC -> PR + shepherd -> FCP motion + sign-off -> 10-day FCP | Routine comments vs. substantial new FCP arguments | Summary comment -> unanimous sign-off -> 10-day FCP; offline talks summarized on PR | Motivation, design impact, honest drawbacks, tracking issue, no mid-review squash/rebase |
| `S13` (DACI) | Shared DACI doc | 8-step play (`Instructions` tab): prep -> Driver -> Approver/Contributors -> frame -> spar -> call | Strictly one `Approver` decides; `Contributors` advise without vote | Single Approver breaks consensus deadlock by due date | Upfront Decision Factors, Relevant Data, tabular Options Considered |
| `S14`–`S16` (ADRs) | Markdown ADR + CI guardrails | `proposed` -> `accepted` -> `deprecated`/`superseded`; 1-mo AAR + annual review (`S16`) | Stage gate requires all comments addressed; `ADR Guard` fails PR without ADR/waiver | Priority order; multi-agent Devil's Advocate (`wise-men-flash`) | Value-neutral Context, active-voice Decision, Consequences, measurable ASR (`S15`), CI fitness functions (`S16`) |
| `S17`–`S20` (IETF) | Internet-Draft -> RFC / BCP | WG -> Shepherd -> Directorates -> IESG `DISCUSS` -> Last Call -> RFC Editor | 12 explicit blocking `DISCUSS` Criteria vs. 11 non-blocking Non-Criteria (`S18`); technical show-stoppers vs. preferences (`S19`) | Rough consensus = all issues addressed, not necessarily accommodated (`S19`); appeals (`S20`) | Implementability, unambiguity, interop, security, ops, formal syntax, zero known omissions (`S20`), clear blocker only after revision lands (`S18`) |

### 3.2 Key lessons for viewsesh

1. **Formalize blocking versus non-blocking criteria (`S18`, `S19`):** IESG's
   `DISCUSS` policy (`S18`) states "Accordingly, DISCUSSes should be used
   sparingly." and codifies twelve valid blocking criteria (impossible to
   implement, ambiguity blocking understanding or interoperability, scalability
   or deployment harm, serious security holes, operational neglect, unexplained
   architectural principle violations, formal-grammar/checklist defects,
   missing normative references, process failures) alongside eleven explicit
   non-criteria (preference between sound designs, style/copy-editing nits,
   unfiltered pastes, vague IOU blockers, demanding base-spec rewrites during
   minor edits, and raising endless new blockers on unchanged text).
2. **Require explicit engagement without forcing capitulation (`S1`, `S2`,
   `S19`):** RFC 7282 (`S19`) emphasizes "Lack of disagreement is more
   important than agreement" and establishes that rough consensus requires every
   raised issue to be honestly considered and addressed, not necessarily
   accommodated — prohibiting both silent ignores and fatigue capitulation.
   `S1` and `S2` operationalize this with three mandatory author dispositions
   per comment (change the RFC, explain why not with technical rationale, or
   move to Open Questions with an owner and deadline).
3. **Verify quantitative claims against dated live sources (`S1`, `S7` to
   `S9`):** `S1` observes "A cost line helps reviewers only when they can redo
   the arithmetic." Auditing `S1`'s September 2025 SES estimate (`$0.10/1,000`)
   against live AWS SES pricing (`S9`, updated `2026-12-16`) showed a **+60%
   default overrun** (`$0.16/1,000` Essentials default effective July 21, 2026)
   plus omitted `$0.12/GB` data and deliverability add-ons, while `S8` confirms
   1 MiB SQS chunking (16 requests) and dual Fair Queue billing and `S7` exposes
   redrive/DLQ clock hazards.
4. **Isolate perspectives to avoid anchoring and context decay (`S1`, `S16`,
   `S18`):** `S1` recommends distinct persona sweeps before human review under
   zero LLM-invented numbers and zero approval authority (`S13`: "they have a
   voice, but not a vote."), while `S16` highlights multi-agent Devil's
   Advocate (`wise-men-flash`) and `S18` organizes review by orthogonal
   directorates. Running six passes sequentially inside one agent context
   violates this isolation and degrades later passes.
5. **Pair structured review with CI fitness functions (`S4`, `S11`, `S16`):**
   `S2` warns "A template without a process produces documents that sit in
   review indefinitely.", and `S16` states "A decision record documents the
   decision, while a fitness function assures the decision." — directly
   justifying viewsesh's CI-checked `## RFC review` gate (`D8326-016`).

## 4. Optimal placement of the Ambiguity and EARS Verifiability lens

Three placements were evaluated for **Pass 0 (Specification Precision, Evidence
and EARS Verifiability)** (untestable adjectives, measurement boundaries,
dated arithmetic, `RFC-0000` EARS/proof tags, `D40ff-008` failure actions and
Proposed `RFC-0038` Stage 2 oracle determinacy):

| Option | Strengths | Failure modes | Verdict |
| --- | --- | --- | --- |
| **A: Isolated Pass 0 Pre-Gate Subagent -> Parallel Domain Subagents** | Audits every `REQ-*` row across all sections before specialist fan-out; stops speculative domain fan-out only on pervasive ambiguity while passing localized findings forward; keeps specialist contexts lean and unanchored. | Domain-emergent ambiguities may surface during specialist passes — mitigated by allowing Passes 1 to 4 to tag `[ambiguity]`/`[ears]` `COR` findings. | **Adopted** |
| **B: Folded into Pass 1/2** | Fewer passes. | Leaves Security, Privacy, Forensic Integrity and Operability `REQ-*` rows without dedicated oracle verification; dilutes architectural critique. | Rejected |
| **C: Final Pass After Domain Passes** | Sees all domain comments first. | Forces parallel domain subagents to reason over undefined terms; maximizes convergence latency when final pass invalidates earlier feedback. | Rejected |

## 5. Adversarial critique of Draft PR `#417` and Keep / Drop / Replace rulings

Auditing Draft PR `#417` (`S24`) and the commander's original five-pass example
against `S1` to `S20` and viewsesh's actual domain (`P1` to `P24`) exposed
three structural defects: (1) monolithic single-agent execution of all six
passes in one context window, (2) uncritical adoption of cloud-SaaS /
AI-platform boilerplate irrelevant to an offline local legal-provenance
transcript viewer, and (3) a six-code taxonomy squeezed into five verdict
counters. Every design element is ruled explicitly below:

| Element | Draft PR `#417` / original example | Ruling | Redesigned v2.0 design and evidence basis |
| --- | --- | --- | --- |
| Execution topology | One monolithic agent running 6 passes sequentially | **Replace** | Lean `rfc-reviewer` **orchestrator** dispatches isolated, read-only pass **subagents** (Pass 0 pre-gate -> Passes 1–4 parallel fan-out), then owns consolidation, deduplication, conflict resolution, anti-bikeshed filtering, Round `2+` targeted re-verification and final verdict emission (`S1`, `S16`, `S18`, `P22`, `P23`, commander 2026-12-21). Explicit `sequential-fallback` only when a harness physically cannot nest (`P24`). |
| Pass 0 Pre-Gate | Pass 0 (Ambiguity, Measurement Boundaries, EARS Verifiability) | **Keep (isolated subagent)** | Runs first as an independent read-only subagent with narrow spec context (`RFC-0000`, Proposed `RFC-0038`, target RFC). Short-circuits with `VERDICT: needs-author` solely on pervasive ambiguity (`S1`, `S8`/`S9`, `S18` §3.1). |
| 5 passes × 3 fixed personas (15 cells) | Fixed `Users` / `Developers` / `AI Agents` sub-bullets inside every pass | **Replace** | Replace with **4 orthogonal, viewsesh-grounded parallel specialist subagents** (Pass 1 Problem/Scope/UX/Alternatives; Pass 2 Architecture/Data/Interfaces/Bounds; Pass 3 Security/Hostile-Input/Privacy/Forensic-Integrity; Pass 4 Operability/Rollout/Migration/Verification). Each pass evaluates affected actors (Users, Developers, AI Agents) where actually impacted rather than filling empty grid cells (`S2`, `S18`, `P1`–`P24`). |
| Cloud-SaaS / AI-Act boilerplate | `GDPR/CCPA`, `consent`, `Regulatory AI Act`, `Algorithmic Transparency`, `Rate Limits`, `Prometheus alert cardinality` | **Drop** | viewsesh is an offline local Electron + CLI legal-provenance transcript viewer (`P4` zero telemetry, network = GitHub Releases updates only; local bundled embeddings). Replace with viewsesh's real invariants: `P4` offline/zero-telemetry, `P6`/`P7` byte-for-byte custody and offline verify, `P9` preservation/secret reporting, `P10` hostile transcript and prompt-injection isolation, `P11` public-repo/SHA-256 log hygiene, `P13` OSS/30-day pins, `D7141-038` legal-claim bounds and Proposed `RFC-0022` engineering API caps. |
| 6-code taxonomy (`OBJ`/`COR`/`CON`/`RED`/`SUG`/`CRT`) | 6 codes squeezed into 5 counters (`SUGGESTIONS-CRITIQUES`) | **Replace (simplify to 4 codes)** | Four orthogonal codes matching exact operational dispositions: **`OBJ`** (blocking design/authority/invariant flaw -> `Fixed` or `Ruled`), **`COR`** (blocking factual/EARS/arithmetic/citation defect -> `Fixed`), **`RISK`** (operational/migration/scale risk -> `Fixed` or `Residual risk recorded` with owner + trigger), and **`REC`** (pivot/alternative/improvement/critique -> `Fixed`/`Adopted`, `Answered` with written technical rationale, or `Deferred` to tracked issue/open question) (`S1`/`S2`, `S18`, `S19`). Eliminates `RED`/`SUG`/`CRT` bikeshedding and aligns codes 1:1 with verdict counters. |
| Convergence loop and deadlock breaker | Loop until 0 blockers and 0 unresolved feedback; halt at `origin + 2` or 3 non-decreasing rounds | **Keep (with targeted fan-out)** | Preserves `D8326-016` convergence overriding `D7141-086`/`REQ-PRC-012` under `P19`. On Round `2+`, orchestrator audits the Disposition Ledger and dispatches targeted verification subagents only for passes with open or modified findings (`S12`, `S13`, `S18` §4, `S20`). |
| CI-checked `## RFC review` PR gate | `pr-body.ts` + `pr-review-check.ts` + mechanical exemption | **Keep & harden** | Aligns counters to `OBJECTIONS`, `CORRECTIONS`, `RISKS`, `RECOMMENDATIONS`, `UNRESOLVED-FEEDBACK`, adds `SUBAGENTS:` execution proof (`<n> dispatched, <n> completed` or `sequential-fallback`), enforces `REQ-HRN-071` rejection diagnostics, and verifies mechanical exemptions against git diff (`S11`, `S16`, `P8`). |
| Disjoint role boundaries | Separate from `rfc-writer`, `doc-reviewer`, `compliance-verifier`, `code-reviewer` | **Keep** | Preserves zero duplication across viewsesh's five review/authoring roles (`P17`, `P18`, `P23`). |

## 6. Redesigned subagent-orchestrating `rfc-reviewer` architecture

### 6.1 Non-overlapping reviewer boundaries (`P17`, `P18`, `P23`)

| Role | Canonical source | Owns | Leaves to sibling roles |
| --- | --- | --- | --- |
| `rfc-writer` | `agents/prompts/rfc-writer.md` | Authoring/amending RFCs and maintaining the Disposition Ledger | Never self-reviews (`P18`, `D7141-016`) |
| `doc-reviewer` | `agents/prompts/doc-reviewer.md` | Markdown standards, line wrap, links, concision, duplication, in-place cosmetic fixes (`D7141-049`) | Technical design, EARS testability, trade-offs |
| `compliance-verifier` | `agents/prompts/compliance-verifier.md` | Mechanical repo-wide compliance (`D*`, `P1`–`P24`, template order, frozen IDs, `RFC-0021`, budgets, `REQ-HRN-070`/`071`/`073`) | Multi-pass technical critique and comment-resolution loops |
| `rfc-reviewer` | `agents/skills/rfc-reviewer/SKILL.md`, `agents/profiles/rfc-reviewer.md`, `agents/prompts/rfc-reviewer.md` | Independent, read-only orchestrator dispatching Pass 0 + Passes 1–4 subagents, consolidating/filtering findings, auditing Round `2+` Disposition Ledgers and emitting CI-checked `## RFC review` verdicts | File edits (`rfc-writer`), Markdown cosmetics (`doc-reviewer`), code/test diff review (`code-reviewer`), RFC acceptance (`D7141-071`) |
| `code-reviewer` | `agents/prompts/code-reviewer.md` | Stage 4 tests-first diff review, `Subject` proof classification, `REVIEW.md` invariants | Pre-implementation RFC design review |

### 6.2 Orchestrator and subagent flow

1. **Orchestrator intake:** Read target RFC(s), `rfcs/0000-rfc-process.md` and
   `docs/design-principles.md`.
2. **Pass 0 Pre-Gate subagent (isolated, read-only):** Audits EARS precision,
   measurement boundaries, dated arithmetic, proof tags, `D40ff-008` failure
   actions and Stage 2 oracle determinacy. If pervasive ambiguity prevents
   evaluation without guessing, orchestrator stops with `VERDICT: needs-author`
   (`PASSES: 0`).
3. **Passes 1–4 parallel specialist subagents (isolated, read-only):**
   Orchestrator fans out four independent subagents with disjoint domain focus
   and narrow authority lists (zero cross-pass anchoring).
4. **Orchestrator consolidation and anti-bikeshed filter:** Deduplicates
   overlapping findings, resolves cross-pass conflicts via `P1`–`P24`/`P19`,
   drops or demotes IESG Non-Criteria (`S18` §3.2: style nits -> `doc-reviewer`,
   preferences -> `REC`, zero vague IOUs), assigns canonical stable IDs
   `R<origin-round>-<OBJ|COR|RISK|REC>-<NN>`, and emits the CI-checked
   `## RFC review` verdict block including `SUBAGENTS:`.
5. **Round `2+` targeted verification:** Orchestrator verifies the author's
   Disposition Ledger and dispatches targeted verification subagents only for
   passes with open or modified findings, clearing blockers only after on-disk
   verification (`S18` §4, `P8`).

## Sources

- S1: Ayhan Sipahi, [How to Write an Effective RFC: A Guide for Engineers][s1],
  `sph.sh`, published `2025-09-08` (contains post-publish edits through 2026),
  read `2026-12-22`, method: `real browser: headless Google Chrome via pinned
  playwright@1.65.1, isolated profile`.
- S2: Ayhan Sipahi,
  [How to Write a Technical RFC: Section-by-Section Guide][s2], `sph.sh`,
  published `2025-09-08`, read `2026-12-22`, method: `real browser: headless
  Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S3: Ayhan Sipahi, [From RFC to Production][s3],
  `sph.sh`, published `2025-09-08` (contains updates through May 2026), read
  `2026-12-22`, method: `real browser: headless Google Chrome via pinned
  playwright@1.65.1, isolated profile`.
- S4: Ayhan Sipahi, [Documentation as Infrastructure][s4],
  `sph.sh`, published `2025-09-04`, read `2026-12-22`, method: `real browser:
  headless Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S5: Ayhan Sipahi, [Building a Scalable User Notification System][s5],
  `sph.sh`, published `2025-09-08`, read `2026-12-22`, method: `real browser:
  headless Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S6: Ayhan Sipahi, [Debugging Notification Delivery Failures at Scale][s6],
  `sph.sh`, published `2025-09-08`, read `2026-12-22`, method: `real browser:
  headless Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S7: Amazon Web Services, [Using dead-letter queues in Amazon SQS][s7],
  AWS Documentation, undated (`latest` Developer Guide), read `2026-12-22`,
  method: `real browser: headless Google Chrome via pinned playwright@1.65.1,
  isolated profile`.
- S8: Amazon Web Services, [Amazon SQS pricing][s8],
  AWS, updated `2026-12-16` (dynamic regional dollar-rate table did not render
  in headless DOM; cited only for rendered Free Tier, metering, 1 MiB chunking
  and Fair Queue rules), read `2026-12-22`, method: `real browser: headless
  Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S9: Amazon Web Services, [Amazon SES pricing][s9]
  (HTML `<title>`: `Pricing`), AWS, updated `2026-12-16` (Essentials default
  effective `2026-07-21`), read `2026-12-22`, method: `real browser: headless
  Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S10: Malte Ubl, [Design Docs at Google][s10],
  Industrial Empathy, published `2020-07-06`, read `2026-12-22`, method: `real
  browser: headless Google Chrome via pinned playwright@1.65.1, isolated
  profile`.
- S11: Jess Frazelle and Bryan Cantrill, [RFD 1 Requests for Discussion][s11],
  Oxide Computer Company, updated `2026-12-21` (state `PUBLISHED`), read
  `2026-12-22`, method: `real browser: headless Google Chrome via pinned
  playwright@1.65.1, isolated profile`.
- S12: The Rust Project, [Rust RFCs (`README.md`)][s12],
  GitHub `rust-lang/rfcs`, commit `21abb49e2d1942abb598e0d0182a8683e1098193`,
  undated, read `2026-12-22`, method: `real browser: headless Google Chrome via
  pinned playwright@1.65.1, isolated profile`.
- S13: Atlassian, [DACI: A Decision-Making Framework][s13],
  Atlassian Team Playbook, undated (including click-expanded `Instructions`
  tab), read `2026-12-22`, method: `real browser: headless Google Chrome via
  pinned playwright@1.65.1, isolated profile`.
- S14: Michael Nygard, [Documenting Architecture Decisions][s14],
  Cognitect, published `2011-11-15`, read `2026-12-22`, method: `real browser:
  headless Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S15: GitHub `adr` organization, [Home - Architectural Decision Records][s15],
  `adr.github.io`, undated (entries through `2026-03-10`), read `2026-12-22`,
  method: `real browser: headless Google Chrome via pinned playwright@1.65.1,
  isolated profile`.
- S16: Joel Parker Henderson and contributors,
  [Architecture decision record][s16], GitHub
  `architecture-decision-record/architecture-decision-record`, commit
  `0df435f000456d3919d121975f24f4341bc6d1fd`, undated, read `2026-12-22`,
  method: `real browser: headless Google Chrome via pinned playwright@1.65.1,
  isolated profile`.
- S17: Internet Engineering Task Force (Brian Carpenter and Greg Wood),
  [Informal guide to IETF process documents][s17],
  IETF, revision `2026-08-04`, read `2026-12-22`, method: `real browser:
  headless Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S18: Jon Peterson and Internet Engineering Steering Group,
  [DISCUSS Criteria in IESG Review][s18], IETF Datatracker
  (`statement-iesg-discuss-criteria-in-iesg-review-20140507-01`), published
  `2014-05-07` (metadata updated `2025-04-23`), read `2026-12-22`, method:
  `real browser: headless Google Chrome via pinned playwright@1.65.1, isolated
  profile`.
- S19: Pete Resnick, [RFC 7282: On Consensus and Humming in the IETF][s19],
  IETF, published `2014-06`, read `2026-12-22`, method: `real browser: headless
  Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S20: Scott O. Bradner,
  [RFC 2026: The Internet Standards Process -- Revision 3][s20], IETF (`BCP 9`),
  published `1996-10`, read `2026-12-22`, method: `real browser: headless
  Google Chrome via pinned playwright@1.65.1, isolated profile`.
- S21: `rfcs/0000-rfc-process.md`, `rfcs/0005-agent-harness.md`,
  `rfcs/0015-agentic-development.md`, `rfcs/0016-change-delivery-lifecycle.md`,
  `rfcs/0021-developer-experience-and-releases.md` and
  `rfcs/0038-tdd-and-verification.md` at `e7935921`.
- S22: `docs/decisions.md` and `docs/design-principles.md` at `e7935921`, plus
  commander session 8326 rulings `D8326-016` and `D8326-017` and 2026-12-21
  subagent-orchestration feedback.
- S23: `agents/prompts/doc-reviewer.md`,
  `agents/prompts/compliance-verifier.md`, `agents/prompts/code-reviewer.md`,
  `agents/prompts/rfc-writer.md`, `tools/agent-sync/src/sync.ts`,
  `tools/ci/src/pr-body.ts` and `tools/md-lint/src/pr-review-check.ts` at
  `e7935921`.
- S24: Draft PR `#417` (`M8326-021-rfc-reviewer-skill-and-agent`) baseline
  artifacts (`docs/research/8326-21-rfc-reviewer.md` v1.0,
  `agents/skills/rfc-reviewer/SKILL.md`, `agents/prompts/rfc-reviewer.md`),
  inspected `2026-12-22` as adversarial redesign evidence.

[std]: ../../rfcs/0021-developer-experience-and-releases.md#sources-standard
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
