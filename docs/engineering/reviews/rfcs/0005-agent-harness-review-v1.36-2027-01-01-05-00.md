# RFC-0005 Review: Agent harness (v1.36)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0005-agent-harness.md (v1.36, #475) at commit 8c825237
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 2
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 REQ-HRN-188 and REQ-HRN-189 state planned generator behavior without a target version; R5-COR-02 the rollback-reach residual risk names D2f16-046 alone as the decision to amend although the two directories it covers rest on D2f16-002
EVIDENCE: commit 8c825237 (amendment base 127291dd; main judged at e7df09c3); rfcs/0005-agent-harness.md; docs/engineering/rfcs/0005-agent-harness-test-plan.md; docs/engineering/rfcs/0005-agent-harness-reference.md; docs/engineering/rfcs/0005-agent-harness-rollout.md; the diff 127291dd to 8c825237 over those files, docs/features.json and rfcs/README.md; rfcs/0044-agent-types.md rows REQ-AGT-001 to REQ-AGT-010; docs/engineering/rfcs/0044-agent-types-reference.md (REF-0044-02, REF-0044-03); docs/engineering/rfcs/0044-agent-types-test-plan.md (TC-0044-01); rfcs/0000-rfc-process.md (Amendments, Synchronized rounds, Requirements, REQ-GOV-020, REQ-GOV-021, REQ-GOV-023, REQ-GOV-029); tools/agent-sync/src/sync.ts; tools/agent-sync/src/codex.ts; tools/agent-sync/test/sync.test.ts; agents/prompts; docs/engineering/context-profiles.md; docs/decisions.md rows D2f16-002, D2f16-036, D2f16-046, D2f16-047, D8efc-002, D40ff-008, D1062-001, D2432-008; byte-identity check of the four superseded rows and of the table moved to REF-0005-09 (all pass); git status --porcelain before dispatch and after hand-back
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-00.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-00.md, docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-00.md
```

The verdict is `needs-author` because two corrections are open at the shared
Round 5, the ceiling of `REQ-GOV-023` as
[Synchronized rounds](../../../../rfcs/0000-rfc-process.md#synchronized-rounds)
counts it. Both corrections have an exact replacement text below, 42
characters in all. The session commander rules them (`D2f16-026`), and one
verification-only review checks the result.

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:** `8c825237`, the amendment of Accepted RFC-0005 to v1.36
  on top of `127291dd`. `main` is judged at `e7df09c3`.
- **Scope of this round (`D2f16-036`):** a narrow amendment review at the
  shared fifth round, which raises blocking findings only. It covers rows
  `REQ-HRN-179`, `183`, `271` and `281` now reading `Superseded by`
  `REQ-HRN-186`, `187`, `188` and `189`; the four successor rows; the
  citation moves in `REQ-HRN-283` and Design; the new "Layout" row; the
  "Antigravity subagents" pointer and the table moved to `REF-0005-09`;
  "Review-record writes" and "OpenCode interim"; the rollback-reach residual
  risk in "Security and privacy"; the v1.36 `Versions:` entry; test plan
  cases `TC-0005-04`, `27`, `33`, `41`, `51` and `55`; and three lines of
  the rollout supplement. Text the amendment left alone is in scope only
  where the amendment makes it wrong.
- **Dispatch:** five isolated read-only pass workers, one per pass, as
  `general-purpose` agents under read-only instructions, because Claude Code
  offers no `research` type. Pass 0 ran first; its one finding was local, so
  Passes 1 to 4 ran in one parallel batch. Five dispatched, five completed,
  no retry. No worker saw another pass's output, and no worker wrote a file
  or launched an agent.
- **Raw blocking candidates:** three. Pass 0: no target version on
  `REQ-HRN-188` and `189`. Pass 3: the decision named in the rollback-reach
  trigger. Pass 4: no negative control in `TC-0005-51` for a deleted
  generated definition or a failed native launch. Passes 1 and 2 reported
  none.
- **Cross-pass conflict resolved:** Pass 0 judged `REQ-GOV-029` met for
  `REQ-HRN-186` and Pass 4 judged it unmet. The rule pairs "each distinct
  failure clause" with at least one control. `REQ-HRN-186` holds one failure
  clause, one "if" with one "then", whose condition lists several inputs,
  and `TC-0005-51` gives it three controls, each with input and outcome. The
  two inputs Pass 4 names have controls in active cases: control (7) of
  `TC-0005-55` covers a failed native launch for every role, and the
  missing-definition clause of `REQ-AGT-001` with `TC-0044-01` covers a
  deleted generated definition, which the generator already reports. The
  Pass 4 candidate is therefore a coverage preference, not a breach of the
  rule, and is passed to the calling session as an observation.
- **Duplicates merged:** none among the two findings kept. Four passes
  reported the same observation about the write boundaries of roster types
  the row does not list; it is one observation.
- **Non-blocking observations:** the passes counted 40 (Pass 0: 7, Pass 1:
  7, Pass 2: 11, Pass 3: 7, Pass 4: 8), and the demoted candidate makes 41.
  `D2f16-036` bars raising them from the fourth round on, so none is a
  finding and none has an ID. They go to the calling session for the queue
  issue `#546`.
- **Prose nits routed to `doc-reviewer`:** one, the out-of-order requirement
  list in the `TC-0005-33` row.
- **Ruled before dispatch and not raised:** the `audit:refs` failures on
  consumers of the five superseded IDs outside the amended files, which move
  in the generator change of the same pull request (`REF-0044-03`, "Order");
  the "Proposed RFC-0044" label and the missing `requires` edge, which one
  commit at acceptance settles; and the prompt literal `REQ-HRN-187` and the
  test names of `TC-0005-55` running ahead of the code.

## REV-0005-03: Consolidated findings

### Pass 0

```text
[R5-COR-01] Pass 0 | rfcs/0005-agent-harness.md:211 (REQ-HRN-188) and :212 (REQ-HRN-189) | Authority: RFC-0000 "Requirements" ("Give planned changes a target version"), P12
Finding: the two new rows carry no target version. Both state generator behavior that does not exist yet: feature F-HRN-188 maps them, is failing and lists no test. The RFC's frontmatter targets v0.0 and v0.1, so the rows alone do not say which release owes them. Sibling successors REQ-HRN-186 and REQ-HRN-187 each carry "Target v0.0.".
Evidence: at e7df09c3, rfcs/0000-rfc-process.md:103 reads "Give planned changes a target version." Row 188 ends "where one exists (D40ff-001, D40ff-010). [example]" and row 189 ends "(`REQ-HRN-188`) (D40ff-010). [example]". Superseded rows 271 and 281 had no target either, but they described behavior that existed; the successors describe a planned change, and the rule binds a new row.
Resolution condition: rows REQ-HRN-188 and REQ-HRN-189 each contain "Target v0.0.", the target of the REQ-AGT rows they cite and of #475.
Suggested minimal fix: insert " Target v0.0." before " [example]" in each row, the position REQ-HRN-187 uses: row 188 ends "(D40ff-001, D40ff-010). Target v0.0. [example]" and row 189 ends "(D40ff-010). Target v0.0. [example]". Plus 13 characters each, 26 in all. No code or test reads the string.
```

### Pass 1

None

### Pass 2

None

### Pass 3

```text
[R5-COR-02] Pass 3 | rfcs/0005-agent-harness.md:1650-1653 ("Security and privacy", "Residual risk (rollback reach; owner: session commander)", the Trigger sentence) | Authority: P19, D2f16-002, D2f16-046, REQ-AGT-003
Finding: the trigger names the wrong decision for two of the three clauses it covers. It says the rollback's superseding requirement "also supersedes those clauses of `REQ-AGT-003`", which are the key clauses for .grok/agents/ and .opencode/agents/ and the Antigravity tools clause, "after a commander decision amending `D2f16-046`". D2f16-046 is the Antigravity base set only. The rule that forbids read-only keys in the other two directories is D2f16-002. An operator who follows the text obtains one amended decision, adds read-only keys under the two directories, and the rollback pull request then contradicts a decision that is still active.
Evidence: docs/decisions.md at 8c825237, row D2f16-002: "Grant every generated agent definition, in every supported harness, its harness's full tool set: no tool denials, read-only flags or restrictive tool allowlists". Row D2f16-046: "On Antigravity, every generated agent definition carries a `tools` list that holds a base set of eight tools". REQ-AGT-003 cites both. REF-0044-03 ties D2f16-046 to "the Antigravity clause of `REQ-AGT-003`" only; the amendment's paragraph widened the reach to both directories and kept the one decision. A search of rfcs/0005-agent-harness.md for either decision ID returns line 1652 alone.
Resolution condition: the Trigger sentence names D2f16-002 as well as D2f16-046 as decisions the extended rollback needs amended.
Suggested minimal fix: replace "amending `D2f16-046`" with "amending `D2f16-002` and `D2f16-046`" and rewrap the paragraph. Plus 16 characters.
```

### Pass 4

None

## REV-0005-04: Disposition Ledger

RFC-0005 has no earlier round in this pull request. It entered at the shared
round number after RFC-0044 used Rounds 1 to 4, so there is no prior-round
finding to audit and no author ledger for this RFC
([Synchronized rounds](../../../../rfcs/0000-rfc-process.md#synchronized-rounds)).
The seven committed reports on RFC-0005 v1.35 belong to the merged pull
request of `#426` and were not audited.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None | None | No earlier round for this RFC in this pull request | `rfcs/0000-rfc-process.md`, "Synchronized rounds" |

## REV-0005-05: Verification evidence

- **Commit and tree:** `8c825237`. `git status --porcelain` printed nothing
  before dispatch. After the five passes handed back it listed only the two
  sibling reports of this round, which their own reviewers wrote.
- **Read by the orchestrator:** the diff `127291dd` to `8c825237` over
  `rfcs/0005-agent-harness.md`, its three changed supplements,
  `docs/features.json`, `rfcs/README.md` and `agents/rules/harness.md`;
  `REF-0044-03`; rows `REQ-AGT-001`, `003` and `005`; RFC-0000 "Amendments"
  and "Synchronized rounds"; the report template. The generated indexes and
  the RFC-0041 hunks of the same commit were not read; RFC-0041 has its own
  report.
- **Superseded rows and the moved table:** a script compared each of the
  four superseded cells with its text at `127291dd` after the `Superseded
  by` prefix, and the "Antigravity subagents" table with its copy under
  `REF-0005-09`. All checks passed: the cells are unchanged, and the table
  appears once, byte for byte, in the reference supplement and no longer in
  the RFC. The diff shows the same for row `REQ-HRN-179`.
- **Successor rows against superseded rows (Pass 0, clause by clause):**
  every surviving clause is carried. `REQ-HRN-187` differs from `183` in
  four places only: the narrowing list, the role list (now the roster of
  `REQ-AGT-001`), the OpenCode deferral (now a pointer to `REQ-AGT-003`) and
  the prompt literal. The clauses `186` and `189` leave out are the
  read-only ones `183` had narrowed at v1.35. The read-only pass workers of
  `179` stay required by RFC-0000 `REQ-GOV-021` and by "Read-only pass
  workers".
- **Successor rows against the generator (Pass 2) and the cases against the
  tests (Pass 4):** no clause is unimplementable as worded. The
  write-permission check in `tools/agent-sync/src/sync.ts` already tests the
  four fields `REQ-HRN-187` names, on expected output and on disk, and the
  prompt check is a one-literal change. Each of the three deletions of
  control (1) of `TC-0005-51` already fails naming the missing source.
  Controls (2) of `TC-0005-51`, (3) of `TC-0005-55` and case 03 of
  `TC-0044-01` ask compatible diagnostics for one input.
- **Successor rows against `REQ-AGT-001`, `003` and `005` (Passes 0 and
  2):** no clause is stated differently by two rows. `readonly: false` in
  `.cursor/agents/` stands beside `REQ-AGT-003`, which forbids only a
  `tools` key there; `model: inherit` in `REQ-HRN-188` equals `REQ-AGT-005`
  for `.agents/agents/`.
- **Orchestrator spot-checks of pass claims, rerun at the pinned commit:**
  - `rfcs/0000-rfc-process.md:103` at `e7df09c3` holds the target-version
    sentence, and rows 211 and 212 of the RFC end without a target.
  - `docs/decisions.md` rows `D2f16-002`, `D2f16-046` and `D2f16-047` hold
    the text quoted above, and line 1652 of the RFC is the only line naming
    either of the first two.
  - `tools/agent-sync/src/sync.ts:2273` reports a missing generated file,
    and lines 2159 to 2166 test the `REQ-HRN-183` literal today.
  - RFC-0044 defines no write boundary per roster type; it says only that
    each role prompt states one.
  - The pass workers' transcripts hold no file-write, edit or agent-launch
    tool call.
- **Budget:** the `harness` area resolution of the `code-agent` profile has
  3,555 characters of room at the pinned commit; the two suggested fixes add
  42.
- **Not run:** `npm run agents:sync`, any test suite, `npm run check`,
  `npm run audit:refs` and any harness command-line tool. The calling
  session reported `audit:refs` and `check:refs` results at dispatch.
- **Not checked:** whether `#475` is open and of type Task for the new
  failing feature `F-HRN-188` (`D2f16-022`); the vendor pages behind the
  RFC-0044 sources.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file. Validation with `npm run check:review`, the write-scope check and
  the commit stay with the calling session.
