<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 380181 | 405000 | 24819 | none |
| `mission-commander` | 336792 | 450000 | 113208 | {brief}, {named} |
| `rfc-writer` | 586205 (max RFC) | 600000 | 13795 | {rfc}, {brief} |
| `rfc-reviewer` | 303048 (max RFC) | 360000 | 56952 | {rfc} |
| `code-agent` | 348448 (max area) | 360000 | 11552 | {area}, {brief} |
| `code-reviewer` | 48263 | 180000 | 131737 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55493 | 360000 | 304507 | {brief}, {named} |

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
| `docs/decisions.md` | 242312 |
| `docs/engineering/rfc-summary.md` | 35589 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/README.md` | 18447 |

Read-in-full total: 380181 chars | Budget: 405000 chars | Room: 24819 chars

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
| `docs/decisions.md` | 242312 |
| `docs/engineering/rfc-summary.md` | 35589 |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/README.md` | 18447 |

Read-in-full total: 336792 chars | Budget: 450000 chars | Room: 113208 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 40444 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18447 |
| `docs/decisions.md` | 242312 |
| `docs/engineering/rfc-summary.md` | 35589 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 340613 | 600000 | 259387 |
| `rfcs/0001-architecture.md` | 416196 | 600000 | 183804 |
| `rfcs/0002-data-model-provenance-dedup.md` | 431407 | 600000 | 168593 |
| `rfcs/0003-ingest-adapters.md` | 375082 | 600000 | 224918 |
| `rfcs/0004-threat-model.md` | 385511 | 600000 | 214489 |
| `rfcs/0005-agent-harness.md` | 505120 | 600000 | 94880 |
| `rfcs/0006-exports-and-bates-numbering.md` | 356952 | 600000 | 243048 |
| `rfcs/0007-agent-attestation.md` | 431828 | 600000 | 168172 |
| `rfcs/0008-repository-build-release.md` | 586205 | 600000 | 13795 |
| `rfcs/0009-session-exports.md` | 390594 | 600000 | 209406 |
| `rfcs/0010-updates.md` | 392039 | 600000 | 207961 |
| `rfcs/0011-user-interface.md` | 397885 | 600000 | 202115 |
| `rfcs/0012-search.md` | 490677 | 600000 | 109323 |
| `rfcs/0013-application-files-and-logging.md` | 414110 | 600000 | 185890 |
| `rfcs/0014-harness-evaluation.md` | 468128 | 600000 | 131872 |
| `rfcs/0015-agentic-development.md` | 414262 | 600000 | 185738 |
| `rfcs/0016-change-delivery-lifecycle.md` | 429618 | 600000 | 170382 |
| `rfcs/0017-harness-engineering.md` | 379475 | 600000 | 220525 |
| `rfcs/0018-harness-claude-code.md` | 387536 | 600000 | 212464 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 390177 | 600000 | 209823 |
| `rfcs/0020-harness-antigravity.md` | 385178 | 600000 | 214822 |
| `rfcs/0021-developer-experience-and-releases.md` | 382664 | 600000 | 217336 |
| `rfcs/0022-api-policy-and-budgets.md` | 374793 | 600000 | 225207 |
| `rfcs/0023-harness-codex.md` | 380718 | 600000 | 219282 |
| `rfcs/0024-hook-required-context.md` | 364046 | 600000 | 235954 |
| `rfcs/0025-hook-area-context.md` | 361252 | 600000 | 238748 |
| `rfcs/0026-hook-dependency-check.md` | 358787 | 600000 | 241213 |
| `rfcs/0027-hook-credential-guard.md` | 359612 | 600000 | 240388 |
| `rfcs/0028-hook-corpus-guard.md` | 363691 | 600000 | 236309 |
| `rfcs/0029-hook-test-first.md` | 365639 | 600000 | 234361 |
| `rfcs/0030-hook-format-on-edit.md` | 355762 | 600000 | 244238 |
| `rfcs/0031-hook-lint-on-edit.md` | 356071 | 600000 | 243929 |
| `rfcs/0032-hook-decision-consistency.md` | 354330 | 600000 | 245670 |
| `rfcs/0033-hook-session-attestation.md` | 356556 | 600000 | 243444 |
| `rfcs/0034-hook-engineering-status.md` | 357202 | 600000 | 242798 |
| `rfcs/0035-hook-pr-preflight.md` | 358034 | 600000 | 241966 |
| `rfcs/0036-rfc-reader.md` | 352637 | 600000 | 247363 |
| `rfcs/0037-mcp-server.md` | 370229 | 600000 | 229771 |
| `rfcs/0038-tdd-and-verification.md` | 373487 | 600000 | 226513 |
| `rfcs/0041-github-issue-governance.md` | 404919 | 600000 | 195081 |
| `rfcs/0042-hook-issue-preflight.md` | 385872 | 600000 | 214128 |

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
| `rfcs/0000-rfc-process.md` | 40444 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17012 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 57456 | 360000 | 302544 |
| `rfcs/0001-architecture.md` | 133039 | 360000 | 226961 |
| `rfcs/0002-data-model-provenance-dedup.md` | 148250 | 360000 | 211750 |
| `rfcs/0003-ingest-adapters.md` | 91925 | 360000 | 268075 |
| `rfcs/0004-threat-model.md` | 102354 | 360000 | 257646 |
| `rfcs/0005-agent-harness.md` | 221963 | 360000 | 138037 |
| `rfcs/0006-exports-and-bates-numbering.md` | 73795 | 360000 | 286205 |
| `rfcs/0007-agent-attestation.md` | 148671 | 360000 | 211329 |
| `rfcs/0008-repository-build-release.md` | 303048 | 360000 | 56952 |
| `rfcs/0009-session-exports.md` | 107437 | 360000 | 252563 |
| `rfcs/0010-updates.md` | 108882 | 360000 | 251118 |
| `rfcs/0011-user-interface.md` | 114728 | 360000 | 245272 |
| `rfcs/0012-search.md` | 207520 | 360000 | 152480 |
| `rfcs/0013-application-files-and-logging.md` | 130953 | 360000 | 229047 |
| `rfcs/0014-harness-evaluation.md` | 184971 | 360000 | 175029 |
| `rfcs/0015-agentic-development.md` | 131105 | 360000 | 228895 |
| `rfcs/0016-change-delivery-lifecycle.md` | 146461 | 360000 | 213539 |
| `rfcs/0017-harness-engineering.md` | 96318 | 360000 | 263682 |
| `rfcs/0018-harness-claude-code.md` | 104379 | 360000 | 255621 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 107020 | 360000 | 252980 |
| `rfcs/0020-harness-antigravity.md` | 102021 | 360000 | 257979 |
| `rfcs/0021-developer-experience-and-releases.md` | 99507 | 360000 | 260493 |
| `rfcs/0022-api-policy-and-budgets.md` | 91636 | 360000 | 268364 |
| `rfcs/0023-harness-codex.md` | 97561 | 360000 | 262439 |
| `rfcs/0024-hook-required-context.md` | 80889 | 360000 | 279111 |
| `rfcs/0025-hook-area-context.md` | 78095 | 360000 | 281905 |
| `rfcs/0026-hook-dependency-check.md` | 75630 | 360000 | 284370 |
| `rfcs/0027-hook-credential-guard.md` | 76455 | 360000 | 283545 |
| `rfcs/0028-hook-corpus-guard.md` | 80534 | 360000 | 279466 |
| `rfcs/0029-hook-test-first.md` | 82482 | 360000 | 277518 |
| `rfcs/0030-hook-format-on-edit.md` | 72605 | 360000 | 287395 |
| `rfcs/0031-hook-lint-on-edit.md` | 72914 | 360000 | 287086 |
| `rfcs/0032-hook-decision-consistency.md` | 71173 | 360000 | 288827 |
| `rfcs/0033-hook-session-attestation.md` | 73399 | 360000 | 286601 |
| `rfcs/0034-hook-engineering-status.md` | 74045 | 360000 | 285955 |
| `rfcs/0035-hook-pr-preflight.md` | 74877 | 360000 | 285123 |
| `rfcs/0036-rfc-reader.md` | 69480 | 360000 | 290520 |
| `rfcs/0037-mcp-server.md` | 87072 | 360000 | 272928 |
| `rfcs/0038-tdd-and-verification.md` | 90330 | 360000 | 269670 |
| `rfcs/0041-github-issue-governance.md` | 121762 | 360000 | 238238 |
| `rfcs/0042-hook-issue-preflight.md` | 102715 | 360000 | 257285 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (135213), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 231700 | 360000 | 128300 |
| `harness` | `rfcs/0005-agent-harness.md` (164507), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31441), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (23264), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 318083 | 360000 | 41917 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (40444), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18447), `docs/engineering/rfc-summary.md` (35589), `docs/decisions.md` (242312) | 348448 | 360000 | 11552 |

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
| `rfcs/0005-agent-harness.md#Hooks` | 11296 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 55493 chars | Budget: 360000 chars | Room: 304507 chars
