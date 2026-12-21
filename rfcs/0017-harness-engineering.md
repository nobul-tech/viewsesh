# RFC-0017: Harness and hook engineering standards

- Status: Proposed
- Created: 2026-12-13
- Authors: mission 65ce-13-1-rfc0017 for mission
  65ce-13-harness-engineering-rfcs (Claude Code), for the maintainer;
  expanded in v1.4 by mission Mae92-005-rfc0017 (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.6 (2026-12-21, mission Mae92-021-d8326-004-0017 for M8326-004-shared-harness)
  splits the supplemental document into typed files under
  `docs/engineering/rfcs/0017-harness-engineering-{diagrams,examples,reference,history}.md`
  with permanent H2 IDs (`FIG-0017-01` to `12`, `EX-0017-01` to `03`,
  `REF-0017-01` to `12`), archives `v1.0` to `v1.3` and removes the retired
  `-supplement.md` file (`D8326-004`).

- v1.5 (2026-12-21, mission Mae92-012-extract-0017 for M8326-004-shared-harness)
  moves ASCII diagrams (`fig-0017-01` to `12`), worked JSON examples and
  non-normative reference tables into
  `docs/engineering/rfcs/0017-harness-engineering-supplement.md`, replacing them
  with crisp normative summaries and direct anchor links (`D8326-003`).

- v1.4 (2026-12-21, mission Mae92-005-rfc0017 for M8326-004-shared-harness)
  expands RFC-0017 across the eighteen-section harness and hook engineering
  standard: adds hook lifecycle, hook RFC template, ten artifact categories
  with `data` and `tools` subtypes, individual artifact registration in
  `agents/harness-artifacts.json` joining to
  `docs/engineering/repo-inventory.json`, seven provisional lifecycle states,
  member-level qualification by surface/build/OS/architecture, consolidated
  `tools/agent-hooks/` workspace and `-cc`/`-ag`/`-cu`/`-cd` shims, per-hook
  native I/O contract, pre-emission validation and truncation failure,
  compliance logging and native-timeout handling, verified migration and
  retirement, and the twelve hook RFC allocations (`0024`–`0035`,
  `REQ-HOK-001`–`599`); settles the Phase 7 coverage proposal separating
  fallback `checks` from supplementary `obligations` in `REQ-HEN-008` to
  `010`; adds `REQ-HEN-013` to `022` and documents `b518` isolated test cases
  (D2432-004 to 009, Df9cf-017, Df9cf-033, Df9cf-038 to 045, Df9cf-055 to
  062).

- v1.0 to v1.3: archived in
  [0017-harness-engineering-history.md](../docs/engineering/rfcs/0017-harness-engineering-history.md).

## Summary

This RFC establishes the engineering standard for supported development
harnesses and repository hooks: boundaries across shared, per-harness and
per-hook specifications, lifecycles and RFC templates for both, ten artifact
categories, individual artifact registration joined to the repository
inventory, shared hook architecture and shims, pre-emission validation,
member-level qualification, evaluation launches, generated matrices and
requirement coverage checks.

## Motivation

`D65ce-007`, `D65ce-008`, `D65ce-028` and `D65ce-035` give each supported
harness one engineering RFC, a machine-checked `agents/harnesses/<harness>.json`
file with exact evaluation launch parameters, a generated
`docs/engineering/harness-matrix.md` and requirement-level coverage checks.
[D2882-001](../docs/decisions.md) adds Codex in v0.0 and separates development
support from evaluation enrollment; the
[recovery rehearsal](../docs/plans/216-codex-bootstrap.md) proved that
registration checks must verify selection, launch, reporting and per-surface
operational proof (`D2882-024`, `D2882-025`).

Sessions 2882 and 2432 extended this standard to repository hooks
(`D2432-004`–`009`, `Df9cf-038`–`045`, `Df9cf-055`–`062`), replacing mixed
universal-input hooks with single-purpose hook RFCs, thin generated shims,
pre-emission validation, compliance logging, ten artifact categories, an
individual artifact registry joined to `docs/engineering/repo-inventory.json`
and member-level qualification (`P16`, `P23`, `P24`). Finally, session `b518`'s
reproduction against `73f83565` exposed conflicts in `REQ-HEN-008`–`010`
resolved here by separating fallback `checks` from supplementary `obligations`
(S3).

## Requirements

This RFC declares area `HEN` (`REQ-HEN-001`–`022`;
[reserved ranges](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns and proof tags.

Target versions (`D2882-001`, `D2432-008`, `Df9cf-062`): v0.0 delivers Codex,
launch checks, harness/hook templates, shared hook architecture, artifact
registry, `required-context` (`RFC-0024`) and `area-context` (`RFC-0025`) on
all four harnesses; v0.1 migrates the remaining hooks, enrolls `claude-code`,
`cursor` and `antigravity` (`#201`) and expands coverage (`#273`); v0.2 sets
formal hook performance budgets.

P16 defines development support. Enrolled harnesses carry a key in
`tools/harness-eval/models.json` and a file at
`agents/harnesses/<harness>.json` whose `rfc` field names its engineering RFC.
Checks run in `npm run agents:sync -- --check` (`npm run check`); each failure
exits 1, prints the requirement ID first and ends with the recovery action
(`D40ff-008`).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HEN-001 | Each enrolled harness shall have one engineering RFC in `rfcs/`, built from `rfcs/TEMPLATE.md` and named in its harness file's `rfc`; if a harness file's `rfc` is missing or names a file that does not exist, then the check shall fail, naming the harness and directing the author to write the RFC from this template (D65ce-007, D65ce-035, D40ff-008). [example] |
| REQ-HEN-002 | Each requirement of a harness RFC shall concern that harness alone, each requirement of a hook RFC (`RFC-0024` to `0035`) shall concern that hook alone, and every requirement that holds across supported harnesses shall live in RFC-0005 (shared capabilities and artifacts), RFC-0014 (evaluation), RFC-0015 (process) or RFC-0017 (harness and hook engineering standards); when an Accepted per-harness or per-hook requirement changes, its fresh ID shall go in its owning RFC and the old row shall read `Superseded by REQ-<AREA>-<NNN> (RFC-<NNNN>)`; if a change places a requirement on the wrong side of this boundary, then the compliance verifier shall report a blocking finding naming the requirement and the owning RFC (D7141-041, D65ce-007, Df9cf-039, D40ff-008). [example] |
| REQ-HEN-003 | If a harness RFC lacks one of the headings of Design, "Fixed sections", holds them in another order, or holds an `### Evaluation launch` table that lacks one of the row labels of Design, "Evaluation launch", then the check shall fail, naming the RFC and the first missing or misplaced heading or row and directing the author to add or reorder it (D40ff-008). [example] |
| REQ-HEN-004 | Each enrolled harness shall have a harness file of schema version 1 (Design, "Harness file"), and every harness file shall belong to an enrolled harness; if one is missing, unparsable, of another schema version, or names a harness that `tools/harness-eval/models.json` lacks, then the check shall fail, naming the file and the cause and directing the author to repair or remove it (D65ce-008, D40ff-008). [example] |
| REQ-HEN-005 | If a harness file's `artifacts` lacks one of the ten active categories of Design, "Artifact categories" (with `area-rules` permitted only as a transitional key until verified migration completes under `REQ-HEN-021`), holds an unknown key, holds an empty cell, lacks a field Design, "Harness file", requires, holds an enforcement value other than `blocks`, `advises` or `absent`, or names an unknown probe, then the check shall fail, naming the harness, the artifact category and the field, and directing the author to complete the cell or declare its gap and compensating control (D65ce-008, Df9cf-043, D40ff-008). [example] |
| REQ-HEN-006 | If a harness file's `evaluationLaunch` lacks a field of Design, "Evaluation launch", other than the optional `isolationGap` and `allowListOnCommandLine`, holds an empty value where that section requires a non-empty one, has `args` without the `<prompt>` and `<model>` placeholders, or without `<allow-list>` where `allowListOnCommandLine` is `true`, or names a `model` other than the one `tools/harness-eval/models.json` names for that harness, then the check shall fail, naming the harness and the field and directing the author to correct the harness file and its harness RFC's "Evaluation launch" together (D65ce-028, D40ff-008). [example] |
| REQ-HEN-007 | `npm run agents:sync` shall generate `docs/engineering/harness-matrix.md` from the harness files and artifact registry (Design, "Harness matrix"), marking requirements that rely solely on harness artifacts as risks (Df9cf-017); if the committed file differs from what the sources generate, then the check shall fail, naming the file and directing the author to run `npm run agents:sync` (D65ce-008, D40ff-008). [example] |
| REQ-HEN-008 | If an active unsuperseded requirement of an RFC in scope (`REQ-HEN-010`) whose status is `Accepted` has no test named with its ID (as `npm run trace` finds tests), no valid fallback entry in `agents/requirement-checks.json` `checks` and no `failing` feature in `docs/features.json` that lists it, then the check shall fail, naming the requirement and its RFC and directing the author to add a test named with its ID, declare a fallback in `checks`, or list it in a `failing` feature; a supplementary entry in `obligations` alone shall leave coverage open, and an `Implemented` RFC or `passing` feature shall require passing tests of every tagged proof kind regardless of fallback or feature entries (D65ce-008, D2882-019, D40ff-008). [example] |
| REQ-HEN-009 | In `agents/requirement-checks.json`, each entry of `checks` (fallback for an active `Accepted` requirement in scope lacking a named test) and each entry of `obligations` (independently required review or release gate that remains active alongside named tests) shall hold a non-empty `id`, `kind` (`probe`, `ci`, `review` or `release-gate`), `ref` and `reason` (Design, "Coverage check"); if an entry lacks a field, holds another kind, repeats an ID within `checks` or repeats an `(id, kind, ref)` tuple within `obligations`, names a `Proposed` or superseded or out-of-scope requirement, remains in `checks` once a test named with its ID exists, has a `probe` ref that is an unknown probe, or has a `ci` ref whose workflow file or job does not exist, then the check shall fail, naming the entry as stale or invalid and directing the author to remove or correct it while retaining and rechecking every independent `obligations` entry (D65ce-008, D40ff-008). [example] |
| REQ-HEN-010 | The coverage check's scope shall be the RFC numbers in `agents/requirement-checks.json` `scope`, which starts at RFC-0005, 0007, 0014, 0015, 0017 to 0020 and 0023 (staging 0018 to 0020 as their files land under `#201`) and shall hold every `Accepted` RFC before the v0.1 release (`#273`; D65ce-008, D717a-005); an RFC joins or leaves `scope` only by editing that list, bringing the `checks`, `obligations` or `failing`-feature listings its untested `Accepted` requirements need in the same change; if `scope` repeats or omits an existing number in a breaking way or names an RFC that `rfcs/` lacks, then the check shall fail naming the number and recovery action, and if the v0.1 release's harness review (RFC-0014 `REQ-HRN-208`, registered in `obligations` as a `release-gate` once RFC-0017 is `Accepted`) finds an `Accepted` RFC missing from `scope`, then the release shall wait while the session commander adds that RFC with its coverage declarations and reruns validation (D40ff-008). [example] |
| REQ-HEN-011 | When a change adds a harness to `tools/harness-eval/models.json`, that change shall add its harness RFC, its harness file and its matrix column, and when a change removes a harness from `models.json`, that change shall remove its harness file and its matrix column and record the removal and its decision in the harness RFC's version list; if `models.json` and the harness files, harness RFCs or matrix columns disagree, then the check shall fail, naming the harness and each missing or leftover part and directing the author to restore parity (D40ff-008). [example] |
| REQ-HEN-012 | For each surface governed by Design, "Operational qualification", the matrix check shall reject missing artifact ownership, source, requirement, test, runtime record or recovery action and any `operational` claim with unresolved evidence or open gaps, naming the harness, surface and missing proof and directing the author to record the evidence or keep the surface `pending` (D2882-024, D40ff-008). [example] |
| REQ-HEN-013 | Every supported development harness shall follow Design, "Supported harness lifecycle" (separating development support from evaluation enrollment, progressing through RFC, registration, per-surface qualification and documented retirement); if an enrolled or supported harness claims `operational` status on a surface without its harness RFC, harness file, matrix column and independently reviewed surface evidence, then the check shall fail, naming the harness, surface and missing lifecycle step and directing the author to complete that step or demote the status (D2882-001, D2882-024, D40ff-008). [example] |
| REQ-HEN-014 | Every repository hook shall have one single purpose, one authoritative RFC at `rfcs/NNNN-hook-<name>.md` holding every required section of Design, "Hook RFC template" (including the eleven required elements, ASCII trigger and execution flows, native harness integrations and failure recovery) and test-first coverage across hook instructions, data and behavioral cases; if a hook RFC omits a required section or element, then the check or compliance verifier shall report a blocking failure naming the RFC and missing element and directing the author to add it before acceptance (D2432-006, Df9cf-055, Df9cf-058, D40ff-008). [example] |
| REQ-HEN-015 | Individual harness and hook artifacts shall be registered in `agents/harness-artifacts.json` using `camelCase` keys, `id` format `art:<category>:<slug>`, and `inventoryRefs` (`minItems: 1`, each entry carrying `path`, `role` in `canonical-source`, `config`, `instructions`, `data`, `shim`, `generated-target` or `registration`, and optional structured `member` selector) joining to `docs/engineering/repo-inventory.json` with `owner` inherited from the inventory (optional `artifactOwner` only when qualification ownership differs) and `artifactId` join keys in `agents/harnesses/<harness>.json`; if an entry violates the schema, names an unknown category or subtype, omits `inventoryRefs`, duplicates `canonicalSource` or `generatedTargets`, or fails to resolve in `docs/engineering/repo-inventory.json`, then the validator shall exit non-zero, naming the artifact ID and defect and directing the author to repair the registry or inventory (D2432-009, Df9cf-044, Df9cf-045, D40ff-008). [example] |
| REQ-HEN-016 | Shared hook commands, shared libraries, JSON schemas and thin generated per-harness shims (`-cc`, `-ag`, `-cu` and `-cd`, passing `--harness <id>` to the shared command) shall live in the consolidated `tools/agent-hooks/` workspace (`src/<hook>/`, `src/shared/`, `src/schemas/`, `src/shims/`) and be tested on macOS, Windows and Linux for concurrent hook execution and conflicting decisions without assuming relative execution order; if a shim drifts from its generated source, uses a retired suffix or fails a concurrent-decision or platform test, then the check shall fail, naming the shim, hook and platform and directing the author to regenerate shims or fix the hook logic (D7141-058, D2432-006, Df9cf-038, Df9cf-056, D40ff-008). [example] [environment] |
| REQ-HEN-017 | Each hook RFC shall define its per-hook native input and output contract (native event, required and optional fields, aliases, types, interpretation, missing-field and malformed-field behavior, normalization by schema, mapping or prose, native JSON output, exit status, empty-response semantics, warning and error handling, output completeness and harness-specific exceptions for Claude Code, Cursor, Antigravity, Codex CLI and Codex Desktop), preserving duplicate suppression (RFC-0005 `REQ-HRN-025`) and exit-0 JSON denials (`REQ-HRN-274`); if a hook fails to handle missing or malformed native fields, drops an original result or emits an invalid native exit or JSON shape, then its conformance test shall fail, naming the hook, harness and contract clause and directing the author to fix the handler (D2432-006, Df9cf-039, Df9cf-056, D40ff-008). [example] |
| REQ-HEN-018 | Before emitting stdout, every hook command shall run the pre-emission validation pipeline of Design, "Input and output conventions" (construct instructions, validate instructions and references, serialize native response, validate serialized response, emit complete stdout), tested across exact boundaries, overflow, partial JSON, missing middle or end, split Unicode sequences and exit-0 silent loss; if validation detects an invalid reference, malformed JSON or truncated output, then the hook shall withhold invalid emission and fail qualification, and the owner shall report the hook and surface, repair the delivery path and repeat the affected trial (D2432-007, Df9cf-057, D40ff-008). [property] [environment] |
| REQ-HEN-019 | Every hook execution shall emit structured compliance log records that omit raw hook payloads, email addresses and home directory paths (RFC-0005 `REQ-HRN-044`), and evaluation runs shall measure hook execution duration against each harness's native timeout; if a hook times out on any surface, then the runner shall report the hook and surface, apply the hook's documented failure action and retest after repair, while formal per-hook latency and context budgets are set from measured data in v0.2 (Df9cf-038, Df9cf-062, D40ff-008). [example] [environment] |
| REQ-HEN-020 | Member-level qualification shall record each artifact's status across the seven provisional lifecycle states (`pending`, `implemented`, `verified`, `operational`, `limited`, `failed`, `retired`) keyed by requirement, harness, execution surface, harness version/build, operating system and architecture, distinguishing shared probe references from qualifying native bindings and grading retrieval, integrity, delivery, receipt, self-report, comprehension and behavioral application separately; if evidence shows false receipt, silent absence or an unreviewed gap, then qualification shall fail, naming the artifact ID, surface, build and gap and directing the owner to repair or record a reviewed compensating control, residual risk, target and retest (D2432-007, Df9cf-035, Df9cf-043, D40ff-008). [example] [environment] |
| REQ-HEN-021 | Migration of instructional area rules (all fourteen areas plus Markdown) and existing hooks onto the shared hook architecture shall deliver the architecture, `required-context` (`RFC-0024`) and `area-context` (`RFC-0025`) on all four harnesses in v0.0, preserve credential protections and v0.0 commitments (`#177`, `#202`, `#314`), verify each replacement and its rollback path on every target surface, and migrate every consumer before retiring `area-rules` or any previous delivery path; if a regression appears during migration or an unmigrated consumer remains, then the owner shall restore the verified prior route, keep the legacy path active and retest before retrying retirement (D2432-008, Df9cf-059, Df9cf-062, D40ff-008). [example] [environment] |
| REQ-HEN-022 | Hook specifications shall use the twelve allocated RFC numbers and `REQ-HOK` ranges of Design, "Hook RFC template" (`RFC-0024` through `RFC-0035`, `REQ-HOK-001` through `599`), checking live reservations in `rfcs/README.md`, active branches and open pull requests before defining rows, while leaving the deferred post-delivery `Stop` validator unallocated; if a proposal collides with an existing reservation or allocates an unapproved hook range, then the check or compliance verifier shall stop the allocation, name the collision and direct the author to resolve it with the RFC owner before proceeding (Df9cf-040, D2432-007, D40ff-008). [example] |

## Design

This design covers all eighteen sections of the expanded harness and hook
engineering standard (outline in
[FIG-0017-01](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-01)).
Section order stays independent of runtime hook execution order.

### Boundary

(Section 1.) Four specification layers separate harness and hook concerns
([FIG-0017-02](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-02)):
shared RFCs ([RFC-0005](0005-agent-harness.md) capabilities,
[RFC-0014](0014-harness-evaluation.md) evaluation,
[RFC-0015](0015-agentic-development.md) process,
[RFC-0016](0016-change-delivery-lifecycle.md) delivery, and `RFC-0017`
standards), individual harness RFCs (`HCC` `RFC-0018` Claude Code, `HCU`
`RFC-0019` Cursor agent CLI 2.x, `HAG` `RFC-0020` Antigravity, `HCD`
[RFC-0023](0023-harness-codex.md) Codex) and individual hook RFCs
(`RFC-0024`–`0035`, `REQ-HOK-001`–`599`). Accepted IDs stay frozen
(`D7141-041`); revised requirements move to their owning RFC with
`Superseded by` on the old row. Harness RFCs link
`docs/engineering/harness-matrix.md` instead of repeating coverage tables
(`D65ce-008`).

### Supported harness lifecycle

(Section 2.) Supported harnesses follow five stages — decision/RFC,
registration/generation (`models.json`, `agents/harnesses/<harness>.json`,
`agents/harness-artifacts.json`, `agents:sync`), real-binary per-surface
qualification, operational status (distinct from RFC-0014 scheduled activation)
and documented retirement (`REQ-HEN-011`, `013`;
[REF-0017-01](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-01)).
In v0.0, Codex and new keys enroll immediately; `claude-code`, `cursor` and
`antigravity` enroll under
[#201](https://github.com/nobul-tech/viewsesh/issues/201) (pending keys shown
separately), keeping existing Accepted requirements binding until replaced
(`D2432-001`).

### Fixed sections

(Section 3.) Every harness RFC keeps `rfcs/TEMPLATE.md` sections and holds
these `## Design` headings in exact order (additional `###` headings may follow
`### Gaps and compensating controls`; field descriptions in
[REF-0017-02](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-02)):

- `### Harness and versions`, `### Loading order`, `### Sign-in`,
  `### Permission model`, `### Subagent channel`, `### Attestation adapter`
- `### Artifact delivery` with ten `####` subsections in order:
  `` `instructions` ``, `` `principles` ``, `` `hooks` ``, `` `subagents` ``,
  `` `skills` ``, `` `saved-prompts` ``, `` `context-profiles` ``,
  `` `permissions` ``, `` `data` ``, `` `tools` `` (`guides`/`area-rules`
  transition during `REQ-HEN-021` migration)
- `### Evaluation launch`, `### Gaps and compensating controls`

#### Harness file

`agents/harnesses/<harness>.json` (schema version 1;
[EX-0017-01](../docs/engineering/rfcs/0017-harness-engineering-examples.md#ex-0017-01),
[REF-0017-03](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-03))
holds `schemaVersion`, `harness`, `name`, `rfc`, `versionLine`,
`verifiedVersion`, `artifacts` (ten categories: delivered + live `probe`, or
gap + `compensatingControl`, `target`, `retest`), `qualification` (per-surface
`build`, `os`, `arch`, `status`, `owner`, `evidence`, per-`artifactId`
`results`) and `evaluationLaunch`. Set `allowListOnCommandLine: true` when CLI
args pass `<allow-list>`. Keep files public (`P11`) using placeholders only.

### Evaluation launch

Every harness RFC's `### Evaluation launch` table holds ten exact row labels
matching `evaluationLaunch` (`D65ce-028`, `REQ-HEN-003`, `006`; mapping in
[REF-0017-04](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-04)):
`When`, `Where`, `Command and flags`, `Environment`, `Sign-in`, `Model`,
`Allow list`, `Timeouts`, `Output format` and `Working directory`. Where the
runner lacks a required behavior, the harness RFC declares its own requirement.
Sync checks validate row labels and JSON fields; RFC-0014 `REQ-HRN-153` checks
`buildHarnessInvocation`; compliance review checks table-to-JSON parity.

### Hook lifecycle

(Section 4.) Each hook follows six stages — allocation and RFC, test-first
specification covering instructions/data/behavior (`Df9cf-058`), shared command
and thin generated shims (`-cc`/`-ag`/`-cu`/`-cd`), isolated native
qualification across surfaces/OS/arch, `observe`-first rollout and verified
migration/retirement (`REQ-HEN-014`, `016`, `021`; walkthrough in
[REF-0017-05](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-05)).
`Df9cf-038` adds a dedicated hook-writer role coordinated across skill,
profile, prompt and native agent definitions
([FIG-0017-03](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-03)).

### Hook RFC template

(Section 5.) Hook RFCs (`rfcs/NNNN-hook-<name>.md`) follow `RFC-0000`, carry
the eleven `Df9cf-055` elements and use
[FIG-0017-04](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-04).
Normalization uses schemas, mappings or prose (`Df9cf-039`); latency/context
budgets target v0.2 (`Df9cf-062`). Twelve allocations (`Df9cf-040`,
`REQ-HEN-022`;
[REF-0017-06](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-06)):
`0024` `required-context` (`001`–`049`), `0025` `area-context` (`050`–`099`),
`0026` `dependency-check` (`100`–`149`), `0027` `credential-guard`
(`150`–`199`), `0028` `corpus-guard` (`200`–`249`), `0029` `test-first`
(`250`–`299`), `0030` `format-on-edit` (`300`–`349`), `0031` `lint-on-edit`
(`350`–`399`), `0032` `decision-consistency` (`400`–`449`), `0033`
`session-attestation` (`450`–`499`), `0034` `engineering-status` (`500`–`549`),
`0035` `pr-preflight` (`550`–`599`). Check `rfcs/README.md`, branches and PRs
first; the deferred `Stop` validator stays unallocated (`D2432-007`) and
`RFC-0036` belongs to the local RFC reader.

### Artifact categories

(Section 6.) Ten active categories classify harness and hook artifacts
(`Df9cf-043`, `REQ-HEN-005`; descriptions in
[REF-0017-07](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-07)):
`instructions` (replacing `guides`), `principles`, `hooks` (including shims),
`subagents`, `skills`, `saved-prompts`, `context-profiles`, `permissions`,
`data` (subtypes: `reading-list`, `hook-instructions`, `area-guidance`,
`hook-configuration`, `schema`, `registry`) and `tools` (subtypes: `command`,
`shared-library`, `transcript-reader`, `validator`, `generator`;
[FIG-0017-05](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-05)).
`area-rules` retires only after `REQ-HEN-021` migration completes.

#### Individual artifact registry (`agents/harness-artifacts.json`)

Repository path facts live in `docs/engineering/repo-inventory.json`
(`tools/repo-check/naming.json`; `D2432-009`, `Df9cf-044`). Individual
artifacts register in `agents/harness-artifacts.json` (`Df9cf-045`,
`REQ-HEN-015`; worked example in
[EX-0017-02](../docs/engineering/rfcs/0017-harness-engineering-examples.md#ex-0017-02))
using `camelCase` keys, `id: art:<category>:<slug>`, `inventoryRefs`
(`minItems: 1`, `role` in `canonical-source`, `config`, `instructions`, `data`,
`shim`, `generated-target` or `registration`, optional structured `member`
selector), inherited `owner` (optional `artifactOwner` on divergence) and
`artifactId` join keys in `agents/harnesses/<harness>.json`. Top-level
`canonicalSource` and `generatedTargets` stay omitted.

### Canonical sources and generation

(Section 7.) Canonical rules, profiles, skills, prompts, harness files, checks
and the artifact registry live under `agents/`; hook commands, instructions,
data, schemas and shared libraries live under `tools/agent-hooks/src/`;
naming rules live in `tools/repo-check/naming.json`. `npm run agents:sync`
regenerates native harness directories, shims and
`docs/engineering/harness-matrix.md`; `--check` verifies parity without
leaving partial output (`P17`, `Df9cf-044`, `045`).

### Hook commands and shims

(Section 8.) All hook commands, shared helpers, schemas and shims live in
`tools/agent-hooks/` (`D2432-006`, `Df9cf-041`; workspace layout in
[FIG-0017-06](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-06)).
Each hook exposes one shared command and four thin generated shims (`-cc`,
`-ag`, `-cu`, `-cd`, including `dependency-check`;
[FIG-0017-07](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-07),
[FIG-0017-08](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-08))
passing `--harness <id>` and raw stdin JSON at runtime
([FIG-0017-09](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-09)).
Suites test concurrent dispatch and conflicting decisions without assuming
execution order (`REQ-HEN-016`).

### Input and output conventions

(Section 9.) Each hook RFC owns its per-hook native input and output contract
(`D2432-006`, `Df9cf-039`, `056`, `REQ-HEN-017`; clauses in
[FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10)),
replacing the universal input shape (`REQ-HRN-026`, `287`) while preserving
duplicate suppression (`REQ-HRN-025`) and Antigravity exit-0 JSON denials
(`REQ-HRN-274`). Before writing stdout, every hook runs the five-step
pre-emission validation pipeline
([FIG-0017-11](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-11)):
validate references and serialized JSON, emit complete byte streams without
splitting Unicode, and fail qualification on any truncation even on exit 0
(`D2432-007`, `Df9cf-057`, `REQ-HEN-018`).

### Matching and registration

(Section 10.) One hook may bind multiple native events and matchers; native
registrations stay separate from shared commands (`D2432-006`). For
`area-context` (`RFC-0025`, `Df9cf-041`), matching inspects paths, patches,
moves, copies, searches and shell operands without executing shell commands,
reports opaque targets and suppresses repeats while revision stays valid. Late
area guidance lets existing protections continue without denying the action,
reporting and retesting the gap (`D2432-005`).

#### Reading recovery

For [#334](https://github.com/nobul-tech/viewsesh/issues/334),
`required-context` (`RFC-0024`) unifies repository, session and subagent
reading ([event comparison](../docs/research/2882-100-reading-recovery.md),
S1; `D2432-004`, `Df9cf-053`, `054`) via **Specify**, **Preserve**, **Restore**
and **Verify**
([REF-0017-08](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-08)):
build an inherited manifest (omitting checksums/byte counts), keep a private
data-only checkpoint, emit fresh retrieval directions at session start,
post-compaction and actual child start (pausing on context overflow,
`D2432-003`), and verify against compaction and negative controls across all
seven stages (`Df9cf-035`). Uncovered surfaces require manual restoration,
residual-risk reporting and active approval/credential controls.

### Shared libraries

(Section 11.) Hook helpers live under `tools/agent-hooks/src/shared/`;
standalone repository tools stay in their own workspaces (`tools/trace/`,
`tools/repo-check/`, `tools/agent-sync/`, `tools/harness-eval/`). Assess
`@viewsesh/core` and `@viewsesh/cli` parsers before adding any transcript
reader (`Df9cf-040`).

### Logging and compliance

(Section 12.) Hooks emit structured compliance records (hook ID, harness,
surface, event, status, validation outcome, duration ms) stripping raw
payloads, emails and home paths (`REQ-HEN-019`, `REQ-HRN-044`). Evaluations
measure latency against each harness's native timeout, applying the hook's
failure action on expiry; formal budgets target v0.2 (`Df9cf-062`), and the
post-delivery `Stop` validator remains deferred (`D2432-007`).

### Operational qualification

(Section 13.) Artifacts qualify per member and surface (`D2882-024`,
`Df9cf-033`, `043`, `REQ-HEN-012`, `020`) across seven states — `pending`,
`implemented`, `verified`, `operational`, `limited`, `failed`, `retired`
([REF-0017-09](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-09))
— and the OS/arch hierarchy
([FIG-0017-12](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-12)).
`operational` requires passing all seven real-binary stages (`generation`,
`discovery`, `loading`, `receipt`, `behaviour`, `transitions`, `negative`),
native binding proof beyond shared probes, and separate grading of retrieval,
integrity, delivery, receipt, self-report, comprehension and action
(`Df9cf-035`; e.g., acknowledging 93 pages when 3 were visible fails delivery).
Separate Codex `cli` and `desktop`, re-qualify on changes, and pair gaps with
owner, control, residual risk, target and retest.

### Harness matrix

(Section 14, part 1.) `npm run agents:sync` generates
`docs/engineering/harness-matrix.md` (`linguist-generated=true`, `REQ-HEN-007`)
from `agents/harnesses/*.json`, `agents/harness-artifacts.json` and
`docs/engineering/repo-inventory.json` with three parts: (1) a ten-category
summary table in `models.json` order flagging harness-only requirements as
risks (`Df9cf-017`), (2) a member-level qualification summary by `artifactId`,
surface, state, build, OS, arch and evidence, and (3) one evaluation-launch
table per harness.

### Coverage check

(Section 14, part 2.) `npm run agents:sync -- --check` reads named tests from
`tools/trace/src/trace.ts` (`write: false`, excluding superseded rows) and
validates `agents/requirement-checks.json` (`REQ-HEN-008`–`010`; worked example
in
[EX-0017-03](../docs/engineering/rfcs/0017-harness-engineering-examples.md#ex-0017-03),
kind resolution and transitions in
[REF-0017-10](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-10)).
To resolve session `b518`'s conflicts (S3), `checks` holds fallback entries
only (rejected as stale once a named test lands), while `obligations` holds
supplementary reviews and release gates that remain active alongside named
tests without satisfying `REQ-HEN-008` alone. `Proposed` requirements stay in
RFC Test plans until acceptance. Initial `scope` holds `0005`, `0007`, `0014`,
`0015`, `0017`–`0020` and `0023` (staging `0018`–`0020` under `#201`), then
expands to every `Accepted` RFC before v0.1 (`#273`).

### Installation, maintenance and migration

(Sections 15–17.) `npm run agents:sync` installs registrations and shims;
enforcement hooks start in `observe` until a recorded decision graduates them
(`D7141-139`, `Df9cf-026`). Startup checks move to `dependency-check`
(`RFC-0026`, `Df9cf-042`); user-scope changes need separate approval
(`Df9cf-060`). Hooks are TypeScript tested on macOS, Windows 11 and Ubuntu LTS
(`D7141-058`, `P4`) and re-qualified on changes. Rollout spans v0.0
(`required-context`, `area-context`, shared architecture, v0.0 commitments),
v0.1 (remaining ten hooks, `#201`, `#273`) and v0.2 (budgets), requiring
verified migration, credential preservation, rollback proof and zero remaining
consumers before retiring `area-rules` (`REQ-HEN-021`;
[REF-0017-11](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-11)).

### Failure actions

(Section 18.) Every failure condition pairs with an explicit action, owner and
target or deadline (`D40ff-008`, `D65ce-048`, `D65ce-055`), as stated in
`REQ-HEN-001`–`022` and summarized in
[REF-0017-12](../docs/engineering/rfcs/0017-harness-engineering-reference.md#ref-0017-12).

### Changes other documents need

Update `rfcs/README.md` (title on acceptance, `0024`–`0035`, `#201`),
`rfcs/0023-harness-codex.md` and `agents/harnesses/codex.json` (`artifactId`
keys and ten categories), `#201` (Phase 9 `RFC-0018`–`0020`, launch tests
`#267`), Phase 8 (`#354`, `RFC-0024`–`0035`, shims, compliance logging) and
`#273` (`scope` expansion before v0.1).

## Alternatives

- Keep per-harness and per-hook detail in RFC-0005/0014: rejected (`D65ce-007`,
  `Df9cf-039`); couples unrelated reviews.
- Keep one universal stdin/stdout schema: rejected (`D2432-006`, `Df9cf-039`);
  native events and exit codes belong in each hook RFC.
- Store `canonicalSource`/`generatedTargets` in `agents/harness-artifacts.json`:
  rejected (`Df9cf-044`, `045`); `inventoryRefs` keeps one owner for paths.
- Keep supplementary release gates inside `checks`: rejected (S3, `b518`);
  `obligations` preserves stale-fallback pruning without colliding with tests.
- Assume relative hook execution order: withdrawn (`D2432-006`); concurrent
  conflict tests avoid ordering assumptions.

## Security and privacy

This RFC governs harness and hook engineering only; product code and offline
bounds (`D7141-024`) stay unchanged. Public repository files (`P11`) exclude
credentials, tokens, account IDs, home paths and personal addresses beyond
`info@nobul.tech` and `jose@nobul.tech` (`D40ff-004`). Compliance logs strip
raw payloads, emails and home paths (`REQ-HEN-019`, `REQ-HRN-044`),
`area-context` inspects shell operands without execution (`Df9cf-041`), and
migration preserves all credential-read denies (`REQ-HEN-021`).

## Test plan

Unit, integration, conformance, property and environment tests in
`tools/agent-sync`, `tools/repo-check` and `tools/agent-hooks` run over
isolated fixture trees; every failure asserts the requirement ID, offending
entity and recovery action.

| Requirement | Layer and cases |
| ------------- | ----------------- |
| REQ-HEN-001 | Unit: missing or broken `rfc` fails naming harness; valid RFC passes |
| REQ-HEN-002 | Review: compliance verifier on harness/hook/shared RFC PRs; Test plan while `Proposed`, `obligations` (`review`) on acceptance |
| REQ-HEN-003 | Unit: missing/swapped heading, missing artifact subsection or launch row fails; complete RFC passes |
| REQ-HEN-004 | Unit: missing/orphan harness file, invalid JSON or `schemaVersion: 2` fails naming file and cause |
| REQ-HEN-005 | Unit: missing/extra category, empty cell, invalid enforcement or unknown/superseded probe fails; ten categories, gap cells and transitional `area-rules` pass |
| REQ-HEN-006 | Unit: missing/empty launch field, missing `<model>` or `<allow-list>` (`allowListOnCommandLine: true`), non-boolean flag or mismatched `model` fails |
| REQ-HEN-007 | Golden (`REQ-HRN-200`): matrix matches snapshot, flags harness-only risks (`Df9cf-017`), and committed drift fails `--check` |
| REQ-HEN-008 | Unit: uncovered `Accepted` requirement in scope fails; named test, `checks` fallback or `failing` feature passes; `obligations` alone leaves coverage open; `Implemented`/`passing` lacking proof fails |
| REQ-HEN-009 | Unit (`b518` cases): missing field, unknown kind, duplicate `checks` ID or `obligations` tuple, `Proposed` ID in either list (`b518` `REQ-HEN-002` while `RFC-0017` is `Proposed`), out-of-scope ID, stale `checks` once named test lands (`b518` `REQ-HEN-010` collision), unknown `probe` and missing `ci` job fail; `REQ-HEN-010` `release-gate` in `obligations` passes alongside unit tests and survives `checks` pruning |
| REQ-HEN-010 | Unit: missing/duplicate `scope` RFC fails; initial `scope` includes `"0023"` with `0005`, `0007`, `0014`, `0015`, `0017`–`0020`; v0.1 release gate (`REQ-HRN-208`) stays in Test plan while `Proposed` and registers in `obligations` on acceptance (operationally unproved until v0.1) |
| REQ-HEN-011 | Unit: adding/removing harness in `models.json` without matching RFC, file and column parity fails |
| REQ-HEN-012 | Unit (`b518` matrix cases): empty proof, removed source, incomplete surface, gap-only replacement, stale build, unknown test, Desktop-only/CLI-only/shared gaps and deeper-check failures (`b518` Draft 0014 audit: 9 unknown names, 3 missing qualifications, 21/27 failing deeper checks) fail; complete synthetic qualification passes |
| REQ-HEN-013 | Unit: `operational` claim without RFC, file, column or reviewed evidence fails; retirement lacking version-list decision fails |
| REQ-HEN-014 | Unit/review: hook RFC omitting required template section or `Df9cf-055` element fails; complete RFC passes |
| REQ-HEN-015 | Unit: invalid casing, malformed `art:<category>:<slug>`, empty `inventoryRefs`, invalid `role`, redundant `canonicalSource`/`generatedTargets`, unresolved inventory path or unmatched `artifactId` fails; valid joined registry passes |
| REQ-HEN-016 | Unit/integration/env: generated shims (`-cc`/`-ag`/`-cu`/`-cd`) match goldens; retired suffix fails; concurrent conflicting decisions (deny + advise, both orders) pass across macOS/Windows/Linux; native binary shim invocation |
| REQ-HEN-017 | Conformance: per-hook fixtures cover required/optional fields, aliases, malformed fields, empty responses, exit codes, duplicate suppression and exit-0 JSON deny across all five surfaces |
| REQ-HEN-018 | Property/env: generated boundary, overflow, partial JSON, missing middle/end, split Unicode and exit-0 silent-loss mutants rejected before stdout; live trial verifies complete receipt and fails on truncation |
| REQ-HEN-019 | Integration/env: compliance logs record required fields while stripping payloads, emails and home paths; simulated and real timeout expiry triggers failure action and passes retest |
| REQ-HEN-020 | Integration/env: validates seven states across requirement/harness/surface/build/OS/arch, rejects shared-probe substitution and fails 93-acknowledged-vs-3-visible false receipt; real-binary surface runs |
| REQ-HEN-021 | Integration/env: fourteen areas plus Markdown preserve selectors, invariants and credential denies; rollback restores prior route on regression; `area-rules` retirement fails with unmigrated consumers; v0.0 delivery on all four harnesses |
| REQ-HEN-022 | Unit: twelve hook RFCs (`0024`–`0035`) and `REQ-HOK-001`–`599` match `rfcs/README.md`, collisions fail, and deferred `Stop` validator stays unallocated |

## Unresolved questions

- **Compliance log retention and storage:** Finalize with Phase 8 before
  implementation (`REQ-HEN-019`, S2). Suggest: align with `RFC-0013` 30-day
  local rotation and pseudonymous tracked summaries (`HRN-2`).
- **Automated launch table value comparison:** Suggest: keep row-label
  (`REQ-HEN-003`), field (`REQ-HEN-006`) and compliance-verifier checks in
  v0.1; automate table-value parsing if `REQ-HRN-249` finds drift.
- **Stable IDs for `review`/`release-gate` refs:** Suggest: enforce ID
  resolution in v0.1 once `RFC-0016` checklist items have stable IDs.
- **Status for a removed harness RFC:** Suggest: keep existing status and log
  removal in the version list (`REQ-HEN-011`).

## Sources

- S1. `docs/research/2882-100-reading-recovery.md` at `05281501`, event
  comparison and reading recovery limits.
- S2. `docs/engineering/357-baseline.md` at `29400c66`, hook allocations
  (`Df9cf-040`), hook transitions and ten artifact categories (`Df9cf-043`).
- S3. `docs/plans/357-rfc-consolidation.md` at `29400c66`, Phase 7 coverage
  proposal (`REQ-HEN-008` to `010`) and session `b518` isolated cases.
