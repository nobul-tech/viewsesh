<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 318513 | 405000 | 86487 | none |
| `mission-commander` | 275124 | 450000 | 174876 | {brief}, {named} |
| `rfc-writer` | 568730 (max RFC) | 600000 | 31270 | {rfc}, {brief} |
| `code-agent` | 324908 (max area) | 360000 | 35092 | {area}, {brief} |
| `code-reviewer` | 47016 | 180000 | 132984 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 47207 | 225000 | 177793 | {brief}, {named} |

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
| `docs/decisions.md` | 205791 |
| `docs/engineering/rfc-summary.md` | 33129 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 15378 |

Read-in-full total: 318513 chars | Budget: 405000 chars | Room: 86487 chars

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
| `docs/decisions.md` | 205791 |
| `docs/engineering/rfc-summary.md` | 33129 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 15378 |

Read-in-full total: 275124 chars | Budget: 450000 chars | Room: 174876 chars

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
| `rfcs/README.md` | 15378 |
| `docs/decisions.md` | 205791 |
| `docs/engineering/rfc-summary.md` | 33129 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 277919 | 600000 | 322081 |
| `rfcs/0001-architecture.md` | 395541 | 600000 | 204459 |
| `rfcs/0002-data-model-provenance-dedup.md` | 406433 | 600000 | 193567 |
| `rfcs/0003-ingest-adapters.md` | 323949 | 600000 | 276051 |
| `rfcs/0004-threat-model.md` | 347526 | 600000 | 252474 |
| `rfcs/0005-agent-harness.md` | 457080 | 600000 | 142920 |
| `rfcs/0006-exports-and-bates-numbering.md` | 295173 | 600000 | 304827 |
| `rfcs/0007-agent-attestation.md` | 336880 | 600000 | 263120 |
| `rfcs/0008-repository-build-release.md` | 568730 | 600000 | 31270 |
| `rfcs/0009-session-exports.md` | 342706 | 600000 | 257294 |
| `rfcs/0010-updates.md` | 350690 | 600000 | 249310 |
| `rfcs/0011-user-interface.md` | 352823 | 600000 | 247177 |
| `rfcs/0012-search.md` | 493561 | 600000 | 106439 |
| `rfcs/0013-application-files-and-logging.md` | 381682 | 600000 | 218318 |
| `rfcs/0014-harness-evaluation.md` | 432613 | 600000 | 167387 |
| `rfcs/0015-agentic-development.md` | 376544 | 600000 | 223456 |
| `rfcs/0016-change-delivery-lifecycle.md` | 376568 | 600000 | 223432 |
| `rfcs/0017-harness-engineering.md` | 321028 | 600000 | 278972 |
| `rfcs/0018-harness-claude-code.md` | 327085 | 600000 | 272915 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 331347 | 600000 | 268653 |
| `rfcs/0020-harness-antigravity.md` | 324464 | 600000 | 275536 |
| `rfcs/0021-developer-experience-and-releases.md` | 323287 | 600000 | 276713 |
| `rfcs/0022-api-policy-and-budgets.md` | 317471 | 600000 | 282529 |
| `rfcs/0023-harness-codex.md` | 320726 | 600000 | 279274 |
| `rfcs/0036-rfc-reader.md` | 281542 | 600000 | 318458 |
| `rfcs/0037-mcp-server.md` | 313081 | 600000 | 286919 |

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
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (103763), `rfcs/0001-architecture.md#Security` (10385) | 114148 | 360000 | 245852 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (179161), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 324908 | 360000 | 35092 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20826), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (15378), `docs/engineering/rfc-summary.md` (33129), `docs/decisions.md` (205791) | 285181 | 360000 | 74819 |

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
| `REVIEW.md` | 3967 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47016 chars | Budget: 180000 chars | Room: 132984 chars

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
