# Held review findings plan (#525)

This plan carries [#525][525] from the commander's decision to working held
files: one optional queue per RFC of accepted review findings that no pull
request has applied yet. The rulings live in [decisions.md](../decisions.md)
(`D2f16-035`, `D2f16-032`); the requirements will live in RFC-0000 and
RFC-0040 once reviewed. This plan holds the sequence, the recommended
governance rules and the open items. Move it to `docs/plans/completed/` once
[#525][525] closes (`REQ-PRC-100`, `D65ce-045`).

v1.2 (2026-12-31): points to `D2f16-035`, which supersedes `D2f16-031`,
as the governing rule. v1.1 (2026-12-31): doc review re-measures the
reviewer budget, keeps four of #524's five items on #524, and corrects the
feature and status-field wording. v1.0 (2026-12-31): first version,
written with the decision rows.

## Where the work stands

- `D2f16-035`, which supersedes `D2f16-031`, governs the held file and
  wins wherever this plan differs from it (ageing, cap and clearing
  below); `D2f16-032` removes `docs/engineering/201-recovery.csv` with its
  RFC citation cleanup queued.
- [#525][525] tracks the rollout and is blocked by [#426][426], which
  persists the review reports that held rows point to. [#526][526] tracks
  the CSV removal and is blocked by [#525][525].
- [#524][524] lists five follow-ups from #426's last review round; it says
  they move into held files once the rule lands, but only item 2 is a
  text-only RFC edit (see [Seeded queues](#seeded-queues)).
- [#517][517] holds open RFC-0000 wording points, including when an RFC
  may cite a supplement section as part of its design.
- [#499][499] moves RFC-0008 bulk into supplements and frees room in the
  `rfc-reviewer` profile; #426 fits that profile only after it lands (see
  [Reviewer budget](#reviewer-budget)).

## Design

- **Held file.** `docs/engineering/rfcs/<NNNN>-<slug>-held.md`, a seventh
  supplement kind, present only while it has rows. It stays non-normative:
  it records queued intent and changes no requirement.
- **Normative home.** One new RFC-0000 row states what may be held, the cap,
  the keys, clearing and the failure actions, extending `REQ-GOV-017`,
  `REQ-GOV-022` and `REQ-GOV-024` under `P19` without editing their frozen
  rows. The row schema, the pull request lines and the ageing rule live once
  in a new governed template, `docs/engineering/reviews/HELD-TEMPLATE.md`, as
  `RRR-TEMPLATE.md` does for reports (`P17`).
- **Tooling home.** RFC-0040 owns `npm run rfc`, `npm run governance:sync`
  and `doc-refs.ts`, so the reader, index and link rules go there as new
  rows. The reader row narrows RFC-0000's unchanged-reader clause from #426
  under `P19`.
- **Observation code.** Reviewers record an out-of-scope point as
  `R<round>-OBS-<NN>`, which counts toward no verdict field. The calling
  session holds it, sends it to an issue or answers it before recording
  the pull request block.

## Governance rules

Each rule is the recommended answer. Rules marked "for the commander" wait
for a ruling; the rest follow from the decisions and repository rules.

| Point | Recommended rule |
| --- | --- |
| Who adds a row | The calling session, in the pull request that commits the finding's passing round, or the owner of a decision that queues items. Reviewers propose; they never write held files. |
| Evidence for a row | Its key resolves to a committed report holding that finding ID with code `REC`, `RISK` or `OBS`, or to a decision row that names the item; the adding pull request lists the key on a `Held added:` line under `## RFC review`. |
| What may be held | `REC`, `RISK` and `OBS` whose fix is a text-only edit of the RFC or its supplements. `OBJ` and `COR` block the verdict and never enter the file; a `Ruled` finding is applied, not held. |
| Cap | 12 rows per RFC. At the cap, `npm run audit:reviews` fails on a 13th row, so the session clears, moves or drops rows before adding. |
| Ageing (for the commander) | Any substantive amendment or frontmatter `status:` change of the RFC clears each row or keeps it on a `Held kept:` line with a reason, which `npm run ci:doc-review` checks. A row older than 90 days draws a warning from `npm run audit:reviews` without failing it, because a clock-based failure would turn CI red with no change. |
| Clearing and proof | The applying pull request deletes the row, names it on `Held cleared:`, and touches the row's location file; the gate matches deleted rows to named keys both ways. `Held dropped:` with a reason covers an obsolete row, and `Held moved: <key> -> #<n>` covers one that turns out to need code. |
| Code or tests | A finding that needs code, tests or files outside the RFC goes to an issue only, with no held row beside it, so each item keeps one home (`P16`, `P17`). |
| Failing features | Held rows never map to features. A failing feature still cites its tracking issue in `note` (`REQ-GOV-053`); a held finding that shows an unproved obligation becomes an issue. |
| Reading cost | Held files are read on demand. No profile lists them in full, and `npm run agents:sync` counts only an RFC's own file for `{rfc}` (`tools/agent-sync/src/sync.ts`), so they cost no fixed budget. `rfc-reviewer` reads the held file of the RFC under review when one exists. |
| Reader | `npm run rfc -- <N> --toc` lists the held file; `--held` prints its rows (plain or `--json`); the default header view adds one `Held: <n> rows` line when the file exists. |
| Review of held-file edits | Adding, clearing or dropping rows needs `doc-reviewer` and `npm run audit:reviews`, not an `rfc-reviewer` round; a change to `HELD-TEMPLATE.md` needs `## Compliance review`, as `RRR-TEMPLATE.md` does. |

## Reviewer budget

`rfc-reviewer` reads RFC-0000, its skill and `RRR-TEMPLATE.md` in full
beside the RFC under review, so every character added to those three costs
the same room for every RFC. The largest RFC, RFC-0008, sets the limit.

| State | Room beside RFC-0008 |
| --- | ---: |
| `main` at `ad0f0126` | 10,088 |
| #426's branch at `0c233041`, on its older base `be0779c3` | 1,422 |
| #426 replayed on `main` at `ad0f0126` | -31,102 |
| #426 at `0c233041` with #499's branch at `d93b37a1` | 3,030 |

RFC-0008 has grown by about 32,500 characters on `main` since #426's base,
so #426 passes `npm run agents:sync -- --check` only once #499 lands; #426
merges after #499. The drafted RFC-0000 text (version entry, the new row,
one design paragraph, a test-plan pointer and two link lines) measures about
2,300 characters, and the `OBS` code adds about 200 to `RRR-TEMPLATE.md`,
about 2,500 in all, which leaves about 500 characters spare. The plan to fit
it:

1. Keep the schema, pull request lines and ageing rule in
   `HELD-TEMPLATE.md` and the tooling rows in RFC-0040, both outside the
   fixed set, and keep the skill change to a pointer.
2. Start the RFC-0000 text after #499 merges, then run
   `npm run agents:sync -- --check` before the first review round.
3. If #499's merged text leaves less than 2,500 characters of room, move
   RFC-0000's `#### Rollout and rollback` (about 1,900 characters) to a
   `rollout` supplement in the same change; that needs the #517 ruling on
   supplement sections cited as design.

## Requirement IDs

Each ID is the next free `REQ-GOV` number in the RFC's reserved range as of
2026-12-31; verify it is free on `main` and on open branches before use.

| Number | RFC | Covers |
| --- | --- | --- |
| `035` | RFC-0000 | Held file, codes, cap, keys, clearing, failure actions |
| `095` | RFC-0040 | `npm run rfc` `--toc`, `--held`, header line |
| `096` | RFC-0040 | `governance:sync` index of held files and `doc-refs.ts` key checks |
| `097` | RFC-0040 | Archive links to the removed CSV, as for the retired ledgers |

## Steps after #426 merges

1. Re-read RFC-0000 and RFC-0040 at `main`, re-measure the budget, and
   confirm the IDs above are free.
2. An `rfc-writer` amends RFC-0000 and RFC-0040 and writes
   `HELD-TEMPLATE.md` and a `TC-0000-03` test-plan section of negative
   controls; one synchronized `rfc-reviewer` round covers both RFCs until it
   passes.
3. A test author commits failing requirement-named tests for each new row:
   `tools/repo-check/test/review-reports.test.ts`,
   `tools/md-lint/test/pr-review-gate.test.ts`,
   `tools/governance/test/rfc-reader.test.ts`,
   `tools/governance/test/governance-sync.test.ts` and
   `tools/repo-check/test/doc-refs.test.ts`. A separate reviewer audits
   them before any code (`REQ-PRC-134`).
4. An implementer adds the `held` kind to the `SUPPLEMENT_KINDS` lists in
   `governance-sync.ts` and `rfc-reader.ts`, the held-file checks to
   `review-reports.ts`, the `Held` lines to `pr-review-check.ts` and
   `pr:preflight`, `--held` and the header line to `rfc-reader.ts`, and the
   archive exemption for the removed CSV to `doc-refs.ts`.
5. Guides change through `agents/`: `rfc-writer` and `rfc-reviewer`
   prompts, the `rfc-reviewer` and `pr-ship` skills, and the RFC area rule;
   `npm run agents:sync` regenerates all five harnesses. The pull request
   template's `## RFC review` gains the `Held` lines, and `P16` in the
   design principles names held files as the narrow exception to the single
   issue queue.
6. Seed the held files (next section), then update #524 to point at them.
7. Update `docs/features.json` and `docs/progress.md`, pass `npm run check`
   and `npm run pr:preflight`, and open the pull request.
8. In a later pull request for [#526][526], apply RFC-0014's queued link
   change, update `rfcs/README.md`, delete the CSV and pass
   `npm run audit:refs`.

## Seeded queues

| RFC | Rows | Source |
| --- | --- | --- |
| RFC-0005 | #524 item 2 (the T16 residual-risk wording) | Round 6 report on #426 |
| RFC-0008 | #499 residual risks whose recorded disposition calls for a later text edit | #499's review reports |
| RFC-0014 | `## Sources` S3 link to the CSV | `D2f16-032` |
| RFC-0018 | `## Sources` S4 citation of the CSV | `D2f16-032` |
| RFC-0019 | `## Sources` S3 citation of the CSV | `D2f16-032` |
| RFC-0020 | `## Sources` S3 citation of the CSV | `D2f16-032` |
| Any | Recommendations recorded as `Deferred` in committed reports | `docs/engineering/reviews/rfcs/` |

Only item 2 of #524 is a text-only RFC edit. Items 1 and 5 need code or a
new requirement row, and items 3 and 4 edit `RRR-TEMPLATE.md` and the
reviews `README.md`, which are not RFC files, so those four stay on #524.
Residual risks already recorded in an RFC with owner and trigger stay there;
a held row would copy them.

## Pending the commander

- The ageing rule: clear or keep at each amendment, and a 90-day warning.
- Whether the RFC-0000 text joins #517's wording fixes in one amendment,
  which saves a review round and a version entry.
- Whether #524 item 5, a verdict form for verification-only rounds, joins
  the same amendment, since such rounds are where observations arise.
- The budget fallback in step 3 of the reviewer budget plan, if #499's
  merged text leaves less room than the drafted 2,500 characters.

[426]: https://github.com/nobul-tech/viewsesh/issues/426
[499]: https://github.com/nobul-tech/viewsesh/issues/499
[517]: https://github.com/nobul-tech/viewsesh/issues/517
[524]: https://github.com/nobul-tech/viewsesh/issues/524
[525]: https://github.com/nobul-tech/viewsesh/issues/525
[526]: https://github.com/nobul-tech/viewsesh/issues/526
