<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 324009 | 405000 | 80991 | none |
| `mission-commander` | 280620 | 450000 | 169380 | {brief}, {named} |
| `rfc-writer` | 574226 (max RFC) | 600000 | 25774 | {rfc}, {brief} |
| `code-agent` | 329176 (max area) | 360000 | 30824 | {area}, {brief} |
| `code-reviewer` | 46928 | 180000 | 133072 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7445 | 225000 | 217555 | {brief}, {named} |
| `hook-writer` | 59873 | 360000 | 300127 | {brief}, {named} |
| `rfc-reviewer` | 571431 (max RFC) | 600000 | 28569 | {rfc}, {brief} |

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
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 26730 |
| `rfcs/README.md` | 16643 |

Read-in-full total: 324009 chars | Budget: 405000 chars | Room: 80991 chars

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
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `rfcs/0000-rfc-process.md` | 26730 |
| `rfcs/README.md` | 16643 |

Read-in-full total: 280620 chars | Budget: 450000 chars | Room: 169380 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 26730 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16643 |
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 283415 | 600000 | 316585 |
| `rfcs/0001-architecture.md` | 401049 | 600000 | 198951 |
| `rfcs/0002-data-model-provenance-dedup.md` | 411941 | 600000 | 188059 |
| `rfcs/0003-ingest-adapters.md` | 329445 | 600000 | 270555 |
| `rfcs/0004-threat-model.md` | 353022 | 600000 | 246978 |
| `rfcs/0005-agent-harness.md` | 466798 | 600000 | 133202 |
| `rfcs/0006-exports-and-bates-numbering.md` | 300669 | 600000 | 299331 |
| `rfcs/0007-agent-attestation.md` | 342376 | 600000 | 257624 |
| `rfcs/0008-repository-build-release.md` | 574226 | 600000 | 25774 |
| `rfcs/0009-session-exports.md` | 348202 | 600000 | 251798 |
| `rfcs/0010-updates.md` | 356186 | 600000 | 243814 |
| `rfcs/0011-user-interface.md` | 358319 | 600000 | 241681 |
| `rfcs/0012-search.md` | 499057 | 600000 | 100943 |
| `rfcs/0013-application-files-and-logging.md` | 387468 | 600000 | 212532 |
| `rfcs/0014-harness-evaluation.md` | 438109 | 600000 | 161891 |
| `rfcs/0015-agentic-development.md` | 383043 | 600000 | 216957 |
| `rfcs/0016-change-delivery-lifecycle.md` | 382064 | 600000 | 217936 |
| `rfcs/0017-harness-engineering.md` | 326524 | 600000 | 273476 |
| `rfcs/0018-harness-claude-code.md` | 332581 | 600000 | 267419 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 336843 | 600000 | 263157 |
| `rfcs/0020-harness-antigravity.md` | 329960 | 600000 | 270040 |
| `rfcs/0021-developer-experience-and-releases.md` | 328783 | 600000 | 271217 |
| `rfcs/0022-api-policy-and-budgets.md` | 322967 | 600000 | 277033 |
| `rfcs/0023-harness-codex.md` | 326222 | 600000 | 273778 |
| `rfcs/0024-hook-required-context.md` | 308584 | 600000 | 291416 |
| `rfcs/0025-hook-area-context.md` | 305840 | 600000 | 294160 |
| `rfcs/0026-hook-dependency-check.md` | 303061 | 600000 | 296939 |
| `rfcs/0027-hook-credential-guard.md` | 304335 | 600000 | 295665 |
| `rfcs/0028-hook-corpus-guard.md` | 303635 | 600000 | 296365 |
| `rfcs/0029-hook-test-first.md` | 304147 | 600000 | 295853 |
| `rfcs/0030-hook-format-on-edit.md` | 299802 | 600000 | 300198 |
| `rfcs/0031-hook-lint-on-edit.md` | 300259 | 600000 | 299741 |
| `rfcs/0032-hook-decision-consistency.md` | 297731 | 600000 | 302269 |
| `rfcs/0033-hook-session-attestation.md` | 300609 | 600000 | 299391 |
| `rfcs/0034-hook-engineering-status.md` | 301222 | 600000 | 298778 |
| `rfcs/0035-hook-pr-preflight.md` | 302363 | 600000 | 297637 |
| `rfcs/0036-rfc-reader.md` | 295439 | 600000 | 304561 |
| `rfcs/0037-mcp-server.md` | 318577 | 600000 | 281423 |
| `rfcs/0038-tdd-and-verification.md` | 316289 | 600000 | 283711 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (46030), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 89284 | 360000 | 270716 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 38230 | 360000 | 321770 |
| `search` | `rfcs/0012-search.md` (215642) | 215642 | 360000 | 144358 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (104053), `rfcs/0001-architecture.md#Security` (10385) | 114438 | 360000 | 245562 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (183383), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31452), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 329176 | 360000 | 30824 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (26730), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16643), `docs/engineering/rfc-summary.md` (35932), `docs/decisions.md` (201315) | 290677 | 360000 | 69323 |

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
| `REVIEW.md` | 3879 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 46928 chars | Budget: 180000 chars | Room: 133072 chars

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
| `docs/engineering/research-summary.md` | 7445 |

Read-in-full total: 7445 chars | Budget: 225000 chars | Room: 217555 chars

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
| `rfcs/0017-harness-engineering.md` | 43109 |
| `agents/rules/harness.md` | 5468 |

Read-in-full total: 59873 chars | Budget: 360000 chars | Room: 300127 chars

## rfc-reviewer

Context profile for independent, read-only engineering and specification review
of viewsesh RFCs.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/TEMPLATE.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 26730 |
| `rfcs/README.md` | 16643 |
| `docs/decisions.md` | 201315 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 280620 | 600000 | 319380 |
| `rfcs/0001-architecture.md` | 398254 | 600000 | 201746 |
| `rfcs/0002-data-model-provenance-dedup.md` | 409146 | 600000 | 190854 |
| `rfcs/0003-ingest-adapters.md` | 326650 | 600000 | 273350 |
| `rfcs/0004-threat-model.md` | 350227 | 600000 | 249773 |
| `rfcs/0005-agent-harness.md` | 464003 | 600000 | 135997 |
| `rfcs/0006-exports-and-bates-numbering.md` | 297874 | 600000 | 302126 |
| `rfcs/0007-agent-attestation.md` | 339581 | 600000 | 260419 |
| `rfcs/0008-repository-build-release.md` | 571431 | 600000 | 28569 |
| `rfcs/0009-session-exports.md` | 345407 | 600000 | 254593 |
| `rfcs/0010-updates.md` | 353391 | 600000 | 246609 |
| `rfcs/0011-user-interface.md` | 355524 | 600000 | 244476 |
| `rfcs/0012-search.md` | 496262 | 600000 | 103738 |
| `rfcs/0013-application-files-and-logging.md` | 384673 | 600000 | 215327 |
| `rfcs/0014-harness-evaluation.md` | 435314 | 600000 | 164686 |
| `rfcs/0015-agentic-development.md` | 380248 | 600000 | 219752 |
| `rfcs/0016-change-delivery-lifecycle.md` | 379269 | 600000 | 220731 |
| `rfcs/0017-harness-engineering.md` | 323729 | 600000 | 276271 |
| `rfcs/0018-harness-claude-code.md` | 329786 | 600000 | 270214 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 334048 | 600000 | 265952 |
| `rfcs/0020-harness-antigravity.md` | 327165 | 600000 | 272835 |
| `rfcs/0021-developer-experience-and-releases.md` | 325988 | 600000 | 274012 |
| `rfcs/0022-api-policy-and-budgets.md` | 320172 | 600000 | 279828 |
| `rfcs/0023-harness-codex.md` | 323427 | 600000 | 276573 |
| `rfcs/0024-hook-required-context.md` | 305789 | 600000 | 294211 |
| `rfcs/0025-hook-area-context.md` | 303045 | 600000 | 296955 |
| `rfcs/0026-hook-dependency-check.md` | 300266 | 600000 | 299734 |
| `rfcs/0027-hook-credential-guard.md` | 301540 | 600000 | 298460 |
| `rfcs/0028-hook-corpus-guard.md` | 300840 | 600000 | 299160 |
| `rfcs/0029-hook-test-first.md` | 301352 | 600000 | 298648 |
| `rfcs/0030-hook-format-on-edit.md` | 297007 | 600000 | 302993 |
| `rfcs/0031-hook-lint-on-edit.md` | 297464 | 600000 | 302536 |
| `rfcs/0032-hook-decision-consistency.md` | 294936 | 600000 | 305064 |
| `rfcs/0033-hook-session-attestation.md` | 297814 | 600000 | 302186 |
| `rfcs/0034-hook-engineering-status.md` | 298427 | 600000 | 301573 |
| `rfcs/0035-hook-pr-preflight.md` | 299568 | 600000 | 300432 |
| `rfcs/0036-rfc-reader.md` | 292644 | 600000 | 307356 |
| `rfcs/0037-mcp-server.md` | 315782 | 600000 | 284218 |
| `rfcs/0038-tdd-and-verification.md` | 313494 | 600000 | 286506 |
