# RFC-0000 Held: RFC-lite process

- Supplement to: [RFC-0000](../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative queue of accepted findings not yet applied

| Key | Code | Location | Change |
| --- | --- | --- | --- |
| 0000-rfc-process-review-v1.14-2027-01-02-00-30 R2-RISK-01 | RISK | rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Reviewer profile room: cite an open issue that owns the supplement move, give a revisit trigger, and point to the overflow row of `context-profiles.md` in place of a fixed figure |
| 0000-rfc-process-review-v1.14-2027-01-02-00-50 R3-RISK-01 | RISK | rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Held queue integrity: add that a held file added on `main` while a rename pull request is open keeps the old slug and fails `governance:sync` until the next verdict-block amendment |
| 0000-rfc-process-review-v1.14-2027-01-02-00-50 R3-RISK-02 | RISK | rfcs/0000-rfc-process.md#report-immutability | Extend the tightening rule to held and applied files: a `HELD-TEMPLATE.md` layout change ships alone, with a layout that every committed applied file passes |
| 0000-rfc-process-review-v1.14-2027-01-02-00-50 R3-RISK-03 | RISK | rfcs/0000-rfc-process.md#thresholds-and-residual-risks | Held queue integrity: add that no check stops a pull request from adding an applied file other than by moving the merge-base rows |
| 0000-rfc-process-review-v1.14-2027-01-02-00-50 R3-RISK-04 | RISK | rfcs/0000-rfc-process.md#security-and-privacy | Held row control: `ci:doc-review` reads `HELD-TEMPLATE.md` at the merge base and `audit:reviews` the working tree; record that a template change is judged by its own copy |
| 0000-rfc-process-review-v1.14-2027-01-02-00-50 R3-RISK-05 | RISK | rfcs/0000-rfc-process.md#rollout-and-rollback | Rollback of `REQ-GOV-035`: also revert the `Held added:` parser skip in `pr-body.ts` and `review-schema.ts`; the restoring pull request resolves keys of rows added in the gap |
| 0000-rfc-process-review-v1.14-2027-01-02-00-50 R3-REC-03 | REC | docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03 | Environment paragraph: name the seeding pull request as the HP9 and HP10 case, and cite a recorded failing run of the same job as proof that the held check ran |
