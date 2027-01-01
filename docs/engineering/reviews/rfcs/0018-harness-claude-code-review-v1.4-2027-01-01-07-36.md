# RFC-0018 Review: Claude Code harness (v1.4)

- Review of: [RFC-0018](../../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0018)

## REV-0018-01: Round summary and verdict

```text
VERDICT: pass
TARGET: #528 rfcs/0018-harness-claude-code.md v1.4, delta 755cc07b..deecdcf (head deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8)
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: rfcs/0018-harness-claude-code.md, docs/engineering/rfcs/0018-harness-claude-code-history.md, docs/engineering/rfcs/0018-harness-claude-code-test-plan.md, rfcs/0005-agent-harness.md REQ-HRN-250 to 255, 291, 294, 295, docs/decisions.md D2f16-048, D1062-001, D2f16-036, tools/agent-sync/src/sync.ts, tools/agent-sync/src/overflows.ts, check:refs exit 0 (0 blocking), lint:md exit 0
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.17-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.13-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-07-36.md
```

## REV-0018-02: Subagent dispatch and consolidation

- Pinned commit: `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`
  (`deecdcf`), base `755cc07b`. The worktree was clean at dispatch.
- Round 5 is verification only, and from round 4 on reviewers raise only
  blocking findings (`D2f16-036`). Each worker read the whole sentence
  around every changed citation.
- Dispatch: five isolated read-only pass workers (Pass 0 to Pass 4),
  launched together; five completed, none retried.
- Consolidation: every pass returned no blocking finding. Four passes
  independently asked whether `REQ-HRN-295` should sit beside
  `REQ-HRN-294` in the `context-profiles` delivery range and control; all
  judged that leaving it out makes no sentence false, so it is at most a
  non-blocking recommendation and is not raised this round.
- Two passes noted that unchanged text calling the `REQ-HRN-289`
  always-loaded budget "soft" reads loosely against `D2f16-048`. The delta
  did not touch or cause it, so it is outside this round.
- Prose nits routed to `doc-reviewer`: none. Cross-pass conflicts: none.

## REV-0018-03: Consolidated findings

None

The delta holds the frontmatter version bump from 1.3 to 1.4, a new `v1.4`
`Versions:` entry, the `v1.1` entry moved to the history supplement (with
the history intro, the pointer line and the `## Supplements` line changed
to "v1.0 to v1.1"), and two citation swaps in "Artifact delivery",
`context-profiles`. The passes verified:

- Pass 0: every cited `D*` and `REQ-*` ID exists at `deecdcf` and is
  active; `REQ-HRN-254` reads "Superseded by REQ-HRN-294 and REQ-HRN-295
  (v1.36)". The `v1.1` entry moved byte for byte (same SHA-256 of the
  entry at `755cc07b` and in the history file at `deecdcf`). Inline
  `Versions:` holds three entries (v1.4, v1.3, v1.2). The claims "zero
  normative changes" and "all 7 `REQ-HCC-*` rows unchanged" hold.
- Pass 1: the delivery sentence and the control stay true under
  `D2f16-048`; removing the superseded budget-failure citation removes the
  only text that made overflow block work, and "Enforcement: `advises`"
  agrees with the soft limit. No silent scope change.
- Pass 2: the delivery range names active rows that govern profile
  delivery; `REQ-HRN-294` is the successor of the profile total check, and
  the generator groups the governing rows the same way. The adjoining
  405,000-character `session-commander` figure still holds under
  `D2f16-048` and unsuperseded `Df9cf-051`.
- Pass 3: the control on the live-run gap stays a real check:
  `REQ-HRN-294` keeps a hard failure above the context-window bound and
  reports every overflow below it. The added text is `P11` clean; the
  archived entry's historical wording moved unchanged.
- Pass 4: no superseded ID remains in RFC-0018, its history file or its
  test plan except the labelled lineage mention in the `v1.4` entry; tests
  naming `REQ-HRN-294` exist at `deecdcf`; `check:refs` and `lint:md` exit
  0.

## REV-0018-04: Disposition Ledger

RFC-0018 has no earlier round in this pull request: it entered the review
with this round's citation sweep, so no prior-round finding needs a
disposition.

## REV-0018-05: Verification evidence

- `git rev-parse HEAD` in the branch worktree printed the pinned head;
  `git status --porcelain` printed nothing at dispatch.
- `git diff 755cc07b..deecdcf -- rfcs/0018-harness-claude-code.md
  docs/engineering/rfcs/0018-harness-claude-code-history.md` read in full.
- `npm run --silent rfc -- 5 --req` slices for `REQ-HRN-250` to `255`,
  `291`, `294` and `295`; the `D2f16-048` row of `docs/decisions.md` at
  `deecdcf`.
- `npm run --silent check:refs -- rfcs/0018-harness-claude-code.md
  docs/engineering/rfcs/0018-harness-claude-code-history.md`: exit 0,
  0 blocking; its 15 warnings are legacy shorthand in unchanged text
  outside the delta. With the test plan added: exit 0, 0 blocking.
- `npm run --silent lint:md` on both changed files: exit 0.
- The orchestrator re-ran `check:refs` and the `REQ-HRN-254` row lookup
  itself to confirm the pass results.
- Every pass worker reported an empty `git status --porcelain` at its end.
