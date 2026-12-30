# Engineering review records

Unified durable storage for repository review records (`D8efc-002`, `P17`,
[RFC-0000](../../../rfcs/0000-rfc-process.md) `REQ-GOV-030` to `033`). Shared
single-source review templates live directly in this directory so every
specification, prompt, skill, hook and linter references one canonical schema
without duplicating format definitions.

## Layout

| Path | Contents |
| --- | --- |
| `RRR-TEMPLATE.md` | Canonical single-source schema and template for persisted `rfc-reviewer` reports (`REQ-GOV-031`) |
| `rfcs/` | Persisted `rfc-reviewer` run reports (`<NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md`, UTC `HH-MM`, `REV-<NNNN>-<NN>` H2 IDs) |
| `compliance/` | Durable `compliance-verifier` review records (shared template planned) |
| `code/` | Durable `code-reviewer` review records (shared template planned) |
| `docs/` | Durable `doc-reviewer` review records (shared template planned) |

## Ownership and checks

- **Direct writes and commit ownership (`D8efc-002`, `RFC-0005`
  `REQ-HRN-183`):** Generated review agents across supported harnesses hold
  file-write permission to save review records directly under
  `docs/engineering/reviews/`, while leaving target RFC, code and tracked
  repository edits to authors and leaving `git add`, `git commit` and
  `git push` to the calling session or mission.
- **Validation (`D1062-001`, `REQ-GOV-032`):** Run
  `npm run check:review -- <path>` on each persisted RFC review record and
  `npm run audit:reviews` (wired into `npm run check`) for repo-wide
  validation. Both commands load the required section schema directly from
  [RRR-TEMPLATE.md](RRR-TEMPLATE.md).
- **Duplicate-sentence exemption (`D8efc-002`, `RFC-0005` `REQ-HRN-184`):**
  `npm run lint:dupes` exempts `docs/engineering/reviews/**` as dated review
  records.
- **RFC reader boundary (`D8efc-002`):** `tools/governance/src/rfc-reader.ts`
  (`npm run rfc`) remains unchanged because per-run review records are
  unbounded audit archives linked by exact path from pull requests rather than
  bounded active spec supplements.
