# RFC-0023: Codex harness

- Status: Proposed
- Created: 2026-12-15
- Authors: mission 2882-20-codex-rfc (Codex); reconciled in v1.9 by mission
  M6c72-004-rfc0023-codex (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.9 (2026-12-21, mission M6c72-004-rfc0023-codex for
  M8326-006-native-harnesses) reconciles RFC-0023 with merged Phase 7
  (`RFC-0005` v1.27, `RFC-0014` v1.11, `RFC-0017` v1.6) and Phase 8
  (`RFC-0024`–`0035`): retains the nine transitional `####` headings
  currently enforced by `tools/agent-sync/src/harness-matrix.ts` (`REQ-HEN-003`)
  while mapping all ten RFC-0017 v1.6 artifact categories (`instructions`,
  `principles`, `hooks`, `subagents`, `skills`, `saved-prompts`,
  `context-profiles`, `permissions`, `data`, `tools`) and `area-rules`
  retirement under `### Artifact delivery` and
  `### Ten-category and hook-architecture transition` (`#201`/`#354`); aligns
  all twelve `-cd` hook shims, Codex `additionalContext` output, 30-day
  compliance log rotation and Desktop hook approval gap; documents the narrow
  `hook-writer` exception (`REQ-HRN-174`, `Df9cf-038`), `0` CLI allow-list
  transport (`REQ-HRN-153`), member-level CLI vs Desktop qualification across
  seven lifecycle states and `agents/harness-artifacts.json` `artifactId`
  join keys (`REQ-HEN-012`, `015`, `020`), transitional status of
  `REQ-HCD-020`–`026` pending `D2432-004`/`005` migration, and retention of
  `.codex/rules/viewsesh.rules` (`D2882-032`); preserves all 26
  `REQ-HCD-001`–`026` IDs; archives `v1.0` to `v1.6` in
  `0023-harness-codex-history.md` and moves reference tables and the staging
  example to `0023-harness-codex-reference.md` (`D8326-003`, `D8326-004`).

- v1.8 (2026-12-16, mission 2882-113-compaction) describes recovery in
  read-only shells and adds 025 and 026 for selected skill guidance.

- v1.7 (2026-12-16, mission 2882-111-pr-title-contract) identifies
  the shared title contract for future Codex hook trials (D2882-044).

- v1.0 to v1.6: archived in
  [0023-harness-codex-history.md](../docs/engineering/rfcs/0023-harness-codex-history.md).

## Summary

Codex joins the development harnesses under the key `codex`. A local
fixture sends fixed responses to the installed CLI. This lets contributors
check instruction delivery, child results and isolation without signing in
or paying for inference. Desktop and hosted behaviour need separate proof.

## Motivation

[D2882-001 and D2882-002](../docs/decisions.md) move Codex engineering to
v0.0. Transcript ingest keeps its own scope under D7141-053. The
[bootstrap](../docs/plans/216-codex-bootstrap.md) found that a fourth
registry entry could reach the matrix yet disappear from scheduling.
The [capability study][study] also reproduced a failed child launch with
a successful parent exit. Both failures matter for
[#216](https://github.com/nobul-tech/viewsesh/issues/216).

Phase 7 (`RFC-0017` v1.6) and Phase 8 (`RFC-0024`–`0035`) establish ten
artifact categories, individual artifact registration joined to
`docs/engineering/repo-inventory.json`, thin generated `-cd` hook shims,
seven member-level lifecycle states, and retirement of the ordinary-tool-call
reading acknowledgement gate (`D2432-004`) once fresh-retrieval hooks verify
across surfaces (`REQ-HEN-021`). This revision aligns Codex CLI and Codex
Desktop with those standards while preserving every active `REQ-HCD` contract.

## Requirements

The [area HCD](README.md#requirement-id-ranges) covers Codex in v0.0.
`F-HCD-001` covers registration (`001` to `003`) and `F-HCD-004` covers
evidence (`004` to `009`). `F-HCD-010` covers generation (`010` and `011`),
`F-HCD-012` covers hook behaviour (`012` to `016`) and `F-HCD-017` covers
operational verification (`017` to `019`).
[RFC-0000](0000-rfc-process.md#proof-tags) defines proof. For `012` through
`016` the subject is the local adapter given a wire event. Verify native hook
invocation, delivery and effect on each installed surface under `018`.

`F-HCD-020` covers `020` to `026` at the generator and local adapter boundary
as the transitional v0.0 reading-recovery baseline. Under `D2432-004`,
`D2432-005` and `REQ-HEN-021`, the ordinary-tool-call acknowledgement gate
retires once `required-context` (`RFC-0024`) and `area-context` (`RFC-0025`)
complete verified migration on both Codex CLI and Codex Desktop. Use `006`,
`018` and `019` for installed and behavioural proof on each surface.

| ID | Requirement (EARS) |
| --- | --- |
| REQ-HCD-001 | When invoked with `--harness codex --dry-run --json`, each of `npm run harness:live` and `npm run harness:eval` shall report only the validated Codex registry entry with any explicit model override, keeping Codex out of default and `all` selections. [example] [environment] |
| REQ-HCD-002 | The local scheduler's selection function shall consider Codex only with `--include-codex`, applying REQ-HRN-239's due conditions including changes under `.codex/` whether the CI run is fresh, stale or missing. [example] |
| REQ-HCD-003 | The Codex column of the generated harness matrix shall match every active artifact cell (ten categories under RFC-0017 v1.6, permitting transitional nine-category keys until REQ-HEN-021 migration completes) and the launch in `agents/harnesses/codex.json` under proposed RFC-0017. [example] |
| REQ-HCD-004 | When explicitly requested, the Codex probe shall run the selected CLI only under "Evaluation launch" and stop with a named condition and recovery action if a precondition fails or a limit expires. [example] [environment] |
| REQ-HCD-005 | If the event stream lacks a successful terminal result or an expected child has a failed call, no receiver, no matching receipt or no final result, then the Codex classifier shall return incomplete with the reason even on exit zero. [example] |
| REQ-HCD-006 | The Codex probe shall check the markers in "Artifact delivery" at launch, on explicit activation and after compaction, naming each missing input and the read needed to recover it. [example] [environment] |
| REQ-HCD-007 | The Codex attestation path shall preserve observed and declared provenance under RFC-0007 and stop trailer generation with instructions for supplying any missing required field. [example] [environment] |
| REQ-HCD-008 | The Codex evaluator shall record hook, permission and messaging evidence separately for CLI and Desktop, leaving each unproved control paired with its fallback until the corresponding effect is observed. [example] [environment] |
| REQ-HCD-009 | The Codex acceptance report shall identify the build and trial inputs, distinguish observations from unknowns and keep synthetic results separate from live behaviour, usage and cost. [example] [environment] |
| REQ-HCD-010 | `npm run agents:sync` shall render the three reviewer roles under `.codex/agents/` from the corresponding prompts and available profiles (plus the narrow `hook-writer` role when configured under REQ-HRN-174), retain `.agents/skills/` as the shared skill tree and reject missing, altered or surplus generated roles in check mode. [example] |
| REQ-HCD-011 | The generator shall emit the reviewed Codex event bindings and repository command restrictions from canonical inputs, check their drift and leave user settings and unrelated project files unchanged. [example] |
| REQ-HCD-012 | The Codex hook shall deliver design principles and the applicable reading list on session start, compaction restart and child start, and supply matching area guidance and applicable directory guides for recognized paths without reading guidance outside the repository. [example] |
| REQ-HCD-013 | When a pre-tool event reports a recognized source write, the Codex adapter shall apply the shared test-first decision, including the configured gate mode and documented exceptions. [example] |
| REQ-HCD-014 | The pre-tool hook shall apply the corpus guard to recognized patch writes and shell requests and return a Codex denial on a blocking finding. [example] |
| REQ-HCD-015 | When a recognized request targets a protected credential path the Codex adapter shall apply the repository credential guard and refuse a denied operation without echoing sensitive content. [example] |
| REQ-HCD-016 | When a post-tool event reports an eligible edit, the Codex adapter shall route changed files to the shared formatter, preserving exclusions and reporting failures with recovery instructions. [example] |
| REQ-HCD-017 | Codex provenance shall distinguish the parent session, child identity, supplied model and observed environment, reporting conflicting identity evidence before attestation. [example] [environment] |
| REQ-HCD-018 | On explicit request `npm run harness:live` shall exercise repository-generated Codex artifacts in isolation and report discovery, loading, delivery, effect and negative controls separately by build and surface. [example] [environment] |
| REQ-HCD-019 | The behavioural assessment shall pair artifact-present and artifact-absent trials with the same task and environment on each surface and withhold credit for synthetic responses, missing controls or absent trials. [example] [environment] |
| REQ-HCD-020 | The Codex generator shall bind manual and automatic PreCompact and PostCompact events alongside session and child starts and preserve the repository reading baseline during local additions. [example] |
| REQ-HCD-021 | The Codex reader shall present the ordered union of repository, inherited and local reading items in bounded batches according to each explicit selector, preserving verbatim text and treating snapshots as data. [example] |
| REQ-HCD-022 | Until the caller acknowledges every batch in order for the current context, the Codex adapter shall deny guarded requests with a recovery command while preserving read-only recovery and existing restrictions. [example] |
| REQ-HCD-023 | On a start, compact transition, new child, checkout, revision, list or source change, the Codex adapter shall require fresh acknowledgements for the affected context and retain inherited reading obligations. [example] |
| REQ-HCD-024 | If a reading item, selector or receipt is missing, unsafe, ambiguous, stale or unsupported, then the Codex reader shall withhold completion, identify the failing item or step and give a repair action without exposing private inputs. [example] |
| REQ-HCD-025 | When a compact restart selects complete canonical skill files whose combined bodies fit in 8,192 UTF-8 bytes, the Codex adapter shall supply their current contents as guidance alongside the recovery command. [example] |
| REQ-HCD-026 | If the selected skill bodies on a compact restart exceed the budget in REQ-HCD-025, then the Codex adapter shall identify the overflow, direct the caller to the bounded reader and retain the acknowledgement gate. [example] |

## Design

### Harness and versions

The [tool evaluation](../docs/engineering/tool-evaluations/codex.md)
identifies the first supported trial build, `codex-cli 0.178.0-alpha.5`
on macOS arm64, and Codex Desktop build `26.1212.32238 (41890)` on macOS
arm64 as a separate execution surface. Compare `codex --version` on the
resolved executable with the selected build before each run. On mismatch,
select the intended binary or repeat acceptance on the new build before
crediting it (`REQ-HRN-217`). A bundle version identifies a different
component.

In `tools/harness-eval/models.json`, require a model, rationale and
`reportsCostUsd: false` for Codex. Reject a missing or malformed entry by
name and field so the author can repair it before retrying. A dry run
reports the effective model in `harnesses` with `dryRun: true` and starts
no trial. Count only previous Codex runs of the same kind when deciding
whether a trial is due. Preserve other harnesses' defaults and the CI
fallback. Shared evaluation and process rules stay in
[RFC-0014](0014-harness-evaluation.md) and
[RFC-0015](0015-agentic-development.md).

### Loading order

The [guide chain][guides] starts with global guidance, then one file per
directory from project root to launch directory, preferring a nonempty
`AGENTS.override.md` over `AGENTS.md`. Open guides below that directory
when choosing files. At `388d046`, root `AGENTS.md` and the explicitly
read principles total 27,981 characters against the 36,000 reference
budget in [RFC-0005](0005-agent-harness.md) `REQ-HRN-289`. Apply its
over-budget actions separately from the CLI's 32,768 project byte limit.

For required reading, follow the
[shared recovery design](0017-harness-engineering.md#reading-recovery)
(`D2432-003`, `D2432-004`, `Df9cf-035`, `047`, `054`): emit short
fresh-retrieval directions through Codex `additionalContext` (distinct from
advisory warnings) at session start, after compaction and at actual child
start so the model reopens each selection afresh. Pause dependent work and
report the gap when a required working set exceeds available capacity
(`D2432-003`).

During the v0.0 transition before `required-context` (`RFC-0024`) and
`area-context` (`RFC-0025`) complete verified migration on both surfaces
(`REQ-HEN-021`), keep the shipped local reading adapter (`F-HCD-020`,
`REQ-HCD-020`–`026`) active: `agents/codex-reading.json` holds the
repository baseline alongside `agents/codex.json`, and
`.scratch/session-<id>/reading.json` holds local additions (`version: 1`,
ordered `items` with `id`, `kind` in `file`/`pr`/`query`/`session`/`prompt`,
relative `path`, `scope` as `full`/lines/section/JSON keys, and `sha256` for
staged snapshots). Operator staging steps and a synthetic example live in
[REF-0023-03](../docs/engineering/rfcs/0023-harness-codex-reference.md#ref-0023-03).

At the checkout root, the transitional reader runs
`node tools/agent-hooks/src/codex.ts read` in the active `CODEX_THREAD_ID`,
returning JSON batches with trailing `token` values until `complete: true`.
Keep tokens out of summaries and handoffs, retry truncated responses without
a token, bind progress to checkout, revision, identity, context generation
and source bytes, and replace state atomically. For a read-only shell, the
reviewed `PreToolUse` hook prepares each reader request under the checkout
lock so the shell renders the page without writing to the checkout.

On a compact restart, restore complete `agents/skills/<name>/SKILL.md`
selections from the validated list when their combined UTF-8 bodies fit
within 8,192 bytes (`REQ-HCD-025`); above that budget, direct the caller to
the bounded reader (`REQ-HCD-026`). Processing bounds stay at 128 KiB and
512 items per list, 1 MiB per source, 8,388,608 UTF-16 units per layer across
up to 32 session layers, and 8,192 bytes of escaped text per page. Bind
`PreCompact` and `PostCompact` to retire progress and `SessionStart` with
`source: compact` to restore instructions alongside startup, resume, clear,
fork and child launch. Once `RFC-0024` and `RFC-0025` verify on CLI and
Desktop, retire the ordinary-tool-call acknowledgement gate (`D2432-004`)
while preserving fresh-retrieval directions and non-denying late area
guidance (`D2432-005`).

Check the seven root sources, five rules and three skills in the baseline
before generating hooks (first 60 lines of `docs/progress.md`, the `features`
key of `docs/features.json`, full text for remaining entries). On missing
coverage, restore the baseline, run `npm run agents:sync` and repeat revision
and hook inventory checks. The
[local comparison](../docs/research/2882-100-reading-recovery.md) (S9)
confirms tool results must be verified independently of parent exit codes.

### Sign-in

For interactive development, [sign in with ChatGPT][auth] in the
intended workspace. `D2882-027` selects `gpt-6.3-astra` for model trials.
Request `low`, the lightest effort in the installed CLI catalog, and
872,000 tokens where supported. Record requested and observed settings
separately. A missing model or effort needs a new selection before
retrying. Keep this profile separate from the synthetic model label.
The local fixture requires no account. CI runs deterministic checks only for
Codex. A future funded evaluation requires separate authorization. On
exhausted funds, record skipped calls, continue independent work and resume
authorized calls when funded (`D2882-012`).

### Permission model

Subject to managed requirements, [CLI overrides][config] take precedence
over trusted project `.codex/config.toml` files (nearest wins), selected
profile, user configuration and system defaults. The trial uses a fresh
configuration, `approval_policy = "never"` and read-only access. This
probe leaves development permissions unchanged (`D7141-052`, `D717a-002`).
Keep Codex CLI and Codex Desktop approval states tracked separately because
Desktop hook approval remains unverified (`#216`).

### Subagent channel

The study found guide markers in a spawned child's request while the parent's
prompt and active skill body were missing. Send a complete brief with scope,
revision, paths, permissions, sources and return criteria. Use the brief's
mission number and descriptive name for the delegate title at every depth
(`D2882-028`). Follow the [harness rule](../agents/rules/harness.md) for
restricted identifiers and title checks. A matching title alone proves
neither receipt nor role selection.

For a single spawn, match the successful `collab_tool_call` to its one
receiver, the brief marker in the child's request and that child's reply.
A parent echo falls short of proving receipt. Retry incomplete work with a
fresh brief after checking the failed step.

### Attestation adapter

Run `npm run attest -- codex-trailers`. Take the full session ID from
`CODEX_THREAD_ID`, falling back to `VIEWSESH_AGENT_SESSION`. Declare
`VIEWSESH_AGENT_HARNESS=codex/<version>` and `VIEWSESH_AGENT_MODEL` from
the actual session. Optional `EFFORT`, `ENV`, `ROLE` and `AGENT` use the
same `VIEWSESH_AGENT_` prefix. Mark declarations under `self` and omit
unknown optional fields. Keep fixture labels out of author provenance.
On error, supply the named fields and retry. Add the three trailers to
the commit message manually and verify with
`npm run attest -- check-commit <sha>` under
[RFC-0007](0007-agent-attestation.md#filling-the-values), `REQ-HRN-018` to
`024`. This path works independently of a `commit-msg` hook and aligns with
`session-attestation` (`RFC-0033`, `#177`).

### Artifact delivery

Use the [generated matrix](../docs/engineering/harness-matrix.md) and
[REF-0023-02](../docs/engineering/rfcs/0023-harness-codex-reference.md#ref-0023-02)
to trace each obligation to its source, `agents/harness-artifacts.json`
`artifactId`, deployment, named test, probe, fallback and retest. The
matrix enforcement column credits verified deployment only. The
[trust study](../docs/research/2882-39-codex-native.md) used separate
synthetic files and establishes mechanism support on tested builds only.

Under `RFC-0017` v1.6 (`REQ-HEN-005`, `Df9cf-043`), the ten active artifact
categories (`instructions`, `principles`, `hooks`, `subagents`, `skills`,
`saved-prompts`, `context-profiles`, `permissions`, `data`, `tools`) replace
the legacy nine-category list: `guides` becomes `instructions`, `area-rules`
retires into `area-context` (`RFC-0025`) data and hooks once `REQ-HEN-021`
migration completes, and `data` plus `tools` register canonical configs,
schemas, registries (`agents/harness-artifacts.json` joined to
`docs/engineering/repo-inventory.json` via `artifactId` and `inventoryRefs`),
shared commands, `-cd` shims and validators. The nine `####` headings below
stay aligned with `tools/agent-sync/src/harness-matrix.ts` (`REQ-HEN-003`)
until `#201`/`#354` migrates the generator, `agents/harnesses/codex.json`
and these headings together (see
[Ten-category and hook-architecture transition](#ten-category-and-hook-architecture-transition)).

#### `guides`

Maps to `instructions` under `RFC-0017` v1.6 (`REQ-HEN-005`, `REQ-HEN-021`).
Start at root, below a directory guide and in a linked checkout. Check both
ends of each expected `AGENTS.md` guide and repeat with a missing,
whitespace-only or oversized `AGENTS.override.md`. Project and global
empty-file handling differ. Open missing sources before relying on them.
Desktop guide trials currently credit `discovery`, `loading` and `receipt`
only; keep `behaviour` and `negative` open until single-revision paired runs
complete (`#216`).

#### `principles`

The literal `@` import alone leaves principles unread. Use reviewed start
and compact hooks (`required-context`, `RFC-0024`, emitting on Codex
`additionalContext`) for initial delivery and recovery after compaction.
Verify the last principle as well as the first before relying on the
injected body.

#### `area-rules`

Transitional category retiring into `area-context` (`RFC-0025`) `data` and
`hooks` once `REQ-HEN-021` verified migration completes across all fourteen
areas plus Markdown. Use canonical `agents/rules/` paths and nested guides
for recognized targets, checking matching and unrelated paths independently.
Under `D2432-005`, late area guidance lets existing protections proceed
without denying the action solely for late delivery. Read applicable rules
directly when a command hides its targets or a tool emits no event. Codex
execution policies cannot carry these instructions.

#### `hooks`

Generate `.codex/hooks.json` from `agents/codex.json` and thin per-harness
shims (`<hook>-cd` under `tools/agent-hooks/src/shims/`, passing
`--harness codex` and raw stdin JSON) for all twelve Phase 8 hooks
(`RFC-0024` through `RFC-0035`; complete CLI and Desktop binding table in
[REF-0023-01](../docs/engineering/rfcs/0023-harness-codex-reference.md#ref-0023-01)).
`required-context` (`RFC-0024`) and `area-context` (`RFC-0025`) deliver
retrieval directions and area guidance on Codex `additionalContext` (kept
distinct from advisory warnings) and target v0.0 on all four harnesses; the
remaining ten hooks migrate onto shared commands and `-cd` shims in v0.1
while preserving v0.0 commitments (`#177`, `#202`, `#314`).

Check project trust and [approval of each hook][hooks] separately on CLI and
Desktop; Codex Desktop currently holds an unverified hook approval gap
(`#216`). Record the active checkout, declaration, handler and receipt,
verify a positive effect, and repeat with the binding removed. In a linked
checkout inspect both the main declaration and the working tree's handler
before approval. Every hook runs the five-step pre-emission validation
pipeline (`REQ-HEN-018`) and writes structured compliance logs under 30-day
local rotation (`RFC-0013`) with pseudonymous summaries omitting raw
payloads, emails and home paths (`REQ-HEN-019`, `REQ-HRN-044`). For
`pr-preflight` (`RFC-0035`), apply
[RFC-0016's title checks](0016-change-delivery-lifecycle.md#title-checks)
and keep CLI and Desktop coverage open until each surface proves allow and
deny cases (`#314`).

#### `subagents`

Generate `.codex/agents/<role>.toml` for the three reviewer roles
(`code-reviewer`, `doc-reviewer`, `compliance-verifier`) and extend the
same directory for the narrow `hook-writer` exception (`REQ-HRN-174`,
`Df9cf-038`), which requires separate native launch proof. Select each
generated role by name and verify the child's instruction body and handback
against a missing-role control. A child able to exchange messages proves
only that channel. Repeat at each delegated level where the tool is
available; for a child lacking delegation, route the checked next brief back
to the parent. `D2882-033` directs delegation checks and enforcement.

#### `skills`

Reuse the shared `.agents/skills/` tree directly (`pr-ship`, `tdd`,
`verify`, and `hook-writer` under `Df9cf-038`). Compare catalog discovery
with explicit activation, then check whether the body survives compaction
and delegation. Desktop currently holds `limited` status (`discovery` only)
because typing `$viewsesh-sample` returned zero body receipts; reopen
missing skills directly until interactive selection is verified (`#216`).

#### `saved-prompts`

Generate the two reviewers, the compliance verifier and, under the narrow
`Df9cf-038` exception (`REQ-HRN-174`), the `hook-writer` role from
`agents/prompts/*.md` as `.codex/agents/<role>.toml`. Review against the
base revision. If a role changes in the proposed revision, load the base
prompt in a clean review context and record the manual fallback separately.

#### `context-profiles`

Append the matching profile from `agents/profiles/*.md` (including the
`hook-writer` profile under `Df9cf-038`) to its generated role where one
exists. Check both the profile and the actual required sources before
accepting a review. Restore missing context from the brief, reading list
and area guides after transitions.

#### `permissions`

Retain the user's sandbox and approval policy. Verify credential denials
against synthetic paths and ordinary controls while keeping real credentials
outside trials. Treat unobserved tools as uncovered. Under `D2882-031`,
rules mean instructional guidance from the repository; use guides and hooks
for new Codex work. `D2882-032` retires Codex `.rules` command policies for
future work while keeping `.codex/rules/viewsesh.rules` unchanged to
preserve `D2882-026` credential protection. Before retiring that file,
harness engineering must verify equivalent hook-based denials (`RFC-0027`)
and ordinary controls on both Codex CLI and Codex Desktop, including the
case where hooks lack approval (`REQ-HEN-021`). Keep this gap open under
`#216` until then. The repository needs no configuration file to advertise
roles or hooks on the tested CLI build; keep model and trust choices out of
sync.

### Evaluation launch

Use `npm run harness:live -- --harness codex --json` for the local probe.
`npm run harness:eval -- --harness codex --tier 2 --json` replays that
probe. Report tier 3 as unavailable. Both commands use the same isolated
fixture and `0` CLI allow-list transport (`allowListOnCommandLine: false`,
`REQ-HRN-153`), supplying fixed fixture responses through the local provider
and config builder rather than a CLI allow-list flag. The command row below
gives the internal argument list.

| Row | Codex CLI |
| --- | --- |
| When | Explicit local probe. With `--include-codex`, select on first run, after at least seven days, or on artifact or version change (`REQ-HRN-239`). |
| Where | Maintainer's Mac. The default LaunchAgent and CI start no Codex sessions (`REQ-HRN-233`, `240`). |
| Command and flags | `codex --no-daemon exec --json --ephemeral --sandbox read-only --model <model> <prompt>` |
| Environment | Start empty, set fresh temporary `HOME`, `CODEX_HOME`, `TMPDIR`, controlled `PATH`, `SHELL`, `LANG` and `GIT_CONFIG_NOSYSTEM=1`. Drop inherited Git and provider variables, including under launchd. |
| Sign-in | None. A synthetic Responses provider on `127.0.0.1` is the sole permitted network destination. Stop if isolation is unavailable (`REQ-HCD-004`). |
| Model | `gpt-5.4` or explicit `--model`, a fixture label only (`REQ-HRN-232`). |
| Allow list | `0` CLI allow-list transport (`allowListOnCommandLine: false`, `REQ-HRN-153`). Fixed fixture messages and named probe calls supplied by the local provider and config builder only. |
| Timeouts | 12 seconds per invocation, 120 seconds per set. Stop at the first limit, record incomplete and check the named case before retrying (`REQ-HCD-004`). |
| Output format | Parse JSON Lines from stdout. Require the expected final message, `turn.completed` and exit zero in addition to child receipts (`REQ-HCD-005`). |
| Working directory | Independent temporary Git repository outside the checkout, matching its object format, with synthetic files. Create linked cases from that repository before launch (`D65ce-065`). |

### Gaps and compensating controls

The session commander owns v0.0 follow-up under `#216`. Track Codex CLI
(`0.178.0-alpha.5`) and Codex Desktop (`26.1212.32238 (41890)`) separately
across the seven provisional lifecycle states (`pending`, `implemented`,
`verified`, `operational`, `limited`, `failed`, `retired`) keyed by
`agents/harness-artifacts.json` `artifactId`, build, OS and architecture
(`REQ-HEN-012`, `015`, `020`; full per-member table in
[REF-0023-02](../docs/engineering/rfcs/0023-harness-codex-reference.md#ref-0023-02)).
A passing CLI trial with a Desktop-only gap leaves Desktop `pending` or
`limited` and grants zero credit to Desktop.

Every open gap pairs with an explicit compensating control, owner, target
version (`D40ff-008`, `D65ce-048`) and retest:

- **Desktop hook approval and unverified Desktop controls (`#216`, v0.0):**
  Keep Desktop `pending` (`skills` `limited`), retain
  `.codex/rules/viewsesh.rules` unchanged (`D2882-032`), apply manual
  reading and Git/CI checks, and retest on a build with observable hook
  approval and confirmed compaction.
- **CLI patch effects, formatter runs, native role verdict and `hook-writer`
  launch (`#216`, v0.0):** Keep CLI `pending` until isolated deployment and
  signed-in paired trials prove positive effects, negative controls and
  matched child handbacks; fall back to manual base-revision prompts and
  `npm run check`.
- **Phase 8 hook migration and `area-rules` retirement (`#354`, v0.0/v0.1):**
  Keep `F-HCD-020` and legacy `area-rules` active until `required-context`
  (`RFC-0024`), `area-context` (`RFC-0025`) and rollback paths verify on
  both CLI and Desktop (`REQ-HEN-021`).
- **Scheduled live and behavioural evaluation (`#216`, v0.1):** Full live
  and behavioural evaluation remains open under `REQ-HRN-210`, `217`, `224`,
  `227`, `232` and `239` to `244`. For scheduled outcomes keep
  [RFC-0014's actions][actions], owners and deadlines (`D65ce-055`). Retest
  each surface after every build change, and stop dependent work if external
  checks or isolation fail.

### Ten-category and hook-architecture transition

`tools/agent-sync/src/harness-matrix.ts` currently enforces the nine legacy
`####` headings above against `agents/harnesses/codex.json` (`REQ-HEN-003`).
`#201` and `#354` migrate `tools/agent-sync/src/harness-matrix.ts`,
`agents/harnesses/codex.json` and this RFC's `####` headings together onto
all ten `RFC-0017` v1.6 categories (`instructions`, `principles`, `hooks`,
`subagents`, `skills`, `saved-prompts`, `context-profiles`, `permissions`,
`data`, `tools`) while retiring `area-rules` only after `REQ-HEN-021`
verified migration completes.

- **`data` subtypes (`Df9cf-043`, `REQ-HEN-005`):** `reading-list`
  (`agents/codex-reading.json` transitional baseline), `hook-instructions`
  (plain positive instructions beside hook commands), `area-guidance`
  (migrating all fourteen area rules plus Markdown into `area-context`
  `RFC-0025`, inspecting paths, patches, moves, copies, searches and shell
  operands without executing shell commands and letting existing protections
  proceed without denying solely for late guidance, `D2432-005`),
  `hook-configuration` (`agents/codex.json`), `schema` (per-hook JSON
  schemas), and `registry` (`agents/harnesses/codex.json` and
  `agents/harness-artifacts.json` joined to
  `docs/engineering/repo-inventory.json` via `artifactId` and
  `inventoryRefs`, `REQ-HEN-015`).
- **`tools` subtypes (`Df9cf-043`, `REQ-HEN-005`):** `command`
  (`tools/agent-hooks/src/codex.ts` transitioning into shared hook commands
  plus `-cd` shims under `tools/agent-hooks/src/<hook>/`, `REQ-HEN-016`),
  `shared-library` (`tools/agent-hooks/src/shared/`), `transcript-reader`
  (assessing `@viewsesh/core` and `@viewsesh/cli` parsers before adding any
  reader, `Df9cf-040`), `validator` (five-step pre-emission validation
  pipeline rejecting invalid references, malformed JSON and truncation even
  on exit 0, `REQ-HEN-018`), and `generator` (`npm run agents:sync` and
  `npm run attest -- codex-trailers`).

### Behaviour and revision checks

The automated CLI run compares the requested revision with the checkout
and its native files. A missing file, mismatched revision or incomplete
receipt requires correction and a rerun. Supply the same task, revision,
build, approved profile and surface to both arms of a model comparison.
Use unique expected responses unavailable to the absent control. Require
a complete result on each arm, the expected response with the artifact
and its absence without the artifact. Review matching pairs as evidence
for their specific case. Three repetitions per condition support the
behavioural review under RFC-0014. The default CLI fixture runs without
sign-in.

The separate evaluation profile selects the ChatGPT subscription under
`D2882-027`. Run isolated comparisons with user configuration ignored,
analytics off, no account changes and tools disabled for instruction-only
tasks. Use disposable synthetic inputs. A supplied prompt, a custom role
and an activated skill have separate delivery paths. Record each under
the path tested. In Desktop, verify the application build and available
controls independently. When a surface cannot select the requested
settings, leave that trial unproved.

### Signed-in follow-up

The [paired trials](../docs/research/2882-54-behaviour.md) in S6
show that a prompt carried by a skill can affect a reply. In a separate
signed-in launch check (S7), the parent requested a native
`doc-reviewer` without a target. The expected missing-input verdict
had to come from the reviewer. The absent-role control correctly
reported the role unavailable. The role-present runs did not yield
a matched child verdict. A completed parent and even a completed
wait alone fall short. Inspect the role announcement, tool protocol,
receiver and child handback before claiming behavioural qualification.

### Desktop worktree trials

In the [Desktop comparisons][desktop] (S8), all six guide replies
matched the expected presence or absence of one root marker. All
twelve chats completed without tool calls. The guide arms used
different revisions (`f8e85e2b` and `781c5165`), and Desktop offered
no context window selector. Keep guide credit at discovery, loading
and receipt. To credit behaviour and negative controls, repeat both
arms at one revision with the approved settings under `REQ-HCD-019`.

The skill catalog tracked presence and absence, but typing
`$viewsesh-sample` produced no body receipt. Credit discovery alone
for skills (`limited`). Test interactive selection separately and read the
required skill directly when its body is missing. Keep Desktop `pending`
under `REQ-HCD-006`, `008`, `009`, `018` and `019`. These trials leave
trusted hook effects, permissions and child delivery open.

### One authorized sign-in trial

On 2026-12-15 at 20:06 UTC, the evaluated Mac CLI used an existing
ChatGPT sign-in and a new SHA-256 repository. Only its root guide
contained a random marker. One read-only ephemeral request asked the
model to return that marker without calling tools. The final reply
matched exactly. The CLI reported zero tool events, zero error events,
`turn.completed` and exit 0. No account settings changed.

This was a separately authorized observation. The routine probe above
uses only the local fixture. The trial requested `gpt-6.3-astra`,
medium reasoning effort and the 872,000-token maximum listed by the
installed CLI. Its catalog listed 95 percent effective context. Neither
the actual capacity nor the served model and effort were independently
confirmed by the event stream. This trial checked guide delivery only.

## Alternatives

- Launch by default: rejected; registration alone confers no provider
  authorization.
- Grade parent exit alone: rejected; it missed a failed child launch in the
  study.
- Retire `.codex/rules/viewsesh.rules` before hook qualification: rejected
  (`D2882-032`, `REQ-HEN-021`); leaves Desktop and unapproved-hooks sessions
  without credential-read protection.

## Security and privacy

Disable updates and analytics in the fixture. Keep raw requests, events,
credentials and personal paths out of reports and compliance logs
(`REQ-HRN-044`, `RFC-0013` 30-day local rotation). Preserve the real Git
directory, including file contents and entries. On a test change there, fail
isolation, identify affected paths locally, fix the test and rerun
(`D2882-007`). Product networking and stored transcripts stay unchanged.

## Test plan

| IDs (REQ-HCD) | Evidence |
| --- | --- |
| 001, 002 | Exercise both actual dry-run commands, invalid rows, model overrides and defaults. Unit-test opt-in and all due conditions on each CI branch. |
| 003 | Regenerate and check the column across active artifact categories and `agents/harnesses/codex.json`. Remove a control or alter the launch and require a named finding. |
| 004, 005 | Run the CLI against the [synthetic procedure][study]. Check timeout and isolation failures. Replay scrubbed CLI events with missing, failed and complete handbacks. |
| 006 | Compare root, nested, linked and oversized guide cases, explicit skill use and forced compaction with a low-usage control. |
| 007 | Inspect trailers on disposable commits with observed, declared and absent values. Reject missing required fields. |
| 008 | Repeat message, hook receipt and file effect checks per surface, including a negative control for each; keep CLI and Desktop credit separate. |
| 009 | Repeat on the same build and commit. Compare case IDs, inputs, object format, marker results and gaps. Label unreported cost and exclude fixture usage from live totals. |
| 010 | Generate native reviewers (and `hook-writer` when configured under `REQ-HRN-174`) from saved prompts and profiles. Reject altered, missing and unexpected managed files, marking generated outputs and reusing shared skills. |
| 011 | Check generated bindings, `-cd` shim paths, ownership and drift. Preserve `.codex/rules/viewsesh.rules` and unrelated settings. |
| 012 | Exercise session, compact, child, nested guide and matching and unrelated path cases with synthetic sources on `additionalContext`. |
| 013 | Compare source writes before and after a requirement test and exercise the shared enforcement modes and bypass. |
| 014 | Use synthetic positive and negative corpus cases in multi-file patches and shell commands. |
| 015 | Check restricted and ordinary targets and paths with zero sensitive input in logs. |
| 016 | Supply post-edit event fixtures and compare eligible and excluded files, missing tools and failed edits. |
| 017 | Compare event, thread, child and attestation fields in disposable commits. Reject missing required identity and flag conflicting declarations. |
| 018 | Compare generated and removed artifacts in clean trusted and untrusted fixtures, including linked checkout and recovery after compaction, reporting CLI and Desktop separately. |
| 019 | Compare paired trials with unique answers on CLI and Desktop. Withhold credit on missing, mixed or empty trials. |
| 020 to 024 | Check the generated events and baseline. Drive the adapter with isolated events and the reader with synthetic snapshots. Compare complete and incomplete reads, replay, stale inputs, missing selectors, compact restarts, children and guarded tool effects until `RFC-0024`/`0025` migration retires the gate (`D2432-004`, `REQ-HEN-021`). |
| 025 and 026 | Compare selected and unselected skills after a change. Check both ends of each body, overflow recovery and continued denial before acknowledgement. |

For `D2882-013`, hold objectives, constraints, prior findings, attribution
and completion evidence fixed. Swap author labels, including the
reviewer's own. If findings or severity change, request independent
review before using the verdict. Credit earlier discoveries separately
from new defects.

## Unresolved questions

None for the offline trial. Keep unverified CLI and Desktop cases visible
under `#216`, Phase 8 migration under `#354`, and their features `failing`
until each required proof passes.

## Sources

- S10. `rfcs/0017-harness-engineering.md` (v1.6) and
  `docs/engineering/rfcs/0017-harness-engineering-reference.md`, ten
  artifact categories, `-cd` shims, seven lifecycle states, pre-emission
  validation and `REQ-HEN-021` migration.
- S9. `docs/research/2882-100-reading-recovery.md` at `05281501`,
  CLI and direct adapter checks.
- S8. `docs/research/2882-90-desktop-trials.md` at `7872f046`,
  paired results and method for the Desktop comparison.
- S7. On the Mac CLI from S2 with S6's sign-in, model and sandbox,
  local `node role-comparison.ts absent` then `present` at
  2026-12-15 21:32:33 UTC. Repeated using `role-v2.ts` at 21:32:59,
  `role-map.ts` at 21:33:20 and `role-wait.ts` at 21:35:01 UTC.
  Retained delegation at depth one and disabled shell tools and hooks.
  Compared a project trust setting by key with an inline project map
  in the temporary fixture. Tested both the default protocol and
  `--enable multi_agent_v2`. The two additional present-only checks
  at 21:34:00 and 21:34:25 UTC also lacked a verified verdict.
  Role input was `.codex/agents/doc-reviewer.toml` at `82d5cfc`.
- S6. `docs/research/2882-54-behaviour.md` at `6ffea56`.
- S5. `docs/research/2882-41-deployment.md` at `85f35eb` and
  `docs/decisions.md`, `D2882-024` through `027` at `82d5cfc`.
- S4. `docs/research/2882-38-codex-rca.md` and
  `docs/research/2882-39-codex-native.md` at `172d793`.
- S3. OpenAI, ChatGPT Learn, [Custom instructions with AGENTS.md][guides],
  [Authentication][auth], [Config basics][config] and [Hooks][hooks].
  The original 2026-12-15 entry recorded online access. Its exact method
  is unknown because the entry omitted the tool. On 2026-12-16 UTC
  mission 2882-100 opened the four pages in the Codex web tool and
  searched the page text for overrides, sign-in, precedence and
  compaction. No page date or version appeared in the retrieved sections.
  An interactive browser check was unavailable. Archive: none (no
  submission to an external archive). Local observations apply to the
  evaluated CLI build.
- S2. On macOS arm64, 2026-12-15 20:06 UTC, `codex login status`,
  `codex debug models` and the app server's `model/list` preceded
  `codex --no-daemon exec --ignore-user-config --ephemeral --json`
  with a read-only sandbox, the model and context settings above,
  ChatGPT sign-in, shell and multi-agent features disabled and a
  request to avoid tools.
- S1. The [Codex study][study] and the
  [evaluation record](../docs/engineering/tool-evaluations/codex.md)
  at `388d046`, including the build fingerprint and prior sources.

[study]: ../docs/research/2882-8-codex-capabilities.md
[desktop]: ../docs/research/2882-90-desktop-trials.md#paired-results
[actions]: 0014-harness-evaluation.md#actions
[guides]: https://learn.chatgpt.com/docs/agent-configuration/agents-md
[auth]: https://learn.chatgpt.com/docs/auth
[config]: https://learn.chatgpt.com/docs/config-file/config-basic
[hooks]: https://learn.chatgpt.com/docs/hooks
