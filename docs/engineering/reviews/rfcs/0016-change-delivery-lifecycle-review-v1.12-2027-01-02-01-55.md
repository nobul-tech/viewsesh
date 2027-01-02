# RFC-0016 Review: Change delivery lifecycle (v1.12)

- Review of: [RFC-0016](../../../../rfcs/0016-change-delivery-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0016)

## REV-0016-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0016-change-delivery-lifecycle.md at c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae (range 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55..c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae, #477)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 3 (0 resolved, 3 unresolved)
UNRESOLVED-FEEDBACK: 3
DISPOSITION-LEDGER: none
BLOCKING: none
EVIDENCE: rfcs/0016-change-delivery-lifecycle.md, docs/engineering/rfcs/0016-change-delivery-lifecycle-history.md, docs/engineering/rfcs/0016-change-delivery-lifecycle-test-plan.md, rfcs/0005-agent-harness.md, rfcs/0000-rfc-process.md, docs/decisions.md (D1062-001, D7141-041, D8326-024), tools/repo-check/src/doc-refs.ts, tools/repo-check/test/doc-refs-continuations.test.ts, tools/repo-check/test/doc-refs.test.ts, docs/engineering/rfc-index.json, docs/engineering/rfc-summary.md, docs/engineering/governance-index.json; check:refs exit 0, markdownlint 0 issues, governance:sync --check exit 0, node --test doc-refs-continuations.test.ts 12/12 pass, #477 open
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-01-55.md
```

Round 1 of a synchronized five-RFC round for `#477`. The RFC-0016 part of
the change is a citation-only amendment: frontmatter `version` 1.11 to 1.12,
a new `v1.12` `Versions:` entry, a rewrite of the "Gate modes" citation so
each superseded ID (`REQ-HRN-264`, `REQ-HRN-262`) follows its lineage keyword,
a verbatim archive of the `v1.9` entry into the history supplement, and the
archive range strings moved from `v1.0 to v1.8` to `v1.0 to v1.9`. No
`REQ-DLV-*` row changed and no normative behavior changed. All five passes
found zero objections, corrections or risks. Three recommendations stay open
until the author disposes of them, so this round's verdict is `fail` under
`REQ-GOV-023`; each closes on any allowed disposition, including `Answered`
or `Deferred`.

## REV-0016-02: Subagent dispatch and consolidation

- Pinned commit:
  `c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae` (worktree
  `HEAD` equal to it, `git status --porcelain` empty); base
  `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`.
- Dispatch: Pass 0 and Passes 1 to 4 ran as five isolated read-only
  `general-purpose` workers (Claude Code has no `research` type), launched
  concurrently with no cross-pass anchoring; 5 dispatched, 5 completed, no
  retries.
- Duplicates merged: the Pass 0 recommendation on the `v1.12` entry's "IDs
  kept" wording and the matching Pass 1 note merge into `R1-REC-01`.
- Routed to `doc-reviewer` (style only, not findings): the "; and archives"
  punctuation in the `v1.12` entry, and the phrasing difference between
  "which supersedes" here and "superseding" in the RFC-0005 reference
  supplement.
- Not findings: the archived `v1.9` entry keeps its original mission label;
  Pass 3 judged the verbatim move required by `REQ-GOV-016` and archive
  immutability (`P25`), with the label already committed in the base RFC and
  three older history entries in the same form. Pass 2 noted that
  `agents/gate-modes.json` lacks `decide-by` for `mutation`, an implementation
  gap already tracked as `#254`, outside this amendment.
- Cross-pass trade-offs: none conflicting. `R1-REC-02` (readability) and the
  checker-driven rewrite agree that the current text is compliant; the
  recommendation is a preference between compliant designs, so it is `REC`.

## REV-0016-03: Consolidated findings

### Pass 0

```text
[R1-REC-01] Pass 0 | rfcs/0016-change-delivery-lifecycle.md:32-33 (v1.12 Versions entry) | Authority: REQ-GOV-026, D1062-001, D7141-041
Finding: [ambiguity] The entry says "citation-only cleanup under `D1062-001`, IDs kept". That reads as a claim to the frozen-ID exception, which covers a superseded reference updated inside an already-accepted requirement row and asks the entry to list each retained ID. This amendment edits no requirement row; it edits only "Gate modes" Design prose, where no ID is retained. Sibling entries v1.10 and v1.11 state the same case as "no requirement changed, `D7141-041`".
Evidence: docs/decisions.md:464 (D1062-001) at the pinned SHA: "updating a superseded decision or requirement reference inside an already-accepted requirement row when normative behavior and tests stay unchanged retains the frozen requirement ID (logged in `Versions:`)". The REQ-DLV-* rows are byte-identical between base and pinned (49 rows each).
Resolution condition: The v1.12 parenthetical states that no requirement changed (for example "no requirement changed, `D7141-041`; lineage syntax per `D1062-001`") or drops "IDs kept"; or the author records Answered with the reason "IDs kept" is meant.
```

### Pass 1

```text
[R1-REC-02] Pass 1 | rfcs/0016-change-delivery-lifecycle.md:979-981 (### Gate modes) | Authority: P17, P21, P25, D1062-001
Finding: The rewritten parenthetical is hard to parse: one comma-separated list holds the bare continuation "263" beside full IDs and two non-restrictive "which supersedes" clauses, so a reader cannot see at a glance where each item ends. The two superseded IDs add nothing for a reader of active Design prose; RFC-0005 rows REQ-HRN-262 and 264 already carry their successors.
Evidence: Pinned text: "(`agents/gate-modes.json`, REQ-HRN-062, 263, REQ-HRN-081, which supersedes REQ-HRN-264, and REQ-HRN-082, which supersedes REQ-HRN-262)". rfcs/0005-agent-harness.md:212 and :214 read "Superseded by REQ-HRN-082 (v1.17)" and "Superseded by REQ-HRN-081 (v1.17)". check:refs exits 0 on the current text, so it is compliant.
Resolution condition: Either cite only the active IDs (for example "REQ-HRN-062, 263, 081 and 082"), or keep the lineage with unambiguous separators (for example "REQ-HRN-062 and 263; REQ-HRN-081, superseding REQ-HRN-264; and REQ-HRN-082, superseding REQ-HRN-262"), with check:refs still exiting 0; or the author records Answered with a reason.
```

### Pass 2

None.

### Pass 3

None.

### Pass 4

```text
[R1-REC-03] Pass 4 | tools/repo-check/test/doc-refs-continuations.test.ts:383-415 | Authority: REQ-GOV-029, P8
Finding: The continuation test proving that a lineage keyword exempts only the ID right after it uses the keywords "replaces" and "retires" only. No continuation fixture uses "supersede" or "supersedes", and none has the RFC-0016 "Gate modes" shape: the old "REQ-HRN-081 and 082, which supersede REQ-HRN-264 and 262" (bare 262 must block) and the new "REQ-HRN-081, which supersedes REQ-HRN-264" (must pass). The full-ID positive case is covered by the "supersedes" lineage verb in tools/repo-check/test/doc-refs.test.ts:1316, and all keywords share one alternation in tools/repo-check/src/doc-refs.ts:99-100, so the amendment is proved by check:refs and code reading rather than a fixture of its own shape.
Evidence: git grep for "which supersede" and "supersedes REQ-" under tools/repo-check/test/ at the pinned SHA returns nothing; doc-refs-continuations.test.ts runs 12 of 12 passing.
Resolution condition: doc-refs-continuations.test.ts gains a blocking fixture ("X, which supersede REQ-BLD-043 and 044" flags 044) and a passing one ("X, which supersedes REQ-BLD-044"); or the author records Deferred to #477 or a new tracked issue, or Answered citing the shared alternation.
```

## REV-0016-04: Disposition Ledger

None (Round 1)

## REV-0016-05: Verification evidence

- Diff scope: `git diff <base> <pinned>` on the RFC and its history
  supplement touches only frontmatter `version`, the `Versions:` block, the
  "Gate modes" parenthetical (lines 979-981) and the Supplements range
  (line 1212); the Due date, trigger, evidence, one-PR move and reach-check
  bullets are byte-identical.
- Lineage: `rfcs/0005-agent-harness.md` at the pinned SHA keeps `REQ-HRN-062`,
  `263`, `081` and `082` active (lines 165, 213, 179, 180) and marks
  `REQ-HRN-262` superseded by `082` (line 212) and `REQ-HRN-264` by `081`
  (line 214); the rewrite keeps the same requirement set and pairing.
- Archive: the `v1.9` entry removed from the RFC and the one added to
  `docs/engineering/rfcs/0016-change-delivery-lifecycle-history.md` (lines
  12-22) are byte-identical; the range reads `v1.0 to v1.9` at RFC lines 56
  and 1212 and history line 7; exactly three entries stay inline (`v1.12`,
  `v1.11`, `v1.10`) per `REQ-GOV-016`.
- Decisions: `D1062-001` is present and active at
  `git show <pinned>:docs/decisions.md` line 464 (`REQ-GOV-034`); it exempts
  lineage syntax such as `supersedes <ID>` from superseded-ID checks.
- Checks at the pinned SHA: `npm run check:refs` on both target files scanned
  2 files with 0 blocking and 0 warnings (exit 0); markdownlint 0 issues;
  `npm run governance:sync -- --check` exit 0 with RFC-0016 at `1.12` in
  `rfc-index.json`, `rfc-summary.md` and `governance-index.json`;
  `node --test tools/repo-check/test/doc-refs-continuations.test.ts` 12 of 12
  pass; `gh issue view 477` reports an open issue matching the change.
- Independent scans (Pass 2): every superseded full ID in the RFC is
  lineage-prefixed or its own table row, and all 15 `REQ-*` ranges expand to
  active IDs; the one remaining bare superseded continuation sits in an
  immutable archived history entry outside this diff.
- Privacy (`P11`): no email addresses, home paths or hidden bidi or
  zero-width characters on added lines; the `v1.12` entry cites permanent
  identifiers only.
- Orchestrator spot-checks: the `D1062-001` quote in `R1-REC-01` and the
  absence of `supersede` continuation fixtures in `R1-REC-03` were re-run
  with `git grep` at the pinned SHA and confirmed.
- Persistence: written by the reviewer at the assigned path; the calling
  session runs `npm run check:review`, commits and pushes.
