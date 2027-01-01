# RFC-0018 Review: Claude Code harness engineering (v1.4)

- Review of: [RFC-0018](../../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0018)

## REV-0018-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0018-harness-claude-code.md (v1.4, #475) at commit d6487bdf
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
EVIDENCE: verification-only review of the D2f16-026 alignment edit to a citation-only cleanup under D1062-001 after the Round 5 ceiling (D2f16-026, D2f16-036); pinned commit d6487bdf; git diff d6487bdf~1 d6487bdf and git diff origin/main..d6487bdf over rfcs/0018-harness-claude-code.md; rfcs/0018-harness-claude-code.md:24-28, :353-355, :358, :359-361; npm run rfc -- --req REQ-HRN-187,REQ-HRN-188,REQ-HRN-189,REQ-HRN-283,REQ-AGT-003,REQ-AGT-005 (rfcs/0005-agent-harness.md:210-212, :246; rfcs/0044-agent-types.md:80, :82); .claude/agents/code-reviewer.md, doc-reviewer.md and compliance-verifier.md at d6487bdf (model: opus, no disallowedTools or tools key); npm run check:refs (0 blocking); npm run lint:md (0 issues); docs/engineering/reviews/RRR-TEMPLATE.md; PASSES lists the one pass run (Passes 1 to 4 own no item of this edit); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-01.md
```

## REV-0018-02: Subagent dispatch and consolidation

- **Scope of the review.** The earlier verification of this pull request
  (`8f3dff42`) passed the citation sweep of RFC-0018 and recorded, as an
  observation, that the reviewer-delivery prose at lines 350-358 still
  described read-only reviewers with `disallowedTools`. Under `D2f16-026`
  the session commander ruled that class Fixed: the lines describe the
  write-enabled allowlists of `REQ-HRN-187`, `188`, `189` and `REQ-AGT-003`
  in minimal words, and the v1.4 `Versions:` entry says "citation cleanup
  and one sentence brought in line with `REQ-HRN-187`". Commit `d6487bdf`
  makes that edit. This run verifies it and checks that the whole diff of
  RFC-0018 against `origin/main` still holds the earlier result. It raises
  blocking findings only, recorded as `ROUND: 6` as the other verification
  reports of the pull request are.
- **Pinned commit:** `d6487bdf` (`git rev-parse --short HEAD`).
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) ran as a general-purpose worker
  under read-only instructions. The orchestrator ran the same checks
  independently before dispatch. Passes 1 to 4 own no item of this edit
  and were not run.
- **Consolidation:** the worker and the orchestrator each found no
  objection and no correction. Nothing was merged, demoted or dropped.
- **Observations (not findings; for the issue queue):**
  - The v1.4 entry says "one sentence brought in line with `REQ-HRN-187`",
    while `d6487bdf` rewrites two bullets (Delivery and Enforcement). The
    wording is the one the ruling prescribed, so it stays; "two sentences"
    would match the count if the wording is revisited.
  - The Delivery parenthetical cites `REQ-AGT-005` and `REQ-HRN-187` and
    leaves the "no `tools` key" clause of `REQ-AGT-003` unstated. The
    generated files comply, and the ruling asked for minimal words.
  - `REQ-AGT-005` binds once Proposed RFC-0044 is Accepted; the
    parenthetical names RFC-0044 as Proposed and describes the generated
    value, which matches the files at `d6487bdf`.
  - `npm run check:refs` still reports the 15 pre-existing shorthand
    warnings in unchanged body text.

## REV-0018-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each check the scope named:

- **Successors stated truly:** the Delivery parenthetical (`:353-355`)
  gives the reviewers "the `model` of `REQ-AGT-005`" and "no
  `disallowedTools` key, so each role may write under `REQ-HRN-187`".
  `REQ-AGT-005` gives `model: opus` to these types in `.claude/agents/`
  (`rfcs/0044-agent-types.md:82`); `REQ-HRN-187` requires no
  `disallowedTools` key there (`rfcs/0005-agent-harness.md:210`); and
  `REQ-HRN-189` gives `compliance-verifier` that write permission and
  model (`:212`). At `d6487bdf` the three generated files carry
  `model: opus` and neither a `disallowedTools` nor a `tools` key
  (`REQ-AGT-003`, `rfcs/0044-agent-types.md:80`). The Enforcement bullet
  (`:359-361`) states the write boundary of `REQ-HRN-187`, which the
  generated prompts state. The citation at `:358` names `REQ-HRN-189`, the
  successor of superseded `REQ-HRN-281`; `REQ-HRN-283` stays active
  (`:246`).
- **Only those lines changed:** `git diff d6487bdf~1 d6487bdf` changes the
  v1.4 entry (`:24-28`) and the two bullets (`:353-355`, `:359-361`) in
  RFC-0018, nothing else.
- **`REQ-HCC-*` rows unchanged:** `git diff origin/main..d6487bdf` touches
  no `| REQ-HCC-` line; its hunks are the frontmatter version, the
  `Versions:` block and lines 350-361. The earlier result (the
  `REQ-HRN-281` swap, the v1.1 archive and the version bump) still holds.
- **References:** `npm run check:refs` on the RFC exits 0 with 0 blocking
  findings; `npm run lint:md` reports 0 issues.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0018-04: Disposition Ledger

RFC-0018 entered this run with no open finding: the earlier verification
raised none, and its observation on lines 350-358 was ruled Fixed under
`D2f16-026` and verified here. This run raised none, so the ledger is
`complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open | None | No row audited | `d6487bdf`; alignment edit of RFC-0018 lines 350-361 and the v1.4 entry; zero findings in this verification |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 0 in this verification. No finding was raised.

## REV-0018-05: Verification evidence

- `git log --oneline` of the reviewed worktree: head `d6487bdf`; commits
  touching RFC-0018 since `origin/main` are `48faa0b9`, `4edd7d95` and
  `d6487bdf`.
- `git diff d6487bdf~1 d6487bdf` and `git diff -U0 origin/main..d6487bdf`
  over `rfcs/0018-harness-claude-code.md`: read in full by the orchestrator
  and the worker.
- `npm run --silent rfc -- --req` over `REQ-HRN-187`, `188`, `189`, `283`,
  `REQ-AGT-003` and `005`: rows present and read.
- `git grep` of `.claude/agents/` at `d6487bdf` for `model`,
  `disallowedTools` and `tools` frontmatter keys: `model: opus` in the
  three reviewer files, no restricting key.
- `npm run check:refs` on the RFC: exit 0, 0 blocking, 15 pre-existing
  warnings. `npm run lint:md` on the RFC: 0 issues.
- Worker: one worker, zero compactions, zero file writes and zero git
  mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0018, `npm run audit:refs`, any test suite and `npm run check`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
