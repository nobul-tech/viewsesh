<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 353195 | 405000 | 51805 | none |
| `mission-commander` | 309039 | 450000 | 140961 | {brief}, {named} |
| `rfc-writer` | 570102 (max RFC) | 600000 | 29898 | {rfc}, {brief} |
| `rfc-reviewer` | 358953 (max RFC) | 360000 | 1047 | {rfc} |
| `code-agent` | 359557 (max area) | 360000 | 443 | {area}, {brief} |
| `code-reviewer` | 49039 | 180000 | 130961 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55136 | 360000 | 304864 | {brief}, {named} |
| `issue-writer` | 76371 | 360000 | 283629 | {brief} |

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
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12307 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 68217 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 353195 chars | Budget: 405000 chars | Room: 51805 chars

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
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12307 |
| `rfcs/0000-rfc-process.md` | 68217 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 309039 chars | Budget: 450000 chars | Room: 140961 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68217 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12307 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 313432 | 600000 | 286568 |
| `rfcs/0001-architecture.md` | 389272 | 600000 | 210728 |
| `rfcs/0002-data-model-provenance-dedup.md` | 403992 | 600000 | 196008 |
| `rfcs/0003-ingest-adapters.md` | 347568 | 600000 | 252432 |
| `rfcs/0004-threat-model.md` | 391269 | 600000 | 208731 |
| `rfcs/0005-agent-harness.md` | 492641 | 600000 | 107359 |
| `rfcs/0006-exports-and-bates-numbering.md` | 330022 | 600000 | 269978 |
| `rfcs/0007-agent-attestation.md` | 404902 | 600000 | 195098 |
| `rfcs/0008-repository-build-release.md` | 570102 | 600000 | 29898 |
| `rfcs/0009-session-exports.md` | 363461 | 600000 | 236539 |
| `rfcs/0010-updates.md` | 365245 | 600000 | 234755 |
| `rfcs/0011-user-interface.md` | 370914 | 600000 | 229086 |
| `rfcs/0012-search.md` | 463560 | 600000 | 136440 |
| `rfcs/0013-application-files-and-logging.md` | 386795 | 600000 | 213205 |
| `rfcs/0014-harness-evaluation.md` | 443615 | 600000 | 156385 |
| `rfcs/0015-agentic-development.md` | 398890 | 600000 | 201110 |
| `rfcs/0016-change-delivery-lifecycle.md` | 408519 | 600000 | 191481 |
| `rfcs/0017-harness-engineering.md` | 352559 | 600000 | 247441 |
| `rfcs/0018-harness-claude-code.md` | 359274 | 600000 | 240726 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 363071 | 600000 | 236929 |
| `rfcs/0020-harness-antigravity.md` | 357485 | 600000 | 242515 |
| `rfcs/0021-developer-experience-and-releases.md` | 355580 | 600000 | 244420 |
| `rfcs/0022-api-policy-and-budgets.md` | 347864 | 600000 | 252136 |
| `rfcs/0023-harness-codex.md` | 353784 | 600000 | 246216 |
| `rfcs/0024-hook-required-context.md` | 337097 | 600000 | 262903 |
| `rfcs/0025-hook-area-context.md` | 334302 | 600000 | 265698 |
| `rfcs/0026-hook-dependency-check.md` | 331845 | 600000 | 268155 |
| `rfcs/0027-hook-credential-guard.md` | 332664 | 600000 | 267336 |
| `rfcs/0028-hook-corpus-guard.md` | 337277 | 600000 | 262723 |
| `rfcs/0029-hook-test-first.md` | 339249 | 600000 | 260751 |
| `rfcs/0030-hook-format-on-edit.md` | 329010 | 600000 | 270990 |
| `rfcs/0031-hook-lint-on-edit.md` | 329340 | 600000 | 270660 |
| `rfcs/0032-hook-decision-consistency.md` | 327745 | 600000 | 272255 |
| `rfcs/0033-hook-session-attestation.md` | 329623 | 600000 | 270377 |
| `rfcs/0034-hook-engineering-status.md` | 330520 | 600000 | 269480 |
| `rfcs/0035-hook-pr-preflight.md` | 331096 | 600000 | 268904 |
| `rfcs/0036-rfc-reader.md` | 341871 | 600000 | 258129 |
| `rfcs/0037-mcp-server.md` | 343309 | 600000 | 256691 |
| `rfcs/0038-tdd-and-verification.md` | 348712 | 600000 | 251288 |
| `rfcs/0040-governance-lifecycle.md` | 431650 | 600000 | 168350 |
| `rfcs/0041-github-issue-governance.md` | 384078 | 600000 | 215922 |
| `rfcs/0042-hook-issue-preflight.md` | 359785 | 600000 | 240215 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 480992 | 600000 | 119008 |
| `rfcs/0044-agent-types.md` | 339267 | 600000 | 260733 |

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
| `rfcs/0000-rfc-process.md` | 68217 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18789 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102283 | 360000 | 257717 |
| `rfcs/0001-architecture.md` | 178123 | 360000 | 181877 |
| `rfcs/0002-data-model-provenance-dedup.md` | 192843 | 360000 | 167157 |
| `rfcs/0003-ingest-adapters.md` | 136419 | 360000 | 223581 |
| `rfcs/0004-threat-model.md` | 180120 | 360000 | 179880 |
| `rfcs/0005-agent-harness.md` | 281492 | 360000 | 78508 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118873 | 360000 | 241127 |
| `rfcs/0007-agent-attestation.md` | 193753 | 360000 | 166247 |
| `rfcs/0008-repository-build-release.md` | 358953 | 360000 | 1047 |
| `rfcs/0009-session-exports.md` | 152312 | 360000 | 207688 |
| `rfcs/0010-updates.md` | 154096 | 360000 | 205904 |
| `rfcs/0011-user-interface.md` | 159765 | 360000 | 200235 |
| `rfcs/0012-search.md` | 252411 | 360000 | 107589 |
| `rfcs/0013-application-files-and-logging.md` | 175646 | 360000 | 184354 |
| `rfcs/0014-harness-evaluation.md` | 232466 | 360000 | 127534 |
| `rfcs/0015-agentic-development.md` | 187741 | 360000 | 172259 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197370 | 360000 | 162630 |
| `rfcs/0017-harness-engineering.md` | 141410 | 360000 | 218590 |
| `rfcs/0018-harness-claude-code.md` | 148125 | 360000 | 211875 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 151922 | 360000 | 208078 |
| `rfcs/0020-harness-antigravity.md` | 146336 | 360000 | 213664 |
| `rfcs/0021-developer-experience-and-releases.md` | 144431 | 360000 | 215569 |
| `rfcs/0022-api-policy-and-budgets.md` | 136715 | 360000 | 223285 |
| `rfcs/0023-harness-codex.md` | 142635 | 360000 | 217365 |
| `rfcs/0024-hook-required-context.md` | 125948 | 360000 | 234052 |
| `rfcs/0025-hook-area-context.md` | 123153 | 360000 | 236847 |
| `rfcs/0026-hook-dependency-check.md` | 120696 | 360000 | 239304 |
| `rfcs/0027-hook-credential-guard.md` | 121515 | 360000 | 238485 |
| `rfcs/0028-hook-corpus-guard.md` | 126128 | 360000 | 233872 |
| `rfcs/0029-hook-test-first.md` | 128100 | 360000 | 231900 |
| `rfcs/0030-hook-format-on-edit.md` | 117861 | 360000 | 242139 |
| `rfcs/0031-hook-lint-on-edit.md` | 118191 | 360000 | 241809 |
| `rfcs/0032-hook-decision-consistency.md` | 116596 | 360000 | 243404 |
| `rfcs/0033-hook-session-attestation.md` | 118474 | 360000 | 241526 |
| `rfcs/0034-hook-engineering-status.md` | 119371 | 360000 | 240629 |
| `rfcs/0035-hook-pr-preflight.md` | 119947 | 360000 | 240053 |
| `rfcs/0036-rfc-reader.md` | 130722 | 360000 | 229278 |
| `rfcs/0037-mcp-server.md` | 132160 | 360000 | 227840 |
| `rfcs/0038-tdd-and-verification.md` | 137563 | 360000 | 222437 |
| `rfcs/0040-governance-lifecycle.md` | 220501 | 360000 | 139499 |
| `rfcs/0041-github-issue-governance.md` | 172929 | 360000 | 187071 |
| `rfcs/0042-hook-issue-preflight.md` | 148636 | 360000 | 211364 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 269843 | 360000 | 90157 |
| `rfcs/0044-agent-types.md` | 128118 | 360000 | 231882 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57793), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 343095 | 360000 | 16905 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68217), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12307), `docs/engineering/active-decisions.md` (208955) | 327127 | 360000 | 32873 |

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
| `rfcs/0041-github-issue-governance.md#Requirements` | 42463 |

Read-in-full total: 76371 chars | Budget: 360000 chars | Room: 283629 chars
