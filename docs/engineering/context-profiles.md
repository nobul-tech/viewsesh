<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 353389 | 405000 | 51611 | none |
| `mission-commander` | 309233 | 450000 | 140767 | {brief}, {named} |
| `rfc-writer` | 570296 (max RFC) | 600000 | 29704 | {rfc}, {brief} |
| `rfc-reviewer` | 359780 (max RFC) | 360000 | 220 | {rfc} |
| `code-agent` | 359525 (max area) | 360000 | 475 | {area}, {brief} |
| `code-reviewer` | 49039 | 180000 | 130961 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55136 | 360000 | 304864 | {brief}, {named} |
| `issue-writer` | 75575 | 360000 | 284425 | {brief} |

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
| `docs/engineering/active-decisions.md` | 208332 |
| `docs/engineering/rfc-summary.md` | 12307 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 69044 |
| `rfcs/README.md` | 19550 |

Read-in-full total: 353389 chars | Budget: 405000 chars | Room: 51611 chars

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
| `docs/engineering/active-decisions.md` | 208332 |
| `docs/engineering/rfc-summary.md` | 12307 |
| `rfcs/0000-rfc-process.md` | 69044 |
| `rfcs/README.md` | 19550 |

Read-in-full total: 309233 chars | Budget: 450000 chars | Room: 140767 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 69044 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19550 |
| `docs/engineering/active-decisions.md` | 208332 |
| `docs/engineering/rfc-summary.md` | 12307 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 313626 | 600000 | 286374 |
| `rfcs/0001-architecture.md` | 389466 | 600000 | 210534 |
| `rfcs/0002-data-model-provenance-dedup.md` | 404186 | 600000 | 195814 |
| `rfcs/0003-ingest-adapters.md` | 347762 | 600000 | 252238 |
| `rfcs/0004-threat-model.md` | 391463 | 600000 | 208537 |
| `rfcs/0005-agent-harness.md` | 492803 | 600000 | 107197 |
| `rfcs/0006-exports-and-bates-numbering.md` | 330216 | 600000 | 269784 |
| `rfcs/0007-agent-attestation.md` | 405096 | 600000 | 194904 |
| `rfcs/0008-repository-build-release.md` | 570296 | 600000 | 29704 |
| `rfcs/0009-session-exports.md` | 363655 | 600000 | 236345 |
| `rfcs/0010-updates.md` | 365439 | 600000 | 234561 |
| `rfcs/0011-user-interface.md` | 371108 | 600000 | 228892 |
| `rfcs/0012-search.md` | 463754 | 600000 | 136246 |
| `rfcs/0013-application-files-and-logging.md` | 386989 | 600000 | 213011 |
| `rfcs/0014-harness-evaluation.md` | 443809 | 600000 | 156191 |
| `rfcs/0015-agentic-development.md` | 399084 | 600000 | 200916 |
| `rfcs/0016-change-delivery-lifecycle.md` | 408713 | 600000 | 191287 |
| `rfcs/0017-harness-engineering.md` | 352753 | 600000 | 247247 |
| `rfcs/0018-harness-claude-code.md` | 359403 | 600000 | 240597 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 363265 | 600000 | 236735 |
| `rfcs/0020-harness-antigravity.md` | 357520 | 600000 | 242480 |
| `rfcs/0021-developer-experience-and-releases.md` | 355774 | 600000 | 244226 |
| `rfcs/0022-api-policy-and-budgets.md` | 348058 | 600000 | 251942 |
| `rfcs/0023-harness-codex.md` | 353978 | 600000 | 246022 |
| `rfcs/0024-hook-required-context.md` | 337291 | 600000 | 262709 |
| `rfcs/0025-hook-area-context.md` | 334496 | 600000 | 265504 |
| `rfcs/0026-hook-dependency-check.md` | 332039 | 600000 | 267961 |
| `rfcs/0027-hook-credential-guard.md` | 332858 | 600000 | 267142 |
| `rfcs/0028-hook-corpus-guard.md` | 337471 | 600000 | 262529 |
| `rfcs/0029-hook-test-first.md` | 339443 | 600000 | 260557 |
| `rfcs/0030-hook-format-on-edit.md` | 329204 | 600000 | 270796 |
| `rfcs/0031-hook-lint-on-edit.md` | 329534 | 600000 | 270466 |
| `rfcs/0032-hook-decision-consistency.md` | 327939 | 600000 | 272061 |
| `rfcs/0033-hook-session-attestation.md` | 329817 | 600000 | 270183 |
| `rfcs/0034-hook-engineering-status.md` | 330714 | 600000 | 269286 |
| `rfcs/0035-hook-pr-preflight.md` | 331290 | 600000 | 268710 |
| `rfcs/0036-rfc-reader.md` | 342065 | 600000 | 257935 |
| `rfcs/0037-mcp-server.md` | 343503 | 600000 | 256497 |
| `rfcs/0038-tdd-and-verification.md` | 348906 | 600000 | 251094 |
| `rfcs/0040-governance-lifecycle.md` | 431844 | 600000 | 168156 |
| `rfcs/0041-github-issue-governance.md` | 382905 | 600000 | 217095 |
| `rfcs/0042-hook-issue-preflight.md` | 359979 | 600000 | 240021 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 481186 | 600000 | 118814 |
| `rfcs/0044-agent-types.md` | 338913 | 600000 | 261087 |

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
| `rfcs/0000-rfc-process.md` | 69044 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18789 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 103110 | 360000 | 256890 |
| `rfcs/0001-architecture.md` | 178950 | 360000 | 181050 |
| `rfcs/0002-data-model-provenance-dedup.md` | 193670 | 360000 | 166330 |
| `rfcs/0003-ingest-adapters.md` | 137246 | 360000 | 222754 |
| `rfcs/0004-threat-model.md` | 180947 | 360000 | 179053 |
| `rfcs/0005-agent-harness.md` | 282287 | 360000 | 77713 |
| `rfcs/0006-exports-and-bates-numbering.md` | 119700 | 360000 | 240300 |
| `rfcs/0007-agent-attestation.md` | 194580 | 360000 | 165420 |
| `rfcs/0008-repository-build-release.md` | 359780 | 360000 | 220 |
| `rfcs/0009-session-exports.md` | 153139 | 360000 | 206861 |
| `rfcs/0010-updates.md` | 154923 | 360000 | 205077 |
| `rfcs/0011-user-interface.md` | 160592 | 360000 | 199408 |
| `rfcs/0012-search.md` | 253238 | 360000 | 106762 |
| `rfcs/0013-application-files-and-logging.md` | 176473 | 360000 | 183527 |
| `rfcs/0014-harness-evaluation.md` | 233293 | 360000 | 126707 |
| `rfcs/0015-agentic-development.md` | 188568 | 360000 | 171432 |
| `rfcs/0016-change-delivery-lifecycle.md` | 198197 | 360000 | 161803 |
| `rfcs/0017-harness-engineering.md` | 142237 | 360000 | 217763 |
| `rfcs/0018-harness-claude-code.md` | 148887 | 360000 | 211113 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 152749 | 360000 | 207251 |
| `rfcs/0020-harness-antigravity.md` | 147004 | 360000 | 212996 |
| `rfcs/0021-developer-experience-and-releases.md` | 145258 | 360000 | 214742 |
| `rfcs/0022-api-policy-and-budgets.md` | 137542 | 360000 | 222458 |
| `rfcs/0023-harness-codex.md` | 143462 | 360000 | 216538 |
| `rfcs/0024-hook-required-context.md` | 126775 | 360000 | 233225 |
| `rfcs/0025-hook-area-context.md` | 123980 | 360000 | 236020 |
| `rfcs/0026-hook-dependency-check.md` | 121523 | 360000 | 238477 |
| `rfcs/0027-hook-credential-guard.md` | 122342 | 360000 | 237658 |
| `rfcs/0028-hook-corpus-guard.md` | 126955 | 360000 | 233045 |
| `rfcs/0029-hook-test-first.md` | 128927 | 360000 | 231073 |
| `rfcs/0030-hook-format-on-edit.md` | 118688 | 360000 | 241312 |
| `rfcs/0031-hook-lint-on-edit.md` | 119018 | 360000 | 240982 |
| `rfcs/0032-hook-decision-consistency.md` | 117423 | 360000 | 242577 |
| `rfcs/0033-hook-session-attestation.md` | 119301 | 360000 | 240699 |
| `rfcs/0034-hook-engineering-status.md` | 120198 | 360000 | 239802 |
| `rfcs/0035-hook-pr-preflight.md` | 120774 | 360000 | 239226 |
| `rfcs/0036-rfc-reader.md` | 131549 | 360000 | 228451 |
| `rfcs/0037-mcp-server.md` | 132987 | 360000 | 227013 |
| `rfcs/0038-tdd-and-verification.md` | 138390 | 360000 | 221610 |
| `rfcs/0040-governance-lifecycle.md` | 221328 | 360000 | 138672 |
| `rfcs/0041-github-issue-governance.md` | 172389 | 360000 | 187611 |
| `rfcs/0042-hook-issue-preflight.md` | 149463 | 360000 | 210537 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 270670 | 360000 | 89330 |
| `rfcs/0044-agent-types.md` | 128397 | 360000 | 231603 |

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
| `app-security` | `rfcs/0004-threat-model.md` (77837) | 77837 | 360000 | 282163 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57793), `rfcs/0041-github-issue-governance.md#Requirements` (41667) | 342299 | 360000 | 17701 |
| `harness` | `rfcs/0005-agent-harness.md` (179177), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359525 | 360000 | 475 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (69044), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19550), `docs/engineering/rfc-summary.md` (12307), `docs/engineering/active-decisions.md` (208332) | 319627 | 360000 | 40373 |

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
| `REVIEW.md` | 5594 |
| `agents/hard-rules.json` | 2570 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49039 chars | Budget: 180000 chars | Room: 130961 chars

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
| `docs/engineering/research-summary.md` | 6578 |

Read-in-full total: 6578 chars | Budget: 225000 chars | Room: 218422 chars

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
| `agents/rules/harness.md` | 6256 |

Read-in-full total: 55136 chars | Budget: 360000 chars | Room: 304864 chars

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
| `agents/skills/issue-writer/SKILL.md` | 5198 |
| `docs/engineering/rfcs/0041-github-issue-governance-reference.md` | 28710 |
| `rfcs/0041-github-issue-governance.md#Requirements` | 41667 |

Read-in-full total: 75575 chars | Budget: 360000 chars | Room: 284425 chars
