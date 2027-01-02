# RFC-0000 Review: RFC-lite process (v1.14)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md at 844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00 (Round 2 delta 29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03..844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00, #525)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 11
RISKS: 18 (10 resolved, 8 unresolved)
RECOMMENDATIONS: 20 (16 resolved, 4 unresolved)
UNRESOLVED-FEEDBACK: 12
DISPOSITION-LEDGER: incomplete
BLOCKING: R2-OBJ-01 name and Location checks may still compare the slug and fail committed files after a later rename or deletion on main; R2-COR-02 failure clause lacks the rows-at-mergeBase qualifier; R2-COR-04 One block bullet still prints Held added lines as an ignored block and the grammar admits them only after a block; R2-COR-06 no deletion case, no old-slug control, held rows named on a deleting pull request unsettled; R2-COR-07 no exit 2 for a malformed layout fence, unreadable mapped to 3, bound and blob controls missing; R2-COR-08 U+007F and U+2061 to U+2064 not named; R3-COR-01 key resolution tree, holding rule and report-to-RFC binding unstated; R3-COR-02 audit:reviews cell grammar includes rules no parser decides; R3-COR-03 Held added entry unit, grammar and bound cap a line below 12 keys; R3-COR-04 three restatements still drop the verdict-block limit; R3-COR-05 audit:refs fails committed held files whose cited IDs are superseded; R3-COR-06 no echo rule for held and applied cells while tests expect hostile cells named
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/reviews/HELD-TEMPLATE.md, docs/engineering/reviews/RRR-TEMPLATE.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/rfcs/0000-rfc-process-reference.md, docs/engineering/context-profiles.md, docs/plans/525-held-findings.md, agents/prompts/rfc-reviewer.md, agents/prompts/rfc-writer.md, agents/skills/rfc-reviewer/SKILL.md, agents/skills/pr-ship/SKILL.md, agents/rules/rfcs.md and generated copies, rfcs/AGENTS.md, REVIEW.md, .github/PULL_REQUEST_TEMPLATE.md, docs/design-principles.md at 844fc60e; tools/repo-check/src/doc-refs.ts and package.json (interface claims only); rfcs/0007-agent-attestation.md REQ-HRN-108; issue #499 state; docs/decisions.md D2f16-035, D2f16-036, D2f16-048, D40ff-008, D65ce-039, D1062-006 and 33 further cited D* rows at 844fc60e (REQ-GOV-034 check passed, 39 of 39); Round 2 report 0000-rfc-process-review-v1.14-2027-01-02-00-30 and the author's Round 2 Disposition Ledger; delta commits c44cb139, 844fc60e on top of the Round 2 report commit 135c4c1c (no squash or force-push)
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-00-50.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-00-50.md
```

Round 3 of the synchronized review of the #525 pull request. The delta does
real work: the failure-clause trigger, the decision-key rule, the carriers
of the verdict-block limit, the character set, the bounds intro, the
`--files` behavior and the reversal-trigger source are fixed on disk, and
`R1-RISK-04` and `R1-RISK-11` now have recorded residual risks with owner
and trigger. It still fails. Six of the nine Round 2 blockers close only in
part, and this round finds six new corrections, most on text the Round 2
fixes wrote: key resolution and the `audit:reviews` cell grammar are not
decidable by two test authors (`R3-COR-01`, `R3-COR-02`), a `Held added:`
line cannot name more than three real keys (`R3-COR-03`), `audit:refs`
still fails a committed held file after a decision is superseded
(`R3-COR-05`), and diagnostics may echo hostile cells (`R3-COR-06`).

Round limits (`D2f16-036`): this is the last round that carries
non-blocking findings. From Round 4 on only `OBJ` and `COR` are raised.
Every `RISK` and `REC` still open after this round is applied, held or sent
to an issue and causes no further round; each text-only one below carries a
`Proposed held row:` line. Under `P19`, `D2f16-036` governs the
`REQ-GOV-023` origin-plus-two halt for the non-blocking `R1-RISK-09` and
`R1-RISK-10`, so they take a held row or an issue instead of a halt.
`openTotal` went from 35 (Round 1) to 22 (Round 2) to 24 (Round 3): this is
the first transition without a strict decrease, so a Round 4 total of 24 or
more trips the deadlock halt of `REQ-GOV-023`.

## REV-0000-02: Subagent dispatch and consolidation

- Pinned SHA:
  `844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00`, the
  worktree HEAD with a clean tree; Round 2 pinned
  `29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03`. Delta
  commits `c44cb139` and `844fc60e` sit on the Round 2 report commit
  `135c4c1c`, so no history was rewritten.
- Base copies: the branch changes `agents/prompts/rfc-reviewer.md` and
  `agents/skills/rfc-reviewer/SKILL.md`, so this run followed the
  `origin/main` copies of the prompt, skill and profile (`REQ-HRN-181`); the
  profile is unchanged on the branch. The base copies predate the `OBS`
  code and `Proposed held row:` lines; the calling mission's brief asks for
  both, and `RRR-TEMPLATE.md` and `HELD-TEMPLATE.md` at the pinned SHA
  define them, so this report uses them.
- Dispatch: Pass 0 ran first as an isolated read-only `general-purpose`
  worker (Claude Code runtime note). Its findings were localized, so Passes
  1 to 4 ran in parallel as four isolated read-only workers. Each verified
  its pass's open Round 1 and Round 2 IDs against their Resolution
  conditions and reviewed the delta. 5 dispatched, 5 completed, 0 retries.
- Raw new findings: Pass 0 4 COR, 1 REC; Pass 1 1 COR, 1 REC; Pass 2 1 COR,
  2 RISK; Pass 3 2 COR, 2 RISK, 1 REC; Pass 4 2 RISK, 3 REC (20 raw).
- Merged: Pass 0's Location-slug ambiguity into the still-open `R2-OBJ-01`
  (Pass 2 and Pass 3 raised the same point); Pass 0's malformed `Held added:`
  entry and Pass 3's 200-character entry bound into `R3-COR-03`; Pass 2's
  and Pass 4's HELD-TEMPLATE layout-change risks into `R3-RISK-02`; Pass 4's
  missing exit-2 controls into the still-open `R2-COR-07`.
- Dropped: Pass 1's recommendation that the REF-0000-01 reversal trigger
  again count split amendments. The `R2-REC-05` Resolution condition allowed
  dropping that unmeasurable clause, and re-raising it is churn.
  20 raw findings consolidate to 15 new ones (6 `COR`, 5 `RISK`, 4 `REC`).
- Judgement calls: `R2-REC-03` closes on the carriers' link to
  `HELD-TEMPLATE.md`, which states that such fixes go to an issue (`P17`);
  `R1-RISK-07` closes because the skip notice is stated in the Held files
  bullet that the `REQ-GOV-035` failure clause cites as its bound; the
  superseded-key part of `R2-OBJ-01` closes on `HELD-TEMPLATE.md` as the
  single layout source. Pass 0's question whether `R3-COR-01` stays blocking:
  yes, since the seeding pull request of #525 keys rows to IDs that appear
  only in a ledger table.
- Orchestrator spot-checks: the One block bullet at
  `rfcs/0000-rfc-process.md:562-570` is unchanged and still prints short
  runs after a boundary as an ignored block; `HELD-TEMPLATE.md:17` forbids a
  `## Supplements` entry; `tools/repo-check/src/doc-refs.ts:978-991`
  exempts `docs/engineering/reviews/` and `*-history.md` but not
  `docs/engineering/rfcs/*-held.md`; the Held files bullet says "a C0 or C1
  control character" and "at most 64 `Held added:` entries of at most 200
  characters each".
- Prose nits routed to `doc-reviewer` (not findings): HN3 says "empty held
  file" and "directing its deletion" for an applied file too; REQ-GOV-035
  "then rerun that command" reads as the repo-wide `audit:reviews` although
  Tool boundaries names the targeted `check:review -- <file>`; the Security
  and privacy row still says the template "comes from `<mergeBase>`"
  without the `<head>` fallback (its substance is `R3-RISK-04`).
- Out of scope, not raised: verdict forms of verification-only and capped
  rounds (#531), supplement sections cited as design (#558), the CSV removal
  and retired-CSV link rule (#526), test code and implementation.

## REV-0000-03: Consolidated findings

Every still-open Round 1 and Round 2 finding is carried in `REV-0000-04`
under its origin ID, with its remaining gap. New Round 3 findings follow.

### Pass 0

```text
[R3-COR-01] Pass 0 | rfcs/0000-rfc-process.md:171 ("keyed when added to a finding ... in a committed review report"; "whose key does not resolve as above"), Held files bullet :540-542; HELD-TEMPLATE.md:59; TC-0000-03 HN16 | Authority: REQ-GOV-020, REQ-GOV-029
Finding: [ambiguity] Key resolution in ci:doc-review is underspecified three ways. (a) The tree is not named: reports and docs/decisions.md may be read at <head> or at <mergeBase>, and the seeding pull request adds rows whose report it may commit itself. (b) "Holds the finding" is undefined: a finding block in REV-<NNNN>-03, or the ID anywhere, such as a REV-<NNNN>-04 ledger row. The Round 2 report proposes a held row for R1-RISK-04, which appears in that report only in its ledger table. (c) Whether a report is "on that RFC" by its filename number alone or also by slug is unstated, which matters after a rename.
Evidence: row text at :171; HN16 "a finding ID the report lacks" with no definition of "holds"; Held files bullet "A key resolves against reports under the same bounds" with no tree named.
Resolution condition: The row, or the Held files or Pull request gate prose it cites, states that keys resolve against <head>, that a report is on the RFC when its filename number matches, and which report text holds a finding; TC-0000-03 adds a key to a finding that appears only in a later report's ledger (pass or fail, as chosen), a key whose report the same pull request adds (exit 0) and a decision row present only at <head>.

[R3-COR-02] Pass 0 | rfcs/0000-rfc-process.md:171 ("breaks the layout, name, code or cell grammar of the template"); HELD-TEMPLATE.md:59-62; TC-0000-03 HN8 | Authority: REQ-GOV-020, REQ-GOV-029, P11
Finding: [ambiguity] audit:reviews exits 1 on any break of the template's "cell grammar", but the Change rule mixes checkable rules (length, no Markdown link, image or HTML) with rules no parser decides: "in the author's own words", "permanent identifiers only", "P11-clean", "a file is named by its path in backticks". A Change holding an email address or a session-relative label gets exit 1 from one test author and exit 0 from another. The optional "#<heading anchor>" grammar is undefined.
Evidence: HELD-TEMPLATE.md:62 Change rule; row "cell grammar of the template"; HN8 tests only length, characters, links and HTML.
Resolution condition: HELD-TEMPLATE.md or the Held files bullet lists exactly which Key, Location and Change rules audit:reviews checks and marks the rest as author and reviewer duties; the anchor grammar is defined or dropped; TC-0000-03 pairs each checked rule with a control.

[R3-COR-03] Pass 0 | rfcs/0000-rfc-process.md:171 (ci:doc-review clause), Held files bullet :547-550; HELD-TEMPLATE.md Pull request line; TC-0000-03 HN14 | Authority: REQ-GOV-020, REQ-GOV-029, D40ff-008, P10
Finding: [ears] [late-catch] The Held added: entry has no defined unit, grammar failure or workable bound. HN14 expects exit 1 for "an entry that is not RFC-<NNNN>: followed by keys", but no clause in the row or the bullet fails a malformed entry; with every added row named, the row gives exit 0. HN14 treats an entry as a line, and the template requires one line per RFC, so the 200-character bound fits only three RFC-0000 keys or two RFC-0040 keys against the 12-row cap. The outcome for a well-formed entry naming a key the pull request does not add is also unstated.
Evidence: report stem 0000-rfc-process-review-v1.14-2027-01-02-00-30 is 46 characters, so a key is 56; "Held added: RFC-0000: " is 22; 22 + 4 x 56 + 3 x 2 = 252 > 200. RFC-0040's stem is 55 characters: 22 + 3 x 65 + 2 x 2 = 221 > 200. Round 2 proposed at least six RFC-0000 held rows.
Resolution condition: The row or the Held files bullet defines an entry (one key, or one line sized to hold 12 maximum-length keys), states that a line not matching "Held added: RFC-<NNNN>: <key>[; <key>]" exits 1 and the outcome for a key the pull request does not add; TC-0000-03 adds a 12-key line with 55-character stems (exit 0) and a control for each failure.

[R3-REC-01] Pass 0 | rfcs/0000-rfc-process.md:171 (extension list), :419-427 (Tool boundaries); TC-0000-03 | Authority: P19, REQ-GOV-032, REQ-GOV-029
Finding: REQ-GOV-035 widens REQ-GOV-032's commands: audit:reviews gains held files under docs/engineering/rfcs/ and applied files, and Tool boundaries makes check:review -- <file> the targeted retest of a held or applied file. The row's extension list omits REQ-GOV-032, whose text validates only reports and the REQ-GOV-030 layout, and no TC-0000-03 case runs check:review on a held or applied file.
Evidence: "Extending REQ-GOV-017, REQ-GOV-018, REQ-GOV-022, REQ-GOV-024, REQ-GOV-025, REQ-GOV-030 and REQ-GOV-033"; :425-427 "npm run check:review -- <file> is the targeted retest of a held or applied file".
Resolution condition: REQ-GOV-035 and the v1.14 Versions entry name REQ-GOV-032 among the extended rows, and TC-0000-03 adds check:review on a valid held file and applied file (exit 0) and on a failing held file (exit 1). This edits a requirement row, so it is applied in this pull request or sent to an issue, not held.
```

### Pass 1

```text
[R3-COR-04] Pass 1 | docs/engineering/reviews/HELD-TEMPLATE.md:67-69, :77-78; rfcs/0000-rfc-process.md:350-351 (Held findings) | Authority: REQ-GOV-035, REQ-GOV-025, session commander ruling 2027-01-02, P17, P19
Finding: [late-catch] Three sentences still state the apply-all duty without the verdict-block limit, the defect class of R2-COR-05. HELD-TEMPLATE.md tells the calling session at 12 rows to "apply the queue by amending the RFC"; done as an EXEMPT: mechanical edit, that fails REQ-GOV-035 (HN13). It gives a held RISK "the next amendment of the RFC as its trigger", which a mechanical edit fires without applying the row. The RFC's Held findings prose says rows added after <mergeBase> "wait for the next amendment".
Evidence: HELD-TEMPLATE.md:67-69, :77-78; rfcs/0000-rfc-process.md:350-351; the same three phrasings were present at 29b0302b.
Resolution condition: Each of the three sentences says "the next amendment that needs a verdict block" or "amending the RFC with a verdict block". The HELD-TEMPLATE.md edits are outside RFC-0000's own files and land in this pull request.
```

### Pass 2

```text
[R3-COR-05] Pass 2 | rfcs/0000-rfc-process.md:171 (REQ-GOV-035); HELD-TEMPLATE.md:59, :62, :64-66; tools/repo-check/src/doc-refs.ts:978-991 | Authority: REQ-GOV-035, RFC-0040 audit:refs, P19, P25, R2-OBJ-01 Resolution condition
Finding: [late-catch] A committed held file still fails a repo-wide check after a later change on main. Held files live under docs/engineering/rfcs/, which isImmutableArchive does not exempt, so npm run audit:refs (inside npm run check) raises a superseded-decision or superseded-req error on a held row whose decision key or Change cites an ID later superseded on main. REQ-GOV-035 forbids every pull request but a verdict-block amendment to change a <mergeBase> row, and "exactly this layout" leaves no room for a check-refs-allow: waiver, so main stays red until the RFC is amended with a full review. HELD-TEMPLATE.md:64-66 promises committed rows stay valid, and HP8 asserts only audit:reviews. Applied files under docs/engineering/reviews/ are exempt and unaffected.
Evidence: doc-refs.ts:986 exempts only paths under docs/engineering/reviews/ and the *-history.md patterns at :979-980; REQ-GOV-035 "no other pull request shall change or remove a <mergeBase> row"; HELD-TEMPLATE.md:62 "permanent identifiers only". Established by reading the code, not by running it.
Resolution condition: REQ-GOV-035 (extending RFC-0040's audit:refs under P19) or the Held findings prose exempts held files from superseded-ID checks, checks only IDs a pull request adds, or names a permitted repair; TC-0000-03 HP8 adds audit:refs exit 0 on a held file whose decision key and a Change-cited REQ-* are superseded on main.

[R3-RISK-01] Pass 2 | rfcs/0000-rfc-process.md:345-355 (Held findings: rename, rows added after <mergeBase>); HELD-TEMPLATE.md:23, :95-96 | Authority: REQ-GOV-035, D2f16-036, P19
Finding: A rename pull request and a row-adding pull request can race. If a held file is first created on main while a rename pull request is open, the rename passes at its own <mergeBase> (no rows there) and merges, leaving a held file at the old slug whose header link points at the deleted RFC path. Renaming the held file is a change the row forbids to all but a verdict-block amendment, so check:refs fails on main until the RFC is amended. Held queue integrity names two pull requests moving the same rows, not this race.
Evidence: :349-351 "rows added on main after its <mergeBase> wait for the next amendment"; :171 "no other pull request shall change or remove a <mergeBase> row or delete the held file"; HELD-TEMPLATE.md:23 header link.
Resolution condition: The RFC permits a pull request that only renames a held file to its RFC's current slug, or Held queue integrity records the race with owner and trigger.
Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Held queue integrity: a held file added on main while a rename PR is open keeps the old slug and fails check:refs until the next verdict-block amendment

[R3-RISK-02] Pass 2 | rfcs/0000-rfc-process.md Report immutability, Template evolution; HELD-TEMPLATE.md:6-11, :97-98 | Authority: REQ-GOV-035, REQ-GOV-030, D2432-008, P24, R2-OBJ-01
Finding: audit:reviews checks committed applied files against the working-tree HELD-TEMPLATE.md, and applied files stay as committed. Report immutability lets a pull request tighten Report validation only with a rule every committed report passes, and Template evolution covers RRR-TEMPLATE skeleton headings only. Applied files get neither rule, so a later change to the Applied file fence (this delta changed its header line) fails every committed applied file with no permitted repair, and ci:doc-review, reading the <mergeBase> template, cannot accept rows in the new layout in the same pull request. No applied file is committed yet, so the risk is prospective.
Evidence: HELD-TEMPLATE.md:6-7 "against the working-tree copy of this file"; :97-98 "The applied file stays as committed, as a review report does"; Report immutability tightening rule names reports only.
Resolution condition: Report immutability or Template evolution extends its rule to held and applied files (a layout change ships alone and keeps every committed applied file passing, or migrates them), with owner and trigger.
Proposed held row: rfcs/0000-rfc-process.md#report-immutability | Extend the tightening rule to held and applied files: a HELD-TEMPLATE.md layout change ships alone with a layout every committed applied file passes
```

### Pass 3

```text
[R3-COR-06] Pass 3 | rfcs/0000-rfc-process.md:547-551 (Held files bullet), :171 ("name the file and the key"); TC-0000-03 HN4, HN5, HN8 | Authority: RFC-0005 REQ-HRN-071, P10, P11, REQ-GOV-029
Finding: [ambiguity] The rule that echoes a key only when it matches the key grammar covers Held added: entries alone. No echo rule covers held-file or applied-file cells, and the delta's tests require naming hostile cells: HN4 "naming the ... malformed key", HN5 "naming the location" (a backslash path), HN8 "naming the key" when a cell, possibly the Key, holds U+202E or a C0 control. P11 redaction removes home paths and emails only. One test author prints the raw cell, another a row number; the first writes attacker text into CI logs and agent context.
Evidence: :548-551 "a key is echoed in output only when it matches the key grammar ..., and other entries are cited by index and RFC number" inside the Held added: sentence; HN4, HN5, HN8 expected outputs.
Resolution condition: The Held files bullet states that a held or applied file defect cites the file and the 1-based row number, a Key or Location is echoed only when it matches its grammar and passes the length and character bounds, and a Change is never echoed; REQ-GOV-035's diagnostic clause permits the row citation; HN4, HN5 and HN8 match, and HN8 adds a Key holding U+202E and U+001B whose output holds neither.

[R3-RISK-03] Pass 3 | rfcs/0000-rfc-process.md:171 (failure clauses), :771-781 (Held queue integrity) | Authority: P7, P8, REQ-GOV-030, D40ff-008
Finding: With key resolution gone from the repo-wide check, no clause covers an applied file added other than by the move. A pull request with no amendment, a verdict-block amendment adding a second applied file, or an amendment with no pending rows can add an applied file of invented rows; each passes audit:reviews (layout, name, code, cell grammar, Location form) and ci:doc-review (whose clause is only "adds no applied file holding exactly those rows"). The result is an immutable record of findings never held. Held queue integrity does not list it.
Evidence: current row failure clauses; HELD-TEMPLATE.md applied header "record of findings applied by the change that moved them".
Resolution condition: REQ-GOV-035 states that a pull request adds an applied file only as the move of <mergeBase> rows, with an exit 1 clause and controls, or Held queue integrity names the gap with owner and trigger.
Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Held queue integrity: add that no check stops a pull request from adding an applied file other than by moving the merge-base rows

[R3-RISK-04] Pass 3 | rfcs/0000-rfc-process.md Security and privacy table (held row control); HELD-TEMPLATE.md:6-11 | Authority: P10, RFC-0004 T14
Finding: After the R2-COR-07 fix, audit:reviews judges held and applied files against the working-tree HELD-TEMPLATE.md, which in a pull request's CI is that pull request's own copy, and a template change needs no Compliance review. A pull request can widen the layout fence (say, a fifth column) and add a row whose extra cell escapes the Key, Location and Change bounds. The RFC does not say that ci:doc-review, which reads <mergeBase>, validates layout, yet the security row's control says "the template comes from <mergeBase>" as if for both commands.
Evidence: Security and privacy row "the template comes from <mergeBase>"; HELD-TEMPLATE.md:6-7; Held queue integrity "a change to HELD-TEMPLATE.md needs no ## Compliance review".
Resolution condition: REQ-GOV-035 states that ci:doc-review validates the layout of every held or applied file the pull request adds or changes against the <mergeBase> template (with a widened-template control), or the security row says which command reads which copy and Held queue integrity records the self-judged template change with owner and trigger.
Proposed held row: rfcs/0000-rfc-process.md#security-and-privacy | Held row control: ci:doc-review reads HELD-TEMPLATE.md at the merge base, audit:reviews the working tree; record that a template change is judged by its own copy

[R3-REC-02] Pass 3 | rfcs/0000-rfc-process.md:543-547 (Held files character set) | Authority: P10, P14
Finding: A held row's Change is read and acted on by the agent that applies the queue. The explicit set still admits General Category Cf code points invisible on GitHub but read by a model: tag characters U+E0000 to U+E007F, U+00AD and U+180E. A reviewer of the adding pull request cannot see them.
Evidence: the listed set (C0, C1, U+2028, U+2029, the listed bidi and zero-width points) omits them.
Resolution condition: The bullet rejects every Cc, Cf, Zl or Zp code point (which also closes R2-COR-08), or lists the tag characters, U+00AD and U+180E; HN8 adds U+E0041.
Proposed held row: rfcs/0000-rfc-process.md#hostile-input-bounds | Held files: also reject tag characters U+E0000 to U+E007F, U+00AD and U+180E in a cell, or every Cf code point
```

### Pass 4

```text
[R3-RISK-05] Pass 4 | rfcs/0000-rfc-process.md:663-673 (Cutover and rollback of REQ-GOV-035, Restoring enforcement) | Authority: D40ff-008, D2432-008, P8
Finding: The delta makes the verdict-block and exemption parsers skip Held added: lines (review-schema.ts and tools/ci/src/pr-body.ts), but the rollback removes only the held check's call from review-reports.ts or pr-review-check.ts, so a false positive from the parser change has no rollback. Keys resolve only when a row is added, so rows merged while the held check is rolled back are never resolved after it returns.
Evidence: :666-670 "removes that check's call from review-reports.ts or pr-review-check.ts"; :551-553 parser skip; test plan HP8 "committed rows are not re-resolved".
Resolution condition: The rollback names the Held added: parser skip with its retest file, and Restoring enforcement says the restoring pull request resolves the keys of rows added during the gap or lists them in the rollback issue.
Proposed held row: rfcs/0000-rfc-process.md#rollout-and-rollback | REQ-GOV-035 rollback: also revert the Held added: parser skip in pr-body.ts and review-schema.ts; the restoring PR resolves keys of rows added in the gap

[R3-REC-03] Pass 4 | docs/engineering/rfcs/0000-rfc-process-test-plan.md TC-0000-03 environment paragraph; HP3, HP7 | Authority: RFC-0000 Proof tags, D65ce-039, P8
Finding: The environment evidence no longer proves what it names. The #525 seeding pull request is not an HP3 instance: HP3 changes no RFC file and keeps N/A, while the seeding pull request amends RFC-0000 and RFC-0040 with a verdict block and finds no HELD-TEMPLATE.md at <mergeBase>, so it exercises HP9 and HP10. An exit-0 run cannot show that the held check ran, and HP7's "The held check runs" names no observable.
Evidence: HP3, HP9, HP10 inputs; paragraph "HP3 runs npm run ci:doc-review in the pr.yml run of a real pull request ... the one that seeds the held files of #525".
Resolution condition: The paragraph names the case the seeding pull request exercises and an observable that the held check executed (a recorded failing run of the same job, or a stated output line); HP7 gets an observable expectation.
Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 | Environment paragraph: name the seeding PR as the HP9 and HP10 case and cite a recorded failing run of the same job as proof the held check ran

[R3-REC-04] Pass 4 | agents/prompts/rfc-reviewer.md consolidation step; agents/skills/rfc-reviewer/SKILL.md; RRR-TEMPLATE.md | Authority: D40ff-008, P8, REQ-GOV-035 Held queue integrity, R2-REC-05
Finding: Two answers rest on a duty no carrier states. The REF-0000-01 reversal trigger counts round reports that "record a moved row whose change the reviewer found missing", and Held queue integrity relies on "the reviewer of the amending pull request checks each moved row against the diff", but the rfc-reviewer prompt and skill never tell that reviewer to check moved rows or where to record a miss, so the trigger's count is zero by construction.
Evidence: docs/engineering/rfcs/0000-rfc-process-reference.md:95-98; rfcs/0000-rfc-process.md:777-779; no "moved row" duty in the rfc-reviewer prompt, skill or RRR-TEMPLATE.md.
Resolution condition: The rfc-reviewer prompt and skill direct the reviewer of a pull request that moves held rows to check each against the diff and record a missing change as a finding, and npm run agents:sync regenerates the copies; or the trigger and the residual risk name another recorded source. The fix edits agents/ files, so it is applied or sent to an issue, not held.
```

### Observations (counted in no verdict field)

None new.

## REV-0000-04: Disposition Ledger

Audit of the author's Round 2 ledger (RFC-0000 table) against disk at the
pinned SHA. The ledger covers every open ID with an allowed disposition and
is `P11`-clean, but nine entries do not hold on disk, so the ledger is
`incomplete`: six `Fixed` blockers (`R2-OBJ-01`, `R2-COR-02`, `R2-COR-04`,
`R2-COR-06`, `R2-COR-07`, `R2-COR-08`), the `Fixed` `R1-RISK-09` and
`R1-RISK-10`, and the `Residual risk recorded` `R2-RISK-01`, which lacks a
revisit trigger. Each keeps its origin ID. Round 1 and Round 2 entries
verified earlier stay closed and are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R2-OBJ-01` | `OBJ` | `Fixed`, not verified (open) | Met: keys resolve only when a pull request adds a row (REQ-GOV-035, HELD-TEMPLATE.md:59); Location has no existence rule; HELD-TEMPLATE.md:64-66 keeps committed rows valid after a superseded decision or removed supplement; HP8. Unmet: the audit:reviews "name" check and "a `Location` outside its RFC's files" do not say whether they compare the slug or only the RFC number; rows move unchanged, so HP11 (old-slug Locations in a `0099-renamed` applied file, exit 0) assumes number-only matching, and a slug-matching reading fails every committed applied file after a later rename or deletion on `main`. Closes when REQ-GOV-035 and HELD-TEMPLATE.md state that names and Locations match by RFC number and path grammar only, HP11 says its rows keep old-slug Locations, and HP8 adds a later rename and a later deletion on `main` (exit 0). `R3-COR-05` covers the same failure in `audit:refs` |
| `R2-COR-01` | `COR` | `Fixed`, verified | Failure clause uses the duty's trigger; "bots' pull requests included" qualifies only the add, change and remove clauses; HN13 `EXEMPT: mechanical` variant (exit 1); HP7 exempt bot pull request (exit 0) |
| `R2-COR-02` | `COR` | `Fixed`, not verified (open) | Met: duty qualified "when the held file holds rows at `<mergeBase>`"; HELD-TEMPLATE.md:37 at least one row; HN3; HP10. Unmet: the failure clause "if a pull request that `REQ-GOV-025` requires ... leaves a `<mergeBase>` row ... or adds no applied file holding exactly those rows" carries no qualifier, so with no held file it still fires on HP10 read literally. Closes when the failure clause's verdict-block disjuncts start "when the held file holds rows at `<mergeBase>`" |
| `R2-COR-03` | `COR` | `Fixed`, verified | Row and HELD-TEMPLATE.md:59 agree: decision key with code `REC`, `Decision` cell names the RFC; HN1 decision key with `RISK`; HN16 decision row not naming the RFC |
| `R2-COR-04` | `COR` | `Fixed`, not verified (open) | Met: REQ-GOV-025 and REQ-GOV-033 named as extended; Held files bullet :551-553 skips the lines and fails one inside a block; HP3; HN17. Unmet: the One block bullet of Pull request gate (:562-570) still says short runs after a boundary print as an ignored block, with no exception or link; the section grammar sentence (:314-315) admits `Held added:` lines only after the block, while HELD-TEMPLATE.md and HP3 place them after an exemption line or `N/A`. Closes when the One block bullet excepts `Held added:` lines (or links the rule) and the grammar sentence names the exemption line and `N/A` |
| `R2-COR-05` | `COR` | `Fixed`, verified | Versions entry (with `018`, `025`, `033`), Writing and review step 3, REF-0000-01, `rfcs/AGENTS.md`, `agents/rules/rfcs.md` RFC-9 and generated copies, `P12` carry the limit. Three further restatements outside its Resolution condition are `R3-COR-04` |
| `R2-COR-06` | `COR` | `Fixed`, not verified (open) | Met: pairing by number; applied file takes the slug at `<head>` (or `<mergeBase>` for a deletion) and names the RFC without a link; held file keeps the `<head>` slug; HP11. Unmet: no deletion case; no control for a held file left at the old slug after a rename (the delta also dropped HN6's orphan-name control, so no test binds a held file's name to its RFC); a deleting pull request that names rows on `Held added:` keeps a held file under a slug that no longer exists. Closes when TC-0000-03 adds a deletion case (all three commands exit 0) and the old-slug control (exit 1, naming the failing check), and the text settles rows named on a deleting pull request |
| `R2-COR-07` | `COR` | `Fixed`, not verified (open) | Met: `<head>` fallback and fail-closed; exit 2 for absent, symbolic link and over bound with action and retest; exit table names HELD-TEMPLATE.md; HELD-TEMPLATE.md:6-11 names sources and the two fences; HP9, HN15, HN18. Unmet: no exit 2 for a layout fence missing, repeated or unclosed (REQ-GOV-032 has one for RRR-TEMPLATE.md); "unreadable" maps to exit 3 here but to exit 2 for RRR-TEMPLATE.md; no over-bound control for either command and no symbolic-link or mode control for the `ci:doc-review` blob (merged from Pass 4). Closes when the row states the fence rule with exit 2, "unreadable" is mapped consistently, and TC-0000-03 adds the fence, over-bound and blob controls |
| `R2-COR-08` | `COR` | `Fixed`, not verified (open) | Met: explicit set; `;` and path characters valid; HN8 adds U+2028, U+0007, U+0085; HP1 holds `;`. Unmet: U+007F is in neither the C0 (U+0000 to U+001F) nor the C1 range, and U+2061 to U+2064 are dropped from the `REQ-HRN-108` range the condition named. Closes when the bullet names U+007F and U+2061 to U+2064 (or adopts the category rule of `R3-REC-02`) and HN8 adds U+007F |
| `R2-RISK-01` | `RISK` | `Residual risk recorded`, not verified (open) | Owner and answer stated; the figure "about 9,100" is near the row's 9,154. Unmet: no revisit trigger ("the trigger has fired" names no future point), and no tracking issue: #499, which owned the move, is closed while the overflow grew from 7,515 to 9,154; the generated overflow row records the excess but owns no work (`P16`). Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks \| Reviewer profile room: cite an open issue owning the supplement move and a revisit trigger, and point to the overflow row instead of a fixed figure |
| `R2-REC-01` | `REC` | `Fixed`, verified | Environment paragraph cites HP3 alone; what HP3 proves is `R3-REC-03` |
| `R2-REC-02` | `REC` | `Fixed`, verified | `agents/skills/rfc-reviewer/SKILL.md:234` says `OBS`; generated copies match |
| `R2-REC-03` | `REC` | `Fixed`, verified | The rfc-reviewer prompt and skill and rfc-writer step 7 exclude fixes that add or change a requirement row and link HELD-TEMPLATE.md, which sends them to an issue; accepted as single source (`P17`) |
| `R2-REC-04` | `REC` | `Fixed`, verified | Intro names the REQ-GOV-035 reads; `docs/decisions.md` takes the working-tree and Git bounds, exit 1 |
| `R2-REC-05` | `REC` | `Fixed`, verified | Trigger counts round reports recording a moved row whose change was missing; that no carrier produces the record is `R3-REC-04` |
| `R1-RISK-04` | `RISK` | `Residual risk recorded`, verified | Held queue integrity names who added a row and whether a Change matches its key's finding; owner session commander; trigger first case found |
| `R1-RISK-07` | `RISK` | `Fixed`, verified | Held files bullet :553-554 states the `--files` skip notice, in the section the REQ-GOV-035 failure clause cites as its bound |
| `R1-RISK-09` | `RISK` | `Fixed`, not verified (open) | Rename case HP11 only; no deletion case. Closes with `R2-COR-06`. Round `origin + 2`: under `D2f16-036` it is held or closed by that fix, not halted. Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 \| Add an RFC deletion case (all three commands exit 0) and a held file left at the old slug after a rename (exit 1) |
| `R1-RISK-10` | `RISK` | `Fixed`, not verified (open) | Met: backslash Location (HN5), malformed and misplaced entries (HN14, HN17), supplement-only change (HP6). Unmet: the ledger's "a held file listed under `## Supplements` breaks no rule" is contradicted by HELD-TEMPLATE.md:17 ("no `## Supplements` entry in its RFC"), and no control exists; the stray-entry answer does not engage a verdict-block amendment naming a `<mergeBase>` key on `Held added:` to keep it pending, which the duty's wording invites. Round `origin + 2`: held under `D2f16-036`. Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 \| Add controls: held file listed under Supplements (exit 1); amendment naming a merge-base key on Held added: to keep it (exit 1) |
| `R1-RISK-11` | `RISK` | `Residual risk recorded`, verified | Held queue integrity: no check proves a Change adds no requirement row; reviewer of the amending pull request checks moved rows; owner and trigger stated; carriers state the exclusion |
| `R1-REC-07` | `REC` | `Fixed`, verified | Tool boundaries :425-427 names `npm run check:review -- <file>` as the targeted retest |
| `R1-REC-08` | `REC` | `Answered`, accepted | Engages directly: no anchor or existence check, path form checked (HN5), applier judges the target. Its premise misreads `R2-OBJ-01`, whose condition allowed add-time existence checks in `ci:doc-review`, so a misspelled Location passes every check; accepted as a technical choice |

## REV-0000-05: Verification evidence

- Pinned SHA
  `844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00`
  (`git log` in the review worktree, clean tree); Round 2 SHA
  `29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03`;
  delta commits `c44cb139` and `844fc60e` on the Round 2 report commit
  `135c4c1c`, with no rewrite.
- `git diff --stat 29b0302b..844fc60e` (37 files) and the word diff of the
  delta over `rfcs/0000-rfc-process.md`, `HELD-TEMPLATE.md`, the RFC-0000
  reference and test-plan supplements, the `rfc-reviewer` and `rfc-writer`
  prompts, the `rfc-reviewer` skill, `agents/rules/rfcs.md`,
  `rfcs/AGENTS.md`, `docs/design-principles.md` and
  `.github/PULL_REQUEST_TEMPLATE.md`.
- `git show origin/main:` on the `rfc-reviewer` skill (base copy per
  `REQ-HRN-181`) and `git diff origin/main` on the prompt and skill;
  `git grep` at the pinned SHA for the `D2f16-035` and `D2f16-036` rows.
- Orchestrator reads: `HELD-TEMPLATE.md` and `RRR-TEMPLATE.md` in full,
  RFC-0000 lines 556 to 571, `grep` of the Held files bullet wording, and
  `tools/repo-check/src/doc-refs.ts` lines 976 to 995 (interface claims
  only).
- Pass workers used `npm run --silent rfc -- 0` (`--toc`, `--req`
  `REQ-GOV-017`, `018`, `025`, `030`, `--section` "Writing and review", "RFC
  review contract", "Layout and ownership", "Report validation", "Report
  immutability", "Thresholds and residual risks", "Alternatives",
  "Companion supplements and version history"), `npm run --silent rfc -- 7
  --req REQ-HRN-108`, `git grep` over the carriers and generated copies on
  six harnesses, `git ls-tree` for held and applied files (none committed),
  reads of `docs/engineering/context-profiles.md` (`rfc-reviewer` 369154
  against 360000) and `tools/repo-check/src/doc-refs.ts` (interface claims
  only), and `gh issue view 499` (closed).
- `REQ-GOV-034`: all 39 distinct `D*` IDs cited in RFC-0000, its reference
  and test-plan supplements and `HELD-TEMPLATE.md` are rows of
  `git show 844fc60e:docs/decisions.md`.
- Written: this report only; the orchestrator and its pass workers changed
  no other repository file (one scratch brief under the gitignored
  `.scratch/`). Validation: `npm run check:review` on this path, result
  reported to the calling session.
