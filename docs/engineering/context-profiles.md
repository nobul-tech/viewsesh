<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 326031 | 405000 | 78969 | none |
| `mission-commander` | 282642 | 450000 | 167358 | {brief}, {named} |
| `rfc-writer` | 576248 (max RFC) | 600000 | 23752 | {rfc}, {brief} |
| `code-agent` | 324908 (max area) | 360000 | 35092 | {area}, {brief} |
| `code-reviewer` | 47054 | 180000 | 132946 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 47207 | 225000 | 177793 | {brief}, {named} |
| `hook-writer` | 59740 | 360000 | 300260 | {brief}, {named} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 205791 |
| `docs/engineering/rfc-summary.md` | 39729 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 16296 |

Read-in-full total: 326031 chars | Budget: 405000 chars | Room: 78969 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 205791 |
| `docs/engineering/rfc-summary.md` | 39729 |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/README.md` | 16296 |

Read-in-full total: 282642 chars | Budget: 450000 chars | Room: 167358 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 20826 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16296 |
| `docs/decisions.md` | 205791 |
| `docs/engineering/rfc-summary.md` | 39729 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 285437 | 600000 | 314563 |
| `rfcs/0001-architecture.md` | 403059 | 600000 | 196941 |
| `rfcs/0002-data-model-provenance-dedup.md` | 413951 | 600000 | 186049 |
| `rfcs/0003-ingest-adapters.md` | 331467 | 600000 | 268533 |
| `rfcs/0004-threat-model.md` | 355044 | 600000 | 244956 |
| `rfcs/0005-agent-harness.md` | 464598 | 600000 | 135402 |
| `rfcs/0006-exports-and-bates-numbering.md` | 302691 | 600000 | 297309 |
| `rfcs/0007-agent-attestation.md` | 344398 | 600000 | 255602 |
| `rfcs/0008-repository-build-release.md` | 576248 | 600000 | 23752 |
| `rfcs/0009-session-exports.md` | 350224 | 600000 | 249776 |
| `rfcs/0010-updates.md` | 358208 | 600000 | 241792 |
| `rfcs/0011-user-interface.md` | 360341 | 600000 | 239659 |
| `rfcs/0012-search.md` | 501079 | 600000 | 98921 |
| `rfcs/0013-application-files-and-logging.md` | 389200 | 600000 | 210800 |
| `rfcs/0014-harness-evaluation.md` | 440131 | 600000 | 159869 |
| `rfcs/0015-agentic-development.md` | 384062 | 600000 | 215938 |
| `rfcs/0016-change-delivery-lifecycle.md` | 384086 | 600000 | 215914 |
| `rfcs/0017-harness-engineering.md` | 328546 | 600000 | 271454 |
| `rfcs/0018-harness-claude-code.md` | 334603 | 600000 | 265397 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 338865 | 600000 | 261135 |
| `rfcs/0020-harness-antigravity.md` | 331982 | 600000 | 268018 |
| `rfcs/0021-developer-experience-and-releases.md` | 330805 | 600000 | 269195 |
| `rfcs/0022-api-policy-and-budgets.md` | 324989 | 600000 | 275011 |
| `rfcs/0023-harness-codex.md` | 328244 | 600000 | 271756 |
| `rfcs/0024-hook-required-context.md` | 310606 | 600000 | 289394 |
| `rfcs/0025-hook-area-context.md` | 307862 | 600000 | 292138 |
| `rfcs/0026-hook-dependency-check.md` | 305083 | 600000 | 294917 |
| `rfcs/0027-hook-credential-guard.md` | 306357 | 600000 | 293643 |
| `rfcs/0028-hook-corpus-guard.md` | 305657 | 600000 | 294343 |
| `rfcs/0029-hook-test-first.md` | 306169 | 600000 | 293831 |
| `rfcs/0030-hook-format-on-edit.md` | 301824 | 600000 | 298176 |
| `rfcs/0031-hook-lint-on-edit.md` | 302281 | 600000 | 297719 |
| `rfcs/0032-hook-decision-consistency.md` | 299753 | 600000 | 300247 |
| `rfcs/0033-hook-session-attestation.md` | 302631 | 600000 | 297369 |
| `rfcs/0034-hook-engineering-status.md` | 303244 | 600000 | 296756 |
| `rfcs/0035-hook-pr-preflight.md` | 304385 | 600000 | 295615 |
| `rfcs/0036-rfc-reader.md` | 289060 | 600000 | 310940 |
| `rfcs/0037-mcp-server.md` | 320599 | 600000 | 279401 |

## code-agent

Context profile for an agent implementing or changing code within one product
area.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/features.json`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`.

| Area | Counted files | Total | Budget | Room |
| --- | --- | ---: | ---: | ---: |
| `ingest` | `rfcs/0003-ingest-adapters.md` (46030), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 89284 | 360000 | 270716 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 38230 | 360000 | 321770 |
| `search` | `rfcs/0012-search.md` (215642) | 215642 | 360000 | 144358 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (103763), `rfcs/0001-architecture.md#Security` (10385) | 114148 | 360000 | 245852 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (179161), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 324908 | 360000 | 35092 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (20826), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16296), `docs/engineering/rfc-summary.md` (39729), `docs/decisions.md` (205791) | 292699 | 360000 | 67301 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `rfcs/0015-agentic-development.md`.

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
  `docs/methodology.md`, `AGENTS.md`, `rfcs/README.md`.

Read-in-full total: 0 chars | Budget: 300000 chars | Room: 300000 chars

## researcher

Context profile for research delegates investigating technical questions,
harness behaviour or external tools.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/engineering/rfc-summary.md`,
  `rfcs/README.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/research/README.md` | 47207 |

Read-in-full total: 47207 chars | Budget: 225000 chars | Room: 177793 chars

## hook-writer

Context profile for authoring, qualifying and maintaining cross-harness hooks,
shims and compliance logging.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0024-hook-required-context.md`,
  `rfcs/0025-hook-area-context.md`, `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `rfcs/0005-agent-harness.md#Hooks` | 11296 |
| `rfcs/0017-harness-engineering.md` | 43109 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 59740 chars | Budget: 360000 chars | Room: 300260 chars
