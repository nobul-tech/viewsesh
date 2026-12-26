<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 360541 | 405000 | 44459 | none |
| `mission-commander` | 317152 | 450000 | 132848 | {brief}, {named} |
| `rfc-writer` | 566565 (max RFC) | 600000 | 33435 | {rfc}, {brief} |
| `rfc-reviewer` | 303048 (max RFC) | 360000 | 56952 | {rfc} |
| `code-agent` | 328808 (max area) | 360000 | 31192 | {area}, {brief} |
| `code-reviewer` | 48263 | 180000 | 131737 | {diff} |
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
| `docs/decisions.md` | 224336 |
| `docs/engineering/rfc-summary.md` | 34895 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/README.md` | 17477 |

Read-in-full total: 360541 chars | Budget: 405000 chars | Room: 44459 chars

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
| `docs/decisions.md` | 224336 |
| `docs/engineering/rfc-summary.md` | 34895 |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/README.md` | 17477 |

Read-in-full total: 317152 chars | Budget: 450000 chars | Room: 132848 chars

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
| `rfcs/README.md` | 17477 |
| `docs/decisions.md` | 224336 |
| `docs/engineering/rfc-summary.md` | 34895 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 320973 | 600000 | 279027 |
| `rfcs/0001-architecture.md` | 396556 | 600000 | 203444 |
| `rfcs/0002-data-model-provenance-dedup.md` | 411767 | 600000 | 188233 |
| `rfcs/0003-ingest-adapters.md` | 355442 | 600000 | 244558 |
| `rfcs/0004-threat-model.md` | 365871 | 600000 | 234129 |
| `rfcs/0005-agent-harness.md` | 485480 | 600000 | 114520 |
| `rfcs/0006-exports-and-bates-numbering.md` | 337312 | 600000 | 262688 |
| `rfcs/0007-agent-attestation.md` | 392072 | 600000 | 207928 |
| `rfcs/0008-repository-build-release.md` | 566565 | 600000 | 33435 |
| `rfcs/0009-session-exports.md` | 370954 | 600000 | 229046 |
| `rfcs/0010-updates.md` | 372399 | 600000 | 227601 |
| `rfcs/0011-user-interface.md` | 378245 | 600000 | 221755 |
| `rfcs/0012-search.md` | 471037 | 600000 | 128963 |
| `rfcs/0013-application-files-and-logging.md` | 394470 | 600000 | 205530 |
| `rfcs/0014-harness-evaluation.md` | 448488 | 600000 | 151512 |
| `rfcs/0015-agentic-development.md` | 394622 | 600000 | 205378 |
| `rfcs/0016-change-delivery-lifecycle.md` | 409978 | 600000 | 190022 |
| `rfcs/0017-harness-engineering.md` | 359835 | 600000 | 240165 |
| `rfcs/0018-harness-claude-code.md` | 367896 | 600000 | 232104 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 370537 | 600000 | 229463 |
| `rfcs/0020-harness-antigravity.md` | 365538 | 600000 | 234462 |
| `rfcs/0021-developer-experience-and-releases.md` | 363024 | 600000 | 236976 |
| `rfcs/0022-api-policy-and-budgets.md` | 355153 | 600000 | 244847 |
| `rfcs/0023-harness-codex.md` | 361078 | 600000 | 238922 |
| `rfcs/0024-hook-required-context.md` | 344406 | 600000 | 255594 |
| `rfcs/0025-hook-area-context.md` | 341612 | 600000 | 258388 |
| `rfcs/0026-hook-dependency-check.md` | 339147 | 600000 | 260853 |
| `rfcs/0027-hook-credential-guard.md` | 339972 | 600000 | 260028 |
| `rfcs/0028-hook-corpus-guard.md` | 344051 | 600000 | 255949 |
| `rfcs/0029-hook-test-first.md` | 345999 | 600000 | 254001 |
| `rfcs/0030-hook-format-on-edit.md` | 336122 | 600000 | 263878 |
| `rfcs/0031-hook-lint-on-edit.md` | 336431 | 600000 | 263569 |
| `rfcs/0032-hook-decision-consistency.md` | 334690 | 600000 | 265310 |
| `rfcs/0033-hook-session-attestation.md` | 336916 | 600000 | 263084 |
| `rfcs/0034-hook-engineering-status.md` | 337562 | 600000 | 262438 |
| `rfcs/0035-hook-pr-preflight.md` | 338394 | 600000 | 261606 |
| `rfcs/0036-rfc-reader.md` | 332997 | 600000 | 267003 |
| `rfcs/0037-mcp-server.md` | 350589 | 600000 | 249411 |
| `rfcs/0038-tdd-and-verification.md` | 353847 | 600000 | 246153 |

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
| `rfcs/0007-agent-attestation.md` | 128555 | 360000 | 231445 |
| `rfcs/0008-repository-build-release.md` | 303048 | 360000 | 56952 |
| `rfcs/0009-session-exports.md` | 107437 | 360000 | 252563 |
| `rfcs/0010-updates.md` | 108882 | 360000 | 251118 |
| `rfcs/0011-user-interface.md` | 114728 | 360000 | 245272 |
| `rfcs/0012-search.md` | 207520 | 360000 | 152480 |
| `rfcs/0013-application-files-and-logging.md` | 130953 | 360000 | 229047 |
| `rfcs/0014-harness-evaluation.md` | 184971 | 360000 | 175029 |
| `rfcs/0015-agentic-development.md` | 131105 | 360000 | 228895 |
| `rfcs/0016-change-delivery-lifecycle.md` | 146461 | 360000 | 213539 |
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
| `harness` | `rfcs/0005-agent-harness.md` (164507), `rfcs/0007-agent-attestation.md#Requirements` (16336), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31441), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (23264), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 318973 | 360000 | 41027 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (40444), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17477), `docs/engineering/rfc-summary.md` (34895), `docs/decisions.md` (224336) | 328808 | 360000 | 31192 |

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
