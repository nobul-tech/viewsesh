<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 323817 | 405000 | 81183 | none |
| `mission-commander` | 280428 | 450000 | 169572 | {brief}, {named} |
| `rfc-writer` | 529561 (max RFC) | 600000 | 70439 | {rfc}, {brief} |
| `code-agent` | 304463 (max area) | 360000 | 55537 | {area}, {brief} |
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
| `docs/engineering/rfc-summary.md` | 35117 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 28368 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 323817 chars | Budget: 405000 chars | Room: 81183 chars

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
| `docs/engineering/rfc-summary.md` | 35117 |
| `rfcs/0000-rfc-process.md` | 28368 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 280428 chars | Budget: 450000 chars | Room: 169572 chars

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
| `docs/engineering/rfc-summary.md` | 35117 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 284249 | 600000 | 315751 |
| `rfcs/0001-architecture.md` | 401883 | 600000 | 198117 |
| `rfcs/0002-data-model-provenance-dedup.md` | 412775 | 600000 | 187225 |
| `rfcs/0003-ingest-adapters.md` | 330279 | 600000 | 269721 |
| `rfcs/0004-threat-model.md` | 353856 | 600000 | 246144 |
| `rfcs/0005-agent-harness.md` | 442965 | 600000 | 157035 |
| `rfcs/0006-exports-and-bates-numbering.md` | 301503 | 600000 | 298497 |
| `rfcs/0007-agent-attestation.md` | 343210 | 600000 | 256790 |
| `rfcs/0008-repository-build-release.md` | 529561 | 600000 | 70439 |
| `rfcs/0009-session-exports.md` | 349036 | 600000 | 250964 |
| `rfcs/0010-updates.md` | 357020 | 600000 | 242980 |
| `rfcs/0011-user-interface.md` | 359153 | 600000 | 240847 |
| `rfcs/0012-search.md` | 432922 | 600000 | 167078 |
| `rfcs/0013-application-files-and-logging.md` | 388302 | 600000 | 211698 |
| `rfcs/0014-harness-evaluation.md` | 411485 | 600000 | 188515 |
| `rfcs/0015-agentic-development.md` | 382874 | 600000 | 217126 |
| `rfcs/0016-change-delivery-lifecycle.md` | 382898 | 600000 | 217102 |
| `rfcs/0017-harness-engineering.md` | 327358 | 600000 | 272642 |
| `rfcs/0018-harness-claude-code.md` | 333415 | 600000 | 266585 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 337677 | 600000 | 262323 |
| `rfcs/0020-harness-antigravity.md` | 330794 | 600000 | 269206 |
| `rfcs/0021-developer-experience-and-releases.md` | 329922 | 600000 | 270078 |
| `rfcs/0022-api-policy-and-budgets.md` | 323801 | 600000 | 276199 |
| `rfcs/0023-harness-codex.md` | 327056 | 600000 | 272944 |
| `rfcs/0024-hook-required-context.md` | 309418 | 600000 | 290582 |
| `rfcs/0025-hook-area-context.md` | 306674 | 600000 | 293326 |
| `rfcs/0026-hook-dependency-check.md` | 303895 | 600000 | 296105 |
| `rfcs/0027-hook-credential-guard.md` | 305169 | 600000 | 294831 |
| `rfcs/0028-hook-corpus-guard.md` | 307327 | 600000 | 292673 |
| `rfcs/0029-hook-test-first.md` | 309275 | 600000 | 290725 |
| `rfcs/0030-hook-format-on-edit.md` | 300636 | 600000 | 299364 |
| `rfcs/0031-hook-lint-on-edit.md` | 301093 | 600000 | 298907 |
| `rfcs/0032-hook-decision-consistency.md` | 298565 | 600000 | 301435 |
| `rfcs/0033-hook-session-attestation.md` | 301443 | 600000 | 298557 |
| `rfcs/0034-hook-engineering-status.md` | 302056 | 600000 | 297944 |
| `rfcs/0035-hook-pr-preflight.md` | 303197 | 600000 | 296803 |
| `rfcs/0036-rfc-reader.md` | 296273 | 600000 | 303727 |
| `rfcs/0037-mcp-server.md` | 319411 | 600000 | 280589 |
| `rfcs/0038-tdd-and-verification.md` | 317123 | 600000 | 282877 |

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
| `search` | `rfcs/0012-search.md` (148673) | 148673 | 360000 | 211327 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (104053), `rfcs/0001-architecture.md#Security` (10385) | 114438 | 360000 | 245562 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (135181), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 231668 | 360000 | 128332 |
| `harness` | `rfcs/0005-agent-harness.md` (158716), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31406), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 304463 | 360000 | 55537 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (28368), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17175), `docs/engineering/rfc-summary.md` (35117), `docs/decisions.md` (199768) | 292084 | 360000 | 67916 |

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
