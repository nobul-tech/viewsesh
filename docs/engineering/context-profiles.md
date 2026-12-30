<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 264784 | 405000 | 140216 | none |
| `mission-commander` | 221395 | 450000 | 228605 | {brief}, {named} |
| `rfc-writer` | 476564 (max RFC) | 600000 | 123436 | {rfc}, {brief} |
| `rfc-reviewer` | 311706 (max RFC) | 360000 | 48294 | {rfc} |
| `code-agent` | 348981 (max area) | 360000 | 11019 | {area}, {brief} |
| `code-reviewer` | 48962 | 180000 | 131038 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 56628 | 360000 | 303372 | {brief}, {named} |
| `issue-writer` | 73782 | 360000 | 286218 | {brief} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/progress.md`,
  `docs/features.json`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11615 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/README.md` | 18742 |

Read-in-full total: 264784 chars | Budget: 405000 chars | Room: 140216 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/progress.md`,
  `docs/features.json`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11615 |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/README.md` | 18742 |

Read-in-full total: 221395 chars | Budget: 450000 chars | Room: 228605 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18742 |
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11615 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 225788 | 600000 | 374212 |
| `rfcs/0001-architecture.md` | 301741 | 600000 | 298259 |
| `rfcs/0002-data-model-provenance-dedup.md` | 316348 | 600000 | 283652 |
| `rfcs/0003-ingest-adapters.md` | 259924 | 600000 | 340076 |
| `rfcs/0004-threat-model.md` | 273844 | 600000 | 326156 |
| `rfcs/0005-agent-harness.md` | 395075 | 600000 | 204925 |
| `rfcs/0006-exports-and-bates-numbering.md` | 242378 | 600000 | 357622 |
| `rfcs/0007-agent-attestation.md` | 317258 | 600000 | 282742 |
| `rfcs/0008-repository-build-release.md` | 476564 | 600000 | 123436 |
| `rfcs/0009-session-exports.md` | 275817 | 600000 | 324183 |
| `rfcs/0010-updates.md` | 277601 | 600000 | 322399 |
| `rfcs/0011-user-interface.md` | 283324 | 600000 | 316676 |
| `rfcs/0012-search.md` | 375916 | 600000 | 224084 |
| `rfcs/0013-application-files-and-logging.md` | 299151 | 600000 | 300849 |
| `rfcs/0014-harness-evaluation.md` | 353310 | 600000 | 246690 |
| `rfcs/0015-agentic-development.md` | 309275 | 600000 | 290725 |
| `rfcs/0016-change-delivery-lifecycle.md` | 319801 | 600000 | 280199 |
| `rfcs/0017-harness-engineering.md` | 264915 | 600000 | 335085 |
| `rfcs/0018-harness-claude-code.md` | 272022 | 600000 | 327978 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 275427 | 600000 | 324573 |
| `rfcs/0020-harness-antigravity.md` | 270332 | 600000 | 329668 |
| `rfcs/0021-developer-experience-and-releases.md` | 268105 | 600000 | 331895 |
| `rfcs/0022-api-policy-and-budgets.md` | 260220 | 600000 | 339780 |
| `rfcs/0023-harness-codex.md` | 266140 | 600000 | 333860 |
| `rfcs/0024-hook-required-context.md` | 249453 | 600000 | 350547 |
| `rfcs/0025-hook-area-context.md` | 246658 | 600000 | 353342 |
| `rfcs/0026-hook-dependency-check.md` | 244201 | 600000 | 355799 |
| `rfcs/0027-hook-credential-guard.md` | 245020 | 600000 | 354980 |
| `rfcs/0028-hook-corpus-guard.md` | 249633 | 600000 | 350367 |
| `rfcs/0029-hook-test-first.md` | 251605 | 600000 | 348395 |
| `rfcs/0030-hook-format-on-edit.md` | 241366 | 600000 | 358634 |
| `rfcs/0031-hook-lint-on-edit.md` | 241696 | 600000 | 358304 |
| `rfcs/0032-hook-decision-consistency.md` | 240101 | 600000 | 359899 |
| `rfcs/0033-hook-session-attestation.md` | 241979 | 600000 | 358021 |
| `rfcs/0034-hook-engineering-status.md` | 242876 | 600000 | 357124 |
| `rfcs/0035-hook-pr-preflight.md` | 243452 | 600000 | 356548 |
| `rfcs/0036-rfc-reader.md` | 254227 | 600000 | 345773 |
| `rfcs/0037-mcp-server.md` | 255665 | 600000 | 344335 |
| `rfcs/0038-tdd-and-verification.md` | 261068 | 600000 | 338932 |
| `rfcs/0040-governance-lifecycle.md` | 323602 | 600000 | 276398 |
| `rfcs/0041-github-issue-governance.md` | 293168 | 600000 | 306832 |
| `rfcs/0042-hook-issue-preflight.md` | 272141 | 600000 | 327859 |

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
| `rfcs/0000-rfc-process.md` | 43761 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 60930 | 360000 | 299070 |
| `rfcs/0001-architecture.md` | 136883 | 360000 | 223117 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151490 | 360000 | 208510 |
| `rfcs/0003-ingest-adapters.md` | 95066 | 360000 | 264934 |
| `rfcs/0004-threat-model.md` | 108986 | 360000 | 251014 |
| `rfcs/0005-agent-harness.md` | 230217 | 360000 | 129783 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77520 | 360000 | 282480 |
| `rfcs/0007-agent-attestation.md` | 152400 | 360000 | 207600 |
| `rfcs/0008-repository-build-release.md` | 311706 | 360000 | 48294 |
| `rfcs/0009-session-exports.md` | 110959 | 360000 | 249041 |
| `rfcs/0010-updates.md` | 112743 | 360000 | 247257 |
| `rfcs/0011-user-interface.md` | 118466 | 360000 | 241534 |
| `rfcs/0012-search.md` | 211058 | 360000 | 148942 |
| `rfcs/0013-application-files-and-logging.md` | 134293 | 360000 | 225707 |
| `rfcs/0014-harness-evaluation.md` | 188452 | 360000 | 171548 |
| `rfcs/0015-agentic-development.md` | 144417 | 360000 | 215583 |
| `rfcs/0016-change-delivery-lifecycle.md` | 154943 | 360000 | 205057 |
| `rfcs/0017-harness-engineering.md` | 100057 | 360000 | 259943 |
| `rfcs/0018-harness-claude-code.md` | 107164 | 360000 | 252836 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110569 | 360000 | 249431 |
| `rfcs/0020-harness-antigravity.md` | 105474 | 360000 | 254526 |
| `rfcs/0021-developer-experience-and-releases.md` | 103247 | 360000 | 256753 |
| `rfcs/0022-api-policy-and-budgets.md` | 95362 | 360000 | 264638 |
| `rfcs/0023-harness-codex.md` | 101282 | 360000 | 258718 |
| `rfcs/0024-hook-required-context.md` | 84595 | 360000 | 275405 |
| `rfcs/0025-hook-area-context.md` | 81800 | 360000 | 278200 |
| `rfcs/0026-hook-dependency-check.md` | 79343 | 360000 | 280657 |
| `rfcs/0027-hook-credential-guard.md` | 80162 | 360000 | 279838 |
| `rfcs/0028-hook-corpus-guard.md` | 84775 | 360000 | 275225 |
| `rfcs/0029-hook-test-first.md` | 86747 | 360000 | 273253 |
| `rfcs/0030-hook-format-on-edit.md` | 76508 | 360000 | 283492 |
| `rfcs/0031-hook-lint-on-edit.md` | 76838 | 360000 | 283162 |
| `rfcs/0032-hook-decision-consistency.md` | 75243 | 360000 | 284757 |
| `rfcs/0033-hook-session-attestation.md` | 77121 | 360000 | 282879 |
| `rfcs/0034-hook-engineering-status.md` | 78018 | 360000 | 281982 |
| `rfcs/0035-hook-pr-preflight.md` | 78594 | 360000 | 281406 |
| `rfcs/0036-rfc-reader.md` | 89369 | 360000 | 270631 |
| `rfcs/0037-mcp-server.md` | 90807 | 360000 | 269193 |
| `rfcs/0038-tdd-and-verification.md` | 96210 | 360000 | 263790 |
| `rfcs/0040-governance-lifecycle.md` | 158744 | 360000 | 201256 |
| `rfcs/0041-github-issue-governance.md` | 128310 | 360000 | 231690 |
| `rfcs/0042-hook-issue-preflight.md` | 107283 | 360000 | 252717 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (34136), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77390 | 360000 | 282610 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150128) | 150128 | 360000 | 209872 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73363), `rfcs/0001-architecture.md#Security` (10385) | 83748 | 360000 | 276252 |
| `exports` | `rfcs/0009-session-exports.md` (50029), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 78795 | 360000 | 281205 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57536) | 74768 | 360000 | 285232 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51813) | 51813 | 360000 | 308187 |
| `app-security` | `rfcs/0004-threat-model.md` (48056) | 48056 | 360000 | 311944 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (137375), `rfcs/0008-repository-build-release.md#Security and privacy` (7687), `rfcs/0040-governance-lifecycle.md#Requirements` (43663), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320224 | 360000 | 39776 |
| `harness` | `rfcs/0005-agent-harness.md` (169287), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 348981 | 360000 | 11019 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43761), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18742), `docs/engineering/rfc-summary.md` (11615), `docs/engineering/active-decisions.md` (147277) | 231789 | 360000 | 128211 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `rfcs/0015-agentic-development.md`, `agents/risk-tiers.json`,
  `rfcs/0008-repository-build-release.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 5566 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48962 chars | Budget: 180000 chars | Room: 131038 chars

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
| `docs/engineering/research-summary.md` | 7720 |

Read-in-full total: 7720 chars | Budget: 225000 chars | Room: 217280 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11319 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6182 |

Read-in-full total: 56628 chars | Budget: 360000 chars | Room: 303372 chars

## issue-writer

Context profile for drafting, validating and filing viewsesh GitHub issues under
RFC-0041 and RFC-0042.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/0042-hook-issue-preflight.md`, `docs/decisions.md`,
  `docs/features.json`, `rfcs/README.md`, `docs/engineering/rfc-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `agents/skills/issue-writer/SKILL.md` | 5182 |
| `docs/engineering/rfcs/0041-github-issue-governance-reference.md` | 28794 |
| `rfcs/0041-github-issue-governance.md#Requirements` | 39806 |

Read-in-full total: 73782 chars | Budget: 360000 chars | Room: 286218 chars
