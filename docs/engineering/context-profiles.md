<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 308157 | 405000 | 96843 | none |
| `mission-commander` | 264768 | 450000 | 185232 | {brief}, {named} |
| `rfc-writer` | 558374 (max RFC) | 600000 | 41626 | {rfc}, {brief} |
| `code-agent` | 325512 (max area) | 360000 | 34488 | {area}, {brief} |
| `code-reviewer` | 40037 | 180000 | 139963 | {diff} |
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
| `docs/decisions.md` | 202629 |
| `docs/engineering/rfc-summary.md` | 26472 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 14841 |

Read-in-full total: 308157 chars | Budget: 405000 chars | Room: 96843 chars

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
| `docs/decisions.md` | 202629 |
| `docs/engineering/rfc-summary.md` | 26472 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 14841 |

Read-in-full total: 264768 chars | Budget: 450000 chars | Room: 185232 chars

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
| `rfcs/README.md` | 14841 |
| `docs/decisions.md` | 202629 |
| `docs/engineering/rfc-summary.md` | 26472 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 267563 | 600000 | 332437 |
| `rfcs/0001-architecture.md` | 382778 | 600000 | 217222 |
| `rfcs/0002-data-model-provenance-dedup.md` | 381419 | 600000 | 218581 |
| `rfcs/0003-ingest-adapters.md` | 308102 | 600000 | 291898 |
| `rfcs/0004-threat-model.md` | 333261 | 600000 | 266739 |
| `rfcs/0005-agent-harness.md` | 464578 | 600000 | 135422 |
| `rfcs/0006-exports-and-bates-numbering.md` | 279906 | 600000 | 320094 |
| `rfcs/0007-agent-attestation.md` | 326524 | 600000 | 273476 |
| `rfcs/0008-repository-build-release.md` | 558374 | 600000 | 41626 |
| `rfcs/0009-session-exports.md` | 325623 | 600000 | 274377 |
| `rfcs/0010-updates.md` | 332038 | 600000 | 267962 |
| `rfcs/0011-user-interface.md` | 334512 | 600000 | 265488 |
| `rfcs/0012-search.md` | 504788 | 600000 | 95212 |
| `rfcs/0013-application-files-and-logging.md` | 367259 | 600000 | 232741 |
| `rfcs/0014-harness-evaluation.md` | 407668 | 600000 | 192332 |
| `rfcs/0015-agentic-development.md` | 366188 | 600000 | 233812 |
| `rfcs/0016-change-delivery-lifecycle.md` | 366212 | 600000 | 233788 |
| `rfcs/0017-harness-engineering.md` | 305508 | 600000 | 294492 |
| `rfcs/0021-developer-experience-and-releases.md` | 312931 | 600000 | 287069 |
| `rfcs/0022-api-policy-and-budgets.md` | 307115 | 600000 | 292885 |
| `rfcs/0023-harness-codex.md` | 303766 | 600000 | 296234 |
| `rfcs/0036-rfc-reader.md` | 271186 | 600000 | 328814 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (40539), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5091), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2887), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8865), `docs/methodology.md` (19420) | 76802 | 360000 | 283198 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4468), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1857), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4940), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (19420) | 39112 | 360000 | 320888 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7320), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (19420) | 31247 | 360000 | 328753 |
| `search` | `rfcs/0012-search.md` (237225) | 237225 | 360000 | 122775 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (99696), `rfcs/0001-architecture.md#Security` (10385) | 110081 | 360000 | 249919 |
| `exports` | `rfcs/0009-session-exports.md` (58060), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (19420) | 92190 | 360000 | 267810 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (66949) | 84181 | 360000 | 275819 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (23957) | 28149 | 360000 | 331851 |
| `updates` | `rfcs/0010-updates.md` (64475) | 64475 | 360000 | 295525 |
| `app-security` | `rfcs/0004-threat-model.md` (65698) | 65698 | 360000 | 294302 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (197015), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (25597), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (37945), `rfcs/0023-harness-codex.md#Requirements` (6880) | 325512 | 360000 | 34488 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20826), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (14841), `docs/engineering/rfc-summary.md` (26472), `docs/decisions.md` (202629) | 274825 | 360000 | 85175 |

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
| `docs/methodology.md` | 19420 |

Read-in-full total: 40037 chars | Budget: 180000 chars | Room: 139963 chars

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
