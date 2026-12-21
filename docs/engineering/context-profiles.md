<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 312316 | 405000 | 92684 | none |
| `mission-commander` | 268927 | 450000 | 181073 | {brief}, {named} |
| `rfc-writer` | 562533 (max RFC) | 600000 | 37467 | {rfc}, {brief} |
| `code-agent` | 324384 (max area) | 360000 | 35616 | {area}, {brief} |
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
| `docs/decisions.md` | 204818 |
| `docs/engineering/rfc-summary.md` | 28170 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 15113 |

Read-in-full total: 312316 chars | Budget: 405000 chars | Room: 92684 chars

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
| `docs/decisions.md` | 204818 |
| `docs/engineering/rfc-summary.md` | 28170 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 15113 |

Read-in-full total: 268927 chars | Budget: 450000 chars | Room: 181073 chars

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
| `rfcs/README.md` | 15113 |
| `docs/decisions.md` | 204818 |
| `docs/engineering/rfc-summary.md` | 28170 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 271722 | 600000 | 328278 |
| `rfcs/0001-architecture.md` | 389344 | 600000 | 210656 |
| `rfcs/0002-data-model-provenance-dedup.md` | 400236 | 600000 | 199764 |
| `rfcs/0003-ingest-adapters.md` | 317752 | 600000 | 282248 |
| `rfcs/0004-threat-model.md` | 341149 | 600000 | 258851 |
| `rfcs/0005-agent-harness.md` | 450883 | 600000 | 149117 |
| `rfcs/0006-exports-and-bates-numbering.md` | 288976 | 600000 | 311024 |
| `rfcs/0007-agent-attestation.md` | 330683 | 600000 | 269317 |
| `rfcs/0008-repository-build-release.md` | 562533 | 600000 | 37467 |
| `rfcs/0009-session-exports.md` | 336509 | 600000 | 263491 |
| `rfcs/0010-updates.md` | 344493 | 600000 | 255507 |
| `rfcs/0011-user-interface.md` | 346626 | 600000 | 253374 |
| `rfcs/0012-search.md` | 487364 | 600000 | 112636 |
| `rfcs/0013-application-files-and-logging.md` | 375485 | 600000 | 224515 |
| `rfcs/0014-harness-evaluation.md` | 426416 | 600000 | 173584 |
| `rfcs/0015-agentic-development.md` | 370347 | 600000 | 229653 |
| `rfcs/0016-change-delivery-lifecycle.md` | 370371 | 600000 | 229629 |
| `rfcs/0017-harness-engineering.md` | 314831 | 600000 | 285169 |
| `rfcs/0021-developer-experience-and-releases.md` | 317090 | 600000 | 282910 |
| `rfcs/0022-api-policy-and-budgets.md` | 311274 | 600000 | 288726 |
| `rfcs/0023-harness-codex.md` | 307925 | 600000 | 292075 |
| `rfcs/0036-rfc-reader.md` | 275345 | 600000 | 324655 |
| `rfcs/0037-mcp-server.md` | 306884 | 600000 | 293116 |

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
| `app-security` | `rfcs/0004-threat-model.md` (69427) | 69427 | 360000 | 290573 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (179161), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (6880) | 324384 | 360000 | 35616 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20826), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (15113), `docs/engineering/rfc-summary.md` (28170), `docs/decisions.md` (204818) | 278984 | 360000 | 81016 |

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
