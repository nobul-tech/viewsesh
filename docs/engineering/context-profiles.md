<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 273578 | 405000 | 131422 | none |
| `mission-commander` | 230189 | 450000 | 219811 | {brief}, {named} |
| `rfc-writer` | 491038 (max RFC) | 600000 | 108962 | {rfc}, {brief} |
| `rfc-reviewer` | 324025 (max RFC) | 360000 | 35975 | {rfc} |
| `code-agent` | 356852 (max area) | 360000 | 3148 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 149388 |
| `docs/engineering/rfc-summary.md` | 11617 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 50384 |
| `rfcs/README.md` | 18800 |

Read-in-full total: 273578 chars | Budget: 405000 chars | Room: 131422 chars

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
| `docs/engineering/active-decisions.md` | 149388 |
| `docs/engineering/rfc-summary.md` | 11617 |
| `rfcs/0000-rfc-process.md` | 50384 |
| `rfcs/README.md` | 18800 |

Read-in-full total: 230189 chars | Budget: 450000 chars | Room: 219811 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 50384 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18800 |
| `docs/engineering/active-decisions.md` | 149388 |
| `docs/engineering/rfc-summary.md` | 11617 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 234582 | 600000 | 365418 |
| `rfcs/0001-architecture.md` | 310535 | 600000 | 289465 |
| `rfcs/0002-data-model-provenance-dedup.md` | 325142 | 600000 | 274858 |
| `rfcs/0003-ingest-adapters.md` | 268718 | 600000 | 331282 |
| `rfcs/0004-threat-model.md` | 292312 | 600000 | 307688 |
| `rfcs/0005-agent-harness.md` | 411740 | 600000 | 188260 |
| `rfcs/0006-exports-and-bates-numbering.md` | 251172 | 600000 | 348828 |
| `rfcs/0007-agent-attestation.md` | 326052 | 600000 | 273948 |
| `rfcs/0008-repository-build-release.md` | 491038 | 600000 | 108962 |
| `rfcs/0009-session-exports.md` | 284611 | 600000 | 315389 |
| `rfcs/0010-updates.md` | 286395 | 600000 | 313605 |
| `rfcs/0011-user-interface.md` | 292118 | 600000 | 307882 |
| `rfcs/0012-search.md` | 384710 | 600000 | 215290 |
| `rfcs/0013-application-files-and-logging.md` | 307945 | 600000 | 292055 |
| `rfcs/0014-harness-evaluation.md` | 365580 | 600000 | 234420 |
| `rfcs/0015-agentic-development.md` | 319028 | 600000 | 280972 |
| `rfcs/0016-change-delivery-lifecycle.md` | 329814 | 600000 | 270186 |
| `rfcs/0017-harness-engineering.md` | 273709 | 600000 | 326291 |
| `rfcs/0018-harness-claude-code.md` | 280816 | 600000 | 319184 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 284221 | 600000 | 315779 |
| `rfcs/0020-harness-antigravity.md` | 279126 | 600000 | 320874 |
| `rfcs/0021-developer-experience-and-releases.md` | 276899 | 600000 | 323101 |
| `rfcs/0022-api-policy-and-budgets.md` | 269014 | 600000 | 330986 |
| `rfcs/0023-harness-codex.md` | 274934 | 600000 | 325066 |
| `rfcs/0024-hook-required-context.md` | 258247 | 600000 | 341753 |
| `rfcs/0025-hook-area-context.md` | 255452 | 600000 | 344548 |
| `rfcs/0026-hook-dependency-check.md` | 252995 | 600000 | 347005 |
| `rfcs/0027-hook-credential-guard.md` | 253814 | 600000 | 346186 |
| `rfcs/0028-hook-corpus-guard.md` | 258427 | 600000 | 341573 |
| `rfcs/0029-hook-test-first.md` | 260399 | 600000 | 339601 |
| `rfcs/0030-hook-format-on-edit.md` | 250160 | 600000 | 349840 |
| `rfcs/0031-hook-lint-on-edit.md` | 250490 | 600000 | 349510 |
| `rfcs/0032-hook-decision-consistency.md` | 248895 | 600000 | 351105 |
| `rfcs/0033-hook-session-attestation.md` | 250773 | 600000 | 349227 |
| `rfcs/0034-hook-engineering-status.md` | 251670 | 600000 | 348330 |
| `rfcs/0035-hook-pr-preflight.md` | 252246 | 600000 | 347754 |
| `rfcs/0036-rfc-reader.md` | 263021 | 600000 | 336979 |
| `rfcs/0037-mcp-server.md` | 264459 | 600000 | 335541 |
| `rfcs/0038-tdd-and-verification.md` | 269862 | 600000 | 330138 |
| `rfcs/0040-governance-lifecycle.md` | 332396 | 600000 | 267604 |
| `rfcs/0041-github-issue-governance.md` | 301962 | 600000 | 298038 |
| `rfcs/0042-hook-issue-preflight.md` | 280935 | 600000 | 319065 |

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
| `rfcs/0000-rfc-process.md` | 50384 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17185 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 67569 | 360000 | 292431 |
| `rfcs/0001-architecture.md` | 143522 | 360000 | 216478 |
| `rfcs/0002-data-model-provenance-dedup.md` | 158129 | 360000 | 201871 |
| `rfcs/0003-ingest-adapters.md` | 101705 | 360000 | 258295 |
| `rfcs/0004-threat-model.md` | 125299 | 360000 | 234701 |
| `rfcs/0005-agent-harness.md` | 244727 | 360000 | 115273 |
| `rfcs/0006-exports-and-bates-numbering.md` | 84159 | 360000 | 275841 |
| `rfcs/0007-agent-attestation.md` | 159039 | 360000 | 200961 |
| `rfcs/0008-repository-build-release.md` | 324025 | 360000 | 35975 |
| `rfcs/0009-session-exports.md` | 117598 | 360000 | 242402 |
| `rfcs/0010-updates.md` | 119382 | 360000 | 240618 |
| `rfcs/0011-user-interface.md` | 125105 | 360000 | 234895 |
| `rfcs/0012-search.md` | 217697 | 360000 | 142303 |
| `rfcs/0013-application-files-and-logging.md` | 140932 | 360000 | 219068 |
| `rfcs/0014-harness-evaluation.md` | 198567 | 360000 | 161433 |
| `rfcs/0015-agentic-development.md` | 152015 | 360000 | 207985 |
| `rfcs/0016-change-delivery-lifecycle.md` | 162801 | 360000 | 197199 |
| `rfcs/0017-harness-engineering.md` | 106696 | 360000 | 253304 |
| `rfcs/0018-harness-claude-code.md` | 113803 | 360000 | 246197 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 117208 | 360000 | 242792 |
| `rfcs/0020-harness-antigravity.md` | 112113 | 360000 | 247887 |
| `rfcs/0021-developer-experience-and-releases.md` | 109886 | 360000 | 250114 |
| `rfcs/0022-api-policy-and-budgets.md` | 102001 | 360000 | 257999 |
| `rfcs/0023-harness-codex.md` | 107921 | 360000 | 252079 |
| `rfcs/0024-hook-required-context.md` | 91234 | 360000 | 268766 |
| `rfcs/0025-hook-area-context.md` | 88439 | 360000 | 271561 |
| `rfcs/0026-hook-dependency-check.md` | 85982 | 360000 | 274018 |
| `rfcs/0027-hook-credential-guard.md` | 86801 | 360000 | 273199 |
| `rfcs/0028-hook-corpus-guard.md` | 91414 | 360000 | 268586 |
| `rfcs/0029-hook-test-first.md` | 93386 | 360000 | 266614 |
| `rfcs/0030-hook-format-on-edit.md` | 83147 | 360000 | 276853 |
| `rfcs/0031-hook-lint-on-edit.md` | 83477 | 360000 | 276523 |
| `rfcs/0032-hook-decision-consistency.md` | 81882 | 360000 | 278118 |
| `rfcs/0033-hook-session-attestation.md` | 83760 | 360000 | 276240 |
| `rfcs/0034-hook-engineering-status.md` | 84657 | 360000 | 275343 |
| `rfcs/0035-hook-pr-preflight.md` | 85233 | 360000 | 274767 |
| `rfcs/0036-rfc-reader.md` | 96008 | 360000 | 263992 |
| `rfcs/0037-mcp-server.md` | 97446 | 360000 | 262554 |
| `rfcs/0038-tdd-and-verification.md` | 102849 | 360000 | 257151 |
| `rfcs/0040-governance-lifecycle.md` | 165383 | 360000 | 194617 |
| `rfcs/0041-github-issue-governance.md` | 134949 | 360000 | 225051 |
| `rfcs/0042-hook-issue-preflight.md` | 113922 | 360000 | 246078 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (141823), `rfcs/0008-repository-build-release.md#Security and privacy` (8036), `rfcs/0040-governance-lifecycle.md#Requirements` (43663), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 325021 | 360000 | 34979 |
| `harness` | `rfcs/0005-agent-harness.md` (177158), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 356852 | 360000 | 3148 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (50384), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18800), `docs/engineering/rfc-summary.md` (11617), `docs/engineering/active-decisions.md` (149388) | 240583 | 360000 | 119417 |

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
