<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 387957 | 405000 | 17043 | none |
| `mission-commander` | 344568 | 450000 | 105432 | {brief}, {named} |
| `rfc-writer` | 599251 (max RFC) | 600000 | 749 | {rfc}, {brief} |
| `rfc-reviewer` | 311919 (max RFC) | 360000 | 48081 | {rfc} |
| `code-agent` | 357485 (max area) | 360000 | 2515 | {area}, {brief} |
| `code-reviewer` | 48457 | 180000 | 131543 | {diff} |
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
| `docs/decisions.md` | 246047 |
| `docs/engineering/rfc-summary.md` | 35866 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43888 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 387957 chars | Budget: 405000 chars | Room: 17043 chars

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
| `docs/decisions.md` | 246047 |
| `docs/engineering/rfc-summary.md` | 35866 |
| `rfcs/0000-rfc-process.md` | 43888 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 344568 chars | Budget: 450000 chars | Room: 105432 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43888 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18767 |
| `docs/decisions.md` | 246047 |
| `docs/engineering/rfc-summary.md` | 35866 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 348389 | 600000 | 251611 |
| `rfcs/0001-architecture.md` | 423972 | 600000 | 176028 |
| `rfcs/0002-data-model-provenance-dedup.md` | 439183 | 600000 | 160817 |
| `rfcs/0003-ingest-adapters.md` | 382858 | 600000 | 217142 |
| `rfcs/0004-threat-model.md` | 393287 | 600000 | 206713 |
| `rfcs/0005-agent-harness.md` | 516732 | 600000 | 83268 |
| `rfcs/0006-exports-and-bates-numbering.md` | 364728 | 600000 | 235272 |
| `rfcs/0007-agent-attestation.md` | 439604 | 600000 | 160396 |
| `rfcs/0008-repository-build-release.md` | 599251 | 600000 | 749 |
| `rfcs/0009-session-exports.md` | 398370 | 600000 | 201630 |
| `rfcs/0010-updates.md` | 399815 | 600000 | 200185 |
| `rfcs/0011-user-interface.md` | 405661 | 600000 | 194339 |
| `rfcs/0012-search.md` | 498453 | 600000 | 101547 |
| `rfcs/0013-application-files-and-logging.md` | 421886 | 600000 | 178114 |
| `rfcs/0014-harness-evaluation.md` | 475904 | 600000 | 124096 |
| `rfcs/0015-agentic-development.md` | 431354 | 600000 | 168646 |
| `rfcs/0016-change-delivery-lifecycle.md` | 441839 | 600000 | 158161 |
| `rfcs/0017-harness-engineering.md` | 387251 | 600000 | 212749 |
| `rfcs/0018-harness-claude-code.md` | 395312 | 600000 | 204688 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 397953 | 600000 | 202047 |
| `rfcs/0020-harness-antigravity.md` | 392954 | 600000 | 207046 |
| `rfcs/0021-developer-experience-and-releases.md` | 390440 | 600000 | 209560 |
| `rfcs/0022-api-policy-and-budgets.md` | 382569 | 600000 | 217431 |
| `rfcs/0023-harness-codex.md` | 388494 | 600000 | 211506 |
| `rfcs/0024-hook-required-context.md` | 371822 | 600000 | 228178 |
| `rfcs/0025-hook-area-context.md` | 369028 | 600000 | 230972 |
| `rfcs/0026-hook-dependency-check.md` | 366563 | 600000 | 233437 |
| `rfcs/0027-hook-credential-guard.md` | 367388 | 600000 | 232612 |
| `rfcs/0028-hook-corpus-guard.md` | 371467 | 600000 | 228533 |
| `rfcs/0029-hook-test-first.md` | 373415 | 600000 | 226585 |
| `rfcs/0030-hook-format-on-edit.md` | 363740 | 600000 | 236260 |
| `rfcs/0031-hook-lint-on-edit.md` | 364067 | 600000 | 235933 |
| `rfcs/0032-hook-decision-consistency.md` | 362503 | 600000 | 237497 |
| `rfcs/0033-hook-session-attestation.md` | 364332 | 600000 | 235668 |
| `rfcs/0034-hook-engineering-status.md` | 364978 | 600000 | 235022 |
| `rfcs/0035-hook-pr-preflight.md` | 365810 | 600000 | 234190 |
| `rfcs/0036-rfc-reader.md` | 362162 | 600000 | 237838 |
| `rfcs/0037-mcp-server.md` | 378005 | 600000 | 221995 |
| `rfcs/0038-tdd-and-verification.md` | 383411 | 600000 | 216589 |
| `rfcs/0040-governance-lifecycle.md` | 445513 | 600000 | 154487 |
| `rfcs/0041-github-issue-governance.md` | 415969 | 600000 | 184031 |
| `rfcs/0042-hook-issue-preflight.md` | 394486 | 600000 | 205514 |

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
| `rfcs/0000-rfc-process.md` | 43888 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 61057 | 360000 | 298943 |
| `rfcs/0001-architecture.md` | 136640 | 360000 | 223360 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151851 | 360000 | 208149 |
| `rfcs/0003-ingest-adapters.md` | 95526 | 360000 | 264474 |
| `rfcs/0004-threat-model.md` | 105955 | 360000 | 254045 |
| `rfcs/0005-agent-harness.md` | 229400 | 360000 | 130600 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77396 | 360000 | 282604 |
| `rfcs/0007-agent-attestation.md` | 152272 | 360000 | 207728 |
| `rfcs/0008-repository-build-release.md` | 311919 | 360000 | 48081 |
| `rfcs/0009-session-exports.md` | 111038 | 360000 | 248962 |
| `rfcs/0010-updates.md` | 112483 | 360000 | 247517 |
| `rfcs/0011-user-interface.md` | 118329 | 360000 | 241671 |
| `rfcs/0012-search.md` | 211121 | 360000 | 148879 |
| `rfcs/0013-application-files-and-logging.md` | 134554 | 360000 | 225446 |
| `rfcs/0014-harness-evaluation.md` | 188572 | 360000 | 171428 |
| `rfcs/0015-agentic-development.md` | 144022 | 360000 | 215978 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154507 | 360000 | 205493 |
| `rfcs/0017-harness-engineering.md` | 99919 | 360000 | 260081 |
| `rfcs/0018-harness-claude-code.md` | 107980 | 360000 | 252020 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110621 | 360000 | 249379 |
| `rfcs/0020-harness-antigravity.md` | 105622 | 360000 | 254378 |
| `rfcs/0021-developer-experience-and-releases.md` | 103108 | 360000 | 256892 |
| `rfcs/0022-api-policy-and-budgets.md` | 95237 | 360000 | 264763 |
| `rfcs/0023-harness-codex.md` | 101162 | 360000 | 258838 |
| `rfcs/0024-hook-required-context.md` | 84490 | 360000 | 275510 |
| `rfcs/0025-hook-area-context.md` | 81696 | 360000 | 278304 |
| `rfcs/0026-hook-dependency-check.md` | 79231 | 360000 | 280769 |
| `rfcs/0027-hook-credential-guard.md` | 80056 | 360000 | 279944 |
| `rfcs/0028-hook-corpus-guard.md` | 84135 | 360000 | 275865 |
| `rfcs/0029-hook-test-first.md` | 86083 | 360000 | 273917 |
| `rfcs/0030-hook-format-on-edit.md` | 76408 | 360000 | 283592 |
| `rfcs/0031-hook-lint-on-edit.md` | 76735 | 360000 | 283265 |
| `rfcs/0032-hook-decision-consistency.md` | 75171 | 360000 | 284829 |
| `rfcs/0033-hook-session-attestation.md` | 77000 | 360000 | 283000 |
| `rfcs/0034-hook-engineering-status.md` | 77646 | 360000 | 282354 |
| `rfcs/0035-hook-pr-preflight.md` | 78478 | 360000 | 281522 |
| `rfcs/0036-rfc-reader.md` | 74830 | 360000 | 285170 |
| `rfcs/0037-mcp-server.md` | 90673 | 360000 | 269327 |
| `rfcs/0038-tdd-and-verification.md` | 96079 | 360000 | 263921 |
| `rfcs/0040-governance-lifecycle.md` | 158181 | 360000 | 201819 |
| `rfcs/0041-github-issue-governance.md` | 128637 | 360000 | 231363 |
| `rfcs/0042-hook-issue-preflight.md` | 107154 | 360000 | 252846 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80927), `rfcs/0008-repository-build-release.md#Design` (137357), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320436 | 360000 | 39564 |
| `harness` | `rfcs/0005-agent-harness.md` (168343), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (34504), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 347624 | 360000 | 12376 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10846), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4424), `fixtures/AGENTS.md` (1758) | 27436 | 360000 | 332564 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43888), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (3257), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18767), `docs/engineering/rfc-summary.md` (35866), `docs/decisions.md` (246047) | 357485 | 360000 | 2515 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `rfcs/0015-agentic-development.md`, `agents/risk-tiers.json`,
  `rfcs/0008-repository-build-release.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 5061 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48457 chars | Budget: 180000 chars | Room: 131543 chars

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
