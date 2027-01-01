# RFC-0041 Review: GitHub issue governance (v1.10)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0041-github-issue-governance.md v1.10, PR #528 verification-only delta 060d91ca..170e332d, pinned head 176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960
ROUND: 5
PASSES: 0, 1
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: rfcs/0041-github-issue-governance.md (v1.10 Versions entry, REQ-ISS-015, REQ-ISS-016, REQ-ISS-017), docs/engineering/rfcs/0041-github-issue-governance-reference.md (REF-0041-05), docs/engineering/rfcs/0041-github-issue-governance-history.md, docs/decisions.md (D2f16-026, D2f16-048, D1062-001), rfcs/0005-agent-harness.md (REQ-HRN-254, REQ-HRN-294), rfcs/0000-rfc-process.md (REQ-GOV-016), docs/plans/528-soft-budgets.md, issues #475 and #528, unmerged #475 branch RFC-0041 draft, git diff 060d91ca..176e3190, npm run check:refs (0 blocking)
REPORT: docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-08-14.md
```

## REV-0041-02: Subagent dispatch and consolidation

- Scope: this is the verification-only review that `D2f16-026` requires of
  the last fix batch for `#528`, not a full round. It checks the fix that
  closes `R5-COR-02` and every claim of the v1.10 `Versions:` entry that
  the fix touches, raises blocking findings only and adds no review round.
- Pinned commit: `176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960`
  (`git rev-parse HEAD` matched; `git status --short` printed nothing at
  dispatch and after the workers returned).
- Dispatch: two isolated read-only pass workers, Pass 0 (precision,
  citations, dated sources) and Pass 1 (framing and claims), launched
  concurrently; two completed, no retry needed.
- Duplicates merged: both passes confirmed the same one-hunk fix; no
  findings to merge.
- Nits routed to `doc-reviewer`: none.
- Held, not findings (for one comment on `#528` or `#546` under the
  `D2f16-026` ruling):
  1. `docs/plans/475-agent-sync-generation.md` and the successor row on the
     unmerged `#475` branch (its RFC-0041 line 137): the draft successor
     still cites unmarked `REQ-HRN-254` and keeps "budget overflow ...
     `npm run check` shall exit non-zero", so it does not yet adopt
     `REQ-HRN-294`. Fix: record in the `#475` plan that the successor
     cites `REQ-HRN-294` and drops profile-budget overflow from its
     non-zero-exit clause.
  2. `rfcs/0041-github-issue-governance.md:28` on both branches: the `#475`
     branch also labels its RFC-0041 entry `v1.10`. Fix: the branch that
     lands second renumbers its entry to `v1.11` on replay.

## REV-0041-03: Consolidated findings

None.

## REV-0041-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-02` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0041-github-issue-governance.md:36-37` |

Checks of the fix and the v1.10 entry, on disk at the pin:

1. Holds. `git diff 060d91ca 176e3190 -- rfcs/0041-github-issue-governance.md`
   returns one hunk at lines 36 and 37: "supersedes the row with a
   successor" became "(#475) is to supersede the row with a successor that
   adopts `REQ-HRN-294`", the wording of the `R5-COR-02` resolution
   condition. No other text changed and no draft successor ID is cited.
2. Holds. "is to supersede" states planned work: the supersession exists
   only on the unmerged `#475` branch. `#475` is open ("harness: generate
   all dispatched agent types via agents:sync ...") and
   `docs/plans/528-soft-budgets.md:166` ties the agent definition sync
   change to it.
3. Holds. `REQ-HRN-254` reads "Superseded by REQ-HRN-294 and REQ-HRN-295";
   `REQ-HRN-294` lets `agents:sync` exit 0 over budget up to 1,750,000
   characters; `D2f16-048` makes budgets soft; `D1062-001` keeps an ID for a
   non-behavioral superseded-reference update; `D2f16-026` holds the
   round-5 rulings.
4. Holds. `REQ-ISS-015(7)` (line 137), `REQ-ISS-017` (line 139) and
   `REF-0041-05` (reference line 502, inside the H2 at line 333) cite
   `REQ-HRN-294` with IDs retained; `REQ-ISS-016` (line 138) reads
   "superseded `REQ-HRN-254`" and still ends "if sync drift, lint failure or
   budget overflow occurs, then `npm run check` shall exit non-zero", which
   is stricter than `REQ-HRN-294`, so it fails safe.
5. Holds. The inline v1.7 text moved verbatim to
   `docs/engineering/rfcs/0041-github-issue-governance-history.md`; three
   entries stand inline (v1.10, v1.9, v1.8) with the pointer
   (`REQ-GOV-016`).
6. Holds. `npm run check:refs -- rfcs/0041-github-issue-governance.md`:
   0 blocking, 0 warning, 0 active waivers.

## REV-0041-05: Verification evidence

- `git rev-parse HEAD`: `176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960`;
  `git status --short` printed nothing before dispatch and after the workers
  returned.
- `git diff 060d91ca 170e332d -- rfcs/0041-github-issue-governance.md` and
  `git diff 060d91ca 176e3190 -- rfcs/0041-github-issue-governance.md`: the
  same single hunk.
- `npm run --silent rfc -- 5 --req REQ-HRN-254`, `--req REQ-HRN-294`;
  `npm run --silent rfc -- 41 --req REQ-ISS-016`;
  `npm run --silent rfc -- 0 --req REQ-GOV-016`.
- `grep` of the RFC and its reference supplement for `REQ-HRN-254` and
  `REQ-HRN-294` (orchestrator spot-check of lines 29-37, 137-139 and
  reference line 502).
- `git log -S` and `git show d244dc41` for the v1.7 archive; `git grep` of
  `docs/decisions.md` at the pin and of the unmerged `#475` branch.
- `gh issue view 475` and `gh issue view 528` (read-only).
- `npm run check:refs -- rfcs/0041-github-issue-governance.md`: 0 blocking.
- This report is the only file written.
