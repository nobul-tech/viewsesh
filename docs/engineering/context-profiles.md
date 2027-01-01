<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 344604 | 405000 | 60396 | none |
| `mission-commander` | 300459 | 450000 | 149541 | {brief}, {named} |
| `rfc-writer` | 561522 (max RFC) | 600000 | 38478 | {rfc}, {brief} |
| `rfc-reviewer` | 359312 (max RFC) | 360000 | 688 | {rfc} |
| `code-agent` | 355143 (max area) | 360000 | 4857 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 200814 |
| `docs/engineering/rfc-summary.md` | 11993 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 68587 |
| `rfcs/README.md` | 19065 |

Read-in-full total: 344604 chars | Budget: 405000 chars | Room: 60396 chars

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
| `docs/engineering/active-decisions.md` | 200814 |
| `docs/engineering/rfc-summary.md` | 11993 |
| `rfcs/0000-rfc-process.md` | 68587 |
| `rfcs/README.md` | 19065 |

Read-in-full total: 300459 chars | Budget: 450000 chars | Room: 149541 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68587 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19065 |
| `docs/engineering/active-decisions.md` | 200814 |
| `docs/engineering/rfc-summary.md` | 11993 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 304852 | 600000 | 295148 |
| `rfcs/0001-architecture.md` | 380692 | 600000 | 219308 |
| `rfcs/0002-data-model-provenance-dedup.md` | 395412 | 600000 | 204588 |
| `rfcs/0003-ingest-adapters.md` | 338988 | 600000 | 261012 |
| `rfcs/0004-threat-model.md` | 382688 | 600000 | 217312 |
| `rfcs/0005-agent-harness.md` | 479647 | 600000 | 120353 |
| `rfcs/0006-exports-and-bates-numbering.md` | 321442 | 600000 | 278558 |
| `rfcs/0007-agent-attestation.md` | 396322 | 600000 | 203678 |
| `rfcs/0008-repository-build-release.md` | 561522 | 600000 | 38478 |
| `rfcs/0009-session-exports.md` | 354881 | 600000 | 245119 |
| `rfcs/0010-updates.md` | 356665 | 600000 | 243335 |
| `rfcs/0011-user-interface.md` | 362334 | 600000 | 237666 |
| `rfcs/0012-search.md` | 454980 | 600000 | 145020 |
| `rfcs/0013-application-files-and-logging.md` | 378215 | 600000 | 221785 |
| `rfcs/0014-harness-evaluation.md` | 435026 | 600000 | 164974 |
| `rfcs/0015-agentic-development.md` | 390310 | 600000 | 209690 |
| `rfcs/0016-change-delivery-lifecycle.md` | 399939 | 600000 | 200061 |
| `rfcs/0017-harness-engineering.md` | 343979 | 600000 | 256021 |
| `rfcs/0018-harness-claude-code.md` | 350379 | 600000 | 249621 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 354491 | 600000 | 245509 |
| `rfcs/0020-harness-antigravity.md` | 349396 | 600000 | 250604 |
| `rfcs/0021-developer-experience-and-releases.md` | 347000 | 600000 | 253000 |
| `rfcs/0022-api-policy-and-budgets.md` | 339284 | 600000 | 260716 |
| `rfcs/0023-harness-codex.md` | 345204 | 600000 | 254796 |
| `rfcs/0024-hook-required-context.md` | 328517 | 600000 | 271483 |
| `rfcs/0025-hook-area-context.md` | 325722 | 600000 | 274278 |
| `rfcs/0026-hook-dependency-check.md` | 323265 | 600000 | 276735 |
| `rfcs/0027-hook-credential-guard.md` | 324084 | 600000 | 275916 |
| `rfcs/0028-hook-corpus-guard.md` | 328697 | 600000 | 271303 |
| `rfcs/0029-hook-test-first.md` | 330669 | 600000 | 269331 |
| `rfcs/0030-hook-format-on-edit.md` | 320430 | 600000 | 279570 |
| `rfcs/0031-hook-lint-on-edit.md` | 320760 | 600000 | 279240 |
| `rfcs/0032-hook-decision-consistency.md` | 319165 | 600000 | 280835 |
| `rfcs/0033-hook-session-attestation.md` | 321043 | 600000 | 278957 |
| `rfcs/0034-hook-engineering-status.md` | 321940 | 600000 | 278060 |
| `rfcs/0035-hook-pr-preflight.md` | 322516 | 600000 | 277484 |
| `rfcs/0036-rfc-reader.md` | 333291 | 600000 | 266709 |
| `rfcs/0037-mcp-server.md` | 334729 | 600000 | 265271 |
| `rfcs/0038-tdd-and-verification.md` | 340132 | 600000 | 259868 |
| `rfcs/0040-governance-lifecycle.md` | 423751 | 600000 | 176249 |
| `rfcs/0041-github-issue-governance.md` | 372024 | 600000 | 227976 |
| `rfcs/0042-hook-issue-preflight.md` | 351205 | 600000 | 248795 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 472412 | 600000 | 127588 |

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
| `rfcs/0000-rfc-process.md` | 68587 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18778 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102642 | 360000 | 257358 |
| `rfcs/0001-architecture.md` | 178482 | 360000 | 181518 |
| `rfcs/0002-data-model-provenance-dedup.md` | 193202 | 360000 | 166798 |
| `rfcs/0003-ingest-adapters.md` | 136778 | 360000 | 223222 |
| `rfcs/0004-threat-model.md` | 180478 | 360000 | 179522 |
| `rfcs/0005-agent-harness.md` | 277437 | 360000 | 82563 |
| `rfcs/0006-exports-and-bates-numbering.md` | 119232 | 360000 | 240768 |
| `rfcs/0007-agent-attestation.md` | 194112 | 360000 | 165888 |
| `rfcs/0008-repository-build-release.md` | 359312 | 360000 | 688 |
| `rfcs/0009-session-exports.md` | 152671 | 360000 | 207329 |
| `rfcs/0010-updates.md` | 154455 | 360000 | 205545 |
| `rfcs/0011-user-interface.md` | 160124 | 360000 | 199876 |
| `rfcs/0012-search.md` | 252770 | 360000 | 107230 |
| `rfcs/0013-application-files-and-logging.md` | 176005 | 360000 | 183995 |
| `rfcs/0014-harness-evaluation.md` | 232816 | 360000 | 127184 |
| `rfcs/0015-agentic-development.md` | 188100 | 360000 | 171900 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197729 | 360000 | 162271 |
| `rfcs/0017-harness-engineering.md` | 141769 | 360000 | 218231 |
| `rfcs/0018-harness-claude-code.md` | 148169 | 360000 | 211831 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 152281 | 360000 | 207719 |
| `rfcs/0020-harness-antigravity.md` | 147186 | 360000 | 212814 |
| `rfcs/0021-developer-experience-and-releases.md` | 144790 | 360000 | 215210 |
| `rfcs/0022-api-policy-and-budgets.md` | 137074 | 360000 | 222926 |
| `rfcs/0023-harness-codex.md` | 142994 | 360000 | 217006 |
| `rfcs/0024-hook-required-context.md` | 126307 | 360000 | 233693 |
| `rfcs/0025-hook-area-context.md` | 123512 | 360000 | 236488 |
| `rfcs/0026-hook-dependency-check.md` | 121055 | 360000 | 238945 |
| `rfcs/0027-hook-credential-guard.md` | 121874 | 360000 | 238126 |
| `rfcs/0028-hook-corpus-guard.md` | 126487 | 360000 | 233513 |
| `rfcs/0029-hook-test-first.md` | 128459 | 360000 | 231541 |
| `rfcs/0030-hook-format-on-edit.md` | 118220 | 360000 | 241780 |
| `rfcs/0031-hook-lint-on-edit.md` | 118550 | 360000 | 241450 |
| `rfcs/0032-hook-decision-consistency.md` | 116955 | 360000 | 243045 |
| `rfcs/0033-hook-session-attestation.md` | 118833 | 360000 | 241167 |
| `rfcs/0034-hook-engineering-status.md` | 119730 | 360000 | 240270 |
| `rfcs/0035-hook-pr-preflight.md` | 120306 | 360000 | 239694 |
| `rfcs/0036-rfc-reader.md` | 131081 | 360000 | 228919 |
| `rfcs/0037-mcp-server.md` | 132519 | 360000 | 227481 |
| `rfcs/0038-tdd-and-verification.md` | 137922 | 360000 | 222078 |
| `rfcs/0040-governance-lifecycle.md` | 221541 | 360000 | 138459 |
| `rfcs/0041-github-issue-governance.md` | 169814 | 360000 | 190186 |
| `rfcs/0042-hook-issue-preflight.md` | 148995 | 360000 | 211005 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 270202 | 360000 | 89798 |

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
| `app-security` | `rfcs/0004-threat-model.md` (77836) | 77836 | 360000 | 282164 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57710), `rfcs/0041-github-issue-governance.md#Requirements` (39817) | 340366 | 360000 | 19634 |
| `harness` | `rfcs/0005-agent-harness.md` (174795), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 355143 | 360000 | 4857 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68587), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19065), `docs/engineering/rfc-summary.md` (11993), `docs/engineering/active-decisions.md` (200814) | 310853 | 360000 | 49147 |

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
