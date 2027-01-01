# RFC-0041 Review: GitHub issue governance (v1.10)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0041-github-issue-governance.md (v1.10, #475) at commit 4a6da7be, delta 8c825237 to 4a6da7be
ROUND: 6
PASSES: 0, 4
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 after the Round 5 ceiling (D2f16-036); pinned 4a6da7be6ba62efb99df9e6ac0aedfc3c3946d02d6dae8fce673e57c4a6186be, parent c67d7521 (the Round 5 reports), grandparent 8c825237 (the Round 5 pin), no history rewrite; reviewer skill, profile and prompt are unchanged against origin/main, so no bootstrap applies (REQ-HRN-181); delta read: git diff 8c825237 4a6da7be over rfcs/0041-github-issue-governance.md (unchanged), docs/engineering/rfcs/0041-github-issue-governance-history.md (unchanged) and docs/engineering/rfcs/0041-github-issue-governance-test-plan.md (lines 23 and 47 only); docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23 and :47; tools/agent-sync/src/sync.ts:2238-2248, :2285-2292, :2328-2331, :2346-2357, :2365-2369, :2377, :2382; package.json:18, :24, :33, :41; tools/agent-sync/test/issue-writer-sync.test.ts:518; docs/engineering/rfcs/0005-agent-harness-test-plan.md:43 (TC-0005-22), :46 (TC-0005-25), :61 (TC-0005-40); row REQ-ISS-018 of rfcs/0041-github-issue-governance.md; docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-00.md; docs/engineering/reviews/RRR-TEMPLATE.md; RFC-0000 REQ-GOV-023, 024, 029; RFC-0008 REQ-BLD-236; docs/decisions.md rows D2f16-017, D2f16-023, D2f16-026, D2f16-036, D8efc-002 at the pin; Disposition Ledger of one Ruled row audited on disk; npm run check:refs on the test plan (0 blocking, 0 warning); PASSES lists the two passes that own a ruled item (Passes 1, 2 and 3 own none and were not run); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-45.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-45.md, docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-45.md
```

## REV-0041-02: Subagent dispatch and consolidation

- **Scope of the review.** Round 5 halted at the shared ceiling with zero
  objections and one correction, `R5-COR-01`. The session commander ruled
  it under `D2f16-026`, approved one addition to the same supplement, and
  the author applied both. This verification-only review checks those two
  edits and nothing else, following the verification reports of
  2026-12-31 17:10 for RFC-0000 and RFC-0005. No further round follows.
- **Pinned revision:**
  `4a6da7be6ba62efb99df9e6ac0aedfc3c3946d02d6dae8fce673e57c4a6186be`. Its
  parent `c67d7521` persisted the Round 5 reports, and that commit's parent
  is the Round 5 pin `8c825237`. `git status --porcelain` printed nothing
  before dispatch and after both workers returned. No commit was squashed
  or force-pushed since Round 5.
- **Delta under verification:** `git diff 8c825237 4a6da7be`. For RFC-0041
  it changes `docs/engineering/rfcs/0041-github-issue-governance-test-plan.md`
  only (two lines: 23 and 47). `rfcs/0041-github-issue-governance.md` and
  the history supplement are unchanged, and so are `tools/`, `agents/` and
  `package.json`. The version stays `v1.10`.
- **Reviewer sources (`REQ-HRN-181`):** the branch changes none of
  `agents/skills/rfc-reviewer/`, `agents/profiles/rfc-reviewer.md`,
  `agents/prompts/rfc-reviewer.md` or `RRR-TEMPLATE.md` against
  `origin/main`, so the base copies and the pinned copies are the same and
  no bootstrap applies.
- **Dispatch:** `2 dispatched, 2 completed`, concurrently and with no
  shared context: one worker for Pass 0 (`R5-COR-01`, test-oracle
  determinacy) and one for Pass 4 (`R5-COR-01` from the operability side,
  and the `TC-0041-02` addition). Each received only its items, the ruled
  text, the resolution condition and the delta. The harness offers no
  `research` worker type; each ran as a general-purpose worker under
  read-only instructions. No retry was needed. Passes 1, 2 and 3 own no
  ruled item and were not run.
- **Consolidation:** Pass 0 returned `RESOLUTION: met`; Pass 4 returned
  `RESOLUTION: met` for the correction and `held` for the addition.
  Neither raised a finding. Nothing was merged, demoted or dropped, and no
  nit went to `doc-reviewer`.
- **Observations (not findings).** Neither shows a ruled edit to be wrong
  or to contradict its ruling:
  - `PASSES: 0, 4` records what this review ran. The verdict grammar of
    `RRR-TEMPLATE.md` pairs `VERDICT: pass` with all five passes, which
    last ran in Round 5; the calling session decides what the combined
    block of the pull request records, as for the earlier verification
    reports.
  - Neither the earlier nor the ruled control asserts the owner (`author`)
    or the "followed by `npm run check`" retest wording of the failure
    clause of the `REQ-ISS-018` row, and the generator's drift message
    prints no owner. The ruled edit neither introduced nor widened this,
    and Round 5 raised nothing on it.

## REV-0041-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None. `R5-COR-01` verifies as resolved (`REV-0041-04`).

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no ruled item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no ruled item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no ruled item).

### Pass 4: Operability, rollout, migration and verification

None. `R5-COR-01` verifies as resolved and the approved addition to
`TC-0041-02` holds (`REV-0041-04`).

## REV-0041-04: Disposition Ledger

Audit of the author's ledger for the one finding Round 5 left open, checked
on disk at `4a6da7be`. The row is present, is `Ruled`, cites `D2f16-026`
(a row of `docs/decisions.md` at the pin), its line citation matches the
pinned file, and the ledger holds no home path, personal address or
transcript text (`P11`), so the ledger is `complete`. `Ruled` is an allowed
disposition for a finding that a `REQ-GOV-023` ruling settles
(`RRR-TEMPLATE.md`, `D2f16-023`).

The delta changes no requirement row, so no ID is added or edited. The
failure clause of the `REQ-ISS-018` row is unchanged; its negative controls
in both test-plan rows stand, the first in its ruled form (`REQ-GOV-029`).

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-01` | `COR` | `Ruled` (`D2f16-026`): verified | `4a6da7be`, `docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23`. (1) The clause on disk equals the ruled clause word for word: "in a synced temporary fixture tree passed as `--root`, with one line edited by hand in the generated `.opencode/agents/issue-writer.md`, `npm run agents:sync -- --check` exits non-zero naming that file and directing `npm run agents:sync`, and after `npm run agents:sync` it exits `0`; the `check` script of `package.json` holds the step `npm run agents:sync -- --check`, through which `npm run check` fails and recovers with it." The word diff against `8c825237` changes nothing else in the row. (2) Against the code at the pin: `--root` is an option (`tools/agent-sync/src/sync.ts:2346`, usage text `:2328`); a generated file that differs on disk yields "generated file differs from its source. Run npm run agents:sync to regenerate it." with the file's path (`:2292`) and exit status 1 (`:2369`, documented at `:2331`); sync mode rewrites a differing file (`:2247`), after which the check returns 0; `package.json:18` holds the literal step inside an `&&` chain and `package.json:33` maps `agents:sync` to the generator. (3) Determinacy: the clause fixes the tree (a synced temporary tree, not the live checkout), the edit (one line of one named generated file), the commands (the generator in check mode, in sync mode, and in check mode again, each against that tree) and the outcomes (non-zero with the file name and the repair command, then `0`, plus one static assertion on `package.json`). What stays open (which line, how the tree is built, `npm run` or `node`) changes no pass or fail result, so two test authors derive equivalent tests (`REQ-BLD-236`). (4) The resolution condition is met: the control names its tree, asserts only commands a test started by `npm run check` can run (none starts `check`, `test:unit` or `features:check`, so nothing restarts itself; an existing test already spawns the generator alone with `--root`, `tools/agent-sync/test/issue-writer-sync.test.ts:518`), and ties the result to `npm run check` through the step assertion. The generator does not yet write `.opencode/agents/` at the pin; `REQ-AGT-001` of Proposed RFC-0044 specifies it, which Round 5 recorded as known |

**Approved addition (i), not a ledger row.** The `REQ-ISS-018` unit row of
`TC-0041-02` (`docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:47`)
gained one sentence and nothing else: "The lint-failure and budget-overflow
triggers of the failure clause have their controls in `TC-0005-22`
(instruction lint) and in `TC-0005-25` and `TC-0005-40` (budgets) of the
RFC-0005 test plan." It holds. In
`docs/engineering/rfcs/0005-agent-harness-test-plan.md` at the pin,
`TC-0005-22` (`:43`) covers `REQ-HRN-067` and is the instruction-lint case;
`TC-0005-25` (`:46`) covers `REQ-HRN-250` to `254`, with a 2,001-character
profile body and a profile one character over its budget as failing inputs;
`TC-0005-40` (`:61`) covers `REQ-HRN-289` and `REQ-HRN-276`, with a
36,001-character set and a 24,001-byte rule file as failing inputs. These
are the lint row and the four budget rows that the failure clause of the
`REQ-ISS-018` row cites (`REQ-HRN-067`; `REQ-HRN-252`, `254`, `276`,
`289`), so no cited row is left without a control. The relative link
resolves (both supplements share one directory) and `npm run check:refs`
on the test plan reported 0 blocking and 0 warnings.

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: Round 5 held 1 and this review holds 0 (0 + 0 + 0).
No finding was raised.

## REV-0041-05: Verification evidence

- **Commit and tree:** `git log --format="%H %P" -3` in the reviewed
  worktree shows head `4a6da7be`, parent `c67d7521`, grandparent
  `8c825237`. `git status --porcelain` printed nothing before dispatch and
  after both workers returned.
- **Delta:** `git diff --stat 8c825237 4a6da7be` over the three RFC-0041
  files, `tools`, `agents` and `package.json` lists the test plan alone
  (2 insertions, 2 deletions). `git diff --word-diff=porcelain -U0` on
  the test plan, read in full by the orchestrator, shows the changed words
  of lines 23 and 47 and no other change.
- **Reviewer sources:** `git diff --name-only origin/main 4a6da7be` over
  the reviewer skill, profile, prompt and `RRR-TEMPLATE.md` lists none of
  them.
- **Orchestrator checks on disk of worker claims:** test-plan lines 23 and
  47 read whole; `tools/agent-sync/src/sync.ts:2247`, `:2292`, `:2331`,
  `:2346` and `:2369`; `package.json:18` (the steps `npm run test:unit`,
  `npm run agents:sync -- --check` and `npm run features:check`) and
  `:33`; the case and requirement cells of `TC-0005-22`, `TC-0005-25` and
  `TC-0005-40` at lines 43, 46 and 61; rows `D2f16-017`, `D2f16-023`,
  `D2f16-026` and `D2f16-036` of `docs/decisions.md` at the pin.
- **Run by a worker:** `npm run --silent rfc -- 41 --req REQ-ISS-018` (both)
  and `npm run check:refs` on the test plan (Pass 4: 1 file scanned, 0
  blocking, 0 warnings, exit 0).
- **Clean items confirmed:** the ledger's line citation (`:23`) and the
  line of the addition (`:47`) match the pinned file; the RFC file and its
  history supplement are byte-identical to the Round 5 pin; the ledger and
  the delta hold no home path or personal address (`P11`).
- **Worker transcripts:** two workers, zero compactions, zero file-write
  tool calls and zero git mutations. One worker's search holding literal
  backticks was refused by the shell guard and replaced by a wildcard
  search; nothing was retried around a permission denial.
- **Not run, by the scope of the review:** Passes 1, 2 and 3, a full read
  of the RFC, the generator in any mode, `npm test` and `npm run check`.
  That a test written from the ruled control passes is read from the code
  and not observed; the generator change for `.opencode/agents/` is not
  written at the pin.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file; the workers wrote no file. `npm run check:review` on this report
  was run after writing; the calling session owns `git add`, `commit` and
  `push` (`D8efc-002`).
