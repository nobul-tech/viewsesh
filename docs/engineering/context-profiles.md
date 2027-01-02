<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 360590 | 405000 | 44410 | none |
| `mission-commander` | 316434 | 450000 | 133566 | {brief}, {named} |
| `rfc-writer` | 577497 (max RFC) | 600000 | 22503 | {rfc}, {brief} |
| `rfc-reviewer` | 367026 (max RFC) | 360000 | -7026 | {rfc} |
| `code-agent` | 359557 (max area) | 360000 | 443 | {area}, {brief} |
| `code-reviewer` | 49039 | 180000 | 130961 | {diff} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 367026 | 360000 | 7026 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 75607 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 360590 chars | Budget: 405000 chars | Room: 44410 chars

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
| `rfcs/0000-rfc-process.md` | 75607 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 316434 chars | Budget: 450000 chars | Room: 133566 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 75607 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 320827 | 600000 | 279173 |
| `rfcs/0001-architecture.md` | 396667 | 600000 | 203333 |
| `rfcs/0002-data-model-provenance-dedup.md` | 411387 | 600000 | 188613 |
| `rfcs/0003-ingest-adapters.md` | 354963 | 600000 | 245037 |
| `rfcs/0004-threat-model.md` | 398664 | 600000 | 201336 |
| `rfcs/0005-agent-harness.md` | 500036 | 600000 | 99964 |
| `rfcs/0006-exports-and-bates-numbering.md` | 337417 | 600000 | 262583 |
| `rfcs/0007-agent-attestation.md` | 412297 | 600000 | 187703 |
| `rfcs/0008-repository-build-release.md` | 577497 | 600000 | 22503 |
| `rfcs/0009-session-exports.md` | 370856 | 600000 | 229144 |
| `rfcs/0010-updates.md` | 372640 | 600000 | 227360 |
| `rfcs/0011-user-interface.md` | 378309 | 600000 | 221691 |
| `rfcs/0012-search.md` | 470955 | 600000 | 129045 |
| `rfcs/0013-application-files-and-logging.md` | 394190 | 600000 | 205810 |
| `rfcs/0014-harness-evaluation.md` | 451010 | 600000 | 148990 |
| `rfcs/0015-agentic-development.md` | 406285 | 600000 | 193715 |
| `rfcs/0016-change-delivery-lifecycle.md` | 415914 | 600000 | 184086 |
| `rfcs/0017-harness-engineering.md` | 359954 | 600000 | 240046 |
| `rfcs/0018-harness-claude-code.md` | 366669 | 600000 | 233331 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 370466 | 600000 | 229534 |
| `rfcs/0020-harness-antigravity.md` | 364880 | 600000 | 235120 |
| `rfcs/0021-developer-experience-and-releases.md` | 362975 | 600000 | 237025 |
| `rfcs/0022-api-policy-and-budgets.md` | 355259 | 600000 | 244741 |
| `rfcs/0023-harness-codex.md` | 361179 | 600000 | 238821 |
| `rfcs/0024-hook-required-context.md` | 344492 | 600000 | 255508 |
| `rfcs/0025-hook-area-context.md` | 341697 | 600000 | 258303 |
| `rfcs/0026-hook-dependency-check.md` | 339240 | 600000 | 260760 |
| `rfcs/0027-hook-credential-guard.md` | 340059 | 600000 | 259941 |
| `rfcs/0028-hook-corpus-guard.md` | 344672 | 600000 | 255328 |
| `rfcs/0029-hook-test-first.md` | 346644 | 600000 | 253356 |
| `rfcs/0030-hook-format-on-edit.md` | 336405 | 600000 | 263595 |
| `rfcs/0031-hook-lint-on-edit.md` | 336735 | 600000 | 263265 |
| `rfcs/0032-hook-decision-consistency.md` | 335140 | 600000 | 264860 |
| `rfcs/0033-hook-session-attestation.md` | 337018 | 600000 | 262982 |
| `rfcs/0034-hook-engineering-status.md` | 337915 | 600000 | 262085 |
| `rfcs/0035-hook-pr-preflight.md` | 338491 | 600000 | 261509 |
| `rfcs/0036-rfc-reader.md` | 349266 | 600000 | 250734 |
| `rfcs/0037-mcp-server.md` | 350704 | 600000 | 249296 |
| `rfcs/0038-tdd-and-verification.md` | 356107 | 600000 | 243893 |
| `rfcs/0040-governance-lifecycle.md` | 443105 | 600000 | 156895 |
| `rfcs/0041-github-issue-governance.md` | 391473 | 600000 | 208527 |
| `rfcs/0042-hook-issue-preflight.md` | 367180 | 600000 | 232820 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 488387 | 600000 | 111613 |
| `rfcs/0044-agent-types.md` | 346662 | 600000 | 253338 |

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
| `rfcs/0000-rfc-process.md` | 75607 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18789 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15960 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 110356 | 360000 | 249644 |
| `rfcs/0001-architecture.md` | 186196 | 360000 | 173804 |
| `rfcs/0002-data-model-provenance-dedup.md` | 200916 | 360000 | 159084 |
| `rfcs/0003-ingest-adapters.md` | 144492 | 360000 | 215508 |
| `rfcs/0004-threat-model.md` | 188193 | 360000 | 171807 |
| `rfcs/0005-agent-harness.md` | 289565 | 360000 | 70435 |
| `rfcs/0006-exports-and-bates-numbering.md` | 126946 | 360000 | 233054 |
| `rfcs/0007-agent-attestation.md` | 201826 | 360000 | 158174 |
| `rfcs/0008-repository-build-release.md` | 367026 | 360000 | -7026 |
| `rfcs/0009-session-exports.md` | 160385 | 360000 | 199615 |
| `rfcs/0010-updates.md` | 162169 | 360000 | 197831 |
| `rfcs/0011-user-interface.md` | 167838 | 360000 | 192162 |
| `rfcs/0012-search.md` | 260484 | 360000 | 99516 |
| `rfcs/0013-application-files-and-logging.md` | 183719 | 360000 | 176281 |
| `rfcs/0014-harness-evaluation.md` | 240539 | 360000 | 119461 |
| `rfcs/0015-agentic-development.md` | 195814 | 360000 | 164186 |
| `rfcs/0016-change-delivery-lifecycle.md` | 205443 | 360000 | 154557 |
| `rfcs/0017-harness-engineering.md` | 149483 | 360000 | 210517 |
| `rfcs/0018-harness-claude-code.md` | 156198 | 360000 | 203802 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 159995 | 360000 | 200005 |
| `rfcs/0020-harness-antigravity.md` | 154409 | 360000 | 205591 |
| `rfcs/0021-developer-experience-and-releases.md` | 152504 | 360000 | 207496 |
| `rfcs/0022-api-policy-and-budgets.md` | 144788 | 360000 | 215212 |
| `rfcs/0023-harness-codex.md` | 150708 | 360000 | 209292 |
| `rfcs/0024-hook-required-context.md` | 134021 | 360000 | 225979 |
| `rfcs/0025-hook-area-context.md` | 131226 | 360000 | 228774 |
| `rfcs/0026-hook-dependency-check.md` | 128769 | 360000 | 231231 |
| `rfcs/0027-hook-credential-guard.md` | 129588 | 360000 | 230412 |
| `rfcs/0028-hook-corpus-guard.md` | 134201 | 360000 | 225799 |
| `rfcs/0029-hook-test-first.md` | 136173 | 360000 | 223827 |
| `rfcs/0030-hook-format-on-edit.md` | 125934 | 360000 | 234066 |
| `rfcs/0031-hook-lint-on-edit.md` | 126264 | 360000 | 233736 |
| `rfcs/0032-hook-decision-consistency.md` | 124669 | 360000 | 235331 |
| `rfcs/0033-hook-session-attestation.md` | 126547 | 360000 | 233453 |
| `rfcs/0034-hook-engineering-status.md` | 127444 | 360000 | 232556 |
| `rfcs/0035-hook-pr-preflight.md` | 128020 | 360000 | 231980 |
| `rfcs/0036-rfc-reader.md` | 138795 | 360000 | 221205 |
| `rfcs/0037-mcp-server.md` | 140233 | 360000 | 219767 |
| `rfcs/0038-tdd-and-verification.md` | 145636 | 360000 | 214364 |
| `rfcs/0040-governance-lifecycle.md` | 232634 | 360000 | 127366 |
| `rfcs/0041-github-issue-governance.md` | 181002 | 360000 | 178998 |
| `rfcs/0042-hook-issue-preflight.md` | 156709 | 360000 | 203291 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 277916 | 360000 | 82084 |
| `rfcs/0044-agent-types.md` | 136191 | 360000 | 223809 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (60647), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 345949 | 360000 | 14051 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (75607), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 334522 | 360000 | 25478 |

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
| `REVIEW.md` | 5594 |
| `agents/hard-rules.json` | 2570 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6373 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3412 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 49039 chars | Budget: 180000 chars | Room: 130961 chars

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
