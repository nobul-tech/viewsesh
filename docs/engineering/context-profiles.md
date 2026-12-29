<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 387949 | 405000 | 17051 | none |
| `mission-commander` | 344560 | 450000 | 105440 | {brief}, {named} |
| `rfc-writer` | 599236 (max RFC) | 600000 | 764 | {rfc}, {brief} |
| `rfc-reviewer` | 311904 (max RFC) | 360000 | 48096 | {rfc} |
| `code-agent` | 357477 (max area) | 360000 | 2523 | {area}, {brief} |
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
| `rfcs/0000-rfc-process.md` | 43880 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 387949 chars | Budget: 405000 chars | Room: 17051 chars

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
| `rfcs/0000-rfc-process.md` | 43880 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 344560 chars | Budget: 450000 chars | Room: 105440 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43880 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18767 |
| `docs/decisions.md` | 246047 |
| `docs/engineering/rfc-summary.md` | 35866 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 348381 | 600000 | 251619 |
| `rfcs/0001-architecture.md` | 423964 | 600000 | 176036 |
| `rfcs/0002-data-model-provenance-dedup.md` | 439175 | 600000 | 160825 |
| `rfcs/0003-ingest-adapters.md` | 382850 | 600000 | 217150 |
| `rfcs/0004-threat-model.md` | 393279 | 600000 | 206721 |
| `rfcs/0005-agent-harness.md` | 516724 | 600000 | 83276 |
| `rfcs/0006-exports-and-bates-numbering.md` | 364720 | 600000 | 235280 |
| `rfcs/0007-agent-attestation.md` | 439596 | 600000 | 160404 |
| `rfcs/0008-repository-build-release.md` | 599236 | 600000 | 764 |
| `rfcs/0009-session-exports.md` | 398362 | 600000 | 201638 |
| `rfcs/0010-updates.md` | 399807 | 600000 | 200193 |
| `rfcs/0011-user-interface.md` | 405653 | 600000 | 194347 |
| `rfcs/0012-search.md` | 498445 | 600000 | 101555 |
| `rfcs/0013-application-files-and-logging.md` | 421878 | 600000 | 178122 |
| `rfcs/0014-harness-evaluation.md` | 475896 | 600000 | 124104 |
| `rfcs/0015-agentic-development.md` | 431349 | 600000 | 168651 |
| `rfcs/0016-change-delivery-lifecycle.md` | 441831 | 600000 | 158169 |
| `rfcs/0017-harness-engineering.md` | 387243 | 600000 | 212757 |
| `rfcs/0018-harness-claude-code.md` | 395304 | 600000 | 204696 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 397945 | 600000 | 202055 |
| `rfcs/0020-harness-antigravity.md` | 392946 | 600000 | 207054 |
| `rfcs/0021-developer-experience-and-releases.md` | 390432 | 600000 | 209568 |
| `rfcs/0022-api-policy-and-budgets.md` | 382561 | 600000 | 217439 |
| `rfcs/0023-harness-codex.md` | 388486 | 600000 | 211514 |
| `rfcs/0024-hook-required-context.md` | 371814 | 600000 | 228186 |
| `rfcs/0025-hook-area-context.md` | 369020 | 600000 | 230980 |
| `rfcs/0026-hook-dependency-check.md` | 366555 | 600000 | 233445 |
| `rfcs/0027-hook-credential-guard.md` | 367380 | 600000 | 232620 |
| `rfcs/0028-hook-corpus-guard.md` | 371459 | 600000 | 228541 |
| `rfcs/0029-hook-test-first.md` | 373407 | 600000 | 226593 |
| `rfcs/0030-hook-format-on-edit.md` | 363732 | 600000 | 236268 |
| `rfcs/0031-hook-lint-on-edit.md` | 364059 | 600000 | 235941 |
| `rfcs/0032-hook-decision-consistency.md` | 362495 | 600000 | 237505 |
| `rfcs/0033-hook-session-attestation.md` | 364324 | 600000 | 235676 |
| `rfcs/0034-hook-engineering-status.md` | 364970 | 600000 | 235030 |
| `rfcs/0035-hook-pr-preflight.md` | 365802 | 600000 | 234198 |
| `rfcs/0036-rfc-reader.md` | 362154 | 600000 | 237846 |
| `rfcs/0037-mcp-server.md` | 377997 | 600000 | 222003 |
| `rfcs/0038-tdd-and-verification.md` | 383403 | 600000 | 216597 |
| `rfcs/0040-governance-lifecycle.md` | 445505 | 600000 | 154495 |
| `rfcs/0041-github-issue-governance.md` | 415961 | 600000 | 184039 |
| `rfcs/0042-hook-issue-preflight.md` | 394478 | 600000 | 205522 |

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
| `rfcs/0000-rfc-process.md` | 43880 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 61049 | 360000 | 298951 |
| `rfcs/0001-architecture.md` | 136632 | 360000 | 223368 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151843 | 360000 | 208157 |
| `rfcs/0003-ingest-adapters.md` | 95518 | 360000 | 264482 |
| `rfcs/0004-threat-model.md` | 105947 | 360000 | 254053 |
| `rfcs/0005-agent-harness.md` | 229392 | 360000 | 130608 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77388 | 360000 | 282612 |
| `rfcs/0007-agent-attestation.md` | 152264 | 360000 | 207736 |
| `rfcs/0008-repository-build-release.md` | 311904 | 360000 | 48096 |
| `rfcs/0009-session-exports.md` | 111030 | 360000 | 248970 |
| `rfcs/0010-updates.md` | 112475 | 360000 | 247525 |
| `rfcs/0011-user-interface.md` | 118321 | 360000 | 241679 |
| `rfcs/0012-search.md` | 211113 | 360000 | 148887 |
| `rfcs/0013-application-files-and-logging.md` | 134546 | 360000 | 225454 |
| `rfcs/0014-harness-evaluation.md` | 188564 | 360000 | 171436 |
| `rfcs/0015-agentic-development.md` | 144017 | 360000 | 215983 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154499 | 360000 | 205501 |
| `rfcs/0017-harness-engineering.md` | 99911 | 360000 | 260089 |
| `rfcs/0018-harness-claude-code.md` | 107972 | 360000 | 252028 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110613 | 360000 | 249387 |
| `rfcs/0020-harness-antigravity.md` | 105614 | 360000 | 254386 |
| `rfcs/0021-developer-experience-and-releases.md` | 103100 | 360000 | 256900 |
| `rfcs/0022-api-policy-and-budgets.md` | 95229 | 360000 | 264771 |
| `rfcs/0023-harness-codex.md` | 101154 | 360000 | 258846 |
| `rfcs/0024-hook-required-context.md` | 84482 | 360000 | 275518 |
| `rfcs/0025-hook-area-context.md` | 81688 | 360000 | 278312 |
| `rfcs/0026-hook-dependency-check.md` | 79223 | 360000 | 280777 |
| `rfcs/0027-hook-credential-guard.md` | 80048 | 360000 | 279952 |
| `rfcs/0028-hook-corpus-guard.md` | 84127 | 360000 | 275873 |
| `rfcs/0029-hook-test-first.md` | 86075 | 360000 | 273925 |
| `rfcs/0030-hook-format-on-edit.md` | 76400 | 360000 | 283600 |
| `rfcs/0031-hook-lint-on-edit.md` | 76727 | 360000 | 283273 |
| `rfcs/0032-hook-decision-consistency.md` | 75163 | 360000 | 284837 |
| `rfcs/0033-hook-session-attestation.md` | 76992 | 360000 | 283008 |
| `rfcs/0034-hook-engineering-status.md` | 77638 | 360000 | 282362 |
| `rfcs/0035-hook-pr-preflight.md` | 78470 | 360000 | 281530 |
| `rfcs/0036-rfc-reader.md` | 74822 | 360000 | 285178 |
| `rfcs/0037-mcp-server.md` | 90665 | 360000 | 269335 |
| `rfcs/0038-tdd-and-verification.md` | 96071 | 360000 | 263929 |
| `rfcs/0040-governance-lifecycle.md` | 158173 | 360000 | 201827 |
| `rfcs/0041-github-issue-governance.md` | 128629 | 360000 | 231371 |
| `rfcs/0042-hook-issue-preflight.md` | 107146 | 360000 | 252854 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80927), `rfcs/0008-repository-build-release.md#Design` (137346), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320425 | 360000 | 39575 |
| `harness` | `rfcs/0005-agent-harness.md` (168343), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (34504), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 347624 | 360000 | 12376 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10846), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4427), `fixtures/AGENTS.md` (1758) | 27439 | 360000 | 332561 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43880), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (3257), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18767), `docs/engineering/rfc-summary.md` (35866), `docs/decisions.md` (246047) | 357477 | 360000 | 2523 |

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
