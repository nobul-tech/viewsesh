<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 329996 | 405000 | 75004 | none |
| `mission-commander` | 286607 | 450000 | 163393 | {brief}, {named} |
| `rfc-writer` | 580213 (max RFC) | 600000 | 19787 | {rfc}, {brief} |
| `code-agent` | 324908 (max area) | 360000 | 35092 | {area}, {brief} |
| `code-reviewer` | 47054 | 180000 | 132946 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 47207 | 225000 | 177793 | {brief}, {named} |
| `hook-writer` | 59740 | 360000 | 300260 | {brief}, {named} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 209631 |
| `docs/engineering/rfc-summary.md` | 39734 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 16416 |

Read-in-full total: 329996 chars | Budget: 405000 chars | Room: 75004 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 209631 |
| `docs/engineering/rfc-summary.md` | 39734 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 16416 |

Read-in-full total: 286607 chars | Budget: 450000 chars | Room: 163393 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16416 |
| `docs/decisions.md` | 209631 |
| `docs/engineering/rfc-summary.md` | 39734 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 289402 | 600000 | 310598 |
| `rfcs/0001-architecture.md` | 407024 | 600000 | 192976 |
| `rfcs/0002-data-model-provenance-dedup.md` | 417916 | 600000 | 182084 |
| `rfcs/0003-ingest-adapters.md` | 335432 | 600000 | 264568 |
| `rfcs/0004-threat-model.md` | 359009 | 600000 | 240991 |
| `rfcs/0005-agent-harness.md` | 468563 | 600000 | 131437 |
| `rfcs/0006-exports-and-bates-numbering.md` | 306656 | 600000 | 293344 |
| `rfcs/0007-agent-attestation.md` | 348363 | 600000 | 251637 |
| `rfcs/0008-repository-build-release.md` | 580213 | 600000 | 19787 |
| `rfcs/0009-session-exports.md` | 354189 | 600000 | 245811 |
| `rfcs/0010-updates.md` | 362173 | 600000 | 237827 |
| `rfcs/0011-user-interface.md` | 364306 | 600000 | 235694 |
| `rfcs/0012-search.md` | 505044 | 600000 | 94956 |
| `rfcs/0013-application-files-and-logging.md` | 393455 | 600000 | 206545 |
| `rfcs/0014-harness-evaluation.md` | 444096 | 600000 | 155904 |
| `rfcs/0015-agentic-development.md` | 388027 | 600000 | 211973 |
| `rfcs/0016-change-delivery-lifecycle.md` | 388051 | 600000 | 211949 |
| `rfcs/0017-harness-engineering.md` | 332511 | 600000 | 267489 |
| `rfcs/0018-harness-claude-code.md` | 338568 | 600000 | 261432 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 342830 | 600000 | 257170 |
| `rfcs/0020-harness-antigravity.md` | 335947 | 600000 | 264053 |
| `rfcs/0021-developer-experience-and-releases.md` | 334770 | 600000 | 265230 |
| `rfcs/0022-api-policy-and-budgets.md` | 328954 | 600000 | 271046 |
| `rfcs/0023-harness-codex.md` | 332209 | 600000 | 267791 |
| `rfcs/0024-hook-required-context.md` | 314571 | 600000 | 285429 |
| `rfcs/0025-hook-area-context.md` | 311827 | 600000 | 288173 |
| `rfcs/0026-hook-dependency-check.md` | 309048 | 600000 | 290952 |
| `rfcs/0027-hook-credential-guard.md` | 310322 | 600000 | 289678 |
| `rfcs/0028-hook-corpus-guard.md` | 309622 | 600000 | 290378 |
| `rfcs/0029-hook-test-first.md` | 310134 | 600000 | 289866 |
| `rfcs/0030-hook-format-on-edit.md` | 305789 | 600000 | 294211 |
| `rfcs/0031-hook-lint-on-edit.md` | 306246 | 600000 | 293754 |
| `rfcs/0032-hook-decision-consistency.md` | 303718 | 600000 | 296282 |
| `rfcs/0033-hook-session-attestation.md` | 306596 | 600000 | 293404 |
| `rfcs/0034-hook-engineering-status.md` | 307209 | 600000 | 292791 |
| `rfcs/0035-hook-pr-preflight.md` | 308350 | 600000 | 291650 |
| `rfcs/0036-rfc-reader.md` | 301426 | 600000 | 298574 |
| `rfcs/0037-mcp-server.md` | 324564 | 600000 | 275436 |

## code-agent

Context profile for an agent implementing or changing code within one product
area.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/features.json`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`.

| Area | Counted files | Total | Budget | Room |
| --- | --- | ---: | ---: | ---: |
| `ingest` | `rfcs/0003-ingest-adapters.md` (46030), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 89284 | 360000 | 270716 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 38230 | 360000 | 321770 |
| `search` | `rfcs/0012-search.md` (215642) | 215642 | 360000 | 144358 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (104053), `rfcs/0001-architecture.md#Security` (10385) | 114438 | 360000 | 245562 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (179161), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 324908 | 360000 | 35092 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20826), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16416), `docs/engineering/rfc-summary.md` (39734), `docs/decisions.md` (209631) | 296664 | 360000 | 63336 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `rfcs/0015-agentic-development.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 4005 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47054 chars | Budget: 180000 chars | Room: 132946 chars

## doc-reviewer

Context profile for independent review of one Markdown file for standards,
single source, concision, accuracy and readability.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/0015-agentic-development.md`, `docs/engineering/agentic-development.md`,
  `docs/methodology.md`, `AGENTS.md`, `rfcs/README.md`.

Read-in-full total: 0 chars | Budget: 300000 chars | Room: 300000 chars

## researcher

Context profile for research delegates investigating technical questions,
harness behaviour or external tools.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/engineering/rfc-summary.md`,
  `rfcs/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/research/README.md` | 47207 |

Read-in-full total: 47207 chars | Budget: 225000 chars | Room: 177793 chars

## hook-writer

Context profile for authoring, qualifying and maintaining cross-harness hooks,
shims and compliance logging.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0024-hook-required-context.md`,
  `rfcs/0025-hook-area-context.md`, `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `rfcs/0005-agent-harness.md#Hooks` | 11296 |
| `rfcs/0017-harness-engineering.md` | 43109 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 59740 chars | Budget: 360000 chars | Room: 300260 chars
