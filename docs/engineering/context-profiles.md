<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 323907 | 405000 | 81093 | none |
| `mission-commander` | 280518 | 450000 | 169482 | {brief}, {named} |
| `rfc-writer` | 574124 (max RFC) | 600000 | 25876 | {rfc}, {brief} |
| `code-agent` | 327516 (max area) | 360000 | 32484 | {area}, {brief} |
| `code-reviewer` | 46928 | 180000 | 133072 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7448 | 225000 | 217552 | {brief}, {named} |
| `hook-writer` | 59825 | 360000 | 300175 | {brief}, {named} |
| `rfc-reviewer` | 571329 (max RFC) | 600000 | 28671 | {rfc}, {brief} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 26628 |
| `rfcs/README.md` | 16643 |

Read-in-full total: 323907 chars | Budget: 405000 chars | Room: 81093 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `rfcs/0000-rfc-process.md` | 26628 |
| `rfcs/README.md` | 16643 |

Read-in-full total: 280518 chars | Budget: 450000 chars | Room: 169482 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 26628 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16643 |
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 283313 | 600000 | 316687 |
| `rfcs/0001-architecture.md` | 400947 | 600000 | 199053 |
| `rfcs/0002-data-model-provenance-dedup.md` | 411839 | 600000 | 188161 |
| `rfcs/0003-ingest-adapters.md` | 329343 | 600000 | 270657 |
| `rfcs/0004-threat-model.md` | 352920 | 600000 | 247080 |
| `rfcs/0005-agent-harness.md` | 465036 | 600000 | 134964 |
| `rfcs/0006-exports-and-bates-numbering.md` | 300567 | 600000 | 299433 |
| `rfcs/0007-agent-attestation.md` | 342274 | 600000 | 257726 |
| `rfcs/0008-repository-build-release.md` | 574124 | 600000 | 25876 |
| `rfcs/0009-session-exports.md` | 348100 | 600000 | 251900 |
| `rfcs/0010-updates.md` | 356084 | 600000 | 243916 |
| `rfcs/0011-user-interface.md` | 358217 | 600000 | 241783 |
| `rfcs/0012-search.md` | 498955 | 600000 | 101045 |
| `rfcs/0013-application-files-and-logging.md` | 387366 | 600000 | 212634 |
| `rfcs/0014-harness-evaluation.md` | 438007 | 600000 | 161993 |
| `rfcs/0015-agentic-development.md` | 382320 | 600000 | 217680 |
| `rfcs/0016-change-delivery-lifecycle.md` | 381962 | 600000 | 218038 |
| `rfcs/0017-harness-engineering.md` | 326422 | 600000 | 273578 |
| `rfcs/0018-harness-claude-code.md` | 332479 | 600000 | 267521 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 336741 | 600000 | 263259 |
| `rfcs/0020-harness-antigravity.md` | 329858 | 600000 | 270142 |
| `rfcs/0021-developer-experience-and-releases.md` | 328681 | 600000 | 271319 |
| `rfcs/0022-api-policy-and-budgets.md` | 322865 | 600000 | 277135 |
| `rfcs/0023-harness-codex.md` | 326120 | 600000 | 273880 |
| `rfcs/0024-hook-required-context.md` | 308482 | 600000 | 291518 |
| `rfcs/0025-hook-area-context.md` | 305738 | 600000 | 294262 |
| `rfcs/0026-hook-dependency-check.md` | 302959 | 600000 | 297041 |
| `rfcs/0027-hook-credential-guard.md` | 304233 | 600000 | 295767 |
| `rfcs/0028-hook-corpus-guard.md` | 303533 | 600000 | 296467 |
| `rfcs/0029-hook-test-first.md` | 304045 | 600000 | 295955 |
| `rfcs/0030-hook-format-on-edit.md` | 299700 | 600000 | 300300 |
| `rfcs/0031-hook-lint-on-edit.md` | 300157 | 600000 | 299843 |
| `rfcs/0032-hook-decision-consistency.md` | 297629 | 600000 | 302371 |
| `rfcs/0033-hook-session-attestation.md` | 300507 | 600000 | 299493 |
| `rfcs/0034-hook-engineering-status.md` | 301120 | 600000 | 298880 |
| `rfcs/0035-hook-pr-preflight.md` | 302261 | 600000 | 297739 |
| `rfcs/0036-rfc-reader.md` | 295337 | 600000 | 304663 |
| `rfcs/0037-mcp-server.md` | 318475 | 600000 | 281525 |
| `rfcs/0038-tdd-and-verification.md` | 316187 | 600000 | 283813 |

## code-agent

Context profile for an agent implementing or changing code within one product
area.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/features.json`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`.

| Area | Counted files | Total | Budget | Room |
| --- | --- | ---: | ---: | ---: |
| `ingest` | `rfcs/0003-ingest-adapters.md` (46030), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 89284 | 360000 | 270716 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 38230 | 360000 | 321770 |
| `search` | `rfcs/0012-search.md` (215642) | 215642 | 360000 | 144358 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (104053), `rfcs/0001-architecture.md#Security` (10385) | 114438 | 360000 | 245562 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (181723), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31452), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 327516 | 360000 | 32484 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (26628), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16643), `docs/engineering/rfc-summary.md` (35932), `docs/decisions.md` (201315) | 290575 | 360000 | 69425 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `rfcs/0015-agentic-development.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 3879 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 46928 chars | Budget: 180000 chars | Room: 133072 chars

## doc-reviewer

Context profile for independent review of one Markdown file for standards,
single source, concision, accuracy and readability.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/0015-agentic-development.md`, `docs/engineering/agentic-development.md`,
  `docs/methodology.md`, `AGENTS.md`, `rfcs/README.md`,
  `docs/engineering/research-summary.md`.

Read-in-full total: 0 chars | Budget: 300000 chars | Room: 300000 chars

## researcher

Context profile for research delegates investigating technical questions,
harness behaviour or external tools.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/decisions.md`,
  `docs/engineering/rfc-summary.md`, `rfcs/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/research-summary.md` | 7448 |

Read-in-full total: 7448 chars | Budget: 225000 chars | Room: 217552 chars

## hook-writer

Context profile for authoring, qualifying and maintaining cross-harness hooks,
shims and compliance logging.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0024-hook-required-context.md`,
  `rfcs/0025-hook-area-context.md`, `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `rfcs/0005-agent-harness.md#Hooks` | 11296 |
| `rfcs/0017-harness-engineering.md` | 43109 |
| `agents/rules/harness.md` | 5420 |

Read-in-full total: 59825 chars | Budget: 360000 chars | Room: 300175 chars

## rfc-reviewer

Context profile for independent, read-only engineering and specification review
of viewsesh RFCs.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/TEMPLATE.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 26628 |
| `rfcs/README.md` | 16643 |
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 280518 | 600000 | 319482 |
| `rfcs/0001-architecture.md` | 398152 | 600000 | 201848 |
| `rfcs/0002-data-model-provenance-dedup.md` | 409044 | 600000 | 190956 |
| `rfcs/0003-ingest-adapters.md` | 326548 | 600000 | 273452 |
| `rfcs/0004-threat-model.md` | 350125 | 600000 | 249875 |
| `rfcs/0005-agent-harness.md` | 462241 | 600000 | 137759 |
| `rfcs/0006-exports-and-bates-numbering.md` | 297772 | 600000 | 302228 |
| `rfcs/0007-agent-attestation.md` | 339479 | 600000 | 260521 |
| `rfcs/0008-repository-build-release.md` | 571329 | 600000 | 28671 |
| `rfcs/0009-session-exports.md` | 345305 | 600000 | 254695 |
| `rfcs/0010-updates.md` | 353289 | 600000 | 246711 |
| `rfcs/0011-user-interface.md` | 355422 | 600000 | 244578 |
| `rfcs/0012-search.md` | 496160 | 600000 | 103840 |
| `rfcs/0013-application-files-and-logging.md` | 384571 | 600000 | 215429 |
| `rfcs/0014-harness-evaluation.md` | 435212 | 600000 | 164788 |
| `rfcs/0015-agentic-development.md` | 379525 | 600000 | 220475 |
| `rfcs/0016-change-delivery-lifecycle.md` | 379167 | 600000 | 220833 |
| `rfcs/0017-harness-engineering.md` | 323627 | 600000 | 276373 |
| `rfcs/0018-harness-claude-code.md` | 329684 | 600000 | 270316 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 333946 | 600000 | 266054 |
| `rfcs/0020-harness-antigravity.md` | 327063 | 600000 | 272937 |
| `rfcs/0021-developer-experience-and-releases.md` | 325886 | 600000 | 274114 |
| `rfcs/0022-api-policy-and-budgets.md` | 320070 | 600000 | 279930 |
| `rfcs/0023-harness-codex.md` | 323325 | 600000 | 276675 |
| `rfcs/0024-hook-required-context.md` | 305687 | 600000 | 294313 |
| `rfcs/0025-hook-area-context.md` | 302943 | 600000 | 297057 |
| `rfcs/0026-hook-dependency-check.md` | 300164 | 600000 | 299836 |
| `rfcs/0027-hook-credential-guard.md` | 301438 | 600000 | 298562 |
| `rfcs/0028-hook-corpus-guard.md` | 300738 | 600000 | 299262 |
| `rfcs/0029-hook-test-first.md` | 301250 | 600000 | 298750 |
| `rfcs/0030-hook-format-on-edit.md` | 296905 | 600000 | 303095 |
| `rfcs/0031-hook-lint-on-edit.md` | 297362 | 600000 | 302638 |
| `rfcs/0032-hook-decision-consistency.md` | 294834 | 600000 | 305166 |
| `rfcs/0033-hook-session-attestation.md` | 297712 | 600000 | 302288 |
| `rfcs/0034-hook-engineering-status.md` | 298325 | 600000 | 301675 |
| `rfcs/0035-hook-pr-preflight.md` | 299466 | 600000 | 300534 |
| `rfcs/0036-rfc-reader.md` | 292542 | 600000 | 307458 |
| `rfcs/0037-mcp-server.md` | 315680 | 600000 | 284320 |
| `rfcs/0038-tdd-and-verification.md` | 313392 | 600000 | 286608 |
