# RFC-0041 Review: GitHub issue governance (v1.11)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0041-github-issue-governance.md (v1.11, #475) at commit 4e8c6b13, delta b0b07712 to 4e8c6b13 (fix of R7-COR-01)
ROUND: 7
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: incomplete
BLOCKING: R7-COR-01 REQ-ISS-018 budget branch defers owner and remediation to REQ-HRN-252 and REQ-HRN-289, which state none (252: no owner or remediation; 289: no owner), and drops the retest for the 252, 276 and 289 triggers (REQ-GOV-020)
EVIDENCE: verification-only rerun under D2f16-026 and D2f16-041; pinned 4e8c6b1367a385e420714d27838ca9587cf034dafb950b7fbf0df2a319b5bb6b; git diff b0b07712 4e8c6b13 over rfcs/0041-github-issue-governance.md and docs/engineering/rfcs/ (two hunks, RFC only); rfcs/0041-github-issue-governance.md:7, :29-42, :123-125, :146; docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23, :47; docs/engineering/rfcs/0005-agent-harness-test-plan.md:23, :47, :62, :80; rows REQ-HRN-252, 276, 289, 294 and REQ-GOV-020 at the pin; tools/agent-sync/src/sync.ts:1578, :2195-2200, :2219, :2541, :2574; tools/agent-sync/src/overflows.ts:37; package.json:18; D40ff-008; npm run check:refs on the three RFC-0041 files (0 blocking, 0 warning); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.11-2027-01-01-18-24.md
```

## REV-0041-02: Subagent dispatch and consolidation

- **Scope of the review.** The one rerun the Round 7 stop rule allows after
  the fix of `R7-COR-01` in commit `4e8c6b13`. It reads every claim in the
  sentences that commit touched: the `REQ-ISS-018` failure clause and the
  extended v1.11 Versions entry. From Round 4 on, only blocking findings are
  raised; other points appear below as observations.
- **Pinned revision:**
  `4e8c6b1367a385e420714d27838ca9587cf034dafb950b7fbf0df2a319b5bb6b`.
  `git status --porcelain` printed nothing at dispatch. Commits since the
  last report: `195d00b7` (Round 7 reports) and `4e8c6b13` (the fix); the
  history was not rewritten between them.
- **Dispatch:** `1 dispatched, 1 completed`: one Pass 0 worker, run as a
  general-purpose agent under read-only instructions, given six claims:
  C1 the clause scopes owner `author` and the sync-then-check repair to sync
  drift and lint failure; C2 each of `REQ-HRN-252`, `276`, `289` and `294`
  states the diagnostic, owner and remediation the clause defers to; C3 the
  `TC-0041-02` controls sentence matches; C4 every statement of the v1.11
  entry; C5 version, Versions layout and delta extent; C6 `check:refs`. No
  retry was needed. Passes 1 to 4 were not run.
- **Consolidation:** the worker returned one blocking candidate (C2 and C4).
  The orchestrator re-read the four `REQ-HRN` rows and `REQ-GOV-020` through
  `npm run --silent rfc` at the pin and confirmed it. It stays under its
  origin ID `R7-COR-01`: it is the same clause and the same defect family
  (owner, repair and retest of the budget triggers), so the `Fixed`
  disposition does not hold.
- **Observations (not findings):**
  - The sync-drift controls (`TC-0041-01`, test plan `:23` and `:47`)
    assert "naming that file and directing `npm run agents:sync`", and the
    drift messages (`tools/agent-sync/src/sync.ts:2541`, `:2574`) print no
    owner and no `npm run check` step. This predates the delta.
  - Versions entry line `:39` ("repair; updates Design, "Five-harness")
    wraps short; a `doc-reviewer` nit.

## REV-0041-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R7-COR-01] Pass 0 | rfcs/0041-github-issue-governance.md:146 (REQ-ISS-018 failure clause), echoed at :36-39 (v1.11 entry) | Authority: REQ-GOV-020, D40ff-008
Finding: [ears] The rewritten budget branch says npm run check "shall exit non-zero with the diagnostic, owner and remediation that the governing row states" for a REQ-HRN-252, REQ-HRN-276 or REQ-HRN-289 overflow or a REQ-HRN-294 total above its context-window bound. Only REQ-HRN-294 states all of these. REQ-HRN-252 states neither an owner nor a remediation, REQ-HRN-289 states no owner, and none of REQ-HRN-252, 276 and 289 states a retest. The clause is false where a row is silent, and the 252, 276 and 289 branches now lack the owner and/or retest REQ-GOV-020 requires; the clause the fix replaced stated them itself. The v1.11 entry repeats the false premise ("each budget trigger fails with the diagnostic, owner and remediation of its governing row").
Evidence: REQ-HRN-252 (rfcs/0005-agent-harness.md:201): "If a profile's body is longer than 2,000 characters, then npm run agents:sync shall fail and name the profile." REQ-HRN-289 (:238) states the three remediation actions and no owner. REQ-HRN-276 (:225) directs "the author" to move detail and states no retest. REQ-HRN-294 (:243) names "the profile's owner" and the rerun of npm run agents:sync. REQ-GOV-020 (rfcs/0000-rfc-process.md:162): every failure condition "shall state or link the responsible owner, required repair or escalation action and retest". RFC-0041 :123-125 repeats that pairing. The code prints a remediation for 252 (tools/agent-sync/src/sync.ts:1578) that the row does not state, and no owner for 252, 276 or 289 (sync.ts:1578, :2195-2200, :2219).
Resolution condition: for every budget trigger whose governing row is silent on owner, remediation or retest, the REQ-ISS-018 clause states them itself without claiming the row does, for example: keep the row citation for the diagnostic and the remediation npm run agents:sync prints, and add that the author of the change applies it and reruns npm run agents:sync -- --check and npm run check (D40ff-008), with the REQ-HRN-294 over-bound case keeping its row's owner and rerun. The v1.11 entry at :36-39 then describes the clause as written, and the TC-0041-02 sentence at test plan :47 still names controls that assert each trigger's output.
```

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
| `R7-COR-01` | `COR` | `Fixed` (claimed) | `4e8c6b13`, `rfcs/0041-github-issue-governance.md` row `REQ-ISS-018` (`:146`) and the v1.11 entry (`:36-39`) |

Audit: the `Fixed` claim is contradicted on disk. The clause now keeps owner
`author` and the sync-then-check repair for sync drift and lint failure only,
which meets the first part of the resolution condition. The second part
assumed each governing row states an owner and remediation; `REQ-HRN-252` and
`REQ-HRN-289` do not, and the budget branch no longer states a retest for the
252, 276 and 289 triggers. The ledger row is rejected, so the ledger is
`incomplete` and `R7-COR-01` stays open under its origin ID.

Claims checked at the pin:

| Claim | Result |
| --- | --- |
| C1 clause scoping | holds (`:146`) |
| C2 governing rows | fails for `REQ-HRN-252` (owner, remediation), `REQ-HRN-289` (owner), and the retest of 252, 276, 289; holds for `REQ-HRN-294` |
| C3 `TC-0041-02` controls | holds: `TC-0005-25`, `TC-0005-40`, `TC-0005-58` each assert their row's own output (test plan `:47`) |
| C4 v1.11 entry | fails at `:36-39` as C2; every other statement holds |
| C5 version and layout | holds: `version: "1.11"` (`:7`) equals the top entry; three inline entries; only the RFC changed |
| C6 `check:refs` | 3 files scanned, 0 blocking, 0 warnings |

**Open totals (`REQ-GOV-023`).** `openTotal` stays at 1 (0 + 1 + 0). This is
the one rerun the stop rule allows after one fix; this failing verification
goes to the session commander for a ruling before any further review run.

## REV-0041-05: Verification evidence

- **Commit and tree:** `git rev-parse HEAD` in the reviewed worktree gave
  `4e8c6b13`; `git status --porcelain` printed nothing at dispatch.
- **Delta:** `git diff b0b07712 4e8c6b13` over the RFC and
  `docs/engineering/rfcs/`, read whole by the orchestrator; `git log
  b0b07712..HEAD`.
- **Orchestrator checks on disk of worker claims:**
  `npm run --silent rfc -- 5 --req` on `REQ-HRN-252`, `276` and `289`, and
  `npm run --silent rfc -- 0 --req REQ-GOV-020`.
- **Run by the worker:** `npm run --silent rfc` on the four `REQ-HRN` rows
  and `REQ-GOV-020`; `git grep` over `tools/agent-sync/src/`; reads of the
  `TC-0005` and `TC-0041` rows; `npm run check:refs` on the three RFC-0041
  files (exit 0).
- **Reviewer sources (`REQ-HRN-181`):** this run follows the worktree copies
  of the reviewer skill and template, which the brief assigned.
- **Not run, by the scope of the review:** Passes 1 to 4, `npm test`,
  `npm run check` and the generator in any mode.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file; the worker wrote no file. The calling session owns `git add`,
  `commit` and `push` (`D8efc-002`).
- **Template step 4 repair by the calling session:** the report was
  renamed from minute `18-23` to `18-24`, the UTC minute of its last
  write, and its `REPORT:` line now names that path. No finding, verdict
  or count changed.
