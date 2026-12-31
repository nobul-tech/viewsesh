<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 329403 | 405000 | 75597 | none |
| `mission-commander` | 285258 | 450000 | 164742 | {brief}, {named} |
| `rfc-writer` | 544588 (max RFC) | 600000 | 55412 | {rfc}, {brief} |
| `rfc-reviewer` | 356776 (max RFC) | 360000 | 3224 | {rfc} |
| `code-agent` | 350654 (max area) | 360000 | 9346 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 186168 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 329403 chars | Budget: 405000 chars | Room: 75597 chars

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
| `docs/engineering/active-decisions.md` | 186168 |
| `docs/engineering/rfc-summary.md` | 11967 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19059 |

Read-in-full total: 285258 chars | Budget: 450000 chars | Room: 164742 chars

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
| `docs/engineering/active-decisions.md` | 186168 |
| `docs/engineering/rfc-summary.md` | 11967 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 289651 | 600000 | 310349 |
| `rfcs/0001-architecture.md` | 365491 | 600000 | 234509 |
| `rfcs/0002-data-model-provenance-dedup.md` | 380211 | 600000 | 219789 |
| `rfcs/0003-ingest-adapters.md` | 323787 | 600000 | 276213 |
| `rfcs/0004-threat-model.md` | 367556 | 600000 | 232444 |
| `rfcs/0005-agent-harness.md` | 459957 | 600000 | 140043 |
| `rfcs/0006-exports-and-bates-numbering.md` | 306241 | 600000 | 293759 |
| `rfcs/0007-agent-attestation.md` | 381121 | 600000 | 218879 |
| `rfcs/0008-repository-build-release.md` | 544588 | 600000 | 55412 |
| `rfcs/0009-session-exports.md` | 339680 | 600000 | 260320 |
| `rfcs/0010-updates.md` | 341464 | 600000 | 258536 |
| `rfcs/0011-user-interface.md` | 347133 | 600000 | 252867 |
| `rfcs/0012-search.md` | 439779 | 600000 | 160221 |
| `rfcs/0013-application-files-and-logging.md` | 363014 | 600000 | 236986 |
| `rfcs/0014-harness-evaluation.md` | 419947 | 600000 | 180053 |
| `rfcs/0015-agentic-development.md` | 375109 | 600000 | 224891 |
| `rfcs/0016-change-delivery-lifecycle.md` | 384738 | 600000 | 215262 |
| `rfcs/0017-harness-engineering.md` | 328778 | 600000 | 271222 |
| `rfcs/0018-harness-claude-code.md` | 335885 | 600000 | 264115 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 339290 | 600000 | 260710 |
| `rfcs/0020-harness-antigravity.md` | 334195 | 600000 | 265805 |
| `rfcs/0021-developer-experience-and-releases.md` | 331799 | 600000 | 268201 |
| `rfcs/0022-api-policy-and-budgets.md` | 324083 | 600000 | 275917 |
| `rfcs/0023-harness-codex.md` | 330003 | 600000 | 269997 |
| `rfcs/0024-hook-required-context.md` | 313316 | 600000 | 286684 |
| `rfcs/0025-hook-area-context.md` | 310521 | 600000 | 289479 |
| `rfcs/0026-hook-dependency-check.md` | 308064 | 600000 | 291936 |
| `rfcs/0027-hook-credential-guard.md` | 308883 | 600000 | 291117 |
| `rfcs/0028-hook-corpus-guard.md` | 313496 | 600000 | 286504 |
| `rfcs/0029-hook-test-first.md` | 315468 | 600000 | 284532 |
| `rfcs/0030-hook-format-on-edit.md` | 305229 | 600000 | 294771 |
| `rfcs/0031-hook-lint-on-edit.md` | 305559 | 600000 | 294441 |
| `rfcs/0032-hook-decision-consistency.md` | 303964 | 600000 | 296036 |
| `rfcs/0033-hook-session-attestation.md` | 305842 | 600000 | 294158 |
| `rfcs/0034-hook-engineering-status.md` | 306739 | 600000 | 293261 |
| `rfcs/0035-hook-pr-preflight.md` | 307315 | 600000 | 292685 |
| `rfcs/0036-rfc-reader.md` | 318090 | 600000 | 281910 |
| `rfcs/0037-mcp-server.md` | 319528 | 600000 | 280472 |
| `rfcs/0038-tdd-and-verification.md` | 324931 | 600000 | 275069 |
| `rfcs/0040-governance-lifecycle.md` | 400737 | 600000 | 199263 |
| `rfcs/0041-github-issue-governance.md` | 357031 | 600000 | 242969 |
| `rfcs/0042-hook-issue-preflight.md` | 336004 | 600000 | 263996 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 457211 | 600000 | 142789 |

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
| `agents/skills/rfc-reviewer/SKILL.md` | 18781 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 14994 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 101839 | 360000 | 258161 |
| `rfcs/0001-architecture.md` | 177679 | 360000 | 182321 |
| `rfcs/0002-data-model-provenance-dedup.md` | 192399 | 360000 | 167601 |
| `rfcs/0003-ingest-adapters.md` | 135975 | 360000 | 224025 |
| `rfcs/0004-threat-model.md` | 179744 | 360000 | 180256 |
| `rfcs/0005-agent-harness.md` | 272145 | 360000 | 87855 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118429 | 360000 | 241571 |
| `rfcs/0007-agent-attestation.md` | 193309 | 360000 | 166691 |
| `rfcs/0008-repository-build-release.md` | 356776 | 360000 | 3224 |
| `rfcs/0009-session-exports.md` | 151868 | 360000 | 208132 |
| `rfcs/0010-updates.md` | 153652 | 360000 | 206348 |
| `rfcs/0011-user-interface.md` | 159321 | 360000 | 200679 |
| `rfcs/0012-search.md` | 251967 | 360000 | 108033 |
| `rfcs/0013-application-files-and-logging.md` | 175202 | 360000 | 184798 |
| `rfcs/0014-harness-evaluation.md` | 232135 | 360000 | 127865 |
| `rfcs/0015-agentic-development.md` | 187297 | 360000 | 172703 |
| `rfcs/0016-change-delivery-lifecycle.md` | 196926 | 360000 | 163074 |
| `rfcs/0017-harness-engineering.md` | 140966 | 360000 | 219034 |
| `rfcs/0018-harness-claude-code.md` | 148073 | 360000 | 211927 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 151478 | 360000 | 208522 |
| `rfcs/0020-harness-antigravity.md` | 146383 | 360000 | 213617 |
| `rfcs/0021-developer-experience-and-releases.md` | 143987 | 360000 | 216013 |
| `rfcs/0022-api-policy-and-budgets.md` | 136271 | 360000 | 223729 |
| `rfcs/0023-harness-codex.md` | 142191 | 360000 | 217809 |
| `rfcs/0024-hook-required-context.md` | 125504 | 360000 | 234496 |
| `rfcs/0025-hook-area-context.md` | 122709 | 360000 | 237291 |
| `rfcs/0026-hook-dependency-check.md` | 120252 | 360000 | 239748 |
| `rfcs/0027-hook-credential-guard.md` | 121071 | 360000 | 238929 |
| `rfcs/0028-hook-corpus-guard.md` | 125684 | 360000 | 234316 |
| `rfcs/0029-hook-test-first.md` | 127656 | 360000 | 232344 |
| `rfcs/0030-hook-format-on-edit.md` | 117417 | 360000 | 242583 |
| `rfcs/0031-hook-lint-on-edit.md` | 117747 | 360000 | 242253 |
| `rfcs/0032-hook-decision-consistency.md` | 116152 | 360000 | 243848 |
| `rfcs/0033-hook-session-attestation.md` | 118030 | 360000 | 241970 |
| `rfcs/0034-hook-engineering-status.md` | 118927 | 360000 | 241073 |
| `rfcs/0035-hook-pr-preflight.md` | 119503 | 360000 | 240497 |
| `rfcs/0036-rfc-reader.md` | 130278 | 360000 | 229722 |
| `rfcs/0037-mcp-server.md` | 131716 | 360000 | 228284 |
| `rfcs/0038-tdd-and-verification.md` | 137119 | 360000 | 222881 |
| `rfcs/0040-governance-lifecycle.md` | 212925 | 360000 | 147075 |
| `rfcs/0041-github-issue-governance.md` | 169219 | 360000 | 190781 |
| `rfcs/0042-hook-issue-preflight.md` | 148192 | 360000 | 211808 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 269399 | 360000 | 90601 |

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
| `harness` | `rfcs/0005-agent-harness.md` (170306), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 350654 | 360000 | 9346 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68064), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19059), `docs/engineering/rfc-summary.md` (11967), `docs/engineering/active-decisions.md` (186168) | 295652 | 360000 | 64348 |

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
