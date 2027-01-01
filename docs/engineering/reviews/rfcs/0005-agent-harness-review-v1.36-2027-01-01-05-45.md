# RFC-0005 Review: Agent harness (v1.36)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.36, delta 8c825237..4a6da7be, #475)
ROUND: 6
PASSES: 0, 3
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 of the two corrections the session commander ruled after Round 5 and of one approved test-plan addition; pinned 4a6da7be6ba62efb99df9e6ac0aedfc3c3946d02d6dae8fce673e57c4a6186be, parent c67d7521 (the Round 5 reports), whose parent is the Round 5 pin 8c825237, no history rewrite; git diff --word-diff -U0 8c825237 4a6da7be over rfcs/0005-agent-harness.md and its test-plan, reference and rollout supplements (five inserted word runs, one replaced word, nothing else); rfcs/0005-agent-harness.md:210-212 and :1644-1653; docs/engineering/rfcs/0005-agent-harness-test-plan.md:72 and :76; docs/decisions.md:516 (D2f16-002) and :522 (D2f16-046); docs/engineering/active-decisions.md; rfcs/0044-agent-types.md REQ-AGT-003; tools/agent-sync/src/sync.ts:2266-2275, :2312 and :2365-2382; docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-00.md; docs/engineering/reviews/RRR-TEMPLATE.md; D2f16-023, D2f16-026, D2f16-036, D8efc-002; reviewer skill, profile, prompt and report template identical to origin/main at the pin (REQ-HRN-181); Disposition Ledger of two Ruled rows audited on disk; PASSES lists the two passes that own a ruled item (Passes 1, 2 and 4 own none and were not run); git status --porcelain empty before dispatch and after hand-back; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-45.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-45.md, docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-45.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Scope of the review.** The shared Round 5 halted at the ceiling with zero
  objections and two corrections on RFC-0005 (`R5-COR-01`, `R5-COR-02`). The
  session commander ruled both under `D2f16-026`, the author applied the
  rulings and one approved addition to `TC-0005-51`, and this review checks
  those edits and nothing else. It is recorded as `ROUND: 6`, as the
  verification-only reports of `#426` were
  (`0005-agent-harness-review-v1.35-2026-12-31-17-10.md`). No further round
  follows.
- **Pinned revision:**
  `4a6da7be6ba62efb99df9e6ac0aedfc3c3946d02d6dae8fce673e57c4a6186be`. Its
  parent `c67d7521` persisted the Round 5 reports, and that commit's parent
  is the Round 5 pin `8c825237`. `git status --porcelain` printed nothing
  before dispatch and after both workers returned. No commit was squashed or
  force-pushed since Round 5.
- **Delta under verification.** Between `8c825237` and `4a6da7be` the
  RFC-0005 files change in three places: rows `REQ-HRN-188` and `189`
  (`rfcs/0005-agent-harness.md:211-212`), the rollback-reach Trigger sentence
  (`:1652-1653`) and the `TC-0005-51` row of the test plan (`:72`). The
  reference and rollout supplements are unchanged. The same commit changes
  the RFC-0041 test plan and two generated indexes
  (`docs/engineering/context-profiles.md`, `docs/engineering/rfc-index.json`),
  which are outside this report.
- **Reviewer sources (`REQ-HRN-181`):**
  `git diff --name-only origin/main 4a6da7be` over
  `agents/skills/rfc-reviewer`, `agents/profiles/rfc-reviewer.md`,
  `agents/prompts/rfc-reviewer.md` and `RRR-TEMPLATE.md` prints nothing, so
  the base copies and the pinned copies are the same text.
- **Dispatch:** `2 dispatched, 2 completed`, concurrently and with no shared
  context: one worker for Pass 0 (`R5-COR-01` and the `TC-0005-51` addition)
  and one for Pass 3 (`R5-COR-02`), each given only its items, the ruling,
  the resolution condition and the delta. The harness offers no `research`
  worker type; each ran as a general-purpose worker under read-only
  instructions. No retry was needed. Passes 1, 2 and 4 own no ruled item and
  were not run.
- **Consolidation:** both workers returned `RESOLUTION: met` for every item
  with no finding. Nothing was merged, demoted or dropped, and no prose nit
  was routed to `doc-reviewer`.
- **Observations for the calling session (not findings).** Neither shows a
  ruled edit to be wrong:
  - `PASSES: 0, 3` records what this review ran. The verdict grammar in
    `RRR-TEMPLATE.md` pairs `VERDICT: pass` with `PASSES: 0, 1, 2, 3, 4`;
    the full five passes last ran in Round 5, and the calling session
    decides what the combined pull request block records, as it did for
    `#426`.
  - The comments and messages at `tools/agent-sync/src/sync.ts:2276-2289`
    still tag `REQ-HRN-183`, and the missing-file message carries the prefix
    `REQ-HRN-006 REQ-HRN-283`. Round 5 recorded the code running behind the
    superseded IDs as ruled before dispatch; the text is unchanged since
    `8c825237`.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None. `R5-COR-01` verifies as ruled, and the approved `TC-0005-51` addition
holds and matches the code (`REV-0005-04`, `REV-0005-05`).

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no ruled item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no ruled item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None. `R5-COR-02` verifies as ruled (`REV-0005-04`).

### Pass 4: Operability, rollout, migration and verification

None (not run; no ruled item).

## REV-0005-04: Disposition Ledger

Audit of the author's ledger for the two findings Round 5 left open, each
checked on disk at `4a6da7be`. Both rows are present, both are `Ruled` and
cite `D2f16-026`, which is recorded in `docs/decisions.md` at the pin, their
line citations match the pinned file, and the ledger holds no home path,
personal address or transcript text (`P11`), so the ledger is `complete`.
`Ruled` is an allowed disposition for a finding of any class that a
`REQ-GOV-023` ruling settles (`RRR-TEMPLATE.md`, `D2f16-023`).

The edits add a target version to two rows and name a second decision in one
prose sentence. No requirement ID is added and no failure clause is new or
amended, so no negative control is owed for them (`REQ-GOV-029`); the version
stays `v1.36`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-01` | `COR` | `Ruled` (`D2f16-026`): verified | `4a6da7be`. `rfcs/0005-agent-harness.md:211` (`REQ-HRN-188`) ends "where one exists (D40ff-001, D40ff-010). Target v0.0. [example]" and `:212` (`REQ-HRN-189`) ends "(`REQ-HRN-188`) (D40ff-010). Target v0.0. [example]", the resolution condition of Round 5. The word diff against `8c825237` shows one inserted run per row, "Target v0.0.", directly before the proof tag, and no deletion, so nothing else in either row changed. The position is that of `REQ-HRN-187` (`:210`, "(`D40ff-008`). Target v0.0. [example] [environment]") |
| `R5-COR-02` | `COR` | `Ruled` (`D2f16-026`): verified | `4a6da7be`. `rfcs/0005-agent-harness.md:1652-1653` reads "roles, after a commander decision amending `D2f16-002` and `D2f16-046`, and extends steps 1 and 2 to both directories.", the resolution condition of Round 5. The word diff shows the single inserted run "`D2f16-002` and"; the only other change in the paragraph is the rewrap of those two lines (75 and 42 characters). Both decisions support the sentence: `docs/decisions.md:516` (`D2f16-002`) grants "every generated agent definition, in every supported harness, its harness's full tool set: no tool denials, read-only flags or restrictive tool allowlists", which covers `.grok/agents/` and `.opencode/agents/`; `:522` (`D2f16-046`) gives the Antigravity `tools` base set of eight tools. Neither row has a `superseded_by` entry and both are listed in `docs/engineering/active-decisions.md`. `REQ-AGT-003` of RFC-0044 cites both. Line 1652 is the only line of the RFC that names either decision |

**Approved addition (not a ledger row).** `TC-0005-51`,
`docs/engineering/rfcs/0005-agent-harness-test-plan.md:72`: control (2)
gains "or with that file deleted," and control (3) ends "retest (native
launch failure: control (7) of TC-0005-55)." in place of "retest."; the word
diff shows no other change in the file. Control (7) exists at `:76` ("(7),
native launch failure: a harness that cannot load the generated definition,
or that denies the write, fails qualification naming the surface and
directing a repair of the native definition and a retest"). The added input
matches the code: in check mode `tools/agent-sync/src/sync.ts:2272-2273`
reports, for each expected generated file absent from disk, the file path
followed by "generated file is missing. Run npm run agents:sync to generate
it.", and `:2312` with `:2365-2382` turns any such error into exit status 1.
The control's expected outcome (non-zero exit, names the file, directs
`npm run agents:sync`) is therefore what the generator does today.

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: Round 5 held 2 and this review holds 0 (0 + 0 + 0).
The risk and recommendation tallies stay at zero; Round 5 raised none, and
no finding was raised here.

## REV-0005-05: Verification evidence

- `git log --format="%H %P %s" -3` in the reviewed worktree: head is the
  pinned SHA, parent `c67d7521`, grandparent `8c825237`.
- `git diff --stat 8c825237 4a6da7be`: eight files, of which three are the
  Round 5 reports; `rfcs/0005-agent-harness.md` (4 lines each way) and
  `docs/engineering/rfcs/0005-agent-harness-test-plan.md` (1 line each way)
  are the only RFC-0005 files.
- `git diff --word-diff -U0 8c825237 4a6da7be` over the RFC and its
  test-plan, reference and rollout supplements, run by the orchestrator:
  hunks at RFC lines 211-212 and 1652-1653 and test-plan line 72; the changed
  runs are "Target v0.0." twice, "`D2f16-002` and", "or with that file
  deleted," and the replacement of "retest." by "retest (native launch
  failure: control (7) of TC-0005-55).".
- Orchestrator checks on disk of worker claims:
  `rfcs/0005-agent-harness.md:1644-1653` read directly; the endings of rows
  211 and 212 by `grep`; `docs/decisions.md:516` and `:522` by `grep`;
  control (7) at test-plan line 76 by `grep`;
  `tools/agent-sync/src/sync.ts:2262-2277` read directly.
- Clean items confirmed: the ledger's line citations (`:211`, `:212`,
  `:1652`, rewrap to `:1653`, test plan `:72`) match the pinned file; the
  ledger and the delta hold no home path or personal address (`P11`); the
  reviewer skill, profile, prompt and report template do not differ from
  `origin/main` at the pin.
- Method for the deleted-file probe: code reading at the pin. The check was
  not executed in a copy, because lines 2269-2275 leave no branch by which a
  missing expected file passes. That `.agents/agents/rfc-reviewer.md` is an
  expected file is inferred from its being tracked and from the check
  reporting any unexpected file in a generated directory.
- Worker transcripts: two workers, zero compactions, tool calls limited to
  shell reads, file reads and the hand-back; zero file-write, edit or
  agent-launch calls and zero git mutations.
- Not run, by the scope of the review: Passes 1, 2 and 4, a full read of the
  RFC, `npm run agents:sync -- --check`, `npm test`, `npm run check` and
  `npm run audit:refs`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
- Write scope: the orchestrator wrote this report and no other tracked file.
