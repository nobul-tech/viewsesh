<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 382838 | 405000 | 22162 | none |
| `mission-commander` | 339449 | 450000 | 110551 | {brief}, {named} |
| `rfc-writer` | 593495 (max RFC) | 600000 | 6505 | {rfc}, {brief} |
| `rfc-reviewer` | 314127 (max RFC) | 360000 | 45873 | {rfc} |
| `code-agent` | 351784 (max area) | 360000 | 8216 | {area}, {brief} |
| `code-reviewer` | 48263 | 180000 | 131737 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55562 | 360000 | 304438 | {brief}, {named} |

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
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46890 |
| `rfcs/README.md` | 18594 |

Read-in-full total: 382838 chars | Budget: 405000 chars | Room: 22162 chars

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
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `rfcs/0000-rfc-process.md` | 46890 |
| `rfcs/README.md` | 18594 |

Read-in-full total: 339449 chars | Budget: 450000 chars | Room: 110551 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46890 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18594 |
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35592 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 343270 | 600000 | 256730 |
| `rfcs/0001-architecture.md` | 418853 | 600000 | 181147 |
| `rfcs/0002-data-model-provenance-dedup.md` | 434064 | 600000 | 165936 |
| `rfcs/0003-ingest-adapters.md` | 377739 | 600000 | 222261 |
| `rfcs/0004-threat-model.md` | 388168 | 600000 | 211832 |
| `rfcs/0005-agent-harness.md` | 510316 | 600000 | 89684 |
| `rfcs/0006-exports-and-bates-numbering.md` | 359609 | 600000 | 240391 |
| `rfcs/0007-agent-attestation.md` | 434485 | 600000 | 165515 |
| `rfcs/0008-repository-build-release.md` | 593495 | 600000 | 6505 |
| `rfcs/0009-session-exports.md` | 393251 | 600000 | 206749 |
| `rfcs/0010-updates.md` | 394696 | 600000 | 205304 |
| `rfcs/0011-user-interface.md` | 400542 | 600000 | 199458 |
| `rfcs/0012-search.md` | 493334 | 600000 | 106666 |
| `rfcs/0013-application-files-and-logging.md` | 416767 | 600000 | 183233 |
| `rfcs/0014-harness-evaluation.md` | 470785 | 600000 | 129215 |
| `rfcs/0015-agentic-development.md` | 418422 | 600000 | 181578 |
| `rfcs/0016-change-delivery-lifecycle.md` | 436399 | 600000 | 163601 |
| `rfcs/0017-harness-engineering.md` | 382132 | 600000 | 217868 |
| `rfcs/0018-harness-claude-code.md` | 390193 | 600000 | 209807 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 392834 | 600000 | 207166 |
| `rfcs/0020-harness-antigravity.md` | 387835 | 600000 | 212165 |
| `rfcs/0021-developer-experience-and-releases.md` | 385321 | 600000 | 214679 |
| `rfcs/0022-api-policy-and-budgets.md` | 377450 | 600000 | 222550 |
| `rfcs/0023-harness-codex.md` | 383375 | 600000 | 216625 |
| `rfcs/0024-hook-required-context.md` | 366703 | 600000 | 233297 |
| `rfcs/0025-hook-area-context.md` | 363909 | 600000 | 236091 |
| `rfcs/0026-hook-dependency-check.md` | 361444 | 600000 | 238556 |
| `rfcs/0027-hook-credential-guard.md` | 362269 | 600000 | 237731 |
| `rfcs/0028-hook-corpus-guard.md` | 366348 | 600000 | 233652 |
| `rfcs/0029-hook-test-first.md` | 368296 | 600000 | 231704 |
| `rfcs/0030-hook-format-on-edit.md` | 358621 | 600000 | 241379 |
| `rfcs/0031-hook-lint-on-edit.md` | 358912 | 600000 | 241088 |
| `rfcs/0032-hook-decision-consistency.md` | 357384 | 600000 | 242616 |
| `rfcs/0033-hook-session-attestation.md` | 359213 | 600000 | 240787 |
| `rfcs/0034-hook-engineering-status.md` | 359859 | 600000 | 240141 |
| `rfcs/0035-hook-pr-preflight.md` | 360691 | 600000 | 239309 |
| `rfcs/0036-rfc-reader.md` | 356491 | 600000 | 243509 |
| `rfcs/0037-mcp-server.md` | 372886 | 600000 | 227114 |
| `rfcs/0038-tdd-and-verification.md` | 376144 | 600000 | 223856 |
| `rfcs/0040-governance-lifecycle.md` | 426205 | 600000 | 173795 |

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
| `rfcs/0000-rfc-process.md` | 46890 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63902 | 360000 | 296098 |
| `rfcs/0001-architecture.md` | 139485 | 360000 | 220515 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154696 | 360000 | 205304 |
| `rfcs/0003-ingest-adapters.md` | 98371 | 360000 | 261629 |
| `rfcs/0004-threat-model.md` | 108800 | 360000 | 251200 |
| `rfcs/0005-agent-harness.md` | 230948 | 360000 | 129052 |
| `rfcs/0006-exports-and-bates-numbering.md` | 80241 | 360000 | 279759 |
| `rfcs/0007-agent-attestation.md` | 155117 | 360000 | 204883 |
| `rfcs/0008-repository-build-release.md` | 314127 | 360000 | 45873 |
| `rfcs/0009-session-exports.md` | 113883 | 360000 | 246117 |
| `rfcs/0010-updates.md` | 115328 | 360000 | 244672 |
| `rfcs/0011-user-interface.md` | 121174 | 360000 | 238826 |
| `rfcs/0012-search.md` | 213966 | 360000 | 146034 |
| `rfcs/0013-application-files-and-logging.md` | 137399 | 360000 | 222601 |
| `rfcs/0014-harness-evaluation.md` | 191417 | 360000 | 168583 |
| `rfcs/0015-agentic-development.md` | 139054 | 360000 | 220946 |
| `rfcs/0016-change-delivery-lifecycle.md` | 157031 | 360000 | 202969 |
| `rfcs/0017-harness-engineering.md` | 102764 | 360000 | 257236 |
| `rfcs/0018-harness-claude-code.md` | 110825 | 360000 | 249175 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113466 | 360000 | 246534 |
| `rfcs/0020-harness-antigravity.md` | 108467 | 360000 | 251533 |
| `rfcs/0021-developer-experience-and-releases.md` | 105953 | 360000 | 254047 |
| `rfcs/0022-api-policy-and-budgets.md` | 98082 | 360000 | 261918 |
| `rfcs/0023-harness-codex.md` | 104007 | 360000 | 255993 |
| `rfcs/0024-hook-required-context.md` | 87335 | 360000 | 272665 |
| `rfcs/0025-hook-area-context.md` | 84541 | 360000 | 275459 |
| `rfcs/0026-hook-dependency-check.md` | 82076 | 360000 | 277924 |
| `rfcs/0027-hook-credential-guard.md` | 82901 | 360000 | 277099 |
| `rfcs/0028-hook-corpus-guard.md` | 86980 | 360000 | 273020 |
| `rfcs/0029-hook-test-first.md` | 88928 | 360000 | 271072 |
| `rfcs/0030-hook-format-on-edit.md` | 79253 | 360000 | 280747 |
| `rfcs/0031-hook-lint-on-edit.md` | 79544 | 360000 | 280456 |
| `rfcs/0032-hook-decision-consistency.md` | 78016 | 360000 | 281984 |
| `rfcs/0033-hook-session-attestation.md` | 79845 | 360000 | 280155 |
| `rfcs/0034-hook-engineering-status.md` | 80491 | 360000 | 279509 |
| `rfcs/0035-hook-pr-preflight.md` | 81323 | 360000 | 278677 |
| `rfcs/0036-rfc-reader.md` | 77123 | 360000 | 282877 |
| `rfcs/0037-mcp-server.md` | 93518 | 360000 | 266482 |
| `rfcs/0038-tdd-and-verification.md` | 96776 | 360000 | 263224 |
| `rfcs/0040-governance-lifecycle.md` | 146837 | 360000 | 213163 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137019), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 235429 | 360000 | 124571 |
| `harness` | `rfcs/0005-agent-harness.md` (167046), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 323089 | 360000 | 36911 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46890), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2675), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18594), `docs/engineering/rfc-summary.md` (35592), `docs/decisions.md` (238373) | 351784 | 360000 | 8216 |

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
| `REVIEW.md` | 4867 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48263 chars | Budget: 180000 chars | Room: 131737 chars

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
| `docs/engineering/research-summary.md` | 7585 |

Read-in-full total: 7585 chars | Budget: 225000 chars | Room: 217415 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11365 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 55562 chars | Budget: 360000 chars | Room: 304438 chars
