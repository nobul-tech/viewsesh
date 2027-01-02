# RFC-0000 Review: RFC-lite process (v1.14)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md at 5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab (amendment a11a21677186c53762ad22c5cadf01f8d723511636b8c94b5540810311d59a24..5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab, #525)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 2
CORRECTIONS: 10
RISKS: 12 (0 resolved, 12 unresolved)
RECOMMENDATIONS: 11 (0 resolved, 11 unresolved)
UNRESOLVED-FEEDBACK: 23
DISPOSITION-LEDGER: none
BLOCKING: R1-OBJ-01 apply-all duty on any RFC change collides with the REQ-GOV-025 mechanical exemption; R1-OBJ-02 no hostile-input bounds on held files, applied files or Held added lines; R1-COR-01 Supplements history range stale; R1-COR-02 applied-file header link and status wrong; R1-COR-03 closed rfcs/ layout rejects applied files; R1-COR-04 held kind and Held disposition absent from normative text; R1-COR-05 OBS counting contradiction and grammar; R1-COR-06 row removal without an RFC change unenforced; R1-COR-07 Code not bound to the key's finding code; R1-COR-08 decision keys unresolvable; R1-COR-09 diagnostics echo unsanitized keys; R1-COR-10 ci:doc-review clause lacks the environment tag
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/rfcs/0000-rfc-process-history.md, docs/engineering/rfcs/0000-rfc-process-reference.md, docs/engineering/reviews/HELD-TEMPLATE.md, docs/engineering/reviews/RRR-TEMPLATE.md, docs/engineering/context-profiles.md, docs/decisions.md (D2f16-032, D2f16-035, D2f16-036, D2f16-026, D2f16-048, D40ff-008, D8326-016, D1062-001, D1062-006) at 5936d04e, rfcs/0040-governance-lifecycle.md REQ-GOV-063/095/096 (sibling), tools/repo-check/src/review-reports.ts, tools/md-lint/src/pr-review-check.ts, tools/ci/src/pr-body.ts, tools/repo-check/src/doc-refs.ts, tools/md-lint/src/dupes.ts, issue #525, docs/plans/525-held-findings.md; REQ-GOV-034 citation check passed
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-00-05.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-00-05.md
```

Round 1 of the synchronized review of the #525 pull request, which amends
RFC-0000 (v1.14, new `REQ-GOV-035`) and RFC-0040 (v1.15, reviewed in its own
report). The problem is real and warrants the narrow change: accepted
non-blocking findings currently have no queue tied to the RFC. The amendment
fails on two design objections and ten corrections, most of them gaps
between `REQ-GOV-035`, the unchanged rows it extends and the new
`HELD-TEMPLATE.md`.

On the reading the caller flagged for judgment:

- **Same-PR rows stay in the held file.** Supported: `D2f16-036`, adopted
  after `D2f16-035`, sends round-3 leftovers to the held file, and those
  leftovers belong to the amending pull request itself, so under `P19` the
  later adoption governs the overlap. The RFC does not record the
  reconciliation, so a reviewer applying `D2f16-035`'s failure clause as
  written would fail a compliant pull request (`R1-RISK-02`).
- **"RFC amendment" as any change to `rfcs/<NNNN>-<slug>.md`.** Not supported
  as written: it is broader than `D2f16-035`'s "amending an RFC" and
  `REQ-GOV-025`'s "substantively amending", and it removes the mechanical
  exemption in practice without a ruling (`R1-OBJ-01`).

## REV-0000-02: Subagent dispatch and consolidation

- Pinned SHA: `5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab`
  (SHA-256 repository); base `origin/main`
  `a11a21677186c53762ad22c5cadf01f8d723511636b8c94b5540810311d59a24`.
- Dispatch: Pass 0 ran first as an isolated read-only `general-purpose`
  worker (Claude Code runtime note); its findings were localized, so Passes
  1 to 4 ran in parallel as four isolated read-only workers. 5 dispatched, 5
  completed, 0 retries.
- Raw findings: Pass 0 4 COR, 7 RISK, 4 REC; Pass 1 2 COR, 3 RISK, 6 REC, 2
  OBS; Pass 2 3 COR, 6 RISK, 2 REC, 2 OBS; Pass 3 1 OBJ, 2 COR, 4 RISK, 1
  REC, 1 OBS; Pass 4 1 OBJ, 2 COR, 5 RISK, 1 REC, 1 OBS (58 raw).
- Duplicates merged: the stale history range (3 passes), the applied-file
  header (2), row removal without an RFC change (4), the mechanical-exemption
  collision (4), hostile-input bounds (3), the same-PR reading (4), the
  profile overflow (2), the `environment` tag (2), decision-key ambiguity
  (3), the six-versus-seven kinds split (3), duty-carrier surfaces (3) and
  TC-0000-03 control gaps (2). 58 raw findings consolidate to 38.
- Reclassified: Pass 3's bounds finding and Pass 4's exemption finding stay
  `OBJ` (design gaps with a fix or a ruling as the way out). Pass 4's
  profile-overflow `RISK` stays `RISK`: `D2f16-048` makes the budget soft, so
  the overflow is recorded, not blocking. Pass 1's alternatives `RISK` is
  demoted to `REC`. The Pass 0 `[environment]` tag `RISK` is raised to `COR`
  per `## Proof tags` ("Apply the tags to new rows now"). The TC-0000-03
  control gaps stay `RISK`: every distinct failure clause of `REQ-GOV-035`
  has at least one paired control (N1 to N10); the gaps are sub-conditions.
- Confirmed on disk: `REQ-GOV-030` line 162 and
  `tools/repo-check/src/review-reports.ts` lines 139 to 141 reject any
  non-report file under `rfcs/`; RFC-0000 line 287 says "six supplement
  kinds" and line 794 says "`v1.0` to `v1.9`"; `context-profiles.md` line 11
  shows `rfc-reviewer` at 362603 against 360000; RFC-0000 v1.13 exists only
  on an unmerged branch for #517.
- Prose nits routed to `doc-reviewer`: none raised.
- Out of scope, not raised: verdict forms of verification-only and capped
  rounds (#531), supplement sections cited as design (#558), the CSV removal
  (#526), tests and implementation.

## REV-0000-03: Consolidated findings

### Pass 0

```text
[R1-COR-01] Pass 0 | rfcs/0000-rfc-process.md:794 (## Supplements) | Authority: REQ-GOV-016, REQ-GOV-017
Finding: The amendment archives v1.10, but the Supplements entry still gives the history file's range as v1.0 to v1.9.
Evidence: Line 794 "archived version history (`v1.0` to `v1.9`)" against the Versions pointer "Older versions (v1.0 to v1.10)" and the history file header "(`v1.0` to `v1.10`, newest first)".
Resolution condition: Line 794 reads `v1.0` to `v1.10`.

[R1-COR-05] Pass 0 | docs/engineering/reviews/RRR-TEMPLATE.md:183-211; rfcs/0000-rfc-process.md:167 (REQ-GOV-035) | Authority: REQ-GOV-022, REQ-GOV-033, D2f16-036
Finding: The template contradicts itself on OBS: the table says OBS is "counted in no verdict field", while the next paragraph says a held RISK, REC or OBS "counts it as resolved in RISKS: and RECOMMENDATIONS:". The finding grammar and the section name still admit only four codes.
Evidence: RRR-TEMPLATE.md:203 "Non-blocking, counted in no verdict field"; :205-210 "A `RISK`, `REC` or `OBS` ... may instead be `Held` ..., which counts it as resolved in `RISKS:` and `RECOMMENDATIONS:`"; :183 "## Four-code finding format"; :186 and :191 `R<origin-round>-<OBJ|COR|RISK|REC>-<NN>`.
Resolution condition: The counting sentence covers RISK and REC only and says a held OBS stays uncounted; the ID grammar and the finding block include OBS; REQ-GOV-022's taxonomy extension is stated once.

[R1-COR-06] Pass 0 | rfcs/0000-rfc-process.md:167 (REQ-GOV-035 ci:doc-review clause), :331-342 (Held findings); test-plan TC-0000-03 N8-N10 | Authority: D2f16-035, REQ-GOV-020, REQ-GOV-029, D40ff-008
Finding: [ears] D2f16-035's duty that an agent "never clears just one row" has no failure clause. A pull request that deletes or rewrites a <mergeBase> row, or deletes the held file, without changing rfcs/<NNNN>-<slug>.md passes both checks, including one that applies a row's fix in a supplement and drops the row. The design prose nonetheless states "no pull request clears one row alone".
Evidence: The ci:doc-review clause fires only when "a pull request adds a row it does not name, or changes an RFC while a row present at `<mergeBase>` stays ... or no applied file holding exactly those rows is added"; audit:reviews sees only the resulting, still-valid file.
Resolution condition: REQ-GOV-035 makes ci:doc-review exit 1, with owner and retest, when a pull request removes or changes a <mergeBase> row or deletes the held file other than by moving every row to a newly added applied file in a pull request that changes the RFC; TC-0000-03 adds negative controls for one-row deletion with a supplement-only change, a changed Change cell, and held-file deletion.

[R1-COR-08] Pass 0 | docs/engineering/reviews/HELD-TEMPLATE.md:33-34; rfcs/0000-rfc-process.md:167 ("unresolved key") | Authority: REQ-GOV-035, REQ-GOV-020, D2f16-032
Finding: [ambiguity] The `<D*> <n>` key cannot be resolved by a check, and the Code of a decision item is undefined, so two test authors cannot derive the same "unresolved key" test for decision-queued rows. D2f16-032, the first consumer, neither numbers its items nor gives them a code.
Evidence: Key "`<D*> <n>` for the n-th item a `docs/decisions.md` row queued"; Code "the code the decision gives its item"; D2f16-032 queues "cleanup of its citations in RFC-0014, RFC-0018, RFC-0019 and RFC-0020" with no numbering or code; TC-0000-03 N4 checks only that the D* ID exists.
Resolution condition: HELD-TEMPLATE.md replaces `<n>` with a resolvable form (for example `<D*> RFC-<NNNN>`) or defines its derivation with a worked D2f16-032 example, states the default Code of a decision item, and REQ-GOV-035 states what "unresolved" means for each key form; TC-0000-03 adds a malformed decision-key control.

[R1-COR-10] Pass 0 | rfcs/0000-rfc-process.md:167 (REQ-GOV-035 proof tag) | Authority: RFC-0000 ## Proof tags, D65ce-039, REQ-GOV-033
Finding: REQ-GOV-035 is tagged [example] only, but its ci:doc-review clause runs in CI against real pull request bodies and Git history, the subject that carries [example] [environment] in REQ-GOV-033; TC-0000-03 records no reason for the omission.
Evidence: Proof tags: "Add `[environment]` beside that tag when the subject runs outside the test process, as with ... CI" and "Apply the tags to new rows now"; REQ-GOV-033 ends "[example] [environment]"; REQ-GOV-035 ends "[example]".
Resolution condition: REQ-GOV-035 ends [example] [environment] and TC-0000-03 names an environment case (a real pull request body with Held added:), or TC-0000-03 records why the tag is omitted, as TC-0000-02 does for REQ-GOV-032.

[R1-RISK-10] Pass 0 | docs/engineering/rfcs/0000-rfc-process-test-plan.md:187-227 (TC-0000-03) | Authority: REQ-GOV-029, D1062-006, P14, D7141-035
Finding: TC-0000-03 names no OS matrix and has no paired controls for several sub-conditions of "breaks the template": a Change over 200 characters or over one line; a wrong H1 or Normative status line; an H2 in a held file; a held file listed under ## Supplements; a Location naming the held file itself; an applied-file time suffix (valid, invalid, second collision); a malformed or misplaced Held added: line or one naming a key the pull request did not add; a supplement-only change while rows are pending (positive scope control).
Evidence: TC-0000-02 runs "across Apple-silicon macOS, Windows 11 CRLF/paths and Ubuntu LTS"; TC-0000-03 names only temporary repositories, temporary HOME and stripped GIT_*; N1-N10 cover none of the listed cases.
Resolution condition: TC-0000-03 names the three-OS matrix with CRLF and backslash-Location inputs and adds an input and expected outcome for each listed case, or REQ-GOV-035 narrows the clause so the case is no longer a failure.
Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 | Add OS matrix and N cases: 201-char Change, bad H1/status, H2, Supplements entry, self Location, time suffix, malformed Held added:

[R1-RISK-11] Pass 0 | rfcs/0000-rfc-process.md:167 (text-only Change); HELD-TEMPLATE.md:36 | Authority: D2f16-035, D7141-041, REQ-GOV-026
Finding: "Text-only edit of that RFC's own files" reduces to a path check (N5). A held Change that adds or edits a requirement row creates a code or test obligation D2f16-035 sends to an issue, and in an Accepted RFC it edits a frozen row in place; nothing excludes it.
Evidence: HELD-TEMPLATE.md:36 "`Change` | One line of at most 200 characters stating the text edit"; TC-0000-03 N5 tests only paths outside the RFC.
Resolution condition: REQ-GOV-035 or HELD-TEMPLATE.md excludes Change text that adds or edits a requirement row (those go to an issue), with a reviewer-level negative control.
Proposed held row: rfcs/0000-rfc-process.md#rfc-review-contract | Held findings: a Change that adds or edits a requirement row is code or test work and goes to an issue

[R1-RISK-12] Pass 0 | rfcs/0000-rfc-process.md:167; RRR-TEMPLATE.md:203 | Authority: REQ-GOV-022, D2f16-036, D8326-016
Finding: [ambiguity] Nothing says when a finding is OBS rather than REC, yet the choice changes verdict arithmetic (REC counts in RECOMMENDATIONS: and UNRESOLVED-FEEDBACK:, OBS in no field), so a reviewer can keep material feedback out of the loop by coding it OBS.
Evidence: REQ-GOV-035 defines OBS only as "a non-blocking observation ... counted in no verdict field".
Resolution condition: REQ-GOV-035 or RRR-TEMPLATE.md gives an observable OBS criterion (for example, outside the amendment's scope) and Pass 0 or consolidation checks it.

[R1-REC-06] Pass 0 | docs/engineering/rfcs/0000-rfc-process-test-plan.md:203-222 | Authority: engineering (test traceability)
Finding: TC-0000-03 reuses case IDs P1-P5 and N1-N10 that TC-0000-02 already uses in the same file, so a test name or ledger entry citing "N9" is ambiguous.
Evidence: TC-0000-02 N9 "The assigned report path already holds a file" and TC-0000-03 N9 both exist; TC-0000-02 numbered later additions onward (N41-N53) to avoid this.
Resolution condition: TC-0000-03 case IDs are unique within the file.
Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 | Renumber TC-0000-03 cases so IDs are unique in the file (for example P14-P18, N54-N63)

[R1-REC-11] Pass 0 | rfcs/0000-rfc-process.md:7, :32 (version, Versions) | Authority: REQ-GOV-016
Finding: The version jumps from 1.12 to 1.14 with no v1.13 entry or note. RFC-0000 v1.13 exists only on an unmerged branch for #517; if that branch merges after this one, the two versions collide or reorder.
Evidence: Frontmatter `version: "1.12"` becomes `"1.14"`; inline entries read v1.14, v1.12, v1.11; `git log --all -S 'version: "1.13"'` finds one commit on an unmerged #517 branch.
Resolution condition: The v1.14 entry states that v1.13 is held by #517 and which pull request rebases on the other, or the amendment takes v1.13.
```

### Pass 1

```text
[R1-COR-04] Pass 1 | rfcs/0000-rfc-process.md:167 (REQ-GOV-035), :149 (REQ-GOV-017), :287, :338-340; REQ-GOV-024 | Authority: REQ-GOV-017, REQ-GOV-024, P19, P17
Finding: REQ-GOV-035 says it extends REQ-GOV-017 and REQ-GOV-024 but its normative text states neither extension. REQ-GOV-017's closed kind list and its ## Supplements listing failure still fail every held file; REQ-GOV-024's allowed dispositions have no Held, so a ledger Held reads as evaded. The held kind and its exemptions appear only in design prose and the template, and unchanged line 287 (and REF-0000-03) still say six kinds.
Evidence: REQ-GOV-017 "`<kind>` in `diagrams`, `examples`, `reference`, `rollout`, `history` or `test-plan`" and "if a supplement uses an unlisted kind, omits the header or `## Supplements` link ... then review and validation shall fail"; line 287 "the six supplement kinds"; line 338 "A held file is a seventh supplement kind".
Resolution condition: REQ-GOV-035's row names kind held with its exemptions from REQ-GOV-017's listing and H2-ID rules, and Held as an allowed REQ-GOV-024 disposition for RISK, REC and OBS with evidence = held-file path and Key; line 287 and REF-0000-03 say seven kinds or point to the held exception; TC-0000-03 adds a control for a ledger Held with no matching row.

[R1-RISK-01] Pass 1 | rfcs/0000-rfc-process.md:704-712 (Reviewer profile room) | Authority: P22, D2f16-048, REQ-HRN-294, #525 definition of done
Finding: [late-catch] The amendment fires this residual risk and leaves it stale: the rfc-reviewer profile moves from 220 characters under budget to 2,603 over beside RFC-0008, while the bullet still says about 3,000 characters of room "at v1.10". D2f16-048 makes the cap soft, so the overflow is recorded rather than blocking, but the RFC records no answer.
Evidence: docs/engineering/context-profiles.md:11 at 5936d04e "`rfc-reviewer` | 362603 (max RFC) | 360000 | -2603" (base "359780 ... 220"); RFC-0000 grew by 2,317 bytes and RRR-TEMPLATE.md by about 500.
Resolution condition: The bullet states the v1.14 overflow, that its trigger fired, the owner and the answer taken (tightening, the plan's rollout-supplement move, or #499), or the profile returns under 360,000.
Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Reviewer profile room: replace the v1.10 room figure with the v1.14 overflow (2,603 over), trigger fired, owner's answer

[R1-REC-01] Pass 1 | docs/engineering/rfcs/0000-rfc-process-reference.md (REF-0000-01) | Authority: P12, REQ-GOV-024 (Alternatives pivots)
Finding: REQ-GOV-035 adds a mechanism but records no alternatives: issues only, deferral to ## Unresolved questions, per-row clearing with Held cleared:, the 90-day ageing warning and the versioned applied filename were all proposed and rejected in the D2f16-035 record. The 12-row cap and whole-queue rule have no reversal trigger.
Evidence: The diff leaves 0000-rfc-process-reference.md unchanged; REF-0000-01 ends at the REQ-GOV-034 bullet.
Resolution condition: REF-0000-01 carries a REQ-GOV-035 bullet naming the rejected options, their drawbacks and an owner-bound reversal trigger.
Proposed held row: docs/engineering/rfcs/0000-rfc-process-reference.md#ref-0000-01 | Add REQ-GOV-035 bullet: rejected issues-only, per-row clearing, ageing, versioned names; drawbacks; reversal trigger

[R1-REC-02] Pass 1 | rfcs/0000-rfc-process.md:201-229 (## Writing and review), :340-341 | Authority: D2f16-035, P16, P22
Finding: The author's workflow never tells an amending author to read and apply the held file; the duty sits in a reviewer-facing paragraph. The command it names (`npm run rfc -- <N> --held`) rests on RFC-0040 REQ-GOV-095, pending in this pull request and not implemented.
Evidence: Writing and review steps 1-4 do not mention held files; line 340-341 "Agents read it on demand (`npm run rfc -- <N> --held`)".
Resolution condition: A step of Writing and review directs the author to apply every pending row (REQ-GOV-035) and to name added rows on Held added:, and the --held pointer cites RFC-0040 REQ-GOV-095 with a read-the-file fallback.
Proposed held row: rfcs/0000-rfc-process.md#writing-and-review | Step 3: read the RFC's held file and apply every pending row; name added rows on Held added: (REQ-GOV-035)

[R1-REC-03] Pass 1 | rfcs/0000-rfc-process.md:333-334; ## Sources S12 | Authority: RFC-0021 sources standard, P8
Finding: The design borrows IETF's "Held for Document Update" errata state without a source entry.
Evidence: Line 333-334 cites the IETF state; S12 lists only docs/decisions.md, #525 and the plan.
Resolution condition: Sources gains a dated entry for the RFC Editor errata status definitions, cited at the paragraph, or the analogy is removed.
Proposed held row: rfcs/0000-rfc-process.md#sources | Add a dated source for the RFC Editor errata status "Held for Document Update" and cite it in Held findings

[R1-REC-04] Pass 1 | docs/engineering/reviews/HELD-TEMPLATE.md:5-9 | Authority: P8
Finding: The template states in the present tense that review-reports.ts and pr-review-check.ts check held and applied files; neither check exists yet.
Evidence: "`tools/repo-check/src/review-reports.ts` (`npm run audit:reviews`) checks held and applied files against it".
Resolution condition: The intro says the checks are specified by REQ-GOV-035 and pending (#525), or the sentence lands with the code.

[R1-REC-05] Pass 1 | rfcs/0000-rfc-process.md:32-40, :167, :331-342; HELD-TEMPLATE.md:41-45 | Authority: P17, P22
Finding: The held rules are restated across REQ-GOV-035, the Held findings paragraph, HELD-TEMPLATE.md and the Versions entry (row limit, applied path and suffix, who adds rows), and two statements disagree: the prose says "The calling session adds and names rows", the template also lets "the author of the decision that queues an item" add them. No format exists for a reviewer's proposed row.
Evidence: As quoted; HELD-TEMPLATE.md:44-45 "Reviewers propose rows in their findings".
Resolution condition: Layout and filename details live only in HELD-TEMPLATE.md with the RFC pointing to it, the two who-adds statements agree, and RRR-TEMPLATE.md defines an optional proposed-held-row line; trimming also returns room for R1-RISK-01.
```

### Pass 2

```text
[R1-COR-02] Pass 2 | docs/engineering/reviews/HELD-TEMPLATE.md:19-22, 59-68 | Authority: REQ-GOV-035, P19 (check:refs broken offline links), REQ-GOV-020
Finding: Rows move to the applied file "unchanged and in the layout above", but that layout's header link is written for docs/engineering/rfcs/: from docs/engineering/reviews/rfcs/ it resolves to docs/rfcs/, which does not exist, and its status line ("queue of accepted findings not yet applied") is false for an applied record. Fixing either makes the file "break the template" (N6, N7), so P2 and N6/N7 cannot both hold.
Evidence: HELD-TEMPLATE.md:21 `- Supplement to: [RFC-<NNNN>](../../../rfcs/<NNNN>-<slug>.md)`; reports in the same directory use `../../../../rfcs/` (RRR-TEMPLATE.md:49); doc-refs.ts checks offline links in archive trees.
Resolution condition: HELD-TEMPLATE.md defines a separate applied-file header (its own H1, a four-level link, an applied-record status line), "Applying the queue" says only the rows move unchanged, and TC-0000-03 adds a control for an applied file carrying the held header; check:refs passes on the P2 fixture.

[R1-COR-03] Pass 2 | rfcs/0000-rfc-process.md:162 (REQ-GOV-030), :374 (Layout and ownership), :167; RRR-TEMPLATE.md Filename and location | Authority: REQ-GOV-030, REQ-GOV-032, P19
Finding: REQ-GOV-030 keeps rfcs/ "to such reports plus .gitkeep" and fails "a file other than a review report or .gitkeep under rfcs/"; REQ-GOV-035 places applied files there but never admits their filename grammar nor says which rules validate them instead of the report schema. TC-0000-03 P2 expects exit 0 for a file the unchanged rule and the current checker reject.
Evidence: Line 374 "`rfcs/` holds review reports and `.gitkeep`."; tools/repo-check/src/review-reports.ts:139-141 emits "filename does not match the report grammar" for every other file.
Resolution condition: REQ-GOV-035 (or the Layout bullet it points to) admits `<NNNN>-<slug>-held-applied-<YYYY>-<MM>-<DD>[-<HH>-<MM>].md` under rfcs/, validated against HELD-TEMPLATE.md and not the report schema; line 374 and RRR-TEMPLATE.md Filename and location match; TC-0000-03 adds a near-miss applied-name control.

[R1-RISK-07] Pass 2 | rfcs/0000-rfc-process.md:167 (ci:doc-review clause); HELD-TEMPLATE.md:49-57 | Authority: REQ-GOV-033, REQ-GOV-025, REQ-GOV-063 (RFC-0040), REQ-HRN-071
Finding: The held gate's place in ci:doc-review's control flow is unstated. (a) The gate returns early when no rfcs/ file changes or the pull request is a bot's, so a rows-only pull request (the common case for adding rows) is never checked. (b) A Held added: line after a blank line is a separate run that the verdict-block parser reports as an ignored block. (c) Behavior under --files, which has no <mergeBase>, is undefined.
Evidence: tools/md-lint/src/pr-review-check.ts:652-654 returns ok when no trigger file or a bot author; tools/ci/src/pr-body.ts:696-702 flags short runs in ## RFC review as ignored blocks; REQ-GOV-035 speaks only of <mergeBase>.
Resolution condition: REQ-GOV-035 states that the held check runs on every pull request whose diff touches a held or applied file regardless of RFC trigger and bot exemption, that Held added: lines are excluded from verdict-block and exemption parsing, and that under --files the held check fails closed or prints a skip notice; TC-0000-03 adds a rows-only pull request without Held added: (exit 1) and a passing block plus Held added: with no ignored-block output.

[R1-RISK-08] Pass 2 | HELD-TEMPLATE.md:34, 59-68; rfcs/0000-rfc-process.md:167 | Authority: REQ-GOV-030, REQ-GOV-035
Finding: Concurrent pull requests are unspecified: two branches from one base that both change the RFC can move the same rows into two applied files, key uniqueness is "within the file" only, and the collision rule has one fallback level.
Evidence: HELD-TEMPLATE.md:34 "unique within the file"; :65-66 "the new file adds the UTC time as `-<HH>-<MM>`".
Resolution condition: REQ-GOV-035 requires pull requests touching a held file or its RFC to be up to date before merge, or audit:reviews fails a key present in two applied files or in both a held and an applied file; the second-collision fallback is defined.

[R1-RISK-09] Pass 2 | rfcs/0000-rfc-process.md:167 | Authority: REQ-GOV-035, RFC-0040 REQ-GOV-096
Finding: A renamed or deleted RFC file is unaddressed: which slug names the held and applied files after a rename, and how rows are disposed of when their Location's RFC is deleted. Sibling REQ-GOV-096 fails a held file whose slug matches no RFC.
Evidence: REQ-GOV-035 triggers on any change to rfcs/<NNNN>-<slug>.md, including R and D statuses, and says nothing about them.
Resolution condition: REQ-GOV-035 states the rename and deletion handling, and TC-0000-03 covers the rename case.

[R1-REC-07] Pass 2 | rfcs/0000-rfc-process.md:398-407 (Tool boundaries), :167 | Authority: REQ-GOV-032, REQ-GOV-033, P17
Finding: The home of the held-row and applied-filename parsers is unstated although four consumers parse held rows (review-reports.ts, pr-review-check.ts and the sibling rfc-reader.ts and governance-sync.ts); the exit code for a missing or malformed HELD-TEMPLATE.md is unstated; check:review -- <held file> is not a valid targeted mode.
Evidence: Tool boundaries names review-schema.ts only for "filenames, the template skeleton, report content and verdict blocks".
Resolution condition: Tool boundaries names review-schema.ts as home of the held parsers, and REQ-GOV-035 states the template's exit code and the targeted retest command.
Proposed held row: rfcs/0000-rfc-process.md#layout-and-ownership | Tool boundaries: put held-row and applied-filename parsers in the review-schema.ts leaf shared by all four consumers

[R1-REC-08] Pass 2 | HELD-TEMPLATE.md:35 (Location) | Authority: REQ-GOV-017, REQ-GOV-035
Finding: Location does not limit <kind> to the supplement kinds nor require the file or anchor to exist, so a row can point at a nonexistent supplement.
Evidence: "`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` other than the held file, with an optional `#<heading anchor>`"; N5 tests only paths outside the RFC.
Resolution condition: HELD-TEMPLATE.md limits <kind> to REQ-GOV-017's kinds and requires the file and anchor to exist at the checked revision, with a nonexistent-location control.
```

### Pass 3

```text
[R1-OBJ-02] Pass 3 | rfcs/0000-rfc-process.md:477-485 (Hostile-input bounds), :731-746 (Security and privacy), :167 | Authority: P10, RFC-0004 T14, REQ-GOV-032, REQ-GOV-033
Finding: REQ-GOV-035 adds attacker-controllable inputs and bounds none of them: held files, applied files, their blobs at <mergeBase> and <head>, HELD-TEMPLATE.md, the report and decision files read for key resolution, and Held added: tokens in the pull request body. Size, symlinks, outside-repository paths, Git modes, a | inside a cell, control, bidi and zero-width characters and the count and length of Held added: keys are all unbounded; the bounds section is scoped to "the reads that REQ-GOV-032 and REQ-GOV-033 add" and the security section still lists "five untrusted inputs". A uniform 1 MiB bound cannot be copied over because docs/decisions.md is about 345 KB and allowed to grow to 4 MiB.
Evidence: Lines 481-483 "apply these bounds to the reads that `REQ-GOV-032` and `REQ-GOV-033` add"; line 731 "Review persistence adds five untrusted inputs"; TC-0000-03 has no symlink, size, mode or cell-content case.
Resolution condition: REQ-GOV-035 or the amended bounds section lists each new read with its bound (symlink and containment, Git mode, size with a stated decisions.md bound, Held added: token count and length, Key and Change cell content), the exit code on a break, and the security table lists the new inputs; TC-0000-03 adds held-file symlink, oversize, | in Change and over-bound Held added: controls.

[R1-COR-07] Pass 3 | rfcs/0000-rfc-process.md:167; HELD-TEMPLATE.md:34; TC-0000-03 N1 | Authority: D2f16-035, REQ-GOV-022
Finding: [ears] The audit clause checks only the row's own Code cell, never that it equals the code inside the finding ID its Key resolves to, so a correction or objection can be held by writing Code REC against a key ending R2-COR-01, contrary to D2f16-035 ("objections and corrections ... are never held").
Evidence: REQ-GOV-035 fails a row that "holds a code other than `REC`, `RISK` or `OBS`"; HELD-TEMPLATE.md:34 defines Code as "the code inside a report finding ID" with no mismatch failure; N1 tests a COR code or an OBJ key only.
Resolution condition: REQ-GOV-035 fails a row whose report key's finding code is OBJ or COR or differs from its Code; TC-0000-03 adds controls for key R1-COR-01 with Code REC and key R1-RISK-01 with Code OBS.

[R1-COR-09] Pass 3 | rfcs/0000-rfc-process.md:167 ("each naming the file, key and defect"), :506-510 (Diagnostics) | Authority: REQ-HRN-071, REQ-GOV-033, P11, D40ff-008
Finding: [ears] The row tells both commands to name "the key" with no sanitization and no Found:/Fix:/Retest: form; only the test plan states them. For ci:doc-review a key from a Held added: line is raw pull request text, contrary to REQ-GOV-033's "without echoing raw pull request text (REQ-HRN-071)".
Evidence: REQ-GOV-035 "each naming the file, key and defect"; TC-0000-03 intro "Every exit 1 prints P11-sanitized Found:, Fix: and Retest: lines" (non-normative); REQ-GOV-032 makes that form normative.
Resolution condition: REQ-GOV-035 requires P11-sanitized Found:/Fix:/Retest: diagnostics, cites a bad Held added: token by index and RFC number and echoes a key only when it matches the key grammar within a length bound; TC-0000-03 adds a control whose token carries a home path or email and whose output omits it.

[R1-RISK-03] Pass 3 | rfcs/0000-rfc-process.md:167; RRR-TEMPLATE.md:205-210; TC-0000-03:224-227 | Authority: D8326-016, D2f16-035, REQ-GOV-030
Finding: Three integrity gaps have no check and no residual-risk entry: (1) a report or ledger can record Held, counted as resolved so UNRESOLVED-FEEDBACK reaches 0, while no row is ever added; (2) a pull request that changes the RFC can move rows to the applied file without making the edits, since the gate proves movement, not application; (3) a committed applied file can be edited or deleted, and the write-scope restore of the persistence workflow names committed reports only.
Evidence: RRR-TEMPLATE.md counts Held as resolved with evidence "the held file path and the row's Key"; REQ-GOV-035 tests row movement only; TC-0000-03:224-227 "no check detects an edit to one"; Thresholds and residual risks has no held entry.
Resolution condition: Each gap is either checked (a passing block citing a Held finding with no row at <head> fails; the RFC-changing pull request's rfc-reviewer checks each moved row against the diff; ci:doc-review fails an M or D on a <mergeBase> applied file) or recorded as a residual risk with owner and revisit trigger, and the workflow restore names applied files.
Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Add "Held queue integrity": Held without a row, moved-not-applied rows, applied-file edits; owner session commander; trigger first case found

[R1-RISK-04] Pass 3 | HELD-TEMPLATE.md:31-46; rfcs/0000-rfc-process.md:331-343 | Authority: P10, D7141-029, D2f16-035
Finding: A held row acts as a standing instruction to the next amending agent, but its Change is free text compared with nothing, its Key may cite a report on another RFC, and nothing enforces who adds rows, so any pull request naming its rows on Held added: can plant edit instructions behind a borrowed valid key.
Evidence: HELD-TEMPLATE.md:33 admits any report under docs/engineering/reviews/rfcs/; :42-44 "The calling session of a review, or the author of the decision that queues an item, adds rows" (prose only).
Resolution condition: audit:reviews fails a report key whose RFC number differs from the held file's; RFC-0000 states that the applier and reviewer read rows as data and apply one only after checking it against the cited finding; the unenforced who-adds rule is enforced or recorded as a residual risk with owner and trigger.
Proposed held row: rfcs/0000-rfc-process.md#security-and-privacy | Held rows are untrusted data; applier and reviewer check each Change against its cited finding before applying

[R1-RISK-05] Pass 3 | rfcs/0000-rfc-process.md:713-718 (Bot changes to the template), :167; HELD-TEMPLATE.md | Authority: RFC-0040 REQ-GOV-063, REQ-GOV-033, RFC-0015 REQ-PRC-026
Finding: Bot pull requests can add, delete or rewrite held rows and applied files with no ## RFC review and so no Held added: line, since REQ-GOV-063's revocation list names none of these paths; HELD-TEMPLATE.md, unlike RRR-TEMPLATE.md, has no merge-base authority and is not a governed path, so a pull request can weaken the layout that judges it.
Evidence: REQ-GOV-063's list names docs/design-principles.md, docs/decisions.md, rfcs/NNNN-*.md, docs/features.json and .github/bot-authors.json; REQ-GOV-033 extends merge-base authority and REQ-PRC-026 to RRR-TEMPLATE.md only.
Resolution condition: REQ-GOV-035 applies the held checks to bot pull requests (or the gap is recorded), reads HELD-TEMPLATE.md from <mergeBase> under --range and adds it to the governed paths, or records the gap as a residual risk with owner and trigger.
Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Extend "Bot changes to the template" to held and applied files and HELD-TEMPLATE.md; owner session commander; trigger first bot PR touching them

[R1-REC-09] Pass 3 | HELD-TEMPLATE.md:31-37; rfcs/0000-rfc-process.md:167 | Authority: P11, D8326-024
Finding: Neither REQ-GOV-035 nor HELD-TEMPLATE.md requires rows to be P11-sanitized with permanent identifiers only, as RRR-TEMPLATE.md does for reports, though Change text is often lifted from reviewer output and becomes an immutable public record once applied. A held RISK also loses the owner and revisit trigger REQ-GOV-024 requires for Residual risk recorded.
Evidence: RRR-TEMPLATE.md "Keep all fields P11-sanitized"; HELD-TEMPLATE.md has no such sentence.
Resolution condition: HELD-TEMPLATE.md and REQ-GOV-035 require P11-sanitized rows citing permanent IDs, and the Held findings prose names the default owner of a held RISK.
```

### Pass 4

```text
[R1-OBJ-01] Pass 4 | rfcs/0000-rfc-process.md:167 ("a pull request that changes rfcs/<NNNN>-<slug>.md shall apply every row"), :309-316 (Mechanical-exemption boundary), :157 (REQ-GOV-025) | Authority: D2f16-035, REQ-GOV-025, REQ-GOV-026, P19
Finding: [ambiguity] The apply-all duty fires on any change to the RFC file, mechanical edits included, and never says how it meets the REQ-GOV-025 exemption. Most held RISK and REC fixes edit normative text, which disqualifies EXEMPT: mechanical, so a typo fix or a keep-ID citation sweep over N RFCs with held files must carry up to 12 x N row applications and a synchronized rfc-reviewer round per RFC. D2f16-035 speaks of "amending an RFC" and RFC-0000 ties review to "substantively amending", so the any-change reading goes beyond the decision text without a ruling; P19 says to pause disputed work for a ruling.
Evidence: REQ-GOV-025 mechanical edits need "zero `- Status:` changes, zero `| REQ-* |` row edits and zero normative behavior edits"; REQ-GOV-035 "a pull request that changes `rfcs/<NNNN>-<slug>.md` shall apply every row the held file holds at `<mergeBase>`"; the amendment never mentions EXEMPT.
Resolution condition: Either REQ-GOV-035 limits the apply-all duty to pull requests REQ-GOV-025 requires to record a verdict block (mechanical-exempt pull requests leave rows pending and unchanged), with a positive and a negative TC-0000-03 case, or a committed D* ruling adopts the any-change reading and the RFC states that applying rows ends the exemption.

[R1-RISK-02] Pass 4 | rfcs/0000-rfc-process.md:167 ("leaving in the held file only rows it names on Held added:"), :331-342; HELD-TEMPLATE.md:66-68 | Authority: D2f16-035, D2f16-036, P19
Finding: [ambiguity] The same-PR reading is needed and supported: D2f16-036, adopted after D2f16-035, sends round-3 leftovers to the held file, and those leftovers belong to the amending pull request itself. But it contradicts D2f16-035's literal failure clause and no text records the reconciliation. A related gap: rows added on main after a pull request's <mergeBase> are still pending when that amendment lands.
Evidence: D2f16-035 Failure "if an RFC amendment lands while a row of that RFC stays pending or its held file stays in place, the reviewer ... fails it"; TC-0000-03 P5 "which stays in the held file | Exit 0".
Resolution condition: The Held findings paragraph records the P19 reconciliation (rows the amending pull request names on Held added: are D2f16-036 leftovers, not pending at <mergeBase>, and rows added after <mergeBase> wait for the next change), or a session-commander ruling recorded under D2f16-023 adopts both readings.
Proposed held row: rfcs/0000-rfc-process.md#rfc-review-contract | Held findings: rows the amending PR names on Held added: are D2f16-036 leftovers, not pending; rows added after <mergeBase> wait (P19)

[R1-RISK-06] Pass 4 | rfcs/0000-rfc-process.md:591-621 (Rollout and rollback), :344-352 (In-flight) | Authority: D40ff-008, REQ-GOV-020, P24
Finding: REQ-GOV-035 adds new failures to npm run check and to ci:doc-review with no cutover and no rollback: it does not say whether rows bind at this merge or when the checks land, how the first seeded files (#524 items, the D2f16-032 rows on RFC-0014, 0018, 0019 and 0020) are checked before TC-0000-03's tests exist, who enforces in between, or how a misfiring gate is switched off.
Evidence: Rollout and rollback has bullets only for REQ-GOV-033 cutover, REQ-GOV-032 and 033 rollback and restoring enforcement; the In-flight paragraph names only REQ-GOV-025; the test files TC-0000-03 names do not exist at 5936d04e.
Resolution condition: Rollout and rollback gets a REQ-GOV-035 cutover bullet (binding point, seeding order, open pull requests whose <mergeBase> predates a held file) and a rollback bullet naming the owner, ## Test changes, an issue and the retest commands.
Proposed held row: rfcs/0000-rfc-process.md#rollout-and-rollback | Add REQ-GOV-035 cutover and rollback bullets: binding point, seeding order, old-base PRs; owner, Test changes, issue, retest

[R1-REC-10] Pass 4 | rfcs/0000-rfc-process.md:331-342; agents/prompts/rfc-writer.md:188-196 | Authority: P24, D2f16-035, #525
Finding: D2f16-035 requires the rfc-writer prompt and its skills to carry the duty, and #525 adds the rfc-reviewer and pr-ship skills, the RFC area rule and the pull request template on all five harnesses. The RFC names none of these carriers, and the rfc-writer prompt already on main has drifted from REQ-GOV-035 (moves "the file", names rows "in its description", no time suffix).
Evidence: rfc-writer.md:190-196 "When the amendment lands, move the file to ...-held-applied-<date>.md" and "names them in its description".
Resolution condition: The Held findings paragraph names the carrying surfaces and #525 as owner, and the implementing pull request aligns them with REQ-GOV-035 and runs npm run agents:sync.
Proposed held row: rfcs/0000-rfc-process.md#rfc-review-contract | Held findings: name rfc-writer prompt, rfc-reviewer and pr-ship skills, RFC area rule and PR template as duty carriers (#525)
```

### Observations (counted in no verdict field)

```text
[R1-OBS-01] Pass 4 | docs/plans/525-held-findings.md | Authority: D8326-008, P17
Finding: The plan predates the amendment: its test files differ from TC-0000-03's, it still recommends Held cleared:, Held kept:, per-row clearing and a 90-day warning (dropped by D2f16-035), and it reserves REQ-GOV-097, which the RFC-0040 diff does not add.
Evidence: Plan step 3 test list and the Governance rules rows "Clearing and proof" and "Ageing".
Resolution condition: The plan is revised to match TC-0000-03 and REQ-GOV-035 and states where the 097 item went.

[R1-OBS-02] Pass 2 | tools/md-lint/src/dupes.ts:178-185; docs/engineering/rfcs/*-held.md | Authority: P17, REQ-HRN-014
Finding: lint:dupes scans table cells and exempts docs/engineering/reviews/** but not held files, so a Change cell quoting a 12-word sentence of its RFC fails npm run lint:md; rfc-reader.ts and governance-sync.ts hard-code six kinds until RFC-0040 REQ-GOV-095/096 land.
Evidence: dupes.ts exemption list; rfc-reader.ts:8 and governance-sync.ts:95.
Resolution condition: HELD-TEMPLATE.md tells authors to describe rather than quote, or lint:dupes exempts held files, in the implementing pull request.

[R1-OBS-03] Pass 1 | agents/rules/rfcs.md RFC-9; rfcs/AGENTS.md | Authority: P16, P24, D2f16-035
Finding: Agent guides still say "the six kinds" and carry no held-file duty; this is the #525 guide rollout, outside this RFC text.
Evidence: RFC-9 "Keep `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` in the six kinds".
Resolution condition: The #525 rollout updates agents/rules/rfcs.md and rfcs/AGENTS.md and regenerates all harnesses.
```

## REV-0000-04: Disposition Ledger

None (Round 1)

## REV-0000-05: Verification evidence

- Pinned SHA
  `5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab`
  (`git rev-parse HEAD` in the review worktree); base `origin/main`
  `a11a21677186c53762ad22c5cadf01f8d723511636b8c94b5540810311d59a24`; one
  commit in range.
- `git diff --stat origin/main..5936d04e` (15 files) and
  `git diff origin/main..5936d04e` over `rfcs/0000-rfc-process.md`, the
  RFC-0000 history and test-plan supplements, `HELD-TEMPLATE.md`,
  `RRR-TEMPLATE.md`, `rfcs/README.md`, `docs/features.json` and
  `docs/traceability.md`.
- `git show 5936d04e:docs/decisions.md` rows `D2f16-032`, `D2f16-035` and
  `D2f16-036`; Pass 0 confirmed every `D*` the amendment cites
  (`D2f16-023`, `D2f16-032`, `D2f16-035`, `D2f16-036`, `D40ff-008`,
  `D65ce-039`, `D8326-010`, `D1062-001`, `D1062-006`) is present at the
  pinned SHA (`REQ-GOV-034`); `docs/decisions.md` is unchanged in the range.
- `npm run --silent rfc -- 0` with `--toc`, `--req` (`REQ-GOV-016`, `017`,
  `020`, `022`, `024`, `025`, `029`, `030`, `031`) and section reads;
  `npm run --silent rfc -- 40 --req REQ-GOV-095` and `096`;
  `npm run --silent rfc -- 8 --req REQ-BLD-236`; issue `#525` via
  `npm run --silent issue:view -- 525`.
- Orchestrator spot-checks at the pinned SHA: `git grep` of RFC-0000 lines
  162, 287, 338, 374, 731 and 794; `tools/repo-check/src/review-reports.ts`
  lines 139 to 141; `docs/engineering/context-profiles.md` lines 11 and 27;
  `git log --all -S 'version: "1.13"' -- rfcs/0000-rfc-process.md` (one
  commit, on an unmerged `#517` branch).
- Pass workers read the code they cite (`review-reports.ts`,
  `pr-review-check.ts`, `pr-body.ts`, `doc-refs.ts`, `dupes.ts`,
  `trace.ts`, `rfc-reader.ts`, `governance-sync.ts`) only to judge the
  specification's interface claims; no code finding is raised.
- Written: this report only; no other repository file changed by the
  orchestrator or its pass workers. Validation: `npm run check:review` on
  this path, result recorded by the calling session.
