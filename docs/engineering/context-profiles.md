<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 268139 | 405000 | 136861 | none |
| `mission-commander` | 224750 | 450000 | 225250 | {brief}, {named} |
| `rfc-writer` | 485599 (max RFC) | 600000 | 114401 | {rfc}, {brief} |
| `rfc-reviewer` | 317383 (max RFC) | 360000 | 42617 | {rfc} |
| `code-agent` | 352588 (max area) | 360000 | 7412 | {area}, {brief} |
| `code-reviewer` | 48962 | 180000 | 131038 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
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
| `docs/engineering/active-decisions.md` | 150605 |
| `docs/engineering/rfc-summary.md` | 11611 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43758 |
| `rfcs/README.md` | 18776 |

Read-in-full total: 268139 chars | Budget: 405000 chars | Room: 136861 chars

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
| `docs/engineering/active-decisions.md` | 150605 |
| `docs/engineering/rfc-summary.md` | 11611 |
| `rfcs/0000-rfc-process.md` | 43758 |
| `rfcs/README.md` | 18776 |

Read-in-full total: 224750 chars | Budget: 450000 chars | Room: 225250 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43758 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18776 |
| `docs/engineering/active-decisions.md` | 150605 |
| `docs/engineering/rfc-summary.md` | 11611 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 229143 | 600000 | 370857 |
| `rfcs/0001-architecture.md` | 305096 | 600000 | 294904 |
| `rfcs/0002-data-model-provenance-dedup.md` | 319703 | 600000 | 280297 |
| `rfcs/0003-ingest-adapters.md` | 263279 | 600000 | 336721 |
| `rfcs/0004-threat-model.md` | 286873 | 600000 | 313127 |
| `rfcs/0005-agent-harness.md` | 402037 | 600000 | 197963 |
| `rfcs/0006-exports-and-bates-numbering.md` | 245733 | 600000 | 354267 |
| `rfcs/0007-agent-attestation.md` | 320613 | 600000 | 279387 |
| `rfcs/0008-repository-build-release.md` | 485599 | 600000 | 114401 |
| `rfcs/0009-session-exports.md` | 279172 | 600000 | 320828 |
| `rfcs/0010-updates.md` | 280956 | 600000 | 319044 |
| `rfcs/0011-user-interface.md` | 286679 | 600000 | 313321 |
| `rfcs/0012-search.md` | 379271 | 600000 | 220729 |
| `rfcs/0013-application-files-and-logging.md` | 302506 | 600000 | 297494 |
| `rfcs/0014-harness-evaluation.md` | 360141 | 600000 | 239859 |
| `rfcs/0015-agentic-development.md` | 313589 | 600000 | 286411 |
| `rfcs/0016-change-delivery-lifecycle.md` | 324375 | 600000 | 275625 |
| `rfcs/0017-harness-engineering.md` | 268270 | 600000 | 331730 |
| `rfcs/0018-harness-claude-code.md` | 275377 | 600000 | 324623 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 278782 | 600000 | 321218 |
| `rfcs/0020-harness-antigravity.md` | 273687 | 600000 | 326313 |
| `rfcs/0021-developer-experience-and-releases.md` | 271460 | 600000 | 328540 |
| `rfcs/0022-api-policy-and-budgets.md` | 263575 | 600000 | 336425 |
| `rfcs/0023-harness-codex.md` | 269495 | 600000 | 330505 |
| `rfcs/0024-hook-required-context.md` | 252808 | 600000 | 347192 |
| `rfcs/0025-hook-area-context.md` | 250013 | 600000 | 349987 |
| `rfcs/0026-hook-dependency-check.md` | 247556 | 600000 | 352444 |
| `rfcs/0027-hook-credential-guard.md` | 248375 | 600000 | 351625 |
| `rfcs/0028-hook-corpus-guard.md` | 252988 | 600000 | 347012 |
| `rfcs/0029-hook-test-first.md` | 254960 | 600000 | 345040 |
| `rfcs/0030-hook-format-on-edit.md` | 244721 | 600000 | 355279 |
| `rfcs/0031-hook-lint-on-edit.md` | 245051 | 600000 | 354949 |
| `rfcs/0032-hook-decision-consistency.md` | 243456 | 600000 | 356544 |
| `rfcs/0033-hook-session-attestation.md` | 245334 | 600000 | 354666 |
| `rfcs/0034-hook-engineering-status.md` | 246231 | 600000 | 353769 |
| `rfcs/0035-hook-pr-preflight.md` | 246807 | 600000 | 353193 |
| `rfcs/0036-rfc-reader.md` | 257582 | 600000 | 342418 |
| `rfcs/0037-mcp-server.md` | 259020 | 600000 | 340980 |
| `rfcs/0038-tdd-and-verification.md` | 264423 | 600000 | 335577 |
| `rfcs/0040-governance-lifecycle.md` | 340229 | 600000 | 259771 |
| `rfcs/0041-github-issue-governance.md` | 296523 | 600000 | 303477 |
| `rfcs/0042-hook-issue-preflight.md` | 275496 | 600000 | 324504 |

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
| `rfcs/0000-rfc-process.md` | 43758 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 60927 | 360000 | 299073 |
| `rfcs/0001-architecture.md` | 136880 | 360000 | 223120 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151487 | 360000 | 208513 |
| `rfcs/0003-ingest-adapters.md` | 95063 | 360000 | 264937 |
| `rfcs/0004-threat-model.md` | 118657 | 360000 | 241343 |
| `rfcs/0005-agent-harness.md` | 233821 | 360000 | 126179 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77517 | 360000 | 282483 |
| `rfcs/0007-agent-attestation.md` | 152397 | 360000 | 207603 |
| `rfcs/0008-repository-build-release.md` | 317383 | 360000 | 42617 |
| `rfcs/0009-session-exports.md` | 110956 | 360000 | 249044 |
| `rfcs/0010-updates.md` | 112740 | 360000 | 247260 |
| `rfcs/0011-user-interface.md` | 118463 | 360000 | 241537 |
| `rfcs/0012-search.md` | 211055 | 360000 | 148945 |
| `rfcs/0013-application-files-and-logging.md` | 134290 | 360000 | 225710 |
| `rfcs/0014-harness-evaluation.md` | 191925 | 360000 | 168075 |
| `rfcs/0015-agentic-development.md` | 145373 | 360000 | 214627 |
| `rfcs/0016-change-delivery-lifecycle.md` | 156159 | 360000 | 203841 |
| `rfcs/0017-harness-engineering.md` | 100054 | 360000 | 259946 |
| `rfcs/0018-harness-claude-code.md` | 107161 | 360000 | 252839 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110566 | 360000 | 249434 |
| `rfcs/0020-harness-antigravity.md` | 105471 | 360000 | 254529 |
| `rfcs/0021-developer-experience-and-releases.md` | 103244 | 360000 | 256756 |
| `rfcs/0022-api-policy-and-budgets.md` | 95359 | 360000 | 264641 |
| `rfcs/0023-harness-codex.md` | 101279 | 360000 | 258721 |
| `rfcs/0024-hook-required-context.md` | 84592 | 360000 | 275408 |
| `rfcs/0025-hook-area-context.md` | 81797 | 360000 | 278203 |
| `rfcs/0026-hook-dependency-check.md` | 79340 | 360000 | 280660 |
| `rfcs/0027-hook-credential-guard.md` | 80159 | 360000 | 279841 |
| `rfcs/0028-hook-corpus-guard.md` | 84772 | 360000 | 275228 |
| `rfcs/0029-hook-test-first.md` | 86744 | 360000 | 273256 |
| `rfcs/0030-hook-format-on-edit.md` | 76505 | 360000 | 283495 |
| `rfcs/0031-hook-lint-on-edit.md` | 76835 | 360000 | 283165 |
| `rfcs/0032-hook-decision-consistency.md` | 75240 | 360000 | 284760 |
| `rfcs/0033-hook-session-attestation.md` | 77118 | 360000 | 282882 |
| `rfcs/0034-hook-engineering-status.md` | 78015 | 360000 | 281985 |
| `rfcs/0035-hook-pr-preflight.md` | 78591 | 360000 | 281409 |
| `rfcs/0036-rfc-reader.md` | 89366 | 360000 | 270634 |
| `rfcs/0037-mcp-server.md` | 90804 | 360000 | 269196 |
| `rfcs/0038-tdd-and-verification.md` | 96207 | 360000 | 263793 |
| `rfcs/0040-governance-lifecycle.md` | 172013 | 360000 | 187987 |
| `rfcs/0041-github-issue-governance.md` | 128307 | 360000 | 231693 |
| `rfcs/0042-hook-issue-preflight.md` | 107280 | 360000 | 252720 |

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
| `app-security` | `rfcs/0004-threat-model.md` (57730) | 57730 | 360000 | 302270 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (141823), `rfcs/0008-repository-build-release.md#Security and privacy` (8036), `rfcs/0040-governance-lifecycle.md#Requirements` (52384), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 333742 | 360000 | 26258 |
| `harness` | `rfcs/0005-agent-harness.md` (172894), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 352588 | 360000 | 7412 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43758), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18776), `docs/engineering/rfc-summary.md` (11611), `docs/engineering/active-decisions.md` (150605) | 235144 | 360000 | 124856 |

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

## compliance-verifier

Context profile for independent read-only compliance verification against RFCs,
settled decisions, design principles, and failure-action rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/engineering/active-decisions.md`, `docs/decisions.md`,
  `rfcs/README.md`, `docs/engineering/rfc-summary.md`,
  `rfcs/0000-rfc-process.md`, `docs/methodology.md`.

Read-in-full total: 0 chars | Budget: 240000 chars | Room: 240000 chars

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
