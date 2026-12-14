<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 206155 | 270000 | 63845 | none |
| `mission-commander` | 164283 | 450000 | 285717 | {brief}, {named} |
| `rfc-writer` | 450934 (max RFC) | 600000 | 149066 | {rfc}, {brief} |
| `code-agent` | 255444 (max area) | 360000 | 104556 | {area}, {brief} |
| `code-reviewer` | 39270 | 180000 | 140730 | {diff} |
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
| `docs/engineering/rfc-summary.md` | 26257 |
| `docs/engineering/agentic-development.md` | 41872 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 5339 |

Read-in-full total: 206155 chars | Budget: 270000 chars | Room: 63845 chars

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
| `docs/engineering/rfc-summary.md` | 26257 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 5339 |

Read-in-full total: 164283 chars | Budget: 450000 chars | Room: 285717 chars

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
| `rfcs/README.md` | 5339 |
| `docs/decisions.md` | 130192 |
| `docs/engineering/rfc-summary.md` | 26257 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 165472 | 600000 | 434528 |
| `rfcs/0001-architecture.md` | 280039 | 600000 | 319961 |
| `rfcs/0002-data-model-provenance-dedup.md` | 279328 | 600000 | 320672 |
| `rfcs/0003-ingest-adapters.md` | 203644 | 600000 | 396356 |
| `rfcs/0004-threat-model.md` | 228264 | 600000 | 371736 |
| `rfcs/0005-agent-harness.md` | 346335 | 600000 | 253665 |
| `rfcs/0006-exports-and-bates-numbering.md` | 177815 | 600000 | 422185 |
| `rfcs/0007-agent-attestation.md` | 220175 | 600000 | 379825 |
| `rfcs/0008-repository-build-release.md` | 450934 | 600000 | 149066 |
| `rfcs/0009-session-exports.md` | 223532 | 600000 | 376468 |
| `rfcs/0010-updates.md` | 228501 | 600000 | 371499 |
| `rfcs/0011-user-interface.md` | 232421 | 600000 | 367579 |
| `rfcs/0012-search.md` | 402697 | 600000 | 197303 |
| `rfcs/0013-application-files-and-logging.md` | 263794 | 600000 | 336206 |
| `rfcs/0014-harness-evaluation.md` | 304961 | 600000 | 295039 |
| `rfcs/0015-agentic-development.md` | 229807 | 600000 | 370193 |
| `rfcs/0016-change-delivery-lifecycle.md` | 250309 | 600000 | 349691 |
| `rfcs/0021-developer-experience-and-releases.md` | 210396 | 600000 | 389604 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (38172), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5091), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2887), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8865), `docs/methodology.md` (19420) | 74435 | 360000 | 285565 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4468), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1857), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4940), `rfcs/0001-architecture.md#Ingest and library` (8423), `docs/methodology.md` (19420) | 39108 | 360000 | 320892 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7320), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (19420) | 31247 | 360000 | 328753 |
| `search` | `rfcs/0012-search.md` (237225) | 237225 | 360000 | 122775 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (98322), `rfcs/0001-architecture.md#Security` (10381) | 108703 | 360000 | 251297 |
| `exports` | `rfcs/0009-session-exports.md` (58060), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (19420) | 92190 | 360000 | 267810 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11784), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5438), `rfcs/0011-user-interface.md` (66949) | 84171 | 360000 | 275829 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4188), `rfcs/0013-application-files-and-logging.md#Requirements` (24097) | 28285 | 360000 | 331715 |
| `updates` | `rfcs/0010-updates.md` (63029) | 63029 | 360000 | 296971 |
| `app-security` | `rfcs/0004-threat-model.md` (62792) | 62792 | 360000 | 297208 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (54897), `rfcs/0008-repository-build-release.md#Design` (126388), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 188861 | 360000 | 171139 |
| `harness` | `rfcs/0005-agent-harness.md` (180863), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (18536), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24028) | 255444 | 360000 | 104556 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (7768), `fixtures/AGENTS.md` (1758) | 15223 | 360000 | 344777 |
| `rfcs` | `rfcs/0000-rfc-process.md` (2495), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2246), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1189), `rfcs/README.md` (5339), `docs/engineering/rfc-summary.md` (26257), `docs/decisions.md` (130192) | 169591 | 360000 | 190409 |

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
| `REVIEW.md` | 3528 |
| `agents/hard-rules.json` | 2207 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6072 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1381 |
| `docs/engineering/agentic-development.md#H. Review` | 3368 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3294 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 39270 chars | Budget: 180000 chars | Room: 140730 chars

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
