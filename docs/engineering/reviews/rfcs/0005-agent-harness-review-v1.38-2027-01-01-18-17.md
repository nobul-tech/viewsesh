# RFC-0005 Review: Agent harness (v1.38)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.38, pinned b0b07712, #475)
ROUND: 7
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 and D2f16-041 of the RFC-0005 delta since the last reviewed text; pinned b0b07712777edde1bf772e2c73dcfc319c0816a8ad05b1a4fc1967909a7a82e5 (branch replayed onto origin/main f26c18f4, #554); interdiff of git diff origin/main b0b07712 against git diff 755cc07b 80283e6a over rfcs/0005-agent-harness.md and its history, reference, rollout and test-plan supplements; rfcs/0005-agent-harness.md:7, :24-56, :83-88, :188-198, :220, :230, :288, :1266-1273, :1370-1377, :1424, :1652-1661, :1735, :1750; docs/engineering/rfcs/0005-agent-harness-history.md:7-36; docs/engineering/rfcs/0005-agent-harness-reference.md:536-552; docs/engineering/rfcs/0005-agent-harness-test-plan.md:7-12, TC-0005-33, 41, 51, 55; rfcs/0044-agent-types.md status and REQ-AGT-001, 003, 005; commit 8c5b9ea3 message; D8efc-002, D8efc-004, D2f16-048, D2f16-049, D1062-001 and every other D* of the delta in git show b0b07712:docs/decisions.md; git status --porcelain empty at dispatch; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.38-2027-01-01-18-17.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Scope of the review.** Round 6 of `#475` closed RFC-0005 v1.36 with a
  pass. The branch was then replayed onto `origin/main` `f26c18f4` (`#554`,
  which added RFC-0005 v1.36, v1.37 and `REQ-HRN-294` to `296`), the
  branch's amendment was renumbered v1.38, v1.35 was archived, and the
  RFC-0044 acceptance commit `8c5b9ea3` dropped "Proposed" before RFC-0044
  in RFC-0005 rows, Layout, Design and the test plan. This review reads
  every claim of the lines whose text differs from the branch's change as
  last reviewed (`755cc07b..80283e6a`), and every sentence where `main`'s
  text and the branch's text meet. `#554`'s own hunks were reviewed in
  `#554` and were read here only where a branch sentence depends on them.
- **Pinned revision:**
  `b0b07712777edde1bf772e2c73dcfc319c0816a8ad05b1a4fc1967909a7a82e5`.
  `git status --porcelain` printed nothing at dispatch. The replay
  rewrote the branch's history; the last reviewed text was taken from the
  pre-replay commit `80283e6a`, and the full diff against `main` was read
  on disk, as `REQ-GOV-024` requires after a rewrite.
- **Delta under verification.** The interdiff holds: frontmatter
  `version`; the v1.38 entry (renumbered, "archives `v1.35`" added); the
  `Older versions` pointer and the Design pointer to the history file
  (`v1.0` to `v1.35`); the merged Motivation paragraph; the supersession
  markers now reading "(v1.38)"; four "Proposed" labels dropped in rows
  `REQ-HRN-186` to `189`, the Layout row and four Design sentences; the
  history supplement (header range and the archived v1.35 entry); the
  reference supplement sentence "moved here by `v1.38`"; the test-plan
  header ID list; and four "Proposed" labels dropped in `TC-0005-33`, `41`,
  `51` and `55`. The rollout supplement holds no branch change beyond
  text already reviewed.
- **Reviewer sources (`REQ-HRN-181`):** the worktree copies of the
  `rfc-reviewer` skill and `RRR-TEMPLATE.md` were used; this run edits
  neither.
- **Dispatch:** `1 dispatched, 1 completed`. One Pass 0 worker ran as a
  general-purpose agent under read-only instructions (the harness offers
  no `research` type) with twelve claims (C1 to C12) and the interdiff. No
  retry was needed. Passes 1 to 4 were not run: the delta is version
  bookkeeping, label removal after acceptance and citation ranges, all
  Pass 0 subjects, and from Round 4 on reviewers raise only blocking
  findings.
- **Consolidation:** the worker returned `holds` for all twelve claims
  and no finding. Nothing was merged, demoted or dropped. Its five
  non-blocking observations are kept below as prose.
- **Observations for the calling session (not findings):**
  - The v1.38 entry names "citations in `REQ-HRN-283` and Design" as
    moved; the same successor citations also moved in Alternatives,
    Security and privacy and the reference and rollout supplements. That
    text was already in the v1.36 entry reviewed in Round 6, every clause
    the entry states is true, and `REQ-HRN-283` is the one row that keeps
    its ID under `D1062-001`.
  - "rows of Proposed RFC-0044" (`rfcs/0005-agent-harness.md:25`) records
    the RFC's status when the rows were superseded: the supersession
    commit precedes the acceptance commit `8c5b9ea3`, whose message states
    that Versions entries stay as written. RFC-0044 reads
    `status: Accepted` at the pin and no live row, Layout or Design
    sentence carries the label.
  - `rfcs/0005-agent-harness.md:1271` says doc-reviewer is wrapped "in
    those three tools"; this stays true, and the generator now also writes
    `.grok/agents/` and `.opencode/agents/` definitions.
  - The subject of "and extends steps 1 and 2 to both directories"
    (`:1658-1661`) reads best as the rollback pull request; wording only,
    text reviewed in Round 6.
  - The `REQ-ISS-016` to `REQ-ISS-018` citation moves in RFC-0005 predate
    this delta (present at `80283e6a`) and are logged in RFC-0044 v1.4.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None. All twelve claims hold at the pin (`REV-0005-05`).

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; verification-only review of a Pass 0 delta).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; verification-only review of a Pass 0 delta).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; verification-only review of a Pass 0 delta).

### Pass 4: Operability, rollout, migration and verification

None (not run; verification-only review of a Pass 0 delta).

## REV-0005-04: Disposition Ledger

No finding is open from an earlier round: Round 6 closed RFC-0005 with
zero objections, corrections and unresolved feedback after the session
commander's rulings under `D2f16-026`, so the ledger is `complete` with no
row to audit. This round raised no finding. `openTotal` stays at 0
(0 + 0 + 0), as in Round 6.

The delta adds no requirement ID and adds or amends no failure clause, so
no negative control is owed for it (`REQ-GOV-029`). The supersession
markers change only their version label, and no frozen Accepted row
changed its text beyond that label and the dropped "Proposed".

## REV-0005-05: Verification evidence

- Pin: `git log` in the reviewed worktree; head `b0b07712`, clean tree.
- Delta: `git diff origin/main b0b07712` and `git diff 755cc07b 80283e6a`
  over the RFC and its four supplements, compared line by line; the
  citation-cleanup commits of the branch touch no RFC-0005 file (`git log
  origin/main..b0b07712` over those paths lists only the supersession,
  ruling and acceptance commits).
- Claims checked by the worker, each `holds`:
  - C1: `version: "1.38"` (`:7`); three inline entries v1.38, v1.37,
    v1.36 with the branch's on top; pointers at `:56` and `:1735` read
    `v1.0` to `v1.35`, matching the history header.
  - C2: every clause of the v1.38 entry (`:24-39`): supersession markers
    at `:188`, `:192`, `:220`, `:230`; successors `:195-198` carry the
    stated clauses; Layout row `:288`; "Antigravity subagents" points to
    `REF-0044-02` and its table sits in `REF-0005-09`; rollback gap at
    `:1652-1661`; the test plan changes exactly `TC-0005-04`, `27`, `33`,
    `41`, `51` and `55` against `main`; v1.35 archived.
  - C3: the v1.37 and v1.36 entries equal `main`'s.
  - C4: the archived v1.35 entry (history `:13-35`) hashes equal to
    `main`'s inline entry, newest first above v1.34; the history file
    differs from `main` only there and on line 7.
  - C5: Motivation `:83-88`; `D8efc-002`, `D8efc-004`, `D2f16-048`,
    `REQ-HRN-184`, `185`, `187`, `294` to `296` and source row `S10`
    (`:1750`) support each clause.
  - C6: `REQ-AGT-001`, `003` and `005` of RFC-0044 say what rows `186` to
    `189` attribute to them.
  - C7: Layout and Design sentences at `:288`, `:1266-1273`,
    `:1370-1377`, `:1424` and `:1652-1661` are true at the pin, including
    the generated `.cursor/agents/doc-reviewer.md` and
    `.agents/agents/doc-reviewer.md` frontmatter.
  - C8: reference `:545` sits in `REF-0005-09`; the moved table rows
    `:549-552` equal the table `main` held.
  - C9: every ID or range in the test-plan header (`:7-12`) has a
    `TC-0005-*` row; superseded `179`, `183`, `254`, `271` and `281` are
    not listed.
  - C10: `TC-0005-33`, `41`, `51` and `55` differ from the last reviewed
    text only by the dropped "Proposed".
  - C11: superseded `REQ-HRN-179`, `183`, `254`, `271` and `281` appear
    only in supersession markers, the superseded rows, Versions entries
    and sentences naming them as superseded.
  - C12: every `D*` of the delta is in `docs/decisions.md` at the pin
    with an empty `superseded_by` cell.
- Orchestrator checks on disk of worker claims: the RFC head (`:1-100`)
  read directly; the history supplement (`:1-40`) read directly; the
  `8c5b9ea3` commit message read with `git log -1`; the `grep` of the RFC
  for "Proposed RFC-0044" and the superseded IDs.
- Clean item confirmed: the v1.35 history entry matches `main`'s inline
  text line for line in the orchestrator's read.
- Session commander rulings respected: RFC-0005 `requires` lists only
  `0000` (no back edge to RFC-0044).
- Worker transcript: one worker, zero compactions, shell reads, file reads
  and its hand-back only; zero file writes, edits, agent launches or git
  mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of the
  RFC, `npm run agents:sync -- --check`, `npm test`, `npm run check` and
  `npm run audit:refs`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
- Write scope: the orchestrator wrote this report and no other tracked
  file.
- Template step 4 repair by the calling session: the report was renamed
  from minute `18-16` to `18-17`, the UTC minute of its last write, and
  its `REPORT:` line now names that path. No finding, verdict or count
  changed.
