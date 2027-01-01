<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 344819 | 405000 | 60181 | none |
| `mission-commander` | 300663 | 450000 | 149337 | {brief}, {named} |
| `rfc-writer` | 561726 (max RFC) | 600000 | 38274 | {rfc}, {brief} |
| `rfc-reviewer` | 359460 (max RFC) | 360000 | 540 | {rfc} |
| `code-agent` | 355160 (max area) | 360000 | 4840 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55068 | 360000 | 304932 | {brief}, {named} |
| `issue-writer` | 73709 | 360000 | 286291 | {brief} |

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
| `docs/engineering/active-decisions.md` | 200870 |
| `docs/engineering/rfc-summary.md` | 11993 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 68735 |
| `rfcs/README.md` | 19065 |

Read-in-full total: 344819 chars | Budget: 405000 chars | Room: 60181 chars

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
| `docs/engineering/active-decisions.md` | 200870 |
| `docs/engineering/rfc-summary.md` | 11993 |
| `rfcs/0000-rfc-process.md` | 68735 |
| `rfcs/README.md` | 19065 |

Read-in-full total: 300663 chars | Budget: 450000 chars | Room: 149337 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68735 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19065 |
| `docs/engineering/active-decisions.md` | 200870 |
| `docs/engineering/rfc-summary.md` | 11993 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 305056 | 600000 | 294944 |
| `rfcs/0001-architecture.md` | 380896 | 600000 | 219104 |
| `rfcs/0002-data-model-provenance-dedup.md` | 395616 | 600000 | 204384 |
| `rfcs/0003-ingest-adapters.md` | 339192 | 600000 | 260808 |
| `rfcs/0004-threat-model.md` | 382888 | 600000 | 217112 |
| `rfcs/0005-agent-harness.md` | 479868 | 600000 | 120132 |
| `rfcs/0006-exports-and-bates-numbering.md` | 321646 | 600000 | 278354 |
| `rfcs/0007-agent-attestation.md` | 396526 | 600000 | 203474 |
| `rfcs/0008-repository-build-release.md` | 561726 | 600000 | 38274 |
| `rfcs/0009-session-exports.md` | 355085 | 600000 | 244915 |
| `rfcs/0010-updates.md` | 356869 | 600000 | 243131 |
| `rfcs/0011-user-interface.md` | 362538 | 600000 | 237462 |
| `rfcs/0012-search.md` | 455184 | 600000 | 144816 |
| `rfcs/0013-application-files-and-logging.md` | 378419 | 600000 | 221581 |
| `rfcs/0014-harness-evaluation.md` | 435239 | 600000 | 164761 |
| `rfcs/0015-agentic-development.md` | 390514 | 600000 | 209486 |
| `rfcs/0016-change-delivery-lifecycle.md` | 400143 | 600000 | 199857 |
| `rfcs/0017-harness-engineering.md` | 344183 | 600000 | 255817 |
| `rfcs/0018-harness-claude-code.md` | 350583 | 600000 | 249417 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 354695 | 600000 | 245305 |
| `rfcs/0020-harness-antigravity.md` | 349600 | 600000 | 250400 |
| `rfcs/0021-developer-experience-and-releases.md` | 347204 | 600000 | 252796 |
| `rfcs/0022-api-policy-and-budgets.md` | 339488 | 600000 | 260512 |
| `rfcs/0023-harness-codex.md` | 345408 | 600000 | 254592 |
| `rfcs/0024-hook-required-context.md` | 328721 | 600000 | 271279 |
| `rfcs/0025-hook-area-context.md` | 325926 | 600000 | 274074 |
| `rfcs/0026-hook-dependency-check.md` | 323469 | 600000 | 276531 |
| `rfcs/0027-hook-credential-guard.md` | 324288 | 600000 | 275712 |
| `rfcs/0028-hook-corpus-guard.md` | 328901 | 600000 | 271099 |
| `rfcs/0029-hook-test-first.md` | 330873 | 600000 | 269127 |
| `rfcs/0030-hook-format-on-edit.md` | 320634 | 600000 | 279366 |
| `rfcs/0031-hook-lint-on-edit.md` | 320964 | 600000 | 279036 |
| `rfcs/0032-hook-decision-consistency.md` | 319369 | 600000 | 280631 |
| `rfcs/0033-hook-session-attestation.md` | 321247 | 600000 | 278753 |
| `rfcs/0034-hook-engineering-status.md` | 322144 | 600000 | 277856 |
| `rfcs/0035-hook-pr-preflight.md` | 322720 | 600000 | 277280 |
| `rfcs/0036-rfc-reader.md` | 333495 | 600000 | 266505 |
| `rfcs/0037-mcp-server.md` | 334933 | 600000 | 265067 |
| `rfcs/0038-tdd-and-verification.md` | 340336 | 600000 | 259664 |
| `rfcs/0040-governance-lifecycle.md` | 423956 | 600000 | 176044 |
| `rfcs/0041-github-issue-governance.md` | 372517 | 600000 | 227483 |
| `rfcs/0042-hook-issue-preflight.md` | 351409 | 600000 | 248591 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 472616 | 600000 | 127384 |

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
| `rfcs/0000-rfc-process.md` | 68735 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18778 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102790 | 360000 | 257210 |
| `rfcs/0001-architecture.md` | 178630 | 360000 | 181370 |
| `rfcs/0002-data-model-provenance-dedup.md` | 193350 | 360000 | 166650 |
| `rfcs/0003-ingest-adapters.md` | 136926 | 360000 | 223074 |
| `rfcs/0004-threat-model.md` | 180622 | 360000 | 179378 |
| `rfcs/0005-agent-harness.md` | 277602 | 360000 | 82398 |
| `rfcs/0006-exports-and-bates-numbering.md` | 119380 | 360000 | 240620 |
| `rfcs/0007-agent-attestation.md` | 194260 | 360000 | 165740 |
| `rfcs/0008-repository-build-release.md` | 359460 | 360000 | 540 |
| `rfcs/0009-session-exports.md` | 152819 | 360000 | 207181 |
| `rfcs/0010-updates.md` | 154603 | 360000 | 205397 |
| `rfcs/0011-user-interface.md` | 160272 | 360000 | 199728 |
| `rfcs/0012-search.md` | 252918 | 360000 | 107082 |
| `rfcs/0013-application-files-and-logging.md` | 176153 | 360000 | 183847 |
| `rfcs/0014-harness-evaluation.md` | 232973 | 360000 | 127027 |
| `rfcs/0015-agentic-development.md` | 188248 | 360000 | 171752 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197877 | 360000 | 162123 |
| `rfcs/0017-harness-engineering.md` | 141917 | 360000 | 218083 |
| `rfcs/0018-harness-claude-code.md` | 148317 | 360000 | 211683 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 152429 | 360000 | 207571 |
| `rfcs/0020-harness-antigravity.md` | 147334 | 360000 | 212666 |
| `rfcs/0021-developer-experience-and-releases.md` | 144938 | 360000 | 215062 |
| `rfcs/0022-api-policy-and-budgets.md` | 137222 | 360000 | 222778 |
| `rfcs/0023-harness-codex.md` | 143142 | 360000 | 216858 |
| `rfcs/0024-hook-required-context.md` | 126455 | 360000 | 233545 |
| `rfcs/0025-hook-area-context.md` | 123660 | 360000 | 236340 |
| `rfcs/0026-hook-dependency-check.md` | 121203 | 360000 | 238797 |
| `rfcs/0027-hook-credential-guard.md` | 122022 | 360000 | 237978 |
| `rfcs/0028-hook-corpus-guard.md` | 126635 | 360000 | 233365 |
| `rfcs/0029-hook-test-first.md` | 128607 | 360000 | 231393 |
| `rfcs/0030-hook-format-on-edit.md` | 118368 | 360000 | 241632 |
| `rfcs/0031-hook-lint-on-edit.md` | 118698 | 360000 | 241302 |
| `rfcs/0032-hook-decision-consistency.md` | 117103 | 360000 | 242897 |
| `rfcs/0033-hook-session-attestation.md` | 118981 | 360000 | 241019 |
| `rfcs/0034-hook-engineering-status.md` | 119878 | 360000 | 240122 |
| `rfcs/0035-hook-pr-preflight.md` | 120454 | 360000 | 239546 |
| `rfcs/0036-rfc-reader.md` | 131229 | 360000 | 228771 |
| `rfcs/0037-mcp-server.md` | 132667 | 360000 | 227333 |
| `rfcs/0038-tdd-and-verification.md` | 138070 | 360000 | 221930 |
| `rfcs/0040-governance-lifecycle.md` | 221690 | 360000 | 138310 |
| `rfcs/0041-github-issue-governance.md` | 170251 | 360000 | 189749 |
| `rfcs/0042-hook-issue-preflight.md` | 149143 | 360000 | 210857 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 270350 | 360000 | 89650 |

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
| `app-security` | `rfcs/0004-threat-model.md` (77832) | 77832 | 360000 | 282168 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57710), `rfcs/0041-github-issue-governance.md#Requirements` (39817) | 340366 | 360000 | 19634 |
| `harness` | `rfcs/0005-agent-harness.md` (174812), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 355160 | 360000 | 4840 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68735), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19065), `docs/engineering/rfc-summary.md` (11993), `docs/engineering/active-decisions.md` (200870) | 311057 | 360000 | 48943 |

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
| `agents/rules/harness.md` | 6188 |

Read-in-full total: 55068 chars | Budget: 360000 chars | Room: 304932 chars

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
| `rfcs/0041-github-issue-governance.md#Requirements` | 39817 |

Read-in-full total: 73709 chars | Budget: 360000 chars | Room: 286291 chars
