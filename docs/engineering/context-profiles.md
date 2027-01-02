<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 362218 | 405000 | 42782 | none |
| `mission-commander` | 318062 | 450000 | 131938 | {brief}, {named} |
| `rfc-writer` | 579125 (max RFC) | 600000 | 20875 | {rfc}, {brief} |
| `rfc-reviewer` | 368905 (max RFC) | 360000 | -8905 | {rfc} |
| `code-agent` | 359557 (max area) | 360000 | 443 | {area}, {brief} |
| `code-reviewer` | 49259 | 180000 | 130741 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55136 | 360000 | 304864 | {brief}, {named} |
| `issue-writer` | 76371 | 360000 | 283629 | {brief} |

## Overflows

Subjects over their soft limit (`REQ-HRN-295`). `Since` names the commit at
the first write; each row goes once its subject is within its limit.

| Subject | Size | Limit | Excess | Since |
| --- | ---: | ---: | ---: | --- |
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 368905 | 360000 | 8905 | 47112b7363b7 |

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
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 77235 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 362218 chars | Budget: 405000 chars | Room: 42782 chars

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
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |
| `rfcs/0000-rfc-process.md` | 77235 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 318062 chars | Budget: 450000 chars | Room: 131938 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 77235 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 322455 | 600000 | 277545 |
| `rfcs/0001-architecture.md` | 398295 | 600000 | 201705 |
| `rfcs/0002-data-model-provenance-dedup.md` | 413015 | 600000 | 186985 |
| `rfcs/0003-ingest-adapters.md` | 356591 | 600000 | 243409 |
| `rfcs/0004-threat-model.md` | 400292 | 600000 | 199708 |
| `rfcs/0005-agent-harness.md` | 501664 | 600000 | 98336 |
| `rfcs/0006-exports-and-bates-numbering.md` | 339045 | 600000 | 260955 |
| `rfcs/0007-agent-attestation.md` | 413925 | 600000 | 186075 |
| `rfcs/0008-repository-build-release.md` | 579125 | 600000 | 20875 |
| `rfcs/0009-session-exports.md` | 372484 | 600000 | 227516 |
| `rfcs/0010-updates.md` | 374268 | 600000 | 225732 |
| `rfcs/0011-user-interface.md` | 379937 | 600000 | 220063 |
| `rfcs/0012-search.md` | 472583 | 600000 | 127417 |
| `rfcs/0013-application-files-and-logging.md` | 395818 | 600000 | 204182 |
| `rfcs/0014-harness-evaluation.md` | 452638 | 600000 | 147362 |
| `rfcs/0015-agentic-development.md` | 407913 | 600000 | 192087 |
| `rfcs/0016-change-delivery-lifecycle.md` | 417542 | 600000 | 182458 |
| `rfcs/0017-harness-engineering.md` | 361582 | 600000 | 238418 |
| `rfcs/0018-harness-claude-code.md` | 368297 | 600000 | 231703 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 372094 | 600000 | 227906 |
| `rfcs/0020-harness-antigravity.md` | 366508 | 600000 | 233492 |
| `rfcs/0021-developer-experience-and-releases.md` | 364603 | 600000 | 235397 |
| `rfcs/0022-api-policy-and-budgets.md` | 356887 | 600000 | 243113 |
| `rfcs/0023-harness-codex.md` | 362807 | 600000 | 237193 |
| `rfcs/0024-hook-required-context.md` | 346120 | 600000 | 253880 |
| `rfcs/0025-hook-area-context.md` | 343325 | 600000 | 256675 |
| `rfcs/0026-hook-dependency-check.md` | 340868 | 600000 | 259132 |
| `rfcs/0027-hook-credential-guard.md` | 341687 | 600000 | 258313 |
| `rfcs/0028-hook-corpus-guard.md` | 346300 | 600000 | 253700 |
| `rfcs/0029-hook-test-first.md` | 348272 | 600000 | 251728 |
| `rfcs/0030-hook-format-on-edit.md` | 338033 | 600000 | 261967 |
| `rfcs/0031-hook-lint-on-edit.md` | 338363 | 600000 | 261637 |
| `rfcs/0032-hook-decision-consistency.md` | 336768 | 600000 | 263232 |
| `rfcs/0033-hook-session-attestation.md` | 338646 | 600000 | 261354 |
| `rfcs/0034-hook-engineering-status.md` | 339543 | 600000 | 260457 |
| `rfcs/0035-hook-pr-preflight.md` | 340119 | 600000 | 259881 |
| `rfcs/0036-rfc-reader.md` | 350894 | 600000 | 249106 |
| `rfcs/0037-mcp-server.md` | 352332 | 600000 | 247668 |
| `rfcs/0038-tdd-and-verification.md` | 357735 | 600000 | 242265 |
| `rfcs/0040-governance-lifecycle.md` | 446377 | 600000 | 153623 |
| `rfcs/0041-github-issue-governance.md` | 393101 | 600000 | 206899 |
| `rfcs/0042-hook-issue-preflight.md` | 368808 | 600000 | 231192 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 490015 | 600000 | 109985 |
| `rfcs/0044-agent-types.md` | 348290 | 600000 | 251710 |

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
| `rfcs/0000-rfc-process.md` | 77235 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19040 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15960 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 112235 | 360000 | 247765 |
| `rfcs/0001-architecture.md` | 188075 | 360000 | 171925 |
| `rfcs/0002-data-model-provenance-dedup.md` | 202795 | 360000 | 157205 |
| `rfcs/0003-ingest-adapters.md` | 146371 | 360000 | 213629 |
| `rfcs/0004-threat-model.md` | 190072 | 360000 | 169928 |
| `rfcs/0005-agent-harness.md` | 291444 | 360000 | 68556 |
| `rfcs/0006-exports-and-bates-numbering.md` | 128825 | 360000 | 231175 |
| `rfcs/0007-agent-attestation.md` | 203705 | 360000 | 156295 |
| `rfcs/0008-repository-build-release.md` | 368905 | 360000 | -8905 |
| `rfcs/0009-session-exports.md` | 162264 | 360000 | 197736 |
| `rfcs/0010-updates.md` | 164048 | 360000 | 195952 |
| `rfcs/0011-user-interface.md` | 169717 | 360000 | 190283 |
| `rfcs/0012-search.md` | 262363 | 360000 | 97637 |
| `rfcs/0013-application-files-and-logging.md` | 185598 | 360000 | 174402 |
| `rfcs/0014-harness-evaluation.md` | 242418 | 360000 | 117582 |
| `rfcs/0015-agentic-development.md` | 197693 | 360000 | 162307 |
| `rfcs/0016-change-delivery-lifecycle.md` | 207322 | 360000 | 152678 |
| `rfcs/0017-harness-engineering.md` | 151362 | 360000 | 208638 |
| `rfcs/0018-harness-claude-code.md` | 158077 | 360000 | 201923 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 161874 | 360000 | 198126 |
| `rfcs/0020-harness-antigravity.md` | 156288 | 360000 | 203712 |
| `rfcs/0021-developer-experience-and-releases.md` | 154383 | 360000 | 205617 |
| `rfcs/0022-api-policy-and-budgets.md` | 146667 | 360000 | 213333 |
| `rfcs/0023-harness-codex.md` | 152587 | 360000 | 207413 |
| `rfcs/0024-hook-required-context.md` | 135900 | 360000 | 224100 |
| `rfcs/0025-hook-area-context.md` | 133105 | 360000 | 226895 |
| `rfcs/0026-hook-dependency-check.md` | 130648 | 360000 | 229352 |
| `rfcs/0027-hook-credential-guard.md` | 131467 | 360000 | 228533 |
| `rfcs/0028-hook-corpus-guard.md` | 136080 | 360000 | 223920 |
| `rfcs/0029-hook-test-first.md` | 138052 | 360000 | 221948 |
| `rfcs/0030-hook-format-on-edit.md` | 127813 | 360000 | 232187 |
| `rfcs/0031-hook-lint-on-edit.md` | 128143 | 360000 | 231857 |
| `rfcs/0032-hook-decision-consistency.md` | 126548 | 360000 | 233452 |
| `rfcs/0033-hook-session-attestation.md` | 128426 | 360000 | 231574 |
| `rfcs/0034-hook-engineering-status.md` | 129323 | 360000 | 230677 |
| `rfcs/0035-hook-pr-preflight.md` | 129899 | 360000 | 230101 |
| `rfcs/0036-rfc-reader.md` | 140674 | 360000 | 219326 |
| `rfcs/0037-mcp-server.md` | 142112 | 360000 | 217888 |
| `rfcs/0038-tdd-and-verification.md` | 147515 | 360000 | 212485 |
| `rfcs/0040-governance-lifecycle.md` | 236157 | 360000 | 123843 |
| `rfcs/0041-github-issue-governance.md` | 182881 | 360000 | 177119 |
| `rfcs/0042-hook-issue-preflight.md` | 158588 | 360000 | 201412 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 279795 | 360000 | 80205 |
| `rfcs/0044-agent-types.md` | 138070 | 360000 | 221930 |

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
| `app-security` | `rfcs/0004-threat-model.md` (77837) | 77837 | 360000 | 282163 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (61020), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 346322 | 360000 | 13678 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (77235), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 336150 | 360000 | 23850 |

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
| `REVIEW.md` | 5814 |
| `agents/hard-rules.json` | 2570 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49259 chars | Budget: 180000 chars | Room: 130741 chars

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
| `docs/engineering/research-summary.md` | 6578 |

Read-in-full total: 6578 chars | Budget: 225000 chars | Room: 218422 chars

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
| `agents/rules/harness.md` | 6256 |

Read-in-full total: 55136 chars | Budget: 360000 chars | Room: 304864 chars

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
| `agents/skills/issue-writer/SKILL.md` | 5198 |
| `docs/engineering/rfcs/0041-github-issue-governance-reference.md` | 28710 |
| `rfcs/0041-github-issue-governance.md#Requirements` | 42463 |

Read-in-full total: 76371 chars | Budget: 360000 chars | Room: 283629 chars
