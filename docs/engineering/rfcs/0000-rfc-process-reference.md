# RFC-0000 Reference: RFC-lite process

- Supplement to: [RFC-0000](../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0000)

## REF-0000-01

Alternatives of `RFC-0000`, moved from its `## Alternatives` section at
`v1.10` and extended here for `REQ-GOV-030` to `035`. In-page links now
point back into the RFC.

- Inferring acceptance from merge would change the status of proposals
  still awaiting a ruling.
- Keeping only the final target would lose intermediate obligations and
  branches that split or converge.
- Do Nothing (retain the optional two-round review of superseded `D7141-086`
  without CI gate): rejected; allows unverified RFCs and unresolved feedback
  to merge silently.
- Monolithic single-agent six-pass reviewer: rejected (`D8326-016`); mixes
  domain authorities in one window and invites cross-pass anchoring and
  context bloat.
- Folding Pass 0 into Passes 1 to 4: rejected; lets pervasive specification
  ambiguity waste four parallel domain passes on speculative readings.
- Six-code taxonomy separating minor nits: rejected; encourages bikeshedding
  that belongs in `doc-reviewer` (`D7141-049`).
- Concrete drawbacks and reversal triggers: five-subagent fan-out adds latency
  and token cost, CI enforcement adds PR friction, and harnesses without
  nesting degrade to `sequential-fallback`; revisit if harness evaluations
  show `> 20%` false-positive CI blocks or net-negative defect catch per
  review round (`RFC-0014`).
- `REQ-GOV-029` paired negative controls (`D1062-006`) vs. Do Nothing
  (untestable failures) or rejected `RFC-0038` 9-col schema (breaks 37 live
  `-test-plan.md` files): drawback: Pass 0/4 time; revisit if false-positive
  `COR` `> 20%` (`RFC-0014`).
- Unified `docs/engineering/reviews/` plus schema-driven `RRR-TEMPLATE.md`
  (`REQ-GOV-030` to `033`, `D8efc-002`) vs. nesting solely under
  `docs/engineering/rfcs/reviews/` or hardcoding linter headings in TypeScript:
  rejected fragmented storage and duplicated schemas; drawback: template
  skeleton edits immediately govern `audit:reviews`; the owner of `#476`
  revisits it if the `compliance/`, `code/` or `docs/` templates need a
  different structure.
- Do Nothing for review persistence (reviews kept only in session
  transcripts and pull request blocks): rejected (`D8efc-002`); findings and
  Disposition Ledgers leave no checkable record once a session ends, and a
  passing block cites nothing a later reader can open.
- Drawbacks of `REQ-GOV-030` to `033`: every round adds a file to Git
  history, the calling session adds a validate-and-commit step per round, and
  open RFC pull requests move from 13 to 14 fields at cutover. Reversal
  trigger, owned by the session commander: if the `REPORT:` gate blocked,
  without a defect in the pull request, more than 4 of the last 20 RFC pull
  requests merged to `main` (counted from their `pr.yml` runs), review the
  gate under [Rollout and rollback][rollout-and-rollback]. Storage growth
  follows the audit-cost trigger of
  [Thresholds and residual risks][thresholds-and-residual-risks].
- One block per reviewed RFC in `## RFC review`, with coverage taken over
  their union: rejected for [Synchronized rounds][synchronized-rounds];
  RFCs that converge on different rounds would leave blocks whose round and
  ledger fields disagree. Drawback: an RFC that already passed is reviewed
  again when a sibling stays open. Reversal trigger, owned by the session
  commander: if more than 4 of the last 20 multi-RFC pull requests merged to
  `main` needed a round solely to re-review an RFC that had already passed
  (counted from their persisted reports), reopen per-RFC blocks in
  `## Unresolved questions`.
- Template read at `<head>`, or a template version recorded in each report:
  rejected for merge-base authority. A `<head>` template lets a pull request
  weaken the schema that judges it, and a per-report version adds a field
  and keeps every old template readable. Drawback: a skeleton change ships
  apart from RFC amendments. Reversal trigger, owned by the session
  commander: the second skeleton change that has to migrate committed
  reports.
- Requiring each cited report to be added inside `<mergeBase>..<head>`, or
  the last RFC commit to precede the report commit: set aside for v1.10.
  Either closes same-version edits and report replay mechanically at the
  cost of history-walking Git reads in the gate; the merge-time check under
  [Thresholds and residual risks][thresholds-and-residual-risks] covers the
  risk until its trigger fires twice, when the session commander adopts one
  by amendment.
- `REQ-GOV-034` pre-review decision commitment vs. Do Nothing (reviewers
  trust uncommitted rows): rejected (`D1062-001`); isolated pass workers read
  the pinned commit and cannot verify a row that exists only in a working
  tree. Drawback: a decision row is committed before review converges and may
  need a superseding row when review changes the design. Reversal trigger,
  owned by the session commander: if more than 4 of the last 20 RFC pull
  requests merged to `main` superseded their own pre-review decision row
  (counted in `docs/decisions.md`), reopen the ordering in
  `## Unresolved questions`.
- `REQ-GOV-035` held files (`D2f16-035`) vs. issues only, deferral to
  `## Unresolved questions`, clearing one row per pull request with a
  `Held cleared:` line, a 90-day ageing warning and versioned applied-file
  names: issues-only and deferral leave wording fixes where the next RFC
  author does not look, and the commander rejected per-row clearing, ageing
  and version numbers. Drawback: every amendment of an RFC that needs a
  verdict block carries its whole queue, and the 12-row cap sends the rest
  to issues. Reversal trigger, owned by the session commander: if the round
  reports of more than 4 of the last 20 such amendments merged to `main`
  record a moved row whose change the reviewer found missing, reopen the
  rule in `## Unresolved questions`.

## REF-0000-02

Historical design text of `RFC-0000`, moved from its `### Source records`,
`### Validation` and `### Index` sections at `v1.10`. The first two stay
unchanged; at `v1.13`, `#517` rewrote `### Index` in the past tense and
named the `RFC-0040` commands that replaced it. Accepted `RFC-0040`
superseded the rows these three sections served. The transition note below
moved from `### Amendments` at `v1.10`, unchanged apart from link targets.

**Transitioned to Accepted `RFC-0040` (`D8efc-001`, `D2ffd-001`, `D1062-002`,
`#424`, S9):** Accepted [RFC-0040](../../../rfcs/0040-governance-lifecycle.md) (`REQ-GOV-*`,
`#424`) alongside [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md) (`REQ-DLV-065`)
supersedes `REQ-GOV-006` through `015` (preserving separate evidence stages per
`D2882-019`, deterministic bidirectional indexing, check-mode drift detection
and actionable recovery reports). Sections `### Source records`, `### Impact`,
`### Validation` and `### Index` remain historically after `#424` retires
`docs/engineering/357-*.csv` (`REQ-GOV-055`).

### Source records

The [log][log], [principles][principles] and [RFC register][register]
declare `Replacement records` and `Source selectors` links. Join their
members by exact ID in both directions, including each registered RFC.
Check against `Superseded by` markers and populated supersession headers.
Use UTF-8 CSV with headers, doubled quotes in quoted fields, space-separated
ID lists and stable keys independent of order. Expand abbreviated
successors within their stated area before comparing links.

| Record | Join |
| --- | --- |
| Source selectors | Resolve `ID` to file, member, revision, adoption date, authority and public evidence. Read `Date`, `By` and `Source` from the named decision rows per clause, subject to sourced corrections. |
| Replacement records | Each `R` ID joins `From` to each `To`. Use `Effect`, both scopes, authority exceptions, decision IDs and proof status. Retain distinct clauses between the same endpoints. |
| Actions | Each `A` ID joins the relationships and requirements to their features and one artifact action. Reverse lookup by path and member returns every matching action. |

Use decision and requirement IDs, revision-qualified principles and
stable member keys for earlier directions and unnumbered clauses.
Distinguish adoption, merge and first verified presence. A merge bounds
adoption only with independent evidence the clause governed by then.
Resolve same-day order from approvals. Separate proposals. Flag unknown
dates and unresolved members under REQ-GOV-003. If historical content is
unavailable locally, preserve its public reference pending verification.
Preserve the dated observations in the [four maps][maps].

### Validation

Follow all adopted branches through intermediate targets. Separate
full and partial replacements from additions, clarifications, closed
directions, pending amendments and proposals. Retire fully replaced
identities. Keep partial survivors reachable and tested.

Reject duplicate keys, dangling or inconsistent references, cycles,
incompatible or unordered replacements, lost clauses, incomplete paths,
missing owners, missing or invalid actions and unsupported status claims.
A repair plan leaves a missing mapping invalid. A mapped failing feature
may lack proof. Independently review the scope against the sources.
Report both endpoints, clause, file, member and available relationship
and action IDs. The owner repairs and reruns validation, escalating
disputed meaning under REQ-GOV-003.

### Index

`RFC-0000` once specified an `npm run supersession` command to write
`docs/engineering/supersession-index.json`. The command was never built,
and Accepted `RFC-0040` replaced its design. The superseded design
validated the source records before writing, used `schemaVersion: 1` and
keyed `endpoints`, `relationships` and `actions` by stable ID. It
indexed incoming and outgoing links and effective clauses, preserved
record fields, intermediate links, splits, feature paths and actions, and
kept proposals outside the effective graph. It sorted keys and ID lists
in byte order and emitted UTF-8 JSON with two-space indentation, LF, a
final newline and no volatile timestamps or absolute paths. Its `--check`
mode compared bytes without writing, exited zero on success and nonzero on
invalid input, drift or I/O failure, preserved the prior index on failure
and reported failed operations and paths for the owner to restore access
or sources and rerun.

Readers use these commands in its place; `RFC-0040` defines or extends each
one, and its rows state what each does:

- `npm run governance:sync` (`REQ-GOV-072`, `REQ-GOV-074`, `REQ-GOV-075`,
  `REQ-GOV-077`, `REQ-GOV-078`).
- `npm run check:refs` and `npm run audit:refs` (`REQ-GOV-080`).
- `npm run rfc` (`REQ-GOV-064`).

## REF-0000-03

Guidance of `RFC-0000` on traceability recovery, impact tracing, evidence
and supplements. At `v1.10` it moved here from the RFC's `## Traceability`,
`### Impact`, `### Evidence model` and
`### Companion supplements and version history` sections, unchanged apart
from link targets; `v1.11` refreshed its superseded citations and `v1.14`
added the `held` kind note. Each section keeps a pointer here. The requirement rows
the text describes stay in the RFC.

### Traceability recovery

If a test cites an undefined requirement ID, correct the reference.
Fix duplicate definitions and out-of-range IDs in the table or register.
Regenerate a missing or stale report with `npm run trace`, review the
diff and rerun `npm run trace -- --check` (REQ-BLD-037 to 040).

`npm run features:check` checks tags and runs the listed files of passing
features (REQ-BLD-049, 138, 139, 201). Verify assertions, results and
revision independently. Supply missing proof or keep the feature
`failing` with a linked issue. This tracks the gap without proving it.
Check stale links under REQ-GOV-052, 053, 087, 089 and, in v0.1, feature
dependencies under REQ-BLD-203.

### Impact

Identify each file, issue or ongoing change and relevant member. Cover
specifications, code, tests, generated outputs and sources, guidance
and tracking. Split distinct changes or dependencies. Join by actual
feature membership. An area name alone leaves the artifact unresolved.

Require one of `create`, `amend` or `delete` for each action. At the
cited revision, `planned` awaits work, `conditional` names a
prerequisite and `historical` preserves earlier scope. Use `delivered`
for the change present and `verified` only for the check evidenced.
Explain inapplicable branches. For missing links record gap, owner,
issue and repair. Recheck both directions. Verify replacement and
consumer migration before deleting a protection. Send action IDs and
evidence to the owner of [RFC-0016][decision-rollout]
(D2882-020, Df9cf-046, D2ffd-001).

### Evidence model

For each replacement and each stage in REQ-GOV-052, cite the evidence
and revision or record the gap. Track evaluations separately from test
runs and operational checks. Credit only what each result establishes
(D2882-019, D2ffd-001).

### Companion supplements

Keep normative RFC files lean within `REQ-HRN-294` context-profile budgets
(`D8326-003`, S6). Retain at most the latest three `Versions:` entries inline
and archive older entries verbatim at the top of
`docs/engineering/rfcs/<NNNN>-<slug>-history.md` under `## Versions`, ending
the RFC `Versions:` list with one canonical pointer bullet
(`- Older versions (v<oldest> to v<cutoff>): see [version history](...).`,
`REQ-GOV-016`, Proposed `RFC-0036` `REQ-RDR-012`).

Move bulky non-normative material into typed companion supplements under
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` using this closed six-kind
taxonomy of moved material (`REQ-GOV-017`, `REQ-GOV-018`, `D8326-004`,
`D8326-010`, `D8326-014`).
A seventh kind, `held`, is a queue rather than moved material, and follows
`REQ-GOV-035` and `docs/engineering/reviews/HELD-TEMPLATE.md`:

| Kind | Permanent H2 prefix | Contents |
| --- | --- | --- |
| `diagrams` | `FIG-<NNNN>-<NN>` | ASCII architecture, protocol and lifecycle figures |
| `examples` | `EX-<NNNN>-<NN>` | Concrete payloads, vectors, templates and transcripts |
| `reference` | `REF-<NNNN>-<NN>` | Lookup matrices, inventories and historical context |
| `rollout` | `REF-<NNNN>-<NN>` | Phased delivery logs and companion-document checklists |
| `history` | `## Versions` | Verbatim archived `Versions:` entries beyond latest 3 |
| `test-plan` | `TC-<NNNN>-<NN>` | Detailed verification tables cited from `## Test plan` |

Every supplement opens with the three-line non-normative header: H1
`# RFC-<NNNN> <Kind Title>: <Title>`,
`- Supplement to: [RFC-<NNNN>](../../../rfcs/<NNNN>-<slug>.md)` and
`- Normative status: Non-normative reference (requirements live exclusively in
RFC-<NNNN>)`. List every supplement under `## Supplements` immediately before
`## Sources` (or at end of file when `## Sources` is absent). Supplements omit
any `## Sources` H2 heading so they inherit the owning RFC's `## Sources`
section ([RFC-0021][sources-standard]).

`npm run trace` and `npm run trace -- --check` reject any normative
`REQ-<AREA>-<NNN>` table or first-column `REQ-*` row outside fenced code blocks
in `docs/engineering/rfcs/*.md` (`REQ-GOV-019`, `REQ-RDR-013`). Companion
supplements remain outside `COMPLIANCE_TRIGGER_PREFIXES` (`D8326-014`), relying
on `doc-reviewer` and this deterministic guard while edits to `rfcs/` trigger
`compliance-verifier`. Pair every failure condition with owner, action and
retest (`REQ-GOV-020`, `D40ff-008`), pairing each new or amended failure clause
with a concrete negative control (`REQ-GOV-029`, `D1062-006`). `npm run rfc`
matches canonical `FIG-`, `EX-`, `REF-` and `TC-` supplement prefixes
(`REQ-GOV-018`, Accepted `RFC-0040` `REQ-GOV-064`, Proposed
[RFC-0036](../../../rfcs/0036-rfc-reader.md) `REQ-RDR-006`).

[log]: ../../decisions.md
[principles]: ../../design-principles.md
[register]: ../../../rfcs/README.md
[maps]: ../357-baseline.md#how-to-trace-a-clause
[rollout-and-rollback]: ../../../rfcs/0000-rfc-process.md#rollout-and-rollback
[synchronized-rounds]: ../../../rfcs/0000-rfc-process.md#synchronized-rounds
[thresholds-and-residual-risks]: ../../../rfcs/0000-rfc-process.md#thresholds-and-residual-risks
[decision-rollout]: ../../../rfcs/0016-change-delivery-lifecycle.md#decision-rollout
[sources-standard]: ../../../rfcs/0021-developer-experience-and-releases.md#sources-standard
