<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 244261 | 270000 | 25739 | none |
| `mission-commander` | 201157 | 450000 | 248843 | {brief}, {named} |
| `rfc-writer` | 510443 (max RFC) | 600000 | 89557 | {rfc}, {brief} |
| `code-agent` | 315759 (max area) | 360000 | 44241 | {area}, {brief} |
| `code-reviewer` | 39533 | 180000 | 140467 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 40026 | 225000 | 184974 | {brief}, {named} |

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
| `docs/decisions.md` | 162300 |
| `docs/engineering/rfc-summary.md` | 27774 |
| `docs/engineering/agentic-development.md` | 43104 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5940 |

Read-in-full total: 244261 chars | Budget: 270000 chars | Room: 25739 chars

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
| `docs/decisions.md` | 162300 |
| `docs/engineering/rfc-summary.md` | 27774 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5940 |

Read-in-full total: 201157 chars | Budget: 450000 chars | Room: 248843 chars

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
| `rfcs/README.md` | 5940 |
| `docs/decisions.md` | 162300 |
| `docs/engineering/rfc-summary.md` | 27774 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 202439 | 600000 | 397561 |
| `rfcs/0001-architecture.md` | 317006 | 600000 | 282994 |
| `rfcs/0002-data-model-provenance-dedup.md` | 316295 | 600000 | 283705 |
| `rfcs/0003-ingest-adapters.md` | 242978 | 600000 | 357022 |
| `rfcs/0004-threat-model.md` | 267867 | 600000 | 332133 |
| `rfcs/0005-agent-harness.md` | 393638 | 600000 | 206362 |
| `rfcs/0006-exports-and-bates-numbering.md` | 214782 | 600000 | 385218 |
| `rfcs/0007-agent-attestation.md` | 257226 | 600000 | 342774 |
| `rfcs/0008-repository-build-release.md` | 510443 | 600000 | 89557 |
| `rfcs/0009-session-exports.md` | 260499 | 600000 | 339501 |
| `rfcs/0010-updates.md` | 265468 | 600000 | 334532 |
| `rfcs/0011-user-interface.md` | 269388 | 600000 | 330612 |
| `rfcs/0012-search.md` | 439664 | 600000 | 160336 |
| `rfcs/0013-application-files-and-logging.md` | 300761 | 600000 | 299239 |
| `rfcs/0014-harness-evaluation.md` | 342535 | 600000 | 257465 |
| `rfcs/0015-agentic-development.md` | 289061 | 600000 | 310939 |
| `rfcs/0016-change-delivery-lifecycle.md` | 290729 | 600000 | 309271 |
| `rfcs/0017-harness-engineering.md` | 236219 | 600000 | 363781 |
| `rfcs/0021-developer-experience-and-releases.md` | 247363 | 600000 | 352637 |
| `rfcs/0023-harness-codex.md` | 223288 | 600000 | 376712 |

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
| `app-security` | `rfcs/0004-threat-model.md` (65428) | 65428 | 360000 | 294572 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (61632), `rfcs/0008-repository-build-release.md#Design` (133065), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 202273 | 360000 | 157727 |
| `harness` | `rfcs/0005-agent-harness.md` (191199), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25590), `rfcs/0015-agentic-development.md#Requirements` (28837), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24718), `rfcs/0017-harness-engineering.md` (33780), `rfcs/0023-harness-codex.md#Requirements` (4870) | 315759 | 360000 | 44241 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `fixtures/AGENTS.md` (1758) | 17306 | 360000 | 342694 |
| `rfcs` | `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1282), `rfcs/README.md` (5940), `docs/engineering/rfc-summary.md` (27774), `docs/decisions.md` (162300) | 206342 | 360000 | 153658 |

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
| `REVIEW.md` | 3748 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6080 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 39533 chars | Budget: 180000 chars | Room: 140467 chars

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
| `docs/research/README.md` | 40026 |

Read-in-full total: 40026 chars | Budget: 225000 chars | Room: 184974 chars
