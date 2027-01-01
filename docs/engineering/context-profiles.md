<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 343912 | 405000 | 61088 | none |
| `mission-commander` | 299767 | 450000 | 150233 | {brief}, {named} |
| `rfc-writer` | 560830 (max RFC) | 600000 | 39170 | {rfc}, {brief} |
| `rfc-reviewer` | 358789 (max RFC) | 360000 | 1211 | {rfc} |
| `code-agent` | 354980 (max area) | 360000 | 5020 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 200667 |
| `docs/engineering/rfc-summary.md` | 11977 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 343912 chars | Budget: 405000 chars | Room: 61088 chars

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
| `docs/engineering/active-decisions.md` | 200667 |
| `docs/engineering/rfc-summary.md` | 11977 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 299767 chars | Budget: 450000 chars | Room: 150233 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19059 |
| `docs/engineering/active-decisions.md` | 200667 |
| `docs/engineering/rfc-summary.md` | 11977 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 304160 | 600000 | 295840 |
| `rfcs/0001-architecture.md` | 380000 | 600000 | 220000 |
| `rfcs/0002-data-model-provenance-dedup.md` | 394720 | 600000 | 205280 |
| `rfcs/0003-ingest-adapters.md` | 338296 | 600000 | 261704 |
| `rfcs/0004-threat-model.md` | 382906 | 600000 | 217094 |
| `rfcs/0005-agent-harness.md` | 478792 | 600000 | 121208 |
| `rfcs/0006-exports-and-bates-numbering.md` | 320750 | 600000 | 279250 |
| `rfcs/0007-agent-attestation.md` | 395630 | 600000 | 204370 |
| `rfcs/0008-repository-build-release.md` | 560830 | 600000 | 39170 |
| `rfcs/0009-session-exports.md` | 354189 | 600000 | 245811 |
| `rfcs/0010-updates.md` | 355973 | 600000 | 244027 |
| `rfcs/0011-user-interface.md` | 361642 | 600000 | 238358 |
| `rfcs/0012-search.md` | 454288 | 600000 | 145712 |
| `rfcs/0013-application-files-and-logging.md` | 377523 | 600000 | 222477 |
| `rfcs/0014-harness-evaluation.md` | 434456 | 600000 | 165544 |
| `rfcs/0015-agentic-development.md` | 389618 | 600000 | 210382 |
| `rfcs/0016-change-delivery-lifecycle.md` | 399247 | 600000 | 200753 |
| `rfcs/0017-harness-engineering.md` | 343287 | 600000 | 256713 |
| `rfcs/0018-harness-claude-code.md` | 350394 | 600000 | 249606 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 353799 | 600000 | 246201 |
| `rfcs/0020-harness-antigravity.md` | 348704 | 600000 | 251296 |
| `rfcs/0021-developer-experience-and-releases.md` | 346308 | 600000 | 253692 |
| `rfcs/0022-api-policy-and-budgets.md` | 338592 | 600000 | 261408 |
| `rfcs/0023-harness-codex.md` | 344512 | 600000 | 255488 |
| `rfcs/0024-hook-required-context.md` | 327825 | 600000 | 272175 |
| `rfcs/0025-hook-area-context.md` | 325030 | 600000 | 274970 |
| `rfcs/0026-hook-dependency-check.md` | 322573 | 600000 | 277427 |
| `rfcs/0027-hook-credential-guard.md` | 323392 | 600000 | 276608 |
| `rfcs/0028-hook-corpus-guard.md` | 328005 | 600000 | 271995 |
| `rfcs/0029-hook-test-first.md` | 329977 | 600000 | 270023 |
| `rfcs/0030-hook-format-on-edit.md` | 319738 | 600000 | 280262 |
| `rfcs/0031-hook-lint-on-edit.md` | 320068 | 600000 | 279932 |
| `rfcs/0032-hook-decision-consistency.md` | 318473 | 600000 | 281527 |
| `rfcs/0033-hook-session-attestation.md` | 320351 | 600000 | 279649 |
| `rfcs/0034-hook-engineering-status.md` | 321248 | 600000 | 278752 |
| `rfcs/0035-hook-pr-preflight.md` | 321824 | 600000 | 278176 |
| `rfcs/0036-rfc-reader.md` | 332599 | 600000 | 267401 |
| `rfcs/0037-mcp-server.md` | 334037 | 600000 | 265963 |
| `rfcs/0038-tdd-and-verification.md` | 339440 | 600000 | 260560 |
| `rfcs/0040-governance-lifecycle.md` | 422735 | 600000 | 177265 |
| `rfcs/0041-github-issue-governance.md` | 371540 | 600000 | 228460 |
| `rfcs/0042-hook-issue-preflight.md` | 350513 | 600000 | 249487 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 471720 | 600000 | 128280 |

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
| `rfcs/0000-rfc-process.md` | 68064 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18778 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102119 | 360000 | 257881 |
| `rfcs/0001-architecture.md` | 177959 | 360000 | 182041 |
| `rfcs/0002-data-model-provenance-dedup.md` | 192679 | 360000 | 167321 |
| `rfcs/0003-ingest-adapters.md` | 136255 | 360000 | 223745 |
| `rfcs/0004-threat-model.md` | 180865 | 360000 | 179135 |
| `rfcs/0005-agent-harness.md` | 276751 | 360000 | 83249 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118709 | 360000 | 241291 |
| `rfcs/0007-agent-attestation.md` | 193589 | 360000 | 166411 |
| `rfcs/0008-repository-build-release.md` | 358789 | 360000 | 1211 |
| `rfcs/0009-session-exports.md` | 152148 | 360000 | 207852 |
| `rfcs/0010-updates.md` | 153932 | 360000 | 206068 |
| `rfcs/0011-user-interface.md` | 159601 | 360000 | 200399 |
| `rfcs/0012-search.md` | 252247 | 360000 | 107753 |
| `rfcs/0013-application-files-and-logging.md` | 175482 | 360000 | 184518 |
| `rfcs/0014-harness-evaluation.md` | 232415 | 360000 | 127585 |
| `rfcs/0015-agentic-development.md` | 187577 | 360000 | 172423 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197206 | 360000 | 162794 |
| `rfcs/0017-harness-engineering.md` | 141246 | 360000 | 218754 |
| `rfcs/0018-harness-claude-code.md` | 148353 | 360000 | 211647 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 151758 | 360000 | 208242 |
| `rfcs/0020-harness-antigravity.md` | 146663 | 360000 | 213337 |
| `rfcs/0021-developer-experience-and-releases.md` | 144267 | 360000 | 215733 |
| `rfcs/0022-api-policy-and-budgets.md` | 136551 | 360000 | 223449 |
| `rfcs/0023-harness-codex.md` | 142471 | 360000 | 217529 |
| `rfcs/0024-hook-required-context.md` | 125784 | 360000 | 234216 |
| `rfcs/0025-hook-area-context.md` | 122989 | 360000 | 237011 |
| `rfcs/0026-hook-dependency-check.md` | 120532 | 360000 | 239468 |
| `rfcs/0027-hook-credential-guard.md` | 121351 | 360000 | 238649 |
| `rfcs/0028-hook-corpus-guard.md` | 125964 | 360000 | 234036 |
| `rfcs/0029-hook-test-first.md` | 127936 | 360000 | 232064 |
| `rfcs/0030-hook-format-on-edit.md` | 117697 | 360000 | 242303 |
| `rfcs/0031-hook-lint-on-edit.md` | 118027 | 360000 | 241973 |
| `rfcs/0032-hook-decision-consistency.md` | 116432 | 360000 | 243568 |
| `rfcs/0033-hook-session-attestation.md` | 118310 | 360000 | 241690 |
| `rfcs/0034-hook-engineering-status.md` | 119207 | 360000 | 240793 |
| `rfcs/0035-hook-pr-preflight.md` | 119783 | 360000 | 240217 |
| `rfcs/0036-rfc-reader.md` | 130558 | 360000 | 229442 |
| `rfcs/0037-mcp-server.md` | 131996 | 360000 | 228004 |
| `rfcs/0038-tdd-and-verification.md` | 137399 | 360000 | 222601 |
| `rfcs/0040-governance-lifecycle.md` | 220694 | 360000 | 139306 |
| `rfcs/0041-github-issue-governance.md` | 169499 | 360000 | 190501 |
| `rfcs/0042-hook-issue-preflight.md` | 148472 | 360000 | 211528 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 269679 | 360000 | 90321 |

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
| `app-security` | `rfcs/0004-threat-model.md` (78746) | 78746 | 360000 | 281254 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57696), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 340341 | 360000 | 19659 |
| `harness` | `rfcs/0005-agent-harness.md` (174632), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 354980 | 360000 | 5020 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68064), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19059), `docs/engineering/rfc-summary.md` (11977), `docs/engineering/active-decisions.md` (200667) | 310161 | 360000 | 49839 |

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
