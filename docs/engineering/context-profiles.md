<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 389621 | 405000 | 15379 | none |
| `mission-commander` | 346232 | 450000 | 103768 | {brief}, {named} |
| `rfc-writer` | 599766 (max RFC) | 600000 | 234 | {rfc}, {brief} |
| `rfc-reviewer` | 313216 (max RFC) | 360000 | 46784 | {rfc} |
| `code-agent` | 359149 (max area) | 360000 | 851 | {area}, {brief} |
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
| `docs/decisions.md` | 245144 |
| `docs/engineering/rfc-summary.md` | 35842 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46486 |
| `rfcs/README.md` | 18760 |

Read-in-full total: 389621 chars | Budget: 405000 chars | Room: 15379 chars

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
| `docs/decisions.md` | 245144 |
| `docs/engineering/rfc-summary.md` | 35842 |
| `rfcs/0000-rfc-process.md` | 46486 |
| `rfcs/README.md` | 18760 |

Read-in-full total: 346232 chars | Budget: 450000 chars | Room: 103768 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46486 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18760 |
| `docs/decisions.md` | 245144 |
| `docs/engineering/rfc-summary.md` | 35842 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 350053 | 600000 | 249947 |
| `rfcs/0001-architecture.md` | 425636 | 600000 | 174364 |
| `rfcs/0002-data-model-provenance-dedup.md` | 440847 | 600000 | 159153 |
| `rfcs/0003-ingest-adapters.md` | 384522 | 600000 | 215478 |
| `rfcs/0004-threat-model.md` | 394951 | 600000 | 205049 |
| `rfcs/0005-agent-harness.md` | 518398 | 600000 | 81602 |
| `rfcs/0006-exports-and-bates-numbering.md` | 366392 | 600000 | 233608 |
| `rfcs/0007-agent-attestation.md` | 441268 | 600000 | 158732 |
| `rfcs/0008-repository-build-release.md` | 599766 | 600000 | 234 |
| `rfcs/0009-session-exports.md` | 400034 | 600000 | 199966 |
| `rfcs/0010-updates.md` | 401479 | 600000 | 198521 |
| `rfcs/0011-user-interface.md` | 407325 | 600000 | 192675 |
| `rfcs/0012-search.md` | 500117 | 600000 | 99883 |
| `rfcs/0013-application-files-and-logging.md` | 423550 | 600000 | 176450 |
| `rfcs/0014-harness-evaluation.md` | 477568 | 600000 | 122432 |
| `rfcs/0015-agentic-development.md` | 426835 | 600000 | 173165 |
| `rfcs/0016-change-delivery-lifecycle.md` | 443503 | 600000 | 156497 |
| `rfcs/0017-harness-engineering.md` | 388915 | 600000 | 211085 |
| `rfcs/0018-harness-claude-code.md` | 396976 | 600000 | 203024 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 399617 | 600000 | 200383 |
| `rfcs/0020-harness-antigravity.md` | 394618 | 600000 | 205382 |
| `rfcs/0021-developer-experience-and-releases.md` | 392104 | 600000 | 207896 |
| `rfcs/0022-api-policy-and-budgets.md` | 384233 | 600000 | 215767 |
| `rfcs/0023-harness-codex.md` | 390158 | 600000 | 209842 |
| `rfcs/0024-hook-required-context.md` | 373486 | 600000 | 226514 |
| `rfcs/0025-hook-area-context.md` | 370692 | 600000 | 229308 |
| `rfcs/0026-hook-dependency-check.md` | 368227 | 600000 | 231773 |
| `rfcs/0027-hook-credential-guard.md` | 369052 | 600000 | 230948 |
| `rfcs/0028-hook-corpus-guard.md` | 373131 | 600000 | 226869 |
| `rfcs/0029-hook-test-first.md` | 375079 | 600000 | 224921 |
| `rfcs/0030-hook-format-on-edit.md` | 365404 | 600000 | 234596 |
| `rfcs/0031-hook-lint-on-edit.md` | 365731 | 600000 | 234269 |
| `rfcs/0032-hook-decision-consistency.md` | 364167 | 600000 | 235833 |
| `rfcs/0033-hook-session-attestation.md` | 365996 | 600000 | 234004 |
| `rfcs/0034-hook-engineering-status.md` | 366642 | 600000 | 233358 |
| `rfcs/0035-hook-pr-preflight.md` | 367474 | 600000 | 232526 |
| `rfcs/0036-rfc-reader.md` | 363826 | 600000 | 236174 |
| `rfcs/0037-mcp-server.md` | 379669 | 600000 | 220331 |
| `rfcs/0038-tdd-and-verification.md` | 382927 | 600000 | 217073 |
| `rfcs/0040-governance-lifecycle.md` | 448268 | 600000 | 151732 |
| `rfcs/0041-github-issue-governance.md` | 417636 | 600000 | 182364 |
| `rfcs/0042-hook-issue-preflight.md` | 396148 | 600000 | 203852 |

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
| `rfcs/0000-rfc-process.md` | 46486 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17017 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63503 | 360000 | 296497 |
| `rfcs/0001-architecture.md` | 139086 | 360000 | 220914 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154297 | 360000 | 205703 |
| `rfcs/0003-ingest-adapters.md` | 97972 | 360000 | 262028 |
| `rfcs/0004-threat-model.md` | 108401 | 360000 | 251599 |
| `rfcs/0005-agent-harness.md` | 231848 | 360000 | 128152 |
| `rfcs/0006-exports-and-bates-numbering.md` | 79842 | 360000 | 280158 |
| `rfcs/0007-agent-attestation.md` | 154718 | 360000 | 205282 |
| `rfcs/0008-repository-build-release.md` | 313216 | 360000 | 46784 |
| `rfcs/0009-session-exports.md` | 113484 | 360000 | 246516 |
| `rfcs/0010-updates.md` | 114929 | 360000 | 245071 |
| `rfcs/0011-user-interface.md` | 120775 | 360000 | 239225 |
| `rfcs/0012-search.md` | 213567 | 360000 | 146433 |
| `rfcs/0013-application-files-and-logging.md` | 137000 | 360000 | 223000 |
| `rfcs/0014-harness-evaluation.md` | 191018 | 360000 | 168982 |
| `rfcs/0015-agentic-development.md` | 140285 | 360000 | 219715 |
| `rfcs/0016-change-delivery-lifecycle.md` | 156953 | 360000 | 203047 |
| `rfcs/0017-harness-engineering.md` | 102365 | 360000 | 257635 |
| `rfcs/0018-harness-claude-code.md` | 110426 | 360000 | 249574 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113067 | 360000 | 246933 |
| `rfcs/0020-harness-antigravity.md` | 108068 | 360000 | 251932 |
| `rfcs/0021-developer-experience-and-releases.md` | 105554 | 360000 | 254446 |
| `rfcs/0022-api-policy-and-budgets.md` | 97683 | 360000 | 262317 |
| `rfcs/0023-harness-codex.md` | 103608 | 360000 | 256392 |
| `rfcs/0024-hook-required-context.md` | 86936 | 360000 | 273064 |
| `rfcs/0025-hook-area-context.md` | 84142 | 360000 | 275858 |
| `rfcs/0026-hook-dependency-check.md` | 81677 | 360000 | 278323 |
| `rfcs/0027-hook-credential-guard.md` | 82502 | 360000 | 277498 |
| `rfcs/0028-hook-corpus-guard.md` | 86581 | 360000 | 273419 |
| `rfcs/0029-hook-test-first.md` | 88529 | 360000 | 271471 |
| `rfcs/0030-hook-format-on-edit.md` | 78854 | 360000 | 281146 |
| `rfcs/0031-hook-lint-on-edit.md` | 79181 | 360000 | 280819 |
| `rfcs/0032-hook-decision-consistency.md` | 77617 | 360000 | 282383 |
| `rfcs/0033-hook-session-attestation.md` | 79446 | 360000 | 280554 |
| `rfcs/0034-hook-engineering-status.md` | 80092 | 360000 | 279908 |
| `rfcs/0035-hook-pr-preflight.md` | 80924 | 360000 | 279076 |
| `rfcs/0036-rfc-reader.md` | 77276 | 360000 | 282724 |
| `rfcs/0037-mcp-server.md` | 93119 | 360000 | 266881 |
| `rfcs/0038-tdd-and-verification.md` | 96377 | 360000 | 263623 |
| `rfcs/0040-governance-lifecycle.md` | 161718 | 360000 | 198282 |
| `rfcs/0041-github-issue-governance.md` | 131086 | 360000 | 228914 |
| `rfcs/0042-hook-issue-preflight.md` | 109598 | 360000 | 250402 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137080), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43889), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 319185 | 360000 | 40815 |
| `harness` | `rfcs/0005-agent-harness.md` (168345), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 345440 | 360000 | 14560 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46486), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (3257), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18760), `docs/engineering/rfc-summary.md` (35842), `docs/decisions.md` (245144) | 359149 | 360000 | 851 |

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
