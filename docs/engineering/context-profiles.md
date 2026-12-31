<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 328287 | 405000 | 76713 | none |
| `mission-commander` | 284142 | 450000 | 165858 | {brief}, {named} |
| `rfc-writer` | 543472 (max RFC) | 600000 | 56528 | {rfc}, {brief} |
| `rfc-reviewer` | 355281 (max RFC) | 360000 | 4719 | {rfc} |
| `code-agent` | 350557 (max area) | 360000 | 9443 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7998 | 225000 | 217002 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 186168 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 66948 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 328287 chars | Budget: 405000 chars | Room: 76713 chars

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
| `docs/engineering/active-decisions.md` | 186168 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `rfcs/0000-rfc-process.md` | 66948 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 284142 chars | Budget: 450000 chars | Room: 165858 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 66948 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19059 |
| `docs/engineering/active-decisions.md` | 186168 |
| `docs/engineering/rfc-summary.md` | 11967 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 288535 | 600000 | 311465 |
| `rfcs/0001-architecture.md` | 364375 | 600000 | 235625 |
| `rfcs/0002-data-model-provenance-dedup.md` | 379095 | 600000 | 220905 |
| `rfcs/0003-ingest-adapters.md` | 322671 | 600000 | 277329 |
| `rfcs/0004-threat-model.md` | 366440 | 600000 | 233560 |
| `rfcs/0005-agent-harness.md` | 458744 | 600000 | 141256 |
| `rfcs/0006-exports-and-bates-numbering.md` | 305125 | 600000 | 294875 |
| `rfcs/0007-agent-attestation.md` | 380005 | 600000 | 219995 |
| `rfcs/0008-repository-build-release.md` | 543472 | 600000 | 56528 |
| `rfcs/0009-session-exports.md` | 338564 | 600000 | 261436 |
| `rfcs/0010-updates.md` | 340348 | 600000 | 259652 |
| `rfcs/0011-user-interface.md` | 346017 | 600000 | 253983 |
| `rfcs/0012-search.md` | 438663 | 600000 | 161337 |
| `rfcs/0013-application-files-and-logging.md` | 361898 | 600000 | 238102 |
| `rfcs/0014-harness-evaluation.md` | 418831 | 600000 | 181169 |
| `rfcs/0015-agentic-development.md` | 373993 | 600000 | 226007 |
| `rfcs/0016-change-delivery-lifecycle.md` | 383622 | 600000 | 216378 |
| `rfcs/0017-harness-engineering.md` | 327662 | 600000 | 272338 |
| `rfcs/0018-harness-claude-code.md` | 334769 | 600000 | 265231 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 338174 | 600000 | 261826 |
| `rfcs/0020-harness-antigravity.md` | 333079 | 600000 | 266921 |
| `rfcs/0021-developer-experience-and-releases.md` | 330683 | 600000 | 269317 |
| `rfcs/0022-api-policy-and-budgets.md` | 322967 | 600000 | 277033 |
| `rfcs/0023-harness-codex.md` | 328887 | 600000 | 271113 |
| `rfcs/0024-hook-required-context.md` | 312200 | 600000 | 287800 |
| `rfcs/0025-hook-area-context.md` | 309405 | 600000 | 290595 |
| `rfcs/0026-hook-dependency-check.md` | 306948 | 600000 | 293052 |
| `rfcs/0027-hook-credential-guard.md` | 307767 | 600000 | 292233 |
| `rfcs/0028-hook-corpus-guard.md` | 312380 | 600000 | 287620 |
| `rfcs/0029-hook-test-first.md` | 314352 | 600000 | 285648 |
| `rfcs/0030-hook-format-on-edit.md` | 304113 | 600000 | 295887 |
| `rfcs/0031-hook-lint-on-edit.md` | 304443 | 600000 | 295557 |
| `rfcs/0032-hook-decision-consistency.md` | 302848 | 600000 | 297152 |
| `rfcs/0033-hook-session-attestation.md` | 304726 | 600000 | 295274 |
| `rfcs/0034-hook-engineering-status.md` | 305623 | 600000 | 294377 |
| `rfcs/0035-hook-pr-preflight.md` | 306199 | 600000 | 293801 |
| `rfcs/0036-rfc-reader.md` | 316974 | 600000 | 283026 |
| `rfcs/0037-mcp-server.md` | 318412 | 600000 | 281588 |
| `rfcs/0038-tdd-and-verification.md` | 323815 | 600000 | 276185 |
| `rfcs/0040-governance-lifecycle.md` | 399621 | 600000 | 200379 |
| `rfcs/0041-github-issue-governance.md` | 355915 | 600000 | 244085 |
| `rfcs/0042-hook-issue-preflight.md` | 334888 | 600000 | 265112 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 456095 | 600000 | 143905 |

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
| `rfcs/0000-rfc-process.md` | 66948 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18781 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 14615 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 100344 | 360000 | 259656 |
| `rfcs/0001-architecture.md` | 176184 | 360000 | 183816 |
| `rfcs/0002-data-model-provenance-dedup.md` | 190904 | 360000 | 169096 |
| `rfcs/0003-ingest-adapters.md` | 134480 | 360000 | 225520 |
| `rfcs/0004-threat-model.md` | 178249 | 360000 | 181751 |
| `rfcs/0005-agent-harness.md` | 270553 | 360000 | 89447 |
| `rfcs/0006-exports-and-bates-numbering.md` | 116934 | 360000 | 243066 |
| `rfcs/0007-agent-attestation.md` | 191814 | 360000 | 168186 |
| `rfcs/0008-repository-build-release.md` | 355281 | 360000 | 4719 |
| `rfcs/0009-session-exports.md` | 150373 | 360000 | 209627 |
| `rfcs/0010-updates.md` | 152157 | 360000 | 207843 |
| `rfcs/0011-user-interface.md` | 157826 | 360000 | 202174 |
| `rfcs/0012-search.md` | 250472 | 360000 | 109528 |
| `rfcs/0013-application-files-and-logging.md` | 173707 | 360000 | 186293 |
| `rfcs/0014-harness-evaluation.md` | 230640 | 360000 | 129360 |
| `rfcs/0015-agentic-development.md` | 185802 | 360000 | 174198 |
| `rfcs/0016-change-delivery-lifecycle.md` | 195431 | 360000 | 164569 |
| `rfcs/0017-harness-engineering.md` | 139471 | 360000 | 220529 |
| `rfcs/0018-harness-claude-code.md` | 146578 | 360000 | 213422 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 149983 | 360000 | 210017 |
| `rfcs/0020-harness-antigravity.md` | 144888 | 360000 | 215112 |
| `rfcs/0021-developer-experience-and-releases.md` | 142492 | 360000 | 217508 |
| `rfcs/0022-api-policy-and-budgets.md` | 134776 | 360000 | 225224 |
| `rfcs/0023-harness-codex.md` | 140696 | 360000 | 219304 |
| `rfcs/0024-hook-required-context.md` | 124009 | 360000 | 235991 |
| `rfcs/0025-hook-area-context.md` | 121214 | 360000 | 238786 |
| `rfcs/0026-hook-dependency-check.md` | 118757 | 360000 | 241243 |
| `rfcs/0027-hook-credential-guard.md` | 119576 | 360000 | 240424 |
| `rfcs/0028-hook-corpus-guard.md` | 124189 | 360000 | 235811 |
| `rfcs/0029-hook-test-first.md` | 126161 | 360000 | 233839 |
| `rfcs/0030-hook-format-on-edit.md` | 115922 | 360000 | 244078 |
| `rfcs/0031-hook-lint-on-edit.md` | 116252 | 360000 | 243748 |
| `rfcs/0032-hook-decision-consistency.md` | 114657 | 360000 | 245343 |
| `rfcs/0033-hook-session-attestation.md` | 116535 | 360000 | 243465 |
| `rfcs/0034-hook-engineering-status.md` | 117432 | 360000 | 242568 |
| `rfcs/0035-hook-pr-preflight.md` | 118008 | 360000 | 241992 |
| `rfcs/0036-rfc-reader.md` | 128783 | 360000 | 231217 |
| `rfcs/0037-mcp-server.md` | 130221 | 360000 | 229779 |
| `rfcs/0038-tdd-and-verification.md` | 135624 | 360000 | 224376 |
| `rfcs/0040-governance-lifecycle.md` | 211430 | 360000 | 148570 |
| `rfcs/0041-github-issue-governance.md` | 167724 | 360000 | 192276 |
| `rfcs/0042-hook-issue-preflight.md` | 146697 | 360000 | 213303 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 267904 | 360000 | 92096 |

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
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57482) | 74714 | 360000 | 285286 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51813) | 51813 | 360000 | 308187 |
| `app-security` | `rfcs/0004-threat-model.md` (77905) | 77905 | 360000 | 282095 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (104650), `rfcs/0008-repository-build-release.md#Design` (116717), `rfcs/0008-repository-build-release.md#Security and privacy` (9184), `rfcs/0040-governance-lifecycle.md#Requirements` (52384), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 333522 | 360000 | 26478 |
| `harness` | `rfcs/0005-agent-harness.md` (170209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 350557 | 360000 | 9443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (66948), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19059), `docs/engineering/rfc-summary.md` (11967), `docs/engineering/active-decisions.md` (186168) | 294536 | 360000 | 65464 |

## code-reviewer

Context profile for independent review of code and harness changes against
base-commit rules, which leaves the change unchanged and writes only its own
findings.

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

Context profile for independent compliance verification against RFCs, settled
decisions, design principles, and failure-action rules, which leaves the change
unchanged and writes only its own findings.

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
| `docs/engineering/research-summary.md` | 7998 |

Read-in-full total: 7998 chars | Budget: 225000 chars | Room: 217002 chars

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
