<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 388789 | 405000 | 16211 | none |
| `mission-commander` | 345400 | 450000 | 104600 | {brief}, {named} |
| `rfc-writer` | 599517 (max RFC) | 600000 | 483 | {rfc}, {brief} |
| `rfc-reviewer` | 314240 (max RFC) | 360000 | 45760 | {rfc} |
| `code-agent` | 357735 (max area) | 360000 | 2265 | {area}, {brief} |
| `code-reviewer` | 48371 | 180000 | 131629 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55622 | 360000 | 304378 | {brief}, {named} |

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
| `docs/decisions.md` | 243752 |
| `docs/engineering/rfc-summary.md` | 35965 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46927 |
| `rfcs/README.md` | 18756 |

Read-in-full total: 388789 chars | Budget: 405000 chars | Room: 16211 chars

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
| `docs/decisions.md` | 243752 |
| `docs/engineering/rfc-summary.md` | 35965 |
| `rfcs/0000-rfc-process.md` | 46927 |
| `rfcs/README.md` | 18756 |

Read-in-full total: 345400 chars | Budget: 450000 chars | Room: 104600 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46927 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18756 |
| `docs/decisions.md` | 243752 |
| `docs/engineering/rfc-summary.md` | 35965 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 349221 | 600000 | 250779 |
| `rfcs/0001-architecture.md` | 424804 | 600000 | 175196 |
| `rfcs/0002-data-model-provenance-dedup.md` | 440015 | 600000 | 159985 |
| `rfcs/0003-ingest-adapters.md` | 383690 | 600000 | 216310 |
| `rfcs/0004-threat-model.md` | 394119 | 600000 | 205881 |
| `rfcs/0005-agent-harness.md` | 516268 | 600000 | 83732 |
| `rfcs/0006-exports-and-bates-numbering.md` | 365560 | 600000 | 234440 |
| `rfcs/0007-agent-attestation.md` | 440436 | 600000 | 159564 |
| `rfcs/0008-repository-build-release.md` | 599517 | 600000 | 483 |
| `rfcs/0009-session-exports.md` | 399202 | 600000 | 200798 |
| `rfcs/0010-updates.md` | 400647 | 600000 | 199353 |
| `rfcs/0011-user-interface.md` | 406493 | 600000 | 193507 |
| `rfcs/0012-search.md` | 499285 | 600000 | 100715 |
| `rfcs/0013-application-files-and-logging.md` | 422718 | 600000 | 177282 |
| `rfcs/0014-harness-evaluation.md` | 476736 | 600000 | 123264 |
| `rfcs/0015-agentic-development.md` | 424565 | 600000 | 175435 |
| `rfcs/0016-change-delivery-lifecycle.md` | 442432 | 600000 | 157568 |
| `rfcs/0017-harness-engineering.md` | 388083 | 600000 | 211917 |
| `rfcs/0018-harness-claude-code.md` | 396144 | 600000 | 203856 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 398785 | 600000 | 201215 |
| `rfcs/0020-harness-antigravity.md` | 393786 | 600000 | 206214 |
| `rfcs/0021-developer-experience-and-releases.md` | 391272 | 600000 | 208728 |
| `rfcs/0022-api-policy-and-budgets.md` | 383401 | 600000 | 216599 |
| `rfcs/0023-harness-codex.md` | 389326 | 600000 | 210674 |
| `rfcs/0024-hook-required-context.md` | 372654 | 600000 | 227346 |
| `rfcs/0025-hook-area-context.md` | 369860 | 600000 | 230140 |
| `rfcs/0026-hook-dependency-check.md` | 367395 | 600000 | 232605 |
| `rfcs/0027-hook-credential-guard.md` | 368220 | 600000 | 231780 |
| `rfcs/0028-hook-corpus-guard.md` | 372299 | 600000 | 227701 |
| `rfcs/0029-hook-test-first.md` | 374247 | 600000 | 225753 |
| `rfcs/0030-hook-format-on-edit.md` | 364572 | 600000 | 235428 |
| `rfcs/0031-hook-lint-on-edit.md` | 364899 | 600000 | 235101 |
| `rfcs/0032-hook-decision-consistency.md` | 363335 | 600000 | 236665 |
| `rfcs/0033-hook-session-attestation.md` | 365164 | 600000 | 234836 |
| `rfcs/0034-hook-engineering-status.md` | 365810 | 600000 | 234190 |
| `rfcs/0035-hook-pr-preflight.md` | 366642 | 600000 | 233358 |
| `rfcs/0036-rfc-reader.md` | 362416 | 600000 | 237584 |
| `rfcs/0037-mcp-server.md` | 378837 | 600000 | 221163 |
| `rfcs/0038-tdd-and-verification.md` | 382095 | 600000 | 217905 |
| `rfcs/0040-governance-lifecycle.md` | 444875 | 600000 | 155125 |
| `rfcs/0041-github-issue-governance.md` | 413429 | 600000 | 186571 |
| `rfcs/0042-hook-issue-preflight.md` | 394800 | 600000 | 205200 |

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
| `rfcs/0000-rfc-process.md` | 46927 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17017 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63944 | 360000 | 296056 |
| `rfcs/0001-architecture.md` | 139527 | 360000 | 220473 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154738 | 360000 | 205262 |
| `rfcs/0003-ingest-adapters.md` | 98413 | 360000 | 261587 |
| `rfcs/0004-threat-model.md` | 108842 | 360000 | 251158 |
| `rfcs/0005-agent-harness.md` | 230991 | 360000 | 129009 |
| `rfcs/0006-exports-and-bates-numbering.md` | 80283 | 360000 | 279717 |
| `rfcs/0007-agent-attestation.md` | 155159 | 360000 | 204841 |
| `rfcs/0008-repository-build-release.md` | 314240 | 360000 | 45760 |
| `rfcs/0009-session-exports.md` | 113925 | 360000 | 246075 |
| `rfcs/0010-updates.md` | 115370 | 360000 | 244630 |
| `rfcs/0011-user-interface.md` | 121216 | 360000 | 238784 |
| `rfcs/0012-search.md` | 214008 | 360000 | 145992 |
| `rfcs/0013-application-files-and-logging.md` | 137441 | 360000 | 222559 |
| `rfcs/0014-harness-evaluation.md` | 191459 | 360000 | 168541 |
| `rfcs/0015-agentic-development.md` | 139288 | 360000 | 220712 |
| `rfcs/0016-change-delivery-lifecycle.md` | 157155 | 360000 | 202845 |
| `rfcs/0017-harness-engineering.md` | 102806 | 360000 | 257194 |
| `rfcs/0018-harness-claude-code.md` | 110867 | 360000 | 249133 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113508 | 360000 | 246492 |
| `rfcs/0020-harness-antigravity.md` | 108509 | 360000 | 251491 |
| `rfcs/0021-developer-experience-and-releases.md` | 105995 | 360000 | 254005 |
| `rfcs/0022-api-policy-and-budgets.md` | 98124 | 360000 | 261876 |
| `rfcs/0023-harness-codex.md` | 104049 | 360000 | 255951 |
| `rfcs/0024-hook-required-context.md` | 87377 | 360000 | 272623 |
| `rfcs/0025-hook-area-context.md` | 84583 | 360000 | 275417 |
| `rfcs/0026-hook-dependency-check.md` | 82118 | 360000 | 277882 |
| `rfcs/0027-hook-credential-guard.md` | 82943 | 360000 | 277057 |
| `rfcs/0028-hook-corpus-guard.md` | 87022 | 360000 | 272978 |
| `rfcs/0029-hook-test-first.md` | 88970 | 360000 | 271030 |
| `rfcs/0030-hook-format-on-edit.md` | 79295 | 360000 | 280705 |
| `rfcs/0031-hook-lint-on-edit.md` | 79622 | 360000 | 280378 |
| `rfcs/0032-hook-decision-consistency.md` | 78058 | 360000 | 281942 |
| `rfcs/0033-hook-session-attestation.md` | 79887 | 360000 | 280113 |
| `rfcs/0034-hook-engineering-status.md` | 80533 | 360000 | 279467 |
| `rfcs/0035-hook-pr-preflight.md` | 81365 | 360000 | 278635 |
| `rfcs/0036-rfc-reader.md` | 77139 | 360000 | 282861 |
| `rfcs/0037-mcp-server.md` | 93560 | 360000 | 266440 |
| `rfcs/0038-tdd-and-verification.md` | 96818 | 360000 | 263182 |
| `rfcs/0040-governance-lifecycle.md` | 159598 | 360000 | 200402 |
| `rfcs/0041-github-issue-governance.md` | 128152 | 360000 | 231848 |
| `rfcs/0042-hook-issue-preflight.md` | 109523 | 360000 | 250477 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137053), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 235463 | 360000 | 124537 |
| `harness` | `rfcs/0005-agent-harness.md` (167047), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 323090 | 360000 | 36910 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46927), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2675), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18756), `docs/engineering/rfc-summary.md` (35965), `docs/decisions.md` (243752) | 357735 | 360000 | 2265 |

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
| `agents/rules/harness.md` | 5404 |

Read-in-full total: 55622 chars | Budget: 360000 chars | Room: 304378 chars
