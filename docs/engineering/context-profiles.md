<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 364076 | 405000 | 40924 | none |
| `mission-commander` | 319920 | 450000 | 130080 | {brief}, {named} |
| `rfc-writer` | 580983 (max RFC) | 600000 | 19017 | {rfc}, {brief} |
| `rfc-reviewer` | 370928 (max RFC) | 360000 | -10928 | {rfc} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 370928 | 360000 | 10928 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 79093 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 364076 chars | Budget: 405000 chars | Room: 40924 chars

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
| `rfcs/0000-rfc-process.md` | 79093 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 319920 chars | Budget: 450000 chars | Room: 130080 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 79093 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 324313 | 600000 | 275687 |
| `rfcs/0001-architecture.md` | 400153 | 600000 | 199847 |
| `rfcs/0002-data-model-provenance-dedup.md` | 414873 | 600000 | 185127 |
| `rfcs/0003-ingest-adapters.md` | 358449 | 600000 | 241551 |
| `rfcs/0004-threat-model.md` | 402150 | 600000 | 197850 |
| `rfcs/0005-agent-harness.md` | 503522 | 600000 | 96478 |
| `rfcs/0006-exports-and-bates-numbering.md` | 340903 | 600000 | 259097 |
| `rfcs/0007-agent-attestation.md` | 415783 | 600000 | 184217 |
| `rfcs/0008-repository-build-release.md` | 580983 | 600000 | 19017 |
| `rfcs/0009-session-exports.md` | 374342 | 600000 | 225658 |
| `rfcs/0010-updates.md` | 376126 | 600000 | 223874 |
| `rfcs/0011-user-interface.md` | 381795 | 600000 | 218205 |
| `rfcs/0012-search.md` | 474441 | 600000 | 125559 |
| `rfcs/0013-application-files-and-logging.md` | 397676 | 600000 | 202324 |
| `rfcs/0014-harness-evaluation.md` | 454496 | 600000 | 145504 |
| `rfcs/0015-agentic-development.md` | 409771 | 600000 | 190229 |
| `rfcs/0016-change-delivery-lifecycle.md` | 419400 | 600000 | 180600 |
| `rfcs/0017-harness-engineering.md` | 363440 | 600000 | 236560 |
| `rfcs/0018-harness-claude-code.md` | 370155 | 600000 | 229845 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 373952 | 600000 | 226048 |
| `rfcs/0020-harness-antigravity.md` | 368366 | 600000 | 231634 |
| `rfcs/0021-developer-experience-and-releases.md` | 366461 | 600000 | 233539 |
| `rfcs/0022-api-policy-and-budgets.md` | 358745 | 600000 | 241255 |
| `rfcs/0023-harness-codex.md` | 364665 | 600000 | 235335 |
| `rfcs/0024-hook-required-context.md` | 347978 | 600000 | 252022 |
| `rfcs/0025-hook-area-context.md` | 345183 | 600000 | 254817 |
| `rfcs/0026-hook-dependency-check.md` | 342726 | 600000 | 257274 |
| `rfcs/0027-hook-credential-guard.md` | 343545 | 600000 | 256455 |
| `rfcs/0028-hook-corpus-guard.md` | 348158 | 600000 | 251842 |
| `rfcs/0029-hook-test-first.md` | 350130 | 600000 | 249870 |
| `rfcs/0030-hook-format-on-edit.md` | 339891 | 600000 | 260109 |
| `rfcs/0031-hook-lint-on-edit.md` | 340221 | 600000 | 259779 |
| `rfcs/0032-hook-decision-consistency.md` | 338626 | 600000 | 261374 |
| `rfcs/0033-hook-session-attestation.md` | 340504 | 600000 | 259496 |
| `rfcs/0034-hook-engineering-status.md` | 341401 | 600000 | 258599 |
| `rfcs/0035-hook-pr-preflight.md` | 341977 | 600000 | 258023 |
| `rfcs/0036-rfc-reader.md` | 352752 | 600000 | 247248 |
| `rfcs/0037-mcp-server.md` | 354190 | 600000 | 245810 |
| `rfcs/0038-tdd-and-verification.md` | 359593 | 600000 | 240407 |
| `rfcs/0040-governance-lifecycle.md` | 448501 | 600000 | 151499 |
| `rfcs/0041-github-issue-governance.md` | 394959 | 600000 | 205041 |
| `rfcs/0042-hook-issue-preflight.md` | 370666 | 600000 | 229334 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 491873 | 600000 | 108127 |
| `rfcs/0044-agent-types.md` | 350148 | 600000 | 249852 |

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
| `rfcs/0000-rfc-process.md` | 79093 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19205 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15960 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 114258 | 360000 | 245742 |
| `rfcs/0001-architecture.md` | 190098 | 360000 | 169902 |
| `rfcs/0002-data-model-provenance-dedup.md` | 204818 | 360000 | 155182 |
| `rfcs/0003-ingest-adapters.md` | 148394 | 360000 | 211606 |
| `rfcs/0004-threat-model.md` | 192095 | 360000 | 167905 |
| `rfcs/0005-agent-harness.md` | 293467 | 360000 | 66533 |
| `rfcs/0006-exports-and-bates-numbering.md` | 130848 | 360000 | 229152 |
| `rfcs/0007-agent-attestation.md` | 205728 | 360000 | 154272 |
| `rfcs/0008-repository-build-release.md` | 370928 | 360000 | -10928 |
| `rfcs/0009-session-exports.md` | 164287 | 360000 | 195713 |
| `rfcs/0010-updates.md` | 166071 | 360000 | 193929 |
| `rfcs/0011-user-interface.md` | 171740 | 360000 | 188260 |
| `rfcs/0012-search.md` | 264386 | 360000 | 95614 |
| `rfcs/0013-application-files-and-logging.md` | 187621 | 360000 | 172379 |
| `rfcs/0014-harness-evaluation.md` | 244441 | 360000 | 115559 |
| `rfcs/0015-agentic-development.md` | 199716 | 360000 | 160284 |
| `rfcs/0016-change-delivery-lifecycle.md` | 209345 | 360000 | 150655 |
| `rfcs/0017-harness-engineering.md` | 153385 | 360000 | 206615 |
| `rfcs/0018-harness-claude-code.md` | 160100 | 360000 | 199900 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 163897 | 360000 | 196103 |
| `rfcs/0020-harness-antigravity.md` | 158311 | 360000 | 201689 |
| `rfcs/0021-developer-experience-and-releases.md` | 156406 | 360000 | 203594 |
| `rfcs/0022-api-policy-and-budgets.md` | 148690 | 360000 | 211310 |
| `rfcs/0023-harness-codex.md` | 154610 | 360000 | 205390 |
| `rfcs/0024-hook-required-context.md` | 137923 | 360000 | 222077 |
| `rfcs/0025-hook-area-context.md` | 135128 | 360000 | 224872 |
| `rfcs/0026-hook-dependency-check.md` | 132671 | 360000 | 227329 |
| `rfcs/0027-hook-credential-guard.md` | 133490 | 360000 | 226510 |
| `rfcs/0028-hook-corpus-guard.md` | 138103 | 360000 | 221897 |
| `rfcs/0029-hook-test-first.md` | 140075 | 360000 | 219925 |
| `rfcs/0030-hook-format-on-edit.md` | 129836 | 360000 | 230164 |
| `rfcs/0031-hook-lint-on-edit.md` | 130166 | 360000 | 229834 |
| `rfcs/0032-hook-decision-consistency.md` | 128571 | 360000 | 231429 |
| `rfcs/0033-hook-session-attestation.md` | 130449 | 360000 | 229551 |
| `rfcs/0034-hook-engineering-status.md` | 131346 | 360000 | 228654 |
| `rfcs/0035-hook-pr-preflight.md` | 131922 | 360000 | 228078 |
| `rfcs/0036-rfc-reader.md` | 142697 | 360000 | 217303 |
| `rfcs/0037-mcp-server.md` | 144135 | 360000 | 215865 |
| `rfcs/0038-tdd-and-verification.md` | 149538 | 360000 | 210462 |
| `rfcs/0040-governance-lifecycle.md` | 238446 | 360000 | 121554 |
| `rfcs/0041-github-issue-governance.md` | 184904 | 360000 | 175096 |
| `rfcs/0042-hook-issue-preflight.md` | 160611 | 360000 | 199389 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 281818 | 360000 | 78182 |
| `rfcs/0044-agent-types.md` | 140093 | 360000 | 219907 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (61223), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 346525 | 360000 | 13475 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (79093), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 338008 | 360000 | 21992 |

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
