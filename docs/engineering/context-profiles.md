<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 388065 | 405000 | 16935 | none |
| `mission-commander` | 344676 | 450000 | 105324 | {brief}, {named} |
| `rfc-writer` | 599359 (max RFC) | 600000 | 641 | {rfc}, {brief} |
| `rfc-reviewer` | 311930 (max RFC) | 360000 | 48070 | {rfc} |
| `code-agent` | 357593 (max area) | 360000 | 2407 | {area}, {brief} |
| `code-reviewer` | 48939 | 180000 | 131061 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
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
| `docs/decisions.md` | 246144 |
| `docs/engineering/rfc-summary.md` | 35866 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43899 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 388065 chars | Budget: 405000 chars | Room: 16935 chars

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
| `docs/decisions.md` | 246144 |
| `docs/engineering/rfc-summary.md` | 35866 |
| `rfcs/0000-rfc-process.md` | 43899 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 344676 chars | Budget: 450000 chars | Room: 105324 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43899 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18767 |
| `docs/decisions.md` | 246144 |
| `docs/engineering/rfc-summary.md` | 35866 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 348497 | 600000 | 251503 |
| `rfcs/0001-architecture.md` | 424080 | 600000 | 175920 |
| `rfcs/0002-data-model-provenance-dedup.md` | 439291 | 600000 | 160709 |
| `rfcs/0003-ingest-adapters.md` | 382966 | 600000 | 217034 |
| `rfcs/0004-threat-model.md` | 393395 | 600000 | 206605 |
| `rfcs/0005-agent-harness.md` | 516840 | 600000 | 83160 |
| `rfcs/0006-exports-and-bates-numbering.md` | 364836 | 600000 | 235164 |
| `rfcs/0007-agent-attestation.md` | 439712 | 600000 | 160288 |
| `rfcs/0008-repository-build-release.md` | 599359 | 600000 | 641 |
| `rfcs/0009-session-exports.md` | 398478 | 600000 | 201522 |
| `rfcs/0010-updates.md` | 399923 | 600000 | 200077 |
| `rfcs/0011-user-interface.md` | 405769 | 600000 | 194231 |
| `rfcs/0012-search.md` | 498561 | 600000 | 101439 |
| `rfcs/0013-application-files-and-logging.md` | 421994 | 600000 | 178006 |
| `rfcs/0014-harness-evaluation.md` | 476012 | 600000 | 123988 |
| `rfcs/0015-agentic-development.md` | 431567 | 600000 | 168433 |
| `rfcs/0016-change-delivery-lifecycle.md` | 441947 | 600000 | 158053 |
| `rfcs/0017-harness-engineering.md` | 387359 | 600000 | 212641 |
| `rfcs/0018-harness-claude-code.md` | 395420 | 600000 | 204580 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 398061 | 600000 | 201939 |
| `rfcs/0020-harness-antigravity.md` | 393062 | 600000 | 206938 |
| `rfcs/0021-developer-experience-and-releases.md` | 390548 | 600000 | 209452 |
| `rfcs/0022-api-policy-and-budgets.md` | 382677 | 600000 | 217323 |
| `rfcs/0023-harness-codex.md` | 388602 | 600000 | 211398 |
| `rfcs/0024-hook-required-context.md` | 371930 | 600000 | 228070 |
| `rfcs/0025-hook-area-context.md` | 369136 | 600000 | 230864 |
| `rfcs/0026-hook-dependency-check.md` | 366671 | 600000 | 233329 |
| `rfcs/0027-hook-credential-guard.md` | 367496 | 600000 | 232504 |
| `rfcs/0028-hook-corpus-guard.md` | 371575 | 600000 | 228425 |
| `rfcs/0029-hook-test-first.md` | 373523 | 600000 | 226477 |
| `rfcs/0030-hook-format-on-edit.md` | 363848 | 600000 | 236152 |
| `rfcs/0031-hook-lint-on-edit.md` | 364175 | 600000 | 235825 |
| `rfcs/0032-hook-decision-consistency.md` | 362611 | 600000 | 237389 |
| `rfcs/0033-hook-session-attestation.md` | 364440 | 600000 | 235560 |
| `rfcs/0034-hook-engineering-status.md` | 365086 | 600000 | 234914 |
| `rfcs/0035-hook-pr-preflight.md` | 365918 | 600000 | 234082 |
| `rfcs/0036-rfc-reader.md` | 362270 | 600000 | 237730 |
| `rfcs/0037-mcp-server.md` | 378113 | 600000 | 221887 |
| `rfcs/0038-tdd-and-verification.md` | 383519 | 600000 | 216481 |
| `rfcs/0040-governance-lifecycle.md` | 445621 | 600000 | 154379 |
| `rfcs/0041-github-issue-governance.md` | 416077 | 600000 | 183923 |
| `rfcs/0042-hook-issue-preflight.md` | 394594 | 600000 | 205406 |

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
| `rfcs/0000-rfc-process.md` | 43899 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 61068 | 360000 | 298932 |
| `rfcs/0001-architecture.md` | 136651 | 360000 | 223349 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151862 | 360000 | 208138 |
| `rfcs/0003-ingest-adapters.md` | 95537 | 360000 | 264463 |
| `rfcs/0004-threat-model.md` | 105966 | 360000 | 254034 |
| `rfcs/0005-agent-harness.md` | 229411 | 360000 | 130589 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77407 | 360000 | 282593 |
| `rfcs/0007-agent-attestation.md` | 152283 | 360000 | 207717 |
| `rfcs/0008-repository-build-release.md` | 311930 | 360000 | 48070 |
| `rfcs/0009-session-exports.md` | 111049 | 360000 | 248951 |
| `rfcs/0010-updates.md` | 112494 | 360000 | 247506 |
| `rfcs/0011-user-interface.md` | 118340 | 360000 | 241660 |
| `rfcs/0012-search.md` | 211132 | 360000 | 148868 |
| `rfcs/0013-application-files-and-logging.md` | 134565 | 360000 | 225435 |
| `rfcs/0014-harness-evaluation.md` | 188583 | 360000 | 171417 |
| `rfcs/0015-agentic-development.md` | 144138 | 360000 | 215862 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154518 | 360000 | 205482 |
| `rfcs/0017-harness-engineering.md` | 99930 | 360000 | 260070 |
| `rfcs/0018-harness-claude-code.md` | 107991 | 360000 | 252009 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110632 | 360000 | 249368 |
| `rfcs/0020-harness-antigravity.md` | 105633 | 360000 | 254367 |
| `rfcs/0021-developer-experience-and-releases.md` | 103119 | 360000 | 256881 |
| `rfcs/0022-api-policy-and-budgets.md` | 95248 | 360000 | 264752 |
| `rfcs/0023-harness-codex.md` | 101173 | 360000 | 258827 |
| `rfcs/0024-hook-required-context.md` | 84501 | 360000 | 275499 |
| `rfcs/0025-hook-area-context.md` | 81707 | 360000 | 278293 |
| `rfcs/0026-hook-dependency-check.md` | 79242 | 360000 | 280758 |
| `rfcs/0027-hook-credential-guard.md` | 80067 | 360000 | 279933 |
| `rfcs/0028-hook-corpus-guard.md` | 84146 | 360000 | 275854 |
| `rfcs/0029-hook-test-first.md` | 86094 | 360000 | 273906 |
| `rfcs/0030-hook-format-on-edit.md` | 76419 | 360000 | 283581 |
| `rfcs/0031-hook-lint-on-edit.md` | 76746 | 360000 | 283254 |
| `rfcs/0032-hook-decision-consistency.md` | 75182 | 360000 | 284818 |
| `rfcs/0033-hook-session-attestation.md` | 77011 | 360000 | 282989 |
| `rfcs/0034-hook-engineering-status.md` | 77657 | 360000 | 282343 |
| `rfcs/0035-hook-pr-preflight.md` | 78489 | 360000 | 281511 |
| `rfcs/0036-rfc-reader.md` | 74841 | 360000 | 285159 |
| `rfcs/0037-mcp-server.md` | 90684 | 360000 | 269316 |
| `rfcs/0038-tdd-and-verification.md` | 96090 | 360000 | 263910 |
| `rfcs/0040-governance-lifecycle.md` | 158192 | 360000 | 201808 |
| `rfcs/0041-github-issue-governance.md` | 128648 | 360000 | 231352 |
| `rfcs/0042-hook-issue-preflight.md` | 107165 | 360000 | 252835 |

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
| `exports` | `rfcs/0009-session-exports.md` (49981), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 78747 | 360000 | 281253 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57272) | 74504 | 360000 | 285496 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51426) | 51426 | 360000 | 308574 |
| `app-security` | `rfcs/0004-threat-model.md` (44898) | 44898 | 360000 | 315102 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80934), `rfcs/0008-repository-build-release.md#Design` (137346), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320432 | 360000 | 39568 |
| `harness` | `rfcs/0005-agent-harness.md` (168343), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (34530), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 347650 | 360000 | 12350 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43899), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (3257), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18767), `docs/engineering/rfc-summary.md` (35866), `docs/decisions.md` (246144) | 357593 | 360000 | 2407 |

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
| `REVIEW.md` | 5543 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48939 chars | Budget: 180000 chars | Room: 131061 chars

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
| `docs/engineering/research-summary.md` | 7720 |

Read-in-full total: 7720 chars | Budget: 225000 chars | Room: 217280 chars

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
