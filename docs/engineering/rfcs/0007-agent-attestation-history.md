# RFC-0007 Version history: Agent provenance attestation

- Supplement to: [RFC-0007](../../../rfcs/0007-agent-attestation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0007)

## Versions

- v1.8 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts
  attestation verification matrices (`TC-0007-01`, `TC-0007-02`, `TC-0007-03`)
  and the closed `--author-email` note (`REF-0007-01`) to companion
  supplements, archives `v1.0` to `v1.5` in `-history.md` and adds
  `## Supplements` (`D8326-004`, `D8326-010`, `D8326-014`). All 13 requirement
  rows stay unchanged.
- v1.7 (2026-12-19, mission 560b-4-engineering-delivery) separates
  assignment and commit evidence. Adds squash verification and recovery
  cases for #385. Keeps REQ-HRN-023, 102 and 105 unchanged.
- v1.6 (2026-12-13, mission 65ce-12-1-rfc-0016; by pull request,
  D7141-056): links
  [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md), which
  will govern the pull request body and the merge path once accepted
  (D65ce-019, recorded by mission 65ce-11). "Squash merges" links RFC-0016
  "Merging" and "Pull request contract" and names the CLI path's
  `--match-head-commit` as RFC-0016 REQ-DLV-032. "Pull request provenance
  metadata" records that REQ-HRN-104's grammar stays the one grammar for
  `Depends on:` and `Agent-Session:`, linked by RFC-0015 REQ-PRC-001 and
  REQ-PRC-002 and by RFC-0016, and states it as the shared check enforces
  it: the token characters `[A-Za-z0-9._-]`, the `+` list marker, notes
  without nested parentheses and RFC-0015 REQ-PRC-002's commit-trailer
  match. This settles the wording difference that research
  [65ce-7](../../research/65ce-7-pr-process.md), section 5, found
  between this RFC and RFC-0015, and replaces that section's two em-dashes
  with colons. No requirement changed. Doc review
  65ce-12-1-5-docrev-rfc0007, no requirement changed: table delimiter rows
  and code spans fixed for markdownlint (MD060, MD038).
- v1.5 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions; by
  pull request, D7141-056): REQ-HRN-100 is superseded by REQ-HRN-105 so
  `attest squash-body` accepts an allow-listed bot pull request carrying human
  `Signed-off-by` fix commits by one person (using that person's signed-off
  address and carrying distinct trailers, with D40ff-008 remedies; D717a-013,
  [717a-5](../../research/717a-5-age-gated-dep-updates.md)); updates
  "Squash merges" item 3 to `/merge` comment only with `viewsesh-bot` scoped
  to `contents: write` and `pull-requests: write` (removing `ready-to-merge`,
  D717a-012, D717a-015, RFC-0008 REQ-BLD-134 to 136), author rules,
  Motivation, Failure recovery and Test plan (hook-detection requirements
  shift to REQ-HRN-106 on). Doc review 4dfd-10-docrev-rfc7, no requirement
  changed: added v1.5 author entry, Motivation paragraph and D717a-015 note,
  and aligned Design exit-1/exit-2 recovery wording with REQ-HRN-105.
- v1.4 (2026-12-11, mission 40ff-11-rfc7-8-merge; by pull request, D7141-056):
  Option B multi-paragraph squash trailer checking, Antigravity adapter, pull
  request metadata provenance and `jose@nobul.tech` (D40ff-001 to 004,
  D40ff-008, D40ff-009). REQ-HRN-101 is superseded by REQ-HRN-102:
  `check-commit` reads valid trailer-block paragraphs anywhere in a commit body
  after the subject (supporting GitHub web `COMMIT_MESSAGES` squash merges),
  fails loudly on blank or title-only squash bodies for non-bot commits,
  accepts the merged pull request's author when `--author-login` matches a
  `"merge_app": true` entry in `.github/bot-authors.json` (for
  `.github/workflows/merge.yml`, D40ff-009, D7141-122), and prints the failure
  recovery steps ("Failure recovery", session commander's reading, review
  after; D40ff-008). New REQ-HRN-103 specifies the Antigravity (`agy` /
  `antigravity-app`) adapter in `tools/agent-hooks/src/attest/agy.ts` from
  research [40ff-1](../../research/40ff-1-agy-mech-mechanisms.md)
  (D40ff-001). New REQ-HRN-104 requires `Depends on:` and full
  `Agent-Session:` provenance in agent pull request bodies (D40ff-003).
  D7141-104 and D7141-077 wording updated for `jose@nobul.tech`
  (D40ff-004); Test plan rows and Unresolved questions updated (hook-detection
  requirements shift to REQ-HRN-105 on). Design review 7cbd-1-desrev-rfc7-8
  (round 1, accept after fixes) applied: B1 (`trailers` adds
  `pull-requests: read`; `--paginate` and `merged_at != null` on
  `commits/<sha>/pulls`), B4 (exact `Depends on:` / `Agent-Session:` grammar
  and RFC-0008 `pr-provenance` wiring), B5 (preserve allow-listed bot
  exemption on blank/title-only commits), B6 (`model` keeps full slug beside
  `effort`, `env` derivation, missing `ANTIGRAVITY_CONVERSATION_ID`,
  actionable recovery), N3 (`"merge_app": true` scope), N4 (stale REQ-BLD-054
  citation), N5 (PR-branch `ci:trailers` recovery) and N6 (App 2.0
  `SessionStart` confidence). Doc review 7cbd-2-docrev-rfc7, no requirement
  changed: wording, wrapping, heading level for "Pull request provenance
  metadata", App 2.0 `SessionStart` `rootConversationId` accuracy against
  40ff-1, and D40ff-004 cross-reference on D7141-077.
- v1.3 (2026-12-09, mission 7141-60-squash-merge): squash is the merge
  method (D7141-103). "Squash merges" gives the subject, the body and its
  trailer order, the author rules, the `squash-body` and `check-commit`
  commands, `--author`, `--author-login` and `--agent-email`. A squash
  commit of a pull request with any agent commit is authored by the
  merging account under the address the commander chose for it
  (D7141-104, amending D7141-065 for squash commits only), and
  `check-commit` checks such a commit's author by GitHub login. New
  REQ-HRN-100 (the squash commit's author) and REQ-HRN-101 (CI checks
  each commit that reaches `main`, in its push run). The mixed pull
  request question is closed by "Squash merges"; the `--author-email`
  question records that GitHub refused the noreply address; the hook
  question's requirements take REQ-HRN-102 on. Doc review 9615-6 (two
  rounds): wording of "Squash merges" and its Test plan rows.
- v1.2 (2026-12-09): commit identities (D7141-065). REQ-HRN-021 applies
  to the agent identity `info@nobul.tech`, REQ-HRN-022 exempts allow-listed
  bots, and CI checks only the commits a pull request adds (RFC-0008).
  People, the maintainer included, sign off under their own address, and
  no tracked file names a person's own address (D7141-077). After the
  independent design review be58-5: a squash commit's author follows its
  pull request's authors; the session values live per session in the
  common git directory, so worktrees made mid-session find them. Questions
  added on telling an agent's commit from a person's and on squash
  commits.
- v1.1 (2026-12-08): decision IDs renamed to `D7141-<nnn>` (D7141-051).
- v1.0 (2026-12-08): first version.
