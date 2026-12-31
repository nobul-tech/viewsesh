<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 327281 | 405000 | 77719 | none |
| `mission-commander` | 283136 | 450000 | 166864 | {brief}, {named} |
| `rfc-writer` | 542466 (max RFC) | 600000 | 57534 | {rfc}, {brief} |
| `rfc-reviewer` | 352573 (max RFC) | 360000 | 7427 | {rfc} |
| `code-agent` | 350039 (max area) | 360000 | 9961 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7998 | 225000 | 217002 | {brief}, {named} |
| `hook-writer` | 55062 | 360000 | 304938 | {brief}, {named} |
| `issue-writer` | 73698 | 360000 | 286302 | {brief} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/progress.md`,
  `docs/features.json`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/active-decisions.md` | 184840 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 67301 |
| `rfcs/README.md` | 19028 |

Read-in-full total: 327281 chars | Budget: 405000 chars | Room: 77719 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/progress.md`,
  `docs/features.json`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/active-decisions.md` | 184840 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `rfcs/0000-rfc-process.md` | 67301 |
| `rfcs/README.md` | 19028 |

Read-in-full total: 283136 chars | Budget: 450000 chars | Room: 166864 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 67301 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19028 |
| `docs/engineering/active-decisions.md` | 184840 |
| `docs/engineering/rfc-summary.md` | 11967 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 287529 | 600000 | 312471 |
| `rfcs/0001-architecture.md` | 363369 | 600000 | 236631 |
| `rfcs/0002-data-model-provenance-dedup.md` | 378089 | 600000 | 221911 |
| `rfcs/0003-ingest-adapters.md` | 321665 | 600000 | 278335 |
| `rfcs/0004-threat-model.md` | 365434 | 600000 | 234566 |
| `rfcs/0005-agent-harness.md` | 457220 | 600000 | 142780 |
| `rfcs/0006-exports-and-bates-numbering.md` | 304119 | 600000 | 295881 |
| `rfcs/0007-agent-attestation.md` | 378999 | 600000 | 221001 |
| `rfcs/0008-repository-build-release.md` | 542466 | 600000 | 57534 |
| `rfcs/0009-session-exports.md` | 337558 | 600000 | 262442 |
| `rfcs/0010-updates.md` | 339342 | 600000 | 260658 |
| `rfcs/0011-user-interface.md` | 345011 | 600000 | 254989 |
| `rfcs/0012-search.md` | 437657 | 600000 | 162343 |
| `rfcs/0013-application-files-and-logging.md` | 360892 | 600000 | 239108 |
| `rfcs/0014-harness-evaluation.md` | 417825 | 600000 | 182175 |
| `rfcs/0015-agentic-development.md` | 372987 | 600000 | 227013 |
| `rfcs/0016-change-delivery-lifecycle.md` | 382616 | 600000 | 217384 |
| `rfcs/0017-harness-engineering.md` | 326656 | 600000 | 273344 |
| `rfcs/0018-harness-claude-code.md` | 333763 | 600000 | 266237 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 337168 | 600000 | 262832 |
| `rfcs/0020-harness-antigravity.md` | 332073 | 600000 | 267927 |
| `rfcs/0021-developer-experience-and-releases.md` | 329677 | 600000 | 270323 |
| `rfcs/0022-api-policy-and-budgets.md` | 321961 | 600000 | 278039 |
| `rfcs/0023-harness-codex.md` | 327881 | 600000 | 272119 |
| `rfcs/0024-hook-required-context.md` | 311194 | 600000 | 288806 |
| `rfcs/0025-hook-area-context.md` | 308399 | 600000 | 291601 |
| `rfcs/0026-hook-dependency-check.md` | 305942 | 600000 | 294058 |
| `rfcs/0027-hook-credential-guard.md` | 306761 | 600000 | 293239 |
| `rfcs/0028-hook-corpus-guard.md` | 311374 | 600000 | 288626 |
| `rfcs/0029-hook-test-first.md` | 313346 | 600000 | 286654 |
| `rfcs/0030-hook-format-on-edit.md` | 303107 | 600000 | 296893 |
| `rfcs/0031-hook-lint-on-edit.md` | 303437 | 600000 | 296563 |
| `rfcs/0032-hook-decision-consistency.md` | 301842 | 600000 | 298158 |
| `rfcs/0033-hook-session-attestation.md` | 303720 | 600000 | 296280 |
| `rfcs/0034-hook-engineering-status.md` | 304617 | 600000 | 295383 |
| `rfcs/0035-hook-pr-preflight.md` | 305193 | 600000 | 294807 |
| `rfcs/0036-rfc-reader.md` | 315968 | 600000 | 284032 |
| `rfcs/0037-mcp-server.md` | 317406 | 600000 | 282594 |
| `rfcs/0038-tdd-and-verification.md` | 322809 | 600000 | 277191 |
| `rfcs/0040-governance-lifecycle.md` | 398615 | 600000 | 201385 |
| `rfcs/0041-github-issue-governance.md` | 354909 | 600000 | 245091 |
| `rfcs/0042-hook-issue-preflight.md` | 333882 | 600000 | 266118 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 455089 | 600000 | 144911 |

## rfc-reviewer

Lean orchestrator context profile for independent, subagent-orchestrated RFC
engineering review across Pass 0 and Passes 1 to 4, which writes only its own
review report.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `docs/methodology.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 67301 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18281 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 12054 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 97636 | 360000 | 262364 |
| `rfcs/0001-architecture.md` | 173476 | 360000 | 186524 |
| `rfcs/0002-data-model-provenance-dedup.md` | 188196 | 360000 | 171804 |
| `rfcs/0003-ingest-adapters.md` | 131772 | 360000 | 228228 |
| `rfcs/0004-threat-model.md` | 175541 | 360000 | 184459 |
| `rfcs/0005-agent-harness.md` | 267327 | 360000 | 92673 |
| `rfcs/0006-exports-and-bates-numbering.md` | 114226 | 360000 | 245774 |
| `rfcs/0007-agent-attestation.md` | 189106 | 360000 | 170894 |
| `rfcs/0008-repository-build-release.md` | 352573 | 360000 | 7427 |
| `rfcs/0009-session-exports.md` | 147665 | 360000 | 212335 |
| `rfcs/0010-updates.md` | 149449 | 360000 | 210551 |
| `rfcs/0011-user-interface.md` | 155118 | 360000 | 204882 |
| `rfcs/0012-search.md` | 247764 | 360000 | 112236 |
| `rfcs/0013-application-files-and-logging.md` | 170999 | 360000 | 189001 |
| `rfcs/0014-harness-evaluation.md` | 227932 | 360000 | 132068 |
| `rfcs/0015-agentic-development.md` | 183094 | 360000 | 176906 |
| `rfcs/0016-change-delivery-lifecycle.md` | 192723 | 360000 | 167277 |
| `rfcs/0017-harness-engineering.md` | 136763 | 360000 | 223237 |
| `rfcs/0018-harness-claude-code.md` | 143870 | 360000 | 216130 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 147275 | 360000 | 212725 |
| `rfcs/0020-harness-antigravity.md` | 142180 | 360000 | 217820 |
| `rfcs/0021-developer-experience-and-releases.md` | 139784 | 360000 | 220216 |
| `rfcs/0022-api-policy-and-budgets.md` | 132068 | 360000 | 227932 |
| `rfcs/0023-harness-codex.md` | 137988 | 360000 | 222012 |
| `rfcs/0024-hook-required-context.md` | 121301 | 360000 | 238699 |
| `rfcs/0025-hook-area-context.md` | 118506 | 360000 | 241494 |
| `rfcs/0026-hook-dependency-check.md` | 116049 | 360000 | 243951 |
| `rfcs/0027-hook-credential-guard.md` | 116868 | 360000 | 243132 |
| `rfcs/0028-hook-corpus-guard.md` | 121481 | 360000 | 238519 |
| `rfcs/0029-hook-test-first.md` | 123453 | 360000 | 236547 |
| `rfcs/0030-hook-format-on-edit.md` | 113214 | 360000 | 246786 |
| `rfcs/0031-hook-lint-on-edit.md` | 113544 | 360000 | 246456 |
| `rfcs/0032-hook-decision-consistency.md` | 111949 | 360000 | 248051 |
| `rfcs/0033-hook-session-attestation.md` | 113827 | 360000 | 246173 |
| `rfcs/0034-hook-engineering-status.md` | 114724 | 360000 | 245276 |
| `rfcs/0035-hook-pr-preflight.md` | 115300 | 360000 | 244700 |
| `rfcs/0036-rfc-reader.md` | 126075 | 360000 | 233925 |
| `rfcs/0037-mcp-server.md` | 127513 | 360000 | 232487 |
| `rfcs/0038-tdd-and-verification.md` | 132916 | 360000 | 227084 |
| `rfcs/0040-governance-lifecycle.md` | 208722 | 360000 | 151278 |
| `rfcs/0041-github-issue-governance.md` | 165016 | 360000 | 194984 |
| `rfcs/0042-hook-issue-preflight.md` | 143989 | 360000 | 216011 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 265196 | 360000 | 94804 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (34136), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77390 | 360000 | 282610 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150128) | 150128 | 360000 | 209872 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73363), `rfcs/0001-architecture.md#Security` (10385) | 83748 | 360000 | 276252 |
| `exports` | `rfcs/0009-session-exports.md` (50029), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 78795 | 360000 | 281205 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57482) | 74714 | 360000 | 285286 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51813) | 51813 | 360000 | 308187 |
| `app-security` | `rfcs/0004-threat-model.md` (77905) | 77905 | 360000 | 282095 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (104650), `rfcs/0008-repository-build-release.md#Design` (116717), `rfcs/0008-repository-build-release.md#Security and privacy` (9184), `rfcs/0040-governance-lifecycle.md#Requirements` (52384), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 333522 | 360000 | 26478 |
| `harness` | `rfcs/0005-agent-harness.md` (169691), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 350039 | 360000 | 9961 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (67301), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19028), `docs/engineering/rfc-summary.md` (11967), `docs/engineering/active-decisions.md` (184840) | 293530 | 360000 | 66470 |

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
| `REVIEW.md` | 5566 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49006 chars | Budget: 180000 chars | Room: 130994 chars

## compliance-verifier

Context profile for independent read-only compliance verification against RFCs,
settled decisions, design principles, and failure-action rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/engineering/active-decisions.md`, `docs/decisions.md`,
  `rfcs/README.md`, `docs/engineering/rfc-summary.md`,
  `rfcs/0000-rfc-process.md`, `docs/methodology.md`.

Read-in-full total: 0 chars | Budget: 240000 chars | Room: 240000 chars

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
| `docs/engineering/research-summary.md` | 7998 |

Read-in-full total: 7998 chars | Budget: 225000 chars | Room: 217002 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 9753 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6182 |

Read-in-full total: 55062 chars | Budget: 360000 chars | Room: 304938 chars

## issue-writer

Context profile for drafting, validating and filing viewsesh GitHub issues under
RFC-0041 and RFC-0042.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0042-hook-issue-preflight.md`, `docs/decisions.md`,
  `docs/features.json`, `rfcs/README.md`, `docs/engineering/rfc-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `agents/skills/issue-writer/SKILL.md` | 5182 |
| `docs/engineering/rfcs/0041-github-issue-governance-reference.md` | 28710 |
| `rfcs/0041-github-issue-governance.md#Requirements` | 39806 |

Read-in-full total: 73698 chars | Budget: 360000 chars | Room: 286302 chars
