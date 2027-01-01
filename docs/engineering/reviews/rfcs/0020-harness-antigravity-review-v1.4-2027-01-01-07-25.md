# RFC-0020 Review: Harness Antigravity (v1.4)

- Review of: [RFC-0020](../../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0020)

## REV-0020-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0020-harness-antigravity.md (v1.4, #475) at commit 01197bae
ROUND: 6
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R6-COR-02 rfcs/0020-harness-antigravity.md:331 keeps "Verified: CLI agy 1.5.28 (40ff-1, probe 3b)" beside the write-enabled tools lists, but probe 3b ran a read-only tools list; the write-enabled definitions rest on the REQ-AGT-004 launch (#544)
EVIDENCE: verification-only review under D2f16-026 of the session commander's doc-review ruling after the Round 5 ceiling (D2f16-036, D1062-001); pinned commit 01197bae, parent f436586c, grandparent d6487bdf; git diff d6487bdf 01197bae and git diff origin/main..01197bae over rfcs/0020-harness-antigravity.md and docs/engineering/rfcs/0020-harness-antigravity-history.md; npm run rfc --req REQ-HRN-174, 187, 188, 283, REQ-AGT-003, REQ-AGT-004; tools lines of .agents/agents/doc-reviewer.md, code-reviewer.md, compliance-verifier.md and hook-writer.md; docs/decisions.md D2f16-046; docs/research/40ff-1-agy-mech-mechanisms.md:284-297; the RFC-0018 part of 01197bae as the applied form of the ruling; check:refs on the RFC (0 blocking); docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-06-55.md and -07-02.md as prior runs; PASSES lists the one pass run
REPORT: docs/engineering/reviews/rfcs/0020-harness-antigravity-review-v1.4-2027-01-01-07-25.md
```

## REV-0020-02: Subagent dispatch and consolidation

- **Scope of the review.** After the passing verification
  (`0020-harness-antigravity-review-v1.4-2027-01-01-07-02.md`), the doc
  review of `#475` raised findings that the session commander ruled:
  (a) the history range; (c) state what was verified on which build, so
  the "Verified" claim covers only what the probes showed, and say the
  write-enabled definitions are proven by the `REQ-AGT-004` launch
  (`#544`); (d) add `doc-reviewer` to the list and word the base set so
  it is not read as only `write_file` and `edit_file`. For RFC-0020 commit
  `01197bae` applies (a) and (d); (c) was applied to RFC-0018. This run
  checks those two edits against `REQ-HRN-174`, `187`, `188`, `283`,
  `REQ-AGT-003`, `D2f16-046` and the generated `tools` lines, and confirms
  that the whole RFC-0020 diff of `#475` still holds the earlier results.
  Blocking findings only. It is recorded as `ROUND: 6`, as the other
  verification reports of `#475` are.
- **Pinned commit:** `01197bae`, parent `f436586c` (doc-review fixes to
  agent sources and plans, no RFC-0020 change), grandparent `d6487bdf`
  (the head the prior verification reviewed). No history rewrite.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and citations) on Opus received the diff, the
  ruling and five questions. The harness offers no `research` worker
  type, so it ran as a general-purpose worker under read-only
  instructions. Passes 1 to 4 own no item of this verification and were
  not run.
- **Consolidation:** the worker confirmed (a) and (d) and returned one
  blocking candidate in the `subagents` Enforcement bullet, outside the
  two edits. The orchestrator verified it on disk (see `REV-0020-05`)
  and kept it as `R6-COR-02`, a `[late-catch]`: the sentence was set in
  `d6487bdf` inside `#475`, and the prior verification did not test its
  "Verified" clause. Nothing was merged or dropped; three worker
  observations are recorded below and no prose nit was routed.
- **Observations (not findings):**
  - The `v1.4` entry (`rfcs/0020-harness-antigravity.md:25-30`) stays
    truthful at the level it describes ("one sentence brought in line with
    `REQ-HRN-187` in each of those two places"); it does not name the
    `doc-reviewer` addition or the `REQ-AGT-003` base-set citation. A
    fuller entry would name them.
  - `.agents/agents/` also holds `rfc-reviewer.md`, `rfc-writer.md` and
    `issue-writer.md` with the same base set; neither the
    "Tool restrictions and nesting" bullet nor the `subagents` Delivery
    bullet (`:323-328`) lists them. That list predates `#475`; it is a
    candidate for an issue.
  - `check:refs` still warns on the session shorthand "Phase 8" at lines
    52, 285, 409, 464 and 536, as the prior runs recorded; no changed line
    holds it.

## REV-0020-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R6-COR-02] Pass 0 | rfcs/0020-harness-antigravity.md:329-332 | Authority: P8, REQ-HRN-187, REQ-AGT-004, D2f16-046, D40ff-008
Finding: [late-catch] The subagents Enforcement bullet now says the explicit tools lists grant write_file and edit_file, and it keeps "Verified: CLI agy 1.5.28 (40ff-1, probe 3b)". The paragraph reads as if probe 3b verified the write-enabled definitions.
Evidence: docs/research/40ff-1-agy-mech-mechanisms.md:293-297 records probe 3b with tools: [read_file, send_message], which removed write_file, edit_file and run_command: a read-only definition on agy 1.5.28. D2f16-046 (docs/decisions.md:528) rests the eight-tool base set on an agy 1.6.6 launch probe, and REQ-AGT-004 of RFC-0044 requires a launch that writes and edits a file, proven on #544. The session commander's ruling item (c) corrected the same claim pattern in RFC-0018 (rfcs/0018-harness-claude-code.md, Verified bullet of the subagents section, commit 01197bae).
Resolution condition: rfcs/0020-harness-antigravity.md:331 states that probe 3b on agy 1.5.28 verified loading and tools-list scoping of the earlier read-only definitions, and that the write-enabled definitions and hook-writer remain pending native launch qualification under REQ-AGT-004 and REQ-HRN-174 (launch records on #544); no REQ-HAG-* row changes; check:refs reports 0 blocking. Alternatively, a session commander ruling under REQ-GOV-023 settles the item as Ruled.
```

The two ruled edits hold:

- **Edit scope.** `git diff d6487bdf 01197bae` over the RFC has two hunks:
  the "Tool restrictions and nesting" bullet (`:231-236`) and the
  `## Supplements` history line (`:534`). No other line changes; the
  frontmatter stays at `1.4`.
- **(a) History range.** The supplement holds exactly the `v1.1` and
  `v1.0` entries (history lines 12 and 32); `:534` and the inline pointer
  at `:44` both read "`v1.0` to `v1.1`". Three entries stay inline
  (`REQ-GOV-016`).
- **(d) Reviewer list and base set.** The bullet names `doc-reviewer`,
  `code-reviewer`, `compliance-verifier` and `hook-writer` listing "the
  eight-tool base set of `REQ-AGT-003` … which includes `write_file` and
  `edit_file`", so the two tools read as members of the set, not the whole
  list. Line 5 of the four generated `.agents/agents/` files reads
  `[read_file, write_file, edit_file, grep_search, run_command,
  invoke_subagent, send_message, run_workflow]`: eight tools, no extras.
  `D2f16-046` names that base set spelled with the names the installed
  build accepts; `REQ-AGT-003` gives the `tools` key that base set;
  `REQ-HRN-187` puts `write_file` and `edit_file` in every
  `.agents/agents/*.md` allowlist; `REQ-HRN-188` generates the three
  reviewers with that list; `REQ-HRN-174` generates `hook-writer`;
  `REQ-HRN-283` covers the reviewer profile bodies. RFC-0044 is Proposed,
  as the bullet says.
- **Whole `#475` diff.** The citation swaps (`REQ-HRN-271` to `188`,
  `281` to `189`), the `v1.1` archive and the `advises` label hold as the
  earlier runs found; `R6-COR-02` is the one new defect.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0020-04: Disposition Ledger

The first verification of this round raised `R6-COR-01`; the session
commander ruled its fix under `D2f16-026`, the author applied it in
`d6487bdf`, and the second verification verified it. It still holds at
`01197bae`: lines 231-236 and 329-331 describe write-enabled lists, and
the (d) edit strengthens the first of them. The ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R6-COR-01` | `COR` | `Fixed` (as ruled under `D2f16-026`) | `d6487bdf`, `01197bae`, `rfcs/0020-harness-antigravity.md:231-236`, `:329-331` |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK` is 1 in the first verification, 0 in the second and
1 in this one (`R6-COR-02`). Under the review ceiling a verification run
that does not pass goes to the session commander for a ruling before any
further review run.

## REV-0020-05: Verification evidence

- `git log --oneline -5` of the reviewed worktree: head `01197bae`, then
  `f436586c` and `d6487bdf`.
- `git diff d6487bdf 01197bae -- rfcs/0020-harness-antigravity.md`: two
  hunks (orchestrator and worker).
- `git diff --stat origin/main..01197bae` over the RFC and its
  supplements: only the RFC and
  `docs/engineering/rfcs/0020-harness-antigravity-history.md` change; the
  full RFC diff was read by the orchestrator and the worker.
- `npm run --silent rfc -- --req` for `REQ-HRN-174`, `187`, `188`, `283`,
  `REQ-AGT-003` (orchestrator and worker) and `REQ-AGT-004`
  (orchestrator): all rows returned.
- `grep` of `^tools:` in `.agents/agents/doc-reviewer.md`,
  `code-reviewer.md`, `compliance-verifier.md` and `hook-writer.md`:
  identical eight-tool lists (orchestrator and worker).
- `grep` of `docs/decisions.md` for `D2f16-046`: row at line 528.
- Orchestrator checks on disk of the worker's candidate:
  `docs/research/40ff-1-agy-mech-mechanisms.md:280-301`,
  `rfcs/0020-harness-antigravity.md:320-333`, and
  `git diff d6487bdf 01197bae -- rfcs/0018-harness-claude-code.md` for the
  applied form of item (c).
- `grep` of the version entries of the history supplement: `v1.1` at
  line 12, `v1.0` at line 32.
- `npm run check:refs -- rfcs/0020-harness-antigravity.md`: exit 0, 0
  blocking, 5 warnings (the "Phase 8" observations).
- Worker transcript: one worker, zero compactions, zero file writes and
  zero git mutations; `git status --short` identical before and after.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0020, `npm run agents:sync` and `npm run governance:sync` in any
  mode, any test suite and `npm run check`.
- `REPORT:` names this report only; the calling session aligns the
  `REPORT:` lines of the round's reports under step 4 of the template
  workflow.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
