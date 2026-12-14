<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 208016 | 270000 | 61984 | none |
| `mission-commander` | 165620 | 450000 | 284380 | {brief}, {named} |
| `rfc-writer` | 451358 (max RFC) | 600000 | 148642 | {rfc}, {brief} |
| `code-agent` | 237225 (max area) | 360000 | 122775 | {area}, {brief} |
| `code-reviewer` | 39451 | 180000 | 140549 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 38821 | 225000 | 186179 | {brief}, {named} |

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
| `docs/decisions.md` | 130192 |
| `docs/engineering/rfc-summary.md` | 24857 |
| `docs/engineering/agentic-development.md` | 42396 |
| `rfcs/0000-rfc-process.md` | 5051 |
| `rfcs/README.md` | 5520 |

Read-in-full total: 208016 chars | Budget: 270000 chars | Room: 61984 chars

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
| `docs/decisions.md` | 130192 |
| `docs/engineering/rfc-summary.md` | 24857 |
| `rfcs/0000-rfc-process.md` | 5051 |
| `rfcs/README.md` | 5520 |

Read-in-full total: 165620 chars | Budget: 450000 chars | Room: 284380 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 5051 |
| `rfcs/TEMPLATE.md` | 1282 |
| `rfcs/README.md` | 5520 |
| `docs/decisions.md` | 130192 |
| `docs/engineering/rfc-summary.md` | 24857 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 166902 | 600000 | 433098 |
| `rfcs/0001-architecture.md` | 281469 | 600000 | 318531 |
| `rfcs/0002-data-model-provenance-dedup.md` | 280758 | 600000 | 319242 |
| `rfcs/0003-ingest-adapters.md` | 207441 | 600000 | 392559 |
| `rfcs/0004-threat-model.md` | 224443 | 600000 | 375557 |
| `rfcs/0005-agent-harness.md` | 338092 | 600000 | 261908 |
| `rfcs/0006-exports-and-bates-numbering.md` | 179245 | 600000 | 420755 |
| `rfcs/0007-agent-attestation.md` | 219043 | 600000 | 380957 |
| `rfcs/0008-repository-build-release.md` | 451358 | 600000 | 148642 |
| `rfcs/0009-session-exports.md` | 224962 | 600000 | 375038 |
| `rfcs/0010-updates.md` | 229931 | 600000 | 370069 |
| `rfcs/0011-user-interface.md` | 233851 | 600000 | 366149 |
| `rfcs/0012-search.md` | 404127 | 600000 | 195873 |
| `rfcs/0013-application-files-and-logging.md` | 265224 | 600000 | 334776 |
| `rfcs/0014-harness-evaluation.md` | 306391 | 600000 | 293609 |
| `rfcs/0015-agentic-development.md` | 229168 | 600000 | 370832 |
| `rfcs/0021-developer-experience-and-releases.md` | 211826 | 600000 | 388174 |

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
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4468), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1857), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4940), `rfcs/0001-architecture.md#Ingest and library` (8423), `docs/methodology.md` (19420) | 39108 | 360000 | 320892 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7320), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (19420) | 31247 | 360000 | 328753 |
| `search` | `rfcs/0012-search.md` (237225) | 237225 | 360000 | 122775 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (98322), `rfcs/0001-architecture.md#Security` (10381) | 108703 | 360000 | 251297 |
| `exports` | `rfcs/0009-session-exports.md` (58060), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (19420) | 92190 | 360000 | 267810 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11784), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5438), `rfcs/0011-user-interface.md` (66949) | 84171 | 360000 | 275829 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4188), `rfcs/0013-application-files-and-logging.md#Requirements` (24097) | 28285 | 360000 | 331715 |
| `updates` | `rfcs/0010-updates.md` (63029) | 63029 | 360000 | 296971 |
| `app-security` | `rfcs/0004-threat-model.md` (57541) | 57541 | 360000 | 302459 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (56952), `rfcs/0008-repository-build-release.md#Design` (123576), `rfcs/0008-repository-build-release.md#Security and privacy` (7497) | 188025 | 360000 | 171975 |
| `harness` | `rfcs/0005-agent-harness.md` (171190), `rfcs/0007-agent-attestation.md#Requirements` (6779), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (18572) | 221793 | 360000 | 138207 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5691), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `fixtures/AGENTS.md` (1758) | 17300 | 360000 | 342700 |
| `rfcs` | `rfcs/0000-rfc-process.md` (5051), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1282), `rfcs/README.md` (5520), `docs/engineering/rfc-summary.md` (24857), `docs/decisions.md` (130192) | 170805 | 360000 | 189195 |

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
| `REVIEW.md` | 3709 |
| `agents/hard-rules.json` | 2207 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6072 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1381 |
| `docs/engineering/agentic-development.md#H. Review` | 3368 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3294 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 39451 chars | Budget: 180000 chars | Room: 140549 chars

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
| `docs/research/README.md` | 38821 |

Read-in-full total: 38821 chars | Budget: 225000 chars | Room: 186179 chars
