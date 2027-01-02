<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 362259 | 405000 | 42741 | none |
| `mission-commander` | 318103 | 450000 | 131897 | {brief}, {named} |
| `rfc-writer` | 579166 (max RFC) | 600000 | 20834 | {rfc}, {brief} |
| `rfc-reviewer` | 368946 (max RFC) | 360000 | -8946 | {rfc} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 368946 | 360000 | 8946 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 77276 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 362259 chars | Budget: 405000 chars | Room: 42741 chars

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
| `rfcs/0000-rfc-process.md` | 77276 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 318103 chars | Budget: 450000 chars | Room: 131897 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 77276 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 322496 | 600000 | 277504 |
| `rfcs/0001-architecture.md` | 398336 | 600000 | 201664 |
| `rfcs/0002-data-model-provenance-dedup.md` | 413056 | 600000 | 186944 |
| `rfcs/0003-ingest-adapters.md` | 356632 | 600000 | 243368 |
| `rfcs/0004-threat-model.md` | 400333 | 600000 | 199667 |
| `rfcs/0005-agent-harness.md` | 501705 | 600000 | 98295 |
| `rfcs/0006-exports-and-bates-numbering.md` | 339086 | 600000 | 260914 |
| `rfcs/0007-agent-attestation.md` | 413966 | 600000 | 186034 |
| `rfcs/0008-repository-build-release.md` | 579166 | 600000 | 20834 |
| `rfcs/0009-session-exports.md` | 372525 | 600000 | 227475 |
| `rfcs/0010-updates.md` | 374309 | 600000 | 225691 |
| `rfcs/0011-user-interface.md` | 379978 | 600000 | 220022 |
| `rfcs/0012-search.md` | 472624 | 600000 | 127376 |
| `rfcs/0013-application-files-and-logging.md` | 395859 | 600000 | 204141 |
| `rfcs/0014-harness-evaluation.md` | 452679 | 600000 | 147321 |
| `rfcs/0015-agentic-development.md` | 407954 | 600000 | 192046 |
| `rfcs/0016-change-delivery-lifecycle.md` | 417583 | 600000 | 182417 |
| `rfcs/0017-harness-engineering.md` | 361623 | 600000 | 238377 |
| `rfcs/0018-harness-claude-code.md` | 368338 | 600000 | 231662 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 372135 | 600000 | 227865 |
| `rfcs/0020-harness-antigravity.md` | 366549 | 600000 | 233451 |
| `rfcs/0021-developer-experience-and-releases.md` | 364644 | 600000 | 235356 |
| `rfcs/0022-api-policy-and-budgets.md` | 356928 | 600000 | 243072 |
| `rfcs/0023-harness-codex.md` | 362848 | 600000 | 237152 |
| `rfcs/0024-hook-required-context.md` | 346161 | 600000 | 253839 |
| `rfcs/0025-hook-area-context.md` | 343366 | 600000 | 256634 |
| `rfcs/0026-hook-dependency-check.md` | 340909 | 600000 | 259091 |
| `rfcs/0027-hook-credential-guard.md` | 341728 | 600000 | 258272 |
| `rfcs/0028-hook-corpus-guard.md` | 346341 | 600000 | 253659 |
| `rfcs/0029-hook-test-first.md` | 348313 | 600000 | 251687 |
| `rfcs/0030-hook-format-on-edit.md` | 338074 | 600000 | 261926 |
| `rfcs/0031-hook-lint-on-edit.md` | 338404 | 600000 | 261596 |
| `rfcs/0032-hook-decision-consistency.md` | 336809 | 600000 | 263191 |
| `rfcs/0033-hook-session-attestation.md` | 338687 | 600000 | 261313 |
| `rfcs/0034-hook-engineering-status.md` | 339584 | 600000 | 260416 |
| `rfcs/0035-hook-pr-preflight.md` | 340160 | 600000 | 259840 |
| `rfcs/0036-rfc-reader.md` | 350935 | 600000 | 249065 |
| `rfcs/0037-mcp-server.md` | 352373 | 600000 | 247627 |
| `rfcs/0038-tdd-and-verification.md` | 357776 | 600000 | 242224 |
| `rfcs/0040-governance-lifecycle.md` | 446418 | 600000 | 153582 |
| `rfcs/0041-github-issue-governance.md` | 393142 | 600000 | 206858 |
| `rfcs/0042-hook-issue-preflight.md` | 368849 | 600000 | 231151 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 490056 | 600000 | 109944 |
| `rfcs/0044-agent-types.md` | 348331 | 600000 | 251669 |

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
| `rfcs/0000-rfc-process.md` | 77276 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19040 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15960 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 112276 | 360000 | 247724 |
| `rfcs/0001-architecture.md` | 188116 | 360000 | 171884 |
| `rfcs/0002-data-model-provenance-dedup.md` | 202836 | 360000 | 157164 |
| `rfcs/0003-ingest-adapters.md` | 146412 | 360000 | 213588 |
| `rfcs/0004-threat-model.md` | 190113 | 360000 | 169887 |
| `rfcs/0005-agent-harness.md` | 291485 | 360000 | 68515 |
| `rfcs/0006-exports-and-bates-numbering.md` | 128866 | 360000 | 231134 |
| `rfcs/0007-agent-attestation.md` | 203746 | 360000 | 156254 |
| `rfcs/0008-repository-build-release.md` | 368946 | 360000 | -8946 |
| `rfcs/0009-session-exports.md` | 162305 | 360000 | 197695 |
| `rfcs/0010-updates.md` | 164089 | 360000 | 195911 |
| `rfcs/0011-user-interface.md` | 169758 | 360000 | 190242 |
| `rfcs/0012-search.md` | 262404 | 360000 | 97596 |
| `rfcs/0013-application-files-and-logging.md` | 185639 | 360000 | 174361 |
| `rfcs/0014-harness-evaluation.md` | 242459 | 360000 | 117541 |
| `rfcs/0015-agentic-development.md` | 197734 | 360000 | 162266 |
| `rfcs/0016-change-delivery-lifecycle.md` | 207363 | 360000 | 152637 |
| `rfcs/0017-harness-engineering.md` | 151403 | 360000 | 208597 |
| `rfcs/0018-harness-claude-code.md` | 158118 | 360000 | 201882 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 161915 | 360000 | 198085 |
| `rfcs/0020-harness-antigravity.md` | 156329 | 360000 | 203671 |
| `rfcs/0021-developer-experience-and-releases.md` | 154424 | 360000 | 205576 |
| `rfcs/0022-api-policy-and-budgets.md` | 146708 | 360000 | 213292 |
| `rfcs/0023-harness-codex.md` | 152628 | 360000 | 207372 |
| `rfcs/0024-hook-required-context.md` | 135941 | 360000 | 224059 |
| `rfcs/0025-hook-area-context.md` | 133146 | 360000 | 226854 |
| `rfcs/0026-hook-dependency-check.md` | 130689 | 360000 | 229311 |
| `rfcs/0027-hook-credential-guard.md` | 131508 | 360000 | 228492 |
| `rfcs/0028-hook-corpus-guard.md` | 136121 | 360000 | 223879 |
| `rfcs/0029-hook-test-first.md` | 138093 | 360000 | 221907 |
| `rfcs/0030-hook-format-on-edit.md` | 127854 | 360000 | 232146 |
| `rfcs/0031-hook-lint-on-edit.md` | 128184 | 360000 | 231816 |
| `rfcs/0032-hook-decision-consistency.md` | 126589 | 360000 | 233411 |
| `rfcs/0033-hook-session-attestation.md` | 128467 | 360000 | 231533 |
| `rfcs/0034-hook-engineering-status.md` | 129364 | 360000 | 230636 |
| `rfcs/0035-hook-pr-preflight.md` | 129940 | 360000 | 230060 |
| `rfcs/0036-rfc-reader.md` | 140715 | 360000 | 219285 |
| `rfcs/0037-mcp-server.md` | 142153 | 360000 | 217847 |
| `rfcs/0038-tdd-and-verification.md` | 147556 | 360000 | 212444 |
| `rfcs/0040-governance-lifecycle.md` | 236198 | 360000 | 123802 |
| `rfcs/0041-github-issue-governance.md` | 182922 | 360000 | 177078 |
| `rfcs/0042-hook-issue-preflight.md` | 158629 | 360000 | 201371 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 279836 | 360000 | 80164 |
| `rfcs/0044-agent-types.md` | 138111 | 360000 | 221889 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (61020), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 346322 | 360000 | 13678 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (77276), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 336191 | 360000 | 23809 |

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
