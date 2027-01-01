<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 356244 | 405000 | 48756 | none |
| `mission-commander` | 312088 | 450000 | 137912 | {brief}, {named} |
| `rfc-writer` | 573151 (max RFC) | 600000 | 26849 | {rfc}, {brief} |
| `rfc-reviewer` | 362503 (max RFC) | 360000 | -2503 | {rfc} |
| `code-agent` | 359557 (max area) | 360000 | 443 | {area}, {brief} |
| `code-reviewer` | 49039 | 180000 | 130961 | {diff} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 362503 | 360000 | 2503 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 71261 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 356244 chars | Budget: 405000 chars | Room: 48756 chars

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
| `rfcs/0000-rfc-process.md` | 71261 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 312088 chars | Budget: 450000 chars | Room: 137912 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 71261 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 316481 | 600000 | 283519 |
| `rfcs/0001-architecture.md` | 392321 | 600000 | 207679 |
| `rfcs/0002-data-model-provenance-dedup.md` | 407041 | 600000 | 192959 |
| `rfcs/0003-ingest-adapters.md` | 350617 | 600000 | 249383 |
| `rfcs/0004-threat-model.md` | 394318 | 600000 | 205682 |
| `rfcs/0005-agent-harness.md` | 495690 | 600000 | 104310 |
| `rfcs/0006-exports-and-bates-numbering.md` | 333071 | 600000 | 266929 |
| `rfcs/0007-agent-attestation.md` | 407951 | 600000 | 192049 |
| `rfcs/0008-repository-build-release.md` | 573151 | 600000 | 26849 |
| `rfcs/0009-session-exports.md` | 366510 | 600000 | 233490 |
| `rfcs/0010-updates.md` | 368294 | 600000 | 231706 |
| `rfcs/0011-user-interface.md` | 373963 | 600000 | 226037 |
| `rfcs/0012-search.md` | 466609 | 600000 | 133391 |
| `rfcs/0013-application-files-and-logging.md` | 389844 | 600000 | 210156 |
| `rfcs/0014-harness-evaluation.md` | 446664 | 600000 | 153336 |
| `rfcs/0015-agentic-development.md` | 401939 | 600000 | 198061 |
| `rfcs/0016-change-delivery-lifecycle.md` | 411568 | 600000 | 188432 |
| `rfcs/0017-harness-engineering.md` | 355608 | 600000 | 244392 |
| `rfcs/0018-harness-claude-code.md` | 362323 | 600000 | 237677 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 366120 | 600000 | 233880 |
| `rfcs/0020-harness-antigravity.md` | 360534 | 600000 | 239466 |
| `rfcs/0021-developer-experience-and-releases.md` | 358629 | 600000 | 241371 |
| `rfcs/0022-api-policy-and-budgets.md` | 350913 | 600000 | 249087 |
| `rfcs/0023-harness-codex.md` | 356833 | 600000 | 243167 |
| `rfcs/0024-hook-required-context.md` | 340146 | 600000 | 259854 |
| `rfcs/0025-hook-area-context.md` | 337351 | 600000 | 262649 |
| `rfcs/0026-hook-dependency-check.md` | 334894 | 600000 | 265106 |
| `rfcs/0027-hook-credential-guard.md` | 335713 | 600000 | 264287 |
| `rfcs/0028-hook-corpus-guard.md` | 340326 | 600000 | 259674 |
| `rfcs/0029-hook-test-first.md` | 342298 | 600000 | 257702 |
| `rfcs/0030-hook-format-on-edit.md` | 332059 | 600000 | 267941 |
| `rfcs/0031-hook-lint-on-edit.md` | 332389 | 600000 | 267611 |
| `rfcs/0032-hook-decision-consistency.md` | 330794 | 600000 | 269206 |
| `rfcs/0033-hook-session-attestation.md` | 332672 | 600000 | 267328 |
| `rfcs/0034-hook-engineering-status.md` | 333569 | 600000 | 266431 |
| `rfcs/0035-hook-pr-preflight.md` | 334145 | 600000 | 265855 |
| `rfcs/0036-rfc-reader.md` | 344920 | 600000 | 255080 |
| `rfcs/0037-mcp-server.md` | 346358 | 600000 | 253642 |
| `rfcs/0038-tdd-and-verification.md` | 351761 | 600000 | 248239 |
| `rfcs/0040-governance-lifecycle.md` | 436344 | 600000 | 163656 |
| `rfcs/0041-github-issue-governance.md` | 387127 | 600000 | 212873 |
| `rfcs/0042-hook-issue-preflight.md` | 362834 | 600000 | 237166 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 484041 | 600000 | 115959 |
| `rfcs/0044-agent-types.md` | 342316 | 600000 | 257684 |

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
| `rfcs/0000-rfc-process.md` | 71261 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18789 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15783 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 105833 | 360000 | 254167 |
| `rfcs/0001-architecture.md` | 181673 | 360000 | 178327 |
| `rfcs/0002-data-model-provenance-dedup.md` | 196393 | 360000 | 163607 |
| `rfcs/0003-ingest-adapters.md` | 139969 | 360000 | 220031 |
| `rfcs/0004-threat-model.md` | 183670 | 360000 | 176330 |
| `rfcs/0005-agent-harness.md` | 285042 | 360000 | 74958 |
| `rfcs/0006-exports-and-bates-numbering.md` | 122423 | 360000 | 237577 |
| `rfcs/0007-agent-attestation.md` | 197303 | 360000 | 162697 |
| `rfcs/0008-repository-build-release.md` | 362503 | 360000 | -2503 |
| `rfcs/0009-session-exports.md` | 155862 | 360000 | 204138 |
| `rfcs/0010-updates.md` | 157646 | 360000 | 202354 |
| `rfcs/0011-user-interface.md` | 163315 | 360000 | 196685 |
| `rfcs/0012-search.md` | 255961 | 360000 | 104039 |
| `rfcs/0013-application-files-and-logging.md` | 179196 | 360000 | 180804 |
| `rfcs/0014-harness-evaluation.md` | 236016 | 360000 | 123984 |
| `rfcs/0015-agentic-development.md` | 191291 | 360000 | 168709 |
| `rfcs/0016-change-delivery-lifecycle.md` | 200920 | 360000 | 159080 |
| `rfcs/0017-harness-engineering.md` | 144960 | 360000 | 215040 |
| `rfcs/0018-harness-claude-code.md` | 151675 | 360000 | 208325 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 155472 | 360000 | 204528 |
| `rfcs/0020-harness-antigravity.md` | 149886 | 360000 | 210114 |
| `rfcs/0021-developer-experience-and-releases.md` | 147981 | 360000 | 212019 |
| `rfcs/0022-api-policy-and-budgets.md` | 140265 | 360000 | 219735 |
| `rfcs/0023-harness-codex.md` | 146185 | 360000 | 213815 |
| `rfcs/0024-hook-required-context.md` | 129498 | 360000 | 230502 |
| `rfcs/0025-hook-area-context.md` | 126703 | 360000 | 233297 |
| `rfcs/0026-hook-dependency-check.md` | 124246 | 360000 | 235754 |
| `rfcs/0027-hook-credential-guard.md` | 125065 | 360000 | 234935 |
| `rfcs/0028-hook-corpus-guard.md` | 129678 | 360000 | 230322 |
| `rfcs/0029-hook-test-first.md` | 131650 | 360000 | 228350 |
| `rfcs/0030-hook-format-on-edit.md` | 121411 | 360000 | 238589 |
| `rfcs/0031-hook-lint-on-edit.md` | 121741 | 360000 | 238259 |
| `rfcs/0032-hook-decision-consistency.md` | 120146 | 360000 | 239854 |
| `rfcs/0033-hook-session-attestation.md` | 122024 | 360000 | 237976 |
| `rfcs/0034-hook-engineering-status.md` | 122921 | 360000 | 237079 |
| `rfcs/0035-hook-pr-preflight.md` | 123497 | 360000 | 236503 |
| `rfcs/0036-rfc-reader.md` | 134272 | 360000 | 225728 |
| `rfcs/0037-mcp-server.md` | 135710 | 360000 | 224290 |
| `rfcs/0038-tdd-and-verification.md` | 141113 | 360000 | 218887 |
| `rfcs/0040-governance-lifecycle.md` | 225696 | 360000 | 134304 |
| `rfcs/0041-github-issue-governance.md` | 176479 | 360000 | 183521 |
| `rfcs/0042-hook-issue-preflight.md` | 152186 | 360000 | 207814 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 273393 | 360000 | 86607 |
| `rfcs/0044-agent-types.md` | 131668 | 360000 | 228332 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (59639), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 344941 | 360000 | 15059 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (71261), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 330176 | 360000 | 29824 |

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
