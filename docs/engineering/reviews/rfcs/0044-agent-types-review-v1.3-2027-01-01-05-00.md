# RFC-0044 Review: Agent types (v1.3)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0044-agent-types.md (v1.3, #475) at commit 8c825237
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: commit 8c825237 (base on main e7df09c3; branch replayed onto main since Round 4, flagged as a history rewrite; the four RFC-0044 files are byte-identical to pre-replay a1554b66 and to the backup branch head c1995cea); rfcs/0044-agent-types.md; docs/engineering/rfcs/0044-agent-types-reference.md; docs/engineering/rfcs/0044-agent-types-test-plan.md; docs/engineering/rfcs/0044-agent-types-history.md; the amendment diff 127291dd to 8c825237 over rfcs/0005-agent-harness.md, rfcs/0041-github-issue-governance.md, rfcs/README.md, docs/features.json, agents/rules/harness.md, docs/engineering/rfcs/ and docs/traceability.md; rfcs/0000-rfc-process.md (Amendments, Synchronized rounds); docs/engineering/reviews/RRR-TEMPLATE.md; the four committed RFC-0044 reports (v1.0 01-10, v1.1 02-30, v1.2 03-30, v1.3 03-40); the author's 72-row cumulative Disposition Ledger; docs/decisions.md rows D2f16-001 to D2f16-004, D2f16-017, D2f16-021, D2f16-022, D2f16-034, D2f16-036, D2f16-045, D2f16-046, D2f16-047, D40ff-008, D65ce-066, D8326-004, D8326-010, D1062-001; tools/agent-sync/src/sync.ts at 410b444a and 8c825237; issues #475 (pinned text), #544, #545, #546 and #495 (read live); npm run check:refs on the four RFC-0044 files (33 blocking, all citations of the five superseded IDs, ruled to move in the generator change); byte-identity check of the five superseded cells and the moved table (11 of 11 pass)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-00.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-00.md, docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-00.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Pinned commit:** `8c825237`, with `e7df09c3` as its base on `main`.
  Round 4 reviewed `a1554b66`. Since then the branch was replayed onto
  `main`, which rewrites every commit ID (`a1554b66` is now `c247ea67`),
  and one commit was added: `8c825237`, which amends Accepted RFC-0005
  (v1.36) and RFC-0041 (v1.10) as `REF-0044-03` specifies. Because history
  was rewritten, the four RFC-0044 files were compared on disk against both
  the pre-replay commit `a1554b66` and the backup branch that keeps the old
  commits reachable: both diffs are empty. The text Round 4 passed is the
  text at the pinned commit.
- **Scope of this round (`D2f16-036`):** shared Round 5 of a synchronized
  round over RFC-0005, RFC-0041 and RFC-0044, the ceiling of
  `REQ-GOV-023`. It is a verification round that raises blocking findings
  only. It covers three things: that RFC-0044 v1.3 is unchanged; that the
  72-row ledger still holds on disk after the replay and the amendment;
  and that the amendment does what `REF-0044-03` says without
  contradicting a `REQ-AGT` row. RFC-0005 and RFC-0041 as such are
  reviewed in the two sibling reports of this round.
- **Dispatch:** five isolated read-only pass workers, one per pass (Pass 0
  to Pass 4), as `general-purpose` agents under read-only instructions,
  because Claude Code offers no `research` type. Five dispatched, five
  completed, no retry. All five ran in one batch and none saw another
  pass's output. The ten rows are unchanged readable EARS sentences, so
  the Pass 0 halt for pervasive ambiguity could not apply.
- **Result of the passes:** no pass reported a blocking defect: no wrong or
  undetermined test outcome; no contradiction between a row, Design and
  its case, or between a `REQ-AGT` row and the amended Accepted text; no
  failure clause without owner, action, retest or negative control; no
  cited `D*` ID absent at the pinned commit; no factual, citation, ID or
  arithmetic error that changes an obligation. No pass reported an earlier
  finding reopened.
- **Non-blocking observations:** the passes counted 41 observations before
  merging (Pass 0: 8, Pass 1: 7, Pass 2: 9, Pass 3: 8, Pass 4: 9), many of
  them the same point seen from several passes. `D2f16-036` bars raising
  them from the fourth round on, so none is a finding and none has an ID.
  They are handed to the calling session as candidates for `#546`.
- **Duplicates merged, class changes, nits routed:** none, since no finding
  was raised.
- **Comparison of `REF-0044-03` with the amendment (Pass 2, confirmed by
  Pass 0 and by the orchestrator's reading of the diff):** each of the
  fifteen rows of the table is done as stated, unchanged as stated, or one
  of four departures the session commander accepted before dispatch:
  - `REQ-ISS-016` also takes a successor (`REQ-ISS-018`), where "Order"
    names only the four `REQ-HRN` rows.
  - The rollback gap for `.grok/agents/` and `.opencode/agents/` is
    recorded in RFC-0005 "Security and privacy" with owner and trigger,
    the second of the two outcomes the table row allows.
  - Self-read route 3 leaves `REQ-HRN-255` unchanged.
  - `REQ-HRN-283` had one citation moved to `REQ-HRN-188`.

  None contradicts a `REQ-AGT` row. Each successor cites the row "Order"
  names: `REQ-HRN-186` and `188` cite `REQ-AGT-003`, `REQ-HRN-187` cites
  `REQ-AGT-001`, `REQ-HRN-189` cites `REQ-AGT-005`, and both amended
  `Versions:` entries list the narrowed clauses.
- **One outcome per generated file:** for each of the six definition paths
  the keys and values of `REQ-AGT-001`, `003`, `005` and `006` and of the
  forms table in `REF-0044-02` were set beside `REQ-HRN-186` to `189`,
  `283` and `REQ-ISS-018` and the amended cases `TC-0005-27`, `33`, `41`,
  `51` and `55`. No key or value is required two ways. The successors take
  the Antigravity `tools` list and the Claude Code and Cursor `model` key
  from the `REQ-AGT` rows by reference; the only literal left,
  `model: inherit` in `REQ-HRN-188`, is the Antigravity value
  `REQ-AGT-005` also requires, and the eight base names hold the
  `write_file` and `edit_file` that `REQ-HRN-187` requires.
- **Residue search:** RFC-0005 and RFC-0041 at the pinned commit hold no
  active text that still gives `model: inherit` to a Claude Code or Cursor
  definition, a literal Antigravity `tools` list, OpenCode agent
  generation deferred to `#431`, or a read, scratch-write and shell
  allow-list for `issue-writer`. Those survive only in superseded cells,
  `Versions:` entries and the table moved to `REF-0005-09`.
- **Known and ruled before dispatch, tested and not raised:**
  - RFC-0044 and its supplements cite the five superseded IDs, so
    `npm run check:refs` reports 33 blocking lines on them. `REF-0044-03`
    schedules that move as a citation-only cleanup in the generator change
    of the same pull request (`D1062-001`). Each citation was read: none
    sits in an obligation clause, and moving it changes what no row
    obliges. The narrowing preambles of `REQ-AGT-001`, `003` and `005`
    name clauses the successors no longer hold, so the cleanup there needs
    lineage wording naming the superseded row, not a bare ID swap; that is
    a note for the cleanup's author, not a defect of the reviewed text.
  - The successors cite rows of Proposed RFC-0044 and neither amended RFC
    `requires` it until the acceptance commit of the same pull request.
    Nothing was found that stays wrong after that commit.
  - "Sources" S1 and S2 cite pre-replay commit IDs, which stay reachable
    through the backup branch until the pull request merges.
- **Review caps (`D2f16-036`) and halts (`REQ-GOV-023`):** open totals by
  round are 33, 20, 22, 0 and 0. An open total already at `0` is converged
  and trips no halt, and the Round 5 ceiling halts only with an open
  finding; none is open.

## REV-0044-03: Consolidated findings

None

No objection and no correction was raised in Pass 0, Pass 1, Pass 2, Pass 3
or Pass 4, and no risk or recommendation is raised from the fourth round on
(`D2f16-036`). No earlier finding remains open; all 72 appear in the ledger
section below.

## REV-0044-04: Disposition Ledger

The author's cumulative ledger is the one Round 4 audited: 72 rows for the
33 findings of Round 1, the 17 of Round 2 and the 22 of Round 3. Round 4
raised none, so no row was added. RFC is `rfcs/0044-agent-types.md`, REF is
`docs/engineering/rfcs/0044-agent-types-reference.md`, TP is
`docs/engineering/rfcs/0044-agent-types-test-plan.md` and H5 is
`rfcs/0005-agent-harness.md`.

Commits and lines: the ledger names pre-replay commits. Each resolves as a
commit, stays reachable through the backup branch and maps to a commit of
the replayed branch (`097f8e5c` to `dc3f9827`, `ad29ecc5` to `41ef6471`,
`a7708f8f` to `b992197e`, `3982f3f3` to `8981c948`, `a1554b66` to
`c247ea67`). Because the four RFC-0044 files are byte-identical between
`a1554b66` and `8c825237`, every RFC, REF and TP line Round 4 named holds
at the pinned commit. Lines the ledger cites in RFC-0005 or RFC-0041 moved
with the amendment; those rows were found by content.

Audit result: the ledger is complete.

- **Counts:** the finding heads of the four committed reports are 33, 17,
  22 and 0, and the ledger holds the same IDs per round and code.
- **Rows the amendment could reopen, verified in full:** `R1-COR-11`,
  `R2-COR-01`, `R1-RISK-07`, `R3-RISK-02`, `R3-RISK-07` and `R3-RISK-08`.
  Each rests on RFC-0005 or RFC-0041 text that `8c825237` changed. All six
  stay closed; the table below says why.
- **All other rows, spot-checked:** every disposition is one its class
  allows, every `Residual risk recorded` row has an owner, a trigger and a
  section on disk, and the fix text of every `Fixed` and `Adopted` row
  sampled (all fifteen `COR` rows, seven `REC` rows and the rows of the
  Pass 2 to Pass 4 slices) is on disk at the pinned commit.
- **Issues read live:** `#546` is open, of type Task, and lists the eleven
  deferred recommendations and the four risks recorded as residual by ID;
  `#544` is open, of type Task, with no "blocked by" edge; `#545` and
  `#495` are open, of type Task, and hold what their rows say.
- **Hygiene:** the ledger holds no private path, personal address or
  transcript text (`P11`). No row is evaded or contradicted on disk.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: closed. RFC:87 and RFC:128-144 unchanged; TP:35 unchanged. |
| `R1-OBJ-02` | `OBJ` | `Ruled` | `D2f16-046`, which supersedes `D2f16-045`. Audit: closed. `docs/decisions.md:522` holds the row; RFC:80 carries the base set. |
| `R1-COR-01` | `COR` | `Fixed` | `097f8e5c`. Audit: closed. RFC:85, RFC:86, TP:32 controls 3 to 5. |
| `R1-COR-02` | `COR` | `Fixed` | `097f8e5c`. Audit: closed. RFC:83, TP:30. |
| `R1-COR-03` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`. Audit: closed. RFC:81, TP:27. |
| `R1-COR-04` | `COR` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: closed. RFC:78, TP:21, TP:24. |
| `R1-COR-05` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit: closed. RFC:101-108, TP:22 inputs 1 to 12. |
| `R1-COR-06` | `COR` | `Fixed` | `097f8e5c`. Audit: closed. RFC:84, RFC:183-191, TP:31. |
| `R1-COR-07` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`. Audit: closed. TP:26 controls 3 and 4, TP:28 to TP:30. |
| `R1-COR-08` | `COR` | `Fixed` | `097f8e5c`. Audit: closed. RFC:171-173, TP:22 input 5. |
| `R1-COR-09` | `COR` | `Fixed` | `ad29ecc5`. Audit: closed. The four files hold no stop-responding claim. |
| `R1-COR-10` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`. Audit: closed. RFC:80, REF:166-173, TP:26. |
| `R1-COR-11` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit, in full: closed. Each Accepted row RFC:78, 80 and 82 name is now superseded in H5:202, 206, 234 and 244 and RFC-0041:135, and each successor (H5:209-212, RFC-0041:137) takes the narrowed value from the `REQ-AGT` row by reference, so no successor restates a clause a `REQ-AGT` row overrides. |
| `R1-COR-12` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit: closed. RFC:242-248, RFC:256-265; the controls the table names are untouched by the amendment. |
| `R1-RISK-01` | `RISK` | `Residual risk recorded` | Owner: the commander. Trigger: the ruling. Audit: resolved. Recorded as `D2f16-047` (`docs/decisions.md:523`), applied at RFC:85 and RFC:112-116. |
| `R1-RISK-02` | `RISK` | `Residual risk recorded` | Owners and triggers per route, REF:319-321. Audit: resolved. Route 3's trigger fired with `REQ-HRN-255` left unchanged, an accepted departure; no `REQ-AGT` row depends on it. |
| `R1-RISK-03` | `RISK` | `Residual risk recorded` | Owner: the session commander who records acceptance. REF:322. Audit: resolved. Owner, trigger and action stand. |
| `R1-RISK-04` | `RISK` | `Residual risk recorded` | Owner: the session commander who starts the session. REF:317. Audit: resolved. |
| `R1-RISK-05` | `RISK` | `Residual risk recorded` | Owner: `#545`. Trigger: each case 04 launch. Audit: resolved. RFC:256-265; matcher at `tools/agent-sync/src/sync.ts:429` unchanged. |
| `R1-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. TP:45-55. Audit: resolved. |
| `R1-RISK-07` | `RISK` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit, in full: closed. REF:218-253. The amendment gave the four rows fresh successors as the row records, and the test files the rule names are still the only ones under `tools/` that assert those literals at `e7df09c3`. |
| `R1-RISK-08` | `RISK` | `Residual risk recorded` | Owner: session commander. REF:318. Audit: resolved. `#544` open, type Task. |
| `R1-RISK-09` | `RISK` | `Residual risk recorded` | Owners, triggers and recovery per surface, REF:323-326, REF:332-335. Audit: resolved. |
| `R1-RISK-10` | `RISK` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: closed. REF:294-311; the amendment adds no file that names a generated directory. |
| `R1-REC-01` | `REC` | `Fixed` | `097f8e5c`. Audit: resolved. No vendor quote changed; pages not re-read. |
| `R1-REC-02` | `REC` | `Adopted` | `REF-0044-05`. Audit: resolved. REF:337-361, RFC:231-233. |
| `R1-REC-03` | `REC` | `Adopted` | Scope table. Audit: resolved. REF:261-273; every item of `#475` keeps its home and the amendment took over none. |
| `R1-REC-04` | `REC` | `Fixed` | `097f8e5c`. Audit: resolved. TP:32. |
| `R1-REC-05` | `REC` | `Answered` | Landing order. Audit: resolved. REF:25-37. |
| `R1-REC-06` | `REC` | `Adopted` | Writer pointer, block convention, example. Audit: resolved. REF:122-141. |
| `R1-REC-07` | `REC` | `Adopted` | Requirements preamble. Audit: resolved. RFC:69-74. |
| `R1-REC-08` | `REC` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: resolved. RFC:250-254. |
| `R1-REC-09` | `REC` | `Adopted` | Line endings. Audit: resolved. TP:13-16, TP:25. |
| `R2-COR-01` | `COR` | `Fixed` | `a7708f8f`. Audit, in full: closed. REF:207 agrees with H5:1378-1380 and REF:208 with H5:1612-1627 and H5:1644-1653; the ripple search rerun over amended RFC-0005 finds no hit that contradicts a `REQ-AGT` row. |
| `R2-COR-02` | `COR` | `Fixed` | `a7708f8f`. Audit: closed. RFC:69-74. |
| `R2-COR-03` | `COR` | `Fixed` | `a7708f8f`. Audit: closed. RFC:95-100, TP:22 input 3. |
| `R2-RISK-01` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved. REF:223-236; the consumer moves are scheduled for the generator change of the same pull request. |
| `R2-RISK-02` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved. TP:53-67, RFC:161-163. |
| `R2-RISK-03` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:87, REF:287-292. |
| `R2-RISK-04` | `RISK` | `Residual risk recorded` | Owner: `#545`. Audit: resolved. RFC:256-265; `#545` open, type Task. |
| `R2-RISK-05` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:246; `#495` open and carries the settings-load question. |
| `R2-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. Audit: resolved. TP:68-75. |
| `R2-REC-01` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. REF:30-37. |
| `R2-REC-02` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:121-123. |
| `R2-REC-03` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, all five parts. |
| `R2-REC-04` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:163-166, RFC:222-230, RFC:258-261. |
| `R2-REC-05` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:63-65. |
| `R2-REC-06` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:244, RFC:250-254. |
| `R2-REC-07` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. RFC:105-107, TP:22 input 9. |
| `R2-REC-08` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved. REF:332-335. |
| `R3-RISK-01` | `RISK` | `Fixed` | `a1554b66`; RFC:161-163, TP:65-67. Audit: resolved. |
| `R3-RISK-02` | `RISK` | `Fixed` | `a1554b66`; REF:208. Audit, in full: resolved. The RFC-0005 steps stand as written (H5:1612-1627), and the amendment records the gap for both directories and the Antigravity list at H5:1644-1653 with owner (session commander) and trigger (the rollback pull request), which the row allowed. |
| `R3-RISK-03` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:327. Audit: resolved. |
| `R3-RISK-04` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:328, RFC:246. Audit: resolved. |
| `R3-RISK-05` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:329. Audit: resolved. |
| `R3-RISK-06` | `RISK` | `Fixed` | `a1554b66`; REF:245-250. Audit: resolved. |
| `R3-RISK-07` | `RISK` | `Fixed` | `a1554b66`; REF:223-236. Audit, in full: resolved. H5:202, 206, 234 and 244 carry `Superseded by`; H5:209-212 cite the `REQ-AGT` row the paragraph names for each; the v1.36 `Versions:` entry lists the narrowed clauses. |
| `R3-RISK-08` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:330. Audit, in full: resolved. The amendment answered the open question by giving `REQ-ISS-016` the successor `REQ-ISS-018`; the row on disk is now dated, which `#546` already owns. |
| `R3-REC-01` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-02` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-03` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-04` | `REC` | `Fixed` | `a1554b66`; RFC:22-29, RFC:41-42. Audit: resolved. Three entries inline, one pointer, v1.0 in the history supplement. |
| `R3-REC-05` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-06` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-07` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-08` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-09` | `REC` | `Answered` | The dependency on `#544` was removed. Audit: resolved. `#544` open, type Task, no "blocked by" edge. |
| `R3-REC-10` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-11` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-12` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-13` | `REC` | `Fixed` | `a1554b66`; REF:318. Audit: resolved. |
| `R3-REC-14` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |

Counts: this round raises no risk and no recommendation, so its block
records none. The 24 risks and 31 recommendations of Rounds 1 to 3 stay
resolved as Round 4 recorded them. Open totals for the halts of
`REQ-GOV-023`: 33, 20, 22, 0 and 0.

## REV-0044-05: Verification evidence

- **Commit and tree:** `8c825237`; `git status --porcelain` printed nothing
  before dispatch and again after the five passes handed back.
- **Unchanged text:** `git diff --stat` over the four RFC-0044 files
  between the backup branch head and `8c825237`, and between `a1554b66`
  and `8c825237`, prints nothing (run by the orchestrator and again by
  Pass 0 and Pass 4).
- **Read in full by the orchestrator:** the four RFC-0044 files; the
  hand-written amendment diff of `rfcs/0005-agent-harness.md`,
  `rfcs/0041-github-issue-governance.md`, `rfcs/README.md`,
  `docs/features.json`, `agents/rules/harness.md`, `docs/engineering/rfcs/`,
  `docs/engineering/rfc-summary.md` and `docs/traceability.md`; the
  author's ledger; the Round 4 report; the report template; and
  "Synchronized rounds" and "Amendments" of `rfcs/0000-rfc-process.md`.
  The generated JSON indexes in the diff were not read.
- **Orchestrator checks at the pinned commit:**
  - The byte-identity script of the amendment reports 11 of 11 `PASS`: the
    five superseded cells keep their text after the prefix, the
    "Antigravity subagents" table moved once and whole to `REF-0005-09`,
    and the RFC-0041 v1.7 entry moved once and whole to its history file.
  - `npm run --silent check:refs` over the four RFC-0044 files scans 4
    files with 33 blocking lines and 0 warnings; every line is a citation
    of `REQ-HRN-179`, `183`, `271`, `281` or `REQ-ISS-016`.
  - `git merge-base` of the pinned commit and `main` is `e7df09c3`.
  - `git diff --stat 410b444a 8c825237 -- agents tools/agent-sync` lists
    one line of `agents/rules/harness.md` and four lines of
    `tools/agent-sync/test/sync.test.ts`; the generator source is
    unchanged.
- **Orchestrator spot-checks of pass claims, each rerun:**
  - `docs/decisions.md:522` and `:523` hold `D2f16-046` and `D2f16-047`.
  - `agents/prompts/rfc-writer.md` and `agents/prompts/hook-writer.md`
    hold neither a `REQ-HRN-183` or `REQ-HRN-187` citation nor the
    calling-session sentence, so sync stops under `REQ-HRN-187` until the
    generator change adds both when the two types join the roster.
  - `#546`, read live, lists eleven `R3-REC` and four `R3-RISK` IDs.
  - `docs/engineering/context-profiles.md:218` holds the `harness` area
    row of the `code-agent` profile.
- **Pass results in short:** Pass 0 confirmed all 16 distinct `D*` IDs as
  rows at the pinned commit, one expected outcome for `REQ-AGT-001`,
  `003`, `005`, `006` and `007` beside the amended rows, and every literal
  pinned "at `410b444a`". Pass 1 confirmed that no statement of Summary,
  Motivation, Alternatives or the scope table is made false and that the
  amended text takes back nothing `D2f16-001` to `D2f16-004`, `D2f16-046`
  or `D2f16-022` ask for. Pass 2 gave a verdict for each of the fifteen
  rows of `REF-0044-03` and compared each superseded cell with its
  successor clause by clause. Pass 3 confirmed the recorded rollback gap,
  the unchanged "Read-only pass workers" control, the controls the
  RFC-0044 security table names, and `P11` hygiene of the four files and
  the four earlier reports. Pass 4 confirmed the amended test plans, the
  three `failing` features the amendment touches (`F-HRN-179`,
  `F-HRN-188`, `F-ISS-004`), that no feature lists a `REQ-AGT` ID before
  acceptance, and the replay map.
- **Not re-read:** the vendor pages S4 to S8; no quote from them changed.
- **Not run:** `npm run agents:sync` and `npm run governance:sync` in any
  mode, any harness command-line tool, any test suite and `npm run check`.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file. Each pass worker wrote one result file under the ignored scratch
  directory.
