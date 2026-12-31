<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 270656 | 405000 | 134344 | none |
| `mission-commander` | 227018 | 450000 | 222982 | {brief}, {named} |
| `rfc-writer` | 487867 (max RFC) | 600000 | 112133 | {rfc}, {brief} |
| `rfc-reviewer` | 317388 (max RFC) | 360000 | 42612 | {rfc} |
| `code-agent` | 352588 (max area) | 360000 | 7412 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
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
| `docs/engineering/active-decisions.md` | 152868 |
| `docs/engineering/rfc-summary.md` | 11611 |
| `docs/engineering/agentic-development.md` | 43638 |
| `rfcs/0000-rfc-process.md` | 43763 |
| `rfcs/README.md` | 18776 |

Read-in-full total: 270656 chars | Budget: 405000 chars | Room: 134344 chars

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
| `docs/engineering/active-decisions.md` | 152868 |
| `docs/engineering/rfc-summary.md` | 11611 |
| `rfcs/0000-rfc-process.md` | 43763 |
| `rfcs/README.md` | 18776 |

Read-in-full total: 227018 chars | Budget: 450000 chars | Room: 222982 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43763 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18776 |
| `docs/engineering/active-decisions.md` | 152868 |
| `docs/engineering/rfc-summary.md` | 11611 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 231411 | 600000 | 368589 |
| `rfcs/0001-architecture.md` | 307364 | 600000 | 292636 |
| `rfcs/0002-data-model-provenance-dedup.md` | 321971 | 600000 | 278029 |
| `rfcs/0003-ingest-adapters.md` | 265547 | 600000 | 334453 |
| `rfcs/0004-threat-model.md` | 289141 | 600000 | 310859 |
| `rfcs/0005-agent-harness.md` | 404305 | 600000 | 195695 |
| `rfcs/0006-exports-and-bates-numbering.md` | 248001 | 600000 | 351999 |
| `rfcs/0007-agent-attestation.md` | 322881 | 600000 | 277119 |
| `rfcs/0008-repository-build-release.md` | 487867 | 600000 | 112133 |
| `rfcs/0009-session-exports.md` | 281440 | 600000 | 318560 |
| `rfcs/0010-updates.md` | 283224 | 600000 | 316776 |
| `rfcs/0011-user-interface.md` | 288947 | 600000 | 311053 |
| `rfcs/0012-search.md` | 381539 | 600000 | 218461 |
| `rfcs/0013-application-files-and-logging.md` | 304774 | 600000 | 295226 |
| `rfcs/0014-harness-evaluation.md` | 362409 | 600000 | 237591 |
| `rfcs/0015-agentic-development.md` | 315857 | 600000 | 284143 |
| `rfcs/0016-change-delivery-lifecycle.md` | 326643 | 600000 | 273357 |
| `rfcs/0017-harness-engineering.md` | 270538 | 600000 | 329462 |
| `rfcs/0018-harness-claude-code.md` | 277645 | 600000 | 322355 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 281050 | 600000 | 318950 |
| `rfcs/0020-harness-antigravity.md` | 275955 | 600000 | 324045 |
| `rfcs/0021-developer-experience-and-releases.md` | 273728 | 600000 | 326272 |
| `rfcs/0022-api-policy-and-budgets.md` | 265843 | 600000 | 334157 |
| `rfcs/0023-harness-codex.md` | 271763 | 600000 | 328237 |
| `rfcs/0024-hook-required-context.md` | 255076 | 600000 | 344924 |
| `rfcs/0025-hook-area-context.md` | 252281 | 600000 | 347719 |
| `rfcs/0026-hook-dependency-check.md` | 249824 | 600000 | 350176 |
| `rfcs/0027-hook-credential-guard.md` | 250643 | 600000 | 349357 |
| `rfcs/0028-hook-corpus-guard.md` | 255256 | 600000 | 344744 |
| `rfcs/0029-hook-test-first.md` | 257228 | 600000 | 342772 |
| `rfcs/0030-hook-format-on-edit.md` | 246989 | 600000 | 353011 |
| `rfcs/0031-hook-lint-on-edit.md` | 247319 | 600000 | 352681 |
| `rfcs/0032-hook-decision-consistency.md` | 245724 | 600000 | 354276 |
| `rfcs/0033-hook-session-attestation.md` | 247602 | 600000 | 352398 |
| `rfcs/0034-hook-engineering-status.md` | 248499 | 600000 | 351501 |
| `rfcs/0035-hook-pr-preflight.md` | 249075 | 600000 | 350925 |
| `rfcs/0036-rfc-reader.md` | 259850 | 600000 | 340150 |
| `rfcs/0037-mcp-server.md` | 261288 | 600000 | 338712 |
| `rfcs/0038-tdd-and-verification.md` | 266691 | 600000 | 333309 |
| `rfcs/0040-governance-lifecycle.md` | 342497 | 600000 | 257503 |
| `rfcs/0041-github-issue-governance.md` | 298791 | 600000 | 301209 |
| `rfcs/0042-hook-issue-preflight.md` | 277764 | 600000 | 322236 |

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
| `rfcs/0000-rfc-process.md` | 43763 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 60932 | 360000 | 299068 |
| `rfcs/0001-architecture.md` | 136885 | 360000 | 223115 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151492 | 360000 | 208508 |
| `rfcs/0003-ingest-adapters.md` | 95068 | 360000 | 264932 |
| `rfcs/0004-threat-model.md` | 118662 | 360000 | 241338 |
| `rfcs/0005-agent-harness.md` | 233826 | 360000 | 126174 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77522 | 360000 | 282478 |
| `rfcs/0007-agent-attestation.md` | 152402 | 360000 | 207598 |
| `rfcs/0008-repository-build-release.md` | 317388 | 360000 | 42612 |
| `rfcs/0009-session-exports.md` | 110961 | 360000 | 249039 |
| `rfcs/0010-updates.md` | 112745 | 360000 | 247255 |
| `rfcs/0011-user-interface.md` | 118468 | 360000 | 241532 |
| `rfcs/0012-search.md` | 211060 | 360000 | 148940 |
| `rfcs/0013-application-files-and-logging.md` | 134295 | 360000 | 225705 |
| `rfcs/0014-harness-evaluation.md` | 191930 | 360000 | 168070 |
| `rfcs/0015-agentic-development.md` | 145378 | 360000 | 214622 |
| `rfcs/0016-change-delivery-lifecycle.md` | 156164 | 360000 | 203836 |
| `rfcs/0017-harness-engineering.md` | 100059 | 360000 | 259941 |
| `rfcs/0018-harness-claude-code.md` | 107166 | 360000 | 252834 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110571 | 360000 | 249429 |
| `rfcs/0020-harness-antigravity.md` | 105476 | 360000 | 254524 |
| `rfcs/0021-developer-experience-and-releases.md` | 103249 | 360000 | 256751 |
| `rfcs/0022-api-policy-and-budgets.md` | 95364 | 360000 | 264636 |
| `rfcs/0023-harness-codex.md` | 101284 | 360000 | 258716 |
| `rfcs/0024-hook-required-context.md` | 84597 | 360000 | 275403 |
| `rfcs/0025-hook-area-context.md` | 81802 | 360000 | 278198 |
| `rfcs/0026-hook-dependency-check.md` | 79345 | 360000 | 280655 |
| `rfcs/0027-hook-credential-guard.md` | 80164 | 360000 | 279836 |
| `rfcs/0028-hook-corpus-guard.md` | 84777 | 360000 | 275223 |
| `rfcs/0029-hook-test-first.md` | 86749 | 360000 | 273251 |
| `rfcs/0030-hook-format-on-edit.md` | 76510 | 360000 | 283490 |
| `rfcs/0031-hook-lint-on-edit.md` | 76840 | 360000 | 283160 |
| `rfcs/0032-hook-decision-consistency.md` | 75245 | 360000 | 284755 |
| `rfcs/0033-hook-session-attestation.md` | 77123 | 360000 | 282877 |
| `rfcs/0034-hook-engineering-status.md` | 78020 | 360000 | 281980 |
| `rfcs/0035-hook-pr-preflight.md` | 78596 | 360000 | 281404 |
| `rfcs/0036-rfc-reader.md` | 89371 | 360000 | 270629 |
| `rfcs/0037-mcp-server.md` | 90809 | 360000 | 269191 |
| `rfcs/0038-tdd-and-verification.md` | 96212 | 360000 | 263788 |
| `rfcs/0040-governance-lifecycle.md` | 172018 | 360000 | 187982 |
| `rfcs/0041-github-issue-governance.md` | 128312 | 360000 | 231688 |
| `rfcs/0042-hook-issue-preflight.md` | 107285 | 360000 | 252715 |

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
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43763), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18776), `docs/engineering/rfc-summary.md` (11611), `docs/engineering/active-decisions.md` (152868) | 237412 | 360000 | 122588 |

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
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49006 chars | Budget: 180000 chars | Room: 130994 chars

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
