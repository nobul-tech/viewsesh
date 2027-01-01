# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.35, origin/main be0779c3...aef78a0e, #426)
ROUND: 4
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 5 (5 resolved, 0 unresolved)
RECOMMENDATIONS: 15 (12 resolved, 3 unresolved)
UNRESOLVED-FEEDBACK: 3
DISPOSITION-LEDGER: incomplete
BLOCKING: none
EVIDENCE: base origin/main be0779c3 agents/skills/rfc-reviewer/SKILL.md and agents/profiles/rfc-reviewer.md, role prompt from origin/main (REQ-HRN-181; RRR-TEMPLATE.md absent at base, pinned copy used, partial bootstrap); pinned aef78a0e8d65b753ffff265888806220e27417bc47702b8a923eab31003fd13b; delta since Round 3 (a93ae29d): 8c680d39, merge 22d9cdbb of origin/main be0779c3, 44fda001, a551a062, d8f830c6, d15ada43, e9f9a0da, aef78a0e, no squash or force-push; full diff origin/main...aef78a0e of rfcs/0005-agent-harness.md shows three added requirement rows (REQ-HRN-183 to 185) and zero changed or removed rows; rfcs/0005-agent-harness.md, docs/engineering/rfcs/0005-agent-harness-{test-plan,reference,history}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, agents/skills/rfc-reviewer/SKILL.md, agents/prompts/{code-reviewer,compliance-verifier,doc-reviewer,issue-writer,rfc-reviewer}.md, tools/agent-sync/src/sync.ts, tools/agent-sync/test/{agent-write-perms,sync,codex-native,harness-matrix}.test.ts, tools/md-lint/src/{generated,pr-review-check}.ts, tools/md-lint/test/{dupes,doc-review-exempt}.test.ts, tools/repo-check/src/doc-refs.ts, docs/engineering/context-profiles.md, docs/features.json, docs/traceability.md, package.json, lefthook.yml, .github/workflows/ci.yml, docs/research/{7141-13,7141-14,40ff-1,2882-39} notes, docs/decisions.md (D2f16-017, D2f16-023, D7141-041, D8326-006, D8efc-002, D40ff-008, D2432-008), RFC-0000 REQ-GOV-016, 020, 022, 023, 024, 027, 029 and Thresholds and residual risks, RFC-0004 T16, RFC-0008 REQ-BLD-055 and Bot pull requests, RFC-0015 REQ-PRC-133, issues #216, #244, #431, #476, #499, #500; npm run agents:sync -- --check exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-06-35.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-06-35.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `aef78a0e8d65b753ffff265888806220e27417bc47702b8a923eab31003fd13b`, base
  `origin/main` `be0779c3`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --short` was empty before dispatch and after the five passes.
  Since the Round 3 pin (`a93ae29d`) the branch gained `8c680d39` (Round 3
  reports), one merge of `origin/main` (`22d9cdbb`, parents `8c680d39` and
  `be0779c3`), `44fda001` (decision `D2f16-023`), `a551a062` (specification
  answers), `d8f830c6` and `e9f9a0da` (tests), `d15ada43` (issue citations)
  and `aef78a0e` (implementation). Nothing was squashed or force-pushed, and
  every earlier pin from Round 2 on stays reachable. The merge changed the
  base, so this round read the full diff `origin/main...aef78a0e` for the
  RFC (`REQ-GOV-024`).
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
- **Targeting:** each pass verified its assigned open findings against the
  author's Disposition Ledger and read the Round 4 delta of the text and
  code this pull request changes.
- **Consolidation (5 raw open items -> 3 open findings):**
  - Pass 0 reported `R3-REC-07` partly verified, with new evidence from
    RFC-0008. It stays open under its origin ID.
  - Pass 3 proposed two recommendations, kept as `R4-REC-01` and
    `R4-REC-02`.
  - Pass 1 reported `R3-REC-05` part (2) partly verified: the `PreToolUse`
    Alternatives entry says Antigravity, Codex and OpenCode "have no
    record", while research 40ff-1 and 2882-39 record the `PreToolUse` input
    of Antigravity and Codex. The orchestrator read both notes: each shows
    hook input that carries no subagent type, so the entry's statement (no
    record of a subagent type in `PreToolUse` input) holds on its natural
    reading, and both notes support its conclusion. Adding the two citations
    is a prose improvement, routed to `doc-reviewer`; `R3-REC-05` closes.
  - Pass 2 and Pass 4 reported no open item.
- **Classification (`REQ-GOV-022`):**
  - The Pass 3 rollback item is a recommendation, not a reopening of
    `R1-OBJ-06`. The ruled clauses are on disk, and step 3's own instruction
    ("Move every active citation of `REQ-HRN-183` ... code and tests")
    covers the files the parenthetical aid misses, so steps 1 to 3 as
    written reach step 4's exit 0.
  - The `REQ-BLD-055` evidence under `R3-REC-07` concerns a code exemption
    that predates this pull request, so it stays a recommendation; the part
    this pull request wrote is the row's citation.
  - Pass 0 noted that the calling-session pattern reads "sentence" as "no
    full stop between the two texts". It fails closed and every real prompt
    passes, so it is recorded here and not raised.
- **Routed to `doc-reviewer` (not findings):** the `F-HRN-179` note in
  `docs/features.json:134` names `#216` alone where `TC-0005-55` and
  `rfcs/0005-agent-harness.md:1636` name `#216` and `#431`; `TC-0005-56`
  control (2) mentions `reviews-other/` in a parenthetical that no dupes
  test uses (`0005-agent-harness-test-plan.md:77`); "the `tools/agent-sync`
  tests that run `--check` on the repository" could name
  `tools/agent-sync/test/sync.test.ts` (`rfcs/0005-agent-harness.md:1639`);
  the `v1.35` entry names `REF-0005-02` as a destination without the item
  moved there (`:39-41`); the `D65ce-011` clause moved to `REF-0005-02` was
  reworded for context (`0005-agent-harness-reference.md:85-87`); the
  `PreToolUse` entry could cite research 40ff-1 and 2882-39 (`:1494-1495`).
- **Ledger notes outside the RFC:** the ledger cites the skill pointer at
  `agents/skills/rfc-reviewer/SKILL.md:109-116`; it stands at `:112-117`.
  The ledger's RFC line numbers match the pinned SHA.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R3-REC-07] Pass 0 | rfcs/0005-agent-harness.md:191 (ripple: tools/md-lint/src/pr-review-check.ts:296-300,311,327-330; rfcs/0008-repository-build-release.md:425,1607) | Authority: RFC-0005 REQ-HRN-016, REQ-HRN-185, RFC-0008 REQ-BLD-055, RFC-0000 REQ-GOV-020, P8
Finding: [late-catch] Still open in part. REQ-HRN-185 now names the release-tool progress rotation exemption, which makes its stays-listed set determinate; that part verifies. The row cites `D8326-006` and RFC-0015 `REQ-PRC-133` beside the exemption. Both govern the rotation and its scheduled workflow, and neither grants a doc-review exemption; the ledger says so. The Accepted requirement that does govern release-tool exemptions excludes this one: RFC-0008 REQ-BLD-055 applies "exactly the exemptions of Design, 'Bot pull requests'", and that table gives the release tool `CHANGELOG.md` alone for doc review. A reader of the row takes the two IDs as the exemption's authority, while the exemption rests on code only.
Evidence: docs/decisions.md:423 (D8326-006: rotation and its failure action); rfcs/0015-agentic-development.md:227 (REQ-PRC-133: rotation, `progress:rotate -- --check`); rfcs/0008-repository-build-release.md:425 and :1607; pr-review-check.ts:311 and :327; no rfcs/ or docs/decisions.md text grants the exemption.
Resolution condition: The row or Design says that no requirement grants the exemption (the two IDs are the rotation's, and RFC-0008 "Bot pull requests" omits the case) and a tracked issue owns adding it to RFC-0008 under a new ID or removing it from the code; or the row drops the two IDs; or the ledger answers with rationale why the citation stands as written.
```

### Pass 1: Problem framing, scope, UX and alternatives

None.

### Pass 2: Architecture, data model, interfaces and bounded paths

None.

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R4-REC-01] Pass 3 | rfcs/0005-agent-harness.md:1567-1576,1621-1627 (ripple: docs/engineering/reviews/RRR-TEMPLATE.md:222-228; docs/engineering/reviews/README.md:46-52) | Authority: RFC-0004 T16, D2432-008, D40ff-008, P8
Finding: The write-scope check compares the tree with nothing recorded at dispatch. No text requires a clean tree when the reviewer starts, or a recorded `git status --porcelain` to compare against. On a tree that already holds uncommitted changes, a reviewer's edit to a file that was already modified shows the same status line and is not seen, and "any change other than the assigned report paths is reverted" would also revert the caller's own uncommitted work. The residual-risk paragraph lists four blind spots and not this one.
Evidence: :1567-1569 "before staging a round's reports, run `git status --porcelain` and `git diff --stat` over the whole tree"; RRR-TEMPLATE.md:222-224 says the same; no dispatch precondition in the RFC, the template, the README or the skill (`git grep -i "clean tree"` over them finds none); :1622-1624 lists git-ignored paths, `.git/`, paths outside the repository and a reviewer's own commit.
Resolution condition: The check requires `git status --porcelain` to be empty at dispatch, or requires the caller to record it at dispatch and compare before staging; or the residual-risk paragraph lists a change to a file already modified at dispatch as a blind spot; or the ledger answers with rationale.
```

```text
[R4-REC-02] Pass 3 | rfcs/0005-agent-harness.md:1593-1616 (ripple: tools/repo-check/src/doc-refs.ts:3083-3141; tools/agent-sync/test/{codex-native,codex-policy,harness-matrix,issue-writer-sync}.test.ts; tools/agent-sync/test/fixtures/codex-*.golden.toml; tools/agent-sync/src/sync.ts:135-167) | Authority: D40ff-008, D2432-008, P8, RFC-0005 REQ-HRN-015
Finding: [ambiguity] Two precision gaps in the rollback steps; neither stops step 4 when step 3 is followed literally. (1) Step 3 says `npm run audit:refs` names each active citation of `REQ-HRN-183`. That command reads Markdown, `docs/features.json`, TypeScript comments and leading test-title IDs; it does not read string literals or `.toml` files. The fixture prompts that let the sync fixtures pass the prompt-boundary check, and the golden Codex TOMLs, cite `REQ-HRN-183` in strings, so an implementer who relies on the parenthetical leaves them and `npm test` fails once the check is retargeted. (2) "The affected roles" is not defined. The trigger can fire on `doc-reviewer` or `issue-writer`, which were writable before v1.35; setting `readonly: true` on them and stating that the role writes no file would go past reversing REQ-HRN-183 and would stop `doc-reviewer` editing in place.
Evidence: doc-refs.ts:3116-3141 scans "Non-string comments"; codex-native.test.ts:37, harness-matrix.test.ts:32,44,56 and fixtures/codex-doc-reviewer.golden.toml:4 hold the ID in strings; origin/main sync.ts sets `readonly: false` for `doc-reviewer` (:135) and `issue-writer` (:167) and `readonly: true` for the three other reviewers.
Resolution condition: Step 3 names `git grep -n REQ-HRN-183` beside or in place of the `audit:refs` parenthetical, and steps 1 to 3 limit "affected roles" to `code-reviewer`, `compliance-verifier` and `rfc-reviewer` or say what applies to `doc-reviewer` and `issue-writer`; or the ledger answers with rationale.
```

### Pass 4: Operability, rollout, migration and verification

None.

## REV-0005-04: Disposition Ledger

Audit of the author's ledger for the 11 findings Round 3 left open, each
checked on disk at `aef78a0e`. Ten entries verify. `R3-REC-07` claims
`Fixed` and verifies in part, so the ledger is `incomplete`. No entry is
missing, and no entry breaches `P11`.

The author edited branch-only rows `REQ-HRN-183` and `REQ-HRN-185` in place
and added no ID, citing `D2f16-017` (`docs/decisions.md:462`). That reading
agrees with RFC-0000 `REQ-GOV-027` (adoption at squash-merge) and
`D7141-041` (IDs freeze once Accepted): the requirement-table diff
`origin/main...aef78a0e` shows three added rows and zero changed or removed
rows, so no row on `origin/main` changed. This review raises no finding
against it.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-06` | `OBJ` | `Ruled`: verified | `D2f16-023` is committed (`docs/decisions.md:463`, commit `44fda001`) and names the ruled change. On disk at `rfcs/0005-agent-harness.md:1587-1619`: step 2 inverts the Claude Code, Cursor and Antigravity branches of `subagentWritePermissionDefect` and leaves its Codex branch (`:1599-1601`), retargets or retires `promptBoundaryDefects` and its `TC-0005-55` control (8) test (`:1602-1603`) and names `tools/agent-sync/test/sync.test.ts` beside `agent-write-perms.test.ts` (`:1604-1606`); step 3 says which statement the reverted prompts carry and under which ID (`:1613-1616`). Paper walk against `sync.ts:2153-2215` and `:2227-2235` and `package.json:18`: steps 1 to 3 as written let each command of step 4 exit 0 (precision follow-up in `R4-REC-02`) |
| `R2-RISK-02` | `RISK` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1567-1576`, `RRR-TEMPLATE.md:222-228` and `README.md:46-52` agree on both commands, the revert, the failed run, the hand-back list, the report removal and the rerun at a later-minute path; `agents/skills/rfc-reviewer/SKILL.md:112-117` points to workflow steps 3 and 4; prompt pointers at `agents/prompts/code-reviewer.md:264-267` and `agents/prompts/compliance-verifier.md:323-326` (baseline follow-up in `R4-REC-01`) |
| `R3-COR-01` | `COR` | `Fixed`: verified | Option (a). `rfcs/0005-agent-harness.md:189` states the oracle of `sync.ts:2146` and `:2153-2170` (frontmatter stripped, whitespace collapsed, the literal ID, the calling-session sentence) and that both sync modes exit non-zero and write no file (`:2227-2235`); Design `:1393-1400` narrows the claim to a token test; `TC-0005-55` positive and control (8) with three inputs (`0005-agent-harness-test-plan.md:76`); `agent-write-perms.test.ts:237-256` reads the real prompts as the check does, `:258-337` holds the three inputs, `written: []` and the unchanged fixture tree |
| `R3-RISK-01` | `RISK` | `Residual risk recorded`: verified | Owner session commander, trigger "the start of `#476`", follow-up `#499` (open; moves RFC-0008 bulk into supplements) in RFC-0000 "Thresholds and residual risks"; pointer at `rfcs/0005-agent-harness.md:662-666`; `docs/engineering/context-profiles.md:11` gives room 3,267 of 360,000, and growth past it fails `npm run agents:sync` (`REQ-HRN-254`) |
| `R3-REC-01` | `REC` | `Answered` (edges 1, 2) and `Fixed` (edge 3): verified | Edge 1: check mode compares each expected file with its on-disk copy and flags unmanaged files (`sync.ts:2269-2302`), and no template emits `sandbox_mode`, so a planted key in any form is drift. Edge 2: `tools/agent-sync/test/sync.test.ts:934-937`, `:2367` and `:3652` run the CLI `--check` on the repository and assert exit 0; `rfcs/0005-agent-harness.md:1638-1640` names them. Edge 3: `tools/md-lint/src/generated.ts:71-75`, `TC-0005-57` control (6), `doc-review-exempt.test.ts:147-189` |
| `R3-REC-02` | `REC` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1637-1642` ties the claim to the `check` job of `#244` (open); `package.json:18` runs both commands inside `check`; `.github/workflows/ci.yml:134` runs `npm test` on pull requests |
| `R3-REC-03` | `REC` | `Deferred`: verified | `#500` is open and covers live write qualification on Claude Code, Cursor and Antigravity; `TC-0005-55` names it (`0005-agent-harness-test-plan.md:76`); the `F-HRN-179` note names it and the feature stays `failing` (`docs/features.json:122-134`) |
| `R3-REC-04` | `REC` | `Fixed`: verified | `TC-0005-56` control (2) names `docs/engineering/reviews-notes.md`, the input of `tools/md-lint/test/dupes.test.ts:224` and `:256`; `TC-0005-55` limits its CRLF clause to the Codex inputs of control (4), matching `agent-write-perms.test.ts:353` and `:390` |
| `R3-REC-05` | `REC` | `Fixed`: verified | (1) `rfcs/0005-agent-harness.md:35-45` names the Motivation sentence and the moves; `REF-0005-09` holds eleven moved Alternatives entries (`0005-agent-harness-reference.md:571-618`). (2) `:1490-1500` cites research 7141-13 and 7141-14, which say what the entry attributes to them; its statement for the other three harnesses holds (see `REV-0005-02`). (3) `:1517-1519` states the drawback |
| `R3-REC-06` | `REC` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1626-1627` and `:1495-1497`; the backstop matches `lefthook.yml` and `.github/workflows/ci.yml` |
| `R3-REC-07` | `REC` | `Fixed`: partly verified, stays open | `rfcs/0005-agent-harness.md:191` names the exemption and matches `pr-review-check.ts:311` and `:327`; the cited `D8326-006` and `REQ-PRC-133` do not grant it and RFC-0008 `REQ-BLD-055` excludes it (see `R3-REC-07` under Pass 0) |

**Open totals and the deadlock breaker (`REQ-GOV-023`).** Per RFC,
`openTotal = OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK`: Round 1 held
14, Round 2 held 13, Round 3 held 11 and Round 4 holds 3 (0 + 0 + 3), so
every transition strictly decreases. `R1-OBJ-06`, open at Round
`origin + 2` in Round 3, is settled by ruling under `D2f16-023` and its
ruled change verifies, so the origin rule does not trip. No finding open
now is at Round `origin + 2`: `R3-REC-07` has origin Round 3, and
`R4-REC-01` and `R4-REC-02` have origin Round 4. The loop continues with
`VERDICT: fail`. Round 5 is the ceiling; each of the three open
recommendations closes with a short text edit or a written answer in the
ledger.

## REV-0005-05: Verification evidence

- `git rev-parse HEAD` in the reviewed worktree returned the pinned SHA;
  `git status --short` was empty before dispatch, after the five passes and
  before this report was written.
- `git log a93ae29d..aef78a0e` with parents: seven single-parent commits and
  one merge (`22d9cdbb`) whose second parent is `origin/main` `be0779c3`.
- `git diff origin/main...aef78a0e -- rfcs/0005-agent-harness.md`: the
  requirement-table lines are three additions (`REQ-HRN-183`, `184`, `185`).
- `git show origin/main:agents/skills/rfc-reviewer/SKILL.md` and
  `origin/main:agents/profiles/rfc-reviewer.md` supplied the rubric and
  profile (`REQ-HRN-181`).
- `npm run agents:sync -- --check`: exit 0 ("check clean"; always-loaded
  totals 32,739, 32,975 and 32,417 of 36,000).
- Orchestrator spot-checks of pass claims, confirmed on disk:
  `docs/decisions.md:423`, `:462` and `:463`; RFC-0015 `REQ-PRC-133`;
  `rfcs/0008-repository-build-release.md:425` and `:1601-1627`;
  `tools/md-lint/src/pr-review-check.ts:296-331`;
  `tools/agent-sync/src/sync.ts:2145-2235`;
  `tools/repo-check/src/doc-refs.ts:3083-3141`; the string citations in
  `tools/agent-sync/test/codex-native.test.ts:37`,
  `harness-matrix.test.ts:32`, `:44`, `:56` and
  `fixtures/codex-doc-reviewer.golden.toml:4`; `readonly` values in
  `origin/main` `sync.ts`; `docs/research/40ff-1-agy-mech-mechanisms.md:181`
  and `docs/research/2882-39-codex-native.md:76-80`;
  `docs/engineering/context-profiles.md:11` and `:214`;
  `docs/engineering/reviews/README.md:46-52`;
  `agents/skills/rfc-reviewer/SKILL.md:112-117`;
  `docs/engineering/rfcs/0005-agent-harness-test-plan.md:76-78`.
- Clean items confirmed: `Versions:` holds two inline entries and the
  archive pointer, with `v1.33` archived as written (`REQ-GOV-016`); the
  text moved to `REF-0005-02` and `REF-0005-09` holds no requirement or
  failure action and each move left a pointer; `code-agent` `harness` room
  is 10,418, above the 5,000 revisit figure; the four generated trees
  satisfy the `REQ-HRN-183` fields for all five roles; every negative
  control of `TC-0005-55` to `57` has a test with the named input; the
  feature listing `REQ-HRN-183` to `185` stays `failing`; RFC-0004 T16 says
  what the RFC attributes to it; the Round 4 delta holds no home path or
  personal address (`P11`).
- Pass-worker transcripts: five workers, zero compactions, zero file-write
  tool calls, zero git mutations.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
