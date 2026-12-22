<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 329420 | 405000 | 75580 | none |
| `mission-commander` | 286031 | 450000 | 163969 | {brief}, {named} |
| `rfc-writer` | 535444 (max RFC) | 600000 | 64556 | {rfc}, {brief} |
| `code-agent` | 309712 (max area) | 360000 | 50288 | {area}, {brief} |
| `code-reviewer` | 47610 | 180000 | 132390 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7458 | 225000 | 217542 | {brief}, {named} |
| `hook-writer` | 55493 | 360000 | 304507 | {brief}, {named} |
| `rfc-reviewer` | 285150 (max RFC) | 360000 | 74850 | {rfc}, {brief} |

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
| `docs/decisions.md` | 201186 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 32657 |
| `rfcs/README.md` | 17209 |

Read-in-full total: 329420 chars | Budget: 405000 chars | Room: 75580 chars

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
| `docs/decisions.md` | 201186 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `rfcs/0000-rfc-process.md` | 32657 |
| `rfcs/README.md` | 17209 |

Read-in-full total: 286031 chars | Budget: 450000 chars | Room: 163969 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 32657 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 17209 |
| `docs/decisions.md` | 201186 |
| `docs/engineering/rfc-summary.md` | 34979 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 289852 | 600000 | 310148 |
| `rfcs/0001-architecture.md` | 365435 | 600000 | 234565 |
| `rfcs/0002-data-model-provenance-dedup.md` | 380646 | 600000 | 219354 |
| `rfcs/0003-ingest-adapters.md` | 324321 | 600000 | 275679 |
| `rfcs/0004-threat-model.md` | 334750 | 600000 | 265250 |
| `rfcs/0005-agent-harness.md` | 456980 | 600000 | 143020 |
| `rfcs/0006-exports-and-bates-numbering.md` | 306191 | 600000 | 293809 |
| `rfcs/0007-agent-attestation.md` | 335862 | 600000 | 264138 |
| `rfcs/0008-repository-build-release.md` | 535444 | 600000 | 64556 |
| `rfcs/0009-session-exports.md` | 339833 | 600000 | 260167 |
| `rfcs/0010-updates.md` | 341278 | 600000 | 258722 |
| `rfcs/0011-user-interface.md` | 347124 | 600000 | 252876 |
| `rfcs/0012-search.md` | 439916 | 600000 | 160084 |
| `rfcs/0013-application-files-and-logging.md` | 363349 | 600000 | 236651 |
| `rfcs/0014-harness-evaluation.md` | 417367 | 600000 | 182633 |
| `rfcs/0015-agentic-development.md` | 364793 | 600000 | 235207 |
| `rfcs/0016-change-delivery-lifecycle.md` | 365563 | 600000 | 234437 |
| `rfcs/0017-harness-engineering.md` | 328714 | 600000 | 271286 |
| `rfcs/0018-harness-claude-code.md` | 336775 | 600000 | 263225 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 339416 | 600000 | 260584 |
| `rfcs/0020-harness-antigravity.md` | 334417 | 600000 | 265583 |
| `rfcs/0021-developer-experience-and-releases.md` | 331903 | 600000 | 268097 |
| `rfcs/0022-api-policy-and-budgets.md` | 324032 | 600000 | 275968 |
| `rfcs/0023-harness-codex.md` | 329957 | 600000 | 270043 |
| `rfcs/0024-hook-required-context.md` | 313285 | 600000 | 286715 |
| `rfcs/0025-hook-area-context.md` | 310491 | 600000 | 289509 |
| `rfcs/0026-hook-dependency-check.md` | 308026 | 600000 | 291974 |
| `rfcs/0027-hook-credential-guard.md` | 308851 | 600000 | 291149 |
| `rfcs/0028-hook-corpus-guard.md` | 312930 | 600000 | 287070 |
| `rfcs/0029-hook-test-first.md` | 314878 | 600000 | 285122 |
| `rfcs/0030-hook-format-on-edit.md` | 305001 | 600000 | 294999 |
| `rfcs/0031-hook-lint-on-edit.md` | 305310 | 600000 | 294690 |
| `rfcs/0032-hook-decision-consistency.md` | 303569 | 600000 | 296431 |
| `rfcs/0033-hook-session-attestation.md` | 305795 | 600000 | 294205 |
| `rfcs/0034-hook-engineering-status.md` | 306441 | 600000 | 293559 |
| `rfcs/0035-hook-pr-preflight.md` | 307273 | 600000 | 292727 |
| `rfcs/0036-rfc-reader.md` | 301876 | 600000 | 298124 |
| `rfcs/0037-mcp-server.md` | 319468 | 600000 | 280532 |
| `rfcs/0038-tdd-and-verification.md` | 322726 | 600000 | 277274 |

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
| `harness` | `rfcs/0005-agent-harness.md` (167128), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32490), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 309712 | 360000 | 50288 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (32657), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17209), `docs/engineering/rfc-summary.md` (34979), `docs/decisions.md` (201186) | 297687 | 360000 | 62313 |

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
| `REVIEW.md` | 4561 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47610 chars | Budget: 180000 chars | Room: 132390 chars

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
| `docs/engineering/research-summary.md` | 7458 |

Read-in-full total: 7458 chars | Budget: 225000 chars | Room: 217542 chars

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

Context profile for independent multi-pass architectural, threat, operational
and quantitative review of numbered RFCs.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/design-principles.md`,
  `docs/methodology.md`, `rfcs/README.md`, `docs/engineering/rfc-summary.md`,
  `docs/engineering/research-summary.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 32657 |
| `agents/rules/rfcs.md` | 6901 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 39558 | 360000 | 320442 |
| `rfcs/0001-architecture.md` | 115141 | 360000 | 244859 |
| `rfcs/0002-data-model-provenance-dedup.md` | 130352 | 360000 | 229648 |
| `rfcs/0003-ingest-adapters.md` | 74027 | 360000 | 285973 |
| `rfcs/0004-threat-model.md` | 84456 | 360000 | 275544 |
| `rfcs/0005-agent-harness.md` | 206686 | 360000 | 153314 |
| `rfcs/0006-exports-and-bates-numbering.md` | 55897 | 360000 | 304103 |
| `rfcs/0007-agent-attestation.md` | 85568 | 360000 | 274432 |
| `rfcs/0008-repository-build-release.md` | 285150 | 360000 | 74850 |
| `rfcs/0009-session-exports.md` | 89539 | 360000 | 270461 |
| `rfcs/0010-updates.md` | 90984 | 360000 | 269016 |
| `rfcs/0011-user-interface.md` | 96830 | 360000 | 263170 |
| `rfcs/0012-search.md` | 189622 | 360000 | 170378 |
| `rfcs/0013-application-files-and-logging.md` | 113055 | 360000 | 246945 |
| `rfcs/0014-harness-evaluation.md` | 167073 | 360000 | 192927 |
| `rfcs/0015-agentic-development.md` | 114499 | 360000 | 245501 |
| `rfcs/0016-change-delivery-lifecycle.md` | 115269 | 360000 | 244731 |
| `rfcs/0017-harness-engineering.md` | 78420 | 360000 | 281580 |
| `rfcs/0018-harness-claude-code.md` | 86481 | 360000 | 273519 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 89122 | 360000 | 270878 |
| `rfcs/0020-harness-antigravity.md` | 84123 | 360000 | 275877 |
| `rfcs/0021-developer-experience-and-releases.md` | 81609 | 360000 | 278391 |
| `rfcs/0022-api-policy-and-budgets.md` | 73738 | 360000 | 286262 |
| `rfcs/0023-harness-codex.md` | 79663 | 360000 | 280337 |
| `rfcs/0024-hook-required-context.md` | 62991 | 360000 | 297009 |
| `rfcs/0025-hook-area-context.md` | 60197 | 360000 | 299803 |
| `rfcs/0026-hook-dependency-check.md` | 57732 | 360000 | 302268 |
| `rfcs/0027-hook-credential-guard.md` | 58557 | 360000 | 301443 |
| `rfcs/0028-hook-corpus-guard.md` | 62636 | 360000 | 297364 |
| `rfcs/0029-hook-test-first.md` | 64584 | 360000 | 295416 |
| `rfcs/0030-hook-format-on-edit.md` | 54707 | 360000 | 305293 |
| `rfcs/0031-hook-lint-on-edit.md` | 55016 | 360000 | 304984 |
| `rfcs/0032-hook-decision-consistency.md` | 53275 | 360000 | 306725 |
| `rfcs/0033-hook-session-attestation.md` | 55501 | 360000 | 304499 |
| `rfcs/0034-hook-engineering-status.md` | 56147 | 360000 | 303853 |
| `rfcs/0035-hook-pr-preflight.md` | 56979 | 360000 | 303021 |
| `rfcs/0036-rfc-reader.md` | 51582 | 360000 | 308418 |
| `rfcs/0037-mcp-server.md` | 69174 | 360000 | 290826 |
| `rfcs/0038-tdd-and-verification.md` | 72432 | 360000 | 287568 |
