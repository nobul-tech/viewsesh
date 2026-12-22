<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 337600 | 405000 | 67400 | none |
| `mission-commander` | 294211 | 450000 | 155789 | {brief}, {named} |
| `rfc-writer` | 543624 (max RFC) | 600000 | 56376 | {rfc}, {brief} |
| `rfc-reviewer` | 303048 (max RFC) | 360000 | 56952 | {rfc} |
| `code-agent` | 306042 (max area) | 360000 | 53958 | {area}, {brief} |
| `code-reviewer` | 47610 | 180000 | 132390 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7448 | 225000 | 217552 | {brief}, {named} |
| `hook-writer` | 55493 | 360000 | 304507 | {brief}, {named} |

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
| `docs/decisions.md` | 201575 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/README.md` | 17213 |

Read-in-full total: 337600 chars | Budget: 405000 chars | Room: 67400 chars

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
| `docs/decisions.md` | 201575 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/README.md` | 17213 |

Read-in-full total: 294211 chars | Budget: 450000 chars | Room: 155789 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 17213 |
| `docs/decisions.md` | 201575 |
| `docs/engineering/rfc-summary.md` | 34979 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 298032 | 600000 | 301968 |
| `rfcs/0001-architecture.md` | 373615 | 600000 | 226385 |
| `rfcs/0002-data-model-provenance-dedup.md` | 388826 | 600000 | 211174 |
| `rfcs/0003-ingest-adapters.md` | 332501 | 600000 | 267499 |
| `rfcs/0004-threat-model.md` | 342930 | 600000 | 257070 |
| `rfcs/0005-agent-harness.md` | 462539 | 600000 | 137461 |
| `rfcs/0006-exports-and-bates-numbering.md` | 314371 | 600000 | 285629 |
| `rfcs/0007-agent-attestation.md` | 344042 | 600000 | 255958 |
| `rfcs/0008-repository-build-release.md` | 543624 | 600000 | 56376 |
| `rfcs/0009-session-exports.md` | 348013 | 600000 | 251987 |
| `rfcs/0010-updates.md` | 349458 | 600000 | 250542 |
| `rfcs/0011-user-interface.md` | 355304 | 600000 | 244696 |
| `rfcs/0012-search.md` | 448096 | 600000 | 151904 |
| `rfcs/0013-application-files-and-logging.md` | 371529 | 600000 | 228471 |
| `rfcs/0014-harness-evaluation.md` | 425547 | 600000 | 174453 |
| `rfcs/0015-agentic-development.md` | 371681 | 600000 | 228319 |
| `rfcs/0016-change-delivery-lifecycle.md` | 373743 | 600000 | 226257 |
| `rfcs/0017-harness-engineering.md` | 336894 | 600000 | 263106 |
| `rfcs/0018-harness-claude-code.md` | 344955 | 600000 | 255045 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 347596 | 600000 | 252404 |
| `rfcs/0020-harness-antigravity.md` | 342597 | 600000 | 257403 |
| `rfcs/0021-developer-experience-and-releases.md` | 340083 | 600000 | 259917 |
| `rfcs/0022-api-policy-and-budgets.md` | 332212 | 600000 | 267788 |
| `rfcs/0023-harness-codex.md` | 338137 | 600000 | 261863 |
| `rfcs/0024-hook-required-context.md` | 321465 | 600000 | 278535 |
| `rfcs/0025-hook-area-context.md` | 318671 | 600000 | 281329 |
| `rfcs/0026-hook-dependency-check.md` | 316206 | 600000 | 283794 |
| `rfcs/0027-hook-credential-guard.md` | 317031 | 600000 | 282969 |
| `rfcs/0028-hook-corpus-guard.md` | 321110 | 600000 | 278890 |
| `rfcs/0029-hook-test-first.md` | 323058 | 600000 | 276942 |
| `rfcs/0030-hook-format-on-edit.md` | 313181 | 600000 | 286819 |
| `rfcs/0031-hook-lint-on-edit.md` | 313490 | 600000 | 286510 |
| `rfcs/0032-hook-decision-consistency.md` | 311749 | 600000 | 288251 |
| `rfcs/0033-hook-session-attestation.md` | 313975 | 600000 | 286025 |
| `rfcs/0034-hook-engineering-status.md` | 314621 | 600000 | 285379 |
| `rfcs/0035-hook-pr-preflight.md` | 315453 | 600000 | 284547 |
| `rfcs/0036-rfc-reader.md` | 310056 | 600000 | 289944 |
| `rfcs/0037-mcp-server.md` | 327648 | 600000 | 272352 |
| `rfcs/0038-tdd-and-verification.md` | 330906 | 600000 | 269094 |

## rfc-reviewer

Lean orchestrator context profile for independent, read-only,
subagent-orchestrated RFC engineering review across Pass 0 and Passes 1 to 4.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `docs/methodology.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 40444 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 57456 | 360000 | 302544 |
| `rfcs/0001-architecture.md` | 133039 | 360000 | 226961 |
| `rfcs/0002-data-model-provenance-dedup.md` | 148250 | 360000 | 211750 |
| `rfcs/0003-ingest-adapters.md` | 91925 | 360000 | 268075 |
| `rfcs/0004-threat-model.md` | 102354 | 360000 | 257646 |
| `rfcs/0005-agent-harness.md` | 221963 | 360000 | 138037 |
| `rfcs/0006-exports-and-bates-numbering.md` | 73795 | 360000 | 286205 |
| `rfcs/0007-agent-attestation.md` | 103466 | 360000 | 256534 |
| `rfcs/0008-repository-build-release.md` | 303048 | 360000 | 56952 |
| `rfcs/0009-session-exports.md` | 107437 | 360000 | 252563 |
| `rfcs/0010-updates.md` | 108882 | 360000 | 251118 |
| `rfcs/0011-user-interface.md` | 114728 | 360000 | 245272 |
| `rfcs/0012-search.md` | 207520 | 360000 | 152480 |
| `rfcs/0013-application-files-and-logging.md` | 130953 | 360000 | 229047 |
| `rfcs/0014-harness-evaluation.md` | 184971 | 360000 | 175029 |
| `rfcs/0015-agentic-development.md` | 131105 | 360000 | 228895 |
| `rfcs/0016-change-delivery-lifecycle.md` | 133167 | 360000 | 226833 |
| `rfcs/0017-harness-engineering.md` | 96318 | 360000 | 263682 |
| `rfcs/0018-harness-claude-code.md` | 104379 | 360000 | 255621 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 107020 | 360000 | 252980 |
| `rfcs/0020-harness-antigravity.md` | 102021 | 360000 | 257979 |
| `rfcs/0021-developer-experience-and-releases.md` | 99507 | 360000 | 260493 |
| `rfcs/0022-api-policy-and-budgets.md` | 91636 | 360000 | 268364 |
| `rfcs/0023-harness-codex.md` | 97561 | 360000 | 262439 |
| `rfcs/0024-hook-required-context.md` | 80889 | 360000 | 279111 |
| `rfcs/0025-hook-area-context.md` | 78095 | 360000 | 281905 |
| `rfcs/0026-hook-dependency-check.md` | 75630 | 360000 | 284370 |
| `rfcs/0027-hook-credential-guard.md` | 76455 | 360000 | 283545 |
| `rfcs/0028-hook-corpus-guard.md` | 80534 | 360000 | 279466 |
| `rfcs/0029-hook-test-first.md` | 82482 | 360000 | 277518 |
| `rfcs/0030-hook-format-on-edit.md` | 72605 | 360000 | 287395 |
| `rfcs/0031-hook-lint-on-edit.md` | 72914 | 360000 | 287086 |
| `rfcs/0032-hook-decision-consistency.md` | 71173 | 360000 | 288827 |
| `rfcs/0033-hook-session-attestation.md` | 73399 | 360000 | 286601 |
| `rfcs/0034-hook-engineering-status.md` | 74045 | 360000 | 285955 |
| `rfcs/0035-hook-pr-preflight.md` | 74877 | 360000 | 285123 |
| `rfcs/0036-rfc-reader.md` | 69480 | 360000 | 290520 |
| `rfcs/0037-mcp-server.md` | 87072 | 360000 | 272928 |
| `rfcs/0038-tdd-and-verification.md` | 90330 | 360000 | 269670 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (34469), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77723 | 360000 | 282277 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150064) | 150064 | 360000 | 209936 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73497), `rfcs/0001-architecture.md#Security` (10385) | 83882 | 360000 | 276118 |
| `exports` | `rfcs/0009-session-exports.md` (49981), `rfcs/0006-exports-and-bates-numbering.md` (16339), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 95086 | 360000 | 264914 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57272) | 74504 | 360000 | 285496 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51426) | 51426 | 360000 | 308574 |
| `app-security` | `rfcs/0004-threat-model.md` (44898) | 44898 | 360000 | 315102 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (135213), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 231700 | 360000 | 128300 |
| `harness` | `rfcs/0005-agent-harness.md` (164507), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31441), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 306042 | 360000 | 53958 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (40444), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17213), `docs/engineering/rfc-summary.md` (34979), `docs/decisions.md` (201575) | 305867 | 360000 | 54133 |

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
| `REVIEW.md` | 4561 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47610 chars | Budget: 180000 chars | Room: 132390 chars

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
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 55493 chars | Budget: 360000 chars | Room: 304507 chars
