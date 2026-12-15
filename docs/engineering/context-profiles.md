<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 241418 | 270000 | 28582 | none |
| `mission-commander` | 198314 | 450000 | 251686 | {brief}, {named} |
| `rfc-writer` | 509709 (max RFC) | 600000 | 90291 | {rfc}, {brief} |
| `code-agent` | 310129 (max area) | 360000 | 49871 | {area}, {brief} |
| `code-reviewer` | 39509 | 180000 | 140491 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 39457 | 225000 | 185543 | {brief}, {named} |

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
| `docs/decisions.md` | 160291 |
| `docs/engineering/rfc-summary.md` | 27048 |
| `docs/engineering/agentic-development.md` | 43104 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5832 |

Read-in-full total: 241418 chars | Budget: 270000 chars | Room: 28582 chars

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
| `docs/decisions.md` | 160291 |
| `docs/engineering/rfc-summary.md` | 27048 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5832 |

Read-in-full total: 198314 chars | Budget: 450000 chars | Room: 251686 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/TEMPLATE.md` | 1550 |
| `rfcs/README.md` | 5832 |
| `docs/decisions.md` | 160291 |
| `docs/engineering/rfc-summary.md` | 27048 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 199864 | 600000 | 400136 |
| `rfcs/0001-architecture.md` | 315087 | 600000 | 284913 |
| `rfcs/0002-data-model-provenance-dedup.md` | 313720 | 600000 | 286280 |
| `rfcs/0003-ingest-adapters.md` | 240403 | 600000 | 359597 |
| `rfcs/0004-threat-model.md` | 265562 | 600000 | 334438 |
| `rfcs/0005-agent-harness.md` | 390394 | 600000 | 209606 |
| `rfcs/0006-exports-and-bates-numbering.md` | 212207 | 600000 | 387793 |
| `rfcs/0007-agent-attestation.md` | 254651 | 600000 | 345349 |
| `rfcs/0008-repository-build-release.md` | 509709 | 600000 | 90291 |
| `rfcs/0009-session-exports.md` | 257924 | 600000 | 342076 |
| `rfcs/0010-updates.md` | 264339 | 600000 | 335661 |
| `rfcs/0011-user-interface.md` | 266813 | 600000 | 333187 |
| `rfcs/0012-search.md` | 437089 | 600000 | 162911 |
| `rfcs/0013-application-files-and-logging.md` | 298186 | 600000 | 301814 |
| `rfcs/0014-harness-evaluation.md` | 339353 | 600000 | 260647 |
| `rfcs/0015-agentic-development.md` | 285868 | 600000 | 314132 |
| `rfcs/0016-change-delivery-lifecycle.md` | 288154 | 600000 | 311846 |
| `rfcs/0017-harness-engineering.md` | 231820 | 600000 | 368180 |
| `rfcs/0021-developer-experience-and-releases.md` | 244138 | 600000 | 355862 |
| `rfcs/0023-harness-codex.md` | 215176 | 600000 | 384824 |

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
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (98322), `rfcs/0001-architecture.md#Security` (10385) | 108707 | 360000 | 251293 |
| `exports` | `rfcs/0009-session-exports.md` (58060), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (19420) | 92190 | 360000 | 267810 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (66949) | 84181 | 360000 | 275819 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24097) | 28289 | 360000 | 331711 |
| `updates` | `rfcs/0010-updates.md` (64475) | 64475 | 360000 | 295525 |
| `app-security` | `rfcs/0004-threat-model.md` (65698) | 65698 | 360000 | 294302 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10773), `rfcs/0008-repository-build-release.md#Requirements` (62245), `rfcs/0008-repository-build-release.md#Design` (133964), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 214558 | 360000 | 145442 |
| `harness` | `rfcs/0005-agent-harness.md` (190530), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (28500), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24718), `rfcs/0017-harness-engineering.md` (31956), `rfcs/0023-harness-codex.md#Requirements` (2408) | 310129 | 360000 | 49871 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `fixtures/AGENTS.md` (1758) | 17306 | 360000 | 342694 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (3890), `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1550), `rfcs/README.md` (5832), `docs/engineering/rfc-summary.md` (27048), `docs/decisions.md` (160291) | 207657 | 360000 | 152343 |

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
| `REVIEW.md` | 3735 |
| `agents/hard-rules.json` | 2207 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6080 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 39509 chars | Budget: 180000 chars | Room: 140491 chars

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
| `docs/research/README.md` | 39457 |

Read-in-full total: 39457 chars | Budget: 225000 chars | Room: 185543 chars
