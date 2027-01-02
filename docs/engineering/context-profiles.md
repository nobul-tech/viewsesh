<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 364129 | 405000 | 40871 | none |
| `mission-commander` | 319973 | 450000 | 130027 | {brief}, {named} |
| `rfc-writer` | 581036 (max RFC) | 600000 | 18964 | {rfc}, {brief} |
| `rfc-reviewer` | 371062 (max RFC) | 360000 | -11062 | {rfc} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 371062 | 360000 | 11062 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 79146 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 364129 chars | Budget: 405000 chars | Room: 40871 chars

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
| `rfcs/0000-rfc-process.md` | 79146 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 319973 chars | Budget: 450000 chars | Room: 130027 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 79146 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 324366 | 600000 | 275634 |
| `rfcs/0001-architecture.md` | 400206 | 600000 | 199794 |
| `rfcs/0002-data-model-provenance-dedup.md` | 414926 | 600000 | 185074 |
| `rfcs/0003-ingest-adapters.md` | 358502 | 600000 | 241498 |
| `rfcs/0004-threat-model.md` | 402203 | 600000 | 197797 |
| `rfcs/0005-agent-harness.md` | 503575 | 600000 | 96425 |
| `rfcs/0006-exports-and-bates-numbering.md` | 340956 | 600000 | 259044 |
| `rfcs/0007-agent-attestation.md` | 415836 | 600000 | 184164 |
| `rfcs/0008-repository-build-release.md` | 581036 | 600000 | 18964 |
| `rfcs/0009-session-exports.md` | 374395 | 600000 | 225605 |
| `rfcs/0010-updates.md` | 376179 | 600000 | 223821 |
| `rfcs/0011-user-interface.md` | 381848 | 600000 | 218152 |
| `rfcs/0012-search.md` | 474494 | 600000 | 125506 |
| `rfcs/0013-application-files-and-logging.md` | 397729 | 600000 | 202271 |
| `rfcs/0014-harness-evaluation.md` | 454549 | 600000 | 145451 |
| `rfcs/0015-agentic-development.md` | 409824 | 600000 | 190176 |
| `rfcs/0016-change-delivery-lifecycle.md` | 419453 | 600000 | 180547 |
| `rfcs/0017-harness-engineering.md` | 363493 | 600000 | 236507 |
| `rfcs/0018-harness-claude-code.md` | 370208 | 600000 | 229792 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 374005 | 600000 | 225995 |
| `rfcs/0020-harness-antigravity.md` | 368419 | 600000 | 231581 |
| `rfcs/0021-developer-experience-and-releases.md` | 366514 | 600000 | 233486 |
| `rfcs/0022-api-policy-and-budgets.md` | 358798 | 600000 | 241202 |
| `rfcs/0023-harness-codex.md` | 364718 | 600000 | 235282 |
| `rfcs/0024-hook-required-context.md` | 348031 | 600000 | 251969 |
| `rfcs/0025-hook-area-context.md` | 345236 | 600000 | 254764 |
| `rfcs/0026-hook-dependency-check.md` | 342779 | 600000 | 257221 |
| `rfcs/0027-hook-credential-guard.md` | 343598 | 600000 | 256402 |
| `rfcs/0028-hook-corpus-guard.md` | 348211 | 600000 | 251789 |
| `rfcs/0029-hook-test-first.md` | 350183 | 600000 | 249817 |
| `rfcs/0030-hook-format-on-edit.md` | 339944 | 600000 | 260056 |
| `rfcs/0031-hook-lint-on-edit.md` | 340274 | 600000 | 259726 |
| `rfcs/0032-hook-decision-consistency.md` | 338679 | 600000 | 261321 |
| `rfcs/0033-hook-session-attestation.md` | 340557 | 600000 | 259443 |
| `rfcs/0034-hook-engineering-status.md` | 341454 | 600000 | 258546 |
| `rfcs/0035-hook-pr-preflight.md` | 342030 | 600000 | 257970 |
| `rfcs/0036-rfc-reader.md` | 352805 | 600000 | 247195 |
| `rfcs/0037-mcp-server.md` | 354243 | 600000 | 245757 |
| `rfcs/0038-tdd-and-verification.md` | 359646 | 600000 | 240354 |
| `rfcs/0040-governance-lifecycle.md` | 448579 | 600000 | 151421 |
| `rfcs/0041-github-issue-governance.md` | 395012 | 600000 | 204988 |
| `rfcs/0042-hook-issue-preflight.md` | 370719 | 600000 | 229281 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 491926 | 600000 | 108074 |
| `rfcs/0044-agent-types.md` | 350201 | 600000 | 249799 |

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
| `rfcs/0000-rfc-process.md` | 79146 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19205 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 16041 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 114392 | 360000 | 245608 |
| `rfcs/0001-architecture.md` | 190232 | 360000 | 169768 |
| `rfcs/0002-data-model-provenance-dedup.md` | 204952 | 360000 | 155048 |
| `rfcs/0003-ingest-adapters.md` | 148528 | 360000 | 211472 |
| `rfcs/0004-threat-model.md` | 192229 | 360000 | 167771 |
| `rfcs/0005-agent-harness.md` | 293601 | 360000 | 66399 |
| `rfcs/0006-exports-and-bates-numbering.md` | 130982 | 360000 | 229018 |
| `rfcs/0007-agent-attestation.md` | 205862 | 360000 | 154138 |
| `rfcs/0008-repository-build-release.md` | 371062 | 360000 | -11062 |
| `rfcs/0009-session-exports.md` | 164421 | 360000 | 195579 |
| `rfcs/0010-updates.md` | 166205 | 360000 | 193795 |
| `rfcs/0011-user-interface.md` | 171874 | 360000 | 188126 |
| `rfcs/0012-search.md` | 264520 | 360000 | 95480 |
| `rfcs/0013-application-files-and-logging.md` | 187755 | 360000 | 172245 |
| `rfcs/0014-harness-evaluation.md` | 244575 | 360000 | 115425 |
| `rfcs/0015-agentic-development.md` | 199850 | 360000 | 160150 |
| `rfcs/0016-change-delivery-lifecycle.md` | 209479 | 360000 | 150521 |
| `rfcs/0017-harness-engineering.md` | 153519 | 360000 | 206481 |
| `rfcs/0018-harness-claude-code.md` | 160234 | 360000 | 199766 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 164031 | 360000 | 195969 |
| `rfcs/0020-harness-antigravity.md` | 158445 | 360000 | 201555 |
| `rfcs/0021-developer-experience-and-releases.md` | 156540 | 360000 | 203460 |
| `rfcs/0022-api-policy-and-budgets.md` | 148824 | 360000 | 211176 |
| `rfcs/0023-harness-codex.md` | 154744 | 360000 | 205256 |
| `rfcs/0024-hook-required-context.md` | 138057 | 360000 | 221943 |
| `rfcs/0025-hook-area-context.md` | 135262 | 360000 | 224738 |
| `rfcs/0026-hook-dependency-check.md` | 132805 | 360000 | 227195 |
| `rfcs/0027-hook-credential-guard.md` | 133624 | 360000 | 226376 |
| `rfcs/0028-hook-corpus-guard.md` | 138237 | 360000 | 221763 |
| `rfcs/0029-hook-test-first.md` | 140209 | 360000 | 219791 |
| `rfcs/0030-hook-format-on-edit.md` | 129970 | 360000 | 230030 |
| `rfcs/0031-hook-lint-on-edit.md` | 130300 | 360000 | 229700 |
| `rfcs/0032-hook-decision-consistency.md` | 128705 | 360000 | 231295 |
| `rfcs/0033-hook-session-attestation.md` | 130583 | 360000 | 229417 |
| `rfcs/0034-hook-engineering-status.md` | 131480 | 360000 | 228520 |
| `rfcs/0035-hook-pr-preflight.md` | 132056 | 360000 | 227944 |
| `rfcs/0036-rfc-reader.md` | 142831 | 360000 | 217169 |
| `rfcs/0037-mcp-server.md` | 144269 | 360000 | 215731 |
| `rfcs/0038-tdd-and-verification.md` | 149672 | 360000 | 210328 |
| `rfcs/0040-governance-lifecycle.md` | 238605 | 360000 | 121395 |
| `rfcs/0041-github-issue-governance.md` | 185038 | 360000 | 174962 |
| `rfcs/0042-hook-issue-preflight.md` | 160745 | 360000 | 199255 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 281952 | 360000 | 78048 |
| `rfcs/0044-agent-types.md` | 140227 | 360000 | 219773 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (61228), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 346530 | 360000 | 13470 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (79146), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 338061 | 360000 | 21939 |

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
