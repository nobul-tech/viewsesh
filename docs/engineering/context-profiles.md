<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 331091 | 405000 | 73909 | none |
| `mission-commander` | 287702 | 450000 | 162298 | {brief}, {named} |
| `rfc-writer` | 581308 (max RFC) | 600000 | 18692 | {rfc}, {brief} |
| `code-agent` | 334580 (max area) | 360000 | 25420 | {area}, {brief} |
| `code-reviewer` | 46928 | 180000 | 133072 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7445 | 225000 | 217555 | {brief}, {named} |
| `hook-writer` | 59882 | 360000 | 300118 | {brief}, {named} |
| `rfc-reviewer` | 578513 (max RFC) | 600000 | 21487 | {rfc}, {brief} |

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
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 33223 |
| `rfcs/README.md` | 16717 |

Read-in-full total: 331091 chars | Budget: 405000 chars | Room: 73909 chars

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
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |
| `rfcs/0000-rfc-process.md` | 33223 |
| `rfcs/README.md` | 16717 |

Read-in-full total: 287702 chars | Budget: 450000 chars | Room: 162298 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 33223 |
| `rfcs/TEMPLATE.md` | 2795 |
| `rfcs/README.md` | 16717 |
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 290497 | 600000 | 309503 |
| `rfcs/0001-architecture.md` | 408131 | 600000 | 191869 |
| `rfcs/0002-data-model-provenance-dedup.md` | 419023 | 600000 | 180977 |
| `rfcs/0003-ingest-adapters.md` | 336527 | 600000 | 263473 |
| `rfcs/0004-threat-model.md` | 360104 | 600000 | 239896 |
| `rfcs/0005-agent-harness.md` | 479284 | 600000 | 120716 |
| `rfcs/0006-exports-and-bates-numbering.md` | 307751 | 600000 | 292249 |
| `rfcs/0007-agent-attestation.md` | 349458 | 600000 | 250542 |
| `rfcs/0008-repository-build-release.md` | 581308 | 600000 | 18692 |
| `rfcs/0009-session-exports.md` | 355284 | 600000 | 244716 |
| `rfcs/0010-updates.md` | 363268 | 600000 | 236732 |
| `rfcs/0011-user-interface.md` | 365401 | 600000 | 234599 |
| `rfcs/0012-search.md` | 506139 | 600000 | 93861 |
| `rfcs/0013-application-files-and-logging.md` | 394550 | 600000 | 205450 |
| `rfcs/0014-harness-evaluation.md` | 445191 | 600000 | 154809 |
| `rfcs/0015-agentic-development.md` | 384327 | 600000 | 215673 |
| `rfcs/0016-change-delivery-lifecycle.md` | 389146 | 600000 | 210854 |
| `rfcs/0017-harness-engineering.md` | 333606 | 600000 | 266394 |
| `rfcs/0018-harness-claude-code.md` | 339663 | 600000 | 260337 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 343925 | 600000 | 256075 |
| `rfcs/0020-harness-antigravity.md` | 337042 | 600000 | 262958 |
| `rfcs/0021-developer-experience-and-releases.md` | 335865 | 600000 | 264135 |
| `rfcs/0022-api-policy-and-budgets.md` | 330049 | 600000 | 269951 |
| `rfcs/0023-harness-codex.md` | 333304 | 600000 | 266696 |
| `rfcs/0024-hook-required-context.md` | 315666 | 600000 | 284334 |
| `rfcs/0025-hook-area-context.md` | 312922 | 600000 | 287078 |
| `rfcs/0026-hook-dependency-check.md` | 310143 | 600000 | 289857 |
| `rfcs/0027-hook-credential-guard.md` | 311417 | 600000 | 288583 |
| `rfcs/0028-hook-corpus-guard.md` | 310717 | 600000 | 289283 |
| `rfcs/0029-hook-test-first.md` | 311229 | 600000 | 288771 |
| `rfcs/0030-hook-format-on-edit.md` | 306884 | 600000 | 293116 |
| `rfcs/0031-hook-lint-on-edit.md` | 307341 | 600000 | 292659 |
| `rfcs/0032-hook-decision-consistency.md` | 304813 | 600000 | 295187 |
| `rfcs/0033-hook-session-attestation.md` | 307691 | 600000 | 292309 |
| `rfcs/0034-hook-engineering-status.md` | 308304 | 600000 | 291696 |
| `rfcs/0035-hook-pr-preflight.md` | 309445 | 600000 | 290555 |
| `rfcs/0036-rfc-reader.md` | 302521 | 600000 | 297479 |
| `rfcs/0037-mcp-server.md` | 325659 | 600000 | 274341 |
| `rfcs/0038-tdd-and-verification.md` | 323371 | 600000 | 276629 |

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
| `ingest` | `rfcs/0003-ingest-adapters.md` (46030), `rfcs/0002-data-model-provenance-dedup.md#Acquisition` (5095), `rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades` (2891), `rfcs/0002-data-model-provenance-dedup.md#Hostile input` (8869), `docs/methodology.md` (26399) | 89284 | 360000 | 270716 |
| `store` | `rfcs/0002-data-model-provenance-dedup.md#Storage and records` (4472), `rfcs/0002-data-model-provenance-dedup.md#Dedup and versions` (1861), `rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema` (4944), `rfcs/0001-architecture.md#Ingest and library` (8427), `docs/methodology.md` (26399) | 46103 | 360000 | 313897 |
| `provenance` | `rfcs/0002-data-model-provenance-dedup.md#Integrity and custody` (7324), `rfcs/0002-data-model-provenance-dedup.md#Hash definitions` (2748), `rfcs/0001-architecture.md#Provenance band` (1759), `docs/methodology.md` (26399) | 38230 | 360000 | 321770 |
| `search` | `rfcs/0012-search.md` (215642) | 215642 | 360000 | 144358 |
| `files-logging` | `rfcs/0013-application-files-and-logging.md` (104053), `rfcs/0001-architecture.md#Security` (10385) | 114438 | 360000 | 245562 |
| `exports` | `rfcs/0009-session-exports.md` (64787), `rfcs/0006-exports-and-bates-numbering.md` (17254), `rfcs/0001-architecture.md#Exports` (2367), `docs/methodology.md` (26399) | 110807 | 360000 | 249193 |
| `ui` | `rfcs/0001-architecture.md#Session view` (11790), `rfcs/0001-architecture.md#Content rendering (D7141-072)` (5442), `rfcs/0011-user-interface.md` (74904) | 92136 | 360000 | 267864 |
| `cli` | `rfcs/0001-architecture.md#Command line` (4192), `rfcs/0013-application-files-and-logging.md#Requirements` (24083) | 28275 | 360000 | 331725 |
| `updates` | `rfcs/0010-updates.md` (72771) | 72771 | 360000 | 287229 |
| `app-security` | `rfcs/0004-threat-model.md` (69607) | 69607 | 360000 | 290393 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (138096), `rfcs/0008-repository-build-release.md#Security and privacy` (7583) | 234469 | 360000 | 125531 |
| `harness` | `rfcs/0005-agent-harness.md` (188787), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (31452), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (43109), `rfcs/0023-harness-codex.md#Requirements` (7404) | 334580 | 360000 | 25420 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4009), `rfcs/0000-rfc-process.md` (33223), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (2795), `rfcs/README.md` (16717), `docs/engineering/rfc-summary.md` (35932), `docs/decisions.md` (201830) | 297759 | 360000 | 62241 |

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
| `REVIEW.md` | 3879 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 46928 chars | Budget: 180000 chars | Room: 133072 chars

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
| `docs/engineering/research-summary.md` | 7445 |

Read-in-full total: 7445 chars | Budget: 225000 chars | Room: 217555 chars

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
| `rfcs/0017-harness-engineering.md` | 43109 |
| `agents/rules/harness.md` | 5477 |

Read-in-full total: 59882 chars | Budget: 360000 chars | Room: 300118 chars

## rfc-reviewer

Context profile for independent, read-only engineering and specification review
of viewsesh RFCs.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `rfcs/TEMPLATE.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 33223 |
| `rfcs/README.md` | 16717 |
| `docs/decisions.md` | 201830 |
| `docs/engineering/rfc-summary.md` | 35932 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 287702 | 600000 | 312298 |
| `rfcs/0001-architecture.md` | 405336 | 600000 | 194664 |
| `rfcs/0002-data-model-provenance-dedup.md` | 416228 | 600000 | 183772 |
| `rfcs/0003-ingest-adapters.md` | 333732 | 600000 | 266268 |
| `rfcs/0004-threat-model.md` | 357309 | 600000 | 242691 |
| `rfcs/0005-agent-harness.md` | 476489 | 600000 | 123511 |
| `rfcs/0006-exports-and-bates-numbering.md` | 304956 | 600000 | 295044 |
| `rfcs/0007-agent-attestation.md` | 346663 | 600000 | 253337 |
| `rfcs/0008-repository-build-release.md` | 578513 | 600000 | 21487 |
| `rfcs/0009-session-exports.md` | 352489 | 600000 | 247511 |
| `rfcs/0010-updates.md` | 360473 | 600000 | 239527 |
| `rfcs/0011-user-interface.md` | 362606 | 600000 | 237394 |
| `rfcs/0012-search.md` | 503344 | 600000 | 96656 |
| `rfcs/0013-application-files-and-logging.md` | 391755 | 600000 | 208245 |
| `rfcs/0014-harness-evaluation.md` | 442396 | 600000 | 157604 |
| `rfcs/0015-agentic-development.md` | 381532 | 600000 | 218468 |
| `rfcs/0016-change-delivery-lifecycle.md` | 386351 | 600000 | 213649 |
| `rfcs/0017-harness-engineering.md` | 330811 | 600000 | 269189 |
| `rfcs/0018-harness-claude-code.md` | 336868 | 600000 | 263132 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 341130 | 600000 | 258870 |
| `rfcs/0020-harness-antigravity.md` | 334247 | 600000 | 265753 |
| `rfcs/0021-developer-experience-and-releases.md` | 333070 | 600000 | 266930 |
| `rfcs/0022-api-policy-and-budgets.md` | 327254 | 600000 | 272746 |
| `rfcs/0023-harness-codex.md` | 330509 | 600000 | 269491 |
| `rfcs/0024-hook-required-context.md` | 312871 | 600000 | 287129 |
| `rfcs/0025-hook-area-context.md` | 310127 | 600000 | 289873 |
| `rfcs/0026-hook-dependency-check.md` | 307348 | 600000 | 292652 |
| `rfcs/0027-hook-credential-guard.md` | 308622 | 600000 | 291378 |
| `rfcs/0028-hook-corpus-guard.md` | 307922 | 600000 | 292078 |
| `rfcs/0029-hook-test-first.md` | 308434 | 600000 | 291566 |
| `rfcs/0030-hook-format-on-edit.md` | 304089 | 600000 | 295911 |
| `rfcs/0031-hook-lint-on-edit.md` | 304546 | 600000 | 295454 |
| `rfcs/0032-hook-decision-consistency.md` | 302018 | 600000 | 297982 |
| `rfcs/0033-hook-session-attestation.md` | 304896 | 600000 | 295104 |
| `rfcs/0034-hook-engineering-status.md` | 305509 | 600000 | 294491 |
| `rfcs/0035-hook-pr-preflight.md` | 306650 | 600000 | 293350 |
| `rfcs/0036-rfc-reader.md` | 299726 | 600000 | 300274 |
| `rfcs/0037-mcp-server.md` | 322864 | 600000 | 277136 |
| `rfcs/0038-tdd-and-verification.md` | 320576 | 600000 | 279424 |
