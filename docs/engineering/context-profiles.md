<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 294633 | 405000 | 110367 | none |
| `mission-commander` | 250995 | 450000 | 199005 | {brief}, {named} |
| `rfc-writer` | 511844 (max RFC) | 600000 | 88156 | {rfc}, {brief} |
| `rfc-reviewer` | 356733 (max RFC) | 360000 | 3267 | {rfc} |
| `code-agent` | 349582 (max area) | 360000 | 10418 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `docs/engineering/agentic-development.md` | 43638 |
| `rfcs/0000-rfc-process.md` | 67779 |
| `rfcs/README.md` | 18865 |

Read-in-full total: 294633 chars | Budget: 405000 chars | Room: 110367 chars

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
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `rfcs/0000-rfc-process.md` | 67779 |
| `rfcs/README.md` | 18865 |

Read-in-full total: 250995 chars | Budget: 450000 chars | Room: 199005 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 67779 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18865 |
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 255388 | 600000 | 344612 |
| `rfcs/0001-architecture.md` | 331341 | 600000 | 268659 |
| `rfcs/0002-data-model-provenance-dedup.md` | 345948 | 600000 | 254052 |
| `rfcs/0003-ingest-adapters.md` | 289524 | 600000 | 310476 |
| `rfcs/0004-threat-model.md` | 313118 | 600000 | 286882 |
| `rfcs/0005-agent-harness.md` | 425276 | 600000 | 174724 |
| `rfcs/0006-exports-and-bates-numbering.md` | 271978 | 600000 | 328022 |
| `rfcs/0007-agent-attestation.md` | 346858 | 600000 | 253142 |
| `rfcs/0008-repository-build-release.md` | 511844 | 600000 | 88156 |
| `rfcs/0009-session-exports.md` | 305417 | 600000 | 294583 |
| `rfcs/0010-updates.md` | 307201 | 600000 | 292799 |
| `rfcs/0011-user-interface.md` | 312924 | 600000 | 287076 |
| `rfcs/0012-search.md` | 405516 | 600000 | 194484 |
| `rfcs/0013-application-files-and-logging.md` | 328751 | 600000 | 271249 |
| `rfcs/0014-harness-evaluation.md` | 386386 | 600000 | 213614 |
| `rfcs/0015-agentic-development.md` | 339834 | 600000 | 260166 |
| `rfcs/0016-change-delivery-lifecycle.md` | 350620 | 600000 | 249380 |
| `rfcs/0017-harness-engineering.md` | 294515 | 600000 | 305485 |
| `rfcs/0018-harness-claude-code.md` | 301622 | 600000 | 298378 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 305027 | 600000 | 294973 |
| `rfcs/0020-harness-antigravity.md` | 299932 | 600000 | 300068 |
| `rfcs/0021-developer-experience-and-releases.md` | 297705 | 600000 | 302295 |
| `rfcs/0022-api-policy-and-budgets.md` | 289820 | 600000 | 310180 |
| `rfcs/0023-harness-codex.md` | 295740 | 600000 | 304260 |
| `rfcs/0024-hook-required-context.md` | 279053 | 600000 | 320947 |
| `rfcs/0025-hook-area-context.md` | 276258 | 600000 | 323742 |
| `rfcs/0026-hook-dependency-check.md` | 273801 | 600000 | 326199 |
| `rfcs/0027-hook-credential-guard.md` | 274620 | 600000 | 325380 |
| `rfcs/0028-hook-corpus-guard.md` | 279233 | 600000 | 320767 |
| `rfcs/0029-hook-test-first.md` | 281205 | 600000 | 318795 |
| `rfcs/0030-hook-format-on-edit.md` | 270966 | 600000 | 329034 |
| `rfcs/0031-hook-lint-on-edit.md` | 271296 | 600000 | 328704 |
| `rfcs/0032-hook-decision-consistency.md` | 269701 | 600000 | 330299 |
| `rfcs/0033-hook-session-attestation.md` | 271579 | 600000 | 328421 |
| `rfcs/0034-hook-engineering-status.md` | 272476 | 600000 | 327524 |
| `rfcs/0035-hook-pr-preflight.md` | 273052 | 600000 | 326948 |
| `rfcs/0036-rfc-reader.md` | 283827 | 600000 | 316173 |
| `rfcs/0037-mcp-server.md` | 285265 | 600000 | 314735 |
| `rfcs/0038-tdd-and-verification.md` | 290668 | 600000 | 309332 |
| `rfcs/0040-governance-lifecycle.md` | 366474 | 600000 | 233526 |
| `rfcs/0041-github-issue-governance.md` | 322768 | 600000 | 277232 |
| `rfcs/0042-hook-issue-preflight.md` | 301741 | 600000 | 298259 |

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
| `rfcs/0000-rfc-process.md` | 67779 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18781 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 13717 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 100277 | 360000 | 259723 |
| `rfcs/0001-architecture.md` | 176230 | 360000 | 183770 |
| `rfcs/0002-data-model-provenance-dedup.md` | 190837 | 360000 | 169163 |
| `rfcs/0003-ingest-adapters.md` | 134413 | 360000 | 225587 |
| `rfcs/0004-threat-model.md` | 158007 | 360000 | 201993 |
| `rfcs/0005-agent-harness.md` | 270165 | 360000 | 89835 |
| `rfcs/0006-exports-and-bates-numbering.md` | 116867 | 360000 | 243133 |
| `rfcs/0007-agent-attestation.md` | 191747 | 360000 | 168253 |
| `rfcs/0008-repository-build-release.md` | 356733 | 360000 | 3267 |
| `rfcs/0009-session-exports.md` | 150306 | 360000 | 209694 |
| `rfcs/0010-updates.md` | 152090 | 360000 | 207910 |
| `rfcs/0011-user-interface.md` | 157813 | 360000 | 202187 |
| `rfcs/0012-search.md` | 250405 | 360000 | 109595 |
| `rfcs/0013-application-files-and-logging.md` | 173640 | 360000 | 186360 |
| `rfcs/0014-harness-evaluation.md` | 231275 | 360000 | 128725 |
| `rfcs/0015-agentic-development.md` | 184723 | 360000 | 175277 |
| `rfcs/0016-change-delivery-lifecycle.md` | 195509 | 360000 | 164491 |
| `rfcs/0017-harness-engineering.md` | 139404 | 360000 | 220596 |
| `rfcs/0018-harness-claude-code.md` | 146511 | 360000 | 213489 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 149916 | 360000 | 210084 |
| `rfcs/0020-harness-antigravity.md` | 144821 | 360000 | 215179 |
| `rfcs/0021-developer-experience-and-releases.md` | 142594 | 360000 | 217406 |
| `rfcs/0022-api-policy-and-budgets.md` | 134709 | 360000 | 225291 |
| `rfcs/0023-harness-codex.md` | 140629 | 360000 | 219371 |
| `rfcs/0024-hook-required-context.md` | 123942 | 360000 | 236058 |
| `rfcs/0025-hook-area-context.md` | 121147 | 360000 | 238853 |
| `rfcs/0026-hook-dependency-check.md` | 118690 | 360000 | 241310 |
| `rfcs/0027-hook-credential-guard.md` | 119509 | 360000 | 240491 |
| `rfcs/0028-hook-corpus-guard.md` | 124122 | 360000 | 235878 |
| `rfcs/0029-hook-test-first.md` | 126094 | 360000 | 233906 |
| `rfcs/0030-hook-format-on-edit.md` | 115855 | 360000 | 244145 |
| `rfcs/0031-hook-lint-on-edit.md` | 116185 | 360000 | 243815 |
| `rfcs/0032-hook-decision-consistency.md` | 114590 | 360000 | 245410 |
| `rfcs/0033-hook-session-attestation.md` | 116468 | 360000 | 243532 |
| `rfcs/0034-hook-engineering-status.md` | 117365 | 360000 | 242635 |
| `rfcs/0035-hook-pr-preflight.md` | 117941 | 360000 | 242059 |
| `rfcs/0036-rfc-reader.md` | 128716 | 360000 | 231284 |
| `rfcs/0037-mcp-server.md` | 130154 | 360000 | 229846 |
| `rfcs/0038-tdd-and-verification.md` | 135557 | 360000 | 224443 |
| `rfcs/0040-governance-lifecycle.md` | 211363 | 360000 | 148637 |
| `rfcs/0041-github-issue-governance.md` | 167657 | 360000 | 192343 |
| `rfcs/0042-hook-issue-preflight.md` | 146630 | 360000 | 213370 |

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
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57536) | 74768 | 360000 | 285232 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51813) | 51813 | 360000 | 308187 |
| `app-security` | `rfcs/0004-threat-model.md` (57730) | 57730 | 360000 | 302270 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (141823), `rfcs/0008-repository-build-release.md#Security and privacy` (8036), `rfcs/0040-governance-lifecycle.md#Requirements` (52384), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 333742 | 360000 | 26258 |
| `harness` | `rfcs/0005-agent-harness.md` (169888), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 349582 | 360000 | 10418 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (67779), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18865), `docs/engineering/rfc-summary.md` (11612), `docs/engineering/active-decisions.md` (152739) | 261389 | 360000 | 98611 |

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
| `docs/engineering/research-summary.md` | 7720 |

Read-in-full total: 7720 chars | Budget: 225000 chars | Room: 217280 chars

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
