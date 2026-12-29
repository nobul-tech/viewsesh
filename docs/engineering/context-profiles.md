<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 364063 | 405000 | 40937 | none |
| `mission-commander` | 320674 | 450000 | 129326 | {brief}, {named} |
| `rfc-writer` | 576008 (max RFC) | 600000 | 23992 | {rfc}, {brief} |
| `rfc-reviewer` | 312596 (max RFC) | 360000 | 47404 | {rfc} |
| `code-agent` | 348168 (max area) | 360000 | 11832 | {area}, {brief} |
| `code-reviewer` | 48944 | 180000 | 131056 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7720 | 225000 | 217280 | {brief}, {named} |
| `hook-writer` | 56050 | 360000 | 303950 | {brief}, {named} |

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
| `docs/decisions.md` | 246144 |
| `docs/engineering/rfc-summary.md` | 11581 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 44182 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 364063 chars | Budget: 405000 chars | Room: 40937 chars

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
| `docs/decisions.md` | 246144 |
| `docs/engineering/rfc-summary.md` | 11581 |
| `rfcs/0000-rfc-process.md` | 44182 |
| `rfcs/README.md` | 18767 |

Read-in-full total: 320674 chars | Budget: 450000 chars | Room: 129326 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 44182 |
| `rfcs/TEMPLATE.md` | 4089 |
| `rfcs/README.md` | 18767 |
| `docs/decisions.md` | 246144 |
| `docs/engineering/rfc-summary.md` | 11581 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 324763 | 600000 | 275237 |
| `rfcs/0001-architecture.md` | 400579 | 600000 | 199421 |
| `rfcs/0002-data-model-provenance-dedup.md` | 415815 | 600000 | 184185 |
| `rfcs/0003-ingest-adapters.md` | 359492 | 600000 | 240508 |
| `rfcs/0004-threat-model.md` | 369949 | 600000 | 230051 |
| `rfcs/0005-agent-harness.md` | 493359 | 600000 | 106641 |
| `rfcs/0006-exports-and-bates-numbering.md` | 341353 | 600000 | 258647 |
| `rfcs/0007-agent-attestation.md` | 416258 | 600000 | 183742 |
| `rfcs/0008-repository-build-release.md` | 576008 | 600000 | 23992 |
| `rfcs/0009-session-exports.md` | 374998 | 600000 | 225002 |
| `rfcs/0010-updates.md` | 376439 | 600000 | 223561 |
| `rfcs/0011-user-interface.md` | 382299 | 600000 | 217701 |
| `rfcs/0012-search.md` | 475095 | 600000 | 124905 |
| `rfcs/0013-application-files-and-logging.md` | 398525 | 600000 | 201475 |
| `rfcs/0014-harness-evaluation.md` | 452556 | 600000 | 147444 |
| `rfcs/0015-agentic-development.md` | 408111 | 600000 | 191889 |
| `rfcs/0016-change-delivery-lifecycle.md` | 418520 | 600000 | 181480 |
| `rfcs/0017-harness-engineering.md` | 363890 | 600000 | 236110 |
| `rfcs/0018-harness-claude-code.md` | 371924 | 600000 | 228076 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 374567 | 600000 | 225433 |
| `rfcs/0020-harness-antigravity.md` | 369568 | 600000 | 230432 |
| `rfcs/0021-developer-experience-and-releases.md` | 367040 | 600000 | 232960 |
| `rfcs/0022-api-policy-and-budgets.md` | 359195 | 600000 | 240805 |
| `rfcs/0023-harness-codex.md` | 365115 | 600000 | 234885 |
| `rfcs/0024-hook-required-context.md` | 348428 | 600000 | 251572 |
| `rfcs/0025-hook-area-context.md` | 345633 | 600000 | 254367 |
| `rfcs/0026-hook-dependency-check.md` | 343176 | 600000 | 256824 |
| `rfcs/0027-hook-credential-guard.md` | 343995 | 600000 | 256005 |
| `rfcs/0028-hook-corpus-guard.md` | 348079 | 600000 | 251921 |
| `rfcs/0029-hook-test-first.md` | 350027 | 600000 | 249973 |
| `rfcs/0030-hook-format-on-edit.md` | 340341 | 600000 | 259659 |
| `rfcs/0031-hook-lint-on-edit.md` | 340671 | 600000 | 259329 |
| `rfcs/0032-hook-decision-consistency.md` | 339076 | 600000 | 260924 |
| `rfcs/0033-hook-session-attestation.md` | 340954 | 600000 | 259046 |
| `rfcs/0034-hook-engineering-status.md` | 341592 | 600000 | 258408 |
| `rfcs/0035-hook-pr-preflight.md` | 342427 | 600000 | 257573 |
| `rfcs/0036-rfc-reader.md` | 338771 | 600000 | 261229 |
| `rfcs/0037-mcp-server.md` | 354640 | 600000 | 245360 |
| `rfcs/0038-tdd-and-verification.md` | 360043 | 600000 | 239957 |
| `rfcs/0040-governance-lifecycle.md` | 422145 | 600000 | 177855 |
| `rfcs/0041-github-issue-governance.md` | 392634 | 600000 | 207366 |
| `rfcs/0042-hook-issue-preflight.md` | 371116 | 600000 | 228884 |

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
| `rfcs/0000-rfc-process.md` | 44182 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17169 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 61351 | 360000 | 298649 |
| `rfcs/0001-architecture.md` | 137167 | 360000 | 222833 |
| `rfcs/0002-data-model-provenance-dedup.md` | 152403 | 360000 | 207597 |
| `rfcs/0003-ingest-adapters.md` | 96080 | 360000 | 263920 |
| `rfcs/0004-threat-model.md` | 106537 | 360000 | 253463 |
| `rfcs/0005-agent-harness.md` | 229947 | 360000 | 130053 |
| `rfcs/0006-exports-and-bates-numbering.md` | 77941 | 360000 | 282059 |
| `rfcs/0007-agent-attestation.md` | 152846 | 360000 | 207154 |
| `rfcs/0008-repository-build-release.md` | 312596 | 360000 | 47404 |
| `rfcs/0009-session-exports.md` | 111586 | 360000 | 248414 |
| `rfcs/0010-updates.md` | 113027 | 360000 | 246973 |
| `rfcs/0011-user-interface.md` | 118887 | 360000 | 241113 |
| `rfcs/0012-search.md` | 211683 | 360000 | 148317 |
| `rfcs/0013-application-files-and-logging.md` | 135113 | 360000 | 224887 |
| `rfcs/0014-harness-evaluation.md` | 189144 | 360000 | 170856 |
| `rfcs/0015-agentic-development.md` | 144699 | 360000 | 215301 |
| `rfcs/0016-change-delivery-lifecycle.md` | 155108 | 360000 | 204892 |
| `rfcs/0017-harness-engineering.md` | 100478 | 360000 | 259522 |
| `rfcs/0018-harness-claude-code.md` | 108512 | 360000 | 251488 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 111155 | 360000 | 248845 |
| `rfcs/0020-harness-antigravity.md` | 106156 | 360000 | 253844 |
| `rfcs/0021-developer-experience-and-releases.md` | 103628 | 360000 | 256372 |
| `rfcs/0022-api-policy-and-budgets.md` | 95783 | 360000 | 264217 |
| `rfcs/0023-harness-codex.md` | 101703 | 360000 | 258297 |
| `rfcs/0024-hook-required-context.md` | 85016 | 360000 | 274984 |
| `rfcs/0025-hook-area-context.md` | 82221 | 360000 | 277779 |
| `rfcs/0026-hook-dependency-check.md` | 79764 | 360000 | 280236 |
| `rfcs/0027-hook-credential-guard.md` | 80583 | 360000 | 279417 |
| `rfcs/0028-hook-corpus-guard.md` | 84667 | 360000 | 275333 |
| `rfcs/0029-hook-test-first.md` | 86615 | 360000 | 273385 |
| `rfcs/0030-hook-format-on-edit.md` | 76929 | 360000 | 283071 |
| `rfcs/0031-hook-lint-on-edit.md` | 77259 | 360000 | 282741 |
| `rfcs/0032-hook-decision-consistency.md` | 75664 | 360000 | 284336 |
| `rfcs/0033-hook-session-attestation.md` | 77542 | 360000 | 282458 |
| `rfcs/0034-hook-engineering-status.md` | 78180 | 360000 | 281820 |
| `rfcs/0035-hook-pr-preflight.md` | 79015 | 360000 | 280985 |
| `rfcs/0036-rfc-reader.md` | 75359 | 360000 | 284641 |
| `rfcs/0037-mcp-server.md` | 91228 | 360000 | 268772 |
| `rfcs/0038-tdd-and-verification.md` | 96631 | 360000 | 263369 |
| `rfcs/0040-governance-lifecycle.md` | 158733 | 360000 | 201267 |
| `rfcs/0041-github-issue-governance.md` | 129222 | 360000 | 230778 |
| `rfcs/0042-hook-issue-preflight.md` | 107704 | 360000 | 252296 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (34729), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 77983 | 360000 | 282017 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2029), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 37511 | 360000 | 322489 |
| `search` | `rfcs/0012-search.md` (150332) | 150332 | 360000 | 209668 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (73762), `rfcs/0001-architecture.md#Security` (10385) | 84147 | 360000 | 275853 |
| `exports` | `rfcs/0009-session-exports.md` (50235), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 79001 | 360000 | 280999 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (57536) | 74768 | 360000 | 285232 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (51676) | 51676 | 360000 | 308324 |
| `app-security` | `rfcs/0004-threat-model.md` (45186) | 45186 | 360000 | 314814 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (80934), `rfcs/0008-repository-build-release.md#Design` (137346), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43868), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 320432 | 360000 | 39568 |
| `harness` | `rfcs/0005-agent-harness.md` (168596), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (34530), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 348168 | 360000 | 11832 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (10853), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 27522 | 360000 | 332478 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (44182), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4089), `rfcs/README.md` (18767), `docs/engineering/rfc-summary.md` (11581), `docs/decisions.md` (246144) | 330764 | 360000 | 29236 |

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
| `rfcs/0005-agent-harness.md#Hooks` | 11356 |
| `rfcs/0017-harness-engineering.md` | 39127 |
| `agents/rules/harness.md` | 5567 |

Read-in-full total: 56050 chars | Budget: 360000 chars | Room: 303950 chars
