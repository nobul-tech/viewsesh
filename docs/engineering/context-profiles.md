<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 275075 | 405000 | 129925 | none |
| `mission-commander` | 231437 | 450000 | 218563 | {brief}, {named} |
| `rfc-writer` | 492286 (max RFC) | 600000 | 107714 | {rfc}, {brief} |
| `rfc-reviewer` | 324027 (max RFC) | 360000 | 35973 | {rfc} |
| `code-agent` | 356852 (max area) | 360000 | 3148 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 57624 | 360000 | 302376 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 150605 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `docs/engineering/agentic-development.md` | 43638 |
| `rfcs/0000-rfc-process.md` | 50386 |
| `rfcs/README.md` | 18834 |

Read-in-full total: 275075 chars | Budget: 405000 chars | Room: 129925 chars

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
| `docs/engineering/active-decisions.md` | 150605 |
| `docs/engineering/rfc-summary.md` | 11612 |
| `rfcs/0000-rfc-process.md` | 50386 |
| `rfcs/README.md` | 18834 |

Read-in-full total: 231437 chars | Budget: 450000 chars | Room: 218563 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 50386 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18834 |
| `docs/engineering/active-decisions.md` | 150605 |
| `docs/engineering/rfc-summary.md` | 11612 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 235830 | 600000 | 364170 |
| `rfcs/0001-architecture.md` | 311783 | 600000 | 288217 |
| `rfcs/0002-data-model-provenance-dedup.md` | 326390 | 600000 | 273610 |
| `rfcs/0003-ingest-adapters.md` | 269966 | 600000 | 330034 |
| `rfcs/0004-threat-model.md` | 293560 | 600000 | 306440 |
| `rfcs/0005-agent-harness.md` | 412988 | 600000 | 187012 |
| `rfcs/0006-exports-and-bates-numbering.md` | 252420 | 600000 | 347580 |
| `rfcs/0007-agent-attestation.md` | 327300 | 600000 | 272700 |
| `rfcs/0008-repository-build-release.md` | 492286 | 600000 | 107714 |
| `rfcs/0009-session-exports.md` | 285859 | 600000 | 314141 |
| `rfcs/0010-updates.md` | 287643 | 600000 | 312357 |
| `rfcs/0011-user-interface.md` | 293366 | 600000 | 306634 |
| `rfcs/0012-search.md` | 385958 | 600000 | 214042 |
| `rfcs/0013-application-files-and-logging.md` | 309193 | 600000 | 290807 |
| `rfcs/0014-harness-evaluation.md` | 366828 | 600000 | 233172 |
| `rfcs/0015-agentic-development.md` | 320276 | 600000 | 279724 |
| `rfcs/0016-change-delivery-lifecycle.md` | 331062 | 600000 | 268938 |
| `rfcs/0017-harness-engineering.md` | 274957 | 600000 | 325043 |
| `rfcs/0018-harness-claude-code.md` | 282064 | 600000 | 317936 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 285469 | 600000 | 314531 |
| `rfcs/0020-harness-antigravity.md` | 280374 | 600000 | 319626 |
| `rfcs/0021-developer-experience-and-releases.md` | 278147 | 600000 | 321853 |
| `rfcs/0022-api-policy-and-budgets.md` | 270262 | 600000 | 329738 |
| `rfcs/0023-harness-codex.md` | 276182 | 600000 | 323818 |
| `rfcs/0024-hook-required-context.md` | 259495 | 600000 | 340505 |
| `rfcs/0025-hook-area-context.md` | 256700 | 600000 | 343300 |
| `rfcs/0026-hook-dependency-check.md` | 254243 | 600000 | 345757 |
| `rfcs/0027-hook-credential-guard.md` | 255062 | 600000 | 344938 |
| `rfcs/0028-hook-corpus-guard.md` | 259675 | 600000 | 340325 |
| `rfcs/0029-hook-test-first.md` | 261647 | 600000 | 338353 |
| `rfcs/0030-hook-format-on-edit.md` | 251408 | 600000 | 348592 |
| `rfcs/0031-hook-lint-on-edit.md` | 251738 | 600000 | 348262 |
| `rfcs/0032-hook-decision-consistency.md` | 250143 | 600000 | 349857 |
| `rfcs/0033-hook-session-attestation.md` | 252021 | 600000 | 347979 |
| `rfcs/0034-hook-engineering-status.md` | 252918 | 600000 | 347082 |
| `rfcs/0035-hook-pr-preflight.md` | 253494 | 600000 | 346506 |
| `rfcs/0036-rfc-reader.md` | 264269 | 600000 | 335731 |
| `rfcs/0037-mcp-server.md` | 265707 | 600000 | 334293 |
| `rfcs/0038-tdd-and-verification.md` | 271110 | 600000 | 328890 |
| `rfcs/0040-governance-lifecycle.md` | 346916 | 600000 | 253084 |
| `rfcs/0041-github-issue-governance.md` | 303210 | 600000 | 296790 |
| `rfcs/0042-hook-issue-preflight.md` | 282183 | 600000 | 317817 |

## rfc-reviewer

Lean orchestrator context profile for independent, read-only,
subagent-orchestrated RFC engineering review across Pass 0 and Passes 1 to 4.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `docs/methodology.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 50386 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17185 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 67571 | 360000 | 292429 |
| `rfcs/0001-architecture.md` | 143524 | 360000 | 216476 |
| `rfcs/0002-data-model-provenance-dedup.md` | 158131 | 360000 | 201869 |
| `rfcs/0003-ingest-adapters.md` | 101707 | 360000 | 258293 |
| `rfcs/0004-threat-model.md` | 125301 | 360000 | 234699 |
| `rfcs/0005-agent-harness.md` | 244729 | 360000 | 115271 |
| `rfcs/0006-exports-and-bates-numbering.md` | 84161 | 360000 | 275839 |
| `rfcs/0007-agent-attestation.md` | 159041 | 360000 | 200959 |
| `rfcs/0008-repository-build-release.md` | 324027 | 360000 | 35973 |
| `rfcs/0009-session-exports.md` | 117600 | 360000 | 242400 |
| `rfcs/0010-updates.md` | 119384 | 360000 | 240616 |
| `rfcs/0011-user-interface.md` | 125107 | 360000 | 234893 |
| `rfcs/0012-search.md` | 217699 | 360000 | 142301 |
| `rfcs/0013-application-files-and-logging.md` | 140934 | 360000 | 219066 |
| `rfcs/0014-harness-evaluation.md` | 198569 | 360000 | 161431 |
| `rfcs/0015-agentic-development.md` | 152017 | 360000 | 207983 |
| `rfcs/0016-change-delivery-lifecycle.md` | 162803 | 360000 | 197197 |
| `rfcs/0017-harness-engineering.md` | 106698 | 360000 | 253302 |
| `rfcs/0018-harness-claude-code.md` | 113805 | 360000 | 246195 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 117210 | 360000 | 242790 |
| `rfcs/0020-harness-antigravity.md` | 112115 | 360000 | 247885 |
| `rfcs/0021-developer-experience-and-releases.md` | 109888 | 360000 | 250112 |
| `rfcs/0022-api-policy-and-budgets.md` | 102003 | 360000 | 257997 |
| `rfcs/0023-harness-codex.md` | 107923 | 360000 | 252077 |
| `rfcs/0024-hook-required-context.md` | 91236 | 360000 | 268764 |
| `rfcs/0025-hook-area-context.md` | 88441 | 360000 | 271559 |
| `rfcs/0026-hook-dependency-check.md` | 85984 | 360000 | 274016 |
| `rfcs/0027-hook-credential-guard.md` | 86803 | 360000 | 273197 |
| `rfcs/0028-hook-corpus-guard.md` | 91416 | 360000 | 268584 |
| `rfcs/0029-hook-test-first.md` | 93388 | 360000 | 266612 |
| `rfcs/0030-hook-format-on-edit.md` | 83149 | 360000 | 276851 |
| `rfcs/0031-hook-lint-on-edit.md` | 83479 | 360000 | 276521 |
| `rfcs/0032-hook-decision-consistency.md` | 81884 | 360000 | 278116 |
| `rfcs/0033-hook-session-attestation.md` | 83762 | 360000 | 276238 |
| `rfcs/0034-hook-engineering-status.md` | 84659 | 360000 | 275341 |
| `rfcs/0035-hook-pr-preflight.md` | 85235 | 360000 | 274765 |
| `rfcs/0036-rfc-reader.md` | 96010 | 360000 | 263990 |
| `rfcs/0037-mcp-server.md` | 97448 | 360000 | 262552 |
| `rfcs/0038-tdd-and-verification.md` | 102851 | 360000 | 257149 |
| `rfcs/0040-governance-lifecycle.md` | 178657 | 360000 | 181343 |
| `rfcs/0041-github-issue-governance.md` | 134951 | 360000 | 225049 |
| `rfcs/0042-hook-issue-preflight.md` | 113924 | 360000 | 246076 |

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
| `harness` | `rfcs/0005-agent-harness.md` (177158), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 356852 | 360000 | 3148 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (50386), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18834), `docs/engineering/rfc-summary.md` (11612), `docs/engineering/active-decisions.md` (150605) | 241831 | 360000 | 118169 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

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

Context profile for independent read-only compliance verification against RFCs,
settled decisions, design principles, and failure-action rules.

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
| `rfcs/0005-agent-harness.md#Hooks` | 12315 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 6182 |

Read-in-full total: 57624 chars | Budget: 360000 chars | Room: 302376 chars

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
