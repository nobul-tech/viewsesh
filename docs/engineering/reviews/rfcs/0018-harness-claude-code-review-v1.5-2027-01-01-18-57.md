# RFC-0018 Review: Claude Code harness engineering (v1.5)

- Review of: [RFC-0018](../../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0018)

## REV-0018-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0018-harness-claude-code.md (v1.5, #475) at commit 1f9b3fe8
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
EVIDENCE: verification-only review (D2f16-026, D2f16-041 precedent) of the RFC-0018 delta b0b07712..1f9b3fe8 since the last committed reviewer report docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.5-2027-01-01-18-14.md (pinned b0b07712); pinned commit 1f9b3fe8 (no replay since b0b07712); git diff b0b07712 1f9b3fe8 over rfcs/0018-harness-claude-code.md and docs/engineering/rfcs/; git show 1f9b3fe8 --stat; git diff f26c18f4 1f9b3fe8 over the RFC and its history supplement; git diff b0b07712 1f9b3fe8 over docs/engineering/rfc-index.json and docs/engineering/governance-index.json; rfcs/0018-harness-claude-code.md:3, :5, :24-44, :110-116, :351-368; docs/engineering/rfcs/0018-harness-claude-code-history.md; npm run rfc -- --req REQ-HRN-187, REQ-HRN-189, REQ-HRN-281, REQ-AGT-005, REQ-GOV-016; D1062-001 in git show 1f9b3fe8:docs/decisions.md; .claude/agents/*.md model and disallowedTools keys at 1f9b3fe8; docs/engineering/reviews/RRR-TEMPLATE.md; PASSES lists the one pass run (Passes 1 to 4 own no item of this delta); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.5-2027-01-01-18-57.md
```

## REV-0018-02: Subagent dispatch and consolidation

- **Scope of the review.** Round 7 passed RFC-0018 at `b0b07712`. Commit
  `1f9b3fe8` then applied doc-review fixes that the session commander ruled
  non-normative. For RFC-0018 the whole delta is the v1.5 `Versions:`
  entry, which now names the Delivery, Enforcement and Verified bullets of
  `subagents` and RFC-0044 `REQ-AGT-005` in place of "one sentence brought
  in line with `REQ-HRN-187`". No `docs/engineering/rfcs/0018-*` supplement
  changed. This run checks every claim of the reworded entry against the
  diff and the files on disk, raises blocking findings only and is
  recorded as `ROUND: 7`.
- **Pinned commit:** `1f9b3fe8` (`git rev-parse HEAD`). `git status
  --porcelain` printed nothing at dispatch.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) ran as a general-purpose worker
  on Opus under read-only instructions, because the harness offers no
  `research` worker type. Passes 1 to 4 own no item of this delta and were
  not run. The orchestrator re-checked the v1.5 entry text, the
  `REQ-HCC-*` row count and the `subagents` citations on disk.
- **Consolidation:** the worker and the orchestrator each found no
  objection and no correction. Nothing was merged, demoted or dropped.
- **Observations (not findings; for the caller and the issue queue):**
  - The observation of the `b0b07712` report, that "one sentence brought in
    line with `REQ-HRN-187`" understated a change spanning three bullets,
    is resolved: the entry now names all three bullets.
  - The v1.5 entry has no colon after its parenthetical
    ("`#475`) moves"), while v1.4 writes "`#528`):". Cosmetic; a
    `doc-reviewer` matter for the next amendment.
  - Carried from earlier text, not this delta: the Delivery bullet cites
    `REQ-HRN-189`, which names only `compliance-verifier`, beside the
    statement that each reviewer carries its saved prompt and profile body;
    `REQ-HRN-283` covers `code-reviewer` and `doc-reviewer`, and the
    superseded `REQ-HRN-281` had the same scope, so nothing regressed.

## REV-0018-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each claim of the delta, checked on disk at `1f9b3fe8`:

- **C1 Scope:** `git diff b0b07712 1f9b3fe8` over the RFC changes only the
  v1.5 entry (`:24-29`, three lines out, four in) and no `| REQ-` row; no
  `docs/engineering/rfcs/0018-*` file changed. Frontmatter `status:
  Proposed` (`:3`) and `version: "1.5"` (`:5`) are unchanged and match the
  top entry. In `docs/engineering/rfc-index.json` the RFC-0018 entry
  changes only its character count; in
  `docs/engineering/governance-index.json` the RFC-0018 hunks only shift
  the seven `REQ-HCC-*` line numbers by one.
- **C2 Citation move:** the `subagents` Delivery bullet cites
  `REQ-HRN-189` and no live `REQ-HRN-281` citation remains (the only
  mention is the entry at `:24`); RFC-0005 marks `REQ-HRN-281`
  "Superseded by REQ-HRN-189"; `D1062-001` is present in
  `docs/decisions.md` at `1f9b3fe8` with an empty `superseded_by`.
- **C3 Three bullets:** `#### subagents` (`:351`) holds Delivery
  (`:353-360`), Enforcement (`:361-363`) and Verified (`:364-367`), and
  `git diff f26c18f4 1f9b3fe8` shows all three changed in v1.5. Delivery
  now gives each type the `model` of `REQ-AGT-005` and no
  `disallowedTools` key, Enforcement bounds reviewer writes by
  `REQ-HRN-187`, and Verified scopes 2.1.339 to the earlier `model:
  inherit` definitions with the write-enabled ones pending `#544`. The
  `REQ-HRN-187` and `REQ-AGT-005` rows support each statement, and
  `.claude/agents/` files carry `model: opus` with no `disallowedTools`
  key. Apart from these bullets, the v1.5 change touches only the
  version, the archive of v1.2 and its pointers, so the entry is
  complete.
- **C4 Archive:** the v1.2 entry sits in
  `docs/engineering/rfcs/0018-harness-claude-code-history.md` as removed
  from the RFC; three entries stay inline (`:24`, `:31`, `:37`) with one
  pointer "Older versions (v1.0 to v1.2)" (`:43-44`), as `REQ-GOV-016`
  requires.
- **C5 Rows:** exactly seven `REQ-HCC-*` rows (`:110-116`); neither
  `b0b07712..1f9b3fe8` nor `f26c18f4..1f9b3fe8` changes one.
- **C6 Non-normative:** the delta is `Versions:` prose only and describes
  Design prose that restates existing rows; nothing reads as a normative
  change, so no `R7-COR` finding applies.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0018-04: Disposition Ledger

RFC-0018 entered this verification with no open review finding: the
Round 7 run at `b0b07712` passed with zero findings, and earlier findings
closed under `D2f16-026`. This run raised none, so the ledger is
`complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open | None | No row audited | `1f9b3fe8`; reworded v1.5 entry of RFC-0018; zero findings in this verification |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 0 in this verification. No finding was raised.

## REV-0018-05: Verification evidence

- `git rev-parse HEAD` of the reviewed worktree: `1f9b3fe8`.
- `git diff b0b07712 1f9b3fe8` over the RFC and `docs/engineering/rfcs/`,
  and `git show 1f9b3fe8 --stat`: read by the orchestrator and the worker.
- `git diff f26c18f4 1f9b3fe8` (merge-base with `origin/main`) over the
  RFC, its history supplement and its test plan: read by the worker.
- `git diff b0b07712 1f9b3fe8` over `docs/engineering/rfc-index.json` and
  `docs/engineering/governance-index.json`: RFC-0018 entries read.
- `npm run --silent rfc -- --req` over `REQ-HRN-187`, `REQ-HRN-189`,
  `REQ-HRN-281`, `REQ-AGT-005` and `REQ-GOV-016`: rows present and read.
- `git show 1f9b3fe8:docs/decisions.md`: `D1062-001` present, not
  superseded.
- `.claude/agents/` at `1f9b3fe8`: `model` and `disallowedTools` keys
  inspected.
- Orchestrator spot-checks: RFC lines 20-45 read; `grep -c` of
  `REQ-HCC-` rows returns 7; `REQ-HRN-281` appears only at `:24`.
- Worker: one worker, zero compactions, zero file writes and zero git
  mutations.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0018, `npm run check:refs`, `npm run audit:refs`, any test suite and
  `npm run check` (the tree is shared with three sibling reviewers).
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
- Calling session, step 4 of the template workflow: the report was
  written as `...-18-56.md` and its file modification time read 18:57 UTC,
  so the calling session renamed it to the 18-57 path and corrected
  `REPORT:` to match; no finding, verdict or count changed.
