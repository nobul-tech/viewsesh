<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 389038 | 405000 | 15962 | none |
| `mission-commander` | 345649 | 450000 | 104351 | {brief}, {named} |
| `rfc-writer` | 599183 (max RFC) | 600000 | 817 | {rfc}, {brief} |
| `rfc-reviewer` | 313651 (max RFC) | 360000 | 46349 | {rfc} |
| `code-agent` | 357941 (max area) | 360000 | 2059 | {area}, {brief} |
| `code-reviewer` | 48371 | 180000 | 131629 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7585 | 225000 | 217415 | {brief}, {named} |
| `hook-writer` | 55785 | 360000 | 304215 | {brief}, {named} |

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
| `docs/decisions.md` | 244144 |
| `docs/engineering/rfc-summary.md` | 35818 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 46921 |
| `rfcs/README.md` | 18766 |

Read-in-full total: 389038 chars | Budget: 405000 chars | Room: 15962 chars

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
| `docs/decisions.md` | 244144 |
| `docs/engineering/rfc-summary.md` | 35818 |
| `rfcs/0000-rfc-process.md` | 46921 |
| `rfcs/README.md` | 18766 |

Read-in-full total: 345649 chars | Budget: 450000 chars | Room: 104351 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 46921 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 18766 |
| `docs/decisions.md` | 244144 |
| `docs/engineering/rfc-summary.md` | 35818 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 349470 | 600000 | 250530 |
| `rfcs/0001-architecture.md` | 425053 | 600000 | 174947 |
| `rfcs/0002-data-model-provenance-dedup.md` | 440264 | 600000 | 159736 |
| `rfcs/0003-ingest-adapters.md` | 383939 | 600000 | 216061 |
| `rfcs/0004-threat-model.md` | 394368 | 600000 | 205632 |
| `rfcs/0005-agent-harness.md` | 516456 | 600000 | 83544 |
| `rfcs/0006-exports-and-bates-numbering.md` | 365809 | 600000 | 234191 |
| `rfcs/0007-agent-attestation.md` | 440685 | 600000 | 159315 |
| `rfcs/0008-repository-build-release.md` | 599183 | 600000 | 817 |
| `rfcs/0009-session-exports.md` | 399451 | 600000 | 200549 |
| `rfcs/0010-updates.md` | 400896 | 600000 | 199104 |
| `rfcs/0011-user-interface.md` | 406742 | 600000 | 193258 |
| `rfcs/0012-search.md` | 499534 | 600000 | 100466 |
| `rfcs/0013-application-files-and-logging.md` | 422967 | 600000 | 177033 |
| `rfcs/0014-harness-evaluation.md` | 476985 | 600000 | 123015 |
| `rfcs/0015-agentic-development.md` | 424657 | 600000 | 175343 |
| `rfcs/0016-change-delivery-lifecycle.md` | 442572 | 600000 | 157428 |
| `rfcs/0017-harness-engineering.md` | 388332 | 600000 | 211668 |
| `rfcs/0018-harness-claude-code.md` | 396393 | 600000 | 203607 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 399034 | 600000 | 200966 |
| `rfcs/0020-harness-antigravity.md` | 394035 | 600000 | 205965 |
| `rfcs/0021-developer-experience-and-releases.md` | 391521 | 600000 | 208479 |
| `rfcs/0022-api-policy-and-budgets.md` | 383650 | 600000 | 216350 |
| `rfcs/0023-harness-codex.md` | 389575 | 600000 | 210425 |
| `rfcs/0024-hook-required-context.md` | 372903 | 600000 | 227097 |
| `rfcs/0025-hook-area-context.md` | 370109 | 600000 | 229891 |
| `rfcs/0026-hook-dependency-check.md` | 367644 | 600000 | 232356 |
| `rfcs/0027-hook-credential-guard.md` | 368469 | 600000 | 231531 |
| `rfcs/0028-hook-corpus-guard.md` | 372548 | 600000 | 227452 |
| `rfcs/0029-hook-test-first.md` | 374496 | 600000 | 225504 |
| `rfcs/0030-hook-format-on-edit.md` | 364821 | 600000 | 235179 |
| `rfcs/0031-hook-lint-on-edit.md` | 365148 | 600000 | 234852 |
| `rfcs/0032-hook-decision-consistency.md` | 363584 | 600000 | 236416 |
| `rfcs/0033-hook-session-attestation.md` | 365413 | 600000 | 234587 |
| `rfcs/0034-hook-engineering-status.md` | 366059 | 600000 | 233941 |
| `rfcs/0035-hook-pr-preflight.md` | 366891 | 600000 | 233109 |
| `rfcs/0036-rfc-reader.md` | 363123 | 600000 | 236877 |
| `rfcs/0037-mcp-server.md` | 379086 | 600000 | 220914 |
| `rfcs/0038-tdd-and-verification.md` | 382344 | 600000 | 217656 |
| `rfcs/0040-governance-lifecycle.md` | 444306 | 600000 | 155694 |
| `rfcs/0041-github-issue-governance.md` | 413171 | 600000 | 186829 |
| `rfcs/0042-hook-issue-preflight.md` | 394601 | 600000 | 205399 |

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
| `rfcs/0000-rfc-process.md` | 46921 |
| `agents/skills/rfc-reviewer/SKILL.md` | 17017 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 63938 | 360000 | 296062 |
| `rfcs/0001-architecture.md` | 139521 | 360000 | 220479 |
| `rfcs/0002-data-model-provenance-dedup.md` | 154732 | 360000 | 205268 |
| `rfcs/0003-ingest-adapters.md` | 98407 | 360000 | 261593 |
| `rfcs/0004-threat-model.md` | 108836 | 360000 | 251164 |
| `rfcs/0005-agent-harness.md` | 230924 | 360000 | 129076 |
| `rfcs/0006-exports-and-bates-numbering.md` | 80277 | 360000 | 279723 |
| `rfcs/0007-agent-attestation.md` | 155153 | 360000 | 204847 |
| `rfcs/0008-repository-build-release.md` | 313651 | 360000 | 46349 |
| `rfcs/0009-session-exports.md` | 113919 | 360000 | 246081 |
| `rfcs/0010-updates.md` | 115364 | 360000 | 244636 |
| `rfcs/0011-user-interface.md` | 121210 | 360000 | 238790 |
| `rfcs/0012-search.md` | 214002 | 360000 | 145998 |
| `rfcs/0013-application-files-and-logging.md` | 137435 | 360000 | 222565 |
| `rfcs/0014-harness-evaluation.md` | 191453 | 360000 | 168547 |
| `rfcs/0015-agentic-development.md` | 139125 | 360000 | 220875 |
| `rfcs/0016-change-delivery-lifecycle.md` | 157040 | 360000 | 202960 |
| `rfcs/0017-harness-engineering.md` | 102800 | 360000 | 257200 |
| `rfcs/0018-harness-claude-code.md` | 110861 | 360000 | 249139 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 113502 | 360000 | 246498 |
| `rfcs/0020-harness-antigravity.md` | 108503 | 360000 | 251497 |
| `rfcs/0021-developer-experience-and-releases.md` | 105989 | 360000 | 254011 |
| `rfcs/0022-api-policy-and-budgets.md` | 98118 | 360000 | 261882 |
| `rfcs/0023-harness-codex.md` | 104043 | 360000 | 255957 |
| `rfcs/0024-hook-required-context.md` | 87371 | 360000 | 272629 |
| `rfcs/0025-hook-area-context.md` | 84577 | 360000 | 275423 |
| `rfcs/0026-hook-dependency-check.md` | 82112 | 360000 | 277888 |
| `rfcs/0027-hook-credential-guard.md` | 82937 | 360000 | 277063 |
| `rfcs/0028-hook-corpus-guard.md` | 87016 | 360000 | 272984 |
| `rfcs/0029-hook-test-first.md` | 88964 | 360000 | 271036 |
| `rfcs/0030-hook-format-on-edit.md` | 79289 | 360000 | 280711 |
| `rfcs/0031-hook-lint-on-edit.md` | 79616 | 360000 | 280384 |
| `rfcs/0032-hook-decision-consistency.md` | 78052 | 360000 | 281948 |
| `rfcs/0033-hook-session-attestation.md` | 79881 | 360000 | 280119 |
| `rfcs/0034-hook-engineering-status.md` | 80527 | 360000 | 279473 |
| `rfcs/0035-hook-pr-preflight.md` | 81359 | 360000 | 278641 |
| `rfcs/0036-rfc-reader.md` | 77591 | 360000 | 282409 |
| `rfcs/0037-mcp-server.md` | 93554 | 360000 | 266446 |
| `rfcs/0038-tdd-and-verification.md` | 96812 | 360000 | 263188 |
| `rfcs/0040-governance-lifecycle.md` | 158774 | 360000 | 201226 |
| `rfcs/0041-github-issue-governance.md` | 127639 | 360000 | 232361 |
| `rfcs/0042-hook-issue-preflight.md` | 109069 | 360000 | 250931 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (79932), `rfcs/0008-repository-build-release.md#Design` (137080), `rfcs/0008-repository-build-release.md#Security and privacy` (7697), `rfcs/0040-governance-lifecycle.md#Requirements` (43558), `rfcs/0041-github-issue-governance.md#Requirements` (38462) | 317510 | 360000 | 42490 |
| `harness` | `rfcs/0005-agent-harness.md` (166986), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32318), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24854), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (20914) | 343943 | 360000 | 16057 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (46921), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (2632), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (18766), `docs/engineering/rfc-summary.md` (35818), `docs/decisions.md` (244144) | 357941 | 360000 | 2059 |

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
| `REVIEW.md` | 4975 |
| `agents/hard-rules.json` | 2565 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 48371 chars | Budget: 180000 chars | Room: 131629 chars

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
| `rfcs/0005-agent-harness.md#Hooks` | 11356 |
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5567 |

Read-in-full total: 55785 chars | Budget: 360000 chars | Room: 304215 chars
