# RFC-0020 Review: Harness Antigravity (v1.4)

- Review of: [RFC-0020](../../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0020)

## REV-0020-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0020-harness-antigravity.md (v1.4, #475) at commit 69b6a3d5
ROUND: 6
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 of the ruled R6-COR-03 fix; pinned commit 69b6a3d5, parent 9b439032, grandparent 593c5014; git show --stat 69b6a3d5 (RFC bullet, generated docs/engineering/context-profiles.md and rfc-index.json only; frontmatter version 1.4); docs/research/40ff-1-agy-mech-mechanisms.md:286-297; npm run rfc --req REQ-AGT-004, REQ-HRN-156, 174, 187; rfcs/0044-agent-types.md frontmatter (Proposed); docs/engineering/rfcs/0044-agent-types-test-plan.md:27, :51-77; docs/engineering/rfcs/0020-harness-antigravity-reference.md:68-78 (REF-0020-03); rfcs/0020-harness-antigravity.md:132-134, :447, :451-453; issue:view 544; tools lines of the seven .agents/agents/*.md files; check:refs on the RFC (0 blocking); docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-07-36.md as the prior run; PASSES lists the one pass run
REPORT: docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-07-42.md
```

## REV-0020-02: Subagent dispatch and consolidation

- **Scope of the review.** The prior verification
  (`0020-harness-antigravity-review-v1.4-2027-01-01-07-36.md`) failed with
  `R6-COR-03`: the reworded bullet tied native launch qualification "on CLI
  and App 2.0" to `REQ-AGT-004` and `#544`, which cover the `agy` CLI only.
  The session commander ruled it `Fixed` under `D2f16-026` with split
  wording that keeps the App 2.0 gap visible, and ordered one
  verification-only run reading every claim in lines 331 to 335 against
  its citation. Commit `69b6a3d5` applies that wording. Blocking findings
  only (round 4+ rule). It is recorded as `ROUND: 6`, as the other
  verification reports of `#475` are.
- **Pinned commit:** `69b6a3d5`, parent `9b439032`, grandparent `593c5014`
  (the head the prior verification reviewed). No history rewrite.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision, evidence and citations) on Opus received the
  bullet and eight claims (C1 to C8) to test. The harness offers no
  `research` worker type, so it ran as a general-purpose worker under
  read-only instructions. Passes 1 to 4 own no claim of the bullet and were
  not run.
- **Consolidation:** the worker verified all eight claims and raised no
  finding, so `R6-COR-04` stays unused. The orchestrator re-checked the
  edit scope, REF-0020-03, case 04 of TC-0044-01 and `check:refs` on disk
  and agrees. Nothing was merged, demoted or dropped; no prose nit was
  routed.
- **Observations (not findings):**
  - `git diff 593c501 69b6a3d5` also carries `9b439032`, a test commit
    (`tools/governance/test/agent-rfc-skeleton.test.ts` and generated
    `governance-index.json`, `rfc-index.json`, `docs/traceability.md`) that
    changes no RFC text. The fix commit alone, `git show --stat 69b6a3d5`,
    touches only the RFC bullet, `docs/engineering/context-profiles.md`
    and `docs/engineering/rfc-index.json`.
  - `69b6a3d5` adds one line, so the risk row the prior report cited at
    `:446` now sits at `:447`, and the "Phase 8" warnings moved to `:412`,
    `:467` and `:539`.
  - REF-0020-03 is the per-surface evidence table; its App 2.0 row lists
    App probes and no generated-definition launch yet, which matches the
    bullet's `pending` status for App 2.0.
  - The Delivery bullet (`:323-325`) still lists four of the seven
    `.agents/agents/*.md` files, and the research-note label `40ff-1` is
    still not a permanent identifier form; both predate `#475` and are
    unchanged by `69b6a3d5`.

## REV-0020-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None. Every claim of `rfcs/0020-harness-antigravity.md:329-336` holds:

- **C1, probe 3b.** `docs/research/40ff-1-agy-mech-mechanisms.md:286` runs
  `agy -p --agent probe-reviewer` (probe 3b) on `agy` 1.5.28, and
  `:293-297` record `tools: [read_file, send_message]` removing
  `write_file`, `edit_file` and `run_command`: a read-only reviewer tool
  list on the CLI, as the bullet says.
- **C2, `REQ-AGT-004` and RFC-0044 status.** `REQ-AGT-004` sits at
  `rfcs/0044-agent-types.md:81` and names case 04 of TC-0044-01; the
  frontmatter reads `status: Proposed`.
- **C3, CLI only.** Case 04
  (`docs/engineering/rfcs/0044-agent-types-test-plan.md:27`) runs "on the
  maintainer's Mac with `agy`", and its evidence (command, `agy` version,
  session model, exit status) goes on `#544` (`:58`). No case names App
  2.0, so tying only the CLI to `REQ-AGT-004` is accurate.
- **C4, `#544`.** Open Task issue scoped to the `REQ-AGT-004` launch on the
  installed `agy` build; no launch record is posted yet, which matches
  `pending`.
- **C5, App 2.0 and REF-0020-03.**
  `docs/engineering/rfcs/0020-harness-antigravity-reference.md:68-71` is
  REF-0020-03, the surface evidence separation between the `agy` CLI and
  App 2.0 (`REQ-HEN-012`, `REQ-HEN-020`), with an App 2.0 row at `:77`.
  RFC-0020 `:132-134` ("App 2.0 requires separate interactive surface
  qualification"), the risk row at `:447` and `:451-453` name the same
  separate record.
- **C6, `advises` and `tools` lines.** `REQ-HRN-187` puts `write_file` and
  `edit_file` in every `.agents/agents/*.md` allowlist and has each
  generated role's prompt state its write boundary. Line 5 of all seven
  `.agents/agents/*.md` files at `69b6a3d5` reads `tools: [read_file,
  write_file, edit_file, grep_search, run_command, invoke_subagent,
  send_message, run_workflow]`.
- **C7, Probe line.** `REQ-HRN-156` (live reviewer and delegate probes
  through child sessions, including `agy -p`) and `REQ-HRN-174` (native
  `hook-writer` launch evidence per surface) fit.
- **C8, no widened citation.** Each surface the wording names carries its
  own citation: "Verified" covers the CLI probe only; the CLI `pending`
  launch cites `REQ-AGT-004` and `#544`, whose test plan is CLI only; the
  App 2.0 `pending` launch cites REF-0020-03, the separate interactive
  record. The old "on CLI and App 2.0" parenthetical is gone.
- **Edit scope.** `git show --stat 69b6a3d5` changes this bullet (3
  insertions, 2 deletions) plus generated `docs/engineering/context-profiles.md`
  and `docs/engineering/rfc-index.json`; no `REQ-HAG-*` row changes, and
  the frontmatter stays `version: "1.4"`.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0020-04: Disposition Ledger

`R6-COR-03` meets its resolution condition: lines 333-334 tie only the CLI
launch to `REQ-AGT-004` and `#544`, lines 334-335 give App 2.0 its own
record (REF-0020-03, which cites `REQ-HEN-012`), no `REQ-HAG-*` row
changes, and `check:refs` reports 0 blocking. `R6-COR-01` and `R6-COR-02`
still hold at `69b6a3d5`. The ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R6-COR-01` | `COR` | `Fixed` (as ruled under `D2f16-026`) | `d6487bdf`, `01197bae`, `rfcs/0020-harness-antigravity.md:231-236`, `:329-331` |
| `R6-COR-02` | `COR` | `Fixed` (as ruled under `D2f16-026`) | `593c501`, `rfcs/0020-harness-antigravity.md:331-333` |
| `R6-COR-03` | `COR` | `Fixed` (as ruled under `D2f16-026`) | `69b6a3d5`, `rfcs/0020-harness-antigravity.md:333-335` |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 1 in the first verification, 0 in the second, 1
in the third, 1 in the fourth and 0 in this one.

## REV-0020-05: Verification evidence

- `git log --oneline -5` of the reviewed worktree: head `69b6a3d5`, then
  `9b439032`, `593c5014`, `01197bae` and `f436586c`.
- `git diff 593c501 69b6a3d5` (read in full) and `git show --stat` of
  `69b6a3d5` and `9b439032`: the RFC change lies in `69b6a3d5` alone.
- `rfcs/0020-harness-antigravity.md:1-14`, `:228-237` and `:320-337` at the
  worktree head (orchestrator); `version: "1.4"`.
- `grep` of REF-0020-03 and App 2.0 in
  `docs/engineering/rfcs/0020-harness-antigravity-reference.md` and of case
  04 and `agy` in `docs/engineering/rfcs/0044-agent-types-test-plan.md`
  (orchestrator and worker).
- `npm run --silent rfc -- --req` for `REQ-AGT-004`, `REQ-HRN-156`, `174`
  and `187`; `npm run --silent issue:view -- 544`; `git grep -n "^tools:"
  69b6a3d5 -- .agents/agents/` (worker).
- `npm run check:refs -- rfcs/0020-harness-antigravity.md`: exit 0, 0
  blocking, 5 warnings (the "Phase 8" observations at `:52`, `:285`,
  `:412`, `:467`, `:539`) (orchestrator and worker).
- Worker transcript: one worker, no compaction, zero file writes, zero git
  mutations, zero children.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0020, `npm run agents:sync`, `npm run governance:sync`, any test
  suite and `npm run check`.
- `REPORT:` names this report only; the calling session aligns the
  `REPORT:` lines of the round's reports under step 4 of the template
  workflow.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
