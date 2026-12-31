<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 340491 | 405000 | 64509 | none |
| `mission-commander` | 296346 | 450000 | 153654 | {brief}, {named} |
| `rfc-writer` | 557450 (max RFC) | 600000 | 42550 | {rfc}, {brief} |
| `rfc-reviewer` | 358830 (max RFC) | 360000 | 1170 | {rfc} |
| `code-agent` | 350671 (max area) | 360000 | 9329 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 197246 |
| `docs/engineering/rfc-summary.md` | 11977 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 340491 chars | Budget: 405000 chars | Room: 64509 chars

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
| `docs/engineering/active-decisions.md` | 197246 |
| `docs/engineering/rfc-summary.md` | 11977 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 296346 chars | Budget: 450000 chars | Room: 153654 chars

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
| `docs/engineering/active-decisions.md` | 197246 |
| `docs/engineering/rfc-summary.md` | 11977 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 300739 | 600000 | 299261 |
| `rfcs/0001-architecture.md` | 376579 | 600000 | 223421 |
| `rfcs/0002-data-model-provenance-dedup.md` | 391299 | 600000 | 208701 |
| `rfcs/0003-ingest-adapters.md` | 334875 | 600000 | 265125 |
| `rfcs/0004-threat-model.md` | 379485 | 600000 | 220515 |
| `rfcs/0005-agent-harness.md` | 471062 | 600000 | 128938 |
| `rfcs/0006-exports-and-bates-numbering.md` | 317329 | 600000 | 282671 |
| `rfcs/0007-agent-attestation.md` | 392209 | 600000 | 207791 |
| `rfcs/0008-repository-build-release.md` | 557450 | 600000 | 42550 |
| `rfcs/0009-session-exports.md` | 350768 | 600000 | 249232 |
| `rfcs/0010-updates.md` | 352552 | 600000 | 247448 |
| `rfcs/0011-user-interface.md` | 358221 | 600000 | 241779 |
| `rfcs/0012-search.md` | 450867 | 600000 | 149133 |
| `rfcs/0013-application-files-and-logging.md` | 374102 | 600000 | 225898 |
| `rfcs/0014-harness-evaluation.md` | 431035 | 600000 | 168965 |
| `rfcs/0015-agentic-development.md` | 386197 | 600000 | 213803 |
| `rfcs/0016-change-delivery-lifecycle.md` | 395826 | 600000 | 204174 |
| `rfcs/0017-harness-engineering.md` | 339866 | 600000 | 260134 |
| `rfcs/0018-harness-claude-code.md` | 346973 | 600000 | 253027 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 350378 | 600000 | 249622 |
| `rfcs/0020-harness-antigravity.md` | 345283 | 600000 | 254717 |
| `rfcs/0021-developer-experience-and-releases.md` | 342887 | 600000 | 257113 |
| `rfcs/0022-api-policy-and-budgets.md` | 335171 | 600000 | 264829 |
| `rfcs/0023-harness-codex.md` | 341091 | 600000 | 258909 |
| `rfcs/0024-hook-required-context.md` | 324404 | 600000 | 275596 |
| `rfcs/0025-hook-area-context.md` | 321609 | 600000 | 278391 |
| `rfcs/0026-hook-dependency-check.md` | 319152 | 600000 | 280848 |
| `rfcs/0027-hook-credential-guard.md` | 319971 | 600000 | 280029 |
| `rfcs/0028-hook-corpus-guard.md` | 324584 | 600000 | 275416 |
| `rfcs/0029-hook-test-first.md` | 326556 | 600000 | 273444 |
| `rfcs/0030-hook-format-on-edit.md` | 316317 | 600000 | 283683 |
| `rfcs/0031-hook-lint-on-edit.md` | 316647 | 600000 | 283353 |
| `rfcs/0032-hook-decision-consistency.md` | 315052 | 600000 | 284948 |
| `rfcs/0033-hook-session-attestation.md` | 316930 | 600000 | 283070 |
| `rfcs/0034-hook-engineering-status.md` | 317827 | 600000 | 282173 |
| `rfcs/0035-hook-pr-preflight.md` | 318403 | 600000 | 281597 |
| `rfcs/0036-rfc-reader.md` | 329178 | 600000 | 270822 |
| `rfcs/0037-mcp-server.md` | 330616 | 600000 | 269384 |
| `rfcs/0038-tdd-and-verification.md` | 336019 | 600000 | 263981 |
| `rfcs/0040-governance-lifecycle.md` | 411825 | 600000 | 188175 |
| `rfcs/0041-github-issue-governance.md` | 368119 | 600000 | 231881 |
| `rfcs/0042-hook-issue-preflight.md` | 347092 | 600000 | 252908 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 468299 | 600000 | 131701 |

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
| `rfcs/0005-agent-harness.md` | 272442 | 360000 | 87558 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118709 | 360000 | 241291 |
| `rfcs/0007-agent-attestation.md` | 193589 | 360000 | 166411 |
| `rfcs/0008-repository-build-release.md` | 358830 | 360000 | 1170 |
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
| `rfcs/0040-governance-lifecycle.md` | 213205 | 360000 | 146795 |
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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105711), `rfcs/0008-repository-build-release.md#Design` (116817), `rfcs/0008-repository-build-release.md#Security and privacy` (9647), `rfcs/0040-governance-lifecycle.md#Requirements` (52384), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 335146 | 360000 | 24854 |
| `harness` | `rfcs/0005-agent-harness.md` (170323), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 350671 | 360000 | 9329 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68064), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19059), `docs/engineering/rfc-summary.md` (11977), `docs/engineering/active-decisions.md` (197246) | 306740 | 360000 | 53260 |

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
