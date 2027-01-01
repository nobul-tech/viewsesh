# RFC-0018 Review: Claude Code harness engineering (v1.4)

- Review of: [RFC-0018](../../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0018)

## REV-0018-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0018-harness-claude-code.md (v1.4, #475) at commit 8f3dff42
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
EVIDENCE: verification-only review of a citation-only cleanup under D1062-001 after the Round 5 ceiling (D2f16-026, D2f16-036); pinned commit 8f3dff42; git diff origin/main..8f3dff42 over rfcs/0018-harness-claude-code.md, docs/engineering/rfcs/0018-harness-claude-code-history.md and docs/engineering/rfcs/0018-harness-claude-code-test-plan.md (test plan unchanged); rfcs/0018-harness-claude-code.md:5, :24-27, :40, :356; docs/engineering/rfcs/0018-harness-claude-code-history.md:7, :12-26; npm run rfc -- --req REQ-HRN-281,REQ-HRN-189,REQ-HRN-283 (rfcs/0005-agent-harness.md:244 "Superseded by REQ-HRN-189", :212, :246); byte comparison of the archived v1.1 entry (16 lines identical); npm run check:refs on both changed files (0 blocking); npm run lint:md on both changed files (0 issues); docs/engineering/reviews/RRR-TEMPLATE.md; PASSES lists the one pass run (Passes 1 to 4 own no item of a citation-only diff); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-06-55.md, docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-06-55.md, docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-06-55.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-06-55.md
```

## REV-0018-02: Subagent dispatch and consolidation

- **Scope of the review.** This pull request changes RFC-0018 only by the
  citation sweep of superseded requirement IDs (`D1062-001`): one citation
  of superseded `REQ-HRN-281` moved to its successor `REQ-HRN-189`, one new
  `Versions:` entry (v1.4), the archive of the oldest inline entry (v1.1) to
  the history supplement with its pointer and header range, and the
  frontmatter bump from `1.3` to `1.4`. The shared round count of the pull
  request reached the Round 5 ceiling, so under `D2f16-026` and `D2f16-036`
  this is the one verification-only review, recorded as `ROUND: 6` as the
  other verification reports of the pull request are. It raises blocking
  findings only.
- **Pinned commit:** `8f3dff42`; `git status --porcelain` printed nothing
  before dispatch and after the worker returned.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) ran as a general-purpose worker
  under read-only instructions, because the harness offers no `research`
  worker type. The orchestrator ran the same five checks independently
  before dispatch. Passes 1 to 4 own no item of a citation-only diff and
  were not run.
- **Consolidation:** the worker and the orchestrator each found no
  objection and no correction. Nothing was merged, demoted or dropped.
- **Observations (not findings; for the issue queue):**
  - The prose around the swapped citation predates this pull request:
    `rfcs/0018-harness-claude-code.md:350-358` still describes the reviewer
    subagents as read-only with `disallowedTools: [Edit, Write,
    NotebookEdit]`, while `REQ-HRN-189` gives `compliance-verifier` the
    write permission of `REQ-HRN-187`. Neither superseded `REQ-HRN-281` nor
    `REQ-HRN-189` states the "profile body" clause the citation backs;
    `REQ-HRN-283` states it for `code-reviewer` and `doc-reviewer` only. A
    later normative amendment of RFC-0018, likely under `#475`, can align
    the paragraph.
  - `docs/engineering/rfcs/0018-harness-claude-code-history.md:7` runs to
    83 characters; `npm run lint:md` passes it, and a rewrap with no word
    change would bring it within 80.
  - `npm run check:refs` reports 15 pre-existing shorthand warnings in
    unchanged body text of `rfcs/0018-harness-claude-code.md`.

## REV-0018-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each check the scope named:

- **Kind of every changed line:** `:5` (frontmatter `version`), `:24-27`
  (new v1.4 entry), `:40` (archive pointer, `v1.0 to v1.1`), `:356`
  (`REQ-HRN-281` to `REQ-HRN-189`), history `:7` (header range) and history
  `:12-26` (archived v1.1 entry). No `REQ-HCC-*` row, EARS clause or other
  obligation changed; the test plan is unchanged.
- **Successor:** the `REQ-HRN-281` row opens "Superseded by REQ-HRN-189
  (v1.36)" (`rfcs/0005-agent-harness.md:244`), and the `REQ-HRN-189` row
  exists and is active (`:212`). `REQ-HRN-283`, left in place, is active
  (`:246`).
- **Archive:** the 16 lines of the v1.1 entry removed from the RFC and
  added to the history supplement are byte-identical.
- **Version entry:** v1.4 names the one swap, the archive of v1.1 under
  `REQ-GOV-016` and the unchanged seven `REQ-HCC-*` rows, and cites
  `D1062-001`. Three entries stay inline (v1.4, v1.3, v1.2) with one
  pointer.
- **References:** `npm run check:refs` on both changed files exits 0 with 0
  blocking findings.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0018-04: Disposition Ledger

RFC-0018 entered this pull request with no open finding, and this
verification raised none. No ledger row is audited in this run, and the
ledger is therefore `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open | None | No row audited | `8f3dff42`; citation-only diff of RFC-0018 against `origin/main`; zero findings in this verification |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 0 in this verification. No finding was raised.

## REV-0018-05: Verification evidence

- `git log --oneline -3` of the reviewed worktree: head `8f3dff42`.
- `git status --porcelain`: empty before dispatch and after the worker
  returned.
- `git diff origin/main..HEAD` over `rfcs/0018-harness-claude-code.md`,
  `docs/engineering/rfcs/0018-harness-claude-code-history.md` and
  `docs/engineering/rfcs/0018-harness-claude-code-test-plan.md`: read in
  full by the orchestrator and the worker.
- `npm run --silent rfc -- --req` over `REQ-HRN-179`, `183`, `186` to
  `189`, `271`, `281`, `283`, `REQ-ISS-018`: successor rows present and
  superseded rows prefixed `Superseded by`.
- Byte comparison of the v1.1 entry at `origin/main` in the RFC and at
  `8f3dff42` in the history supplement: identical, 16 lines (orchestrator);
  `git diff --color-moved=plain` marks every line as moved (worker).
- `git grep` of RFC-0018 for `REQ-HRN-179`, `183`, `271`, `281` and
  `REQ-ISS-016`: only the v1.4 `Versions:` entry names `REQ-HRN-281`, as
  lineage; `#271` at `:110` and `:504` is an issue number.
- `npm run check:refs` on both changed files: exit 0, 0 blocking, 15
  pre-existing warnings.
- `npm run lint:md` on both changed files: 0 issues.
- Worker transcript: one worker, zero compactions, zero file writes and
  zero git mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0018, `npm run audit:refs`, any test suite and `npm run check`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
