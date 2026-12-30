<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 309560 | 405000 | 95440 | none |
| `mission-commander` | 265415 | 450000 | 184585 | {brief}, {named} |
| `rfc-writer` | 524745 (max RFC) | 600000 | 75255 | {rfc}, {brief} |
| `rfc-reviewer` | 322508 (max RFC) | 360000 | 37492 | {rfc} |
| `code-agent` | 357506 (max area) | 360000 | 2494 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7998 | 225000 | 217002 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 184034 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 50386 |
| `rfcs/README.md` | 19028 |

Read-in-full total: 309560 chars | Budget: 405000 chars | Room: 95440 chars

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
| `docs/engineering/active-decisions.md` | 184034 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `rfcs/0000-rfc-process.md` | 50386 |
| `rfcs/README.md` | 19028 |

Read-in-full total: 265415 chars | Budget: 450000 chars | Room: 184585 chars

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
| `rfcs/README.md` | 19028 |
| `docs/engineering/active-decisions.md` | 184034 |
| `docs/engineering/rfc-summary.md` | 11967 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 269808 | 600000 | 330192 |
| `rfcs/0001-architecture.md` | 345648 | 600000 | 254352 |
| `rfcs/0002-data-model-provenance-dedup.md` | 360368 | 600000 | 239632 |
| `rfcs/0003-ingest-adapters.md` | 303944 | 600000 | 296056 |
| `rfcs/0004-threat-model.md` | 347713 | 600000 | 252287 |
| `rfcs/0005-agent-harness.md` | 446966 | 600000 | 153034 |
| `rfcs/0006-exports-and-bates-numbering.md` | 286398 | 600000 | 313602 |
| `rfcs/0007-agent-attestation.md` | 361278 | 600000 | 238722 |
| `rfcs/0008-repository-build-release.md` | 524745 | 600000 | 75255 |
| `rfcs/0009-session-exports.md` | 319837 | 600000 | 280163 |
| `rfcs/0010-updates.md` | 321621 | 600000 | 278379 |
| `rfcs/0011-user-interface.md` | 327290 | 600000 | 272710 |
| `rfcs/0012-search.md` | 419936 | 600000 | 180064 |
| `rfcs/0013-application-files-and-logging.md` | 343171 | 600000 | 256829 |
| `rfcs/0014-harness-evaluation.md` | 400104 | 600000 | 199896 |
| `rfcs/0015-agentic-development.md` | 355266 | 600000 | 244734 |
| `rfcs/0016-change-delivery-lifecycle.md` | 364895 | 600000 | 235105 |
| `rfcs/0017-harness-engineering.md` | 308935 | 600000 | 291065 |
| `rfcs/0018-harness-claude-code.md` | 316042 | 600000 | 283958 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 319447 | 600000 | 280553 |
| `rfcs/0020-harness-antigravity.md` | 314352 | 600000 | 285648 |
| `rfcs/0021-developer-experience-and-releases.md` | 311956 | 600000 | 288044 |
| `rfcs/0022-api-policy-and-budgets.md` | 304240 | 600000 | 295760 |
| `rfcs/0023-harness-codex.md` | 310160 | 600000 | 289840 |
| `rfcs/0024-hook-required-context.md` | 293473 | 600000 | 306527 |
| `rfcs/0025-hook-area-context.md` | 290678 | 600000 | 309322 |
| `rfcs/0026-hook-dependency-check.md` | 288221 | 600000 | 311779 |
| `rfcs/0027-hook-credential-guard.md` | 289040 | 600000 | 310960 |
| `rfcs/0028-hook-corpus-guard.md` | 293653 | 600000 | 306347 |
| `rfcs/0029-hook-test-first.md` | 295625 | 600000 | 304375 |
| `rfcs/0030-hook-format-on-edit.md` | 285386 | 600000 | 314614 |
| `rfcs/0031-hook-lint-on-edit.md` | 285716 | 600000 | 314284 |
| `rfcs/0032-hook-decision-consistency.md` | 284121 | 600000 | 315879 |
| `rfcs/0033-hook-session-attestation.md` | 285999 | 600000 | 314001 |
| `rfcs/0034-hook-engineering-status.md` | 286896 | 600000 | 313104 |
| `rfcs/0035-hook-pr-preflight.md` | 287472 | 600000 | 312528 |
| `rfcs/0036-rfc-reader.md` | 298247 | 600000 | 301753 |
| `rfcs/0037-mcp-server.md` | 299685 | 600000 | 300315 |
| `rfcs/0038-tdd-and-verification.md` | 305088 | 600000 | 294912 |
| `rfcs/0040-governance-lifecycle.md` | 380894 | 600000 | 219106 |
| `rfcs/0041-github-issue-governance.md` | 337188 | 600000 | 262812 |
| `rfcs/0042-hook-issue-preflight.md` | 316161 | 600000 | 283839 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 437368 | 600000 | 162632 |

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
| `rfcs/0001-architecture.md` | 143411 | 360000 | 216589 |
| `rfcs/0002-data-model-provenance-dedup.md` | 158131 | 360000 | 201869 |
| `rfcs/0003-ingest-adapters.md` | 101707 | 360000 | 258293 |
| `rfcs/0004-threat-model.md` | 145476 | 360000 | 214524 |
| `rfcs/0005-agent-harness.md` | 244729 | 360000 | 115271 |
| `rfcs/0006-exports-and-bates-numbering.md` | 84161 | 360000 | 275839 |
| `rfcs/0007-agent-attestation.md` | 159041 | 360000 | 200959 |
| `rfcs/0008-repository-build-release.md` | 322508 | 360000 | 37492 |
| `rfcs/0009-session-exports.md` | 117600 | 360000 | 242400 |
| `rfcs/0010-updates.md` | 119384 | 360000 | 240616 |
| `rfcs/0011-user-interface.md` | 125053 | 360000 | 234947 |
| `rfcs/0012-search.md` | 217699 | 360000 | 142301 |
| `rfcs/0013-application-files-and-logging.md` | 140934 | 360000 | 219066 |
| `rfcs/0014-harness-evaluation.md` | 197867 | 360000 | 162133 |
| `rfcs/0015-agentic-development.md` | 153029 | 360000 | 206971 |
| `rfcs/0016-change-delivery-lifecycle.md` | 162658 | 360000 | 197342 |
| `rfcs/0017-harness-engineering.md` | 106698 | 360000 | 253302 |
| `rfcs/0018-harness-claude-code.md` | 113805 | 360000 | 246195 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 117210 | 360000 | 242790 |
| `rfcs/0020-harness-antigravity.md` | 112115 | 360000 | 247885 |
| `rfcs/0021-developer-experience-and-releases.md` | 109719 | 360000 | 250281 |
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
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 235131 | 360000 | 124869 |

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
| `app-security` | `rfcs/0004-threat-model.md` (77905) | 77905 | 360000 | 282095 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (104650), `rfcs/0008-repository-build-release.md#Design` (116717), `rfcs/0008-repository-build-release.md#Security and privacy` (9184), `rfcs/0040-governance-lifecycle.md#Requirements` (52384), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 333522 | 360000 | 26478 |
| `harness` | `rfcs/0005-agent-harness.md` (177158), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 357506 | 360000 | 2494 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (50386), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19028), `docs/engineering/rfc-summary.md` (11967), `docs/engineering/active-decisions.md` (184034) | 275809 | 360000 | 84191 |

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
