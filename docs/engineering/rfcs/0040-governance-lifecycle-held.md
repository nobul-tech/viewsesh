# RFC-0040 Held: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative queue of accepted findings not yet applied

| Key | Code | Location | Change |
| --- | --- | --- | --- |
| 0040-governance-lifecycle-review-v1.15-2027-01-02-00-50 R1-RISK-02 | RISK | rfcs/0040-governance-lifecycle.md#security-and-privacy | Record the residual risk: `--held` skips the 12-row, 200-character and code rules, and `audit:reviews` runs only in local `npm run check` until #244; owner session commander |
| 0040-governance-lifecycle-review-v1.15-2027-01-02-00-50 R3-RISK-01 | RISK | rfcs/0040-governance-lifecycle.md#implementation-rollout-and-rollback-424 | Rollback of `REQ-GOV-095` and `REQ-GOV-096`: apply each held queue by a verdict-block amendment instead of deleting it, name a trigger and retests, and point Milestone 5 to it |
| 0040-governance-lifecycle-review-v1.15-2027-01-02-00-50 R3-REC-01 | REC | rfcs/0040-governance-lifecycle.md#rfc-reader-yaml-and-query-contract | State that the held-row parser drops a CR ending a line before the cell check, so a CRLF held file passes `--held` and `governance:sync` alike |
| 0040-governance-lifecycle-review-v1.15-2027-01-02-00-50 R3-REC-02 | REC | rfcs/0040-governance-lifecycle.md#alternatives | Record the lineage-syntax and per-line-waiver options for held-file citations and why the file-wide `REQ-GOV-096` exemption was kept |
| 0040-governance-lifecycle-review-v1.15-2027-01-02-00-50 R3-REC-03 | REC | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md#tc-0040-02 | In the `REQ-GOV-096` row, add a control: a superseded `REQ-*` ID in a non-held supplement such as `0099-sample-reference.md` makes `check:refs` exit 1 |
