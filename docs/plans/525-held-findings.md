# Held review findings plan (#525)

This plan carries [#525][525] from the commander's decision to working held
files: one optional queue per RFC of accepted review findings that no pull
request has applied yet. The rulings live in [decisions.md](../decisions.md)
(`D2f16-035`, `D2f16-036`, `D2f16-032`); the requirements live in RFC-0000
`REQ-GOV-035` and RFC-0040 `REQ-GOV-095` and `REQ-GOV-096`, and the layout in
[HELD-TEMPLATE.md](../engineering/reviews/HELD-TEMPLATE.md). This plan holds
the sequence, the split of work and the open items. Move it to
`docs/plans/completed/` once [#525][525] closes (`REQ-PRC-100`, `D65ce-045`).

v1.4 (2027-01-02): splits the work into two pull requests, the first with
the RFC text, guides and the RFC-0000 and RFC-0040 held files from the
review, the second with the tests, checks and the other seeded queues; #517
has merged. v1.3 (2027-01-01): applies `D2f16-035` (no single-row
clearing, whole-queue application, applied files beside the review
reports, no ageing), records the rows and split of the phase-2 pull
request, and moves the retired-CSV link rule to [#526][526]. v1.2
(2026-12-31): points to `D2f16-035`, which supersedes `D2f16-031`, as the
governing rule. v1.1 (2026-12-31): doc review re-measures the reviewer
budget, keeps four of #524's five items on #524, and corrects the feature
and status-field wording. v1.0 (2026-12-31): first version, written with
the decision rows.

## Where the work stands

- The first pull request for [#525][525] adds RFC-0000 v1.14
  (`REQ-GOV-035`), RFC-0040 v1.15 (`REQ-GOV-095`, `REQ-GOV-096`),
  `HELD-TEMPLATE.md`, the `OBS` code in `RRR-TEMPLATE.md`, the guides on
  all harnesses, the pull request template line, design principles `P12`
  and `P16`, and the held files of RFC-0000 and RFC-0040 that hold the
  review's leftover findings. It is part of #525 and leaves `F-GOV-006`
  failing.
- The second pull request adds the failing requirement-named tests, their
  pre-implementation review, the checks and the other seeded queues, and
  closes [#525][525].
- [#517][517] merged as RFC-0000 v1.13; this work is v1.14.
- [#531][531] owns the verdict forms for verification-only and capped
  rounds, with the round caps of `D2f16-036`.
- [#558][558] owns supplement sections an RFC cites as design.
- [#526][526] deletes `docs/engineering/201-recovery.csv`, applies the
  queued RFC-0014, RFC-0018, RFC-0019 and RFC-0020 citation rows by
  amending those RFCs, and adds the retired-CSV link rule to RFC-0040 under
  a new requirement ID.

## Rules in force

| Point | Rule |
| --- | --- |
| What may be held | `REC`, `RISK` and `OBS` whose fix is a text-only edit of the RFC's own files that adds or changes no requirement row; `OBJ` and `COR` keep blocking |
| Who adds a row | The calling session of a review, or the author of a decision that queues an item; reviewers propose rows with a `Proposed held row:` line |
| Evidence | The key resolves to a finding of the row's code on the same RFC in a committed report, or, with code `REC`, to a `docs/decisions.md` row whose `Decision` cell names the RFC |
| Naming added rows | A `Held added: RFC-<NNNN>: <key>; <key>` line under `## RFC review` |
| Applying | The next amendment of the RFC, mechanical or not, applies every row held at its merge base and moves them to `docs/engineering/reviews/rfcs/<NNNN>-<slug>-held-applied-<YYYY>-<MM>-<DD>.md`; no other pull request removes or changes a row; one- or two-word wording fixes go to the queue instead of their own pull request |
| Cap | 12 rows per RFC; at the cap the calling session sends further findings to an issue or applies the queue by amending the RFC |
| Ageing | None (`D2f16-035`) |
| Code or tests | An issue, with no held row beside it (`P16`) |

## Steps

1. RFC text and review (first pull request): done when both RFCs pass a
   synchronized `rfc-reviewer` round within the `D2f16-036` limits. The
   remaining steps belong to the second pull request.
2. Failing requirement-named tests in
   `tools/repo-check/test/held-files.test.ts`,
   `tools/md-lint/test/pr-review-held.test.ts`,
   `tools/governance/test/rfc-reader-held.test.ts`,
   `tools/governance/test/governance-sync-held.test.ts` and
   `tools/repo-check/test/doc-refs-held.test.ts`, then a pre-implementation
   review (`REQ-PRC-134`).
3. Implementation in `review-schema.ts`, `review-reports.ts`,
   `pr-review-check.ts`, `rfc-reader.ts`, `governance-sync.ts`,
   `doc-refs.ts` and `lint:dupes`.
4. Seeded held files, each row checked to be a text-only edit of its RFC.
5. Features, progress, `npm run check`, `npm run pr:preflight` and the pull
   request.

## Seeded queues

| RFC | Rows | Source |
| --- | --- | --- |
| RFC-0014, RFC-0018, RFC-0019, RFC-0020 | The `## Sources` citation of `201-recovery.csv` | `D2f16-032` |
| RFC-0005 | [#524][524] item 2 (the T16 residual-risk wording), once checked text-only | Round 6 report on #426 |
| Others | Accepted findings of committed reports that are text-only and still unapplied, such as the deferred findings of the [#528 plan](completed/528-soft-budgets.md) and the queued RFC-0044 round 3 findings of [#546][546] | `docs/engineering/reviews/rfcs/` |

Items 1, 3, 4 and 5 of #524 need code, a requirement row or files outside
an RFC, so they stay on #524.

[517]: https://github.com/nobul-tech/viewsesh/issues/517
[524]: https://github.com/nobul-tech/viewsesh/issues/524
[525]: https://github.com/nobul-tech/viewsesh/issues/525
[526]: https://github.com/nobul-tech/viewsesh/issues/526
[531]: https://github.com/nobul-tech/viewsesh/issues/531
[546]: https://github.com/nobul-tech/viewsesh/issues/546
[558]: https://github.com/nobul-tech/viewsesh/issues/558
