# RFC-0018 Review: Claude Code harness engineering (v1.4)

- Review of: [RFC-0018](../../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0018)

## REV-0018-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0018-harness-claude-code.md (v1.4, #475) at commit 01197bae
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
EVIDENCE: verification-only review of two ruled doc-review corrections to a citation-only cleanup under D1062-001 after the Round 5 ceiling (D2f16-026, D2f16-036); pinned commit 01197bae; git diff d6487bdf 01197bae over rfcs/0018-harness-claude-code.md (two hunks: :362-365 Verified bullet, :585 Supplements range); git diff origin/main..01197bae over rfcs/0018-harness-claude-code.md, docs/engineering/rfcs/0018-harness-claude-code-history.md and docs/engineering/rfcs/0018-harness-claude-code-test-plan.md (test plan unchanged); docs/engineering/rfcs/0018-harness-claude-code-history.md:7, :12, :28; npm run rfc -- --req REQ-HRN-174,REQ-AGT-004,REQ-HRN-186,REQ-HRN-187,REQ-HRN-188,REQ-HRN-189,REQ-ISS-018 (rfcs/0005-agent-harness.md:197, :209-212; rfcs/0044-agent-types.md:81; rfcs/0041-github-issue-governance.md:137); gh issue view 544 with comments; npm run check:refs on the RFC and history supplement (0 blocking); docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-06-55.md and -07-01.md; docs/engineering/reviews/RRR-TEMPLATE.md; PASSES lists the one pass run (Passes 1 to 4 own no item of these edits); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-24.md
```

## REV-0018-02: Subagent dispatch and consolidation

- **Scope of the review.** Two earlier verifications of this pull request
  passed RFC-0018: the citation sweep at `8f3dff42` and the ruled reviewer
  sentence at `d6487bdf`. A later doc review raised findings that the
  session commander ruled under `D2f16-026`; for RFC-0018 they are (a) the
  history range in `## Supplements` and (c) the `subagents` "Verified"
  bullet, which must cover only what the probes showed. Commit `01197bae`
  makes those two edits. This run verifies them and checks that the whole
  diff of RFC-0018 and its supplements against `origin/main` still holds
  both earlier results. It raises blocking findings only and is recorded as
  `ROUND: 6`, as the other verification reports of the pull request are.
- **Pinned commit:** `01197bae` (`git rev-parse HEAD`). `git status
  --porcelain` showed only the six untracked review reports of this round
  before dispatch and after the worker returned.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) ran as a general-purpose worker
  on Opus under read-only instructions, because the harness offers no
  `research` worker type. The orchestrator ran the same checks
  independently before dispatch. Passes 1 to 4 own no item of these edits
  and were not run.
- **Consolidation:** the worker and the orchestrator each found no
  objection and no correction. Nothing was merged, demoted or dropped.
- **Observations (not findings; for the caller and the issue queue):**
  - The ruling for (c) asked the text to say the write-enabled definitions
    "are proven by the REQ-AGT-004 launch (#544)". The committed bullet
    says instead that they "remain `pending` native launch qualification
    (`REQ-HRN-174`, launch records on `#544`)". The committed wording is
    the accurate one for a Claude Code RFC: `REQ-AGT-004` covers a launch
    "on Antigravity" only (`rfcs/0044-agent-types.md:81`), it has not yet
    passed (`#544` records `agy` 1.6.6 on 2026-12-31 as not passing), and
    `#544` lists the Claude Code one-launch records as in scope "after the
    generator change merges", with that checkbox still open and no such
    record among its comments. Writing "proven" would claim an untested
    result (`P8`). The caller may wish to record this wording deviation
    from the ruling in the pull request.
  - The v1.4 `Versions:` entry does not mention the rewording of the
    Verified bullet made in `01197bae`; the bullet is non-normative status
    prose and no obligation changed.
  - `docs/engineering/rfcs/0018-harness-claude-code-history.md:7` still runs
    to 83 characters, and `npm run check:refs` still reports the 15
    pre-existing "Phase 7" and "Phase 8" shorthand warnings in unchanged
    body text.

## REV-0018-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each check the scope named:

- **Only the two ruled spots changed:** `git diff d6487bdf 01197bae` over
  the RFC has two hunks: the Verified bullet (`:362-365`) and the
  `## Supplements` history range (`:585`).
- **(a) History range:** the supplement holds entries v1.1 (`:12`) and v1.0
  (`:28`) only, and its intro line (`:7`) and the RFC's "Older versions (v1.0
  to v1.1)" pointer agree with "`v1.0` to `v1.1`". Three entries stay inline
  (v1.4, v1.3, v1.2).
- **(c) Verified bullet:** at `origin/main` the Delivery bullet described
  `model: inherit` definitions with `disallowedTools: [Edit, Write,
  NotebookEdit]`, the read-only definitions the `2.1.339` S1 probes B and C
  launched. The bullet now limits the verified claim to those and marks the
  write-enabled definitions and `hook-writer` as pending, which `#544` and
  `REQ-HRN-174` (separate launch evidence per surface,
  `rfcs/0005-agent-harness.md:197`) support.
- **Earlier results hold:** `git diff origin/main..01197bae` over the RFC
  touches only the frontmatter version, the v1.4 entry (citing `D1062-001`),
  the v1.1 archive and pointer, the Delivery, Enforcement and Verified
  bullets and the Supplements range. The `REQ-HRN-281` to `REQ-HRN-189`
  swap (`:358`) and the two `d6487bdf` bullets stand; no `| REQ-HCC-` line
  and no test-plan line changed; the archived v1.1 text is identical on
  both sides.
- **References:** `npm run check:refs` on the RFC and the history supplement
  exits 0 with 0 blocking findings.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0018-04: Disposition Ledger

RFC-0018 entered this run with no open review finding: both earlier
verifications raised none, and the two doc-review items were ruled under
`D2f16-026` and verified here. This run raised none, so the ledger is
`complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open | None | No row audited | `01197bae`; ruled edits (a) and (c) of RFC-0018 at `:362-365` and `:585`; zero findings in this verification |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 0 in this verification. No finding was raised.

## REV-0018-05: Verification evidence

- `git log --oneline -5` of the reviewed worktree: head `01197bae`, then
  `f436586c` and `d6487bdf`.
- `git diff d6487bdf 01197bae` and `git diff origin/main..01197bae` over the
  RFC, its history supplement and its test plan: read in full by the
  orchestrator and the worker.
- `npm run --silent rfc -- --req` over `REQ-HRN-174`, `REQ-AGT-004`,
  `REQ-HRN-186` to `189` and `REQ-ISS-018`: rows present and read.
- `gh issue view 544` with its two comments: open; no Claude Code launch
  record yet.
- `npm run check:refs` on the RFC and the history supplement: exit 0, 0
  blocking, 15 pre-existing warnings.
- Worker: one worker, zero compactions, zero file writes and zero git
  mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0018, `npm run audit:refs`, any test suite and `npm run check`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
