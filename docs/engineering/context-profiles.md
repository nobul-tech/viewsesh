<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 387404 | 405000 | 17596 | none |
| `mission-commander` | 344015 | 450000 | 105985 | {brief}, {named} |
| `rfc-writer` | 597692 (max RFC) | 600000 | 2308 | {rfc}, {brief} |
| `rfc-reviewer` | 310439 (max RFC) | 360000 | 49561 | {rfc} |
| `code-agent` | 356932 (max area) | 360000 | 3068 | {area}, {brief} |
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
| `docs/decisions.md` | 245968 |
| `docs/engineering/rfc-summary.md` | 35866 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43414 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 387404 chars | Budget: 405000 chars | Room: 17596 chars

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
| `docs/decisions.md` | 245968 |
| `docs/engineering/rfc-summary.md` | 35866 |
| `rfcs/0000-rfc-process.md` | 43414 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 344015 chars | Budget: 450000 chars | Room: 105985 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43414 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18767 |
| `docs/decisions.md` | 245968 |
| `docs/engineering/rfc-summary.md` | 35866 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 347836 | 600000 | 252164 |
| `rfcs/0001-architecture.md` | 423419 | 600000 | 176581 |
| `rfcs/0002-data-model-provenance-dedup.md` | 438630 | 600000 | 161370 |
| `rfcs/0003-ingest-adapters.md` | 382305 | 600000 | 217695 |
| `rfcs/0004-threat-model.md` | 392734 | 600000 | 207266 |
| `rfcs/0005-agent-harness.md` | 516179 | 600000 | 83821 |
| `rfcs/0006-exports-and-bates-numbering.md` | 364175 | 600000 | 235825 |
| `rfcs/0007-agent-attestation.md` | 439051 | 600000 | 160949 |
| `rfcs/0008-repository-build-release.md` | 597692 | 600000 | 2308 |
| `rfcs/0009-session-exports.md` | 397817 | 600000 | 202183 |
| `rfcs/0010-updates.md` | 399262 | 600000 | 200738 |
| `rfcs/0011-user-interface.md` | 405108 | 600000 | 194892 |
| `rfcs/0012-search.md` | 497900 | 600000 | 102100 |
| `rfcs/0013-application-files-and-logging.md` | 421333 | 600000 | 178667 |
| `rfcs/0014-harness-evaluation.md` | 475351 | 600000 | 124649 |
| `rfcs/0015-agentic-development.md` | 426432 | 600000 | 173568 |
| `rfcs/0016-change-delivery-lifecycle.md` | 441286 | 600000 | 158714 |
| `rfcs/0017-harness-engineering.md` | 386698 | 600000 | 213302 |
| `rfcs/0018-harness-claude-code.md` | 394759 | 600000 | 205241 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 397400 | 600000 | 202600 |
| `rfcs/0020-harness-antigravity.md` | 392401 | 600000 | 207599 |
| `rfcs/0021-developer-experience-and-releases.md` | 389887 | 600000 | 210113 |
| `rfcs/0022-api-policy-and-budgets.md` | 382016 | 600000 | 217984 |
| `rfcs/0023-harness-codex.md` | 387941 | 600000 | 212059 |
| `rfcs/0024-hook-required-context.md` | 371269 | 600000 | 228731 |
| `rfcs/0025-hook-area-context.md` | 368475 | 600000 | 231525 |
| `rfcs/0026-hook-dependency-check.md` | 366010 | 600000 | 233990 |
| `rfcs/0027-hook-credential-guard.md` | 366835 | 600000 | 233165 |
| `rfcs/0028-hook-corpus-guard.md` | 370914 | 600000 | 229086 |
| `rfcs/0029-hook-test-first.md` | 372862 | 600000 | 227138 |
| `rfcs/0030-hook-format-on-edit.md` | 363187 | 600000 | 236813 |
| `rfcs/0031-hook-lint-on-edit.md` | 363514 | 600000 | 236486 |
| `rfcs/0032-hook-decision-consistency.md` | 361950 | 600000 | 238050 |
| `rfcs/0033-hook-session-attestation.md` | 363779 | 600000 | 236221 |
| `rfcs/0034-hook-engineering-status.md` | 364425 | 600000 | 235575 |
| `rfcs/0035-hook-pr-preflight.md` | 365257 | 600000 | 234743 |
| `rfcs/0036-rfc-reader.md` | 361609 | 600000 | 238391 |
| `rfcs/0037-mcp-server.md` | 377452 | 600000 | 222548 |
| `rfcs/0038-tdd-and-verification.md` | 381114 | 600000 | 218886 |
| `rfcs/0040-governance-lifecycle.md` | 444894 | 600000 | 155106 |
| `rfcs/0041-github-issue-governance.md` | 415416 | 600000 | 184584 |
| `rfcs/0042-hook-issue-preflight.md` | 393933 | 600000 | 206067 |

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
| `rfcs/0000-rfc-process.md` | 43414 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 60583 | 360000 | 299417 |
| `rfcs/0001-architecture.md` | 136166 | 360000 | 223834 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151377 | 360000 | 208623 |
| `rfcs/0003-ingest-adapters.md` | 95052 | 360000 | 264948 |
| `rfcs/0004-threat-model.md` | 105481 | 360000 | 254519 |
| `rfcs/0005-agent-harness.md` | 228926 | 360000 | 131074 |
| `rfcs/0006-exports-and-bates-numbering.md` | 76922 | 360000 | 283078 |
| `rfcs/0007-agent-attestation.md` | 151798 | 360000 | 208202 |
| `rfcs/0008-repository-build-release.md` | 310439 | 360000 | 49561 |
| `rfcs/0009-session-exports.md` | 110564 | 360000 | 249436 |
| `rfcs/0010-updates.md` | 112009 | 360000 | 247991 |
| `rfcs/0011-user-interface.md` | 117855 | 360000 | 242145 |
| `rfcs/0012-search.md` | 210647 | 360000 | 149353 |
| `rfcs/0013-application-files-and-logging.md` | 134080 | 360000 | 225920 |
| `rfcs/0014-harness-evaluation.md` | 188098 | 360000 | 171902 |
| `rfcs/0015-agentic-development.md` | 139179 | 360000 | 220821 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154033 | 360000 | 205967 |
| `rfcs/0017-harness-engineering.md` | 99445 | 360000 | 260555 |
| `rfcs/0018-harness-claude-code.md` | 107506 | 360000 | 252494 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110147 | 360000 | 249853 |
| `rfcs/0020-harness-antigravity.md` | 105148 | 360000 | 254852 |
| `rfcs/0021-developer-experience-and-releases.md` | 102634 | 360000 | 257366 |
| `rfcs/0022-api-policy-and-budgets.md` | 94763 | 360000 | 265237 |
| `rfcs/0023-harness-codex.md` | 100688 | 360000 | 259312 |
| `rfcs/0024-hook-required-context.md` | 84016 | 360000 | 275984 |
| `rfcs/0025-hook-area-context.md` | 81222 | 360000 | 278778 |
| `rfcs/0026-hook-dependency-check.md` | 78757 | 360000 | 281243 |
| `rfcs/0027-hook-credential-guard.md` | 79582 | 360000 | 280418 |
| `rfcs/0028-hook-corpus-guard.md` | 83661 | 360000 | 276339 |
| `rfcs/0029-hook-test-first.md` | 85609 | 360000 | 274391 |
| `rfcs/0030-hook-format-on-edit.md` | 75934 | 360000 | 284066 |
| `rfcs/0031-hook-lint-on-edit.md` | 76261 | 360000 | 283739 |
| `rfcs/0032-hook-decision-consistency.md` | 74697 | 360000 | 285303 |
| `rfcs/0033-hook-session-attestation.md` | 76526 | 360000 | 283474 |
| `rfcs/0034-hook-engineering-status.md` | 77172 | 360000 | 282828 |
| `rfcs/0035-hook-pr-preflight.md` | 78004 | 360000 | 281996 |
| `rfcs/0036-rfc-reader.md` | 74356 | 360000 | 285644 |
| `rfcs/0037-mcp-server.md` | 90199 | 360000 | 269801 |
| `rfcs/0038-tdd-and-verification.md` | 93861 | 360000 | 266139 |
| `rfcs/0040-governance-lifecycle.md` | 157641 | 360000 | 202359 |
| `rfcs/0041-github-issue-governance.md` | 128163 | 360000 | 231837 |
| `rfcs/0042-hook-issue-preflight.md` | 106680 | 360000 | 253320 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80524), `rfcs/0008-repository-build-release.md#Design` (137144), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 319820 | 360000 | 40180 |
| `harness` | `rfcs/0005-agent-harness.md` (168343), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (33181), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 346301 | 360000 | 13699 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10443), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22609 | 360000 | 337391 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43414), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (3257), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18767), `docs/engineering/rfc-summary.md` (35866), `docs/decisions.md` (245968) | 356932 | 360000 | 3068 |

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
