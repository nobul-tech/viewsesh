<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 264508 | 405000 | 140492 | none |
| `mission-commander` | 221119 | 450000 | 228881 | {brief}, {named} |
| `rfc-writer` | 475621 (max RFC) | 600000 | 124379 | {rfc}, {brief} |
| `rfc-reviewer` | 311290 (max RFC) | 360000 | 48710 | {rfc} |
| `code-agent` | 348163 (max area) | 360000 | 11837 | {area}, {brief} |
| `code-reviewer` | 48944 | 180000 | 131056 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 56127 | 360000 | 303873 | {brief}, {named} |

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
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11583 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43708 |
| `rfcs/README.md` | 18551 |

Read-in-full total: 264508 chars | Budget: 405000 chars | Room: 140492 chars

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
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11583 |
| `rfcs/0000-rfc-process.md` | 43708 |
| `rfcs/README.md` | 18551 |

Read-in-full total: 221119 chars | Budget: 450000 chars | Room: 228881 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43708 |
| `rfcs/TEMPLATE.md` | 4089 |
| `rfcs/README.md` | 18551 |
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11583 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 225208 | 600000 | 374792 |
| `rfcs/0001-architecture.md` | 301161 | 600000 | 298839 |
| `rfcs/0002-data-model-provenance-dedup.md` | 315768 | 600000 | 284232 |
| `rfcs/0003-ingest-adapters.md` | 259344 | 600000 | 340656 |
| `rfcs/0004-threat-model.md` | 272300 | 600000 | 327700 |
| `rfcs/0005-agent-harness.md` | 393677 | 600000 | 206323 |
| `rfcs/0006-exports-and-bates-numbering.md` | 241798 | 600000 | 358202 |
| `rfcs/0007-agent-attestation.md` | 316640 | 600000 | 283360 |
| `rfcs/0008-repository-build-release.md` | 475621 | 600000 | 124379 |
| `rfcs/0009-session-exports.md` | 275237 | 600000 | 324763 |
| `rfcs/0010-updates.md` | 277021 | 600000 | 322979 |
| `rfcs/0011-user-interface.md` | 282744 | 600000 | 317256 |
| `rfcs/0012-search.md` | 375336 | 600000 | 224664 |
| `rfcs/0013-application-files-and-logging.md` | 298571 | 600000 | 301429 |
| `rfcs/0014-harness-evaluation.md` | 352262 | 600000 | 247738 |
| `rfcs/0015-agentic-development.md` | 308591 | 600000 | 291409 |
| `rfcs/0016-change-delivery-lifecycle.md` | 319251 | 600000 | 280749 |
| `rfcs/0017-harness-engineering.md` | 264335 | 600000 | 335665 |
| `rfcs/0018-harness-claude-code.md` | 271442 | 600000 | 328558 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 274847 | 600000 | 325153 |
| `rfcs/0020-harness-antigravity.md` | 269673 | 600000 | 330327 |
| `rfcs/0021-developer-experience-and-releases.md` | 267525 | 600000 | 332475 |
| `rfcs/0022-api-policy-and-budgets.md` | 259640 | 600000 | 340360 |
| `rfcs/0023-harness-codex.md` | 265560 | 600000 | 334440 |
| `rfcs/0024-hook-required-context.md` | 248873 | 600000 | 351127 |
| `rfcs/0025-hook-area-context.md` | 246078 | 600000 | 353922 |
| `rfcs/0026-hook-dependency-check.md` | 243621 | 600000 | 356379 |
| `rfcs/0027-hook-credential-guard.md` | 244440 | 600000 | 355560 |
| `rfcs/0028-hook-corpus-guard.md` | 248965 | 600000 | 351035 |
| `rfcs/0029-hook-test-first.md` | 250939 | 600000 | 349061 |
| `rfcs/0030-hook-format-on-edit.md` | 240786 | 600000 | 359214 |
| `rfcs/0031-hook-lint-on-edit.md` | 241116 | 600000 | 358884 |
| `rfcs/0032-hook-decision-consistency.md` | 239521 | 600000 | 360479 |
| `rfcs/0033-hook-session-attestation.md` | 241399 | 600000 | 358601 |
| `rfcs/0034-hook-engineering-status.md` | 242296 | 600000 | 357704 |
| `rfcs/0035-hook-pr-preflight.md` | 242872 | 600000 | 357128 |
| `rfcs/0036-rfc-reader.md` | 243588 | 600000 | 356412 |
| `rfcs/0037-mcp-server.md` | 255085 | 600000 | 344915 |
| `rfcs/0038-tdd-and-verification.md` | 260488 | 600000 | 339512 |
| `rfcs/0040-governance-lifecycle.md` | 321910 | 600000 | 278090 |
| `rfcs/0041-github-issue-governance.md` | 292588 | 600000 | 307412 |
| `rfcs/0042-hook-issue-preflight.md` | 271561 | 600000 | 328439 |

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
| `rfcs/0000-rfc-process.md` | 43708 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 60877 | 360000 | 299123 |
| `rfcs/0001-architecture.md` | 136830 | 360000 | 223170 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151437 | 360000 | 208563 |
| `rfcs/0003-ingest-adapters.md` | 95013 | 360000 | 264987 |
| `rfcs/0004-threat-model.md` | 107969 | 360000 | 252031 |
| `rfcs/0005-agent-harness.md` | 229346 | 360000 | 130654 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77467 | 360000 | 282533 |
| `rfcs/0007-agent-attestation.md` | 152309 | 360000 | 207691 |
| `rfcs/0008-repository-build-release.md` | 311290 | 360000 | 48710 |
| `rfcs/0009-session-exports.md` | 110906 | 360000 | 249094 |
| `rfcs/0010-updates.md` | 112690 | 360000 | 247310 |
| `rfcs/0011-user-interface.md` | 118413 | 360000 | 241587 |
| `rfcs/0012-search.md` | 211005 | 360000 | 148995 |
| `rfcs/0013-application-files-and-logging.md` | 134240 | 360000 | 225760 |
| `rfcs/0014-harness-evaluation.md` | 187931 | 360000 | 172069 |
| `rfcs/0015-agentic-development.md` | 144260 | 360000 | 215740 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154920 | 360000 | 205080 |
| `rfcs/0017-harness-engineering.md` | 100004 | 360000 | 259996 |
| `rfcs/0018-harness-claude-code.md` | 107111 | 360000 | 252889 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110516 | 360000 | 249484 |
| `rfcs/0020-harness-antigravity.md` | 105342 | 360000 | 254658 |
| `rfcs/0021-developer-experience-and-releases.md` | 103194 | 360000 | 256806 |
| `rfcs/0022-api-policy-and-budgets.md` | 95309 | 360000 | 264691 |
| `rfcs/0023-harness-codex.md` | 101229 | 360000 | 258771 |
| `rfcs/0024-hook-required-context.md` | 84542 | 360000 | 275458 |
| `rfcs/0025-hook-area-context.md` | 81747 | 360000 | 278253 |
| `rfcs/0026-hook-dependency-check.md` | 79290 | 360000 | 280710 |
| `rfcs/0027-hook-credential-guard.md` | 80109 | 360000 | 279891 |
| `rfcs/0028-hook-corpus-guard.md` | 84634 | 360000 | 275366 |
| `rfcs/0029-hook-test-first.md` | 86608 | 360000 | 273392 |
| `rfcs/0030-hook-format-on-edit.md` | 76455 | 360000 | 283545 |
| `rfcs/0031-hook-lint-on-edit.md` | 76785 | 360000 | 283215 |
| `rfcs/0032-hook-decision-consistency.md` | 75190 | 360000 | 284810 |
| `rfcs/0033-hook-session-attestation.md` | 77068 | 360000 | 282932 |
| `rfcs/0034-hook-engineering-status.md` | 77965 | 360000 | 282035 |
| `rfcs/0035-hook-pr-preflight.md` | 78541 | 360000 | 281459 |
| `rfcs/0036-rfc-reader.md` | 79257 | 360000 | 280743 |
| `rfcs/0037-mcp-server.md` | 90754 | 360000 | 269246 |
| `rfcs/0038-tdd-and-verification.md` | 96157 | 360000 | 263843 |
| `rfcs/0040-governance-lifecycle.md` | 157579 | 360000 | 202421 |
| `rfcs/0041-github-issue-governance.md` | 128257 | 360000 | 231743 |
| `rfcs/0042-hook-issue-preflight.md` | 107230 | 360000 | 252770 |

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
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57536) | 74768 | 360000 | 285232 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51813) | 51813 | 360000 | 308187 |
| `app-security` | `rfcs/0004-threat-model.md` (47092) | 47092 | 360000 | 312908 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (137269), `rfcs/0008-repository-build-release.md#Security and privacy` (7687), `rfcs/0040-governance-lifecycle.md#Requirements` (43663), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320118 | 360000 | 39882 |
| `harness` | `rfcs/0005-agent-harness.md` (168469), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 348163 | 360000 | 11837 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43708), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4089), `rfcs/README.md` (18551), `docs/engineering/rfc-summary.md` (11583), `docs/engineering/active-decisions.md` (147277) | 231209 | 360000 | 128791 |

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
| `REVIEW.md` | 5548 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48944 chars | Budget: 180000 chars | Room: 131056 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11319 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 5681 |

Read-in-full total: 56127 chars | Budget: 360000 chars | Room: 303873 chars
