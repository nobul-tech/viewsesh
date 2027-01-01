# RFC-0018 Review: Claude Code harness engineering (v1.5)

- Review of: [RFC-0018](../../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0018)

## REV-0018-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0018-harness-claude-code.md (v1.5, #475) at commit b0b07712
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
EVIDENCE: verification-only review (D2f16-026, D2f16-041 precedent) of the RFC-0018 delta since the last committed reviewer report docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-24.md (pinned 01197bae); pinned commit b0b07712 after the replay onto origin/main f26c18f4 (#554, D2f16-048); git diff origin/main HEAD and git diff 755cc07b 01197bae over rfcs/0018-harness-claude-code.md and docs/engineering/rfcs/0018-harness-claude-code-history.md; rfcs/0018-harness-claude-code.md:5, :24-43, :352-366, :586; docs/engineering/rfcs/0018-harness-claude-code-history.md:7, :12-15, :17, :33; npm run rfc -- --req REQ-AGT-005, REQ-HRN-045, REQ-HRN-174, REQ-HRN-187, REQ-HRN-189, REQ-HRN-281, REQ-HRN-283, REQ-GOV-016; npm run rfc -- 44 (Accepted 2027-01-01, D2f16-049); .claude/agents/*.md at HEAD (model: opus on the three reviewers and hook-writer, no disallowedTools key); agents/agent-types.json; docs/decisions.md rows D1062-001, Df9cf-038, D8326-004, D8326-010 at HEAD; gh issue view 544 (open); npm run check:refs on both files (0 blocking); docs/engineering/reviews/RRR-TEMPLATE.md; PASSES lists the one pass run (Passes 1 to 4 own no item of this delta); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.5-2027-01-01-18-14.md
```

## REV-0018-02: Subagent dispatch and consolidation

- **Scope of the review.** Round 6 closed RFC-0018 with the reviewer run at
  `01197bae` and a ruled closure record. The branch was then replayed onto
  `origin/main` `f26c18f4`, where `#554` had added its own v1.4 entry and
  archived v1.1. The replay renumbered this branch's entry to v1.5 above
  main's v1.4 and archived v1.2, and the acceptance commit of RFC-0044
  dropped the word "Proposed" before RFC-0044 in the Delivery bullet and
  rewrapped it. This run reads every claim in each sentence of the
  branch's current change on top of `main` whose text differs from the
  change last reviewed, plus each `Versions:` list, paragraph and bullet
  where `main`'s text and the branch's text meet. It raises blocking
  findings only and is recorded as `ROUND: 7`.
- **Pinned commit:** `b0b07712` (`git rev-parse HEAD`). `git status
  --porcelain` printed nothing at dispatch and after the worker returned.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) ran as a general-purpose worker
  on Opus under read-only instructions, because the harness offers no
  `research` worker type. The orchestrator ran the checks for the
  version entries, the archive, the Delivery bullet and RFC-0044's status
  independently before dispatch. Passes 1 to 4 own no item of this delta
  and were not run.
- **Consolidation:** the worker and the orchestrator each found no
  objection and no correction. Nothing was merged, demoted or dropped.
- **Observations (not findings; for the caller and the issue queue):**
  - The v1.5 entry says "one sentence brought in line with
    `REQ-HRN-187`", while the change rewrites the Delivery, Enforcement
    and Verified bullets. The wording is carried unchanged from the v1.4
    entry that the `01197bae` run verified, where the same observation
    was recorded; no obligation changed.
  - The Delivery bullet names `code-reviewer`, `doc-reviewer`,
    `compliance-verifier` and `hook-writer`. At `b0b07712` sync also
    generates `.claude/agents/issue-writer.md`, `rfc-reviewer.md` and
    `rfc-writer.md` under the `REQ-AGT-001` roster of RFC-0044. The
    bullet does not claim to be complete, and `issue-writer` and
    `rfc-reviewer` were already absent from it on `main`, so the text is
    incomplete rather than false; a later amendment could point the
    bullet at the roster.
  - `npm run check:refs` still reports the 15 pre-existing "Phase 7" and
    "Phase 8" shorthand warnings in unchanged text.

## REV-0018-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each claim of the delta, checked on disk at `b0b07712`:

- **C1 Version:** frontmatter `version: "1.5"` (`:5`) equals the top
  `Versions:` entry; `status: Proposed` is unchanged.
- **C2 v1.5 entry (`:24-28`):** the `REQ-HRN-281` citation moved to its
  successor `REQ-HRN-189` (row marked "Superseded by REQ-HRN-189"), v1.2
  is archived, and the diff against `origin/main` changes no
  `| REQ-HCC-` row. The entry sits above `#528`'s v1.4 entry
  (`:30-34`), and its text equals the reviewed `01197bae` entry apart
  from the version number and the archived entry.
- **C3 Inline entries:** v1.5, v1.4 and v1.3 stay inline (`:24-40`) with
  one pointer, "Older versions (v1.0 to v1.2)" (`:42-43`), as
  `REQ-GOV-016` allows.
- **C4 History supplement:** the intro reads "`v1.0` to `v1.2`, newest
  first" (`:7`); the v1.2 entry (`:12-15`) matches, line for line, the
  four lines the diff removes from the RFC; the order is v1.2, v1.1
  (`:17`), v1.0 (`:33`).
- **C5 Supplements:** the history range reads "`v1.0` to `v1.2`"
  (`:586`).
- **C6 Delivery bullet (`:352-359`):** RFC-0044 is Accepted (2027-01-01,
  `D2f16-049`), so dropping "Proposed" is correct. `REQ-AGT-005` gives
  `model: opus` to every `.claude/agents/` type other than `rfc-writer`
  and `rfc-reviewer`, and the three reviewer files and `hook-writer.md`
  carry `model: opus`. No `.claude/agents/*.md` holds a
  `disallowedTools` key, which `REQ-HRN-187` requires. `REQ-HRN-174`
  (with `Df9cf-038`) is the narrow non-reviewer exception for
  `hook-writer`. `REQ-HRN-189` (compliance-verifier) and `REQ-HRN-283`
  (code-reviewer and doc-reviewer profile bodies) are live, and
  `agents/agent-types.json` gives each of the three a profile.
- **C7 Enforcement bullet (`:360-362`):** `REQ-HRN-187` states each
  reviewer's write boundary; `REQ-HRN-045` is narrowed, not superseded,
  so its tests remain a valid citation.
- **C8 Verified bullet (`:363-366`):** every `.claude/agents/` file at
  `origin/main` carried `model: inherit`, so "earlier read-only reviewer
  definitions with `model: inherit`" is accurate; `#544` is open and its
  scope names the Claude Code one-launch records, which supports
  "launch records on `#544`".
- **C9 Citations:** `D1062-001`, `Df9cf-038`, `D8326-004` and
  `D8326-010` are present in `docs/decisions.md` at `b0b07712` with empty
  `superseded_by`; every `REQ-*` cited as live is present and not
  superseded; `npm run check:refs` on both files exits with 0 blocking
  findings.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0018-04: Disposition Ledger

RFC-0018 entered Round 7 with no open review finding: Round 6 passed at
`01197bae` and was closed by ruling under `D2f16-026` and `D2f16-041`.
This run raised none, so the ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open | None | No row audited | `b0b07712`; replayed v1.5 entry, v1.2 archive and Delivery bullet of RFC-0018; zero findings in this verification |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 0 in this verification. No finding was raised.

## REV-0018-05: Verification evidence

- `git rev-parse HEAD` of the reviewed worktree: `b0b07712`.
- `git diff origin/main HEAD` and `git diff 755cc07b 01197bae` over the
  RFC and its history supplement: read in full by the orchestrator and
  the worker; `git diff 01197bae HEAD --stat` confirms the RFC and the
  history supplement as the only RFC-0018 files changed since the last
  reviewer report, and the test plan stays unchanged.
- `npm run --silent rfc -- --req` over `REQ-AGT-005`, `REQ-HRN-045`,
  `REQ-HRN-174`, `REQ-HRN-187`, `REQ-HRN-189`, `REQ-HRN-281`,
  `REQ-HRN-283` and `REQ-GOV-016`, and `npm run --silent rfc -- 44`:
  rows present and read.
- `.claude/agents/` at `b0b07712` and `origin/main`: `model` and
  `disallowedTools` keys inspected.
- `gh issue view 544`: open.
- `npm run check:refs` on the RFC and the history supplement: 0
  blocking, 15 pre-existing warnings.
- Worker: one worker, zero compactions, zero file writes and zero git
  mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0018, `npm run audit:refs`, any test suite and `npm run check`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
- Template step 4 repair by the calling session: the report was renamed
  from minute `18-13` to `18-14`, the UTC minute of its last write, and
  its `REPORT:` line now names that path. No finding, verdict or count
  changed.
