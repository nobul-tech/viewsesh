<!-- Generated from agents/profiles/ (REQ-HRN-253);
     edit the source and run npm run agents:sync. -->

# Context profiles

| Profile | Read-in-full total | Budget | Room | Placeholders |
| --- | ---: | ---: | ---: | --- |
| `session-commander` | 344080 | 405000 | 60920 | none |
| `mission-commander` | 299935 | 450000 | 150065 | {brief}, {named} |
| `rfc-writer` | 560998 (max RFC) | 600000 | 39002 | {rfc}, {brief} |
| `rfc-reviewer` | 358789 (max RFC) | 360000 | 1211 | {rfc} |
| `code-agent` | 354993 (max area) | 360000 | 5007 | {area}, {brief} |
| `code-reviewer` | 49006 | 180000 | 130994 | {diff} |
| `compliance-verifier` | 0 | 240000 | 240000 | {diff} |
| `doc-reviewer` | 0 | 300000 | 300000 | {file} |
| `researcher` | 6578 | 225000 | 218422 | {brief}, {named} |
| `hook-writer` | 55068 | 360000 | 304932 | {brief}, {named} |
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
| `docs/engineering/active-decisions.md` | 200814 |
| `docs/engineering/rfc-summary.md` | 11992 |
| `docs/engineering/agentic-development.md` | 44145 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19065 |

Read-in-full total: 344080 chars | Budget: 405000 chars | Room: 60920 chars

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
| `docs/engineering/active-decisions.md` | 200814 |
| `docs/engineering/rfc-summary.md` | 11992 |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/README.md` | 19065 |

Read-in-full total: 299935 chars | Budget: 450000 chars | Room: 150065 chars

## rfc-writer

Context profile for authors drafting or amending RFC specifications.

- Always loaded: root guides and design principles.
- Added by hook: `session-context` or `subagent-context`.
- Added by area rule: area rule and directory guide for touched files.
- Search on demand: `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/research-summary.md`, `docs/methodology.md`, `{named}`.

| Fixed read-in-full file | Chars |
| --- | ---: |
| `rfcs/0000-rfc-process.md` | 68064 |
| `rfcs/TEMPLATE.md` | 4393 |
| `rfcs/README.md` | 19065 |
| `docs/engineering/active-decisions.md` | 200814 |
| `docs/engineering/rfc-summary.md` | 11992 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 304328 | 600000 | 295672 |
| `rfcs/0001-architecture.md` | 380168 | 600000 | 219832 |
| `rfcs/0002-data-model-provenance-dedup.md` | 394888 | 600000 | 205112 |
| `rfcs/0003-ingest-adapters.md` | 338464 | 600000 | 261536 |
| `rfcs/0004-threat-model.md` | 383074 | 600000 | 216926 |
| `rfcs/0005-agent-harness.md` | 478973 | 600000 | 121027 |
| `rfcs/0006-exports-and-bates-numbering.md` | 320918 | 600000 | 279082 |
| `rfcs/0007-agent-attestation.md` | 395798 | 600000 | 204202 |
| `rfcs/0008-repository-build-release.md` | 560998 | 600000 | 39002 |
| `rfcs/0009-session-exports.md` | 354357 | 600000 | 245643 |
| `rfcs/0010-updates.md` | 356141 | 600000 | 243859 |
| `rfcs/0011-user-interface.md` | 361810 | 600000 | 238190 |
| `rfcs/0012-search.md` | 454456 | 600000 | 145544 |
| `rfcs/0013-application-files-and-logging.md` | 377691 | 600000 | 222309 |
| `rfcs/0014-harness-evaluation.md` | 434624 | 600000 | 165376 |
| `rfcs/0015-agentic-development.md` | 389786 | 600000 | 210214 |
| `rfcs/0016-change-delivery-lifecycle.md` | 399415 | 600000 | 200585 |
| `rfcs/0017-harness-engineering.md` | 343455 | 600000 | 256545 |
| `rfcs/0018-harness-claude-code.md` | 350562 | 600000 | 249438 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 353967 | 600000 | 246033 |
| `rfcs/0020-harness-antigravity.md` | 348872 | 600000 | 251128 |
| `rfcs/0021-developer-experience-and-releases.md` | 346476 | 600000 | 253524 |
| `rfcs/0022-api-policy-and-budgets.md` | 338760 | 600000 | 261240 |
| `rfcs/0023-harness-codex.md` | 344680 | 600000 | 255320 |
| `rfcs/0024-hook-required-context.md` | 327993 | 600000 | 272007 |
| `rfcs/0025-hook-area-context.md` | 325198 | 600000 | 274802 |
| `rfcs/0026-hook-dependency-check.md` | 322741 | 600000 | 277259 |
| `rfcs/0027-hook-credential-guard.md` | 323560 | 600000 | 276440 |
| `rfcs/0028-hook-corpus-guard.md` | 328173 | 600000 | 271827 |
| `rfcs/0029-hook-test-first.md` | 330145 | 600000 | 269855 |
| `rfcs/0030-hook-format-on-edit.md` | 319906 | 600000 | 280094 |
| `rfcs/0031-hook-lint-on-edit.md` | 320236 | 600000 | 279764 |
| `rfcs/0032-hook-decision-consistency.md` | 318641 | 600000 | 281359 |
| `rfcs/0033-hook-session-attestation.md` | 320519 | 600000 | 279481 |
| `rfcs/0034-hook-engineering-status.md` | 321416 | 600000 | 278584 |
| `rfcs/0035-hook-pr-preflight.md` | 321992 | 600000 | 278008 |
| `rfcs/0036-rfc-reader.md` | 332767 | 600000 | 267233 |
| `rfcs/0037-mcp-server.md` | 334205 | 600000 | 265795 |
| `rfcs/0038-tdd-and-verification.md` | 339608 | 600000 | 260392 |
| `rfcs/0040-governance-lifecycle.md` | 423157 | 600000 | 176843 |
| `rfcs/0041-github-issue-governance.md` | 371708 | 600000 | 228292 |
| `rfcs/0042-hook-issue-preflight.md` | 350681 | 600000 | 249319 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 471888 | 600000 | 128112 |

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
| `rfcs/0000-rfc-process.md` | 68064 |
| `agents/skills/rfc-reviewer/SKILL.md` | 18778 |
| `docs/engineering/reviews/RRR-TEMPLATE.md` | 15277 |

| RFC | Total | Budget | Room |
| --- | ---: | ---: | ---: |
| `rfcs/0000-rfc-process.md` | 102119 | 360000 | 257881 |
| `rfcs/0001-architecture.md` | 177959 | 360000 | 182041 |
| `rfcs/0002-data-model-provenance-dedup.md` | 192679 | 360000 | 167321 |
| `rfcs/0003-ingest-adapters.md` | 136255 | 360000 | 223745 |
| `rfcs/0004-threat-model.md` | 180865 | 360000 | 179135 |
| `rfcs/0005-agent-harness.md` | 276764 | 360000 | 83236 |
| `rfcs/0006-exports-and-bates-numbering.md` | 118709 | 360000 | 241291 |
| `rfcs/0007-agent-attestation.md` | 193589 | 360000 | 166411 |
| `rfcs/0008-repository-build-release.md` | 358789 | 360000 | 1211 |
| `rfcs/0009-session-exports.md` | 152148 | 360000 | 207852 |
| `rfcs/0010-updates.md` | 153932 | 360000 | 206068 |
| `rfcs/0011-user-interface.md` | 159601 | 360000 | 200399 |
| `rfcs/0012-search.md` | 252247 | 360000 | 107753 |
| `rfcs/0013-application-files-and-logging.md` | 175482 | 360000 | 184518 |
| `rfcs/0014-harness-evaluation.md` | 232415 | 360000 | 127585 |
| `rfcs/0015-agentic-development.md` | 187577 | 360000 | 172423 |
| `rfcs/0016-change-delivery-lifecycle.md` | 197206 | 360000 | 162794 |
| `rfcs/0017-harness-engineering.md` | 141246 | 360000 | 218754 |
| `rfcs/0018-harness-claude-code.md` | 148353 | 360000 | 211647 |
| `rfcs/0019-harness-cursor-agent-cli.md` | 151758 | 360000 | 208242 |
| `rfcs/0020-harness-antigravity.md` | 146663 | 360000 | 213337 |
| `rfcs/0021-developer-experience-and-releases.md` | 144267 | 360000 | 215733 |
| `rfcs/0022-api-policy-and-budgets.md` | 136551 | 360000 | 223449 |
| `rfcs/0023-harness-codex.md` | 142471 | 360000 | 217529 |
| `rfcs/0024-hook-required-context.md` | 125784 | 360000 | 234216 |
| `rfcs/0025-hook-area-context.md` | 122989 | 360000 | 237011 |
| `rfcs/0026-hook-dependency-check.md` | 120532 | 360000 | 239468 |
| `rfcs/0027-hook-credential-guard.md` | 121351 | 360000 | 238649 |
| `rfcs/0028-hook-corpus-guard.md` | 125964 | 360000 | 234036 |
| `rfcs/0029-hook-test-first.md` | 127936 | 360000 | 232064 |
| `rfcs/0030-hook-format-on-edit.md` | 117697 | 360000 | 242303 |
| `rfcs/0031-hook-lint-on-edit.md` | 118027 | 360000 | 241973 |
| `rfcs/0032-hook-decision-consistency.md` | 116432 | 360000 | 243568 |
| `rfcs/0033-hook-session-attestation.md` | 118310 | 360000 | 241690 |
| `rfcs/0034-hook-engineering-status.md` | 119207 | 360000 | 240793 |
| `rfcs/0035-hook-pr-preflight.md` | 119783 | 360000 | 240217 |
| `rfcs/0036-rfc-reader.md` | 130558 | 360000 | 229442 |
| `rfcs/0037-mcp-server.md` | 131996 | 360000 | 228004 |
| `rfcs/0038-tdd-and-verification.md` | 137399 | 360000 | 222601 |
| `rfcs/0040-governance-lifecycle.md` | 220948 | 360000 | 139052 |
| `rfcs/0041-github-issue-governance.md` | 169499 | 360000 | 190501 |
| `rfcs/0042-hook-issue-preflight.md` | 148472 | 360000 | 211528 |
| `rfcs/0043-ephemeral-macos-vm-runners.md` | 269679 | 360000 | 90321 |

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
| `app-security` | `rfcs/0004-threat-model.md` (78746) | 78746 | 360000 | 281254 |
| `build` | `rfcs/0021-developer-experience-and-releases.md#Requirements` (10781), `rfcs/0008-repository-build-release.md#Requirements` (105810), `rfcs/0008-repository-build-release.md#Design` (116826), `rfcs/0008-repository-build-release.md#Security and privacy` (9422), `rfcs/0040-governance-lifecycle.md#Requirements` (57710), `rfcs/0041-github-issue-governance.md#Requirements` (39806) | 340355 | 360000 | 19645 |
| `harness` | `rfcs/0005-agent-harness.md` (174645), `rfcs/0007-agent-attestation.md#Requirements` (15446), `rfcs/0014-harness-evaluation.md#Requirements` (37172), `rfcs/0015-agentic-development.md#Requirements` (35173), `rfcs/0016-change-delivery-lifecycle.md#Requirements` (24974), `rfcs/0017-harness-engineering.md` (39127), `rfcs/0023-harness-codex.md#Requirements` (7404), `rfcs/0042-hook-issue-preflight.md#Requirements` (21052) | 354993 | 360000 | 5007 |
| `tests` | `rfcs/0005-agent-harness.md#Corpus guard` (5697), `rfcs/0008-repository-build-release.md#Test-first gates` (9379), `rfcs/0008-repository-build-release.md#Test isolation` (4711), `rfcs/0015-agentic-development.md#Verification` (4503), `fixtures/AGENTS.md` (1758) | 26048 | 360000 | 333952 |
| `rfcs` | `rfcs/0021-developer-experience-and-releases.md#Sources standard` (4582), `rfcs/0000-rfc-process.md` (68064), `rfcs/0008-repository-build-release.md#Traceability` (1257), `rfcs/0040-governance-lifecycle.md#Summary` (162), `rfcs/TEMPLATE.md` (4393), `rfcs/README.md` (19065), `docs/engineering/rfc-summary.md` (11992), `docs/engineering/active-decisions.md` (200814) | 310329 | 360000 | 49671 |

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
| `agents/rules/harness.md` | 6188 |

Read-in-full total: 55068 chars | Budget: 360000 chars | Room: 304932 chars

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
