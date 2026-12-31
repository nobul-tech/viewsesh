# Dispositions of the quarantined `#357` pull requests

- Version: v1.0 (2026-12-31)
- Question: what each pull request numbered `#358` or `#384` to `#420`
  changed in governance, supersession, lifecycle or cross-entity records,
  which defects it carried, and where each change stands on `main`
  (`D8326-023`; the quarantine audit criterion of `#424`).
- Read: `main` at `8d750e93`, GitHub through `gh` and Git history through
  `git`, on 2026-12-31 between 16:55Z and 17:07Z.

## Method

Each number in the range was classified as a pull request or an issue
through the GitHub API (S1). For each pull request, the changed files came
from `gh pr view --json files` and from `git show --name-status` of its
squash commit (S1, S2). Added decision rows, principle versions, RFC files
and feature IDs came from the commit's diffs (S3). The state of those
records on `main` came from `docs/decisions.md`, `docs/features.json` and
the RFCs at `8d750e93` (S4 to S7, S11). The audit register in `#424`'s body
(S10) served as a lead, and every fact below was checked against S1 to S3.
Defects come from the ledger audit in `D2ffd-001`'s rationale (S4), from the
register, or from these checks. Statements marked "inference" are not
proved by a source.

Two dispositions recur. "Retired by `#460`" means `25bf8672` deleted all
six `357-*.csv` ledgers under `REQ-GOV-055` and archived the consolidation
plan to `docs/plans/completed/` (S8). "Checked" means the text stands on
`main`, where the `rfc-reviewer` round 2 recorded in `#460` passed the 42
numbered RFCs with zero objections, and `#485` (`be0779c3`) took
`audit:refs` from 296 blocking findings to 0 (S8, S9).

## Summary

- The range holds 38 numbers: 27 pull requests and 11 issues (S1).
- Issues, not pull requests: `#385`, `#386`, `#387`, `#391`, `#392`,
  `#393`, `#399`, `#400`, `#401`, `#402` and `#403` (S1).
- Of the 27 pull requests, 24 merged, `#417` and `#419` closed unmerged,
  and `#394` is open (S1). Of the 24 merged, 23 changed a governance record
  and fall inside the audit boundary. `#395` and the three unmerged pull
  requests changed no record on `main`.
- The register lists 16 of those 23. The other seven are `#405`, `#410`,
  `#411`, `#413`, `#414`, `#416` and `#418`.
- Register corrections (S2): `#384` created `357-decisions.csv`,
  `357-impact.csv`, `357-replacements.csv` and `357-requirements.csv`;
  `#388` created `357-endpoints.csv`, `357-artifacts.csv` and
  `201-recovery.csv`. `#398` and `#412` changed no `357-*.csv` file.
  `#406` changed no CSV file; the `201-recovery.csv` backfill naming its
  commit landed in `#409` (S11).
- Two items stay open. `docs/engineering/201-recovery.csv` (`#388`, `#409`)
  is an issue-prefixed CSV still on `main` and cited by RFC-0014, RFC-0018
  to RFC-0020 and `rfcs/README.md`; `D2ffd-001` retires only the six
  `357-*` files (S4, S11). `F-GOV-001` (`#388`) stays `failing` with no
  tests, and its note leaves the remaining work with `#424` (S5).
- No feature added in the range is `passing` without listed tests:
  `F-RDR-002` is `passing` with two, and the rest are `failing` or
  `retired` (S5).

## Accepted RFC spot-check

On `main`, a single ledger's file name appears in `rfcs/` only twice (S11):
in the `historyRefs` row that `#396` added to Accepted RFC-0008, which now
reads "Superseded by REQ-BLD-234 (v1.37)" (S7), and in a dated entry of
Proposed RFC-0022's `## Sources`, also added by `#396` (S3). Every other
`357-` CSV mention in `rfcs/` is the `357-*.csv` glob, RFC-0040's brace list
of the six files or RFC-0041's pattern, each in text that retires the
ledgers or guards against them (S11). `#397`, which edited Accepted RFC-0001
to RFC-0004 and RFC-0013, added no `357-` path to any RFC (S3, S11).

## Dispositions

| PR | State and squash | Title (paraphrased) | Verified facts | Defects | Disposition |
| --- | --- | --- | --- | --- | --- |
| `#358` | merged `257a7795`, 2026-12-18 | Governance for context recovery and hook migration | Added `D2432-001` to `D2432-010`; principles v1.55 added P22 to P24 and rewrote P16 and P19; edited `docs/features.json`; no CSV file (S2, S3) | One of the ten rows was later replaced (S4) | Kept: nine rows active, the tenth carries a `superseded_by` cell naming `D2ffd-001`; principles since made standalone under `D2ffd-002` (S4). Checked |
| `#384` | merged `b3f705b9`, 2026-12-19 | Reconcile decisions, requirement coverage and outstanding proof | Added `Df9cf-001` to `Df9cf-062`, principles v1.56, `F-BLD-202` and `F-BLD-203`; created `357-baseline.md`, four `357-*.csv` ledgers and the consolidation plan (S2, S3) | The four ledgers carry `D2ffd-001`'s findings: no agent visibility, out-of-bounds pointers, drift and over 98% duplication (S4); the register misnames the files created (S2, S10) | Ledgers retired by `#460`; `357-baseline.md` kept as a historical snapshot (`D2ffd-001`); plan archived by `#460`; rows kept, three of 62 carry a `superseded_by` cell (S4, S8). Checked |
| `#388` | merged `275a7ba8`, 2026-12-19 | Consolidate the RFC process and trace replacement impacts | RFC-0000 v1.2 with fifteen `REQ-GOV` rows and `F-GOV-001`; edited RFC-0005, 0008, 0013, 0015 and 0021; created `357-artifacts.csv`, `357-endpoints.csv` and `201-recovery.csv`; edited the other ledgers, baseline and plan; principles v1.57; closed `#195` (S1, S2, S3, S12) | Ledger design without agent visibility or automated checks (S4, S10) | Ledgers retired by `#460`; ten of the fifteen rows read Superseded by successors in RFC-0040 (accepted under `D1062-002`) and RFC-0016, and one by `REQ-GOV-026` (S6); `F-GOV-001` open (S5); `201-recovery.csv` open (Summary) |
| `#389` | merged `4c6af032`, 2026-12-19 | Accept change delivery and define recovery through verified squash | Added `D0ea4-001` accepting RFC-0016 v1.4 and nine `F-DLV` features; edited RFC-0000, 0007, 0008, 0015, 0021 and all six ledgers; principles v1.58 (S2, S3) | Ledger entries (S10) | Ledger entries retired by `#460`; RFC-0016 Accepted at v1.11 under `D0ea4-001`, row active; the nine features `failing` (S4, S5, S11). Checked |
| `#390` | merged `29400c66`, 2026-12-19 | Record consolidation progress and session reading | Edited the consolidation plan only (S2) | Plan assumptions drawn from the ledgers (S10) | Plan archived to `docs/plans/completed/` by `#460` and kept as history (S8) |
| `#394` | open, not merged | Dependabot GitHub Actions update | One file, no governance record (S1) | none | Outside the audit boundary |
| `#395` | merged `3c012d2f`, 2026-12-25 | Dependabot `markdownlint-cli2` update | Two files, no governance record (S1, S2) | none | Outside the audit boundary |
| `#396` | merged `26028c4a`, 2026-12-21 | Repository architecture and supporting services RFCs | Added the `historyRefs` row to RFC-0008 naming `357-replacements.csv`; edited RFC-0021 and RFC-0022 and four supplements; added `F-BLD-220` and `F-API-001`; edited three ledgers and the plan (S2, S3) | A ledger path hard-coded into an Accepted requirement (S3, S10) | Ledger entries retired by `#460`; the row reads Superseded by `REQ-BLD-234` (S7); RFC-0022 keeps the name only in a dated source entry (S11). Checked |
| `#397` | merged `3a14a95d`, 2026-12-21 | Product architecture and evidence RFCs with five decisions | Added `D8326-001` to `D8326-005` and principles v1.59; edited RFC-0001 to 0004 and 0013, three ledgers and the plan; added no `357-` path to an RFC (S2, S3) | Ledger entries (S10) | Ledger entries retired by `#460`; five rows active (S4). Checked |
| `#398` | merged `0e75f277`, 2026-12-21 | Shared harness RFCs 0005, 0014 and 0017 | Edited RFC-0005, RFC-0014 and Proposed RFC-0017 and eleven supplements; added `F-HRN-153`, `F-HRN-170`, `F-HRN-173` and `F-HEN-013`; edited the plan; no ledger file (S2, S3) | The register lists ledger edits the commit does not hold (S2, S10) | Kept; RFC-0017 Proposed (S11). Checked |
| `#404` | merged `159d1ddf`, 2026-12-21 | Product capabilities RFCs and new RFC-0037 | Edited RFC-0004, 0006 and 0009 to 0012; authored RFC-0037; one supplement; added `F-MCP-001`; edited three ledgers and the plan (S2, S3) | Stale `F-*` citations (S10) | Ledger entries retired by `#460`; `audit:refs` now fails on stale `F-*` citations and reports 0 blocking findings (S9); RFC-0037 Proposed v1.1 (S11). Checked |
| `#405` | merged `ae1e2e63`, 2026-12-21 | Record `D8326-008` on retiring a handoff directory | Added `D8326-008` and principles v1.60 (S3) | none found | Kept; row active (S4) |
| `#406` | merged `9c3f6035`, 2026-12-21 | Recover and reconcile native harness RFCs | Recovered RFC-0018 to RFC-0020 and reconciled RFC-0023 with four supplements; edited the plan; no CSV file (S2, S3) | The register places `201-recovery.csv` joins here; they landed in `#409` (S2, S11) | Kept; the four RFCs stay Proposed for `rfc-reviewer` acceptance review (S10, S11). Checked |
| `#407` | merged `dc0a9062`, 2026-12-21 | Individual hook RFCs 0024 to 0035 and diagrams | Authored RFC-0024 to RFC-0035 with twelve supplements; edited the plan; 19 added lines cite `F-HRN-007` or session RFI IDs (S2, S3) | Stale feature and session RFI citations (S3, S10) | Hook RFCs on `main` cite no `F-HRN-007` (S11) and `audit:refs` reports 0 blocking (S9); RFC-0032 since Rejected under `D2ffd-002` (S11). Checked |
| `#408` | merged `2efcf6b8`, 2026-12-21 | Align agent guides, rules, profiles, prompts and skills | Edited 91 files, 29 of them `AGENTS.md` or under `agents/`, and the plan (S1, S2) | No guide mentioned the governance ledgers (S10) | Replaced by `#460`, the first commit to name `active-decisions.md` in `AGENTS.md`; on `main`, `AGENTS.md` and ten `agents/` files name it, `governance:sync` or `audit:refs` (S11) |
| `#409` | merged `315e94bf`, 2026-12-21 | Independent reconciliation and roadmap | Added `D8326-006`, `D8326-007` and `D8326-009` to `D8326-012`; principles v1.61; edited RFC-0013; created `357-consolidation-report.md`; backfilled `201-recovery.csv`; edited the plan (S2, S3) | Reconciled against the unverified ledger model and left eight amendment endpoints undated (S10) | Report kept as a historical snapshot (`D2ffd-001`); RFC-0000 `REQ-GOV-027` dates the eight endpoints by squash-merge time (S6); one row carries a `superseded_by` cell naming `D1062-006`, the rest active (S4) |
| `#410` | merged `185f2be1`, 2026-12-21 | Implement the RFC-0036 reader and supplement guard | Edited RFC-0036; added `F-RDR-002` (S3) | none found | Kept; `F-RDR-002` `passing` with two listed tests; RFC-0036 Proposed v1.4 after `#460` (S5, S8, S11) |
| `#411` | merged `9ce4f4a7`, 2026-12-21 | Automated progress log rotation (`#241`) | Rewrote one feature `note`; no ID or status change (S3) | none found | Kept |
| `#412` | merged `ab9c34c4`, 2026-12-21 | Harden context, add the research summary, split histories and tighten caps | Added `D8326-013` to `D8326-015`; created `docs/decisions-history.md`; principles v1.62; edited RFC-0001, RFC-0002, eight `agents/` files and the plan; no ledger file (S2, S3) | The register lists ledger edits the commit does not hold (S2, S10) | Kept; rows active (S4) |
| `#413` | merged `40d1fcf7`, 2026-12-21 | Propose RFC-0038 on test-driven development and verification | Authored RFC-0038 with four supplements and four `F-TDD` features (S3) | Sibling with legacy citations (S10) | RFC-0038 Rejected under `D1062-006` (S4, S11); `#460` retired its four features (S5, S8) |
| `#414` | merged `227a8af4`, 2026-12-22 | Codify `D8326-015` in RFC-0028 and RFC-0029 | Edited RFC-0028, RFC-0029 and two supplements (S3) | none found | Kept; both Proposed (S11). Checked |
| `#415` | merged `a7056f20`, 2026-12-22 | Lean RFCs, supplements and RFC-0000 v1.4 | RFC-0000 v1.4; edited RFC-0005, RFC-0021 and four supplements; added one replacement, three endpoint and five artifact rows to three ledgers; edited `docs/features.json` (S2, S3) | The ledger rows (S10) | Ledger rows retired by `#460`; RFC-0000 Accepted at v1.9 (S11). Checked |
| `#416` | merged `8aa546e9`, 2026-12-22 | Lean refactor of RFC-0005, 0008, 0012 and 0014 | Edited four RFCs and 21 supplements (S3) | none found | Kept. Checked |
| `#417` | closed, not merged, 2026-12-22 | First `rfc-reviewer` skill, agent and gate | 54 files, ledgers included, never merged (S1) | none on `main` | No effect on `main` |
| `#418` | merged `e7935921`, 2026-12-22 | Lean refactor of the remaining 30 RFCs | 110 files (the API lists the first 100), 30 RFCs and 77 supplements (S1, S2, S3) | Sibling with legacy citations (S10) | Kept; `audit:refs` 0 blocking (S9). Checked |
| `#419` | closed, not merged, 2026-12-22 | Second `rfc-reviewer` orchestrator attempt | 51 files, ledgers included, never merged (S1) | none on `main` | No effect on `main`; closed one minute before `#420` merged (inference: replaced by it) |
| `#420` | merged `55c84fb5`, 2026-12-22 | Redesign `rfc-reviewer` and its pull request gate | Added `D8326-016`, `D8326-017`, principles v1.63, `F-GOV-002` and `F-HRN-179`; edited RFC-0000, 0005 and 0015; added one replacement, three endpoint and five artifact rows to three ledgers (S2, S3) | The ledger rows (S10) | Ledger rows retired by `#460`; both decision rows active; both features `failing` with listed tests (S4, S5) |

## Sources

- S1: `gh api repos/nobul-tech/viewsesh/issues/<n>` and
  `gh pr view <n> -R nobul-tech/viewsesh --json number,state,title,mergeCommit,mergedAt,closedAt,url,files`
  for `#358` and `#384` to `#420`, 2026-12-31T16:55Z to 16:56Z.
- S2: `git show --name-status`, `--shortstat` and `--stat` of each squash
  commit listed above, 2026-12-31T16:56Z to 17:06Z.
- S3: `git show` diffs of `docs/decisions.md`, `docs/design-principles.md`,
  `rfcs/` and `docs/features.json` in each squash commit,
  2026-12-31T16:57Z to 17:06Z.
- S4: `docs/decisions.md` at `8d750e93`, rows `D8326-023` (line 447),
  `D2ffd-001` (line 455), `D2ffd-002` (line 456), `D1062-002` (line 462),
  `D1062-006` (line 466) and the `superseded_by` cells of the rows above.
- S5: `docs/features.json` at `8d750e93`.
- S6: `rfcs/0000-rfc-process.md` at `8d750e93`, lines 127 to 141 and 153.
- S7: `rfcs/0008-repository-build-release.md` at `8d750e93`, line 279.
- S8: `gh pr view 460 -R nobul-tech/viewsesh --json number,title,state,mergeCommit,mergedAt,body`,
  2026-12-31T16:57Z.
- S9: `gh pr view 485 -R nobul-tech/viewsesh --json number,title,state,mergeCommit,body`,
  2026-12-31T16:57Z.
- S10: `gh issue view 424 -R nobul-tech/viewsesh --json body`,
  2026-12-31T16:55Z.
- S11: `git ls-tree`, `git grep` and `git log -S active-decisions` on
  `origin/main` at `8d750e93`, and the `status:` lines of RFC-0000 to
  RFC-0004, 0008, 0013, 0016 to 0020, 0022 to 0024, 0028, 0029, 0031, 0032,
  0036 to 0038 and 0040 there, 2026-12-31T16:58Z to 17:07Z.
- S12: `gh issue view 195` and
  `gh pr view 388 --json closingIssuesReferences` on `nobul-tech/viewsesh`,
  2026-12-31T17:00Z.
