# RFC-0044 Review: Agent types (v1.1)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0044-agent-types.md (v1.1, #475) at commit ad29ecc5
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 3
RISKS: 16 (8 resolved, 8 unresolved)
RECOMMENDATIONS: 17 (9 resolved, 8 unresolved)
UNRESOLVED-FEEDBACK: 16
DISPOSITION-LEDGER: complete
BLOCKING: R1-OBJ-01 still open in part, the rfc-writer hand-off named in Motivation and D2f16-001 passes every check and the research ban reads two ways; R2-COR-01 REF-0044-03 omits Accepted RFC-0005 text that the missing Antigravity tools key overrides, and REQ-AGT-005 names fewer narrowed rows than the table; R2-COR-02 the Requirements preamble says every other row fails the agents:sync check while REQ-AGT-004, 009 and 010 fail something else; R2-COR-03 the required roster key antigravityVerified has no value it can hold before a launch passes REQ-AGT-004
EVIDENCE: commit ad29ecc5 (delta commits 097f8e5c and ad29ecc5 since 1d38431e, not squashed; main judged at 410b444a); rfcs/0044-agent-types.md; docs/engineering/rfcs/0044-agent-types-reference.md; docs/engineering/rfcs/0044-agent-types-test-plan.md; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.0-2027-01-01-01-10.md; the author's 33-row Disposition Ledger; rfcs/0000-rfc-process.md; rfcs/0005-agent-harness.md; rfcs/0004-threat-model.md; rfcs/0008-repository-build-release.md; rfcs/0019-harness-cursor-agent-cli.md; rfcs/0041-github-issue-governance.md; agents/prompts/rfc-reviewer.md; agents/skills/rfc-reviewer/SKILL.md; tools/agent-sync/src/sync.ts; tools/agent-sync/src/codex.ts; tools/agent-sync/test/sync.test.ts; tools/agent-sync/test/agent-write-perms.test.ts; tools/agent-sync/test/issue-writer-sync.test.ts; tools/harness-eval/src/scheduled.ts; tools/md-lint/src/generated.ts; agents/hard-rules.json; docs/research/40ff-1-agy-mech-mechanisms.md; docs/engineering/context-profiles.md; docs/decisions.md rows D2f16-001 to D2f16-004, D2f16-017, D2f16-021, D2f16-022, D2f16-023, D2f16-034, D2f16-036, D2f16-037, D2f16-045, D40ff-008, D65ce-066; issues #475 (pinned text), #216, #431, #491, #495, #497, #498, #528; npm run check:refs on the three files (0 blocking), npm run governance:sync -- --check and npm run trace -- --check (no error)
REPORT: docs/engineering/reviews/rfcs/0044-agent-types-review-v1.1-2027-01-01-02-30.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Pinned commit:** `ad29ecc5`. Round 1 reviewed `1d38431e`. The author's
  delta commits are `097f8e5c` (answers to Round 1, v1.1) and `ad29ecc5`
  (`D2f16-045` applied); neither is squashed. `main` is judged at
  `410b444a`. One finding rests on the live text of an issue and is tagged
  `[moved state]`.
- **Dispatch:** five isolated read-only pass workers, one per pass (Pass 0
  to Pass 4), as `general-purpose` agents under read-only instructions,
  because Claude Code offers no `research` type. Five dispatched, five
  completed, no retry. All five passes ran because every pass held Round 1
  findings that the revision answered. Each worker verified its pass's
  Round 1 findings on disk first and then reviewed the changed text and its
  ripple; none saw another pass's output. Pass 0 ran beside the others, as
  in Round 1: the ten rows are readable EARS sentences, so the halt for
  pervasive ambiguity could not apply.
- **Scope addition (`D2f16-037`):** none called out. Every change since
  `1d38431e` answers a Round 1 finding or applies `D2f16-045`, the ruling on
  `R1-OBJ-02`; `REQ-AGT-010`, `REF-0044-04` and `REF-0044-05` answer
  `R1-OBJ-01`, `R1-REC-03`, `R1-RISK-02` to `R1-RISK-10` and `R1-REC-02`.
- **Round 1 findings:** 33. Closed or resolved on disk: 30. Still open, each
  in one part: `R1-OBJ-01`, `R1-RISK-07` and `R1-RISK-10`.
- **Raw new findings:** 30 (Pass 0: 6, Pass 1: 5, Pass 2: 7, Pass 3: 6,
  Pass 4: 6), consolidated to 17 new findings (`R2-COR-01` to `03`,
  `R2-RISK-01` to `06`, `R2-REC-01` to `08`) and two retained ones.
- **Duplicates merged:**
  - The preamble sentence (Passes 0 and 2) into `R2-COR-02`.
  - The value of `antigravityVerified` before a passing launch (Passes 0,
    2, 3 and 4) into `R2-COR-03`; the part about when case 04 first runs
    stays apart as `R2-RISK-02`.
  - The comparison rule of the `research` span (Passes 0 and 1) and the
    `rfc-writer` hand-off (Pass 1) into the open part of `R1-OBJ-01`.
  - The Antigravity built-in `research` path (Passes 2 and 4) into
    `R2-RISK-03`.
  - The test record of `REF-0044-03` (a Pass 2 correction candidate and the
    Pass 4 verification of `R1-RISK-07`) under the retained `R1-RISK-07`.
  - The path lists (Pass 4) under the retained `R1-RISK-10`.
  - The Codex condition (Passes 0 and 2) into `R2-REC-02`.
  - The order in which the case 10 test lands (Passes 1 and 4) into
    `R2-REC-01`.
  - The wording of the `D2f16-045` grant (Passes 0 and 1) into `R2-REC-04`.
  - A Pass 2 recommendation that `REQ-AGT-005` names fewer rows than the
    table into `R2-COR-01`, which holds the record of overlaps.
- **Class changes during consolidation:**
  - The Pass 2 correction candidate on the test record stays a risk under
    its origin ID `R1-RISK-07`; an unresolved risk blocks a pass in the
    same way.
  - The value of `antigravityVerified` was raised as `REC` by Pass 0, `COR`
    by Pass 2 and inside risks by Passes 3 and 4. It is `R2-COR-03`: the
    key is required, its one defined value does not exist when the roster
    first lands, and a roster without the key stops sync, so the three
    statements cannot hold together.
  - The preamble sentence is `R2-COR-02` and not `REC`: two statements in
    the normative section disagree. Its impact is low and its fix is one
    sentence.
  - `R1-RISK-08` was reported by Pass 4 as open because no issue number is
    named. It is counted resolved: the ledger disposition is an allowed one
    (residual risk with owner, trigger and section), the question stands
    under `## Unresolved questions` with its owner and a suggested answer
    bound to acceptance, and `D2f16-022` bites when the features are
    registered.
- **Dropped during consolidation:**
  - A Pass 1 recommendation that the first unresolved question changes more
    text than "this bullet and the names in `REQ-AGT-008` only". The
    pending ruling on existing types carries one finding, `R1-RISK-01`, and
    no second one is raised on it.
  - A Pass 1 recommendation that the writer pointer, the removal of a
    rejected type's entry and the path lists sit in a supplement under
    review alone. Round 1 accepted that home for the pointer
    (`R1-REC-06`), and no ruling asks for a check.
  - A Pass 3 note on what the first `antigravityVerified` record carries,
    covered by `R2-COR-03`.
- **Prose nits routed to `doc-reviewer`:** one, the Antigravity "Tool
  grant" cell of `REF-0044-02` carries the launch sentence, which is a
  model matter.
- **Author's stated context, tested:**
  - Size. The RFC is 22,203 characters. No passage is bulky non-normative
    material; the template, the forms, the overlap table, scope, risks and
    further alternatives are in supplements, and no requirement table sits
    in a supplement. No repository rule sets 20,000 characters; the profile
    budgets hold (`rfc-writer` 46,942 characters of room, `rfc-reviewer`
    2,944 on its largest resolution and 235,678 on the RFC-0044 one). No
    finding.
  - `REQ-AGT-010` answers `R1-OBJ-01` for the `research` half; see the
    retained finding.
  - The launch sentence in the generated `description` overrides no
    Accepted text: no row, Design passage or requirement-named test pins
    the description (assertions use a wildcard).
  - `antigravityVerified`: see `R2-COR-03`.
  - Fresh IDs in the RFC-0005 amendment: see `R1-RISK-07` and
    `R2-RISK-01`.
- **Checked and found clean by the passes:** every `D*` ID the three files
  cite is a row in `docs/decisions.md` at `ad29ecc5`; `check:refs` reports
  0 blocking; every failure clause of the ten rows names owner, action and
  retest and has a control with input and outcome, apart from the
  sub-clauses in `R2-REC-03`; proof tags match; the rule of `D2f16-045`,
  the two recorded facts and the failure action agree in `REQ-AGT-003`,
  `REQ-AGT-004`, Design "Tools", `REF-0044-02`, `REF-0044-03`, the retest
  row of `REF-0044-04` and case 04, apart from the wording in `R2-REC-04`;
  the quotes of `REF-0044-03` match their Accepted rows; the key sets of
  `REQ-AGT-003`, `REF-0044-02` and case 03 agree on all six paths; every
  scope item of `#475` has a home in `REF-0044-04`; the seven issues the
  files name are open; no personal name, address, home path or session
  shorthand appears (`P11`); no network access or dependency is added
  (`P4`, `P13`); no feature entry is added while Proposed.

## REV-0044-03: Consolidated findings

Authorities are cited as at `ad29ecc5`. "RFC" is `rfcs/0044-agent-types.md`,
"reference" is `docs/engineering/rfcs/0044-agent-types-reference.md` and
"test plan" is `docs/engineering/rfcs/0044-agent-types-test-plan.md`. Line
numbers are as at `ad29ecc5`. Each resolution condition states the outcome
that closes the item; a mechanism named after "for example" is one way among
others. Findings with an `R1` ID are Round 1 findings still open in the part
stated; all other Round 1 findings are closed and appear in the ledger
section only. Every `R2` finding sits on text the revision added or changed
unless tagged `[late-catch]`.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R2-COR-02] Pass 0 | rfcs/0044-agent-types.md:56-59 (Requirements preamble) against :67, :72, :73 | Authority: REQ-GOV-020, D40ff-008
Finding: The preamble defines "the check" as npm run agents:sync -- --check and then says "every other row fails the check alone". Three rows fail something else: REQ-AGT-004 fails a qualification run, REQ-AGT-009 fails npm run governance:sync -- --check and REQ-AGT-010 fails a repository test. The sentence was added to answer R1-REC-07, whose question (what sync does in each failing state) it does answer.
Evidence: RFC:58-59 "Sync stops without writing only under `REQ-AGT-001`; every other row fails the check alone."; RFC:67 "then the qualification run shall fail"; RFC:72 "then that command shall exit non-zero"; RFC:73 "then the repository test of case 10 ... shall fail".
Resolution condition: the preamble's statement of what fails agrees with each of the ten rows. For example, it says that no other row stops sync and that each row names its own failing command.

[R2-REC-02] Pass 0 | rfcs/0044-agent-types.md:64 (REQ-AGT-001) against :107-109; test plan:21 | Authority: REQ-GOV-029, P17
Finding: [ambiguity] The Codex condition has two wordings. The row generates the Codex definition "where the tree holds `agents/codex.json`"; Design says a tree with "neither `agents/codex.json` nor `rfcs/0023-harness-codex.md`" gets no Codex output, "as now". For a tree that holds the RFC-0023 file and no agents/codex.json the row reads as five definitions and exit 0, while today's generator fails that tree. Case 01a tests the other two states.
Evidence: tools/agent-sync/src/codex.ts:113 returns early only when both files are absent and otherwise reports an unreadable source.
Resolution condition: the row and Design state one condition for Codex output, and the outcome for a tree holding only the RFC-0023 file is stated or left by name to the Proposed RFC-0023 row that owns it.

[R2-REC-03] Pass 0 | rfcs/0044-agent-types.md:67, :70, :71, :72, :177-179; test plan:27, :31, :32, :34 | Authority: REQ-GOV-029
Finding: [ambiguity] Five small determinacy gaps in diagnostics and controls. (1) REQ-AGT-007 fails "naming the generated file, its line", but one source link reaches up to six generated files; neither the row nor case 07 says whether one path or each is named. (2) The exit status of npm run governance:sync -- --check for a missing or malformed roster is unstated; Design says only that the state gives REQ-AGT-009 nothing to read. (3) The row says "skeleton fence" and case 09b says "four-backtick fence", with no rule for which fence of the section is the skeleton. (4) The sub-clause "a path of another form" of REQ-AGT-008 has no control whose path lacks the -agent- form; controls 3 and 4 both match the form with another name. (5) The absent edit, absent shell output file and absent child file of REQ-AGT-004 share controls 1 and 2, whose stated outcomes name only the reply or the written file, while the row says the run names "what is missing".
Evidence: RFC:70; test plan:31 "naming the generated file, its line and the prompt"; RFC:177-179; test plan:34; test plan:32 controls 1 to 4; test plan:27.
Resolution condition: case 07 names the path or paths its diagnostic carries; the RFC states what governance:sync -- --check returns for a missing or malformed roster; the row or reference identifies the skeleton fence by one rule; case 08 holds a control whose path lacks the -agent- form; and case 04 says whether each missing effect is named.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R1-OBJ-01] Pass 1 | rfcs/0044-agent-types.md:73 (REQ-AGT-010), :44-45, :115-125; reference:230-245; test plan:35 | Authority: D2f16-001
Finding: Still open in one part. Closed parts: the span form is fixed in the text with its authority; the scanned set, fenced blocks and off-form spans are stated and proved by case 02; and REQ-AGT-010 with case 10 fails the rfc-reviewer prompt and skill as they stood at 1d38431e on the `research` spans and the missing dispatch reference, so the check no longer passes on that half of the motivating state. Open part: the Round 1 condition asked for an outcome showing that "the research and rfc-writer dispatches are roster types or are reported". (a) The rfc-writer hand-off is neither. REQ-AGT-010 forbids only the span `research` and REQ-AGT-002 sees only agent: spans, so a tree in which agents/prompts/rfc-reviewer.md:18 and agents/skills/rfc-reviewer/SKILL.md:35 keep the plain `rfc-writer` span with no rfc-writer roster entry passes every check. D2f16-001 covers types an instruction directs an agent to "dispatch, launch or hand work to", its rationale and Motivation both name rfc-writer, and only an unenforced sentence of REF-0044-04 addresses it. (b) "no code span `research`" does not say whether a span must equal research or only contain it: SKILL.md:104 dispatches the same type in the span `TypeName: "research"`, so under the equality reading case 10 passes while the skill still names the type, and two test authors derive different tests.
Evidence: RFC:73 "shall each hold a dispatch reference and no code span `research`"; RFC:44-45 "prompts dispatched `research` and `rfc-writer` types that no generated definition provided"; reference:235, :237 list the two rfc-writer lines; reference:242-243 "The implementing change writes each as a dispatch reference to a roster type or rewords it to name no type"; test plan:35 control outcome names "the span `research` and the missing dispatch reference" only.
Resolution condition: the RFC states an observable check outcome for the rfc-writer hand-off in those two files (a roster type or reported), with a control in TC-0044-01, or states with its authority that the hand-off is outside D2f16-001 and stops counting it in Motivation and REF-0044-04; and the row or Design states the comparison for the `research` span so that case 10's outcome for a file holding `TypeName: "research"` is determined. For example, REQ-AGT-010 and case 10 may cover the `rfc-writer` span and any span that names research as a launch argument.

[R2-REC-01] Pass 1 | reference:30-32, :242-243; rfcs/0044-agent-types.md:239-240; test plan:35 | Authority: AGENTS.md "Process for every task" steps 2 to 4, D2f16-022
Finding: No text says which change carries the case 10 test and the rewritten instructions. REQ-AGT-010 needs a dispatch reference in each file, REQ-AGT-002 needs it to name a roster type, and REQ-AGT-008 needs a new type's agent RFC file to exist, so the test can pass only once the pass-worker type has a roster entry and its agent RFC is on disk. REF-0044-01 says the generator change and the agent RFCs "follow" without ordering them against each other. The order can be met; it is unstated, and the feature that lists REQ-AGT-010 maps to #475 without saying that the agent RFCs land before that issue closes.
Evidence: reference:31-32 "`REQ-AGT-010` passes once the types that the `rfc-reviewer` prompt and skill dispatch have roster entries."; RFC:239-240.
Resolution condition: one place states the change in which the case 10 test and the rewritten instructions land, relative to the generator change and to the agent RFCs of the types the two files dispatch, and that the first feature stays mapped to an open issue until REQ-AGT-010 passes.

[R2-REC-04] Pass 1 | rfcs/0044-agent-types.md:200-202, :226-228 against :135-141; reference:149 | Authority: D2f16-045
Finding: The rule of D2f16-045, its two recorded facts and its failure action agree across the three files, with three wording differences. (1) "Security and privacy" states "an Antigravity definition holds every tool (`D2f16-045`)" as fact, where Design "Tools" says the decision "takes" omission to grant every tool and records a probe that found otherwise. (2) The Alternatives bullet on an explicit tools list names no drawback of the chosen rule and no reversal trigger, although Design records one and the report to the commander in REQ-AGT-004 acts as the trigger. (3) The decision's second failure clause covers any launched agent that lacks a tool its role needs; REQ-AGT-004 covers the case 04 launch, and the RFC does not say where the wider clause lives.
Evidence: RFC:226-228; RFC:135-141; RFC:200-202; docs/decisions.md row D2f16-045 "If a launched agent lacks a tool its role needs, the session that launched it reports the agent, the tool and the Antigravity version to the commander before anyone changes the definition."
Resolution condition: the security sentence words the grant as the decision's rule, as "Tools" does; the Alternatives bullet carries the drawback and trigger or points to them; and the RFC says that the decision's second failure clause applies to launches outside case 04 as the decision states it, or carries it.

[R2-REC-05] Pass 1 | rfcs/0044-agent-types.md:44-47 (Motivation); reference:222, :225 | Authority: rfcs/TEMPLATE.md "Motivation", issue #475 definition of done
Finding: Motivation gives two misses. The second, that the hook-writer definitions REQ-HRN-174 requires existed on no harness while the check passed, is carried by no RFC-0044 row: after this RFC the check still passes with hook-writer absent. The scope table sends the REQ-HRN-174 test to a later agent RFC and leaves the requirement-scanning roster test as an item of #475 "to keep or drop", while the issue's definition of done asks that sync fail on a "required type it does not generate". A reader of Motivation expects both misses closed here.
Evidence: RFC:45-47; reference:225 "No RFC-0044 row; it stays an item of `#475` for its owner to keep or drop".
Resolution condition: Motivation or a non-goal sentence says that this RFC does not detect a required type that is not generated and names where that is decided.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R2-COR-01] Pass 2 | reference:178-191 (REF-0044-03 table); rfcs/0044-agent-types.md:68 (REQ-AGT-005), :186-187 | Authority: RFC-0000 "Amendments", REQ-GOV-026, D2f16-045
Finding: REF-0044-03 is the record of what RFC-0044 overrides in Accepted text, and the RFC says it "records each overlap". Omitting the Antigravity tools key (D2f16-045, applied in the second delta commit) overrides two Accepted RFC-0005 passages that the table does not name. (1) The rollback procedure of REQ-HRN-183 in RFC-0005 "Security and privacy" tells the session commander to remove write_file and edit_file from the Antigravity tools of the reviewer roles and to invert the Antigravity branch of the write-permission check; under REQ-AGT-003 a definition has no tools list to remove names from, and restoring a read-only Antigravity role needs the key the row forbids. (2) RFC-0005 Design "Antigravity subagents" says the generated issue-writer definition "receives `write_file` and `edit_file` under `REQ-HRN-183`". Separately, the table says REQ-AGT-005 narrows row REQ-HRN-281 and that the row takes a superseding row, while REQ-AGT-005 names only "RFC-0005 Design"; the other narrowing rows name each Accepted row they touch, which is what closed R1-COR-11.
Evidence: rfcs/0005-agent-harness.md:1598-1605 "remove `write_file` and `edit_file` from their Antigravity `tools` and `write_file` from those of `doc-reviewer`" and "invert the Claude Code, Cursor and Antigravity branches of `subagentWritePermissionDefect`"; :1360-1362; RFC:68 "Narrowing under `P19` the `model: inherit` that RFC-0005 Design gives Claude Code and Cursor definitions"; reference:183 "Row `REQ-HRN-281` ... Narrowed by `REQ-AGT-005` for the `model` key".
Resolution condition: REF-0044-03 names each of the two passages with its effect on acceptance, or states why each stands; and REQ-AGT-005 and the table name the same set of narrowed rows and passages. For example, the table may say that the RFC-0005 amendment rewrites the rollback's Antigravity steps and what a rollback does on Antigravity once no list exists.

[R2-COR-03] Pass 2 | rfcs/0044-agent-types.md:83-84, :87-88, :138-141, :239-243; reference:134, :266; test plan:22 | Authority: REQ-AGT-001 (malformed clause), REQ-GOV-029, P8
Finding: The required roster key antigravityVerified has no value it can hold when the roster first lands. Design gives it one meaning, the agy version of the last launch that passed REQ-AGT-004; a roster without the key is malformed and stops sync; and the REQ-AGT-004 feature is failing at acceptance, with the one recorded launch on the installed build not passing. The three statements cannot hold together, so the change that adds the roster has no valid content for the key, and the retest trigger that compares the installed version with the key has no defined behavior in that state. The JSON type of the two top-level keys and the outcome for an unknown top-level key or a types value that is not a list are also unstated; kind 2 of "malformed" speaks of entries.
Evidence: RFC:83-84 "`antigravityVerified` holds the `agy` version of the last launch that passed `REQ-AGT-004`"; RFC:87-88 "lacks one of those two top-level keys"; RFC:138-140 "found a definition without the key holding no write, edit, shell or delegation tool"; reference:134; reference:266 "`agy --version` differs from `antigravityVerified` in the roster"; test plan:22 input 3 is the only top-level case.
Resolution condition: the text states the value the key holds before any launch has passed and its JSON type, such that the retest trigger of REF-0044-04 is defined in that state; and it states whether an unknown top-level key or a wrong-typed top-level value is malformed, with a case 01b input for whichever outcome it states.

[R2-RISK-03] Pass 2 | rfcs/0044-agent-types.md:73 (REQ-AGT-010); reference:27-32, :239, :242-245, :263-274 | Authority: P24, D2432-008, D2f16-001
Finding: REQ-AGT-010 removes the `research` span from the rfc-reviewer skill, which today carries the Antigravity orchestration path the skill calls verified: the built-in `self` orchestrator with built-in `research` workers. On Antigravity `research` is a type the harness provides, so D2f16-001's outcome already holds there; REF-0044-04 calls `general-purpose` and `self` harness built-ins that stay outside dispatch references and does not say the same of `research`. Meeting the row retires a working dispatch path on that surface in favor of a generated pass-worker type, and nothing conditions that on the replacement having launched there: a roster entry may name a Proposed agent RFC, and the residual table has no row for the changed orchestration path.
Evidence: agents/skills/rfc-reviewer/SKILL.md:99-104 "Run the orchestrator cleanly using either verified path" and "**Preferred (`self` orchestrator + `research` workers):**"; reference:243-245 "`general-purpose` and `self` are harness built-ins, which a dispatch reference cannot name"; reference:27-28 "so an entry may name a Proposed agent RFC".
Resolution condition: the RFC or REF-0044-04 states how the Antigravity built-in `research` is treated beside `general-purpose` and `self`, and either states what is observed on Antigravity before the two files drop that path or records the gap as a residual risk with owner, trigger and recovery.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R2-RISK-04] Pass 3 | rfcs/0044-agent-types.md:226-233; reference:266; test plan:57-60 | Authority: D2f16-002, REQ-SEC-164, D40ff-008
Finding: The residual risk rewritten for D2f16-045 (a tool outside the credential-guard matcher that reads files passes unguarded) has a revisit whose evidence cannot show whether the risk grew. The record is the launch's command, agy version, session model and exit status; none says which tools the launched definition held or sets them against the matcher. The risk is also concrete today: the repository's research note lists active Antigravity tool names outside the matcher, one of which reads content, and the plan the RFC cites as S2 had the matcher cover every read tool of a list that no longer exists. D2f16-002 keeps credential protections in force through settings and hooks.
Evidence: RFC:230-233 "That change carries the launch's command, `agy` version, session model and exit status"; tools/agent-sync/src/sync.ts:429 matcher read_file, write_file, edit_file, run_command, call_mcp_tool and mcp_ names; docs/research/40ff-1-agy-mech-mechanisms.md:188-194 lists manage_task, schedule, search_web, list_resources, read_resource, invoke_subagent, define_subagent, send_message, manage_subagents and ask_question.
Resolution condition: the residual-risk text states what the revisit examines about the risk and where that is recorded, or states that the risk is accepted without that comparison and names the issue that owns widening the matcher; REF-0044-04 and the case 04 proof note say the same. For example, the evidence may list the tool names the launch reports, set against the matcher.

[R2-RISK-05] Pass 3 | rfcs/0044-agent-types.md:218 (`.grok/agents/` row) | Authority: D40ff-008, REQ-HRN-171, RFC-0019 REQ-HCU-010
Finding: [moved state] The row names #495 as owner of two things: the inert credential denies on the agent CLI 2.x and the unobserved question of whether a project .grok/ directory changes which settings load. The body of #495, read live in this round, holds neither: its scope is generating the design-principles rule under .grok/, agent directory precedence and the drift check. The inert-deny gap already has recorded owners elsewhere. The cell also says "those denies are inert", while RFC-0005 limits inertness to one rule form and names the controls that cover the declared gap.
Evidence: issue #495 "In scope: generate `.grok/rules/design-principles.md`; decide whether to generate `.grok/agents/` after one sign-in-free discovery check; add `.grok/` to the generated directories and the always-loaded count."; rfcs/0019-harness-cursor-agent-cli.md REQ-HCU-010 cites other issues for the inert form; RFC-0005 "Harness permissions and allow rules" says the leading-slash Read rules stay inert in 2.x and that built-in sensitive-file checks, corpus-guard and git hooks cover the declared gap.
Resolution condition: the row's owner for the inert-deny gap is an issue or requirement that records that gap; the settings-load question is recorded in the issue the row names, or the row says who adds it there and when; and the cell's wording on which denies are inert agrees with RFC-0005.

[R2-RISK-06] Pass 3 | rfcs/0044-agent-types.md:240-243; test plan:60-61 | Authority: P14, RFC-0008 "Test isolation and the leak check", REQ-BLD-201
Finding: The new text makes the REQ-AGT-004 feature wait for "a test named `REQ-AGT-004 environment:`" that "runs the launch". Every node --test process runs with a temporary HOME, and features:check runs a passing feature's test files the same way. A signed-in agy launch cannot run there without the real HOME, and RFC-0008 sends a suite that needs it to the session commander or the maintainer as a finding with a suggested exemption. The three files do not say how this test obtains sign-in, whether it runs under the real HOME with an all-tools agent and no credential guard, what it does where agy is absent, or that each features:check run would then make four token-spending launches of up to 900 seconds.
Evidence: test plan:60-61 "Until a test named `REQ-AGT-004 environment:` runs the launch, that feature stays `failing`"; RFC-0008 "Test isolation and the leak check" creates a temporary HOME for each test process and routes a suite that needs the real one to the session commander or the maintainer; no existing environment: test under tools/agent-sync/test or tools/harness-eval/test launches a signed-in harness.
Resolution condition: the test plan states how the REQ-AGT-004 environment: test runs under test isolation, what it does where agy is absent and where its writes land relative to the leak check's watched places. For example, a recorded real-HOME exemption with its owner, or a test that checks recorded launch evidence.

[R2-REC-06] Pass 3 | rfcs/0044-agent-types.md:216, :222-224 | Authority: P8, D65ce-066, REQ-HRN-183
Finding: Two statements claim slightly more than is shown. (1) The row for .cursor/agents/ gives a "control in force", while REF-0044-02 says only the Cursor editor reads that path and REF-0044-04 says the editor is unevaluated: the denies are checked in, and their effect on the one surface that reads the path is unobserved. (2) "The calling session's check of changed files and its ownership of commits catch a breach" covers changes inside the repository; an all-tools agent's writes outside it, and its own commit or push, are not caught by that check, and commit ownership is itself a prompt statement under REQ-HRN-183.
Evidence: reference:158-160; reference:273 "Cursor editor: unevaluated (`D65ce-066`)"; RFC:222-224.
Resolution condition: the row says the .cursor/agents/ denies are checked in and unobserved on the editor, or gives evidence that the editor enforces them; and the sentence limits its claim to changes inside the repository and names what covers the rest or says it is uncovered.

[R2-REC-07] Pass 3 | rfcs/0044-agent-types.md:90-92 (Malformed, kind 4); test plan:22 (case 01b, inputs 7 and 8) | Authority: P10
Finding: [ambiguity] Kind 4 rejects "a `prompt` or `profile` path outside `agents/prompts/` or `agents/profiles/`" without saying that the path is judged after its parent-directory segments are resolved. Input 8 uses docs/x.md only, so a path whose text starts inside the directory and climbs out of it has no stated outcome, and sync inlines the named file into six definitions.
Evidence: RFC:90-92; test plan:22 "(8) entry whose `prompt` is `docs/x.md`".
Resolution condition: the definition says the path is compared after normalization, or that any parent-directory segment is malformed, and case 01b has an input with such a segment that sync and the check reject.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R1-RISK-07] Pass 4 | reference:203-208 (REF-0044-03 "Tests") | Authority: REQ-BLD-045, REQ-BLD-097, RFC-0000 "Amendments"
Finding: Still open in one part. Closed parts: the order of the RFC-0005 and RFC-0041 amendments against acceptance and the generator change, the treatment of REQ-HRN-271, the owner of the changed tests, the Test changes entry and what it cites. Open part: the rule that identifies the tests does not reach them. It is limited to tools/agent-sync/test/sync.test.ts and six ID prefixes. Run against the tree it finds five tests there and none named REQ-HRN-183, because that file holds no test whose name starts with that ID: all seven are in tools/agent-sync/test/agent-write-perms.test.ts, and four of them assert the Antigravity tools line or write_file and edit_file in it. It also misses the test named REQ-ISS-016 at tools/agent-sync/test/issue-writer-sync.test.ts:410, which asserts model: inherit on Claude Code and Cursor and the exact five-name Antigravity tools line, although the table records REQ-ISS-016 as narrowed.
Evidence: reference:203-206 "Tests in `tools/agent-sync/test/sync.test.ts` whose names start with `REQ-HRN-005`, `REQ-HRN-179`, `REQ-HRN-183`, `REQ-HRN-271`, `REQ-HRN-281` or `REQ-HRN-283`"; agent-write-perms.test.ts:159, :172, :237, :405 (test names) and :115-116, :142-145, :421-422 (assertions); issue-writer-sync.test.ts:447, :453, :459.
Resolution condition: the rule or a list in REF-0044-03 reaches every requirement-named test whose assertion the REQ-AGT rows break, in whichever test file it sits, including those named REQ-HRN-183 and REQ-ISS-016. For example, the rule may drop the file name and add REQ-ISS-016 to the prefixes.

[R1-RISK-10] Pass 4 | reference:247-257 (REF-0044-04 "Path lists") | Authority: P24, REQ-HRN-066
Finding: Still open in one part. Closed parts: the paragraph lists the lists that gain the two directories, binds them to the pull request that first generates them and names an owner for a miss; each named list exists and names the generated directories today. Open part: the paragraph introduces "each list that names the generated directories" and then enumerates them, and three lists are absent. (1) The artifact list of the scheduled harness evaluation, which Round 1 named and which decides whether a changed file makes the evaluation due; a miss is silent. (2) The generated-prefix list of the Markdown linter; without the two directories the new definitions are linted, duplicate-checked and owed a doc-review verdict as hand-written files. (3) The source sentence of the AGENTS.md hard rule that the paragraph does name.
Evidence: tools/harness-eval/src/scheduled.ts:64 PFX_ART names agents/, .claude/, .cursor/, .agents/ and .codex/; tools/md-lint/src/generated.ts:23-32 GENERATED_PREFIXES; agents/hard-rules.json:39 "Change generated files in `.claude/`, `.cursor/`, `.agents/` and `.codex/` through their source".
Resolution condition: the enumeration holds these three lists, or the paragraph states for each why it stays as it is, or the paragraph is worded as a rule (every list found by a stated search) instead of a closed enumeration.

[R2-RISK-01] Pass 4 | reference:193-208 (REF-0044-03 "Order", "Tests") | Authority: REQ-GOV-026, P19, REQ-HRN-183, D2432-008
Finding: The amendment gives REQ-HRN-179, 183, 271 and 281 fresh IDs, and "Order" and "Tests" record only the tests whose model or tools assertions change. A superseded ID has other consumers that the text does not name. REQ-HRN-183 itself requires every role prompt to cite the literal ID and makes sync and the check fail when it is absent, and the reference checks hard-fail a citation of a superseded ID, so after the amendment the role prompts, the sync check that looks for the literal, the Codex golden fixtures and the feature entry that lists the ID must move to the successor in the same pull request. Tests named for the four IDs whose assertions do not change also carry a superseded ID in their names and fall outside the stated rule.
Evidence: REQ-HRN-183 "the canonical prompt of each generated role ... shall state the role's write boundary, citing `REQ-HRN-183`"; the ID occurs in five prompts under agents/prompts/, in agents/skills/rfc-reviewer/SKILL.md, 24 times in tools/agent-sync/src/sync.ts and in docs/features.json under F-HRN-179; agent-write-perms.test.ts:258, :339, :375 are named REQ-HRN-183 and assert neither a model nor a tools line.
Resolution condition: REF-0044-03 states, for each of the four superseded IDs, what the amendment pull request does with the ID's other consumers (the literal citation that the role prompts and the sync check hold, requirement-named tests whose assertions stay the same, test fixtures and the feature entries that list the ID), or states a recorded reason the IDs are kept.

[R2-RISK-02] Pass 4 | rfcs/0044-agent-types.md:67 (REQ-AGT-004), :135-143; test plan:55-63; reference:263-274 | Authority: P24, D2432-008, D2f16-045
Finding: The first run of case 04 has no stated position relative to the merge of the generator change. That change removes the tools list from the five Antigravity definitions that carry one today, and the RFC records a probe on the installed build in which a definition without the key held no write, edit, shell or delegation tool. The test plan says only that the case runs before the REQ-AGT-004 feature is set to passing, so the change can merge, and five working definitions can change on a real surface, before the one proof of the omitted-key grant has run. REF-0044-04 gives a launch after merge and a recovery for Claude Code and both Cursor surfaces and none for Antigravity. This does not question D2f16-045; it asks when the proof the RFC names for it first runs and what state the definitions are in while the commander rules on a failed run.
Evidence: RFC:138-141 "the decision postdates that probe, so `REQ-AGT-004` is what shows the installed build's behavior"; test plan:55-57 "It runs before the `REQ-AGT-004` feature is set to `passing` and again on the release retest"; reference:149 "generated with five or six tool names"; reference:271-273 hold recoveries for three surfaces.
Resolution condition: the RFC or TC-0044-01 states whether the first case 04 run precedes or follows the merge of the generator change and, if it follows, the state of the five existing Antigravity definitions between the merge and the commander's ruling on a failed run. For example, the first run may happen on the generator pull request's branch with its evidence in that pull request.

[R2-REC-08] Pass 4 | reference:271-273 (recovery cells); test plan:31, :35; rfcs/0044-agent-types.md:266-271 | Authority: P8, P25, REQ-BLD-097
Finding: Two precision gaps in verification text. (1) The recoveries for Claude Code, the Cursor agent CLI and the Cursor editor revert generator behavior that REQ-AGT-005 or REQ-AGT-001 requires once Accepted, and do not say what happens to the requirement-named tests and the feature status in that state; a revert alone leaves those tests failing, and loosening them needs a Test changes entry that cites a requirement change. (2) Test inputs are pinned to commits that exist only on the unmerged branch: the control of case 10 is "Copies of the two files as at `1d38431e`" and case 07 cites a line "at `1d38431e`". Under squash-only merging those commits are not on main. The two rfc-reviewer files and the agent sources do not differ between 410b444a and ad29ecc5, so a commit on main serves the same purpose. [late-catch] The 042c1157 pins in Sources S1 to S3 share the cause and predate v1.1.
Evidence: reference:271 "Recovery: revert the generator's Claude Code model line and run sync"; test plan:35; the branch that contains 1d38431e is the feature branch alone; the files under agents/ do not differ between 410b444a and ad29ecc5.
Resolution condition: each recovery names the state of the affected REQ-AGT tests and feature after it; and the control of case 10 and case 07 name inputs a later session can obtain from main. For example, committed fixture copies or a commit reachable from main.
```

## REV-0044-04: Disposition Ledger

The author's ledger answers all 33 Round 1 findings. Each row below copies
the author's disposition and evidence and adds this round's audit after
"Audit:". In the author's evidence, RFC is `rfcs/0044-agent-types.md`, REF
is `docs/engineering/rfcs/0044-agent-types-reference.md` and TP is
`docs/engineering/rfcs/0044-agent-types-test-plan.md`, with line numbers as
at `ad29ecc5`.

Audit result: the ledger is complete. Every Round 1 ID is present with a
disposition its class allows; every `Fixed` row names a delta commit and
file lines, and every cited line was opened at `ad29ecc5` and holds the text
the row describes; the `Ruled` row cites `D2f16-045`, which is a committed
row whose rule is applied on disk; each `Residual risk recorded` row names
owner, trigger and section; the `Answered` row engages the finding; the
ledger holds no private path, address or transcript text (`P11`). Three
`Fixed` rows (`R1-OBJ-01`, `R1-RISK-07`, `R1-RISK-10`) describe fixes that
are on disk and meet their resolution conditions in part; those findings
keep their origin IDs in `REV-0044-03`. A partial fix is not an evaded or
contradicted entry, so the ledger is not marked incomplete. One evidence
clause is inexact and is noted in its row (`R1-RISK-07`).

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` | `097f8e5c`, RFC:73 (new `REQ-AGT-010`: the `rfc-reviewer` prompt and skill each hold a dispatch reference and no `research` span), RFC:115-125 (span defined as any code span starting `agent:`; scanned set is every `.md` under the four directories; fenced blocks skipped; an off-form span fails as an unknown type; the RFC fixes the form, so the question left `## Unresolved questions`), RFC:65, REF:230-245 (instructions at `1d38431e`), TP:25 (fence and off-form controls), TP:35 (case 10 control uses the two files as at `1d38431e` and reports `research` and the missing reference). Met another way than the example: a fixed two-file obligation with its own test instead of a rule over every instruction. Probe: `git grep -n -E 'agent:[a-z]' -- agents` returns no match at `db7ec71e`. Audit: still open in part. The cited lines hold the stated text and the probe reruns with no match at `ad29ecc5`; the `research` half of the condition is met. The `rfc-writer` hand-off is neither a roster type nor reported, and the comparison for the `research` span is unstated. Origin ID retained. |
| `R1-OBJ-02` | `OBJ` | `Ruled` | `D2f16-045` (a generated Antigravity definition carries no `tools` field, which grants every tool, so no list is left to complete). Applied in `ad29ecc5` at RFC:66 (no `tools` key in `.agents/agents/`; a definition that carries one fails the check), RFC:67 (a failed launch is reported to the commander and the definition stays unchanged), RFC:135-143 (a list is the permitted set and a default set applies when the key is omitted, per the vendor page; the `agy` 1.6.6 probe; `REQ-AGT-004` shows the installed build's behavior), RFC:81-86 (the roster holds no tool list), RFC:201-203, REF:117-136, REF:149, REF:162-165, REF:180-182, TP:26, TP:27; the first unresolved question left in `097f8e5c`. Audit: closed. `D2f16-045` is a row of `docs/decisions.md` at `ad29ecc5` by the commander; the rule, both recorded facts and the failure action are on disk and agree across the three files; the tool-list question is gone. Wording differences are `R2-REC-04`; ripple is `R2-COR-01`, `R2-RISK-02` and `R2-RISK-04`. |
| `R1-COR-01` | `COR` | `Fixed` | `097f8e5c`, RFC:71 (`<name>` equals the entry's type; another form or name fails), RFC:72 ("each agent RFC that a roster entry names"), RFC:177-179, TP:32 controls 3 and 4, TP:33 (a non-agent `-agent-` RFC in the input exits `0`). Probe: `git ls-files rfcs` filtered on `-agent-` lists four files. Audit: closed. The probe reruns with four files, none an agent RFC and none named by a roster entry. |
| `R1-COR-02` | `COR` | `Fixed` | `097f8e5c`, RFC:69 (two literal sentences; the match is "ends with"), RFC:151-154, REF:149, TP:30 (literal inputs; control 1 cuts the effort half). Met another way: the sentence moved from the harness rule file into the generated Antigravity `description`, so no rule-file text is matched. Audit: closed. No Accepted row, Design passage or requirement-named test pins the description text. |
| `R1-COR-03` | `COR` | `Fixed` | `097f8e5c` and `ad29ecc5`, RFC:67 (limit named by case 04; exceeding it fails; the failure action is now the report to the commander), TP:27 (900 seconds; control 1 is a 1-second limit for the no-reply clause; control 2 adds a two-name `tools` list, whose outcome rests on the vendor statement that a list is the permitted set), RFC:141-143 (the launch proves the four effects, not which tool produced each), RFC:237-243 and TP:53-63 (the feature stays `failing` until a test named `REQ-AGT-004 environment:` exists). Audit: closed on all four parts. How that test runs under test isolation is `R2-RISK-06`. |
| `R1-COR-04` | `COR` | `Fixed` | `097f8e5c`, RFC:64 (clause "has no roster type"; Codex definition where the tree holds `agents/codex.json`), RFC:107-109, TP:21 (inputs name both trees: twelve and ten files), TP:24 (case 01d). Probe: `grep -n existsSync tools/agent-sync/src/codex.ts` shows the skip needs both files absent. Audit: closed. The row and case 01a agree on the two tested states; the third state is `R2-REC-02`. |
| `R1-COR-05` | `COR` | `Fixed` | `097f8e5c` and `ad29ecc5`, RFC:87-93 (four kinds of malformed roster and what the diagnostic names; kind 1 now counts two top-level keys), RFC:64 (sync and the check stop for each), TP:22 (controls 3 to 8: missing key, now `antigravityVerified`, missing field, unknown key, duplicate name, name and path leaving their directory), RFC:81-86 (the roster holds no tool list, so no roster-side floor is left). Audit: closed. Each kind has a control. The new top-level key is `R2-COR-03`; path normalization is `R2-REC-07`. |
| `R1-COR-06` | `COR` | `Fixed` | `097f8e5c`, RFC:70, RFC:160-168 (inline links; fragment dropped; target resolved against the source file's directory; reference-style links and code spans outside), TP:31 (three literal links, one as at line 16 of the `issue-writer` prompt, one to the prompt itself). Audit: closed. Line 16 of that prompt holds the quoted link at `1d38431e` and `ad29ecc5`. |
| `R1-COR-07` | `COR` | `Fixed` | `097f8e5c` and `ad29ecc5`, TP:26 control 2 (generator template altered for `.claude/agents/` and, in a second run, for `.agents/agents/`, then sync, so disk equals the generated text), TP:28 control 3, TP:29 control 2, TP:30 control 2, RFC:130-132 (where a key is looked for), TP:26 control 3 (body text is outside). Audit: closed. |
| `R1-COR-08` | `COR` | `Fixed` | `097f8e5c`, RFC:147-150 (the type name decides; the roster holds no model; another value needs a decision amending `D2f16-004`), RFC:68 (repair is the generator; a missing key fails), RFC:81-86, REF:104-106 ("a child's model" removed), TP:22 control 5 (entry holding a `model` key), TP:28 control 2. Audit: closed. |
| `R1-COR-09` | `COR` | `Fixed` | `ad29ecc5`, RFC:135-143 (the stop-responding claim is removed: no `tools` list is generated, so no listed name can be unmapped), RFC:277-283 (S5 no longer lists that statement; page re-read in a browser on 2027-01-01). Audit: closed. The three files hold no stop-responding or unmapped-tool wording; the probe the text now cites is in the plan at the cited commit. |
| `R1-COR-10` | `COR` | `Fixed` | `097f8e5c` and `ad29ecc5`, RFC:66 (`.cursor/agents/` and `.agents/agents/` get the no-`tools` clause), REF:138-140 ("Keys" is descriptive), REF:146-151 (each cell cites the row that requires it; Antigravity, Codex and OpenCode keys equal the rows), REF:162-165 (today: a list of five names for four types, six for one), TP:26 (one case over the six paths). Audit: closed. The key sets agree on all six paths and the evidence note equals the generator. |
| `R1-COR-11` | `COR` | `Fixed` | `097f8e5c` and `ad29ecc5`, RFC:64, RFC:66 (also names the `write_file` and `edit_file` clause of `REQ-HRN-183`), RFC:68 (each row names what it narrows), RFC:183-187, REF:180-191 (items 1 to 5, the `REQ-HRN-183` allowlist clause and RFC-0041 `REQ-ISS-016`, each with its effect), REF:193-201 (`REQ-HRN-183` takes a fresh row in the amendment). Audit: closed. Items 1 to 5 each have a row with its effect, the relation to RFC-0041 is stated and the quotes match the Accepted rows. Overlaps that the second delta commit created are the new `R2-COR-01`. |
| `R1-COR-12` | `COR` | `Fixed` | `097f8e5c` and `ad29ecc5`, RFC:214-220 (one line per definition path: a control with its requirement, or a residual risk with owner and trigger), RFC:226-233 (rewritten for a definition that holds every tool). Audit: closed. No sentence asserts settings-level denies for a surface that has none. The owner of one row is `R2-RISK-05`; precision of two statements is `R2-REC-06`. |
| `R1-RISK-01` | `RISK` | `Residual risk recorded` | Owner: the commander (ruling requested). Trigger: the ruling. RFC:247-250 (`## Unresolved questions`, first bullet, with suggested answer), RFC:100-102 (the answer changes the "Existing types" bullet and the names in `REQ-AGT-008` only). Audit: resolved. Owner, trigger and section exist. No second finding is raised on the pending ruling. |
| `R1-RISK-02` | `RISK` | `Residual risk recorded` | Owners and triggers per route at REF:267-269 (skill links: session commander, a transcript spot-check; rule code span: the author of the `rfc-writer` agent RFC, its roster entry; hook profile path: session commander, the RFC-0005 amendment). RFC:165-168. Audit: resolved. |
| `R1-RISK-03` | `RISK` | `Residual risk recorded` | Owner: the session commander who records acceptance. Trigger: `npm run agents:sync` failing `REQ-HRN-254` when a rule names the RFC. REF:270. The `REQ-AGT-006` sentence no longer sits in the harness rule (RFC:69). Audit: resolved. The 9,329-character figure matches `docs/engineering/context-profiles.md` at `ad29ecc5`. |
| `R1-RISK-04` | `RISK` | `Residual risk recorded` | Owner: the session commander who starts the session. Trigger: evidence or a launch record naming a session model outside the stated family. REF:265, RFC:151-156 (the planner reads the description; the sentence informs), TP:53-63 (evidence names the session model). Audit: resolved. |
| `R1-RISK-05` | `RISK` | `Residual risk recorded` | `ad29ecc5`. Owner: session commander. Revisit trigger: a change of `antigravityVerified` (an `agy` version change); the trigger keyed to adding a tool name left with the roster's tool list. RFC:226-233 (a tool outside the `credential-guard` matcher that reads files passes unguarded; evidence under `## Environment evidence`; the change's code reviewer confirms it before merge; review alone enforces it). Probe: `git grep -n "matcher: 'read_file" -- tools/agent-sync/src/sync.ts` shows the matcher at line 429. Audit: resolved against its condition: evidence location, confirmer and "review alone" are stated, and the matcher is at line 429. What the revisit examines is the new `R2-RISK-04`. |
| `R1-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. Trigger: a change to the case 04 prompt. TP:45-52 (where the throwaway repository lives, how it is removed, the guard is not in force there), TP:53-55 (four parent launches and one child per run). Audit: resolved. The location is outside every place the leak check watches. |
| `R1-RISK-07` | `RISK` | `Fixed` | `097f8e5c` and `ad29ecc5`, REF:193-201 (the RFC-0005 and RFC-0041 amendments land in the pull request that changes the generator; `REQ-HRN-179`, `183`, `271` and `281` take fresh rows), REF:203-208 (the tests that change, now with those named `REQ-HRN-183` that assert an Antigravity tool name, their owner, the `## Test changes` entry and what it cites). Audit: still open in part. Order, row treatment, owner and entry are on disk. The test rule names one file and does not reach the tests: the named file holds no test named `REQ-HRN-183`, so the clause "now with those named `REQ-HRN-183`" matches none there. Origin ID retained. |
| `R1-RISK-08` | `RISK` | `Residual risk recorded` | `ad29ecc5`. Owner: session commander. Trigger: `agy --version` differs from `antigravityVerified`. REF:266 (what an omitted `tools` key grants can change with `agy`), RFC:81-86 (tracked location: the `agy` version of the last launch that passed `REQ-AGT-004`), RFC:237-243 (a separate `failing` feature for `REQ-AGT-004`), RFC:251-253 (open question: the issue that stays open after `#475`), TP:64-68 (both probe outcomes). Audit: resolved. The disposition is an allowed one with owner, trigger and sections; the issue that outlives `#475` stands as the second unresolved question with an owner and an answer bound to acceptance. The value of the tracked key before a passing launch is `R2-COR-03`. |
| `R1-RISK-09` | `RISK` | `Residual risk recorded` | Owners, triggers and recovery per surface at REF:271-274 (Claude Code and Cursor editor: session commander; Cursor agent CLI 2.x: `#495`; Codex and OpenCode: `#216`, `#431`). Audit: resolved. Each surface has a gap with owner, trigger and recovery. What a recovery does to tests and features is `R2-REC-08`. |
| `R1-RISK-10` | `RISK` | `Fixed` | `097f8e5c`, REF:247-257 (the lists that gain the two directories, in the change that first generates them; its code reviewer owns a missed list). Audit: still open in part. Each named list exists and names the generated directories. Three lists are absent from the enumeration, one of which Round 1 named. Origin ID retained. |
| `R1-REC-01` | `REC` | `Fixed` | `097f8e5c`, RFC:133-135 (the Codex claim narrowed to what S7 quotes), RFC:272-276 (S4 names the alias section), RFC:284-288 (S6 says which page is quoted), RFC:107-108 (RFC-0023 labelled Proposed). S4, S5 and the S6 Permissions page were re-read in a browser. Audit: resolved. The vendor pages were not re-read in this round. |
| `R1-REC-02` | `REC` | `Adopted` | REF:276-299 (`REF-0044-05`), RFC:203-205. Audit: resolved. Each of the three choices has the option not taken, a drawback and an owner-bound reversal. |
| `R1-REC-03` | `REC` | `Adopted` | REF:214-228 (each `#475` scope item with its home), REF:183 (`REQ-HRN-281` added), RFC:51-52. Audit: resolved. Compared item by item with the pinned issue text. |
| `R1-REC-04` | `REC` | `Fixed` | `097f8e5c`, RFC:172-173 (the one place), REF:13-15, `rfcs/README.md`:93-94, TP:32 (fixture number `9001`). Audit: resolved. |
| `R1-REC-05` | `REC` | `Answered` | An entry may name a Proposed agent RFC because the agent RFC's pull request adds it, and a change that rejects or supersedes the RFC removes it; RFC-0044 lands first and `REQ-AGT-010` passes once the dispatched types have entries. REF:25-32, RFC:175-177. No viable pivot. Audit: resolved. The rationale engages both halves of the finding. The order of the case 10 test is `R2-REC-01`. |
| `R1-REC-06` | `REC` | `Adopted` | REF:33-35 (writer pointer and its owner), REF:25-29 (block convention), REF:117-136 (a roster with two entries), RFC:35-36 (Summary points to the one definition), TP:12-13 ("the check" and "sync" defined once). Audit: resolved. |
| `R1-REC-07` | `REC` | `Adopted` | RFC:58-59 (sync stops without writing only under `REQ-AGT-001`; every other row fails the check alone), RFC:69 (`REQ-AGT-006` is check-only). Audit: resolved as asked: what sync does is stated. The second half of the new sentence is inexact for three rows, raised as `R2-COR-02`. |
| `R1-REC-08` | `REC` | `Fixed` | `097f8e5c`, RFC:222-224. Audit: resolved. |
| `R1-REC-09` | `REC` | `Adopted` | TP:13-16, TP:25 control 2. Audit: resolved. The statement is carried by a case. |

Open totals for the breaker of `REQ-GOV-023`: Round 1 had 33 open findings
(2 objections, 12 corrections, 19 unresolved feedback items); Round 2 has
20 (1, 3 and 16). The total fell. `R1-OBJ-01`, `R1-RISK-07` and
`R1-RISK-10` reach their second round after origin in Round 3.

## REV-0044-05: Verification evidence

- **Commit and files:** `ad29ecc5`. The three RFC-0044 files, the Round 1
  report, the author's ledger, the pinned text of `#475`,
  `rfcs/0000-rfc-process.md` and the report template were read in full by
  the orchestrator; each pass worker read the three files, the ledger and
  its part of the Round 1 report.
- **Ledger audit by the orchestrator:** every file line cited in the 33
  rows was opened at `ad29ecc5` and holds the text its row describes.
- **Orchestrator spot-checks of pass claims, each rerun at the pinned
  commit:**
  - `tools/agent-sync/test/agent-write-perms.test.ts` holds seven tests
    named `REQ-HRN-183` (lines 159, 172, 237, 258, 339, 375, 405);
    `tools/agent-sync/test/issue-writer-sync.test.ts` lines 447, 453 and
    459 assert `model: inherit` and the five-name Antigravity `tools`
    line inside the `REQ-ISS-016` test at line 410.
  - `tools/harness-eval/src/scheduled.ts` line 64,
    `tools/md-lint/src/generated.ts` lines 23 to 32 and
    `agents/hard-rules.json` line 39 name the existing generated
    directories and neither new one.
  - `rfcs/0005-agent-harness.md` lines 1360 to 1362 and 1598 to 1607 hold
    the `issue-writer` sentence and the rollback steps quoted in
    `R2-COR-01`.
  - `agents/skills/rfc-reviewer/SKILL.md` lines 97 to 104 hold the
    Antigravity orchestration paths and the `TypeName` span.
  - `tools/agent-sync/src/codex.ts` line 113 returns early only when both
    files are absent.
  - `docs/research/40ff-1-agy-mech-mechanisms.md` lines 188 to 194 list
    the active Antigravity tool names.
  - The body of issue `#495`, read live, holds no credential or
    settings-load item.
  - `docs/decisions.md` row `D2f16-001` reads "dispatch, launch or hand
    work to" and names `rfc-writer` in its rationale; row `D2f16-045` is
    present with both failure clauses.
  - One item the passes reported clean was rerun: `npm run --silent
    check:refs` over the three files scans 3 files with 0 blocking and 0
    warnings.
- **Checks run by passes:** `npm run governance:sync -- --check` reported
  "ok (check; 4 outputs)"; `npm run trace -- --check` completed with its
  summary and no error; seven `gh issue view` calls show `#216`, `#431`,
  `#491`, `#495`, `#497`, `#498` and `#528` open.
- **Not re-read:** the vendor pages S4 to S8. Findings that touch them rest
  on the RFC's own source entries.
- **Not run:** `npm run agents:sync` in any mode, any harness command-line
  tool, any test suite and `npm run check`; the generator changes this RFC
  specifies are not written. Profile budget figures are read from the
  committed `docs/engineering/context-profiles.md`.
- **Pass figures taken on trust:** the counts of `REQ-HRN-183` occurrences
  per consumer file in `R2-RISK-01`, and the statement that no existing
  `environment:` test launches a signed-in harness, were measured by one
  pass each and not rerun by the orchestrator.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file. `git status --short` printed nothing before the report was
  written. Pass workers wrote probe scripts and logs only under the
  ignored scratch directory.
