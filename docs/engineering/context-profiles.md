<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 283928 | 405000 | 121072 | none |
| `mission-commander` | 240539 | 450000 | 209461 | {brief}, {named} |
| `rfc-writer` | 574550 (max RFC) | 600000 | 25450 | {rfc}, {brief} |
| `code-agent` | 326357 (max area) | 360000 | 33643 | {area}, {brief} |
| `code-reviewer` | 40010 | 180000 | 139990 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 43075 | 225000 | 181925 | {brief}, {named} |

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
| `docs/decisions.md` | 201609 |
| `docs/engineering/rfc-summary.md` | 27457 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 6330 |

Read-in-full total: 283928 chars | Budget: 405000 chars | Room: 121072 chars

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
| `docs/decisions.md` | 201609 |
| `docs/engineering/rfc-summary.md` | 27457 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 6330 |

Read-in-full total: 240539 chars | Budget: 450000 chars | Room: 209461 chars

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
| `rfcs/README.md` | 6330 |
| `docs/decisions.md` | 201609 |
| `docs/engineering/rfc-summary.md` | 27457 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 242089 | 600000 | 357911 |
| `rfcs/0001-architecture.md` | 357304 | 600000 | 242696 |
| `rfcs/0002-data-model-provenance-dedup.md` | 355945 | 600000 | 244055 |
| `rfcs/0003-ingest-adapters.md` | 282628 | 600000 | 317372 |
| `rfcs/0004-threat-model.md` | 307787 | 600000 | 292213 |
| `rfcs/0005-agent-harness.md` | 437909 | 600000 | 162091 |
| `rfcs/0006-exports-and-bates-numbering.md` | 254432 | 600000 | 345568 |
| `rfcs/0007-agent-attestation.md` | 296876 | 600000 | 303124 |
| `rfcs/0008-repository-build-release.md` | 574550 | 600000 | 25450 |
| `rfcs/0009-session-exports.md` | 300149 | 600000 | 299851 |
| `rfcs/0010-updates.md` | 306564 | 600000 | 293436 |
| `rfcs/0011-user-interface.md` | 309038 | 600000 | 290962 |
| `rfcs/0012-search.md` | 479314 | 600000 | 120686 |
| `rfcs/0013-application-files-and-logging.md` | 340411 | 600000 | 259589 |
| `rfcs/0014-harness-evaluation.md` | 382194 | 600000 | 217806 |
| `rfcs/0015-agentic-development.md` | 328983 | 600000 | 271017 |
| `rfcs/0016-change-delivery-lifecycle.md` | 342198 | 600000 | 257802 |
| `rfcs/0017-harness-engineering.md` | 280034 | 600000 | 319966 |
| `rfcs/0021-developer-experience-and-releases.md` | 286387 | 600000 | 313613 |
| `rfcs/0023-harness-codex.md` | 278292 | 600000 | 321708 |
| `rfcs/0036-rfc-reader.md` | 245712 | 600000 | 354288 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10773), `rfcs/0008-repository-build-release.md#Requirements` (66957), `rfcs/0008-repository-build-release.md#Design` (146601), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 231907 | 360000 | 128093 |
| `harness` | `rfcs/0005-agent-harness.md` (195820), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25597), `rfcs/0015-agentic-development.md#Requirements` (28804), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24546), `rfcs/0017-harness-engineering.md` (37945), `rfcs/0023-harness-codex.md#Requirements` (6880) | 326357 | 360000 | 33643 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (3914), `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1550), `rfcs/README.md` (6330), `docs/engineering/rfc-summary.md` (27457), `docs/decisions.md` (201609) | 249906 | 360000 | 110094 |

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
| `REVIEW.md` | 3940 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 40010 chars | Budget: 180000 chars | Room: 139990 chars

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
| `docs/research/README.md` | 43075 |

Read-in-full total: 43075 chars | Budget: 225000 chars | Room: 181925 chars
