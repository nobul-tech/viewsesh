<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 330962 | 405000 | 74038 | none |
| `mission-commander` | 287573 | 450000 | 162427 | {brief}, {named} |
| `rfc-writer` | 581179 (max RFC) | 600000 | 18821 | {rfc}, {brief} |
| `code-agent` | 334228 (max area) | 360000 | 25772 | {area}, {brief} |
| `code-reviewer` | 46928 | 180000 | 133072 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7445 | 225000 | 217555 | {brief}, {named} |
| `hook-writer` | 59882 | 360000 | 300118 | {brief}, {named} |
| `rfc-reviewer` | 578384 (max RFC) | 600000 | 21616 | {rfc}, {brief} |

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
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 33168 |
| `rfcs/README.md` | 16643 |

Read-in-full total: 330962 chars | Budget: 405000 chars | Room: 74038 chars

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
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `rfcs/0000-rfc-process.md` | 33168 |
| `rfcs/README.md` | 16643 |

Read-in-full total: 287573 chars | Budget: 450000 chars | Room: 162427 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 33168 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16643 |
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 290368 | 600000 | 309632 |
| `rfcs/0001-architecture.md` | 408002 | 600000 | 191998 |
| `rfcs/0002-data-model-provenance-dedup.md` | 418894 | 600000 | 181106 |
| `rfcs/0003-ingest-adapters.md` | 336398 | 600000 | 263602 |
| `rfcs/0004-threat-model.md` | 359975 | 600000 | 240025 |
| `rfcs/0005-agent-harness.md` | 478803 | 600000 | 121197 |
| `rfcs/0006-exports-and-bates-numbering.md` | 307622 | 600000 | 292378 |
| `rfcs/0007-agent-attestation.md` | 349329 | 600000 | 250671 |
| `rfcs/0008-repository-build-release.md` | 581179 | 600000 | 18821 |
| `rfcs/0009-session-exports.md` | 355155 | 600000 | 244845 |
| `rfcs/0010-updates.md` | 363139 | 600000 | 236861 |
| `rfcs/0011-user-interface.md` | 365272 | 600000 | 234728 |
| `rfcs/0012-search.md` | 506010 | 600000 | 93990 |
| `rfcs/0013-application-files-and-logging.md` | 394421 | 600000 | 205579 |
| `rfcs/0014-harness-evaluation.md` | 445062 | 600000 | 154938 |
| `rfcs/0015-agentic-development.md` | 383916 | 600000 | 216084 |
| `rfcs/0016-change-delivery-lifecycle.md` | 389017 | 600000 | 210983 |
| `rfcs/0017-harness-engineering.md` | 333477 | 600000 | 266523 |
| `rfcs/0018-harness-claude-code.md` | 339534 | 600000 | 260466 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 343796 | 600000 | 256204 |
| `rfcs/0020-harness-antigravity.md` | 336913 | 600000 | 263087 |
| `rfcs/0021-developer-experience-and-releases.md` | 335736 | 600000 | 264264 |
| `rfcs/0022-api-policy-and-budgets.md` | 329920 | 600000 | 270080 |
| `rfcs/0023-harness-codex.md` | 333175 | 600000 | 266825 |
| `rfcs/0024-hook-required-context.md` | 315537 | 600000 | 284463 |
| `rfcs/0025-hook-area-context.md` | 312793 | 600000 | 287207 |
| `rfcs/0026-hook-dependency-check.md` | 310014 | 600000 | 289986 |
| `rfcs/0027-hook-credential-guard.md` | 311288 | 600000 | 288712 |
| `rfcs/0028-hook-corpus-guard.md` | 310588 | 600000 | 289412 |
| `rfcs/0029-hook-test-first.md` | 311100 | 600000 | 288900 |
| `rfcs/0030-hook-format-on-edit.md` | 306755 | 600000 | 293245 |
| `rfcs/0031-hook-lint-on-edit.md` | 307212 | 600000 | 292788 |
| `rfcs/0032-hook-decision-consistency.md` | 304684 | 600000 | 295316 |
| `rfcs/0033-hook-session-attestation.md` | 307562 | 600000 | 292438 |
| `rfcs/0034-hook-engineering-status.md` | 308175 | 600000 | 291825 |
| `rfcs/0035-hook-pr-preflight.md` | 309316 | 600000 | 290684 |
| `rfcs/0036-rfc-reader.md` | 302392 | 600000 | 297608 |
| `rfcs/0037-mcp-server.md` | 325530 | 600000 | 274470 |
| `rfcs/0038-tdd-and-verification.md` | 323242 | 600000 | 276758 |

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
| `harness` | `rfcs/0005-agent-harness.md` (188435), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31452), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 334228 | 360000 | 25772 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (33168), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16643), `docs/engineering/rfc-summary.md` (35932), `docs/decisions.md` (201830) | 297630 | 360000 | 62370 |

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
| `agents/rules/harness.md` | 5477 |

Read-in-full total: 59882 chars | Budget: 360000 chars | Room: 300118 chars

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
| `rfcs/0000-rfc-process.md` | 33168 |
| `rfcs/README.md` | 16643 |
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 287573 | 600000 | 312427 |
| `rfcs/0001-architecture.md` | 405207 | 600000 | 194793 |
| `rfcs/0002-data-model-provenance-dedup.md` | 416099 | 600000 | 183901 |
| `rfcs/0003-ingest-adapters.md` | 333603 | 600000 | 266397 |
| `rfcs/0004-threat-model.md` | 357180 | 600000 | 242820 |
| `rfcs/0005-agent-harness.md` | 476008 | 600000 | 123992 |
| `rfcs/0006-exports-and-bates-numbering.md` | 304827 | 600000 | 295173 |
| `rfcs/0007-agent-attestation.md` | 346534 | 600000 | 253466 |
| `rfcs/0008-repository-build-release.md` | 578384 | 600000 | 21616 |
| `rfcs/0009-session-exports.md` | 352360 | 600000 | 247640 |
| `rfcs/0010-updates.md` | 360344 | 600000 | 239656 |
| `rfcs/0011-user-interface.md` | 362477 | 600000 | 237523 |
| `rfcs/0012-search.md` | 503215 | 600000 | 96785 |
| `rfcs/0013-application-files-and-logging.md` | 391626 | 600000 | 208374 |
| `rfcs/0014-harness-evaluation.md` | 442267 | 600000 | 157733 |
| `rfcs/0015-agentic-development.md` | 381121 | 600000 | 218879 |
| `rfcs/0016-change-delivery-lifecycle.md` | 386222 | 600000 | 213778 |
| `rfcs/0017-harness-engineering.md` | 330682 | 600000 | 269318 |
| `rfcs/0018-harness-claude-code.md` | 336739 | 600000 | 263261 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 341001 | 600000 | 258999 |
| `rfcs/0020-harness-antigravity.md` | 334118 | 600000 | 265882 |
| `rfcs/0021-developer-experience-and-releases.md` | 332941 | 600000 | 267059 |
| `rfcs/0022-api-policy-and-budgets.md` | 327125 | 600000 | 272875 |
| `rfcs/0023-harness-codex.md` | 330380 | 600000 | 269620 |
| `rfcs/0024-hook-required-context.md` | 312742 | 600000 | 287258 |
| `rfcs/0025-hook-area-context.md` | 309998 | 600000 | 290002 |
| `rfcs/0026-hook-dependency-check.md` | 307219 | 600000 | 292781 |
| `rfcs/0027-hook-credential-guard.md` | 308493 | 600000 | 291507 |
| `rfcs/0028-hook-corpus-guard.md` | 307793 | 600000 | 292207 |
| `rfcs/0029-hook-test-first.md` | 308305 | 600000 | 291695 |
| `rfcs/0030-hook-format-on-edit.md` | 303960 | 600000 | 296040 |
| `rfcs/0031-hook-lint-on-edit.md` | 304417 | 600000 | 295583 |
| `rfcs/0032-hook-decision-consistency.md` | 301889 | 600000 | 298111 |
| `rfcs/0033-hook-session-attestation.md` | 304767 | 600000 | 295233 |
| `rfcs/0034-hook-engineering-status.md` | 305380 | 600000 | 294620 |
| `rfcs/0035-hook-pr-preflight.md` | 306521 | 600000 | 293479 |
| `rfcs/0036-rfc-reader.md` | 299597 | 600000 | 300403 |
| `rfcs/0037-mcp-server.md` | 322735 | 600000 | 277265 |
| `rfcs/0038-tdd-and-verification.md` | 320447 | 600000 | 279553 |
