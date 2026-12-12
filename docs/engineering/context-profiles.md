<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 152187 | 180000 | 27813 | none |
| `mission-commander` | 111050 | 300000 | 188950 | {brief}, {named} |
| `rfc-writer` | 376262 (max RFC) | 400000 | 23738 | {rfc}, {brief} |
| `code-agent` | 235821 (max area) | 240000 | 4179 | {area}, {brief} |
| `code-reviewer` | 38259 | 120000 | 81741 | {diff} |
| `doc-reviewer` | 0 | 200000 | 200000 | {file} |
| `researcher` | 25623 | 150000 | 124377 | {brief}, {named} |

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
| `docs/decisions.md` | 82435 |
| `docs/engineering/rfc-summary.md` | 23045 |
| `docs/engineering/agentic-development.md` | 41137 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3075 |

Read-in-full total: 152187 chars | Budget: 180000 chars | Room: 27813 chars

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
| `docs/decisions.md` | 82435 |
| `docs/engineering/rfc-summary.md` | 23045 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3075 |

Read-in-full total: 111050 chars | Budget: 300000 chars | Room: 188950 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/TEMPLATE.md` | 1189 |
| `rfcs/README.md` | 3075 |
| `docs/decisions.md` | 82435 |
| `docs/engineering/rfc-summary.md` | 23045 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 112239 | 400000 | 287761 |
| `rfcs/0001-architecture.md` | 225808 | 400000 | 174192 |
| `rfcs/0002-data-model-provenance-dedup.md` | 226095 | 400000 | 173905 |
| `rfcs/0003-ingest-adapters.md` | 150411 | 400000 | 249589 |
| `rfcs/0004-threat-model.md` | 166421 | 400000 | 233579 |
| `rfcs/0005-agent-harness.md` | 261875 | 400000 | 138125 |
| `rfcs/0006-exports-and-bates-numbering.md` | 124582 | 400000 | 275418 |
| `rfcs/0007-agent-attestation.md` | 161398 | 400000 | 238602 |
| `rfcs/0008-repository-build-release.md` | 376262 | 400000 | 23738 |
| `rfcs/0009-session-exports.md` | 169763 | 400000 | 230237 |
| `rfcs/0010-updates.md` | 175268 | 400000 | 224732 |
| `rfcs/0011-user-interface.md` | 179188 | 400000 | 220812 |
| `rfcs/0012-search.md` | 348060 | 400000 | 51940 |
| `rfcs/0013-application-files-and-logging.md` | 210561 | 400000 | 189439 |
| `rfcs/0014-harness-evaluation.md` | 236158 | 400000 | 163842 |
| `rfcs/0015-agentic-development.md` | 173552 | 400000 | 226448 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (38172), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5091), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2887), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8865), `docs/methodology.md` (18889) | 73904 | 240000 | 166096 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4468), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1857), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4940), `rfcs/0001-architecture.md#Ingest and library` (8423), `docs/methodology.md` (18889) | 38577 | 240000 | 201423 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7320), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (18889) | 30716 | 240000 | 209284 |
| `search` | `rfcs/0012-search.md` (235821) | 235821 | 240000 | 4179 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (98322), `rfcs/0001-architecture.md#Security` (10381) | 108703 | 240000 | 131297 |
| `exports` | `rfcs/0009-session-exports.md` (57524), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (18889) | 91123 | 240000 | 148877 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11784), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5438), `rfcs/0011-user-interface.md` (66949) | 84171 | 240000 | 155829 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4188), `rfcs/0013-application-files-and-logging.md#Requirements` (24097) | 28285 | 240000 | 211715 |
| `updates` | `rfcs/0010-updates.md` (63029) | 63029 | 240000 | 176971 |
| `app-security` | `rfcs/0004-threat-model.md` (54182) | 54182 | 240000 | 185818 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (44105), `rfcs/0008-repository-build-release.md#Design` (121371), `rfcs/0008-repository-build-release.md#Security and privacy` (7505) | 172981 | 240000 | 67019 |
| `harness` | `rfcs/0005-agent-harness.md` (149636), `rfcs/0007-agent-attestation.md#Requirements` (5984), `rfcs/0014-harness-evaluation.md#Requirements` (22811), `rfcs/0015-agentic-development.md#Requirements` (18572) | 197003 | 240000 | 42997 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5691), `rfcs/0008-repository-build-release.md#Test-first gates` (5460), `fixtures/AGENTS.md` (1758) | 12909 | 240000 | 227091 |
| `rfcs` | `rfcs/0000-rfc-process.md` (2495), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (1664), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1189), `rfcs/README.md` (3075), `docs/engineering/rfc-summary.md` (23045), `docs/decisions.md` (82435) | 115776 | 240000 | 124224 |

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
| `REVIEW.md` | 3048 |
| `agents/hard-rules.json` | 2207 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6072 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1381 |
| `docs/engineering/agentic-development.md#H. Review` | 3368 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3294 |
| `docs/methodology.md` | 18889 |

Read-in-full total: 38259 chars | Budget: 120000 chars | Room: 81741 chars

## doc-reviewer

Context profile for independent review of one Markdown file for standards,
single source and concision.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `docs/engineering/agentic-development.md`, `docs/methodology.md`, `AGENTS.md`,
  `rfcs/README.md`.

Read-in-full total: 0 chars | Budget: 200000 chars | Room: 200000 chars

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
| `docs/research/README.md` | 25623 |

Read-in-full total: 25623 chars | Budget: 150000 chars | Room: 124377 chars
