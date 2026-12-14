<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 229174 | 270000 | 40826 | none |
| `mission-commander` | 186778 | 450000 | 263222 | {brief}, {named} |
| `rfc-writer` | 498530 (max RFC) | 600000 | 101470 | {rfc}, {brief} |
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
| `docs/decisions.md` | 151198 |
| `docs/engineering/rfc-summary.md` | 24917 |
| `docs/engineering/agentic-development.md` | 42396 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5520 |

Read-in-full total: 229174 chars | Budget: 270000 chars | Room: 40826 chars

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
| `docs/decisions.md` | 151198 |
| `docs/engineering/rfc-summary.md` | 24917 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5520 |

Read-in-full total: 186778 chars | Budget: 450000 chars | Room: 263222 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/TEMPLATE.md` | 1282 |
| `rfcs/README.md` | 5520 |
| `docs/decisions.md` | 151198 |
| `docs/engineering/rfc-summary.md` | 24917 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 188060 | 600000 | 411940 |
| `rfcs/0001-architecture.md` | 302627 | 600000 | 297373 |
| `rfcs/0002-data-model-provenance-dedup.md` | 301916 | 600000 | 298084 |
| `rfcs/0003-ingest-adapters.md` | 228599 | 600000 | 371401 |
| `rfcs/0004-threat-model.md` | 245601 | 600000 | 354399 |
| `rfcs/0005-agent-harness.md` | 371750 | 600000 | 228250 |
| `rfcs/0006-exports-and-bates-numbering.md` | 200403 | 600000 | 399597 |
| `rfcs/0007-agent-attestation.md` | 240201 | 600000 | 359799 |
| `rfcs/0008-repository-build-release.md` | 498530 | 600000 | 101470 |
| `rfcs/0009-session-exports.md` | 246120 | 600000 | 353880 |
| `rfcs/0010-updates.md` | 251089 | 600000 | 348911 |
| `rfcs/0011-user-interface.md` | 255009 | 600000 | 344991 |
| `rfcs/0012-search.md` | 425285 | 600000 | 174715 |
| `rfcs/0013-application-files-and-logging.md` | 286382 | 600000 | 313618 |
| `rfcs/0014-harness-evaluation.md` | 327549 | 600000 | 272451 |
| `rfcs/0015-agentic-development.md` | 258393 | 600000 | 341607 |
| `rfcs/0021-developer-experience-and-releases.md` | 232984 | 600000 | 367016 |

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
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (63014), `rfcs/0008-repository-build-release.md#Design` (135969), `rfcs/0008-repository-build-release.md#Security and privacy` (7497) | 206480 | 360000 | 153520 |
| `harness` | `rfcs/0005-agent-harness.md` (183690), `rfcs/0007-agent-attestation.md#Requirements` (6779), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (21431) | 237152 | 360000 | 122848 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5691), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4367), `fixtures/AGENTS.md` (1758) | 21667 | 360000 | 338333 |
| `rfcs` | `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1282), `rfcs/README.md` (5520), `docs/engineering/rfc-summary.md` (24917), `docs/decisions.md` (151198) | 191963 | 360000 | 168037 |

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
