<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 387594 | 405000 | 17406 | none |
| `mission-commander` | 344205 | 450000 | 105795 | {brief}, {named} |
| `rfc-writer` | 598325 (max RFC) | 600000 | 1675 | {rfc}, {brief} |
| `rfc-reviewer` | 314238 (max RFC) | 360000 | 45762 | {rfc} |
| `code-agent` | 356540 (max area) | 360000 | 3460 | {area}, {brief} |
| `code-reviewer` | 48371 | 180000 | 131629 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55618 | 360000 | 304382 | {brief}, {named} |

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
| `docs/decisions.md` | 243056 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46927 |
| `rfcs/README.md` | 18630 |

Read-in-full total: 387594 chars | Budget: 405000 chars | Room: 17406 chars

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
| `docs/decisions.md` | 243056 |
| `docs/engineering/rfc-summary.md` | 35592 |
| `rfcs/0000-rfc-process.md` | 46927 |
| `rfcs/README.md` | 18630 |

Read-in-full total: 344205 chars | Budget: 450000 chars | Room: 105795 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46927 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18630 |
| `docs/decisions.md` | 243056 |
| `docs/engineering/rfc-summary.md` | 35592 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 348026 | 600000 | 251974 |
| `rfcs/0001-architecture.md` | 423609 | 600000 | 176391 |
| `rfcs/0002-data-model-provenance-dedup.md` | 438820 | 600000 | 161180 |
| `rfcs/0003-ingest-adapters.md` | 382495 | 600000 | 217505 |
| `rfcs/0004-threat-model.md` | 392924 | 600000 | 207076 |
| `rfcs/0005-agent-harness.md` | 515052 | 600000 | 84948 |
| `rfcs/0006-exports-and-bates-numbering.md` | 364365 | 600000 | 235635 |
| `rfcs/0007-agent-attestation.md` | 439241 | 600000 | 160759 |
| `rfcs/0008-repository-build-release.md` | 598325 | 600000 | 1675 |
| `rfcs/0009-session-exports.md` | 398007 | 600000 | 201993 |
| `rfcs/0010-updates.md` | 399452 | 600000 | 200548 |
| `rfcs/0011-user-interface.md` | 405298 | 600000 | 194702 |
| `rfcs/0012-search.md` | 498090 | 600000 | 101910 |
| `rfcs/0013-application-files-and-logging.md` | 421523 | 600000 | 178477 |
| `rfcs/0014-harness-evaluation.md` | 475541 | 600000 | 124459 |
| `rfcs/0015-agentic-development.md` | 423317 | 600000 | 176683 |
| `rfcs/0016-change-delivery-lifecycle.md` | 441154 | 600000 | 158846 |
| `rfcs/0017-harness-engineering.md` | 386888 | 600000 | 213112 |
| `rfcs/0018-harness-claude-code.md` | 394949 | 600000 | 205051 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 397590 | 600000 | 202410 |
| `rfcs/0020-harness-antigravity.md` | 392591 | 600000 | 207409 |
| `rfcs/0021-developer-experience-and-releases.md` | 390077 | 600000 | 209923 |
| `rfcs/0022-api-policy-and-budgets.md` | 382206 | 600000 | 217794 |
| `rfcs/0023-harness-codex.md` | 388131 | 600000 | 211869 |
| `rfcs/0024-hook-required-context.md` | 371459 | 600000 | 228541 |
| `rfcs/0025-hook-area-context.md` | 368665 | 600000 | 231335 |
| `rfcs/0026-hook-dependency-check.md` | 366200 | 600000 | 233800 |
| `rfcs/0027-hook-credential-guard.md` | 367025 | 600000 | 232975 |
| `rfcs/0028-hook-corpus-guard.md` | 371104 | 600000 | 228896 |
| `rfcs/0029-hook-test-first.md` | 373052 | 600000 | 226948 |
| `rfcs/0030-hook-format-on-edit.md` | 363377 | 600000 | 236623 |
| `rfcs/0031-hook-lint-on-edit.md` | 363668 | 600000 | 236332 |
| `rfcs/0032-hook-decision-consistency.md` | 362140 | 600000 | 237860 |
| `rfcs/0033-hook-session-attestation.md` | 363969 | 600000 | 236031 |
| `rfcs/0034-hook-engineering-status.md` | 364615 | 600000 | 235385 |
| `rfcs/0035-hook-pr-preflight.md` | 365447 | 600000 | 234553 |
| `rfcs/0036-rfc-reader.md` | 361253 | 600000 | 238747 |
| `rfcs/0037-mcp-server.md` | 377642 | 600000 | 222358 |
| `rfcs/0038-tdd-and-verification.md` | 380900 | 600000 | 219100 |
| `rfcs/0040-governance-lifecycle.md` | 443662 | 600000 | 156338 |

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
| `rfcs/0000-rfc-process.md` | 46927 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63939 | 360000 | 296061 |
| `rfcs/0001-architecture.md` | 139522 | 360000 | 220478 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154733 | 360000 | 205267 |
| `rfcs/0003-ingest-adapters.md` | 98408 | 360000 | 261592 |
| `rfcs/0004-threat-model.md` | 108837 | 360000 | 251163 |
| `rfcs/0005-agent-harness.md` | 230965 | 360000 | 129035 |
| `rfcs/0006-exports-and-bates-numbering.md` | 80278 | 360000 | 279722 |
| `rfcs/0007-agent-attestation.md` | 155154 | 360000 | 204846 |
| `rfcs/0008-repository-build-release.md` | 314238 | 360000 | 45762 |
| `rfcs/0009-session-exports.md` | 113920 | 360000 | 246080 |
| `rfcs/0010-updates.md` | 115365 | 360000 | 244635 |
| `rfcs/0011-user-interface.md` | 121211 | 360000 | 238789 |
| `rfcs/0012-search.md` | 214003 | 360000 | 145997 |
| `rfcs/0013-application-files-and-logging.md` | 137436 | 360000 | 222564 |
| `rfcs/0014-harness-evaluation.md` | 191454 | 360000 | 168546 |
| `rfcs/0015-agentic-development.md` | 139230 | 360000 | 220770 |
| `rfcs/0016-change-delivery-lifecycle.md` | 157067 | 360000 | 202933 |
| `rfcs/0017-harness-engineering.md` | 102801 | 360000 | 257199 |
| `rfcs/0018-harness-claude-code.md` | 110862 | 360000 | 249138 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113503 | 360000 | 246497 |
| `rfcs/0020-harness-antigravity.md` | 108504 | 360000 | 251496 |
| `rfcs/0021-developer-experience-and-releases.md` | 105990 | 360000 | 254010 |
| `rfcs/0022-api-policy-and-budgets.md` | 98119 | 360000 | 261881 |
| `rfcs/0023-harness-codex.md` | 104044 | 360000 | 255956 |
| `rfcs/0024-hook-required-context.md` | 87372 | 360000 | 272628 |
| `rfcs/0025-hook-area-context.md` | 84578 | 360000 | 275422 |
| `rfcs/0026-hook-dependency-check.md` | 82113 | 360000 | 277887 |
| `rfcs/0027-hook-credential-guard.md` | 82938 | 360000 | 277062 |
| `rfcs/0028-hook-corpus-guard.md` | 87017 | 360000 | 272983 |
| `rfcs/0029-hook-test-first.md` | 88965 | 360000 | 271035 |
| `rfcs/0030-hook-format-on-edit.md` | 79290 | 360000 | 280710 |
| `rfcs/0031-hook-lint-on-edit.md` | 79581 | 360000 | 280419 |
| `rfcs/0032-hook-decision-consistency.md` | 78053 | 360000 | 281947 |
| `rfcs/0033-hook-session-attestation.md` | 79882 | 360000 | 280118 |
| `rfcs/0034-hook-engineering-status.md` | 80528 | 360000 | 279472 |
| `rfcs/0035-hook-pr-preflight.md` | 81360 | 360000 | 278640 |
| `rfcs/0036-rfc-reader.md` | 77166 | 360000 | 282834 |
| `rfcs/0037-mcp-server.md` | 93555 | 360000 | 266445 |
| `rfcs/0038-tdd-and-verification.md` | 96813 | 360000 | 263187 |
| `rfcs/0040-governance-lifecycle.md` | 159575 | 360000 | 200425 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137056), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 235466 | 360000 | 124534 |
| `harness` | `rfcs/0005-agent-harness.md` (167026), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 323069 | 360000 | 36931 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46927), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2675), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18630), `docs/engineering/rfc-summary.md` (35592), `docs/decisions.md` (243056) | 356540 | 360000 | 3460 |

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
| `REVIEW.md` | 4975 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48371 chars | Budget: 180000 chars | Room: 131629 chars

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
| `docs/engineering/research-summary.md` | 7585 |

Read-in-full total: 7585 chars | Budget: 225000 chars | Room: 217415 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11356 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5400 |

Read-in-full total: 55618 chars | Budget: 360000 chars | Room: 304382 chars
