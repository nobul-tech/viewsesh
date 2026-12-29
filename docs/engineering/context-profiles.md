<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 388997 | 405000 | 16003 | none |
| `mission-commander` | 345608 | 450000 | 104392 | {brief}, {named} |
| `rfc-writer` | 599142 (max RFC) | 600000 | 858 | {rfc}, {brief} |
| `rfc-reviewer` | 313616 (max RFC) | 360000 | 46384 | {rfc} |
| `code-agent` | 357900 (max area) | 360000 | 2100 | {area}, {brief} |
| `code-reviewer` | 48371 | 180000 | 131629 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55785 | 360000 | 304215 | {brief}, {named} |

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
| `docs/decisions.md` | 244144 |
| `docs/engineering/rfc-summary.md` | 35818 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46886 |
| `rfcs/README.md` | 18760 |

Read-in-full total: 388997 chars | Budget: 405000 chars | Room: 16003 chars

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
| `docs/decisions.md` | 244144 |
| `docs/engineering/rfc-summary.md` | 35818 |
| `rfcs/0000-rfc-process.md` | 46886 |
| `rfcs/README.md` | 18760 |

Read-in-full total: 345608 chars | Budget: 450000 chars | Room: 104392 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46886 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18760 |
| `docs/decisions.md` | 244144 |
| `docs/engineering/rfc-summary.md` | 35818 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 349429 | 600000 | 250571 |
| `rfcs/0001-architecture.md` | 425012 | 600000 | 174988 |
| `rfcs/0002-data-model-provenance-dedup.md` | 440223 | 600000 | 159777 |
| `rfcs/0003-ingest-adapters.md` | 383898 | 600000 | 216102 |
| `rfcs/0004-threat-model.md` | 394327 | 600000 | 205673 |
| `rfcs/0005-agent-harness.md` | 516432 | 600000 | 83568 |
| `rfcs/0006-exports-and-bates-numbering.md` | 365768 | 600000 | 234232 |
| `rfcs/0007-agent-attestation.md` | 440644 | 600000 | 159356 |
| `rfcs/0008-repository-build-release.md` | 599142 | 600000 | 858 |
| `rfcs/0009-session-exports.md` | 399410 | 600000 | 200590 |
| `rfcs/0010-updates.md` | 400855 | 600000 | 199145 |
| `rfcs/0011-user-interface.md` | 406701 | 600000 | 193299 |
| `rfcs/0012-search.md` | 499493 | 600000 | 100507 |
| `rfcs/0013-application-files-and-logging.md` | 422926 | 600000 | 177074 |
| `rfcs/0014-harness-evaluation.md` | 476944 | 600000 | 123056 |
| `rfcs/0015-agentic-development.md` | 424616 | 600000 | 175384 |
| `rfcs/0016-change-delivery-lifecycle.md` | 442531 | 600000 | 157469 |
| `rfcs/0017-harness-engineering.md` | 388291 | 600000 | 211709 |
| `rfcs/0018-harness-claude-code.md` | 396352 | 600000 | 203648 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 398993 | 600000 | 201007 |
| `rfcs/0020-harness-antigravity.md` | 393994 | 600000 | 206006 |
| `rfcs/0021-developer-experience-and-releases.md` | 391480 | 600000 | 208520 |
| `rfcs/0022-api-policy-and-budgets.md` | 383609 | 600000 | 216391 |
| `rfcs/0023-harness-codex.md` | 389534 | 600000 | 210466 |
| `rfcs/0024-hook-required-context.md` | 372862 | 600000 | 227138 |
| `rfcs/0025-hook-area-context.md` | 370068 | 600000 | 229932 |
| `rfcs/0026-hook-dependency-check.md` | 367603 | 600000 | 232397 |
| `rfcs/0027-hook-credential-guard.md` | 368428 | 600000 | 231572 |
| `rfcs/0028-hook-corpus-guard.md` | 372507 | 600000 | 227493 |
| `rfcs/0029-hook-test-first.md` | 374455 | 600000 | 225545 |
| `rfcs/0030-hook-format-on-edit.md` | 364780 | 600000 | 235220 |
| `rfcs/0031-hook-lint-on-edit.md` | 365107 | 600000 | 234893 |
| `rfcs/0032-hook-decision-consistency.md` | 363543 | 600000 | 236457 |
| `rfcs/0033-hook-session-attestation.md` | 365372 | 600000 | 234628 |
| `rfcs/0034-hook-engineering-status.md` | 366018 | 600000 | 233982 |
| `rfcs/0035-hook-pr-preflight.md` | 366850 | 600000 | 233150 |
| `rfcs/0036-rfc-reader.md` | 363082 | 600000 | 236918 |
| `rfcs/0037-mcp-server.md` | 379045 | 600000 | 220955 |
| `rfcs/0038-tdd-and-verification.md` | 382303 | 600000 | 217697 |
| `rfcs/0040-governance-lifecycle.md` | 444262 | 600000 | 155738 |
| `rfcs/0041-github-issue-governance.md` | 413126 | 600000 | 186874 |
| `rfcs/0042-hook-issue-preflight.md` | 394556 | 600000 | 205444 |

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
| `rfcs/0000-rfc-process.md` | 46886 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17017 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63903 | 360000 | 296097 |
| `rfcs/0001-architecture.md` | 139486 | 360000 | 220514 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154697 | 360000 | 205303 |
| `rfcs/0003-ingest-adapters.md` | 98372 | 360000 | 261628 |
| `rfcs/0004-threat-model.md` | 108801 | 360000 | 251199 |
| `rfcs/0005-agent-harness.md` | 230906 | 360000 | 129094 |
| `rfcs/0006-exports-and-bates-numbering.md` | 80242 | 360000 | 279758 |
| `rfcs/0007-agent-attestation.md` | 155118 | 360000 | 204882 |
| `rfcs/0008-repository-build-release.md` | 313616 | 360000 | 46384 |
| `rfcs/0009-session-exports.md` | 113884 | 360000 | 246116 |
| `rfcs/0010-updates.md` | 115329 | 360000 | 244671 |
| `rfcs/0011-user-interface.md` | 121175 | 360000 | 238825 |
| `rfcs/0012-search.md` | 213967 | 360000 | 146033 |
| `rfcs/0013-application-files-and-logging.md` | 137400 | 360000 | 222600 |
| `rfcs/0014-harness-evaluation.md` | 191418 | 360000 | 168582 |
| `rfcs/0015-agentic-development.md` | 139090 | 360000 | 220910 |
| `rfcs/0016-change-delivery-lifecycle.md` | 157005 | 360000 | 202995 |
| `rfcs/0017-harness-engineering.md` | 102765 | 360000 | 257235 |
| `rfcs/0018-harness-claude-code.md` | 110826 | 360000 | 249174 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113467 | 360000 | 246533 |
| `rfcs/0020-harness-antigravity.md` | 108468 | 360000 | 251532 |
| `rfcs/0021-developer-experience-and-releases.md` | 105954 | 360000 | 254046 |
| `rfcs/0022-api-policy-and-budgets.md` | 98083 | 360000 | 261917 |
| `rfcs/0023-harness-codex.md` | 104008 | 360000 | 255992 |
| `rfcs/0024-hook-required-context.md` | 87336 | 360000 | 272664 |
| `rfcs/0025-hook-area-context.md` | 84542 | 360000 | 275458 |
| `rfcs/0026-hook-dependency-check.md` | 82077 | 360000 | 277923 |
| `rfcs/0027-hook-credential-guard.md` | 82902 | 360000 | 277098 |
| `rfcs/0028-hook-corpus-guard.md` | 86981 | 360000 | 273019 |
| `rfcs/0029-hook-test-first.md` | 88929 | 360000 | 271071 |
| `rfcs/0030-hook-format-on-edit.md` | 79254 | 360000 | 280746 |
| `rfcs/0031-hook-lint-on-edit.md` | 79581 | 360000 | 280419 |
| `rfcs/0032-hook-decision-consistency.md` | 78017 | 360000 | 281983 |
| `rfcs/0033-hook-session-attestation.md` | 79846 | 360000 | 280154 |
| `rfcs/0034-hook-engineering-status.md` | 80492 | 360000 | 279508 |
| `rfcs/0035-hook-pr-preflight.md` | 81324 | 360000 | 278676 |
| `rfcs/0036-rfc-reader.md` | 77556 | 360000 | 282444 |
| `rfcs/0037-mcp-server.md` | 93519 | 360000 | 266481 |
| `rfcs/0038-tdd-and-verification.md` | 96777 | 360000 | 263223 |
| `rfcs/0040-governance-lifecycle.md` | 158736 | 360000 | 201264 |
| `rfcs/0041-github-issue-governance.md` | 127600 | 360000 | 232400 |
| `rfcs/0042-hook-issue-preflight.md` | 109030 | 360000 | 250970 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137080), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43558), `rfcs/0041-github-issue-governance.md#Requirements` (38462) | 317510 | 360000 | 42490 |
| `harness` | `rfcs/0005-agent-harness.md` (167003), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (20914) | 343960 | 360000 | 16040 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46886), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2632), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18760), `docs/engineering/rfc-summary.md` (35818), `docs/decisions.md` (244144) | 357900 | 360000 | 2100 |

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
| `REVIEW.md` | 4975 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48371 chars | Budget: 180000 chars | Room: 131629 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11356 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5567 |

Read-in-full total: 55785 chars | Budget: 360000 chars | Room: 304215 chars
