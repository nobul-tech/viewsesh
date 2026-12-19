<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 307041 | 405000 | 97959 | none |
| `mission-commander` | 263652 | 450000 | 186348 | {brief}, {named} |
| `rfc-writer` | 599478 (max RFC) | 600000 | 522 | {rfc}, {brief} |
| `code-agent` | 325512 (max area) | 360000 | 34488 | {area}, {brief} |
| `code-reviewer` | 40037 | 180000 | 139963 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 47207 | 225000 | 177793 | {brief}, {named} |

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
| `docs/decisions.md` | 202076 |
| `docs/engineering/rfc-summary.md` | 26106 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20715 |
| `rfcs/README.md` | 14755 |

Read-in-full total: 307041 chars | Budget: 405000 chars | Room: 97959 chars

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
| `docs/decisions.md` | 202076 |
| `docs/engineering/rfc-summary.md` | 26106 |
| `rfcs/0000-rfc-process.md` | 20715 |
| `rfcs/README.md` | 14755 |

Read-in-full total: 263652 chars | Budget: 450000 chars | Room: 186348 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 20715 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 14755 |
| `docs/decisions.md` | 202076 |
| `docs/engineering/rfc-summary.md` | 26106 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 266447 | 600000 | 333553 |
| `rfcs/0001-architecture.md` | 381662 | 600000 | 218338 |
| `rfcs/0002-data-model-provenance-dedup.md` | 380303 | 600000 | 219697 |
| `rfcs/0003-ingest-adapters.md` | 306986 | 600000 | 293014 |
| `rfcs/0004-threat-model.md` | 332145 | 600000 | 267855 |
| `rfcs/0005-agent-harness.md` | 463462 | 600000 | 136538 |
| `rfcs/0006-exports-and-bates-numbering.md` | 278790 | 600000 | 321210 |
| `rfcs/0007-agent-attestation.md` | 325917 | 600000 | 274083 |
| `rfcs/0008-repository-build-release.md` | 599478 | 600000 | 522 |
| `rfcs/0009-session-exports.md` | 324507 | 600000 | 275493 |
| `rfcs/0010-updates.md` | 330922 | 600000 | 269078 |
| `rfcs/0011-user-interface.md` | 333396 | 600000 | 266604 |
| `rfcs/0012-search.md` | 503672 | 600000 | 96328 |
| `rfcs/0013-application-files-and-logging.md` | 366143 | 600000 | 233857 |
| `rfcs/0014-harness-evaluation.md` | 406552 | 600000 | 193448 |
| `rfcs/0015-agentic-development.md` | 365057 | 600000 | 234943 |
| `rfcs/0016-change-delivery-lifecycle.md` | 364836 | 600000 | 235164 |
| `rfcs/0017-harness-engineering.md` | 304392 | 600000 | 295608 |
| `rfcs/0021-developer-experience-and-releases.md` | 310919 | 600000 | 289081 |
| `rfcs/0023-harness-codex.md` | 302650 | 600000 | 297350 |
| `rfcs/0036-rfc-reader.md` | 270070 | 600000 | 329930 |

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
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4468), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1857), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4940), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (19420) | 39112 | 360000 | 320888 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7320), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (19420) | 31247 | 360000 | 328753 |
| `search` | `rfcs/0012-search.md` (237225) | 237225 | 360000 | 122775 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (99696), `rfcs/0001-architecture.md#Security` (10385) | 110081 | 360000 | 249919 |
| `exports` | `rfcs/0009-session-exports.md` (58060), `rfcs/0006-exports-and-bates-numbering.md` (12343), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (19420) | 92190 | 360000 | 267810 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (66949) | 84181 | 360000 | 275819 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (23957) | 28149 | 360000 | 331851 |
| `updates` | `rfcs/0010-updates.md` (64475) | 64475 | 360000 | 295525 |
| `app-security` | `rfcs/0004-threat-model.md` (65698) | 65698 | 360000 | 294302 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (66870), `rfcs/0008-repository-build-release.md#Design` (146071), `rfcs/0008-repository-build-release.md#Security and privacy` (7576) | 231298 | 360000 | 128702 |
| `harness` | `rfcs/0005-agent-harness.md` (197015), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (25597), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (37945), `rfcs/0023-harness-codex.md#Requirements` (6880) | 325512 | 360000 | 34488 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20715), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (14755), `docs/engineering/rfc-summary.md` (26106), `docs/decisions.md` (202076) | 273709 | 360000 | 86291 |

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
| `REVIEW.md` | 3967 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 19420 |

Read-in-full total: 40037 chars | Budget: 180000 chars | Room: 139963 chars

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
| `docs/research/README.md` | 47207 |

Read-in-full total: 47207 chars | Budget: 225000 chars | Room: 177793 chars
