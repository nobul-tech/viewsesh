<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 233149 | 270000 | 36851 | none |
| `mission-commander` | 190753 | 450000 | 259247 | {brief}, {named} |
| `rfc-writer` | 510706 (max RFC) | 600000 | 89294 | {rfc}, {brief} |
| `code-agent` | 279024 (max area) | 360000 | 80976 | {area}, {brief} |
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
| `docs/decisions.md` | 153638 |
| `docs/engineering/rfc-summary.md` | 26367 |
| `docs/engineering/agentic-development.md` | 42396 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5605 |

Read-in-full total: 233149 chars | Budget: 270000 chars | Room: 36851 chars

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
| `docs/decisions.md` | 153638 |
| `docs/engineering/rfc-summary.md` | 26367 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5605 |

Read-in-full total: 190753 chars | Budget: 450000 chars | Room: 259247 chars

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
| `rfcs/README.md` | 5605 |
| `docs/decisions.md` | 153638 |
| `docs/engineering/rfc-summary.md` | 26367 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 192035 | 600000 | 407965 |
| `rfcs/0001-architecture.md` | 306602 | 600000 | 293398 |
| `rfcs/0002-data-model-provenance-dedup.md` | 305891 | 600000 | 294109 |
| `rfcs/0003-ingest-adapters.md` | 232574 | 600000 | 367426 |
| `rfcs/0004-threat-model.md` | 254827 | 600000 | 345173 |
| `rfcs/0005-agent-harness.md` | 385824 | 600000 | 214176 |
| `rfcs/0006-exports-and-bates-numbering.md` | 204378 | 600000 | 395622 |
| `rfcs/0007-agent-attestation.md` | 246822 | 600000 | 353178 |
| `rfcs/0008-repository-build-release.md` | 510706 | 600000 | 89294 |
| `rfcs/0009-session-exports.md` | 250095 | 600000 | 349905 |
| `rfcs/0010-updates.md` | 255064 | 600000 | 344936 |
| `rfcs/0011-user-interface.md` | 258984 | 600000 | 341016 |
| `rfcs/0012-search.md` | 429260 | 600000 | 170740 |
| `rfcs/0013-application-files-and-logging.md` | 290357 | 600000 | 309643 |
| `rfcs/0014-harness-evaluation.md` | 331524 | 600000 | 268476 |
| `rfcs/0015-agentic-development.md` | 278039 | 600000 | 321961 |
| `rfcs/0016-change-delivery-lifecycle.md` | 280325 | 600000 | 319675 |
| `rfcs/0021-developer-experience-and-releases.md` | 236959 | 600000 | 363041 |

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
| `app-security` | `rfcs/0004-threat-model.md` (62792) | 62792 | 360000 | 297208 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (63014), `rfcs/0008-repository-build-release.md#Design` (140380), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 210970 | 360000 | 149030 |
| `harness` | `rfcs/0005-agent-harness.md` (193789), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (28500), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24718) | 279024 | 360000 | 80976 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4367), `fixtures/AGENTS.md` (1758) | 21673 | 360000 | 338327 |
| `rfcs` | `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1282), `rfcs/README.md` (5605), `docs/engineering/rfc-summary.md` (26367), `docs/decisions.md` (153638) | 195938 | 360000 | 164062 |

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
