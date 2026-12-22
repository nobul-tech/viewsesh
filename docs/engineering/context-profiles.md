<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 327357 | 405000 | 77643 | none |
| `mission-commander` | 283968 | 450000 | 166032 | {brief}, {named} |
| `rfc-writer` | 533381 (max RFC) | 600000 | 66619 | {rfc}, {brief} |
| `code-agent` | 303144 (max area) | 360000 | 56856 | {area}, {brief} |
| `code-reviewer` | 47736 | 180000 | 132264 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 7458 | 225000 | 217542 | {brief}, {named} |
| `hook-writer` | 55493 | 360000 | 304507 | {brief}, {named} |
| `rfc-reviewer` | 283339 (max RFC) | 360000 | 76661 | {rfc}, {brief} |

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
| `docs/decisions.md` | 200644 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `docs/engineering/agentic-development.md` | 43389 |
| `rfcs/0000-rfc-process.md` | 31170 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 327357 chars | Budget: 405000 chars | Room: 77643 chars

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
| `docs/decisions.md` | 200644 |
| `docs/engineering/rfc-summary.md` | 34979 |
| `rfcs/0000-rfc-process.md` | 31170 |
| `rfcs/README.md` | 17175 |

Read-in-full total: 283968 chars | Budget: 450000 chars | Room: 166032 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 31170 |
| `rfcs/TEMPLATE.md` | 3821 |
| `rfcs/README.md` | 17175 |
| `docs/decisions.md` | 200644 |
| `docs/engineering/rfc-summary.md` | 34979 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 287789 | 600000 | 312211 |
| `rfcs/0001-architecture.md` | 363372 | 600000 | 236628 |
| `rfcs/0002-data-model-provenance-dedup.md` | 378583 | 600000 | 221417 |
| `rfcs/0003-ingest-adapters.md` | 322258 | 600000 | 277742 |
| `rfcs/0004-threat-model.md` | 332687 | 600000 | 267313 |
| `rfcs/0005-agent-harness.md` | 448770 | 600000 | 151230 |
| `rfcs/0006-exports-and-bates-numbering.md` | 304128 | 600000 | 295872 |
| `rfcs/0007-agent-attestation.md` | 333799 | 600000 | 266201 |
| `rfcs/0008-repository-build-release.md` | 533381 | 600000 | 66619 |
| `rfcs/0009-session-exports.md` | 337770 | 600000 | 262230 |
| `rfcs/0010-updates.md` | 339215 | 600000 | 260785 |
| `rfcs/0011-user-interface.md` | 345061 | 600000 | 254939 |
| `rfcs/0012-search.md` | 437853 | 600000 | 162147 |
| `rfcs/0013-application-files-and-logging.md` | 361286 | 600000 | 238714 |
| `rfcs/0014-harness-evaluation.md` | 415304 | 600000 | 184696 |
| `rfcs/0015-agentic-development.md` | 361376 | 600000 | 238624 |
| `rfcs/0016-change-delivery-lifecycle.md` | 363500 | 600000 | 236500 |
| `rfcs/0017-harness-engineering.md` | 326651 | 600000 | 273349 |
| `rfcs/0018-harness-claude-code.md` | 334712 | 600000 | 265288 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 337353 | 600000 | 262647 |
| `rfcs/0020-harness-antigravity.md` | 332354 | 600000 | 267646 |
| `rfcs/0021-developer-experience-and-releases.md` | 329840 | 600000 | 270160 |
| `rfcs/0022-api-policy-and-budgets.md` | 321969 | 600000 | 278031 |
| `rfcs/0023-harness-codex.md` | 327894 | 600000 | 272106 |
| `rfcs/0024-hook-required-context.md` | 311222 | 600000 | 288778 |
| `rfcs/0025-hook-area-context.md` | 308428 | 600000 | 291572 |
| `rfcs/0026-hook-dependency-check.md` | 305963 | 600000 | 294037 |
| `rfcs/0027-hook-credential-guard.md` | 306788 | 600000 | 293212 |
| `rfcs/0028-hook-corpus-guard.md` | 310867 | 600000 | 289133 |
| `rfcs/0029-hook-test-first.md` | 312815 | 600000 | 287185 |
| `rfcs/0030-hook-format-on-edit.md` | 302938 | 600000 | 297062 |
| `rfcs/0031-hook-lint-on-edit.md` | 303247 | 600000 | 296753 |
| `rfcs/0032-hook-decision-consistency.md` | 301506 | 600000 | 298494 |
| `rfcs/0033-hook-session-attestation.md` | 303732 | 600000 | 296268 |
| `rfcs/0034-hook-engineering-status.md` | 304378 | 600000 | 295622 |
| `rfcs/0035-hook-pr-preflight.md` | 305210 | 600000 | 294790 |
| `rfcs/0036-rfc-reader.md` | 299813 | 600000 | 300187 |
| `rfcs/0037-mcp-server.md` | 317405 | 600000 | 282595 |
| `rfcs/0038-tdd-and-verification.md` | 320663 | 600000 | 279337 |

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
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (78009), `rfcs/0008-repository-build-release.md#Design` (135213), `rfcs/0008-repository-build-release.md#Security and privacy` (7697) | 231700 | 360000 | 128300 |
| `harness` | `rfcs/0005-agent-harness.md` (160981), `rfcs/0007-agent-attestation.md#Requirements` (6828), `rfcs/0014-harness-evaluation.md#Requirements` (37159), `rfcs/0015-agentic-development.md#Requirements` (32069), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (19841), `rfcs/0017-harness-engineering.md` (38862), `rfcs/0023-harness-codex.md#Requirements` (7404) | 303144 | 360000 | 56856 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9851), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `fixtures/AGENTS.md` (1758) | 22017 | 360000 | 337983 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (31170), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0005-agent-harness.md#RFC summary` (1996), `rfcs/TEMPLATE.md` (3821), `rfcs/README.md` (17175), `docs/engineering/rfc-summary.md` (34979), `docs/decisions.md` (200644) | 295624 | 360000 | 64376 |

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
| `REVIEW.md` | 4687 |
| `agents/hard-rules.json` | 2218 |
| `docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle` | 6365 |
| `docs/engineering/agentic-development.md#G. Parallel agents and risk` | 1389 |
| `docs/engineering/agentic-development.md#H. Review` | 3376 |
| `docs/engineering/agentic-development.md#I. Security: the product and the agents that build it` | 3302 |
| `docs/methodology.md` | 26399 |

Read-in-full total: 47736 chars | Budget: 180000 chars | Room: 132264 chars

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
| `docs/engineering/research-summary.md` | 7458 |

Read-in-full total: 7458 chars | Budget: 225000 chars | Room: 217542 chars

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
| `rfcs/0017-harness-engineering.md` | 38862 |
| `agents/rules/harness.md` | 5335 |

Read-in-full total: 55493 chars | Budget: 360000 chars | Room: 304507 chars

## rfc-reviewer

Context profile for independent multi-pass architectural, threat, operational
and quantitative review of numbered RFCs.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/design-principles.md`,
  `docs/methodology.md`, `rfcs/README.md`, `docs/engineering/rfc-summary.md`,
  `docs/engineering/research-summary.md`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 31170 |
| `agents/rules/rfcs.md` | 6577 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 37747 | 360000 | 322253 |
| `rfcs/0001-architecture.md` | 113330 | 360000 | 246670 |
| `rfcs/0002-data-model-provenance-dedup.md` | 128541 | 360000 | 231459 |
| `rfcs/0003-ingest-adapters.md` | 72216 | 360000 | 287784 |
| `rfcs/0004-threat-model.md` | 82645 | 360000 | 277355 |
| `rfcs/0005-agent-harness.md` | 198728 | 360000 | 161272 |
| `rfcs/0006-exports-and-bates-numbering.md` | 54086 | 360000 | 305914 |
| `rfcs/0007-agent-attestation.md` | 83757 | 360000 | 276243 |
| `rfcs/0008-repository-build-release.md` | 283339 | 360000 | 76661 |
| `rfcs/0009-session-exports.md` | 87728 | 360000 | 272272 |
| `rfcs/0010-updates.md` | 89173 | 360000 | 270827 |
| `rfcs/0011-user-interface.md` | 95019 | 360000 | 264981 |
| `rfcs/0012-search.md` | 187811 | 360000 | 172189 |
| `rfcs/0013-application-files-and-logging.md` | 111244 | 360000 | 248756 |
| `rfcs/0014-harness-evaluation.md` | 165262 | 360000 | 194738 |
| `rfcs/0015-agentic-development.md` | 111334 | 360000 | 248666 |
| `rfcs/0016-change-delivery-lifecycle.md` | 113458 | 360000 | 246542 |
| `rfcs/0017-harness-engineering.md` | 76609 | 360000 | 283391 |
| `rfcs/0018-harness-claude-code.md` | 84670 | 360000 | 275330 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 87311 | 360000 | 272689 |
| `rfcs/0020-harness-antigravity.md` | 82312 | 360000 | 277688 |
| `rfcs/0021-developer-experience-and-releases.md` | 79798 | 360000 | 280202 |
| `rfcs/0022-api-policy-and-budgets.md` | 71927 | 360000 | 288073 |
| `rfcs/0023-harness-codex.md` | 77852 | 360000 | 282148 |
| `rfcs/0024-hook-required-context.md` | 61180 | 360000 | 298820 |
| `rfcs/0025-hook-area-context.md` | 58386 | 360000 | 301614 |
| `rfcs/0026-hook-dependency-check.md` | 55921 | 360000 | 304079 |
| `rfcs/0027-hook-credential-guard.md` | 56746 | 360000 | 303254 |
| `rfcs/0028-hook-corpus-guard.md` | 60825 | 360000 | 299175 |
| `rfcs/0029-hook-test-first.md` | 62773 | 360000 | 297227 |
| `rfcs/0030-hook-format-on-edit.md` | 52896 | 360000 | 307104 |
| `rfcs/0031-hook-lint-on-edit.md` | 53205 | 360000 | 306795 |
| `rfcs/0032-hook-decision-consistency.md` | 51464 | 360000 | 308536 |
| `rfcs/0033-hook-session-attestation.md` | 53690 | 360000 | 306310 |
| `rfcs/0034-hook-engineering-status.md` | 54336 | 360000 | 305664 |
| `rfcs/0035-hook-pr-preflight.md` | 55168 | 360000 | 304832 |
| `rfcs/0036-rfc-reader.md` | 49771 | 360000 | 310229 |
| `rfcs/0037-mcp-server.md` | 67363 | 360000 | 292637 |
| `rfcs/0038-tdd-and-verification.md` | 70621 | 360000 | 289379 |
