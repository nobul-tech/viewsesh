<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 242152 | 270000 | 27848 | none |
| `mission-commander` | 199048 | 450000 | 250952 | {brief}, {named} |
| `rfc-writer` | 526204 (max RFC) | 600000 | 73796 | {rfc}, {brief} |
| `code-agent` | 313292 (max area) | 360000 | 46708 | {area}, {brief} |
| `code-reviewer` | 39509 | 180000 | 140491 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 39370 | 225000 | 185630 | {brief}, {named} |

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
| `docs/decisions.md` | 160291 |
| `docs/engineering/rfc-summary.md` | 27782 |
| `docs/engineering/agentic-development.md` | 43104 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5832 |

Read-in-full total: 242152 chars | Budget: 270000 chars | Room: 27848 chars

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
| `docs/decisions.md` | 160291 |
| `docs/engineering/rfc-summary.md` | 27782 |
| `rfcs/0000-rfc-process.md` | 5143 |
| `rfcs/README.md` | 5832 |

Read-in-full total: 199048 chars | Budget: 450000 chars | Room: 250952 chars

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
| `rfcs/README.md` | 5832 |
| `docs/decisions.md` | 160291 |
| `docs/engineering/rfc-summary.md` | 27782 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 200330 | 600000 | 399670 |
| `rfcs/0001-architecture.md` | 314897 | 600000 | 285103 |
| `rfcs/0002-data-model-provenance-dedup.md` | 314186 | 600000 | 285814 |
| `rfcs/0003-ingest-adapters.md` | 240869 | 600000 | 359131 |
| `rfcs/0004-threat-model.md` | 265758 | 600000 | 334242 |
| `rfcs/0005-agent-harness.md` | 394023 | 600000 | 205977 |
| `rfcs/0006-exports-and-bates-numbering.md` | 212673 | 600000 | 387327 |
| `rfcs/0007-agent-attestation.md` | 255117 | 600000 | 344883 |
| `rfcs/0008-repository-build-release.md` | 526204 | 600000 | 73796 |
| `rfcs/0009-session-exports.md` | 258390 | 600000 | 341610 |
| `rfcs/0010-updates.md` | 263359 | 600000 | 336641 |
| `rfcs/0011-user-interface.md` | 267279 | 600000 | 332721 |
| `rfcs/0012-search.md` | 437555 | 600000 | 162445 |
| `rfcs/0013-application-files-and-logging.md` | 298652 | 600000 | 301348 |
| `rfcs/0014-harness-evaluation.md` | 339819 | 600000 | 260181 |
| `rfcs/0015-agentic-development.md` | 286334 | 600000 | 313666 |
| `rfcs/0016-change-delivery-lifecycle.md` | 288620 | 600000 | 311380 |
| `rfcs/0017-harness-engineering.md` | 232286 | 600000 | 367714 |
| `rfcs/0021-developer-experience-and-releases.md` | 245254 | 600000 | 354746 |
| `rfcs/0023-harness-codex.md` | 215642 | 600000 | 384358 |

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
| `harness` | `rfcs/0005-agent-harness.md` (193693), `rfcs/0007-agent-attestation.md#Requirements` (6765), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (28500), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24718), `rfcs/0017-harness-engineering.md` (31956), `rfcs/0023-harness-codex.md#Requirements` (2408) | 313292 | 360000 | 46708 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4305), `fixtures/AGENTS.md` (1758) | 21611 | 360000 | 338389 |
| `rfcs` | `rfcs/0000-rfc-process.md` (5143), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (2030), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1282), `rfcs/README.md` (5832), `docs/engineering/rfc-summary.md` (27782), `docs/decisions.md` (160291) | 204233 | 360000 | 155767 |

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
| `REVIEW.md` | 3735 |
| `agents/hard-rules.json` | 2207 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6080 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 39509 chars | Budget: 180000 chars | Room: 140491 chars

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
| `docs/research/README.md` | 39370 |

Read-in-full total: 39370 chars | Budget: 225000 chars | Room: 185630 chars
