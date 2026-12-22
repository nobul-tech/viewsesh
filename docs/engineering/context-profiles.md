<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 323679 | 405000 | 81321 | none |
| `mission-commander` | 280290 | 450000 | 169710 | {brief}, {named} |
| `rfc-writer` | 529703 (max RFC) | 600000 | 70297 | {rfc}, {brief} |
| `code-agent` | 300216 (max area) | 360000 | 59784 | {area}, {brief} |
| `code-reviewer` | 47736 | 180000 | 132264 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7323 | 225000 | 217677 | {brief}, {named} |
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
| `docs/decisions.md` | 199768 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 28368 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 323679 chars | Budget: 405000 chars | Room: 81321 chars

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
| `docs/engineering/rfc-summary.md` | 34979 |
| `rfcs/0000-rfc-process.md` | 28368 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 280290 chars | Budget: 450000 chars | Room: 169710 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 28368 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 17175 |
| `docs/decisions.md` | 199768 |
| `docs/engineering/rfc-summary.md` | 34979 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 284111 | 600000 | 315889 |
| `rfcs/0001-architecture.md` | 359694 | 600000 | 240306 |
| `rfcs/0002-data-model-provenance-dedup.md` | 374905 | 600000 | 225095 |
| `rfcs/0003-ingest-adapters.md` | 318580 | 600000 | 281420 |
| `rfcs/0004-threat-model.md` | 329009 | 600000 | 270991 |
| `rfcs/0005-agent-harness.md` | 442827 | 600000 | 157173 |
| `rfcs/0006-exports-and-bates-numbering.md` | 300450 | 600000 | 299550 |
| `rfcs/0007-agent-attestation.md` | 330121 | 600000 | 269879 |
| `rfcs/0008-repository-build-release.md` | 529703 | 600000 | 70297 |
| `rfcs/0009-session-exports.md` | 334092 | 600000 | 265908 |
| `rfcs/0010-updates.md` | 335537 | 600000 | 264463 |
| `rfcs/0011-user-interface.md` | 341383 | 600000 | 258617 |
| `rfcs/0012-search.md` | 434175 | 600000 | 165825 |
| `rfcs/0013-application-files-and-logging.md` | 357608 | 600000 | 242392 |
| `rfcs/0014-harness-evaluation.md` | 411626 | 600000 | 188374 |
| `rfcs/0015-agentic-development.md` | 357045 | 600000 | 242955 |
| `rfcs/0016-change-delivery-lifecycle.md` | 359822 | 600000 | 240178 |
| `rfcs/0017-harness-engineering.md` | 322973 | 600000 | 277027 |
| `rfcs/0018-harness-claude-code.md` | 331034 | 600000 | 268966 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 333675 | 600000 | 266325 |
| `rfcs/0020-harness-antigravity.md` | 328676 | 600000 | 271324 |
| `rfcs/0021-developer-experience-and-releases.md` | 326162 | 600000 | 273838 |
| `rfcs/0022-api-policy-and-budgets.md` | 318291 | 600000 | 281709 |
| `rfcs/0023-harness-codex.md` | 324216 | 600000 | 275784 |
| `rfcs/0024-hook-required-context.md` | 307544 | 600000 | 292456 |
| `rfcs/0025-hook-area-context.md` | 304750 | 600000 | 295250 |
| `rfcs/0026-hook-dependency-check.md` | 302285 | 600000 | 297715 |
| `rfcs/0027-hook-credential-guard.md` | 303110 | 600000 | 296890 |
| `rfcs/0028-hook-corpus-guard.md` | 307189 | 600000 | 292811 |
| `rfcs/0029-hook-test-first.md` | 309137 | 600000 | 290863 |
| `rfcs/0030-hook-format-on-edit.md` | 299260 | 600000 | 300740 |
| `rfcs/0031-hook-lint-on-edit.md` | 299569 | 600000 | 300431 |
| `rfcs/0032-hook-decision-consistency.md` | 297828 | 600000 | 302172 |
| `rfcs/0033-hook-session-attestation.md` | 300054 | 600000 | 299946 |
| `rfcs/0034-hook-engineering-status.md` | 300700 | 600000 | 299300 |
| `rfcs/0035-hook-pr-preflight.md` | 301532 | 600000 | 298468 |
| `rfcs/0036-rfc-reader.md` | 296135 | 600000 | 303865 |
| `rfcs/0037-mcp-server.md` | 313727 | 600000 | 286273 |
| `rfcs/0038-tdd-and-verification.md` | 316985 | 600000 | 283015 |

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
| `harness` | `rfcs/0005-agent-harness.md` (158716), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 300216 | 360000 | 59784 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (28368), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17175), `docs/engineering/rfc-summary.md` (34979), `docs/decisions.md` (199768) | 291946 | 360000 | 68054 |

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
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 55493 chars | Budget: 360000 chars | Room: 304507 chars
