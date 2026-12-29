# RFC-0042 History: Hook — issue-preflight

- Supplement to: [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0042)

Archived `Versions:` entries (`v1.0` to `v1.1`, newest first) moved verbatim
from `RFC-0042` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.1 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves
  Round 1 `rfc-reviewer` findings: replaces `--issue` with positional
  `gh issue edit` targets plus `--help` and comma/URL/boolean handling, denies
  compound pre-write chains and `--attach`, mandates `readFileBounded` +
  `matchCredentialPath` + Windows reserved-device guards, adds repo-scope
  precedence and stdin/bounded-denial caps, moves logs to
  `<git-common-dir>/viewsesh/issue-preflight/` omitting foreign targets per
  `D65ce-071`/`D8326-015`, isolates `codex.ts` and unambiguous five-harness
  wire formats, aligns core `#425` and `#431` rollout and offline stub-`gh`
  evaluations, removes undefined observe mode and cleans provenance.
- v1.0 (2026-12-27, mission M2ffd-007-rfc0041-rfc0042-issue-governance) states
  the initial proposal for the single-purpose `issue-preflight` `PreToolUse`
  hook, five-harness shared core and native I/O adapters, GitHub MCP
  issue-mutation denies, inline pre-emission validation and compliance logging
  (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`, v0.0).
