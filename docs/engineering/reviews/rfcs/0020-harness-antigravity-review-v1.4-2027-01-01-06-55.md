# RFC-0020 Review: Harness Antigravity (v1.4)

- Review of: [RFC-0020](../../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0020)

## REV-0020-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0020-harness-antigravity.md (v1.4, #475) at commit 8f3dff42
ROUND: 6
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R6-COR-01 rfcs/0020-harness-antigravity.md:230-233 and :328-329 say generated reviewers omit write/edit tools while citing REQ-HRN-188 and 189, which give them write_file and edit_file (REQ-HRN-187)
EVIDENCE: verification-only review of a citation-only cleanup under D1062-001 after the Round 5 ceiling (D2f16-026, D2f16-036); pinned commit 8f3dff42384c90805fce550da75c963ae2510b786cb3cda9078029f55d73c195; git diff origin/main..HEAD over rfcs/0020-harness-antigravity.md and docs/engineering/rfcs/0020-harness-antigravity-history.md; npm run rfc --req REQ-HRN-187, 188, 189, 271, 281, 283, REQ-AGT-003; git grep origin/main rfcs/0005-agent-harness.md for REQ-HRN-187 to 189, 271 and 281; .agents/agents/compliance-verifier.md:5; check:refs on both changed files (0 blocking); lint:md on both (0 issues); docs/engineering/reviews/RRR-TEMPLATE.md; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-45.md as format precedent; PASSES lists the one pass run
REPORT: docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-06-55.md
```

## REV-0020-02: Subagent dispatch and consolidation

- **Scope of the review.** The RFC-0020 diff of `#475` is briefed as the
  citation sweep of superseded requirement IDs plus one `Versions:` entry,
  the archive of the oldest inline entry and the frontmatter version bump.
  This run checks five things only: every changed line is one of those
  kinds and changes no obligation; each swapped ID is the right successor
  and that row exists; the archived entry is word for word; the `v1.4`
  entry is truthful and cites `D1062-001`; and `npm run check:refs` reports
  no blocking finding. Blocking findings only. It is recorded as
  `ROUND: 6`, as the other verification reports of `#475` are.
- **Pinned commit:**
  `8f3dff42384c90805fce550da75c963ae2510b786cb3cda9078029f55d73c195`, with
  parents `4edd7d95` (the `Versions:` entries) and `48faa0b9` (the citation
  moves).
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) received the diff, the five
  checks and the successor rows. The harness offers no `research` worker
  type, so it ran as a general-purpose worker under read-only
  instructions. Passes 1 to 4 own no item of this verification and were
  not run.
- **Consolidation:** the worker returned one correction, `R6-COR-01`. The
  orchestrator verified it on disk (see `REV-0020-05`) and kept it.
  Nothing was merged, demoted or dropped, and no prose nit was routed.
- **Classification of `R6-COR-01`.** The review brief treats stale prose
  around a swapped citation that predates this pull request as an
  observation. The words of the two sentences predate `#475`, but they were
  true on `origin/main`: there `REQ-HRN-271` and `281` described read-only
  reviewers, and `REQ-HRN-187` to `189` did not exist. The sentences became
  false in `#475`, which supersedes those rows with write-enabled
  successors and swaps the citations to them. The orchestrator reads the
  exclusion as covering prose already stale on `main`, so the item is a
  correction (a citation and factual error, class `COR`). If the session
  commander reads the exclusion as covering the words alone, the item may
  be `Ruled` under `REQ-GOV-023` with a follow-up issue for the prose.
- **Observations (not findings):**
  - `check:refs` warns on the session shorthand "Phase 8" at
    `rfcs/0020-harness-antigravity.md:51`, `:284`, `:407`, `:462` and
    `:534`. No changed line holds it, and it predates `#475`; it is a
    candidate for a later `D8326-024` cleanup issue.
  - `docs/engineering/rfcs/0020-harness-antigravity-history.md:7` runs to
    81 characters; `npm run lint:md` reports 0 issues on the file.
  - The `v1.4` entry names the session and `#475` rather than a mission,
    which the common version-entry provenance form allows.

## REV-0020-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R6-COR-01] Pass 0 | rfcs/0020-harness-antigravity.md:230-233, :328-329 | Authority: REQ-HRN-187, REQ-HRN-188, REQ-HRN-189, D1062-001
Finding: [late-catch] After the swap of REQ-HRN-271 to REQ-HRN-188 (line 232) and of REQ-HRN-271, 281 to REQ-HRN-188, 189 (line 323), RFC-0020 states that generated read-only reviewers (code-reviewer, compliance-verifier) omit write/edit tools through explicit tools lists, that hook-writer is the sole non-reviewer exception (lines 230-233), and that enforcement blocks because the tools lists omit write/edit tools for read-only reviewers (lines 328-329). The cited successors require the opposite.
Evidence: REQ-HRN-188 takes its tools list from REQ-AGT-003 of RFC-0044; REQ-HRN-187 puts write_file and edit_file in the tools allowlist of every .agents/agents/*.md; REQ-HRN-189 gives compliance-verifier the write permission of REQ-HRN-187. The generated .agents/agents/compliance-verifier.md:5 reads tools: [read_file, write_file, edit_file, grep_search, run_command, invoke_subagent, send_message, run_workflow]. On origin/main the superseded REQ-HRN-271 and 281 described read-only reviewers and REQ-HRN-187 to 189 did not exist, so the contradiction arises in #475. D1062-001 keeps IDs only for non-behavioral cleanups, and the v1.4 entry calls this change citation-only.
Resolution condition: rfcs/0020-harness-antigravity.md:230-233 and :328-329 describe the write-enabled tools allowlists of REQ-HRN-187, 188 and 189 (REQ-AGT-003 of RFC-0044) and the hook-writer clause matches them; the v1.4 entry names the design-text correction; no REQ-HAG-* row changes; check:refs reports 0 blocking on the file. Alternatively, a session commander ruling under REQ-GOV-023 settles the item as Ruled with a tracked follow-up issue.
```

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

The other four checks found no defect:

- **Changed lines:** the frontmatter `version` moves from `1.3` to `1.4`;
  one `v1.4` entry is added; the `v1.1` entry moves to the history
  supplement and the pointer reads "v1.0 to v1.1"; line 232 swaps
  `REQ-HRN-271` for `REQ-HRN-188`; line 323 swaps `REQ-HRN-271`, `281` for
  `REQ-HRN-188`, `189`. The history supplement's intro range and the
  archived entry are its only changes. There is no waiver and no rewrap,
  and no `REQ-HAG-*` row changes.
- **Successors:** `REQ-HRN-271` reads "Superseded by REQ-HRN-188 (v1.36)"
  and `REQ-HRN-281` reads "Superseded by REQ-HRN-189 (v1.36)". Both
  successor rows exist, and so does `REQ-HRN-283`.
- **Archive:** the archived `v1.1` entry equals the removed inline text
  word for word. The one difference is the link target, rebased from
  `../docs/engineering/rfcs/0020-harness-antigravity-reference.md` to
  `0020-harness-antigravity-reference.md`, which resolves from the
  supplement's directory.
- **`v1.4` entry:** it cites `D1062-001`, `#475` and `REQ-GOV-016`, and
  describes the two citation moves and the archive accurately; its
  "citation-only" label is the subject of `R6-COR-01`.

## REV-0020-04: Disposition Ledger

RFC-0020 entered `#475` with no open finding, and no earlier round of this
pull request raised one against it. No author ledger row exists for it, so
no row is audited in this run, and the ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open entering this run | None | No row audited | `8f3dff42`; RFC-0020 diff limited to the two files named in `REV-0020-02` |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 1 in this verification (`R6-COR-01`). Under the
review ceiling a verification run that does not pass goes to the session
commander for a ruling before any further review run.

## REV-0020-05: Verification evidence

- `git log -3` of the reviewed worktree: head `8f3dff42`, parents
  `4edd7d95` and `48faa0b9`.
- `git diff origin/main..HEAD` over `rfcs/0020-harness-antigravity.md` and
  the RFC-0020 supplements: changes only the RFC and
  `docs/engineering/rfcs/0020-harness-antigravity-history.md` (run by the
  orchestrator and the worker).
- `npm run --silent rfc -- --req` for `REQ-HRN-186` to `189`,
  `REQ-ISS-018`, `REQ-HRN-271`, `281` and `283` (orchestrator) and for
  `REQ-HRN-187`, `REQ-AGT-003` and `REQ-HRN-174` (worker): exit 0.
- `git grep` on `origin/main` over `rfcs/0005-agent-harness.md`: only
  `REQ-HRN-271` and `281`, with their read-only wording; no `REQ-HRN-187`
  to `189` row (orchestrator and worker).
- Orchestrator checks on disk of the worker's claims:
  `rfcs/0020-harness-antigravity.md:228-235` and `:320-331`, and
  `.agents/agents/compliance-verifier.md:1-8`.
- `npm run check:refs` on both changed files: exit 0, 0 blocking, 5
  warnings (the "Phase 8" observations).
- `npm run lint:md` on both changed files: exit 0, 0 issues.
- Worker transcript: one worker, zero compactions, zero file writes and
  zero git mutations; one `head` call was refused by a shell hook and
  rerun with the file-read tool.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0020, `npm run agents:sync` and `npm run governance:sync` in any
  mode, any test suite and `npm run check`.
- `REPORT:` names this report only; the calling session aligns the
  `REPORT:` lines of the round's reports under step 4 of the template
  workflow.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
