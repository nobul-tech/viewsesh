# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.35, origin/main c5e9107...fe87965b, #426)
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 4
RISKS: 4 (1 resolved, 3 unresolved)
RECOMMENDATIONS: 6 (1 resolved, 5 unresolved)
UNRESOLVED-FEEDBACK: 8
DISPOSITION-LEDGER: incomplete
BLOCKING: R1-OBJ-06 (rollback procedure not executable as written: Antigravity and Codex steps missing, REQ-HRN-183 --check invariant rejects the restored fields); R2-COR-01 (REQ-HRN-183 prompt-boundary obligation has no failure clause or negative control and two role prompts lack it; failure clause broader than the check); R2-COR-02 (REQ-HRN-185 stays-listed scope contradicts REQ-HRN-016 exemptions); R2-COR-03 (TC-0005-55 live criterion covers one role of five; TC-0005-57 positives and test file inaccurate); R2-COR-04 (Design REQ-HRN-045 narrowing names a path the reviewer may not write before #476)
EVIDENCE: base origin/main c5e9107 agents/{prompts,profiles}/rfc-reviewer.md and agents/skills/rfc-reviewer/SKILL.md (REQ-HRN-181; RRR-TEMPLATE.md absent at base, pinned copy used, partial bootstrap); pinned fe87965b50ec2a72a646b47b48372d0fb9ae6f8f543f40b6c111b9ec1f74dc30; branch rebased after Round 1 (Round 1 pinned 7b70e668, since rewritten), full diff origin/main...fe87965b re-verified (REQ-GOV-024), delta commits 65460aa1, c6a66e55, fe87965b; rfcs/0005-agent-harness.md, docs/engineering/rfcs/0005-agent-harness-{test-plan,reference,history}.md, docs/engineering/context-profiles.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, agents/prompts/{code-reviewer,compliance-verifier,doc-reviewer,issue-writer,rfc-reviewer}.md, agents/profiles/{rfc-reviewer,code-reviewer,compliance-verifier}.md, agents/skills/rfc-reviewer/SKILL.md, tools/agent-sync/src/sync.ts, tools/agent-sync/test/agent-write-perms.test.ts, tools/md-lint/src/{generated,dupes,pr-review-check}.ts, tools/md-lint/test/{dupes,doc-review-exempt}.test.ts, tools/repo-check/src/review-reports.ts, rfcs/README.md, docs/features.json, docs/decisions.md (D8efc-002, D8efc-004, D1062-001, D1062-006, D2432-008, D7141-041, D7141-049, D40ff-008), RFC-0000 REQ-GOV-027, REQ-GOV-031; npm run agents:sync -- --check exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-03-12.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-03-12.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `fe87965b50ec2a72a646b47b48372d0fb9ae6f8f543f40b6c111b9ec1f74dc30`, base
  `origin/main` `c5e9107`. The branch was rebased after Round 1, whose report
  pinned `7b70e668`; this round re-verified the full diff
  `origin/main...fe87965b` on disk (`REQ-GOV-024`) and read the delta commits
  `65460aa1` (specification), `c6a66e55` (failing tests) and `fe87965b`
  (implementation).
- **Base-commit reviewer sources (`REQ-HRN-181`):** the orchestrator ran the
  `origin/main` role prompt, skill and profile. `RRR-TEMPLATE.md` is absent
  at `origin/main` (verified with `git show`), so the pinned copy supplies the
  report schema (partial bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`. Pass 0 ran first and returned
  localized findings, so Passes 1 to 4 ran concurrently with no shared
  context. The harness offers no `research` worker type; each pass ran as a
  general-purpose worker under read-only instructions, and transcript checks
  show zero file-write tool calls and zero git mutations in all five. No
  retry was needed.
- **Targeting:** each pass verified its assigned Round 1 findings against the
  Disposition Ledger and reviewed the text and code this pull request
  changes.
- **Duplicates merged (27 raw findings -> 11 consolidated, 2 Round 1 IDs kept
  open):**
  - Pass 0 prompt-boundary oracle + Pass 3 and Pass 4 missing prompt
    sentences + Pass 2 failure-clause breadth -> `R2-COR-01`.
  - Pass 0 live-criterion scope + Pass 4 per-role criterion + Pass 2
    `TC-0005-57` positives + Pass 4 test-file name -> `R2-COR-03`.
  - Pass 2 `REQ-HRN-045` path + Pass 0 present-tense Design sentences ->
    `R2-COR-04`.
  - Pass 3 and Pass 4 rollback findings -> open remainder of `R1-OBJ-06`.
  - Pass 3 hook-coverage claim + Pass 3 write-scope blind spots ->
    `R2-RISK-01`.
  - Pass 2 Codex TOML forms + Pass 2 `..` segments + Pass 4 placeholder
    directories + Pass 4 test message -> `R2-REC-04`.
  - Pass 3 and Pass 4 residual-risk follow-ups + Pass 4 CI coverage + Pass 3
    worker wording -> `R2-REC-05`.
- **Reclassified (`REQ-GOV-022`):** the hook-coverage claim and the
  template-workflow gap arrived as corrections and are recorded as risks,
  because each concerns the strength of a compensating control and admits a
  recorded residual risk. The dupes-test message arrived as a correction and
  is a recommendation routed to code review.
- **Routed to `doc-reviewer` (not findings):** link text `TC-0005-55` on a
  `#tc-0005-01` anchor (`rfcs/0005-agent-harness.md:1436`); the `doc-reviewer`
  Antigravity cell lists `edit_file` without `write_file` (`:649`); bare
  `REF-0005-07` mentions without links (`:490`, `:587`, `:1506`); the `v1.35`
  entry says it updates `TC-0005-55` and `56`, which the pull request adds
  (`:37`); two pointers to "Moving to profiles" steps that now live in
  `REF-0005-09` (`0005-agent-harness-reference.md:108-114`,
  `0014-harness-evaluation-rollout.md:112`); `TC-0005-56` has no Windows
  backslash clause; `agents/profiles/rfc-reviewer.md:29` line length.
- **Outside this target, passed to the caller:** RFC-0000 `REQ-GOV-021` still
  says "read-only" orchestrator (owned by the RFC-0000 review of this
  round); `rfcs/README.md:123` shows `186` to `199` open while a later lane
  (`#475`) plans to use `186` to `191`; Proposed RFC-0023 `REQ-HCD-010` names
  three reviewer roles while five are generated (text unchanged here).

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R2-COR-01] Pass 0 | rfcs/0005-agent-harness.md:200; docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; agents/prompts/doc-reviewer.md; agents/prompts/issue-writer.md:24-27; tools/agent-sync/src/sync.ts:2145-2151; tools/agent-sync/test/agent-write-perms.test.ts:19,146-148 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029, D40ff-008, D1062-006, P8
Finding: [ears] [ambiguity] REQ-HRN-183 is not determinate in two places. (1) "role prompts shall bound each role's writes ... and git add, commit and push stay with the calling session or mission" has no failure clause, owner, retest or negative control, although Security and privacy relies on these prompt boundaries as the replacement for the removed tool barrier; on disk the doc-reviewer and issue-writer prompts carry no calling-session git sentence, and the only test of the clause covers three roles through fixture prompts that inject the sentence themselves. (2) The failure clause fires when a generated subagent "restricts file-write permission", while the row and the check name one Claude Code field: a `tools` allowlist without Write and Edit restricts writes and passes --check.
Evidence: grep for "git add|commit|push" in agents/prompts/doc-reviewer.md and agents/prompts/issue-writer.md returns nothing; agent-write-perms.test.ts:19 limits the guidance assertion to code-reviewer, compliance-verifier and rfc-reviewer; TC-0005-55 negative controls (1) to (6) are field or drift cases only; sync.ts:2147 tests `/^disallowedTools:/m` and returns undefined at :2150.
Resolution condition: (1) Either REQ-HRN-183 gains a failure clause for a generated role whose prompt omits its write boundary or the calling-session commit sentence, TC-0005-55 gains the matching negative control, both prompts carry the sentence and a test reads the real prompts of every generated role; or the prompt obligation is narrowed to the roles that carry it and stated as Design guidance held by the write-scope check. (2) Either the Claude Code check also fails on a `tools` key lacking Write or Edit, with a TC-0005-55 control, or the failure clause reads "carries a restricting field named in this row".
```

```text
[R2-COR-02] Pass 0 | rfcs/0005-agent-harness.md:202 | Authority: RFC-0000 REQ-GOV-020, RFC-0005 REQ-HRN-016, P19
Finding: [ears] REQ-HRN-185 says "every Markdown path outside those four directories ... stay listed". Read as written this contradicts the generated-file and release-tool CHANGELOG.md exemptions of frozen REQ-HRN-016, which the code keeps, so a test author following the row would expect a changed generated Markdown file to be listed, and the unit-regression clause ("drops a file that stays listed") inherits the same indeterminate set.
Evidence: tools/md-lint/src/pr-review-check.ts:319 exempts `isGeneratedMarkdownPath(file) || isPersistedReviewRecordPath(file)`; :323 exempts CHANGELOG.md on release-tool pull requests; :327 exempts mechanical progress rotation.
Resolution condition: REQ-HRN-185 bounds the stays-listed set by the existing exemptions, for example "every Markdown path outside those four directories that REQ-HRN-016 does not already exempt".
```

```text
[R2-COR-03] Pass 0 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:76,78; rfcs/0005-agent-harness.md:200,1417-1427 | Authority: P8, D65ce-039, RFC-0000 REQ-GOV-029, D8326-010
Finding: [ears] The test plan for the new rows is not buildable as written. (1) REQ-HRN-183 carries [environment] for every generated subagent, yet TC-0005-55 defines one live criterion ("writes a report under docs/engineering/reviews/ ... git status --porcelain lists only the report") that only rfc-reviewer can meet: code-reviewer and compliance-verifier write no record until #476, doc-reviewer edits its file in place and issue-writer writes to scratch. (2) TC-0005-57's positive case has records under compliance/, code/ and docs/ pass `npm run check:review`, which rejects every non-.gitkeep file there until #476. (3) TC-0005-57 names tools/md-lint/test/pr-review-check.test.ts and CLI `--range`; the REQ-HRN-185 tests are in tools/md-lint/test/doc-review-exempt.test.ts and that file holds none.
Evidence: agents/prompts/code-reviewer.md:11-12,258-260 (scratch findings; code/ holds .gitkeep alone until #476); rfcs/0005-agent-harness.md:1424-1427; tools/repo-check/src/review-reports.ts:28-29,148-153; grep -c REQ-HRN-185 gives 4 in doc-review-exempt.test.ts and 0 in pr-review-check.test.ts.
Resolution condition: TC-0005-55 states a live criterion per role (or scopes the [environment] proof by role and records the deferred roles with owner #476); TC-0005-57 limits its check:review positive to rfcs/ records until #476 and names the test file and CLI flags that exist.
```

```text
[R2-REC-01] Pass 0 | agents/profiles/code-reviewer.md:3,26; agents/profiles/compliance-verifier.md:3,18 | Authority: P19, RFC-0005 REQ-HRN-183
Finding: [late-catch] Both profiles, unchanged by this pull request, still describe "independent read-only" review, and their bodies are appended to the generated subagents that REQ-HRN-183 now gives file-write permission. Round 1 fixed the same wording in agents/profiles/rfc-reviewer.md only.
Evidence: agents/profiles/code-reviewer.md:3 "independent read-only review of code and harness changes"; agents/profiles/compliance-verifier.md:3 "independent read-only compliance verification".
Resolution condition: Both profiles describe a review that leaves its target unchanged and writes only within the REQ-HRN-183 boundary, regenerated with `npm run agents:sync`; or the ledger answers why the wording stays, or defers it to a tracked issue.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R2-REC-02] Pass 1 | rfcs/0005-agent-harness.md:1561-1577 | Authority: rfcs/TEMPLATE.md (## Alternatives), D8efc-002, D40ff-008
Finding: Two of the new Alternatives entries carry a rationale or trigger that does not decide anything. (1) The four-directory lint:dupes option is rejected partly because "templates and reports share skeleton sentences by design", but exempt files are never indexed, so records would stay exempt under the narrower option; and "copied into an RFC, prompt or skill a second time" reads as a second copy or a second incident. (2) The PreToolUse allowlist entry revisits "when a harness reports the subagent type to PreToolUse" after stating the gap for Cursor, Codex and Antigravity only, so the trigger may already hold for a harness the entry does not mention.
Evidence: rfcs/0005-agent-harness.md:1571-1577 and :1562-1566; tools/md-lint/src/dupes.ts skips exempt files before indexing.
Resolution condition: Entry (1) rests the rejection on the D8efc-002 glob (or names a real collision) and states one observable trigger; entry (2) names which harnesses must report the subagent type, or each harness's present status. An `Answered` disposition with rationale also closes this.
```

```text
[R2-REC-03] Pass 1 | rfcs/0005-agent-harness.md:72-101 | Authority: rfcs/TEMPLATE.md (## Motivation), P17, D8efc-002
Finding: After the prose move, neither Summary nor Motivation states the problem behind REQ-HRN-183 to 185 or names D8efc-002 and D8efc-004; the problem appears only inside an Alternatives entry and one Design sentence.
Evidence: Motivation (:87-101) cites D7141-019, 020, 021, 048, D2ffd-002, D7141-010, 016 and 064 and points to REF-0005-07, whose list also omits D8efc-002.
Resolution condition: Motivation or Summary names D8efc-002 and D8efc-004 with one sentence on reviewer-written durable records, or the ledger answers why the Design sentence suffices.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R2-COR-04] Pass 2 | rfcs/0005-agent-harness.md:1304-1306,1411-1413; docs/engineering/rfcs/0005-agent-harness-test-plan.md:25 | Authority: P19, D8efc-002, RFC-0005 REQ-HRN-045, REQ-HRN-183
Finding: [ambiguity] The Design narrowing of REQ-HRN-045 names a path the code reviewer may not write at v1.35. Design and TC-0005-04 allow only "the reviewer's own record under docs/engineering/reviews/code/", while REQ-HRN-183, the same Design section and the code-reviewer prompt make the caller-named scratch file the reviewer's one write until #476 and keep code/ to .gitkeep. Neither text says whether that scratch file is REQ-HRN-045's "temporary directory".
Evidence: rfcs/0005-agent-harness.md:1411-1413 against :1424-1427 and :200 ("or the caller's scratch directory"); agents/prompts/code-reviewer.md:258-260; test-plan:25 "the one permitted working-tree change".
Resolution condition: :1304-1306, :1411-1413 and TC-0005-04 name both permitted writes (the caller-named scratch file now, the record under docs/engineering/reviews/code/ once #476 lands), or state that the caller's scratch directory counts as REQ-HRN-045's temporary directory.
```

```text
[R1-RISK-01] Pass 2 | rfcs/0005-agent-harness.md:1438-1443 | Authority: P16, P24, D8efc-002, D8efc-004
Finding: Still open. Owner (#431) and revisit trigger are recorded, but the stated interim mechanism is only partly true: "AGENTS.md names the prompts" holds for doc-reviewer.md and compliance-verifier.md alone, so nothing OpenCode loads leads to the rfc-reviewer or code-reviewer prompt, where the write boundaries live, and "The same write boundaries and calling-session checks apply" is unsupported for those roles.
Evidence: AGENTS.md:49-51 names agents/prompts/doc-reviewer.md and agents/prompts/compliance-verifier.md only; opencode.jsonc instructions name neither agents/prompts/ nor the rfc-reviewer skill.
Resolution condition: A file OpenCode loads names agents/prompts/ (or the rfc-reviewer and code-reviewer prompts) by path, or :1440-1441 states which prompts are reachable and how an OpenCode review finds the others.
```

```text
[R2-REC-04] Pass 2 | tools/agent-sync/src/sync.ts:2177; tools/md-lint/src/generated.ts:53-56,81-84; tools/md-lint/src/pr-review-check.ts:319; tools/md-lint/test/dupes.test.ts:222-223,255 | Authority: RFC-0005 REQ-HRN-183, REQ-HRN-184, REQ-HRN-185, D40ff-008, engineering
Finding: Four implementation edges sit outside what the rows and controls cover, for the code review of this pull request to weigh. (1) The Codex check matches a bare `sandbox_mode` key with a single-line string; a quoted key or a triple-quoted value passes. (2) `isPersistedReviewRecordPath` is a prefix match on a path that keeps `..` segments, so a `--files` input such as docs/engineering/reviews/rfcs/../../../../AGENTS.md is exempt (git name lists under `--range` are canonical). (3) The Doc review exemption covers compliance/, code/ and docs/ by path while only `audit:reviews`, absent from pull request CI until #244, keeps them to .gitkeep. (4) Under the widened-prefix regression the dupes unit test fails with a message that names no path, where REQ-HRN-184 says the failure names it.
Evidence: sync.ts:2177 regex; generated.ts toPosix strips "./" and a leading "/" only; dupes.test.ts:222 bare assert.equal.
Resolution condition: Each edge is fixed with a control, or the ledger answers or defers it to a tracked issue.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R1-OBJ-06] Pass 3 | rfcs/0005-agent-harness.md:1641-1646,1652 (ripple: tools/agent-sync/src/sync.ts:1885,1891,1908,2143-2183,2246) | Authority: D2432-008, D40ff-008, P24, RFC-0005 REQ-HRN-183
Finding: Still open on clause (c) of its Round 1 resolution condition; clauses (a), (b) and (d) verify. The rollback procedure cannot be carried out as written. (1) `readonly: true` drives only the Claude Code and Cursor fields; the Antigravity allowlist comes from the role's tools list, which keeps write_file and edit_file, and no Codex step exists. (2) The REQ-HRN-183 invariant runs on expected output in --check and rejects `disallowedTools` and `readonly: true`, so the procedure's own sync leaves `npm run agents:sync -- --check` and `npm run check` failing; the procedure does not say to remove or invert the invariant. (3) :1652 says Codex TOML has "no native read-only field" while REQ-HRN-183 treats `sandbox_mode` set to read-only as that restriction. (4) Role prompts and the skill would still direct a read-only reviewer to write its report. (5) No condition says when to roll back.
Evidence: sync.ts:1891 `spec.readonly ? 'disallowedTools: ...'`, :1908 `readonly: ${spec.readonly ...}`, :1885 `tools: [${spec.tools.join(', ')}]`, :2147 and :2154 rejections, :2246 expected-output check; rfcs/0005-agent-harness.md:1652 against :200.
Resolution condition: :1641-1646 lists the restoring change per harness (Claude Code and Cursor field, Antigravity tools list, Codex field or an explicit prompt-only statement), the removal or inversion of the --check invariant under the new requirement ID, the prompt and skill sentences to revert, a retest that includes `npm run agents:sync -- --check` and `npm run check`, and the trigger; :1652 and :200 agree on the Codex field.
```

```text
[R2-RISK-01] Pass 3 | rfcs/0005-agent-harness.md:1619-1630,1648-1651 | Authority: D2432-008, RFC-0004 T15/T16, P8, P24, RFC-0005 REQ-HRN-045
Finding: "These controls bound the exposure" overstates two controls. (1) "Hooks that keep running inside every subagent" is asserted for all harnesses without evidence per harness: Cursor agent CLI 2.x project-hook loading is an open question (#219), Antigravity PreToolUse fails open on crash or timeout, and Codex subagent hook firing is not cited. (2) `git status --porcelain` and `git diff --stat` do not see git-ignored paths (.scratch/, .test-first-bypass, whose entries relax test-first), files under .git/ (hooks, config), paths outside the repository, or a commit made by the reviewer, which leaves the tree clean. Shell writes on these paths existed before v1.35; v1.35 adds the file-tool channel and presents the check as the bound.
Evidence: rfcs/0005-agent-harness.md:1621-1626 (the two commands only); :1594-1600 (Antigravity fail-open); .gitignore entries for .scratch/ and .test-first-bypass.
Resolution condition: Fixed by qualifying the hook claim per harness and extending the check (compare HEAD and refs before and after dispatch, include ignored paths and the hook configuration); or `Residual risk recorded` listing these blind spots under the T16 paragraph with owner and revisit trigger and naming pre-commit and CI guard as the backstop.
```

```text
[R2-RISK-02] Pass 3 | docs/engineering/reviews/RRR-TEMPLATE.md:208-212; docs/engineering/reviews/README.md (Ownership and checks); agents/prompts/code-reviewer.md:258-264; agents/prompts/compliance-verifier.md:318-323 (ripple: rfcs/0005-agent-harness.md:1427-1429,1625-1630) | Authority: D2432-008, D40ff-008, P17, RFC-0005 REQ-HRN-183
Finding: RFC-0005 makes the calling session's whole-tree write-scope check the replacement control, but the workflow callers follow does not carry it. RRR-TEMPLATE step 3 runs `git status --porcelain -- docs/engineering/reviews/` to confirm committed reports are unchanged, which cannot see a stray write to rfcs/, agents/, tools/ or .github/; the README omits the check; of the role artifacts only the rfc-reviewer skill states it.
Evidence: grep for "write-scope|git status --porcelain|git diff --stat" finds agents/skills/rfc-reviewer/SKILL.md:108,114 and RRR-TEMPLATE.md:211 (path-limited) and no hit in the README or the code-reviewer, compliance-verifier and rfc-reviewer prompts.
Resolution condition: RRR-TEMPLATE step 3 and the README cite the whole-tree check of RFC-0005 "Security and privacy" (revert every path other than the assigned record, fail the step until a rerun), and the hand-back guidance of the other reviewer prompts points the caller to it; or a residual risk is recorded with owner and revisit trigger.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R2-REC-05] Pass 4 | rfcs/0005-agent-harness.md:1631-1633,1648-1657 | Authority: P14, P16, P24, D2432-008, D7141-095
Finding: The recorded residual risks rest on follow-ups that are hard to observe. (1) "RFC-0004's next amendment records this exposure under T16" has no tracked issue. (2) The trigger "when the write-scope check reverts a write" names no place where a revert is recorded. (3) The compensating control "the --check invariant" runs in local pre-push `npm run check`; pull request CI runs neither `agents:sync -- --check` nor `audit:reviews` until #244, leaving the real-repository unit test under `npm test`. (4) "stay read-only where the harness offers it" lists Claude Code general-purpose workers under read-only instructions, which is prompt-only.
Evidence: rfcs/0005-agent-harness.md:1648-1657; .github/workflows hold no agents:sync or audit:reviews step; docs/engineering/reviews/README.md discloses the audit:reviews CI gap.
Resolution condition: :1648-1657 cites an issue for the RFC-0004 T16 amendment, names where a revert is reported, and says where the --check invariant runs; :1631-1633 says Claude Code pass workers are read-only by instruction. A `Deferred` disposition to a tracked issue also closes this.
```

## REV-0005-04: Disposition Ledger

Audit of the author's ledger for the 14 Round 1 findings, each checked on disk
at `fe87965b`. Twelve entries verify; `R1-OBJ-06` and `R1-RISK-01` claim
`Fixed` and verify only in part, so the ledger is `incomplete`. No entry is
missing, and no entry breaches `P11`.

The author edited branch-only rows `REQ-HRN-183` and `184` in place and added
`REQ-HRN-185`. That reading is consistent with RFC-0000 `REQ-GOV-027`
(adoption of rows added to an Accepted RFC happens at squash-merge) and
`D7141-041` (IDs freeze once Accepted): no `REQ-HRN-183` to `185` row exists
on `origin/main`, and the diff `origin/main...fe87965b` of the requirement
table shows three added rows and zero changed or removed rows.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed`: verified | `65460aa1`, `rfcs/0005-agent-harness.md:1551-1585`: six entries give Do Nothing, narrower options, drawbacks and owner-bound reversal triggers for `REQ-HRN-183`, `184` and `185` (wording follow-up in `R2-REC-02`) |
| `R1-OBJ-02` | `OBJ` | `Fixed`: verified | `rfcs/0005-agent-harness.md:201` keeps the `docs/engineering/reviews/` exemption without the "dated review records" label; `:1570-1577` records the single-copy blind spot; RFC-0000 `REQ-GOV-031` relies on independent review for that case |
| `R1-OBJ-03` | `OBJ` | `Fixed`: verified | `docs/engineering/context-profiles.md:214` (`code-agent` `harness` 349,385 of 360,000, room 10,615; components re-summed); `rfcs/0005-agent-harness.md:664-674`; `agents/profiles/rfc-reviewer.md:3,8`; `npm run agents:sync -- --check` exit 0 at the pinned SHA; moved prose in `REF-0005-07` to `09` holds no active rule, cited table or failure action |
| `R1-OBJ-04` | `OBJ` | `Fixed`: verified | `rfcs/0005-agent-harness.md:200` (narrowing list includes `045`; every generated subagent; per-role boundaries) and `:1406-1421` (path wording follow-up in `R2-COR-04`) |
| `R1-OBJ-05` | `OBJ` | `Fixed`: verified | `rfcs/0005-agent-harness.md:200`; `tools/agent-sync/src/sync.ts:2246` (invariant on expected output) and `:2254` (on-disk file); `:2177` (both quote styles); `TC-0005-55` controls (4) to (7) at `0005-agent-harness-test-plan.md:76` |
| `R1-OBJ-06` | `OBJ` | `Fixed`: not verified, stays open | Clauses (a), (b) and (d) verify at `rfcs/0005-agent-harness.md:1615-1639,1648-1651` and `agents/skills/rfc-reviewer/SKILL.md:104-116`; clause (c), the rollback at `:1641-1646`, is not executable as written (see `R1-OBJ-06` under Pass 3) |
| `R1-COR-01` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1719` matches `docs/decisions.md` (`D8326-021` superseded by `D2ffd-003`, superseded by `D1062-001`) |
| `R1-COR-02` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:471,648,650,1004,1304-1306,1344-1348,1397-1400,1615`; resolved Cursor question at `0005-agent-harness-reference.md:136-141` (`REF-0005-03`) |
| `R1-COR-03` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:201` separates the runtime and unit-regression clauses; `TC-0005-56` controls (2) and (3) at `0005-agent-harness-test-plan.md:77`; `tools/md-lint/test/dupes.test.ts:207-264` |
| `R1-COR-04` | `COR` | `Fixed`: verified | `0005-agent-harness-test-plan.md:25,62,72,73` carry `P19` pointers and keep frozen IDs |
| `R1-COR-05` | `COR` | `Fixed`: verified | `0005-agent-harness-test-plan.md:76` states a live criterion and reserves the `environment:` name; no test in `tools/agent-sync/test/agent-write-perms.test.ts` carries it (per-role scope follow-up in `R2-COR-03`) |
| `R1-RISK-01` | `RISK` | `Fixed`: partly verified, stays open | `rfcs/0005-agent-harness.md:1438-1443` records owner and trigger; the stated mechanism holds for two prompts only (`AGENTS.md:49-51`; see `R1-RISK-01` under Pass 2) |
| `R1-RISK-02` | `RISK` | `Residual risk recorded`: verified | Owner `#216` and `#431`, trigger and compensating control at `rfcs/0005-agent-harness.md:1652-1657`; matches `docs/engineering/harness-matrix.md:62` |
| `R1-REC-01` | `REC` | `Adopted`: verified | Cross-OS guidance at `0005-agent-harness-test-plan.md:76`; `docs/features.json` `F-HRN-179` note cites `#216` beside `#431` and stays `failing` |

Open totals: Round 1 held 14 (6 objections, 5 corrections, 3 unresolved
feedback); Round 2 holds 13 (1, 4, 8). `R1-OBJ-06` and `R1-RISK-01` reach
Round `origin + 2` at Round 3, where an open ID halts the loop with
`needs-author` (`REQ-GOV-023`).

## REV-0005-05: Verification evidence

- `git rev-parse HEAD` in the reviewed worktree returned the pinned SHA and
  `git status --short` was empty before the report was written.
- `git diff --stat origin/main...fe87965b` (77 files) and
  `git diff --stat b8b2df3f..fe87965b` (52 files) read for scope; the
  requirement-table diff shows only added rows `REQ-HRN-183` to `185`.
- `git show origin/main:agents/skills/rfc-reviewer/SKILL.md` and
  `origin/main:agents/profiles/rfc-reviewer.md` supplied the rubric and
  profile (`REQ-HRN-181`).
- `npm run agents:sync -- --check`: exit 0 ("check clean"; always-loaded
  totals 32,747, 32,983 and 32,425 of 36,000).
- Orchestrator spot-checks of pass claims, all confirmed on disk:
  `tools/agent-sync/src/sync.ts:2143-2262` (invariant on expected and on-disk
  output; field coverage); `tools/md-lint/src/pr-review-check.ts:317-331`
  (exemption order); `grep` over `agents/prompts/doc-reviewer.md` and
  `agents/prompts/issue-writer.md` (no commit sentence); `AGENTS.md:49-51`;
  `grep -c REQ-HRN-185` over the two `tools/md-lint` test files;
  `docs/engineering/reviews/RRR-TEMPLATE.md:208-212`.
- Clean items confirmed: `Versions:` holds three inline entries with `v1.32`
  archived verbatim (`REQ-GOV-016`); every `REF-0005-NN` pointer resolves and
  the unassigned `REF-0005-05` preserves a retired ID; the four generated
  trees satisfy the `REQ-HRN-183` fields for all five roles; `rfcs/README.md`
  covers `185`; changed text is free of home paths, personal addresses and
  session labels (`P11`).
- Pass-worker transcripts: five workers, zero compactions, zero file-write
  tool calls, zero git mutations.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
