# RFC-0041 Review: GitHub issue governance (v1.10)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0041-github-issue-governance.md v1.10, PR #528 verification-only delta 5b91ea7f..49642ddb, pinned head 49642ddba12a76747ce1ddfb8afdcb0718c32453b8730e1bbf79d238b5438f9a
ROUND: 5
PASSES: 0, 1, 2
SUBAGENTS: 3 dispatched, 3 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-02 the corrected v1.10 Versions entry states as present fact that a successor row adopting REQ-HRN-294 supersedes REQ-ISS-016, but no such row exists and the only draft keeps the hard overflow clause
EVIDENCE: rfcs/0041-github-issue-governance.md (v1.10 Versions entry, REQ-ISS-016), tools/agent-sync/test/issue-writer-sync.test.ts, tools/agent-sync/src/sync.ts, docs/engineering/context-profiles.md, docs/decisions.md (D2f16-026, D2f16-036, D2f16-041, D2f16-048, D1062-001), rfcs/0005-agent-harness.md (REQ-HRN-254, REQ-HRN-294), docs/plans/528-soft-budgets.md, unmerged #475 branch RFC-0041 draft, git diff 5b91ea7f..49642ddb, git diff 755cc07b..49642ddb, REQ-ISS-016 test run (exit 0, 3 of 3 pass), npm run check:refs (0 blocking)
REPORT: docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-08-00.md
```

## REV-0041-02: Subagent dispatch and consolidation

- Scope: this is the verification-only review that `D2f16-026` requires of
  the ruled disposition of `R5-COR-01`, not a full round. It checks the
  ruled fix and nothing else, raises blocking findings only and adds no
  review round (`D2f16-036`).
- Pinned commit: `49642ddba12a76747ce1ddfb8afdcb0718c32453b8730e1bbf79d238b5438f9a`
  (`git rev-parse HEAD` matched; `git status --porcelain` printed nothing at
  dispatch and after the workers returned).
- Dispatch: three isolated read-only pass workers, one each for Pass 0,
  Pass 1 and Pass 2 (the passes that raised `R5-COR-01`), launched
  concurrently with the delta, the ruling and checks 1 to 4; three
  completed, no retry needed.
- Duplicates merged: Pass 0 and Pass 1 raised the same defect in the
  successor sentence of the v1.10 entry; merged into `R5-COR-02`, classed as
  a correction because it is a factual error that a wording fix closes.
- Cross-pass trade-off: Pass 2 read the same sentence as the plan the
  ruling names and passed it, without probing the successor draft. The
  orchestrator keeps the finding blocking: the ruling orders the entry to
  "say truthfully" what holds, the sentence is in the present indicative
  and names no permanent identifier for the change it cites, and the only
  successor draft, on the unmerged branch of `#475`, still cites unmarked
  `REQ-HRN-254` and keeps "budget overflow ... `npm run check` shall exit
  non-zero", so it does not adopt `REQ-HRN-294` (confirmed by the
  orchestrator with `git grep` on that branch).
- Nits routed to `doc-reviewer`: none. Non-blocking notes left unraised:
  the test comment at line 359 now cites `REQ-HRN-294` rather than only
  marking `REQ-HRN-254` superseded (comment only, assertions unchanged);
  `code-agent` has 4,857 characters of room, and the unchanged `REQ-ISS-016`
  test would fail `npm run check` if it overflowed before the successor row
  lands.

## REV-0041-03: Consolidated findings

Pass 0 and Pass 1 (merged):

```text
[R5-COR-02] Pass 0 | rfcs/0041-github-issue-governance.md:35-37 (v1.10 Versions entry) | Authority: D2f16-026 (ruling: "say truthfully"), P8, P25, D8326-024
Finding: The corrected entry states as present fact that "the agent definition sync change supersedes the row with a successor that adopts REQ-HRN-294". No successor row exists at the pin or on main, and the only draft does not adopt REQ-HRN-294; the cited change carries no permanent identifier, so a reader cannot check the claim.
Evidence: git grep at 49642ddb finds no successor row in rfcs/0041-github-issue-governance.md. The successor draft on the unmerged #475 branch (RFC-0041 line 137) reads "all artifacts stay within REQ-HRN-252, REQ-HRN-254 (360,000-char issue-writer profile budget) ... if sync drift, lint failure or budget overflow occurs, then npm run check shall exit non-zero", with REQ-HRN-254 unmarked. REQ-HRN-294 makes npm run agents:sync and its --check form exit 0 for a profile over its budget and at most 1,750,000 characters. Only docs/plans/528-soft-budgets.md:163 ties "the agent definition sync change" to #475.
Resolution condition: At the head of PR #528, the sentence states the supersession as planned work under a permanent identifier, for example "and the agent definition sync change (#475) is to supersede the row with a successor that adopts REQ-HRN-294", with no other text changed and without citing the draft successor ID (absent on this branch); npm run check:refs -- rfcs/0041-github-issue-governance.md reports 0 blocking.
```

Pass 2: None.

## REV-0041-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-01` | `COR` | `Ruled` | `D2f16-026`; reverts `27a32c03` (of `e3a36ef8`) and `74a22313` (of `aa57d0dc`), `ca4a4345`, `8feb8776`, `49642ddb` |

Checks of the ruled fix, on disk at the pin:

1. Holds. `git diff 5b91ea7f 49642ddb -- rfcs/0041-github-issue-governance.md`
   returns one hunk, inside the v1.10 `Versions:` entry; the rest of the
   RFC, `REQ-ISS-016` included, is unchanged. The reverts keep history.
2. Holds. `git diff 755cc07b 49642ddb -- tools/agent-sync/test/issue-writer-sync.test.ts`
   changes two comment lines (359 and 537) and no assertion; the `Room`
   patterns are `(\d+)` again. The test passes at today's figures
   (`issue-writer` 73,709 of 360,000, room 286,291; `code-agent` 355,143 of
   360,000, room 4,857 in `docs/engineering/context-profiles.md`).
3. Fails on one claim. Holds: the clause names superseded `REQ-HRN-254`
   (`REQ-HRN-254` reads "Superseded by REQ-HRN-294 and REQ-HRN-295"); it is
   stricter than `REQ-HRN-294`, so it fails safe (`sync.ts` prints room as
   budget minus total, and the test's `(\d+)` pattern rejects a negative
   room); "IDs retained" now covers only `REQ-ISS-015(7)`, `REQ-ISS-017` and
   `REF-0041-05`, and `REQ-ISS-016` keeps its ID by ruling under `D2f16-026`
   rather than `D1062-001`. Fails: the successor sentence (`R5-COR-02`).
4. Holds. `npm run check:refs -- rfcs/0041-github-issue-governance.md`:
   0 blocking, 0 warning, 0 active waivers.

## REV-0041-05: Verification evidence

- `git rev-parse HEAD`: `49642ddba12a76747ce1ddfb8afdcb0718c32453b8730e1bbf79d238b5438f9a`;
  `git log 5b91ea7f..49642ddb` lists the two reverts, the test restore, the
  v1.10 entry and a plan note.
- `git diff 5b91ea7f 49642ddb -- rfcs/0041-github-issue-governance.md`: one
  hunk at lines 27 to 38.
- `git diff 755cc07b 49642ddb -- tools/agent-sync/test/issue-writer-sync.test.ts`:
  comment lines 359 and 537 only.
- `node --import ./tools/repo-check/src/test-isolation.ts --test tools/agent-sync/test/issue-writer-sync.test.ts`:
  exit 0, 3 tests, 3 pass, 0 fail. The brief's form without the leading
  `./` fails with `ERR_MODULE_NOT_FOUND` before any test loads.
- `npm run --silent rfc -- 5 --req REQ-HRN-294` and `--req REQ-HRN-254`;
  `npm run --silent rfc -- 41 --req REQ-ISS-016`.
- `git grep` of `docs/decisions.md` at the pin for `D2f16-026`, `D1062-001`
  and `D2f16-048`; `git grep` of the pin and of the unmerged `#475` branch
  for the successor row.
- `npm run check:refs -- rfcs/0041-github-issue-governance.md`: 0 blocking.
- `git status --porcelain` printed nothing before dispatch and after the
  workers returned; this report is the only file written.
