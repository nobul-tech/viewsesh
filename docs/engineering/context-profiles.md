<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 184467 | 270000 | 85533 | none |
| `mission-commander` | 142595 | 450000 | 307405 | {brief}, {named} |
| `rfc-writer` | 415992 (max RFC) | 600000 | 184008 | {rfc}, {brief} |
| `code-agent` | 237225 (max area) | 360000 | 122775 | {area}, {brief} |
| `code-reviewer` | 39270 | 180000 | 140730 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 33220 | 225000 | 191780 | {brief}, {named} |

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
| `docs/decisions.md` | 112052 |
| `docs/engineering/rfc-summary.md` | 24852 |
| `docs/engineering/agentic-development.md` | 41872 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3196 |

Read-in-full total: 184467 chars | Budget: 270000 chars | Room: 85533 chars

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
| `docs/decisions.md` | 112052 |
| `docs/engineering/rfc-summary.md` | 24852 |
| `rfcs/0000-rfc-process.md` | 2495 |
| `rfcs/README.md` | 3196 |

Read-in-full total: 142595 chars | Budget: 450000 chars | Room: 307405 chars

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
| `rfcs/README.md` | 3196 |
| `docs/decisions.md` | 112052 |
| `docs/engineering/rfc-summary.md` | 24852 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 143784 | 600000 | 456216 |
| `rfcs/0001-architecture.md` | 258351 | 600000 | 341649 |
| `rfcs/0002-data-model-provenance-dedup.md` | 257640 | 600000 | 342360 |
| `rfcs/0003-ingest-adapters.md` | 181956 | 600000 | 418044 |
| `rfcs/0004-threat-model.md` | 201325 | 600000 | 398675 |
| `rfcs/0005-agent-harness.md` | 314974 | 600000 | 285026 |
| `rfcs/0006-exports-and-bates-numbering.md` | 156127 | 600000 | 443873 |
| `rfcs/0007-agent-attestation.md` | 195925 | 600000 | 404075 |
| `rfcs/0008-repository-build-release.md` | 415992 | 600000 | 184008 |
| `rfcs/0009-session-exports.md` | 201844 | 600000 | 398156 |
| `rfcs/0010-updates.md` | 206813 | 600000 | 393187 |
| `rfcs/0011-user-interface.md` | 210733 | 600000 | 389267 |
| `rfcs/0012-search.md` | 381009 | 600000 | 218991 |
| `rfcs/0013-application-files-and-logging.md` | 242106 | 600000 | 357894 |
| `rfcs/0014-harness-evaluation.md` | 283273 | 600000 | 316727 |
| `rfcs/0015-agentic-development.md` | 206050 | 600000 | 393950 |
| `rfcs/0021-developer-experience-and-releases.md` | 186442 | 600000 | 413558 |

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
| `app-security` | `rfcs/0004-threat-model.md` (57541) | 57541 | 360000 | 302459 |
| `build` | `rfcs/0008-repository-build-release.md#Requirements` (53117), `rfcs/0008-repository-build-release.md#Design` (120175), `rfcs/0008-repository-build-release.md#Security and privacy` (7497) | 180789 | 360000 | 179211 |
| `harness` | `rfcs/0005-agent-harness.md` (171190), `rfcs/0007-agent-attestation.md#Requirements` (6779), `rfcs/0014-harness-evaluation.md#Requirements` (25252), `rfcs/0015-agentic-development.md#Requirements` (18572) | 221793 | 360000 | 138207 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5691), `rfcs/0008-repository-build-release.md#Test-first gates` (6016), `fixtures/AGENTS.md` (1758) | 13465 | 360000 | 346535 |
| `rfcs` | `rfcs/0000-rfc-process.md` (2495), `rfcs/0008-repository-build-release.md#Amendments to RFC-0000` (1664), `rfcs/0005-agent-harness.md#RFC summary` (1873), `rfcs/TEMPLATE.md` (1189), `rfcs/README.md` (3196), `docs/engineering/rfc-summary.md` (24852), `docs/decisions.md` (112052) | 147321 | 360000 | 212679 |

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
| `docs/research/README.md` | 33220 |

Read-in-full total: 33220 chars | Budget: 225000 chars | Room: 191780 chars
