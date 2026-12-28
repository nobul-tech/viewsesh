<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 381555 | 405000 | 23445 | none |
| `mission-commander` | 338166 | 450000 | 111834 | {brief}, {named} |
| `rfc-writer` | 590484 (max RFC) | 600000 | 9516 | {rfc}, {brief} |
| `rfc-reviewer` | 311189 (max RFC) | 360000 | 48811 | {rfc} |
| `code-agent` | 350501 (max area) | 360000 | 9499 | {area}, {brief} |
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
| `rfcs/0000-rfc-process.md` | 45680 |
| `rfcs/README.md` | 18521 |

Read-in-full total: 381555 chars | Budget: 405000 chars | Room: 23445 chars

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
| `rfcs/0000-rfc-process.md` | 45680 |
| `rfcs/README.md` | 18521 |

Read-in-full total: 338166 chars | Budget: 450000 chars | Room: 111834 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 45680 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18521 |
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35592 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 341987 | 600000 | 258013 |
| `rfcs/0001-architecture.md` | 417570 | 600000 | 182430 |
| `rfcs/0002-data-model-provenance-dedup.md` | 432781 | 600000 | 167219 |
| `rfcs/0003-ingest-adapters.md` | 376456 | 600000 | 223544 |
| `rfcs/0004-threat-model.md` | 386885 | 600000 | 213115 |
| `rfcs/0005-agent-harness.md` | 508152 | 600000 | 91848 |
| `rfcs/0006-exports-and-bates-numbering.md` | 358326 | 600000 | 241674 |
| `rfcs/0007-agent-attestation.md` | 433202 | 600000 | 166798 |
| `rfcs/0008-repository-build-release.md` | 590484 | 600000 | 9516 |
| `rfcs/0009-session-exports.md` | 391968 | 600000 | 208032 |
| `rfcs/0010-updates.md` | 393413 | 600000 | 206587 |
| `rfcs/0011-user-interface.md` | 399259 | 600000 | 200741 |
| `rfcs/0012-search.md` | 492051 | 600000 | 107949 |
| `rfcs/0013-application-files-and-logging.md` | 415484 | 600000 | 184516 |
| `rfcs/0014-harness-evaluation.md` | 469502 | 600000 | 130498 |
| `rfcs/0015-agentic-development.md` | 417139 | 600000 | 182861 |
| `rfcs/0016-change-delivery-lifecycle.md` | 433882 | 600000 | 166118 |
| `rfcs/0017-harness-engineering.md` | 380849 | 600000 | 219151 |
| `rfcs/0018-harness-claude-code.md` | 388910 | 600000 | 211090 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 391551 | 600000 | 208449 |
| `rfcs/0020-harness-antigravity.md` | 386552 | 600000 | 213448 |
| `rfcs/0021-developer-experience-and-releases.md` | 384038 | 600000 | 215962 |
| `rfcs/0022-api-policy-and-budgets.md` | 376167 | 600000 | 223833 |
| `rfcs/0023-harness-codex.md` | 382092 | 600000 | 217908 |
| `rfcs/0024-hook-required-context.md` | 365420 | 600000 | 234580 |
| `rfcs/0025-hook-area-context.md` | 362626 | 600000 | 237374 |
| `rfcs/0026-hook-dependency-check.md` | 360161 | 600000 | 239839 |
| `rfcs/0027-hook-credential-guard.md` | 360986 | 600000 | 239014 |
| `rfcs/0028-hook-corpus-guard.md` | 365065 | 600000 | 234935 |
| `rfcs/0029-hook-test-first.md` | 367013 | 600000 | 232987 |
| `rfcs/0030-hook-format-on-edit.md` | 357338 | 600000 | 242662 |
| `rfcs/0031-hook-lint-on-edit.md` | 357629 | 600000 | 242371 |
| `rfcs/0032-hook-decision-consistency.md` | 356101 | 600000 | 243899 |
| `rfcs/0033-hook-session-attestation.md` | 357930 | 600000 | 242070 |
| `rfcs/0034-hook-engineering-status.md` | 358576 | 600000 | 241424 |
| `rfcs/0035-hook-pr-preflight.md` | 359408 | 600000 | 240592 |
| `rfcs/0036-rfc-reader.md` | 354961 | 600000 | 245039 |
| `rfcs/0037-mcp-server.md` | 371603 | 600000 | 228397 |
| `rfcs/0038-tdd-and-verification.md` | 374861 | 600000 | 225139 |
| `rfcs/0040-governance-lifecycle.md` | 407854 | 600000 | 192146 |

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
| `rfcs/0000-rfc-process.md` | 45680 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 62692 | 360000 | 297308 |
| `rfcs/0001-architecture.md` | 138275 | 360000 | 221725 |
| `rfcs/0002-data-model-provenance-dedup.md` | 153486 | 360000 | 206514 |
| `rfcs/0003-ingest-adapters.md` | 97161 | 360000 | 262839 |
| `rfcs/0004-threat-model.md` | 107590 | 360000 | 252410 |
| `rfcs/0005-agent-harness.md` | 228857 | 360000 | 131143 |
| `rfcs/0006-exports-and-bates-numbering.md` | 79031 | 360000 | 280969 |
| `rfcs/0007-agent-attestation.md` | 153907 | 360000 | 206093 |
| `rfcs/0008-repository-build-release.md` | 311189 | 360000 | 48811 |
| `rfcs/0009-session-exports.md` | 112673 | 360000 | 247327 |
| `rfcs/0010-updates.md` | 114118 | 360000 | 245882 |
| `rfcs/0011-user-interface.md` | 119964 | 360000 | 240036 |
| `rfcs/0012-search.md` | 212756 | 360000 | 147244 |
| `rfcs/0013-application-files-and-logging.md` | 136189 | 360000 | 223811 |
| `rfcs/0014-harness-evaluation.md` | 190207 | 360000 | 169793 |
| `rfcs/0015-agentic-development.md` | 137844 | 360000 | 222156 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154587 | 360000 | 205413 |
| `rfcs/0017-harness-engineering.md` | 101554 | 360000 | 258446 |
| `rfcs/0018-harness-claude-code.md` | 109615 | 360000 | 250385 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 112256 | 360000 | 247744 |
| `rfcs/0020-harness-antigravity.md` | 107257 | 360000 | 252743 |
| `rfcs/0021-developer-experience-and-releases.md` | 104743 | 360000 | 255257 |
| `rfcs/0022-api-policy-and-budgets.md` | 96872 | 360000 | 263128 |
| `rfcs/0023-harness-codex.md` | 102797 | 360000 | 257203 |
| `rfcs/0024-hook-required-context.md` | 86125 | 360000 | 273875 |
| `rfcs/0025-hook-area-context.md` | 83331 | 360000 | 276669 |
| `rfcs/0026-hook-dependency-check.md` | 80866 | 360000 | 279134 |
| `rfcs/0027-hook-credential-guard.md` | 81691 | 360000 | 278309 |
| `rfcs/0028-hook-corpus-guard.md` | 85770 | 360000 | 274230 |
| `rfcs/0029-hook-test-first.md` | 87718 | 360000 | 272282 |
| `rfcs/0030-hook-format-on-edit.md` | 78043 | 360000 | 281957 |
| `rfcs/0031-hook-lint-on-edit.md` | 78334 | 360000 | 281666 |
| `rfcs/0032-hook-decision-consistency.md` | 76806 | 360000 | 283194 |
| `rfcs/0033-hook-session-attestation.md` | 78635 | 360000 | 281365 |
| `rfcs/0034-hook-engineering-status.md` | 79281 | 360000 | 280719 |
| `rfcs/0035-hook-pr-preflight.md` | 80113 | 360000 | 279887 |
| `rfcs/0036-rfc-reader.md` | 75666 | 360000 | 284334 |
| `rfcs/0037-mcp-server.md` | 92308 | 360000 | 267692 |
| `rfcs/0038-tdd-and-verification.md` | 95566 | 360000 | 264434 |
| `rfcs/0040-governance-lifecycle.md` | 128559 | 360000 | 231441 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79129), `rfcs/0008-repository-build-release.md#Design` (136512), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 234119 | 360000 | 125881 |
| `harness` | `rfcs/0005-agent-harness.md` (166165), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24642), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 321996 | 360000 | 38004 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (45680), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2675), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18521), `docs/engineering/rfc-summary.md` (35592), `docs/decisions.md` (238373) | 350501 | 360000 | 9499 |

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
