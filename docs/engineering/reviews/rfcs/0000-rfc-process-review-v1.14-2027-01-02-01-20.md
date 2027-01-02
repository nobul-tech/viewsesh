# RFC-0000 Review: RFC-lite process (v1.14)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md at f351183734fa873a7d9056eb93011ee40a6d9ccad799b4e927f11d6f136149a1 (Round 3 delta 33244ebcfe0f2ce1594bc583cf53e5e4b7dd9a89a1c14ba8d23c83e9f78936b4..f351183734fa873a7d9056eb93011ee40a6d9ccad799b4e927f11d6f136149a1, #525)
ROUND: 4
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 3
RISKS: 18 (18 resolved, 0 unresolved)
RECOMMENDATIONS: 20 (20 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R4-COR-01 TC-0000-03 environment paragraph and held row R3-REC-03 name the check-less first pull request as the REQ-GOV-035 environment evidence; R4-COR-02 the interim held-file check of the cutover bullet names no owner or carrier; R4-COR-03 whether an applied file's title is checked against the RFC's current heading is undecided
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/reviews/HELD-TEMPLATE.md, docs/engineering/reviews/RRR-TEMPLATE.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/rfcs/0000-rfc-process-reference.md, docs/engineering/rfcs/0000-rfc-process-history.md, docs/engineering/rfcs/0000-rfc-process-held.md, docs/plans/525-held-findings.md, agents/prompts/rfc-reviewer.md, agents/skills/rfc-reviewer/SKILL.md, agents/skills/pr-ship/SKILL.md, agents/rules/rfcs.md and generated copies, REVIEW.md, .github/PULL_REQUEST_TEMPLATE.md, rfcs/0040-governance-lifecycle.md REQ-GOV-087, REQ-GOV-095, REQ-GOV-096 at f3511837; docs/decisions.md D2f16-035, D2f16-036, D2f16-040, D40ff-008, D65ce-039 and 34 further cited D* rows at f3511837 (REQ-GOV-034 check passed, 39 of 39); Round 3 report 0000-rfc-process-review-v1.14-2027-01-02-00-50 and the author's Round 3 Disposition Ledger; history rewrite flagged: branch replayed onto origin/main 47112b73 under D2f16-040, old Round 3 pin 844fc60e now a2c858c6, full diff origin/main..f3511837 re-verified on disk; npm run check:refs --strict on both held files (0 blocking)
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-01-20.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-01-20.md
```

Round 4 of the synchronized review of the first #525 pull request. The
Round 3 delta closes every open blocker and every open non-blocking
finding: all six Round 3 corrections and the five still-open Round 2
blockers hold on disk, and the seven `Held` entries sit in
`docs/engineering/rfcs/0000-rfc-process-held.md` with keys that resolve.
The ledger is complete.

It still fails on three new corrections, each caused by text the delta
wrote. The two-pull-request split left the environment proof pointing at
a pull request with no held check (`R4-COR-01`) and created an interim
manual check with no owner (`R4-COR-02`). The number-only pairing fix of
`R2-OBJ-01` leaves the applied-file title undecided (`R4-COR-03`). All
three are text fixes inside this pull request.

Round limits (`D2f16-036`): this round raised only `OBJ` and `COR`. Under
`REQ-GOV-023`, `openTotal` went 35, 22, 24 and now 3, a strict decrease,
so the two-transition halt does not fire. No Round 2 ID stays open at
Round `origin + 2`. Round 5 is the finite ceiling: if any of the three
findings is still open there, the review halts with `needs-author`.

## REV-0000-02: Subagent dispatch and consolidation

- Pinned SHA:
  `f351183734fa873a7d9056eb93011ee40a6d9ccad799b4e927f11d6f136149a1`, the
  worktree HEAD with a clean tree; the Round 3 report commit is
  `33244ebcfe0f2ce1594bc583cf53e5e4b7dd9a89a1c14ba8d23c83e9f78936b4` and
  the delta is one commit on top of it.
- History rewrite: the branch was replayed onto `origin/main` `47112b73`
  (#517 merged, RFC-0000 v1.13) under `D2f16-040` before the delta, never
  pushed. The old Round 3 pin `844fc60e` is now `a2c858c6`. Pass 2
  compared `git diff --raw 844fc60e a2c858c6` with the #517 range
  `a11a2167..47112b73`: every changed file is one #517 touched, the two
  v1.13 review reports and `docs/progress.md` are byte-identical to
  #517's, and the RFC-0000 change is only the `Versions:` block (v1.13
  inline, v1.11 archived) plus regenerated indexes. The orchestrator
  confirmed the RFC, reference and history diff directly. `git diff
  origin/main..f3511837` holds no RFC-0000-area change outside the Round 1
  to Round 4 deltas.
- Base copies: the branch changes `agents/prompts/rfc-reviewer.md` and
  `agents/skills/rfc-reviewer/SKILL.md`, so this run followed the
  `origin/main` copies of the prompt, skill and profile (`REQ-HRN-181`).
- Dispatch: Pass 0 ran first as an isolated read-only `general-purpose`
  worker (Claude Code runtime note) and found nothing blocking, so Passes
  1 to 4 ran in parallel as four isolated read-only workers, each
  verifying its pass's ledger entries and reviewing the delta. 5
  dispatched, 5 completed, 0 retries.
- Raw new blockers: Pass 0 none; Pass 1 1 `COR`; Pass 2 1 `COR`; Pass 3 1
  `COR`; Pass 4 2 `COR` (5 raw).
- Merged: Pass 1's and Pass 4's environment-evidence findings into
  `R4-COR-01`.
- Dropped: Pass 3's finding that a held-file defect off a table row (a
  wrong H1 or status line) has no echo rule. HN6 and HN7 expect "naming
  the line", the same wording the report checks use (`N4`, `N43`) under
  `REQ-GOV-032`, whose diagnostics name "the file, line, defect"; read
  that way, the line is cited by number, and the echo concern applies
  equally to pre-existing report checks. It is not a defect of this delta
  and is noted for a later issue, not raised.
- Considered, not raised (Pass 0): the `Held added:` count and length
  bound has no failure clause of its own, but HN14's cases exit `1`
  through the grammar and key-not-added clauses and `REQ-GOV-033` covers
  a broken bound; a well-formed decision key naming another RFC has no
  `audit:reviews` control. Neither leaves a test oracle undecided.
- Prose nits routed to `doc-reviewer` (not findings): the Security table
  held row still says "`Held added:` entries" where the unit is now keys;
  the Held files bullet has a short line before "`Held added:` lines after
  a blank line"; `HELD-TEMPLATE.md:6-12` names only `audit:reviews` as the
  working-tree reader although `check:review` also reads it; the
  `docs/engineering/reviews/` comparison at RFC `:356-358` reads as if the
  two exemptions were the same; HN19's Proves column could add "via
  RFC-0040 REQ-GOV-096"; the plan's "active decision row" and "no other
  pull request removes or changes a row" drop or add scope; the plan's
  v1.4 entry overruns the wrap; held rows name `context-profiles.md`,
  `HELD-TEMPLATE.md`, `pr-body.ts` and `review-schema.ts` by file name
  instead of repo path (an author duty, editable since the rows are new).
- Lead for the RFC-0040 orchestrator, not an RFC-0000 finding:
  `REQ-GOV-096`'s orphan failure directs "rename it to its RFC's slug",
  which has no target when a deleting pull request keeps a held file.
- Observation for a later round or issue: the `Cc`, `Cf`, `Zl`, `Zp` rule
  admits variation selectors (U+FE00 to U+FE0F, U+E0100 to U+E01EF) and
  Hangul fillers, which can carry text invisible on GitHub.
- Out of scope, not raised: verdict forms of verification-only and capped
  rounds (#531), supplement sections cited as design (#558), the CSV
  removal and retired-CSV link rule (#526), test code and implementation.

## REV-0000-03: Consolidated findings

### Pass 0

None.

### Pass 1

None beyond `R4-COR-01`, merged under Pass 4.

### Pass 2

```text
[R4-COR-03] Pass 2 | docs/engineering/reviews/HELD-TEMPLATE.md:31, :41; rfcs/0000-rfc-process.md:353-356; docs/engineering/rfcs/0000-rfc-process-test-plan.md HP8 | Authority: REQ-GOV-035, REQ-GOV-020, P19, P25, R2-OBJ-01 Resolution condition
Finding: [ambiguity] [late-catch] The applied-file H1 "# RFC-<NNNN> Held applied: <Title>" reuses <Title>, which the template defines once, after the held fence, as "the RFC's title from its # RFC-<NNNN>: <Title> heading". Nothing says whether check:review and audit:reviews compare a committed applied file's title with the RFC's current heading. One test author compares it; then a later verdict-block amendment that retitles the RFC fails every committed applied file of that RFC, which "stays as committed" with no permitted repair, the failure class R2-OBJ-01 closed for slugs. Another checks only the H1 grammar. The number-only pairing sentence names number and path form, not title.
Evidence: HELD-TEMPLATE.md:31 sits under "## Held file"; :41 applied fence uses <Title>; :37-38 says the record "stays valid after the RFC is renamed or deleted", not retitled; HP8 covers rename and deletion only; HN6 (wrong H1) covers held files and HN7 only the held header on an applied file.
Resolution condition: HELD-TEMPLATE.md or the Held findings prose states that an applied file's <Title> is the RFC's title at the move and that the checks validate only the applied H1's grammar and RFC number, never comparing it with the RFC; HP8 adds a retitle of the fixture RFC on main with audit:reviews exit 0.
```

### Pass 3

None (see the dropped echo finding in `REV-0000-02`).

### Pass 4

```text
[R4-COR-01] Pass 4 (merged with Pass 1) | docs/engineering/rfcs/0000-rfc-process-test-plan.md:246-249 (TC-0000-03 environment paragraph); rfcs/0000-rfc-process.md:676-679 (Cutover and rollback of REQ-GOV-035); docs/engineering/rfcs/0000-rfc-process-held.md:14 (R3-REC-03 row) | Authority: P8, D65ce-039, RFC-0000 Proof tags, REQ-GOV-029
Finding: [ambiguity] The delta splits #525 into two pull requests: this one carries the RFC text and the RFC-0000 and RFC-0040 held files without any held check, and the checks bind only when the second one, which closes #525, merges (cutover :676-677; plan v1.4). The environment paragraph still names "the first such pull request is the one that seeds the held files of #525" as the pr.yml run of npm run ci:doc-review that proves REQ-GOV-035 [environment]. The first pull request that adds held rows is now this one, whose run has no held check, so the named evidence cannot exist; and with two pull requests seeding held files, "the one that seeds" has two readings. The held R3-REC-03 row, added by this pull request, would restate the premise when applied: it names "the seeding pull request as the HP9 and HP10 case", yet the closing pull request finds HELD-TEMPLATE.md at <mergeBase> and exercises neither HP9 nor HP10.
Evidence: test-plan :248-249; RFC :676-679 "The checks bind when the pull request that adds them, the one that closes #525, merges"; docs/plans/525-held-findings.md "Where the work stands"; held file :14 Change text.
Resolution condition: The environment paragraph names a pr.yml run that carries the held check, such as that of the pull request that closes #525 or the first pull request adding held rows after it merges, as the HP3 evidence; the R3-REC-03 row is rewritten to match (no HP9 or HP10 claim) or applied now instead of held. Both edits are allowed in this pull request: the row is not at <mergeBase>, and the paragraph is in RFC-0000's own files.

[R4-COR-02] Pass 4 | rfcs/0000-rfc-process.md:676-679 ("until then the reviewer of each pull request checks its held files, applied files and Held added: lines against HELD-TEMPLATE.md") | Authority: D40ff-008, D2432-008, P8, REQ-GOV-035
Finding: [ambiguity] The interim control the delta adds has no owner and no carrier. "The reviewer of each pull request" names no role, and a pull request that only adds held rows (the HP3 shape) changes no RFC file, so REQ-GOV-025 triggers no rfc-reviewer run. The doc-reviewer prompt and the pr-ship skill direct no check against HELD-TEMPLATE.md, and the rfc-reviewer prompt only accepts Held "when the held file holds that key", which proves presence, not conformance. A malformed row, or one whose key does not resolve, can therefore merge during the gap. Once merged it is a <mergeBase> row that only a verdict-block amendment may change, and when the closing pull request wires audit:reviews into npm run check, that row fails the closing pull request's own check.
Evidence: git grep at f3511837 over agents/, the six generated harness trees, .github/PULL_REQUEST_TEMPLATE.md, docs/plans/525-held-findings.md and the reference supplement finds no carrier for an interim held-file check; agents/skills/pr-ship/SKILL.md only names added rows on Held added:.
Resolution condition: The cutover bullet names the owner and the carrier of the interim check (for example, the calling session that adds rows checks every added row against HELD-TEMPLATE.md by hand until the closing pull request merges, stated in a named carrier), or states that no held rows are added other than by this pull request and the closing one until the checks bind.
```

### Observations (counted in no verdict field)

None raised (Round 4 raises only `OBJ` and `COR`, `D2f16-036`).

## REV-0000-04: Disposition Ledger

Audit of the author's Round 3 ledger (RFC-0000 table) against disk at the
pinned SHA. It covers every open ID with an allowed disposition, is
`P11`-clean, and every entry holds, so the ledger is `complete`. Each
`Held` key was checked against `docs/engineering/rfcs/0000-rfc-process-held.md`
and `HELD-TEMPLATE.md`: the file's H1, supplement link, status line and
table header are exact; it holds 7 rows, unique keys, codes matching each
key's finding (6 `RISK`, 1 `REC`); each key's report exists at the pin and
a line of its `REV-0000-03` section starts with `[<finding ID>]`; each
`Location` matches the path form with an anchor that is a real heading;
each `Change` is 129 to 180 characters with no `Cc`, `Cf`, `Zl` or `Zp`
code point, link, image or HTML tag. Entries closed in earlier rounds stay
closed and are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R2-OBJ-01` | `OBJ` | `Fixed`, verified | RFC :353-356 pairs held files, applied files and each `Location` with an RFC by number and path form, never by slug; `HELD-TEMPLATE.md:61`; HP11 keeps `0099-sample` Locations; HP8 adds a later rename and deletion on `main` with `audit:reviews` and `audit:refs` exit 0. The title case is new finding `R4-COR-03` |
| `R2-COR-02` | `COR` | `Fixed`, verified | Failure clause at RFC :169 reads "or if, when the held file holds rows at `<mergeBase>`, a pull request that `REQ-GOV-025` requires to record a verdict block leaves one of those rows"; HP10 no longer fires |
| `R2-COR-04` | `COR` | `Fixed`, verified | One block bullet :579-580 skips `Held added:` lines with a link to Hostile-input bounds :563-565; grammar sentence :312-313 names the block, the exemption line and `N/A`, matching `HELD-TEMPLATE.md:89-91` and the pull request template |
| `R2-COR-06` | `COR` | `Fixed`, verified | HP12 (deletion, three commands exit 0); HN19 (old-slug or kept held file, `governance:sync --check` exit 1 under RFC-0040 `REQ-GOV-096`); RFC :361-363 and `HELD-TEMPLATE.md:110` settle rows on a deleting pull request |
| `R2-COR-07` | `COR` | `Fixed`, verified | Row :169 names the governing copy per command and maps absent, unreadable, symbolic link, over bound and zero, several or unclosed fences to exit 2, as `REQ-GOV-032` does; `HELD-TEMPLATE.md:10-12`; HN15 (working tree) and HN18 (`<mergeBase>` blob of mode `120000`, over bound, fence) |
| `R2-COR-08` | `COR` | `Fixed`, verified | Held files bullet :551-553 rejects every General Category `Cc`, `Cf`, `Zl` or `Zp` code point (U+007F, U+2061 to U+2064 included); HN8 adds U+007F and U+2061; RFC-0040 restates the rule |
| `R3-COR-01` | `COR` | `Fixed`, verified | RFC :350-353 resolves keys at `<head>`, binds a report by file-name number, defines holding as a `REV-<NNNN>-03` line starting `[<finding ID>]`; row :169 cites it; HN16 ledger-only finding (exit 1); HP13 (exit 0) |
| `R3-COR-02` | `COR` | `Fixed`, verified | `HELD-TEMPLATE.md:64-69` lists the checked rules and marks the rest as author and reviewer duties; anchor form at :61; row :169 "a cell rule that the template marks as checked"; HN4, HN1, HN5 (`#Bad_Anchor`), HN8 control each checked rule |
| `R3-COR-03` | `COR` | `Fixed`, verified | `HELD-TEMPLATE.md:97-101` defines an entry as one key with a line grammar and failures; row :169 adds both failures; RFC :557-562 bounds 64 keys of at most 200 characters; HP14 (12 keys, 55-character stems, exit 0); HN14 |
| `R3-COR-04` | `COR` | `Fixed`, verified | `HELD-TEMPLATE.md:75-76`, `:84-85` and RFC :349 carry the verdict-block limit; a `git grep` finds every other active restatement scoped, the rest in committed immutable text (`D2f16-035`, past progress entries) |
| `R3-COR-05` | `COR` | `Fixed`, verified | RFC :356-358 cites RFC-0040 `REQ-GOV-096`, which exempts held files from the superseded, retired and Rejected checks of `REQ-GOV-087` under `check:refs` and `audit:refs`; HP8 adds `audit:refs` exit 0; `check:refs --strict` on both held files reports 0 blocking |
| `R3-COR-06` | `COR` | `Fixed`, verified | RFC :553-557: held or applied defects cite file and one-based row, `Key`/`Location` echoed only when grammar-valid and in bounds, `Change` never; row :169 permits the row citation; HN4, HN5, HN8 (Key with U+202E and U+001B, output holds neither) |
| `R2-RISK-01` | `RISK` | `Held`, verified | Held file row 1, key `0000-rfc-process-review-v1.14-2027-01-02-00-30 R2-RISK-01`; report line 153 starts `[R2-RISK-01]` inside `REV-0000-03` |
| `R1-RISK-09` | `RISK` | `Fixed`, verified | With `R2-COR-06`: HP12 and HN19 |
| `R1-RISK-10` | `RISK` | `Fixed`, verified | `HELD-TEMPLATE.md:16-18` drops the `## Supplements`-entry rule and no restatement remains; a `<mergeBase>` key named on `Held added:` is a key the pull request does not add (`HELD-TEMPLATE.md:100-101`, HN14) |
| `R3-RISK-01` | `RISK` | `Held`, verified | Row 2; key resolves; `Change` names `governance:sync`, accurate under the `REQ-GOV-096` orphan clause |
| `R3-RISK-02` | `RISK` | `Held`, verified | Row 3; key resolves; no applied file is committed, so the risk stays prospective |
| `R3-RISK-03` | `RISK` | `Held`, verified | Row 4; key resolves (report line 174); Location `#thresholds-and-residual-risks` resolves |
| `R3-RISK-04` | `RISK` | `Held`, verified | Row 5; key resolves (report line 180); Location `#security-and-privacy` resolves |
| `R3-RISK-05` | `RISK` | `Held`, verified | Row 6; key resolves (report line 196); Location `#rollout-and-rollback` resolves |
| `R3-REC-01` | `REC` | `Fixed`, verified | `REQ-GOV-032` in the row's extension list and the v1.14 `Versions:` entry; HP1, HP2 (`check:review` exit 0), HN2 (exit 1) |
| `R3-REC-02` | `REC` | `Fixed`, verified | The `Cf` rule rejects tag characters, U+00AD and U+180E; HN8 adds U+00AD and U+E0041 |
| `R3-REC-03` | `REC` | `Held`, verified | Row 7; key resolves (report line 202). The row is well formed, but its `Change` carries the premise that `R4-COR-01` corrects |
| `R3-REC-04` | `REC` | `Fixed`, verified | `agents/prompts/rfc-reviewer.md:151-154` and `agents/skills/rfc-reviewer/SKILL.md:242-244` direct the moved-row check; generated copies on all six harness trees match; prompt v2.9 records it |

## REV-0000-05: Verification evidence

- Pinned SHA
  `f351183734fa873a7d9056eb93011ee40a6d9ccad799b4e927f11d6f136149a1`
  (`git log`, clean `git status --porcelain` in the review worktree);
  `origin/main` and the merge base are `47112b73`.
- `git diff --stat 33244ebc..f3511837` (21 files) and the full delta over
  `rfcs/`, `HELD-TEMPLATE.md`, `docs/engineering/rfcs/`, the
  `rfc-reviewer` prompt and skill, the plan and `rfc-index.json`.
- History rewrite: `git diff --stat` and the content diff of
  `844fc60e..a2c858c6` over the RFC, reference and history supplements;
  Pass 2 compared `git diff --raw` over that range and `a11a2167..47112b73`
  and `git diff --stat origin/main..f3511837`.
- `git show origin/main:` on the `rfc-reviewer` skill and profile and
  `git diff origin/main` on the prompt (base copies per `REQ-HRN-181`).
- `RRR-TEMPLATE.md` and `HELD-TEMPLATE.md` read in full at the pin; the
  Round 3 report and the author's Round 3 ledger read in full.
- Orchestrator spot-checks with `git grep` at the pin: the `[R2-RISK-01]`
  line of the Round 2 report inside `REV-0000-03`; the environment
  paragraph (test plan :246-249); the cutover bullet (RFC :676-684);
  `HELD-TEMPLATE.md:31` and `:41`; the "naming the line" wording of HN6,
  `N4` and `N43`.
- Pass workers used `npm run --silent rfc -- 0` (`--section` "Rollout and
  rollback", "TC-0000-03"), `npm run --silent rfc -- 40 --req REQ-GOV-087`,
  `git grep` over the carriers and generated copies on six harness trees,
  `npm run --silent check:refs -- --strict` on both held files (0
  blocking, 0 warnings) and a read-only standard-library probe of the
  held file's rows against `HELD-TEMPLATE.md` (scratch only).
- `REQ-GOV-034`: all 39 distinct `D*` IDs cited in RFC-0000, its
  test-plan and reference supplements, `HELD-TEMPLATE.md` and the held
  file are rows of `git show f3511837:docs/decisions.md`.
- Written: this report only; the orchestrator and its pass workers changed
  no other repository file (a scratch brief and a probe script under the
  gitignored `.scratch/`). Validation: `npm run check:review` on this path,
  result reported to the calling session.
