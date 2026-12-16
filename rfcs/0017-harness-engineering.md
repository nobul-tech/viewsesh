# RFC-0017: Harness engineering template and boundary

- Status: Proposed
- Created: 2026-12-13
- Authors: mission 65ce-13-1-rfc0017 for mission
  65ce-13-harness-engineering-rfcs (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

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

Each supported development harness gets its own engineering RFC, and this
RFC is their template and boundary: what a harness RFC holds, the Design
sections it has, the per-harness JSON file the generated harness matrix is
built from, the exact evaluation launch each harness records, and the
coverage check that holds every Accepted requirement in scope to a test or
a declared check.

## Motivation

D65ce-007 gives Claude Code, the Cursor agent CLI 2.x and Antigravity one
engineering RFC each, written after "a template-and-boundary RFC that
fixes their common sections and ID ranges". D65ce-008 maps requirements to
harnesses in two steps: requirement to artifact in the area rules
(RFC-0005 REQ-HRN-046), and artifact to harness in
`agents/harnesses/<harness>.json`, from which `npm run agents:sync`
generates and checks `docs/engineering/harness-matrix.md`; a coverage check
holds every Accepted requirement to a test or a declared check. D65ce-028
adds the commander's order "For the evals, we need to document exactly
under what conditions and what what options we launch each harness", and
D65ce-035 makes the agent CLI 2.x the evaluated Cursor harness. P16 states
the result: shared requirements stay in RFC-0005, 0014 and 0015, each
harness gets its own engineering RFC, and a generated, checked matrix maps
each artifact to each harness.

[D2882-001](../docs/decisions.md) adds Codex in v0.0. A project can
support a development harness before the evaluator can run it. In the
[recovery rehearsal](../docs/plans/216-codex-bootstrap.md) the matrix
included a fourth key while the scheduler still loaded three. A complete
registration therefore checks selection, launch and reporting as well as
the generated column.

[recovery]: https://github.com/nobul-tech/viewsesh/issues/201

## Requirements

This RFC declares requirement area `HEN` (harness engineering), with IDs
`REQ-HEN-001` and up ([reserved ranges](README.md#requirement-id-ranges)).
EARS patterns follow [RFC-0000](0000-rfc-process.md#requirements).
The Codex column, launch checks and template target v0.0. Migration of
the other three harnesses and the coverage check target v0.1
(D65ce-007, D65ce-008, D717a-005, D2882-001).

P16 defines development support. For the registration requirements below,
an enrolled harness has a key in `tools/harness-eval/models.json` and
falls under the migration rules in Design. Its harness file lives at
`agents/harnesses/<harness>.json`. The `rfc` field identifies its
engineering RFC. The check runs through
`npm run agents:sync -- --check` as part of `npm run check`. Each failure
of the check exits 1, prints the requirement ID first and ends with the
action that fixes it (D40ff-008).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HEN-001 | Each enrolled harness shall have one engineering RFC in `rfcs/`, built from `rfcs/TEMPLATE.md` and named in its harness file's `rfc`; if a harness file's `rfc` is missing or names a file that does not exist, then the check shall fail, naming the harness and directing the author to write the RFC from this template (D65ce-007, D65ce-035). [example] |
| REQ-HEN-002 | Each requirement of a harness RFC shall concern that harness alone: a requirement that holds for every supported harness shall go in RFC-0005 (artifacts), RFC-0014 (evaluation) or RFC-0015 (process), and when an Accepted per-harness requirement of RFC-0005 or RFC-0014 changes, its new ID shall go in the harness RFC and the old row shall read `Superseded by REQ-<H>-<NNN> (RFC-<NNNN>)`; if a change places a requirement on the wrong side of this boundary, then the compliance verifier shall report a blocking finding naming the requirement and the RFC it belongs in (D7141-041, D65ce-007). [example] |
| REQ-HEN-003 | If a harness RFC lacks one of the headings of Design, "Fixed sections", holds them in another order, or holds an `### Evaluation launch` table that lacks one of the row labels of Design, "Evaluation launch", then the check shall fail, naming the RFC and the first missing or misplaced heading or row and directing the author to add or reorder it. [example] |
| REQ-HEN-004 | Each enrolled harness shall have a harness file of schema version 1 (Design, "Harness file"), and every harness file shall belong to an enrolled harness; if one is missing, unparsable, of another schema version, or names a harness that `models.json` lacks, then the check shall fail, naming the file and the cause (D65ce-008). [example] |
| REQ-HEN-005 | If a harness file's `artifacts` lacks one of the nine artifact types of Design, "Artifact types", or holds another key, or a cell is empty, lacks a field Design, "Harness file", requires, holds an enforcement value other than `blocks`, `advises` or `absent`, or names an unknown probe, then the check shall fail, naming the harness, the artifact type and the field, and directing the author to fill the cell or declare its gap and compensating control (D65ce-008, D40ff-008). [example] |
| REQ-HEN-006 | If a harness file's `evaluationLaunch` lacks a field of Design, "Evaluation launch", other than the optional `isolationGap` and `allowListOnCommandLine`, holds an empty value where that section requires a non-empty one, has `args` without the `<prompt>` and `<model>` placeholders, or without `<allow-list>` where the runner passes the allow list on the command line, or names a `model` other than the one `tools/harness-eval/models.json` names for that harness, then the check shall fail, naming the harness and the field and directing the author to correct the harness file and its harness RFC's "Evaluation launch" together (D65ce-028, D40ff-008). [example] |
| REQ-HEN-007 | `npm run agents:sync` shall generate `docs/engineering/harness-matrix.md` from the harness files (Design, "Harness matrix"), and if the committed file differs from what the harness files generate, then the check shall fail, naming the file and directing the author to run `npm run agents:sync` (D65ce-008). [example] |
| REQ-HEN-008 | If an unsuperseded requirement of an RFC in scope (REQ-HEN-010) whose status is Accepted has no test named with its ID (as `npm run trace` finds tests), no entry in `agents/requirement-checks.json` and no `failing` feature in `docs/features.json` that lists it, then the check shall fail, naming the requirement and its RFC and directing the author to add a test named with its ID, declare its check in `agents/requirement-checks.json`, or list it in a `failing` feature (D65ce-008, D40ff-008). [example] |
| REQ-HEN-009 | Each entry of `agents/requirement-checks.json` `checks` shall hold a non-empty `id`, `kind` (`probe`, `ci`, `review` or `release-gate`), `ref` and `reason` (Design, "Coverage check"); if an entry lacks a field, holds another kind, repeats an ID, names an ID that is not an unsuperseded requirement of an Accepted RFC in scope, names a requirement that now has a test named with its ID, has a `probe` ref that is an unknown probe, or has a `ci` ref whose workflow file or job does not exist, then the check shall fail, naming the entry as stale or invalid and directing the author to remove or correct it. [example] |
| REQ-HEN-010 | The coverage check's scope shall be the RFC numbers in `agents/requirement-checks.json` `scope`, which starts at RFC-0005, 0007, 0014, 0015 and 0017 to 0020 and 0023 and shall hold every Accepted RFC before the v0.1 release (D65ce-008, D717a-005); an RFC joins or leaves the scope only by a change to that list, and a change that adds an RFC brings, in the same change, the declared checks or `failing`-feature listings its untested Accepted requirements need, a `failing` feature that lists a requirement counting as its declared check; if `scope` names an RFC that `rfcs/` lacks, then the check shall fail, naming the number and directing the author to correct the list, and if the v0.1 release's harness review (RFC-0014 REQ-HRN-208) finds an Accepted RFC missing from `scope`, then the release waits while the session commander adds that RFC with its checks (D40ff-008). [example] |
| REQ-HEN-011 | When a change adds a harness to `tools/harness-eval/models.json`, that change shall add its harness RFC, its harness file and its matrix column, and when a change removes a harness from `models.json`, that change shall remove its harness file and its matrix column and record the removal and its decision in the harness RFC's version list; if `models.json` and the harness files, harness RFCs or matrix columns disagree, then the check shall fail, naming the harness and each missing or leftover part. [example] |
| REQ-HEN-012 | For each surface governed by “Operational qualification”, the matrix check shall reject missing artifact ownership, source, requirement, test, runtime record or recovery action and any operational claim with unresolved evidence, naming the harness, surface and missing proof. [example] |

## Design

### Boundary

- **Shared RFCs.** A requirement that holds for every supported harness
  lives in RFC-0005 (artifacts), RFC-0014 (evaluation) or RFC-0015
  (process); a new one goes there too.
- **Harness RFCs.** A harness RFC holds how its harness delivers each
  artifact type, how it is evaluated and where it falls short. Its
  requirements concern that harness alone, under its own area code: `HCC`
  Claude Code (RFC-0018), `HCU` Cursor agent CLI (RFC-0019), `HAG`
  Antigravity (RFC-0020) and `HCD` [Codex](0023-harness-codex.md).
- **Frozen IDs.** Accepted IDs stay frozen (D7141-041). An existing
  per-harness requirement of RFC-0005 or RFC-0014 stays where it is until
  it changes; then its new ID goes in the harness RFC and the old row is
  marked `Superseded by REQ-<H>-<NNN> (RFC-<NNNN>)`. The harness RFC cites
  each unchanged per-harness requirement by ID in its artifact section.
- **Coverage.** A harness RFC's coverage of the shared requirements is the
  generated matrix (D65ce-008), which it links instead of copying.

### Migration from the original registry

For v0.0, enroll Codex and each new key. Only the three keys that predate
the template (`claude-code`, `cursor`, `antigravity`) may lack a harness
file during [#201][recovery]. Enroll each as its file arrives. Show the
pending keys separately in the generated matrix. Apply the full schema
and column checks to every enrolled key. Remove this transition when
the three RFCs and their files land. Activation of scheduled probes is
a separate choice. A dry run records selection only.

At the v0.0 baseline, RFC-0018 to 0020 and the related additions to
RFC-0005 and RFC-0014 in the v1.0 design remain proposals on the
65ce-13 branches. References below to REQ-HRN-153, 156 to 161, 170 and
171 and to those harness RFCs describe that work. Keep the accepted
requirements binding until replacements are accepted. Use the
[current plan](../docs/plans/216-codex-bootstrap.md) for integration
order and the proposed resolution of the permission requirements.

Each evaluation separates tool version, launch mode and interface.
The same evidence standard applies to all authors (D2882-013).
Record an observed result and its limitations before interpreting it.
The shared process and behavioural evaluations belong in RFC-0015 and
RFC-0014. A new harness documents the evidence it can supply for those
checks, including any gap in the handback from a child.

### Fixed sections

A harness RFC keeps every section of `rfcs/TEMPLATE.md`. Inside
`## Design` it holds these headings, with this exact text and in this
order; other `###` headings may follow `### Gaps and compensating
controls`:

```markdown
### Harness and versions
### Loading order
### Sign-in
### Permission model
### Subagent channel
### Attestation adapter
### Artifact delivery
#### `guides`
#### `principles`
#### `area-rules`
#### `hooks`
#### `subagents`
#### `skills`
#### `saved-prompts`
#### `context-profiles`
#### `permissions`
### Evaluation launch
### Gaps and compensating controls
```

| Heading | Holds |
| --------- | ------- |
| Harness and versions | Product and command names as D7141-036 fixes them, the supported version line, the version verified, and how the version is read (RFC-0007's adapter; RFC-0014 REQ-HRN-217) |
| Loading order | What loads at session start, on file access and on subagent start, in which order; the always-loaded set and its size against its budget: RFC-0005 REQ-HRN-289, or the harness RFC's own where a decision sets one (RFC-0019 REQ-HCU-016, D65ce-052) |
| Sign-in | How the developer signs in, and how evaluation runs sign in on the maintainer's Mac and in CI (RFC-0014, "Where the tiers run") |
| Permission model | Modes, the rule files read, their precedence and trust |
| Subagent channel | How a delegate or reviewer starts and what it inherits (RFC-0005, "What reaches each agent") |
| Attestation adapter | How RFC-0007 fills harness, version, model and effort |
| Artifact delivery | One subsection per artifact type, headed by its key: the delivery mechanism, the enforcement strength (`blocks`, `advises` or `absent`), the version verified and the RFC-0014 live probe, or the gap and its compensating control; the same facts as that cell of the harness file |
| Evaluation launch | The table of Design, "Evaluation launch" |
| Gaps and compensating controls | Every gap of the artifact sections, each with its compensating control and the action when that control fails (D40ff-008): action, owner and target version for planned work (D65ce-048); where the action is an RFC-0014 outcome or a security parameter, the deadline RFC-0014's "Actions" gives (D65ce-055) |

### Artifact types

| Key | Covers |
| ----- | -------- |
| `guides` | Root and directory `AGENTS.md` and `CLAUDE.md` |
| `principles` | The always-loaded design principles (RFC-0005 REQ-HRN-027, 268) |
| `area-rules` | The generated path-scoped area rules and the Markdown file-type rule |
| `hooks` | Hook wiring and the `tools/agent-hooks` hooks (`session-context`, `subagent-context`, `corpus-guard`, `test-first`, format, `credential-guard`); the pull-request hook of RFC-0016 (D65ce-021) by reference |
| `subagents` | The generated reviewer and verifier subagents (RFC-0005 REQ-HRN-271, 278, 283) |
| `skills` | Project skills from `agents/skills/` (`pr-ship`, `tdd`, `verify`; RFC-0005 REQ-HRN-058, 284); RFC-0016's `pr-ship` rewrite (D65ce-023) by reference |
| `saved-prompts` | `agents/prompts/*.md` and how they reach an agent |
| `context-profiles` | `agents/profiles/*.md` and `docs/engineering/context-profiles.md` |
| `permissions` | Checked-in permission, deny and ignore files (RFC-0005 REQ-HRN-170, 171; RFC-0004 REQ-SEC-155, 164) |

### Harness file

One file per enrolled harness, `agents/harnesses/<harness>.json`, edited
by hand. Its shape, with placeholder values:

```json
{
  "schemaVersion": 1,
  "harness": "<models.json key>",
  "name": "<product and command name, D7141-036>",
  "rfc": "rfcs/<NNNN>-harness-<slug>.md",
  "versionLine": "<supported line, such as 2.x>",
  "verifiedVersion": "<version the cells were verified on>",
  "artifacts": {
    "guides": {
      "delivery": "<how the harness loads the files>",
      "enforcement": "advises",
      "verifiedVersion": "<version>",
      "probe": "<REQ ID of the live probe>"
    },
    "hooks": {
      "delivery": "<what the harness wires, if anything>",
      "enforcement": "absent",
      "gap": "<what the harness misses>",
      "compensatingControl": "<what covers it, with its REQ IDs>"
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
    "timeouts": "<per-session and per-run limits, and the action on expiry>",
    "outputFormat": "<the stream the runner parses>",
    "workingDirectory": "<the temporary repository and its object format>",
    "isolationGap": "<optional: the user-scope state a run cannot keep out yet, its controls and re-test>"
  }
}
```

Rules the check enforces:

| Field | Rule | Requirement |
| ------- | ------ | ------------- |
| file name, `harness` | Equal to a harness key of `tools/harness-eval/models.json`; one file per enrolled key | REQ-HEN-004 |
| `schemaVersion` | `1` | REQ-HEN-004 |
| `name`, `versionLine`, `verifiedVersion` | Non-empty strings | REQ-HEN-004 |
| `rfc` | A path to an RFC in `rfcs/` that holds the headings of "Fixed sections" | REQ-HEN-001, 003 |
| `artifacts` | Exactly the nine keys of "Artifact types" | REQ-HEN-005 |
| a cell | Either non-empty `delivery`, `enforcement` (`blocks` or `advises`), `verifiedVersion` and `probe`; or non-empty `gap` and `compensatingControl`, with `enforcement` `absent`, or `blocks` or `advises` where the gap names what the delivered mechanism misses (`delivery` and `probe` may then be present) | REQ-HEN-005 |
| `probe` | An unsuperseded requirement ID of RFC-0014's "Live-loading tier" table, or a requirement ID of a harness RFC whose text names `npm run harness:live`; anything else is an unknown probe | REQ-HEN-005 |
| `evaluationLaunch` | Every field shown except the optional `isolationGap` and `allowListOnCommandLine`; `when` and `args` non-empty arrays; `environment.set` an object and `environment.unset` an array, either of which may be empty since a harness may set or strip nothing; `allowListOnCommandLine` a boolean when present, remaining fields non-empty strings; `args` holds `<prompt>` and `<model>`, and `<allow-list>` where the runner passes an allow list on the command line; `model` equal to the harness's `model` in `models.json` | REQ-HEN-006 |
| `evaluationLaunch.isolationGap` | Present only while the harness RFC's "Evaluation launch" names no verified isolation from the maintainer's user-scope state; names that gap, its compensating controls and its re-test, as the harness RFC's "Gaps and compensating controls" does; RFC-0014 REQ-HRN-159 reports the user-scope hooks a run lists as information while it is present | REQ-HEN-006; RFC-0014 REQ-HRN-159 |

When the command line transports the allow list, set
`evaluationLaunch.allowListOnCommandLine` to `true`. The validator
requires `<allow-list>` in that case, including when the placeholder is
part of one argument. Omit the flag or use `false` for other transports.
A non-boolean flag fails REQ-HEN-006 with the field to correct.

A harness file holds no credential, token, account or workload ID, home
path or personal address (P11): `environment.set` names variables with
placeholder values such as `<federation rule ID>`, and `signIn` names the
kind of sign-in.

### Evaluation launch

Every harness RFC's `### Evaluation launch` is a table with these rows,
labelled as here, giving what its harness file's `evaluationLaunch` holds
and citing RFC-0014's requirements (D65ce-028):

| Row | Field | Content |
| ----- | ------- | --------- |
| When | `when` | Triggers and schedule (RFC-0014, "Schedules"; REQ-HRN-233, 239) |
| Where | `where` | The CI job, or the maintainer's Mac under `harness:scheduled` |
| Command and flags | `command`, `args` | The exact argv, with placeholders |
| Environment | `environment`, `isolationGap` | Variables set and stripped, the LaunchAgent environment (RFC-0014, "Local scheduled run"), and the isolation from the maintainer's user-scope state, or its declared gap (RFC-0014 REQ-HRN-159) |
| Sign-in | `signIn` | The sign-in each place uses and its guard (REQ-HRN-225, 226) |
| Model | `model` | The `tools/harness-eval/models.json` model (REQ-HRN-232) |
| Allow list | `allowList` | How the per-probe allow list is passed (REQ-HRN-231) |
| Timeouts | `timeouts` | Per-session and per-run limits, and what happens on expiry |
| Output format | `outputFormat` | The stream the runner parses |
| Working directory | `workingDirectory` | The temporary repository (REQ-HRN-210, 227) and its git object format |

Where the runner lacks something a row needs, such as a per-session
timeout, the harness RFC states a requirement for it under its own ID, the
row cites that ID, and the code follows in a later change.

Three records of each launch are kept in step. The harness RFC's table is
the specification and gives the reasons; the harness file carries its
values for tools; RFC-0014's REQ-HRN-153 holds the harness file to what
`buildHarnessInvocation` builds. The check holds the file's fields
(REQ-HEN-006) and the table's rows (REQ-HEN-003); the compliance verifier
compares the table's values with the file's on each change to either.

### Harness matrix

`npm run agents:sync` writes `docs/engineering/harness-matrix.md`, opening
with the generated-file comment the other generated documents carry
(source `agents/harnesses/`, REQ-HEN-007), and marked
`linguist-generated=true` like them (RFC-0005 REQ-HRN-066):

1. One table with a row per artifact type, in the order of "Artifact
   types", and a column per harness, in the order of `models.json`. A
   delivered cell reads `` `<enforcement>`: <delivery>; verified
   <version>; probe <ID> ``, and a gap cell `` `<enforcement>`: gap
   <gap>; control <compensating control> ``, with the delivery and probe
   when present.
2. Under it, one evaluation-launch table per harness with the rows of
   "Evaluation launch" and the harness file's values.

A harness RFC links the matrix for its coverage of the shared
requirements and holds the reasons behind its own column.

### Operational qualification

For newly added harnesses, starting with Codex CLI and Codex Desktop,
assess each of the nine artifact types on every supported surface.
The other three harnesses follow with their migration under #201.
Registration alone establishes no operational result.

Use the canonical source, generated file or shared artifact, test and
runtime evidence to trace each obligation. For each surface record the
build, delivery path and owner. Missing proof leaves the surface pending.
An implementation gap requires an owner, fallback, residual risk, target
and retest. A native capability demonstrated on that build needs a
delivery path. A verified limitation requires independent review of the
evidence and compensating control before any exception can close.

To qualify, verify generation, discovery, loading, receipt, behaviour,
transitions and negative controls at the tested revision. Confirm the
test covers the deployed artifact. Review evidence independently, keep
synthetic and live results separate and repeat after build, policy,
context or artifact changes. A generated table can validate references.
Reviewers must check what the references establish.

In each harness file, `qualification` maps surface names to `build`,
`status` (`pending` or `operational`), `owner`, an `evidence` file and
`results`. Report both `cli` and `desktop` for Codex. Match its CLI to
`verifiedVersion`. List credited stages for every type, using `generation`,
`discovery`, `loading`, `receipt`, `behaviour`, `transitions` and `negative`.
Keep an empty list for a type with no credit. An operational record
requires all stages, a `review` file and closed gaps. Resolve a limitation
through the reviewed control and record what it actually covers before
closing the gap.

Each artifact cell adds a `source`, `artifact`, `requirement`, `test` and
`failure` response. Name a primary example for families of files and
check the full family in the referenced tests. Supply `delivery` and
a live `probe` from the harness RFC even with a gap. The check rejects
dry-run probes. Include `target` and `retest` for gaps. Check deployed
files in check mode so a clean generation can create missing outputs.

### Reading recovery

For [#334](https://github.com/nobul-tech/viewsesh/issues/334), design
each adapter around the same question. Which sources and which parts of
them does this agent need before its next action? The
[event comparison](../docs/research/2882-100-reading-recovery.md) (S1)
maps the proposal to each surface. Only [Codex](0023-harness-codex.md)
gets new bindings here. Shared artifact, evaluation and process
requirements keep their existing homes (REQ-HEN-002).

1. **Specify.** Start with the repository list. Inherit each ancestor's
   additions, then append mission inputs. Give each item an identity,
   source, freshness check and an explicit selection. A selection can
   name the full text, a line range, a tagged section, ordered fields
   or individual records. Recheck recursive folders for new entries.
   A missing or ambiguous selection needs repair by the mission owner.
2. **Preserve.** Keep a private checkpoint of the active request and
   corrections, authority limits, decisions, open and deferred questions,
   objectives, tasks, mission numbers, names and owners. Include the
   checkout and revision, last verified results, findings, failures,
   operational learning and next safe action. A checkpoint can reference
   exact user turns, pull request fields and comments, or a bounded
   read-only query by identifier, result rows and columns. Treat these
   records as data. The owner resolves conflicts against current
   instructions and refreshes stale inputs before dependent work.
3. **Restore.** At start, resume, compaction, delegation or checkout
   change, recover the ordered list and reopen its selections. Each child
   starts with fresh receipts. Bind progress to the context, ancestry,
   revision, checkout, list and contents. Keep the index small and deliver
   bodies in bounded pages. If a required working set exceeds the available
   context, pause dependent actions and split the work or move to an
   adequate context. Preserve all obligations through that handoff.
4. **Verify.** Compare forced compaction with ordinary continuation and
   with the binding removed. Check the first and last markers of each
   selected body, the reply and the next action. Repeat with a lost skill,
   an expanded list, a child and a linked checkout. Test missing and
   contradictory state and inert instructions inside data. Separate
   discovery, approval, invocation, presentation, acknowledgement and
   observed behaviour. An acknowledgement alone leaves comprehension
   and action unproved.

On surfaces without a verified transition or tool gate, the mission
owner restores the list manually and checks the evidence before work
continues. Report the uncovered operation and residual risk, then
repeat the comparison on the next candidate build. Keep approval,
credential and publication controls in force throughout recovery.

### Coverage check

The check runs in `npm run agents:sync -- --check`, beside the harness-file
checks, after RFC-0017's code change lands. It takes the tests from
`runTrace` in `tools/trace/src/trace.ts`, called with `write: false`, so
"a test named with its ID" means what `npm run trace` means, superseded
rows excluded. A requirement in scope is covered by one of three means:

1. a test named with its ID;
2. a `failing` feature in `docs/features.json` that lists it, the known gap
   that the feature's work closes, which counts as its declared check
   (65ce-13's reading of D65ce-008, review after);
3. a declared check in `agents/requirement-checks.json`.

```json
{
  "schemaVersion": 1,
  "scope": ["0005", "0007", "0014", "0015", "0017", "0018", "0019", "0020", "0023"],
  "checks": [
    {
      "id": "REQ-<AREA>-<NNN>",
      "kind": "ci",
      "ref": ".github/workflows/<workflow>.yml#<job>",
      "reason": "<why a test named with the ID cannot prove it>"
    }
  ]
}
```

| `kind` | `ref` | Resolved by the check |
| -------- | ------- | ----------------------- |
| `probe` | The live-tier probe that proves it, by requirement ID | as a `probe` cell (REQ-HEN-005) |
| `ci` | `<workflow path>#<job ID>` | the workflow file exists and defines the job |
| `review` | The review rule, saved prompt or checklist item that judges it | non-empty |
| `release-gate` | The release checklist item that gates on it | non-empty |

An entry whose requirement gains a test is stale and fails the check
(REQ-HEN-009), so declared checks shrink as tests arrive. Accepting an RFC
in scope, or a change that adds an Accepted requirement to one, covers
each requirement in the same change. The change that lands the check makes
it pass by the same three means, entry by entry, with no blanket exception;
at `8a736cd` the scope's RFCs hold 54 Accepted requirements with no test.
The scope then grows one RFC at a time, each with the declared checks or
`failing`-feature listings it needs, until it holds every Accepted RFC
before the v0.1 release, as D65ce-008's "every Accepted requirement" asks
(REQ-HEN-010).

### Changes other documents need

- The v0.0 [Codex RFC](0023-harness-codex.md) and harness file
  supply the first column. The index reserves HCD for it.
- [#201][recovery] supplies the other three files, their RFCs and the
  coverage check. Reconcile the shared amendments and the launch tests
  with [#267](https://github.com/nobul-tech/viewsesh/issues/267).
- [#273](https://github.com/nobul-tech/viewsesh/issues/273) extends
  coverage to all Accepted requirements. A declared gap identifies
  work left to prove and leaves the feature failing.

## Alternatives

- Keep the per-harness detail in RFC-0005 and RFC-0014: rejected by
  D65ce-007; it is spread over three RFCs and every harness change touches
  all of them (Motivation).
- One engineering RFC for all harnesses: rejected by D65ce-007, which gives
  each harness its own.
- A coverage table written by hand in each harness RFC: it drifts from the
  artifacts; D65ce-008 makes the matrix generated and checked.
- Generate the matrix from tables in the harness RFCs: parsing prose
  tables is fragile, and a JSON file is validated field by field; the RFC
  keeps the reasons.
- Run the coverage check in `npm run trace`: `trace` writes and checks
  `docs/traceability.md` (RFC-0008 REQ-BLD-037 to 041), while the declared
  checks live in `agents/` beside the harness files that
  `agents:sync -- --check` already validates; that check reuses `runTrace`
  for the tests, so both read tests the same way.
- Cover every Accepted RFC from the start: at the original baseline
  `8a736cd`, 563 requirements had no associated test. The scope grows by
  list and holds every Accepted RFC before the v0.1 release
  (REQ-HEN-010).
- A list of exempt requirement IDs: it hides gaps; every declared check
  names a real probe, job, review or gate and its reason.

## Security and privacy

This RFC changes harness engineering only: the product, its input, its
stored data and its single network access (D7141-024) are unchanged. The
harness files and the matrix are tracked in a public repository (P11), so
they hold only what may be public; Design, "Harness file", says what stays
out, and the compliance verifier checks it on each change. The evaluation
launch records which variables each run sets and strips; that record is
what lets a reviewer confirm that no subscription token or API key reaches
CI (D7141-143) and that the sign-in guards of RFC-0014 REQ-HRN-226 stand.

## Test plan

Unit tests in `tools/agent-sync` run the check over fixture trees (a
fixture `rfcs/`, `models.json`, harness files, `docs/features.json`,
`agents/requirement-checks.json` and test files), each failing case
asserting the requirement ID and the names the message gives.

| Requirement | Layer and cases |
| ------------- | ----------------- |
| REQ-HEN-001 | Unit: a harness file without `rfc`, and one naming a missing file, fail naming the harness; three harness files with their RFCs pass |
| REQ-HEN-002 | Review: the compliance verifier on each pull request that changes a harness RFC, RFC-0005 or RFC-0014; declared as a `review` entry in `agents/requirement-checks.json` |
| REQ-HEN-003 | Unit: a harness RFC with a heading missing, two headings swapped, an artifact subsection missing, and an "Evaluation launch" row missing, each fails naming the RFC and the heading or row; a complete RFC passes |
| REQ-HEN-004 | Unit: a `models.json` key without a harness file, a harness file without a key, unparsable JSON and `schemaVersion` 2 each fail naming the file |
| REQ-HEN-005 | Unit: each required cell field removed in turn, an empty cell, an extra and a missing artifact key, enforcement `partial`, a superseded probe and an unknown probe each fail naming harness, type and field; a gap cell and a harness-RFC probe whose text names `npm run harness:live` pass |
| REQ-HEN-006 | Unit: each launch field removed or emptied in turn, an empty `isolationGap`, `args` without `<model>`, `args` without `<allow-list>` for a harness whose runner passes the allow list on the command line, and a model differing from `models.json` each fail naming harness and field; empty `environment.set` and `unset`, and an absent `isolationGap`, pass |
| REQ-HEN-007 | Golden file (RFC-0014 REQ-HRN-200): the matrix generated from fixture harness files matches its snapshot; an edited committed matrix fails `--check` |
| REQ-HEN-008 | Unit: an uncovered Accepted requirement in scope fails naming it and the three fixes; one covered by a test, a `failing` feature or a declared check passes; superseded rows, Proposed RFCs and RFCs outside scope are ignored |
| REQ-HEN-009 | Unit: an entry missing each field, kind `manual`, a repeated ID, an ID outside scope, an ID that has a test, an unknown `probe` ref and a `ci` ref to a missing job each fail naming the entry |
| REQ-HEN-010 | Unit: `scope` naming a missing RFC fails; adding an RFC to `scope` brings its requirements under REQ-HEN-008, and a requirement listed by a `failing` feature passes as declared; a test over the repository's own file asserts the starting list; release gate: the v0.1 release's harness review checks that `scope` holds every Accepted RFC, declared as a `release-gate` entry in `agents/requirement-checks.json` |
| REQ-HEN-011 | Unit: a fourth `models.json` harness without RFC, harness file or matrix column fails naming each part; with all three it passes and the matrix gains a column; removing a harness while its file or column stays fails |
| REQ-HEN-012 | Exercise the repository matrix with an empty proof, removed source, incomplete surface, gap-only replacement, stale build, unknown test and a complete synthetic qualification. |

## Unresolved questions

- Should the coverage scope grow to every Accepted RFC? Answered by
  REQ-HEN-010: yes, one RFC at a time, each change adding an RFC with the
  declared checks or `failing`-feature listings it needs, until the scope
  holds every Accepted RFC before the v0.1 release (D65ce-008, D717a-005;
  65ce-13's reading, review after).
- Should the check compare the values of a harness RFC's "Evaluation
  launch" table with its harness file? Suggested answer: in v0.1 the check
  holds the rows (REQ-HEN-003) and the fields (REQ-HEN-006), and the
  compliance verifier compares values; add a value check when a harness
  review (RFC-0014 REQ-HRN-249) finds the two apart.
- Should `review` and `release-gate` refs resolve to IDs? Suggested
  answer: yes, in v0.1, once RFC-0016 (D65ce-019) gives the release
  checklist and review items stable IDs; until then a non-empty ref holds.
- What status does a removed harness's RFC take? RFC-0000 has no status
  for a harness that is no longer supported. Suggested answer: the RFC
  keeps its status and records the removal and its decision in its version
  list (REQ-HEN-011); amend RFC-0000 only if a second case needs a status.

## Sources

- S1. `docs/research/2882-100-reading-recovery.md` at `05281501`,
  event comparison and recovery limits.
