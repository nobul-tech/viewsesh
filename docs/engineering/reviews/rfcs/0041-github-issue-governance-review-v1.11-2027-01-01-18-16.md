# RFC-0041 Review: GitHub issue governance (v1.11)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0041-github-issue-governance.md (v1.11, #475) at commit b0b07712, delta origin/main f26c18f4 to b0b07712 read against the last reviewed change 755cc07b to 80283e6a
ROUND: 7
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R7-COR-01 REQ-ISS-018 failure clause pairs the REQ-HRN-252, 276, 289 overflow and REQ-HRN-294 over-bound triggers with owner author and repair "npm run agents:sync followed by npm run check", which cannot clear them and differs from the governing rows and their cited controls
EVIDENCE: verification-only review under D2f16-026 and D2f16-041; pinned b0b07712777edde1bf772e2c73dcfc319c0816a8ad05b1a4fc1967909a7a82e5; branch replayed onto f26c18f4 (#554) since the last committed report, so the delta was re-read against git diff 755cc07b 80283e6a; commits 564a2d2c and 8c5b9ea3 read; rfcs/0041-github-issue-governance.md:7, :20, :29-57, :118, :141-142, :323-341, :451; docs/engineering/rfcs/0041-github-issue-governance-history.md:7-15; docs/engineering/rfcs/0041-github-issue-governance-test-plan.md TC-0041-01 and TC-0041-02 rows of REQ-ISS-018; docs/engineering/rfcs/0005-agent-harness-test-plan.md:44, :47, :62, :80; docs/engineering/rfcs/0044-agent-types-test-plan.md:7; rows REQ-HRN-067, 187, 252, 254, 276, 289, 294, 295, REQ-AGT-001, REQ-AGT-003, REQ-ISS-017 at the pin; tools/agent-sync/src/overflows.ts:35-38; tools/agent-sync/src/sync.ts:1629, :2574; agents/profiles/issue-writer.md:15; package.json:18; docs/features.json F-ISS-004; docs/decisions.md rows D1062-003, D1062-005, D2f16-048, D2f16-049, D8efc-003, D8efc-004, D40ff-008, D2ffd-004, D2ffd-005, D8326-004 at the pin; npm run check:refs on the three RFC-0041 files (0 blocking, 0 warning); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.11-2027-01-01-18-16.md
```

## REV-0041-02: Subagent dispatch and consolidation

- **Scope of the review.** Round 7 verification-only review of the RFC-0041
  delta since its last committed report (v1.10, Round 6, pinned `4a6da7be`
  before the replay onto `f26c18f4`). From Round 4 on, only blocking findings
  are raised; other points appear below as observations.
- **Pinned revision:**
  `b0b07712777edde1bf772e2c73dcfc319c0816a8ad05b1a4fc1967909a7a82e5`. The
  branch was replayed onto `origin/main` `f26c18f4` after Round 6, which
  rewrote its history; the full delta against `origin/main` was therefore
  re-read and compared sentence by sentence with the last reviewed change
  (`git diff 755cc07b 80283e6a`). `git status --porcelain` printed nothing at
  dispatch.
- **What changed since the last review:** the entry renumbered from v1.10 to
  v1.11 above the v1.10 entry of `#554`, with `v1.8` archived into the
  history supplement; `564a2d2c` rewrote the budget clause of the
  `REQ-ISS-018` row to adopt the soft budget of `REQ-HRN-294` and added its
  context-window bound as a failing trigger, extended the v1.11 entry and
  updated both `REQ-ISS-018` test-plan rows (adding `TC-0005-58`);
  `8c5b9ea3` dropped "Proposed" before RFC-0044 in the row, the Design
  paragraph and the test plan, and added `requires: "0044"`.
- **Dispatch:** `1 dispatched, 1 completed`: one Pass 0 worker, run as a
  general-purpose agent under read-only instructions (the harness offers no
  `research` type), given twelve claims (frontmatter version, `requires`
  edge and maturity, Versions layout and archive, every statement of the
  v1.11 entry, the superseded row, every cited ID and figure of the
  `REQ-ISS-018` row, the Design paragraph, both test-plan rows and their
  controls, every cited `D*` row, `check:refs`, and the sentences where
  `main`'s text and the branch's meet). No retry was needed. Passes 1 to 4
  were not run.
- **Consolidation:** the worker returned two blocking candidates. The
  orchestrator checked both on disk. The budget-clause finding stands as
  `R7-COR-01`. The Design-sentence finding is demoted to an observation: its
  sentence is unchanged since Round 6 apart from the dropped "Proposed"
  label, and it reads as a description of where the work first sat, not as
  a claim that `#431` still owes it.
- **Observations (not findings):**
  - Design, `rfcs/0041-github-issue-governance.md:332-333`: "OpenCode native
    agent generation, first part of that completion, arrives with `#475`"
    follows a parenthesis that now defines the `#431` completion as
    `harness-eval` enrollment only. "formerly part of that completion" would
    read more plainly; `REQ-AGT-001` narrows the deferral of that generation
    to `#431`.
  - The v1.11 entry still says "Proposed RFC-0044" and names neither the
    added `requires: "0044"` nor the reworded Requirements intro line. No
    row of RFC-0000 makes this a defect (`REQ-GOV-016` governs the inline
    count and archive), and the acceptance commit keeps Versions entries as
    written.
  - `docs/features.json` still notes `F-ISS-004` as pending `#431` OpenCode
    native agent-sync, which `REQ-AGT-001` moves to `#475`; the file is
    outside this review's target.

## REV-0041-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R7-COR-01] Pass 0 | rfcs/0041-github-issue-governance.md:142 (REQ-ISS-018 failure clause) | Authority: REQ-GOV-020, REQ-GOV-029, D40ff-008, REQ-HRN-294
Finding: [ears] The failure clause gives one diagnostic for every trigger: "if sync drift, lint failure, a REQ-HRN-252, REQ-HRN-276 or REQ-HRN-289 overflow or a REQ-HRN-294 total above its context-window bound occurs, then npm run check shall exit non-zero naming the file, owner (author), repair (npm run agents:sync followed by npm run check) and retest". For the budget triggers that repair cannot clear the failure, because rerunning sync leaves every size unchanged, and it differs from the governing rows. The REQ-HRN-294 over-bound trigger, new in this delta, is the clearest case.
Evidence: REQ-HRN-294 requires, above the 1,750,000-character bound, exit 1 printing "each file counted with its size and the two remediation actions (move non-normative text to supplements or read by section)", with "the profile's owner" taking one and rerunning npm run agents:sync. tools/agent-sync/src/overflows.ts:37 prints that text, addressed to "The owner of <profile file>". REQ-HRN-276 and REQ-HRN-289 carry their own remediation actions. The unit row of TC-0041-02 names TC-0005-25, TC-0005-40 and TC-0005-58 as the controls of these triggers, and TC-0005-58 (docs/engineering/rfcs/0005-agent-harness-test-plan.md:80) asserts the REQ-HRN-294 output, not "owner (author)" and "npm run agents:sync followed by npm run check". Two test authors reading REQ-ISS-018 would assert different output for the same run, and the repair the clause names cannot clear the trigger (D40ff-008).
Resolution condition: the REQ-ISS-018 failure clause keeps owner `author` and repair "npm run agents:sync followed by npm run check" for sync drift and lint failure only. For the REQ-HRN-252, 276 and 289 overflows and the REQ-HRN-294 over-bound trigger, it states that npm run check exits non-zero with the diagnostic, owner and remediation of the governing REQ-HRN row, for example by citing those rows. The TC-0041-02 sentence that names TC-0005-25, TC-0005-40 and TC-0005-58 as the controls then matches the clause.
```

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; verification-only review).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; verification-only review).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; verification-only review).

### Pass 4: Operability, rollout, migration and verification

None (not run; verification-only review).

## REV-0041-04: Disposition Ledger

Round 6 closed with no open finding: its one correction, `R5-COR-01`, was
`Ruled` under `D2f16-026` and verified in the Round 6 report
(`0041-github-issue-governance-review-v1.10-2027-01-01-05-45.md`). No
earlier finding is open, so the ledger is `complete` and holds no row to
audit. The Round 6 observation on the owner and retest wording of the
`REQ-ISS-018` failure clause is now a finding because this delta adds the
`REQ-HRN-294` over-bound trigger to that clause.

Claims checked at the pin, all holding unless noted:

| Claim | Result |
| --- | --- |
| C1 frontmatter version | `version: "1.11"` (`:7`) equals the top entry (`:29`) |
| C2 `requires` edge | `"0044"` added (`:20`); RFC-0044 is Accepted (`D2f16-049`); RFC-0044 requires 0000 and 0005, RFC-0005 requires 0000, so no cycle |
| C3 Versions layout | three inline entries (v1.11, v1.10, v1.9) plus pointer "v1.0 to v1.8" (`:57`); `v1.8` archived word for word as on `origin/main` (history `:7-15`); intro and `## Supplements` line say "v1.0 to v1.8"; branch entry above `main`'s |
| C4 v1.11 entry | each statement true at the pin; `REQ-HRN-254` is superseded by `REQ-HRN-294` and `REQ-HRN-295`; `D2f16-048` makes profile budgets soft |
| C5 superseded row | `REQ-ISS-016` is `main`'s row with "Superseded by REQ-ISS-018 (v1.11)." in front (`:141`) |
| C6 cited IDs and figures | every cited ID live where cited as live; `360,000` equals `agents/profiles/issue-writer.md:15`; 24,000 bytes and 36,000 characters match their rows; `F-ISS-004` is `failing`; failure clause: `R7-COR-01` |
| C7 Design paragraph | holds as an observation (`REV-0041-02`) |
| C8 TC-0041-01 row | both definitions are `REQ-AGT-001` outputs and tracked; `--root`, `--check` and the drift message match `sync.ts`; `package.json:18` holds the step |
| C9 TC-0041-02 rows | intro range right; `TC-0044-01` exists; `TC-0005-22`, `25`, `40`, `58` are the lint and budget cases; see `R7-COR-01` for the clause they control |
| C10 `D*` rows | every cited `D*` is a row of `docs/decisions.md` at the pin |
| C11 `check:refs` | 3 files scanned, 0 blocking, 0 warnings |
| C12 meeting sentences | hold |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: Round 6 held 0 and this review holds 1 (0 + 1 + 0).
Under the Round 5 ceiling this failing verification goes to the session
commander for a ruling before any further review run.

## REV-0041-05: Verification evidence

- **Commit and tree:** `git rev-parse HEAD` in the reviewed worktree gave
  `b0b07712`; `git status --porcelain` printed nothing at dispatch. By the
  end, sibling runs of the same round had added their own report files;
  this run added only this report.
- **Delta:** `git diff origin/main HEAD` and `git diff 755cc07b 80283e6a`
  over the three RFC-0041 files, read whole by the orchestrator, plus
  `git show 8c5b9ea3` on the RFC file and the test plan and the commit log
  of the branch over those files and RFC-0044.
- **Orchestrator checks on disk of worker claims:** lines 323-341 of the RFC
  read whole; `npm run --silent rfc -- 44 --req REQ-AGT-001`;
  `npm run --silent rfc -- 5 --req REQ-HRN-294`;
  `tools/agent-sync/src/overflows.ts:35-38` and `sync.ts:1629`;
  `TC-0005-25` and `TC-0005-58` of the RFC-0005 test plan; `v1.8` archive
  text compared with the removed inline text.
- **Run by the orchestrator:** `npm run check:refs` on the three files
  (0 blocking, 0 warnings).
- **Run by the worker:** `npm run --silent rfc` on rows `REQ-HRN-067`,
  `187`, `252`, `254`, `276`, `289`, `294`, `295`, `REQ-ISS-017`, the
  active RFC-0000 rows and the RFC-0044 header; `git grep` over
  `docs/decisions.md` and `requires:` lists; `npm run check:refs`.
- **Reviewer sources (`REQ-HRN-181`):** this run follows the worktree copies
  of the reviewer skill and template, which the brief assigned.
- **Not run, by the scope of the review:** Passes 1 to 4, `npm test`,
  `npm run check` and the generator in any mode.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file; the worker wrote no file. The calling session owns `git add`,
  `commit` and `push` (`D8efc-002`).
- **Template step 4 repair by the calling session:** the report was
  renamed from minute `18-15` to `18-16`, the UTC minute of its last
  write, and its `REPORT:` line now names that path. No finding, verdict
  or count changed.
