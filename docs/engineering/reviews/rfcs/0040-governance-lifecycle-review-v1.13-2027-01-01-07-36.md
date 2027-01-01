# RFC-0040 Review: Unified governance lifecycle (v1.13)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0040-governance-lifecycle.md (v1.13, 735b0b41..deecdcf, pinned deecdcfc, #528)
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
EVIDENCE: pinned deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8, base 755cc07b; history rewritten since Round 4 (replay onto main: the Round 4 pin 737b6c7e is not an ancestor of the pin, exit 1), and git diff --stat 737b6c7e 735b0b41 lists no RFC-0040 file, so the Round 4 text carries over unchanged and 735b0b41..deecdcf is the whole change since Round 4; delta commit aa1f4a17 (the only commit in the range touching rfcs/0040-governance-lifecycle.md and docs/engineering/rfcs/0040-governance-lifecycle-*); tools/governance/src/overflow-since.ts, tools/governance/src/governance-sync.ts (check and write branches, lazyHeadSince call site), tools/agent-sync/src/overflows.ts and tools/agent-sync/src/sync.ts; tools/governance/test/soft-caps.test.ts; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md; REQ-GOV-077, REQ-GOV-078 and RFC-0005 REQ-HRN-295 rows; docs/decisions.md at the pin (D2f16-048, D1062-001, D8326-004 present; D2f16-036); docs/plans/528-soft-budgets.md "Deferred review findings"; the Round 4 report and earlier v1.12 reports; npm run check:refs on the two delta files (0 blocking, 0 warning); node --test on the two REQ-GOV-078 lookup tests (2 pass); git status --porcelain empty at dispatch; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.17-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.13-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-07-36.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`, base
  `755cc07b`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --porcelain` was empty at dispatch.
- **History (`REQ-GOV-024`):** the branch was replayed onto `main` after
  Round 4, so the Round 4 pin `737b6c7e` is not an ancestor of the pin.
  `git diff --stat 737b6c7e 735b0b41` lists no RFC-0040 file: the replay
  carried the RFC-0040 text reviewed in Rounds 1 to 4 over unchanged, and the
  delta `735b0b41..deecdcf` is the whole change to RFC-0040 since Round 4.
- **Scope:** the delta holds one commit on the RFC-0040 files, `aa1f4a17`:
  the frontmatter version `1.12` to `1.13`, the `v1.13` `Versions:` entry,
  the `v1.10` entry moved verbatim to
  `docs/engineering/rfcs/0040-governance-lifecycle-history.md` (pointer and
  history intro now read `v1.0` to `v1.10`), and a new "`since` lookup"
  bullet in `## Security and privacy` (the remaining part of `R1-RISK-02`).
  The citation sweep of this pull request changed no RFC-0040 file.
- **Round rule (`D2f16-036`):** Round 5 is verification-only and raises only
  blocking findings (`OBJ`, `COR`). Every worker read the whole sentence
  around every citation in the delta.
- **Reviewer sources (`REQ-HRN-181`):** the reviewer prompt, profile, skill
  and `RRR-TEMPLATE.md` were not changed by the delta.
- **Dispatch:** `5 dispatched, 5 completed`, no retry. The harness offers no
  `research` worker type; each pass ran as a general-purpose worker under
  read-only instructions, all five launched together with no shared
  context, each given the delta, its pass rubric and the blocking-only rule.
- **Raw results:** every pass returned no blocking finding. Passes 0, 2, 3
  and 4 each traced every clause of the new bullet to
  `tools/governance/src/overflow-since.ts` and its two callers, and each
  found it true. No duplicates to merge, no nits to route and no cross-pass
  trade-off arose.
- **Worktree change during the passes:** the untracked report
  `docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-36.md`
  appeared while the passes ran. It is the RFC-0018 report path of this
  synchronized round, assigned to a sibling orchestrator, and no RFC-0040
  worker wrote it.
- **Notes for the writer (no finding ID, not counted):**
  - The bullet's "Only write runs of `governance:sync` resolve a new
    `since`" reads, in isolation, as if `agents:sync` never resolves one;
    its write runs do, through the same helper, for their own overflow
    table. The next clause ("which `agents:sync` shares") carries the
    meaning.
  - The bullet lists two `none` cases beyond `REQ-GOV-078`'s "`HEAD` names
    no commit" (root not the top level of a checkout, git cannot be run).
    Both are cases where the root's own checkout has no `HEAD` commit to
    read, so they refine the row rather than contradict it.
  - No test covers a lowercase `git_*` variable or the "git cannot be run"
    path; the code handles both. Environment proof of `since` is already
    deferred to the pull request (`R1-RISK-03`).
- **Convergence (`D8326-016`, `D2f16-036`):** the open total was 17 in
  Round 1, 1 in Round 2, 2 in Round 3, 0 in Round 4 and is 0 in Round 5. No
  circuit-breaker condition holds.

## REV-0040-03: Consolidated findings

### Pass 0

None. `D2f16-048`, `D1062-001` and `D8326-004` are rows of
`docs/decisions.md` at the pin (`REQ-GOV-034`); no requirement row changed,
so "zero normative changes" holds; the history move is verbatim; the
frontmatter version equals the new entry.

### Pass 1

None. The bullet keeps the `D2f16-048` framing (overflow recorded, caps not
raised, nothing blocked) and adds no requirement outside a row; three
`Versions:` entries stay inline (`REQ-GOV-016`).

### Pass 2

None. Each clause of the bullet holds against the code: the write branch
alone calls `headSince` and the check branch keeps the value on disk; both
generators import `lazyHeadSince`; `--show-toplevel` must equal the root;
`GIT_*` keys are dropped by an upper-cased prefix test; a spawn error,
non-zero exit, top-level mismatch or non-commit `HEAD` gives `none`. The
bullet agrees with `REQ-GOV-078` and RFC-0005 `REQ-HRN-295`.

### Pass 3

None. The bullet states the hardening the code gives (git's stderr is
ignored, so nothing leaks) and contradicts neither neighbouring bullet; the
added lines hold no local path, personal address or new session label
(`P11`).

### Pass 4

None. Named tests back the bullet's claims
(`tools/governance/test/soft-caps.test.ts`: `none` outside a checkout, for a
nested root and with no commit; an inherited `GIT_DIR` ignored; the check
path never looking the value up), and the test plan row for `REQ-GOV-078`
still covers the requirement.

## REV-0040-04: Disposition Ledger

No finding was open after Round 4, so no new ledger rows were due. The
cumulative ledger below carries every earlier ID with its Round 4 status.

**Deferred-finding audit.** The Round 4 report and the earlier v1.12
reports it carries forward left parts of five IDs deferred to `#528`.
`docs/plans/528-soft-budgets.md` "Deferred review findings" lists each;
this round checked each on disk at the pin:

| ID | Plan status | Verified at the pin |
| --- | --- | --- |
| `R1-RISK-02` | done | Code `tools/governance/src/overflow-since.ts:23-57`; tests `soft-caps.test.ts:478`, `:589`, `:619`; the lookup form now in RFC-0040 `## Security and privacy` (`aa1f4a17`) |
| `R1-RISK-03` | deferred | Deferred to a named later edit: the environment proof of `since` in a real checkout and a linked worktree, recorded under `## Environment evidence` in the pull request body of `#528` |
| `R1-RISK-06` | done | `docs/plans/528-soft-budgets.md` "Sequence", its rollback sentence and "Test changes for the pull request" |
| `R1-REC-02` | done | Warning codes `rfc-summary-row-cap` (`governance-sync.ts:1634`) and `rfc-summary-total-cap` (`:1692`); one `since` helper imported by both tools (`governance-sync.ts:13`, `tools/agent-sync/src/overflows.ts:9`) |
| `R1-REC-05` | done | `soft-caps.test.ts:371` (row subject form), `:400` and `:412` (subject order; a file and a row over their caps at once) |

Every "done" claim holds on disk, and the one deferred part names its
carrier.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-COR-01` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md` Design and test plan rows as recorded in Round 4 |
| `R1-COR-02` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; `REQ-GOV-078` row |
| `R1-COR-03` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; test plan row for `REQ-GOV-078` |
| `R1-COR-04` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; `## Security and privacy` |
| `R1-RISK-01` | `RISK` | `Fixed`, verified in Round 2 | `e14033f9`; Design "Soft caps" and `## Security and privacy` |
| `R1-RISK-02` | `RISK` | `Fixed`, all parts verified in Round 5 | `e14033f9`; `aa1f4a17`, `## Security and privacy` "`since` lookup" bullet; audit table above |
| `R1-RISK-03` | `RISK` | `Fixed` (phrase), `Deferred` (environment proof), verified in Round 5 | `e14033f9`; `docs/plans/528-soft-budgets.md` "Deferred review findings", `#528` |
| `R1-RISK-04` | `RISK` | `Ruled`, verified in Round 2 | `D2f16-048` |
| `R1-RISK-05` | `RISK` | `Fixed`, verified in Round 2 | `e14033f9`; `REQ-GOV-077` and Design "Soft caps" |
| `R1-RISK-06` | `RISK` | `Deferred`, done on disk, verified in Round 5 | `#528`; `docs/plans/528-soft-budgets.md` "Sequence" |
| `R1-REC-01` | `REC` | `Fixed`, verified in Round 2 | `e14033f9` |
| `R1-REC-02` | `REC` | `Deferred`, done on disk, verified in Round 5 | `#528`; audit table above |
| `R1-REC-03` | `REC` | `Fixed`, verified in Round 2 | `e14033f9` |
| `R1-REC-04` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; test plan |
| `R1-REC-05` | `REC` | `Fixed` and `Deferred` parts, done on disk, verified in Round 5 | `e14033f9`; `#528`; audit table above |
| `R1-REC-06` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; `## Security and privacy` |
| `R1-REC-07` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; `Versions:` |
| `R3-COR-01` | `COR` | `Fixed`, verified in Round 4 | `737b6c7e`; source `S5` cites `e7df09c3` plus `D2f16-048` |
| `R3-RISK-01` | `RISK` | `Fixed`, verified in Round 4 | `737b6c7e`; `docs/plans/528-soft-budgets.md` |

Commit SHAs before the replay (`e14033f9`, `737b6c7e`) are those the
earlier rounds verified; their RFC-0040 text is unchanged at the pin (see
`REV-0040-02`).

## REV-0040-05: Verification evidence

- `git rev-parse HEAD` in the branch checkout returned
  `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`;
  `git status --porcelain` printed nothing at dispatch. After the passes it
  listed only the sibling RFC-0018 report of this round.
- `git merge-base --is-ancestor 737b6c7e deecdcf` exited 1;
  `git diff --stat 737b6c7e 735b0b41` listed no RFC-0040 file;
  `git log --oneline 735b0b41..deecdcf` over the RFC-0040 files listed
  `aa1f4a17` alone; the orchestrator and every pass read
  `git diff 735b0b41..deecdcf` over `rfcs/0040-governance-lifecycle.md` and
  `docs/engineering/rfcs/0040-governance-lifecycle-history.md` whole.
- The orchestrator read `tools/governance/src/overflow-since.ts` whole and
  `tools/governance/src/governance-sync.ts:1238-1255` (check branch keeps the
  value on disk; `headSince` only on the write branch).
- Pass workers ran, read-only: `npm run --silent rfc` for `REQ-GOV-077`,
  `REQ-GOV-078`, `REQ-GOV-071` (superseded row, positive control) and
  RFC-0005 `REQ-HRN-295`; `git grep` for the callers of the helper and for
  `REQ-GOV-078` tests; a `git show` of `docs/decisions.md` at the pin counting
  the three cited `D*` rows (3) with a negative control for an absent ID
  (0); `npm run check:refs` on the two delta files ("0 blocking, 0
  warning"); `node --test` on the two `REQ-GOV-078` lookup tests in
  `tools/governance/test/soft-caps.test.ts` (2 pass, 0 fail, temporary
  directories).
- Not verified: the environment proof of `since` in a real checkout and a
  linked worktree (`R1-RISK-03`, deferred to the pull request); the body of
  `#528` on the host (no network use).
- `npm run check:review` on this report exited 0.
