<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 364543 | 405000 | 40457 | none |
| `mission-commander` | 320387 | 450000 | 129613 | {brief}, {named} |
| `rfc-writer` | 582275 (max RFC) | 600000 | 17725 | {rfc}, {brief} |
| `rfc-reviewer` | 372430 (max RFC) | 360000 | -12430 | {rfc} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 372430 | 360000 | 12430 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 79560 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 364543 chars | Budget: 405000 chars | Room: 40457 chars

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
| `rfcs/0000-rfc-process.md` | 79560 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 320387 chars | Budget: 450000 chars | Room: 129613 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 79560 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 324780 | 600000 | 275220 |
| `rfcs/0001-architecture.md` | 400620 | 600000 | 199380 |
| `rfcs/0002-data-model-provenance-dedup.md` | 415340 | 600000 | 184660 |
| `rfcs/0003-ingest-adapters.md` | 358916 | 600000 | 241084 |
| `rfcs/0004-threat-model.md` | 402617 | 600000 | 197383 |
| `rfcs/0005-agent-harness.md` | 504083 | 600000 | 95917 |
| `rfcs/0006-exports-and-bates-numbering.md` | 341370 | 600000 | 258630 |
| `rfcs/0007-agent-attestation.md` | 416250 | 600000 | 183750 |
| `rfcs/0008-repository-build-release.md` | 582275 | 600000 | 17725 |
| `rfcs/0009-session-exports.md` | 374809 | 600000 | 225191 |
| `rfcs/0010-updates.md` | 376593 | 600000 | 223407 |
| `rfcs/0011-user-interface.md` | 382262 | 600000 | 217738 |
| `rfcs/0012-search.md` | 474908 | 600000 | 125092 |
| `rfcs/0013-application-files-and-logging.md` | 398143 | 600000 | 201857 |
| `rfcs/0014-harness-evaluation.md` | 455321 | 600000 | 144679 |
| `rfcs/0015-agentic-development.md` | 410011 | 600000 | 189989 |
| `rfcs/0016-change-delivery-lifecycle.md` | 419399 | 600000 | 180601 |
| `rfcs/0017-harness-engineering.md` | 363907 | 600000 | 236093 |
| `rfcs/0018-harness-claude-code.md` | 370622 | 600000 | 229378 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 374419 | 600000 | 225581 |
| `rfcs/0020-harness-antigravity.md` | 368833 | 600000 | 231167 |
| `rfcs/0021-developer-experience-and-releases.md` | 366928 | 600000 | 233072 |
| `rfcs/0022-api-policy-and-budgets.md` | 359212 | 600000 | 240788 |
| `rfcs/0023-harness-codex.md` | 365132 | 600000 | 234868 |
| `rfcs/0024-hook-required-context.md` | 348445 | 600000 | 251555 |
| `rfcs/0025-hook-area-context.md` | 345650 | 600000 | 254350 |
| `rfcs/0026-hook-dependency-check.md` | 343193 | 600000 | 256807 |
| `rfcs/0027-hook-credential-guard.md` | 344012 | 600000 | 255988 |
| `rfcs/0028-hook-corpus-guard.md` | 348625 | 600000 | 251375 |
| `rfcs/0029-hook-test-first.md` | 350597 | 600000 | 249403 |
| `rfcs/0030-hook-format-on-edit.md` | 340358 | 600000 | 259642 |
| `rfcs/0031-hook-lint-on-edit.md` | 340688 | 600000 | 259312 |
| `rfcs/0032-hook-decision-consistency.md` | 339093 | 600000 | 260907 |
| `rfcs/0033-hook-session-attestation.md` | 340971 | 600000 | 259029 |
| `rfcs/0034-hook-engineering-status.md` | 341868 | 600000 | 258132 |
| `rfcs/0035-hook-pr-preflight.md` | 342444 | 600000 | 257556 |
| `rfcs/0036-rfc-reader.md` | 353219 | 600000 | 246781 |
| `rfcs/0037-mcp-server.md` | 354657 | 600000 | 245343 |
| `rfcs/0038-tdd-and-verification.md` | 360060 | 600000 | 239940 |
| `rfcs/0040-governance-lifecycle.md` | 449307 | 600000 | 150693 |
| `rfcs/0041-github-issue-governance.md` | 395426 | 600000 | 204574 |
| `rfcs/0042-hook-issue-preflight.md` | 371133 | 600000 | 228867 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 492340 | 600000 | 107660 |
| `rfcs/0044-agent-types.md` | 350615 | 600000 | 249385 |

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
| `rfcs/0000-rfc-process.md` | 79560 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19334 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 16041 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 114935 | 360000 | 245065 |
| `rfcs/0001-architecture.md` | 190775 | 360000 | 169225 |
| `rfcs/0002-data-model-provenance-dedup.md` | 205495 | 360000 | 154505 |
| `rfcs/0003-ingest-adapters.md` | 149071 | 360000 | 210929 |
| `rfcs/0004-threat-model.md` | 192772 | 360000 | 167228 |
| `rfcs/0005-agent-harness.md` | 294238 | 360000 | 65762 |
| `rfcs/0006-exports-and-bates-numbering.md` | 131525 | 360000 | 228475 |
| `rfcs/0007-agent-attestation.md` | 206405 | 360000 | 153595 |
| `rfcs/0008-repository-build-release.md` | 372430 | 360000 | -12430 |
| `rfcs/0009-session-exports.md` | 164964 | 360000 | 195036 |
| `rfcs/0010-updates.md` | 166748 | 360000 | 193252 |
| `rfcs/0011-user-interface.md` | 172417 | 360000 | 187583 |
| `rfcs/0012-search.md` | 265063 | 360000 | 94937 |
| `rfcs/0013-application-files-and-logging.md` | 188298 | 360000 | 171702 |
| `rfcs/0014-harness-evaluation.md` | 245476 | 360000 | 114524 |
| `rfcs/0015-agentic-development.md` | 200166 | 360000 | 159834 |
| `rfcs/0016-change-delivery-lifecycle.md` | 209554 | 360000 | 150446 |
| `rfcs/0017-harness-engineering.md` | 154062 | 360000 | 205938 |
| `rfcs/0018-harness-claude-code.md` | 160777 | 360000 | 199223 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 164574 | 360000 | 195426 |
| `rfcs/0020-harness-antigravity.md` | 158988 | 360000 | 201012 |
| `rfcs/0021-developer-experience-and-releases.md` | 157083 | 360000 | 202917 |
| `rfcs/0022-api-policy-and-budgets.md` | 149367 | 360000 | 210633 |
| `rfcs/0023-harness-codex.md` | 155287 | 360000 | 204713 |
| `rfcs/0024-hook-required-context.md` | 138600 | 360000 | 221400 |
| `rfcs/0025-hook-area-context.md` | 135805 | 360000 | 224195 |
| `rfcs/0026-hook-dependency-check.md` | 133348 | 360000 | 226652 |
| `rfcs/0027-hook-credential-guard.md` | 134167 | 360000 | 225833 |
| `rfcs/0028-hook-corpus-guard.md` | 138780 | 360000 | 221220 |
| `rfcs/0029-hook-test-first.md` | 140752 | 360000 | 219248 |
| `rfcs/0030-hook-format-on-edit.md` | 130513 | 360000 | 229487 |
| `rfcs/0031-hook-lint-on-edit.md` | 130843 | 360000 | 229157 |
| `rfcs/0032-hook-decision-consistency.md` | 129248 | 360000 | 230752 |
| `rfcs/0033-hook-session-attestation.md` | 131126 | 360000 | 228874 |
| `rfcs/0034-hook-engineering-status.md` | 132023 | 360000 | 227977 |
| `rfcs/0035-hook-pr-preflight.md` | 132599 | 360000 | 227401 |
| `rfcs/0036-rfc-reader.md` | 143374 | 360000 | 216626 |
| `rfcs/0037-mcp-server.md` | 144812 | 360000 | 215188 |
| `rfcs/0038-tdd-and-verification.md` | 150215 | 360000 | 209785 |
| `rfcs/0040-governance-lifecycle.md` | 239462 | 360000 | 120538 |
| `rfcs/0041-github-issue-governance.md` | 185581 | 360000 | 174419 |
| `rfcs/0042-hook-issue-preflight.md` | 161288 | 360000 | 198712 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 282495 | 360000 | 77505 |
| `rfcs/0044-agent-types.md` | 140770 | 360000 | 219230 |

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
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (79560), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 338475 | 360000 | 21525 |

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
