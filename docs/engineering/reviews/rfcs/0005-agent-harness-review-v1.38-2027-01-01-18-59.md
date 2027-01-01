# RFC-0005 Review: Agent harness (v1.38)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.38, pinned 1f9b3fe8, #475)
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
EVIDENCE: verification-only review under D2f16-026 and D2f16-041 of the RFC-0005 delta b0b07712..1f9b3fe8; pinned 1f9b3fe8e0461380501beb6383e1650003b440514dc2e7a438251303d10f0590; git diff b0b07712 1f9b3fe8 over rfcs/0005-agent-harness.md and docs/engineering/rfcs/0005-agent-harness-*; git show 1f9b3fe8 message; git diff f26c18f4 1f9b3fe8 for the REQ-ISS-016 citation moves; rfcs/0005-agent-harness.md:7, :24-57, :1615-1663; rfcs/0041-github-issue-governance.md:145, :147; docs/engineering/rfcs/0005-agent-harness-rollout.md:307-311; docs/plans/completed/528-soft-budgets.md; docs/engineering/rfc-index.json and docs/engineering/governance-index.json RFC-0005 entries; commit 8c5b9ea3 message; D1062-001, D2f16-002, D2f16-046 in git show 1f9b3fe8:docs/decisions.md; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.38-2027-01-01-18-59.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Scope of the review.** The previous Round 7 report
  (`0005-agent-harness-review-v1.38-2027-01-01-18-17.md`, pinned
  `b0b07712`) passed RFC-0005 v1.38. Commit `1f9b3fe8` then applied
  doc-review fixes that the session commander ruled non-normative. This
  review verifies every claim of `git diff b0b07712 1f9b3fe8` over the RFC
  and its supplements: two RFC hunks (the v1.38 Versions entry and the
  rollback-reach residual risk under Security and privacy) and one hunk of
  the rollout supplement (the `#528` plan path). No replay happened since
  `b0b07712`, and the other commits of the range touch no RFC-0005 file.
- **Pinned revision:**
  `1f9b3fe8e0461380501beb6383e1650003b440514dc2e7a438251303d10f0590`.
  The worktree HEAD equals the pin; at dispatch `git status --porcelain`
  listed only three untracked sibling reports (RFC-0018, RFC-0020,
  RFC-0044) of the same round.
- **Reviewer sources (`REQ-HRN-181`):** the worktree copies of the
  `rfc-reviewer` skill and `RRR-TEMPLATE.md` were used; this run edits
  neither.
- **Dispatch:** `1 dispatched, 1 completed`. One Pass 0 worker ran as a
  general-purpose agent (model opus) under read-only instructions with
  eight claims (C1 to C8). No retry was needed. Passes 1 to 4 were not
  run: the delta is a Versions-entry rewording and citation log, a
  trigger/action split of residual-risk prose, and a link path, all Pass 0
  subjects, and from Round 4 on reviewers raise only blocking findings.
- **Consolidation:** the worker returned `holds` for C1 to C4 and C6 to
  C8, and a partial `fails` for C5 on text the delta did not introduce
  (observation 1 below). It proposed no blocking finding. Nothing was
  merged; the C5 item was demoted to an observation because it sits in a
  non-normative supplement, predates the delta and changes no requirement.
- **Observations for the calling session (not findings):**
  1. `docs/engineering/rfcs/0005-agent-harness-rollout.md:307-311` still
     lists `#528` under "Still needed for v1.36:" and says the plan holds
     "the remaining citations of superseded `REQ-HRN-254`", while `#528` is
     closed and `docs/plans/completed/528-soft-budgets.md:197` reads "All
     cleared by the sweep of step 5". The plan at `b0b07712` already said
     the citations were cleared; `1f9b3fe8` changed only the path. A
     wording fix (or retiring the bullet) would make the sentence true.
  2. The residual-risk rewrite (`rfcs/0005-agent-harness.md:1659-1663`)
     makes "the rollback pull request's superseding requirement" the
     subject of "extends steps 1 and 2"; Round 7 read the pull request as
     that subject. The required action is the same.
  3. The v1.38 entry now logs in RFC-0005 the `REQ-ISS-016` to
     `REQ-ISS-018` citation moves that the previous report noted were
     logged only in RFC-0044 v1.4; that gap is closed.
  4. The reworded first sentence of the v1.38 entry drops "clauses" as the
     object of "narrow"; it stays accurate.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None. All claims of the delta hold at the pin (`REV-0005-05`); the one
inaccuracy found predates the delta and is recorded as an observation.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; verification-only review of a Pass 0 delta).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; verification-only review of a Pass 0 delta).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; verification-only review of a Pass 0 delta).

### Pass 4: Operability, rollout, migration and verification

None (not run; verification-only review of a Pass 0 delta).

## REV-0005-04: Disposition Ledger

No finding is open from an earlier round: the previous Round 7 report
closed RFC-0005 with zero objections, corrections and unresolved feedback,
after Round 6 closed under `D2f16-026`, so the ledger is `complete` with no
row to audit. This round raised no finding. `openTotal` stays at 0
(0 + 0 + 0).

The delta adds no requirement ID, changes no `REQ-*` row and adds or
amends no failure clause, so no negative control is owed for it
(`REQ-GOV-029`).

## REV-0005-05: Verification evidence

- Pin: `git rev-parse HEAD` in the reviewed worktree returned `1f9b3fe8`.
- Delta: `git diff b0b07712 1f9b3fe8 --stat` over the RFC and
  `docs/engineering/rfcs/` lists the RFC, the RFC-0005 rollout supplement
  and the RFC-0044 reference supplement (out of scope here);
  `git log --oneline b0b07712..1f9b3fe8` lists eight commits, of which
  only `1f9b3fe8` touches an RFC-0005 file.
- Claims checked by the worker:
  - C1 (holds): the two RFC hunks sit at `:24-38` and `:1653-1663`,
    outside the Requirements table (`:96-249`); `version: "1.38"` (`:7`);
    inline entries v1.38, v1.37, v1.36 and the older-versions pointer
    (`:56-57`); no other RFC-0005 supplement changed.
  - C2 (holds): the reworded supersession sentence parses; rows
    `REQ-HRN-179`, `183`, `271`, `281`, their successors `186` to `189`
    and the clause parentheses are unchanged apart from rewrapping;
    "Proposed RFC-0044" stays as written, as the `8c5b9ea3` message
    states for Versions entries.
  - C3 (holds): RFC-0041 `:145` marks `REQ-ISS-016` superseded by
    `REQ-ISS-018` (`:147`); `git diff f26c18f4 1f9b3fe8` moves the
    citation at eleven RFC-0005 lines (Summary, Layout, Context profiles,
    Skills, Antigravity subagents, review-record writes, Alternatives),
    none a `REQ-*` row; at the pin `REQ-ISS-016` appears only in the v1.38
    entry (`:35`); the swap is the superseded-reference cleanup
    `D1062-001` permits with a `Versions:` log.
  - C4 (holds): the residual risk keeps its conditions, owner, the
    commander decision amending `D2f16-002` and `D2f16-046`, the
    superseded `REQ-AGT-003` clauses and the extension of steps 1 and 2 to
    both directories; a rollback is one pull request (`:1615-1618`), so
    "any rollback under the steps above" neither widens nor narrows the
    trigger; the text is Security and privacy prose that no `REQ-*` row or
    supplement cites.
  - C5 (path holds; stale wording predates the delta): the completed plan
    exists at the pin and the old path does not; the plan holds the stated
    order; see observation 1.
  - C6 (holds): `D1062-001`, `D2f16-002` and `D2f16-046` are in
    `docs/decisions.md` at the pin with an empty `superseded_by` cell.
  - C7 (holds): the RFC-0005 `rfc-index.json` entry changes only `chars`
    (+113, equal to the file's growth); the `governance-index.json`
    changes are 330 `"line"` fields shifted by the one-line growth of the
    v1.38 entry; version, status and description are unchanged.
  - C8 (holds, observation): no changed line exceeds 80 characters.
- Orchestrator checks on disk of worker claims: the full delta read
  directly; `git grep` at the pin for `REQ-ISS-016` in the RFC (only
  `:35`); `git grep` at the pin of the rollout supplement and the
  completed plan for the C5 wording (`:307`, `:310`; plan `:197`).
- Clean item confirmed: C3(c), the single remaining `REQ-ISS-016` citation
  at `:35`, matches the worker's report.
- Worker transcript: one worker, zero compactions, read-only shell and
  file reads and its hand-back; zero file writes, edits, agent launches or
  git mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of the
  RFC, `gh` (the `#528` closure is taken from the `1f9b3fe8` message and
  the plan), `npm run agents:sync -- --check`, `npm test`,
  `npm run check` and `npm run audit:refs`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
- Write scope: the orchestrator wrote this report and no other tracked
  file.
- Calling session, step 4 of the template workflow: the report was
  written as `...-18-58.md` and its file modification time read 18:59 UTC,
  so the calling session renamed it to the 18-59 path and corrected
  `REPORT:` to match; no finding, verdict or count changed.
