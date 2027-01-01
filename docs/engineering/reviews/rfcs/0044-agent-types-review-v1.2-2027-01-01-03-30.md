# RFC-0044 Review: Agent types (v1.2)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0044-agent-types.md (v1.2, #475) at commit a7708f8f
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 24 (16 resolved, 8 unresolved)
RECOMMENDATIONS: 31 (17 resolved, 14 unresolved)
UNRESOLVED-FEEDBACK: 22
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: commit a7708f8f (one delta commit since ad29ecc5, not squashed; main judged at 410b444a); rfcs/0044-agent-types.md; docs/engineering/rfcs/0044-agent-types-reference.md; docs/engineering/rfcs/0044-agent-types-test-plan.md; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.0-2027-01-01-01-10.md; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.1-2027-01-01-02-30.md; the author's 50-row cumulative Disposition Ledger; rfcs/0000-rfc-process.md; rfcs/0005-agent-harness.md; rfcs/0004-threat-model.md; rfcs/0008-repository-build-release.md; rfcs/0019-harness-cursor-agent-cli.md; rfcs/0041-github-issue-governance.md; rfcs/README.md; agents/prompts/rfc-reviewer.md; agents/skills/rfc-reviewer/SKILL.md; agents/prompts/issue-writer.md; tools/agent-sync/src/sync.ts; tools/agent-sync/src/codex.ts; tools/agent-sync/test/sync.test.ts; tools/agent-sync/test/agent-write-perms.test.ts; tools/agent-sync/test/issue-writer-sync.test.ts; .agents/hooks.json; opencode.jsonc; docs/engineering/context-profiles.md; docs/research/40ff-1-agy-mech-mechanisms.md; docs/decisions.md rows D2f16-001 to D2f16-004, D2f16-017, D2f16-021, D2f16-022, D2f16-023, D2f16-034, D2f16-036, D2f16-045, D40ff-008, D65ce-066, D8326-010; issues #475 (pinned text), #544, #545 and #495 (read live); npm run check:refs on the three files (0 blocking), npm run governance:sync -- --check, npm run agents:sync -- --check and npm run trace -- --check (no error)
REPORT: docs/engineering/reviews/rfcs/0044-agent-types-review-v1.2-2027-01-01-03-30.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Pinned commit:** `a7708f8f`. Round 2 reviewed `ad29ecc5`. The author's
  delta is the one commit `a7708f8f`; the two commits between add the Round
  2 report and a plan edit. Nothing is squashed. `main` is judged at
  `410b444a`. Issue `#475` is judged by its pinned text; issues `#544`,
  `#545` and `#495` were read live, and findings that rest on their text
  are tagged `[moved state]`.
- **Dispatch:** five isolated read-only pass workers, one per pass (Pass 0
  to Pass 4), as `general-purpose` agents under read-only instructions,
  because Claude Code offers no `research` type. Five dispatched, five
  completed, no retry. Each worker verified its pass's earlier findings on
  disk first, reran the probes the ledger quotes, and then reviewed the text
  `a7708f8f` added or changed and its ripple; none saw another pass's
  output. Pass 0 ran beside the others: the ten rows are readable EARS
  sentences, so the halt for pervasive ambiguity could not apply.
- **Earlier findings:** all closed or resolved on disk. The three findings
  that Round 2 kept open in part, `R1-OBJ-01`, `R1-RISK-07` and
  `R1-RISK-10`, are closed, so no finding is open at its second round after
  origin. All 17 Round 2 findings are closed or resolved.
- **Scope addition (`D2f16-037`):** none called out. Every change since
  `ad29ecc5` answers a Round 2 finding.
- **Raw new findings:** 30 (Pass 0: 4, Pass 1: 8, Pass 2: 6, Pass 3: 5,
  Pass 4: 7), one of them raised as a correction candidate. Consolidated to
  22 new findings: `R3-RISK-01` to `08` and `R3-REC-01` to `14`. No
  objection and no correction.
- **Duplicates merged:**
  - Inputs of the malformed-roster rule without a stated outcome (Passes 0,
    2 and 3) into `R3-REC-01`.
  - The rollback row of `REF-0044-03` (a Pass 1 risk and the Pass 2
    correction candidate) into `R3-RISK-02`.
  - The release-retest trigger on `#544` (Passes 2 and 4) into `R3-REC-13`.
  - The owner of the Cursor agent CLI row (Pass 3) and the record location
    of the Cursor editor row (Pass 4) into `R3-REC-14`.
  - Three single-sentence precision points (Passes 1, 3 and 4) into
    `R3-REC-08`.
- **Class changes during consolidation:**
  - The Pass 2 correction candidate on the rollback row is `R3-RISK-02`. The
    row is a non-normative record of a future amendment to RFC-0005; no
    `REQ-AGT` row, case or control derives from it, so no test author or
    implementer of RFC-0044 is led to a wrong or undetermined result. What
    it leaves open is a rollback on surfaces it does not name and a route
    to an Antigravity `tools` list beside `D2f16-045`, which is an
    operational risk. The pass named this class as its fallback.
- **Dropped during consolidation:**
  - A Pass 1 recommendation that the answer to the unresolved question
    changes more text than "this bullet and the names in `REQ-AGT-008`
    only". The pending ruling on existing types carries one finding,
    `R1-RISK-01`; Round 2 dropped the same point.
- **Prose nits routed to `doc-reviewer`:** four. The reference still says
  "the first unresolved question" where one remains; the malformed bullet's
  "lies outside `agents/prompts/` or `agents/profiles/`" means
  "respectively"; `REQ-AGT-003` names rows where `REQ-AGT-005` also names
  the Design passages; and two cells of `REF-0044-03` say "Unchanged" and
  then name a later takeover.
- **Author's stated context, tested:**
  - `REQ-AGT-010` fails a plain `rfc-writer` type span in the two files
    even when a roster entry exists: confirmed from the row, Design
    "Dispatch references" and case 10 controls 1 and 3. Its over-reach on a
    role-boundary sentence is part of `R3-REC-05`.
  - `REF-0044-01` keeps `#475` open until `REQ-AGT-010` passes: confirmed;
    one order is stated and no sentence gives another. Naming is
    `R3-REC-07`; the dependency shown on `#544` is `R3-REC-09`.
  - `REF-0044-03` records that a rollback of `REQ-HRN-183` on Antigravity
    needs a `tools` list: the row exists and answers `R2-COR-01`; what it
    leaves open is `R3-RISK-02`.
  - Size: the RFC is 24,431 characters. No passage is bulky non-normative
    material, and the profile budgets hold at `a7708f8f` (`rfc-writer`
    46,942 characters of room, `rfc-reviewer` 2,944, `code-agent` 9,329).
    The area-rule margin after acceptance is `R3-REC-12`.
  - The two `Residual risk recorded` rows `R2-RISK-04` and `R2-RISK-06`
    meet their conditions: each has an owner, a revisit trigger and a
    section, and the text answers what Round 2 asked. What follows once
    `#545` closes is the new `R3-RISK-03`.
- **Review caps (`D2f16-036`):** this is the third round, the last in which
  non-blocking findings are raised. The 22 findings below are all
  non-blocking; they are applied, held or sent to an issue and cause no
  further round. Open totals by round: 33, 20 and 22. The total rose once;
  the halt of `REQ-GOV-023` needs two such transitions in a row, so it does
  not apply.
- **Checked and found clean by the passes:** every `D*` ID the three files
  cite is a row in `docs/decisions.md` at `a7708f8f`; `check:refs` reports
  0 blocking; every failure clause of the ten rows names owner, action and
  retest and has a control with input and outcome; proof tags match; the
  v1.2 `Versions:` entry names the four rows the diff changes; case 10
  control 1 names exactly the lines that hold a type span at `410b444a`;
  the roster has one top-level key in the RFC, the reference and case 01b,
  and no sentence relies on a value stored in it; the quotes of
  `REF-0044-03` match their Accepted rows, and each "Narrowing under `P19`"
  clause has its table row in both directions; the key sets of
  `REQ-AGT-003`, `REF-0044-02` and case 03 agree on all six paths; the
  stated path-list search returns 27 files, 11 of them named; nine tests
  assert `model: inherit` or an Antigravity `tools` line, each under one of
  the seven named IDs; `#544` and `#545` are open, of type Task, and hold
  what the text assigns them; the landing order passes `npm run check` in
  each intermediate state as far as the text determines; no personal name,
  address, home path or session shorthand appears (`P11`); no network
  access or dependency is added (`P4`, `P13`).

## REV-0044-03: Consolidated findings

Authorities are cited as at `a7708f8f`. "RFC" is `rfcs/0044-agent-types.md`,
"reference" is `docs/engineering/rfcs/0044-agent-types-reference.md` and
"test plan" is `docs/engineering/rfcs/0044-agent-types-test-plan.md`. Line
numbers are as at `a7708f8f`. Each resolution condition states the outcome
that closes the item; a mechanism named after "for example" is one way among
others. No earlier finding remains open; all appear in the ledger section.
Every finding sits on text `a7708f8f` added or changed, or on its ripple,
unless tagged `[late-catch]`. None is blocking.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R3-REC-01] Pass 0 | rfcs/0044-agent-types.md:95-102 (Design "Malformed"), :73 (REQ-AGT-001); test plan:22 (case 01b) | Authority: REQ-GOV-029, REQ-GOV-020, P10
Finding: [ambiguity] Several inputs to the malformed-roster rule that a7708f8f rewrote have no stated outcome or no input in case 01b. Exit status and "write no file" are determined wherever a kind applies; coverage and the diagnostic are open. (a) Kind 2 "a value of another JSON type" has no input, names no type per key, and does not say whether an entry that is not an object falls under it. (b) An entry without `name`: input 4 drops `prompt` only, and the text does not say what identifies such an entry in the diagnostic. (c) Kind 1 "not a valid JSON object": input 2 is invalid JSON; valid JSON of another type has no input. (d) Inputs 10 and 11 (missing prompt or profile file): the row and the case say "the entry and its key or path" while Design says "for kinds 2 to 4, the entry and key", so one author asserts the key and another the path. (e) An empty `name` holds no character outside the allowed set, so no kind rejects it. (f) A path that holds a backslash is a missing file on macOS and Linux and may resolve outside the two directories on Windows. (g) A prompt or profile that is a symbolic link to a file outside the two directories lies inside them by its text, and the generator follows links. (h) A `name` equal to a harness built-in such as `research` is well formed, so `agent:research` would then pass REQ-AGT-002.
Evidence: RFC:97-98 "holds an entry without `name` or `prompt`, a key outside those named above, or a value of another JSON type"; RFC:99-102; test plan:22 inputs 1 to 11 and outcome "name the roster (1 to 3) or the entry and its key or path (4 to 11)"; tools/agent-sync/src/sync.ts:509 and :731 accept symbolic-link entries, while tools/agent-sync/src/codex.ts:69 rejects a link in a Codex source.
Resolution condition: the definition gives an outcome for a wrong-typed value, an entry without a usable `name`, an empty `name`, a backslash in a path, a source that is a symbolic link and a built-in type name used as a roster name; case 01b has an input for each outcome that is "malformed"; and the case says for a missing source file whether the key, the path or both are named.

[R3-REC-02] Pass 0 | rfcs/0044-agent-types.md:125-126, :135-139 (Design "Dispatch references"), :82 (REQ-AGT-010); test plan:35 (case 10) | Authority: REQ-GOV-020, REQ-GOV-029
Finding: [ambiguity] The type-span definition added by a7708f8f leaves three inputs without a stated outcome. None occurs in the two files today, so the case 10 result on the real files is determined. (a) A type span is defined "outside fenced code blocks" and a dispatch reference is not, so whether an `agent:` span inside a fenced block satisfies "shall each hold a dispatch reference" is open. (b) The reported line is open for a code span that wraps across two lines. (c) The exempt section "runs ... to the next heading line": a deeper heading added inside it ends the exemption there, and the end of the file as a bound is unstated.
Evidence: RFC:125 "A dispatch reference is a code span that starts with `agent:`"; RFC:135-137 "A type span is a code span outside fenced code blocks whose text equals a type's name or holds that name between double quotes"; RFC:138-139; the skill's section runs from line 95 to the heading at line 119 at 410b444a.
Resolution condition: Design says whether a dispatch reference inside a fenced code block counts for REQ-AGT-010, which line a span that wraps is reported on, and where the section ends when a deeper heading or the end of the file comes first; or it says these inputs are outside the test.

[R3-REC-03] Pass 0 | rfcs/0044-agent-types.md:193-196 (Design "Agent RFCs"); test plan:33-34 (cases 09a, 09b) | Authority: REQ-GOV-029, P8
Finding: The sentence a7708f8f added states a behavior that no case exercises: for a missing or malformed roster, or an absent agent RFC file, npm run governance:sync -- --check "reports nothing under that row". A reader that throws on a roster it cannot parse would break npm run check outside the diagnostic of REQ-AGT-001, and no test would show it. The sentence is no failure clause, so no negative control is owed.
Evidence: RFC:193-196; cases 09a and 09b use a well-formed roster and a present RFC file only.
Resolution condition: TC-0044-01 holds an input with a missing or malformed roster, and one with an absent roster-named RFC file, giving the expected outcome of npm run governance:sync -- --check; or the Design sentence says the state is untested and who owns it.

[R3-REC-04] Pass 0 | rfcs/0044-agent-types.md:22-27 (Versions, v1.2) against :95-102 | Authority: REQ-GOV-016
Finding: The v1.2 entry names the rows edited in place and the extension of REQ-AGT-010, which matches the four rows the diff changes. It does not name the two behavior changes that REQ-AGT-001 takes through Design without a row edit: a `..` segment in a `prompt` or `profile` path, and a `types` value that is not a list, now make the roster malformed, so sync stops where v1.1 let it run.
Evidence: the diff from ad29ecc5 to a7708f8f changes rows REQ-AGT-005, 007, 009 and 010 only; the "Malformed" bullet gains "holds a `types` value that is not a list" and "holds a `..` segment".
Resolution condition: the v1.2 entry names the widened malformed-roster definition, or the next entry does when the text next changes.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R3-RISK-01] Pass 1 | test plan:63-67 against rfcs/0044-agent-types.md:76 (REQ-AGT-004) and :262-265 | Authority: REQ-GOV-017 to REQ-GOV-019, P17, D2f16-045
Finding: A merge gate that a7708f8f added sits only in a non-normative proof note. The note says that after a failed first case 04 run the generator pull request stays unmerged until the commander rules. REQ-AGT-004 says only to leave the definition unchanged and repeat the launch, and RFC "Test plan" lets the REQ-AGT-004 feature stay failing on #544 after #475 closes. An implementer who reads the rows merges the generator change with the feature failing; one who reads the note holds it. The recorded probe on the installed build makes a failed first run a likely case.
Evidence: test plan:65-67 "after a failed first run the pull request stays unmerged until the commander rules, so the five Antigravity definitions on `main` keep their `tools` lists"; RFC:76 "leave the definition unchanged until the commander rules, and then repeat the launch"; test plan:4-5 "Non-normative reference (requirements live exclusively in RFC-0044)".
Resolution condition: the RFC itself, in a row or in Design, states whether a failed first case 04 run holds the generator change from merging, and the proof note agrees with it; or the note no longer states a gate.

[R3-REC-05] Pass 1 | reference:304-328 (REF-0044-05); rfcs/0044-agent-types.md:207-225 | Authority: rfcs/TEMPLATE.md "Alternatives", P19
Finding: Neither rule that a7708f8f changed has an alternatives entry. (1) Launch records on #544 in place of the roster key: no rejected option, drawback or reversal trigger is stated. The drawback is real: the retest trigger now depends on issue comments, which no check and no offline reader sees. (2) The type-span ban of REQ-AGT-010: the "Dispatch span" bullet covers the `agent:` form only. Unstated are the options not taken (treating the hand-off as outside D2f16-001; banning type spans across the four directories), the over-reach and a reversal trigger. The over-reach: the role-boundary bullet at agents/skills/rfc-reviewer/SKILL.md:35 names the role without dispatching it, must still be rewritten, and stays banned once rfc-writer is a roster type, while the sibling bullets keep plain spans.
Evidence: reference:308-315 names REQ-AGT-010 only for "existing instructions must be rewritten"; SKILL.md:35 "- `rfc-writer` edits the RFC and maintains the Disposition Ledger."; no sentence of the three files weighs the #544 record against another home.
Resolution condition: "Alternatives" or REF-0044-05 states, for the #544 record and for the type-span ban, the option not taken, the drawback of the chosen rule and who reverses it on what trigger.

[R3-REC-06] Pass 1 | reference:32, :190, :235 against :237 and rfcs/0044-agent-types.md:269 | Authority: D2f16-001, D2f16-021, issue #475 scope
Finding: [ambiguity] The "pass-worker type" that REQ-AGT-010 makes necessary is never named. Each of the two files must hold a dispatch reference, which can name only a roster type. Issue #475 and the unresolved question list four new types. The text does not say whether the pass-worker type is `researcher` or a fifth type outside that list, nor that the change adding its roster entry must add a saved prompt: agents/prompts/ holds none for `researcher`, and an agent type is defined as having one.
Evidence: reference:31-32 "adds the roster entries of the pass-worker type and of `rfc-writer`"; reference:237; RFC:88-89; RFC:269.
Resolution condition: one sentence names the pass-worker type, or says it is one of the four types of the unresolved question, and says where its saved prompt comes from.

[R3-REC-07] Pass 1 | reference:25-29 against :30-36; :37, :201, :242, :258; rfcs/0044-agent-types.md:286-289 | Authority: P17
Finding: The landing order is stated once and is consistent, but the changes it orders go by six names, and two bullets read differently on who adds a roster entry. The first bullet says each agent RFC's pull request adds its type's entry; the second says one change adds both entries "each with the agent RFC". Both hold only if that one change is the pull request of both agent RFCs, which is unsaid. Sources S1 and S2 speak of "the pull request for `#475`" as if there were one, where REF-0044-01 describes at least three changes.
Evidence: reference:30 "the generator change"; :37 "The change that implements RFC-0044"; :201 "the pull request that changes the generator for `#475`"; :242 "the implementing change of `#475`"; :258 "The change named under REF-0044-01"; RFC:286-287.
Resolution condition: each change under #475 has one name used throughout the three files; the second bullet says whether its change is the pull request of the two agent RFCs; S1 and S2 name which change carries the decision rows and the plan.

[R3-REC-08] Pass 1 | rfcs/0044-agent-types.md:58-60; test plan:68-70; reference:277-279 | Authority: P8, P24, rfcs/TEMPLATE.md "Motivation"
Finding: Three single sentences added by a7708f8f are less exact than they read. (1) [ambiguity] In the non-goal sentence of Motivation, "the roster test listed there" can refer to REF-0044-04, named one sentence earlier, or to the hook-writer agent RFC, the nearest noun; the scope table gives that test to #475 "for its owner to keep or drop". (2) The proof note "Case 04 as a test" states as fact that under a temporary HOME "a signed-in `agy` launch cannot run"; no probe, source or issue in the three files shows where `agy` keeps its sign-in, and the rest of the note depends on it. (3) The path-list search is stated in prose: "test directories" and "the generated directories" are not spelled out, and the 27 files of the ledger are reproduced only with one particular choice of exclusions.
Evidence: RFC:59-60 "the `hook-writer` agent RFC and the roster test listed there decide it"; reference:241; test plan:68-71; reference:277-279; the search returns 27 files with `docs/`, `rfcs/`, `fixtures/`, the four generated directories, `**/test/**` and `**/fixtures/**` excluded.
Resolution condition: the Motivation sentence names REF-0044-04 or #475 as where the roster test is listed and decided; the proof-note sentence cites the observation it rests on or is worded as unobserved; and the search gives its exclusions in a form that reruns to one result.

[R3-REC-09] Pass 1 | rfcs/0044-agent-types.md:262-265; test plan:55-59; reference:30-36 | Authority: D2f16-022
Finding: [moved state] Issue #544 shows "Blocked by: #475", while the text has its first work, the case 04 launch and its record, happen on the generator branch before that change merges, and REF-0044-01 keeps #475 open until the later change that carries case 10. So #544 reads as blocked for the whole period in which the RFC directs work and records onto it.
Evidence: issue #544 read live: "Blocked by: #475 [OPEN]"; test plan:55-56 "It first runs on the branch of the generator pull request, before that pull request merges"; reference:36.
Resolution condition: the RFC or #544 says that records are added to #544 while #475 is open, or the dependency shown on #544 matches the stated order.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R3-RISK-02] Pass 2 | reference:189 (REF-0044-03, rollback row); rfcs/0044-agent-types.md:75 (REQ-AGT-003), :218-222 | Authority: D2f16-045, P24, P19, REQ-GOV-026
Finding: The row that a7708f8f added for the rollback of REQ-HRN-183 states its effect incompletely and beside a commander decision. (1) It says "The Claude Code, Cursor and Codex parts stand" and that only the Antigravity clause of REQ-AGT-003 is superseded. Once RFC-0044 is in force the Cursor agent CLI 2.x reads `.grok/agents/` ahead of `.claude/agents/` and skips `.cursor/agents/`, and REQ-AGT-001 generates `.opencode/agents/`. REQ-AGT-003 forbids `readonly`, `tools` and `disallowedTools` in the first and `permissions`, `permission` and `tools` in the second. The rollback's Claude Code and Cursor steps therefore reach neither surface, and restoring a read-only reviewer there needs a key that REQ-AGT-003 forbids; the row does not say so. (2) It says a rollback on Antigravity "writes a `tools` list without the removed names". D2f16-045 says a generated Antigravity definition carries no explicit tool list, "Alternatives" names one reversal trigger for that rule (a failed REQ-AGT-004 launch reported to the commander), and RFC-0005 gives the rollback to the session commander. The row records a second route to a `tools` list without a commander ruling, and leaves the list's content open: a definition without a list has no removed names to subtract from, and a list is the permitted set, so every name left out is withheld. Design "Models" states the matching rule for its decision ("needs a decision amending `D2f16-004` first"); this row states none. Mechanism: the session commander who writes the RFC-0005 amendment from this record, or runs the rollback later, restores read-only on three surfaces and takes the reversal as complete while the reviewer stays writable on two.
Evidence: reference:189; RFC:75; docs/decisions.md row D2f16-045 "it carries no explicit tool list"; rfcs/0005-agent-harness.md:1588-1605 (steps 1 and 2 name Claude Code, Cursor, Antigravity and Codex) and :1635-1639 ("Revisit ... when `#431` adds OpenCode generation"); reference:161-163 and :295.
Resolution condition: REF-0044-03 states, for each of the six definition paths, what a rollback of REQ-HRN-183 does once RFC-0044 is Accepted and which REQ-AGT-003 clause it supersedes, or records the surfaces a rollback cannot reach as a residual risk with owner and trigger; and it states that an Antigravity `tools` list needs a commander decision amending D2f16-045 and how the list's names are fixed, or describes a rollback that writes no list.

[R3-REC-10] Pass 2 | reference:252, :256, :258-263, :190; rfcs/0044-agent-types.md:82 (REQ-AGT-010) | Authority: P24, D2f16-001
Finding: The treatment of built-in types is not one rule across harnesses. The reference says every listed instruction is written as a dispatch reference or reworded to name no type, apart from skill lines 99 to 105, because a dispatch reference cannot name a built-in. (a) The Claude Code substitute lines name the built-in `general-purpose`; the reference says they are rewritten, yet REQ-AGT-010 and case 10 ban only the `research` and `rfc-writer` spans, so the two files pass with `general-purpose` still named. (b) Skill line 105 holds `TypeName: "rfc-reviewer"` and stays under the built-in reason although `rfc-reviewer` is a roster type, so one dispatch of a roster type stays unmarked and outside REQ-AGT-002. (c) The harness-neutral workflow lines will name the roster pass-worker type while the Antigravity section keeps `research`, and no text says which the Antigravity orchestrator follows. Test outcomes stay determined; the state the reference describes is not what the row enforces.
Evidence: test plan:35 control 1 names skill line 121 and not 122; at a7708f8f `general-purpose` stands at prompt line 111 and skill line 122, and `TypeName: "rfc-reviewer"` at skill line 105.
Resolution condition: the three files state one rule for a harness built-in named in the two files that covers `general-purpose` as it covers `self` and `research`, say why line 105 stays unmarked, and say which instruction governs on Antigravity; REQ-AGT-010 and case 10 enforce that state, or the text says review owns it.

[R3-REC-11] Pass 2 | rfcs/0044-agent-types.md:90-105 (Roster, Malformed, Definition) | Authority: P17
Finding: [late-catch] The roster "replaces the `SUBAGENTS` constant", its entry schema is closed, and a definition is the frontmatter, the prompt and the profile "as the generator writes them today". Today each definition also opens with a generated comment whose requirement IDs come from a per-type field of that constant. That datum has no home in the roster, a new type has no value for it, and the present values cite REQ-HRN-179, 183, 271 and 281, which the amendment supersedes. What the comment of a generated definition cites after RFC-0044 is left to the implementer. Test outcomes are unaffected.
Evidence: tools/agent-sync/src/sync.ts:136 `claudeCursorReq: 'REQ-HRN-005, REQ-HRN-015, REQ-HRN-183'` and :568-570 (the comment template); the three files do not mention the comment.
Resolution condition: Design or REF-0044-02 states what the generated comment of a definition cites for an existing type and for a new type, or that it carries no requirement ID.

[R3-REC-12] Pass 2 | reference:293 (area-rule budget row), :199-212 | Authority: P22, REQ-HRN-254, REQ-HRN-069, D2f16-034
Finding: The recorded mitigation fits by a margin that the same pull request consumes. The `code-agent` profile has 9,329 characters of room. The "Requirements" section of RFC-0044 alone measures about 7,300 characters, which leaves about 2,000. RFC-0005 is read in full in that area, and the amendment that lands with the generator change adds four fresh rows carrying the surviving clauses of rows that measure about 4,500 characters today. The row's trigger names only "a rule names the RFC"; growth of RFC-0005 by the amendment, and the first Accepted agent RFC, each overflow the budget while #528 is open.
Evidence: docs/engineering/context-profiles.md at a7708f8f (room 9,329); reference:293; reference:204-207.
Resolution condition: the budget row names the RFC-0005 amendment rows as a second trigger and gives the room left after the "Requirements" section of RFC-0044, so the owner plans the supplement move in the generator pull request.

[R3-REC-13] Pass 2 | reference:289 (release retest row); rfcs/0044-agent-types.md:76 (REQ-AGT-004) | Authority: D2f16-004, D2f16-045, D40ff-008
Finding: [moved state] The second arm of the retest trigger, "`#544` records no passing launch", is true from now until the first pass, and its action is "Repeat case 04". That arm holds before the generator change exists, when there is no definition without a `tools` key to launch, and after a failed launch while the commander's ruling is pending, where REQ-AGT-004 says to leave the definition unchanged "until the commander rules, and then repeat the launch". The two texts give different answers for the same state, and nothing says when a session compares `agy --version` with the record.
Evidence: reference:289; RFC:76; issue #544 read live: "Last recorded state: `agy` 1.6.6, 2026-12-31, not passing".
Resolution condition: the trigger names an event a session can observe and says that the no-passing-launch arm applies once the generator change exists and not while a failed launch awaits the commander's ruling, or names the hold of REQ-AGT-004 as taking precedence.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R3-RISK-03] Pass 3 | rfcs/0044-agent-types.md:251-256 (residual-risk paragraph); reference:289 | Authority: D40ff-008, D2f16-002, REQ-SEC-164
Finding: [moved state] The revisit trigger for the credential-guard matcher gap, "each case 04 launch", has no action on the risk, and its owner is an issue that closes once. The launch record holds command, `agy` version, session model and exit status, and the risk is accepted "without a comparison of each launch's tools against the matcher". Issue #545 compares and widens once, and its definition of done ends there. After #545 closes, an `agy` release that adds a file-reading tool triggers a case 04 retest recorded on #544, and nothing tells anyone to set that release's tools against the matcher. The risk then has a trigger and no owner.
Evidence: RFC:254-256; reference:289 action "Repeat case 04 and the model-field probe ..., then record the launch on `#544`"; issue #545 read live: four one-time items in its definition of done, none recurring per `agy` release; issue #544 holds the per-release retest and no tool comparison.
Resolution condition: the text states what is done about the matcher when the trigger fires after #545 has closed and who does it, or states that no revisit follows #545 and that the risk is accepted on that basis. For example, the release-retest row has the session commander open a Task issue for the matcher when the `agy` version changed.

[R3-RISK-04] Pass 3 | rfcs/0044-agent-types.md:238 (`.grok/agents/` row); reference:295 | Authority: P8, D2f16-002, D40ff-008
Finding: [moved state] The row states that built-in sensitive-file checks, `corpus-guard` and git hooks cover the inert-deny gap on the agent CLI 2.x. The same cell says it is unobserved whether a project `.grok/` directory changes which settings load. `corpus-guard` reaches that CLI through `.claude/settings.json`, so the covering-control statement depends on the unobserved question once RFC-0044 creates the first project `.grok/` directory. The one action scheduled is adding the question to #495; nothing says when or by whom it is answered, and the post-merge launch of the reference records no settings or hook observation. The add action itself is recorded only in this table cell: #495 does not hold the question, and neither #475, #544 nor the path-list and residual tables carry it as a step of the change that first generates `.grok/agents/`.
Evidence: RFC:238; rfcs/0005-agent-harness.md:362 "`.grok/config.toml` stays unwritten so `.claude/settings.json` remains one source"; issue #495 read live holds no settings-load item; reference:295 action "One launch of a generated definition, recorded on `#544`".
Resolution condition: the text names who observes, and at which event, whether `.claude/settings.json` with its hooks and denies still loads on the agent CLI 2.x with a project `.grok/` directory present, and where that is recorded; and the step of adding the question to #495 appears where the change that first generates `.grok/agents/` will meet it, or #495 already holds it.

[R3-REC-14] Pass 3 | reference:295, :296 (residual table) | Authority: D40ff-008, D2f16-022, P8
Finding: [moved state] Two rows of the residual table lost their footing when a7708f8f moved launch records to #544. (1) The Cursor agent CLI 2.x row names #495 as owner of a launch now recorded on #544; #544 holds that launch in its scope and definition of done, while #495 holds no launch of a generated definition and treats generating `.grok/agents/` as still to be decided. (2) The Cursor editor row has an action, "Launch one definition there", and no record location, while its two sibling rows record on #544, whose scope lists Claude Code and the Cursor agent CLI 2.x only.
Evidence: reference:295 and :296; issue #544 definition of done: "One launch each is recorded here for ... the Cursor agent CLI 2.x `.grok/agents/` definition"; issue #495 in scope: "decide whether to generate `.grok/agents/` after one sign-in-free discovery check".
Resolution condition: the owner of the Cursor agent CLI row is the issue or role whose recorded scope holds that launch, and the Cursor editor row names where its launch is recorded.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R3-RISK-05] Pass 4 | reference:299-302 and the recovery cells :294-296 | Authority: P24, REQ-BLD-045, REQ-BLD-097, REQ-GOV-026
Finding: The state the new paragraph names after a recovery cannot land. It says the row's requirement-named tests "fail as written" and the feature stays `failing` until a change of the row goes to the commander. Each recovery is a state the RFC's own check rejects: reverting the Claude Code model line is control 3 of case 05a, restoring the Cursor `model` key is control 2 of case 05b, and removing `.grok/agents/` leaves REQ-AGT-001 unmet. After a recovery both the check and the unit tests fail, so npm run check fails and the recovery commit passes neither the pre-push hook nor pull request CI. A session commander facing a broken surface has no recovery that can merge until a superseding row is written and reviewed, the reverse of the order the paragraph gives. The paragraph also assumes the feature is still `failing` on an open issue; for the Cursor editor row, whose trigger is open-ended, the feature can be `passing` and #475 closed by then, and D2f16-022 then needs the feature set back to `failing` on an open Task issue.
Evidence: reference:299-302; test plan:28 control 3; test plan:29 control 2; `check` in package.json runs the unit tests and `agents:sync -- --check`; reference:189 states the other pattern for REQ-HRN-183 ("the requirement that supersedes `REQ-HRN-183` for the rollback").
Resolution condition: the recovery text states a state in which npm run check passes: what lands together with the generator revert, and what happens to the feature and its issue when the feature was `passing`. For example, the superseding requirement row and the test changes that cite it land with the revert, as RFC-0005 has it for REQ-HRN-183.

[R3-RISK-06] Pass 4 | reference:214-221 (REF-0044-03 "Tests") | Authority: REQ-BLD-045, P14, P8
Finding: The rule now reaches every failing test, and the "At `410b444a`" sentence describes one class of them, nine tests. The rule reaches a larger class that the text does not mention: tests that run sync over a fixture tree and expect success. REQ-AGT-001 makes sync and the check exit non-zero when the roster is missing or an entry's prompt is missing, while today's generator passes minimal trees by skipping absent prompts. Fixture trees hold no agents/agent-types.json, so these tests fail once the generator meets the row, under IDs outside the seven named and in files outside the three named. A second class: fixtures whose `.gitattributes` marks only the four existing trees fail REQ-HRN-066 once the two new directories are expected outputs. The text is incomplete, not wrong; the consequence is the size of the generator pull request and of its Test changes list, and a test author who reads the named IDs as the scope under-plans it.
Evidence: tools/agent-sync/src/sync.ts:1849-1861 (an absent prompt is skipped outside full mode); sync is run over fixture trees in tools/agent-sync/test/sync.test.ts, harness-matrix.test.ts, agent-write-perms.test.ts, issue-writer-sync.test.ts and codex-native.test.ts and in tools/harness-eval/test/issue-eval-cases.test.ts; fixture `.gitattributes` files in tools/agent-sync/test/codex-policy.test.ts and sync.test.ts name the existing trees only.
Resolution condition: REF-0044-03 "Tests" says what happens to fixture trees that hold no roster and to fixture `.gitattributes` files, or the RFC states that a tree without the roster is outside the failure clause of REQ-AGT-001. For example, the shared fixture helpers gain a roster and the two patterns, listed once under Test changes.

[R3-RISK-07] Pass 4 | reference:207-212 (REF-0044-03 "Order") | Authority: REQ-GOV-026, P19, D2432-008
Finding: The new sentence moves "every other consumer of those four IDs" and then lists consumer kinds. One kind is missing: active RFC text. npm run check runs the repository-wide reference audit, which fails an active file that cites a superseded requirement ID outside lineage syntax. After the amendment these cite the four IDs: the rows REQ-AGT-003 and REQ-AGT-005 of RFC-0044 and its Design, by then Accepted; REF-0044-02 and REF-0044-03; RFC-0000; RFC-0018; RFC-0020; supplements of RFC-0005 and RFC-0017; the #475 plan and the progress log. The audit catches a miss, so nothing is silent, but the pull request then needs edits to three more RFCs and to Accepted rows of RFC-0044, each with a `Versions:` entry, which the order text does not plan.
Evidence: occurrences of the four IDs at a7708f8f: rfcs/0000-rfc-process.md 3, rfcs/0018-harness-claude-code.md 1, rfcs/0020-harness-antigravity.md 2, rfcs/0044-agent-types.md 7, the RFC-0044 reference 15, the RFC-0005 reference 2 and test plan 5, the RFC-0017 reference 1, docs/plans/475-agent-sync-generation.md 5, docs/progress.md 2.
Resolution condition: the order text names RFC text that cites the four IDs, the rows of RFC-0044 included, as a consumer the amendment pull request moves, and says how the Accepted rows of RFC-0044 are treated when it does. For example, a citation-only cleanup that keeps their IDs and is logged in `Versions:`.

[R3-RISK-08] Pass 4 | reference:193 and :204-207 | Authority: REQ-GOV-026
Finding: [late-catch] The amendment gives fresh rows to four REQ-HRN IDs, and nothing says what the RFC-0041 amendment does with REQ-ISS-016, which REQ-AGT-001 and REQ-AGT-003 also narrow. That row requires an explicit tool allow-list for the generated `issue-writer` definition and places OpenCode native agent generation in the #431 milestone; both obligations change. REQ-GOV-026 asks for a fresh ID when the obligation of a frozen row changes. The "Tests" paragraph added in this revision cites a superseding row only "where one exists", which leaves the test named for REQ-ISS-016 with a loosened assertion and no stated superseding row.
Evidence: reference:193 "Narrowed by `REQ-AGT-001` ... and by `REQ-AGT-003` ...; its other clauses stand"; reference:204-206 names four IDs only; tools/agent-sync/test/issue-writer-sync.test.ts:410.
Resolution condition: REF-0044-03 states whether REQ-ISS-016 takes a `Superseded by` fresh row in the RFC-0041 amendment, with its consumers moved like the four, or gives the recorded reason it keeps its ID.
```

## REV-0044-04: Disposition Ledger

The author's cumulative ledger answers all 50 earlier findings: the 33 of
Round 1 and the 17 new ones of Round 2. Each row below gives the author's
disposition, the lines the author cites, and this round's audit after
"Audit:". RFC is `rfcs/0044-agent-types.md`, REF is
`docs/engineering/rfcs/0044-agent-types-reference.md` and TP is
`docs/engineering/rfcs/0044-agent-types-test-plan.md`, with line numbers as
at `a7708f8f`.

Audit result: the ledger is complete. Every ID of both rounds is present
with a disposition its class allows. Every `Fixed` row names a delta commit
and file lines, and each cited line was opened at `a7708f8f` and holds the
text the row describes. The `Ruled` row cites `D2f16-045`, a committed row
whose rule is applied on disk. Each `Residual risk recorded` row names an
owner, a trigger and a section. The `Answered` row engages its finding. The
probe commands the rows quote were rerun by the passes and match. The ledger
holds no private path, address or transcript text (`P11`). No row is evaded
or contradicted on disk. Where a closed row's text leaves a new gap, the row
names the Round 3 finding that carries it.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` | `097f8e5c`, `a7708f8f`; RFC:82, RFC:125-139, RFC:74, TP:25, TP:35 controls 1 to 3, REF:246-263. Audit: closed. The row forbids a type span naming `rfc-writer` in the two files and one naming `research` outside the skill's Antigravity section; the comparison is defined; control 1 names exactly the spans at `410b444a` (prompt 18, 109, 110, 120; skill 35, 61, 69, 121) and none of skill lines 99, 101, 104. Both ledger probes rerun with the stated results. Remaining precision is `R3-REC-02`, `R3-REC-05` and `R3-REC-10`. |
| `R1-OBJ-02` | `OBJ` | `Ruled` | `D2f16-045`; RFC:75, RFC:76, RFC:149-159, RFC:90-94, RFC:218-222, REF:121-139, REF:152, REF:165-168, REF:183-185, TP:26, TP:27. Audit: closed. The decision row is committed and its rule, both recorded facts and the failure action are on disk. |
| `R1-COR-01` | `COR` | `Fixed` | `097f8e5c`; RFC:80, RFC:81, RFC:193-196, TP:32 controls 3 and 4, TP:33. Audit: closed. |
| `R1-COR-02` | `COR` | `Fixed` | `097f8e5c`; RFC:78, RFC:167-170, REF:152, TP:30. Audit: closed. |
| `R1-COR-03` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`; RFC:76, TP:27, RFC:155-156, RFC:260-265, TP:53-67. Audit: closed. |
| `R1-COR-04` | `COR` | `Fixed` | `097f8e5c`, `a7708f8f`; RFC:73, RFC:116-119, TP:21, TP:24. Audit: closed. One Codex condition in row and Design; `tools/agent-sync/src/codex.ts:113` returns early only when both files are absent. |
| `R1-COR-05` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`; RFC:95-102, RFC:73, TP:22 inputs 3 to 9, RFC:90-94. Audit: closed. Each of the four kinds has an input. Sub-clauses without an input are `R3-REC-01`. |
| `R1-COR-06` | `COR` | `Fixed` | `097f8e5c`; RFC:79, RFC:176-184, TP:31. Audit: closed. Line 16 of `agents/prompts/issue-writer.md` at `410b444a` holds the quoted link. |
| `R1-COR-07` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`; TP:26 controls 2 and 3, TP:28 control 3, TP:29 control 2, TP:30 control 2, RFC:144-146. Audit: closed. |
| `R1-COR-08` | `COR` | `Fixed` | `097f8e5c`; RFC:163-166, RFC:77, RFC:90-94, REF:108-110, TP:22 input 5, TP:28 control 2. Audit: closed. |
| `R1-COR-09` | `COR` | `Fixed` | `ad29ecc5`; RFC:149-159, RFC:297-303. Audit: closed. |
| `R1-COR-10` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`; RFC:75, REF:141-143, REF:149-154, REF:165-168, TP:26. Audit: closed. Each cell of the forms table equals the row it cites and "Today" equals the generator at `410b444a`. |
| `R1-COR-11` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`; RFC:73, RFC:75, RFC:77, RFC:200-205, REF:183-197, REF:199-213. Audit: closed. `REQ-AGT-005` now names `REQ-HRN-281`; the quotes match the Accepted rows. |
| `R1-COR-12` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`; RFC:234-240, RFC:248-256. Audit: closed. Each of the six paths has a control or a residual risk with owner and trigger; `opencode.jsonc` holds no credential-read deny, as the row says. |
| `R1-RISK-01` | `RISK` | `Residual risk recorded` | Owner: the commander. Trigger: the ruling. RFC:269-272, RFC:109-111. Audit: resolved. No second finding is raised on the pending ruling. |
| `R1-RISK-02` | `RISK` | `Residual risk recorded` | Owners and triggers per route at REF:290-292; RFC:181-184. Audit: resolved. |
| `R1-RISK-03` | `RISK` | `Residual risk recorded` | Owner: the session commander who records acceptance. Trigger: `npm run agents:sync` failing `REQ-HRN-254`. REF:293. Audit: resolved. The margin is `R3-REC-12`. |
| `R1-RISK-04` | `RISK` | `Residual risk recorded` | Owner: the session commander who starts the session. Trigger: a launch record naming another model family. REF:288, RFC:167-172, TP:53-67. Audit: resolved. |
| `R1-RISK-05` | `RISK` | `Residual risk recorded` | `ad29ecc5`, `a7708f8f`. Owner: `#545`. Trigger: each case 04 launch recorded on `#544`. RFC:248-256. Audit: resolved. The matcher is at `tools/agent-sync/src/sync.ts:429` with the names the text gives; `#545` is open, of type Task, and holds the comparison and the widening. What follows its closing is `R3-RISK-03`. |
| `R1-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. Trigger: a change to the case 04 prompt. TP:45-52, TP:53-55. Audit: resolved. |
| `R1-RISK-07` | `RISK` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`; REF:199-207, REF:214-224. Audit: closed. The rule names no file and reaches every requirement-named test under `tools/` that fails; `REQ-ISS-016` is among the named IDs. Rerun against the tree: nine tests assert `model: inherit` or an Antigravity `tools` line, in the three named files, each under one of the seven IDs, as the row lists. A further class the rule reaches is `R3-RISK-06`. |
| `R1-RISK-08` | `RISK` | `Residual risk recorded` | `ad29ecc5`, `a7708f8f`. Owner: session commander. Trigger: the `agy` version differs from the last passing launch on `#544`, or none is recorded. REF:289, RFC:260-265, TP:76-80. Audit: resolved. `#544` is open, of type Task, and says it stays open after `#475` closes. The trigger's first state is `R3-REC-13`. |
| `R1-RISK-09` | `RISK` | `Residual risk recorded` | Owners, triggers and recovery per surface at REF:294-297; REF:299-302. Audit: resolved. The state after a recovery is `R3-RISK-05`; two rows are `R3-REC-14`. |
| `R1-RISK-10` | `RISK` | `Fixed` | `097f8e5c`, `a7708f8f`; REF:265-282. Audit: closed. The three lists Round 2 named are in the enumeration, and the paragraph states the search its code reviewer reruns. The search returns 27 files, 11 named and 16 others, as the row lists; every named file names the generated directories today; no list outside the search was found. The wording of the search is part of `R3-REC-08`. |
| `R1-REC-01` | `REC` | `Fixed` | `097f8e5c`; RFC:147-149, RFC:292-296, RFC:304-308, RFC:116-119. Audit: resolved. The vendor pages were not re-read in this round. |
| `R1-REC-02` | `REC` | `Adopted` | REF:304-328, RFC:223-225. Audit: resolved. The two rules changed since are `R3-REC-05`. |
| `R1-REC-03` | `REC` | `Adopted` | REF:230-244, REF:186, RFC:57-58. Audit: resolved. |
| `R1-REC-04` | `REC` | `Fixed` | `097f8e5c`; RFC:188-189, REF:13-16, `rfcs/README.md`:92-94, TP:32. Audit: resolved. |
| `R1-REC-05` | `REC` | `Answered` | An entry may name a Proposed agent RFC because that RFC's pull request adds it; RFC-0044 lands first, then the generator change, then the agent RFCs. REF:25-36, RFC:191-193. Audit: resolved. The rationale engages both halves of the finding. |
| `R1-REC-06` | `REC` | `Adopted` | REF:37-39, REF:25-29, REF:121-139, RFC:41-42, TP:12-13. Audit: resolved. |
| `R1-REC-07` | `REC` | `Adopted` | RFC:66-68, RFC:78. Audit: resolved. |
| `R1-REC-08` | `REC` | `Fixed` | `097f8e5c`, `a7708f8f`; RFC:242-246. Audit: resolved. |
| `R1-REC-09` | `REC` | `Adopted` | TP:13-16, TP:25 control 2. Audit: resolved. |
| `R2-COR-01` | `COR` | `Fixed` | `a7708f8f`; REF:188, REF:189, RFC:77, RFC:200-205. Audit: closed. Both RFC-0005 passages are named with an effect, and `REQ-AGT-005` and the table name the same set. The ripple search was rerun: each hit is in the table or outside every `REQ-AGT` row. What the rollback row leaves open is `R3-RISK-02`. |
| `R2-COR-02` | `COR` | `Fixed` | `a7708f8f`; RFC:66-68. Audit: closed. The preamble agrees with each of the ten rows. |
| `R2-COR-03` | `COR` | `Fixed` | `a7708f8f`; RFC:90-96, TP:22 input 3, REF:121-139, REF:289, RFC:254-256, RFC:263-265, TP:56-61. Audit: closed. The key is gone from the three files; the retest trigger is defined before any passing launch. |
| `R2-RISK-01` | `RISK` | `Fixed` | `a7708f8f`; REF:207-212. Audit: resolved. Each consumer kind the condition listed is stated. One further kind is `R3-RISK-07`. |
| `R2-RISK-02` | `RISK` | `Fixed` | `a7708f8f`; TP:55-59, TP:63-67. Audit: resolved. The first run precedes the merge and the state after a failed run is stated. Where the gate is stated is `R3-RISK-01`. |
| `R2-RISK-03` | `RISK` | `Fixed` | `a7708f8f`; RFC:82, RFC:138-139, REF:258-263, REF:190, TP:35 control 1. Audit: resolved. The verified Antigravity path is kept. One rule across harnesses is `R3-REC-10`. |
| `R2-RISK-04` | `RISK` | `Residual risk recorded` | Owner: `#545`. Trigger: each case 04 launch recorded on `#544`. RFC:248-256; REF:289 and TP:59-61 point to it. Audit: resolved. The text says the risk is accepted without the comparison and names the owning issue, which is the second branch of the condition; the three places agree. |
| `R2-RISK-05` | `RISK` | `Fixed` | `a7708f8f`; RFC:238. Audit: resolved. The inert form and the covering controls are worded as `rfcs/0005-agent-harness.md:362` has them; the owner rows record the gap; the cell says who adds the question to `#495` and when. `#495` holds no such item today. What depends on the question is `R3-RISK-04`. |
| `R2-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. Trigger: the change that adds the `REQ-AGT-004 environment:` test. TP:68-75. Audit: resolved. The note records how the test runs as owed, with owner and trigger, and names the route RFC-0008 gives. Its first sentence is part of `R3-REC-08`. |
| `R2-REC-01` | `REC` | `Fixed` | `a7708f8f`; REF:30-36. Audit: resolved. |
| `R2-REC-02` | `REC` | `Fixed` | `a7708f8f`; RFC:116-119. Audit: resolved. |
| `R2-REC-03` | `REC` | `Fixed` | `a7708f8f`; RFC:79 and TP:31, RFC:193-196, RFC:81, TP:32 control 5, TP:27. Audit: resolved, all five parts. |
| `R2-REC-04` | `REC` | `Fixed` | `a7708f8f`; RFC:250, RFC:220-222, RFC:156-158. Audit: resolved, all three parts. |
| `R2-REC-05` | `REC` | `Fixed` | `a7708f8f`; RFC:58-60. Audit: resolved. |
| `R2-REC-06` | `REC` | `Fixed` | `a7708f8f`; RFC:236, RFC:243-246. Audit: resolved. |
| `R2-REC-07` | `REC` | `Fixed` | `a7708f8f`; RFC:100-101, TP:22 input 9. Audit: resolved. |
| `R2-REC-08` | `REC` | `Fixed` | `a7708f8f`; REF:299-302, TP:35, TP:31, RFC:290-291 and the other `410b444a` pins. Audit: resolved. `410b444a` is an ancestor of `main`, and the agent sources do not differ between it and `a7708f8f`. |

Open totals for the halts of `REQ-GOV-023`: Round 1 had 33 open findings,
Round 2 had 20 and Round 3 has 22 (no objection, no correction, 22
unresolved feedback items). No finding is open at its second round after
origin. The total rose once after falling once, so neither halt applies.
Under `D2f16-036` the 22 findings are non-blocking findings of the third
round: they are applied, held or sent to an issue and cause no further
round.

## REV-0044-05: Verification evidence

- **Commit and files:** `a7708f8f`. The three RFC-0044 files, the Round 2
  report, the author's ledger, the pinned text of `#475`,
  `rfcs/0000-rfc-process.md` and the report template were read in full by
  the orchestrator; each pass worker read the three files, the diff from
  `ad29ecc5` and its part of the Round 2 report and the ledger.
- **Ledger audit by the orchestrator:** every file line cited in the 50
  rows was opened at `a7708f8f` and holds the text its row describes.
- **Orchestrator spot-checks of pass claims, each rerun at the pinned
  commit:**
  - Passes 0 and 1: a search of `agents/prompts/rfc-reviewer.md` and
    `agents/skills/rfc-reviewer/SKILL.md` for `rfc-writer`, `research` and
    `agent:` returns prompt lines 18, 109, 110 and 120 and skill lines 14,
    35, 61, 69, 99, 101, 104 and 121, and no `agent:` span.
  - Pass 2: `rfcs/0005-agent-harness.md` lines 1588 to 1605 hold the
    rollback steps, which name Claude Code, Cursor, Antigravity and Codex,
    and lines 1635 to 1639 hold the revisit on `#431`;
    `tools/agent-sync/src/sync.ts` line 136 and lines 568 to 570 hold the
    per-type requirement IDs and the comment template.
  - Pass 3: issue `#545`, read live, is open, of type Task, and its
    definition of done holds four one-time items.
  - Pass 4: the four superseded IDs occur in `rfcs/0000-rfc-process.md`
    (3), `rfcs/0018-harness-claude-code.md` (1),
    `rfcs/0020-harness-antigravity.md` (2) and the other files `R3-RISK-07`
    lists; `tools/agent-sync/src/sync.ts` lines 1849 to 1861 skip an absent
    prompt outside full mode.
  - Issue `#544`, read live, is open, of type Task, blocked by `#475`, and
    records "not passing" as its last state.
  - `rfcs/README.md` lines 92 to 94 hold the reservation that `R1-REC-04`
    cites.
  - Two items the passes reported clean were rerun: `npm run --silent
    check:refs` over the three files scans 3 files with 0 blocking and 0
    warnings, and the path-list search returns 27 files.
- **Checks run by passes:** `npm run governance:sync -- --check` reported
  "ok (check; 4 outputs)"; `npm run agents:sync -- --check` reported "check
  clean"; `npm run trace -- --check` completed with its summary and no
  error; `npm run check:refs` as above.
- **Not re-read:** the vendor pages S4 to S8. No changed sentence rests on
  one.
- **Not run:** `npm run agents:sync` without `--check`, any harness
  command-line tool, any test suite and `npm run check`; the generator
  changes this RFC specifies are not written.
- **Pass figures taken on trust:** the character measurements in
  `R3-REC-12`, the list of test files that run sync over fixture trees in
  `R3-RISK-06`, and the symbolic-link lines of `R3-REC-01` were measured by
  one pass each and not rerun by the orchestrator.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file. `git status --short` printed nothing before the report was written.
  Pass workers wrote one diff log each under the ignored scratch directory.
