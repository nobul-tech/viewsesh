# RFC-0016 Version history: Change delivery lifecycle

- Supplement to: [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0016)

Archived `Versions:` entries (`v1.0` to `v1.9`, newest first) moved verbatim
from `RFC-0016` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.9 (2026-12-29, mission Mdc3a-001-rfcs-0014-0015-0016-cleanup, review
  after) applies `D1062-001`/`REQ-GOV-026` non-behavioral reference cleanup
  across active prose and retained Accepted `REQ-DLV-002`, `REQ-DLV-008`,
  `REQ-DLV-009` and `REQ-DLV-031` (zero behavioral or ID changes): replaces
  legacy `RFI` citations with governing `D*` IDs, updates superseded
  `D7141-086`/`092`, `D40ff-002`, `D8326-018`, `REQ-PRC-018` and
  `REQ-BLD-044` citations to active successors, replaces withdrawn
  `REQ-DLV-052` mentions with history pointers, rebases
  `357-rfc-consolidation.md` links to `docs/plans/completed/`, aligns
  `REQ-DLV-004` `<mergeBase>` bot-exemption narrowing to live tense, and
  archives `v1.6` in `0016-change-delivery-lifecycle-history.md`.
- v1.8 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) updates
  `RFC-0040` status references in Design from `Proposed` to `Accepted`
  (`D1062-002`; keeping `REQ-DLV-004` active until `#424` implements
  `REQ-GOV-063`), adds a `P19` interim-overlap note on maintenance item 19
  citing `D2ffd-006` and Accepted `RFC-0041` (`D1062-003`; zero normative
  changes), and archives `v1.5` in `0016-change-delivery-lifecycle-history.md`.
- v1.7 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) supersedes
  `REQ-DLV-060` with `REQ-DLV-065` keeping `## Decision rollout` conditional on
  `docs/decisions.md` edits without adding always-required PR template headings
  or retired `357-artifacts.csv` action IDs (reading `.github/bot-authors.json`
  from `<mergeBase>` across all `pr-metadata.ts` checks under `--range` and
  revoking bot exemption on governance or `.github/bot-authors.json` edits,
  permitting `None — <reason>` for zero-impact rulings, extending `pr-body.ts`
  `KNOWN_SECTIONS` with sanitized diagnostics; `D2ffd-001`, `D2ffd-005`),
  records the `P19` bot-exemption narrowing transition keeping `REQ-DLV-004`
  intact pending Proposed `RFC-0040` acceptance, removes the
  `357-artifacts.csv` preservation rule in "Changes other documents need",
  refreshes stale `REQ-PRC-012` to `REQ-GOV-023` and `REQ-PRC-104` to
  `REQ-PRC-133` in Design, adds an informative pointer to Proposed `RFC-0040`
  (`REQ-GOV-090` to `092`) and updates `TC-0016-01`/`02` (`S17`). Archives
  `v1.4` in `0016-change-delivery-lifecycle-history.md`.
- v1.6 (2026-12-22, missions M942c-001-rfc-and-governance and
  M942c-003-rfc-revision) adds `REQ-DLV-008` (lint-enforced `## Requirements`,
  `## Tests` and structured `## AI assistance` with `Harness:`, `Model:` and
  `Scope:`) and `REQ-DLV-009` (commit-trailer cross-check in `ci:pr-metadata` /
  `pr:preflight` and local `<git-common-dir>/agent-attestation/<id>.json` model
  cross-check in `pr:preflight`; `D8326-018`, `RFI 8326-23`), updates "Pull
  request contract", `EX-0016-01` and `TC-0016-01`/`02`, and archives the
  `2882-111` `v1.3` revision in `-history.md`. All 46 existing Accepted
  requirement rows stay unchanged.
- v1.5 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts
  the PR body skeleton (`EX-0016-01`), drift and RFI logs (`REF-0016-01`,
  `REF-0016-02`) and delivery test matrices (`TC-0016-01`, `TC-0016-02`) to
  typed supplements, archives `v1.0` through the `2882-101` `v1.3` revision in
  `-history.md` and adds `## Supplements` (`D8326-004`, `D8326-010`,
  `D8326-014`). All 46 Accepted requirement rows stay unchanged.
- v1.4 (2026-12-19, mission 560b-4-engineering-delivery) applies #236.
  Withdraws the unadopted REQ-DLV-052. Adds REQ-DLV-053 to 056, 063,
  064, 076, 081 and 082 for maintenance, audit, rollout, authorization
  and proof. Retains the first design review and earlier parser work.
  Accepted under D7141-071 (D0ea4-001). Execution remains separate.
- v1.3 revision (2026-12-16, mission 2882-111-pr-title-contract)
  distinguishes creation from edits under D2882-044. REQ-DLV-015
  adds edit pre-flight to the proposal. The hook, repair steps and tests
  follow the same [title checks](../../../rfcs/0016-change-delivery-lifecycle.md#title-checks).
  Implementation and evidence remain open in #314. Issue #236 retains v1.4
  and acceptance.
- v1.3 revision (2026-12-16, mission 2882-101-windows-and-delivery)
  records the workflow parity checks from missions 2882-97 and 2882-98.
  The proposal keeps v1.4 reserved for #236.
- v1.3 (2026-12-14, mission 65ce-12-2-pr-preflight, written by delegate
  65ce-12-2-22-rfc-features, revised 2026-12-15 by mission 2882-57)
  records the parser and pre-flight recovered from `45d0015` under
  D65ce-020 and mission 65ce-12's rulings C and D. The revision checks
  the selected checkout and unifies fence handling (issues #295 to #298).
  This RFC stays Proposed. REQ-DLV-013 states how the base option
  changes the default range. Design
  "Pre-flight, parser and hook": the pre-flight's failure output (each
  failing job's own lines, each prefixed `[<job>]`, then one summary line);
  the pass line and its skipped `dependency-gate`; `--head` in the default
  range; tokens and `GIT_*` variables withheld from the jobs; and REQ-DLV-014's
  parity check over every `npm run` job of `pr.yml` except `pr-ok`, which
  compares script and arguments, reports a run line it cannot parse, and
  runs in `npm run check` and as `--check-parity`. "Compliance block":
  fence lines end a block, so a block pasted inside a fenced code block
  counts. "Near match": one leading `-` or `+` list marker is removed
  first. Test plan: the rows of REQ-DLV-010, 013 and 014 name their test
  files. "Changes other documents need": `docs/features.json` gains
  F-DLV-001, F-DLV-003 and F-DLV-010 now. Issue #236's list
  (D65ce-038, 048, 049),
  planned as v1.3 before this entry took the number, becomes v1.4, and the
  Requirements lead and Design say so.
- v1.2 (2026-12-14, mission 65ce-12-1-rfc-0016): stays Proposed by the
  session commander's ruling, so a v1.3 can add D65ce-038, 048 and 049
  (recorded by mission 65ce-28) before acceptance under D7141-071 and
  D7141-056; one design review round (D7141-086, RFC-0015 REQ-PRC-012) is
  done and v1.1 applies its verdict, accept after fixes. No requirement's
  meaning changed. Doc review 65ce-12-1-5-docrev-rfc0016 (cosmetic:
  concision, wrapping, section names, nested parentheses in REQ-DLV-040's
  citation, "session RFI 65ce-10"). Compliance check 65ce-12-1-6 round 1
  (fixed): REQ-DLV-071 and 072 name the author's remedy; REQ-DLV-044
  cites the ruling made under D65ce-034; RFC-0021 linked; RFC-0008's
  amendment renumbered v1.26 after merging `main`; owners named for the
  `compliance-verifier.md` and `agentic-development.md` follow-ups.
  Compliance check round 2: RFC-0015 REQ-PRC-018 stays binding and
  unmarked until the pull request that accepts this RFC marks it
  superseded by REQ-DLV-040. Rounds 3 and 4: v0.0 as the default target
  of every follow-up, the Anthropic API skill item (D65ce-024), RFC-0015
  amendment renumbered v1.5, and a Requirements lead that marks the
  due-date clauses (REQ-DLV-052, REQ-DLV-060's `Due:` issues, the
  maintenance due date) as contradicting D65ce-048 and pending removal
  in v1.3, tracked by issue #236. Round 6 (RFC-0000 "Proof tags", rule
  RFC-8): `[environment]` beside the tags of REQ-DLV-013, 020, 021, 023,
  030 to 032, 041 to 043, 050 to 052, 061 and 070 to 074, whose subjects
  run as hooks, CI or scheduled jobs or real binaries, with their
  environment tests in the Test plan.
- v1.1 (2026-12-13, mission 65ce-12-1-rfc-0016): design review
  65ce-12-1-4-designrev-r1, round 1 (accept after fixes), applied by
  delegate 65ce-12-1-1-rfc16-writer; no ID changed. B1: REQ-DLV-061 and
  "Gate modes" cite RFC-0005 REQ-HRN-081 and 082 (superseding REQ-HRN-264
  and 262). B2: REQ-DLV-042 copies untracked files too, and REQ-DLV-051
  needs no untracked files outside `.scratch/`. B3: five issue-writing
  jobs, two in `gates.yml`; that open question is closed. B4: REQ-DLV-071
  runs only for pull requests from this repository. B5: the lifecycle
  terms and the reach check cite this RFC, research 65ce-7 and D65ce-029.
  NB1: `--head` sets the pre-flight range. NB2: the idle check covers the
  worktree's git directory, REQ-DLV-044 names REQ-DLV-051's exception, and
  manual removals take the lock. NB3: the local run reports names only.
  NB4: an RFC-0014 item. NB5: a refused exchange raises a commander RFI.
  NB6: API review output is read as data. NB7: "Fields" links RFC-0007.
  NB8, NB9, NB12, NB13: wording of REQ-DLV-001, 003, 040 and 051. NB10:
  every doc review form the code accepts, blocks anywhere in the body.
  NB11: the REQ-HRN-080 test rename. NB15: target versions per item.
- v1.0 (2026-12-13, mission 65ce-12-1-rfc-0016): first version, written by
  delegate 65ce-12-1-1-rfc16-writer. Declares the `DLV` area and writes the
  pull request contract (REQ-DLV-001 to 007), the shared parser, pre-flight
  and pull request hook (REQ-DLV-010 to 023), the merge path (REQ-DLV-030
  to 032), worktree and branch retirement superseding RFC-0015 REQ-PRC-018
  (REQ-DLV-040 to 044), scheduled maintenance (REQ-DLV-050 to 052),
  decision rollout and gate modes (REQ-DLV-060 to 062), the automated API
  review (REQ-DLV-070 to 075) and the Definition of Done (REQ-DLV-080); it
  answers the RFIs of research notes 65ce-7 and 65ce-9.
