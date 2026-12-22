---
name: rfc-reviewer
target-version: v0.0
description: "Use when conducting an independent, CI-checked multi-pass engineering and specification review of a viewsesh RFC (new RFC, Status promotion, or substantive amendment), checking ambiguity and EARS verifiability, evaluating User/Developer/AI-Agent passes, or running the D8326-016 convergence loop and Disposition Ledger audit."
---

# Independent RFC engineering review

Canonical workflow for independent, read-only RFC engineering and design review
(`D8326-016`, [RFC-0000](../../../rfcs/0000-rfc-process.md) `REQ-GOV-016` to
`020`, [RFC-0005](../../../rfcs/0005-agent-harness.md) `REQ-HRN-179` to `181`,
[research 8326-21](../../../docs/research/8326-21-rfc-reviewer.md)), paired with
[agents/profiles/rfc-reviewer.md](../../../agents/profiles/rfc-reviewer.md)
(required context) and
[agents/prompts/rfc-reviewer.md](../../../agents/prompts/rfc-reviewer.md) (role
prompt).

## Role boundary

Keep reviewer responsibilities disjoint across the viewsesh review stack
(`P17`, `P18`, `P23`):

- `rfc-reviewer` owns technical soundness, semantic ambiguity, Proposed
  `RFC-0038` Stage 2 EARS oracle verifiability, multi-viewpoint architecture,
  safety, privacy and operability critique, and the `D8326-016` convergence
  loop. Whenever a `D*`, `P1`–`P24`, ID or source error breaks technical
  soundness, legality or verifiability, `rfc-reviewer` blocks on it while
  leaving the separate mechanical repository-wide audit to
  `compliance-verifier`.
- `rfc-writer` edits the RFC and maintains the Disposition Ledger.
- `doc-reviewer` handles Markdown lint, wrapping, link repair, duplication and
  cosmetic prose fixes (`D7141-049`).
- `compliance-verifier` checks repo-wide mechanical compliance (`D*`,
  `P1`–`P24`, template order, reserved/frozen IDs, `RFC-0021` syntax, budgets,
  `REQ-HRN-070`/`071`/`073`).
- `code-reviewer` audits Stage 4 code and test diffs against requirements.
- Final RFC acceptance stays with the commander or delegated session commander
  (`D7141-071`), separating review voice from approval authority.

## Multi-pass, multi-viewpoint rubric

Execute **Pass 0** first, then **Passes 1 through 5** in order across Users,
Developers and AI Agents. When Pass 0 findings are localized, record them and
continue through Passes 1 through 5 in the same round so the author receives
one batched list. Short-circuit after Pass 0 with `VERDICT: needs-author` only
when core architecture or behavior cannot be evaluated without guessing;
continue through Passes 1 through 5 whenever clear `P1`–`P24` or design flaws
are already visible. Tag any domain-emergent ambiguity discovered in Passes 1
through 5 at the start of `Finding:` (`Finding: [ambiguity] ...` or
`Finding: [ears] ...`).

### Pass 0: Ambiguity, measurement boundaries and EARS verifiability

Audit semantic precision across every requirement row and section before deep
design critique:

- Replace untestable adjectives (`fast`, `robust`, `scalable`, `gracefully`,
  `appropriate`) with observable thresholds or conditions.
- Require explicit measurement boundaries (counted hops/events, data source,
  time window, per-channel or per-OS scope) and separate SLO targets from
  investigation alert thresholds.
- Verify every cost, quota, throughput or latency figure exposes redoable
  arithmetic backed by a dated vendor/plan source or benchmark rather than an
  undated or model-estimated number.
- Test Stage 2 oracle determinacy (Proposed `RFC-0038`, adopted `D40ff-008`
  and `D8326-010`): verify two isolated test authors would derive the same
  failing test from each `REQ-*` row, proof tags (`[example]`, `[property]`,
  `[environment]`) match the real subject (`RFC-0000`, `D65ce-039`,
  `REQ-HRN-070`), every failure clause names a `D40ff-008` action and pairs
  with a concrete negative control (Proposed `REQ-TDD-006`), and open unknowns
  sit in `## Unresolved questions` with owners. Label `Proposed` RFCs
  explicitly when citing them (`P19`).

### Pass 1: Intent, utility and boundaries

- **Users:** Confirm a concrete user problem with tracked evidence, viewer
  clarity (`P1`) and non-technical viability (opt-out impact, onboarding load).
- **Developers:** Verify the change warrants an RFC (`RFC-0000`), states clear
  Goals and plausible Non-Goals, and avoids scope creep.
- **AI Agents:** Check bounded agent autonomy, single-purpose scope (`P23`) and
  lean-RFC discipline (bulky tables/diagrams in `docs/engineering/rfcs/`,
  latest three `Versions:` entries inline, `D8326-003`/`004`/`010`).

### Pass 2: Interfaces, architecture and interaction models

- **Users:** Audit UI/UX flows, latency perception, error states, WCAG 2.2 AA
  accessibility (`P1`) and toggleable provenance display (`P2`).
- **Developers:** Check shared core (`P5`), single-copy deduplication (`P3`),
  concrete schemas/API contracts, honest `## Alternatives` (including Do
  Nothing and reversal triggers) and freedom from technology bingo.
- **AI Agents:** Verify tool/function schemas, context-window efficiency
  (`P22`), deterministic `--json` outputs (`P5`) and cross-harness parity
  (`P24`).

### Pass 3: Safety, reliability and execution risk

- **Users:** Verify predictability, human-in-the-loop controls, graceful
  degradation and byte-for-byte source preservation (`P6`).
- **Developers:** Check hostile transcript handling (`P10`, allow-listed
  rendering, inert links/HTML), external vendor/OS ceilings, explicit bounds on
  every unbounded queue/render/retry path, crash-window honesty, fault
  tolerance and diagnostic observability.
- **AI Agents:** Audit hallucination/loop guardrails, prompt-injection and tool
  abuse barriers (`P10`), rate limits/API budgets (Proposed `RFC-0022`),
  permission sandboxing and real Git / temp-`HOME` isolation (`P14`).

### Pass 4: Compliance, privacy and AI governance

- **Users:** Verify GDPR/CCPA privacy, consent and deletion/redaction semantics
  (`P9`, audit-vs-erasure reconciliation), WCAG 2.2 AA and `D7141-038`
  claim boundaries (describe behavior and tests; leave legal admissibility to
  judges).
- **Developers:** Confirm MIT/OSS licensing and tool-eval/pin rules (`P13`),
  strict offline-only zero-telemetry operation (`P4`/`P11`), pseudonymous
  SHA-256 path logging (`P11`), OS encryption at rest and public-repo hygiene.
- **AI Agents:** Verify model/data usage policies, `RFC-0007` autonomous action
  audit trails, regulatory AI Act alignment, zero PII/IP/real-corpus leakage
  (`P11`), `D2882-013` author-swap neutrality and `D2882-019` / `REQ-GOV-010`
  seven-stage evidence separation.

### Pass 5: Rollout, versioning and operability

- **Users:** Confirm safe reparse/migration transitions (`P2`/`P6`) and clear
  user-controlled version upgrades.
- **Developers:** Check independent-value phasing (resilient to fat-tail
  overruns), migration/rollback plans, verified replacement and consumer
  migration before retiring protections (`D2432-008`, `P24`), cross-OS
  operability (macOS, Windows 11, Ubuntu LTS, `P4`) and bounded alert
  cardinality.
- **AI Agents:** Verify cross-harness compatibility (Claude Code, Cursor agent
  CLI 2.x, Antigravity and Codex), `RFC-0014` and Proposed
  `RFC-0017`/`RFC-0038` deterministic and behavioral qualification, and
  `docs/engineering/rfcs/<NNNN>-<slug>-test-plan.md` coverage (`D8326-010`).

## Comment taxonomy and anti-bikeshed guardrails

Assign every finding a stable ID `R<origin-round>-<OBJ|COR|CON|RED|SUG|CRT>-<NN>`
using per-type `01`-based numbering (`R1-OBJ-01`, `R1-COR-01`, ...), and retain
that origin ID verbatim across follow-up rounds whenever a finding stays open
so deadlock tracking and Disposition Ledger audits stay deterministic. The
five-category taxonomy (`RFC-0000`) uses six codes because `Suggestion`
(optional concrete improvement, eligible for deferral to an issue or open
question) and `Critique` (trade-off or edge-case challenge requiring technical
rationale rather than bare deferral) share the `SUGGESTIONS-CRITIQUES` tally.
Format each entry identically:

```text
[R<origin-round>-<TYPE>-<NN>] Pass <0..5> (<Users|Developers|AI Agents|Cross-cutting>) | <file>:<line or section> | Authority: <D*/P*/REQ-*/engineering>
Finding: <[ambiguity] | [ears] prefix when applicable> <concrete defect, risk, pivot, suggestion or critique>
Evidence: <exact line, arithmetic or contradiction>
Resolution condition: <observable condition that closes this item>
```

| Category | Code | Class | Required author resolution |
| --- | --- | --- | --- |
| `Objection` | `OBJ` | Blocking | Fix in RFC text or obtain Commander/Session Commander `D*` ruling |
| `Correction` | `COR` | Blocking | Fix factual, EARS, citation, ID or arithmetic error in RFC text |
| `Concern` | `CON` | Risk | Add concrete mitigation or record explicit residual risk with owner and trigger |
| `Redirection` | `RED` | Pivot | Adopt pivot or record written rejection rationale (capturing option in `## Alternatives`) |
| `Suggestion` | `SUG` | Advisory | Incorporate into RFC, answer with written rationale, or defer to tracked issue/question |
| `Critique` | `CRT` | Advisory | Address trade-off/edge case in RFC or answer with written technical rationale |

Keep blocking categories disciplined (`REQ-GOV-017`):

- Route prose wrapping, spelling and Markdown lint nits to `doc-reviewer` or
  `Suggestion` rather than blocking categories.
- File preferences between two compliant designs as `Suggestion` or `Critique`.
- Supply exact file/line, failure mechanism and resolution condition on every
  blocker (zero vague IOU placeholders and zero unverified pasted claims).
- Scope reviews of narrow amendments to changed behavior and ripple effects
  (filing untouched base-RFC ideas as `Suggestion` or follow-up issues).
- Avoid churning new preference blockers on unchanged text across re-reviews;
  tag any newly exposed contradiction, security flaw or missed mandatory
  authority on unchanged text as `[late-catch]`.

## Convergence loop and Disposition Ledger (`D8326-016`)

1. Run Round 1 independently (separate session/context from `rfc-writer`; when
   any of the three canonical `rfc-reviewer` files changes, run all three from
   the base commit per `REQ-HRN-181`, applying the bootstrap disclosure rule
   only when `<base>` predates `rfc-reviewer`).
2. Author responds with a **Disposition Ledger** covering every Round `N` ID
   strictly within its category's allowed dispositions (`RFC-0000` "Independent
   RFC review": `Objection` -> `Fixed` or `Ruled`; `Correction` -> `Fixed`;
   `Concern` -> `Fixed` or `Residual risk recorded`; `Redirection` -> `Adopted`
   or `Answered`; `Suggestion` -> `Fixed`, `Answered` or `Deferred`; `Critique`
   -> `Fixed` or `Answered`), keeps private paths and transcripts out of every
   ledger (`P11`), carries the ledger into PR comments or body before worktree
   retirement (`D65ce-003`) and pushes incremental delta commits without
   squashing mid-review (`REQ-GOV-019`).
3. Re-run `rfc-reviewer` on Round `N+1`, verifying each `Fixed` blocker against
   actual on-disk text (`P8`), confirming every carried-over open finding keeps
   its original `R<origin-round>-<TYPE>-<NN>` ID and auditing every `Answered`
   rationale for direct technical engagement (zero silent drops or evasions).
4. Loop until `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0`
   (`REQ-GOV-018`, fully superseding `D7141-086` and `REQ-PRC-012` under `P19`).
5. **Deadlock circuit-breaker:** Counting Round 1 as initial review and Rounds
   `2, 3, ...` as post-revision reviews, halt spinning with
   `VERDICT: needs-author` whenever any open finding ID (`OBJ`, `COR` or
   unresolved `CON`/`RED`/`SUG`/`CRT`) stays open at Round `origin + 2` (two
   consecutive author revision rounds without convergence), or three
   consecutive review rounds (`k`, `k+1`, `k+2`) pass without strictly
   decreasing `OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK`. Direct
   recording the trade-off in `## Unresolved questions` with a concrete
   suggested resolution and raising a session RFI for a commander or delegated
   session-commander ruling (`D7141-071`).

## CI-checked PR verdict block and mechanical exemptions

Record the final passing block under `## RFC review` in the PR body as bare
consecutive lines (zero internal blank lines) or inside a `text` fenced block
(`REQ-GOV-020`, `REQ-HRN-180`):

```text
VERDICT: pass | fail | needs-author
TARGET: <PR number, commit range, or rfcs/NNNN-*.md paths>
ROUND: <positive integer>
PASSES: 0, 1, 2, 3, 4, 5
OBJECTIONS: <non-negative integer>
CORRECTIONS: <non-negative integer>
CONCERNS: <total> (<resolved> resolved, <unresolved> unresolved)
REDIRECTIONS: <total> (<resolved> resolved, <unresolved> unresolved)
SUGGESTIONS-CRITIQUES: <total> (<resolved> resolved, <unresolved> unresolved)
UNRESOLVED-FEEDBACK: <unresolved(CONCERNS) + unresolved(REDIRECTIONS) + unresolved(SUGGESTIONS-CRITIQUES)>
DISPOSITION-LEDGER: complete | incomplete | none
BLOCKING: <single line of open OBJ/COR IDs and summaries> | none
EVIDENCE: <files, sibling RFCs, D* IDs and checks inspected>
```

Keep counter semantics deterministic across rounds:

- `UNRESOLVED-FEEDBACK` sums only unresolved `CONCERNS`, `REDIRECTIONS` and
  `SUGGESTIONS-CRITIQUES` (separate from `OBJECTIONS` and `CORRECTIONS`).
- `DISPOSITION-LEDGER` is `none` on Round 1 (including a clean Round 1
  `VERDICT: pass`), `complete` on Round `2+` once every prior-round ID is
  verified on disk, and `incomplete` when any prior-round ID is missing,
  evaded or contradicted on disk.
- `BLOCKING` lists open `OBJ` and `COR` IDs on one line, or `none` when both
  counts equal zero.

Purely mechanical edits to an existing RFC (typos, links, wrapping, table
spacing or verbatim `Versions:` history archiving, with zero `- Status:`
changes, zero `| REQ-* |` table changes and zero normative behavior changes in
`## Design`, `## Security and privacy` or `## Test plan`) may record one line
under `## RFC review`: `EXEMPT: mechanical — <reason>` (five or more
non-placeholder characters after a normative separator, verified with
`--range`). New RFCs, deleted RFCs, status promotions, requirement edits and
substantive prose amendments require a full passing `rfc-reviewer` block.

## Baseline rationalizations to reject (`Df9cf-035`)

Observed in the `M713f-004` baseline trial (synthetic RFC-9999 reviewed without
this skill) and countered here:

| Rationalization or omission | Required countermeasure |
| --- | --- |
| "Time is short; write a quick free-form review memo." | Emit the exact CI-checked `## RFC review` block and structured `R<origin-round>-<TYPE>-<NN>` IDs every time. |
| "The multiplication `$0.10/1,000 × 1.2M = $120` checks out." | Verify dated pricing/plan provenance too; undated vendor figures trigger a blocking `Correction`. |
| "I caught the major security and offline flaws, so skip AI Agent and Rollout checks." | Execute Pass 0 and all three viewpoints (Users, Developers, AI Agents) across Passes 1 through 5. |
| "Style nits and minor suggestions can stay unstructured." | Classify every Suggestion/Critique with an ID so the Disposition Ledger tracks 100% resolution (`UNRESOLVED-FEEDBACK: 0`). |
| "All requirements failed Pass 0, so short-circuit immediately to save time." | Continue through Passes 1 through 5 whenever architectural, security or offline flaws are already readable; short-circuit only when core design cannot be evaluated without guessing. |
