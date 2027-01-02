# RFC-0000 Review: RFC-lite process (v1.14)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md at 29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03 (Round 1 delta 5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab..29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03, #525)
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 8
RISKS: 13 (7 resolved, 6 unresolved)
RECOMMENDATIONS: 16 (9 resolved, 7 unresolved)
UNRESOLVED-FEEDBACK: 13
DISPOSITION-LEDGER: incomplete
BLOCKING: R2-OBJ-01 audit:reviews re-resolves keys and locations of immutable applied files and of held files against facts that change on main; R2-COR-01 failure clause fires on "amends the RFC" while the duty fires only on verdict-block pull requests; R2-COR-02 no-held-file amendments fail the applied-file clause read literally; R2-COR-03 decision-key resolution and code differ between REQ-GOV-035 and HELD-TEMPLATE.md; R2-COR-04 Held added lines contradict the unchanged One block rule that HP3 relies on; R2-COR-05 Versions entry, Writing and review step 3, REF-0000-01 and duty carriers state the apply-all duty without the verdict-block limit and omit REQ-GOV-018; R2-COR-06 rename path writes an applied file whose header link is already broken; R2-COR-07 HELD-TEMPLATE.md has no source when mergeBase lacks it and no exit 2 clause in the row; R2-COR-08 REQ-HRN-108 citation rejects semicolons and paths that valid cells hold
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/reviews/HELD-TEMPLATE.md, docs/engineering/reviews/RRR-TEMPLATE.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/rfcs/0000-rfc-process-reference.md, docs/engineering/context-profiles.md, docs/plans/525-held-findings.md, agents/prompts/rfc-reviewer.md, agents/prompts/rfc-writer.md, agents/skills/rfc-reviewer/SKILL.md, agents/skills/pr-ship/SKILL.md, agents/rules/rfcs.md, rfcs/AGENTS.md, .github/PULL_REQUEST_TEMPLATE.md, REVIEW.md, docs/design-principles.md at 29b0302b; rfcs/0007-agent-attestation.md REQ-HRN-108; rfcs/0005-agent-harness.md REQ-HRN-185; tools/ci/src/pr-body.ts, tools/repo-check/src/doc-refs.ts (interface claims only); docs/decisions.md D2f16-023, D2f16-032, D2f16-035, D2f16-036, D2f16-048, D40ff-008, D8efc-002, D1062-001, D65ce-039, D1062-006 at 29b0302b (REQ-GOV-034 check passed); Round 1 report 0000-rfc-process-review-v1.14-2027-01-02-00-05 and the author's Round 1 Disposition Ledger; delta commits d2b05b0f, e15b3d0c, cebfafc8, d195a6fc, 29b0302b (no squash or force-push)
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-00-30.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-00-30.md
```

Round 2 of the synchronized review of the #525 pull request. The delta
answers most Round 1 findings well: both Round 1 objections and all ten
corrections are closed on disk, the bounds, security, cutover and
residual-risk text is in place, and the duty carriers were updated on all
harnesses. It still fails. The narrowing of the apply-all duty to pull
requests that need a verdict block (session commander ruling, 2027-01-02)
did not reach the failure clause, the Versions entry, Writing and review
step 3 or several carriers (`R2-COR-01`, `R2-COR-05`). The new words
"active" and "existing" make committed applied files fail the repo-wide
check once a decision is superseded or a supplement moves (`R2-OBJ-01`).
The test plan's `HP3` contradicts the unchanged One block rule
(`R2-COR-04`), and the pull request that introduces `HELD-TEMPLATE.md` has
no template source under `--range` (`R2-COR-07`).

Round limits (`D2f16-036`): Round 3 is the last round that may carry
non-blocking findings. Every `RISK` and `REC` still open after Round 3 is
applied, held or sent to an issue. `R1-RISK-04`, `07`, `09`, `10`, `11` and
`R1-REC-07`, `08` reach Round `origin + 2` at Round 3, so the deadlock halt
of `REQ-GOV-023` applies to any of them still open then. `openTotal` fell
from 35 at Round 1 to 22 at Round 2.

## REV-0000-02: Subagent dispatch and consolidation

- Pinned SHA:
  `29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03`, the
  worktree HEAD with a clean tree; Round 1 pinned
  `5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab`. The
  five delta commits sit on top of the Round 1 commit, so no history was
  rewritten.
- Base copies: the branch changes `agents/prompts/rfc-reviewer.md` and
  `agents/skills/rfc-reviewer/SKILL.md`, so this run followed the
  `origin/main` copies of the prompt, skill and profile (`REQ-HRN-181`); the
  profile is unchanged on the branch.
- Dispatch: Pass 0 ran first as an isolated read-only `general-purpose`
  worker (Claude Code runtime note). Its findings were localized, so Passes
  1 to 4 ran in parallel as four isolated read-only workers. Each verified
  its pass's Round 1 IDs against their Resolution conditions and reviewed
  the delta. 5 dispatched, 5 completed, 0 retries.
- Raw findings: Pass 0 4 COR, 3 REC; Pass 1 1 COR, 1 RISK, 1 REC; Pass 2 3
  COR, 1 REC; Pass 3 2 COR, 1 RISK, 2 REC; Pass 4 1 COR, 2 RISK, 1 REC (24
  raw new findings). 33 Round 1 IDs were verified on disk (the 3 Round 1
  `OBS` included).
- Duplicates merged: the failure-clause trigger (Pass 0 COR, Pass 2 COR,
  Pass 4 RISK) into `R2-COR-01`; the Versions entry and unqualified carriers
  (Pass 0 REC, Pass 1 COR) into `R2-COR-05`; the `HELD-TEMPLATE.md` source,
  exit `2` and parse contract (Pass 2 REC, Pass 3 COR, Pass 4 COR) into
  `R2-COR-07`; the decision-key resolution rule and the decision-key code
  (Pass 0 COR, Pass 3 REC) into `R2-COR-03`; the rename and delete path
  (Pass 2 COR, Pass 4 RISK) into `R2-COR-06`, with `R1-RISK-09` kept open for
  its test coverage; the who-adds gap (Pass 3 RISK) into the still-open
  `R1-RISK-04`. 24 raw findings consolidate to 15 new ones.
- Reclassified: Pass 2's finding on time-varying checks of immutable files
  is raised to `OBJ` (`R2-OBJ-01`): it is a design conflict between
  immutability and repo-wide re-resolution, with a fix or a ruling as the
  way out. Pass 0's contradiction between `HP3` and the One block rule is
  raised as `R2-COR-04`, taking over part (b) of `R1-RISK-07`; the delta's
  new `HP3` expectation made it a contradiction in the specification.
- Orchestrator spot-checks: the v1.14 Versions entry still reads "taken by
  the next change to the RFC" and extends only `017`, `022`, `024` and
  `030`; the One block bullet of Pull request gate still prints short runs
  after a boundary as an ignored block; `REQ-HRN-108` lists `;` in
  single-value trailers and `REQ-HRN-024` path and email violations beside
  the control-character classes; `HELD-TEMPLATE.md` is absent from
  `origin/main`; `docs/engineering/context-profiles.md` shows
  `rfc-reviewer` at 367515 against 360000.
- Prose nits routed to `doc-reviewer` (not findings): the blank line
  between the closing comment and `## AI assistance` was removed in
  `.github/PULL_REQUEST_TEMPLATE.md` (possible `MD022`); `RRR-TEMPLATE.md`
  "Four-code finding format" and the "four-code" wording in the
  `rfc-reviewer` prompt and skill now head five codes (frozen `REQ-GOV-031`
  says "four-code", so a clarifying clause fits better than a rename);
  `HELD-TEMPLATE.md` "six listed supplement kinds" reads better as "the six
  `REQ-GOV-017` kinds"; `agents/rules/rfcs.md` and `rfcs/AGENTS.md` still
  say "six kinds" with no pointer to `held`; `RRR-TEMPLATE.md` step 3
  "a committed report with `git restore`" could name applied files.
- Out of scope, not raised: verdict forms of verification-only and capped
  rounds (#531), supplement sections cited as design (#558), the CSV removal
  and retired-CSV link rule (#526), test code and implementation.

## REV-0000-03: Consolidated findings

Every still-open Round 1 finding is carried in `REV-0000-04` under its
origin ID, with its remaining gap. New Round 2 findings follow.

### Pass 0

```text
[R2-COR-01] Pass 0 | rfcs/0000-rfc-process.md:170 (REQ-GOV-035 failure clause); test plan TC-0000-03 HP6, HN13 | Authority: REQ-GOV-020, REQ-GOV-025, D40ff-008, session commander ruling 2027-01-02
Finding: [ears] [ambiguity] The duty and its failure clause use different triggers. The duty binds "a pull request that `REQ-GOV-025` requires to record a verdict block", as the ruling directs. The failure clause fires when "a pull request, a bot's included, ... amends the RFC while a `<mergeBase>` row stays", and the Held findings prose calls a rename or deletion an amendment too. Read literally, the clause fails HP6 (a mechanical edit under `EXEMPT: mechanical` that leaves rows, expected exit 0) and every bot pull request that touches an RFC. The mechanical path also has no negative control: an `EXEMPT: mechanical` pull request that edits the RFC and quietly removes or edits one `<mergeBase>` row; HN13 covers only pull requests that change no RFC file.
Evidence: REQ-GOV-035 "a pull request that `REQ-GOV-025` requires to record a verdict block for `rfcs/<NNNN>-<slug>.md` shall apply every row" against "or amends the RFC while a `<mergeBase>` row stays ... then `npm run ci:doc-review` shall exit `1`"; HP6 "Exit `0`"; HELD-TEMPLATE.md "Applying the queue" uses the qualified "amends `rfcs/<NNNN>-<slug>.md` with a verdict block".
Resolution condition: The failure clause uses the duty's trigger (a pull request that `REQ-GOV-025` requires to record a verdict block for the RFC, while a `<mergeBase>` row stays), "a bot's included" qualifies only the add, change and remove clauses, and TC-0000-03 adds an `EXEMPT: mechanical` variant of HN13 (exit 1) and a bot pull request that changes an RFC file while rows are pending (exit 0).

[R2-COR-02] Pass 0 | rfcs/0000-rfc-process.md:170 (apply-and-move duty and failure clause); HELD-TEMPLATE.md Applied file | Authority: REQ-GOV-020, REQ-GOV-029, D1062-006
Finding: [ears] "No applied file holding exactly those rows is added" is also true when the held file is absent at `<mergeBase>`, since zero rows are then pending, and the duty literally asks every verdict-block amendment to "move those rows ... to a new" applied file. Read literally, the clause fails nearly every RFC pull request, or demands an empty applied file. No positive control covers an amendment of an RFC with no held file.
Evidence: REQ-GOV-035 "shall apply every row the held file holds at `<mergeBase>` and move those rows unchanged to a new ... applied file" and "or no applied file holding exactly those rows is added"; HP4 and HP5 always start with a held file at `<mergeBase>`.
Resolution condition: The duty and its failure clause apply only when the held file holds at least one row at `<mergeBase>`; HELD-TEMPLATE.md forbids an applied file with no rows; TC-0000-03 adds a positive case (verdict-block amendment, no held file at `<mergeBase>`, no applied file: exit 0) and a negative control (an applied file with no rows: exit 1).

[R2-COR-03] Pass 0 | rfcs/0000-rfc-process.md:170 (key resolution); docs/engineering/reviews/HELD-TEMPLATE.md Row fields Key and Code; TC-0000-03 HN1, HN4 | Authority: REQ-GOV-020, REQ-GOV-029, REQ-GOV-024, P19
Finding: [ambiguity] The row and the template resolve a decision key differently. Under REQ-GOV-035 any `docs/decisions.md` row that names the RFC resolves, superseded or naming it only in its Source or rationale cell; under HELD-TEMPLATE.md only an active row whose Decision cell names the RFC does, and HN4 expects a superseded row to fail. The rule that a decision key takes `REC` is in the template alone, so the row's "other than its key's" fails nothing for a `<D*> RFC-<NNNN>` key, which carries no code; a decision key with code `RISK` would claim a `RISK` disposition without the owner and trigger REQ-GOV-024 requires. See R2-OBJ-01 for when "active" is checked.
Evidence: REQ-GOV-035 "or to a `docs/decisions.md` row that names that RFC"; HELD-TEMPLATE.md "an active `docs/decisions.md` row whose `Decision` cell names `RFC-<NNNN>`" and "a decision key takes `REC`"; HN1 tests report keys only.
Resolution condition: REQ-GOV-035 states the template's decision-key rule (active row, Decision cell) and that a decision key takes `REC`; HN4 adds a row naming the RFC only outside its Decision cell, and HN1 adds a decision key with code `RISK`, each exit 1.

[R2-COR-04] Pass 0 | rfcs/0000-rfc-process.md:305-308 (RFC review contract, section grammar), Pull request gate One block bullet; TC-0000-03 HP3 | Authority: REQ-GOV-020, REQ-GOV-025, REQ-GOV-033
Finding: [ears] REQ-GOV-035 puts `Held added:` lines under `## RFC review` after a blank line, but the section grammar still admits "either one mechanical-exemption line or one block", and the unchanged One block bullet says lines after a boundary that fall short of fourteen fields "form no block: the check prints them as an ignored block". HP3, new in the delta, expects "no ignored-block output", and `tools/ci/src/pr-body.ts` behaves as the bullet says. One test author follows the bullet, another HP3. REQ-GOV-035's list of extended rows names neither REQ-GOV-025 nor REQ-GOV-033, whose section content it changes. This takes over part (b) of R1-RISK-07.
Evidence: "The `## RFC review` section holds either one mechanical-exemption line or one block of the fourteen consecutive verdict fields"; One block "Lines after a boundary that fall short of the fourteen fields form no block: the check prints them as an ignored block"; HP3 "Exit `0`; no ignored-block output"; HELD-TEMPLATE.md Pull request line "after the verdict block, exemption line or `N/A`, separated from it by a blank line".
Resolution condition: The section grammar and the One block bullet admit `Held added:` lines after a blank line and exclude them from block and ignored-block parsing; REQ-GOV-035 names REQ-GOV-025 and REQ-GOV-033 among the rows it extends under P19; TC-0000-03 keeps HP3 and adds a control with a `Held added:` line inside the verdict block with no blank line (exit 1).

[R2-REC-01] Pass 0 | docs/engineering/rfcs/0000-rfc-process-test-plan.md TC-0000-03 closing paragraph | Authority: RFC-0000 Proof tags, D65ce-039, P8
Finding: The environment paragraph names HN10, a negative control, as running in the `pr.yml` run of the real pull request that seeds the held files. That pull request passes, so its run cannot show HN10's exit 1, and the paragraph does not say how a red run is produced, as TC-0000-02 P8 does.
Evidence: "HP3 and HN10 run `npm run ci:doc-review` in the `pr.yml` run of a real pull request that adds held rows, whose run is the `environment:` evidence; the first such pull request is the one that seeds the held files of `#525`".
Resolution condition: The paragraph names HP3 alone as the real pull request case, or names a recorded failing run (for example the same job before its `Held added:` line was added) as HN10's evidence.
Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 | Environment paragraph: cite HP3 alone for the seeding PR run, or name a recorded failing run of the same job as HN10's evidence

[R2-REC-02] Pass 0 | agents/skills/rfc-reviewer/SKILL.md (Four-code taxonomy and anti-bikeshed guardrails) | Authority: REQ-GOV-035 (OBS criterion), R1-RISK-12 Resolution condition
Finding: The consolidation carrier for the `OBS` criterion contradicts itself: one bullet files "untouched base-RFC ideas as `REC` or follow-up issues", and the new bullet codes "points on text outside the change as `OBS`". The two give different verdict arithmetic for the same finding, the gap R1-RISK-12 named.
Evidence: "Scope narrow-amendment reviews to changed behavior and ripple effects, filing untouched base-RFC ideas as `REC` or follow-up issues"; "Code points on text outside the change as `OBS`".
Resolution condition: The first bullet says `OBS` (or an issue) for untouched base-RFC text, matching the new bullet and the `rfc-reviewer` prompt's consolidation step, and `npm run agents:sync` regenerates the copies.
```

### Pass 1

```text
[R2-COR-05] Pass 1 | rfcs/0000-rfc-process.md:32-43 (v1.14 Versions entry), :230-231 (Writing and review step 3); docs/engineering/rfcs/0000-rfc-process-reference.md REF-0000-01 REQ-GOV-035 bullet; carriers rfcs/AGENTS.md, agents/rules/rfcs.md RFC-9 prose, docs/design-principles.md P12 | Authority: REQ-GOV-035, REQ-GOV-025, REQ-GOV-016, session commander ruling 2027-01-02, P16, P19
Finding: The delta limited the apply-all duty to pull requests that REQ-GOV-025 requires to carry a verdict block and forbade every other pull request from changing or removing a `<mergeBase>` row, but the RFC's own summary text and several carriers still state the unlimited duty. An agent following step 3, `rfcs/AGENTS.md` or the RFC-9 prose on an `EXEMPT: mechanical` edit applies and moves the rows, and REQ-GOV-035 then fails that pull request ("changes or removes a `<mergeBase>` row other than by that move"). The Versions entry also lists the extended rows without REQ-GOV-018, which the row now extends.
Evidence: Versions "every pending row taken by the next change to the RFC" and "extends `REQ-GOV-017`, `022`, `024` and `030`" against the row "Extending `REQ-GOV-017`, `REQ-GOV-018`, `REQ-GOV-022`, `REQ-GOV-024` and `REQ-GOV-030`"; step 3 "Apply and move every pending held row"; REF-0000-01 "every amendment of an RFC carries its whole queue"; rfcs/AGENTS.md "Before amending an RFC, ... apply and move every pending row"; agents/rules/rfcs.md "Amendments apply every pending held row"; P12 "the next amendment applies whole". The qualified form is already used by the RFC-9 invariant, rfc-writer step 7, REVIEW.md, HELD-TEMPLATE.md and the Held findings prose.
Resolution condition: The Versions entry, step 3 and REF-0000-01 say an amendment that needs a verdict block takes the queue and mechanical edits leave it pending; the Versions entry lists REQ-GOV-018 (and REQ-GOV-025 and REQ-GOV-033 if R2-COR-04 adds them); the listed carriers carry the same limit and `npm run agents:sync` regenerates the copies.

[R2-RISK-01] Pass 1 | rfcs/0000-rfc-process.md Thresholds and residual risks "Reviewer profile room"; docs/engineering/context-profiles.md | Authority: P22, D2f16-048, RFC-0005 REQ-HRN-294
Finding: The delta grew the `rfc-reviewer` overflow it records from 2,603 to 7,515 characters, and the rewritten answer dropped the tracked issue the earlier text named (#499) without naming another, so nothing owns the "move non-normative text into supplements" answer while each round adds text to an over-budget set.
Evidence: context-profiles.md "`rfc-reviewer` | 367515 (max RFC) | 360000 | -7515" (Round 1: -2603); the bullet "the answer is moving non-normative text of this RFC or `RFC-0008` into supplements until `npm run agents:sync` reports no `rfc-reviewer` overflow, and work continues meanwhile", with no issue number.
Resolution condition: The bullet states the current overflow figure and cites the tracking issue that owns the supplement move, or this pull request moves enough non-normative text that the overflow returns to or below the Round 1 figure.
Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Reviewer profile room: state the current rfc-reviewer overflow figure and cite the issue that owns the supplement move

[R2-REC-03] Pass 1 | agents/prompts/rfc-reviewer.md consolidation step; agents/skills/rfc-reviewer/SKILL.md; agents/prompts/rfc-writer.md step 7 | Authority: REQ-GOV-035 ("adds or changes no requirement row"), P16, D2f16-035
Finding: The carriers that decide what gets held copy only the "text-only edit of the RFC's own files" test and drop REQ-GOV-035's exclusion of fixes that add or change a requirement row. No check catches a requirement-row Change (see R1-RISK-11), so a reviewer following the prompt proposes rows the row forbids.
Evidence: rfc-reviewer prompt "give each `REC`, `RISK` or `OBS` whose fix is a text-only edit of the target RFC's own files a `Proposed held row:` line"; rfc-writer step 7 "Hold only `REC`, `RISK` and `OBS` findings whose fix is a text-only edit of the RFC's own files"; REQ-GOV-035 "that adds or changes no requirement row".
Resolution condition: The rfc-reviewer prompt, the rfc-reviewer skill and rfc-writer step 7 each state that a fix adding or changing a requirement row goes to an issue, not a held row, and the generated copies are regenerated.
```

### Pass 2

```text
[R2-OBJ-01] Pass 2 | rfcs/0000-rfc-process.md:170 (audit:reviews clause); docs/engineering/reviews/HELD-TEMPLATE.md Row fields Key and Location, Applying the queue; TC-0000-03 HN4, HN5 | Authority: REQ-GOV-035, REQ-GOV-030, REQ-GOV-032, P17, P25
Finding: An applied file may never be edited, yet `npm run audit:reviews` (inside `npm run check`) re-checks it on every run against facts that change on main: that a decision key's row is still active, that the Location file still exists, and that the key resolves. Once a keying decision is superseded, a supplement is merged or deleted, or an RFC is renamed, a committed applied file fails the repo-wide check and no repair is allowed. A held file fails the same way when its keying decision is superseded on main, and its only permitted repair is a full verdict-block amendment of the RFC. The delta's fixes for R1-COR-08 and R1-REC-08 added the time-varying words "active" and "existing".
Evidence: REQ-GOV-035 "which stays as committed" and "if a held or applied file ... holds ... a repeated or unresolved key ... or a `Location` outside its RFC's files, then `npm run audit:reviews` shall exit `1`"; HELD-TEMPLATE.md "an active `docs/decisions.md` row" and "One existing file of the RFC"; HN4 fails a `D*` row that is "superseded".
Resolution condition: REQ-GOV-035 limits the repo-wide checks of applied files to name, header, table layout, bounds, code and key grammar, and resolves keys and Location existence only in `ci:doc-review` for the pull request that adds or moves a row (or an equivalent rule that never fails an unchanged committed file); the RFC states what happens to a held row whose keying decision is superseded; TC-0000-03 adds a positive case in which an applied file's Location supplement was later deleted and its decision key later superseded, and `audit:reviews` exits 0. A committed D* ruling adopting a different reading also closes it.

[R2-COR-06] Pass 2 | rfcs/0000-rfc-process.md Held findings paragraph (rename and delete); HELD-TEMPLATE.md Applied file header; TC-0000-03 HP2 | Authority: REQ-GOV-035, P19 (check:refs broken offline links), RFC-0040 REQ-GOV-096
Finding: A pull request that renames an RFC names its applied file after the `<mergeBase>` slug, and the applied header links to `../../../../rfcs/<NNNN>-<slug>.md`, a path that no longer exists at `<head>`; `check:refs` checks offline links inside `docs/engineering/reviews/` too, so the new applied file fails in the pull request that creates it and may never be edited afterwards. Deletion breaks the same link. The text does not say which slug a held file that keeps `Held added:` rows takes after a rename (the old slug fails HN6 and RFC-0040 REQ-GOV-096), nor how the gate pairs an old-slug held file at `<mergeBase>` with the renamed RFC at `<head>`.
Evidence: "naming the applied file after the RFC's slug at `<mergeBase>`"; HELD-TEMPLATE.md "- Supplement to: [RFC-<NNNN>](../../../../rfcs/<NNNN>-<slug>.md)"; tools/repo-check/src/doc-refs.ts treats `docs/engineering/reviews/` as an archive but still checks its offline relative links; HP2 "`check:refs` exits `0` on both".
Resolution condition: The RFC states which slug names the applied file and its header link on a rename and what the link is on a deletion, so that `check:refs` passes; the slug a held file takes after a rename; and that the gate pairs held files by RFC number. TC-0000-03 adds rename and delete cases in which `audit:reviews`, `ci:doc-review` and `check:refs` exit 0, and a held file left at the old slug after a rename (exit 1).

[R2-COR-07] Pass 2 | rfcs/0000-rfc-process.md:170 ("read from `<mergeBase>` under `--range`"), Pull request gate Governing template, Hostile-input bounds Held files bullet, exit-code table; HELD-TEMPLATE.md intro | Authority: REQ-GOV-020, REQ-GOV-029, REQ-GOV-032, D40ff-008, RFC-0000 Rollout and rollback
Finding: [ambiguity] HELD-TEMPLATE.md is read "from `<mergeBase>` under `--range`" with no fallback, and it is absent from main, so the pull request that lands the template, the checks and the seeded held files (the cutover bullet and the TC-0000-03 environment case) finds no template: one reading fails it closed and it cannot merge, the other borrows the RRR-TEMPLATE `<head>` fallback, which is written for that file alone. The exit `2` for a broken template exists only in the bounds prose; REQ-GOV-035's row has only exit 1 clauses and no owner, action or retest for a missing, unreadable, linked or malformed template; the exit table names only RRR-TEMPLATE.md; the template holds three fences and the RFC does not say which the checkers parse; and HELD-TEMPLATE.md applies "under `--range`" to `audit:reviews`, which has no such mode. TC-0000-03 has no template case.
Evidence: REQ-GOV-035 "(read from `<mergeBase>` under `--range`)"; Governing template "It comes from `<head>` only when `<mergeBase>` holds none, which is the pull request that introduces it" (RRR-TEMPLATE.md); Held files bullet "a break exits `1`, or `2` on `HELD-TEMPLATE.md`"; HELD-TEMPLATE.md "under `--range` both read this file from `<mergeBase>`"; `git show origin/main:docs/engineering/reviews/HELD-TEMPLATE.md` fails.
Resolution condition: REQ-GOV-035 applies the `<head>` fallback to HELD-TEMPLATE.md when `<mergeBase>` holds none and fails closed when neither does, and adds an exit 2 clause (missing, unreadable, over its bound, a symbolic link, outside the repository, or a layout fence missing, repeated or unclosed) with owner, action and retest; the RFC names the fences the checkers parse; the exit table names HELD-TEMPLATE.md; HELD-TEMPLATE.md names the source `audit:reviews` reads; TC-0000-03 adds a template-absent-at-mergeBase case (exit 0) and a template-absent-everywhere or symbolic-link control (exit 2).
```

### Pass 3

```text
[R2-COR-08] Pass 3 | rfcs/0000-rfc-process.md Hostile-input bounds Held files bullet; REQ-GOV-035 via "a bound of Hostile-input bounds" | Authority: P10, RFC-0007 REQ-HRN-108, REQ-GOV-029
Finding: [ambiguity] "A cell holding a character that `RFC-0007` `REQ-HRN-108` disallows exits `1`" cites a rejection list that is not a character set: beside the control and directional or invisible classes it rejects `;` in single-value trailers, `REQ-HRN-024` privacy violations (paths, emails, `..`) and fields over 128 characters. Under the broad reading every valid Location cell (a path) and any Change holding `;` fails, contradicting HP1; under the narrow reading only the character classes fail. Two test authors diverge.
Evidence: REQ-HRN-108 "rejecting `\r`, `\n`, C0 controls (`\x00`–`\x1f`, `\x7f`), C1 controls (`U+0080`–`U+009F`), Unicode directional/invisible chars (...), `;` in single-value tr[ailers] ..."; HELD-TEMPLATE.md Location "One existing file of the RFC, `rfcs/<NNNN>-<slug>.md` ...".
Resolution condition: The bullet names the disallowed set explicitly (`\r`, `\n`, C0, `\x7f`, C1 and the listed directional and invisible code points), or cites REQ-HRN-108 only for "its control and directional or invisible character classes", and states that `;` is allowed; TC-0000-03 HN8 adds a C0 or C1 control and a `U+2028` case, and HP1 includes a Change holding `;`.

[R2-REC-04] Pass 3 | rfcs/0000-rfc-process.md Hostile-input bounds intro and Held files bullet | Authority: P10, RFC-0004 T14
Finding: The section intro still applies the bounds "to the reads that `REQ-GOV-032` and `REQ-GOV-033` add", so a reader scoping by the intro sees the held reads as out of scope; the Held files bullet gives `docs/decisions.md` only a size bound, without saying whether the symlink, containment and mode bounds apply to it or which exit code an oversize file takes.
Evidence: "apply these bounds to the reads that `REQ-GOV-032` and `REQ-GOV-033` add"; "and against `docs/decisions.md` at up to 4,194,304 bytes".
Resolution condition: The intro names the REQ-GOV-035 reads too, and the bullet states that `docs/decisions.md` takes the working-tree and Git bounds and the exit code of a break.
Proposed held row: rfcs/0000-rfc-process.md#hostile-input-bounds | Intro names the REQ-GOV-035 reads; docs/decisions.md takes the working-tree and Git bounds and exits 1 on a break
```

### Pass 4

```text
[R2-REC-05] Pass 4 | docs/engineering/rfcs/0000-rfc-process-reference.md REF-0000-01 REQ-GOV-035 bullet | Authority: D40ff-008, P8
Finding: The reversal trigger counts amendments that "moved held rows unapplied", but the held-queue integrity residual risk says no check proves a moved row's change was made, so the trigger has no data source and fires only by chance.
Evidence: "if more than 4 of the last 20 RFC amendments merged to `main` moved held rows unapplied or were split to keep their queue small"; Thresholds "No check proves that a moved row's change was made".
Resolution condition: The trigger names its data source (for example the amending pull request reviewer's per-row check recorded in that round's report) or drops the unmeasurable clause.
Proposed held row: docs/engineering/rfcs/0000-rfc-process-reference.md#ref-0000-01 | REQ-GOV-035 reversal trigger: name the reviewer's per-row check in the round report as the count source
```

### Observations (counted in no verdict field)

None new. The three Round 1 observations are verified in `REV-0000-04`.

## REV-0000-04: Disposition Ledger

Audit of the author's Round 1 ledger (RFC-0000 table) against disk at the
pinned SHA. The ledger covers every Round 1 ID with an allowed disposition
and is `P11`-clean, but seven `Fixed` entries do not hold on disk, so the
ledger is `incomplete`: `R1-RISK-04`, `R1-RISK-07`, `R1-RISK-09`,
`R1-RISK-10`, `R1-RISK-11`, `R1-REC-07` and `R1-REC-08`. Each keeps its
origin ID and stays open with the remaining gap stated below. `Answered`
entries were checked for direct technical engagement.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed`, verified | REQ-GOV-035 duty limited to pull requests REQ-GOV-025 requires to record a verdict block; Held findings "mechanical edits leave rows pending"; HP6 and HN11 pair. The failure-clause trigger left behind is `R2-COR-01` |
| `R1-OBJ-02` | `OBJ` | `Fixed`, verified | Hostile-input bounds Held files bullet (symlink, containment, mode, size, 4,194,304-byte decisions bound, 200-character cells, 64 `Held added:` entries); untrusted-inputs sentence; security row; HN8, HN9, HN14. Residual gaps are `R2-COR-08` and `R2-REC-04` |
| `R1-COR-01` | `COR` | `Fixed`, verified | `## Supplements` reads `v1.0` to `v1.10` |
| `R1-COR-02` | `COR` | `Fixed`, verified | HELD-TEMPLATE.md Applied file: own H1, four-level link, applied status line; HN7 held-header control; HP2. The rename case is `R2-COR-06` |
| `R1-COR-03` | `COR` | `Fixed`, verified | REQ-GOV-035 "which `rfcs/` admits beside reports"; Layout and ownership Closed layout bullet; RRR-TEMPLATE.md Filename and location; HN7 near-miss names |
| `R1-COR-04` | `COR` | `Fixed`, verified | REQ-GOV-035 names kind `held`, exempt from listing and H2-ID rules, and `Held` as an allowed disposition; Companion supplements sentence; REF-0000-03. The ledger-`Held`-without-row control is replaced by the `rfc-reviewer` prompt's pinned-SHA check and the held-queue integrity residual risk; accepted, since no failure clause exists for it |
| `R1-COR-05` | `COR` | `Fixed`, verified | RRR-TEMPLATE.md ID grammar and finding block include `OBS`; held `RISK` and `REC` counted, held `OBS` uncounted; extension stated once |
| `R1-COR-06` | `COR` | `Fixed`, verified | REQ-GOV-035 "no other pull request shall change or remove a `<mergeBase>` row or delete the held file" with its failure clause; HN13 |
| `R1-COR-07` | `COR` | `Fixed`, verified | Key resolves "to a finding of the row's own code on that RFC"; failure on a code "other than its key's"; HN1. The decision-key code is `R2-COR-03` |
| `R1-COR-08` | `COR` | `Fixed`, verified | HELD-TEMPLATE.md `<D*> RFC-<NNNN>` key, decision key takes `REC`; HN4 malformed and superseded keys. The row-versus-template mismatch is `R2-COR-03` |
| `R1-COR-09` | `COR` | `Fixed`, verified | REQ-GOV-035 `P11`-sanitized `Found:`, `Fix:`, `Retest:`; `Held added:` entries cited by index and RFC number; key echoed only when it matches the grammar; HN14 |
| `R1-COR-10` | `COR` | `Fixed`, verified | REQ-GOV-035 ends `[example] [environment]`; TC-0000-03 names the environment case. The HN10 part is `R2-REC-01` |
| `R1-RISK-01` | `RISK` | `Fixed`, verified | Reviewer profile room states the v1.14 overflow, trigger fired, owner and answer. The growth since and the dropped issue are `R2-RISK-01` |
| `R1-RISK-02` | `RISK` | `Fixed`, verified | Held findings records the `P19` reading of `D2f16-036` and the wait for rows added after `<mergeBase>`; HP5 |
| `R1-RISK-03` | `RISK` | `Residual risk recorded`, verified | "Held queue integrity": moved-not-applied rows, `Held` without a row, applied-file edits; owner session commander; trigger first case found; reviewer checks moved rows; applied files restored as reports are |
| `R1-RISK-04` | `RISK` | `Fixed`, not verified (open) | Met: same-RFC key resolution (REQ-GOV-035, HELD-TEMPLATE.md, HN4) and "Held rows are data". Unmet: the who-adds rule is prose only and is neither enforced nor listed in "Held queue integrity", so any author, a bot included, can add a row with a valid same-RFC key and an unrelated Change. Closes when that residual risk names it with owner and trigger, or a check enforces it. Proposed held row: rfcs/0000-rfc-process.md#thresholds-and-residual-risks \| Held queue integrity: add that no check proves who added a row or that its Change matches its key's finding |
| `R1-RISK-05` | `RISK` | `Fixed`, verified | Template read from `<mergeBase>`; checks cover bots ("a bot's included"); HP7, HN10; compliance-gate gap in "Held queue integrity" with owner and trigger. The missing `<head>` fallback is `R2-COR-07` |
| `R1-RISK-06` | `RISK` | `Fixed`, verified | Rollout and rollback "Cutover and rollback of `REQ-GOV-035`": binding point, seeding order, owner, `## Test changes`, issue, retest commands; old-base pull requests covered by the Held findings wait rule |
| `R1-RISK-07` | `RISK` | `Fixed`, not verified (open) | Part (a) met (bots, rows-only HP3, HP7). Part (b) is now `R2-COR-04`. Part (c) unmet: no RFC text says what the held check does under `--files`, where no `<mergeBase>` exists; the ledger's "the clause is `--range`" appears in no text. Closes when REQ-GOV-035 or Pull request gate states the `--files` behavior (fail closed or a skip notice). Proposed held row: rfcs/0000-rfc-process.md#pull-request-gate \| State that under --files the held history check is skipped with a notice (or fails closed) |
| `R1-RISK-08` | `RISK` | `Residual risk recorded`, verified | "Held queue integrity" names two open pull requests moving the same rows, owner and trigger; HELD-TEMPLATE.md second-collision fallback |
| `R1-RISK-09` | `RISK` | `Fixed`, not verified (open) | Rename and delete handling appears in prose only, not in the REQ-GOV-035 row, and TC-0000-03 has no rename or delete case; the chosen naming breaks `check:refs` (`R2-COR-06`). Closes with `R2-COR-06`'s rename and delete cases |
| `R1-RISK-10` | `RISK` | `Fixed`, not verified (open) | OS matrix and HN5 to HN9, HN14 added. Still missing: a held file listed under `## Supplements`; a backslash Location; a malformed or misplaced `Held added:` line; a `Held added:` entry naming a key the pull request did not add; the positive scope control (supplement-only change, rows intact, exit 0). Proposed held row: docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 \| Add cases: held file in Supplements, backslash Location, malformed Held added:, unadded key named, supplement-only change (exit 0) |
| `R1-RISK-11` | `RISK` | `Fixed`, not verified (open) | Text now excludes requirement rows (REQ-GOV-035, HELD-TEMPLATE.md). Missing: the reviewer-level negative control, and the exclusion has no failure clause, action, owner or retest (REQ-GOV-020, `D40ff-008`). Closes when TC-0000-03 adds a control for a Change that adds or edits a requirement row and the row or the residual risk names who catches it; the failure-clause part edits a requirement row and cannot be held |
| `R1-RISK-12` | `RISK` | `Fixed`, verified | `OBS` is "on text outside the reviewed change" in REQ-GOV-035, Held findings and RRR-TEMPLATE.md; the `rfc-reviewer` prompt applies it. The skill contradiction is `R2-REC-02` |
| `R1-REC-01` | `REC` | `Fixed`, verified | REF-0000-01 REQ-GOV-035 bullet: rejected options, drawbacks, owner-bound reversal trigger. Its stale drawback is in `R2-COR-05`; its trigger source is `R2-REC-05` |
| `R1-REC-02` | `REC` | `Fixed`, verified | Writing and review step 3 names the held rows and `Held added:`; Held findings cites `RFC-0040` `REQ-GOV-095` with a direct-read fallback. The unqualified step-3 wording is `R2-COR-05` |
| `R1-REC-03` | `REC` | `Fixed`, verified | The unsourced IETF analogy is removed |
| `R1-REC-04` | `REC` | `Answered`, accepted | Engages directly: the cutover bullet binds rows when the pull request adding them and their checks merges, so the present tense holds at merge; the calling session confirms the checks land in this pull request before the merge verdict |
| `R1-REC-05` | `REC` | `Fixed`, verified | Who-adds statements agree; `Proposed held row:` defined in HELD-TEMPLATE.md (single source, accepted over RRR-TEMPLATE.md) |
| `R1-REC-06` | `REC` | `Fixed`, verified | TC-0000-03 uses `HP1` to `HP7` and `HN1` to `HN14`, unique in the file |
| `R1-REC-07` | `REC` | `Fixed`, not verified (open) | Tool boundaries names the `review-schema.ts` leaf for held rows, applied names and `Held added:`. Still missing: the targeted retest command ("rerun that command" means repo-wide `audit:reviews`, and `check:review -- <held file>` is not stated as valid). The template exit code and fence contract moved to `R2-COR-07`. Proposed held row: rfcs/0000-rfc-process.md#layout-and-ownership \| Tool boundaries: name the targeted retest command for a held or applied file |
| `R1-REC-08` | `REC` | `Fixed`, not verified (open) | Location now needs an existing file of a listed kind (HN5). The anchor is still "optional" with no existence rule or missing-anchor control; any such rule follows `R2-OBJ-01` (checked when the row is added, not repo-wide). The fix is in HELD-TEMPLATE.md, outside RFC-0000's own files, so it cannot be held |
| `R1-REC-09` | `REC` | `Fixed`, verified | HELD-TEMPLATE.md Change rule (permanent IDs, `P11`-clean, own words); held `RISK` owner session commander, trigger next amendment |
| `R1-REC-10` | `REC` | `Fixed`, verified | Held findings names the carriers and #525; rfc-writer step 7, pr-ship and rfc-reviewer skills, RFC area rule, PR template aligned and regenerated on all harnesses. Remaining carrier gaps are `R2-COR-05` and `R2-REC-03` |
| `R1-REC-11` | `REC` | `Fixed`, verified | v1.14 entry: "`v1.13` is `#517`'s; the later of the two pull requests to merge takes `main` in and keeps its number" |
| `R1-OBS-01` | `OBS` | `Fixed`, verified | `docs/plans/525-held-findings.md` revised: no ageing or per-row clearing, TC-0000-03 test files, the former 097 item sent to #526 |
| `R1-OBS-02` | `OBS` | `Fixed`, verified | Tool boundaries: `lint:dupes` exempts held files; Change in own words |
| `R1-OBS-03` | `OBS` | `Fixed`, verified | `agents/rules/rfcs.md` and `rfcs/AGENTS.md` carry the held duty, regenerated on all harnesses |

## REV-0000-05: Verification evidence

- Pinned SHA
  `29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03`
  (`git rev-parse HEAD` in the review worktree, clean tree); Round 1 SHA
  `5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab`;
  `git log` shows delta commits `d2b05b0f`, `e15b3d0c`, `cebfafc8`,
  `d195a6fc` and `29b0302b` stacked on the Round 1 report commit
  `93129e88`, with no rewrite.
- `git diff --stat 5936d04e..29b0302b` (45 files) and `git diff` of the
  delta over `rfcs/0000-rfc-process.md`, `HELD-TEMPLATE.md`,
  `RRR-TEMPLATE.md`, the RFC-0000 reference and test-plan supplements, the
  `rfc-reviewer` and `rfc-writer` prompts, the `rfc-reviewer` and `pr-ship`
  skills, `agents/rules/rfcs.md`, `rfcs/AGENTS.md`,
  `.github/PULL_REQUEST_TEMPLATE.md`, `REVIEW.md`,
  `docs/design-principles.md`, `docs/design-principles-history.md`,
  `docs/engineering/rule-checks.md`, `docs/plans/525-held-findings.md` and
  the `rfc-reviewer` rows of `docs/engineering/context-profiles.md`.
- `git show 29b0302b:` on `HELD-TEMPLATE.md`, `RRR-TEMPLATE.md` and
  `docs/decisions.md` rows `D2f16-032`, `D2f16-035` and `D2f16-036`;
  `git show origin/main:` on the `rfc-reviewer` skill (base copy per
  `REQ-HRN-181`) and on `HELD-TEMPLATE.md` (absent).
- `git grep` at the pinned SHA for the `REQ-HRN-108` rejection list in
  `rfcs/0007-agent-attestation.md`, the `REQ-HRN-185` row in
  `rfcs/0005-agent-harness.md` and `--files` in RFC-0000; RFC-0000 lines
  540 to 600 (Pull request gate) read in full.
- Pass workers used `npm run --silent rfc -- 0` (`--req` `REQ-GOV-017`,
  `018`, `025`, `035`; `--section` "Writing and review" and "Hostile-input
  bounds"), `npm run --silent rfc -- 7 --req REQ-HRN-108`, reads of
  `tools/ci/src/pr-body.ts` and `tools/repo-check/src/doc-refs.ts` for
  interface claims only, and `grep` over the carriers and generated copies.
- `REQ-GOV-034`: every `D*` the changed RFC-0000 text cites is present in
  `git show 29b0302b:docs/decisions.md`.
- Written: this report only; the orchestrator and its pass workers changed
  no other repository file. Validation: `npm run check:review` on this
  path, result reported to the calling session.
