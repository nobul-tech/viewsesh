<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 294918 | 405000 | 110082 | none |
| `mission-commander` | 251280 | 450000 | 198720 | {brief}, {named} |
| `rfc-writer` | 512129 (max RFC) | 600000 | 87871 | {rfc}, {brief} |
| `rfc-reviewer` | 358578 (max RFC) | 360000 | 1422 | {rfc} |
| `code-agent` | 350000 (max area) | 360000 | 10000 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `docs/engineering/agentic-development.md` | 43638 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 18865 |

Read-in-full total: 294918 chars | Budget: 405000 chars | Room: 110082 chars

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
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 18865 |

Read-in-full total: 251280 chars | Budget: 450000 chars | Room: 198720 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18865 |
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 255673 | 600000 | 344327 |
| `rfcs/0001-architecture.md` | 331626 | 600000 | 268374 |
| `rfcs/0002-data-model-provenance-dedup.md` | 346233 | 600000 | 253767 |
| `rfcs/0003-ingest-adapters.md` | 289809 | 600000 | 310191 |
| `rfcs/0004-threat-model.md` | 313403 | 600000 | 286597 |
| `rfcs/0005-agent-harness.md` | 425979 | 600000 | 174021 |
| `rfcs/0006-exports-and-bates-numbering.md` | 272263 | 600000 | 327737 |
| `rfcs/0007-agent-attestation.md` | 347143 | 600000 | 252857 |
| `rfcs/0008-repository-build-release.md` | 512129 | 600000 | 87871 |
| `rfcs/0009-session-exports.md` | 305702 | 600000 | 294298 |
| `rfcs/0010-updates.md` | 307486 | 600000 | 292514 |
| `rfcs/0011-user-interface.md` | 313209 | 600000 | 286791 |
| `rfcs/0012-search.md` | 405801 | 600000 | 194199 |
| `rfcs/0013-application-files-and-logging.md` | 329036 | 600000 | 270964 |
| `rfcs/0014-harness-evaluation.md` | 386671 | 600000 | 213329 |
| `rfcs/0015-agentic-development.md` | 340119 | 600000 | 259881 |
| `rfcs/0016-change-delivery-lifecycle.md` | 350905 | 600000 | 249095 |
| `rfcs/0017-harness-engineering.md` | 294800 | 600000 | 305200 |
| `rfcs/0018-harness-claude-code.md` | 301907 | 600000 | 298093 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 305312 | 600000 | 294688 |
| `rfcs/0020-harness-antigravity.md` | 300217 | 600000 | 299783 |
| `rfcs/0021-developer-experience-and-releases.md` | 297990 | 600000 | 302010 |
| `rfcs/0022-api-policy-and-budgets.md` | 290105 | 600000 | 309895 |
| `rfcs/0023-harness-codex.md` | 296025 | 600000 | 303975 |
| `rfcs/0024-hook-required-context.md` | 279338 | 600000 | 320662 |
| `rfcs/0025-hook-area-context.md` | 276543 | 600000 | 323457 |
| `rfcs/0026-hook-dependency-check.md` | 274086 | 600000 | 325914 |
| `rfcs/0027-hook-credential-guard.md` | 274905 | 600000 | 325095 |
| `rfcs/0028-hook-corpus-guard.md` | 279518 | 600000 | 320482 |
| `rfcs/0029-hook-test-first.md` | 281490 | 600000 | 318510 |
| `rfcs/0030-hook-format-on-edit.md` | 271251 | 600000 | 328749 |
| `rfcs/0031-hook-lint-on-edit.md` | 271581 | 600000 | 328419 |
| `rfcs/0032-hook-decision-consistency.md` | 269986 | 600000 | 330014 |
| `rfcs/0033-hook-session-attestation.md` | 271864 | 600000 | 328136 |
| `rfcs/0034-hook-engineering-status.md` | 272761 | 600000 | 327239 |
| `rfcs/0035-hook-pr-preflight.md` | 273337 | 600000 | 326663 |
| `rfcs/0036-rfc-reader.md` | 284112 | 600000 | 315888 |
| `rfcs/0037-mcp-server.md` | 285550 | 600000 | 314450 |
| `rfcs/0038-tdd-and-verification.md` | 290953 | 600000 | 309047 |
| `rfcs/0040-governance-lifecycle.md` | 366759 | 600000 | 233241 |
| `rfcs/0041-github-issue-governance.md` | 323053 | 600000 | 276947 |
| `rfcs/0042-hook-issue-preflight.md` | 302026 | 600000 | 297974 |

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
| `rfcs/0000-rfc-process.md` | 68064 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18781 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102122 | 360000 | 257878 |
| `rfcs/0001-architecture.md` | 178075 | 360000 | 181925 |
| `rfcs/0002-data-model-provenance-dedup.md` | 192682 | 360000 | 167318 |
| `rfcs/0003-ingest-adapters.md` | 136258 | 360000 | 223742 |
| `rfcs/0004-threat-model.md` | 159852 | 360000 | 200148 |
| `rfcs/0005-agent-harness.md` | 272428 | 360000 | 87572 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118712 | 360000 | 241288 |
| `rfcs/0007-agent-attestation.md` | 193592 | 360000 | 166408 |
| `rfcs/0008-repository-build-release.md` | 358578 | 360000 | 1422 |
| `rfcs/0009-session-exports.md` | 152151 | 360000 | 207849 |
| `rfcs/0010-updates.md` | 153935 | 360000 | 206065 |
| `rfcs/0011-user-interface.md` | 159658 | 360000 | 200342 |
| `rfcs/0012-search.md` | 252250 | 360000 | 107750 |
| `rfcs/0013-application-files-and-logging.md` | 175485 | 360000 | 184515 |
| `rfcs/0014-harness-evaluation.md` | 233120 | 360000 | 126880 |
| `rfcs/0015-agentic-development.md` | 186568 | 360000 | 173432 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197354 | 360000 | 162646 |
| `rfcs/0017-harness-engineering.md` | 141249 | 360000 | 218751 |
| `rfcs/0018-harness-claude-code.md` | 148356 | 360000 | 211644 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 151761 | 360000 | 208239 |
| `rfcs/0020-harness-antigravity.md` | 146666 | 360000 | 213334 |
| `rfcs/0021-developer-experience-and-releases.md` | 144439 | 360000 | 215561 |
| `rfcs/0022-api-policy-and-budgets.md` | 136554 | 360000 | 223446 |
| `rfcs/0023-harness-codex.md` | 142474 | 360000 | 217526 |
| `rfcs/0024-hook-required-context.md` | 125787 | 360000 | 234213 |
| `rfcs/0025-hook-area-context.md` | 122992 | 360000 | 237008 |
| `rfcs/0026-hook-dependency-check.md` | 120535 | 360000 | 239465 |
| `rfcs/0027-hook-credential-guard.md` | 121354 | 360000 | 238646 |
| `rfcs/0028-hook-corpus-guard.md` | 125967 | 360000 | 234033 |
| `rfcs/0029-hook-test-first.md` | 127939 | 360000 | 232061 |
| `rfcs/0030-hook-format-on-edit.md` | 117700 | 360000 | 242300 |
| `rfcs/0031-hook-lint-on-edit.md` | 118030 | 360000 | 241970 |
| `rfcs/0032-hook-decision-consistency.md` | 116435 | 360000 | 243565 |
| `rfcs/0033-hook-session-attestation.md` | 118313 | 360000 | 241687 |
| `rfcs/0034-hook-engineering-status.md` | 119210 | 360000 | 240790 |
| `rfcs/0035-hook-pr-preflight.md` | 119786 | 360000 | 240214 |
| `rfcs/0036-rfc-reader.md` | 130561 | 360000 | 229439 |
| `rfcs/0037-mcp-server.md` | 131999 | 360000 | 228001 |
| `rfcs/0038-tdd-and-verification.md` | 137402 | 360000 | 222598 |
| `rfcs/0040-governance-lifecycle.md` | 213208 | 360000 | 146792 |
| `rfcs/0041-github-issue-governance.md` | 169502 | 360000 | 190498 |
| `rfcs/0042-hook-issue-preflight.md` | 148475 | 360000 | 211525 |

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
| `harness` | `rfcs/0005-agent-harness.md` (170306), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 350000 | 360000 | 10000 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68064), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18865), `docs/engineering/rfc-summary.md` (11612), `docs/engineering/active-decisions.md` (152739) | 261674 | 360000 | 98326 |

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
