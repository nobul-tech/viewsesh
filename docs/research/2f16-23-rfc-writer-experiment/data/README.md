# RFC writer experiment data

Test data of the [RFC writer instruction experiment](../2f16-23-rfc-writer-experiment.md)
(2026-12-31): the instructions each writer arm received, the round 1
reviews they answered, the revisions they wrote, their ledgers and notes,
the blind round 2 reviews, the real round 2 reviews of the same changes,
and the 633 classified findings of the day's real review loops.

## Arms and file names

Files are named `sample-<n>-<arm>`. The replay worktrees carried neutral
letters, which still appear inside some files (for example
`s2-c-ledger.md`); this key maps them to arms.

| Worktree | Sample | Arm | Instructions |
| --- | --- | --- | --- |
| `s1-b`, `s2-c`, `s3-a` | 1, 2, 3 | control | `instructions/control.txt` |
| `s1-a`, `s2-b`, `s3-c` | 1, 2, 3 | treatment | `instructions/treatment.txt` |
| `s1-c`, `s2-a`, `s3-b` | 1, 2, 3 | treatment-self-review | `instructions/treatment-self-review.txt` |
| `s1-d`, `s2-d`, `s3-d` | 1, 2, 3 | treatment-v2 | `instructions/treatment-v2.txt` |

`historical` is the real round 2 review of the same change, written after
the day's own writer revised it.

## Files

| Path | Holds |
| --- | --- |
| `results.tsv` | One row per sample and arm: verdict counts, new IDs, the on-new-text count, diff line counts and added bytes |
| `self-review.tsv` | What the fresh-eyes self-review subagent returned on each sample and how many findings the writer fixed |
| `findings.tsv` | 633 rows, one per finding per round in which it was open, from the day's real review loops, with each row's class |
| `instructions/` | The four instruction sets and the three section files they were built from |
| `round1/` | The three round 1 reviews the writers answered |
| `round2/` | The twelve blind replay reviews and the three historical round 2 reviews |
| `revisions/` | Each replay writer's uncommitted revision as a unified diff |
| `ledgers/` | Each replay writer's disposition ledger, which its reviewer audited |
| `writer-notes/` | Each replay writer's hand-back notes |

### Instructions

`control.txt` is `agents/prompts/rfc-writer.md` v1.11 as `main` held it on
2026-12-31, scrubbed as described below. Each other set adds one section
file and its own v1.12 version entry to its base: `treatment.txt` is
control plus `section-answering-findings.txt`; `treatment-self-review.txt`
is treatment plus `section-fresh-eyes-review.txt`; `treatment-v2.txt` is
control plus `section-answering-findings-v2.txt`.

### Round 1 reviews

`sample-<n>-review.txt`: the consolidated round 1 report for each sample.
The sample 2 report came from the `#426` branch's
`docs/engineering/reviews/rfcs/` directory; the others came from the
reviewing sessions' working files.

### Round 2 reviews

`sample-<n>-<arm>.txt` for the twelve replays and `sample-<n>-historical.txt`
for the real round 2 reviews. Each ends in the verdict block that
`results.tsv` counts.

### Revisions

`sample-<n>-<arm>.diff`: `git diff HEAD` over `rfcs/`,
`docs/engineering/rfcs/`, `docs/decisions.md` and `agents/` in each replay
worktree, taken at 2026-12-31T20:19Z. The worktrees held no untracked
files. Changes outside those paths are neither counted nor included:
generated harness files and indexes in every sample 1 and 2 arm;
`docs/features.json` in all of them; `docs/engineering/context-profiles.md`
in six; and `docs/engineering/reviews/README.md` and
`tools/agent-sync/test/agent-write-perms.test.ts` in the sample 2
treatment and treatment-self-review arms. The sample 3 worktrees changed
nothing outside those paths.

### Ledgers

`sample-<n>-<arm>.txt`: the four-column disposition ledger each writer
filled in for its reviewer.

### Writer notes

`sample-<n>-<arm>.txt`: each writer's hand-back notes, including the
findings it expected in the next round. The treatment-self-review notes
list each self-review finding and what the writer did with it, which
`self-review.tsv` counts.

## Columns

`results.tsv`:

- `sample`, `arm` (an arm, `round1` or `historical`), `round`, `report`:
  the row's review file. `revision`: the arm's diff. Round 1 and historical
  rows leave `new_ids` through `revision` empty.
- `objections`, `corrections`, `unresolved_feedback`: the last
  `OBJECTIONS:`, `CORRECTIONS:` and `UNRESOLVED-FEEDBACK:` values in the
  report.
- `blocking`: objections plus corrections. `open`: blocking plus
  unresolved feedback.
- `new_ids`: distinct `R2-(OBJ|COR|RISK|REC)-NN` IDs in the report.
  `late_catch_ids`: those IDs tagged `[late-catch]` on the same line or the
  next. `on_new_text`: `new_ids` minus `late_catch_ids`.
- `added_lines`, `removed_lines`: `+` and `-` lines of the diff, without the
  `+++` and `---` headers.
- `added_bytes`: bytes of the diff's added lines matching `^\+[^+]`,
  newline included, so empty added lines and added lines that begin with
  `+` are left out, counted before the scrub described below.
- `added_bytes_committed_diff`: bytes of every added line of the committed,
  scrubbed diff except the `+++` headers, newline and empty added lines
  included. The two byte columns differ by the lines the `added_bytes`
  pattern leaves out and by any text the scrub replaced.

`findings.tsv`: `lane`, `rfc`, `round`, `report` (a label for the source
review), `id`, `code`, `pass`, `status_in_round`, `late_catch`,
`on_new_text` (`yes`, `no`, or `r1` for round 1 rows; round 1 rows tagged
`[late-catch]` carry `no`), `fix_kind_that_caused_it`, `class` (the
classifying session's code), `writer_preventable`, `resolution`, `summary`
and `merged_class` (the class the note's table counts).

`self-review.tsv`: the `findings` the fresh-eyes subagent returned and
their split by code (`objections`, `corrections`, `risks`,
`recommendations`), then `fixed` (fixed in full) and `left_or_partly`
(left as written or fixed in part), read from the writer notes file that
`source` names.

## Reproducing the tables

1. For each `round2/` file, read the last `OBJECTIONS:`, `CORRECTIONS:` and
   `UNRESOLVED-FEEDBACK:` values and count the distinct `R2-*` IDs and
   `[late-catch]` tags as the columns above describe.
2. For each diff, count `added_bytes_committed_diff` with
   `grep -E '^\+' revisions/<file>.diff | grep -v '^+++ ' | wc -c`.
   `grep -E '^\+[^+]' revisions/<file>.diff | wc -c` applies the
   `added_bytes` pattern to the committed diff; it equals `added_bytes`
   wherever the scrub left the added lines unchanged.
3. Sum each arm over the three samples for the note's totals, and compare
   each arm's blocking count with the control's on the same sample.
4. Group `findings.tsv` by `round`, `on_new_text`, `code` and
   `merged_class` for the findings counts.

The experiment's own scoring scripts are not kept: they were Python and
shell, and the repository's code rule allows Python only for test oracles.
The steps above give the same counts, except `added_bytes` on diffs whose
added text the scrub replaced.

## Scrub and history

Before commit, local paths, mission and branch labels, session and agent
IDs, session RFI numbers, the commander's name and "tier" wording were
replaced with bracketed placeholders such as `[mission]`, `[local path]`
and `[session id]`, or with neutral words. The report column of
`findings.tsv` now holds a label such as `474 round 3 review` or the
`#426` branch path of the review file. Nothing else was changed.

The reviewed commits (`138f49d1`, `7b70e668`, `99689713`) sat on working
branches that were later rewritten, and no branch on GitHub holds them.
The reviews, ledgers and notes also cite other commits of those branches.
Read any cited commit that is not on `main` as historical.

Copies of Markdown sources are stored as `.txt` files so that they stay as
recorded: Markdown lint and document review would otherwise reflow or
correct them.
