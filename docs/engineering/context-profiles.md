<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 149639 | 180000 | 30361 | none |
| `mission-commander` | 109064 | 300000 | 190936 | {brief}, {named} |
| `rfc-writer` | 374276 (max RFC) | 400000 | 25724 | {rfc}, {brief} |
| `code-agent` | 235226 (max area) | 240000 | 4774 | {area}, {brief} |
| `code-reviewer` | 38181 | 120000 | 81819 | {diff} |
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
| `docs/decisions.md` | 80545 |
| `docs/engineering/rfc-summary.md` | 22949 |
| `docs/engineering/agentic-development.md` | 40575 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3075 |

Read-in-full total: 149639 chars | Budget: 180000 chars | Room: 30361 chars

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
| `docs/decisions.md` | 80545 |
| `docs/engineering/rfc-summary.md` | 22949 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3075 |

Read-in-full total: 109064 chars | Budget: 300000 chars | Room: 190936 chars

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
| `docs/decisions.md` | 80545 |
| `docs/engineering/rfc-summary.md` | 22949 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 110253 | 400000 | 289747 |
| `rfcs/0001-architecture.md` | 223822 | 400000 | 176178 |
| `rfcs/0002-data-model-provenance-dedup.md` | 224109 | 400000 | 175891 |
| `rfcs/0003-ingest-adapters.md` | 148425 | 400000 | 251575 |
| `rfcs/0004-threat-model.md` | 164435 | 400000 | 235565 |
| `rfcs/0005-agent-harness.md` | 259535 | 400000 | 140465 |
| `rfcs/0006-exports-and-bates-numbering.md` | 122596 | 400000 | 277404 |
| `rfcs/0007-agent-attestation.md` | 159412 | 400000 | 240588 |
| `rfcs/0008-repository-build-release.md` | 374276 | 400000 | 25724 |
| `rfcs/0009-session-exports.md` | 167777 | 400000 | 232223 |
| `rfcs/0010-updates.md` | 173282 | 400000 | 226718 |
| `rfcs/0011-user-interface.md` | 176927 | 400000 | 223073 |
| `rfcs/0012-search.md` | 345479 | 400000 | 54521 |
| `rfcs/0013-application-files-and-logging.md` | 208575 | 400000 | 191425 |
| `rfcs/0014-harness-evaluation.md` | 233897 | 400000 | 166103 |
| `rfcs/0015-agentic-development.md` | 169370 | 400000 | 230630 |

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
| `search` | `rfcs/0012-search.md` (235226) | 235226 | 240000 | 4774 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (98322), `rfcs/0001-architecture.md#Security` (10381) | 108703 | 240000 | 131297 |
| `exports` | `rfcs/0009-session-exports.md` (57524), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (18889) | 91123 | 240000 | 148877 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11784), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5438), `rfcs/0011-user-interface.md` (66674) | 83896 | 240000 | 156104 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4188), `rfcs/0013-application-files-and-logging.md#Requirements` (24097) | 28285 | 240000 | 211715 |
| `updates` | `rfcs/0010-updates.md` (63029) | 63029 | 240000 | 176971 |
| `app-security` | `rfcs/0004-threat-model.md` (54182) | 54182 | 240000 | 185818 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (44105), `rfcs/0008-repository-build-release.md#Design` (121371), `rfcs/0008-repository-build-release.md#Security and privacy` (7505) | 172981 | 240000 | 67019 |
| `harness` | `rfcs/0005-agent-harness.md` (149282), `rfcs/0007-agent-attestation.md` (49159), `rfcs/0014-harness-evaluation.md#Requirements` (22811) | 221252 | 240000 | 18748 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5691), `rfcs/0008-repository-build-release.md#Test-first gates` (5460), `fixtures/AGENTS.md` (1758) | 12909 | 240000 | 227091 |
| `rfcs` | `rfcs/0000-rfc-process.md` (2495), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (1664), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1189), `rfcs/README.md` (3075), `docs/engineering/rfc-summary.md` (22949), `docs/decisions.md` (80545) | 113790 | 240000 | 126210 |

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
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3216 |
| `docs/methodology.md` | 18889 |

Read-in-full total: 38181 chars | Budget: 120000 chars | Room: 81819 chars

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
