# RFC-0020 Review: Harness Antigravity (v1.4)

- Review of: [RFC-0020](../../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0020)

## REV-0020-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0020-harness-antigravity.md (v1.4, #475) at commit 593c501
ROUND: 6
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R6-COR-03 rfcs/0020-harness-antigravity.md:333-334 ties native launch qualification "on CLI and App 2.0" to REQ-AGT-004 and #544, but REQ-AGT-004 case 04 and #544 cover the agy CLI only; App 2.0 qualification is a separate interactive record (RFC-0020 :132-134, :446)
EVIDENCE: verification-only review under D2f16-026 of the R6-COR-02 fix; pinned commit 593c501, parent 01197bae; git diff 01197bae 593c501 (RFC bullet and generated docs/engineering/context-profiles.md only; frontmatter version 1.4); docs/research/40ff-1-agy-mech-mechanisms.md:284-297; npm run rfc --req REQ-AGT-004, REQ-HRN-156, 174, 187; rfcs/0044-agent-types.md frontmatter (Proposed); docs/engineering/rfcs/0044-agent-types-test-plan.md:27, :53-64; issue:view 544; tools lines of the seven .agents/agents/*.md files; rfcs/0018-harness-claude-code.md:362-365 as the applied form of the ruling; check:refs on the RFC (0 blocking); docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-07-25.md as the prior run; PASSES lists the one pass run
REPORT: docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-07-36.md
```

## REV-0020-02: Subagent dispatch and consolidation

- **Scope of the review.** The prior verification
  (`0020-harness-antigravity-review-v1.4-2027-01-01-07-25.md`) failed with
  `R6-COR-02`. The session commander ruled it `Fixed` under `D2f16-026`
  with one writer edit: the probe covered the old read-only lists, and the
  write-enabled lists stay unproven until the `REQ-AGT-004` launch records
  on `#544`. Commit `593c501` rewrote the `subagents` Enforcement and
  Verified bullet (`rfcs/0020-harness-antigravity.md:329-335`). This run
  reads every claim in that bullet. Blocking findings only (round 4+
  rule). It is recorded as `ROUND: 6`, as the other verification reports
  of `#475` are.
- **Pinned commit:** `593c501`, parent `01197bae` (the head the prior
  verification reviewed). No history rewrite.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision, evidence and citations) on Opus received the
  bullet and eight claims to test. The harness offers no `research` worker
  type, so it ran as a general-purpose worker under read-only
  instructions. Passes 1 to 4 own no claim of the bullet and were not run.
- **Consolidation:** the worker verified seven claims and falsified one
  part of the `REQ-AGT-004` citation. The orchestrator verified the
  candidate on disk (see `REV-0020-05`) and kept it as `R6-COR-03`. The
  worker numbered it `R6-COR-01`; that ID is already taken in this round,
  so it was renumbered. Nothing was merged or dropped; no prose nit was
  routed.
- **Observations (not findings):**
  - The Delivery bullet (`:323-325`) lists four of the seven
    `.agents/agents/*.md` files, as the prior run recorded; `issue-writer`,
    `rfc-reviewer` and `rfc-writer` carry the same list. Unchanged by
    `593c501`.
  - `check:refs` still warns on the session shorthand "Phase 8" at lines
    52, 285, 411, 466 and 538; no changed line holds it.
  - The research-note label `40ff-1` is not a permanent identifier form;
    it predates `#475` and appears at `:161`, `:163` and `:342` too.

## REV-0020-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R6-COR-03] Pass 0 | rfcs/0020-harness-antigravity.md:333-334 | Authority: P8, REQ-AGT-004, REQ-HEN-012, REQ-HEN-020, D2f16-026, D40ff-008
Finding: The reworded bullet says the write-enabled lists and hook-writer "remain pending native launch qualification on CLI and App 2.0 (REQ-AGT-004 of Proposed RFC-0044, launch records on #544)". The parenthetical makes REQ-AGT-004 and #544 the qualification of both surfaces, but they cover the agy CLI only.
Evidence: REQ-AGT-004 (rfcs/0044-agent-types.md:81) rests on case 04 of TC-0044-01, which docs/engineering/rfcs/0044-agent-types-test-plan.md:27 runs "on the maintainer's Mac with agy", with evidence "command, agy version, session model, exit status" (:58-59). #544 scopes the launch to "the installed agy build". RFC-0020 :132-134 reads "Automated print-mode tiers evaluate agy CLI only; App 2.0 requires separate interactive surface qualification", and the risk row at :446 keeps CLI and App 2.0 records separate (REF-0020-03). The ruling wording and the applied RFC-0018 form (rfcs/0018-harness-claude-code.md:362-365) name no App 2.0 surface; "on CLI and App 2.0" survives from the pre-593c501 text and the new parenthetical attaches it to REQ-AGT-004.
Resolution condition: rfcs/0020-harness-antigravity.md:333-334 ties only the CLI launch to REQ-AGT-004 and #544 and gives App 2.0 its separate owner, for example "remain pending native launch qualification on CLI (REQ-AGT-004 of Proposed RFC-0044, launch records on #544) and on App 2.0 (separate interactive record, REF-0020-03, REQ-HEN-012)", or drops "and App 2.0"; no REQ-HAG-* row changes; check:refs reports 0 blocking. Alternatively, a session commander ruling under REQ-GOV-023 settles the item as Ruled.
```

The other claims of the bullet hold:

- **Probe 3b.** `docs/research/40ff-1-agy-mech-mechanisms.md:286-288` runs
  `agy -p --agent probe-reviewer` (probe 3b) on `agy` 1.5.28, and
  `:293-297` record `tools: [read_file, send_message]` removing
  `write_file`, `edit_file` and `run_command`: a read-only reviewer tool
  list, as the bullet now says.
- **RFC-0044 status.** `rfcs/0044-agent-types.md` frontmatter reads
  `status: Proposed`.
- **`#544`.** Open Task issue "harness: qualify generated agent
  definitions by live launch and retest per agy release"; each launch is
  recorded there as a comment.
- **`REQ-HRN-187`.** Puts `write_file` and `edit_file` in every
  `.agents/agents/*.md` allowlist and has each generated role's prompt
  state its write boundary, so the `advises` label and the prompt-boundary
  clause stand.
- **Generated `tools` lines.** Line 5 of all seven `.agents/agents/*.md`
  files reads `tools: [read_file, write_file, edit_file, grep_search,
  run_command, invoke_subagent, send_message, run_workflow]`.
- **Probe line.** `REQ-HRN-156` (reviewer and delegate profile probes
  through real child sessions, including `agy -p`) and `REQ-HRN-174`
  (native `hook-writer` launch evidence per surface) are unchanged and
  fit.
- **Applied form of the ruling.** Apart from `R6-COR-03`, the bullet
  follows `rfcs/0018-harness-claude-code.md:362-365`: "Verified" covers
  only the read-only probe, and the write-enabled definitions and
  `hook-writer` stay `pending` with a launch requirement and `#544`.
- **Edit scope.** `git diff 01197bae 593c501` changes only this bullet in
  the RFC (one hunk) and the two RFC-0020 rows of the generated
  `docs/engineering/context-profiles.md`; the frontmatter stays `1.4`.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0020-04: Disposition Ledger

`R6-COR-02` meets its resolution condition: line 331 now scopes
"Verified" to probe 3b's read-only reviewer tool list on `agy` 1.5.28,
the write-enabled lists and `hook-writer` are `pending` under
`REQ-AGT-004` with launch records on `#544`, `REQ-HRN-174` stays on the
Probe line, no `REQ-HAG-*` row changes and `check:refs` reports 0
blocking. `R6-COR-01` still holds at `593c501`. The ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R6-COR-01` | `COR` | `Fixed` (as ruled under `D2f16-026`) | `d6487bdf`, `01197bae`, `rfcs/0020-harness-antigravity.md:231-236`, `:329-331` |
| `R6-COR-02` | `COR` | `Fixed` (as ruled under `D2f16-026`) | `593c501`, `rfcs/0020-harness-antigravity.md:331-334` |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 1 in the first verification, 0 in the second, 1
in the third and 1 in this one (`R6-COR-03`). Under the review ceiling a
verification run that does not pass goes to the session commander for a
ruling before any further review run.

## REV-0020-05: Verification evidence

- `git log --oneline -6` of the reviewed worktree: head `593c5014`, then
  `01197bae`, `f436586c` and `d6487bdf`.
- `git diff --stat 01197bae 593c501`: `docs/engineering/context-profiles.md`
  (4 lines) and `rfcs/0020-harness-antigravity.md` (6 insertions, 2
  deletions); the full diff was read by the orchestrator.
- `rfcs/0020-harness-antigravity.md:1-12` at the worktree head:
  `version: "1.4"`.
- Orchestrator reads on disk: `docs/research/40ff-1-agy-mech-mechanisms.md:278-301`;
  `docs/engineering/rfcs/0044-agent-types-test-plan.md:20-64`;
  `git grep` of "App 2.0" and "case 04" at `593c501` over RFC-0020 and the
  RFC-0044 test plan (`:132`, `:446`); `git show 593c501:rfcs/0018-harness-claude-code.md`
  lines 358-368.
- `npm run --silent rfc -- --req REQ-AGT-004` (orchestrator and worker);
  `REQ-HRN-156`, `174`, `187` (worker).
- `npm run --silent issue:view -- 544` (orchestrator) and `gh issue view
  544` (worker): open, scoped to the installed `agy` build.
- `git grep -n "^tools:" 593c501 -- .agents/agents/`: seven identical
  eight-tool lists.
- `npm run check:refs -- rfcs/0020-harness-antigravity.md`: exit 0, 0
  blocking, 5 warnings (the "Phase 8" observations).
- Worker: zero file writes, zero git mutations, zero children.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0020, `npm run agents:sync`, `npm run governance:sync`, any test
  suite and `npm run check`.
- `REPORT:` names this report only; the calling session aligns the
  `REPORT:` lines of the round's reports under step 4 of the template
  workflow.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
