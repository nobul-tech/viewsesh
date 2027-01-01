# RFC-0020 Review: Harness Antigravity (v1.4)

- Review of: [RFC-0020](../../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0020)

## REV-0020-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0020-harness-antigravity.md (v1.4, #475) at commit b0b07712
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
EVIDENCE: verification-only review under D2f16-026 and D2f16-041 of the RFC-0020 delta since docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-07-42.md (pinned 69b6a3d5); git diff origin/main b0b07712 compared with git diff 755cc07b 69b6a3d5 on rfcs/0020-harness-antigravity.md and docs/engineering/rfcs/0020-harness-antigravity-history.md; git show 8c5b9ea3; rfcs/0044-agent-types.md frontmatter (Accepted, D2f16-049); npm run rfc --req REQ-AGT-003, REQ-AGT-004, REQ-HRN-187, 188, 189, 271, 281, 283; docs/decisions.md rows D2f16-046, D2f16-049, D1062-001, Df9cf-038; docs/engineering/rfcs/0044-agent-types-reference.md REF-0044-02; docs/engineering/rfcs/0044-agent-types-test-plan.md case 04 of TC-0044-01; docs/engineering/rfcs/0020-harness-antigravity-reference.md REF-0020-03; tools lines of .agents/agents/*.md; docs/features.json F-AGT-004; check:refs on the RFC (0 blocking); PASSES lists the one pass run
REPORT: docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-18-13.md
```

## REV-0020-02: Subagent dispatch and consolidation

- **Scope of the review.** Round 7 of `#475` verifies every claim in the
  RFC-0020 delta since its last committed report
  (`0020-harness-antigravity-review-v1.4-2027-01-01-07-42.md`, pinned at
  `69b6a3d5`). The branch was replayed onto `origin/main` `f26c18f4`
  (`#554`), which does not touch RFC-0020. Comparing the branch's change
  on top of `main` now with the change as last reviewed leaves one
  difference: the acceptance commit `8c5b9ea3` drops the word "Proposed"
  before "RFC-0044" in the Tool restrictions and nesting bullet (`:233`)
  and in the `subagents` Enforcement bullet (`:334`). Every claim of both
  touched sentences, the `subagents` Delivery bullet beside them, and the
  `Versions:` list and frontmatter where `main`'s text meets the branch's
  were read. Blocking findings only (round 4+ rule).
- **Pinned commit:** `b0b07712` (branch head at dispatch), parent
  `8c5b9ea3`. The replay rewrote the branch's SHAs after Round 6; the
  full diff against `origin/main` was re-read on disk, as the rewrite rule
  requires.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision, evidence and citations) on Opus received ten
  claims (C1 to C10). The harness offers no `research` worker type, so it
  ran as a general-purpose worker under read-only instructions. Passes 1
  to 4 own no claim of the delta and were not run.
- **Consolidation:** the worker verified all ten claims and raised no
  blocking finding, so `R7-COR-01` stays unused. The orchestrator
  re-checked the RFC-0044 frontmatter, the `REQ-HRN-271` successor row and
  lines 228 to 336 of the RFC on disk and agrees. Nothing was merged,
  demoted or dropped; no prose nit was routed.
- **Observations (not findings):**
  - The Tool restrictions bullet (`:231-232`) and the Delivery bullet
    (`:323-325`) name three reviewers and `hook-writer`; `.agents/agents/`
    at `b0b07712` also holds `rfc-reviewer`, `issue-writer` and
    `rfc-writer` with the same base set. Every statement about the named
    agents is true; `rfc-reviewer` and `issue-writer` already sat on
    `origin/main`, so the short list predates this delta.
  - `REQ-HRN-283` concerns reviewer profile bodies and only loosely
    supports the "tools lists" clause; the citation predates this delta.
  - The v1.4 entry's "one sentence brought in line with `REQ-HRN-187`"
    describes the `subagents` Enforcement change; the Verified sentence
    beside it also changed. The entry states nothing false.
  - The `v1.1` entry moved to `-history.md` verbatim apart from its
    reference link, rebased to the sibling file name so it still
    resolves.

## REV-0020-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None. Every claim of the delta holds at `b0b07712`:

- **C1, RFC-0044 status.** `rfcs/0044-agent-types.md:3-5` reads
  `status: Accepted`, `accepted_date: "2027-01-01"`,
  `accepted_by: D2f16-049`, so citing RFC-0044 without a "Proposed" label
  is correct (`P19`). `D2f16-049` sits in `docs/decisions.md`.
- **C2, base set.** `REQ-AGT-003` gives the `.agents/agents/` `tools` list
  the base set of `D2f16-046`, whose eight tools (REF-0044-02) include
  `write_file` and `edit_file`.
- **C3, generated lists.** Line 5 of `doc-reviewer.md`, `code-reviewer.md`,
  `compliance-verifier.md` and `hook-writer.md` under `.agents/agents/`
  reads `tools: [read_file, write_file, edit_file, grep_search,
  run_command, invoke_subagent, send_message, run_workflow]`.
- **C4, cited rows live.** `REQ-HRN-187`, `188` and `283` carry no
  `Superseded by` prefix.
- **C5, successors.** `REQ-HRN-271` and `REQ-HRN-281` read
  `Superseded by REQ-HRN-188 (v1.38)` and `Superseded by REQ-HRN-189
  (v1.38)`; `:324` cites `188`, `189`, `283`.
- **C6, CLI and App 2.0 records.** `REQ-AGT-004` names case 04 of
  TC-0044-01, an `agy` launch on the maintainer's Mac with evidence on
  `#544` (`0044-agent-types-test-plan.md:27`, `:53-62`); `F-AGT-004` is
  `failing`, so `pending` holds. REF-0020-03
  (`0020-harness-antigravity-reference.md:68-78`) is the CLI and App 2.0
  surface evidence table.
- **C7, `advises`.** `REQ-HRN-187` makes each generated role's write
  boundary a prompt statement, an instruction rather than a control.
- **C8, Versions and frontmatter.** `version: "1.4"` equals the top entry;
  three inline entries (v1.4, v1.3, v1.2) and one pointer
  (`v1.0 to v1.1`); `requires` lists `0005`, `0014`, `0017` only; no
  `REQ-HAG-*` row changes.
- **C9, decisions.** `D1062-001` and `Df9cf-038` exist in
  `git show b0b07712:docs/decisions.md` with empty `superseded_by`.
- **C10, references.** `check:refs` on the RFC: 0 blocking, 5 legacy
  "Phase 8" warnings at `:52`, `:285`, `:412`, `:467`, `:539`, none in the
  delta.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0020-04: Disposition Ledger

No earlier finding is open: Round 6 closed `R6-COR-01` to `R6-COR-03` by
ruling under `D2f16-026`, and their fixed text (`:231-236`, `:329-335`)
still holds at `b0b07712` with only the "Proposed" label removed. The
ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R6-COR-01` | `COR` | `Ruled` | `D2f16-026`, `rfcs/0020-harness-antigravity.md:231-236`, `:329-331` |
| `R6-COR-02` | `COR` | `Ruled` | `D2f16-026`, `rfcs/0020-harness-antigravity.md:331-333` |
| `R6-COR-03` | `COR` | `Ruled` | `D2f16-026`, `rfcs/0020-harness-antigravity.md:333-335` |

## REV-0020-05: Verification evidence

- `git rev-parse HEAD` of the reviewed worktree: `b0b07712`;
  `git log --oneline -8` shows `8c5b9ea3` (RFC-0044 acceptance) beneath it.
- `git diff origin/main HEAD` and `git diff 755cc07b 69b6a3d5`, each over
  `rfcs/0020-harness-antigravity.md` and
  `docs/engineering/rfcs/0020-harness-antigravity-*` (orchestrator): the
  only difference is "Proposed" dropped at `:233` and `:334`.
- `rfcs/0020-harness-antigravity.md:228-336` at `b0b07712`
  (orchestrator).
- `git grep` of `status`, `accepted_date`, `accepted_by` in
  `rfcs/0044-agent-types.md` at `b0b07712` (orchestrator and worker).
- `npm run --silent rfc -- 5 --req REQ-HRN-271` (orchestrator);
  `npm run --silent rfc -- 44` and `-- 5 --req` for `REQ-HRN-187`, `188`,
  `189`, `281`, `283` (worker).
- `git grep -n "^tools:" b0b07712 -- .agents/agents/`; `git grep` of
  `D1062-001` and `Df9cf-038` in `docs/decisions.md`; reads of
  REF-0044-02, TC-0044-01 case 04, REF-0020-03 and `F-AGT-004` (worker).
- `npm run check:refs -- rfcs/0020-harness-antigravity.md`: 0 blocking,
  5 warnings (worker).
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
