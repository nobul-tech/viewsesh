<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 292796 | 405000 | 112204 | none |
| `mission-commander` | 249158 | 450000 | 200842 | {brief}, {named} |
| `rfc-writer` | 510007 (max RFC) | 600000 | 89993 | {rfc}, {brief} |
| `rfc-reviewer` | 354092 (max RFC) | 360000 | 5908 | {rfc} |
| `code-agent` | 349385 (max area) | 360000 | 10615 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 55062 | 360000 | 304938 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 151411 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `docs/engineering/agentic-development.md` | 43638 |
| `rfcs/0000-rfc-process.md` | 67301 |
| `rfcs/README.md` | 18834 |

Read-in-full total: 292796 chars | Budget: 405000 chars | Room: 112204 chars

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
| `docs/engineering/active-decisions.md` | 151411 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `rfcs/0000-rfc-process.md` | 67301 |
| `rfcs/README.md` | 18834 |

Read-in-full total: 249158 chars | Budget: 450000 chars | Room: 200842 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 67301 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18834 |
| `docs/engineering/active-decisions.md` | 151411 |
| `docs/engineering/rfc-summary.md` | 11612 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 253551 | 600000 | 346449 |
| `rfcs/0001-architecture.md` | 329504 | 600000 | 270496 |
| `rfcs/0002-data-model-provenance-dedup.md` | 344111 | 600000 | 255889 |
| `rfcs/0003-ingest-adapters.md` | 287687 | 600000 | 312313 |
| `rfcs/0004-threat-model.md` | 311281 | 600000 | 288719 |
| `rfcs/0005-agent-harness.md` | 423242 | 600000 | 176758 |
| `rfcs/0006-exports-and-bates-numbering.md` | 270141 | 600000 | 329859 |
| `rfcs/0007-agent-attestation.md` | 345021 | 600000 | 254979 |
| `rfcs/0008-repository-build-release.md` | 510007 | 600000 | 89993 |
| `rfcs/0009-session-exports.md` | 303580 | 600000 | 296420 |
| `rfcs/0010-updates.md` | 305364 | 600000 | 294636 |
| `rfcs/0011-user-interface.md` | 311087 | 600000 | 288913 |
| `rfcs/0012-search.md` | 403679 | 600000 | 196321 |
| `rfcs/0013-application-files-and-logging.md` | 326914 | 600000 | 273086 |
| `rfcs/0014-harness-evaluation.md` | 384549 | 600000 | 215451 |
| `rfcs/0015-agentic-development.md` | 337997 | 600000 | 262003 |
| `rfcs/0016-change-delivery-lifecycle.md` | 348783 | 600000 | 251217 |
| `rfcs/0017-harness-engineering.md` | 292678 | 600000 | 307322 |
| `rfcs/0018-harness-claude-code.md` | 299785 | 600000 | 300215 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 303190 | 600000 | 296810 |
| `rfcs/0020-harness-antigravity.md` | 298095 | 600000 | 301905 |
| `rfcs/0021-developer-experience-and-releases.md` | 295868 | 600000 | 304132 |
| `rfcs/0022-api-policy-and-budgets.md` | 287983 | 600000 | 312017 |
| `rfcs/0023-harness-codex.md` | 293903 | 600000 | 306097 |
| `rfcs/0024-hook-required-context.md` | 277216 | 600000 | 322784 |
| `rfcs/0025-hook-area-context.md` | 274421 | 600000 | 325579 |
| `rfcs/0026-hook-dependency-check.md` | 271964 | 600000 | 328036 |
| `rfcs/0027-hook-credential-guard.md` | 272783 | 600000 | 327217 |
| `rfcs/0028-hook-corpus-guard.md` | 277396 | 600000 | 322604 |
| `rfcs/0029-hook-test-first.md` | 279368 | 600000 | 320632 |
| `rfcs/0030-hook-format-on-edit.md` | 269129 | 600000 | 330871 |
| `rfcs/0031-hook-lint-on-edit.md` | 269459 | 600000 | 330541 |
| `rfcs/0032-hook-decision-consistency.md` | 267864 | 600000 | 332136 |
| `rfcs/0033-hook-session-attestation.md` | 269742 | 600000 | 330258 |
| `rfcs/0034-hook-engineering-status.md` | 270639 | 600000 | 329361 |
| `rfcs/0035-hook-pr-preflight.md` | 271215 | 600000 | 328785 |
| `rfcs/0036-rfc-reader.md` | 281990 | 600000 | 318010 |
| `rfcs/0037-mcp-server.md` | 283428 | 600000 | 316572 |
| `rfcs/0038-tdd-and-verification.md` | 288831 | 600000 | 311169 |
| `rfcs/0040-governance-lifecycle.md` | 364637 | 600000 | 235363 |
| `rfcs/0041-github-issue-governance.md` | 320931 | 600000 | 279069 |
| `rfcs/0042-hook-issue-preflight.md` | 299904 | 600000 | 300096 |

## rfc-reviewer

Lean orchestrator context profile for independent, subagent-orchestrated RFC
engineering review across Pass 0 and Passes 1 to 4, which writes only its own
review report.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `docs/methodology.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 67301 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18281 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 12054 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 97636 | 360000 | 262364 |
| `rfcs/0001-architecture.md` | 173589 | 360000 | 186411 |
| `rfcs/0002-data-model-provenance-dedup.md` | 188196 | 360000 | 171804 |
| `rfcs/0003-ingest-adapters.md` | 131772 | 360000 | 228228 |
| `rfcs/0004-threat-model.md` | 155366 | 360000 | 204634 |
| `rfcs/0005-agent-harness.md` | 267327 | 360000 | 92673 |
| `rfcs/0006-exports-and-bates-numbering.md` | 114226 | 360000 | 245774 |
| `rfcs/0007-agent-attestation.md` | 189106 | 360000 | 170894 |
| `rfcs/0008-repository-build-release.md` | 354092 | 360000 | 5908 |
| `rfcs/0009-session-exports.md` | 147665 | 360000 | 212335 |
| `rfcs/0010-updates.md` | 149449 | 360000 | 210551 |
| `rfcs/0011-user-interface.md` | 155172 | 360000 | 204828 |
| `rfcs/0012-search.md` | 247764 | 360000 | 112236 |
| `rfcs/0013-application-files-and-logging.md` | 170999 | 360000 | 189001 |
| `rfcs/0014-harness-evaluation.md` | 228634 | 360000 | 131366 |
| `rfcs/0015-agentic-development.md` | 182082 | 360000 | 177918 |
| `rfcs/0016-change-delivery-lifecycle.md` | 192868 | 360000 | 167132 |
| `rfcs/0017-harness-engineering.md` | 136763 | 360000 | 223237 |
| `rfcs/0018-harness-claude-code.md` | 143870 | 360000 | 216130 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 147275 | 360000 | 212725 |
| `rfcs/0020-harness-antigravity.md` | 142180 | 360000 | 217820 |
| `rfcs/0021-developer-experience-and-releases.md` | 139953 | 360000 | 220047 |
| `rfcs/0022-api-policy-and-budgets.md` | 132068 | 360000 | 227932 |
| `rfcs/0023-harness-codex.md` | 137988 | 360000 | 222012 |
| `rfcs/0024-hook-required-context.md` | 121301 | 360000 | 238699 |
| `rfcs/0025-hook-area-context.md` | 118506 | 360000 | 241494 |
| `rfcs/0026-hook-dependency-check.md` | 116049 | 360000 | 243951 |
| `rfcs/0027-hook-credential-guard.md` | 116868 | 360000 | 243132 |
| `rfcs/0028-hook-corpus-guard.md` | 121481 | 360000 | 238519 |
| `rfcs/0029-hook-test-first.md` | 123453 | 360000 | 236547 |
| `rfcs/0030-hook-format-on-edit.md` | 113214 | 360000 | 246786 |
| `rfcs/0031-hook-lint-on-edit.md` | 113544 | 360000 | 246456 |
| `rfcs/0032-hook-decision-consistency.md` | 111949 | 360000 | 248051 |
| `rfcs/0033-hook-session-attestation.md` | 113827 | 360000 | 246173 |
| `rfcs/0034-hook-engineering-status.md` | 114724 | 360000 | 245276 |
| `rfcs/0035-hook-pr-preflight.md` | 115300 | 360000 | 244700 |
| `rfcs/0036-rfc-reader.md` | 126075 | 360000 | 233925 |
| `rfcs/0037-mcp-server.md` | 127513 | 360000 | 232487 |
| `rfcs/0038-tdd-and-verification.md` | 132916 | 360000 | 227084 |
| `rfcs/0040-governance-lifecycle.md` | 208722 | 360000 | 151278 |
| `rfcs/0041-github-issue-governance.md` | 165016 | 360000 | 194984 |
| `rfcs/0042-hook-issue-preflight.md` | 143989 | 360000 | 216011 |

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
| `harness` | `rfcs/0005-agent-harness.md` (169691), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 349385 | 360000 | 10615 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (67301), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18834), `docs/engineering/rfc-summary.md` (11612), `docs/engineering/active-decisions.md` (151411) | 259552 | 360000 | 100448 |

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
| `rfcs/0005-agent-harness.md#Hooks` | 9753 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6182 |

Read-in-full total: 55062 chars | Budget: 360000 chars | Room: 304938 chars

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
