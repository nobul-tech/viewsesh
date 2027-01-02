# RFC-0015 Version history: Agentic development process

- Supplement to: [RFC-0015](../../../rfcs/0015-agentic-development.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0015)

Archived `Versions:` entries (`v1.0` to `v1.15`, newest first) moved verbatim
from `RFC-0015` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.15 (2026-12-29, mission Mdc3a-001-rfcs-0014-0015-0016-cleanup, review
  after) applies `D1062-001`/`REQ-GOV-026` non-behavioral reference cleanup
  across active prose and retained Accepted `REQ-PRC-013` and `REQ-PRC-101`
  (keeping frozen `Superseded by` rows and all `REQ-PRC-*` IDs and behavior
  unchanged): replaces legacy `RFI` and turn-number shorthand citations with
  governing `D*` IDs, updates superseded `D7141-015`/`050`/`086`/`092`/`151`,
  `D40ff-002`, `REQ-BLD-044` and `REQ-PRC-012`/`018`/`103` citations to
  active successors, aligns frontmatter `target` (`v0.0`, `v0.1`, `v0.2`) and
  live `<mergeBase>` bot-exemption narrowing, and archives `v1.12` in
  `0015-agentic-development-history.md`.
- v1.14 (2026-12-28, M1062-010) adds `REQ-PRC-134` (`F-PRC-018`) and
  `### Verification` step 2 for pre-implementation independent adversarial
  test review on high-risk (`tier3`) or multi-requirement (`>= 2` `REQ-*`)
  executable changes (`D1062-006`) without adding PR template headings
  (`D2ffd-005`), and archives `v1.11` in `0015-agentic-development-history.md`.
- v1.13 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) updates
  `RFC-0040` to `Accepted` (`D1062-002`) and adds Accepted `RFC-0041`
  (`D1062-003`) and `RFC-0042` (`D1062-004`) to "Boundaries with other RFCs"
  (narrowing `RFC-0015`'s work-queue scope for `D2ffd-006` `rfi` retirement),
  adds the `P19` `<mergeBase>` bot-exemption narrowing note under Accepted
  `RFC-0040` (`REQ-GOV-063`, `REQ-GOV-092(6)`; zero normative changes), and
  archives `v1.10` in `0015-agentic-development-history.md`.
- v1.12 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) supersedes
  `REQ-PRC-104` with `REQ-PRC-133` aligning `docs/progress.md` rotation with
  `D8326-006` (`docs/progress-history/YYYY-MM.md`, latest three inline entries,
  zero day-count constraint, `v0.0`, `#241`), adds Proposed `RFC-0040` to
  "Boundaries with other RFCs", and notes
  `docs/engineering/357-replacements.csv` retirement under `D2ffd-001` (`S10`).
  Archives `v1.9` in `0015-agentic-development-history.md`.
- v1.11 (2026-12-22, mission M8326-037-rfc-reviewer-adversarial-redesign) marks
  `REQ-PRC-012` superseded by `RFC-0000` `REQ-GOV-023` (`D8326-016`, `P19`) and
  updates the review matrix for the CI-checked subagent-orchestrating
  `rfc-reviewer` convergence loop (`REQ-GOV-021` to `025`). Archives `v1.8` in
  `0015-agentic-development-history.md`.
- v1.10 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts
  completed process rollout items and the resolved parser question
  (`REF-0015-01`, `REF-0015-02`) plus the process test matrix (`TC-0015-01`) to
  companion supplements, archives `v1.0` to `v1.7` in `-history.md` and adds
  `## Supplements` (`D8326-004`, `D8326-010`, `D8326-014`). All 56 requirement
  rows (50 active, 6 superseded) stay unchanged.
- v1.9 (2026-12-19, mission 560b-4-engineering-delivery) replaces
  REQ-PRC-018, 020 and 103 with REQ-PRC-121, 122 and 123. Adds
  REQ-PRC-124 to 132 and cases for delegation, test authorship, evidence
  and recovery (#342, #344, #372). Links the Accepted delivery
  contract (D0ea4-001).
- v1.8 (2026-12-19, mission 6105-4-former-amendments) points to RFC-0000
  for the consolidated process and to the RFC index for `PRC` allocations
  (#195). Clarifies the review cap, RFC-0016's proposal status and pending
  amendments to REQ-PRC-018, 020 and 103. Separates the answered parser
  question from the two open questions. All requirement rows stay intact.
- v1.7 (2026-12-16, mission 2882-111-pr-title-contract) links
  the repair for a failed title or body check to RFC-0016 (D2882-044).
- v1.6 (2026-12-15, mission 2882, review after) extends governance checks to
  native Codex files under REQ-PRC-120 (D2882-024). Earlier rows retain their
  IDs.
- v1.5 (2026-12-14, mission 65ce-12-1-rfc-0016; renumbered from v1.3 and v1.4,
  which missions 65ce-17 and 65ce-28 hold): amends this RFC for
  [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md), the change
  delivery lifecycle (D65ce-019, D65ce-022 and D65ce-031). RFC-0016 REQ-DLV-040,
  with REQ-DLV-041 to 044, will supersede REQ-PRC-018 (D65ce-031) when RFC-0016
  is accepted; the acceptance pull request marks the row and its Test plan row,
  so REQ-PRC-018 binds until then (compliance check 65ce-12-1-6 round 2).
  "Boundaries with other RFCs" gains an RFC-0016 row, and this RFC's row hands
  the pull request body's headings and sections, the merge path and the worktree
  and branch lifecycle to RFC-0016. "Pull request metadata and bot exemptions"
  links RFC-0007 REQ-HRN-104 for the `Depends on:` and `Agent-Session:` grammar
  (REQ-PRC-001, REQ-PRC-002) and RFC-0016's pull request contract for the body's
  headings and sections (REQ-PRC-003, REQ-PRC-005), keeping REQ-PRC-001 to 005
  as frozen rows and the bot exemptions (design review round 1, NB7). "Review
  matrix and compliance verification" records verdicts in the body before
  opening and links RFC-0016 "Merging" for the merge path. "Delegation,
  worktrees, progress and handoff" links RFC-0016's worktree and branch
  lifecycle and counts a failed PR-body run under REQ-PRC-025 (REQ-DLV-005).
  RFC-0016 REQ-DLV-010 answers the first Unresolved question. No requirement
  changed; no new PRC ID. Doc review 65ce-12-1-5-docrev-rfc0015: spaced the
  table delimiter rows (MD060), stated the RFC-0007 grammar pointer once in
  "Pull request metadata and bot exemptions", matched the failed-run wording to
  REQ-DLV-005 and worded REQ-DLV-010's parser module as specified, not yet built
  (no requirement changed).
- v1.4 (2026-12-14, mission 65ce-28-decisions-queue-and-progress): adds
  "Work queue, progress citations and plans" (REQ-PRC-095 to 106): one
  queue of GitHub issues with a milestone per target version, cited by the
  progress log, plans and handoffs as issue number plus a one- to
  three-sentence condensed form, with no due dates (D65ce-045 to 050,
  D65ce-055). REQ-PRC-098, 100 and 101 supersede REQ-PRC-021, 022 and 027,
  whose Test plan rows give way to theirs; REQ-PRC-099 extends v1.3's
  progress-entry check. Design gains "Work queue" and updates "Delegation,
  worktrees, progress and handoff" and "Changes other documents need" to
  match; every table's separator row gains MD060 spacing (whitespace only,
  D7141-049).
- v1.3 (2026-12-13, mission 65ce-17-enforce-gates-now; by pull request,
  D7141-056): new requirements REQ-PRC-080 to 083 under "Progress entry
  format" and Design "Progress entry format check", with their Test plan
  rows: a check in `npm run check` and CI fails when the pull request
  bullets of the newest `docs/progress.md` entry break the D65ce-016 format
  (linked number, squash SHA once merged, one- or two-sentence overview),
  as D65ce-026 orders; no earlier requirement changed. Doc review
  65ce-17-r7-progress-docrev: reworded the Design lead, the CI case of
  "Squash SHA" (the repository test skips REQ-PRC-083 on a one-commit
  checkout) and the failure action (no requirement changed). Code review
  65ce-17-r5 and compliance review 65ce-17-r6: REQ-PRC-083 reads squash
  commits across merge parents, fails only a change that edits
  `docs/progress.md` (a notice otherwise), and is one sentence.
- v1.2 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions):
  updates "Bot exemptions" to record that automated `pin-bump` runs touch only
  JSON, version and workflow files under D717a-013, leaving REQ-PRC-011
  unchanged (RFC-0008 REQ-BLD-133; zero requirement changes). Doc review
  4dfd-15-docrev-rfc15: aligned "Bot exemptions" with `.github/bot-authors.json`
  (`dependabot[bot]` and `viewsesh-bot[bot]`), aligned the REQ-PRC-011 Test
  plan row with D717a-013 (zero bot `.md` edits by `pin-bump`), updated
  "Changes other documents need" for merged PR #85/#86/#88 changes and closed
  the resolved `agents/risk-tiers.json` question (no requirement changed).
- v1.1 (2026-12-12, mission 717a-17-accept-rfcs): reconciles REQ-PRC-001
  and REQ-PRC-002 (plus Design, Security and privacy, and Test plan) with
  Accepted RFC-0007 REQ-HRN-104 (unified `Depends on:` grammar with
  optional parenthetical status notes, and `Agent-Session:` accepting a
  UUID or >=16-char opaque token with optional trailing parenthetical
  mission note); aligns REQ-PRC-009 and REQ-PRC-026 with Accepted RFC-0005
  REQ-HRN-278 and `npm run ci:doc-review`; aligns repository-skill prose
  with D717a-005, D717a-006 and RFC-0005 REQ-HRN-284 (v0.0/v0.1 target
  versions instead of unversioned deferral); accepts this RFC under
  D7141-071 (D717a-011, review after) after design review
  `6c4f-1-designrev-rfc15` (round 1); all requirements are now frozen
  (D7141-041). Doc review 39bc-2-docrev-rfcs-b: updated "Amendments to
  RFC-0000", "Changes other documents need" and "Unresolved questions" for
  v1.1 acceptance, merged PR #58/#59/#60/#65/#79 changes and REQ-PRC-026's
  move from `ci:pr-metadata` to `ci:doc-review` (no requirement changed).
- v1.0 (2026-12-11, mission 40ff-13-rfc15-process): first version,
  formalizing binding agentic engineering practices with testable EARS
  requirements under the new `PRC` area (D40ff-003, D40ff-006, D40ff-007,
  D40ff-008, D40ff-010, D40ff-011), moving authority out of
  `docs/engineering/agentic-development.md` (now non-authoritative
  reference). Design review 6c4f-1-designrev-rfc15, round 1 (accept after
  fixes), applied: moved PR checks to `pr.yml` (`ci:pr-metadata`,
  `ci:pr-size`) with an unfiltered `pull_request` trigger for REQ-PRC-004
  (B1); aligned REQ-PRC-011 and bot exemptions with RFC-0005 REQ-HRN-016
  and RFC-0008 REQ-BLD-055 (B2); restricted REQ-PRC-002 to opaque tokens
  matching at least one commit trailer with full D40ff-008 failure
  handling (B3); split REQ-PRC-009 into behavioural compliance
  verification (with base-commit prompt protection) and deterministic CI
  gate REQ-PRC-026 (B4); reconciled REQ-PRC-016 with RFC-0005 REQ-HRN-061
  (B5) and REQ-PRC-024 with RFC-0008 REQ-BLD-097 (B6); structured
  `agents/risk-tiers.json` Tier-3 categories, precedence and default tier
  (B7); split session handoff into REQ-PRC-027 with test coverage (B8);
  applied NB1 to NB8 and N1 to N5. Doc review 6c4f-2-docrev-rfc15:
  updated D40ff-006, D40ff-010 and D40ff-011 turn provenance, aligned
  REQ-PRC-006 and REQ-PRC-013 Design section citations, disambiguated
  duplicate Design headings (MD024), replaced em-dashes with ASCII
  punctuation, tightened plain positive prose and aligned formatting
  consistency; no requirement changed.
