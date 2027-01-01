# RFC-0044 Review: Agent types (v1.0)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0044-agent-types.md (v1.0, #475) at commit 1d38431e
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 2
CORRECTIONS: 12
RISKS: 10 (0 resolved, 10 unresolved)
RECOMMENDATIONS: 9 (0 resolved, 9 unresolved)
UNRESOLVED-FEEDBACK: 19
DISPOSITION-LEDGER: none
BLOCKING: R1-OBJ-01 the dispatch check sees a span form no source uses, so it passes on the miss that motivated the RFC; R1-OBJ-02 the Antigravity tool list is a floor of six names, not the complete list D2f16-002 asks for; R1-COR-01 the agent RFC file pattern also matches RFC-0005 and RFC-0007; R1-COR-02 REQ-AGT-006 defines no text or matching rule for its required statement; R1-COR-03 REQ-AGT-004 has no time limit value, no control for the no-reply clause and a control that another tool can defeat; R1-COR-04 case 01a asserts stale-file detection that no clause states, and the Codex skip is missing from the row; R1-COR-05 a malformed roster is undefined beyond invalid JSON; R1-COR-06 REQ-AGT-007 does not say how a link target is compared; R1-COR-07 the generated-text half of REQ-AGT-003 and REQ-AGT-005 has no control and key scope is unstated; R1-COR-08 the Claude Code model has two sources, the roster field and the type name; R1-COR-09 the stop-responding claim cites sources that do not hold it; R1-COR-10 REQ-AGT-003, REF-0044-02 and case 03a name different keys and the Cursor editor path has no tool clause; R1-COR-11 REF-0044-03 omits Accepted text the rows override and no row names what it narrows; R1-COR-12 the security section asserts credential denies on three surfaces that have none recorded
EVIDENCE: commit 1d38431e (diff 042c1157 to 1d38431e, branch base 410b444a); rfcs/0044-agent-types.md; docs/engineering/rfcs/0044-agent-types-reference.md; docs/engineering/rfcs/0044-agent-types-test-plan.md; rfcs/0000-rfc-process.md; rfcs/0005-agent-harness.md; rfcs/0004-threat-model.md; rfcs/0008-repository-build-release.md; rfcs/0041-github-issue-governance.md; rfcs/TEMPLATE.md; rfcs/README.md; docs/plans/475-agent-sync-generation.md; docs/engineering/context-profiles.md; tools/agent-sync/src/sync.ts; tools/agent-sync/test/sync.test.ts; opencode.jsonc; docs/decisions.md rows D2f16-001 to D2f16-004, D2f16-021, D2f16-022, D40ff-008, D8326-010; issue #475; npm run check:refs on the three files (0 blocking), npm run governance:sync -- --check and npm run trace -- --check (exit 0)
REPORT: docs/engineering/reviews/rfcs/0044-agent-types-review-v1.0-2027-01-01-01-10.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Pinned commit:** `1d38431e`, the head of the branch that introduces
  RFC-0044 (diff `042c1157` to `1d38431e`; branch base on `main`
  `410b444a`). The worktree was clean at that commit before and after every
  pass. No finding depends on `main` state later than `410b444a`.
- **Dispatch:** five isolated read-only pass workers, one per pass (Pass 0
  to Pass 4), as `general-purpose` agents under read-only instructions,
  because Claude Code offers no `research` type. Five dispatched, five
  completed, no retry. Each received the three RFC-0044 files, its own pass
  rubric and its narrow authority list, and saw no other pass's output.
- **Order:** Pass 0 ran beside Passes 1 to 4 instead of ahead of them. The
  orchestrator's own full read found nine readable EARS rows, so the Pass 0
  halt for pervasive ambiguity could not apply, and the author receives one
  batched round.
- **Raw findings:** 70 (Pass 0: 17, Pass 1: 14, Pass 2: 16, Pass 3: 6,
  Pass 4: 17), consolidated to 33.
- **Duplicates merged:** the file-pattern collision (Passes 0, 2, 4) into
  `R1-COR-01`; the vacuous dispatch check (Passes 0, 1, 2, 4) into
  `R1-OBJ-01`; the undefined `REQ-AGT-006` statement (Passes 0, 2, 4) into
  `R1-COR-02`; the case 04 defects (Passes 0, 3, 4) into `R1-COR-03`; the
  stale-definition control (Passes 0, 2, 4) into `R1-COR-04`; the undefined
  malformed roster (Passes 0, 2, 3, 4) into `R1-COR-05`; link matching
  (Passes 0, 4) into `R1-COR-06`; on-disk-only controls (Passes 0, 4) into
  `R1-COR-07`; the two model sources (Passes 0, 1, 2) into `R1-COR-08`; key
  disagreements (Passes 0, 2) into `R1-COR-10`; the retest record and the
  closing issue (Passes 0, 1, 4) into `R1-RISK-08`; unproved launches on
  Claude Code and Cursor (Passes 0, 1, 2, 4) into `R1-RISK-09`; the new
  generated directories (Passes 2, 4) into `R1-RISK-10`.
- **Class changes during consolidation:**
  - A Pass 2 objection that narrowing Accepted RFC-0005 rows under `P19`
    without a `Superseded by` prefix is outside RFC-0000 became `R1-COR-11`
    and `R1-RISK-07`. The `REQ-HRN-183` precedent is real and was accepted:
    that row narrows six frozen rows under `P19` with no prefix. RFC-0000
    "Amendments" also lets an overriding decision stand pending amendment
    when the overlap, survivors and owner are recorded, which `REF-0044-03`
    sets out to do. What is defective is that the record is incomplete and
    sits only in a supplement, and that the interval has no order.
  - A Pass 1 objection on self-read coverage became `R1-RISK-02`.
    `REQ-AGT-007` meets the check clause of `D2f16-003`, which names the
    generated file and line; the routes outside it need an owner, not a
    redesign.
  - A Pass 1 correction that both unresolved questions are ones the rows
    already depend on was folded into `R1-OBJ-01` and `R1-OBJ-02`, which
    hold the two questions.
  - A Pass 1 correction on `## Alternatives` became `R1-REC-02`: it asks
    for added rationale and no row depends on it.
  - A Pass 4 correction on the `environment:` test name was folded into
    `R1-COR-03`.
  - The matching boundaries of the dispatch span (Pass 0) were folded into
    `R1-OBJ-01`, because the span form itself is open.
- **Prose nits routed to `doc-reviewer`:** none raised.
- **The one pending-ruling topic:** which agent types count as existing
  under `D2f16-021` is raised once, non-blocking, as `R1-RISK-01`.
- **Checked and found clean by the passes:** every cited `D*` row is
  present at the pinned commit; every cited `REQ-*` of RFC-0000, RFC-0004,
  RFC-0005 and RFC-0015 exists and is active; `REQ-AGT-001` to `049` is
  reserved in `rfcs/README.md`; frontmatter, the single `Versions:` entry,
  supplement kinds, three-line headers, permanent H2 IDs and the
  `## Supplements` listing follow `REQ-GOV-016` to `019`; every row pairs
  its failure with owner, action and retest; the model clauses match
  `D2f16-004` in all three files; the "Today" column of `REF-0044-02`
  matches the generator and the generated files; `REQ-HRN-183` is left
  intact; no personal name, address, home path or session shorthand
  appears (`P11`); no network access or dependency is added (`P4`, `P13`);
  no feature entry is added while Proposed (`REQ-GOV-028`).

## REV-0044-03: Consolidated findings

Authorities are cited as at `1d38431e`. "RFC" is `rfcs/0044-agent-types.md`,
"reference" is `docs/engineering/rfcs/0044-agent-types-reference.md` and
"test plan" is `docs/engineering/rfcs/0044-agent-types-test-plan.md`. Each
resolution condition states the outcome that closes the item; a mechanism
named after "for example" is one way among others.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R1-COR-01] Pass 0 | rfcs/0044-agent-types.md:64-65 (REQ-AGT-008, REQ-AGT-009) | Authority: REQ-GOV-029, engineering
Finding: [ambiguity] The agent RFC file pattern rfcs/<NNNN>-agent-<name>.md already matches two Accepted RFCs that are not agent RFCs. REQ-AGT-009 binds "Each" such file with no number bound and no tie to the roster, so the heading check fails on the repository as it stands. REQ-AGT-008 does not say whether <name> must equal the entry's type, so an entry naming another type's RFC, or rfcs/0005-agent-harness.md, passes under one reading and fails under another.
Evidence: rfcs/0005-agent-harness.md and rfcs/0007-agent-attestation.md exist at the pinned commit and hold none of the three ### skeleton headings. "numbered from RFC-0045" appears in Design (RFC:136-137) and REF-0044-01 only, not in either row. Cases 08 and 09a use fixture files only.
Resolution condition: both rows identify the set of agent RFC files so that rfcs/0005-agent-harness.md and rfcs/0007-agent-attestation.md are outside it and state what ties an entry to its RFC; TC-0044-01 holds a case whose input includes a non-agent RFC named with -agent- and whose outcome is exit 0, and a case whose entry names an existing file for another name with its stated outcome. For example, the set may be the RFC paths the roster names.

[R1-COR-02] Pass 0 | rfcs/0044-agent-types.md:62 (REQ-AGT-006); test plan:28 (case 06) | Authority: REQ-GOV-029, RFC-0000 "Requirements"
Finding: [ears] The row requires agents/rules/harness.md to "state that" a launch rule holds and fails sync and the check when "that statement is absent", but neither the row, Design nor case 06 fixes the text, tokens or matching rule. Case 06 uses "Fixture rule file holding the statement" and "Statement deleted". Two test authors cannot derive the same test, a reworded sentence that keeps the meaning has no determined outcome, and a strict match would stop sync for unrelated edits of that rule file.
Evidence: RFC:62; test plan:28. The rule file holds no Carbon or Neon wording at the pinned commit. REQ-HRN-183 shows the repository's form for this kind of clause: named tokens and their order after whitespace collapse.
Resolution condition: the row or a Design passage it cites names the observable tokens and the matching rule that make the statement present, and case 06 gives a literal fixture input and a control whose tampered input is stated literally (one half of the statement removed) with its diagnostic.

[R1-COR-03] Pass 0 | rfcs/0044-agent-types.md:60 (REQ-AGT-004); test plan:25, :42-49 (case 04, proof notes) | Authority: REQ-GOV-029, REQ-BLD-201, P8
Finding: [ears] Four gaps in the one environment row. (1) "within the run's time limit" has no value and no named setting in any of the three files. (2) The no-reply failure clause has no negative control. (3) Effects "observed by its effect on disk" do not show which tool produced them: the definition keeps run_command, so the positive case can pass without write_file or edit_file working, and the control that removes write_file may not fail. (4) The row is tagged [environment], and features:check accepts a passing feature only with a test named "REQ-AGT-004 environment:"; the plan names no such test or file and records evidence on an issue only.
Evidence: RFC:60 is the only line in the three files with "time limit". Case 04 control: "Same launch with `write_file` removed from the definition: the run fails naming the definition and the missing written file". REQ-AGT-003 keeps run_command in the list. Proof note: "Its evidence (command, `agy` version, exit status) is recorded on `#475`".
Resolution condition: the row or case 04 states the time limit as a value with its unit or names the setting that supplies it; TC-0044-01 holds a control for the no-reply clause (or the row drops that clause); case 04's expected effects and its control are attributable to the tool under test; and the plan names the test and file that carry the "REQ-AGT-004 environment:" name and how that test obtains its result, or states that the feature stays failing on this row with its owner issue until such a test exists.

[R1-COR-04] Pass 0 | test plan:19 (case 01a) against rfcs/0044-agent-types.md:57 (REQ-AGT-001), :89-90 | Authority: REQ-GOV-029, D8326-010, REQ-HRN-006
Finding: Case 01a's control expects the check to fail "naming the six stale paths" after a roster entry is removed. REQ-AGT-001 fails only when a definition "is missing or differs from the generated text"; a leftover file is neither. REQ-HRN-006 covers a file with no source only in the generated directories of RFC-0005 Design "Layout", which holds neither .grok/agents/ nor .opencode/agents/. Separately, the row requires a .codex/agents/ definition for every roster type, while Design says a fixture tree without agents/codex.json and RFC-0023 skips the Codex output, and case 01a expects twelve files without naming those inputs.
Evidence: RFC:57; test plan:19; RFC:89-90. RFC-0005 holds no .grok/agents or .opencode/agents entry.
Resolution condition: a stated clause (in RFC-0044, or a stated reach of REQ-HRN-006) gives the outcome for a definition on disk whose type is absent from the roster under all six directories, or the control is replaced by one inside the row's clauses; and REQ-AGT-001 and case 01a agree on when the Codex definition is generated.

[R1-COR-05] Pass 0 | rfcs/0044-agent-types.md:57 (REQ-AGT-001), :73-77; test plan:20, :24 (cases 01b, 03b) | Authority: REQ-GOV-029, P10
Finding: [ambiguity] "malformed" is a failure trigger with no definition. Case 01b exercises invalid JSON only. Design gives the roster required fields, so a missing field, a duplicate type name, a model outside fable and opus, a missing tool list or a wrong JSON type are equally open. A type name is written into six output paths and the prompt, profile and RFC paths are read from the roster, yet nothing bounds the name's characters or keeps paths inside their directories. Case 03b control (2) leaves open whether a roster list lacking one of the six names is a malformed roster (sync writes nothing) or a generated file the check then names.
Evidence: RFC:57 "if the roster is missing or malformed"; RFC:73-76; case 01b "(2) roster that is invalid JSON"; RFC:96-97 bounds the dispatch span's type to lower-case letters, digits and hyphens while the roster entry has no matching bound.
Resolution condition: the row or Design lists what makes a roster malformed and what the diagnostic names for each kind, says for each whether sync also stops without writing, and TC-0044-01 holds at least one control per listed kind beyond invalid JSON, including a duplicate name and a name or path that leaves its directory; or the row narrows "malformed" to invalid JSON and says review owns the rest.

[R1-COR-06] Pass 0 | rfcs/0044-agent-types.md:63 (REQ-AGT-007), :127-132; test plan:29 (case 07) | Authority: REQ-GOV-029, D2f16-003
Finding: [ambiguity] "Markdown link whose target path ends in the path of the saved prompt or the profile" does not say how the target is compared. The self-links in the sources today are relative, and a relative target does not end in the repository path of the profile, so a literal suffix test misses every real case. Fragments, reference-style links and a link to the definition's own prompt are unstated. Case 07's control says only "a Markdown link to its own profile".
Evidence: agents/prompts/issue-writer.md:16 links ../../agents/profiles/issue-writer.md; agents/prompts/rfc-reviewer.md:92 links ../../agents/profiles/rfc-reviewer.md; agents/prompts/hook-writer.md:49 links ../profiles/hook-writer.md.
Resolution condition: the row or "Self-reads" states the link forms in scope and the comparison, and case 07's control gives the literal link text, including one relative form that exists under agents/prompts/ today and one link to the prompt itself.

[R1-COR-07] Pass 0 | rfcs/0044-agent-types.md:59, :61 (REQ-AGT-003, REQ-AGT-005); test plan:23, :26-27 (cases 03a, 05a, 05b) | Authority: REQ-GOV-029
Finding: Both rows fail "if the generated text or the file on disk" breaks a clause. Every control for the non-Antigravity paths and for models edits the on-disk file only. An on-disk edit already fails the drift clause of REQ-AGT-001, so these controls pass without the new invariant existing, and the generated-text half (a roster or template that emits the wrong key or model while disk equals it) has a control only for the Antigravity list. "No key" is also unbounded: frontmatter only or the whole file, and for Codex whether a table header or a quoted key counts.
Evidence: case 03a control "One forbidden key written into each on-disk file in turn"; case 05a control "`model: inherit` written into `.claude/agents/doc-reviewer.md`". The RFC-0005 test plan holds the repository's precedent: TC-0005-55 control (5) alters the template and regenerates so expected and on-disk output are byte-equal.
Resolution condition: TC-0044-01 holds, for REQ-AGT-003 (non-Antigravity paths) and REQ-AGT-005, a control whose input makes the generated text itself break the clause while the on-disk file equals it, with an outcome naming the file and the key or value; and the row or Design states where a key is looked for.

[R1-COR-08] Pass 0 | rfcs/0044-agent-types.md:61 (REQ-AGT-005), :73-75 | Authority: REQ-GOV-029, P17, D2f16-021
Finding: [ambiguity] The Claude Code model has two sources. REQ-AGT-005 fixes the value by type name (fable for rfc-writer and rfc-reviewer, opus for every other roster type) while Design stores "its Claude Code model (`fable` or `opus`)" per roster entry and the repair action is "correct the roster". When they disagree, or an entry holds a third value, or a required model key is absent, the outcome is unstated and no control has a roster-side input. If the row governs, a later agent whose RFC wants Fable must amend this master RFC, which D2f16-021 set out to avoid; REF-0044-01 lets an agent RFC state "a child's model".
Evidence: RFC:61; RFC:74-75; reference:89-91.
Resolution condition: the RFC states which one decides a type's Claude Code model, the outcome when they disagree or the key is absent where required, and how a later agent RFC states a different value consistently with D2f16-004; TC-0044-01 holds a control whose input is a roster entry with a wrong or unknown model value.

[R1-COR-09] Pass 0 | rfcs/0044-agent-types.md:109-110 ("Tools"), Sources S2 and S5 | Authority: REQ-DOC-002, D2882-013
Finding: "Antigravity ... can stop responding on an unmapped tool name (S2, S5)" is the fact behind the no-reply clause of REQ-AGT-004. S2 does not hold it, and the S5 entry's one quote concerns the model field. S5 was not re-read in this review.
Evidence: docs/plans/475-agent-sync-generation.md holds no line with "unmapped", "stop responding" or "no reply" at the pinned commit; its probe text reports which tools a subagent with no tools field lacked and the model-field results. S5 quote: "Model tier used when invoked".
Resolution condition: the sentence cites a source that holds the observation (a probe record with its command and date, or the vendor passage), or the claim is removed or worded as unobserved.

[R1-REC-01] Pass 0 | rfcs/0044-agent-types.md:89-90, :107-109, :116, :203-231 (Sources) | Authority: REQ-DOC-002, REQ-DOC-006, P19
Finding: Source entries carry the required fields. Advisory gaps: S7's quote supports the Codex key list while the text cites S7 for "Codex roles inherit the parent's tools"; S6 holds two pages under one ID with one quote; no source is cited for fable and opus being valid Claude Code model aliases (the S4 quote is about tools), although D2f16-004 asks the specification to fix each exact model value once its definition format is verified; and RFC-0023 is named at RFC:89-90 without its Proposed label.
Evidence: RFC:107-108, :116, :219-227; rfcs/README.md lists RFC-0023 as Proposed.
Resolution condition: each cited claim is supported by the quote or a stated location in its source, S6 says which page its quote is from, the alias claim has a source, and the RFC-0023 mention carries its status or names the file path tested for.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R1-OBJ-01] Pass 1 | rfcs/0044-agent-types.md:58 (REQ-AGT-002), :94-101, :192-193; test plan:22, :36-38 | Authority: D2f16-001
Finding: The dispatch check sees only the new agent:<type> code span, and no row requires existing dispatch instructions to be written in that form. No file under agents/ holds such a span, so REQ-AGT-002 and its repository test pass with nothing to check while the instructions that caused the miss (the research pass workers and the hand-off to rfc-writer in the rfc-reviewer prompt and skill) stay as they are. Motivation names this exact state, and the specified check would still pass on it. D2f16-001 asks for the outcome "so no instruction names an agent type its harness lacks" with a check that "fails naming the source file, line and missing type". The span form is itself listed under Unresolved questions, and within it these are unstated: whether a span inside a fenced block counts, which files under the four directories are scanned, what happens to a span that starts agent: and breaks the character set, and where an agent learns what the span means on its harness.
Evidence: a search for agent: followed by a lower-case letter under agents/ at the pinned commit returns no match. agents/prompts/rfc-reviewer.md:109-110 and :120 and agents/skills/rfc-reviewer/SKILL.md:61, :69, :104 name research in ordinary code spans; agents/prompts/rfc-reviewer.md:18 hands edits to rfc-writer. RFC:99-101: "The check sees this form alone: reviewers of `agents/` changes own other wording, and a dispatch instruction found without the span is reworded in the change that finds it." RFC:192: "Should a dispatch reference use the `agent:<type>` span?"
Resolution condition: the RFC states an observable state in which the dispatch instructions that exist at acceptance are inside what REQ-AGT-002 checks, and TC-0044-01 holds a case whose input is dispatch wording as it stands at the pinned commit (or the real tree) and whose outcome shows the research and rfc-writer dispatches are roster types or are reported; the span question is closed in the RFC text with its authority, and the Design states the scanned file set and the treatment of fenced blocks and of off-form spans. For example, a row may require every dispatching instruction in the four directories to be in the checked form when the feature is set to passing.

[R1-OBJ-02] Pass 1 | rfcs/0044-agent-types.md:59, :60, :188-191 (REQ-AGT-003, REQ-AGT-004, first unresolved question); reference:126-127 | Authority: D2f16-002
Finding: On Antigravity the RFC fixes a floor of six tool names, which the reference describes as the ones the generator emits today, and proves four actions. D2f16-002 asks for "an explicit complete tool list where a harness grants only a reduced set by default". The RFC does not state what Antigravity's full tool set is, so a roster holding exactly the six names satisfies every row, and the open question "Which names complete the Antigravity tool list?" concedes the list is incomplete while REQ-AGT-003 and REQ-AGT-004 state it as settled. The RFC also does not say whether an explicit list replaces the default grant, in which case six names could leave an agent with fewer reading or searching tools than the default.
Evidence: RFC:59 "which holds at least `read_file`, `write_file`, `edit_file`, `run_command`, `send_message` and `invoke_subagent`"; reference:126 "The six tool names of `REQ-AGT-003` are the ones the generator emits today", which holds for rfc-reviewer alone (the other four types emit five). The plan's probe records which tools were missing with no tools field, not the full set.
Resolution condition: the RFC names the Antigravity tool set the roster list must equal, with the agy version and the evidence it came from, or cites a recorded decision that accepts a named subset as the full set on Antigravity; it states whether an explicit list replaces or adds to the default grant; and the first unresolved question is closed or the dependent rows hold under either answer.

[R1-RISK-01] Pass 1 | rfcs/0044-agent-types.md:64 (REQ-AGT-008), :81-84, :186-193 | Authority: D2f16-021, D2f16-001
Finding: [ambiguity] The RFC reads "existing" as the five types generated on main. rfc-writer and hook-writer already have a prompt and a profile, researcher and code-agent have a profile, and REQ-HRN-174 already requires hook-writer definitions. The ruling on which types count as existing is pending and the RFC does not list it under Unresolved questions. The answer changes the exemption list in REQ-AGT-008, the Design bullet and case 08, and with them how many agent RFCs precede the first generated rfc-writer and hook-writer and whether REQ-HRN-174 moves to an agent RFC.
Evidence: agents/prompts/ holds hook-writer.md and rfc-writer.md; agents/profiles/ holds hook-writer.md, rfc-writer.md, researcher.md and code-agent.md.
Resolution condition: the RFC cites the ruling on which types are existing, and REQ-AGT-008, the Design bullet and case 08 agree with it; until the ruling, the question stands under Unresolved questions with its owner and suggested answer.

[R1-REC-02] Pass 1 | rfcs/0044-agent-types.md:151-162 (Alternatives) | Authority: rfcs/TEMPLATE.md "Alternatives"
Finding: Do Nothing is present and honest. A drawback and reversal trigger of the chosen design appear for one choice only (built-in types). Three material choices have no rejected option, drawback or trigger: the agent:<type> span (against detecting today's wording or declaring dispatch targets as roster data), the link-only self-read check, and model: inherit on Antigravity, where a role's model again depends on who launches it.
Evidence: the only "Drawback of the chosen rule" sentence is at RFC:159-161. D2f16-004 rationale: "Generated agents inherited their caller's model, so a role's model depended on who launched it."
Resolution condition: Alternatives names, for the span, the self-read check and the Antigravity model carrier, the option not taken, the concrete drawback of the chosen one and an owner-bound reversal trigger.

[R1-REC-03] Pass 1 | rfcs/0044-agent-types.md:38-47, :142-149; reference:133-153 | Authority: issue #475, rfcs/TEMPLATE.md "Motivation"
Finding: The RFC has no scope or non-goal statement, and several items of #475 appear nowhere in it, so a reader cannot tell whether they moved, were dropped or wait for an agent RFC: REQ-HRN-281 (on the issue's list, absent from REF-0044-03, which lists its siblings 179 and 271); the reason the profile-pointer change of REQ-HRN-255 fell away; the four named new types and the replacement of the research dispatch target; the two REVIEW.md harness review rules; the doc-review workflow launching doc-reviewer; the refined rfc-writer instructions; the requirement-scanning roster test and the REQ-HRN-174 failure-clause test. Credit: the change from "new rows supersede" to "supersedes no row" is stated and reasoned in REF-0044-03.
Evidence: issue #475 "Specifications and features" and its three comments; the three RFC-0044 files hold no occurrence of 281, REVIEW.md, doc-review, researcher or code-agent.
Resolution condition: each #475 scope item is covered by a named RFC-0044 row or named once (in RFC-0044 or on #475) with the RFC or issue that owns it.

[R1-REC-04] Pass 1 | rfcs/0044-agent-types.md:136-137; reference:13-14; rfcs/README.md:92-94 | Authority: RFC-0000 "Writing and review" step 1, P17
Finding: "numbered from RFC-0045" appears in three places and reads as a reservation of 0045 onward for agent RFCs. Any other RFC may take the next free number first, and case 08's fixture name then reads as a commitment.
Evidence: RFC:136 "A new agent type arrives with `rfcs/<NNNN>-agent-<name>.md`, numbered from RFC-0045".
Resolution condition: the text says agent RFCs take the next free number under RFC-0000, in one place.

[R1-REC-05] Pass 1 | rfcs/0044-agent-types.md:64 (REQ-AGT-008) | Authority: D2f16-021, RFC-0000 "Lifecycle"
Finding: [ambiguity] REQ-AGT-008 is met by any existing file at the named path, whatever its status. The RFC does not say whether a type may be generated from a Proposed or Rejected agent RFC, nor how the master RFC and the first agent RFCs are sequenced, although implementing RFC-0044 alone generates none of the missing types its Motivation names.
Evidence: RFC:64 "shall name an existing RFC file".
Resolution condition: the RFC states which agent RFC status allows a roster entry and the order in which RFC-0044 and the first agent RFCs land.

[R1-REC-06] Pass 1 | rfcs/0044-agent-types.md:30, :51-52, :65, :71-77, :136-140; reference:78-84 | Authority: D2f16-021, P17
Finding: D2f16-021 asks for the template as a supplement that linters, checkers and RFC writers source, as the issue template reference is sourced. One checker sources it (REQ-AGT-009, headings only); that RFC writers source it is Design prose with no named change to the writer prompt or the RFC rule, whereas RFC-0041 cites its reference blocks inside requirement rows. A writer working from REF-0044-01 also lacks the size and assignment of "the `REQ-AGT` block reserved for this RFC" and an example roster entry or field table. "agent type" is defined differently in Summary and in Design, and "the check" and "sync" are defined in both the RFC and the test plan.
Evidence: RFC:137-139; reference:78 "rows in the `REQ-AGT` block reserved for this RFC"; rfcs/README.md:94 "reserves its own `REQ-AGT` block here when written."; RFC:30 against RFC:71.
Resolution condition: the RFC names where RFC writers are pointed at REF-0044-01 and who acts when that pointer is missing, the reference states the block convention and shows one roster entry, and each term has one defining sentence that the other places point to.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R1-COR-10] Pass 2 | rfcs/0044-agent-types.md:59 (REQ-AGT-003); reference:107-114, :126-127 (REF-0044-02); test plan:23 | Authority: P17, D2f16-002
Finding: The forbidden and required keys differ between REQ-AGT-003, REF-0044-02 and case 03a. Codex: the row forbids features; the table says "no `features` and no `sandbox_mode` key", while REQ-HRN-183 forbids only a sandbox_mode whose value holds read-only, so no requirement backs a bare ban. OpenCode: the row and case 03a forbid permissions, permission and tools; the table says only "no `permissions` key" and lists mode: subagent, which no row requires and no case proves. Cursor editor: REQ-AGT-003 has no clause for .cursor/agents/, so a tools or disallowedTools key there is forbidden by no row, while D2f16-002 bars restrictive tool allowlists on every harness. The evidence note that the six names are the ones emitted today holds for one of five types.
Evidence: RFC:59; reference:113-114, :126-127; REQ-HRN-183 "no `sandbox_mode` key, bare or quoted, whose value holds `read-only`"; tools/agent-sync/src/sync.ts holds four five-name lists and one six-name list.
Resolution condition: for each of the six paths, the keys REQ-AGT-003 (with REQ-HRN-183) forbids or requires equal the keys REF-0044-02 and case 03a name; each key in the table's "Keys" column that must be present is required by a row or marked as descriptive; .cursor/agents/ has a stated tool clause or a stated reason it needs none; and the evidence note agrees with the generator at the cited commit.

[R1-COR-11] Pass 2 | rfcs/0044-agent-types.md:59, :61, :142-149; reference:133-153 (REF-0044-03) | Authority: RFC-0000 "Amendments", P19, REQ-GOV-026
Finding: REF-0044-03 is the record of what RFC-0044 overrides in Accepted text, and it is incomplete; and no REQ-AGT row names the rows it narrows. (1) REQ-AGT-003 changes what REQ-HRN-271 obliges for three types: that row binds "the explicit `tools` allowlist of Design", whose table gives doc-reviewer, code-reviewer and compliance-verifier five names without invoke_subagent; the table is listed but the change of the row's obligation is described only as the list becoming the roster's. (2) RFC-0005 Design "Doc reviewer" states that .cursor/agents/doc-reviewer.md carries model: inherit; REQ-AGT-005 forbids a model key there; REF-0044-03 lists only the "first three" passage. (3) REQ-HRN-183 and the Design paragraph "OpenCode interim" assign OpenCode native generation to #431; REQ-AGT-001 generates .opencode/agents/ itself, yet REQ-HRN-183 is called "Unchanged". (4) Accepted RFC-0041 REQ-ISS-016 assigns OpenCode native agent generation to the #431 milestone and gives issue-writer an explicit tool allow-list; RFC-0044 neither lists RFC-0041 nor says how those clauses stand beside REQ-AGT-001 and REQ-AGT-003. (5) REQ-HRN-006 reaches the generated directories of Design "Layout", which lack the two new directories. The REQ-HRN-183 precedent the author cites declared its narrowing inside the normative row ("Narrowing `REQ-HRN-005`, `041`, `045`, `179`, `271` and `281` under `P19`"); REQ-AGT-003 and REQ-AGT-005 say only "Beyond `REQ-HRN-183`".
Evidence: rfcs/0005-agent-harness.md:1246 "(`.cursor/agents/doc-reviewer.md`, `model: inherit`, `readonly: false`"; :1311; :1406 "OpenCode interim"; REQ-HRN-271; REQ-HRN-183; rfcs/0041-github-issue-governance.md REQ-ISS-016 "adds OpenCode native agent generation in `tools/agent-sync/src/sync.ts`"; reference:137-139 "no RFC-0005 row is fully replaced, so none takes a `Superseded by` prefix". RFC-0000 "Amendments": "For an overriding decision pending amendment, record the overlap, survivors and RFC owner."
Resolution condition: REF-0044-03 (or Design) names each of items 1 to 5 with its effect on acceptance (narrowed, taken over, or unchanged with the reason); the RFC states its relation to RFC-0041 REQ-ISS-016; and each REQ-AGT row that overrides an Accepted clause names the row or passage it narrows, as REQ-HRN-183 does, or the RFC cites the recorded ruling under which the supplement alone carries that record.

[R1-RISK-02] Pass 2 | rfcs/0044-agent-types.md:63 (REQ-AGT-007), :125-132; reference:150 | Authority: D2f16-003, issue #475 Scope
Finding: REQ-AGT-007 meets the check clause of D2f16-003 (the decision's failure names the generated file and line) and removes the two links that exist today. The decision's rule is wider than links inside generated bodies, and three known routes stay outside the check with no owner: a skill the role follows links the profile its definition inlines; a rule names a prompt in a code span as a first read, which reaches rfc-writer once it is generated; and the subagent-context hook gives a subagent its profile's path (REQ-HRN-255, listed as unchanged). Issue #475 scopes "self-read checks widened to skills and profiles" and the plan the RFC cites as S2 lists these routes; the RFC leaves non-link wording as "a review finding" and is silent on skills.
Evidence: agents/skills/issue-writer/SKILL.md:13 and agents/skills/rfc-reviewer/SKILL.md:15 each link their own profile; RFC:130-132 "The check sees links alone; a read instruction written around a code span is a review finding under `D2f16-003`."
Resolution condition: the RFC names each of the three routes and states its treatment (inside a check, reworded by a named change, or accepted as residual with owner and trigger), so the state "no instruction sends a generated agent to its inlined prompt or profile" has an owner for the cases the link check cannot see.

[R1-RISK-03] Pass 2 | rfcs/0044-agent-types.md (no section addresses budgets), :62, :134-140 | Authority: P22, REQ-HRN-254, REQ-HRN-069, REQ-HRN-049
Finding: The RFC is silent on context bounds that its design presses. Once Accepted, RFC-0044 must be named in an area rule (REQ-HRN-069); the harness area has 9,329 characters of room in the code-agent profile, RFC-0044 whole is 15,990 characters and its Requirements section alone 5,455. D2f16-021's one RFC per new agent type multiplies this, since each agent RFC must also be named once Accepted. REQ-AGT-006 adds a statement to the harness rule, whose generated body has 285 characters left of the 4,000 that REQ-HRN-049 allows.
Evidence: docs/engineering/context-profiles.md:12 "`code-agent` | 350671 (max area) | 360000 | 9329"; the RFC-0044 table of contents reports 15,990 characters and 5,455 for Requirements; the harness rule body measured 3,715 characters by Pass 2.
Resolution condition: the RFC records how RFC-0044 and each agent RFC are named in an area rule within budget and where the REQ-AGT-006 statement fits, or records the residual risk with owner, trigger and the issue that lifts the limit.

[R1-RISK-04] Pass 2 | rfcs/0044-agent-types.md:62 (REQ-AGT-006), :117-123 | Authority: D2f16-004, P22, P24, P8
Finding: The Antigravity launch rule sits in a path-scoped rule, so it may not reach the session that needs it, and nothing observes its effect. The harness rule loads on harness paths; a session that launches rfc-reviewer over an RFC touches none of them, and a session's model is chosen when it starts. REQ-AGT-006 proves that the sentence exists; no case shows an Antigravity launch ran on the stated model, so the per-role model of D2f16-004 rests on Antigravity on an instruction whose delivery is unverified.
Evidence: agents/rules/harness.md:3-14 (paths); case 06 checks text presence only; the case 04 evidence note records command, agy version and exit status, not the model.
Resolution condition: the RFC states where the launch rule reaches an Antigravity session before it launches a roster type and how that is shown, or records the residual risk with owner and trigger; the case 04 evidence names the session model.

[R1-REC-07] Pass 2 | rfcs/0044-agent-types.md:58-64 (REQ-AGT-002, 003, 005, 007, 008 against 001 and 006) | Authority: D40ff-008, REQ-HRN-183
Finding: [ambiguity] Rows differ on what sync does in a failing state. REQ-AGT-001 and REQ-AGT-006 make "sync and the check" fail; the other five name only the check, so read literally sync writes definitions while a dispatch reference names no roster type or a new type has no RFC. That may be intended, since the decisions say "the sync check fails", but the source-side defects are detectable before any write.
Evidence: row texts at RFC:57-64; REQ-HRN-183 "shall each exit non-zero and write no file".
Resolution condition: each row states what sync does in its failing state, or Design states one rule for all rows.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R1-COR-12] Pass 3 | rfcs/0044-agent-types.md:166-171 (Security and privacy, first paragraph) | Authority: D2f16-002, P14, REQ-SEC-155, REQ-SEC-164, REQ-HRN-080, P8
Finding: The paragraph states as fact that controls "stay outside the definitions" through "credential-read denies in harness settings (`REQ-HRN-080`, `REQ-SEC-155`)" and the Antigravity hook. The cited rows cover three of the six definition paths. For the other three surfaces, two of them the paths this RFC adds, the claim is unproved or false at the pinned commit, and the RFC records a residual risk for Antigravity only. OpenCode: opencode.jsonc holds two GitHub MCP issue denies and no credential-read deny, the RFC itself says OpenCode agents start from an allow-all policy, and REQ-AGT-003 forbids permission keys in the definition. Cursor agent CLI 2.x: RFC-0005 already declares the repository-relative credential denies inert on this surface. Codex: protection rests on a command-policy file and a hook under Proposed RFC-0023, named by none of the cited rows, with no launch observed. Also unrecorded: whether a project .grok/ directory, which this RFC creates for the first time, leaves the shared settings file loading unchanged on that surface.
Evidence: rfcs/0004-threat-model.md:150-152 "REQ-SEC-155 (Claude Code and Cursor) and REQ-SEC-164 (Antigravity)"; opencode.jsonc:15-18; rfcs/0005-agent-harness.md:362 "`Read(//**/<name>)` rules stay inert in 2.x because leading `//` is read literally"; RFC:108 "OpenCode agents start from an allow-all policy".
Resolution condition: the section states, for each of the six definition paths, the control in force at the pinned commit with its requirement, or a residual risk with owner and trigger; the OpenCode, Cursor agent CLI 2.x and Codex surfaces each appear with one or the other (citing an existing declared gap and its owning issue is enough where one exists); and the sentence no longer asserts settings-level denies for a surface that has none.

[R1-RISK-05] Pass 3 | rfcs/0044-agent-types.md:173-178 (residual risk), :59; test plan:24 (case 03b) | Authority: D40ff-008, REQ-SEC-164
Finding: The Antigravity residual risk names an owner and a trigger, but its required action has no evidence location and nothing checks it. REQ-AGT-003 lets the roster list hold "at least" the six names and case 03b's passing input is the six names plus one more, so a seventh name passes the check with the trigger unexamined. "Shows the tool reads no file" names no place where that showing is recorded. The trigger also omits the other direction: a new agy release can change what a listed name does.
Evidence: RFC:176-178 "a change that adds a name to the roster's Antigravity tool list is the trigger, and that change extends the RFC-0004 matcher first or shows the tool reads no file."; case 03b "Roster list of the six names plus one more".
Resolution condition: the residual risk states where the evidence for an added name is recorded and who confirms it before merge, and either a check fails on a roster name outside the recorded guarded-or-no-read set or the text says the trigger is enforced by review alone and names that reviewer.

[R1-RISK-06] Pass 3 | test plan:25, :42-49 (case 04, proof notes); rfcs/0044-agent-types.md:60 | Authority: P14, REQ-SEC-164
Finding: Case 04 launches an all-tools Antigravity agent with a shell tool and a child launch "in a throwaway repository" on the maintainer's Mac. The credential guard of REQ-SEC-164 is the checked-in hook file of this repository; a throwaway repository carries it only if the run puts it there, and the text does not say so, nor where that repository lives relative to the leak check's watched locations or how it is removed. The cost note counts "one token-spending launch per run" while one run holds at least the positive launch, its negative control and the model-field probe, each positive launch starting a child.
Evidence: case 04 Proof cell "Environment, on the maintainer's Mac with `agy`, in a throwaway repository, started by the session commander"; test plan:42 "one token-spending launch per run"; the test plan holds no mention of the hook file or of credentials.
Resolution condition: case 04 states where the throwaway repository lives, that the credential-guard hook is in force in it during every launch of the case (or records its absence as a residual risk with owner and trigger) and how the repository is removed; the proof notes give the number of launches one run makes.

[R1-REC-08] Pass 3 | rfcs/0044-agent-types.md:167-171 | Authority: P8, D2f16-002
Finding: The paragraph lists "the write boundary each role prompt states" beside settings and hooks as a control on a misled agent. A stated boundary is an instruction; it does not bind an agent that hostile text has misled, and the enforcing step is the calling session's write-scope check and commit ownership.
Evidence: RFC:167-171.
Resolution condition: the paragraph distinguishes enforced controls (settings, hooks) from the instruction-level boundary and names the caller's review of changed files and ownership of commits as what catches a breach.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R1-RISK-07] Pass 4 | rfcs/0044-agent-types.md:142-149; reference:133-153 (REF-0044-03) | Authority: REQ-BLD-045, REQ-BLD-097, D2432-008, P24, RFC-0000 "Amendments"
Finding: The RFC-0005 amendment that REF-0044-03 defers has an owner and no trigger or order against the generator change, so two Accepted texts disagree from acceptance until it lands. Existing passing tests named with Accepted RFC-0005 IDs pin the literals that REQ-AGT-003 and REQ-AGT-005 change (model: inherit on Claude Code and Cursor, the exact five-name Antigravity tools line) and will fail when the generator changes. Neither the RFC nor TC-0044-01 names those tests, who edits them, the Test changes entry they need or what that entry cites, while REQ-BLD-097 accepts a loosened assertion only when the entry cites the requirement change it follows and RFC-0044 says it supersedes no row. The planned amendment also turns the Design table that REQ-HRN-271 points at into a pointer, which changes that frozen row's obligation; whether the row then takes a fresh ID is unstated.
Evidence: tools/agent-sync/test/sync.test.ts:335 "REQ-HRN-271 generates ... with model inherit, exact tools, and profile bodies", :1604 "REQ-HRN-179 generates read-only native rfc-reviewer subagents"; reference:145 "Becomes a pointer to REF-0044-02 in the RFC-0005 amendment that follows acceptance"; the plan carries "changed assertions of superseded rows listed for `## Test changes`", which the RFC does not.
Resolution condition: REF-0044-03 states when the RFC-0005 amendment lands relative to acceptance and to the generator change and how REQ-HRN-271 is treated in it; the RFC or TC-0044-01 names the existing requirement-named tests whose assertions change (or the rule that identifies them), their owner, the Test changes entry and the requirement change that entry cites.

[R1-RISK-08] Pass 4 | rfcs/0044-agent-types.md:120-123, :183-184; test plan:42-49 | Authority: D2f16-004, D2f16-022, REQ-GOV-028, P8
Finding: The feature is registered failing at acceptance "mapped to `#475`", and case 04 evidence and every later retest on an agy version change are "recorded on `#475`". The plan closes #475 with the implementation pull request and runs the live launch after merge, so the feature would be failing with a closed issue (D2f16-022 asks for an open Task issue) and later retests would be recorded on a closed issue. The retest duty of D2f16-004 ("the gap is retested on each Antigravity release") lives in Design prose and a proof note only: no row carries it, the recorded version sits in issue comments where a later session has no tracked value to compare, and the model-field probe has no pass or fail outcome.
Evidence: RFC:120-123; RFC:183-184; docs/plans/475-agent-sync-generation.md:191-192 "PR open with `Closes #475`" and "Live requalification (gated: after merge)"; tools/harness-eval/models.json names an older agy version than the probe.
Resolution condition: the RFC names an issue that stays open for as long as the feature is failing and for the recurring Antigravity retest, and a location a later session reads without searching issue comments for the agy version of the last passing REQ-AGT-004 run; the retest is a row with its failure action or a recorded residual risk with owner, trigger and that location.

[R1-RISK-09] Pass 4 | rfcs/0044-agent-types.md:57, :61, :86-92; reference:116-131; test plan:39-45 | Authority: P24, P18, P8, issue #475 Definition of done
Finding: Launch proof is stated for Antigravity (REQ-AGT-004) and a gap with owners for Codex and OpenCode. For Claude Code, the Cursor editor and the Cursor agent CLI the RFC states neither a proof nor a gap with an owner, although it changes what each loads: fable and opus aliases on Claude Code, removal of the model key on Cursor, and a new .grok/agents/ form that "rests on the discovery probe alone" and is read ahead of .claude/agents/. The template's "Evaluation launch" covers new types only, so the changed definitions of the five existing types have no launch owner. No recovery is stated for a definition that breaks one of these surfaces after merge: an alias that does not resolve, or a .grok/agents/ form that does not load and hides the definitions that load today.
Evidence: reference:123-124 "The vendor page documents no frontmatter keys for `.grok/agents/`, so that form rests on the discovery probe alone."; REQ-AGT-004 is the only row tagged [environment]; the three files hold no rollback or recovery text.
Resolution condition: for each of Claude Code, the Cursor editor and the Cursor agent CLI, the RFC or TC-0044-01 states the proof that a changed definition of an existing type loads with its stated model and tools, or names the gap with its owner issue and retest trigger, as it does for Codex and OpenCode; and states the recovery per changed surface or records the residual risk with owner and trigger.

[R1-RISK-10] Pass 4 | rfcs/0044-agent-types.md:86-88; reference:147 | Authority: P24, REQ-DLV-081, AGENTS.md "Hard rules"
Finding: The RFC adds two generated directories and does not say what else names generated trees. The attributes file is enforced mechanically (REQ-HRN-066). These lists name the four existing trees and would omit .grok/ and .opencode/: the AGENTS.md hard rule and command row, the review rules' harness paths, the harness area rule's paths and first invariant, the harness evaluation workflow and its artifact list, the compliance trigger prefixes of the pull request review check, and two prompts. A change under the new directories would then trigger no compliance block, no environment evidence and no live evaluation.
Evidence: a path search at the pinned commit shows each list with .codex/ and none with .grok/ or .opencode/; AGENTS.md "Change generated files in `.claude/`, `.cursor/`, `.agents/` and `.codex/` through their source".
Resolution condition: the RFC lists which of these path lists gain the two directories and under which requirement or issue, or states for each why it stays as it is, or states that the implementation change owns that list.

[R1-REC-09] Pass 4 | test plan:10-15 | Authority: P4, P14
Finding: The plan runs unit cases on macOS, Windows and Linux and says nothing about line endings or path separators for the new readers (the roster, the rule-file statement, the skeleton fence, line numbers and paths in diagnostics). The repository's attributes file keeps tracked files on line feeds, which limits the risk; TC-0005-55 still states its carriage-return behaviour.
Evidence: test plan:10-15; .gitattributes:2.
Resolution condition: the plan says whether the checks normalize carriage returns and print forward-slash paths, with one case or a stated reason for none.
```

## REV-0044-04: Disposition Ledger

None (Round 1)

## REV-0044-05: Verification evidence

- **Commit and files:** `1d38431e`; `rfcs/0044-agent-types.md`,
  `docs/engineering/rfcs/0044-agent-types-reference.md` and
  `docs/engineering/rfcs/0044-agent-types-test-plan.md` read in full by the
  orchestrator and by each pass worker; `rfcs/0000-rfc-process.md` read in
  full by the orchestrator.
- **Orchestrator spot-checks of pass claims, each rerun at the pinned
  commit:**
  - `docs/decisions.md` rows `D2f16-001` to `D2f16-004`, `D2f16-021` and
    `D2f16-022` are present (lines 500 to 505) and read as quoted above.
  - A search for the dispatch span under `agents/` returns no match.
  - `REQ-HRN-183`, `REQ-HRN-271`, `REQ-HRN-179`, `REQ-HRN-006`,
    `REQ-HRN-069`, `REQ-HRN-049` and `REQ-HRN-281` read through
    `npm run --silent rfc -- 5 --req`, and `REQ-ISS-016` through
    `npm run --silent rfc -- 41 --req`; the quoted clauses match.
  - `rfcs/0005-agent-harness.md` lines 362, 1246, 1311 and 1406 hold the
    quoted passages.
  - The plan `docs/plans/475-agent-sync-generation.md` holds no
    stop-responding or unmapped-tool observation.
  - Seven links to a profile from a same-named prompt or skill exist under
    `agents/prompts/` and `agents/skills/`.
  - `opencode.jsonc` holds one `permission` block and no credential entry.
  - `docs/engineering/context-profiles.md` line 12 gives 9,329 characters
    of room for `code-agent`.
  - `tools/agent-sync/test/sync.test.ts` lines 335 and 1604 hold the two
    test names quoted in `R1-RISK-07`.
  - One item a pass reported clean was rerun:
    `npm run --silent check:refs` over the three files scans 3 files with 0
    blocking and 0 warnings.
- **Checks run by passes:** `npm run governance:sync -- --check` and
  `npm run trace -- --check` exit 0 at the pinned commit.
- **Not re-read:** the vendor pages S4 to S8. Findings that touch them rest
  on the RFC's own source entries and on S2.
- **Not run:** no harness command-line tool, generator, test suite or
  `npm run check`; the generator changes this RFC specifies are not written.
- **Pass figures taken on trust:** the 3,715-character body of the harness
  rule and the stale `agy` version in `tools/harness-eval/models.json`
  were measured by one pass and not rerun by the orchestrator.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file; `git status --short` showed a clean tree before the report was
  written.
