# RFC-0007 Reference: Agent provenance attestation

- Supplement to: [RFC-0007](../../../rfcs/0007-agent-attestation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0007)

## REF-0007-01

Closed `gh pr merge --author-email` question archived from `RFC-0007`
(`v1.4`).

- Which address does GitHub accept as `gh pr merge --author-email`?
  Closed in v1.4: tested on 2026-12-09, GitHub refused the merging
  account's noreply address ("GraphQL: Invalid email address
  (mergePullRequest)") and did not merge. The commander designated
  `jose@nobul.tech` (D7141-104, D40ff-004), which GitHub accepts on CLI
  merges; GitHub web `COMMIT_MESSAGES` merges and `.github/workflows/merge.yml`
  (App token defaulting author to the pull request author, D40ff-009)
  bypass `--author-email` altogether. If GitHub refuses `jose@nobul.tech`
  or lands a commit under an unexpected author on CLI merge, the merging
  agent stops, reports the error, and merges no other way.
