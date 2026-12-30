<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 264785 | 405000 | 140215 | none |
| `mission-commander` | 221396 | 450000 | 228604 | {brief}, {named} |
| `rfc-writer` | 482241 (max RFC) | 600000 | 117759 | {rfc}, {brief} |
| `rfc-reviewer` | 317382 (max RFC) | 360000 | 42618 | {rfc} |
| `code-agent` | 352579 (max area) | 360000 | 7421 | {area}, {brief} |
| `code-reviewer` | 48962 | 180000 | 131038 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 57624 | 360000 | 302376 | {brief}, {named} |
| `issue-writer` | 73698 | 360000 | 286302 | {brief} |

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
| `docs/engineering/rfc-summary.md` | 11616 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/README.md` | 18742 |

Read-in-full total: 264785 chars | Budget: 405000 chars | Room: 140215 chars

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
| `docs/engineering/rfc-summary.md` | 11616 |
| `rfcs/0000-rfc-process.md` | 43761 |
| `rfcs/README.md` | 18742 |

Read-in-full total: 221396 chars | Budget: 450000 chars | Room: 228604 chars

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
| `docs/engineering/rfc-summary.md` | 11616 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 225789 | 600000 | 374211 |
| `rfcs/0001-architecture.md` | 301742 | 600000 | 298258 |
| `rfcs/0002-data-model-provenance-dedup.md` | 316349 | 600000 | 283651 |
| `rfcs/0003-ingest-adapters.md` | 259925 | 600000 | 340075 |
| `rfcs/0004-threat-model.md` | 283309 | 600000 | 316691 |
| `rfcs/0005-agent-harness.md` | 398674 | 600000 | 201326 |
| `rfcs/0006-exports-and-bates-numbering.md` | 242379 | 600000 | 357621 |
| `rfcs/0007-agent-attestation.md` | 317259 | 600000 | 282741 |
| `rfcs/0008-repository-build-release.md` | 482241 | 600000 | 117759 |
| `rfcs/0009-session-exports.md` | 275818 | 600000 | 324182 |
| `rfcs/0010-updates.md` | 277602 | 600000 | 322398 |
| `rfcs/0011-user-interface.md` | 283325 | 600000 | 316675 |
| `rfcs/0012-search.md` | 375917 | 600000 | 224083 |
| `rfcs/0013-application-files-and-logging.md` | 299152 | 600000 | 300848 |
| `rfcs/0014-harness-evaluation.md` | 356789 | 600000 | 243211 |
| `rfcs/0015-agentic-development.md` | 310235 | 600000 | 289765 |
| `rfcs/0016-change-delivery-lifecycle.md` | 321021 | 600000 | 278979 |
| `rfcs/0017-harness-engineering.md` | 264916 | 600000 | 335084 |
| `rfcs/0018-harness-claude-code.md` | 272023 | 600000 | 327977 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 275428 | 600000 | 324572 |
| `rfcs/0020-harness-antigravity.md` | 270333 | 600000 | 329667 |
| `rfcs/0021-developer-experience-and-releases.md` | 268106 | 600000 | 331894 |
| `rfcs/0022-api-policy-and-budgets.md` | 260221 | 600000 | 339779 |
| `rfcs/0023-harness-codex.md` | 266141 | 600000 | 333859 |
| `rfcs/0024-hook-required-context.md` | 249454 | 600000 | 350546 |
| `rfcs/0025-hook-area-context.md` | 246659 | 600000 | 353341 |
| `rfcs/0026-hook-dependency-check.md` | 244202 | 600000 | 355798 |
| `rfcs/0027-hook-credential-guard.md` | 245021 | 600000 | 354979 |
| `rfcs/0028-hook-corpus-guard.md` | 249634 | 600000 | 350366 |
| `rfcs/0029-hook-test-first.md` | 251606 | 600000 | 348394 |
| `rfcs/0030-hook-format-on-edit.md` | 241367 | 600000 | 358633 |
| `rfcs/0031-hook-lint-on-edit.md` | 241697 | 600000 | 358303 |
| `rfcs/0032-hook-decision-consistency.md` | 240102 | 600000 | 359898 |
| `rfcs/0033-hook-session-attestation.md` | 241980 | 600000 | 358020 |
| `rfcs/0034-hook-engineering-status.md` | 242877 | 600000 | 357123 |
| `rfcs/0035-hook-pr-preflight.md` | 243453 | 600000 | 356547 |
| `rfcs/0036-rfc-reader.md` | 254228 | 600000 | 345772 |
| `rfcs/0037-mcp-server.md` | 255666 | 600000 | 344334 |
| `rfcs/0038-tdd-and-verification.md` | 261069 | 600000 | 338931 |
| `rfcs/0040-governance-lifecycle.md` | 323603 | 600000 | 276397 |
| `rfcs/0041-github-issue-governance.md` | 293169 | 600000 | 306831 |
| `rfcs/0042-hook-issue-preflight.md` | 272142 | 600000 | 327858 |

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
| `rfcs/0004-threat-model.md` | 118450 | 360000 | 241550 |
| `rfcs/0005-agent-harness.md` | 233815 | 360000 | 126185 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77520 | 360000 | 282480 |
| `rfcs/0007-agent-attestation.md` | 152400 | 360000 | 207600 |
| `rfcs/0008-repository-build-release.md` | 317382 | 360000 | 42618 |
| `rfcs/0009-session-exports.md` | 110959 | 360000 | 249041 |
| `rfcs/0010-updates.md` | 112743 | 360000 | 247257 |
| `rfcs/0011-user-interface.md` | 118466 | 360000 | 241534 |
| `rfcs/0012-search.md` | 211058 | 360000 | 148942 |
| `rfcs/0013-application-files-and-logging.md` | 134293 | 360000 | 225707 |
| `rfcs/0014-harness-evaluation.md` | 191930 | 360000 | 168070 |
| `rfcs/0015-agentic-development.md` | 145376 | 360000 | 214624 |
| `rfcs/0016-change-delivery-lifecycle.md` | 156162 | 360000 | 203838 |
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
| `app-security` | `rfcs/0004-threat-model.md` (57520) | 57520 | 360000 | 302480 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (141819), `rfcs/0008-repository-build-release.md#Security and privacy` (8036), `rfcs/0040-governance-lifecycle.md#Requirements` (43663), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 325017 | 360000 | 34983 |
| `harness` | `rfcs/0005-agent-harness.md` (172885), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 352579 | 360000 | 7421 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43761), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18742), `docs/engineering/rfc-summary.md` (11616), `docs/engineering/active-decisions.md` (147277) | 231790 | 360000 | 128210 |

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
| `rfcs/0005-agent-harness.md#Hooks` | 12315 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6182 |

Read-in-full total: 57624 chars | Budget: 360000 chars | Room: 302376 chars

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
| `docs/engineering/rfcs/0041-github-issue-governance-reference.md` | 28710 |
| `rfcs/0041-github-issue-governance.md#Requirements` | 39806 |

Read-in-full total: 73698 chars | Budget: 360000 chars | Room: 286302 chars
