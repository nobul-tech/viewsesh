<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 387008 | 405000 | 17992 | none |
| `mission-commander` | 343619 | 450000 | 106381 | {brief}, {named} |
| `rfc-writer` | 597701 (max RFC) | 600000 | 2299 | {rfc}, {brief} |
| `rfc-reviewer` | 314162 (max RFC) | 360000 | 45838 | {rfc} |
| `code-agent` | 355954 (max area) | 360000 | 4046 | {area}, {brief} |
| `code-reviewer` | 48371 | 180000 | 131629 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55618 | 360000 | 304382 | {brief}, {named} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 242544 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46889 |
| `rfcs/README.md` | 18594 |

Read-in-full total: 387008 chars | Budget: 405000 chars | Room: 17992 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 242544 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `rfcs/0000-rfc-process.md` | 46889 |
| `rfcs/README.md` | 18594 |

Read-in-full total: 343619 chars | Budget: 450000 chars | Room: 106381 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46889 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18594 |
| `docs/decisions.md` | 242544 |
| `docs/engineering/rfc-summary.md` | 35592 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 347440 | 600000 | 252560 |
| `rfcs/0001-architecture.md` | 423023 | 600000 | 176977 |
| `rfcs/0002-data-model-provenance-dedup.md` | 438234 | 600000 | 161766 |
| `rfcs/0003-ingest-adapters.md` | 381909 | 600000 | 218091 |
| `rfcs/0004-threat-model.md` | 392338 | 600000 | 207662 |
| `rfcs/0005-agent-harness.md` | 514466 | 600000 | 85534 |
| `rfcs/0006-exports-and-bates-numbering.md` | 363779 | 600000 | 236221 |
| `rfcs/0007-agent-attestation.md` | 438655 | 600000 | 161345 |
| `rfcs/0008-repository-build-release.md` | 597701 | 600000 | 2299 |
| `rfcs/0009-session-exports.md` | 397421 | 600000 | 202579 |
| `rfcs/0010-updates.md` | 398866 | 600000 | 201134 |
| `rfcs/0011-user-interface.md` | 404712 | 600000 | 195288 |
| `rfcs/0012-search.md` | 497504 | 600000 | 102496 |
| `rfcs/0013-application-files-and-logging.md` | 420937 | 600000 | 179063 |
| `rfcs/0014-harness-evaluation.md` | 474955 | 600000 | 125045 |
| `rfcs/0015-agentic-development.md` | 422592 | 600000 | 177408 |
| `rfcs/0016-change-delivery-lifecycle.md` | 440568 | 600000 | 159432 |
| `rfcs/0017-harness-engineering.md` | 386302 | 600000 | 213698 |
| `rfcs/0018-harness-claude-code.md` | 394363 | 600000 | 205637 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 397004 | 600000 | 202996 |
| `rfcs/0020-harness-antigravity.md` | 392005 | 600000 | 207995 |
| `rfcs/0021-developer-experience-and-releases.md` | 389491 | 600000 | 210509 |
| `rfcs/0022-api-policy-and-budgets.md` | 381620 | 600000 | 218380 |
| `rfcs/0023-harness-codex.md` | 387545 | 600000 | 212455 |
| `rfcs/0024-hook-required-context.md` | 370873 | 600000 | 229127 |
| `rfcs/0025-hook-area-context.md` | 368079 | 600000 | 231921 |
| `rfcs/0026-hook-dependency-check.md` | 365614 | 600000 | 234386 |
| `rfcs/0027-hook-credential-guard.md` | 366439 | 600000 | 233561 |
| `rfcs/0028-hook-corpus-guard.md` | 370518 | 600000 | 229482 |
| `rfcs/0029-hook-test-first.md` | 372466 | 600000 | 227534 |
| `rfcs/0030-hook-format-on-edit.md` | 362791 | 600000 | 237209 |
| `rfcs/0031-hook-lint-on-edit.md` | 363082 | 600000 | 236918 |
| `rfcs/0032-hook-decision-consistency.md` | 361554 | 600000 | 238446 |
| `rfcs/0033-hook-session-attestation.md` | 363383 | 600000 | 236617 |
| `rfcs/0034-hook-engineering-status.md` | 364029 | 600000 | 235971 |
| `rfcs/0035-hook-pr-preflight.md` | 364861 | 600000 | 235139 |
| `rfcs/0036-rfc-reader.md` | 360667 | 600000 | 239333 |
| `rfcs/0037-mcp-server.md` | 377056 | 600000 | 222944 |
| `rfcs/0038-tdd-and-verification.md` | 380314 | 600000 | 219686 |
| `rfcs/0040-governance-lifecycle.md` | 434538 | 600000 | 165462 |

## rfc-reviewer

Lean orchestrator context profile for independent, read-only,
subagent-orchestrated RFC engineering review across Pass 0 and Passes 1 to 4.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `docs/methodology.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46889 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63901 | 360000 | 296099 |
| `rfcs/0001-architecture.md` | 139484 | 360000 | 220516 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154695 | 360000 | 205305 |
| `rfcs/0003-ingest-adapters.md` | 98370 | 360000 | 261630 |
| `rfcs/0004-threat-model.md` | 108799 | 360000 | 251201 |
| `rfcs/0005-agent-harness.md` | 230927 | 360000 | 129073 |
| `rfcs/0006-exports-and-bates-numbering.md` | 80240 | 360000 | 279760 |
| `rfcs/0007-agent-attestation.md` | 155116 | 360000 | 204884 |
| `rfcs/0008-repository-build-release.md` | 314162 | 360000 | 45838 |
| `rfcs/0009-session-exports.md` | 113882 | 360000 | 246118 |
| `rfcs/0010-updates.md` | 115327 | 360000 | 244673 |
| `rfcs/0011-user-interface.md` | 121173 | 360000 | 238827 |
| `rfcs/0012-search.md` | 213965 | 360000 | 146035 |
| `rfcs/0013-application-files-and-logging.md` | 137398 | 360000 | 222602 |
| `rfcs/0014-harness-evaluation.md` | 191416 | 360000 | 168584 |
| `rfcs/0015-agentic-development.md` | 139053 | 360000 | 220947 |
| `rfcs/0016-change-delivery-lifecycle.md` | 157029 | 360000 | 202971 |
| `rfcs/0017-harness-engineering.md` | 102763 | 360000 | 257237 |
| `rfcs/0018-harness-claude-code.md` | 110824 | 360000 | 249176 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113465 | 360000 | 246535 |
| `rfcs/0020-harness-antigravity.md` | 108466 | 360000 | 251534 |
| `rfcs/0021-developer-experience-and-releases.md` | 105952 | 360000 | 254048 |
| `rfcs/0022-api-policy-and-budgets.md` | 98081 | 360000 | 261919 |
| `rfcs/0023-harness-codex.md` | 104006 | 360000 | 255994 |
| `rfcs/0024-hook-required-context.md` | 87334 | 360000 | 272666 |
| `rfcs/0025-hook-area-context.md` | 84540 | 360000 | 275460 |
| `rfcs/0026-hook-dependency-check.md` | 82075 | 360000 | 277925 |
| `rfcs/0027-hook-credential-guard.md` | 82900 | 360000 | 277100 |
| `rfcs/0028-hook-corpus-guard.md` | 86979 | 360000 | 273021 |
| `rfcs/0029-hook-test-first.md` | 88927 | 360000 | 271073 |
| `rfcs/0030-hook-format-on-edit.md` | 79252 | 360000 | 280748 |
| `rfcs/0031-hook-lint-on-edit.md` | 79543 | 360000 | 280457 |
| `rfcs/0032-hook-decision-consistency.md` | 78015 | 360000 | 281985 |
| `rfcs/0033-hook-session-attestation.md` | 79844 | 360000 | 280156 |
| `rfcs/0034-hook-engineering-status.md` | 80490 | 360000 | 279510 |
| `rfcs/0035-hook-pr-preflight.md` | 81322 | 360000 | 278678 |
| `rfcs/0036-rfc-reader.md` | 77128 | 360000 | 282872 |
| `rfcs/0037-mcp-server.md` | 93517 | 360000 | 266483 |
| `rfcs/0038-tdd-and-verification.md` | 96775 | 360000 | 263225 |
| `rfcs/0040-governance-lifecycle.md` | 150999 | 360000 | 209001 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (34469), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77723 | 360000 | 282277 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150064) | 150064 | 360000 | 209936 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73497), `rfcs/0001-architecture.md#Security` (10385) | 83882 | 360000 | 276118 |
| `exports` | `rfcs/0009-session-exports.md` (49981), `rfcs/0006-exports-and-bates-numbering.md` (16339), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 95086 | 360000 | 264914 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57272) | 74504 | 360000 | 285496 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51426) | 51426 | 360000 | 308574 |
| `app-security` | `rfcs/0004-threat-model.md` (44898) | 44898 | 360000 | 315102 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137056), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 235466 | 360000 | 124534 |
| `harness` | `rfcs/0005-agent-harness.md` (167026), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 323069 | 360000 | 36931 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46889), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2675), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18594), `docs/engineering/rfc-summary.md` (35592), `docs/decisions.md` (242544) | 355954 | 360000 | 4046 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `rfcs/0015-agentic-development.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 4975 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48371 chars | Budget: 180000 chars | Room: 131629 chars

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
| `docs/engineering/research-summary.md` | 7585 |

Read-in-full total: 7585 chars | Budget: 225000 chars | Room: 217415 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11356 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5400 |

Read-in-full total: 55618 chars | Budget: 360000 chars | Room: 304382 chars
