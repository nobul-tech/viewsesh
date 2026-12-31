<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 290493 | 405000 | 114507 | none |
| `mission-commander` | 247104 | 450000 | 202896 | {brief}, {named} |
| `rfc-writer` | 507953 (max RFC) | 600000 | 92047 | {rfc}, {brief} |
| `rfc-reviewer` | 354090 (max RFC) | 360000 | 5910 | {rfc} |
| `code-agent` | 349385 (max area) | 360000 | 10615 | {area}, {brief} |
| `code-reviewer` | 48962 | 180000 | 131038 | {diff} |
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
| `docs/engineering/active-decisions.md` | 149388 |
| `docs/engineering/rfc-summary.md` | 11617 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 67299 |
| `rfcs/README.md` | 18800 |

Read-in-full total: 290493 chars | Budget: 405000 chars | Room: 114507 chars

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
| `docs/engineering/active-decisions.md` | 149388 |
| `docs/engineering/rfc-summary.md` | 11617 |
| `rfcs/0000-rfc-process.md` | 67299 |
| `rfcs/README.md` | 18800 |

Read-in-full total: 247104 chars | Budget: 450000 chars | Room: 202896 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 67299 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18800 |
| `docs/engineering/active-decisions.md` | 149388 |
| `docs/engineering/rfc-summary.md` | 11617 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 251497 | 600000 | 348503 |
| `rfcs/0001-architecture.md` | 327450 | 600000 | 272550 |
| `rfcs/0002-data-model-provenance-dedup.md` | 342057 | 600000 | 257943 |
| `rfcs/0003-ingest-adapters.md` | 285633 | 600000 | 314367 |
| `rfcs/0004-threat-model.md` | 309227 | 600000 | 290773 |
| `rfcs/0005-agent-harness.md` | 421188 | 600000 | 178812 |
| `rfcs/0006-exports-and-bates-numbering.md` | 268087 | 600000 | 331913 |
| `rfcs/0007-agent-attestation.md` | 342967 | 600000 | 257033 |
| `rfcs/0008-repository-build-release.md` | 507953 | 600000 | 92047 |
| `rfcs/0009-session-exports.md` | 301526 | 600000 | 298474 |
| `rfcs/0010-updates.md` | 303310 | 600000 | 296690 |
| `rfcs/0011-user-interface.md` | 309033 | 600000 | 290967 |
| `rfcs/0012-search.md` | 401625 | 600000 | 198375 |
| `rfcs/0013-application-files-and-logging.md` | 324860 | 600000 | 275140 |
| `rfcs/0014-harness-evaluation.md` | 382495 | 600000 | 217505 |
| `rfcs/0015-agentic-development.md` | 335943 | 600000 | 264057 |
| `rfcs/0016-change-delivery-lifecycle.md` | 346729 | 600000 | 253271 |
| `rfcs/0017-harness-engineering.md` | 290624 | 600000 | 309376 |
| `rfcs/0018-harness-claude-code.md` | 297731 | 600000 | 302269 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 301136 | 600000 | 298864 |
| `rfcs/0020-harness-antigravity.md` | 296041 | 600000 | 303959 |
| `rfcs/0021-developer-experience-and-releases.md` | 293814 | 600000 | 306186 |
| `rfcs/0022-api-policy-and-budgets.md` | 285929 | 600000 | 314071 |
| `rfcs/0023-harness-codex.md` | 291849 | 600000 | 308151 |
| `rfcs/0024-hook-required-context.md` | 275162 | 600000 | 324838 |
| `rfcs/0025-hook-area-context.md` | 272367 | 600000 | 327633 |
| `rfcs/0026-hook-dependency-check.md` | 269910 | 600000 | 330090 |
| `rfcs/0027-hook-credential-guard.md` | 270729 | 600000 | 329271 |
| `rfcs/0028-hook-corpus-guard.md` | 275342 | 600000 | 324658 |
| `rfcs/0029-hook-test-first.md` | 277314 | 600000 | 322686 |
| `rfcs/0030-hook-format-on-edit.md` | 267075 | 600000 | 332925 |
| `rfcs/0031-hook-lint-on-edit.md` | 267405 | 600000 | 332595 |
| `rfcs/0032-hook-decision-consistency.md` | 265810 | 600000 | 334190 |
| `rfcs/0033-hook-session-attestation.md` | 267688 | 600000 | 332312 |
| `rfcs/0034-hook-engineering-status.md` | 268585 | 600000 | 331415 |
| `rfcs/0035-hook-pr-preflight.md` | 269161 | 600000 | 330839 |
| `rfcs/0036-rfc-reader.md` | 279936 | 600000 | 320064 |
| `rfcs/0037-mcp-server.md` | 281374 | 600000 | 318626 |
| `rfcs/0038-tdd-and-verification.md` | 286777 | 600000 | 313223 |
| `rfcs/0040-governance-lifecycle.md` | 349311 | 600000 | 250689 |
| `rfcs/0041-github-issue-governance.md` | 318877 | 600000 | 281123 |
| `rfcs/0042-hook-issue-preflight.md` | 297850 | 600000 | 302150 |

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
| `rfcs/0000-rfc-process.md` | 67299 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18281 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 12054 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 97634 | 360000 | 262366 |
| `rfcs/0001-architecture.md` | 173587 | 360000 | 186413 |
| `rfcs/0002-data-model-provenance-dedup.md` | 188194 | 360000 | 171806 |
| `rfcs/0003-ingest-adapters.md` | 131770 | 360000 | 228230 |
| `rfcs/0004-threat-model.md` | 155364 | 360000 | 204636 |
| `rfcs/0005-agent-harness.md` | 267325 | 360000 | 92675 |
| `rfcs/0006-exports-and-bates-numbering.md` | 114224 | 360000 | 245776 |
| `rfcs/0007-agent-attestation.md` | 189104 | 360000 | 170896 |
| `rfcs/0008-repository-build-release.md` | 354090 | 360000 | 5910 |
| `rfcs/0009-session-exports.md` | 147663 | 360000 | 212337 |
| `rfcs/0010-updates.md` | 149447 | 360000 | 210553 |
| `rfcs/0011-user-interface.md` | 155170 | 360000 | 204830 |
| `rfcs/0012-search.md` | 247762 | 360000 | 112238 |
| `rfcs/0013-application-files-and-logging.md` | 170997 | 360000 | 189003 |
| `rfcs/0014-harness-evaluation.md` | 228632 | 360000 | 131368 |
| `rfcs/0015-agentic-development.md` | 182080 | 360000 | 177920 |
| `rfcs/0016-change-delivery-lifecycle.md` | 192866 | 360000 | 167134 |
| `rfcs/0017-harness-engineering.md` | 136761 | 360000 | 223239 |
| `rfcs/0018-harness-claude-code.md` | 143868 | 360000 | 216132 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 147273 | 360000 | 212727 |
| `rfcs/0020-harness-antigravity.md` | 142178 | 360000 | 217822 |
| `rfcs/0021-developer-experience-and-releases.md` | 139951 | 360000 | 220049 |
| `rfcs/0022-api-policy-and-budgets.md` | 132066 | 360000 | 227934 |
| `rfcs/0023-harness-codex.md` | 137986 | 360000 | 222014 |
| `rfcs/0024-hook-required-context.md` | 121299 | 360000 | 238701 |
| `rfcs/0025-hook-area-context.md` | 118504 | 360000 | 241496 |
| `rfcs/0026-hook-dependency-check.md` | 116047 | 360000 | 243953 |
| `rfcs/0027-hook-credential-guard.md` | 116866 | 360000 | 243134 |
| `rfcs/0028-hook-corpus-guard.md` | 121479 | 360000 | 238521 |
| `rfcs/0029-hook-test-first.md` | 123451 | 360000 | 236549 |
| `rfcs/0030-hook-format-on-edit.md` | 113212 | 360000 | 246788 |
| `rfcs/0031-hook-lint-on-edit.md` | 113542 | 360000 | 246458 |
| `rfcs/0032-hook-decision-consistency.md` | 111947 | 360000 | 248053 |
| `rfcs/0033-hook-session-attestation.md` | 113825 | 360000 | 246175 |
| `rfcs/0034-hook-engineering-status.md` | 114722 | 360000 | 245278 |
| `rfcs/0035-hook-pr-preflight.md` | 115298 | 360000 | 244702 |
| `rfcs/0036-rfc-reader.md` | 126073 | 360000 | 233927 |
| `rfcs/0037-mcp-server.md` | 127511 | 360000 | 232489 |
| `rfcs/0038-tdd-and-verification.md` | 132914 | 360000 | 227086 |
| `rfcs/0040-governance-lifecycle.md` | 195448 | 360000 | 164552 |
| `rfcs/0041-github-issue-governance.md` | 165014 | 360000 | 194986 |
| `rfcs/0042-hook-issue-preflight.md` | 143987 | 360000 | 216013 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80912), `rfcs/0008-repository-build-release.md#Design` (141823), `rfcs/0008-repository-build-release.md#Security and privacy` (8036), `rfcs/0040-governance-lifecycle.md#Requirements` (43663), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 325021 | 360000 | 34979 |
| `harness` | `rfcs/0005-agent-harness.md` (169691), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 349385 | 360000 | 10615 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (67299), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18800), `docs/engineering/rfc-summary.md` (11617), `docs/engineering/active-decisions.md` (149388) | 257498 | 360000 | 102502 |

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
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48962 chars | Budget: 180000 chars | Room: 131038 chars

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
