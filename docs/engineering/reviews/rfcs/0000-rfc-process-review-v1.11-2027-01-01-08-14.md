# RFC-0000 Review: RFC-lite process (v1.11)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md at 176e3190 (fix commit 170e332d over 060d91ca)
ROUND: 5
PASSES: 0, 1
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 v1.11 entry says the test plan "drops REQ-GOV-079", but no REQ-GOV-079 row existed at 755cc07b
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/rfcs/0000-rfc-process-reference.md, rfcs/0040-governance-lifecycle.md, docs/decisions.md at 93da664c, commits 060d91ca 170e332d 755cc07b 93da664c 678e47c4 176e3190, D2f16-026, D2f16-048, D1062-001, check:refs
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-08-14.md
```

## REV-0000-02: Subagent dispatch and consolidation

This is the verification-only review that `D2f16-026` requires of the last
fix batch for `#528`, not a full review round: it checks each fix in
`170e332d` and every claim in the sentences those fixes touch, and nothing
else. Pinned commit: `176e3190`. Two read-only pass workers ran in parallel,
Pass 0 (precision, citations, dated sources) and Pass 1 (framing and
claims); both completed. Passes 2 to 4 were out of scope by ruling.

Consolidation: both passes found that the test plan did not list a
`REQ-GOV-079` row at `755cc07b`, because the row did not exist there (it
arrives in branch commit `678e47c4`). Pass 1 raised "drops `REQ-GOV-079`" as
blocking; Pass 0 held it as wording, since the old span `051`–`080` covered
the number. The caller's brief fixes the test ("if it did not, 'drops' is
false"), so the two are merged into one blocking `R5-COR-01`.

Held, not a finding (for the one held-findings comment on `#528`):

- `rfcs/0000-rfc-process.md:813` (S11): `93da664c` is a branch-only commit
  (not an ancestor of `origin/main`) and pins the row's first revision;
  RFC-0005 S10 pins `e7df09c3`, which is on `main`, plus `D2f16-048`. Fix:
  "S11: `docs/decisions.md` at `755cc07b` plus `D2f16-048` (`#528`)".
- `rfcs/0000-rfc-process.md:37-38`: "cites the successor rows the same way"
  is plural, but `REF-0000-03` changed one row (`REQ-HRN-254` to
  `REQ-HRN-294`). Fix: "cites successor `REQ-HRN-294` the same way".
- `rfcs/0000-rfc-process.md:34-36` (text not touched by the fix): the clause
  reads as if both successors apply in both places; step 2 cites only
  `D2f16-048` and the room risk only `REQ-HRN-294`. Fix: split the two
  targets.
- `docs/engineering/rfcs/0000-rfc-process-test-plan.md:9-12` (older text):
  the range omits `REQ-GOV-081` and `083`, which superseded `REQ-GOV-011` and
  `012` name as successors. Fix: add `081`, `083`.
- `rfcs/0000-rfc-process.md:803-804` (S6): S6 still lists superseded
  `D8326-013`, which no body text now cites through S6. Fix (optional): drop
  it from S6.

## REV-0000-03: Consolidated findings

Pass 0: None.

Pass 1:

```text
[R5-COR-01] Pass 1 | rfcs/0000-rfc-process.md:38-40 | Authority: D2f16-026, D1062-001
Finding: The v1.11 entry says 0000-rfc-process-test-plan.md "drops REQ-GOV-079 and superseded REQ-GOV-071 and 073 from its RFC-0040 range"; REQ-GOV-079 was never a row in that range.
Evidence: git grep REQ-GOV-079 at 755cc07b over rfcs/ and docs/engineering/rfcs/ returns nothing; the RFC-0040 ID column at 755cc07b runs 070-076 then 080; git log -S dates the REQ-GOV-079 row to branch commit 678e47c4, which is not an ancestor of 755cc07b. The test-plan diff 755cc07b..176e3190 turns 051-080 into 051-070, 072, 074-078, 080, so it also adds new successors 077 and 078, which the entry omits.
Resolution condition: the sentence reads "0000-rfc-process-test-plan.md drops superseded REQ-GOV-071 and 073 from its RFC-0040 range, adds their successors REQ-GOV-077 and 078, and leaves out REQ-GOV-079."
```

Excluding `REQ-GOV-079` from the range is itself correct: it succeeds
`REQ-GOV-093` and replaces none of superseded `REQ-GOV-006` to `015`, whose
successors are `051`, `052`, `053`, `055`, `060`, `062`, `072`, `078` (for
`073`), `074`, `075`, `081`, `083`, `086`, `090` and `REQ-DLV-065`.

## REV-0000-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `DR-0000-01` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0000-rfc-process.md:220`: step 2 cites `(D2f16-048, S11)`; S6 (`40d1fcf7`) could not hold `D2f16-048`; holds |
| `DR-0000-02` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0000-rfc-process.md:813`: S11 `93da664c` holds the `D2f16-048` row and is an ancestor of `176e3190`; holds |
| `DR-0000-03` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0000-rfc-process.md:32-40`: the `REF-0000-03` clause holds; the test-plan clause fails on "drops `REQ-GOV-079`" (`R5-COR-01`) |

The `DR-0000-NN` IDs are assigned in this report, one per fix item of the
batch, as the caller's brief directs.

## REV-0000-05: Verification evidence

- `git diff 060d91ca 170e332d -- rfcs/0000-rfc-process.md`: three changes
  (v1.11 entry, step 2 `S6` to `S11`, new S11).
- `git diff 755cc07b..176e3190 -- docs/engineering/rfcs/0000-rfc-process-test-plan.md`:
  range `051`–`080` becomes `051`–`070`, `072`, `074`–`078`, `080`.
- `git grep -n REQ-GOV-079 755cc07b -- rfcs docs/engineering/rfcs`: no match.
- `git merge-base --is-ancestor 93da664c 176e3190`: exit 0;
  `git merge-base --is-ancestor e7df09c3 origin/main`: exit 0;
  `93da664c` against `origin/main`: exit 1 (pass worker).
- `git show 93da664c:docs/decisions.md` holds the `D2f16-048` row;
  `git log -S"| D2f16-048 |"` returns `93da664c` (pass worker).
- `git diff 755cc07b 176e3190 -- docs/engineering/rfcs/0000-rfc-process-reference.md`:
  one change in `REF-0000-03`, `REQ-HRN-254` to `REQ-HRN-294`.
- `npm run --silent rfc -- 40 --req REQ-GOV-071`, `073`, `077`, `079` and
  `npm run --silent rfc -- 5 --req REQ-HRN-254`, `294` (pass workers).
- `npm run check:refs` over the RFC and its two supplements: 0 blocking, 1
  warning on text outside the fix (pass worker).
- `git status --porcelain` at dispatch: empty.
