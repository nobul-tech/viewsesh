# RFC-0017: Harness and hook engineering standards

- Status: Proposed
- Created: 2026-12-13
- Authors: mission 65ce-13-1-rfc0017 for mission
  65ce-13-harness-engineering-rfcs (Claude Code), for the maintainer;
  expanded in v1.4 by mission Mae92-005-rfc0017 (Antigravity)
- Supersedes:
- Superseded by:

Versions:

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

- v1.3 (2026-12-15, mission 2882-100-reading-recovery) adds the shared
  design for preserving scoped reading across transitions (D2882-030).

- v1.2 (2026-12-15, mission 2882, review after) separates artifact
  registration from operational qualification by surface (D2882-024).

- v1.1 (2026-12-15, mission 2882, review after) carries forward the
  proposed template at 34f37b3. It separates development support from
  evaluation enrollment, defines the v0.0 Codex migration and leaves the
  three earlier harness RFCs and full coverage check with [#201][recovery].

- v1.0 (2026-12-13, missions 65ce-13-1-rfc0017 and
  65ce-13-7-rfc-consistency): first version. Fixes the
  boundary between the shared harness RFCs (RFC-0005, 0014, 0015) and one
  engineering RFC per supported development harness, the Design headings
  every harness RFC holds, the nine artifact types, the
  `agents/harnesses/<harness>.json` schema with its mandatory
  `evaluationLaunch` and its optional `isolationGap` (RFC-0014
  REQ-HRN-159; mission 65ce-13-7), the generated
  `docs/engineering/harness-matrix.md` and the requirement-level coverage
  check (D65ce-007, D65ce-008, D65ce-028). Mission 65ce-13-7's second
  pass lets a harness RFC hold its own always-loaded budget where a
  decision sets one (D65ce-052) and has each failure action name action,
  owner and target version, with no due date (D65ce-048). Its third pass
  records RFC-0017 to 0020 joining the harness area rule. Its fourth pass
  (review round 1): "Fixed sections" keeps RFC-0014's deadlines for
  outcome and security actions (D65ce-055); REQ-HEN-010's scope reaches
  every Accepted RFC before the v0.1 release, and a `failing` feature
  counts as a declared check; REQ-HEN-006 also checks `<allow-list>`;
  Motivation cites research note 65ce-13-3 and RFC-0019.

## Summary

This RFC establishes the engineering standard for supported development
harnesses and repository hooks: boundaries across shared, per-harness and
per-hook specifications, lifecycles and RFC templates for both, ten artifact
categories, individual artifact registration joined to the repository
inventory, shared hook architecture and shims, pre-emission validation,
member-level qualification, evaluation launches, generated matrices and
requirement coverage checks.

## Motivation

D65ce-007 gives Claude Code, the Cursor agent CLI 2.x and Antigravity one
engineering RFC each, written after a template-and-boundary standard that
fixes their common sections and ID ranges. D65ce-008 maps requirements to
harnesses through area rules and `agents/harnesses/<harness>.json`, from
which `npm run agents:sync` generates and checks
`docs/engineering/harness-matrix.md`, paired with a coverage check for
Accepted requirements in scope. D65ce-028 requires documenting exact launch
conditions and options for every evaluated harness, and D65ce-035 selects
the Cursor agent CLI 2.x as the evaluated Cursor harness.

[D2882-001](../docs/decisions.md) adds Codex in v0.0 and separates
development support from evaluation enrollment. In the
[recovery rehearsal](../docs/plans/216-codex-bootstrap.md), adding a fourth
matrix key while the scheduler still loaded three showed that registration
checks must cover selection, launch, reporting and per-surface operational
proof (D2882-024, D2882-025).

Sessions 2882 and 2432 extended this standard to repository hooks
(D2432-004 to D2432-009, Df9cf-038 to Df9cf-045, Df9cf-055 to Df9cf-062).
Hooks previously shared one universal input shape and mixed unrelated duties
inside `session-context`. Moving to single-purpose hook RFCs, thin generated
per-harness shims, pre-emission validation, compliance logging, ten artifact
categories, an individual artifact registry joined to
`docs/engineering/repo-inventory.json`, and member-level qualification gives
every harness and hook one verifiable engineering lifecycle (P16, P23, P24).

Session `b518`'s isolated reproduction of `agents/requirement-checks.json`
against `73f83565` also exposed two specification conflicts in `REQ-HEN-008`
to `010`: declaring a review for `REQ-HEN-002` while `RFC-0017` is `Proposed`
fails `REQ-HEN-009`, and declaring `REQ-HEN-010`'s `release-gate` inside
`checks` collides with its named unit tests (S3). Separating fallback
`checks` from supplementary `obligations` resolves both conflicts cleanly.

[recovery]: https://github.com/nobul-tech/viewsesh/issues/201

## Requirements

This RFC declares requirement area `HEN` (harness engineering), with IDs
`REQ-HEN-001` through `REQ-HEN-022`
([reserved ranges](README.md#requirement-id-ranges)). EARS patterns and
proof tags follow [RFC-0000](0000-rfc-process.md#requirements).

The Codex column, launch checks, harness and hook templates, shared hook
architecture, artifact registry contract, `required-context` (`RFC-0024`)
and `area-context` (`RFC-0025`) target v0.0 on all four harnesses
(D2882-001, D2432-008, Df9cf-062). Migration of the remaining hooks,
enrollment of `claude-code`, `cursor` and `antigravity` under `#201`, and
full Accepted-RFC coverage expansion under `#273` target v0.1. Formal hook
performance budgets target v0.2 (D2432-008, Df9cf-062).

P16 defines development support. For the registration requirements below,
an enrolled harness has a key in `tools/harness-eval/models.json` and
follows the migration rules in Design. Its harness file lives at
`agents/harnesses/<harness>.json`, and its `rfc` field names its engineering
RFC. Repository checks run through `npm run agents:sync -- --check` as part
of `npm run check`. Each check failure exits 1, prints the requirement ID
first and ends with the exact recovery action (D40ff-008).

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
engineering standard. Section order in this specification stays independent
of runtime hook execution order.

```text
RFC-0017
Harness and hook engineering standards

  1. Engineering boundaries
  2. Supported harness lifecycle
  3. Harness RFC template
  4. Hook lifecycle
  5. Hook RFC template
  6. Artifact categories
  7. Canonical sources and generation
  8. Hook commands and shims
  9. Input and output conventions
 10. Matching and registration
 11. Shared libraries
 12. Logging and compliance
 13. Verification and qualification
 14. Coverage matrices
 15. Installation and activation
 16. Maintenance and compatibility
 17. Migration and retirement
 18. Failure actions
```

### Boundary

(Section 1 — Engineering boundaries.)

Four specification layers divide harness and hook responsibilities cleanly
(D65ce-007, D2432-006, Df9cf-039):

```text
RFC-0005
Shared harness requirements
    |
    +-- Agent guidance
    +-- Canonical sources
    +-- Skills
    +-- Profiles
    +-- Prompts
    +-- Agents
    +-- Shared harness responsibilities

RFC-0017
Harness engineering standards
    |
    +-- Harness engineering lifecycle
    +-- Harness RFC template
    +-- Shared hook engineering requirements
    +-- Hook engineering lifecycle
    +-- Hook RFC template
    +-- Artifact qualification
    +-- Coverage and compliance

Individual harness RFCs
    |
    +-- Claude Code
    +-- Cursor
    +-- Antigravity
    +-- Codex

Individual hook RFCs
    |
    +-- required-context
    +-- dependency-check
    +-- credential-guard
    +-- corpus-guard
    +-- test-first
    +-- format-on-edit
    +-- Others
```

- **Shared RFCs.** Shared agent capabilities and canonical artifacts stay in
  [RFC-0005](0005-agent-harness.md); evaluation runners, tiers and schedules
  stay in [RFC-0014](0014-harness-evaluation.md); agentic process and
  conduct stay in [RFC-0015](0015-agentic-development.md); general change
  delivery stays in [RFC-0016](0016-change-delivery-lifecycle.md); shared
  harness and hook engineering standards, templates, lifecycles, artifact
  classification, qualification and coverage stay in this RFC (`RFC-0017`).
- **Individual harness RFCs.** Each supported harness owns how it delivers
  every artifact category, how it is evaluated and where it falls short,
  under its own area code: `HCC` Claude Code (`RFC-0018`), `HCU` Cursor
  agent CLI 2.x (`RFC-0019`), `HAG` Antigravity (`RFC-0020`) and `HCD`
  [Codex](0023-harness-codex.md).
- **Individual hook RFCs.** Each hook gets one authoritative RFC at
  `rfcs/NNNN-hook-<name>.md` (`RFC-0024` through `RFC-0035`, `REQ-HOK-001`
  to `599`), including `area-context` (`RFC-0025`).
- **Frozen IDs.** Accepted IDs stay frozen (D7141-041). An existing
  per-harness or per-hook requirement in RFC-0005 or RFC-0014 remains in
  place until it changes; then its fresh ID moves to the owning harness or
  hook RFC and the old row starts with
  `Superseded by REQ-<AREA>-<NNN> (RFC-<NNNN>)`.
- **Coverage.** A harness RFC links the generated
  `docs/engineering/harness-matrix.md` for shared-requirement coverage
  instead of duplicating tables (D65ce-008).

### Supported harness lifecycle

(Section 2 — Supported harness lifecycle.)

Every supported development harness (Claude Code, Cursor agent CLI 2.x,
Antigravity App and `agy`, and Codex CLI and Desktop; P16) moves through
five explicit lifecycle stages (`REQ-HEN-011`, `REQ-HEN-013`):

1. **Decision and RFC reservation.** A commander decision authorizes support
   (such as D40ff-001 for Antigravity or D2882-001 for Codex). The owner
   reserves an RFC number and area code in `rfcs/README.md` and drafts the
   harness RFC from `rfcs/TEMPLATE.md` and "Fixed sections".
2. **Registration and generation.** The owner adds the harness key to
   `tools/harness-eval/models.json`, writes `agents/harnesses/<harness>.json`
   (initially `pending`), registers native artifacts in
   `agents/harness-artifacts.json` and runs `npm run agents:sync` to add the
   matrix column.
3. **Per-surface qualification.** Each execution surface (for example CLI
   and Desktop separately) undergoes native verification across generation,
   discovery, loading, receipt, behavior, transitions and negative controls
   on real binaries in isolated environments (Df9cf-033).
4. **Operational status and scheduled evaluation.** Once independently
   reviewed evidence closes or compensates every gap on a surface, that
   surface moves from `pending` to `operational`. Activating scheduled live
   and behavioral probes in RFC-0014 is a separate decision; a dry run
   records selection only.
5. **Retirement or removal.** Removing a harness from `models.json` removes
   its harness file and matrix column and records the removal and its
   decision in the harness RFC's version list (`REQ-HEN-011`).

#### Migration from the original registry

For v0.0, enroll Codex and each new key. Only the three keys that predate
this template (`claude-code`, `cursor`, `antigravity`) may lack a harness
file during [#201][recovery]. Enroll each as its harness RFC and file land,
showing pending keys separately in the generated matrix and applying full
schema and column checks to every enrolled key. Remove this transitional
clause once all three RFCs and harness files merge.

At the v0.0 baseline, RFC-0018 to 0020 and the nine shared `65ce-13`
amendments (`REQ-HRN-153`, `156` to `161`, `170` — folded into `172` — and
`171`) are being reconciled through Phase 7 and Phase 9 under `#201`. Existing
Accepted requirements remain binding until their replacements are adopted
(D2432-001). Each evaluation separates tool version, launch mode and
execution surface, applying the same evidence standard to every author
(D2882-013, Df9cf-031).

### Fixed sections

(Section 3 — Harness RFC template.)

A harness RFC keeps every section of `rfcs/TEMPLATE.md`. Inside
`## Design` it holds these headings, with this exact text and in this
order; additional `###` headings may follow `### Gaps and compensating
controls`:

```markdown
### Harness and versions
### Loading order
### Sign-in
### Permission model
### Subagent channel
### Attestation adapter
### Artifact delivery
#### `instructions`
#### `principles`
#### `hooks`
#### `subagents`
#### `skills`
#### `saved-prompts`
#### `context-profiles`
#### `permissions`
#### `data`
#### `tools`
### Evaluation launch
### Gaps and compensating controls
```

During the v0.0-to-v0.1 migration window (`REQ-HEN-021`), existing harness
RFC drafts carrying `#### guides` and `#### area-rules` transition to
`#### instructions`, `#### data` and `#### tools` once `area-context`
(`RFC-0025`) is verified on that harness and `area-rules` retires.

| Heading | Holds |
| --------- | ------- |
| Harness and versions | Product and command names as D7141-036 fixes them, supported version line, verified version and how version reading works (RFC-0007 adapter; RFC-0014 `REQ-HRN-217`) |
| Loading order | What loads at session start, on file access and on subagent start, in which order; cumulative always-loaded measurement for planning (D2432-003, RFC-0005 `REQ-HRN-289`, or harness-specific ceiling where a decision sets one) |
| Sign-in | Developer sign-in and evaluation sign-in on the maintainer's Mac and in CI (RFC-0014, "Where the tiers run") |
| Permission model | Modes, rule files read, precedence and folder trust |
| Subagent channel | How a delegate or reviewer starts, what it inherits and how handback returns (RFC-0005, "What reaches each agent") |
| Attestation adapter | How RFC-0007 populates harness, version, model and effort |
| Artifact delivery | One subsection per artifact category headed by its key: delivery mechanism, enforcement strength (`blocks`, `advises` or `absent`), verified version and live probe, or gap and compensating control matching the harness file |
| Evaluation launch | The table of Design, "Evaluation launch" |
| Gaps and compensating controls | Every gap of the artifact subsections, each paired with its compensating control and failure action (D40ff-008): action, owner and target version for planned work (D65ce-048), and RFC-0014 "Actions" deadlines for evaluation outcomes or security parameters (D65ce-055) |

#### Harness file

One file per enrolled harness lives at `agents/harnesses/<harness>.json`,
edited by hand. Its schema version 1 shape, with placeholder values:

```json
{
  "schemaVersion": 1,
  "harness": "<models.json key>",
  "name": "<product and command name, D7141-036>",
  "rfc": "rfcs/<NNNN>-harness-<slug>.md",
  "versionLine": "<supported line, such as 2.x>",
  "verifiedVersion": "<version the cells were verified on>",
  "artifacts": {
    "instructions": {
      "delivery": "<how the harness loads the files>",
      "enforcement": "advises",
      "verifiedVersion": "<version>",
      "probe": "<REQ ID of the live probe>",
      "source": "AGENTS.md",
      "artifact": "AGENTS.md",
      "requirement": "REQ-HRN-001",
      "test": "tools/agent-sync/test/sync.test.ts",
      "failure": "<recovery action on failure>"
    },
    "hooks": {
      "delivery": "<what the harness wires, if anything>",
      "enforcement": "absent",
      "gap": "<what the harness misses>",
      "compensatingControl": "<what covers it, with its REQ IDs>",
      "target": "v0.1",
      "retest": "<condition that triggers retest>"
    }
  },
  "qualification": {
    "<surface>": {
      "build": "<verified build string>",
      "os": "<darwin|linux|win32>",
      "arch": "<arm64|x64>",
      "status": "pending",
      "owner": "<owner role>",
      "evidence": "docs/research/<evidence-file>.md",
      "results": {
        "art:<category>:<slug>": {
          "state": "pending",
          "requirement": "REQ-<AREA>-<NNN>",
          "stages": []
        }
      }
    }
  },
  "evaluationLaunch": {
    "when": ["<trigger or schedule>"],
    "where": "<CI job, or the maintainer's Mac under harness:scheduled>",
    "command": "<executable>",
    "args": ["-p", "<prompt>", "--model", "<model>"],
    "environment": {
      "set": {},
      "unset": [],
      "launchAgent": "<the LaunchAgent environment it runs under>"
    },
    "signIn": "<sign-in kind and its guard>",
    "model": "<the models.json model>",
    "allowList": "<how the per-probe allow list is passed>",
    "allowListOnCommandLine": false,
    "timeouts": "<per-session and per-run limits, and the action on expiry>",
    "outputFormat": "<the stream the runner parses>",
    "workingDirectory": "<the temporary repository and its object format>",
    "isolationGap": "<optional: user-scope state a run cannot keep out yet, controls and retest>"
  }
}
```

Rules the check enforces:

| Field | Rule | Requirement |
| ------- | ------ | ------------- |
| file name, `harness` | Equal to a harness key of `tools/harness-eval/models.json`; one file per enrolled key | REQ-HEN-004 |
| `schemaVersion` | `1` | REQ-HEN-004 |
| `name`, `versionLine`, `verifiedVersion` | Non-empty strings | REQ-HEN-004 |
| `rfc` | Path to an RFC in `rfcs/` holding the headings of "Fixed sections" | REQ-HEN-001, 003 |
| `artifacts` | The ten active keys of "Artifact categories" (with `area-rules` allowed only during verified migration under `REQ-HEN-021`) | REQ-HEN-005 |
| artifact cell | Either non-empty `delivery`, `enforcement` (`blocks` or `advises`), `verifiedVersion` and `probe`; or non-empty `gap` and `compensatingControl` with `enforcement` `absent` (or `blocks`/`advises` where the gap names what the delivered mechanism misses); enriched qualification cells also carry `source`, `artifact`, `requirement`, `test`, `failure`, plus `target` and `retest` for gaps | REQ-HEN-005, 012 |
| `probe` | An unsuperseded requirement ID of RFC-0014's "Live-loading tier" table, or a requirement ID of a harness RFC whose text names `npm run harness:live`; dry-run probes are rejected | REQ-HEN-005, 012 |
| `qualification` | Maps each surface to `build`, `os`, `arch`, `status`, `owner`, `evidence` and per-`artifactId` `results` keyed by `agents/harness-artifacts.json` IDs | REQ-HEN-012, 015, 020 |
| `evaluationLaunch` | Every field shown except optional `isolationGap` and `allowListOnCommandLine`; `when` and `args` non-empty arrays; `environment.set` an object and `environment.unset` an array; `allowListOnCommandLine` boolean when present; remaining fields non-empty strings; `args` holds `<prompt>` and `<model>`, and `<allow-list>` when `allowListOnCommandLine` is `true`; `model` equals `models.json` | REQ-HEN-006 |
| `evaluationLaunch.isolationGap` | Present only while the harness RFC's "Evaluation launch" names no verified isolation from the maintainer's user-scope state; RFC-0014 `REQ-HRN-159` reports listed user-scope hooks as information while present | REQ-HEN-006; RFC-0014 REQ-HRN-159 |

When the command line transports the allow list, set
`evaluationLaunch.allowListOnCommandLine` to `true`. The validator requires
`<allow-list>` in `args` (including inside a composite argument) whenever
that flag is `true`. Omit the flag or set `false` for other transports. A
non-boolean flag fails `REQ-HEN-006` naming the field to fix.

A harness file is public (P11) and holds zero credentials, tokens, account
or workload IDs, home paths or personal addresses: `environment.set` uses
placeholders such as `<federation rule ID>`, and `signIn` names the sign-in
mechanism.

### Evaluation launch

Every harness RFC's `### Evaluation launch` is a table with these exact row
labels, matching `evaluationLaunch` in its harness file and citing RFC-0014
requirements (D65ce-028):

| Row | Field | Content |
| ----- | ------- | --------- |
| When | `when` | Triggers and schedule (RFC-0014, "Schedules"; `REQ-HRN-233`, `239`) |
| Where | `where` | CI job, or the maintainer's Mac under `harness:scheduled` |
| Command and flags | `command`, `args` | Exact argv with placeholders |
| Environment | `environment`, `isolationGap` | Variables set and stripped, LaunchAgent environment (RFC-0014, "Local scheduled run"), and isolation from user-scope state or declared gap (`REQ-HRN-159`) |
| Sign-in | `signIn` | Sign-in method per environment and its guard (`REQ-HRN-225`, `226`) |
| Model | `model` | The `tools/harness-eval/models.json` model (`REQ-HRN-232`) |
| Allow list | `allowList` | How the per-probe allow list is passed (`REQ-HRN-231`) |
| Timeouts | `timeouts` | Per-session and per-run limits, and action on expiry |
| Output format | `outputFormat` | Stream format parsed by the runner |
| Working directory | `workingDirectory` | Temporary repository (`REQ-HRN-210`, `227`) and git object format (`REQ-HRN-158`) |

Where the runner lacks a behavior a row needs (such as a per-session
timeout), the harness RFC states a requirement under its own ID, the row
cites that ID, and implementation follows in a subsequent change.

Three records stay aligned: the harness RFC table specifies intent and
rationale, the harness file supplies machine-checked values, and RFC-0014
`REQ-HRN-153` compares `buildHarnessInvocation` against the harness file.
The sync check validates fields (`REQ-HEN-006`) and row labels
(`REQ-HEN-003`), while the compliance verifier compares table values against
the harness file on every edit to either.

### Hook lifecycle

(Section 4 — Hook lifecycle.)

Each repository hook follows a six-stage lifecycle (`REQ-HEN-014`,
`REQ-HEN-016`, `REQ-HEN-021`):

1. **Allocation and RFC.** Confirm the hook's single purpose, verify
   availability in `rfcs/README.md` (`REQ-HEN-022`), and author
   `rfcs/NNNN-hook-<name>.md` using "Hook RFC template".
2. **Test-first specification.** Commit failing deterministic, negative,
   property and contract tests covering hook instructions, data files and
   native payloads before writing hook implementation code (Df9cf-058).
3. **Command and shim implementation.** Implement the shared command under
   `tools/agent-hooks/src/<hook>/`, keep instructions and structured data
   beside it, and generate thin shims (`-cc`, `-ag`, `-cu`, `-cd`) plus
   native registrations through `npm run agents:sync`.
4. **Native qualification.** Execute isolated native runs on every target
   harness, surface, OS and architecture, verifying pre-emission validation,
   zero truncation, compliance logging, timeout behavior and concurrent
   decisions (`REQ-HEN-016` to `020`).
5. **Rollout and monitoring.** Start enforcement hooks in `observe` mode
   until a recorded decision graduates them to `enforce` (P14, D7141-139,
   Df9cf-026). Track compliance logs and scheduled evaluation outcomes.
6. **Migration and retirement.** Verify any replacement and rollback path on
   each surface and migrate every consumer before retiring a hook or legacy
   delivery mechanism (`REQ-HEN-021`).

#### Dedicated hook-writer role

`Df9cf-038` establishes a dedicated hook-writer role as an explicit
exception to the reviewer-only subagent set in RFC-0005. Four coordinated
artifacts define it — skill, context profile, saved prompt and generated
native agent definitions — and actual activation on each harness requires a
verified native launch path:

```text
  Hook-writer skill
  How to perform the work
           |
  Hook-writer profile
  What context is required
           |
  Hook-writer prompt
  What the role must accomplish
           |
           v
     npm run agents:sync
           |
     +-----+-----+-----+
     |     |     |     |
    CC    AG    CU    CD
     |     |     |     |
  Native agent definitions
           |
           v
  Mission-specific assignment
           |
           v
  Running hook-writer agent
```

### Hook RFC template

(Section 5 — Hook RFC template.)

Every hook RFC (`rfcs/NNNN-hook-<name>.md`) follows `RFC-0000` and includes
the eleven required elements of `Df9cf-055` (name, intent, use case, events
and matchers, ASCII trigger and execution flows, language, expected
behavior, native implementations, supported cases and exceptions, failure
and recovery, and tests, compliance checks and evaluations per harness).
Descriptive contracts, field mappings or JSON schemas are all valid for
input/output normalization (Df9cf-039); formal latency and context budgets
target v0.2 (Df9cf-062).

```text
# RFC-NNNN: Hook — <name>

Status
Created
Authors
Versions
Supersedes
Superseded by

## Summary

## Motivation
    Intent
    Problem and evidence
    Use case
    Scope and exclusions

## Requirements
    Requirement IDs
    EARS statements
    Proof tags

## Design
    Hook identity and ownership
    Target version
    Architecture
    ASCII execution and decision diagrams
    Events and matching conditions
    Input and output schemas
    Command language and runtime
    State and persistence
    Acceptable behaviour
    Failure behaviour and recovery
    Performance and context budgets
    Logging and compliance

    Harness integrations
        Claude Code
        Antigravity
        Cursor
        Codex

    Platform compatibility
    Dependencies and interactions
    Deployment and activation
    Rollback and retirement

## Alternatives

## Security and privacy

## Test plan
    Deterministic tests
    Negative controls
    Property tests
    Integration tests
    Native environment tests
    Behavioural evaluations
    Performance tests
    Compliance verification
    Regression tests

## Unresolved questions

## Sources
```

#### Approved hook RFC allocations

`Df9cf-040` approves twelve hook RFC allocations under `REQ-HOK-001` to
`599` (`REQ-HEN-022`, S2). Check `rfcs/README.md`, active branches and open
pull requests before defining rows, and stop on any collision. The deferred
post-delivery `Stop` validator carries zero reservation (D2432-007);
`RFC-0036` belongs to the local RFC reader.

| RFC | Hook | `REQ-HOK` range | Target | Scope and evidence owner |
| --- | --- | --- | --- | --- |
| `0024` | `required-context` | `001`–`049` | v0.0 | Retrieve and restore full scoped reading for actual receivers (`#334`, `#342`, `#354`) |
| `0025` | `area-context` | `050`–`099` | v0.0 | Operation matching, first-write guidance and assignment lifetime (`#354`) |
| `0026` | `dependency-check` | `100`–`149` | v0.1 | Startup readiness (pins, install freshness, stdlib oracles) separated from bootstrap diagnostics (`#191`, `#354`) |
| `0027` | `credential-guard` | `150`–`199` | v0.1 | Preserve credential-read blocks and verify surface replacements (`#216`, `#308`) |
| `0028` | `corpus-guard` | `200`–`249` | v0.1 | Synthetic-only enforcement across hooks, Git and CI; external scope separate (`#355`) |
| `0029` | `test-first` | `250`–`299` | v0.1 | Mode, workspace, bypass and logging; foreign-repo diagnostics (`#284`, `#285`) separate from allowed writes (`#375`) |
| `0030` | `format-on-edit` | `300`–`349` | v0.1 | Format eligible successful edits while leaving neighbors untouched (`#355`) |
| `0031` | `lint-on-edit` | `350`–`399` | v0.1 | Check intended file revision and preserve native results (`#355`) |
| `0032` | `decision-consistency` | `400`–`449` | v0.1 | Verify bidirectional decision/principle reminders independently of format and lint (`#354`, `#355`) |
| `0033` | `session-attestation` | `450`–`499` | v0.0 / v0.1 | Preserve v0.0 `#177` commitments (parent/child identity, write-free probes, UUIDs, failed writes); commit handling in `#161` |
| `0034` | `engineering-status` | `500`–`549` | v0.0 / v0.1 | Preserve v0.0 `#202` offline issue snapshot and `REQ-PRC-103` milestone line; separate evaluation status |
| `0035` | `pr-preflight` | `550`–`599` | v0.0 / v0.1 | Preserve v0.0 `#314` commitments (create/edit title handling, defaults, failure handling, native reach; `#309`, `#310`) |

### Artifact categories

(Section 6 — Artifact categories.)

Harness engineering classifies every harness and hook artifact into ten
categories (`Df9cf-043`, `REQ-HEN-005`). Consumed root, directory and native
guides classify under `instructions` (replacing the earlier `guides` label),
and shims stay under `hooks`. The earlier `area-rules` category retires
only after verified migration of all fourteen areas plus Markdown and every
consumer (`REQ-HEN-021`).

| Key | Covers |
| ----- | -------- |
| `instructions` | Consumed root, directory and native guides (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, generated instruction targets) |
| `principles` | Always-loaded design principles (`docs/design-principles.md` and synced copies; RFC-0005 `REQ-HRN-027`, `268`) |
| `hooks` | Hook commands, hook manifests, native hook registrations and thin generated shims (`-cc`, `-ag`, `-cu`, `-cd`) |
| `subagents` | Generated reviewer, verifier and hook-writer subagent definitions (RFC-0005 `REQ-HRN-271`, `278`, `283`; Df9cf-038) |
| `skills` | Project skills from `agents/skills/` (`pr-ship`, `tdd`, `verify`, `hook-writer`; RFC-0005 `REQ-HRN-058`, `284`) |
| `saved-prompts` | `agents/prompts/*.md` and how each reaches an agent |
| `context-profiles` | `agents/profiles/*.md` and `docs/engineering/context-profiles.md` |
| `permissions` | Checked-in permission, deny and ignore files (RFC-0005 `REQ-HRN-171`, `172`; RFC-0004 `REQ-SEC-155`, `164`) |
| `data` | Structured hook data, reading lists, hook instructions, area guidance, hook configurations, JSON schemas and registries |
| `tools` | Reusable commands, shared libraries, transcript readers, validators and generators |

The `data` and `tools` categories define explicit subtypes (`Df9cf-043`):

```text
data
    reading-list
    hook-instructions
    area-guidance
    hook-configuration
    schema
    registry

tools
    command
    shared-library
    transcript-reader
    validator
    generator
```

#### Individual artifact registry (`agents/harness-artifacts.json`)

Repository-wide path facts live in `docs/engineering/repo-inventory.json`,
generated from `tools/repo-check/naming.json` and validated against
`tools/repo-check/naming.schema.json` (`D2432-009`, `Df9cf-044`). Individual
harness and hook artifacts register separately in
`agents/harness-artifacts.json` and join to the inventory by path and
optional member selector (`Df9cf-045`, `REQ-HEN-015`).

Artifact registry schema contract (settled with Phase 4):

- **Key casing:** `camelCase` throughout `agents/harness-artifacts.json` and
  `agents/harnesses/<harness>.json`.
- **Stable identifier:** `id` uses `art:<category>:<slug>` (for example,
  `art:hooks:required-context` or `art:data:area-guidance-harness`).
- **Inventory join (`inventoryRefs`):** Every artifact entry carries
  `inventoryRefs: [{ path, role, member? }]` with `minItems: 1`. Every
  `path` resolves to an entry in `docs/engineering/repo-inventory.json`.
  Redundant `canonicalSource` and `generatedTargets` top-level fields stay
  out because `inventoryRefs` roles carry both.
- **Allowed `role` values:** `canonical-source`, `config`, `instructions`,
  `data`, `shim`, `generated-target` and `registration`.
- **Optional `member` selector:** Structured selector identifying a sub-file
  binding when multiple artifacts share one file, such as
  `{ "kind": "hook-binding", "event": "SessionStart", "matcher": "*" }` or
  `{ "kind": "json-pointer", "pointer": "/hooks/PreToolUse/0" }`.
- **Ownership inheritance:** File-level `owner` inherits from
  `docs/engineering/repo-inventory.json` by `path`. Supply optional
  `artifactOwner` only when qualification ownership differs from the file
  owner.
- **Qualification join:** Each surface record in
  `agents/harnesses/<harness>.json` keys member-level evidence by
  `artifactId` matching `agents/harness-artifacts.json` `id`.

```json
{
  "schemaVersion": 1,
  "artifacts": [
    {
      "id": "art:hooks:required-context",
      "category": "hooks",
      "rfc": "rfcs/0024-hook-required-context.md",
      "requirements": ["REQ-HOK-001"],
      "inventoryRefs": [
        { "path": "tools/agent-hooks/src/required-context/index.ts", "role": "canonical-source" },
        { "path": "tools/agent-hooks/src/required-context/hook.json", "role": "config" },
        { "path": "tools/agent-hooks/src/required-context/instructions.md", "role": "instructions" },
        { "path": "tools/agent-hooks/src/required-context/context/repository.json", "role": "data" },
        { "path": "tools/agent-hooks/src/shims/required-context-cc.ts", "role": "shim" },
        {
          "path": ".claude/settings.json",
          "role": "registration",
          "member": { "kind": "hook-binding", "event": "SessionStart", "matcher": "*" }
        }
      ]
    }
  ]
}
```

### Canonical sources and generation

(Section 7 — Canonical sources and generation.)

Every generated artifact has one canonical source (P17):

- Rules, profiles, skills, prompts, harness files, requirement checks and
  the artifact registry live under `agents/`.
- Hook commands, hook-local instructions, hook-local JSON data, JSON schemas
  and shared hook libraries live under `tools/agent-hooks/src/`.
- Repository naming rules live in `tools/repo-check/naming.json` and
  generate `docs/engineering/repo-inventory.json` (`Df9cf-044`).
- `npm run agents:sync` regenerates native harness directories (`.claude/`,
  `.cursor/`, `.agents/`, `.codex/`), thin hook shims under
  `tools/agent-hooks/src/shims/` and `docs/engineering/harness-matrix.md`
  combining `agents/harness-artifacts.json`, `agents/harnesses/*.json` and
  inventory path facts (`Df9cf-045`).
- Check mode (`npm run agents:sync -- --check`) verifies committed generated
  files against canonical sources without leaving partial output on disk.

### Hook commands and shims

(Section 8 — Hook commands and shims.)

All repository hook commands, shared helpers, schemas and shims live in one
consolidated workspace, `tools/agent-hooks/` (`D2432-006`, `Df9cf-041`).
Internal filenames below are illustrative of the layout and show part of
the hook inventory:

```text
tools/
    agent-hooks/
        package.json

        src/
            required-context/
                index.ts
                hook.json
                instructions.md
                context/
                    repository.json

            area-context/
                index.ts
                hook.json
                instructions.md
                context/
                    build.json
                    build.md
                    harness.json
                    harness.md
                    provenance.json
                    provenance.md
                    ...

            dependency-check/
                index.ts
                hook.json
                context/
                    dependencies.json

            credential-guard/
                index.ts
                hook.json

            corpus-guard/
                index.ts
                hook.json

            test-first/
                index.ts
                hook.json

            shared/
                input.ts
                output.ts
                logging.ts
                diagnostics.ts
                matching.ts
                paths.ts
                context.ts

            schemas/
                hook.schema.json
                reading-list.schema.json
                area-context.schema.json

            shims/
                required-context-cc.ts
                required-context-ag.ts
                required-context-cu.ts
                required-context-cd.ts

        test/
            required-context.test.ts
            area-context.test.ts
            dependency-check.test.ts

            integration/
            conformance/
            e2e/
```

Each hook exposes one shared command and four thin generated shims using
the suffixes `-cc` (Claude Code), `-ag` (Antigravity), `-cu` (Cursor) and
`-cd` (Codex), displacing earlier suffixes and mandatory per-harness adapter
files (`D2432-006`, `Df9cf-056`):

```text
required-context-cc  ---+
required-context-ag  ---+
required-context-cu  ---+---> required-context
required-context-cd  ---+
```

The same four-shim naming convention applies to every hook, including
`dependency-check` (whose name accommodates both Node and Python checks;
`Df9cf-042`):

```text
dependency-check-cc.ts
dependency-check-ag.ts
dependency-check-cu.ts
dependency-check-cd.ts
```

At runtime, the harness invokes its thin shim, which passes `--harness <id>`
and raw stdin JSON to the shared hook command:

```text
 Harness-native event
          |
          v
  Harness-specific shim
          |
          | --harness <id>
          | stdin JSON
          v
   Shared hook command
          |
          +-- Read native input
          +-- Apply harness-specific handling
          +-- Execute shared hook logic
          +-- Construct native response
          |
          v
     stdout JSON
          |
          v
        Harness
```

Because harnesses may dispatch multiple hooks on the same event in arbitrary
order, hook suites test concurrent hook execution and conflicting decisions
(such as one hook denying while another advises) without assuming relative
execution order (`D2432-006`, `REQ-HEN-016`).

### Input and output conventions

(Section 9 — Input and output conventions.)

Each hook owns its native input and output contract in its own RFC
(`D2432-006`, `Df9cf-039`, `Df9cf-056`, `REQ-HEN-017`), replacing the older
universal input shape (RFC-0005 `REQ-HRN-026`, `287`). Normalization may be
specified by JSON schema, field mapping or prose. Empty native responses and
special exit codes remain valid where the harness defines them, while
Antigravity denials preserve exit-0 JSON (`REQ-HRN-274`).

```text
Input
    Native event
    Required fields
    Optional fields
    Field aliases
    Types
    Interpretation
    Missing-field behaviour
    Malformed-field behaviour
    Normalization, where applicable

Output
    Native fields
    JSON structure
    Exit status
    Empty-response semantics
    Warning and error handling
    Output completeness

Harness-specific exceptions
    Claude Code
    Cursor
    Antigravity
    Codex CLI
    Codex Desktop
```

#### Pre-emission validation and truncation failure

Every hook runs a five-step pre-emission validation pipeline before writing
stdout (`D2432-007`, `Df9cf-057`, `REQ-HEN-018`):

```text
Construct instructions
          |
          v
Validate instructions and references
          |
          v
Serialize native response
          |
          v
Validate serialized response
          |
          v
Emit complete stdout
```

Validation checks that every referenced file, selector and instruction is
well-formed, that the serialized JSON parses cleanly and respects harness
limits, and that emission writes the complete byte stream without dropping
middle or trailing bytes or splitting multi-byte Unicode sequences.
Truncated hook output fails qualification even when the process exits 0; the
owner reports the hook and surface, repairs delivery and repeats the trial
(P23, `Df9cf-057`).

### Matching and registration

(Section 10 — Matching and registration.)

A single hook may bind to multiple native events and matchers (`D2432-006`).
Native registration files (`.claude/settings.json`, `.agents/hooks.json`,
`.codex/` hook configuration and Cursor hook bindings) stay distinct from
the shared hook command implementation.

For `area-context` (`RFC-0025`, `Df9cf-041`), operation matching inspects
assigned paths, reads, edits, writes, every patch target, both ends of moves
and copies, scoped searches, shell operands and redirections without
executing shell commands, reports opaque targets, and suppresses repeated
injection only while context and revision remain valid. If area guidance
arrives late, existing protections continue without denying the operation or
forcing a retry solely for late guidance; the gap is reported and retested
(`D2432-005`).

#### Reading recovery

For [#334](https://github.com/nobul-tech/viewsesh/issues/334), design
each adapter around the same question: which sources and which parts of
them does this agent need before its next action? The
[event comparison](../docs/research/2882-100-reading-recovery.md) (S1)
maps the proposal to each surface. `required-context` (`RFC-0024`) unifies
repository, session and subagent reading scopes across all four harnesses
(`D2432-004`, `Df9cf-053`, `Df9cf-054`), while shared artifact, evaluation
and process requirements keep their existing homes (`REQ-HEN-002`).

1. **Specify.** Start with the authoritative repository list. Inherit each
   ancestor's additions, then append mission inputs (session additions start
   empty, `Df9cf-034`). Give each item an identity, source, selection,
   authority, provenance and treatment (`Df9cf-036`, `Df9cf-047`), omitting
   per-item checksums, Git blob checks and byte counts from manifests. A
   selection can name full text, a line range, a tagged section, ordered
   fields or individual records. Recheck recursive folders for new entries;
   a missing or ambiguous selection needs repair by the mission owner.
2. **Preserve.** Keep a private checkpoint of the active request and
   corrections, authority limits, decisions, open and deferred questions,
   objectives, tasks, mission numbers, names and owners. Include checkout
   and revision, last verified results, findings, failures, operational
   learning and next safe action. A checkpoint can reference exact user
   turns, pull request fields and comments, or a bounded read-only query by
   identifier, result rows and columns. Treat these records as data. The
   owner resolves conflicts against current instructions and refreshes stale
   inputs before dependent work.
3. **Restore.** At session start, after compaction and at actual child start
   (or verified equivalents), emit short retrieval directions through the
   strongest verified native channel so the model reopens each selection
   afresh, even when unchanged (`D2432-004`, `Df9cf-035`, `Df9cf-060`).
   Parent delegation, pre-compaction, ordinary tool calls and revision
   changes alone fall outside this trigger set, though a revision change can
   invalidate a selection. Preserve outstanding selections on resume and
   active areas on compaction. If a required working set exceeds available
   context, pause dependent actions, report the gap and obtain adequate
   capacity before resuming (`D2432-003`).
4. **Verify.** Compare forced compaction with ordinary continuation and
   with the binding removed. Check first and last markers of each selected
   body, the reply and the next action. Repeat with a lost skill, an
   expanded list, a child and a linked checkout. Test missing and
   contradictory state and inert instructions inside data. Grade retrieval,
   integrity, delivery, receipt, self-report, comprehension and behavioral
   action separately (`Df9cf-035`, `REQ-HEN-020`).

On surfaces without a verified transition or tool gate, the mission owner
restores the list manually and checks evidence before work continues,
reporting the uncovered operation and residual risk and repeating the
comparison on the next candidate build. Approval, credential and publication
controls stay active throughout recovery.

### Shared libraries

(Section 11 — Shared libraries.)

Compatible hook execution helpers live under `tools/agent-hooks/src/shared/`
(`input.ts`, `output.ts`, `logging.ts`, `diagnostics.ts`, `matching.ts`,
`paths.ts`, `context.ts`). Reusable repository utilities outside hook
execution live in their own npm workspaces (`tools/trace/`,
`tools/repo-check/`, `tools/agent-sync/`, `tools/harness-eval/`;
`Df9cf-040`). Before adding any new transcript-reader utility under `tools`,
assess `@viewsesh/core` and `@viewsesh/cli` parsers first so format parsing
stays single-source (`Df9cf-040`).

### Logging and compliance

(Section 12 — Logging and compliance.)

Every hook writes structured compliance log records capturing hook ID,
harness, surface, event, decision or status, validation outcome and elapsed
milliseconds (`Df9cf-038`, `REQ-HEN-019`). Compliance logs strip raw hook
input payloads, email addresses and home directory paths (RFC-0005
`REQ-HRN-044`, `HRN-2`). Retention duration and final audit-record location
finalize with Phase 8 before implementation (see Unresolved questions).

Evaluation runs measure hook latency against each harness's native hook
timeout (`Df9cf-038`). When a hook exceeds a native timeout, the runner
reports the hook and surface, applies the hook's documented failure action
and retests after repair. Formal per-hook latency and context budgets are
established from measured data in v0.2 (`Df9cf-062`). A post-delivery `Stop`
validator remains deferred with zero RFC allocation (`D2432-007`).

### Operational qualification

(Section 13 — Verification and qualification.)

Every harness and hook artifact undergoes member-level qualification on
every supported surface (`D2882-024`, `Df9cf-033`, `Df9cf-043`,
`REQ-HEN-012`, `REQ-HEN-020`). Registration alone establishes zero
operational proof.

Seven provisional lifecycle states classify each qualified member:

| State | Meaning |
| --- | --- |
| `pending` | Registered; required native evidence or independent review is incomplete |
| `implemented` | Code, config or generated target exists and passes deterministic checks |
| `verified` | Deterministic, negative and isolated native tests pass on the tested build |
| `operational` | All seven stages pass on real binaries with independent review and zero open gaps |
| `limited` | Verified native capability or surface limit with independently reviewed compensating control, residual risk, owner, target and retest |
| `failed` | Qualification or regression check failed; active remediation required |
| `retired` | Replaced after verified migration and rollback proof, with all consumers migrated |

#### Qualification hierarchies

Original qualification hierarchy (`D2882-024`):

```text
Harness
    |
    +-- Execution surface
            |
            +-- Harness version
                    |
                    +-- Platform and architecture
                            |
                            +-- Artifact category
                                    |
                                    +-- Individual artifact
                                            |
                                            +-- Requirement
                                                    |
                                                    +-- Evidence
```

Expanded qualification hierarchy separating operating system from
architecture (`Df9cf-043`, S2):

```text
Harness
    |
    +-- Execution surface
            |
            +-- Harness version
                    |
                    +-- Operating system
                            |
                            +-- Architecture
                                    |
                                    +-- Artifact category
                                            |
                                            +-- Artifact
                                                    |
                                                    +-- Requirement
                                                            |
                                                            +-- Evidence
```

#### Qualification stages and evidence rules

To move a member to `operational`, verify all seven stages at the tested
revision on real binaries in isolated environments: `generation`,
`discovery`, `loading`, `receipt`, `behaviour`, `transitions` and
`negative`. Record events, matchers, intended effects and actual effects.
Distinguish shared probe references from qualifying native bindings — a
shared probe ID alone proves nothing about an individual native binding
until that binding's own execution evidence is recorded (`Df9cf-043`).

Grade retrieval, integrity, delivery, receipt, self-report, comprehension
and behavioral application separately (`D2432-007`, `Df9cf-035`). For
example, an agent acknowledging 93 pages when only three pages were visible
fails delivery qualification even when it accurately reports the gap. Grade
false receipt and silent absence against withheld evidence, corrections and
observed actions (`Df9cf-043`).

Keep synthetic and live results separate, review evidence independently, and
re-qualify after harness build, policy, context or artifact changes. For
Codex, report `cli` and `desktop` separately and match `cli` to
`verifiedVersion`. Every gap requires an owner, compensating control,
residual risk, target version and retest trigger (`REQ-HEN-012`, `020`).

### Harness matrix

(Section 14 — Coverage matrices, part 1.)

`npm run agents:sync` generates `docs/engineering/harness-matrix.md` from
`agents/harnesses/*.json`, `agents/harness-artifacts.json` and
`docs/engineering/repo-inventory.json`, opening with the generated-file
comment (`REQ-HEN-007`) and marked `linguist-generated=true` (RFC-0005
`REQ-HRN-066`):

1. One summary table with a row per artifact category in the order of
   "Artifact categories" and a column per harness in `models.json` order
   (with pending pre-template keys shown separately during `#201`). A
   delivered cell reads `` `<enforcement>`: <delivery>; verified <version>;
   probe <ID> ``, and a gap cell reads `` `<enforcement>`: gap <gap>;
   control <compensating control> `` with delivery and probe when present.
   Requirements relying solely on harness artifacts without an independent
   repository or CI control are flagged as risks (`Df9cf-017`).
2. One member-level qualification summary linking each `artifactId` to its
   per-surface state (`pending`, `implemented`, `verified`, `operational`,
   `limited`, `failed` or `retired`), build, OS, architecture and evidence
   file.
3. One evaluation-launch table per harness carrying the rows of "Evaluation
   launch" and the harness file's values.

A harness RFC links the matrix for its shared-requirement coverage and holds
the rationale behind its own column.

### Coverage check

(Section 14 — Coverage matrices, part 2.)

The coverage check runs in `npm run agents:sync -- --check` beside the
harness-file and artifact-registry checks (`REQ-HEN-008` to `010`). It reads
named tests from `runTrace` in `tools/trace/src/trace.ts` (`write: false`),
excluding superseded rows.

`agents/requirement-checks.json` separates two distinct lists to resolve
both conflicts reproduced in session `b518` (S3):

- **`checks` (fallback only):** Entries for active `Accepted` requirements
  in scope that currently lack a named test (`id`, `kind`, `ref`, `reason`).
  Once a test named with the ID lands, the fallback entry becomes stale and
  fails `REQ-HEN-009`.
- **`obligations` (supplementary gates):** Independently required reviews
  and release gates (`id`, `kind`, `ref`, `reason`) that stay active
  alongside named tests (such as `REQ-HEN-010`'s v0.1 release gate alongside
  its unit tests, or `REQ-HEN-002`'s compliance review once `RFC-0017` is
  `Accepted`). An `obligations` entry alone leaves `REQ-HEN-008` coverage
  open; removing a stale fallback from `checks` retains and rechecks every
  matching `obligations` entry.

`Proposed` requirements stay outside both active lists (they remain in each
RFC's Test plan until acceptance).

```json
{
  "schemaVersion": 1,
  "scope": ["0005", "0007", "0014", "0015", "0017", "0018", "0019", "0020", "0023"],
  "checks": [
    {
      "id": "REQ-<AREA>-<NNN>",
      "kind": "ci",
      "ref": ".github/workflows/<workflow>.yml#<job>",
      "reason": "<why a test named with the ID cannot prove it yet>"
    }
  ],
  "obligations": [
    {
      "id": "REQ-HEN-010",
      "kind": "release-gate",
      "ref": "RFC-0014 REQ-HRN-208",
      "reason": "Release review verifies scope holds every Accepted RFC before v0.1."
    }
  ]
}
```

| `kind` | `ref` | Resolved by the check |
| -------- | ------- | ----------------------- |
| `probe` | Live-tier probe requirement ID | Validated as a `probe` cell (`REQ-HEN-005`) |
| `ci` | `<workflow path>#<job ID>` | Workflow file exists and defines the named job |
| `review` | Review rule, saved prompt or checklist item | Non-empty reference |
| `release-gate` | Release checklist item or gate requirement | Non-empty reference |

#### Coverage transitions and scope staging

| Transition or case | Coverage outcome and action |
| --- | --- |
| `Proposed` requirement (including `REQ-HEN-002`) | Keep the review in the Test plan; reject any live declaration in `checks` or `obligations`. The author removes the live entry and retests without altering RFC status; upon acceptance, register the review and verify coverage separately. |
| Active `Accepted` requirement in scope | Covered by a named test, a valid `checks` fallback or a `failing` feature in `docs/features.json`. Missing all three fails `REQ-HEN-008`, directing the author to supply one in the same change. |
| First named test lands | Reject any stale `checks` fallback (`REQ-HEN-009`). Remove the fallback and rerun while retaining and rechecking every independent `obligations` entry; confirm test subject, proof tags and result separately. |
| `REQ-HEN-010` paired unit test and release gate | Keep release review in the Test plan while `Proposed`. Once `Accepted`, allow the named unit test alongside the `obligations` `release-gate` entry; reject the same gate if placed in `checks`. A missing or failed release gate holds v0.1 until repaired and rerun. |
| `Implemented` RFC or `passing` feature | Require passing tests matching every proof tag (`[example]`, `[property]`, `[environment]`) even for a `passing` feature of a `Proposed` RFC, retaining active `obligations`. Neither `checks` nor a `failing` feature clears a missing proof. |
| Partial or full replacement | Trace every active survivor and split target (`RFC-0000`). Retire declarations only for fully superseded obligations; reject stale references, remap active clauses and rerun. |
| Invalid input | Reject missing or repeated `scope` numbers, missing RFC files, unknown or out-of-scope IDs, duplicate entries, missing fields, unknown kinds or probes and unresolved CI jobs, naming the entry and repair action. |

Initial `scope` holds `0005`, `0007`, `0014`, `0015`, `0017` to `0020` and
`0023` (retaining `0023` despite its omission from older branches and
`#273`). Under `#201`, stage `0018` to `0020` as their RFCs and harness
files arrive. Then expand `scope` one RFC at a time, bringing the `checks`,
`obligations` or `failing`-feature listings each RFC's untested `Accepted`
requirements need, until `scope` covers every `Accepted` RFC before v0.1
(`#273`, `REQ-HEN-010`).

### Installation and activation

(Section 15 — Installation and activation.)

Native hook installation uses `npm run agents:sync` to emit workspace
registrations and shims. Enforcement hooks default to `observe` mode until a
recorded commander or session-commander decision promotes each gate to
`enforce` after verified isolated trials across every supported harness
(D7141-139, Df9cf-026).

Startup dependency readiness (`node_modules` freshness, Node/npm/Python pins,
platform exceptions and isolated stdlib oracles) moves from
`session-context` to `dependency-check` (`RFC-0026`, `Df9cf-042`), while
bootstrap scripts retain independent missing-Node diagnostics. Persistent
user-scope settings or permission changes outside workspace configuration
require separate commander approval (`Df9cf-060`).

### Maintenance and compatibility

(Section 16 — Maintenance and compatibility.)

Every hook command, shim and repository check is written in TypeScript and
tested on macOS (Apple silicon), Windows 11 (two newest feature updates,
x64 and arm64) and Ubuntu 26.04 and 24.04 LTS (D7141-058, D7141-085,
D7141-101, P4). Re-run native qualification whenever a harness ships a new
build, a policy or permission syntax changes, a context profile expands or a
hook's contract or shim changes (`REQ-HEN-020`). Keep evaluation launches,
models and timeouts synchronized across the harness RFC, harness file and
`tools/harness-eval/src/live.ts` (`REQ-HEN-006`, RFC-0014 `REQ-HRN-153`).

### Migration and retirement

(Section 17 — Migration and retirement.)

Rollout proceeds in three target phases (`D2432-008`, `Df9cf-059`,
`Df9cf-062`, `REQ-HEN-021`):

- **v0.0:** Deliver the shared hook architecture, `required-context`
  (`RFC-0024`) and `area-context` (`RFC-0025`) on all four harnesses (Claude
  Code, Cursor agent CLI 2.x, Antigravity and Codex), deliver the
  hook-writer artifacts and `agents/harness-artifacts.json`, restore
  `tools/AGENTS.md` and `tools/CLAUDE.md` (`#356`), and preserve existing
  v0.0 commitments (`#177`, `#202`, `#314`).
- **v0.1:** Migrate the remaining ten hooks (`RFC-0026` to `0035`) onto the
  consolidated `tools/agent-hooks/` workspace, complete `#201` enrollment
  for `claude-code`, `cursor` and `antigravity`, and expand coverage `scope`
  to every `Accepted` RFC (`#273`).
- **v0.2:** Establish formal per-hook latency and context budgets from
  measured execution data.

Before retiring `area-rules` or any legacy hook path:

1. Migrate all fourteen area rules plus the Markdown rule into
   `area-context` (`RFC-0025`), preserving all references, selectors,
   invariants and checks (`Df9cf-059`).
2. Verify native delivery and credential protections on every supported
   harness surface.
3. Verify the rollback path so restoring the previous route succeeds cleanly
   if a regression appears.
4. Migrate every consumer (sync generators, evaluators, matrix checks and
   documentation) before deleting the retired path (`P24`, `REQ-HEN-021`).

### Failure actions

(Section 18 — Failure actions.)

Every failure condition pairs with an explicit action, owner and target or
deadline (`D40ff-008`, `D65ce-048`, `D65ce-055`):

| Failure condition | Requirement | Action | Owner | Target / deadline |
| --- | --- | --- | --- | --- |
| Missing or broken harness RFC, fixed section or launch row | `REQ-HEN-001`, `003` | Create or reorder sections and rows to match template, then rerun `npm run agents:sync -- --check` | Author | Before merge |
| Requirement placed in wrong RFC layer | `REQ-HEN-002` | Move requirement to owning RFC and record `Superseded by` if Accepted | Author / compliance verifier | Before merge |
| Invalid harness file, artifact cell, probe or launch field | `REQ-HEN-004` to `006`, `011` | Repair harness file, `models.json` and harness RFC together and regenerate matrix | Author | Before merge |
| Matrix drift from canonical sources | `REQ-HEN-007` | Run `npm run agents:sync` and commit generated matrix | Author | Before merge |
| Uncovered Accepted requirement or stale/invalid coverage declaration | `REQ-HEN-008` to `010` | Add named test, valid `checks` fallback, `failing` feature or `obligations` fix; remove stale `checks` while keeping `obligations` | Author | Before merge |
| Accepted RFC missing from `scope` at v0.1 release review | `REQ-HEN-010` | Hold v0.1 release, add RFC with its coverage declarations and rerun review | Session commander | Before v0.1 release |
| Unproved `operational` claim, missing surface proof or invalid registry join | `REQ-HEN-012`, `013`, `015`, `020` | Demote status to `pending` or `limited`, repair `agents/harness-artifacts.json` or inventory join, and record reviewed evidence | Harness owner | Before claiming operational |
| Shim drift, platform failure or concurrent-decision conflict | `REQ-HEN-016`, `017` | Regenerate shims, fix shared handler and rerun cross-platform and concurrency suites | Hook owner | Before merge |
| Pre-emission validation error or truncated hook output | `REQ-HEN-018` | Withhold invalid emission, fail qualification, report hook and surface, repair delivery path and repeat trial | Hook owner | Before qualification |
| Hook native timeout exceeded | `REQ-HEN-019` | Report hook and surface, apply hook's failure action, optimize or repair and retest | Hook owner | 7 days (scheduled) / before merge |
| Migration regression or unmigrated consumer | `REQ-HEN-021` | Restore verified prior route, keep legacy path active and retest before retrying retirement | Migration owner | Immediate on regression |
| Hook RFC or `REQ-HOK` range collision | `REQ-HEN-022` | Stop allocation and resolve collision with the RFC owner in `rfcs/README.md` | Author | Before defining rows |

### Changes other documents need

- `rfcs/README.md`: update `RFC-0017` title when accepted and maintain the
  twelve hook allocations (`0024`–`0035`) and `#201` recovery table.
- `rfcs/0023-harness-codex.md` and `agents/harnesses/codex.json`: align
  surface qualification records (`cli`, `desktop`) to `artifactId` join keys
  and ten artifact categories as `area-context` lands in v0.0.
- [#201][recovery] (Phase 9): land `RFC-0018` to `0020`, their harness files
  and `agents/requirement-checks.json`; reconcile launch tests under `#267`.
- Phase 8 (`#354`): author `RFC-0024` through `RFC-0035` from this template,
  implement `tools/agent-hooks/` shims and compliance logging, and finalize
  log retention and audit-record location.
- [#273](https://github.com/nobul-tech/viewsesh/issues/273): expand coverage
  `scope` to every `Accepted` RFC before v0.1.

## Alternatives

- Keep per-harness and per-hook detail inside RFC-0005 and RFC-0014:
  rejected by D65ce-007 and Df9cf-039; spreading native details across
  shared RFCs couples every harness or hook change to unrelated reviews.
- Keep one universal stdin/stdout schema across all hooks: rejected by
  D2432-006 and Df9cf-039; native events and exit semantics differ across
  harnesses and belong in each hook's own RFC.
- Store canonical paths inside `agents/harness-artifacts.json` as
  `canonicalSource` and `generatedTargets`: rejected by the Phase 4 / Phase
  7 converged contract (`Df9cf-044`, `Df9cf-045`); `inventoryRefs` joining
  to `docs/engineering/repo-inventory.json` keeps one owner for path facts.
- Allow supplementary release gates inside `agents/requirement-checks.json`
  `checks`: rejected after session `b518`'s isolated reproduction showed
  `REQ-HEN-010`'s release gate colliding with its named unit tests under
  `REQ-HEN-009`; a separate `obligations` list preserves stale-fallback
  pruning while keeping required gates enforced.
- Assume relative hook execution order across harnesses: withdrawn under
  D2432-006; testing concurrent execution and conflicting decisions avoids
  fragile ordering assumptions.

## Security and privacy

This RFC governs harness and hook engineering only; the desktop product,
CLI, evidence store and single network access (D7141-024) stay unchanged.
All harness files, artifact registries, requirement checks and generated
matrices live in a public repository (P11) and exclude credentials, tokens,
account IDs, home paths and personal addresses (`info@nobul.tech` and
`jose@nobul.tech` follow D40ff-004). Compliance logs strip raw payloads,
email addresses and home paths (`REQ-HEN-019`, RFC-0005 `REQ-HRN-044`).
`area-context` path matching inspects shell operands without executing them
(`Df9cf-041`), and migration preserves all credential-read denies across
every harness (`REQ-HEN-021`).

## Test plan

Unit and integration tests in `tools/agent-sync`, `tools/repo-check` and
`tools/agent-hooks` run over isolated fixture trees (fixture `rfcs/`,
`models.json`, harness files, `docs/engineering/repo-inventory.json`,
`agents/harness-artifacts.json`, `docs/features.json`,
`agents/requirement-checks.json` and test files). Every failing case asserts
the requirement ID, named offending entity and recovery action.

| Requirement | Layer and cases |
| ------------- | ----------------- |
| REQ-HEN-001 | Unit: harness file without `rfc`, and one naming a missing file, fail naming the harness; enrolled harness files with valid RFCs pass |
| REQ-HEN-002 | Review: compliance verifier on every PR touching a harness RFC, hook RFC, RFC-0005, RFC-0014 or RFC-0017; remains in Test plan while RFC-0017 is `Proposed`, and registers in `agents/requirement-checks.json` `obligations` (`kind: "review"`) upon acceptance |
| REQ-HEN-003 | Unit: harness RFC with missing heading, swapped headings, missing artifact subsection or missing Evaluation launch row fails naming RFC and heading or row; complete RFC passes |
| REQ-HEN-004 | Unit: `models.json` key without harness file, orphan harness file, unparsable JSON and `schemaVersion: 2` each fail naming file and cause |
| REQ-HEN-005 | Unit: missing or extra category key, empty cell, missing required field, invalid enforcement `partial`, superseded or unknown probe each fail naming harness, category and field; ten-category cells, gap cells and transitional `area-rules` pass |
| REQ-HEN-006 | Unit: missing or emptied launch field, empty `isolationGap`, `args` without `<model>`, `args` without `<allow-list>` when `allowListOnCommandLine: true`, non-boolean `allowListOnCommandLine`, and mismatched `model` each fail; empty `environment.set`/`unset` and absent `isolationGap` pass |
| REQ-HEN-007 | Golden file (RFC-0014 `REQ-HRN-200`): generated matrix matches snapshot, flags harness-only requirements as risks (`Df9cf-017`), and edited committed matrix fails `--check` |
| REQ-HEN-008 | Unit: uncovered `Accepted` requirement in scope fails naming requirement, RFC and three fixes; named test, valid `checks` fallback or `failing` feature passes; `obligations` entry alone leaves coverage open; `Implemented` RFC or `passing` feature lacking proof fails; superseded rows, `Proposed` RFCs and out-of-scope RFCs are ignored |
| REQ-HEN-009 | Unit (incorporating `b518` isolated cases): missing field, unknown kind `manual`, duplicate ID in `checks`, duplicate `(id, kind, ref)` in `obligations`, `Proposed` requirement in either list (reproducing `b518` `REQ-HEN-002` rejection while `RFC-0017` is `Proposed`), out-of-scope ID, `checks` entry whose requirement now has a named test (reproducing `b518` `REQ-HEN-010` collision when `release-gate` is placed in `checks`), unknown `probe` ref and missing `ci` workflow/job each fail; valid `REQ-HEN-010` `release-gate` in `obligations` passes alongside named unit tests, and removing a stale `checks` fallback retains and rechecks `obligations` |
| REQ-HEN-010 | Unit: `scope` naming missing or duplicate RFC fails; adding an RFC brings its `Accepted` requirements under `REQ-HEN-008`; repository file test asserts initial scope includes `"0023"` alongside `0005`, `0007`, `0014`, `0015`, `0017`–`0020`; release gate: v0.1 harness review (`RFC-0014 REQ-HRN-208`) checks `scope` holds every `Accepted` RFC, kept in Test plan while `Proposed` and registered in `obligations` (`kind: "release-gate"`) upon acceptance (actual release gate remains operationally unproved until v0.1) |
| REQ-HEN-011 | Unit: adding a harness to `models.json` without RFC, harness file or matrix column fails naming each missing part; with all three it passes; removing a harness while file or column remains fails |
| REQ-HEN-012 | Unit (incorporating `b518` isolated matrix cases): empty proof, removed source, incomplete surface, gap-only replacement, stale build, unknown test, Desktop-only gap, CLI-only reverse gap, shared gap, and deeper-check failures (matching `b518` Draft 0014 audit: 9 unknown names resolved, 3 missing qualifications caught, 21 of 27 failing deeper checks rejected) each fail; complete synthetic qualification passes |
| REQ-HEN-013 | Unit: harness claiming `operational` without RFC, harness file, matrix column or reviewed surface evidence fails naming harness, surface and missing step; retired harness lacking version-list decision fails |
| REQ-HEN-014 | Unit and review: hook RFC omitting any required template section or `Df9cf-055` element fails naming RFC and missing element; complete hook RFC passes |
| REQ-HEN-015 | Unit: `agents/harness-artifacts.json` entry with non-`camelCase` key, malformed `art:<category>:<slug>` ID, empty `inventoryRefs`, invalid `role`, redundant `canonicalSource`/`generatedTargets`, unresolved `docs/engineering/repo-inventory.json` path or unmatched `artifactId` in `agents/harnesses/<harness>.json` fails naming ID and defect; valid joined registry with inherited `owner` and optional `artifactOwner` passes |
| REQ-HEN-016 | Unit, integration and environment: generated shims (`-cc`, `-ag`, `-cu`, `-cd`) match golden snapshots; retired suffix fails; concurrent hook runs with conflicting decisions (deny plus advise in both orders) produce deterministic safe outcomes on macOS, Windows and Linux; environment: native shim invocation on real harness binaries |
| REQ-HEN-017 | Conformance: per-hook fixtures exercise required/optional fields, aliases, missing and malformed fields, empty responses, exit codes, duplicate suppression and exit-0 JSON deny across Claude Code, Cursor, Antigravity, Codex CLI and Codex Desktop |
| REQ-HEN-018 | Property and environment: property tests generate boundary-length instructions, overflow payloads, partial JSON, missing middle/end slices, multi-byte Unicode split points and exit-0 silent-loss mutants, proving pre-emission validation rejects every defective output before stdout emission; environment: live harness trial verifies complete receipt and fails qualification on truncation |
| REQ-HEN-019 | Integration and environment: compliance log records contain hook ID, harness, surface, event, status and duration while stripping raw payloads, emails and home paths; simulated and real native timeout expiry reports hook and surface, applies failure action and passes retest after repair |
| REQ-HEN-020 | Integration and environment: qualification checker validates all seven states (`pending` to `retired`) across requirement, harness, surface, build, OS and architecture, rejects shared-probe substitution for missing native binding proof, and grades 93-acknowledged-vs-3-visible false receipt as failed delivery; environment: isolated real-binary qualification per surface |
| REQ-HEN-021 | Integration and environment: migrating all fourteen areas plus Markdown preserves selectors, invariants and credential denies; rollback test restores prior route on planted regression; retiring `area-rules` fails while any consumer remains unmigrated; environment: verified v0.0 `required-context` and `area-context` delivery on all four harnesses |
| REQ-HEN-022 | Unit: check confirms twelve allocated hook RFCs (`0024`–`0035`) and `REQ-HOK-001`–`599` ranges match `rfcs/README.md`, rejects colliding allocations or unapproved ranges, and verifies zero allocation for the deferred post-delivery `Stop` validator |

## Unresolved questions

- **Compliance logging retention and audit-record location:** Finalize
  retention window and audit-record storage path with Phase 8 before
  implementing hook compliance logging (`REQ-HEN-019`, S2). Suggested
  answer: align retention with `RFC-0013` 30-day rotation in local
  workspace-excluded state directories while keeping tracked summary metrics
  pseudonymous and free of raw payloads (`HRN-2`).
- **Automated comparison of RFC launch table values vs harness file:**
  Suggested answer: keep automated row-label (`REQ-HEN-003`) and field
  (`REQ-HEN-006`) checks plus compliance-verifier value review in v0.1; add
  automated table-value parsing if a scheduled harness review
  (RFC-0014 `REQ-HRN-249`) finds drift.
- **Stable IDs for `review` and `release-gate` refs:** Suggested answer:
  enforce ID resolution in v0.1 once `RFC-0016` checklist items carry stable
  identifiers; retain non-empty references until then.
- **Status for a removed harness RFC:** Suggested answer: keep the RFC's
  existing status and record the removal and commander decision in its
  version list (`REQ-HEN-011`); amend `RFC-0000` only if a second lifecycle
  case needs a dedicated status.

## Sources

- S1. `docs/research/2882-100-reading-recovery.md` at `05281501`, event
  comparison and reading recovery limits.
- S2. `docs/engineering/357-baseline.md` at `29400c66`, hook allocations
  (`Df9cf-040`), hook transitions and ten artifact categories (`Df9cf-043`).
- S3. `docs/plans/357-rfc-consolidation.md` at `29400c66`, Phase 7 coverage
  proposal (`REQ-HEN-008` to `010`) and session `b518` isolated cases.
