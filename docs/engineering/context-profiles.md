<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 364102 | 405000 | 40898 | none |
| `mission-commander` | 319946 | 450000 | 130054 | {brief}, {named} |
| `rfc-writer` | 581009 (max RFC) | 600000 | 18991 | {rfc}, {brief} |
| `rfc-reviewer` | 370954 (max RFC) | 360000 | -10954 | {rfc} |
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
| `rfc-reviewer (rfcs/0008-repository-build-release.md)` | 370954 | 360000 | 10954 | 47112b7363b7 |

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
| `rfcs/0000-rfc-process.md` | 79119 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 364102 chars | Budget: 405000 chars | Room: 40898 chars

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
| `rfcs/0000-rfc-process.md` | 79119 |
| `rfcs/README.md` | 19560 |

Read-in-full total: 319946 chars | Budget: 450000 chars | Room: 130054 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 79119 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19560 |
| `docs/engineering/active-decisions.md` | 208955 |
| `docs/engineering/rfc-summary.md` | 12312 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 324339 | 600000 | 275661 |
| `rfcs/0001-architecture.md` | 400179 | 600000 | 199821 |
| `rfcs/0002-data-model-provenance-dedup.md` | 414899 | 600000 | 185101 |
| `rfcs/0003-ingest-adapters.md` | 358475 | 600000 | 241525 |
| `rfcs/0004-threat-model.md` | 402176 | 600000 | 197824 |
| `rfcs/0005-agent-harness.md` | 503548 | 600000 | 96452 |
| `rfcs/0006-exports-and-bates-numbering.md` | 340929 | 600000 | 259071 |
| `rfcs/0007-agent-attestation.md` | 415809 | 600000 | 184191 |
| `rfcs/0008-repository-build-release.md` | 581009 | 600000 | 18991 |
| `rfcs/0009-session-exports.md` | 374368 | 600000 | 225632 |
| `rfcs/0010-updates.md` | 376152 | 600000 | 223848 |
| `rfcs/0011-user-interface.md` | 381821 | 600000 | 218179 |
| `rfcs/0012-search.md` | 474467 | 600000 | 125533 |
| `rfcs/0013-application-files-and-logging.md` | 397702 | 600000 | 202298 |
| `rfcs/0014-harness-evaluation.md` | 454522 | 600000 | 145478 |
| `rfcs/0015-agentic-development.md` | 409797 | 600000 | 190203 |
| `rfcs/0016-change-delivery-lifecycle.md` | 419426 | 600000 | 180574 |
| `rfcs/0017-harness-engineering.md` | 363466 | 600000 | 236534 |
| `rfcs/0018-harness-claude-code.md` | 370181 | 600000 | 229819 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 373978 | 600000 | 226022 |
| `rfcs/0020-harness-antigravity.md` | 368392 | 600000 | 231608 |
| `rfcs/0021-developer-experience-and-releases.md` | 366487 | 600000 | 233513 |
| `rfcs/0022-api-policy-and-budgets.md` | 358771 | 600000 | 241229 |
| `rfcs/0023-harness-codex.md` | 364691 | 600000 | 235309 |
| `rfcs/0024-hook-required-context.md` | 348004 | 600000 | 251996 |
| `rfcs/0025-hook-area-context.md` | 345209 | 600000 | 254791 |
| `rfcs/0026-hook-dependency-check.md` | 342752 | 600000 | 257248 |
| `rfcs/0027-hook-credential-guard.md` | 343571 | 600000 | 256429 |
| `rfcs/0028-hook-corpus-guard.md` | 348184 | 600000 | 251816 |
| `rfcs/0029-hook-test-first.md` | 350156 | 600000 | 249844 |
| `rfcs/0030-hook-format-on-edit.md` | 339917 | 600000 | 260083 |
| `rfcs/0031-hook-lint-on-edit.md` | 340247 | 600000 | 259753 |
| `rfcs/0032-hook-decision-consistency.md` | 338652 | 600000 | 261348 |
| `rfcs/0033-hook-session-attestation.md` | 340530 | 600000 | 259470 |
| `rfcs/0034-hook-engineering-status.md` | 341427 | 600000 | 258573 |
| `rfcs/0035-hook-pr-preflight.md` | 342003 | 600000 | 257997 |
| `rfcs/0036-rfc-reader.md` | 352778 | 600000 | 247222 |
| `rfcs/0037-mcp-server.md` | 354216 | 600000 | 245784 |
| `rfcs/0038-tdd-and-verification.md` | 359619 | 600000 | 240381 |
| `rfcs/0040-governance-lifecycle.md` | 448532 | 600000 | 151468 |
| `rfcs/0041-github-issue-governance.md` | 394985 | 600000 | 205015 |
| `rfcs/0042-hook-issue-preflight.md` | 370692 | 600000 | 229308 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 491899 | 600000 | 108101 |
| `rfcs/0044-agent-types.md` | 350174 | 600000 | 249826 |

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
| `rfcs/0000-rfc-process.md` | 79119 |
| `agents/skills/rfc-reviewer/SKILL.md` | 19205 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15960 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 114284 | 360000 | 245716 |
| `rfcs/0001-architecture.md` | 190124 | 360000 | 169876 |
| `rfcs/0002-data-model-provenance-dedup.md` | 204844 | 360000 | 155156 |
| `rfcs/0003-ingest-adapters.md` | 148420 | 360000 | 211580 |
| `rfcs/0004-threat-model.md` | 192121 | 360000 | 167879 |
| `rfcs/0005-agent-harness.md` | 293493 | 360000 | 66507 |
| `rfcs/0006-exports-and-bates-numbering.md` | 130874 | 360000 | 229126 |
| `rfcs/0007-agent-attestation.md` | 205754 | 360000 | 154246 |
| `rfcs/0008-repository-build-release.md` | 370954 | 360000 | -10954 |
| `rfcs/0009-session-exports.md` | 164313 | 360000 | 195687 |
| `rfcs/0010-updates.md` | 166097 | 360000 | 193903 |
| `rfcs/0011-user-interface.md` | 171766 | 360000 | 188234 |
| `rfcs/0012-search.md` | 264412 | 360000 | 95588 |
| `rfcs/0013-application-files-and-logging.md` | 187647 | 360000 | 172353 |
| `rfcs/0014-harness-evaluation.md` | 244467 | 360000 | 115533 |
| `rfcs/0015-agentic-development.md` | 199742 | 360000 | 160258 |
| `rfcs/0016-change-delivery-lifecycle.md` | 209371 | 360000 | 150629 |
| `rfcs/0017-harness-engineering.md` | 153411 | 360000 | 206589 |
| `rfcs/0018-harness-claude-code.md` | 160126 | 360000 | 199874 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 163923 | 360000 | 196077 |
| `rfcs/0020-harness-antigravity.md` | 158337 | 360000 | 201663 |
| `rfcs/0021-developer-experience-and-releases.md` | 156432 | 360000 | 203568 |
| `rfcs/0022-api-policy-and-budgets.md` | 148716 | 360000 | 211284 |
| `rfcs/0023-harness-codex.md` | 154636 | 360000 | 205364 |
| `rfcs/0024-hook-required-context.md` | 137949 | 360000 | 222051 |
| `rfcs/0025-hook-area-context.md` | 135154 | 360000 | 224846 |
| `rfcs/0026-hook-dependency-check.md` | 132697 | 360000 | 227303 |
| `rfcs/0027-hook-credential-guard.md` | 133516 | 360000 | 226484 |
| `rfcs/0028-hook-corpus-guard.md` | 138129 | 360000 | 221871 |
| `rfcs/0029-hook-test-first.md` | 140101 | 360000 | 219899 |
| `rfcs/0030-hook-format-on-edit.md` | 129862 | 360000 | 230138 |
| `rfcs/0031-hook-lint-on-edit.md` | 130192 | 360000 | 229808 |
| `rfcs/0032-hook-decision-consistency.md` | 128597 | 360000 | 231403 |
| `rfcs/0033-hook-session-attestation.md` | 130475 | 360000 | 229525 |
| `rfcs/0034-hook-engineering-status.md` | 131372 | 360000 | 228628 |
| `rfcs/0035-hook-pr-preflight.md` | 131948 | 360000 | 228052 |
| `rfcs/0036-rfc-reader.md` | 142723 | 360000 | 217277 |
| `rfcs/0037-mcp-server.md` | 144161 | 360000 | 215839 |
| `rfcs/0038-tdd-and-verification.md` | 149564 | 360000 | 210436 |
| `rfcs/0040-governance-lifecycle.md` | 238477 | 360000 | 121523 |
| `rfcs/0041-github-issue-governance.md` | 184930 | 360000 | 175070 |
| `rfcs/0042-hook-issue-preflight.md` | 160637 | 360000 | 199363 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 281844 | 360000 | 78156 |
| `rfcs/0044-agent-types.md` | 140119 | 360000 | 219881 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (61228), `rfcs/0041-github-issue-governance.md#Requirements` (42463) | 346530 | 360000 | 13470 |
| `harness` | `rfcs/0005-agent-harness.md` (179209), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 359557 | 360000 | 443 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (79119), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/0044-agent-types.md#Requirements` (7694), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19560), `docs/engineering/rfc-summary.md` (12312), `docs/engineering/active-decisions.md` (208955) | 338034 | 360000 | 21966 |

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
