# RFC-0040 Review: Unified governance lifecycle (v1.15)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0040-governance-lifecycle.md (v1.15, #525) at commit bafd9aff, ruled delta 1cbb0a07..bafd9aff (D2f16-026 verification-only review)
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 8 (8 resolved, 0 unresolved)
RECOMMENDATIONS: 10 (10 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-02 REQ-GOV-095 places --list --json and --query --json in both its exit-3 set ("every --json mode that prints a supplements array", which its own earlier clause says these modes print by copying index entries) and its exit-0 list ("--list and --query"), so two test authors write opposite oracles for them; the fix changes a requirement row, so it cannot be held
EVIDENCE: pinned commit bafd9affd07cb9a862b92d650b3528784c1e0693b33802d137f29baa4720a44c on origin/main 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55, ruled delta 1cbb0a07..bafd9aff (one commit); rfcs/0040-governance-lifecycle.md :155 (REQ-GOV-095), :640; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md TC-0040-01 :26, TC-0040-02 :53; docs/engineering/rfcs/0040-governance-lifecycle-held.md :9; tools/governance/src/rfc-reader.ts :119, :978-985, :1196-1198, :1273-1278 at the pin; REQ-GOV-095 absent at origin/main (new row, not frozen); Round 5 report and author's Round 5 Disposition Ledger; D2f16-026, D2f16-035, D2f16-036, D2f16-037, D2f16-041 present in git show bafd9aff:docs/decisions.md; check:refs on the three RFC-0040 files 0 blocking; governance:sync --check ok; git grep at the pin for the old verdict-block limit; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-02-10.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Scope.** This is the one verification-only review that `D2f16-026`
  allows after the Round 5 ceiling with zero objections, not a full round.
  It checks only the ruled delta `1cbb0a07..bafd9aff` for RFC-0040: ruling
  2 (`R5-COR-01`: the exit-3 mode set of `REQ-GOV-095` and the
  `TC-0040-02` `REQ-GOV-095` row) and ruling 3 (the commander's order on
  `D2f16-035`, removing the verdict-block limit) as it reaches RFC-0040's
  files. Per `D2f16-036` it raises only blockers. Out of scope: RFC-0000,
  `#531`, `#558`, `#526` and test code.
- **Pinned inputs (`D2f16-037`).** `main` at `47112b73`; branch pin
  `bafd9aff` (`git rev-parse HEAD` in the worktree); the delta is one
  linear commit on the Round 5 report commit `1cbb0a07`; no history
  rewrite.
- **Base rules (`REQ-HRN-181`).** The branch edits the `rfc-reviewer`
  prompt and skill, so this run followed their `origin/main` copies
  (prompt v2.8, skill and profile as committed there).
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One general-purpose
  worker on Opus, under read-only instructions, covered Passes 0 to 4 for
  the three RFC-0040 files of the delta and the reader dispatch in
  `tools/governance/src/rfc-reader.ts`. The orchestrator ran the same
  checks independently before the worker returned and reached the same
  result on every point.
- **Raw totals:** Pass 0 one `COR`; Pass 2 met apart from that `COR`;
  Pass 4 met with two notes; Passes 1 and 3 met. The orchestrator's own
  check found the same `COR`; the two are one finding, `R5-COR-02`.
- **Classification.** `R5-COR-01` closes: the author applied ruling 2 as
  worded. `R5-COR-02` arises in text that fix added, so it takes a new ID.
  It changes a requirement row, so `REQ-GOV-035` bars holding it, and
  corrections are never held (`D2f16-035`).
- **Deadlock check (`REQ-GOV-023`).** The review stands at the fifth-round
  ceiling with one open `COR` and zero objections, so it halts with
  `VERDICT: needs-author` for a session commander ruling.
- **Suggested ruling for `R5-COR-02`.** In `REQ-GOV-095`, change
  "`--list` and `--query`)" in the exit-0 list to "`--list` and `--query`
  with or without `--json`)". In the `TC-0040-02` `REQ-GOV-095` row, add
  `--list --json` and `--query --json` to the modes that exit 0. This
  matches the reader today: `--list` and `--query` return from the index
  before any RFC or supplement loads and never touch the held path.
- **Not raised (non-blocking, count in no field):**
  - Test plan `:53` samples the `--json` family; `--toc --json`,
    `0099 --header --json`, `0099 --full --json` and
    `0099 --range 1:5 --json` take the same supplement-loading branch
    (`rfc-reader.ts:1277`) but are not listed. The requirement's class
    wording covers them.
  - `--req <ID> --json` with no RFC argument fills supplements only for the
    matched RFC (`rfc-reader.ts:1196-1198`), so it reaches a held path only
    when the ID belongs to that RFC; "the held path" reads as the path of
    the RFC whose supplements are printed.
  - The environment row `:26` (unchanged) runs only exit-3 modes, all in
    the new set; it is consistent.

## REV-0040-03: Consolidated findings

### Pass 0 and Pass 2

```text
[R5-COR-02] Pass 0, 2 | rfcs/0040-governance-lifecycle.md:155 (REQ-GOV-095 final clause); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:53 (TC-0040-02 REQ-GOV-095 row) | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; REQ-GOV-064; D40ff-008; P8
Finding: [ambiguity] The ruled last clause of REQ-GOV-095 sends
"--held, the default header view, --toc, --section and every --json mode
that prints a supplements array" to exit 3 and lists "every other mode
(text --header, --full, --req with or without an RFC argument, --reqs and
--range, --list and --query)" as exit 0. The same requirement's first
clause says the held entry appears "in every --json supplements array the
reader prints ... (--list and --query copy index entries)", and the reader
at the pin prints full index entries, each with a supplements array, under
--list --json and --query --json (rfc-reader.ts:119, :978-985). So
--list --json and --query --json fall in both sets. The code gives exit 0
(rfc-reader.ts:1273-1275 returns before any RFC or supplement loads), but
a test author reading the exit-3 clause writes exit 3. Test plan :53 lists
"--list and --query" among the exit-0 modes and names neither with
--json. The R5-COR-01 resolution condition asked for a closed set with one
stated outcome for --list and --query; this leaves two.
Evidence: RFC-0040:155 "every `--json` mode that prints a supplements
array shall ... exit `3`", "while every other mode (... `--list` and
`--query`) keeps its output and exits `0`", and "in every `--json`
supplements array the reader prints, without reading it (`--list` and
`--query` copy index entries)"; rfc-reader.ts:119 `supplements` in
RfcIndexEntry; :978-985 `rfcs: matched`; :1273-1275.
Resolution condition: REQ-GOV-095 gives --list --json and --query --json
exactly one outcome on a held path failing the REQ-GOV-064 containment or
regular-file checks (exit 0 with output unchanged, matching the reader),
and the TC-0040-02 REQ-GOV-095 row lists --list --json and --query --json
with that outcome.
```

## REV-0040-04: Disposition Ledger

`DISPOSITION-LEDGER: complete`: both RFC-0040 entries of the author's
ledger after Round 5 use the allowed `Ruled` disposition citing
`D2f16-026`, carry `P11`-clean evidence, and hold on disk at the pin.
Entries closed in Rounds 1 to 5, including the five `Held` rows of
`docs/engineering/rfcs/0040-governance-lifecycle-held.md`, stay closed and
are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-01` | `COR` | `Ruled` (`D2f16-026`, ruling 2; applied as worded; closed) | `bafd9aff`; RFC-0040 `:155` now sends `--held`, the default header view, `--toc`, `--section` and every `--json` mode that prints a supplements array to exit `3` with empty stdout and `P11`-sanitized stderr naming the file, and states that text `--header`, `--full`, `--req` with or without an RFC argument, `--reqs`, `--range`, `--list` and `--query` keep their output and exit `0`; test plan `:53` lists `0099 --held`, the header view, `--toc`, `--section Summary`, `--section Summary --json`, `0099 --json`, `0099 --reqs --json` and `0099 --req <ID> --json` with exit 3, empty stdout and sanitized stderr under all three containment fixtures, lists the exit-0 modes, and limits "malformed" in the byte-identity clause to content failures. Every subject of the old row remains. The set agrees with the reader's supplement loading at `rfc-reader.ts:1277` and `:1198`, apart from `R5-COR-02` |
| Commander's order on `D2f16-035` | none | `Ruled` (ruling 3; applied; closed for RFC-0040) | `bafd9aff`; `0040-governance-lifecycle-held.md:9` `R3-RISK-01` reads "apply each held queue by an amendment" in place of "a verdict-block amendment"; `git grep -i verdict` over the three RFC-0040 files finds only `:640` (`VERDICT: pass` in the acceptance step, unrelated); no RFC-0040 text states the old limit |

Scope of the delta in RFC-0040's files: `git diff 1cbb0a07 bafd9aff` over
the three files changes exactly three lines (`:155`, test plan `:53`, held
`:9`), each within ruling 2 or ruling 3. The regenerated
`docs/engineering/rfc-index.json` changes only the `chars` counts of
RFC-0000 and RFC-0040.

## REV-0040-05: Verification evidence

- `git rev-parse HEAD` in the worktree printed the pinned commit;
  `git rev-parse origin/main` printed `47112b73...`;
  `git status --porcelain` printed nothing before dispatch and after the
  worker returned.
- `git show bafd9aff` (stat and word diff) over the three RFC-0040 files,
  the ruling-3 carriers (`rfcs/0000-rfc-process.md`, `HELD-TEMPLATE.md`,
  `agents/rules/rfcs.md`, `rfcs/AGENTS.md`, `docs/design-principles.md`,
  `.github/PULL_REQUEST_TEMPLATE.md`), `agents/skills/pr-ship/SKILL.md`,
  `docs/engineering/rfc-index.json` and `docs/engineering/rule-checks.md`.
  The `pr-ship` tightening replaces a link with the skill name, shortens
  the `HELD-TEMPLATE.md` path and drops filler words; it changes no duty.
- The orchestrator read `tools/governance/src/rfc-reader.ts` at the pin
  (`:100-123`, `:915-994`, `:1082-1316`) and confirmed the worker's code
  evidence (`:119`, `:978-985`, `:1196-1198`, `:1273-1278`).
- `git grep` at the pin, outside `docs/engineering/reviews/rfcs/**` and
  `docs/decisions.md`, for the old limit ("needs a verdict",
  "verdict-block amendment", "mechanical edit leaves", rows left pending)
  found no restatement; the four hits in
  `docs/engineering/rfcs/0000-rfc-process-test-plan.md` (`HP10`, `HP11`,
  `HP12`, `HN11`) describe fixture pull requests that carry a verdict
  block and state no limit (RFC-0000's review covers that file).
- `git grep -c "REQ-GOV-095" origin/main -- rfcs/0040-governance-lifecycle.md`
  found no match, so the row is new on this branch and its in-place edit
  freezes no Accepted ID.
- `npm run --silent check:refs --` on the three RFC-0040 files: 0
  blocking, 0 warning, 5 active waivers (reserved ID range examples).
- `npm run --silent governance:sync -- --check`: ok, with the size
  advisory on `active-decisions.md` unrelated to this change.
- `git grep` found `D2f16-026`, `D2f16-035`, `D2f16-036`, `D2f16-037` and
  `D2f16-041` in `docs/decisions.md` at the pin (`REQ-GOV-034`).
- The worker wrote nothing in the repository, ran no git mutation and
  launched no agent; it reported no truncated read and no compaction.
- This report was written at its assigned path, and no other repository
  file was changed. It was then checked with `npm run check:review` on
  this path.
