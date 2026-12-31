# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.35, 3daf5793..7b70e668, #426)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 6
CORRECTIONS: 5
RISKS: 2 (0 resolved, 2 unresolved)
RECOMMENDATIONS: 1 (0 resolved, 1 unresolved)
UNRESOLVED-FEEDBACK: 3
DISPOSITION-LEDGER: none
BLOCKING: R1-OBJ-01..06 (Alternatives omission, REQ-HRN-184 RRR-TEMPLATE P17 conflict, P22 harness budget <5k & rfc-reviewer profile, REQ-HRN-045/hook-writer/role-scope omissions, Codex TOML & sync --check drift-only gap, T16/D2432-008 threat-model & rollback); R1-COR-01..05 (S9 D2ffd-003 lineage, stale read-only Design/Security/Unresolved-questions contradictions, REQ-HRN-184/TC-0005-56 boundary controls, stale TC-0005-04/41/51/52 rows, P8 environment: label hazard)
EVIDENCE: base 3daf5793 agents/{prompts,profiles,skills/rfc-reviewer}/ (REQ-HRN-181), pinned HEAD 7b70e668ff0cf7030452173a4f0af9736b0c855d17f3a6908a6d8ad96378b3c6, rfcs/0005-agent-harness.md v1.35, docs/engineering/rfcs/0005-agent-harness-{history,test-plan}.md, docs/engineering/context-profiles.md, docs/engineering/harness-matrix.md, docs/features.json, docs/decisions.md (D8efc-002, D8efc-004, D2ffd-002, D2ffd-003, D1062-001, D1062-006, D1062-007, D2432-008, D40ff-008), tools/{agent-sync,md-lint,agent-hooks}/
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-30-16-50.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned revision:** `7b70e668ff0cf7030452173a4f0af9736b0c855d17f3a6908a6d8ad96378b3c6`
  (diff range `3daf5793..7b70e668`, `#426`).
- **Base-commit bootstrap (`REQ-HRN-181`):** Orchestrator loaded `3daf5793`
  copies of `agents/prompts/rfc-reviewer.md`,
  `agents/profiles/rfc-reviewer.md` and `agents/skills/rfc-reviewer/SKILL.md`
  via `git show 3daf5793:...`, pairing them with worktree
  `docs/engineering/reviews/RRR-TEMPLATE.md` for persisted report schema
  dogfooding.
- **Dispatch:** `5 dispatched, 5 completed` isolated read-only `research` pass
  workers (Pass 0 pre-gate completed with `PROCEED`; Passes 1 through 4 then
  ran concurrently with zero cross-pass anchoring; zero retries required).
- **Duplicates merged (24 raw `RFC-0005` findings -> 14 consolidated):**
  - `PASS1-OBJ-03` + `PASS2-RISK-04` -> `R1-OBJ-02`.
  - `PASS1-OBJ-04` + `PASS2-RISK-02` -> `R1-OBJ-03`.
  - `PASS2-OBJ-05` + `PASS3-COR-02` (part 1) + `PASS4-OBJ-03` (item 2) +
    `PASS0-COR-09` (item 2) + `PASS1-REC-02` -> `R1-OBJ-04`.
  - `PASS2-OBJ-06` + `PASS0-COR-09` (items 1/3) + `PASS4-COR-04` (item 1) ->
    `R1-OBJ-05`.
  - `PASS3-OBJ-04` + `PASS4-OBJ-03` (item 1) -> `R1-OBJ-06`.
  - `PASS0-COR-08` + `PASS1-COR-02` + `PASS2-COR-04` + `PASS3-COR-02`
    (part 2) + `PASS4-COR-03` (RFC prose items) -> `R1-COR-02`.
  - `PASS0-COR-11` + `PASS4-COR-03` (test-plan items) -> `R1-COR-04`.
  - `PASS4-COR-04` (item 2) + `PASS0-RISK-02` -> `R1-COR-05`.
- **Anti-bikeshed filtering (`REQ-GOV-022`):** Zero prose style nits required
  routing to `doc-reviewer`; untouched legacy Accepted rows stayed out of
  blocking categories except where `v1.35` introduced direct contradictions
  (`REQ-HRN-045` omission and stale Design/Security/test-plan text).

## REV-0005-03: Consolidated findings

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R1-COR-01] Pass 0 | rfcs/0005-agent-harness.md:1861 | Authority: RFC-0000 REQ-GOV-005, REQ-GOV-022, P25, docs/decisions.md:434,446,449
Finding: Source S9 misstates the direct supersession edge as "`D1062-001` superseding `D8326-021`", skipping intermediate decision `D2ffd-003`.
Evidence: In docs/decisions.md, D8326-021 (L434) has `superseded_by: D2ffd-003` and D2ffd-003 (L446) has `superseded_by: D1062-001` (L449).
Resolution condition: Update rfcs/0005-agent-harness.md:1861 (S9) to state accurate lineage (`D1062-001` superseding `D2ffd-003` and transitively `D8326-021`, or `D1062-001` superseding `D2ffd-003`).
```

```text
[R1-COR-02] Pass 0 | rfcs/0005-agent-harness.md:610,802,804,1166,1522,1578-1589,1787-1795,1822-1826 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-022, P17, P19, D8efc-002
Finding: [ambiguity] [ears] Non-frozen Design, Security and Unresolved-questions sections in RFC-0005 still state pre-v1.35 read-only subagent settings and outdated `rfc-reviewer` summaries as active behavior, creating direct internal contradictions with `REQ-HRN-183` and updated `agents/rules/rfcs.md`.
Evidence: At pinned SHA `7b70e668`: (1) Context profiles L802 (`code-reviewer` AG col) says `tools` read-only and L804 (`rfc-reviewer` CC/Cursor/AG cols) says `disallowedTools`, `readonly: true` and read-only AG `tools`, contradicting L292, L1637, L1639; (2) Code reviewer L1522 says unconditionally "It never edits, stages, commits or pushes (REQ-HRN-045)" immediately above L1563-1569 granting durable report writes; (3) Compliance verifier L1578-1589 states read-only generation in present tense 16 lines above L1605-1612 granting file-write permission; (4) Security and privacy L1787-1795 still presents Codex as uniquely lacking a native read-only field for `rfc-reviewer` alongside read-only instructions and `REQ-HRN-045` working-tree immutability; (5) Unresolved questions L1822-1826 still asks whether Cursor `code-reviewer` should set `readonly: true` despite D8efc-002 settling `readonly: false`; and (6) Area rules `RFC-7` (L610) and Skills `rfc-reviewer` (L1166) omit `REQ-GOV-030`–`034`, `RRR-TEMPLATE.md`, `check:review`/`audit:reviews`, `REPORT:` and pre-review decision commitment, drifting from `agents/rules/rfcs.md:39`.
Resolution condition: Reconcile rfcs/0005-agent-harness.md L610, L802, L804, L1166, L1522, L1578-1589 and L1787-1795 with `REQ-HRN-183` and `REQ-GOV-030`–`034` (marking historical pre-v1.35 read-only behavior explicitly where retained), and move the resolved Cursor `readonly: true` question (L1822-1826) to `REF-0005-03` in `docs/engineering/rfcs/0005-agent-harness-reference.md`.
```

```text
[R1-COR-03] Pass 0 | rfcs/0005-agent-harness.md:293; docs/engineering/rfcs/0005-agent-harness-test-plan.md:77 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029, D1062-006, D40ff-008
Finding: [ears] `REQ-HRN-184` conflates runtime CLI diagnostics with unit-test failure output ("if a non-exempt Markdown file repeats a 12-word sentence or a regression fails to exempt `docs/engineering/reviews/**`, then `npm run lint:dupes` or unit tests shall exit non-zero naming the file and line"), and `TC-0005-56` (`0005-agent-harness-test-plan.md:77`) omits boundary negative controls for prefix-colliding paths (`docs/engineering/reviews-other/`) and cross-boundary occurrences (one inside `docs/engineering/reviews/**`, one outside).
Evidence: rfcs/0005-agent-harness.md:293; docs/engineering/rfcs/0005-agent-harness-test-plan.md:77 (even though `tools/md-lint/test/dupes.test.ts:222` tests prefix boundaries in code, the test plan does not specify them).
Resolution condition: Separate runtime `npm run lint:dupes` failure diagnostics from unit-test regression assertions in `REQ-HRN-184`, and add prefix-collision (`docs/engineering/reviews-other/`) and cross-boundary negative controls to `TC-0005-56`.
```

```text
[R1-COR-04] Pass 0 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:25,62,72,73 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-022, P19, D8efc-002, D1062-001
Finding: [ambiguity] Four existing rows in `0005-agent-harness-test-plan.md` directly contradict `v1.35` (`TC-0005-55`) and `RFC-0000` `v1.10` (`REQ-GOV-033`) without `P19` cross-references: `TC-0005-04` (L25, working-tree immutability), `TC-0005-41` (L62, read-only `compliance-verifier` `disallowedTools`), `TC-0005-51` (L72, read-only `rfc-reviewer` `disallowedTools`/`readonly: true`/AG tools and `REQ-HRN-045` immutability), and `TC-0005-52` (L73, "valid 13-field `## RFC review` block").
Evidence: docs/engineering/rfcs/0005-agent-harness-test-plan.md:25,62,72,73 vs L76 (`TC-0005-55`) and rfcs/0000-rfc-process.md:168 (`REQ-GOV-033`).
Resolution condition: Annotate `TC-0005-04`, `TC-0005-41`, `TC-0005-51` and `TC-0005-52` with explicit `P19` narrowing/extension pointers (`narrowed by TC-0005-55 / REQ-HRN-183`; `extended to 14 fields including REPORT: by RFC-0000 REQ-GOV-033 / TC-0000-01`) while keeping frozen requirement IDs intact.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R1-OBJ-01] Pass 1 | rfcs/0005-agent-harness.md:1677-1758 | Authority: rfcs/TEMPLATE.md (## Alternatives), RFC-0005 REQ-HRN-183, REQ-HRN-184, D8efc-002
Finding: `## Alternatives` in RFC-0005 v1.35 completely omits both new v1.35 requirements (`REQ-HRN-183` and `REQ-HRN-184`): zero Do Nothing evaluation, zero rejected narrower alternatives, zero concrete drawbacks and zero owner-bound reversal triggers.
Evidence: `git diff 3daf5793..7b70e668 -- rfcs/0005-agent-harness.md` makes zero edits to `## Alternatives` (L1677-1758). `REQ-HRN-183` trades tool-enforced read-only barriers (endorsed in Motivation L166-170) for prompt-only containment across five subagents without evaluating Do Nothing (`D8326-019` calling-session writes) or narrower alternatives (e.g., `rfc-reviewer`-only writes or a `PreToolUse` path-allowlist hook); `REQ-HRN-184` evaluates neither Do Nothing nor subdirectory-only exemption (`docs/engineering/reviews/{rfcs,compliance,code,docs}/`).
Resolution condition: Add concise `## Alternatives` entries in rfcs/0005-agent-harness.md covering Do Nothing, narrower rejected options, concrete drawbacks and owner-bound reversal triggers for both `REQ-HRN-183` and `REQ-HRN-184` (within `P22` budget headroom per `R1-OBJ-03`).
```

```text
[R1-OBJ-02] Pass 1 | rfcs/0005-agent-harness.md:293 vs rfcs/0000-rfc-process.md:166 (ripple: tools/md-lint/src/generated.ts:75-83, dupes.ts:277-279) | Authority: P17, D8efc-002, RFC-0000 REQ-GOV-031, RFC-0005 REQ-HRN-014/184
Finding: Cross-RFC `P17` conflict: `REQ-HRN-184` exempts `docs/engineering/reviews/RRR-TEMPLATE.md` ("and shared review templates") "as dated review records" from `npm run lint:dupes`, disabling mechanical duplicate detection when canonical template prose is copied verbatim into a single RFC, prompt or skill.
Evidence: `tools/md-lint/src/generated.ts:80` returns `true` for all paths under `docs/engineering/reviews/`, and `dupes.ts:278` skips exempt files before indexing sentences. Copying 12+ word schema prose from `RRR-TEMPLATE.md` into one RFC or prompt therefore passes `npm run lint:dupes` exit `0`, defeating `RFC-0000 REQ-GOV-031`'s "or lint checks shall fail" claim; moreover, `RRR-TEMPLATE.md` and `README.md` are canonical single-source docs, not dated review records (`dupes.ts:121-139` already ignores fenced code blocks).
Resolution condition: Resolve the `P17` conflict either by (a) recording a ruling narrowing `REQ-HRN-184` to per-run record subdirs (`docs/engineering/reviews/{rfcs,compliance,code,docs}/**`) so canonical templates stay checked by `lint:dupes`, or (b) retaining the literal `D8efc-002` `docs/engineering/reviews/**` glob, removing the inaccurate "as dated review records" label for templates, recording the single-copy blind spot in `## Alternatives` and aligning `RFC-0000 REQ-GOV-031` to rely on independent review for single-copy duplication.
```

```text
[R1-OBJ-03] Pass 1 | rfcs/0005-agent-harness.md:818-825; docs/engineering/context-profiles.md:12,138-153,212; agents/profiles/rfc-reviewer.md:3-14 | Authority: P22, D8326-003, D8326-004, RFC-0005 REQ-HRN-253/254
Finding: `RFC-0005` v1.35 breached its own recorded `P22`/`D8326-003` revisit threshold (`< 5,000` chars) by lowering `code-agent` (`harness`) headroom from `7,412` to `3,148` chars (`0.87%` of `360,000`), risking immediate `REQ-HRN-254` failure on Round 2 fixes or `#431`; additionally, `agents/profiles/rfc-reviewer.md` omits newly required `docs/engineering/reviews/RRR-TEMPLATE.md` (`~7 KB`) from `read-full` and retains a stale `read-only` description.
Evidence: `git diff 3daf5793..7b70e668 -- docs/engineering/context-profiles.md` shows `rfcs/0005-agent-harness.md` grew by `+4,264` chars (`172,894 -> 177,158`), raising `code-agent` `harness` to `356,852 / 360,000` (`3,148` room) against the trigger at rfcs/0005-agent-harness.md:818-825 ("any edit lowering harness room below 5,000 chars"). Meanwhile `agents/prompts/rfc-reviewer.md:85` and `SKILL.md:57` mandate reading `RRR-TEMPLATE.md`, omitted from `agents/profiles/rfc-reviewer.md:4-14`.
Resolution condition: Execute the triggered remediation at L818-825 (section-slice `rfcs/0005-agent-harness.md` in `agents/rules/harness.md` or move bulky historical Design prose to `0005-agent-harness-reference.md` per `D8326-004`) to restore `code-agent` `harness` room above `5,000` chars (or record an explicit ruling deferring the trigger before `#431`), and add `docs/engineering/reviews/RRR-TEMPLATE.md` to `agents/profiles/rfc-reviewer.md` `read-full` (updating its stale `read-only` description) and verify via `npm run agents:sync -- --check`.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R1-OBJ-04] Pass 2 | rfcs/0005-agent-harness.md:247,283,292,1563-1569 (ripple: tools/agent-sync/src/sync.ts:130-169) | Authority: P19, D8efc-002, D7141-041, D7141-049, RFC-0005 REQ-HRN-045/174/179/183, RFC-0041 REQ-ISS-016
Finding: `REQ-HRN-183` (L292) has three scope/contract defects: (1) omits active `REQ-HRN-045` (`code-reviewer` working-tree immutability) from its `P19` narrowing list (leaving a direct normative contradiction when `code-reviewer` writes under `docs/engineering/reviews/code/`); (2) hardcodes a closed five-role list omitting `hook-writer` (`REQ-HRN-174`, `agents/prompts/hook-writer.md` on disk) despite `D8efc-002` covering "all generated agent types"; and (3) overbroadly asserts all generated roles "leave target code, RFC and tracked repository edits to authors", sweeping in `doc-reviewer` (which edits target `.md` files in place per `D7141-049` and `RFC-0005:1503`) and non-review `issue-writer` (`RFC-0041 REQ-ISS-016`).
Evidence: rfcs/0005-agent-harness.md:247 (`REQ-HRN-045`), L283 (`REQ-HRN-174`), L292 (`REQ-HRN-183` narrows only `005, 041, 179, 271 and 281`), L1503 (`doc-reviewer`), L1564 (narrows only `041 and 271`).
Resolution condition: Add `045` to `REQ-HRN-183`'s and Design L1564's `P19` narrowing list (keeping frozen `REQ-HRN-045` intact while narrowing working-tree immutability strictly for `docs/engineering/reviews/<type>/` writes), state that `REQ-HRN-183` applies to every subagent generated by `npm run agents:sync` (explicitly covering `hook-writer` once `#354` activates sync and future generated roles), and distinguish per-role write boundaries (`code-reviewer`/`compliance-verifier`/`rfc-reviewer` vs `doc-reviewer` and `issue-writer`).
```

```text
[R1-OBJ-05] Pass 2 | rfcs/0005-agent-harness.md:292; docs/engineering/rfcs/0005-agent-harness-test-plan.md:76 (ripple: tools/agent-sync/src/sync.ts:2143-2182,2243-2254, codex.ts:18-28) | Authority: P24, D8efc-002, RFC-0000 REQ-GOV-020/029, D1062-006, RFC-0005 REQ-HRN-183
Finding: [ambiguity] [ears] Codex `.codex/agents/*.toml` write-permission schema is under-specified in `REQ-HRN-183`, `TC-0005-55` omits Codex, native-launch-failure and source-drift negative controls, and `tools/agent-sync/src/sync.ts:2244-2253` runs `subagentWritePermissionDefect` only on drift (`!actualBuf.equals(expectedBuf)`), allowing a sync-template regression to pass `npm run agents:sync -- --check` with exit `0`.
Evidence: `REQ-HRN-183` names concrete fields for Claude Code, Cursor and Antigravity but says only "permitting durable review writes in `.codex/agents/*.toml`"; `sync.ts:2176` checks only double-quoted `/sandbox_mode\s*=\s*"read-only"/i` (missing single-quoted `'read-only'`) and runs solely inside `if (!actualBuf.equals(expectedBuf))` (`L2244`), contradicting REQ-HRN-183's failure clause ("direct the author to repair the sync template"). `TC-0005-55` (L76) omits any Codex `.toml`, native-launch-failure or source-drift negative control.
Resolution condition: Specify the concrete Codex TOML invariant in `REQ-HRN-183` (forbidding `sandbox_mode = "read-only"` / `'read-only'` or explicit `P24` compensating control), require `agents:sync -- --check` to assert write-permission invariants on both `expected` and `actual` outputs so sync-template regressions fail `--check`, and add Codex (`sandbox_mode = "read-only"`), native-launch-failure and source-drift negative controls to `TC-0005-55`.
```

```text
[R1-RISK-01] Pass 2 | rfcs/0005-agent-harness.md:292,1563-1569,1605-1612,1634-1655 | Authority: P16, P24, D8efc-002, D8efc-004
Finding: OpenCode (`#431`, fifth first-class v0.0 harness per `D8efc-004`) lacks an explicit interim compensating control, owner and revisit trigger in RFC-0005 Design alongside `REQ-HRN-183` until native subagent generation lands.
Evidence: `REQ-HRN-183` defers OpenCode native subagent generation to `#431` / Proposed `RFC-0039`, and Design L1563-1569, L1605-1612 and L1645-1655 list only four harnesses without recording interim OpenCode review-persistence handling (`P24`).
Resolution condition: Document the interim OpenCode compensating control (canonical `agents/prompts/*.md` and `RRR-TEMPLATE.md` via `AGENTS.md`/`opencode.jsonc`), responsible owner (`#431` / `RFC-0039`) and revisit trigger (`#431` implementation) in RFC-0005 Design alongside `REQ-HRN-183`.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R1-OBJ-06] Pass 3 | rfcs/0005-agent-harness.md:292,1645-1655,1759-1795 (ripple: tools/agent-sync/src/sync.ts:424-495, tools/agent-hooks/src/test-first.ts:41, agents/skills/rfc-reviewer/SKILL.md:104-106) | Authority: P10, P24, RFC-0004 T15/T16, D2432-008, D40ff-008, D8efc-002
Finding: Removing mechanical read-only tool barriers across all four harnesses (`REQ-HRN-183`, honoring `D8efc-002`) materially expands the `RFC-0004` `T16` prompt-injection write blast radius without any threat-model update, replacement containment control (`D2432-008`), calling-session write-scope verification/revert action or rollback procedure in `RFC-0005` `## Security and privacy`.
Evidence: `git diff 3daf5793..7b70e668 -- rfcs/0005-agent-harness.md` makes zero edits to `## Security and privacy` (L1759-1795). None of the four harnesses enforces path-scoped write allowlists in subagent frontmatter, and `test-first` guards only `(packages|apps|tools)/*/src/**` (`test-first.ts:41`), leaving `rfcs/`, `docs/`, `agents/`, `tests/` and `.github/` unconfined by `PreToolUse` hooks. Additionally, `agents/skills/rfc-reviewer/SKILL.md:104-106` (cited at L1653-1655) permits Antigravity pass workers via `TypeName: "rfc-reviewer"`, which under `REQ-HRN-183` grants `write_file`/`edit_file` to pass workers ingesting untrusted RFC text (invalidating L1790-1791's read-only pass-worker claim). Neither `REQ-HRN-183` nor Design specifies calling-session `git status`/`git diff` write-scope verification before staging or a rollback procedure.
Resolution condition: Update `## Security and privacy` (L1759-1795) and `REQ-HRN-183` (L292) to: (a) specify active compensating controls (`credential-guard`, `corpus-guard`, `test-first` scope, preferred read-only `research` pass subagents, and mandatory calling-session `git status --porcelain`/`git diff` verification before `git add`/`commit`/`push` that reverts and fails closed if any path outside `docs/engineering/reviews/<type>/` was modified per `D40ff-008`); (b) disclose the Antigravity custom-worker `TypeName: "rfc-reviewer"` write-tool exposure; (c) add an explicit rollback procedure (owner, sync restoration, `npm run agents:sync`, test rerun); and (d) record the `RFC-0004` `T16` unconfined-write residual risk with owner, revisit trigger and follow-up mapping to `rfcs/0004-threat-model.md`.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R1-COR-05] Pass 4 | rfcs/0005-agent-harness.md:292; docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; tools/agent-sync/test/agent-write-perms.test.ts:163,228 | Authority: P8, P24, D65ce-039, RFC-0000 ## Proof tags, RFC-0008 REQ-BLD-200/201, RFC-0005 REQ-HRN-070
Finding: `REQ-HRN-183` carries `[example] [environment]` and `TC-0005-55` cites "separate native launch verification across Claude Code, Cursor, Antigravity and Codex", yet neither specifies the observable live write-capability and git-immutability acceptance criterion, while `tools/agent-sync/test/agent-write-perms.test.ts:163,228` labels local `sync.ts` file-read checks `REQ-HRN-183 environment:`, creating a `P8` false-green `[environment]` proof hazard under `features:check`.
Evidence: rfcs/0005-agent-harness.md:292, docs/engineering/rfcs/0005-agent-harness-test-plan.md:76, `tools/agent-sync/test/agent-write-perms.test.ts:163,228` (zero live harness launches executed).
Resolution condition: Specify in `TC-0005-55` the concrete observable `environment:` acceptance criterion per harness (generated review agent launches natively and writes a durable report under `docs/engineering/reviews/` without tool denial while leaving target files, index and refs untouched), and align `agent-write-perms.test.ts:163,228` so local `sync.ts` checks do not use the `REQ-HRN-183 environment:` prefix reserved for live harness qualification (or explicitly scope `REQ-HRN-183` `[environment]` to CLI sync while tracking native launch trials under `RFC-0014`).
```

```text
[R1-RISK-02] Pass 4 | rfcs/0005-agent-harness.md:292; docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; docs/engineering/harness-matrix.md:62 | Authority: P24, P8, RFC-0014, D8efc-002
Finding: The existing Codex evaluation harness launch (`docs/engineering/harness-matrix.md:62`) runs `--sandbox read-only`, which blocks live native write-permission qualification for `REQ-HRN-183` on Codex unless a disposable-checkout write-probe profile is specified.
Evidence: `docs/engineering/harness-matrix.md:62` pins `codex --no-daemon exec --json --ephemeral --sandbox read-only ...`, preventing Codex subagents from writing under `docs/engineering/reviews/` even when `.codex/agents/*.toml` permits writes.
Resolution condition: Document the disposable-repository live write-qualification launch contract for Codex (and OpenCode `#431`) preserving `D2882-026`/`D2882-032` credential controls in RFC-0005 / `TC-0005-55` (referencing `RFC-0014`/`RFC-0023`), or record a formal `Residual risk recorded` with owner (`#216`/`#431`), revisit trigger and compensating control.
```

```text
[R1-REC-01] Pass 4 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; docs/features.json:118-130 | Authority: P4, P8, D8326-010
Finding: `TC-0005-55` omits cross-OS (`Apple-silicon macOS`, `Windows 11` CRLF/paths, `Ubuntu LTS`) verification guidance for `agent-write-perms.test.ts` (despite `sync.ts:2144` normalizing `\r\n`), and `docs/features.json` `F-HRN-179.note` omits the Codex qualification dependency `#216` alongside `#431`.
Evidence: docs/engineering/rfcs/0005-agent-harness-test-plan.md:76; docs/features.json:129; docs/engineering/harness-matrix.md:29-30.
Resolution condition: Add cross-OS verification guidance to `TC-0005-55` and cite `#216` alongside `#431` in `F-HRN-179.note` (or record `Answered` / `Deferred` in the Disposition Ledger).
```

## REV-0005-04: Disposition Ledger

None (Round 1)

## REV-0005-05: Verification evidence

- **Pinned revision verified:** `git rev-parse HEAD` returned
  `7b70e668ff0cf7030452173a4f0af9736b0c855d17f3a6908a6d8ad96378b3c6` against
  base `3daf5793`.
- **Base-commit reviewer sources (`REQ-HRN-181`):** Verified via
  `git show 3daf5793:agents/prompts/rfc-reviewer.md`,
  `3daf5793:agents/profiles/rfc-reviewer.md` and
  `3daf5793:agents/skills/rfc-reviewer/SKILL.md`.
- **Diff and specifications inspected:** `git diff 3daf5793..7b70e668` across
  `rfcs/0005-agent-harness.md`, `rfcs/0000-rfc-process.md`,
  `docs/engineering/rfcs/0005-agent-harness-{history,test-plan}.md`,
  `docs/engineering/context-profiles.md`, `docs/engineering/harness-matrix.md`,
  `docs/engineering/reviews/{RRR-TEMPLATE,README}.md`, `docs/features.json`,
  `docs/decisions.md` (`D8efc-002`, `D8efc-004`, `D2ffd-002`, `D2ffd-003`,
  `D1062-001`, `D1062-006`, `D1062-007`, `D2432-008`, `D40ff-008`),
  `agents/profiles/rfc-reviewer.md`, `agents/rules/rfcs.md`,
  `agents/skills/rfc-reviewer/SKILL.md` and
  `agents/prompts/{code-reviewer,compliance-verifier,doc-reviewer,rfc-reviewer}.md`.
- **Corroborating implementation/test files inspected (read-only):**
  `tools/agent-sync/src/{sync,codex}.ts`,
  `tools/agent-sync/test/agent-write-perms.test.ts`,
  `tools/md-lint/src/{generated,dupes}.ts`,
  `tools/md-lint/test/dupes.test.ts` and
  `tools/agent-hooks/src/{corpus-guard,test-first}.ts`.
- **Clean spot-checks confirmed:** Zero untestable adjectives or unproven
  numeric figures in v1.35; exact `REQ-GOV-016` `Versions:` rollover (`v1.32`
  verbatim in `0005-agent-harness-history.md`); explicit `Proposed RFC-0039`
  label in `REQ-HRN-183`; `docs/features.json` keeps `F-HRN-179` honestly
  `failing` per `P8` and extends within the same subsystem per `REQ-GOV-028`;
  `tools/md-lint/test/dupes.test.ts` tests Windows backslashes and prefix
  boundaries for `REQ-HRN-184`; zero new dependencies (`P13`).
- **Report validation:** Verified post-write via `npm run check:review` and
  `npm run lint:md` (calling session owns `git add`, `commit` and `push` per
  `D8efc-002`).
