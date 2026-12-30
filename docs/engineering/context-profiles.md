<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 266858 | 405000 | 138142 | none |
| `mission-commander` | 223469 | 450000 | 226531 | {brief}, {named} |
| `rfc-writer` | 484318 (max RFC) | 600000 | 115682 | {rfc}, {brief} |
| `rfc-reviewer` | 317386 (max RFC) | 360000 | 42614 | {rfc} |
| `code-agent` | 352588 (max area) | 360000 | 7412 | {area}, {brief} |
| `code-reviewer` | 48962 | 180000 | 131038 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 57624 | 360000 | 302376 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 149350 |
| `docs/engineering/rfc-summary.md` | 11616 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/README.md` | 18742 |

Read-in-full total: 266858 chars | Budget: 405000 chars | Room: 138142 chars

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
| `docs/engineering/active-decisions.md` | 149350 |
| `docs/engineering/rfc-summary.md` | 11616 |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/README.md` | 18742 |

Read-in-full total: 223469 chars | Budget: 450000 chars | Room: 226531 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18742 |
| `docs/engineering/active-decisions.md` | 149350 |
| `docs/engineering/rfc-summary.md` | 11616 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 227862 | 600000 | 372138 |
| `rfcs/0001-architecture.md` | 303815 | 600000 | 296185 |
| `rfcs/0002-data-model-provenance-dedup.md` | 318422 | 600000 | 281578 |
| `rfcs/0003-ingest-adapters.md` | 261998 | 600000 | 338002 |
| `rfcs/0004-threat-model.md` | 285592 | 600000 | 314408 |
| `rfcs/0005-agent-harness.md` | 400756 | 600000 | 199244 |
| `rfcs/0006-exports-and-bates-numbering.md` | 244452 | 600000 | 355548 |
| `rfcs/0007-agent-attestation.md` | 319332 | 600000 | 280668 |
| `rfcs/0008-repository-build-release.md` | 484318 | 600000 | 115682 |
| `rfcs/0009-session-exports.md` | 277891 | 600000 | 322109 |
| `rfcs/0010-updates.md` | 279675 | 600000 | 320325 |
| `rfcs/0011-user-interface.md` | 285398 | 600000 | 314602 |
| `rfcs/0012-search.md` | 377990 | 600000 | 222010 |
| `rfcs/0013-application-files-and-logging.md` | 301225 | 600000 | 298775 |
| `rfcs/0014-harness-evaluation.md` | 358860 | 600000 | 241140 |
| `rfcs/0015-agentic-development.md` | 312308 | 600000 | 287692 |
| `rfcs/0016-change-delivery-lifecycle.md` | 323094 | 600000 | 276906 |
| `rfcs/0017-harness-engineering.md` | 266989 | 600000 | 333011 |
| `rfcs/0018-harness-claude-code.md` | 274096 | 600000 | 325904 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 277501 | 600000 | 322499 |
| `rfcs/0020-harness-antigravity.md` | 272406 | 600000 | 327594 |
| `rfcs/0021-developer-experience-and-releases.md` | 270179 | 600000 | 329821 |
| `rfcs/0022-api-policy-and-budgets.md` | 262294 | 600000 | 337706 |
| `rfcs/0023-harness-codex.md` | 268214 | 600000 | 331786 |
| `rfcs/0024-hook-required-context.md` | 251527 | 600000 | 348473 |
| `rfcs/0025-hook-area-context.md` | 248732 | 600000 | 351268 |
| `rfcs/0026-hook-dependency-check.md` | 246275 | 600000 | 353725 |
| `rfcs/0027-hook-credential-guard.md` | 247094 | 600000 | 352906 |
| `rfcs/0028-hook-corpus-guard.md` | 251707 | 600000 | 348293 |
| `rfcs/0029-hook-test-first.md` | 253679 | 600000 | 346321 |
| `rfcs/0030-hook-format-on-edit.md` | 243440 | 600000 | 356560 |
| `rfcs/0031-hook-lint-on-edit.md` | 243770 | 600000 | 356230 |
| `rfcs/0032-hook-decision-consistency.md` | 242175 | 600000 | 357825 |
| `rfcs/0033-hook-session-attestation.md` | 244053 | 600000 | 355947 |
| `rfcs/0034-hook-engineering-status.md` | 244950 | 600000 | 355050 |
| `rfcs/0035-hook-pr-preflight.md` | 245526 | 600000 | 354474 |
| `rfcs/0036-rfc-reader.md` | 256301 | 600000 | 343699 |
| `rfcs/0037-mcp-server.md` | 257739 | 600000 | 342261 |
| `rfcs/0038-tdd-and-verification.md` | 263142 | 600000 | 336858 |
| `rfcs/0040-governance-lifecycle.md` | 325676 | 600000 | 274324 |
| `rfcs/0041-github-issue-governance.md` | 295242 | 600000 | 304758 |
| `rfcs/0042-hook-issue-preflight.md` | 274215 | 600000 | 325785 |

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
| `rfcs/0000-rfc-process.md` | 43761 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 60930 | 360000 | 299070 |
| `rfcs/0001-architecture.md` | 136883 | 360000 | 223117 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151490 | 360000 | 208510 |
| `rfcs/0003-ingest-adapters.md` | 95066 | 360000 | 264934 |
| `rfcs/0004-threat-model.md` | 118660 | 360000 | 241340 |
| `rfcs/0005-agent-harness.md` | 233824 | 360000 | 126176 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77520 | 360000 | 282480 |
| `rfcs/0007-agent-attestation.md` | 152400 | 360000 | 207600 |
| `rfcs/0008-repository-build-release.md` | 317386 | 360000 | 42614 |
| `rfcs/0009-session-exports.md` | 110959 | 360000 | 249041 |
| `rfcs/0010-updates.md` | 112743 | 360000 | 247257 |
| `rfcs/0011-user-interface.md` | 118466 | 360000 | 241534 |
| `rfcs/0012-search.md` | 211058 | 360000 | 148942 |
| `rfcs/0013-application-files-and-logging.md` | 134293 | 360000 | 225707 |
| `rfcs/0014-harness-evaluation.md` | 191928 | 360000 | 168072 |
| `rfcs/0015-agentic-development.md` | 145376 | 360000 | 214624 |
| `rfcs/0016-change-delivery-lifecycle.md` | 156162 | 360000 | 203838 |
| `rfcs/0017-harness-engineering.md` | 100057 | 360000 | 259943 |
| `rfcs/0018-harness-claude-code.md` | 107164 | 360000 | 252836 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110569 | 360000 | 249431 |
| `rfcs/0020-harness-antigravity.md` | 105474 | 360000 | 254526 |
| `rfcs/0021-developer-experience-and-releases.md` | 103247 | 360000 | 256753 |
| `rfcs/0022-api-policy-and-budgets.md` | 95362 | 360000 | 264638 |
| `rfcs/0023-harness-codex.md` | 101282 | 360000 | 258718 |
| `rfcs/0024-hook-required-context.md` | 84595 | 360000 | 275405 |
| `rfcs/0025-hook-area-context.md` | 81800 | 360000 | 278200 |
| `rfcs/0026-hook-dependency-check.md` | 79343 | 360000 | 280657 |
| `rfcs/0027-hook-credential-guard.md` | 80162 | 360000 | 279838 |
| `rfcs/0028-hook-corpus-guard.md` | 84775 | 360000 | 275225 |
| `rfcs/0029-hook-test-first.md` | 86747 | 360000 | 273253 |
| `rfcs/0030-hook-format-on-edit.md` | 76508 | 360000 | 283492 |
| `rfcs/0031-hook-lint-on-edit.md` | 76838 | 360000 | 283162 |
| `rfcs/0032-hook-decision-consistency.md` | 75243 | 360000 | 284757 |
| `rfcs/0033-hook-session-attestation.md` | 77121 | 360000 | 282879 |
| `rfcs/0034-hook-engineering-status.md` | 78018 | 360000 | 281982 |
| `rfcs/0035-hook-pr-preflight.md` | 78594 | 360000 | 281406 |
| `rfcs/0036-rfc-reader.md` | 89369 | 360000 | 270631 |
| `rfcs/0037-mcp-server.md` | 90807 | 360000 | 269193 |
| `rfcs/0038-tdd-and-verification.md` | 96210 | 360000 | 263790 |
| `rfcs/0040-governance-lifecycle.md` | 158744 | 360000 | 201256 |
| `rfcs/0041-github-issue-governance.md` | 128310 | 360000 | 231690 |
| `rfcs/0042-hook-issue-preflight.md` | 107283 | 360000 | 252717 |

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
| `app-security` | `rfcs/0004-threat-model.md` (57730) | 57730 | 360000 | 302270 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (141823), `rfcs/0008-repository-build-release.md#Security and privacy` (8036), `rfcs/0040-governance-lifecycle.md#Requirements` (43663), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 325021 | 360000 | 34979 |
| `harness` | `rfcs/0005-agent-harness.md` (172894), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 352588 | 360000 | 7412 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43761), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18742), `docs/engineering/rfc-summary.md` (11616), `docs/engineering/active-decisions.md` (149350) | 233863 | 360000 | 126137 |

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
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48962 chars | Budget: 180000 chars | Room: 131038 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 12315 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6182 |

Read-in-full total: 57624 chars | Budget: 360000 chars | Room: 302376 chars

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
