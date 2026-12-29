<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 389598 | 405000 | 15402 | none |
| `mission-commander` | 346209 | 450000 | 103791 | {brief}, {named} |
| `rfc-writer` | 599743 (max RFC) | 600000 | 257 | {rfc}, {brief} |
| `rfc-reviewer` | 313194 (max RFC) | 360000 | 46806 | {rfc} |
| `code-agent` | 359126 (max area) | 360000 | 874 | {area}, {brief} |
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
| `docs/decisions.md` | 245143 |
| `docs/engineering/rfc-summary.md` | 35842 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46464 |
| `rfcs/README.md` | 18760 |

Read-in-full total: 389598 chars | Budget: 405000 chars | Room: 15402 chars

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
| `docs/decisions.md` | 245143 |
| `docs/engineering/rfc-summary.md` | 35842 |
| `rfcs/0000-rfc-process.md` | 46464 |
| `rfcs/README.md` | 18760 |

Read-in-full total: 346209 chars | Budget: 450000 chars | Room: 103791 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46464 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18760 |
| `docs/decisions.md` | 245143 |
| `docs/engineering/rfc-summary.md` | 35842 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 350030 | 600000 | 249970 |
| `rfcs/0001-architecture.md` | 425613 | 600000 | 174387 |
| `rfcs/0002-data-model-provenance-dedup.md` | 440824 | 600000 | 159176 |
| `rfcs/0003-ingest-adapters.md` | 384499 | 600000 | 215501 |
| `rfcs/0004-threat-model.md` | 394928 | 600000 | 205072 |
| `rfcs/0005-agent-harness.md` | 518373 | 600000 | 81627 |
| `rfcs/0006-exports-and-bates-numbering.md` | 366369 | 600000 | 233631 |
| `rfcs/0007-agent-attestation.md` | 441245 | 600000 | 158755 |
| `rfcs/0008-repository-build-release.md` | 599743 | 600000 | 257 |
| `rfcs/0009-session-exports.md` | 400011 | 600000 | 199989 |
| `rfcs/0010-updates.md` | 401456 | 600000 | 198544 |
| `rfcs/0011-user-interface.md` | 407302 | 600000 | 192698 |
| `rfcs/0012-search.md` | 500094 | 600000 | 99906 |
| `rfcs/0013-application-files-and-logging.md` | 423527 | 600000 | 176473 |
| `rfcs/0014-harness-evaluation.md` | 477545 | 600000 | 122455 |
| `rfcs/0015-agentic-development.md` | 426812 | 600000 | 173188 |
| `rfcs/0016-change-delivery-lifecycle.md` | 443480 | 600000 | 156520 |
| `rfcs/0017-harness-engineering.md` | 388892 | 600000 | 211108 |
| `rfcs/0018-harness-claude-code.md` | 396953 | 600000 | 203047 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 399594 | 600000 | 200406 |
| `rfcs/0020-harness-antigravity.md` | 394595 | 600000 | 205405 |
| `rfcs/0021-developer-experience-and-releases.md` | 392081 | 600000 | 207919 |
| `rfcs/0022-api-policy-and-budgets.md` | 384210 | 600000 | 215790 |
| `rfcs/0023-harness-codex.md` | 390135 | 600000 | 209865 |
| `rfcs/0024-hook-required-context.md` | 373463 | 600000 | 226537 |
| `rfcs/0025-hook-area-context.md` | 370669 | 600000 | 229331 |
| `rfcs/0026-hook-dependency-check.md` | 368204 | 600000 | 231796 |
| `rfcs/0027-hook-credential-guard.md` | 369029 | 600000 | 230971 |
| `rfcs/0028-hook-corpus-guard.md` | 373108 | 600000 | 226892 |
| `rfcs/0029-hook-test-first.md` | 375056 | 600000 | 224944 |
| `rfcs/0030-hook-format-on-edit.md` | 365381 | 600000 | 234619 |
| `rfcs/0031-hook-lint-on-edit.md` | 365708 | 600000 | 234292 |
| `rfcs/0032-hook-decision-consistency.md` | 364144 | 600000 | 235856 |
| `rfcs/0033-hook-session-attestation.md` | 365973 | 600000 | 234027 |
| `rfcs/0034-hook-engineering-status.md` | 366619 | 600000 | 233381 |
| `rfcs/0035-hook-pr-preflight.md` | 367451 | 600000 | 232549 |
| `rfcs/0036-rfc-reader.md` | 363803 | 600000 | 236197 |
| `rfcs/0037-mcp-server.md` | 379646 | 600000 | 220354 |
| `rfcs/0038-tdd-and-verification.md` | 382904 | 600000 | 217096 |
| `rfcs/0040-governance-lifecycle.md` | 448272 | 600000 | 151728 |
| `rfcs/0041-github-issue-governance.md` | 417610 | 600000 | 182390 |
| `rfcs/0042-hook-issue-preflight.md` | 396127 | 600000 | 203873 |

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
| `rfcs/0000-rfc-process.md` | 46464 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17017 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63481 | 360000 | 296519 |
| `rfcs/0001-architecture.md` | 139064 | 360000 | 220936 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154275 | 360000 | 205725 |
| `rfcs/0003-ingest-adapters.md` | 97950 | 360000 | 262050 |
| `rfcs/0004-threat-model.md` | 108379 | 360000 | 251621 |
| `rfcs/0005-agent-harness.md` | 231824 | 360000 | 128176 |
| `rfcs/0006-exports-and-bates-numbering.md` | 79820 | 360000 | 280180 |
| `rfcs/0007-agent-attestation.md` | 154696 | 360000 | 205304 |
| `rfcs/0008-repository-build-release.md` | 313194 | 360000 | 46806 |
| `rfcs/0009-session-exports.md` | 113462 | 360000 | 246538 |
| `rfcs/0010-updates.md` | 114907 | 360000 | 245093 |
| `rfcs/0011-user-interface.md` | 120753 | 360000 | 239247 |
| `rfcs/0012-search.md` | 213545 | 360000 | 146455 |
| `rfcs/0013-application-files-and-logging.md` | 136978 | 360000 | 223022 |
| `rfcs/0014-harness-evaluation.md` | 190996 | 360000 | 169004 |
| `rfcs/0015-agentic-development.md` | 140263 | 360000 | 219737 |
| `rfcs/0016-change-delivery-lifecycle.md` | 156931 | 360000 | 203069 |
| `rfcs/0017-harness-engineering.md` | 102343 | 360000 | 257657 |
| `rfcs/0018-harness-claude-code.md` | 110404 | 360000 | 249596 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113045 | 360000 | 246955 |
| `rfcs/0020-harness-antigravity.md` | 108046 | 360000 | 251954 |
| `rfcs/0021-developer-experience-and-releases.md` | 105532 | 360000 | 254468 |
| `rfcs/0022-api-policy-and-budgets.md` | 97661 | 360000 | 262339 |
| `rfcs/0023-harness-codex.md` | 103586 | 360000 | 256414 |
| `rfcs/0024-hook-required-context.md` | 86914 | 360000 | 273086 |
| `rfcs/0025-hook-area-context.md` | 84120 | 360000 | 275880 |
| `rfcs/0026-hook-dependency-check.md` | 81655 | 360000 | 278345 |
| `rfcs/0027-hook-credential-guard.md` | 82480 | 360000 | 277520 |
| `rfcs/0028-hook-corpus-guard.md` | 86559 | 360000 | 273441 |
| `rfcs/0029-hook-test-first.md` | 88507 | 360000 | 271493 |
| `rfcs/0030-hook-format-on-edit.md` | 78832 | 360000 | 281168 |
| `rfcs/0031-hook-lint-on-edit.md` | 79159 | 360000 | 280841 |
| `rfcs/0032-hook-decision-consistency.md` | 77595 | 360000 | 282405 |
| `rfcs/0033-hook-session-attestation.md` | 79424 | 360000 | 280576 |
| `rfcs/0034-hook-engineering-status.md` | 80070 | 360000 | 279930 |
| `rfcs/0035-hook-pr-preflight.md` | 80902 | 360000 | 279098 |
| `rfcs/0036-rfc-reader.md` | 77254 | 360000 | 282746 |
| `rfcs/0037-mcp-server.md` | 93097 | 360000 | 266903 |
| `rfcs/0038-tdd-and-verification.md` | 96355 | 360000 | 263645 |
| `rfcs/0040-governance-lifecycle.md` | 161723 | 360000 | 198277 |
| `rfcs/0041-github-issue-governance.md` | 131061 | 360000 | 228939 |
| `rfcs/0042-hook-issue-preflight.md` | 109578 | 360000 | 250422 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137080), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 319164 | 360000 | 40836 |
| `harness` | `rfcs/0005-agent-harness.md` (168343), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 345438 | 360000 | 14562 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46464), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (3257), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18760), `docs/engineering/rfc-summary.md` (35842), `docs/decisions.md` (245143) | 359126 | 360000 | 874 |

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
