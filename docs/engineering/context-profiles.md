<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 323911 | 405000 | 81089 | none |
| `mission-commander` | 280522 | 450000 | 169478 | {brief}, {named} |
| `rfc-writer` | 575242 (max RFC) | 600000 | 24758 | {rfc}, {brief} |
| `code-agent` | 324933 (max area) | 360000 | 35067 | {area}, {brief} |
| `code-reviewer` | 47736 | 180000 | 132264 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7323 | 225000 | 217677 | {brief}, {named} |
| `hook-writer` | 59740 | 360000 | 300260 | {brief}, {named} |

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
| `docs/decisions.md` | 199768 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 27833 |
| `rfcs/README.md` | 17329 |

Read-in-full total: 323911 chars | Budget: 405000 chars | Room: 81089 chars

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
| `docs/decisions.md` | 199768 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `rfcs/0000-rfc-process.md` | 27833 |
| `rfcs/README.md` | 17329 |

Read-in-full total: 280522 chars | Budget: 450000 chars | Room: 169478 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 27833 |
| `rfcs/TEMPLATE.md` | 3909 |
| `rfcs/README.md` | 17329 |
| `docs/decisions.md` | 199768 |
| `docs/engineering/rfc-summary.md` | 35592 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 284431 | 600000 | 315569 |
| `rfcs/0001-architecture.md` | 402065 | 600000 | 197935 |
| `rfcs/0002-data-model-provenance-dedup.md` | 412957 | 600000 | 187043 |
| `rfcs/0003-ingest-adapters.md` | 330461 | 600000 | 269539 |
| `rfcs/0004-threat-model.md` | 354038 | 600000 | 245962 |
| `rfcs/0005-agent-harness.md` | 463617 | 600000 | 136383 |
| `rfcs/0006-exports-and-bates-numbering.md` | 301685 | 600000 | 298315 |
| `rfcs/0007-agent-attestation.md` | 343392 | 600000 | 256608 |
| `rfcs/0008-repository-build-release.md` | 575242 | 600000 | 24758 |
| `rfcs/0009-session-exports.md` | 349218 | 600000 | 250782 |
| `rfcs/0010-updates.md` | 357202 | 600000 | 242798 |
| `rfcs/0011-user-interface.md` | 359335 | 600000 | 240665 |
| `rfcs/0012-search.md` | 500073 | 600000 | 99927 |
| `rfcs/0013-application-files-and-logging.md` | 388484 | 600000 | 211516 |
| `rfcs/0014-harness-evaluation.md` | 439125 | 600000 | 160875 |
| `rfcs/0015-agentic-development.md` | 383056 | 600000 | 216944 |
| `rfcs/0016-change-delivery-lifecycle.md` | 383080 | 600000 | 216920 |
| `rfcs/0017-harness-engineering.md` | 327540 | 600000 | 272460 |
| `rfcs/0018-harness-claude-code.md` | 333597 | 600000 | 266403 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 337859 | 600000 | 262141 |
| `rfcs/0020-harness-antigravity.md` | 330976 | 600000 | 269024 |
| `rfcs/0021-developer-experience-and-releases.md` | 330756 | 600000 | 269244 |
| `rfcs/0022-api-policy-and-budgets.md` | 323983 | 600000 | 276017 |
| `rfcs/0023-harness-codex.md` | 327238 | 600000 | 272762 |
| `rfcs/0024-hook-required-context.md` | 309600 | 600000 | 290400 |
| `rfcs/0025-hook-area-context.md` | 306856 | 600000 | 293144 |
| `rfcs/0026-hook-dependency-check.md` | 304077 | 600000 | 295923 |
| `rfcs/0027-hook-credential-guard.md` | 305351 | 600000 | 294649 |
| `rfcs/0028-hook-corpus-guard.md` | 307509 | 600000 | 292491 |
| `rfcs/0029-hook-test-first.md` | 309457 | 600000 | 290543 |
| `rfcs/0030-hook-format-on-edit.md` | 300818 | 600000 | 299182 |
| `rfcs/0031-hook-lint-on-edit.md` | 301275 | 600000 | 298725 |
| `rfcs/0032-hook-decision-consistency.md` | 298747 | 600000 | 301253 |
| `rfcs/0033-hook-session-attestation.md` | 301625 | 600000 | 298375 |
| `rfcs/0034-hook-engineering-status.md` | 302238 | 600000 | 297762 |
| `rfcs/0035-hook-pr-preflight.md` | 303379 | 600000 | 296621 |
| `rfcs/0036-rfc-reader.md` | 296455 | 600000 | 303545 |
| `rfcs/0037-mcp-server.md` | 319593 | 600000 | 280407 |
| `rfcs/0038-tdd-and-verification.md` | 317305 | 600000 | 282695 |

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
| `harness` | `rfcs/0005-agent-harness.md` (179186), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 324933 | 360000 | 35067 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (27833), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3909), `rfcs/README.md` (17329), `docs/engineering/rfc-summary.md` (35592), `docs/decisions.md` (199768) | 292266 | 360000 | 67734 |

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
| `REVIEW.md` | 4687 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47736 chars | Budget: 180000 chars | Room: 132264 chars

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
| `docs/engineering/research-summary.md` | 7323 |

Read-in-full total: 7323 chars | Budget: 225000 chars | Room: 217677 chars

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
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 59740 chars | Budget: 360000 chars | Room: 300260 chars
