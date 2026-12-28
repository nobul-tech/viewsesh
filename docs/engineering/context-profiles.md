<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 381284 | 405000 | 23716 | none |
| `mission-commander` | 337895 | 450000 | 112105 | {brief}, {named} |
| `rfc-writer` | 589003 (max RFC) | 600000 | 10997 | {rfc}, {brief} |
| `rfc-reviewer` | 309849 (max RFC) | 360000 | 50151 | {rfc} |
| `code-agent` | 350230 (max area) | 360000 | 9770 | {area}, {brief} |
| `code-reviewer` | 48263 | 180000 | 131737 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55580 | 360000 | 304420 | {brief}, {named} |

## session-commander

Context profile for the top-level session leading work, routing missions and
recording decisions.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35519 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 45550 |
| `rfcs/README.md` | 18453 |

Read-in-full total: 381284 chars | Budget: 405000 chars | Room: 23716 chars

## mission-commander

Context profile for a delegate coordinating sub-missions and briefing
sub-delegates.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/progress.md`, `docs/features.json`,
  `docs/research/README.md`, `docs/engineering/research-summary.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35519 |
| `rfcs/0000-rfc-process.md` | 45550 |
| `rfcs/README.md` | 18453 |

Read-in-full total: 337895 chars | Budget: 450000 chars | Room: 112105 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 45550 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18453 |
| `docs/decisions.md` | 238373 |
| `docs/engineering/rfc-summary.md` | 35519 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 341716 | 600000 | 258284 |
| `rfcs/0001-architecture.md` | 417299 | 600000 | 182701 |
| `rfcs/0002-data-model-provenance-dedup.md` | 432510 | 600000 | 167490 |
| `rfcs/0003-ingest-adapters.md` | 376185 | 600000 | 223815 |
| `rfcs/0004-threat-model.md` | 386614 | 600000 | 213386 |
| `rfcs/0005-agent-harness.md` | 507889 | 600000 | 92111 |
| `rfcs/0006-exports-and-bates-numbering.md` | 358055 | 600000 | 241945 |
| `rfcs/0007-agent-attestation.md` | 432931 | 600000 | 167069 |
| `rfcs/0008-repository-build-release.md` | 589003 | 600000 | 10997 |
| `rfcs/0009-session-exports.md` | 391697 | 600000 | 208303 |
| `rfcs/0010-updates.md` | 393142 | 600000 | 206858 |
| `rfcs/0011-user-interface.md` | 398988 | 600000 | 201012 |
| `rfcs/0012-search.md` | 491780 | 600000 | 108220 |
| `rfcs/0013-application-files-and-logging.md` | 415213 | 600000 | 184787 |
| `rfcs/0014-harness-evaluation.md` | 469231 | 600000 | 130769 |
| `rfcs/0015-agentic-development.md` | 416621 | 600000 | 183379 |
| `rfcs/0016-change-delivery-lifecycle.md` | 434165 | 600000 | 165835 |
| `rfcs/0017-harness-engineering.md` | 380578 | 600000 | 219422 |
| `rfcs/0018-harness-claude-code.md` | 388639 | 600000 | 211361 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 391280 | 600000 | 208720 |
| `rfcs/0020-harness-antigravity.md` | 386281 | 600000 | 213719 |
| `rfcs/0021-developer-experience-and-releases.md` | 383767 | 600000 | 216233 |
| `rfcs/0022-api-policy-and-budgets.md` | 375896 | 600000 | 224104 |
| `rfcs/0023-harness-codex.md` | 381821 | 600000 | 218179 |
| `rfcs/0024-hook-required-context.md` | 365149 | 600000 | 234851 |
| `rfcs/0025-hook-area-context.md` | 362355 | 600000 | 237645 |
| `rfcs/0026-hook-dependency-check.md` | 359890 | 600000 | 240110 |
| `rfcs/0027-hook-credential-guard.md` | 360715 | 600000 | 239285 |
| `rfcs/0028-hook-corpus-guard.md` | 364794 | 600000 | 235206 |
| `rfcs/0029-hook-test-first.md` | 366742 | 600000 | 233258 |
| `rfcs/0030-hook-format-on-edit.md` | 356865 | 600000 | 243135 |
| `rfcs/0031-hook-lint-on-edit.md` | 357174 | 600000 | 242826 |
| `rfcs/0032-hook-decision-consistency.md` | 355433 | 600000 | 244567 |
| `rfcs/0033-hook-session-attestation.md` | 357659 | 600000 | 242341 |
| `rfcs/0034-hook-engineering-status.md` | 358305 | 600000 | 241695 |
| `rfcs/0035-hook-pr-preflight.md` | 359137 | 600000 | 240863 |
| `rfcs/0036-rfc-reader.md` | 353740 | 600000 | 246260 |
| `rfcs/0037-mcp-server.md` | 371332 | 600000 | 228668 |
| `rfcs/0038-tdd-and-verification.md` | 374590 | 600000 | 225410 |
| `rfcs/0040-governance-lifecycle.md` | 390207 | 600000 | 209793 |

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
| `rfcs/0000-rfc-process.md` | 45550 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 62562 | 360000 | 297438 |
| `rfcs/0001-architecture.md` | 138145 | 360000 | 221855 |
| `rfcs/0002-data-model-provenance-dedup.md` | 153356 | 360000 | 206644 |
| `rfcs/0003-ingest-adapters.md` | 97031 | 360000 | 262969 |
| `rfcs/0004-threat-model.md` | 107460 | 360000 | 252540 |
| `rfcs/0005-agent-harness.md` | 228735 | 360000 | 131265 |
| `rfcs/0006-exports-and-bates-numbering.md` | 78901 | 360000 | 281099 |
| `rfcs/0007-agent-attestation.md` | 153777 | 360000 | 206223 |
| `rfcs/0008-repository-build-release.md` | 309849 | 360000 | 50151 |
| `rfcs/0009-session-exports.md` | 112543 | 360000 | 247457 |
| `rfcs/0010-updates.md` | 113988 | 360000 | 246012 |
| `rfcs/0011-user-interface.md` | 119834 | 360000 | 240166 |
| `rfcs/0012-search.md` | 212626 | 360000 | 147374 |
| `rfcs/0013-application-files-and-logging.md` | 136059 | 360000 | 223941 |
| `rfcs/0014-harness-evaluation.md` | 190077 | 360000 | 169923 |
| `rfcs/0015-agentic-development.md` | 137467 | 360000 | 222533 |
| `rfcs/0016-change-delivery-lifecycle.md` | 155011 | 360000 | 204989 |
| `rfcs/0017-harness-engineering.md` | 101424 | 360000 | 258576 |
| `rfcs/0018-harness-claude-code.md` | 109485 | 360000 | 250515 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 112126 | 360000 | 247874 |
| `rfcs/0020-harness-antigravity.md` | 107127 | 360000 | 252873 |
| `rfcs/0021-developer-experience-and-releases.md` | 104613 | 360000 | 255387 |
| `rfcs/0022-api-policy-and-budgets.md` | 96742 | 360000 | 263258 |
| `rfcs/0023-harness-codex.md` | 102667 | 360000 | 257333 |
| `rfcs/0024-hook-required-context.md` | 85995 | 360000 | 274005 |
| `rfcs/0025-hook-area-context.md` | 83201 | 360000 | 276799 |
| `rfcs/0026-hook-dependency-check.md` | 80736 | 360000 | 279264 |
| `rfcs/0027-hook-credential-guard.md` | 81561 | 360000 | 278439 |
| `rfcs/0028-hook-corpus-guard.md` | 85640 | 360000 | 274360 |
| `rfcs/0029-hook-test-first.md` | 87588 | 360000 | 272412 |
| `rfcs/0030-hook-format-on-edit.md` | 77711 | 360000 | 282289 |
| `rfcs/0031-hook-lint-on-edit.md` | 78020 | 360000 | 281980 |
| `rfcs/0032-hook-decision-consistency.md` | 76279 | 360000 | 283721 |
| `rfcs/0033-hook-session-attestation.md` | 78505 | 360000 | 281495 |
| `rfcs/0034-hook-engineering-status.md` | 79151 | 360000 | 280849 |
| `rfcs/0035-hook-pr-preflight.md` | 79983 | 360000 | 280017 |
| `rfcs/0036-rfc-reader.md` | 74586 | 360000 | 285414 |
| `rfcs/0037-mcp-server.md` | 92178 | 360000 | 267822 |
| `rfcs/0038-tdd-and-verification.md` | 95436 | 360000 | 264564 |
| `rfcs/0040-governance-lifecycle.md` | 111053 | 360000 | 248947 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (34469), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77723 | 360000 | 282277 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150064) | 150064 | 360000 | 209936 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73497), `rfcs/0001-architecture.md#Security` (10385) | 83882 | 360000 | 276118 |
| `exports` | `rfcs/0009-session-exports.md` (49981), `rfcs/0006-exports-and-bates-numbering.md` (16339), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 95086 | 360000 | 264914 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57272) | 74504 | 360000 | 285496 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51426) | 51426 | 360000 | 308574 |
| `app-security` | `rfcs/0004-threat-model.md` (44898) | 44898 | 360000 | 315102 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79129), `rfcs/0008-repository-build-release.md#Design` (135440), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 233047 | 360000 | 126953 |
| `harness` | `rfcs/0005-agent-harness.md` (166173), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32118), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (25265), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 322427 | 360000 | 37573 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (45550), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2675), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18453), `docs/engineering/rfc-summary.md` (35519), `docs/decisions.md` (238373) | 350230 | 360000 | 9770 |

## code-reviewer

Context profile for independent read-only review of code and harness changes
against base-commit rules.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md`,
  `rfcs/0015-agentic-development.md`.

| Read-in-full file | Chars |
| --- | ---: |
| `REVIEW.md` | 4867 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48263 chars | Budget: 180000 chars | Room: 131737 chars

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
| `docs/engineering/research-summary.md` | 7585 |

Read-in-full total: 7585 chars | Budget: 225000 chars | Room: 217415 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11383 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 55580 chars | Budget: 360000 chars | Room: 304420 chars
