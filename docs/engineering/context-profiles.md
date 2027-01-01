<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 351914 | 405000 | 53086 | none |
| `mission-commander` | 307758 | 450000 | 142242 | {brief}, {named} |
| `rfc-writer` | 568821 (max RFC) | 600000 | 31179 | {rfc}, {brief} |
| `rfc-reviewer` | 359531 (max RFC) | 360000 | 469 | {rfc} |
| `code-agent` | 355160 (max area) | 360000 | 4840 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55068 | 360000 | 304932 | {brief}, {named} |
| `issue-writer` | 73709 | 360000 | 286291 | {brief} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/progress.md`,
  `docs/features.json`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/active-decisions.md` | 207136 |
| `docs/engineering/rfc-summary.md` | 12277 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 68806 |
| `rfcs/README.md` | 19539 |

Read-in-full total: 351914 chars | Budget: 405000 chars | Room: 53086 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/progress.md`,
  `docs/features.json`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/active-decisions.md` | 207136 |
| `docs/engineering/rfc-summary.md` | 12277 |
| `rfcs/0000-rfc-process.md` | 68806 |
| `rfcs/README.md` | 19539 |

Read-in-full total: 307758 chars | Budget: 450000 chars | Room: 142242 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68806 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19539 |
| `docs/engineering/active-decisions.md` | 207136 |
| `docs/engineering/rfc-summary.md` | 12277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 312151 | 600000 | 287849 |
| `rfcs/0001-architecture.md` | 387991 | 600000 | 212009 |
| `rfcs/0002-data-model-provenance-dedup.md` | 402711 | 600000 | 197289 |
| `rfcs/0003-ingest-adapters.md` | 346287 | 600000 | 253713 |
| `rfcs/0004-threat-model.md` | 389988 | 600000 | 210012 |
| `rfcs/0005-agent-harness.md` | 486963 | 600000 | 113037 |
| `rfcs/0006-exports-and-bates-numbering.md` | 328741 | 600000 | 271259 |
| `rfcs/0007-agent-attestation.md` | 403621 | 600000 | 196379 |
| `rfcs/0008-repository-build-release.md` | 568821 | 600000 | 31179 |
| `rfcs/0009-session-exports.md` | 362180 | 600000 | 237820 |
| `rfcs/0010-updates.md` | 363964 | 600000 | 236036 |
| `rfcs/0011-user-interface.md` | 369633 | 600000 | 230367 |
| `rfcs/0012-search.md` | 462279 | 600000 | 137721 |
| `rfcs/0013-application-files-and-logging.md` | 385514 | 600000 | 214486 |
| `rfcs/0014-harness-evaluation.md` | 442334 | 600000 | 157666 |
| `rfcs/0015-agentic-development.md` | 397609 | 600000 | 202391 |
| `rfcs/0016-change-delivery-lifecycle.md` | 407238 | 600000 | 192762 |
| `rfcs/0017-harness-engineering.md` | 351278 | 600000 | 248722 |
| `rfcs/0018-harness-claude-code.md` | 357678 | 600000 | 242322 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 361790 | 600000 | 238210 |
| `rfcs/0020-harness-antigravity.md` | 356695 | 600000 | 243305 |
| `rfcs/0021-developer-experience-and-releases.md` | 354299 | 600000 | 245701 |
| `rfcs/0022-api-policy-and-budgets.md` | 346583 | 600000 | 253417 |
| `rfcs/0023-harness-codex.md` | 352503 | 600000 | 247497 |
| `rfcs/0024-hook-required-context.md` | 335816 | 600000 | 264184 |
| `rfcs/0025-hook-area-context.md` | 333021 | 600000 | 266979 |
| `rfcs/0026-hook-dependency-check.md` | 330564 | 600000 | 269436 |
| `rfcs/0027-hook-credential-guard.md` | 331383 | 600000 | 268617 |
| `rfcs/0028-hook-corpus-guard.md` | 335996 | 600000 | 264004 |
| `rfcs/0029-hook-test-first.md` | 337968 | 600000 | 262032 |
| `rfcs/0030-hook-format-on-edit.md` | 327729 | 600000 | 272271 |
| `rfcs/0031-hook-lint-on-edit.md` | 328059 | 600000 | 271941 |
| `rfcs/0032-hook-decision-consistency.md` | 326464 | 600000 | 273536 |
| `rfcs/0033-hook-session-attestation.md` | 328342 | 600000 | 271658 |
| `rfcs/0034-hook-engineering-status.md` | 329239 | 600000 | 270761 |
| `rfcs/0035-hook-pr-preflight.md` | 329815 | 600000 | 270185 |
| `rfcs/0036-rfc-reader.md` | 340590 | 600000 | 259410 |
| `rfcs/0037-mcp-server.md` | 342028 | 600000 | 257972 |
| `rfcs/0038-tdd-and-verification.md` | 347431 | 600000 | 252569 |
| `rfcs/0040-governance-lifecycle.md` | 431051 | 600000 | 168949 |
| `rfcs/0041-github-issue-governance.md` | 379612 | 600000 | 220388 |
| `rfcs/0042-hook-issue-preflight.md` | 358504 | 600000 | 241496 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 479711 | 600000 | 120289 |
| `rfcs/0044-agent-types.md` | 334391 | 600000 | 265609 |

## rfc-reviewer

Lean orchestrator context profile for independent, subagent-orchestrated RFC
engineering review across Pass 0 and Passes 1 to 4, which writes only its own
review report.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `docs/methodology.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68806 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18778 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102861 | 360000 | 257139 |
| `rfcs/0001-architecture.md` | 178701 | 360000 | 181299 |
| `rfcs/0002-data-model-provenance-dedup.md` | 193421 | 360000 | 166579 |
| `rfcs/0003-ingest-adapters.md` | 136997 | 360000 | 223003 |
| `rfcs/0004-threat-model.md` | 180698 | 360000 | 179302 |
| `rfcs/0005-agent-harness.md` | 277673 | 360000 | 82327 |
| `rfcs/0006-exports-and-bates-numbering.md` | 119451 | 360000 | 240549 |
| `rfcs/0007-agent-attestation.md` | 194331 | 360000 | 165669 |
| `rfcs/0008-repository-build-release.md` | 359531 | 360000 | 469 |
| `rfcs/0009-session-exports.md` | 152890 | 360000 | 207110 |
| `rfcs/0010-updates.md` | 154674 | 360000 | 205326 |
| `rfcs/0011-user-interface.md` | 160343 | 360000 | 199657 |
| `rfcs/0012-search.md` | 252989 | 360000 | 107011 |
| `rfcs/0013-application-files-and-logging.md` | 176224 | 360000 | 183776 |
| `rfcs/0014-harness-evaluation.md` | 233044 | 360000 | 126956 |
| `rfcs/0015-agentic-development.md` | 188319 | 360000 | 171681 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197948 | 360000 | 162052 |
| `rfcs/0017-harness-engineering.md` | 141988 | 360000 | 218012 |
| `rfcs/0018-harness-claude-code.md` | 148388 | 360000 | 211612 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 152500 | 360000 | 207500 |
| `rfcs/0020-harness-antigravity.md` | 147405 | 360000 | 212595 |
| `rfcs/0021-developer-experience-and-releases.md` | 145009 | 360000 | 214991 |
| `rfcs/0022-api-policy-and-budgets.md` | 137293 | 360000 | 222707 |
| `rfcs/0023-harness-codex.md` | 143213 | 360000 | 216787 |
| `rfcs/0024-hook-required-context.md` | 126526 | 360000 | 233474 |
| `rfcs/0025-hook-area-context.md` | 123731 | 360000 | 236269 |
| `rfcs/0026-hook-dependency-check.md` | 121274 | 360000 | 238726 |
| `rfcs/0027-hook-credential-guard.md` | 122093 | 360000 | 237907 |
| `rfcs/0028-hook-corpus-guard.md` | 126706 | 360000 | 233294 |
| `rfcs/0029-hook-test-first.md` | 128678 | 360000 | 231322 |
| `rfcs/0030-hook-format-on-edit.md` | 118439 | 360000 | 241561 |
| `rfcs/0031-hook-lint-on-edit.md` | 118769 | 360000 | 241231 |
| `rfcs/0032-hook-decision-consistency.md` | 117174 | 360000 | 242826 |
| `rfcs/0033-hook-session-attestation.md` | 119052 | 360000 | 240948 |
| `rfcs/0034-hook-engineering-status.md` | 119949 | 360000 | 240051 |
| `rfcs/0035-hook-pr-preflight.md` | 120525 | 360000 | 239475 |
| `rfcs/0036-rfc-reader.md` | 131300 | 360000 | 228700 |
| `rfcs/0037-mcp-server.md` | 132738 | 360000 | 227262 |
| `rfcs/0038-tdd-and-verification.md` | 138141 | 360000 | 221859 |
| `rfcs/0040-governance-lifecycle.md` | 221761 | 360000 | 138239 |
| `rfcs/0041-github-issue-governance.md` | 170322 | 360000 | 189678 |
| `rfcs/0042-hook-issue-preflight.md` | 149214 | 360000 | 210786 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 270421 | 360000 | 89579 |
| `rfcs/0044-agent-types.md` | 125101 | 360000 | 234899 |

## code-agent

Context profile for an agent implementing or changing code within one product
area.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/features.json`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`.

| Area | Counted files | Total | Budget | Room |
| --- | --- | ---: | ---: | ---: |
| `ingest` | `rfcs/0003-ingest-adapters.md` (34136), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77390 | 360000 | 282610 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150128) | 150128 | 360000 | 209872 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73363), `rfcs/0001-architecture.md#Security` (10385) | 83748 | 360000 | 276252 |
| `exports` | `rfcs/0009-session-exports.md` (50029), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 78795 | 360000 | 281205 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57482) | 74714 | 360000 | 285286 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51813) | 51813 | 360000 | 308187 |
| `app-security` | `rfcs/0004-threat-model.md` (77837) | 77837 | 360000 | 282163 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57710), `rfcs/0041-github-issue-governance.md#Requirements` (39817) | 340366 | 360000 | 19634 |
| `harness` | `rfcs/0005-agent-harness.md` (174812), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 355160 | 360000 | 4840 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68806), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19539), `docs/engineering/rfc-summary.md` (12277), `docs/engineering/active-decisions.md` (207136) | 318152 | 360000 | 41848 |

## code-reviewer

Context profile for independent review of code and harness changes against
base-commit rules, which leaves the change unchanged and writes only its own
findings.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `rfcs/0015-agentic-development.md`, `agents/risk-tiers.json`,
  `rfcs/0008-repository-build-release.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 5566 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49006 chars | Budget: 180000 chars | Room: 130994 chars

## compliance-verifier

Context profile for independent compliance verification against RFCs, settled
decisions, design principles, and failure-action rules, which leaves the change
unchanged and writes only its own findings.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/engineering/active-decisions.md`, `docs/decisions.md`,
  `rfcs/README.md`, `docs/engineering/rfc-summary.md`,
  `rfcs/0000-rfc-process.md`, `docs/methodology.md`.

Read-in-full total: 0 chars | Budget: 240000 chars | Room: 240000 chars

## doc-reviewer

Context profile for independent review of one Markdown file for standards,
single source, concision, accuracy and readability.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/0015-agentic-development.md`, `docs/engineering/agentic-development.md`,
  `docs/methodology.md`, `AGENTS.md`, `rfcs/README.md`,
  `docs/engineering/research-summary.md`.

Read-in-full total: 0 chars | Budget: 300000 chars | Room: 300000 chars

## researcher

Context profile for research delegates investigating technical questions,
harness behaviour or external tools.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/decisions.md`,
  `docs/engineering/rfc-summary.md`, `rfcs/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/research-summary.md` | 6578 |

Read-in-full total: 6578 chars | Budget: 225000 chars | Room: 218422 chars

## hook-writer

Context profile for authoring, qualifying and maintaining cross-harness hooks,
shims and compliance logging.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0024-hook-required-context.md`,
  `rfcs/0025-hook-area-context.md`, `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `rfcs/0005-agent-harness.md#Hooks` | 9753 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6188 |

Read-in-full total: 55068 chars | Budget: 360000 chars | Room: 304932 chars

## issue-writer

Context profile for drafting, validating and filing viewsesh GitHub issues under
RFC-0041 and RFC-0042.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0042-hook-issue-preflight.md`, `docs/decisions.md`,
  `docs/features.json`, `rfcs/README.md`, `docs/engineering/rfc-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `agents/skills/issue-writer/SKILL.md` | 5182 |
| `docs/engineering/rfcs/0041-github-issue-governance-reference.md` | 28710 |
| `rfcs/0041-github-issue-governance.md#Requirements` | 39817 |

Read-in-full total: 73709 chars | Budget: 360000 chars | Room: 286291 chars
