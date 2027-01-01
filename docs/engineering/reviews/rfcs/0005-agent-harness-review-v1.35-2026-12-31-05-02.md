# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0005-agent-harness.md (v1.35, origin/main c5e9107...a93ae29d, #426)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 1
RISKS: 5 (3 resolved, 2 unresolved)
RECOMMENDATIONS: 13 (6 resolved, 7 unresolved)
UNRESOLVED-FEEDBACK: 9
DISPOSITION-LEDGER: incomplete
BLOCKING: R1-OBJ-06 (open at Round origin + 2, REQ-GOV-023 halt: rollback steps 1 to 3 still do not reach step 4's exit 0, because the prompt-boundary part of the --check invariant added this round is neither inverted nor retargeted and tools/agent-sync/test/sync.test.ts is unnamed); R3-COR-01 (REQ-HRN-183 prompt-boundary failure clause is not determinate: the row requires the citation that marks the write boundary, the check accepts the token anywhere in the prompt body, and the row is silent on frontmatter and on plain sync failing)
EVIDENCE: base origin/main c5e9107 agents/prompts/rfc-reviewer.md, agents/profiles/rfc-reviewer.md and agents/skills/rfc-reviewer/SKILL.md (REQ-HRN-181; RRR-TEMPLATE.md absent at base, pinned copy used, partial bootstrap); pinned a93ae29da6a79785f64a11eb75d27f5445455a8ab097048abb89b0bce2362f0d; delta commits 53208975, df063ad5, 03efa024, 7b3390b2, a93ae29d are linear on 9a2ddc82 with no squash or force-push since Round 2; branch was rebased after Round 1 (Round 1 pinned 7b70e668, since rewritten), so the full diff origin/main...a93ae29d was re-verified (REQ-GOV-024): requirement table shows three added rows REQ-HRN-183 to 185 and zero changed or removed rows; rfcs/0005-agent-harness.md, docs/engineering/rfcs/0005-agent-harness-{test-plan,reference,history}.md, docs/engineering/context-profiles.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, agents/prompts/{code-reviewer,compliance-verifier,doc-reviewer,issue-writer,rfc-reviewer}.md, agents/profiles/{rfc-reviewer,code-reviewer,compliance-verifier}.md, agents/skills/rfc-reviewer/SKILL.md, tools/agent-sync/src/sync.ts, tools/agent-sync/test/{agent-write-perms,sync}.test.ts, tools/md-lint/src/{generated,dupes,pr-review-check}.ts, tools/md-lint/test/{dupes,doc-review-exempt}.test.ts, package.json, lefthook.yml, .github/workflows/ci.yml, AGENTS.md, opencode.jsonc, rfcs/README.md, docs/features.json, docs/traceability.md, docs/decisions.md (D2f16-017, D8efc-002, D8efc-004, D1062-001, D1062-006, D2432-008, D7141-041, D7141-049, D40ff-008), RFC-0000 REQ-GOV-020, 022, 023, 024, 027, 029, 034, RFC-0004 T15 and T16, issues #216, #219, #244, #431, #475, #476; npm run agents:sync -- --check exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-05-02.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-05-02.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `a93ae29da6a79785f64a11eb75d27f5445455a8ab097048abb89b0bce2362f0d`, base
  `origin/main` `c5e9107`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --short` was empty before dispatch and after every pass. The
  five delta commits since the Round 2 reports (`9a2ddc82`) form one linear
  chain: `53208975` (decision `D2f16-017`), `df063ad5` (specification),
  `03efa024` and `7b3390b2` (failing tests), `a93ae29d` (implementation).
  Because the branch was rebased after Round 1, this round again read the
  full diff `origin/main...a93ae29d` (`REQ-GOV-024`).
- **Base-commit reviewer sources (`REQ-HRN-181`):** the orchestrator ran the
  `origin/main` role prompt, skill and profile. `RRR-TEMPLATE.md` is absent
  at `origin/main`, so the pinned copy supplies the report schema (partial
  bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`. Pass 0 ran first and returned
  localized findings, so Passes 1 to 4 ran concurrently with no shared
  context and without the Pass 0 result. The harness offers no `research`
  worker type; each pass ran as a general-purpose worker under read-only
  instructions. Transcript checks show zero file-write tool calls, zero git
  mutations and zero compactions in all five. No retry was needed.
- **Targeting:** each pass verified its assigned open findings against the
  author's Disposition Ledger and read the Round 3 delta of the text and code
  this pull request changes.
- **Duplicates merged (27 raw items -> 9 new findings, 2 earlier IDs kept
  open):**
  - Pass 0, Pass 2, Pass 3 and Pass 4 each reported, independently, that the
    rollback cannot reach its step 4 since the prompt-boundary check landed
    -> open remainder of `R1-OBJ-06`, with the Pass 3 points on
    `sync.test.ts` and the Codex branch.
  - Pass 0 oracle determinacy + Pass 2 underspecified oracle + Pass 3
    assurance overstatement -> `R3-COR-01`.
  - Pass 3 template rerun gap + Pass 4 missing revert-report duty -> open
    remainder of `R2-RISK-02`.
  - Pass 0 `sandbox_mode` edges + Pass 2 and Pass 4 narrower test helper +
    Pass 2 sibling path predicate -> `R3-REC-01`.
  - Pass 4 test-plan input name + CRLF coverage -> `R3-REC-04`.
  - Pass 1 version entry, status sources and missing drawback ->
    `R3-REC-05`.
  - Pass 3 backstop strength + Alternatives sentence -> `R3-REC-06`.
- **Classification (`REQ-GOV-022`):**
  - The rollback gap arrived as a new correction from three passes and as an
    ambiguity from Pass 3. It is recorded under `R1-OBJ-06`: that finding's
    defect is "the rollback procedure cannot be carried out as written", its
    Round 2 resolution condition asks for "the removal or inversion of the
    --check invariant", and at the pinned SHA that invariant has a second
    part (the role-prompt check) which the procedure does not touch. The
    other reading, a new Round 3 correction on a clause the author met as it
    stood in Round 2, is stated in `REV-0005-04` for the ruling.
  - The prompt-boundary oracle arrived as a correction, a recommendation and
    a risk; it is a correction because two test authors derive different
    failing tests from the row (`REQ-GOV-020`).
  - The Pass 0 report that `REQ-HRN-185` leaves the release-tool progress
    rotation exemption without a governing requirement arrived as a partial
    verification of `R2-COR-02`. The row now uses the wording the Round 2
    condition offered, and the exemption predates this pull request
    (`origin/main` `pr-review-check.ts:293`), so `R2-COR-02` verifies and the
    gap is `R3-REC-07`.
- **Cross-pass conflict resolved on disk:** Pass 4 held that `check:refs`
  runs inside `npm run check`; Pass 3 held that it does not. `package.json:18`
  lists no `check:refs` step, so the `R1-OBJ-06` evidence rests on the
  `agents:sync` failure alone.
- **Routed to `doc-reviewer` (not findings):** `TC-0005-55` positive says
  "set to `read-only`" where the row says "whose value holds"
  (`0005-agent-harness-test-plan.md:76`), and lists control (8) before (7);
  `TC-0005-57` control (5) says the run names `AGENTS.md` where the finding
  names the unnormalized path; link text `TC-0005-55` on a `#tc-0005-01`
  anchor (`rfcs/0005-agent-harness.md:1438`); the pointer at `:1510-1514`
  omits the moved Bugbot entry from its topic list; "each generated
  reviewer" (`:99`) where `D8efc-002` covers every generated agent type; the
  `REF-0005-09` subtitle (`0005-agent-harness-reference.md:369`); "the
  `tools/agent-sync` tests" names no command (`:1635`); "fails open on a
  crash or timeout" could add "non-zero exit" (`:1592`).
- **Ledger notes outside the RFC:** the ledger's "twelve Alternatives
  entries" moved is eleven on disk; its `R2-REC-02` line reference is off by
  one. Neither changes a verdict.

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R3-COR-01] Pass 0 | rfcs/0005-agent-harness.md:206,1432-1435; docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; tools/agent-sync/src/sync.ts:1864,2146-2170,2227-2235; tools/agent-sync/test/agent-write-perms.test.ts:243-244 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029, D40ff-008, D1062-006, P8
Finding: [ears] [ambiguity] The prompt-boundary failure clause added this round does not determine its test oracle. (1) The row fails a prompt that "lacks the REQ-HRN-183 citation that marks its write boundary"; the check passes when the token appears anywhere in the prompt body, a version-history line included, and never looks at the boundary sentence. (2) Neither the row, Design nor TC-0005-55 says the YAML frontmatter is excluded; the check strips it and the real-repository positive test does not, so the two oracles in this pull request differ. (3) The row and TC-0005-55 state only that `npm run agents:sync -- --check` exits non-zero; the check is a source error, so plain `npm run agents:sync` also fails and writes nothing. Design ":1434 fails on a role prompt that lacks its boundary statement" claims more than a token test delivers, and the prompt is the only Codex restriction.
Evidence: sync.ts:2154-2157 strips frontmatter and collapses whitespace, :2159 `text.includes('REQ-HRN-183')`; agents/prompts/doc-reviewer.md:15 (version entry) cites the ID, so deleting the boundary bullet at :106-107 leaves --check passing with no write boundary in the prompt; agents/prompts/code-reviewer.md:19 and :23 (version entry) satisfy both tests alone; agent-write-perms.test.ts:243 reads the whole file; sync.ts:1864 pushes the defects into source errors and :2227-2235 returns before either mode runs; TC-0005-55 control (8) removes "its citation" without saying what happens when another occurrence remains.
Resolution condition: Either (a) REQ-HRN-183, Design :1432-1435 and TC-0005-55 state the oracle the code uses (the prompt body after its YAML frontmatter holds `REQ-HRN-183` and one sentence in which `git add`, `commit` and `push` precede "calling session"; both `npm run agents:sync` and `npm run agents:sync -- --check` exit non-zero and write nothing), or (b) the check requires the citation in the boundary statement (for example by skipping version entries) with a TC-0005-55 control in which the citation survives only in a version entry and the run fails. In both cases the real-repository test reads the prompt the way the check does.
```

```text
[R3-REC-07] Pass 0 | rfcs/0005-agent-harness.md:208 (ripple: tools/md-lint/src/pr-review-check.ts:296-300,311,327) | Authority: RFC-0005 REQ-HRN-016, REQ-HRN-185, RFC-0000 REQ-GOV-020
Finding: [late-catch] REQ-HRN-185 bounds its stays-listed set by what "REQ-HRN-016 or another active requirement" already exempts. The code also exempts docs/progress.md and docs/progress-history/YYYY-MM.md in a release-tool pull request that changes only those files, and no active requirement grants that exemption, so the row read literally keeps those files listed while the code exempts them. The exemption is on origin/main and unchanged here.
Evidence: pr-review-check.ts:311 and :327; REQ-HRN-016 (rfcs/0005-agent-harness.md:139) names generated files and the release-tool CHANGELOG.md only; the same lines stand at origin/main pr-review-check.ts:293 and :308.
Resolution condition: The row or Design names the release-tool progress rotation exemption with its authority, or a tracked issue owns giving that exemption a requirement, or the ledger answers why the present wording suffices.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R3-REC-05] Pass 1 | rfcs/0005-agent-harness.md:24-42,1525-1532,1544-1551 | Authority: RFC-0000 REQ-GOV-016, rfcs/TEMPLATE.md (## Alternatives), P8
Finding: Three record-keeping gaps in text this delta wrote. (1) The v1.35 entry says it "moves history and research context" to REF-0005-07 to 09; it does not say that eleven Alternatives entries weighed before v1.35 and the Antigravity allowlist history left the RFC, nor that Motivation gained a sentence. (2) The PreToolUse entry states each harness's status without a source, and says "unverified on Claude Code" although research 7141-13 records vendor documentation of `agent_type` in hook input inside subagents (documented, not probed). (3) The REQ-HRN-185 entry gives Do Nothing, a rejected wider option and a trigger, and names no drawback of the chosen exemption (persisted records receive no doc-review verdict), unlike the REQ-HRN-183 and 184 entries.
Evidence: diff 9a2ddc82..a93ae29d removes the eleven entries and adds docs/engineering/rfcs/0005-agent-harness-reference.md:533-582; docs/research/7141-13-claude-mech-mechanisms.md:125-128; rfcs/0005-agent-harness.md:1544-1551 holds no drawback clause.
Resolution condition: The v1.35 entry names the move; the PreToolUse entry cites its evidence per harness; the REQ-HRN-185 entry states one drawback. An `Answered` disposition with rationale closes any part.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R3-RISK-01] Pass 2 | agents/profiles/rfc-reviewer.md:4-8; docs/engineering/context-profiles.md:11,155 (ripple: rfcs/0005-agent-harness.md:656,670-678) | Authority: P22, RFC-0005 REQ-HRN-254, D8326-003
Finding: This pull request leaves the `rfc-reviewer` profile 3,257 characters of room under its 360,000 budget for its largest RFC resolution, down from 42,612 at origin/main and 5,910 at Round 2. The causes are the new read-in-full of RRR-TEMPLATE.md and growth in RFC-0000 and the skill. REQ-HRN-254 fails `npm run agents:sync` when a resolution passes its budget, so about 3,300 more characters in RFC-0000, RRR-TEMPLATE.md, the skill or RFC-0008 fail `npm run check` for every branch. The RFC records this kind of risk for `code-agent` `harness` (:670-678) and not for `rfc-reviewer`.
Evidence: context-profiles.md:11 `rfc-reviewer | 356743 (max RFC) | 360000 | 3257`; origin/main context-profiles.md line 11 gives 317388 and 42612.
Resolution condition: A mitigation restores room (for example a section-scoped template or RFC-0000 entry in the profile), or a residual risk is recorded in the RFC with owner and revisit trigger (for example room under a stated figure, or the next change to RFC-0000, RRR-TEMPLATE.md or RFC-0008).
```

```text
[R3-REC-01] Pass 2 | tools/agent-sync/src/sync.ts:2207-2211; tools/agent-sync/test/agent-write-perms.test.ts:153,237-247; tools/md-lint/src/generated.ts:68-72; tools/md-lint/src/pr-review-check.ts:310,319 | Authority: RFC-0005 REQ-HRN-183, REQ-HRN-185, REQ-HRN-016, engineering
Finding: Implementation edges for the code review of this pull request. (1) The Codex check and the row differ at the margins: the check reads the rest of the line, so a trailing comment holding `read-only` fails; it does not decode TOML escapes and does not see a key inside an inline table. Generated TOML holds no `sandbox_mode`, so practical exposure is nil. (2) The real-repository unit test, which the RFC names as the pull request CI half of the Codex compensating control, rejects only the bare key with a double-quoted value and never runs the check on the repository. (3) The `..` normalization added for `isPersistedReviewRecordPath` does not cover `isGeneratedMarkdownPath` on the same line, so under `--files` a path such as .claude/agents/../../AGENTS.md is reported exempt (git name lists under `--range` are canonical).
Evidence: sync.ts:2207 regex and :2208 `includes('read-only')`; agent-write-perms.test.ts:153 `/sandbox_mode\s*=\s*"read-only"/i`; generated.ts:69-71 prefix match without `path.posix.normalize`.
Resolution condition: Each edge is fixed with a control, or the ledger answers it or defers it to a tracked issue.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R1-OBJ-06] Pass 3 | rfcs/0005-agent-harness.md:1615-1636 (ripple: tools/agent-sync/src/sync.ts:1864,2146-2170,2204-2212,2227-2235; tools/agent-sync/test/sync.test.ts:409,876,888,894,1654-1667,3489) | Authority: D2432-008, D40ff-008, P24, RFC-0005 REQ-HRN-183
Finding: Still open on its Round 2 clause "the removal or inversion of the --check invariant under the new requirement ID"; the per-harness restoring changes, the sentences to revert, the retest commands, the trigger and the Codex field agreement all verify. The rollback still cannot be carried out as written. Step 2 inverts only `subagentWritePermissionDefect`. Since this round the REQ-HRN-183 invariant has a second part, `promptBoundaryDefects`, which requires the literal `REQ-HRN-183` and the calling-session statement in every generated role's prompt and fails both `npm run agents:sync` and `--check` as a source error. Step 3 reverts the write sentences that carry those statements, and the rollback lands under a new ID that supersedes REQ-HRN-183, so step 4's first command exits non-zero. Two smaller gaps in the same steps: step 2 names agent-write-perms.test.ts only, while sync.test.ts asserts writable frontmatter for the affected roles; and "requires the fields it rejects today" read literally would make the Codex branch require a read-only `sandbox_mode` that step 1 says is not set.
Evidence: rfcs/0005-agent-harness.md:1627-1629 (step 2 names one function and one test file), :1630-1633 (step 3), :1634-1636 (step 4 "each exits 0"); sync.ts:2159 and :2164 literal tests, :1864 call for every role, :2227-2235 early return in both modes; `git grep promptBoundaryDefects 9a2ddc82` finds nothing, so the check is new in this round; origin/main prompts hold no calling-session statement; sync.test.ts:409, :888, :894, :1667, :3489 assert `readonly: false` and :876, :1654 assert no `disallowedTools`.
Resolution condition: The rollback names `promptBoundaryDefects` and its control (8) test and says to retarget its citation to the superseding ID or retire the check; names tools/agent-sync/test/sync.test.ts beside agent-write-perms.test.ts; says the Codex branch of `subagentWritePermissionDefect` stays as it is; and step 3 says which statement the reverted prompts carry and under which ID. Following steps 1 to 3 as written then lets every command of step 4 exit 0.
```

```text
[R2-RISK-02] Pass 3 | docs/engineering/reviews/RRR-TEMPLATE.md:222-227; docs/engineering/reviews/README.md:44-48 (ripple: rfcs/0005-agent-harness.md:1596-1604,1643-1646) | Authority: D2432-008, D40ff-008, P17, RFC-0005 REQ-HRN-183
Finding: Still open in part. The template step 3 and the README now run `git status --porcelain` over the whole tree and revert every change other than the assigned report paths, and the code-reviewer and compliance-verifier prompts point the caller to the check; those parts verify. The clause "fail the step until a rerun" is not carried: the template requires a rerun only when a run changed a committed report, so after a stray write to rfcs/, agents/, tools/ or .github/ is reverted, that run's report is kept and step 4 commits it. RFC-0005 says the caller reverts the path, reports it and treats the review step as failed until the reviewer reruns, and its residual-risk trigger depends on the calling session reporting each revert in its hand-back; neither duty appears in the workflow callers follow. The template and README also name `git status --porcelain` alone where the RFC and the skill add `git diff --stat`.
Evidence: RRR-TEMPLATE.md:224-227 "restores a changed committed report ... and repeats that run at a later-minute path"; rfcs/0005-agent-harness.md:1598-1600 and :1644-1646; no "hand-back", "report" or "issue" wording for reverts in RRR-TEMPLATE.md:222-227 or README.md:44-48.
Resolution condition: Step 3 (and the README pointer) treat any reverted change outside the assigned paths as a failed run: the caller lists the reverted paths in its hand-back, removes that run's report and reruns at a later-minute path, and the check's commands agree across the RFC, template, README and skill; or a residual risk is recorded with owner and revisit trigger.
```

```text
[R3-REC-06] Pass 3 | rfcs/0005-agent-harness.md:1527-1528,1639-1643 | Authority: D2432-008, RFC-0004 T16, P8, P14
Finding: Two statements about the write-scope check are stronger than the blind spots recorded beside them. (1) The backstop sentence names the `pre-commit` guard, `pre-push` `npm run check` and pull request CI as equals, but a write under .git/ (a hook file or `core.hooksPath`) can switch off the two local ones, leaving pull request CI as the independent backstop; a reviewer's own commit is cheap to detect by comparing `git rev-parse HEAD` before and after dispatch. (2) The Alternatives sentence "the write-scope check works on all five harnesses at the point where writes become commits" does not mention the blind spots the Security section now records, a reviewer's own commit among them.
Evidence: :1641-1643 against :1639-1641; :1527-1528.
Resolution condition: The backstop sentence says which control is independent for .git/ writes (or the check adds a HEAD comparison), and :1527-1528 points to the recorded blind spots; or the ledger answers with rationale.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R3-REC-02] Pass 4 | rfcs/0005-agent-harness.md:1655-1656 (ripple: issue #244) | Authority: P14, D7141-095, D2432-008
Finding: The RFC says `agents:sync -- --check` and `audit:reviews` join pull request CI under #244. The issue's checklist names `audit:reviews` only, and one of its two stated fixes (leak checks around `npm test`) would close it without running `agents:sync -- --check` in pull request CI; the other fix (a `check` job running `npm run check`) would cover both.
Evidence: #244 is open; its checklist line names `npm run audit:reviews`; package.json:18 runs both commands inside `check`; no workflow step runs either.
Resolution condition: #244 gains a definition-of-done line for `npm run agents:sync -- --check` in Linux pull request CI, or :1655-1656 ties the claim to the `check` job that runs `npm run check`; or the ledger answers.
```

```text
[R3-REC-03] Pass 4 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; docs/features.json:120-134 | Authority: P8, P24, RFC-0014, D2432-008
Finding: The live [environment] criterion of TC-0005-55 has owners for Codex (#216, #431), OpenCode (#431) and the code and compliance records (#476), and none for the Claude Code, Cursor and Antigravity write-qualification runs. The feature that lists REQ-HRN-183 stays `failing`, which is correct, and its note names no issue for that live proof.
Evidence: `git grep REQ-HRN-183` over tools/harness-eval, fixtures and docs/engineering/harness-matrix.md finds nothing; docs/features.json:124 `failing`.
Resolution condition: TC-0005-55 or the feature note names an owner issue and trigger for live write qualification on Claude Code, Cursor and Antigravity; or the ledger defers it to a tracked issue.
```

```text
[R3-REC-04] Pass 4 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:76,77; tools/md-lint/test/dupes.test.ts:222-227; tools/agent-sync/test/agent-write-perms.test.ts:199-234,318,355 | Authority: P8, P4, RFC-0000 REQ-GOV-029, D8326-010
Finding: Two places where the test plan and the tests name different inputs. (1) TC-0005-56 control (2) names docs/engineering/reviews-other/a.md; the dupes test uses docs/engineering/reviews-notes.md and no dupes test uses reviews-other. (2) TC-0005-55 says CRLF generated files give the same verdicts as LF; CRLF variants exist for the Codex forms only, not for controls (1) to (3), although the check normalizes CRLF for all four harnesses.
Evidence: `git grep reviews-other -- tools` finds tools/md-lint/test/doc-review-exempt.test.ts:26 only; CRLF cases at agent-write-perms.test.ts:318 and :355; sync.ts:2173.
Resolution condition: The test plan and tests name the same inputs for TC-0005-56 control (2), and the CRLF clause is either tested for controls (1) to (3) or limited to Codex; or the ledger answers.
```

## REV-0005-04: Disposition Ledger

Audit of the author's ledger for the 13 findings Round 2 left open, each
checked on disk at `a93ae29d`. Eleven entries verify. `R1-OBJ-06` and
`R2-RISK-02` claim `Fixed` and verify only in part, so the ledger is
`incomplete`. No entry is missing, and no entry breaches `P11`.

The author edited branch-only rows `REQ-HRN-183` and `REQ-HRN-185` in place
and added no ID, citing `D2f16-017`. That decision is committed at the
pinned SHA (`docs/decisions.md:458`, `REQ-GOV-034`) and agrees with RFC-0000
`REQ-GOV-027` (adoption at squash-merge) and `D7141-041` (IDs freeze once
Accepted): no `REQ-HRN-183` to `185` row exists on `origin/main`, and the
requirement-table diff `origin/main...a93ae29d` shows three added rows and
zero changed or removed rows. This review raises no finding against that
reading.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-06` | `OBJ` | `Fixed`: not verified, stays open | `rfcs/0005-agent-harness.md:1615-1636` now gives the trigger, the restoring change per harness (`sync.ts:1893`, `:1910`, tools lists; Codex stated as prompt-only), the sentences to revert and the retest commands, and `:1647-1649` agrees with the row on the Codex field. The inversion of the `--check` invariant covers `subagentWritePermissionDefect` only; `promptBoundaryDefects` (`sync.ts:1864`, `:2153-2170`) still fails step 4 (see `R1-OBJ-06` under Pass 3) |
| `R1-RISK-01` | `RISK` | `Residual risk recorded`: verified | Owner `#431`, trigger and section at `rfcs/0005-agent-harness.md:1440-1450`. Each statement holds on disk: `AGENTS.md:49-51` links the `doc-reviewer` and `compliance-verifier` prompts only; `opencode.jsonc` `instructions` loads RFC-0000, which links `RRR-TEMPLATE.md`, and nothing it loads links the `rfc-reviewer` or `code-reviewer` prompt; all five prompts carry a boundary; the caller names the path in the launch instruction |
| `R2-COR-01` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:206` carries the prompt failure clause and reads "carries a restricting field named in this row"; `agents/prompts/doc-reviewer.md:106-109` and `agents/prompts/issue-writer.md:26-28`; `TC-0005-55` control (8) at `0005-agent-harness-test-plan.md:76`; `tools/agent-sync/test/agent-write-perms.test.ts:237-302` reads the real prompts of all five roles (oracle follow-up in `R3-COR-01`) |
| `R2-COR-02` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:208` bounds the stays-listed set by `REQ-HRN-016` "or another active requirement", the wording the Round 2 condition offered, which covers `pr-review-check.ts:319` and `:323` (the base-text rotation exemption at `:327` is `R3-REC-07`) |
| `R2-COR-03` | `COR` | `Fixed`: verified | `0005-agent-harness-test-plan.md:76` states a live criterion per role; `:78` limits the `check:review` positive to `rfcs/` until `#476` and names `tools/md-lint/test/doc-review-exempt.test.ts` (tests at `:44`, `:61`, `:78`, `:104`) with `--files` and `--doc-only` (`pr-review-check.ts:1147`, `:1174`); `rfcs/0005-agent-harness.md:1435-1438` |
| `R2-COR-04` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1308-1311`, `:1411-1414` and `TC-0005-04` (`0005-agent-harness-test-plan.md:25`) name both permitted writes and agree with `agents/prompts/code-reviewer.md:11-16`, `:258-264` and the row |
| `R2-RISK-01` | `RISK` | `Residual risk recorded`: verified | Owner session commander, blind spots, backstop and three revisit triggers at `rfcs/0005-agent-harness.md:1638-1647`; `:1585-1595` says "reduce the exposure" and qualifies hooks per harness; `#219`, `#216` and `#431` are open and say what the text attributes to them (wording follow-up in `R3-REC-06`) |
| `R2-RISK-02` | `RISK` | `Fixed`: partly verified, stays open | Whole-tree check and revert at `RRR-TEMPLATE.md:222-224` and `README.md:44-48`; prompt pointers at `agents/prompts/code-reviewer.md:264-267` and `agents/prompts/compliance-verifier.md:323-326`; `rfcs/0005-agent-harness.md:1602-1604`. The "fail the step until a rerun" clause and the revert report are not carried (see `R2-RISK-02` under Pass 3) |
| `R2-REC-01` | `REC` | `Adopted`: verified | `agents/profiles/code-reviewer.md:3`, `:26-28` and `agents/profiles/compliance-verifier.md:3`, `:18-20`; no "independent read-only" remains in the profiles or the four generated trees |
| `R2-REC-02` | `REC` | `Adopted`: verified | `rfcs/0005-agent-harness.md:1536-1543` rests on the `D8efc-002` glob (`docs/decisions.md:442`) with one owner-bound trigger; `:1525-1532` names all five harnesses and each one's status (source follow-up in `R3-REC-05`) |
| `R2-REC-03` | `REC` | `Adopted`: verified | `rfcs/0005-agent-harness.md:99-102`; the attribution matches `D8efc-002` and `D8efc-004` |
| `R2-REC-04` | `REC` | `Adopted` (edges 1, 2, 4) and `Deferred` (edge 3): verified | Edge 1: `sync.ts:2204-2213` and tests at `agent-write-perms.test.ts:304-368`. Edge 2: `generated.ts:83-86` and `doc-review-exempt.test.ts:104-145`. Edge 4: `dupes.test.ts:218-228`. Edge 3: `#244` is open, lists `audit:reviews`, and `rfcs/0005-agent-harness.md:1655-1656` cites it |
| `R2-REC-05` | `REC` | `Adopted`: verified | The RFC-0004 amendment promise is gone and `:1584` cites T16; `:1644-1646` names where a revert is reported; `:1652-1656` says where the invariant runs, which matches `package.json:18`, `lefthook.yml:17-20` and `.github/workflows/ci.yml:130`; `:1605-1607` (follow-ups in `R3-REC-02` and under `R2-RISK-02`) |

**Open totals and the deadlock breaker (`REQ-GOV-023`).** Per RFC,
`openTotal = OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK`: Round 1 held 14
(6 + 5 + 3), Round 2 held 13 (1 + 4 + 8) and Round 3 holds 11 (1 + 1 + 9), so
each transition strictly decreases and the non-decrease rule does not trip.
The origin rule does: `R1-OBJ-06` has origin Round 1 and is open at Round 3,
which is Round `origin + 2`, so the loop halts with `VERDICT: needs-author`.
`R1-RISK-01`, the other Round 1 ID that reached this round, is resolved.

**Escalation.** The author records the question below in
`## Unresolved questions` and raises it to the session commander
(`D7141-071`); after the ruling the ledger records `R1-OBJ-06` as `Ruled` or
`Fixed` and review reruns.

- Question: does the prompt-boundary gap in the rollback belong to
  `R1-OBJ-06` (this report's reading: the finding is "the rollback cannot be
  carried out as written" and its condition asks for the inversion of the
  `--check` invariant, which now has a part the procedure leaves in force),
  or is it a new Round 3 correction on a clause the author met as the
  invariant stood in Round 2?
- Suggested resolution: under either reading the repair is the same short
  edit to rollback steps 2 and 3 named in the `R1-OBJ-06` resolution
  condition, with no design trade-off to decide. The session commander rules
  that the author applies it together with the answers to `R3-COR-01` and
  the open feedback, and that Round 4 verifies it on disk.

## REV-0005-05: Verification evidence

- `git rev-parse HEAD` in the reviewed worktree returned the pinned SHA;
  `git status --short` was empty before dispatch, after the five passes and
  before this report was written.
- `git log 9a2ddc82..a93ae29d` shows five commits, each with one parent, the
  first on `9a2ddc82`: no squash or force-push since Round 2.
- `git diff origin/main...a93ae29d -- rfcs/0005-agent-harness.md` read for
  the full-diff check; its requirement-table lines are three additions
  (`REQ-HRN-183`, `184`, `185`).
- `git show origin/main:agents/skills/rfc-reviewer/SKILL.md` and
  `origin/main:agents/profiles/rfc-reviewer.md` supplied the rubric and
  profile (`REQ-HRN-181`).
- `npm run agents:sync -- --check`: exit 0 ("check clean"; always-loaded
  totals 32,747, 32,983 and 32,425 of 36,000).
- Orchestrator spot-checks of pass claims, confirmed on disk:
  `tools/agent-sync/src/sync.ts:2145-2215` (both parts of the invariant),
  `:1864`, `:1893`, `:1910` and `:2227-2235`; `package.json:18` (no
  `check:refs` step; `agents:sync -- --check` and `audit:reviews` present);
  `tools/md-lint/src/pr-review-check.ts:296-331` and the same exemption at
  `origin/main`; citations at `agents/prompts/doc-reviewer.md:15`, `:106`,
  `:109`, `agents/prompts/code-reviewer.md:15-23` and
  `agents/prompts/issue-writer.md:26-28`;
  `tools/agent-sync/test/agent-write-perms.test.ts:153`, `:243-244`;
  `tools/agent-sync/test/sync.test.ts` writable-frontmatter assertions;
  `docs/engineering/context-profiles.md:11` and `:214`;
  `docs/engineering/reviews/RRR-TEMPLATE.md:222-227`.
- Clean items confirmed: `Versions:` holds three inline entries with `v1.32`
  archived as written (`REQ-GOV-016`); the text moved to `REF-0005-09`
  matches what the RFC dropped and holds no requirement or failure action,
  and both pointers resolve; `code-agent` `harness` room is 10,252, above
  the 5,000 revisit figure of the residual-risk paragraph; every `D*` ID the
  changed text cites exists at the pinned SHA (`REQ-GOV-034`); the four
  generated trees satisfy the `REQ-HRN-183` fields for all five roles and
  mirror their sources; `rfcs/README.md:123` covers `185` and reserves `186`
  to `191` for `#475`; the feature listing `REQ-HRN-183` to `185` stays
  `failing`; the Round 3 delta holds no home path or personal address
  (`P11`).
- Author disclosures weighed: `isDupesExempt` keeps a parent-segment edge
  that no caller can reach, because `lint:dupes` walks directory entries and
  accepts no path list (accepted as recorded); the prompt check reading the
  body after frontmatter and failing both sync modes is `R3-COR-01`; the
  `sandbox_mode` matching is `R3-REC-01`.
- Pass-worker transcripts: five workers, zero compactions, zero file-write
  tool calls, zero git mutations.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
