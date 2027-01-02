<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 364547 | 405000 | 40453 | none |
| `mission-commander` | 320391 | 450000 | 129609 | {brief}, {named} |
| `rfc-writer` | 582279 (max RFC) | 600000 | 17721 | {rfc}, {brief} |
| `rfc-reviewer` | 372434 (max RFC) | 360000 | -12434 | {rfc} |
| `code-agent` | 359725 (max area) | 360000 | 275 | {area}, {brief} |
| `code-reviewer` | 49355 | 180000 | 130645 | {diff} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 372434 | 360000 | 12434 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 79564 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 364547 chars | Budget: 405000 chars | Room: 40453 chars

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
| `rfcs/0000-rfc-process.md` | 79564 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 320391 chars | Budget: 450000 chars | Room: 129609 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 79564 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 324784 | 600000 | 275216 |
| `rfcs/0001-architecture.md` | 400624 | 600000 | 199376 |
| `rfcs/0002-data-model-provenance-dedup.md` | 415344 | 600000 | 184656 |
| `rfcs/0003-ingest-adapters.md` | 358920 | 600000 | 241080 |
| `rfcs/0004-threat-model.md` | 402621 | 600000 | 197379 |
| `rfcs/0005-agent-harness.md` | 504087 | 600000 | 95913 |
| `rfcs/0006-exports-and-bates-numbering.md` | 341374 | 600000 | 258626 |
| `rfcs/0007-agent-attestation.md` | 416254 | 600000 | 183746 |
| `rfcs/0008-repository-build-release.md` | 582279 | 600000 | 17721 |
| `rfcs/0009-session-exports.md` | 374813 | 600000 | 225187 |
| `rfcs/0010-updates.md` | 376597 | 600000 | 223403 |
| `rfcs/0011-user-interface.md` | 382266 | 600000 | 217734 |
| `rfcs/0012-search.md` | 474912 | 600000 | 125088 |
| `rfcs/0013-application-files-and-logging.md` | 398147 | 600000 | 201853 |
| `rfcs/0014-harness-evaluation.md` | 455325 | 600000 | 144675 |
| `rfcs/0015-agentic-development.md` | 410015 | 600000 | 189985 |
| `rfcs/0016-change-delivery-lifecycle.md` | 419403 | 600000 | 180597 |
| `rfcs/0017-harness-engineering.md` | 363911 | 600000 | 236089 |
| `rfcs/0018-harness-claude-code.md` | 370626 | 600000 | 229374 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 374423 | 600000 | 225577 |
| `rfcs/0020-harness-antigravity.md` | 368837 | 600000 | 231163 |
| `rfcs/0021-developer-experience-and-releases.md` | 366932 | 600000 | 233068 |
| `rfcs/0022-api-policy-and-budgets.md` | 359216 | 600000 | 240784 |
| `rfcs/0023-harness-codex.md` | 365136 | 600000 | 234864 |
| `rfcs/0024-hook-required-context.md` | 348449 | 600000 | 251551 |
| `rfcs/0025-hook-area-context.md` | 345654 | 600000 | 254346 |
| `rfcs/0026-hook-dependency-check.md` | 343197 | 600000 | 256803 |
| `rfcs/0027-hook-credential-guard.md` | 344016 | 600000 | 255984 |
| `rfcs/0028-hook-corpus-guard.md` | 348629 | 600000 | 251371 |
| `rfcs/0029-hook-test-first.md` | 350601 | 600000 | 249399 |
| `rfcs/0030-hook-format-on-edit.md` | 340362 | 600000 | 259638 |
| `rfcs/0031-hook-lint-on-edit.md` | 340692 | 600000 | 259308 |
| `rfcs/0032-hook-decision-consistency.md` | 339097 | 600000 | 260903 |
| `rfcs/0033-hook-session-attestation.md` | 340975 | 600000 | 259025 |
| `rfcs/0034-hook-engineering-status.md` | 341872 | 600000 | 258128 |
| `rfcs/0035-hook-pr-preflight.md` | 342448 | 600000 | 257552 |
| `rfcs/0036-rfc-reader.md` | 353223 | 600000 | 246777 |
| `rfcs/0037-mcp-server.md` | 354661 | 600000 | 245339 |
| `rfcs/0038-tdd-and-verification.md` | 360064 | 600000 | 239936 |
| `rfcs/0040-governance-lifecycle.md` | 449313 | 600000 | 150687 |
| `rfcs/0041-github-issue-governance.md` | 395430 | 600000 | 204570 |
| `rfcs/0042-hook-issue-preflight.md` | 371137 | 600000 | 228863 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 492344 | 600000 | 107656 |
| `rfcs/0044-agent-types.md` | 350619 | 600000 | 249381 |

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
| `rfcs/0000-rfc-process.md` | 79564 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19334 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 16041 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 114939 | 360000 | 245061 |
| `rfcs/0001-architecture.md` | 190779 | 360000 | 169221 |
| `rfcs/0002-data-model-provenance-dedup.md` | 205499 | 360000 | 154501 |
| `rfcs/0003-ingest-adapters.md` | 149075 | 360000 | 210925 |
| `rfcs/0004-threat-model.md` | 192776 | 360000 | 167224 |
| `rfcs/0005-agent-harness.md` | 294242 | 360000 | 65758 |
| `rfcs/0006-exports-and-bates-numbering.md` | 131529 | 360000 | 228471 |
| `rfcs/0007-agent-attestation.md` | 206409 | 360000 | 153591 |
| `rfcs/0008-repository-build-release.md` | 372434 | 360000 | -12434 |
| `rfcs/0009-session-exports.md` | 164968 | 360000 | 195032 |
| `rfcs/0010-updates.md` | 166752 | 360000 | 193248 |
| `rfcs/0011-user-interface.md` | 172421 | 360000 | 187579 |
| `rfcs/0012-search.md` | 265067 | 360000 | 94933 |
| `rfcs/0013-application-files-and-logging.md` | 188302 | 360000 | 171698 |
| `rfcs/0014-harness-evaluation.md` | 245480 | 360000 | 114520 |
| `rfcs/0015-agentic-development.md` | 200170 | 360000 | 159830 |
| `rfcs/0016-change-delivery-lifecycle.md` | 209558 | 360000 | 150442 |
| `rfcs/0017-harness-engineering.md` | 154066 | 360000 | 205934 |
| `rfcs/0018-harness-claude-code.md` | 160781 | 360000 | 199219 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 164578 | 360000 | 195422 |
| `rfcs/0020-harness-antigravity.md` | 158992 | 360000 | 201008 |
| `rfcs/0021-developer-experience-and-releases.md` | 157087 | 360000 | 202913 |
| `rfcs/0022-api-policy-and-budgets.md` | 149371 | 360000 | 210629 |
| `rfcs/0023-harness-codex.md` | 155291 | 360000 | 204709 |
| `rfcs/0024-hook-required-context.md` | 138604 | 360000 | 221396 |
| `rfcs/0025-hook-area-context.md` | 135809 | 360000 | 224191 |
| `rfcs/0026-hook-dependency-check.md` | 133352 | 360000 | 226648 |
| `rfcs/0027-hook-credential-guard.md` | 134171 | 360000 | 225829 |
| `rfcs/0028-hook-corpus-guard.md` | 138784 | 360000 | 221216 |
| `rfcs/0029-hook-test-first.md` | 140756 | 360000 | 219244 |
| `rfcs/0030-hook-format-on-edit.md` | 130517 | 360000 | 229483 |
| `rfcs/0031-hook-lint-on-edit.md` | 130847 | 360000 | 229153 |
| `rfcs/0032-hook-decision-consistency.md` | 129252 | 360000 | 230748 |
| `rfcs/0033-hook-session-attestation.md` | 131130 | 360000 | 228870 |
| `rfcs/0034-hook-engineering-status.md` | 132027 | 360000 | 227973 |
| `rfcs/0035-hook-pr-preflight.md` | 132603 | 360000 | 227397 |
| `rfcs/0036-rfc-reader.md` | 143378 | 360000 | 216622 |
| `rfcs/0037-mcp-server.md` | 144816 | 360000 | 215184 |
| `rfcs/0038-tdd-and-verification.md` | 150219 | 360000 | 209781 |
| `rfcs/0040-governance-lifecycle.md` | 239468 | 360000 | 120532 |
| `rfcs/0041-github-issue-governance.md` | 185585 | 360000 | 174415 |
| `rfcs/0042-hook-issue-preflight.md` | 161292 | 360000 | 198708 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 282499 | 360000 | 77501 |
| `rfcs/0044-agent-types.md` | 140774 | 360000 | 219226 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116842), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (61544), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 346862 | 360000 | 13138 |
| `harness` | `rfcs/0005-agent-harness.md` (179303), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37246), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359725 | 360000 | 275 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (79564), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 338479 | 360000 | 21521 |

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
| `REVIEW.md` | 5910 |
| `agents/hard-rules.json` | 2570 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49355 chars | Budget: 180000 chars | Room: 130645 chars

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
