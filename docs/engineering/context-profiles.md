<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 353244 | 405000 | 51756 | none |
| `mission-commander` | 309088 | 450000 | 140912 | {brief}, {named} |
| `rfc-writer` | 570501 (max RFC) | 600000 | 29499 | {rfc}, {brief} |
| `rfc-reviewer` | 359352 (max RFC) | 360000 | 648 | {rfc} |
| `code-agent` | 359658 (max area) | 360000 | 342 | {area}, {brief} |
| `code-reviewer` | 49039 | 180000 | 130961 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55136 | 360000 | 304864 | {brief}, {named} |
| `issue-writer` | 76371 | 360000 | 283629 | {brief} |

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
| `docs/engineering/rfc-summary.md` | 12307 |
| `docs/engineering/agentic-development.md` | 44156 |
| `rfcs/0000-rfc-process.md` | 68266 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 353244 chars | Budget: 405000 chars | Room: 51756 chars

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
| `docs/engineering/rfc-summary.md` | 12307 |
| `rfcs/0000-rfc-process.md` | 68266 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 309088 chars | Budget: 450000 chars | Room: 140912 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68266 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12307 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 313481 | 600000 | 286519 |
| `rfcs/0001-architecture.md` | 389321 | 600000 | 210679 |
| `rfcs/0002-data-model-provenance-dedup.md` | 404041 | 600000 | 195959 |
| `rfcs/0003-ingest-adapters.md` | 347617 | 600000 | 252383 |
| `rfcs/0004-threat-model.md` | 391318 | 600000 | 208682 |
| `rfcs/0005-agent-harness.md` | 492717 | 600000 | 107283 |
| `rfcs/0006-exports-and-bates-numbering.md` | 330071 | 600000 | 269929 |
| `rfcs/0007-agent-attestation.md` | 404951 | 600000 | 195049 |
| `rfcs/0008-repository-build-release.md` | 570501 | 600000 | 29499 |
| `rfcs/0009-session-exports.md` | 363510 | 600000 | 236490 |
| `rfcs/0010-updates.md` | 365294 | 600000 | 234706 |
| `rfcs/0011-user-interface.md` | 370963 | 600000 | 229037 |
| `rfcs/0012-search.md` | 463609 | 600000 | 136391 |
| `rfcs/0013-application-files-and-logging.md` | 386844 | 600000 | 213156 |
| `rfcs/0014-harness-evaluation.md` | 443784 | 600000 | 156216 |
| `rfcs/0015-agentic-development.md` | 398696 | 600000 | 201304 |
| `rfcs/0016-change-delivery-lifecycle.md` | 408211 | 600000 | 191789 |
| `rfcs/0017-harness-engineering.md` | 352608 | 600000 | 247392 |
| `rfcs/0018-harness-claude-code.md` | 359323 | 600000 | 240677 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 363120 | 600000 | 236880 |
| `rfcs/0020-harness-antigravity.md` | 357534 | 600000 | 242466 |
| `rfcs/0021-developer-experience-and-releases.md` | 355629 | 600000 | 244371 |
| `rfcs/0022-api-policy-and-budgets.md` | 347913 | 600000 | 252087 |
| `rfcs/0023-harness-codex.md` | 353833 | 600000 | 246167 |
| `rfcs/0024-hook-required-context.md` | 337146 | 600000 | 262854 |
| `rfcs/0025-hook-area-context.md` | 334351 | 600000 | 265649 |
| `rfcs/0026-hook-dependency-check.md` | 331894 | 600000 | 268106 |
| `rfcs/0027-hook-credential-guard.md` | 332713 | 600000 | 267287 |
| `rfcs/0028-hook-corpus-guard.md` | 337326 | 600000 | 262674 |
| `rfcs/0029-hook-test-first.md` | 339298 | 600000 | 260702 |
| `rfcs/0030-hook-format-on-edit.md` | 329059 | 600000 | 270941 |
| `rfcs/0031-hook-lint-on-edit.md` | 329389 | 600000 | 270611 |
| `rfcs/0032-hook-decision-consistency.md` | 327794 | 600000 | 272206 |
| `rfcs/0033-hook-session-attestation.md` | 329672 | 600000 | 270328 |
| `rfcs/0034-hook-engineering-status.md` | 330569 | 600000 | 269431 |
| `rfcs/0035-hook-pr-preflight.md` | 331145 | 600000 | 268855 |
| `rfcs/0036-rfc-reader.md` | 341920 | 600000 | 258080 |
| `rfcs/0037-mcp-server.md` | 343358 | 600000 | 256642 |
| `rfcs/0038-tdd-and-verification.md` | 348761 | 600000 | 251239 |
| `rfcs/0040-governance-lifecycle.md` | 431699 | 600000 | 168301 |
| `rfcs/0041-github-issue-governance.md` | 384127 | 600000 | 215873 |
| `rfcs/0042-hook-issue-preflight.md` | 359834 | 600000 | 240166 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 481041 | 600000 | 118959 |
| `rfcs/0044-agent-types.md` | 339316 | 600000 | 260684 |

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
| `rfcs/0000-rfc-process.md` | 68266 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18789 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102332 | 360000 | 257668 |
| `rfcs/0001-architecture.md` | 178172 | 360000 | 181828 |
| `rfcs/0002-data-model-provenance-dedup.md` | 192892 | 360000 | 167108 |
| `rfcs/0003-ingest-adapters.md` | 136468 | 360000 | 223532 |
| `rfcs/0004-threat-model.md` | 180169 | 360000 | 179831 |
| `rfcs/0005-agent-harness.md` | 281568 | 360000 | 78432 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118922 | 360000 | 241078 |
| `rfcs/0007-agent-attestation.md` | 193802 | 360000 | 166198 |
| `rfcs/0008-repository-build-release.md` | 359352 | 360000 | 648 |
| `rfcs/0009-session-exports.md` | 152361 | 360000 | 207639 |
| `rfcs/0010-updates.md` | 154145 | 360000 | 205855 |
| `rfcs/0011-user-interface.md` | 159814 | 360000 | 200186 |
| `rfcs/0012-search.md` | 252460 | 360000 | 107540 |
| `rfcs/0013-application-files-and-logging.md` | 175695 | 360000 | 184305 |
| `rfcs/0014-harness-evaluation.md` | 232635 | 360000 | 127365 |
| `rfcs/0015-agentic-development.md` | 187547 | 360000 | 172453 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197062 | 360000 | 162938 |
| `rfcs/0017-harness-engineering.md` | 141459 | 360000 | 218541 |
| `rfcs/0018-harness-claude-code.md` | 148174 | 360000 | 211826 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 151971 | 360000 | 208029 |
| `rfcs/0020-harness-antigravity.md` | 146385 | 360000 | 213615 |
| `rfcs/0021-developer-experience-and-releases.md` | 144480 | 360000 | 215520 |
| `rfcs/0022-api-policy-and-budgets.md` | 136764 | 360000 | 223236 |
| `rfcs/0023-harness-codex.md` | 142684 | 360000 | 217316 |
| `rfcs/0024-hook-required-context.md` | 125997 | 360000 | 234003 |
| `rfcs/0025-hook-area-context.md` | 123202 | 360000 | 236798 |
| `rfcs/0026-hook-dependency-check.md` | 120745 | 360000 | 239255 |
| `rfcs/0027-hook-credential-guard.md` | 121564 | 360000 | 238436 |
| `rfcs/0028-hook-corpus-guard.md` | 126177 | 360000 | 233823 |
| `rfcs/0029-hook-test-first.md` | 128149 | 360000 | 231851 |
| `rfcs/0030-hook-format-on-edit.md` | 117910 | 360000 | 242090 |
| `rfcs/0031-hook-lint-on-edit.md` | 118240 | 360000 | 241760 |
| `rfcs/0032-hook-decision-consistency.md` | 116645 | 360000 | 243355 |
| `rfcs/0033-hook-session-attestation.md` | 118523 | 360000 | 241477 |
| `rfcs/0034-hook-engineering-status.md` | 119420 | 360000 | 240580 |
| `rfcs/0035-hook-pr-preflight.md` | 119996 | 360000 | 240004 |
| `rfcs/0036-rfc-reader.md` | 130771 | 360000 | 229229 |
| `rfcs/0037-mcp-server.md` | 132209 | 360000 | 227791 |
| `rfcs/0038-tdd-and-verification.md` | 137612 | 360000 | 222388 |
| `rfcs/0040-governance-lifecycle.md` | 220550 | 360000 | 139450 |
| `rfcs/0041-github-issue-governance.md` | 172978 | 360000 | 187022 |
| `rfcs/0042-hook-issue-preflight.md` | 148685 | 360000 | 211315 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 269892 | 360000 | 90108 |
| `rfcs/0044-agent-types.md` | 128167 | 360000 | 231833 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116842), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57793), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 343111 | 360000 | 16889 |
| `harness` | `rfcs/0005-agent-harness.md` (179236), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37246), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359658 | 360000 | 342 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68266), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12307), `docs/engineering/active-decisions.md` (208955) | 327176 | 360000 | 32824 |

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
