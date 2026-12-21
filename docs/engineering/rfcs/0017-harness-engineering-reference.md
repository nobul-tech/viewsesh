# RFC-0017 reference

- Status: Informative reference tables and walkthroughs for
  [RFC-0017](../../../rfcs/0017-harness-engineering.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mae92-021-d8326-004-0017 (`D8326-004`)

Explanatory tables, field matrices and lifecycle walkthroughs supporting
RFC-0017 (`REF-0017-01` through `REF-0017-12`).

## REF-0017-01

Five lifecycle stages for every supported development harness (`REQ-HEN-011`,
`REQ-HEN-013`):

1. **Decision and RFC reservation.** A commander decision authorizes support
   (such as `D40ff-001` for Antigravity or `D2882-001` for Codex). The owner
   reserves an RFC number and area code in `rfcs/README.md` and drafts the
   harness RFC from `rfcs/TEMPLATE.md` and RFC-0017 "Fixed sections".
2. **Registration and generation.** The owner adds the harness key to
   `tools/harness-eval/models.json`, writes `agents/harnesses/<harness>.json`
   (initially `pending`), registers native artifacts in
   `agents/harness-artifacts.json` and runs `npm run agents:sync` to add the
   matrix column.
3. **Per-surface qualification.** Each execution surface (for example CLI and
   Desktop separately) undergoes native verification across generation,
   discovery, loading, receipt, behavior, transitions and negative controls on
   real binaries in isolated environments (`Df9cf-033`).
4. **Operational status and scheduled evaluation.** Once independently
   reviewed evidence closes or compensates every gap on a surface, that surface
   moves from `pending` to `operational`. Activating scheduled live and
   behavioral probes in RFC-0014 is a separate decision; a dry run records
   selection only.
5. **Retirement or removal.** Removing a harness from `models.json` removes its
   harness file and matrix column and records the removal and its decision in
   the harness RFC's version list (`REQ-HEN-011`).

## REF-0017-02

Contents expected under each required heading of a harness RFC's `## Design`
section (`REQ-HEN-003`).

| Heading | Holds |
| --- | --- |
| Harness and versions | Product and command names as `D7141-036` fixes them, supported version line, verified version and how version reading works (RFC-0007 adapter; RFC-0014 `REQ-HRN-217`) |
| Loading order | What loads at session start, on file access and on subagent start, in which order; cumulative always-loaded measurement for planning (`D2432-003`, RFC-0005 `REQ-HRN-289`, or harness-specific ceiling where a decision sets one) |
| Sign-in | Developer sign-in and evaluation sign-in on the maintainer's Mac and in CI (RFC-0014, "Where the tiers run") |
| Permission model | Modes, rule files read, precedence and folder trust |
| Subagent channel | How a delegate or reviewer starts, what it inherits and how handback returns (RFC-0005, "What reaches each agent") |
| Attestation adapter | How RFC-0007 populates harness, version, model and effort |
| Artifact delivery | One subsection per artifact category headed by its key: delivery mechanism, enforcement strength (`blocks`, `advises` or `absent`), verified version and live probe, or gap and compensating control matching the harness file |
| Evaluation launch | The table of RFC-0017 Design, "Evaluation launch" |
| Gaps and compensating controls | Every gap of the artifact subsections, each paired with its compensating control and failure action (`D40ff-008`): action, owner and target version for planned work (`D65ce-048`), and RFC-0014 "Actions" deadlines for evaluation outcomes or security parameters (`D65ce-055`) |

## REF-0017-03

Field validation rules for `agents/harnesses/<harness>.json` (`REQ-HEN-001`,
`003` to `006`, `012`, `015`, `020`).

| Field | Rule | Requirement |
| --- | --- | --- |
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

## REF-0017-04

Row-to-field mapping for every harness RFC's `### Evaluation launch` table
(`D65ce-028`, `REQ-HEN-003`, `REQ-HEN-006`).

| Row | Field | Content |
| --- | --- | --- |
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

## REF-0017-05

Six lifecycle stages for each repository hook (`REQ-HEN-014`, `REQ-HEN-016`,
`REQ-HEN-021`):

1. **Allocation and RFC.** Confirm the hook's single purpose, verify
   availability in `rfcs/README.md` (`REQ-HEN-022`), and author
   `rfcs/NNNN-hook-<name>.md` using RFC-0017 "Hook RFC template".
2. **Test-first specification.** Commit failing deterministic, negative,
   property and contract tests covering hook instructions, data files and
   native payloads before writing hook implementation code (`Df9cf-058`).
3. **Command and shim implementation.** Implement the shared command under
   `tools/agent-hooks/src/<hook>/`, keep instructions and structured data
   beside it, and generate thin shims (`-cc`, `-ag`, `-cu`, `-cd`) plus native
   registrations through `npm run agents:sync`.
4. **Native qualification.** Execute isolated native runs on every target
   harness, surface, OS and architecture, verifying pre-emission validation,
   zero truncation, compliance logging, timeout behavior and concurrent
   decisions (`REQ-HEN-016` to `020`).
5. **Rollout and monitoring.** Start enforcement hooks in `observe` mode until
   a recorded decision graduates them to `enforce` (`P14`, `D7141-139`,
   `Df9cf-026`). Track compliance logs and scheduled evaluation outcomes.
6. **Migration and retirement.** Verify any replacement and rollback path on
   each surface and migrate every consumer before retiring a hook or legacy
   delivery mechanism (`REQ-HEN-021`).

## REF-0017-06

Twelve approved hook RFC allocations under `REQ-HOK-001` through `599`
(`Df9cf-040`, `REQ-HEN-022`, RFC-0017 S2).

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
| `0034` | `engineering-status` | `500`–`549` | v0.0 / v0.1 | Preserve v0.0 `#202` offline issue snapshot and `REQ-PRC-123` milestone line (superseding `REQ-PRC-103`); separate evaluation status |
| `0035` | `pr-preflight` | `550`–`599` | v0.0 / v0.1 | Preserve v0.0 `#314` commitments (create/edit title handling, defaults, failure handling, native reach; `#309`, `#310`) |

## REF-0017-07

Ten active artifact categories classifying every harness and hook artifact
(`Df9cf-043`, `REQ-HEN-005`).

| Key | Covers |
| --- | --- |
| `instructions` | Consumed root, directory and native guides (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, generated instruction targets) |
| `principles` | Always-loaded design principles (`docs/design-principles.md` and synced copies; RFC-0005 `REQ-HRN-027`, `268`) |
| `hooks` | Hook commands, hook manifests, native hook registrations and thin generated shims (`-cc`, `-ag`, `-cu`, `-cd`) |
| `subagents` | Generated reviewer, verifier and hook-writer subagent definitions (RFC-0005 `REQ-HRN-271`, `278`, `283`; `Df9cf-038`) |
| `skills` | Project skills from `agents/skills/` (`pr-ship`, `tdd`, `verify`, `hook-writer`; RFC-0005 `REQ-HRN-058`, `284`) |
| `saved-prompts` | `agents/prompts/*.md` and how each reaches an agent |
| `context-profiles` | `agents/profiles/*.md` and `docs/engineering/context-profiles.md` |
| `permissions` | Checked-in permission, deny and ignore files (RFC-0005 `REQ-HRN-171`, `172`; RFC-0004 `REQ-SEC-155`, `164`) |
| `data` | Structured hook data, reading lists, hook instructions, area guidance, hook configurations, JSON schemas and registries |
| `tools` | Reusable commands, shared libraries, transcript readers, validators and generators |

## REF-0017-08

Four-step shared reading recovery walkthrough for `#334` and `required-context`
(`RFC-0024`, `D2432-004`, `Df9cf-034` to `036`, `Df9cf-047`, `Df9cf-053`,
`Df9cf-054`, `Df9cf-060`):

1. **Specify.** Start with the authoritative repository list. Inherit each
   ancestor's additions, then append mission inputs (session additions start
   empty, `Df9cf-034`). Give each item an identity, source, selection,
   authority, provenance and treatment (`Df9cf-036`, `Df9cf-047`), omitting
   per-item checksums, Git blob checks and byte counts from manifests. A
   selection can name full text, a line range, a tagged section, ordered fields
   or individual records. Recheck recursive folders for new entries; a missing
   or ambiguous selection needs repair by the mission owner.
2. **Preserve.** Keep a private checkpoint of the active request and
   corrections, authority limits, decisions, open and deferred questions,
   objectives, tasks, mission numbers, names and owners. Include checkout and
   revision, last verified results, findings, failures, operational learning
   and next safe action. A checkpoint can reference exact user turns, pull
   request fields and comments, or a bounded read-only query by identifier,
   result rows and columns. Treat these records as data. The owner resolves
   conflicts against current instructions and refreshes stale inputs before
   dependent work.
3. **Restore.** At session start, after compaction and at actual child start
   (or verified equivalents), emit short retrieval directions through the
   strongest verified native channel so the model reopens each selection
   afresh, even when unchanged (`D2432-004`, `Df9cf-035`, `Df9cf-060`). Parent
   delegation, pre-compaction, ordinary tool calls and revision changes alone
   fall outside this trigger set, though a revision change can invalidate a
   selection. Preserve outstanding selections on resume and active areas on
   compaction. If a required working set exceeds available context, pause
   dependent actions, report the gap and obtain adequate capacity before
   resuming (`D2432-003`).
4. **Verify.** Compare forced compaction with ordinary continuation and with
   the binding removed. Check first and last markers of each selected body, the
   reply and the next action. Repeat with a lost skill, an expanded list, a
   child and a linked checkout. Test missing and contradictory state and inert
   instructions inside data. Grade retrieval, integrity, delivery, receipt,
   self-report, comprehension and behavioral action separately (`Df9cf-035`,
   `REQ-HEN-020`).

## REF-0017-09

Seven provisional lifecycle states classifying each qualified artifact member
(`REQ-HEN-020`).

| State | Meaning |
| --- | --- |
| `pending` | Registered; required native evidence or independent review is incomplete |
| `implemented` | Code, config or generated target exists and passes deterministic checks |
| `verified` | Deterministic, negative and isolated native tests pass on the tested build |
| `operational` | All seven stages pass on real binaries with independent review and zero open gaps |
| `limited` | Verified native capability or surface limit with independently reviewed compensating control, residual risk, owner, target and retest |
| `failed` | Qualification or regression check failed; active remediation required |
| `retired` | Replaced after verified migration and rollback proof, with all consumers migrated |

## REF-0017-10

Reference resolution rules and transition outcomes for
`agents/requirement-checks.json` (`REQ-HEN-008` to `010`, RFC-0017 S3).

| `kind` | `ref` | Resolved by the check |
| --- | --- | --- |
| `probe` | Live-tier probe requirement ID | Validated as a `probe` cell (`REQ-HEN-005`) |
| `ci` | `<workflow path>#<job ID>` | Workflow file exists and defines the named job |
| `review` | Review rule, saved prompt or checklist item | Non-empty reference |
| `release-gate` | Release checklist item or gate requirement | Non-empty reference |

| Transition or case | Coverage outcome and action |
| --- | --- |
| `Proposed` requirement (including `REQ-HEN-002`) | Keep the review in the Test plan; reject any live declaration in `checks` or `obligations`. The author removes the live entry and retests without altering RFC status; upon acceptance, register the review and verify coverage separately. |
| Active `Accepted` requirement in scope | Covered by a named test, a valid `checks` fallback or a `failing` feature in `docs/features.json`. Missing all three fails `REQ-HEN-008`, directing the author to supply one in the same change. |
| First named test lands | Reject any stale `checks` fallback (`REQ-HEN-009`). Remove the fallback and rerun while retaining and rechecking every independent `obligations` entry; confirm test subject, proof tags and result separately. |
| `REQ-HEN-010` paired unit test and release gate | Keep release review in the Test plan while `Proposed`. Once `Accepted`, allow the named unit test alongside the `obligations` `release-gate` entry; reject the same gate if placed in `checks`. A missing or failed release gate holds v0.1 until repaired and rerun. |
| `Implemented` RFC or `passing` feature | Require passing tests matching every proof tag (`[example]`, `[property]`, `[environment]`) even for a `passing` feature of a `Proposed` RFC, retaining active `obligations`. Neither `checks` nor a `failing` feature clears a missing proof. |
| Partial or full replacement | Trace every active survivor and split target (`RFC-0000`). Retire declarations only for fully superseded obligations; reject stale references, remap active clauses and rerun. |
| Invalid input | Reject missing or repeated `scope` numbers, missing RFC files, unknown or out-of-scope IDs, duplicate entries, missing fields, unknown kinds or probes and unresolved CI jobs, naming the entry and repair action. |

## REF-0017-11

Three-phase rollout schedule and four-step retirement gate (`D2432-008`,
`Df9cf-059`, `Df9cf-062`, `REQ-HEN-021`):

- **v0.0:** Deliver the shared hook architecture, `required-context`
  (`RFC-0024`) and `area-context` (`RFC-0025`) on all four harnesses (Claude
  Code, Cursor agent CLI 2.x, Antigravity and Codex), deliver the hook-writer
  artifacts and `agents/harness-artifacts.json`, restore `tools/AGENTS.md` and
  `tools/CLAUDE.md` (`#356`), and preserve existing v0.0 commitments (`#177`,
  `#202`, `#314`).
- **v0.1:** Migrate the remaining ten hooks (`RFC-0026` to `0035`) onto the
  consolidated `tools/agent-hooks/` workspace, complete `#201` enrollment for
  `claude-code`, `cursor` and `antigravity`, and expand coverage `scope` to
  every `Accepted` RFC (`#273`).
- **v0.2:** Establish formal per-hook latency and context budgets from measured
  execution data.

Before retiring `area-rules` or any legacy hook path:

1. Migrate all fourteen area rules plus the Markdown rule into `area-context`
   (`RFC-0025`), preserving all references, selectors, invariants and checks
   (`Df9cf-059`).
2. Verify native delivery and credential protections on every supported harness
   surface.
3. Verify the rollback path so restoring the previous route succeeds cleanly if
   a regression appears.
4. Migrate every consumer (sync generators, evaluators, matrix checks and
   documentation) before deleting the retired path (`P24`, `REQ-HEN-021`).

## REF-0017-12

Summary matrix pairing each RFC-0017 failure condition with its requirement,
action, owner and target or deadline (`D40ff-008`, `D65ce-048`, `D65ce-055`).

| Failure condition | Requirement | Action | Owner | Target / deadline |
| --- | --- | --- | --- | --- |
| Missing or broken harness RFC, fixed section or launch row | `REQ-HEN-001`, `003` | Create or reorder sections and rows to match template, then rerun `npm run agents:sync -- --check` | Author | Before merge |
| Requirement placed in wrong RFC layer | `REQ-HEN-002` | Move requirement to owning RFC and record `Superseded by` if Accepted | Author / compliance verifier | Before merge |
| Invalid harness file, artifact cell, probe or launch field | `REQ-HEN-004` to `006`, `011` | Repair harness file, `models.json` and harness RFC together and regenerate matrix | Author | Before merge |
| Matrix drift from canonical sources | `REQ-HEN-007` | Run `npm run agents:sync` and commit generated matrix | Author | Before merge |
| Uncovered Accepted requirement or stale/invalid coverage declaration | `REQ-HEN-008` to `010` | Add named test, valid `checks` fallback, `failing` feature or `obligations` fix; remove stale `checks` while keeping `obligations` | Author | Before merge |
| Accepted RFC missing from `scope` at v0.1 release review | `REQ-HEN-010` | Hold v0.1 release, add RFC with its coverage declarations and rerun review | Session commander | Before v0.1 release |
| Unproved `operational` claim, missing surface proof or invalid registry join | `REQ-HEN-012`, `013`, `015`, `020` | Demote status to `pending` or `limited`, repair `agents/harness-artifacts.json` or inventory join, and record reviewed evidence | Harness owner | Before claiming operational |
| Hook RFC missing required section or element | `REQ-HEN-014` | Add missing section or `Df9cf-055` element and test-first coverage before acceptance | Author / compliance verifier | Before acceptance |
| Shim drift, platform failure or concurrent-decision conflict | `REQ-HEN-016`, `017` | Regenerate shims, fix shared handler and rerun cross-platform and concurrency suites | Hook owner | Before merge |
| Pre-emission validation error or truncated hook output | `REQ-HEN-018` | Withhold invalid emission, fail qualification, report hook and surface, repair delivery path and repeat trial | Hook owner | Before qualification |
| Hook native timeout exceeded | `REQ-HEN-019` | Report hook and surface, apply hook's failure action, optimize or repair and retest | Hook owner | 7 days (scheduled) / before merge |
| Migration regression or unmigrated consumer | `REQ-HEN-021` | Restore verified prior route, keep legacy path active and retest before retrying retirement | Migration owner | Immediate on regression |
| Hook RFC or `REQ-HOK` range collision | `REQ-HEN-022` | Stop allocation and resolve collision with the RFC owner in `rfcs/README.md` | Author | Before defining rows |
