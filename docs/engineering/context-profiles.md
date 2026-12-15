<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 244303 | 270000 | 25697 | none |
| `mission-commander` | 201199 | 450000 | 248801 | {brief}, {named} |
| `rfc-writer` | 528355 (max RFC) | 600000 | 71645 | {rfc}, {brief} |
| `code-agent` | 320113 (max area) | 360000 | 39887 | {area}, {brief} |
| `code-reviewer` | 39533 | 180000 | 140467 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 41138 | 225000 | 183862 | {brief}, {named} |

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
| `docs/engineering/rfc-summary.md` | 27798 |
| `docs/engineering/agentic-development.md` | 43104 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5958 |

Read-in-full total: 244303 chars | Budget: 270000 chars | Room: 25697 chars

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
| `docs/engineering/rfc-summary.md` | 27798 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5958 |

Read-in-full total: 201199 chars | Budget: 450000 chars | Room: 248801 chars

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
| `rfcs/README.md` | 5958 |
| `docs/decisions.md` | 162300 |
| `docs/engineering/rfc-summary.md` | 27798 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 202481 | 600000 | 397519 |
| `rfcs/0001-architecture.md` | 317048 | 600000 | 282952 |
| `rfcs/0002-data-model-provenance-dedup.md` | 316337 | 600000 | 283663 |
| `rfcs/0003-ingest-adapters.md` | 243020 | 600000 | 356980 |
| `rfcs/0004-threat-model.md` | 267909 | 600000 | 332091 |
| `rfcs/0005-agent-harness.md` | 396844 | 600000 | 203156 |
| `rfcs/0006-exports-and-bates-numbering.md` | 214824 | 600000 | 385176 |
| `rfcs/0007-agent-attestation.md` | 257268 | 600000 | 342732 |
| `rfcs/0008-repository-build-release.md` | 528355 | 600000 | 71645 |
| `rfcs/0009-session-exports.md` | 260541 | 600000 | 339459 |
| `rfcs/0010-updates.md` | 265510 | 600000 | 334490 |
| `rfcs/0011-user-interface.md` | 269430 | 600000 | 330570 |
| `rfcs/0012-search.md` | 439706 | 600000 | 160294 |
| `rfcs/0013-application-files-and-logging.md` | 300803 | 600000 | 299197 |
| `rfcs/0014-harness-evaluation.md` | 342586 | 600000 | 257414 |
| `rfcs/0015-agentic-development.md` | 289099 | 600000 | 310901 |
| `rfcs/0016-change-delivery-lifecycle.md` | 290771 | 600000 | 309229 |
| `rfcs/0017-harness-engineering.md` | 237283 | 600000 | 362717 |
| `rfcs/0021-developer-experience-and-releases.md` | 247405 | 600000 | 352595 |
| `rfcs/0023-harness-codex.md` | 226343 | 600000 | 373657 |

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
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (65938), `rfcs/0008-repository-build-release.md#Design` (143108), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 216622 | 360000 | 143378 |
| `harness` | `rfcs/0005-agent-harness.md` (194363), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25597), `rfcs/0015-agentic-development.md#Requirements` (28804), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24718), `rfcs/0017-harness-engineering.md` (34802), `rfcs/0023-harness-codex.md#Requirements` (5064) | 320113 | 360000 | 39887 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4305), `fixtures/AGENTS.md` (1758) | 21611 | 360000 | 338389 |
| `rfcs` | `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1282), `rfcs/README.md` (5958), `docs/engineering/rfc-summary.md` (27798), `docs/decisions.md` (162300) | 206384 | 360000 | 153616 |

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
| `docs/research/README.md` | 41138 |

Read-in-full total: 41138 chars | Budget: 225000 chars | Room: 183862 chars
