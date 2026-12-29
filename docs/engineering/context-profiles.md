<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 264646 | 405000 | 140354 | none |
| `mission-commander` | 221257 | 450000 | 228743 | {brief}, {named} |
| `rfc-writer` | 475754 (max RFC) | 600000 | 124246 | {rfc}, {brief} |
| `rfc-reviewer` | 311423 (max RFC) | 360000 | 48577 | {rfc} |
| `code-agent` | 348163 (max area) | 360000 | 11837 | {area}, {brief} |
| `code-reviewer` | 48944 | 180000 | 131056 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 56127 | 360000 | 303873 | {brief}, {named} |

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
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11583 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 43846 |
| `rfcs/README.md` | 18551 |

Read-in-full total: 264646 chars | Budget: 405000 chars | Room: 140354 chars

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
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11583 |
| `rfcs/0000-rfc-process.md` | 43846 |
| `rfcs/README.md` | 18551 |

Read-in-full total: 221257 chars | Budget: 450000 chars | Room: 228743 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 43846 |
| `rfcs/TEMPLATE.md` | 4089 |
| `rfcs/README.md` | 18551 |
| `docs/engineering/active-decisions.md` | 147277 |
| `docs/engineering/rfc-summary.md` | 11583 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 225346 | 600000 | 374654 |
| `rfcs/0001-architecture.md` | 301299 | 600000 | 298701 |
| `rfcs/0002-data-model-provenance-dedup.md` | 315906 | 600000 | 284094 |
| `rfcs/0003-ingest-adapters.md` | 259482 | 600000 | 340518 |
| `rfcs/0004-threat-model.md` | 272438 | 600000 | 327562 |
| `rfcs/0005-agent-harness.md` | 393815 | 600000 | 206185 |
| `rfcs/0006-exports-and-bates-numbering.md` | 241936 | 600000 | 358064 |
| `rfcs/0007-agent-attestation.md` | 316778 | 600000 | 283222 |
| `rfcs/0008-repository-build-release.md` | 475754 | 600000 | 124246 |
| `rfcs/0009-session-exports.md` | 275375 | 600000 | 324625 |
| `rfcs/0010-updates.md` | 277159 | 600000 | 322841 |
| `rfcs/0011-user-interface.md` | 282882 | 600000 | 317118 |
| `rfcs/0012-search.md` | 375474 | 600000 | 224526 |
| `rfcs/0013-application-files-and-logging.md` | 298709 | 600000 | 301291 |
| `rfcs/0014-harness-evaluation.md` | 352400 | 600000 | 247600 |
| `rfcs/0015-agentic-development.md` | 308729 | 600000 | 291271 |
| `rfcs/0016-change-delivery-lifecycle.md` | 319389 | 600000 | 280611 |
| `rfcs/0017-harness-engineering.md` | 264473 | 600000 | 335527 |
| `rfcs/0018-harness-claude-code.md` | 271575 | 600000 | 328425 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 274980 | 600000 | 325020 |
| `rfcs/0020-harness-antigravity.md` | 269811 | 600000 | 330189 |
| `rfcs/0021-developer-experience-and-releases.md` | 267663 | 600000 | 332337 |
| `rfcs/0022-api-policy-and-budgets.md` | 259778 | 600000 | 340222 |
| `rfcs/0023-harness-codex.md` | 265698 | 600000 | 334302 |
| `rfcs/0024-hook-required-context.md` | 249011 | 600000 | 350989 |
| `rfcs/0025-hook-area-context.md` | 246216 | 600000 | 353784 |
| `rfcs/0026-hook-dependency-check.md` | 243759 | 600000 | 356241 |
| `rfcs/0027-hook-credential-guard.md` | 244578 | 600000 | 355422 |
| `rfcs/0028-hook-corpus-guard.md` | 248898 | 600000 | 351102 |
| `rfcs/0029-hook-test-first.md` | 250849 | 600000 | 349151 |
| `rfcs/0030-hook-format-on-edit.md` | 240924 | 600000 | 359076 |
| `rfcs/0031-hook-lint-on-edit.md` | 241254 | 600000 | 358746 |
| `rfcs/0032-hook-decision-consistency.md` | 239659 | 600000 | 360341 |
| `rfcs/0033-hook-session-attestation.md` | 241537 | 600000 | 358463 |
| `rfcs/0034-hook-engineering-status.md` | 242434 | 600000 | 357566 |
| `rfcs/0035-hook-pr-preflight.md` | 243010 | 600000 | 356990 |
| `rfcs/0036-rfc-reader.md` | 243715 | 600000 | 356285 |
| `rfcs/0037-mcp-server.md` | 255223 | 600000 | 344777 |
| `rfcs/0038-tdd-and-verification.md` | 260626 | 600000 | 339374 |
| `rfcs/0040-governance-lifecycle.md` | 322253 | 600000 | 277747 |
| `rfcs/0041-github-issue-governance.md` | 292726 | 600000 | 307274 |
| `rfcs/0042-hook-issue-preflight.md` | 271699 | 600000 | 328301 |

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
| `rfcs/0000-rfc-process.md` | 43846 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 61015 | 360000 | 298985 |
| `rfcs/0001-architecture.md` | 136968 | 360000 | 223032 |
| `rfcs/0002-data-model-provenance-dedup.md` | 151575 | 360000 | 208425 |
| `rfcs/0003-ingest-adapters.md` | 95151 | 360000 | 264849 |
| `rfcs/0004-threat-model.md` | 108107 | 360000 | 251893 |
| `rfcs/0005-agent-harness.md` | 229484 | 360000 | 130516 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77605 | 360000 | 282395 |
| `rfcs/0007-agent-attestation.md` | 152447 | 360000 | 207553 |
| `rfcs/0008-repository-build-release.md` | 311423 | 360000 | 48577 |
| `rfcs/0009-session-exports.md` | 111044 | 360000 | 248956 |
| `rfcs/0010-updates.md` | 112828 | 360000 | 247172 |
| `rfcs/0011-user-interface.md` | 118551 | 360000 | 241449 |
| `rfcs/0012-search.md` | 211143 | 360000 | 148857 |
| `rfcs/0013-application-files-and-logging.md` | 134378 | 360000 | 225622 |
| `rfcs/0014-harness-evaluation.md` | 188069 | 360000 | 171931 |
| `rfcs/0015-agentic-development.md` | 144398 | 360000 | 215602 |
| `rfcs/0016-change-delivery-lifecycle.md` | 155058 | 360000 | 204942 |
| `rfcs/0017-harness-engineering.md` | 100142 | 360000 | 259858 |
| `rfcs/0018-harness-claude-code.md` | 107244 | 360000 | 252756 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 110649 | 360000 | 249351 |
| `rfcs/0020-harness-antigravity.md` | 105480 | 360000 | 254520 |
| `rfcs/0021-developer-experience-and-releases.md` | 103332 | 360000 | 256668 |
| `rfcs/0022-api-policy-and-budgets.md` | 95447 | 360000 | 264553 |
| `rfcs/0023-harness-codex.md` | 101367 | 360000 | 258633 |
| `rfcs/0024-hook-required-context.md` | 84680 | 360000 | 275320 |
| `rfcs/0025-hook-area-context.md` | 81885 | 360000 | 278115 |
| `rfcs/0026-hook-dependency-check.md` | 79428 | 360000 | 280572 |
| `rfcs/0027-hook-credential-guard.md` | 80247 | 360000 | 279753 |
| `rfcs/0028-hook-corpus-guard.md` | 84567 | 360000 | 275433 |
| `rfcs/0029-hook-test-first.md` | 86518 | 360000 | 273482 |
| `rfcs/0030-hook-format-on-edit.md` | 76593 | 360000 | 283407 |
| `rfcs/0031-hook-lint-on-edit.md` | 76923 | 360000 | 283077 |
| `rfcs/0032-hook-decision-consistency.md` | 75328 | 360000 | 284672 |
| `rfcs/0033-hook-session-attestation.md` | 77206 | 360000 | 282794 |
| `rfcs/0034-hook-engineering-status.md` | 78103 | 360000 | 281897 |
| `rfcs/0035-hook-pr-preflight.md` | 78679 | 360000 | 281321 |
| `rfcs/0036-rfc-reader.md` | 79384 | 360000 | 280616 |
| `rfcs/0037-mcp-server.md` | 90892 | 360000 | 269108 |
| `rfcs/0038-tdd-and-verification.md` | 96295 | 360000 | 263705 |
| `rfcs/0040-governance-lifecycle.md` | 157922 | 360000 | 202078 |
| `rfcs/0041-github-issue-governance.md` | 128395 | 360000 | 231605 |
| `rfcs/0042-hook-issue-preflight.md` | 107368 | 360000 | 252632 |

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
| `app-security` | `rfcs/0004-threat-model.md` (47092) | 47092 | 360000 | 312908 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (137264), `rfcs/0008-repository-build-release.md#Security and privacy` (7687), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320318 | 360000 | 39682 |
| `harness` | `rfcs/0005-agent-harness.md` (168469), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 348163 | 360000 | 11837 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (43846), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4089), `rfcs/README.md` (18551), `docs/engineering/rfc-summary.md` (11583), `docs/engineering/active-decisions.md` (147277) | 231347 | 360000 | 128653 |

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
| `REVIEW.md` | 5548 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48944 chars | Budget: 180000 chars | Room: 131056 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11319 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 5681 |

Read-in-full total: 56127 chars | Budget: 360000 chars | Room: 303873 chars
