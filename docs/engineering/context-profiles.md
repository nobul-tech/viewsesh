<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 328087 | 405000 | 76913 | none |
| `mission-commander` | 283942 | 450000 | 166058 | {brief}, {named} |
| `rfc-writer` | 543272 (max RFC) | 600000 | 56728 | {rfc}, {brief} |
| `rfc-reviewer` | 355226 (max RFC) | 360000 | 4774 | {rfc} |
| `code-agent` | 350402 (max area) | 360000 | 9598 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 184840 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 68076 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 328087 chars | Budget: 405000 chars | Room: 76913 chars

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
| `docs/engineering/active-decisions.md` | 184840 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `rfcs/0000-rfc-process.md` | 68076 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 283942 chars | Budget: 450000 chars | Room: 166058 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68076 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19059 |
| `docs/engineering/active-decisions.md` | 184840 |
| `docs/engineering/rfc-summary.md` | 11967 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 288335 | 600000 | 311665 |
| `rfcs/0001-architecture.md` | 364175 | 600000 | 235825 |
| `rfcs/0002-data-model-provenance-dedup.md` | 378895 | 600000 | 221105 |
| `rfcs/0003-ingest-adapters.md` | 322471 | 600000 | 277529 |
| `rfcs/0004-threat-model.md` | 366240 | 600000 | 233760 |
| `rfcs/0005-agent-harness.md` | 458389 | 600000 | 141611 |
| `rfcs/0006-exports-and-bates-numbering.md` | 304925 | 600000 | 295075 |
| `rfcs/0007-agent-attestation.md` | 379805 | 600000 | 220195 |
| `rfcs/0008-repository-build-release.md` | 543272 | 600000 | 56728 |
| `rfcs/0009-session-exports.md` | 338364 | 600000 | 261636 |
| `rfcs/0010-updates.md` | 340148 | 600000 | 259852 |
| `rfcs/0011-user-interface.md` | 345817 | 600000 | 254183 |
| `rfcs/0012-search.md` | 438463 | 600000 | 161537 |
| `rfcs/0013-application-files-and-logging.md` | 361698 | 600000 | 238302 |
| `rfcs/0014-harness-evaluation.md` | 418631 | 600000 | 181369 |
| `rfcs/0015-agentic-development.md` | 373793 | 600000 | 226207 |
| `rfcs/0016-change-delivery-lifecycle.md` | 383422 | 600000 | 216578 |
| `rfcs/0017-harness-engineering.md` | 327462 | 600000 | 272538 |
| `rfcs/0018-harness-claude-code.md` | 334569 | 600000 | 265431 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 337974 | 600000 | 262026 |
| `rfcs/0020-harness-antigravity.md` | 332879 | 600000 | 267121 |
| `rfcs/0021-developer-experience-and-releases.md` | 330483 | 600000 | 269517 |
| `rfcs/0022-api-policy-and-budgets.md` | 322767 | 600000 | 277233 |
| `rfcs/0023-harness-codex.md` | 328687 | 600000 | 271313 |
| `rfcs/0024-hook-required-context.md` | 312000 | 600000 | 288000 |
| `rfcs/0025-hook-area-context.md` | 309205 | 600000 | 290795 |
| `rfcs/0026-hook-dependency-check.md` | 306748 | 600000 | 293252 |
| `rfcs/0027-hook-credential-guard.md` | 307567 | 600000 | 292433 |
| `rfcs/0028-hook-corpus-guard.md` | 312180 | 600000 | 287820 |
| `rfcs/0029-hook-test-first.md` | 314152 | 600000 | 285848 |
| `rfcs/0030-hook-format-on-edit.md` | 303913 | 600000 | 296087 |
| `rfcs/0031-hook-lint-on-edit.md` | 304243 | 600000 | 295757 |
| `rfcs/0032-hook-decision-consistency.md` | 302648 | 600000 | 297352 |
| `rfcs/0033-hook-session-attestation.md` | 304526 | 600000 | 295474 |
| `rfcs/0034-hook-engineering-status.md` | 305423 | 600000 | 294577 |
| `rfcs/0035-hook-pr-preflight.md` | 305999 | 600000 | 294001 |
| `rfcs/0036-rfc-reader.md` | 316774 | 600000 | 283226 |
| `rfcs/0037-mcp-server.md` | 318212 | 600000 | 281788 |
| `rfcs/0038-tdd-and-verification.md` | 323615 | 600000 | 276385 |
| `rfcs/0040-governance-lifecycle.md` | 399421 | 600000 | 200579 |
| `rfcs/0041-github-issue-governance.md` | 355715 | 600000 | 244285 |
| `rfcs/0042-hook-issue-preflight.md` | 334688 | 600000 | 265312 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 455895 | 600000 | 144105 |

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
| `rfcs/0000-rfc-process.md` | 68076 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18674 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 13539 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 100289 | 360000 | 259711 |
| `rfcs/0001-architecture.md` | 176129 | 360000 | 183871 |
| `rfcs/0002-data-model-provenance-dedup.md` | 190849 | 360000 | 169151 |
| `rfcs/0003-ingest-adapters.md` | 134425 | 360000 | 225575 |
| `rfcs/0004-threat-model.md` | 178194 | 360000 | 181806 |
| `rfcs/0005-agent-harness.md` | 270343 | 360000 | 89657 |
| `rfcs/0006-exports-and-bates-numbering.md` | 116879 | 360000 | 243121 |
| `rfcs/0007-agent-attestation.md` | 191759 | 360000 | 168241 |
| `rfcs/0008-repository-build-release.md` | 355226 | 360000 | 4774 |
| `rfcs/0009-session-exports.md` | 150318 | 360000 | 209682 |
| `rfcs/0010-updates.md` | 152102 | 360000 | 207898 |
| `rfcs/0011-user-interface.md` | 157771 | 360000 | 202229 |
| `rfcs/0012-search.md` | 250417 | 360000 | 109583 |
| `rfcs/0013-application-files-and-logging.md` | 173652 | 360000 | 186348 |
| `rfcs/0014-harness-evaluation.md` | 230585 | 360000 | 129415 |
| `rfcs/0015-agentic-development.md` | 185747 | 360000 | 174253 |
| `rfcs/0016-change-delivery-lifecycle.md` | 195376 | 360000 | 164624 |
| `rfcs/0017-harness-engineering.md` | 139416 | 360000 | 220584 |
| `rfcs/0018-harness-claude-code.md` | 146523 | 360000 | 213477 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 149928 | 360000 | 210072 |
| `rfcs/0020-harness-antigravity.md` | 144833 | 360000 | 215167 |
| `rfcs/0021-developer-experience-and-releases.md` | 142437 | 360000 | 217563 |
| `rfcs/0022-api-policy-and-budgets.md` | 134721 | 360000 | 225279 |
| `rfcs/0023-harness-codex.md` | 140641 | 360000 | 219359 |
| `rfcs/0024-hook-required-context.md` | 123954 | 360000 | 236046 |
| `rfcs/0025-hook-area-context.md` | 121159 | 360000 | 238841 |
| `rfcs/0026-hook-dependency-check.md` | 118702 | 360000 | 241298 |
| `rfcs/0027-hook-credential-guard.md` | 119521 | 360000 | 240479 |
| `rfcs/0028-hook-corpus-guard.md` | 124134 | 360000 | 235866 |
| `rfcs/0029-hook-test-first.md` | 126106 | 360000 | 233894 |
| `rfcs/0030-hook-format-on-edit.md` | 115867 | 360000 | 244133 |
| `rfcs/0031-hook-lint-on-edit.md` | 116197 | 360000 | 243803 |
| `rfcs/0032-hook-decision-consistency.md` | 114602 | 360000 | 245398 |
| `rfcs/0033-hook-session-attestation.md` | 116480 | 360000 | 243520 |
| `rfcs/0034-hook-engineering-status.md` | 117377 | 360000 | 242623 |
| `rfcs/0035-hook-pr-preflight.md` | 117953 | 360000 | 242047 |
| `rfcs/0036-rfc-reader.md` | 128728 | 360000 | 231272 |
| `rfcs/0037-mcp-server.md` | 130166 | 360000 | 229834 |
| `rfcs/0038-tdd-and-verification.md` | 135569 | 360000 | 224431 |
| `rfcs/0040-governance-lifecycle.md` | 211375 | 360000 | 148625 |
| `rfcs/0041-github-issue-governance.md` | 167669 | 360000 | 192331 |
| `rfcs/0042-hook-issue-preflight.md` | 146642 | 360000 | 213358 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 267849 | 360000 | 92151 |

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
| `harness` | `rfcs/0005-agent-harness.md` (170054), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 350402 | 360000 | 9598 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68076), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19059), `docs/engineering/rfc-summary.md` (11967), `docs/engineering/active-decisions.md` (184840) | 294336 | 360000 | 65664 |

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
