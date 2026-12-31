<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 294930 | 405000 | 110070 | none |
| `mission-commander` | 251292 | 450000 | 198708 | {brief}, {named} |
| `rfc-writer` | 512141 (max RFC) | 600000 | 87859 | {rfc}, {brief} |
| `rfc-reviewer` | 356745 (max RFC) | 360000 | 3255 | {rfc} |
| `code-agent` | 349748 (max area) | 360000 | 10252 | {area}, {brief} |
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
| `rfcs/0000-rfc-process.md` | 68076 |
| `rfcs/README.md` | 18865 |

Read-in-full total: 294930 chars | Budget: 405000 chars | Room: 110070 chars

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
| `rfcs/0000-rfc-process.md` | 68076 |
| `rfcs/README.md` | 18865 |

Read-in-full total: 251292 chars | Budget: 450000 chars | Room: 198708 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68076 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18865 |
| `docs/engineering/active-decisions.md` | 152739 |
| `docs/engineering/rfc-summary.md` | 11612 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 255685 | 600000 | 344315 |
| `rfcs/0001-architecture.md` | 331638 | 600000 | 268362 |
| `rfcs/0002-data-model-provenance-dedup.md` | 346245 | 600000 | 253755 |
| `rfcs/0003-ingest-adapters.md` | 289821 | 600000 | 310179 |
| `rfcs/0004-threat-model.md` | 313415 | 600000 | 286585 |
| `rfcs/0005-agent-harness.md` | 425739 | 600000 | 174261 |
| `rfcs/0006-exports-and-bates-numbering.md` | 272275 | 600000 | 327725 |
| `rfcs/0007-agent-attestation.md` | 347155 | 600000 | 252845 |
| `rfcs/0008-repository-build-release.md` | 512141 | 600000 | 87859 |
| `rfcs/0009-session-exports.md` | 305714 | 600000 | 294286 |
| `rfcs/0010-updates.md` | 307498 | 600000 | 292502 |
| `rfcs/0011-user-interface.md` | 313221 | 600000 | 286779 |
| `rfcs/0012-search.md` | 405813 | 600000 | 194187 |
| `rfcs/0013-application-files-and-logging.md` | 329048 | 600000 | 270952 |
| `rfcs/0014-harness-evaluation.md` | 386683 | 600000 | 213317 |
| `rfcs/0015-agentic-development.md` | 340131 | 600000 | 259869 |
| `rfcs/0016-change-delivery-lifecycle.md` | 350917 | 600000 | 249083 |
| `rfcs/0017-harness-engineering.md` | 294812 | 600000 | 305188 |
| `rfcs/0018-harness-claude-code.md` | 301919 | 600000 | 298081 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 305324 | 600000 | 294676 |
| `rfcs/0020-harness-antigravity.md` | 300229 | 600000 | 299771 |
| `rfcs/0021-developer-experience-and-releases.md` | 298002 | 600000 | 301998 |
| `rfcs/0022-api-policy-and-budgets.md` | 290117 | 600000 | 309883 |
| `rfcs/0023-harness-codex.md` | 296037 | 600000 | 303963 |
| `rfcs/0024-hook-required-context.md` | 279350 | 600000 | 320650 |
| `rfcs/0025-hook-area-context.md` | 276555 | 600000 | 323445 |
| `rfcs/0026-hook-dependency-check.md` | 274098 | 600000 | 325902 |
| `rfcs/0027-hook-credential-guard.md` | 274917 | 600000 | 325083 |
| `rfcs/0028-hook-corpus-guard.md` | 279530 | 600000 | 320470 |
| `rfcs/0029-hook-test-first.md` | 281502 | 600000 | 318498 |
| `rfcs/0030-hook-format-on-edit.md` | 271263 | 600000 | 328737 |
| `rfcs/0031-hook-lint-on-edit.md` | 271593 | 600000 | 328407 |
| `rfcs/0032-hook-decision-consistency.md` | 269998 | 600000 | 330002 |
| `rfcs/0033-hook-session-attestation.md` | 271876 | 600000 | 328124 |
| `rfcs/0034-hook-engineering-status.md` | 272773 | 600000 | 327227 |
| `rfcs/0035-hook-pr-preflight.md` | 273349 | 600000 | 326651 |
| `rfcs/0036-rfc-reader.md` | 284124 | 600000 | 315876 |
| `rfcs/0037-mcp-server.md` | 285562 | 600000 | 314438 |
| `rfcs/0038-tdd-and-verification.md` | 290965 | 600000 | 309035 |
| `rfcs/0040-governance-lifecycle.md` | 366771 | 600000 | 233229 |
| `rfcs/0041-github-issue-governance.md` | 323065 | 600000 | 276935 |
| `rfcs/0042-hook-issue-preflight.md` | 302038 | 600000 | 297962 |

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
| `rfcs/0000-rfc-process.md` | 68076 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18674 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 13539 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 100289 | 360000 | 259711 |
| `rfcs/0001-architecture.md` | 176242 | 360000 | 183758 |
| `rfcs/0002-data-model-provenance-dedup.md` | 190849 | 360000 | 169151 |
| `rfcs/0003-ingest-adapters.md` | 134425 | 360000 | 225575 |
| `rfcs/0004-threat-model.md` | 158019 | 360000 | 201981 |
| `rfcs/0005-agent-harness.md` | 270343 | 360000 | 89657 |
| `rfcs/0006-exports-and-bates-numbering.md` | 116879 | 360000 | 243121 |
| `rfcs/0007-agent-attestation.md` | 191759 | 360000 | 168241 |
| `rfcs/0008-repository-build-release.md` | 356745 | 360000 | 3255 |
| `rfcs/0009-session-exports.md` | 150318 | 360000 | 209682 |
| `rfcs/0010-updates.md` | 152102 | 360000 | 207898 |
| `rfcs/0011-user-interface.md` | 157825 | 360000 | 202175 |
| `rfcs/0012-search.md` | 250417 | 360000 | 109583 |
| `rfcs/0013-application-files-and-logging.md` | 173652 | 360000 | 186348 |
| `rfcs/0014-harness-evaluation.md` | 231287 | 360000 | 128713 |
| `rfcs/0015-agentic-development.md` | 184735 | 360000 | 175265 |
| `rfcs/0016-change-delivery-lifecycle.md` | 195521 | 360000 | 164479 |
| `rfcs/0017-harness-engineering.md` | 139416 | 360000 | 220584 |
| `rfcs/0018-harness-claude-code.md` | 146523 | 360000 | 213477 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 149928 | 360000 | 210072 |
| `rfcs/0020-harness-antigravity.md` | 144833 | 360000 | 215167 |
| `rfcs/0021-developer-experience-and-releases.md` | 142606 | 360000 | 217394 |
| `rfcs/0022-api-policy-and-budgets.md` | 134721 | 360000 | 225279 |
| `rfcs/0023-harness-codex.md` | 140641 | 360000 | 219359 |
| `rfcs/0024-hook-required-context.md` | 123954 | 360000 | 236046 |
| `rfcs/0025-hook-area-context.md` | 121159 | 360000 | 238841 |
| `rfcs/0026-hook-dependency-check.md` | 118702 | 360000 | 241298 |
| `rfcs/0027-hook-credential-guard.md` | 119521 | 360000 | 240479 |
| `rfcs/0028-hook-corpus-guard.md` | 124134 | 360000 | 235866 |
| `rfcs/0029-hook-test-first.md` | 126106 | 360000 | 233894 |
| `rfcs/0030-hook-format-on-edit.md` | 115867 | 360000 | 244133 |
| `rfcs/0031-hook-lint-on-edit.md` | 116197 | 360000 | 243803 |
| `rfcs/0032-hook-decision-consistency.md` | 114602 | 360000 | 245398 |
| `rfcs/0033-hook-session-attestation.md` | 116480 | 360000 | 243520 |
| `rfcs/0034-hook-engineering-status.md` | 117377 | 360000 | 242623 |
| `rfcs/0035-hook-pr-preflight.md` | 117953 | 360000 | 242047 |
| `rfcs/0036-rfc-reader.md` | 128728 | 360000 | 231272 |
| `rfcs/0037-mcp-server.md` | 130166 | 360000 | 229834 |
| `rfcs/0038-tdd-and-verification.md` | 135569 | 360000 | 224431 |
| `rfcs/0040-governance-lifecycle.md` | 211375 | 360000 | 148625 |
| `rfcs/0041-github-issue-governance.md` | 167669 | 360000 | 192331 |
| `rfcs/0042-hook-issue-preflight.md` | 146642 | 360000 | 213358 |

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
| `harness` | `rfcs/0005-agent-harness.md` (170054), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 349748 | 360000 | 10252 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68076), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18865), `docs/engineering/rfc-summary.md` (11612), `docs/engineering/active-decisions.md` (152739) | 261686 | 360000 | 98314 |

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
