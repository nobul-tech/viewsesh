# RFC writer instruction experiment

- Version: v1.0 (2026-12-31)
- Question: can better instructions for the RFC writer agent cut the
  blocking findings the next `rfc-reviewer` round raises, and why do RFC
  review loops take so many rounds?
- Data: every number below comes from a file in [data/](data/README.md),
  which lists each file and how to recompute the tables.
- Run: 2026-12-31, on three samples replayed from that day's real review
  loops. The added-text figures were measured on the replay worktrees at
  2026-12-31T20:19Z.

## Outcome

The bar was not met. The bar was a cut of at least half in blocking
findings (objections plus corrections) against the control arm on at least
two of the three samples. The best arms cut blocking findings by 22 and 26
percent in total, and no arm cut any sample by more than 40 percent (S1).

| Arm | Blocking, total | Cut | Open, total | Cut | Added bytes, total | Change |
| --- | --- | --- | --- | --- | --- | --- |
| control | 27 | | 68 | | 144,696 | |
| treatment | 24 | 11% | 62 | 9% | 120,477 | -17% |
| treatment-self-review | 20 | 26% | 60 | 12% | 147,560 | +2% |
| treatment-v2 | 21 | 22% | 55 | 19% | 105,275 | -27% |
| historical round 2 | 17 | 37% | 47 | 31% | | |

The writer instructions are not the main cause of slow convergence. In
the replays, 199 of 221 new round 2 findings (90 percent) sat on text the
revision had just written (S1). In the day's real review loops, 384 of 431
finding rows in rounds 2 and later (89 percent) did the same (S2).

The commander decided on 2026-12-31 to ship the refined instructions
(treatment-v2) anyway, as part of the agent work `#475` tracks.

## Method

### Samples

Three round 1 reviews from the day's real loops, chosen as the smallest
round 1 targets with both a report and a ledger available. The round 1
reports are in [data/round1/](data/README.md#round-1-reviews) (S3).

| Sample | Change under review | Reviewed commit | Round 1 blocking | Round 1 open |
| --- | --- | --- | --- | --- |
| 1 | CodeQL gate fix, RFC-0008 v1.43, rows 270 to 276 | `138f49d1` | 10 (3 objections, 7 corrections) | 30 |
| 2 | `#426`, RFC-0005 v1.35, REQ-HRN-183 and REQ-HRN-184 | `7b70e668` | 11 (6, 5) | 14 |
| 3 | CodeQL pull request A, RFC-0008 v1.43, rows 270 to 273 | `99689713` | 10 (0, 10) | 31 |

The three reviewed commits sat on working branches that were later
rewritten; no branch on GitHub holds them now. The revision diffs in
[data/revisions/](data/README.md#revisions) keep the text each writer
produced.

### Arms

Each arm is one writer run on one sample, from the same brief, in its own
throwaway worktree at the reviewed commit, with uncommitted edits and a
disposition ledger. Arms differ only in the instruction file (S5).

| Arm | Instructions | Content |
| --- | --- | --- |
| control | [control](data/instructions/control.txt) | `agents/prompts/rfc-writer.md` v1.11 as on `main` that day |
| treatment | [treatment](data/instructions/treatment.txt) | control plus an eight-step "Answering review findings" section and a "Self-check before hand-back" section |
| treatment-self-review | [treatment-self-review](data/instructions/treatment-self-review.txt) | treatment plus a "Fresh-eyes self-review": a fresh subagent reviews the revision against a nine-point checklist and the writer fixes what it finds |
| treatment-v2 | [treatment-v2](data/instructions/treatment-v2.txt) | control plus a rewritten answering section: a per-finding budget before editing, outcomes instead of procedures, an attack on each mechanism kept, deletion of added sentences that answer no finding, and a revised self-check |

Iteration 1 ran control, treatment and treatment-self-review. Iteration 2
wrote treatment-v2 from the iteration 1 reports and ran it on all three
samples. The experiment stopped after one of the two refinements it
allowed, because the spread between arms on one sample was as large as the
effect sought.

### Review and blinding

One `rfc-reviewer` run per arm, under the round 2 rules, with the arm's
ledger and five pass workers. Every reviewer had the same brief; only its
paths differed. Reviewers were not told the arm. They saw neutral worktree
and ledger names; the self-review arm's writer notes were withheld. Writers
knew their own instructions but not their arm label.

### Models

The experiment's transcript check recorded every writer, every
self-review subagent and every reviewer on Fable 5.2 (`claude-fable-5-2`),
and the reviewers' pass workers on Opus 5.5 (`claude-opus-5-5`). No run
compacted.

### Measures

- **Blocking finding**: an objection (`OBJ`) or a correction (`COR`) in the
  review's final verdict block. Risks (`RISK`) and recommendations (`REC`)
  left open count as unresolved feedback. Open total is blocking plus
  unresolved feedback.
- **On new text**: new round 2 IDs minus those the reviewer tagged
  `[late-catch]` (a defect in old text that round 1 missed), over new
  round 2 IDs.
- **Added bytes**: bytes of the added diff lines that match `^\+[^+]`
  (newline included; empty added lines and `+++` headers excluded) over
  `rfcs/`, `docs/engineering/rfcs/`, `docs/decisions.md` and `agents/`,
  measured on each replay worktree against its reviewed commit before the
  scrub ([data/README.md](data/README.md#columns) gives both byte columns).
  Changes outside those paths, among them generated files and
  `docs/features.json`, are not counted.

## Results

### Per sample

Cut is the drop in blocking findings against the sample's control (S1).

| Sample | Arm | Objections | Corrections | Blocking | Cut | Unresolved | Open | On new text | Added bytes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | control | 0 | 12 | 12 | | 20 | 32 | 25 of 27 | 70,418 |
| 1 | treatment | 0 | 9 | 9 | 25% | 12 | 21 | 17 of 19 | 60,309 |
| 1 | treatment-self-review | 1 | 8 | 9 | 25% | 18 | 27 | 21 of 23 | 67,402 |
| 1 | treatment-v2 | 1 | 11 | 12 | 0% | 14 | 26 | 19 of 21 | 51,388 |
| 1 | historical | 1 | 8 | 9 | 25% | 11 | 20 | | |
| 2 | control | 3 | 7 | 10 | | 9 | 19 | 17 of 19 | 36,706 |
| 2 | treatment | 2 | 6 | 8 | 20% | 10 | 18 | 14 of 17 | 27,753 |
| 2 | treatment-self-review | 3 | 5 | 8 | 20% | 8 | 16 | 14 of 16 | 42,188 |
| 2 | treatment-v2 | 1 | 5 | 6 | 40% | 6 | 12 | 9 of 10 | 29,685 |
| 2 | historical | 1 | 4 | 5 | 50% | 8 | 13 | | |
| 3 | control | 0 | 5 | 5 | | 12 | 17 | 15 of 17 | 37,572 |
| 3 | treatment | 0 | 7 | 7 | -40% | 16 | 23 | 21 of 21 | 32,415 |
| 3 | treatment-self-review | 0 | 3 | 3 | 40% | 14 | 17 | 13 of 16 | 37,970 |
| 3 | treatment-v2 | 0 | 3 | 3 | 40% | 14 | 17 | 14 of 15 | 24,202 |
| 3 | historical | 0 | 3 | 3 | 40% | 11 | 14 | | |

"Historical" is the real round 2 review of the same change, written by the
writer of the day, who had the full session context and the commander's
rulings. Its writer and reviewer were not blind and ran on their own day's
reviewer prompt, so it is a reference point, not an arm.

Every arm closed most round 1 findings; the open totals come from new
findings on the revision (S4).

### Added text

Against the control, treatment-v2 added 27, 19 and 36 percent fewer bytes
on samples 1 to 3; treatment added 14, 24 and 14 percent fewer;
treatment-self-review added 4 percent fewer, 15 percent more and 1 percent
more (S1). One round of fixes added 24,202 to 70,418 bytes of governed text
to answer 14 to 31 round 1 findings.

### Fresh-eyes self-review

The self-review subagent returned 18, 15 and 7 findings on samples 1 to 3,
and the writers fixed 15, 14 and 7 of them in full; on sample 1 two more
were fixed in part and one was left (S6). The next review's blocking
count was the same as the plain treatment on samples 1 and 2 (9 and 8) and
lower on sample 3 (3 against 7). In total, treatment-self-review drew 20
blocking findings against 24 for treatment and 27 for the control.

### What the real review rounds show

The day's six real review loops (`#474`, `#473`, `#426`'s RFC-0000 and
RFC-0005 reviews, and two CodeQL changes to RFC-0008) produced 633 finding
rows, one per finding per round in which it was open: 202 in round 1, 182
in round 2 and 249 in rounds 3 and later (S2).

- 384 of 431 rows in rounds 2 and later sat on text the previous revision
  added or changed; so did 209 of 249 in rounds 3 and later.
- The revisions that drew those rows mostly added a hardening clause (98),
  reworded to fix (65) or added a new mechanism (51).
- Blocking design findings (`D1-design` objections or corrections) in rounds
  3 and later: 0.
- Writer-preventable rows in rounds 3 and later, as classified: 186 yes,
  55 partly, 8 no.

| Class | What it covers | All | Round 1 | Round 2 | Rounds 3+ | Blocking | Blocking, rounds 3+ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `W1-ripple` | A rule changed in one place while a row, table, case or sibling kept the old text | 101 | 25 | 24 | 52 | 47 | 17 |
| `W5-failure-action` | A failure clause, cap or gate without action, owner, retest or negative control | 75 | 24 | 23 | 28 | 25 | 8 |
| `W10-unwalked` | A new mechanism whose states (concurrency, interruption, partial state, hostile input) were not walked | 70 | 16 | 19 | 35 | 33 | 16 |
| `D1-design` | Design, scope or threat problems | 58 | 30 | 16 | 12 | 9 | 0 |
| `W3-vague-term` | Undefined actors, identifiers, clocks or predicates | 55 | 18 | 15 | 22 | 20 | 7 |
| `W11-unverified-fact` | Unprobed claims about code, platforms or upstreams, and overclaims | 53 | 12 | 18 | 23 | 27 | 13 |
| `W2-internal-contradiction` | Two clauses giving different outcomes for one condition | 50 | 19 | 17 | 14 | 35 | 6 |
| `W7-evidence-number` | Numbers without a source or that do not add up | 42 | 8 | 17 | 17 | 12 | 7 |
| `W4-ears-oracle` | Bundled obligations, missing positive controls or domains, mismatched proof tags | 38 | 18 | 10 | 10 | 25 | 6 |
| `W8-structure-process` | Template, version entry, supplement pointer, Alternatives | 35 | 16 | 6 | 13 | 4 | 1 |
| `W6-citation-id` | Wrong or superseded IDs, misattributed or narrowed decisions | 32 | 13 | 10 | 9 | 18 | 5 |
| `W9-overreach` | Fix text claiming more than the finding needed or the rule enforces | 9 | 0 | 2 | 7 | 7 | 5 |
| `P1-process` | Ownership of out-of-file edits, merges from `main`, cross-branch coupling | 7 | 2 | 2 | 3 | 0 | 0 |
| `N1-code` | Implementation defects routed to code review | 6 | 1 | 3 | 2 | 3 | 1 |
| `R1-reviewer-variance` | A reclassified preference, or wording the reviewer proposed | 2 | 0 | 0 | 2 | 0 | 0 |

Two further patterns come from the reports rather than the counts:

- **Prescribed mechanisms.** Where a round 1 resolution condition
  prescribed a mechanism, writers built it as written and the next round's
  objections landed on it. All four sample 2 replay reviewers traced new
  objections to the check that round 1 finding `R1-OBJ-06` prescribed; two
  say so outright and two imply it (S4).
- **Moving state.** Issue bodies, merged branches and new upstream
  advisories changed within hours and drew findings no writer instruction
  can prevent (S4; see Limits).

## Self-review: what was and was not tested

- **In-context self-check**: part of every treatment arm (treatment,
  treatment-self-review and treatment-v2 all carry "Self-check before
  hand-back"); the control has none. It was not tested on its own, so its
  share of the effect is unknown.
- **Separate self-review subagent**: tested as the treatment-self-review
  arm. It found 7 to 18 defects per revision and the writers fixed most of
  them, but the next review's blocking count beat the plain treatment on
  one sample of three (S1, S6). Its token and time cost is not part of the
  data kept here.
- **Not tested**: a self-review added to treatment-v2, more than one
  self-review pass, and self-review across more than one round.

## Limits

- **One review per arm.** No arm was reviewed twice, so reviewer variance
  was not measured. On sample 3, arms with near-identical instructions drew
  3 to 7 blocking findings, a spread as large as the effect sought. With 3
  to 12 blocking findings per review (5 to 12 in the control), one review
  per arm cannot resolve a 50 percent effect; the totals are the better
  signal, and they are small numbers too.
- **One writer run per arm.** Two runs of the same instructions were not
  compared.
- **Uncontrolled drift.** `#473` merged during the runs, `#482`'s body
  changed after the reviewed commits, and new `ws` advisories were
  published on 2026-12-31. Several reviewers raised findings from that drift
  in some arms and not others.
- **Closed options.** Replay writers could not file issues or obtain
  rulings, so some deferrals and ruled dispositions available in real loops
  were closed to them.
- **Reviewer prompt.** Replay reviewers ran on the `origin/main` reviewer
  skill; the historical round 2 reviewers ran on their own day's copies.
- **One round.** Rounds to convergence, the commander's underlying
  question, was not measured.

## Recommendations

### Writer instructions

This list is the treatment-v2 content plus the self-check, the set the
commander decided to ship with `#475`.

1. Budget the revision before editing: one plan line per finding with the
   smallest change that meets its resolution condition; treat an answer
   that needs a new row, a procedure or more than about five lines as a
   design change.
2. State outcomes and keep procedures out of the RFC: a requirement says
   what must hold and what happens on failure. Treat a prescribed mechanism
   as one option, and prefer narrowing the claim, an outcome sentence, a
   residual risk or a deferral.
3. Attack every mechanism kept: concurrent runs, interruption and restart,
   dirty or partial starting state, unobservable inputs, who runs it and
   where its result is recorded.
4. Sweep every restatement and walk the condition matrix: search each
   changed rule's terms, IDs, numbers and exit codes, and give each input
   state one outcome that the row, Design, tables and test plan share.
5. Probe facts and scope words, and delete unanswered sentences: run the
   command or read the code or a dated source before stating behavior,
   limit `only`, `every` and `never` to what a named mechanism enforces, and
   delete each added sentence that answers no finding.
6. Keep the in-context self-check. Make a separate self-review subagent
   optional for revisions answering more than about 20 findings until a
   larger test shows a clear gain.

For the `rfc-writer` agent type `#475` generates: the items above as its
core procedure; `Fixed` ledger evidence that names each restatement
updated; a hand-back field for findings expected in the next round instead
of an implied zero; and a live-state check (`gh issue view`, `origin/main`
version headers) before citing an issue's scope or a version number.

### Reviewer procedure

1. Write each resolution condition as the observable state that closes the
   finding, and offer a mechanism only as an example.
2. In rounds 2 and later, verify each prior finding on disk first, then
   review the changed lines and their ripple. Raise a precision gap in new
   text as `REC` unless it is a contradiction, a factual error or a
   security gap.
3. Tag findings that depend on state that moved after the pinned commit, so
   they do not count against the writer.
4. Define one reading of an incomplete `DISPOSITION-LEDGER` row: honest but
   insufficient, or evasive.

### Process

1. Keep later rounds for verification. No blocking design finding appeared
   after round 2 in any loop. The experiment's report proposed stopping
   full rounds after round 2; the commander kept the review ceilings at
   five rounds for blocking findings and three for non-blocking ones
   (2026-12-31), with the fifth-round ruling path of `D2f16-026`.
2. Make smaller RFC changes: write the minimum rows and move hardening to a
   tracked issue. All 27 of CodeQL pull request A's round 3 to 5 findings
   sat in text added during the loop (S2).
3. Treat a scope addition inside a review loop as a new round 1. `#474`'s
   mid-loop setup automation drew 14 of its 30 round 4 findings (S2).
4. Freeze the world for a round: pin issue text and `origin/main` state in
   the review brief, or rebase before each round.
5. The commander's next step (2026-12-31): once durable RFC reviews ship
   (`#426`), feed each round's prior prescriptions to the next round, and
   change the review process only after that.

## Sources

- S1: [data/results.tsv](data/results.tsv), recomputed from the verdict
  blocks of [data/round2/](data/README.md#round-2-reviews) and the diffs in
  [data/revisions/](data/README.md#revisions).
- S2: [data/findings.tsv](data/findings.tsv), 633 classified rows from the
  day's real review reports.
- S3: [data/round1/](data/README.md#round-1-reviews), the three round 1
  reports the writers answered.
- S4: the twelve replay reviews and three historical round 2 reviews in
  [data/round2/](data/README.md#round-2-reviews), and the writers' ledgers in
  [data/ledgers/](data/README.md#ledgers).
- S5: [data/instructions/](data/README.md#instructions), the four
  instruction sets and the three sections they were built from.
- S6: [data/self-review.tsv](data/self-review.tsv) and the
  treatment-self-review writer notes in
  [data/writer-notes/](data/README.md#writer-notes).
