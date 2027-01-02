# RFC-0000 Review: RFC-lite process (v1.14)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0000-rfc-process.md at 16dcafd063f9fbbb7674bbe069c449164761f18fac4240f9cd97c9b34e21ced5 (Round 4 delta 1488b3b6..16dcafd0, #525)
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 18 (18 resolved, 0 unresolved)
RECOMMENDATIONS: 20 (20 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 the R4-COR-02 fix narrows the interim hand check to added rows, so an applied file or held-file change made by a verdict-block amendment of RFC-0000 or RFC-0040 before the closing pull request of #525 merges has no owner or carrier; Round 5 ceiling reached with this finding open
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/reviews/HELD-TEMPLATE.md, docs/engineering/reviews/RRR-TEMPLATE.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/rfcs/0000-rfc-process-reference.md, docs/engineering/rfcs/0000-rfc-process-held.md, docs/plans/525-held-findings.md, agents/skills/pr-ship/SKILL.md, agents/prompts/rfc-reviewer.md, agents/prompts/rfc-writer.md, rfcs/AGENTS.md and generated copies at 16dcafd0; delta 1488b3b6..16dcafd0 (eb6e4d2f, 16dcafd0; ea63fff6 and e726b00f reverted by 453e5d21, not in the record); base origin/main 47112b73; docs/decisions.md D2f16-026, D2f16-035, D2f16-036, D2f16-041 and 40 further cited D* rows at 16dcafd0 (REQ-GOV-034 check passed, 44 of 44); Round 4 report 0000-rfc-process-review-v1.14-2027-01-02-01-20 and the author's Round 4 Disposition Ledger; issues #525 and #531 as pinned; npm run agents:sync -- --check clean
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-01-55.md
```

Round 5 of the synchronized review of the first #525 pull request, the
finite ceiling of `REQ-GOV-023`. The Round 4 delta meets the resolution
condition of each of the three Round 4 corrections, and the ledger is
complete. One new correction remains, caused by the text that answered
`R4-COR-02`: the interim hand check before the held checks bind now covers
only added rows, where the Round 4 text also covered applied files. #531
plans a verdict-block amendment of RFC-0000 in the same window, and such an
amendment must now create an applied file that stays as committed.

Round limits (`D2f16-036`): this round raised only `OBJ` and `COR`; the
`RISKS:` and `RECOMMENDATIONS:` figures repeat the earlier counts as
resolved. Under `REQ-GOV-023`, `openTotal` went 35, 22, 24, 3 and now 1.
The last two transitions decrease strictly, so the two-transition halt
does not fire, and no Round 4 ID stays open at Round `origin + 2`. The
review has reached `Round 5` with one open finding, so it halts with
`needs-author` under the finite ceiling. The round has zero objections,
so `D2f16-026` is available: the session commander may rule
`R5-COR-01`, the author applies exactly that ruling, and one
verification-only review checks it; `D2f16-041` then governs the closure
record. Suggested ruling: option (a) of the resolution condition, the
smallest text change.

## REV-0000-02: Subagent dispatch and consolidation

- Pinned SHA:
  `16dcafd063f9fbbb7674bbe069c449164761f18fac4240f9cd97c9b34e21ced5`, the
  worktree HEAD with a clean tracked tree; `origin/main` and the merge base
  are `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`.
  The delta under review is `1488b3b6..16dcafd0` (the Round 4 report
  commit to the pin). Within it, `ea63fff6` and `e726b00f` added
  verification-only reports and closure records under a ruling the session
  commander withdrew, and `453e5d21` reverts them; they are not part of the
  record. `eb6e4d2f`'s message calls its fixes ruled; they are the author's
  Round 4 answers and were reviewed as such. No history rewrite since
  Round 4.
- Base copies: the branch changes `agents/prompts/rfc-reviewer.md` and
  `agents/skills/rfc-reviewer/SKILL.md`, so this run followed the
  `origin/main` copies of the prompt, skill and profile (`REQ-HRN-181`).
- Dispatch: Pass 0 ran first as an isolated read-only `general-purpose`
  worker (Claude Code runtime note) and found nothing blocking, so Passes
  1 to 4 ran in parallel as four isolated read-only workers, each verifying
  its pass's ledger entries and reviewing the delta. 5 dispatched, 5
  completed, 0 retries.
- Raw new blockers: Pass 0 none; Pass 1 none; Pass 2 none; Pass 3 1 `COR`;
  Pass 4 2 `COR` (3 raw).
- Merged: Pass 3's and Pass 4's interim-check findings into `R5-COR-01`.
  The orchestrator confirmed the narrowing against the Round 4 text of the
  cutover bullet and confirmed from the pinned #531 text that #531 plans an
  RFC-0000 amendment with a verdict block and is not ordered after the
  closing pull request (`docs/plans/525-held-findings.md` "Where the work
  stands").
- Demoted, not raised: Pass 4's finding that `HELD-TEMPLATE.md:53-55`
  ("the checks validate only the applied file's H1 grammar and RFC
  number") has no negative control for an applied H1 naming another RFC
  number. The number pairing predates the delta (RFC :354-356, verified
  under `R2-OBJ-01` in Round 4); the sentence the delta adds settles the
  title question of `R4-COR-03` and adds no failure clause. The layout
  failure clause already has negative controls (HN6 for held files, HN7
  for a held header on an applied file), and a mismatched number breaks
  the layout under every reading, so two test authors agree on the
  expected exit. Passes 0 and 2 independently judged it non-blocking. It
  is a non-blocking coverage point for the calling session to hold or
  route: add to HN7 an applied file `0099-sample-held-applied-...` whose
  H1 names RFC-0098, expecting exit `1`.
- Non-blocking notes for the calling session (not findings):
  - The environment paragraph (test plan :247-250) names the first pull
    request that adds held rows after the closing merge, which may not
    have HP3's shape (no RFC file change, `N/A`); the rewritten held row
    `R3-REC-03` dropped the "name the case it exercises" part of its
    finding's resolution condition (Passes 1 and 4).
  - `HELD-TEMPLATE.md:54` "the RFC's title at the move" does not say
    `<head>` or `<mergeBase>` when the same pull request retitles the RFC;
    the checks never compare the title, so no oracle depends on it
    (Pass 2).
  - RFC :346-350 calls the rows an amending pull request adds "its
    non-blocking findings still open after round 3", narrower than the
    `REQ-GOV-035` row, which admits any named added row; unchanged in
    meaning from Round 4 (Pass 1).
  - The two "until `#525` closes" clauses (RFC :677-679, pr-ship step 4)
    go stale when the closing pull request merges; that pull request or
    the plan's done criteria should remove them (Pass 1).
  - The applied-file H1 title is outside the `Cc`, `Cf`, `Zl`, `Zp`
    bound of "Hostile-input bounds" (Pass 3; low risk, the title comes
    from a reviewed RFC heading).
  - `RRR-TEMPLATE.md` step 7 names applied files under `rfcs/` but not
    held files under `docs/engineering/rfcs/`, which `audit:reviews` also
    checks (Pass 2; wording only).
- Prose nits routed to `doc-reviewer` (not findings):
  `docs/engineering/rfcs/0000-rfc-process-reference.md:190-191` overruns
  the 80-character wrap (Passes 0, 1 and 4); the plan's "Rules in force"
  table does not mention the interim hand check (Pass 4).
- Verified clean: the rewritten `R3-REC-03` row matches its cited finding
  (Round 3 report line 202), is about 148 characters of printable ASCII
  with no link, image or HTML (Pass 3); the "or open it directly"
  additions match RFC :368-369; the pr-ship link-to-name changes cite
  permanent IDs; the Hostile-input bounds and held-queue integrity text
  changed only in wrapping; added lines are `P11`-clean; `npm run
  agents:sync -- --check` reports every generated tree in step with its
  source.
- Out of scope, not raised: verdict forms of verification-only and capped
  rounds (#531), supplement sections cited as design (#558), the CSV
  removal and retired-CSV link rule (#526), test code and implementation,
  and RFC-0040-only points (the RFC-0040 orchestrator's).

## REV-0000-03: Consolidated findings

### Pass 0

None.

### Pass 1

None.

### Pass 2

None (see the demoted coverage point in `REV-0000-02`).

### Pass 3

None beyond `R5-COR-01`, merged under Pass 4.

### Pass 4

```text
[R5-COR-01] Pass 4 (merged with Pass 3) | rfcs/0000-rfc-process.md:676-680 (Cutover and rollback of REQ-GOV-035); agents/skills/pr-ship/SKILL.md:31-34 (step 4) and its generated copies | Authority: REQ-GOV-035, D40ff-008, D2432-008, P8, R4-COR-02
Finding: [ambiguity] The answer to R4-COR-02 narrowed the subjects of the interim control. At 1488b3b6 the cutover bullet read "until then the reviewer of each pull request checks its held files, applied files and Held added: lines against HELD-TEMPLATE.md"; at the pin it reads "until then the calling session that adds held rows checks each row against HELD-TEMPLATE.md by hand, as step 4 of agents/skills/pr-ship/SKILL.md directs", and step 4 covers only added rows. Once this pull request merges, RFC-0000 and RFC-0040 hold rows at <mergeBase>, so any verdict-block amendment of either RFC before the closing pull request of #525 merges must move them into a new applied file and shrink or delete the held file (REQ-GOV-035 row :169). #531 plans exactly such an RFC-0000 amendment and is not ordered after the closing pull request. In that gap no owner or carrier checks the applied file's name, H1, header lines and layout, the move of every <mergeBase> row, or the deletion of an emptied held file against HELD-TEMPLATE.md; the rfc-reviewer moved-row check (RFC :792-794) compares each row's Change with the diff, not the file layout. An applied file stays as committed, and Report immutability's repair rule covers reports only, so a malformed applied file merged in the gap fails npm run audit:reviews in the closing pull request's own npm run check with no permitted repair: the failure R4-COR-02 named for rows, now for applied files.
Evidence: rfcs/0000-rfc-process.md:676-680 at 16dcafd0 and :677-679 at 1488b3b6 as quoted; agents/skills/pr-ship/SKILL.md:31-34 "Name added held rows on Held added: under ## RFC review and, until #525 closes, check each against docs/engineering/reviews/HELD-TEMPLATE.md by hand"; REQ-GOV-035 row :169 "a new applied file ... which stays as committed"; #531 body "Coordinates with: #525 — the same RFC-0000 amendment window"; docs/plans/525-held-findings.md:37-38 orders nothing after the closing pull request; git grep at the pin over agents/, REVIEW.md and .github/PULL_REQUEST_TEMPLATE.md finds no other interim carrier.
Resolution condition: One of: (a) the cutover bullet and pr-ship step 4 (or rfc-writer step 7 for the amending session), with the same "until #525 closes" bound, name the owner who checks by hand against HELD-TEMPLATE.md each applied file and each new or changed held file a pull request adds, and the move of the <mergeBase> rows; or (b) the cutover bullet states that no pull request adds an applied file (no verdict-block amendment of an RFC with a held file) until the closing pull request merges, names who holds such a merge, and docs/plans/525-held-findings.md orders #531 accordingly; or (c) the bullet names a repair for an applied file that fails the checks at cutover.
```

## REV-0000-04: Disposition Ledger

Audit of the author's Round 4 ledger (RFC-0000 table) against disk at the
pinned SHA. It covers every open ID with an allowed disposition, is
`P11`-clean, and every entry meets its resolution condition, so the ledger
is `complete`. The doc-review fixes in `16dcafd0` carry no finding ID and
were reviewed as part of the delta. Entries closed in earlier rounds stay
closed and are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R4-COR-01` | `COR` | `Fixed`, verified | `eb6e4d2f`: test plan :247-250 names the `pr.yml` run of the first pull request that adds held rows after the closing pull request of `#525` merges, a run that carries the held check, with one reading; held row `R3-REC-03` (`0000-rfc-process-held.md:14`, not at `<mergeBase>`) drops the HP9 and HP10 claim and still matches its finding; agrees with RFC :676-677 and the plan; no live restatement of "the one that seeds the held files" remains (Passes 1 and 4) |
| `R4-COR-02` | `COR` | `Fixed`, verified | `eb6e4d2f`: RFC :676-680 names the owner (the calling session that adds held rows) and the carrier (pr-ship step 4, `:31-34`, with its `.claude` and `.agents` copies); "until `#525` closes" matches the binding event. The narrowed subjects are new finding `R5-COR-01` |
| `R4-COR-03` | `COR` | `Fixed`, verified | `eb6e4d2f` and `16dcafd0`: `HELD-TEMPLATE.md:53-55` under `## Applied file` keeps the title at the move and checks only the H1 grammar and RFC number; HP8 (test plan :210) adds a retitle with exit `0`; no restatement compares the title with the current heading (Pass 2) |

## REV-0000-05: Verification evidence

- Pinned SHA
  `16dcafd063f9fbbb7674bbe069c449164761f18fac4240f9cd97c9b34e21ced5`
  (`git rev-parse HEAD`); `origin/main`
  `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`.
- `git diff --stat 1488b3b6..16dcafd0` (29 files) and the full delta,
  `docs/engineering/context-profiles.md` read as regenerated size figures.
- `git show origin/main:` on the `rfc-reviewer` skill, prompt and profile
  (base copies per `REQ-HRN-181`).
- `RRR-TEMPLATE.md` and `HELD-TEMPLATE.md` read in full at the pin; the
  Round 4 report and the author's Round 4 ledger read in full; the
  `[R3-REC-03]` block of the Round 3 report.
- `npm run --silent issue:view -- 525` and `-- 531` (pinned issue text);
  `docs/plans/525-held-findings.md` in full; RFC :336-371 and :668-689;
  `git grep` at the pin for the `D2f16-023`, `D2f16-026` and `D2f16-041`
  rows.
- Pass workers: `npm run --silent rfc -- 0` (`--req REQ-GOV-035`,
  `--section TC-0000-03`), `git grep` at the pin over the RFC-0000 files,
  the plan, `agents/`, `docs/features.json`, `docs/progress.md`,
  `REVIEW.md` and `.github/PULL_REQUEST_TEMPLATE.md`, `npm run --silent
  agents:sync -- --check` (clean), a non-ASCII and address scan of the
  added lines, and a read-only standard-library probe of cited `D*` IDs
  (scratch only).
- `REQ-GOV-034`: all 44 distinct `D*` IDs cited in RFC-0000, its
  supplements, `HELD-TEMPLATE.md` and the RFC-0000 held file are rows of
  `git show 16dcafd0:docs/decisions.md`.
- Written: this report only; the orchestrator and its pass workers changed
  no other repository file (a scratch brief and a probe script under the
  gitignored `.scratch/`). Validation: `npm run check:review` on this path,
  result reported to the calling session.
