# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.35, delta 01ff010a..0f272ebd, #426)
ROUND: 6
PASSES: 1, 2
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 5 (5 resolved, 0 unresolved)
RECOMMENDATIONS: 17 (17 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only round under the commander's standing ruling of 2026-12-31 for a review that reaches the Round 5 ceiling with zero objections (decision row not yet on this base); base origin/main be0779c3 agents/skills/rfc-reviewer/SKILL.md and agents/profiles/rfc-reviewer.md, role prompt from origin/main (REQ-HRN-181; RRR-TEMPLATE.md absent at base, pinned copy used, partial bootstrap); pinned 0f272ebd02842024830a3249b7b78c61e16f8be444ab378fc3bbd19b4c12bb9b, single parent 01ff010a (the Round 5 reports), no history rewrite since Round 5; delta read: git show 0f272ebd -- rfcs/0005-agent-harness.md (26 lines, two passages, zero requirement rows, no RFC-0005 supplement, no file under tools/agent-sync or agents/); rfcs/0005-agent-harness.md:1484-1633 and :2172-2215 of tools/agent-sync/src/sync.ts read by the orchestrator, tools/agent-sync/src/sync.ts:130-168 at be0779c3 and :132-166 at 0f272ebd, docs/research/2882-39-codex-native.md:50-97, docs/research/40ff-1-agy-mech-mechanisms.md:38, :181, :474, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-07-45.md, docs/engineering/reviews/RRR-TEMPLATE.md, docs/engineering/context-profiles.md:11, :214, RFC-0000 REQ-GOV-016, 023, 024, 027, 029 and its Ruled findings paragraph, D2f16-017, D2f16-023, D7141-041, D8efc-002; Disposition Ledger of two Ruled rows audited on disk; PASSES lists the two passes that own a ruled item (Pass 0, 3 and 4 own none and were not run); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-17-10.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-17-10.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Scope of the round.** Round 5 halted at the ceiling with zero
  objections, zero corrections and two open recommendations (`R5-REC-01`,
  `R5-REC-02`). Under the commander's standing ruling of 2026-12-31 for a
  review that reaches the Round 5 ceiling with zero objections, the session
  commander ruled both items, the author applied exactly those fixes, and
  this round checks those fixes and nothing else. No further round follows.
- **Pinned revision:**
  `0f272ebd02842024830a3249b7b78c61e16f8be444ab378fc3bbd19b4c12bb9b`, whose
  single parent is `01ff010a` (the commit that persisted the Round 5
  reports). `git status --short` was empty before dispatch and after both
  workers returned. No commit was squashed or force-pushed since Round 5.
- **Delta under verification:** the one commit `0f272ebd`. For RFC-0005 it
  changes `rfcs/0005-agent-harness.md` only (26 changed lines in two
  passages: the `PreToolUse` Alternatives entry and rollback steps 1 and 2).
  It changes no requirement row, no RFC-0005 supplement and no file under
  `tools/agent-sync/` or `agents/`.
- **Base-commit reviewer sources (`REQ-HRN-181`):** the orchestrator ran
  the `origin/main` role prompt and read the skill and profile from
  `be0779c3`. `RRR-TEMPLATE.md` is absent there, so the pinned copy supplies
  the report schema (partial bootstrap).
- **Dispatch:** `2 dispatched, 2 completed`, concurrently and with no
  shared context: one worker for Pass 1 (`R5-REC-01`) and one for Pass 2
  (`R5-REC-02`), each given only its item, the resolution condition, the
  delta and the ledger row. The harness offers no `research` worker type;
  each ran as a general-purpose worker under read-only instructions. No
  retry was needed. Passes 0, 3 and 4 own no ruled item and were not run.
- **Consolidation:** both workers returned `RESOLUTION: met` with no new
  finding. Nothing was merged, demoted or dropped.
- **Observations for a follow-up issue (not findings).** None of these
  shows a ruled fix to be wrong or to contradict existing text:
  - `PASSES: 1, 2` records what this round ran. The verdict grammar in
    `RRR-TEMPLATE.md` pairs `VERDICT: pass` with `PASSES: 0, 1, 2, 3, 4`,
    and the pull request gate checks that pairing on the combined block.
    Neither RFC-0000 nor the template yet describes a verification-only
    round after a ruling, so the calling session decides what the combined
    block records; the full five passes last ran in Round 5.
  - Both ledger rows are `Ruled` and cite the commander's ruling in words.
    The template asks for the ruling's `D*` ID; that decision row is being
    recorded in another pull request and is not on this base. The pull
    request body should name the ID once the row lands.
  - Rollback step 2 says "invert" for the Antigravity branch of
    `doc-reviewer`. A literal inversion of the current check (either write
    tool present is a defect) would reject `edit_file`; the purpose clause
    "so `--check` requires what step 1 restores" fixes the meaning as
    `edit_file` present and `write_file` absent. A later edit could say so
    directly.
  - Step 1 removes the Antigravity `write_file` of `doc-reviewer` whichever
    role fired the trigger, while its other clauses apply to "the affected
    roles". This matches the resolution condition, since the grant was made
    under the requirement the rollback supersedes.
  - `rfcs/0005-agent-harness.md:639` describes the Antigravity
    `doc-reviewer` as "`tools` with `edit_file`" while `:1355` lists
    `write_file` and `edit_file`. Round 5 routed this to `doc-reviewer`; it
    predates the delta and is untouched by it.
  - Antigravity hook input carries `conversationId` and
    `rootConversationId`, so a hook can tell a subagent call from a root
    call without knowing the subagent type. The Alternatives clause is
    about the type and holds; a later revisit of the path-allowlist hook
    could weigh subagent identity alone.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

None (not run this round; no ruled item).

### Pass 1: Problem framing, scope, UX and alternatives

None. `R5-REC-01` verifies as fixed (`REV-0005-04`).

### Pass 2: Architecture, data model, interfaces and bounded paths

None. `R5-REC-02` verifies as fixed (`REV-0005-04`).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run this round; no ruled item).

### Pass 4: Operability, rollout, migration and verification

None (not run this round; no ruled item).

## REV-0005-04: Disposition Ledger

Audit of the author's ledger for the two findings Round 5 left open, each
checked on disk at `0f272ebd`. Both rows are present, both are `Ruled`, their
line citations match the pinned file, and the ledger holds no home path,
personal address or transcript text (`P11`), so the ledger is `complete`.
`Ruled` is an allowed disposition for a finding of any class that a
`REQ-GOV-023` ruling settles (`RRR-TEMPLATE.md`, RFC-0000 "Ruled findings",
`D2f16-023`). Each row cites the commander's ruling in words in place of a
`D*` ID, which is recorded above as an observation and not as an evaded
entry: the rows carry the delta SHA and exact `file:line` evidence, and the
fix on disk meets the resolution condition in each case.

The delta changes no requirement row, so no ID is added or edited
(`D7141-041`, RFC-0000 `REQ-GOV-027`). No failure clause is new or amended,
so no negative control is owed (`REQ-GOV-029`). The version stays `v1.35`
with two inline `Versions:` entries (`REQ-GOV-016`).

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-REC-01` | `REC` | `Ruled`: verified | `0f272ebd`, `rfcs/0005-agent-harness.md:1495-1497`: the clause reads "Antigravity input carries none, research 40ff-1; Codex, research 2882-39, and OpenCode have no record of a child's `PreToolUse` input". Codex stands beside OpenCode under "no record", the second branch of the resolution condition. Antigravity half: `docs/research/40ff-1-agy-mech-mechanisms.md:181` lists the `PreToolUse` input as `toolCall.{id,name,args}` and `stepIdx`, with no subagent type, and `:38` and `:474` record the hook firing inside the subagent. Codex half: `docs/research/2882-39-codex-native.md:55-62` records `PreToolUse` for `exec_command` and `list_agent_models` at the root, `:80` the parent's `spawn_agent` call and `:92-93` child lifecycle hooks; the note records no `PreToolUse` input of a call made inside a child. OpenCode: no tracked research note records one. The entry's conclusion (`:1492-1493`) and revisit trigger (`:1499-1502`) are unchanged and still follow. No other sentence of the RFC or its supplements says Codex input carries none; `:1564-1565` ("Codex subagent hook firing awaits qualification") agrees |
| `R5-REC-02` | `REC` | `Ruled`: verified | `0f272ebd`. (1) `rfcs/0005-agent-harness.md:1598-1600` (step 1): "remove `write_file` and `edit_file` from their Antigravity `tools` and `write_file` from those of `doc-reviewer`, as before v1.35"; the parenthetical (`:1596-1597`) now says `doc-reviewer` and `issue-writer` "stay writable". (2) `:1602-1605` (step 2): the inversion covers "its Antigravity branch for `doc-reviewer`, so `--check` requires what step 1 restores". This is the first branch of the resolution condition. "As before v1.35" holds: `tools/agent-sync/src/sync.ts:134` at `be0779c3` is `['read_file', 'edit_file', 'run_command', 'send_message']` with `readonly: false`, the three reviewer roles are `readonly: true` there (`:143`, `:151`, `:159`) without write tools, and `issue-writer` (`:166`) is the same at both commits; the pinned `:134` adds `write_file`. Paper walk against `subagentWritePermissionDefect` (`sync.ts:2172-2215` at the pin): for a trigger on `rfc-reviewer` and for a trigger on a `doc-reviewer` write, steps 1 and 2 as written leave regenerated files that the inverted check accepts, so `npm run agents:sync -- --check` can exit 0. "Stay writable" holds on all four generated harness trees after the reversal (`doc-reviewer` keeps `readonly: false` and Antigravity `edit_file`; the Codex files set no `sandbox_mode`). `:639`, `:1355`, the `REQ-HRN-183` row and `TC-0005-55` do not contradict the changed steps; step 2 already directs the matching test change |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: Round 5 held 2 and this round holds 0 (0 + 0 + 0).
The recommendation tally moves from 17 (15 resolved, 2 unresolved) to 17
(17 resolved, 0 unresolved); the risk tally stays 5 (5 resolved). No
finding was raised this round.

## REV-0005-05: Verification evidence

- `git log --oneline -4` and `git show --stat --format=%H%n%P 0f272ebd` in
  the reviewed worktree: head is the pinned SHA, parent `01ff010a`; nine
  files in the commit, of which `rfcs/0005-agent-harness.md` (26 lines) is
  the only RFC-0005 file.
- `git diff 01ff010a 0f272ebd --stat` over `rfcs/0005-agent-harness.md`,
  `docs/engineering/rfcs`, `tools/agent-sync` and `agents`: only the RFC
  and the RFC-0000 test plan change, so no RFC-0005 supplement, sync source
  or agent source moved.
- `git status --short`: empty before dispatch and after both workers
  returned.
- `git show be0779c3:agents/skills/rfc-reviewer/SKILL.md` and
  `be0779c3:agents/profiles/rfc-reviewer.md` supplied the rubric and
  profile (`REQ-HRN-181`).
- Orchestrator checks on disk of worker claims:
  `rfcs/0005-agent-harness.md:1484-1633`;
  `git show be0779c3:tools/agent-sync/src/sync.ts` lines 130-168 and
  `git grep` of `doc-reviewer`, `write_file` and
  `subagentWritePermissionDefect` at `0f272ebd`;
  `tools/agent-sync/src/sync.ts:2172-2215`;
  `docs/research/2882-39-codex-native.md:50-97`; the `PreToolUse` lines of
  `docs/research/40ff-1-agy-mech-mechanisms.md` (`:36-40`, `:181`,
  `:473-477`).
- Clean items confirmed: the ledger's line citations (`:1495-1497`,
  `:1596-1600`, `:1602-1605`) match the pinned file; the RFC holds 170,310
  characters, as the ledger states; `docs/engineering/context-profiles.md`
  shows `rfc-reviewer` room 1,705 (`:11`) and `code-agent` `harness` room
  10,000 (`:214`); the delta holds no home path or personal address
  (`P11`).
- Worker transcripts: two workers, zero compactions, zero file-write tool
  calls and zero git mutations. One worker's `git show` of the whole base
  `sync.ts` spilled to a tool-results file, which it searched with `grep`;
  the orchestrator re-read that range directly.
- Not run, by the scope of the round: Passes 0, 3 and 4, a full read of the
  RFC, `npm run agents:sync -- --check`, `npm test` and `npm run check`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
