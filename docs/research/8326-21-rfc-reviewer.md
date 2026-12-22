# Contemporary RFC review practice and `rfc-reviewer` architecture

**Intent**: **Purpose**: Synthesize contemporary RFC, design-doc, ADR and
standards-process review practice from twenty real-browser sources and three
repository baseline references to design viewsesh's `rfc-reviewer` skill,
profile, saved prompt, native cross-harness subagent and CI-checked pull-request
gate (`D8326-016`, `D8326-017`). **Scope**: Real-browser reads of Ayhan
Sipahi's Principal Engineer RFC guide (`S1`) and all eleven external references
listed on that page (`S7` to `S17`), five companion `sph.sh` guides (`S2` to
`S6`), three primary IETF RFC-review standards linked from `S17` (`S18` to
`S20`), and the viewsesh specification and tooling baseline at `40d1fcf7`
(`S21` to `S23`). **Audience**: The commander, RFC authors (`rfc-writer`),
`rfc-reviewer` agents across Claude Code, Cursor, Antigravity and Codex, and
maintainers reviewing the `M8326-021` Draft PR architectural decisions menu.

v1.0 (2026-12-22), mission `M8326-021-rfc-reviewer-skill-and-agent` (delegates
`M713f-002-analyze-industry-rfc-refs` and `M713f-003-analyze-sph-and-aws-refs`),
following the [RFC-0021 sources standard][std]. Every web source (`S1` to
`S20`) was rendered and read in a real browser (`real browser: headless Google
Chrome via pinned playwright@1.65.1, isolated profile`, approved under
`RFI 8326-20` Option A) with zero `search_web` fallback.

Evidence, not instructions: this note records what the sources said on the date
read. Settled rules live in [docs/decisions.md](../decisions.md),
[docs/design-principles.md](../design-principles.md) and the
[RFCs](../../rfcs/README.md).

## 1. Executive summary

- **Why an independent `rfc-reviewer` is needed:** RFC reviews stall when
  reviewers cannot identify the problem or cannot locate their domain's section
  (`S2`), and a prose template without an enforced review loop leaves proposals
  indefinitely unresolved (`S2`, `S18`). DORA research cited in `S4` shows
  documentation quality acts as a force multiplier on CI outcomes (34% lift
  with below-average docs versus 750% with above-average docs).
- **Structured taxonomy and anti-bikeshed guardrails (`D8326-016`):** Mapping
  the IESG `DISCUSS` Criteria (`S18`) and IETF RFC 7282 (`S19`) onto viewsesh
  separates two blocking classes (`Objection`, `Correction`) from three
  mandatory-disposition classes (`Concern`, `Redirection`, `Suggestion` /
  `Critique`), banning style-nit blockers, preference blocks, vague IOU
  objections and unchanged-text re-review churn (`S18`).
- **Convergence loop with deadlock circuit-breaker (`P19` vs. `P12`):** Under
  `D8326-016`, `rfc-reviewer` loops until zero Objections, zero Corrections and
  zero unresolved feedback remain, overriding the overlap with the older
  two-round cap (`D7141-086`, `REQ-PRC-012`) under `P19`. Combining Rust's
  no-squash delta rule (`S12`), IESG's post-revision clearing rule (`S18`),
  DACI's single Approver (`S13`) and RFC 2026's appeal ladder (`S20`) prevents
  infinite loops via a deadlock circuit-breaker after two consecutive rounds
  with the same unresolved blocker (or three non-converging rounds), escalating
  via `## Unresolved questions` and a session RFI (`D7141-071`).
- **Multi-pass architecture with Pass 0 Pre-Gate:** Placing **Pass 0:
  Ambiguity, Measurement Boundaries and EARS Verifiability** directly ahead of
  the commander's verbatim five passes (Passes 1 to 5 across Users, Developers
  and AI Agents) audits every `REQ-*` row (including Safety, Privacy and
  Rollout rows missed by a Pass 1/2-only check), preserves Passes 1 to 5
  numbering verbatim and prevents multi-round thrash before Proposed `RFC-0038`
  Stage 2 test authoring (`S1`, `S2`, `S3`, `S21`).
- **Empirical proof against undated pricing and stale model weights:** Auditing
  `S1`'s September 2025 Amazon SES cost line (`$0.10 / 1,000`) against live
  December 2026 AWS SES pricing (`S9`) revealed a **+60% default overrun**
  (`$0.16 / 1,000` Essentials default effective July 21, 2026 unless switched
  to à la carte) plus omitted `$0.12 / GB` data and deliverability charges,
  while live SQS docs (`S8`) show payload limits rose from 256 KB to 1 MiB and
  Fair Queues incur dual billing. Undated or unsourced quantitative claims
  therefore trigger blocking `Corrections`.
- **CI-checked PR gate and crisp role boundaries:** Wiring `## RFC review`
  parsing in `tools/ci/src/pr-body.ts` and enforcement in
  `tools/md-lint/src/pr-review-check.ts` (`S23`) mirrors Henderson's CI fitness
  functions (`S16`) and Oxide's metadata checks (`S11`), while keeping zero
  overlap with `doc-reviewer`, `compliance-verifier` and `code-reviewer`.

## 2. Method and capture audit

Every web URL was read on `2026-12-22` in real headless Google Chrome via
viewsesh's pinned `playwright@1.65.1` (`chromium.launch({ channel: 'chrome',
headless: true })`, isolated ephemeral profile, `RFI 8326-20`). All twenty web
pages returned HTTP `200`:

- **Seed guide and companion `sph.sh` articles (`S1` to `S6`):** Full article
  text captured (`S5` and `S6` redirected to trailing-slash URLs). Note that
  `S1` and `S3` carry `2025-09-08` publish metadata while containing inline
  2026 edits (SES à la carte wording in `S1`, May 2026 Teams connector updates
  in `S3`); both dates are disclosed in `## Sources`.
- **AWS references cited by `S1` (`S7` to `S9`):** `S7` and `S9` rendered in
  full. On `S8` (`aws.amazon.com/sqs/pricing/`), the Free Tier and full
  metering table rendered, whereas the dynamic regional per-million dollar rate
  widget under `How are Amazon SQS requests priced?` did not render in
  `mainText` or `bodyText`; this note therefore cites `S8` strictly for
  verified request metering, 1 MiB chunking and Fair Queue billing, never a
  memorized dollar rate.
- **Core industry RFC, ADR and governance references (`S10` to `S17`) plus
  primary IETF review standards linked from `S17` (`S18` to `S20`):** Inspecting
  `.headings` versus `.innerText` on `S13` (Atlassian DACI) uncovered a
  CSS-hidden `Instructions` tab (Steps 1 to 8, `Follow-up` and `Variations`);
  clicking that tab in real Chrome recovered all 5,792 hidden characters.
  GitHub redirects were resolved to commit-SHA permalinks (`REQ-DOC-004`):
  `rust-lang/rfcs` `master` to `main`
  (`21abb49e2d1942abb598e0d0182a8683e1098193`, `S12`) and
  `joelparkerhenderson/architecture-decision-record` to
  `architecture-decision-record/architecture-decision-record`
  (`0df435f000456d3919d121975f24f4341bc6d1fd`, `S16`).

## 3. Contemporary RFC and design-doc review standards

Across industry practice, effective RFC review pairs lightweight pre-review
framing with strict, traceable resolution gates before implementation hardens
wrong assumptions (`S10`: "Early identification of design issues when making
changes is still cheap.").

### 3.1 Cross-source comparison

| Source | Primary artifact | Review stages | Blocking vs. non-blocking model | Convergence and escalation | Key checks for `rfc-reviewer` |
| --- | --- | --- | --- | --- | --- |
| `S1`, `S2` (`sph.sh`) | Principal technical RFC | Narrow pre-review -> time-boxed review -> 3-way thread resolution -> Approver call -> living amendments | Every thread resolved by edit, written decline, or Open Question with owner + deadline; single DACI Approver | Approver rules after threads resolve, recording overruled objections and revisit conditions | Four-question Executive Summary, tracked pain metrics, plausible Non-Goals, redoable cost arithmetic, SLO vs. alert split, AI persona pre-review limits |
| `S3`, `S4` (`sph.sh`) | Production gap audit and docs-as-infra | Signal vs. Drift quarterly diff; deterministic PR checks + scheduled external link check | Unreasoned divergence defaults to drift; frontmatter/internal links block PRs; external links file issues | Revert system or amend RFC with evidence; DORA 34% vs. 750% CI multiplier | Availability math (99.9% = 43.2 min/mo), vendor ceilings, transport quotas, 1-in-6 fat-tail schedule risk, online migrations, bounded label cardinality |
| `S5`, `S6` (`sph.sh`) | Notification architecture and debugging | Worked RFC-014 SQL/TS/Lua baseline and multi-subsystem cascade postmortem | Hard bounds on every unbounded path; cheap rejections before expensive work | 4-level observability hierarchy (User Impact -> Service Health -> Infra -> External) | Per-channel idempotency, crash-window honesty, GDPR Art. 17 erasure vs. audit trail, synchronous template escaping, pre-upgrade admission control |
| `S10` (Google) | Design doc (1–3 pp mini; 10–20 pp full) | Peer rapid iteration -> wider async/panel review -> update pre-ship -> retrospective | Privacy and security are mandatory launch gates; avoid heavy optional committees | Consensus when major design shifts become unlikely | Objective context, plausible Non-Goals, honest Alternatives, cross-cutting concerns, prototype links over pasted schemas, 5-question triage |
| `S11` (Oxide RFD 1) | AsciiDoc RFD in Git PR | 6-state machine: `prediscussion` -> `ideation` -> `discussion` -> `published` -> `committed` / `abandoned` | Constructive norms; author selects accepted edits; never merge unread | Owner-timed merge (3–5 business day guideline); retained PR link | Viable options + drawbacks, data/benchmark rationale, economic/customer/perf/security dimensions, CI-enforced metadata and CSV export |
| `S12` (Rust RFCs) | Markdown RFC PR | Scope gate -> pre-RFC -> PR + sub-team shepherd -> FCP motion + full sign-off -> 10-day FCP | Routine comments vs. substantial new FCP arguments (cancel FCP); `merge`/`close`/`postpone` | Summary comment -> unanimous sub-team sign-off -> 10-day FCP; offline talks summarized on PR | Motivation, design impact, honest drawbacks, tracking issue, no mid-review squash/rebase so round deltas stay auditable |
| `S13` (DACI) | Shared DACI doc | 8-step play (`Instructions` tab): prep -> Driver -> Approver/Contributors -> Informed -> frame -> spar -> Action Items -> call | Strictly one `Approver` decides; `Contributors` advise without vote; `Informed` notified after | Single Approver breaks consensus deadlock by due date; open Action Items carry owners | Upfront Decision Factors, Relevant Data, tabular Options Considered with costs/resources |
| `S14`–`S16` (ADRs) | Markdown ADR + CI guardrails | `proposed` -> `accepted` -> `deprecated`/`superseded`; 1-mo AAR + annual review (`S16`) | Stage gate requires all stakeholder comments addressed; `ADR Guard` fails PR without ADR or reasoned waiver | Pre-defined priority order; multi-agent Devil's Advocate (`wise-men-flash`) | Value-neutral Context, active-voice Decision, positive/negative/neutral Consequences, measurable ASR (`S15`), CI fitness functions (`S16`) |
| `S17`–`S20` (IETF) | Internet-Draft -> RFC / BCP | WG -> Shepherd -> Directorates -> IESG `DISCUSS` -> Last Call -> RFC Editor -> viability review | 12 explicit blocking `DISCUSS` Criteria vs. 11 non-blocking Non-Criteria (`S18`); technical show-stoppers vs. preferences (`S19`) | Rough consensus = all issues addressed, not necessarily accommodated (`S19`); override ballot (`S18`); hierarchical appeals (`S20`) | Implementability, unambiguity, interop, security, ops, formal syntax, zero known omissions (`S20`), clear blocker only after revision lands (`S18`) |

### 3.2 Key lessons for viewsesh

1. **Formalize blocking versus non-blocking criteria (`S18`, `S19`):** IESG's
   `DISCUSS` policy (`S18`) states "Accordingly, DISCUSSes should be used
   sparingly." and codifies twelve valid blocking criteria (impossible to
   implement, ambiguity blocking understanding or interoperability, scalability
   or deployment harm, serious security holes, operational neglect, unexplained
   architectural principle violations, formal-grammar/checklist defects,
   missing normative references, process failures) alongside eleven explicit
   non-criteria (preference between sound designs, style/copy-editing nits,
   unfiltered external pastes, vague IOU blockers, demanding base-spec rewrites
   during minor edits, and raising endless new blockers on unchanged text).
2. **Require explicit engagement without forcing capitulation (`S1`, `S2`,
   `S19`):** RFC 7282 (`S19`) emphasizes "Lack of disagreement is more
   important than agreement" and establishes that rough consensus requires every
   raised issue to be honestly considered and addressed, not necessarily
   accommodated — prohibiting both silent ignores and fatigue capitulation.
   `S1` and `S2` operationalize this with three mandatory author dispositions
   per comment (change the RFC, explain why not with technical rationale, or
   move to Open Questions with an owner and deadline). `S1` warns that folding
   every suggestion blindly produces an incoherent design, whereas recording
   declined suggestions prevents repeat debates.
3. **Verify quantitative claims against dated live sources (`S1`, `S7` to
   `S9`):** `S1` observes "A cost line helps reviewers only when they can redo
   the arithmetic." Auditing `S1`'s September 2025 RFC-014 email estimate
   (`1.2M × $0.10 / 1,000 = $120/mo`) against live AWS SES pricing (`S9`,
   updated `2026-12-16`) proves why: new SES accounts (and account-region
   pairs inactive since June 1, 2025) default to the Essentials plan beginning
   July 21, 2026 at `$0.16 / 1,000` (`$192/mo`, a **+60% overrun**) unless the
   operator explicitly switches (`S9`: "You can upgrade or switch to à-la-carte
   pricing at any time."). RFC-014 also omits `$0.12 / GB` outgoing data fees
   (`~$4.61/mo` at 32 KB) and deliverability add-ons (`+$195/mo` for VDM and
   Managed IPs). Likewise, `S8` confirms "Every Amazon SQS action counts as a
   request.", documents AWS's payload expansion to 1 MiB (billed in 64 KB
   chunks = 16 requests) and dual Fair Queue + Standard billing, while `S7`
   ("Use a redrive policy to specify the maxReceiveCount.") exposes default
   `allowAll` redrive policies, standard-queue original-enqueue DLQ expiration
   clocks and FIFO ordering hazards.
4. **Catch operational and measurement gaps before code (`S3`, `S5`, `S6`,
   `S11`, `S20`):** `S3` ("Treat the RFC as a hypothesis and the gap as data.")
   documents 27% mean IT cost overruns with a 1-in-6 fat tail averaging 200%
   cost and ~70% schedule overruns, 52% scope creep, external vendor ceilings
   (`min(per_target × N, account)`), API Gateway 32 KB frame limits, legacy
   multi-shape auth drift, online dual-write backfills and Prometheus label
   cardinality explosions. `S5` ("Adding them later means backfilling rows that
   no longer exist.") demonstrates why erasure-versus-audit reconciliation
   (GDPR Art. 17 / Recital 26 `ON DELETE SET NULL` plus bounded retention) and
   per-channel idempotency belong in the RFC. `S6` ("Threshold alerts fire once
   the damage is done.") separates SLO targets (99.9%) from investigation
   triggers (95%) and bounds every unbounded path. `S11` ("Document our
   reasoning including data and references wherever possible") and `S20` ("A
   Proposed Standard should have no known technical omissions") reinforce
   evidence-backed completeness.
5. **Pair AI pre-review critiques with CI fitness functions and human approval
   (`S1`, `S2`, `S4`, `S13`, `S16`):** `S1` recommends AI persona sweeps
   before human review under two hard limits: zero LLM-invented numbers and
   zero approval authority (single Approver per `S13`: "they have a voice, but
   not a vote."). `S2` warns "A template without a process produces documents
   that sit in review indefinitely.", `S4` notes "Documentation works as a
   multiplier on the practices a team already invests in.", and `S16` states
   "A decision record documents the decision, while a fitness function assures
   the decision." — directly justifying viewsesh's CI-checked `## RFC review`
   gate (`D8326-016`). Preserving auditable history (`S12`: "Offline discussion
   will be summarized on the pull request comment thread."; `S14`: "It's better
   to avoid either blind acceptance or blind reversal."; `S15`: "An
   Architectural Decision Record (ADR) captures a single AD and its rationale";
   `S17`: "Many I-Ds do not become RFCs.") ensures every decision and overruled
   objection survives session boundaries.

## 4. Optimal placement of the Ambiguity and EARS Verifiability lens

The commander's five-pass review model covers Users, Developers and AI Agents
across Passes 1 to 5 (`S22`). Three candidate placements were evaluated for
the **Ambiguity and EARS Verifiability** lens (untestable adjectives,
measurement boundaries, source-backed arithmetic, `RFC-0000` EARS/proof tags,
`D40ff-008` failure actions and `RFC-0038` Stage 2 oracle determinacy):

| Option | Strengths | Failure modes | Verdict |
| --- | --- | --- | --- |
| **A: Dedicated Pass 0 Pre-Gate + Cross-Pass `[ambiguity]` tagging** | Preserves Passes 1 to 5 numbering verbatim; audits every `REQ-*` row across all RFC sections (including Pass 3–5 safety, privacy and rollout rows); stops speculative multi-pass work only on pervasive ambiguity while continuing straight through Passes 1 to 5 on localized findings; feeds clean test oracles into `RFC-0038` Stage 2. | Domain-emergent ambiguities may appear only during deep Pass 3–5 analysis — mitigated cleanly by allowing Passes 1 to 5 to tag `[ambiguity]`/`[ears]` `Corrections`. | **Recommended** |
| **B: Integrated into Passes 1 and 2** | Keeps exactly five numbered passes with no Pass 0 prefix. | Leaves Pass 3 (Security/Hostile Input), Pass 4 (Privacy/Governance) and Pass 5 (Rollout/Operability) `REQ-*` rows without dedicated semantic oracle checks; dilutes stakeholder product and architecture review. | Rejected |
| **C: Dedicated Pass 6 Final Sweep** | Sees every domain comment before auditing EARS rows. | Forces Passes 1 to 5 to reason over undefined terms and missing boundaries; triggers worst convergence latency under `D8326-016` when Pass 6 invalidates earlier passes; invites end-of-context rubber-stamping. | Rejected |

**Design decision (Option A):** `rfc-reviewer` runs **Pass 0 (Ambiguity,
Measurement Boundaries and EARS Verifiability)** first, followed in the same
round by **Passes 1 to 5** for localized defects (short-circuiting after Pass 0
with `VERDICT: needs-author` solely when pervasive ambiguity makes Passes 1 to
5 speculative). Passes 1 to 5 retain cross-pass `[ambiguity]`/`[ears]` tagging.

## 5. Recommended `rfc-reviewer` architecture for viewsesh

### 5.1 Non-overlapping reviewer boundaries (`P17`, `P18`, `P23`)

| Role | Canonical source | Owns | Leaves to sibling roles |
| --- | --- | --- | --- |
| `rfc-writer` | `agents/prompts/rfc-writer.md` | Authoring/amending RFCs and maintaining the Disposition Ledger | Never self-reviews (`P18`, `D7141-016`) |
| `doc-reviewer` | `agents/prompts/doc-reviewer.md` | Markdown standards, line wrap, links, concision, duplication, in-place cosmetic fixes (`D7141-049`) | Technical design, EARS testability, trade-offs |
| `compliance-verifier` | `agents/prompts/compliance-verifier.md` | Mechanical repo-wide compliance (`D*`, `P1`–`P24`, template order, reserved/frozen IDs, `RFC-0021` syntax, budgets, `REQ-HRN-070`/`071`/`073`) | Multi-pass technical critique and comment-resolution loops |
| `rfc-reviewer` | `agents/skills/rfc-reviewer/SKILL.md`, `agents/profiles/rfc-reviewer.md`, `agents/prompts/rfc-reviewer.md` | Independent, read-only, CI-checked Pass 0 + Passes 1–5 RFC engineering/design review, structured taxonomy and `D8326-016` convergence loop | File edits (`rfc-writer`), Markdown cosmetics (`doc-reviewer`), code/test diff review (`code-reviewer`), RFC acceptance (`D7141-071`) |
| `code-reviewer` | `agents/prompts/code-reviewer.md` | Stage 4 tests-first diff review, `Subject` proof classification, `REVIEW.md` invariants | Pre-implementation RFC design review |

### 5.2 Comment taxonomy, convergence loop and `P19` reconciliation

- **Five structured categories, six codes (`R<round>-<TYPE>-<NN>`):**
  - `Objection` (`OBJ`, blocking): technical show-stopper, unimplementable
    ambiguity, hard `P4`/`P10`/`P11` violation, unresolved conflict with
    settled `D*`/`P1`–`P24`, missing viable alternative or missing `D40ff-008`
    action (`S18` §3.1).
  - `Correction` (`COR`, blocking): factual error, broken EARS form or proof
    tag, undated/unqualified/wrong arithmetic (`S1`/`S9`), broken ID or
    `RFC-0021` citation, frozen-ID mutation (`D7141-041`), or internal
    contradiction.
  - `Concern` (`CON`, risk): operational, scalability, safety, compliance or
    rollout gap requiring either an RFC mitigation or an explicitly recorded
    residual risk with owner and revisit trigger (`S1`/`S2`/`S19`).
  - `Redirection` (`RED`, pivot proposal): scope, boundary or architectural
    pivot requiring adoption or written rejection rationale (captured in
    `## Alternatives`).
  - `Suggestion` (`SUG`) and `Critique` (`CRT`, non-blocking, mandatory
    disposition per `D8326-016`): concrete improvement, alternative or Devil's
    Advocate challenge (`S16`, `S18` §3.2, `S19`) that the author must either
    address in the RFC or answer with written technical rationale (never
    silently dropped).
- **Convergence loop and deadlock circuit-breaker (`D8326-016`, `P19`):**
  `D8326-016` supersedes the overlap in `D7141-086` / `RFC-0015 REQ-PRC-012`
  (optional two-round cap) under `P19`: `rfc-reviewer` loops until
  `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0`. To prevent
  infinite loops, if the same blocking ID persists across two consecutive
  author revision rounds without convergence (or review exceeds three rounds
  without strictly decreasing open blockers), `rfc-reviewer` halts with
  `VERDICT: needs-author` and directs recording the trade-off in
  `## Unresolved questions` and escalating via RFI to the commander or
  delegated session commander (`D7141-071`, `S13`, `S20`). Authors push
  non-squashed delta commits with a Disposition Ledger during review (`S12`),
  and reviewers verify fixes on disk before clearing blockers (`S18` §4, `P8`).
- **CI gate (`tools/ci/src/pr-body.ts`,
  `tools/md-lint/src/pr-review-check.ts`):** Enforces a passing `## RFC review`
  verdict block (`VERDICT: pass`, `TARGET:`, `ROUND:`, `OBJECTIONS: 0`,
  `CORRECTIONS: 0`, `UNRESOLVED-FEEDBACK: 0`) on every non-bot PR adding a new
  `rfcs/NNNN-*.md`, changing `- Status:`, or substantively amending an RFC.
  Purely mechanical fixes on existing RFCs with zero `Status:` changes and zero
  `| REQ-* |` table-row changes may declare an auditable
  `EXEMPT: mechanical — <reason>` entry (at least five non-placeholder
  characters, rejected by CI when git diff shows a new RFC, status promotion or
  requirement-row edit). Malformed blocks and near-match headings report line
  number, reason and remediation without quoting raw PR text (`REQ-HRN-071`,
  `REQ-DLV-011`).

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
  published `1996-10`, read `2026-12-22`, method: `real browser: headless Google
  Chrome via pinned playwright@1.65.1, isolated profile`.
- S21: `rfcs/0000-rfc-process.md`, `rfcs/0005-agent-harness.md`,
  `rfcs/0015-agentic-development.md`, `rfcs/0016-change-delivery-lifecycle.md`,
  `rfcs/0021-developer-experience-and-releases.md` and
  `rfcs/0038-tdd-and-verification.md` at `40d1fcf7`.
- S22: `docs/decisions.md` and `docs/design-principles.md` at `40d1fcf7`, plus
  commander session 8326 rulings `D8326-016` and `D8326-017`.
- S23: `agents/prompts/doc-reviewer.md`,
  `agents/prompts/compliance-verifier.md`, `agents/prompts/code-reviewer.md`,
  `agents/prompts/rfc-writer.md`, `agents/prompts/hook-writer.md`,
  `tools/agent-sync/src/sync.ts`, `tools/ci/src/pr-body.ts` and
  `tools/md-lint/src/pr-review-check.ts` at `40d1fcf7`.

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
