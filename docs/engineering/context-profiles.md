<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 360660 | 405000 | 44340 | none |
| `mission-commander` | 316504 | 450000 | 133496 | {brief}, {named} |
| `rfc-writer` | 577567 (max RFC) | 600000 | 22433 | {rfc}, {brief} |
| `rfc-reviewer` | 367307 (max RFC) | 360000 | -7307 | {rfc} |
| `code-agent` | 359557 (max area) | 360000 | 443 | {area}, {brief} |
| `code-reviewer` | 49259 | 180000 | 130741 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55136 | 360000 | 304864 | {brief}, {named} |
| `issue-writer` | 76371 | 360000 | 283629 | {brief} |

## Overflows

Subjects over their soft limit (`REQ-HRN-295`). `Since` names the commit at
the first write; each row goes once its subject is within its limit.

| Subject | Size | Limit | Excess | Since |
| --- | ---: | ---: | ---: | --- |
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 367307 | 360000 | 7307 | 47112b7363b7 |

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
| `docs/engineering/rfc-summary.md` | 12312 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 75677 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 360660 chars | Budget: 405000 chars | Room: 44340 chars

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
| `docs/engineering/rfc-summary.md` | 12312 |
| `rfcs/0000-rfc-process.md` | 75677 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 316504 chars | Budget: 450000 chars | Room: 133496 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 75677 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 320897 | 600000 | 279103 |
| `rfcs/0001-architecture.md` | 396737 | 600000 | 203263 |
| `rfcs/0002-data-model-provenance-dedup.md` | 411457 | 600000 | 188543 |
| `rfcs/0003-ingest-adapters.md` | 355033 | 600000 | 244967 |
| `rfcs/0004-threat-model.md` | 398734 | 600000 | 201266 |
| `rfcs/0005-agent-harness.md` | 500106 | 600000 | 99894 |
| `rfcs/0006-exports-and-bates-numbering.md` | 337487 | 600000 | 262513 |
| `rfcs/0007-agent-attestation.md` | 412367 | 600000 | 187633 |
| `rfcs/0008-repository-build-release.md` | 577567 | 600000 | 22433 |
| `rfcs/0009-session-exports.md` | 370926 | 600000 | 229074 |
| `rfcs/0010-updates.md` | 372710 | 600000 | 227290 |
| `rfcs/0011-user-interface.md` | 378379 | 600000 | 221621 |
| `rfcs/0012-search.md` | 471025 | 600000 | 128975 |
| `rfcs/0013-application-files-and-logging.md` | 394260 | 600000 | 205740 |
| `rfcs/0014-harness-evaluation.md` | 451080 | 600000 | 148920 |
| `rfcs/0015-agentic-development.md` | 406355 | 600000 | 193645 |
| `rfcs/0016-change-delivery-lifecycle.md` | 415984 | 600000 | 184016 |
| `rfcs/0017-harness-engineering.md` | 360024 | 600000 | 239976 |
| `rfcs/0018-harness-claude-code.md` | 366739 | 600000 | 233261 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 370536 | 600000 | 229464 |
| `rfcs/0020-harness-antigravity.md` | 364950 | 600000 | 235050 |
| `rfcs/0021-developer-experience-and-releases.md` | 363045 | 600000 | 236955 |
| `rfcs/0022-api-policy-and-budgets.md` | 355329 | 600000 | 244671 |
| `rfcs/0023-harness-codex.md` | 361249 | 600000 | 238751 |
| `rfcs/0024-hook-required-context.md` | 344562 | 600000 | 255438 |
| `rfcs/0025-hook-area-context.md` | 341767 | 600000 | 258233 |
| `rfcs/0026-hook-dependency-check.md` | 339310 | 600000 | 260690 |
| `rfcs/0027-hook-credential-guard.md` | 340129 | 600000 | 259871 |
| `rfcs/0028-hook-corpus-guard.md` | 344742 | 600000 | 255258 |
| `rfcs/0029-hook-test-first.md` | 346714 | 600000 | 253286 |
| `rfcs/0030-hook-format-on-edit.md` | 336475 | 600000 | 263525 |
| `rfcs/0031-hook-lint-on-edit.md` | 336805 | 600000 | 263195 |
| `rfcs/0032-hook-decision-consistency.md` | 335210 | 600000 | 264790 |
| `rfcs/0033-hook-session-attestation.md` | 337088 | 600000 | 262912 |
| `rfcs/0034-hook-engineering-status.md` | 337985 | 600000 | 262015 |
| `rfcs/0035-hook-pr-preflight.md` | 338561 | 600000 | 261439 |
| `rfcs/0036-rfc-reader.md` | 349336 | 600000 | 250664 |
| `rfcs/0037-mcp-server.md` | 350774 | 600000 | 249226 |
| `rfcs/0038-tdd-and-verification.md` | 356177 | 600000 | 243823 |
| `rfcs/0040-governance-lifecycle.md` | 443175 | 600000 | 156825 |
| `rfcs/0041-github-issue-governance.md` | 391543 | 600000 | 208457 |
| `rfcs/0042-hook-issue-preflight.md` | 367250 | 600000 | 232750 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 488457 | 600000 | 111543 |
| `rfcs/0044-agent-types.md` | 346732 | 600000 | 253268 |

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
| `rfcs/0000-rfc-process.md` | 75677 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19000 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15960 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 110637 | 360000 | 249363 |
| `rfcs/0001-architecture.md` | 186477 | 360000 | 173523 |
| `rfcs/0002-data-model-provenance-dedup.md` | 201197 | 360000 | 158803 |
| `rfcs/0003-ingest-adapters.md` | 144773 | 360000 | 215227 |
| `rfcs/0004-threat-model.md` | 188474 | 360000 | 171526 |
| `rfcs/0005-agent-harness.md` | 289846 | 360000 | 70154 |
| `rfcs/0006-exports-and-bates-numbering.md` | 127227 | 360000 | 232773 |
| `rfcs/0007-agent-attestation.md` | 202107 | 360000 | 157893 |
| `rfcs/0008-repository-build-release.md` | 367307 | 360000 | -7307 |
| `rfcs/0009-session-exports.md` | 160666 | 360000 | 199334 |
| `rfcs/0010-updates.md` | 162450 | 360000 | 197550 |
| `rfcs/0011-user-interface.md` | 168119 | 360000 | 191881 |
| `rfcs/0012-search.md` | 260765 | 360000 | 99235 |
| `rfcs/0013-application-files-and-logging.md` | 184000 | 360000 | 176000 |
| `rfcs/0014-harness-evaluation.md` | 240820 | 360000 | 119180 |
| `rfcs/0015-agentic-development.md` | 196095 | 360000 | 163905 |
| `rfcs/0016-change-delivery-lifecycle.md` | 205724 | 360000 | 154276 |
| `rfcs/0017-harness-engineering.md` | 149764 | 360000 | 210236 |
| `rfcs/0018-harness-claude-code.md` | 156479 | 360000 | 203521 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 160276 | 360000 | 199724 |
| `rfcs/0020-harness-antigravity.md` | 154690 | 360000 | 205310 |
| `rfcs/0021-developer-experience-and-releases.md` | 152785 | 360000 | 207215 |
| `rfcs/0022-api-policy-and-budgets.md` | 145069 | 360000 | 214931 |
| `rfcs/0023-harness-codex.md` | 150989 | 360000 | 209011 |
| `rfcs/0024-hook-required-context.md` | 134302 | 360000 | 225698 |
| `rfcs/0025-hook-area-context.md` | 131507 | 360000 | 228493 |
| `rfcs/0026-hook-dependency-check.md` | 129050 | 360000 | 230950 |
| `rfcs/0027-hook-credential-guard.md` | 129869 | 360000 | 230131 |
| `rfcs/0028-hook-corpus-guard.md` | 134482 | 360000 | 225518 |
| `rfcs/0029-hook-test-first.md` | 136454 | 360000 | 223546 |
| `rfcs/0030-hook-format-on-edit.md` | 126215 | 360000 | 233785 |
| `rfcs/0031-hook-lint-on-edit.md` | 126545 | 360000 | 233455 |
| `rfcs/0032-hook-decision-consistency.md` | 124950 | 360000 | 235050 |
| `rfcs/0033-hook-session-attestation.md` | 126828 | 360000 | 233172 |
| `rfcs/0034-hook-engineering-status.md` | 127725 | 360000 | 232275 |
| `rfcs/0035-hook-pr-preflight.md` | 128301 | 360000 | 231699 |
| `rfcs/0036-rfc-reader.md` | 139076 | 360000 | 220924 |
| `rfcs/0037-mcp-server.md` | 140514 | 360000 | 219486 |
| `rfcs/0038-tdd-and-verification.md` | 145917 | 360000 | 214083 |
| `rfcs/0040-governance-lifecycle.md` | 232915 | 360000 | 127085 |
| `rfcs/0041-github-issue-governance.md` | 181283 | 360000 | 178717 |
| `rfcs/0042-hook-issue-preflight.md` | 156990 | 360000 | 203010 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 278197 | 360000 | 81803 |
| `rfcs/0044-agent-types.md` | 136472 | 360000 | 223528 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (60647), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 345949 | 360000 | 14051 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (75677), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 334592 | 360000 | 25408 |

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
| `REVIEW.md` | 5814 |
| `agents/hard-rules.json` | 2570 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49259 chars | Budget: 180000 chars | Room: 130741 chars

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
