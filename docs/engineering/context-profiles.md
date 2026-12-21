<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 316704 | 405000 | 88296 | none |
| `mission-commander` | 273315 | 450000 | 176685 | {brief}, {named} |
| `rfc-writer` | 566921 (max RFC) | 600000 | 33079 | {rfc}, {brief} |
| `code-agent` | 324908 (max area) | 360000 | 35092 | {area}, {brief} |
| `code-reviewer` | 47054 | 180000 | 132946 | {diff} |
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
| `docs/engineering/rfc-summary.md` | 36162 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 16559 |

Read-in-full total: 316704 chars | Budget: 405000 chars | Room: 88296 chars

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
| `docs/engineering/rfc-summary.md` | 36162 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 16559 |

Read-in-full total: 273315 chars | Budget: 450000 chars | Room: 176685 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16559 |
| `docs/decisions.md` | 199768 |
| `docs/engineering/rfc-summary.md` | 36162 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 276110 | 600000 | 323890 |
| `rfcs/0001-architecture.md` | 393744 | 600000 | 206256 |
| `rfcs/0002-data-model-provenance-dedup.md` | 404636 | 600000 | 195364 |
| `rfcs/0003-ingest-adapters.md` | 322140 | 600000 | 277860 |
| `rfcs/0004-threat-model.md` | 345717 | 600000 | 254283 |
| `rfcs/0005-agent-harness.md` | 455271 | 600000 | 144729 |
| `rfcs/0006-exports-and-bates-numbering.md` | 293364 | 600000 | 306636 |
| `rfcs/0007-agent-attestation.md` | 335071 | 600000 | 264929 |
| `rfcs/0008-repository-build-release.md` | 566921 | 600000 | 33079 |
| `rfcs/0009-session-exports.md` | 340897 | 600000 | 259103 |
| `rfcs/0010-updates.md` | 348881 | 600000 | 251119 |
| `rfcs/0011-user-interface.md` | 351014 | 600000 | 248986 |
| `rfcs/0012-search.md` | 491752 | 600000 | 108248 |
| `rfcs/0013-application-files-and-logging.md` | 380163 | 600000 | 219837 |
| `rfcs/0014-harness-evaluation.md` | 430804 | 600000 | 169196 |
| `rfcs/0015-agentic-development.md` | 374735 | 600000 | 225265 |
| `rfcs/0016-change-delivery-lifecycle.md` | 374759 | 600000 | 225241 |
| `rfcs/0017-harness-engineering.md` | 319219 | 600000 | 280781 |
| `rfcs/0018-harness-claude-code.md` | 325276 | 600000 | 274724 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 329538 | 600000 | 270462 |
| `rfcs/0020-harness-antigravity.md` | 322655 | 600000 | 277345 |
| `rfcs/0021-developer-experience-and-releases.md` | 321478 | 600000 | 278522 |
| `rfcs/0022-api-policy-and-budgets.md` | 315662 | 600000 | 284338 |
| `rfcs/0023-harness-codex.md` | 318917 | 600000 | 281083 |
| `rfcs/0024-hook-required-context.md` | 301279 | 600000 | 298721 |
| `rfcs/0025-hook-area-context.md` | 298535 | 600000 | 301465 |
| `rfcs/0026-hook-dependency-check.md` | 295756 | 600000 | 304244 |
| `rfcs/0027-hook-credential-guard.md` | 297030 | 600000 | 302970 |
| `rfcs/0028-hook-corpus-guard.md` | 296330 | 600000 | 303670 |
| `rfcs/0029-hook-test-first.md` | 296842 | 600000 | 303158 |
| `rfcs/0030-hook-format-on-edit.md` | 292497 | 600000 | 307503 |
| `rfcs/0031-hook-lint-on-edit.md` | 292954 | 600000 | 307046 |
| `rfcs/0032-hook-decision-consistency.md` | 290426 | 600000 | 309574 |
| `rfcs/0033-hook-session-attestation.md` | 293304 | 600000 | 306696 |
| `rfcs/0034-hook-engineering-status.md` | 293917 | 600000 | 306083 |
| `rfcs/0035-hook-pr-preflight.md` | 295058 | 600000 | 304942 |
| `rfcs/0036-rfc-reader.md` | 288134 | 600000 | 311866 |
| `rfcs/0037-mcp-server.md` | 311272 | 600000 | 288728 |
| `rfcs/0038-tdd-and-verification.md` | 309288 | 600000 | 290712 |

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
| `harness` | `rfcs/0005-agent-harness.md` (179161), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 324908 | 360000 | 35092 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20826), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16559), `docs/engineering/rfc-summary.md` (36162), `docs/decisions.md` (199768) | 283372 | 360000 | 76628 |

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
| `REVIEW.md` | 4005 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47054 chars | Budget: 180000 chars | Room: 132946 chars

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
