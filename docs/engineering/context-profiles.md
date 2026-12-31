<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 292105 | 405000 | 112895 | none |
| `mission-commander` | 248716 | 450000 | 201284 | {brief}, {named} |
| `rfc-writer` | 509565 (max RFC) | 600000 | 90435 | {rfc}, {brief} |
| `rfc-reviewer` | 356743 (max RFC) | 360000 | 3257 | {rfc} |
| `code-agent` | 349748 (max area) | 360000 | 10252 | {area}, {brief} |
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
| `docs/engineering/active-decisions.md` | 150194 |
| `docs/engineering/rfc-summary.md` | 11617 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 68074 |
| `rfcs/README.md` | 18831 |

Read-in-full total: 292105 chars | Budget: 405000 chars | Room: 112895 chars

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
| `docs/engineering/active-decisions.md` | 150194 |
| `docs/engineering/rfc-summary.md` | 11617 |
| `rfcs/0000-rfc-process.md` | 68074 |
| `rfcs/README.md` | 18831 |

Read-in-full total: 248716 chars | Budget: 450000 chars | Room: 201284 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68074 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 18831 |
| `docs/engineering/active-decisions.md` | 150194 |
| `docs/engineering/rfc-summary.md` | 11617 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 253109 | 600000 | 346891 |
| `rfcs/0001-architecture.md` | 329062 | 600000 | 270938 |
| `rfcs/0002-data-model-provenance-dedup.md` | 343669 | 600000 | 256331 |
| `rfcs/0003-ingest-adapters.md` | 287245 | 600000 | 312755 |
| `rfcs/0004-threat-model.md` | 310839 | 600000 | 289161 |
| `rfcs/0005-agent-harness.md` | 423163 | 600000 | 176837 |
| `rfcs/0006-exports-and-bates-numbering.md` | 269699 | 600000 | 330301 |
| `rfcs/0007-agent-attestation.md` | 344579 | 600000 | 255421 |
| `rfcs/0008-repository-build-release.md` | 509565 | 600000 | 90435 |
| `rfcs/0009-session-exports.md` | 303138 | 600000 | 296862 |
| `rfcs/0010-updates.md` | 304922 | 600000 | 295078 |
| `rfcs/0011-user-interface.md` | 310645 | 600000 | 289355 |
| `rfcs/0012-search.md` | 403237 | 600000 | 196763 |
| `rfcs/0013-application-files-and-logging.md` | 326472 | 600000 | 273528 |
| `rfcs/0014-harness-evaluation.md` | 384107 | 600000 | 215893 |
| `rfcs/0015-agentic-development.md` | 337555 | 600000 | 262445 |
| `rfcs/0016-change-delivery-lifecycle.md` | 348341 | 600000 | 251659 |
| `rfcs/0017-harness-engineering.md` | 292236 | 600000 | 307764 |
| `rfcs/0018-harness-claude-code.md` | 299343 | 600000 | 300657 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 302748 | 600000 | 297252 |
| `rfcs/0020-harness-antigravity.md` | 297653 | 600000 | 302347 |
| `rfcs/0021-developer-experience-and-releases.md` | 295426 | 600000 | 304574 |
| `rfcs/0022-api-policy-and-budgets.md` | 287541 | 600000 | 312459 |
| `rfcs/0023-harness-codex.md` | 293461 | 600000 | 306539 |
| `rfcs/0024-hook-required-context.md` | 276774 | 600000 | 323226 |
| `rfcs/0025-hook-area-context.md` | 273979 | 600000 | 326021 |
| `rfcs/0026-hook-dependency-check.md` | 271522 | 600000 | 328478 |
| `rfcs/0027-hook-credential-guard.md` | 272341 | 600000 | 327659 |
| `rfcs/0028-hook-corpus-guard.md` | 276954 | 600000 | 323046 |
| `rfcs/0029-hook-test-first.md` | 278926 | 600000 | 321074 |
| `rfcs/0030-hook-format-on-edit.md` | 268687 | 600000 | 331313 |
| `rfcs/0031-hook-lint-on-edit.md` | 269017 | 600000 | 330983 |
| `rfcs/0032-hook-decision-consistency.md` | 267422 | 600000 | 332578 |
| `rfcs/0033-hook-session-attestation.md` | 269300 | 600000 | 330700 |
| `rfcs/0034-hook-engineering-status.md` | 270197 | 600000 | 329803 |
| `rfcs/0035-hook-pr-preflight.md` | 270773 | 600000 | 329227 |
| `rfcs/0036-rfc-reader.md` | 281548 | 600000 | 318452 |
| `rfcs/0037-mcp-server.md` | 282986 | 600000 | 317014 |
| `rfcs/0038-tdd-and-verification.md` | 288389 | 600000 | 311611 |
| `rfcs/0040-governance-lifecycle.md` | 350923 | 600000 | 249077 |
| `rfcs/0041-github-issue-governance.md` | 320489 | 600000 | 279511 |
| `rfcs/0042-hook-issue-preflight.md` | 299462 | 600000 | 300538 |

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
| `rfcs/0000-rfc-process.md` | 68074 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18674 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 13539 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 100287 | 360000 | 259713 |
| `rfcs/0001-architecture.md` | 176240 | 360000 | 183760 |
| `rfcs/0002-data-model-provenance-dedup.md` | 190847 | 360000 | 169153 |
| `rfcs/0003-ingest-adapters.md` | 134423 | 360000 | 225577 |
| `rfcs/0004-threat-model.md` | 158017 | 360000 | 201983 |
| `rfcs/0005-agent-harness.md` | 270341 | 360000 | 89659 |
| `rfcs/0006-exports-and-bates-numbering.md` | 116877 | 360000 | 243123 |
| `rfcs/0007-agent-attestation.md` | 191757 | 360000 | 168243 |
| `rfcs/0008-repository-build-release.md` | 356743 | 360000 | 3257 |
| `rfcs/0009-session-exports.md` | 150316 | 360000 | 209684 |
| `rfcs/0010-updates.md` | 152100 | 360000 | 207900 |
| `rfcs/0011-user-interface.md` | 157823 | 360000 | 202177 |
| `rfcs/0012-search.md` | 250415 | 360000 | 109585 |
| `rfcs/0013-application-files-and-logging.md` | 173650 | 360000 | 186350 |
| `rfcs/0014-harness-evaluation.md` | 231285 | 360000 | 128715 |
| `rfcs/0015-agentic-development.md` | 184733 | 360000 | 175267 |
| `rfcs/0016-change-delivery-lifecycle.md` | 195519 | 360000 | 164481 |
| `rfcs/0017-harness-engineering.md` | 139414 | 360000 | 220586 |
| `rfcs/0018-harness-claude-code.md` | 146521 | 360000 | 213479 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 149926 | 360000 | 210074 |
| `rfcs/0020-harness-antigravity.md` | 144831 | 360000 | 215169 |
| `rfcs/0021-developer-experience-and-releases.md` | 142604 | 360000 | 217396 |
| `rfcs/0022-api-policy-and-budgets.md` | 134719 | 360000 | 225281 |
| `rfcs/0023-harness-codex.md` | 140639 | 360000 | 219361 |
| `rfcs/0024-hook-required-context.md` | 123952 | 360000 | 236048 |
| `rfcs/0025-hook-area-context.md` | 121157 | 360000 | 238843 |
| `rfcs/0026-hook-dependency-check.md` | 118700 | 360000 | 241300 |
| `rfcs/0027-hook-credential-guard.md` | 119519 | 360000 | 240481 |
| `rfcs/0028-hook-corpus-guard.md` | 124132 | 360000 | 235868 |
| `rfcs/0029-hook-test-first.md` | 126104 | 360000 | 233896 |
| `rfcs/0030-hook-format-on-edit.md` | 115865 | 360000 | 244135 |
| `rfcs/0031-hook-lint-on-edit.md` | 116195 | 360000 | 243805 |
| `rfcs/0032-hook-decision-consistency.md` | 114600 | 360000 | 245400 |
| `rfcs/0033-hook-session-attestation.md` | 116478 | 360000 | 243522 |
| `rfcs/0034-hook-engineering-status.md` | 117375 | 360000 | 242625 |
| `rfcs/0035-hook-pr-preflight.md` | 117951 | 360000 | 242049 |
| `rfcs/0036-rfc-reader.md` | 128726 | 360000 | 231274 |
| `rfcs/0037-mcp-server.md` | 130164 | 360000 | 229836 |
| `rfcs/0038-tdd-and-verification.md` | 135567 | 360000 | 224433 |
| `rfcs/0040-governance-lifecycle.md` | 198101 | 360000 | 161899 |
| `rfcs/0041-github-issue-governance.md` | 167667 | 360000 | 192333 |
| `rfcs/0042-hook-issue-preflight.md` | 146640 | 360000 | 213360 |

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
| `harness` | `rfcs/0005-agent-harness.md` (170054), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (34519), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 349748 | 360000 | 10252 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68074), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (18831), `docs/engineering/rfc-summary.md` (11617), `docs/engineering/active-decisions.md` (150194) | 259110 | 360000 | 100890 |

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
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48962 chars | Budget: 180000 chars | Room: 131038 chars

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
