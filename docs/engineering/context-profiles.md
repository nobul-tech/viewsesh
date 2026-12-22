<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 330720 | 405000 | 74280 | none |
| `mission-commander` | 287331 | 450000 | 162669 | {brief}, {named} |
| `rfc-writer` | 536744 (max RFC) | 600000 | 63256 | {rfc}, {brief} |
| `code-agent` | 302531 (max area) | 360000 | 57469 | {area}, {brief} |
| `code-reviewer` | 47736 | 180000 | 132264 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7448 | 225000 | 217552 | {brief}, {named} |
| `hook-writer` | 55493 | 360000 | 304507 | {brief}, {named} |
| `rfc-reviewer` | 294388 (max RFC) | 360000 | 65612 | {rfc} |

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
| `docs/decisions.md` | 201549 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 33628 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 330720 chars | Budget: 405000 chars | Room: 74280 chars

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
| `docs/decisions.md` | 201549 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `rfcs/0000-rfc-process.md` | 33628 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 287331 chars | Budget: 450000 chars | Room: 162669 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 33628 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 17175 |
| `docs/decisions.md` | 201549 |
| `docs/engineering/rfc-summary.md` | 34979 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 291152 | 600000 | 308848 |
| `rfcs/0001-architecture.md` | 366735 | 600000 | 233265 |
| `rfcs/0002-data-model-provenance-dedup.md` | 381946 | 600000 | 218054 |
| `rfcs/0003-ingest-adapters.md` | 325621 | 600000 | 274379 |
| `rfcs/0004-threat-model.md` | 336050 | 600000 | 263950 |
| `rfcs/0005-agent-harness.md` | 452148 | 600000 | 147852 |
| `rfcs/0006-exports-and-bates-numbering.md` | 307491 | 600000 | 292509 |
| `rfcs/0007-agent-attestation.md` | 337162 | 600000 | 262838 |
| `rfcs/0008-repository-build-release.md` | 536744 | 600000 | 63256 |
| `rfcs/0009-session-exports.md` | 341133 | 600000 | 258867 |
| `rfcs/0010-updates.md` | 342578 | 600000 | 257422 |
| `rfcs/0011-user-interface.md` | 348424 | 600000 | 251576 |
| `rfcs/0012-search.md` | 441216 | 600000 | 158784 |
| `rfcs/0013-application-files-and-logging.md` | 364649 | 600000 | 235351 |
| `rfcs/0014-harness-evaluation.md` | 418667 | 600000 | 181333 |
| `rfcs/0015-agentic-development.md` | 364341 | 600000 | 235659 |
| `rfcs/0016-change-delivery-lifecycle.md` | 366863 | 600000 | 233137 |
| `rfcs/0017-harness-engineering.md` | 330014 | 600000 | 269986 |
| `rfcs/0018-harness-claude-code.md` | 338075 | 600000 | 261925 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 340716 | 600000 | 259284 |
| `rfcs/0020-harness-antigravity.md` | 335717 | 600000 | 264283 |
| `rfcs/0021-developer-experience-and-releases.md` | 333203 | 600000 | 266797 |
| `rfcs/0022-api-policy-and-budgets.md` | 325332 | 600000 | 274668 |
| `rfcs/0023-harness-codex.md` | 331257 | 600000 | 268743 |
| `rfcs/0024-hook-required-context.md` | 314585 | 600000 | 285415 |
| `rfcs/0025-hook-area-context.md` | 311791 | 600000 | 288209 |
| `rfcs/0026-hook-dependency-check.md` | 309326 | 600000 | 290674 |
| `rfcs/0027-hook-credential-guard.md` | 310151 | 600000 | 289849 |
| `rfcs/0028-hook-corpus-guard.md` | 314230 | 600000 | 285770 |
| `rfcs/0029-hook-test-first.md` | 316178 | 600000 | 283822 |
| `rfcs/0030-hook-format-on-edit.md` | 306301 | 600000 | 293699 |
| `rfcs/0031-hook-lint-on-edit.md` | 306610 | 600000 | 293390 |
| `rfcs/0032-hook-decision-consistency.md` | 304869 | 600000 | 295131 |
| `rfcs/0033-hook-session-attestation.md` | 307095 | 600000 | 292905 |
| `rfcs/0034-hook-engineering-status.md` | 307741 | 600000 | 292259 |
| `rfcs/0035-hook-pr-preflight.md` | 308573 | 600000 | 291427 |
| `rfcs/0036-rfc-reader.md` | 303176 | 600000 | 296824 |
| `rfcs/0037-mcp-server.md` | 320768 | 600000 | 279232 |
| `rfcs/0038-tdd-and-verification.md` | 324026 | 600000 | 275974 |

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
| `harness` | `rfcs/0005-agent-harness.md` (160996), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31441), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 302531 | 360000 | 57469 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (33628), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17175), `docs/engineering/rfc-summary.md` (34979), `docs/decisions.md` (201549) | 298987 | 360000 | 61013 |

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
| `docs/engineering/research-summary.md` | 7448 |

Read-in-full total: 7448 chars | Budget: 225000 chars | Room: 217552 chars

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
| `rfcs/0000-rfc-process.md` | 33628 |
| `agents/skills/rfc-reviewer/SKILL.md` | 15168 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 48796 | 360000 | 311204 |
| `rfcs/0001-architecture.md` | 124379 | 360000 | 235621 |
| `rfcs/0002-data-model-provenance-dedup.md` | 139590 | 360000 | 220410 |
| `rfcs/0003-ingest-adapters.md` | 83265 | 360000 | 276735 |
| `rfcs/0004-threat-model.md` | 93694 | 360000 | 266306 |
| `rfcs/0005-agent-harness.md` | 209792 | 360000 | 150208 |
| `rfcs/0006-exports-and-bates-numbering.md` | 65135 | 360000 | 294865 |
| `rfcs/0007-agent-attestation.md` | 94806 | 360000 | 265194 |
| `rfcs/0008-repository-build-release.md` | 294388 | 360000 | 65612 |
| `rfcs/0009-session-exports.md` | 98777 | 360000 | 261223 |
| `rfcs/0010-updates.md` | 100222 | 360000 | 259778 |
| `rfcs/0011-user-interface.md` | 106068 | 360000 | 253932 |
| `rfcs/0012-search.md` | 198860 | 360000 | 161140 |
| `rfcs/0013-application-files-and-logging.md` | 122293 | 360000 | 237707 |
| `rfcs/0014-harness-evaluation.md` | 176311 | 360000 | 183689 |
| `rfcs/0015-agentic-development.md` | 121985 | 360000 | 238015 |
| `rfcs/0016-change-delivery-lifecycle.md` | 124507 | 360000 | 235493 |
| `rfcs/0017-harness-engineering.md` | 87658 | 360000 | 272342 |
| `rfcs/0018-harness-claude-code.md` | 95719 | 360000 | 264281 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 98360 | 360000 | 261640 |
| `rfcs/0020-harness-antigravity.md` | 93361 | 360000 | 266639 |
| `rfcs/0021-developer-experience-and-releases.md` | 90847 | 360000 | 269153 |
| `rfcs/0022-api-policy-and-budgets.md` | 82976 | 360000 | 277024 |
| `rfcs/0023-harness-codex.md` | 88901 | 360000 | 271099 |
| `rfcs/0024-hook-required-context.md` | 72229 | 360000 | 287771 |
| `rfcs/0025-hook-area-context.md` | 69435 | 360000 | 290565 |
| `rfcs/0026-hook-dependency-check.md` | 66970 | 360000 | 293030 |
| `rfcs/0027-hook-credential-guard.md` | 67795 | 360000 | 292205 |
| `rfcs/0028-hook-corpus-guard.md` | 71874 | 360000 | 288126 |
| `rfcs/0029-hook-test-first.md` | 73822 | 360000 | 286178 |
| `rfcs/0030-hook-format-on-edit.md` | 63945 | 360000 | 296055 |
| `rfcs/0031-hook-lint-on-edit.md` | 64254 | 360000 | 295746 |
| `rfcs/0032-hook-decision-consistency.md` | 62513 | 360000 | 297487 |
| `rfcs/0033-hook-session-attestation.md` | 64739 | 360000 | 295261 |
| `rfcs/0034-hook-engineering-status.md` | 65385 | 360000 | 294615 |
| `rfcs/0035-hook-pr-preflight.md` | 66217 | 360000 | 293783 |
| `rfcs/0036-rfc-reader.md` | 60820 | 360000 | 299180 |
| `rfcs/0037-mcp-server.md` | 78412 | 360000 | 281588 |
| `rfcs/0038-tdd-and-verification.md` | 81670 | 360000 | 278330 |
