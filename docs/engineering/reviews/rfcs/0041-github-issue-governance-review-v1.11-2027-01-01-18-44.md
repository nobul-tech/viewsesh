# RFC-0041 Review: GitHub issue governance (v1.11)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0041-github-issue-governance.md (v1.11, #475) at commit 4f595cb9, delta b0b07712 to 4f595cb9 (fixes of R7-COR-01 in 4e8c6b13 and 4f595cb9)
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
EVIDENCE: verification-only review of the ruling on R7-COR-01 under D2f16-026 and D2f16-041; pinned 4f595cb99974d6811f9e45aa8a63c7a5ca78949df0bc05bb9ff4d54a6ce4bf0d; git diff b0b07712 4f595cb9 over rfcs/0041-github-issue-governance.md and docs/engineering/rfcs/ (RFC only: REQ-ISS-018 row and v1.11 entry); rfcs/0041-github-issue-governance.md:7, :29-40, :61-62, REQ-ISS-018; docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23, :47; docs/engineering/rfcs/0005-agent-harness-test-plan.md:44, :47, :62, :80; rows REQ-HRN-067, 252, 276, 289, 294 (RFC-0005) and REQ-GOV-020 (RFC-0000) at the pin; tools/agent-sync/src/sync.ts:1578, :2195-2200, :2219, :2494-2502, :2594-2598, :2637, :2659-2663; tools/agent-sync/test/sync.test.ts:1334; package.json:18, :33; D40ff-008, D8efc-003, D8efc-004, D2f16-026, D2f16-048 in docs/decisions.md at the pin; docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.11-2027-01-01-18-24.md; npm run check:refs on the three RFC-0041 files (0 blocking, 0 warning); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.11-2027-01-01-18-44.md
```

## REV-0041-02: Subagent dispatch and consolidation

- **Scope of the review.** The verification-only run of the session
  commander's ruling that `R7-COR-01` is `Fixed` under `D2f16-026`, applied
  in commit `4f595cb9`. It reads every claim in the sentences the two fix
  commits touched: the `REQ-ISS-018` failure clause and the extended v1.11
  Versions entry, plus the `TC-0041-02` controls sentence the clause must
  match. From Round 4 on, only blocking findings are raised; other points
  appear below as observations.
- **Pinned revision:**
  `4f595cb99974d6811f9e45aa8a63c7a5ca78949df0bc05bb9ff4d54a6ce4bf0d`.
  `git status --porcelain` printed nothing at dispatch. Commits since
  `b0b07712`: `195d00b7` and `765225b6` (review reports), `4e8c6b13` and
  `4f595cb9` (the two fixes), `6b668c1a` (progress); history was not
  rewritten between them.
- **Dispatch:** `1 dispatched, 1 completed`: one Pass 0 worker, run as a
  general-purpose agent under read-only instructions, given twelve claims:
  C1 the sync-drift and lint branch; C2 to C4 each quoted remediation
  against the `sync.ts` line it names; C5 what the messages name; C6 the
  retest path and that `npm run check` exits non-zero; C7 the
  `REQ-HRN-294` row's owner, remediation and rerun; C8 the cited rows exist,
  are live and say what the clause attributes to them; C9 every statement of
  the v1.11 entry; C10 the `TC-0041-02` controls sentence and its
  `TC-0005` controls; C11 version, Versions layout and cited `D*` rows;
  C12 `check:refs`. No retry was needed. Passes 1 to 4 were not run.
- **Consolidation:** the worker returned no blocking candidate. The
  orchestrator re-read `sync.ts:1578`, `:2195-2200` and `:2219` at the pin
  and confirmed C2 to C4. Nothing was merged or demoted.
- **Observations (not findings):**
  - The 276 and 289 checks run only in `npm run agents:sync -- --check`
    (`sync.ts:2534-2595`); plain `npm run agents:sync` prints neither
    message, while the 252 message prints in both modes. The clause's
    "the remediation `npm run agents:sync` prints" is true of the script as
    `npm run check` invokes it; writing `npm run agents:sync -- --check`
    there and in the v1.11 entry would be more exact.
  - For `REQ-HRN-289` the message names the harness and lists every counted
    file with its size, not one file.
  - The `REQ-HRN-289` remediation in the clause abridges `sync.ts:2198-2200`
    (it drops the keep-citations qualifier and the "raise an RFI" and
    budget-update tail) and adds nothing the code does not print.
  - The lint-failure repair (`npm run agents:sync` then `npm run check`)
    leaves out editing the source wording; this wording predates the delta.
  - `TC-0005-25` says only that a 2,001-character body "fails"; its test
    (`tools/agent-sync/test/sync.test.ts:1334`) also asserts the row ID,
    file and remediation.

## REV-0041-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; verification-only review).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; verification-only review).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; verification-only review).

### Pass 4: Operability, rollout, migration and verification

None (not run; verification-only review).

## REV-0041-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R7-COR-01` | `COR` | `Ruled` (Fixed as ruled under `D2f16-026`) | `4e8c6b13`, `4f595cb9`, row `REQ-ISS-018` and the v1.11 entry (`rfcs/0041-github-issue-governance.md:36-40`), verified on disk |

Audit: the ruling holds on disk. The clause now states, for a
`REQ-HRN-252`, `276` or `289` overflow, the owner (`author`), the repair
(the remediation the generator prints for that row, quoted from
`sync.ts:1578`, `:2219` and `:2198-2200`) and the retest
(`npm run agents:sync -- --check` followed by `npm run check`) itself, and
no longer claims the rows state them. It defers the `REQ-HRN-294` bound to
that row, which names the profile's owner, two remediation actions and the
rerun of `npm run agents:sync`. Sync drift and lint failure keep owner
`author` and the sync-then-check repair. Each branch meets `REQ-GOV-020`.
The v1.11 entry describes the clause as written, and the `TC-0041-02`
sentence still names `TC-0005-22`, `25`, `40` and `58`, each of which
asserts its trigger's output. `R7-COR-01` closes.

Claims checked at the pin:

| Claim | Result |
| --- | --- |
| C1 sync drift and lint branch | holds |
| C2 `REQ-HRN-252` remediation vs `sync.ts:1578` | holds: same text |
| C3 `REQ-HRN-276` remediation vs `sync.ts:2219` | holds: same text |
| C4 `REQ-HRN-289` remediation vs `sync.ts:2198-2200` | holds: faithful abridgement |
| C5 messages name file and row | holds (289 names the harness and every counted file) |
| C6 retest path and non-zero exit | holds: `package.json:18` runs `agents:sync -- --check`; errors reach exit 1 |
| C7 `REQ-HRN-294` owner, remediation, rerun | holds (`rfcs/0005-agent-harness.md:243`) |
| C8 cited rows live and as attributed | holds for 067, 252, 276, 289, 294 |
| C9 v1.11 entry | holds at `:36-40` |
| C10 `TC-0041-02` controls | holds (test plan `:47`; `TC-0005-22`, `25`, `40`, `58`) |
| C11 version, layout, `D*` rows | holds: `version: "1.11"` (`:7`), three inline entries, five `D*` rows present |
| C12 `check:refs` | 3 files scanned, 0 blocking, 0 warnings |

**Open totals (`REQ-GOV-023`).** `openTotal` falls from 1 to 0.

## REV-0041-05: Verification evidence

- **Commit and tree:** `git rev-parse HEAD` in the reviewed worktree gave
  `4f595cb9`; `git status --porcelain` printed nothing at dispatch. During
  the run other agents modified tracked files outside this delta
  (`agents/prompts/`, `agents/rules/rfcs.md`, `docs/plans/`,
  `docs/progress.md`); every claim was read from the pinned content, and
  the RFC-0041 files stayed unmodified.
- **Delta:** `git diff b0b07712 4f595cb9` over the RFC and
  `docs/engineering/rfcs/`, read whole by the orchestrator; `git log
  b0b07712..HEAD`.
- **Orchestrator checks on disk of worker claims:** reads of
  `tools/agent-sync/src/sync.ts:2190-2221` and `git show HEAD:` of the
  `REQ-HRN-252` message line (`:1578`).
- **Run by the worker:** `npm run --silent rfc -- 5 --req` on
  `REQ-HRN-067`, `252`, `276`, `289` and `294`; greps of `sync.ts`,
  `package.json`, the two test plans and `sync.test.ts`; `git grep` of
  `docs/decisions.md` at the pin; `npm run check:refs` on the three
  RFC-0041 files (exit 0).
- **Reviewer sources (`REQ-HRN-181`):** this run follows the worktree copies
  of the reviewer skill and template, which the brief assigned.
- **Not run, by the scope of the review:** Passes 1 to 4, `npm test`,
  `npm run check` and the generator in any mode (the worker traced the exit
  path in code).
- **Write scope:** the orchestrator wrote this report and no other tracked
  file; the worker wrote no file. The calling session owns `git add`,
  `commit` and `push` (`D8efc-002`).
