<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 163626 | 180000 | 16374 | none |
| `mission-commander` | 122491 | 300000 | 177509 | {brief}, {named} |
| `rfc-writer` | 395888 (max RFC) | 400000 | 4112 | {rfc}, {brief} |
| `code-agent` | 237225 (max area) | 240000 | 2775 | {area}, {brief} |
| `code-reviewer` | 38457 | 120000 | 81543 | {diff} |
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
| `docs/decisions.md` | 94010 |
| `docs/engineering/rfc-summary.md` | 22911 |
| `docs/engineering/agentic-development.md` | 41135 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3075 |

Read-in-full total: 163626 chars | Budget: 180000 chars | Room: 16374 chars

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
| `docs/decisions.md` | 94010 |
| `docs/engineering/rfc-summary.md` | 22911 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3075 |

Read-in-full total: 122491 chars | Budget: 300000 chars | Room: 177509 chars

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
| `docs/decisions.md` | 94010 |
| `docs/engineering/rfc-summary.md` | 22911 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 123680 | 400000 | 276320 |
| `rfcs/0001-architecture.md` | 238247 | 400000 | 161753 |
| `rfcs/0002-data-model-provenance-dedup.md` | 237536 | 400000 | 162464 |
| `rfcs/0003-ingest-adapters.md` | 161852 | 400000 | 238148 |
| `rfcs/0004-threat-model.md` | 181221 | 400000 | 218779 |
| `rfcs/0005-agent-harness.md` | 282762 | 400000 | 117238 |
| `rfcs/0006-exports-and-bates-numbering.md` | 136023 | 400000 | 263977 |
| `rfcs/0007-agent-attestation.md` | 175821 | 400000 | 224179 |
| `rfcs/0008-repository-build-release.md` | 395888 | 400000 | 4112 |
| `rfcs/0009-session-exports.md` | 181740 | 400000 | 218260 |
| `rfcs/0010-updates.md` | 186709 | 400000 | 213291 |
| `rfcs/0011-user-interface.md` | 190629 | 400000 | 209371 |
| `rfcs/0012-search.md` | 360905 | 400000 | 39095 |
| `rfcs/0013-application-files-and-logging.md` | 222002 | 400000 | 177998 |
| `rfcs/0014-harness-evaluation.md` | 254499 | 400000 | 145501 |
| `rfcs/0015-agentic-development.md` | 185946 | 400000 | 214054 |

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
| `search` | `rfcs/0012-search.md` (237225) | 237225 | 240000 | 2775 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (98322), `rfcs/0001-architecture.md#Security` (10381) | 108703 | 240000 | 131297 |
| `exports` | `rfcs/0009-session-exports.md` (58060), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (18889) | 91659 | 240000 | 148341 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11784), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5438), `rfcs/0011-user-interface.md` (66949) | 84171 | 240000 | 155829 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4188), `rfcs/0013-application-files-and-logging.md#Requirements` (24097) | 28285 | 240000 | 211715 |
| `updates` | `rfcs/0010-updates.md` (63029) | 63029 | 240000 | 176971 |
| `app-security` | `rfcs/0004-threat-model.md` (57541) | 57541 | 240000 | 182459 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (53117), `rfcs/0008-repository-build-release.md#Design` (120175), `rfcs/0008-repository-build-release.md#Security and privacy` (7497) | 180789 | 240000 | 59211 |
| `harness` | `rfcs/0005-agent-harness.md` (159082), `rfcs/0007-agent-attestation.md#Requirements` (6779), `rfcs/0014-harness-evaluation.md#Requirements` (24399), `rfcs/0015-agentic-development.md#Requirements` (18572) | 208832 | 240000 | 31168 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5691), `rfcs/0008-repository-build-release.md#Test-first gates` (6016), `fixtures/AGENTS.md` (1758) | 13465 | 240000 | 226535 |
| `rfcs` | `rfcs/0000-rfc-process.md` (2495), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (1664), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1189), `rfcs/README.md` (3075), `docs/engineering/rfc-summary.md` (22911), `docs/decisions.md` (94010) | 127217 | 240000 | 112783 |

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
| `REVIEW.md` | 3246 |
| `agents/hard-rules.json` | 2207 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6072 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1381 |
| `docs/engineering/agentic-development.md#H. Review` | 3368 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3294 |
| `docs/methodology.md` | 18889 |

Read-in-full total: 38457 chars | Budget: 120000 chars | Room: 81543 chars

## doc-reviewer

Context profile for independent review of one Markdown file for standards,
single source, concision, accuracy and readability.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/0015-agentic-development.md`, `docs/engineering/agentic-development.md`,
  `docs/methodology.md`, `AGENTS.md`, `rfcs/README.md`.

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
