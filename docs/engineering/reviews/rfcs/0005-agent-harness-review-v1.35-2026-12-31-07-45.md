# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0005-agent-harness.md (v1.35, origin/main be0779c3...db244b98, #426)
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 5 (5 resolved, 0 unresolved)
RECOMMENDATIONS: 17 (15 resolved, 2 unresolved)
UNRESOLVED-FEEDBACK: 2
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: base origin/main be0779c3 agents/skills/rfc-reviewer/SKILL.md and agents/profiles/rfc-reviewer.md, role prompt from origin/main (REQ-HRN-181; RRR-TEMPLATE.md absent at base, pinned copy used, partial bootstrap); pinned db244b98f1916ea1a0af40c3e9c8526cf5b9b583eb44c5f830f1dfbb0be1d0e7, head of the #426 pull request branch; HISTORY REWRITE flagged (REQ-GOV-024): the branch was replayed onto origin/main be0779c3 from the earlier #426 branch, kept on origin as an archive (head c60a4dd3, merge 22d9cdbb dropped, no force-push), so every commit SHA since Round 1 changed (Round 4 pin aef78a0e is now a3f62a2f, Round 4 reports 90ed8dfd is now 6ebf1e85, delta c60a4dd3 is now db244b98); re-verified on disk: tree of c60a4dd3 equals tree of db244b98 (ba9b842d), git diff c60a4dd3 db244b98 is empty, merge-base of origin/main and db244b98 is be0779c3, 24 single-parent commits, full diff origin/main...db244b98 of rfcs/0005-agent-harness.md read with three added requirement rows (REQ-HRN-183 to 185) and zero changed or removed rows; Round 5 delta is the one commit db244b98; rfcs/0005-agent-harness.md read in full, docs/engineering/rfcs/0005-agent-harness-{test-plan,reference}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, tools/agent-sync/src/sync.ts at origin/main and db244b98, tools/agent-sync/test/{sync,agent-write-perms,codex-native,codex-policy,harness-matrix,issue-writer-sync}.test.ts and fixtures/codex-*.golden.toml, tools/md-lint/src/{generated,pr-review-check}.ts, tools/md-lint/test/dupes.test.ts, tools/repo-check/src/doc-refs.ts, agents/prompts/compliance-verifier.md, docs/engineering/context-profiles.md, docs/engineering/rfc-index.json, docs/features.json, package.json, lefthook.yml, .github/workflows/ci.yml, docs/research/40ff-1-agy-mech-mechanisms.md, docs/research/2882-39-codex-native.md, docs/decisions.md (D2f16-017, D2f16-023, D7141-041, D8efc-002, D40ff-008, D2432-008), RFC-0000 REQ-GOV-016, 020, 022, 023, 024, 027, 029, issues #216, #244, #431, #500, #509, #510 (all open); npm run agents:sync -- --check exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-07-45.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-07-45.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `db244b98f1916ea1a0af40c3e9c8526cf5b9b583eb44c5f830f1dfbb0be1d0e7`, base
  `origin/main` `be0779c3`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --short` was empty before dispatch and after the five passes.
- **History rewrite (`REQ-GOV-024`):** between Round 4 and Round 5 the
  branch was replayed onto `origin/main` into a new branch, and the merge
  commit `22d9cdbb` was dropped. No ref was force-pushed: the earlier branch
  stays on origin at `c60a4dd3`, so every earlier round's pinned SHA still
  resolves there. Because commit SHAs changed, this round treats the replay
  as a rewrite and re-verified the full diff against the base on disk:
  - `c60a4dd3` and `db244b98` have the same tree (`ba9b842d`), and
    `git diff c60a4dd3 db244b98` prints nothing.
  - `git merge-base origin/main db244b98` is `be0779c3`; the branch is 24
    single-parent commits on top of it.
  - `git diff origin/main...db244b98 -- rfcs/0005-agent-harness.md` adds
    rows `REQ-HRN-183`, `184` and `185` and changes or removes no row.
  - The Round 5 delta is `git diff aef78a0e db244b98` (archive SHAs) or the
    one commit `db244b98`. For RFC-0005 it touches the RFC and one test plan
    row; it changes no file under `tools/`.
- **Base-commit reviewer sources (`REQ-HRN-181`):** the orchestrator ran the
  `origin/main` role prompt, skill and profile. `RRR-TEMPLATE.md` is absent
  at `origin/main`, so the pinned copy supplies the report schema (partial
  bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`. Pass 0 ran first and reported
  no pervasive ambiguity, so Passes 1 to 4 ran concurrently with no shared
  context and without the Pass 0 result. The harness offers no `research`
  worker type; each pass ran as a general-purpose worker under read-only
  instructions. Transcript checks show zero file-write tool calls, zero git
  mutations and zero compactions in all five. No retry was needed.
- **Targeting:** Pass 0 verified `R3-REC-07`, Pass 3 verified `R4-REC-01`
  and `R4-REC-02`, and every pass read the Round 5 delta within its rubric.
- **Consolidation (5 raw items -> 2 open findings):**
  - Passes 1 and 3 each proposed a recommendation on the Codex clause of the
    `PreToolUse` Alternatives entry, and Pass 2 reported the same point as
    an observation. Merged as `R5-REC-01`.
  - Passes 2 and 4 each proposed a recommendation on the `doc-reviewer`
    clause of rollback step 1. Merged as `R5-REC-02`.
  - Pass 0 proposed nothing.
- **Classification (`REQ-GOV-022`):**
  - `R5-REC-01` is a recommendation and not a correction. The entry's
    conclusion (no probe shows a subagent type in `PreToolUse` input) holds,
    and no cited note contradicts it; the clause states an observation where
    the note holds no record. The text is new in the Round 5 delta. The
    Round 4 report suggested the two citations (`REV-0005-02` there, routed
    to `doc-reviewer`), so part of the cause lies with that suggestion; the
    finding concerns the wording the delta chose.
  - `R5-REC-02` is a recommendation and not a reopening of `R1-OBJ-06` or
    `R4-REC-02`. Steps 1 to 3 as written still let step 4 exit 0, and the
    Round 4 resolution condition is met. The delta's new parenthetical
    leaves one widening of `REQ-HRN-183` outside the reversal without saying
    so. The Round 4 finding itself described `doc-reviewer` as writable
    before v1.35 and missed the Antigravity allowlist difference.
  - Passes 2 and 3 noted that the recorded-status branch of the caller
    workflow does not detect a further edit to a file already modified at
    dispatch. The RFC lists that case as a blind spot, which is what the
    `R4-REC-01` resolution condition asked for, so nothing is raised. The
    ledger's phrase "the control that closes it" overstates the control;
    the ledger is outside git.
- **Routed to `doc-reviewer` (not findings):**
  - The `v1.35` entry (`rfcs/0005-agent-harness.md:38-42`) names
    `REF-0005-07` to `09` as destinations without naming what moved to
    `REF-0005-08` or the resolved question moved to `REF-0005-03`; each move
    left a pointer.
  - `:1671` says `REF-0005-01` holds the v1.15 raise. `REF-0005-01` holds
    every fact of the removed sentence; the label "v1.15" stands in
    `REF-0005-02`. The pointer could name both.
  - `:639` describes the Antigravity `doc-reviewer` as "`tools` with
    `edit_file`" while `:1355` lists `write_file` and `edit_file`.
  - `:1629-1630` "a file already modified at dispatch" could read "changed
    or untracked at dispatch".
- **Ledger notes outside the RFC:** the ledger's RFC line numbers match the
  pinned SHA. Its `F-HRN-179` note proposal belongs to the calling session;
  `docs/features.json:134` now names `#216`, `#431` and `#500`.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None.

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R5-REC-01] Pass 1 | rfcs/0005-agent-harness.md:1495-1496 (Alternatives, "A `PreToolUse` path-allowlist hook for subagent writes") | Authority: P8, D7141-038, RFC-0000 REQ-GOV-020, engineering
Finding: The Round 5 delta replaced "Antigravity, Codex and OpenCode have no record" with "Antigravity and Codex input carries none, research 40ff-1 and 2882-39; OpenCode has no record". For Antigravity the cited note lists the `PreToolUse` input fields of a call made inside a subagent, and no subagent type is among them, so that half holds. For Codex the cited note records no `PreToolUse` input for a tool call made inside a child. It records `PreToolUse` input for `exec_command` and `list_agent_models` at the root, a hook that observed the parent's `spawn_agent` call with `agent_type`, and child lifecycle hooks that carried the receiver's `agent_id`. "Carries none" therefore states an observation where the note holds none, and the recorded `agent_type` and `agent_id` are the kind of evidence the entry's revisit trigger turns on. The entry is the stated reason for setting aside a T16 write control, so its evidence should say what was observed. The conclusion of the entry is unaffected.
Evidence: docs/research/2882-39-codex-native.md:55-62 (the `PreToolUse` records), :80 ("The reviewed hook observed `spawn_agent` with `agent_type` and `message`"), :92-93 ("The child lifecycle hooks carried the parent `session_id` plus the receiver's `agent_id`"); docs/research/40ff-1-agy-mech-mechanisms.md:38, :181, :474 (`PreToolUse` fires inside the subagent; input `toolCall.{id,name,args}`, `stepIdx`; `invoke_subagent` passes `TypeName` in the parent's call).
Resolution condition: The Codex clause says what research 2882-39 records (`agent_type` on the parent's `spawn_agent` call and `agent_id` on child lifecycle hooks, with no record of a child's own `PreToolUse` input), or Codex returns beside OpenCode under "no record"; or the ledger answers with rationale; or a ruling under REQ-GOV-023 settles it.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R5-REC-02] Pass 2 | rfcs/0005-agent-harness.md:1594-1597 (rollback step 1; ripple :1603-1605 step 2, :1355, :639) | Authority: D2432-008, P24, D40ff-008, RFC-0005 REQ-HRN-183
Finding: [ambiguity] The Round 5 parenthetical says `doc-reviewer` and `issue-writer` "were writable before it and stay so". That holds for `issue-writer` on every harness and for `doc-reviewer` on Claude Code and Cursor. On Antigravity, `doc-reviewer` held `edit_file` without `write_file` before v1.35, and REQ-HRN-183 added `write_file`. Step 1 removes write tools only from the three listed roles, and step 2 inverts the Antigravity branch of `subagentWritePermissionDefect` only "for those roles", so after the reversal `--check` still requires `write_file` for `doc-reviewer`. The superseding pull request would keep one widening granted under REQ-HRN-183 without the rollback saying so, and a trigger that fires on a `doc-reviewer` write has no step. The exposure is small (the role held `edit_file` and `run_command` before v1.35), which is why this is a recommendation.
Evidence: origin/main tools/agent-sync/src/sync.ts:134 `tools: ['read_file', 'edit_file', 'run_command', 'send_message']` (`doc-reviewer`), :166 `issue-writer` with `write_file` and `edit_file`; db244b98 tools/agent-sync/src/sync.ts:134 `tools: ['read_file', 'write_file', 'edit_file', 'run_command', 'send_message']`; the Antigravity branch of `subagentWritePermissionDefect` (sync.ts:2188-2202) requires both tools; rfcs/0005-agent-harness.md:1355.
Resolution condition: Step 1, or steps 1 and 2 together, says that the Antigravity `tools` of `doc-reviewer` return to `edit_file` without `write_file` and that the inverted check requires that list for the role; or the parenthetical says that the Antigravity `write_file` grant of `doc-reviewer` stays, with the reason, for the superseding requirement to adopt; or the ledger answers with rationale; or a ruling under REQ-GOV-023 settles it.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

None. (`R5-REC-01` was also reported by this pass and is filed once, under
Pass 1.)

### Pass 4: Operability, rollout, migration and verification

None. (`R5-REC-02` was also reported by this pass and is filed once, under
Pass 2.)

## REV-0005-04: Disposition Ledger

Audit of the author's ledger for the three findings Round 4 left open, each
checked on disk at `db244b98`. All three entries verify, none is missing and
none breaches `P11`, so the ledger is `complete`.

The author edited the branch-only row `REQ-HRN-185` in place and added no
ID, citing `D2f16-017` (`docs/decisions.md:462`). The requirement-table diff
against `origin/main` shows three added rows and no changed or removed row,
so no row on `origin/main` changed (`D7141-041`, RFC-0000 `REQ-GOV-027`). No
failure clause is new or amended in the delta, so no negative control is
owed (`REQ-GOV-029`).

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R3-REC-07` | `REC` | `Fixed`: verified | `db244b98`, `rfcs/0005-agent-harness.md:192`: the row names "the existing code exemption" for a release-tool pull request that changes only `docs/progress.md` and `docs/progress-history/YYYY-MM.md` files, says it is "granted by no active requirement" and names owner `#509`. `D8326-006` and `REQ-PRC-133` no longer appear in the row. `#509` is open and owns either an RFC-0008 amendment under a new ID or removal of the exemption from `tools/md-lint/src/pr-review-check.ts`. The stays-listed set matches the code (`pr-review-check.ts:296-300`, `:311`, `:327`), both failure clauses are byte-identical to Round 4, and `TC-0005-57` is unchanged, so the row stays determinate (`REQ-GOV-020`) |
| `R4-REC-01` | `REC` | `Fixed`: verified | `db244b98`, `rfcs/0005-agent-harness.md:1627-1631`: "a change to a file already modified at dispatch" is listed among the blind spots of the write-scope check, with a pointer to the caller workflow. `docs/engineering/reviews/RRR-TEMPLATE.md:232-234` (workflow step 3) and `docs/engineering/reviews/README.md:46-48` require a clean tree at dispatch or a recorded status compared before staging. The write-scope bullet (`:1568-1577`) defers to that workflow and does not contradict it. The blind-spot sentence alone meets the resolution condition |
| `R4-REC-02` | `REC` | `Fixed`: verified | `db244b98`. (1) `rfcs/0005-agent-harness.md:1614-1617`: step 3 names `git grep -n REQ-HRN-183`, strings and `.toml` fixtures included; that command at the pinned SHA lists `tools/agent-sync/test/codex-native.test.ts`, `codex-policy.test.ts`, `harness-matrix.test.ts`, `issue-writer-sync.test.ts` and the three `fixtures/codex-*.golden.toml` files the Round 4 finding named. (2) `:1594-1597`: step 1 bounds the affected roles to those among `code-reviewer`, `compliance-verifier` and `rfc-reviewer`; `origin/main` `sync.ts` sets `readonly: true` at `:143`, `:151` and `:159` and `readonly: false` at `:135` and `:167`. Steps 2 (`:1604`) and 3 (`:1611`, `:1620-1621`) carry the bound. Paper walk for `rfc-reviewer`: steps 1 to 3 as written let each command of step 4 exit 0, so the change ruled under `D2f16-023` does not regress (follow-up on the `doc-reviewer` clause in `R5-REC-02`) |

**Open totals and the deadlock breaker (`REQ-GOV-023`).** Per RFC,
`openTotal = OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK`: Round 1 held
14, Round 2 held 13, Round 3 held 11, Round 4 held 3 and Round 5 holds 2
(0 + 0 + 2), so every transition strictly decreases. No finding open now is
at Round `origin + 2`: `R3-REC-07`, at `origin + 2` this round, verifies and
closes, and `R5-REC-01` and `R5-REC-02` have origin Round 5. The third
condition applies: the review has reached the Round 5 ceiling with two open
findings, so the orchestrator halts with `VERDICT: needs-author`.

**Escalation.** The author records the two trade-offs and a suggested
resolution in `## Unresolved questions`, and the calling session raises
them to the commander or the delegated session commander (`D7141-071`).
After the ruling the ledger records each finding as `Ruled`, citing the
ruling's `D*` ID, and `rfc-reviewer` verification is rerun. Both findings
are recommendations with no design trade-off between requirements, and each
closes with one sentence of text:

- `R5-REC-01`, suggested resolution: put Codex back beside OpenCode
  ("Antigravity input carries none, research 40ff-1; Codex and OpenCode
  have no record of a child's `PreToolUse` input"), or state what research
  2882-39 records.
- `R5-REC-02`, suggested resolution: add to rollback step 1 that the
  Antigravity `tools` of `doc-reviewer` return to their pre-v1.35 list
  (`edit_file` without `write_file`) and to step 2 that the inverted check
  requires that list; or state that the grant stays and why.

## REV-0005-05: Verification evidence

- `git rev-parse HEAD` in the reviewed worktree returned the pinned SHA;
  `git status --short` was empty before dispatch, after the five passes and
  before this report was written.
- Rewrite re-verification: `git rev-parse` of the trees of `c60a4dd3` and
  `db244b98` (both `ba9b842d`); `git diff --stat c60a4dd3 db244b98` (empty);
  `git merge-base origin/main db244b98` (`be0779c3`);
  `git log origin/main..db244b98` with parents (24 single-parent commits);
  `git diff origin/main...db244b98 -- rfcs/0005-agent-harness.md` filtered
  to requirement rows (three additions, `REQ-HRN-183` to `185`).
- `git diff aef78a0e db244b98` over the RFC and its supplements, and
  `--stat` over the tree: the delta changes the RFC, `TC-0005-56` control
  (2), generated indexes, the RFC-0000 files and the `compliance-verifier`
  prompt with its four generated copies; no file under `tools/`.
- `git show origin/main:agents/skills/rfc-reviewer/SKILL.md` and
  `origin/main:agents/profiles/rfc-reviewer.md` supplied the rubric and
  profile (`REQ-HRN-181`).
- `rfcs/0005-agent-harness.md` read in full at the pinned SHA (1,711
  lines), with no truncated range.
- `npm run agents:sync -- --check`: exit 0 ("check clean"; always-loaded
  totals 32,739, 32,975 and 32,417 of 36,000), run by two passes.
- `gh issue view` for `#509` (title, state and body read by the
  orchestrator) and for `#216`, `#244`, `#431`, `#500` and `#510` (state,
  by the passes): all open.
- Orchestrator spot-checks of pass claims, confirmed on disk:
  `docs/research/2882-39-codex-native.md:55-62`, `:80` and `:92-93`;
  `docs/research/40ff-1-agy-mech-mechanisms.md:38`, `:181` and `:474`; the
  `tools` and `readonly` values of the five roles in
  `tools/agent-sync/src/sync.ts` at `origin/main` and `db244b98`
  (`:134-167`); `rfcs/0005-agent-harness.md:192`, `:639`, `:1355`,
  `:1491-1502`, `:1553-1649` and `:1668-1671`;
  `docs/engineering/reviews/RRR-TEMPLATE.md:222-260`;
  `docs/engineering/reviews/README.md:46-54`; `docs/decisions.md:462-463`;
  the `REQ-HRN-183` citation counts under `tools/agent-sync/test/`.
- Clean items confirmed: `Versions:` holds two inline entries and the
  archive pointer (`REQ-GOV-016`), and the version stays `v1.35`; the
  hooks bullet's "fails open (above)" resolves to `:1532-1533`; the
  residual-risk sentence names `tools/agent-sync/test/sync.test.ts`, whose
  tests run `--check` on the repository (`:935`, `:2367`, `:3652`);
  `package.json:18` runs `agents:sync -- --check` inside `check` and
  `.github/workflows/ci.yml` runs `npm test` on pull requests;
  `TC-0005-56` control (2) still matches
  `tools/md-lint/test/dupes.test.ts:223-227`, and control (4) keeps the
  sibling-prefix case; the feature listing `REQ-HRN-183` to `185` stays
  `failing` (`docs/features.json:125`); `code-agent` `harness` room is
  10,097 with RFC-0005 at 170,209 characters
  (`docs/engineering/context-profiles.md:214`); the Round 5 delta holds no
  home path or personal address (`P11`).
- Pass-worker transcripts: five workers, zero compactions, zero file-write
  tool calls, zero git mutations.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
