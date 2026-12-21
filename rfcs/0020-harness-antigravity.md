# RFC-0020: Antigravity harness engineering

- Status: Proposed
- Created: 2026-12-13
- Authors: mission 65ce-13-4-rfc0020 for mission
  65ce-13-harness-engineering-rfcs (Claude Code), for the maintainer;
  recovered and reconciled in v1.1 by mission M6c72-003-rfc0020-antigravity
  for M8326-006-native-harnesses (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.1 (2026-12-21, mission M6c72-003-rfc0020-antigravity for
  M8326-006-native-harnesses): recovers RFC-0020 from `65ce-13-rfcs`
  (`34f37b3e`) and reconciles it with merged Phase 7 (`RFC-0005` v1.27,
  `RFC-0014` v1.11, `RFC-0017` v1.6 at `0e75f277`), Phase 8 hook contracts
  (`RFC-0024` through `RFC-0035`), `D8326-003`/`D8326-004`, `#275` item 4 and
  all ten `REQ-HAG-001` to `010` dispositions. Updates `## Design` to
  `RFC-0017` v1.6's ten artifact categories (replacing `guides` with
  `instructions`, documenting `area-rules` transition into `data` and
  `area-context`, and adding `data` and `tools`), separates Antigravity App
  2.0 and `agy` CLI evidence, credits Dec 18 checks on `257a7795` within
  verified scope (noting the `#151` ingest-guidance probe failure), records
  withdrawal of the Antigravity SDK approach (`Df9cf-034`), adds `hook-writer`
  (`REQ-HRN-174`), aligns `REQ-HAG-002` to `004` with `REQ-HRN-160`/`164`
  outcome precedence and dedicated quota issue title, keeps `REQ-HAG-007`,
  `008` and `#310` shell reach strictly distinct, records `REQ-DLV-023` reach
  prerequisites in `REQ-HAG-010`, and moves bulky non-normative matrices and
  probe tables to
  [0020-harness-antigravity-reference.md](../docs/engineering/rfcs/0020-harness-antigravity-reference.md)
  (`REF-0020-01` to `03`).

- v1.0 (2026-12-13, mission 65ce-13-4-rfc0020): first version, on
  RFC-0017's template. Records how Antigravity (App 2.0 and the `agy` CLI)
  delivers each artifact type, its exact evaluation launch under D65ce-028,
  and its gaps; adds REQ-HAG-001 to 010 for the launch's timeouts, quota
  stops, denial evidence, allow-list form, the maintainer's global
  customizations and three live probes. Facts from research
  [40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md) (`agy` 1.5.28)
  and three canary sessions on `agy` 1.5.30. Mission
  65ce-13-7-rfc-consistency aligned it with RFC-0005 v1.17 and RFC-0014 v1.9
  (REQ-HRN-156, 157 and 170, object format REQ-HRN-158), named its isolation
  for REQ-HRN-159 as a declared gap, recorded the SHA-256 git event watcher
  gap (D65ce-053), added outcome deadlines (D65ce-055) and tagged
  REQ-HAG-008, 009 and 010 with `[environment]`.

## Summary

This RFC specifies Antigravity's engineering integration across both the
Antigravity App (`Antigravity 2.0`) and the Antigravity CLI (`agy`): native
loading order, sign-in, permissions, subagent channels, attestation, delivery
of all ten `RFC-0017` artifact categories and twelve Phase 8 hooks, exact
`agy -p` evaluation launch parameters on the maintainer's Mac, verified
per-surface evidence, outstanding qualification and compensating controls.

## Motivation

`D40ff-001` and `D717a-003` establish Antigravity as a first-class supported
harness alongside Claude Code, Cursor agent CLI 2.x and Codex (`D2882-001`),
evaluated locally through `agy -p` so personal subscription credentials stay
out of CI (`D7141-143`). `D65ce-007`, `D65ce-008` and `D65ce-028` require one
engineering RFC per harness on [RFC-0017](0017-harness-engineering.md)'s
template, a machine-checked `agents/harnesses/antigravity.json` file and exact
evaluation launch documentation.

Three canary sessions on `agy` 1.5.30 by mission `65ce-13-4-rfc0020` (Claude
Code) and App 2.0 probes by Antigravity (`D2882-013`) identified behaviors
that shared RFCs leave open:

- `agy -p` waits without limit by default (`--print-timeout` defaults to `0s`),
  requiring explicit per-session and per-run bounds (`REQ-HAG-001` to `003`).
- Personal subscription quota can exhaust mid-run (exit 3,
  `RESOURCE_EXHAUSTED`), requiring clean deferral under `RFC-0014`
  `REQ-HRN-160` and `REQ-HRN-164` (`REQ-HAG-004`).
- `PreToolUse` hook denials surface as `step_update` tool errors rather than
  `result.denied_actions`, while permission soft-denies land in
  `result.denied_actions` (`REQ-HAG-005`).
- Maintainer global rules under `~/.gemini/` load into every evaluation
  session unless isolated, requiring a non-destructive inventory
  (`REQ-HAG-007`) and an isolated empty-`HOME` probe (`REQ-HAG-008`).
- The Antigravity SDK approach was withdrawn by the commander (`Df9cf-034`),
  requiring verification of native alternatives across App 2.0 and `agy` CLI
  surfaces (`REQ-HEN-012`, `REQ-HEN-020`).

## Requirements

This RFC declares requirement area `HAG` (`REQ-HAG-001` to `010`;
[reserved ranges](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns and proof tags.
`REQ-HAG-011` remains a suggested placeholder only and carries no defining row
in this RFC. Every requirement targets v0.1 (`D65ce-007`, `#201`) except
`REQ-HAG-010`, which targets v0.0 with `D65ce-021` (`#310`, `#314`) and lives
here under [RFC-0017](0017-harness-engineering.md) `REQ-HEN-002`.

Terms: "the runner" is `tools/harness-eval` invoked via `npm run harness:live`
or `npm run harness:eval`; "an Antigravity session" is one `agy` process
started by the runner; "the runner error issue" is RFC-0014's
`Harness evaluation: auth or runner error (antigravity)` (`REQ-HRN-238`);
"the quota issue" is RFC-0014's
`Harness evaluation: quota exhausted (antigravity)` (`REQ-HRN-160`). Shared
capabilities stay in [RFC-0005](0005-agent-harness.md), shared evaluation in
[RFC-0014](0014-harness-evaluation.md), shared engineering standards in
[RFC-0017](0017-harness-engineering.md), and per-hook contracts in
`RFC-0024` through `RFC-0035`.

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HAG-001 | Target v0.1 (`#267`, `#268`). The runner shall start every Antigravity session from the temporary repository's root as `agy -p <prompt> --output-format stream-json --model <model> --settings <settings-json> --print-timeout 900s`, with these arguments in this exact order using the `1` JSON allow-list transport (`RFC-0014 REQ-HRN-153`, `REQ-HRN-231`) for both empty and populated allow lists; if `buildHarnessInvocation` builds any other argument list for Antigravity, such as one holding `--mode` or `--dangerously-skip-permissions`, then the test of `RFC-0014 REQ-HRN-153` shall fail, naming `antigravity` and `args` and directing the author to align `live.ts`, `agents/harnesses/antigravity.json` and this RFC's "Evaluation launch" together (D65ce-028, D40ff-008). [example] |
| REQ-HAG-002 | Target v0.1 (`#268`). After evaluating higher-precedence auth failure and quota exhaustion outcomes (`RFC-0014 REQ-HRN-164`), if an Antigravity session exits 3 with `AGY_ERROR` after its `--print-timeout` based on timing evidence, or still runs 60 seconds after its `--print-timeout`, then the runner shall terminate the process (`SIGTERM`, followed by `SIGKILL` after 10 seconds if it still runs), record process termination and cleanup separately, classify that probe or trial as `error` with cause `timeout` and its duration, continue with the next eligible session, and in a scheduled run open or comment on the runner error issue naming the timed-out probes or cases and the action: retry the run, and raise the limit in this RFC and the harness file when a probe needs longer (D40ff-008, D65ce-055). [example] |
| REQ-HAG-003 | Target v0.1 (`#268`). While a run has spent 4 cumulative wall-clock hours in Antigravity sessions, the runner shall start no further Antigravity session in that run, retain all completed results, leave remaining probes and cases unscored, record the run as `incomplete` naming the unexecuted sessions, exclude the run from `REQ-HRN-239` completed runs so the next daily check (including after any later quota reset) reruns the tiers, and in a scheduled run open or comment on the runner error issue naming the limit and the remaining sessions (D40ff-008). [example] |
| REQ-HAG-004 | Target v0.1 (`#271`, `#275` item 4). If an Antigravity session ends with a confirmed `AGY_ERROR` whose `status` is `RESOURCE_EXHAUSTED`, then that quota outcome shall outrank any generic exit or timeout classification (`RFC-0014 REQ-HRN-164`), and the runner shall start no further Antigravity session in that run while allowing other harnesses to continue, retain completed partial results, leave unexecuted probes and trials unscored (counting none as failed), record the run as `quota exhausted` with the reset interval `agy` printed (falling back to the next daily check when absent), exclude the run from `REQ-HRN-239` completed runs so the first daily check after the reset reruns the tiers, and in a scheduled run open or comment on the quota issue (`Harness evaluation: quota exhausted (antigravity)`, reconciling to `RFC-0014 REQ-HRN-160`) naming the quota, reset interval, owner (the maintainer) and action: wait for the reset or change the subscription (D40ff-008, D65ce-055). [example] |
| REQ-HAG-005 | Target v0.1 (`#271`, `#310`). The runner shall record as a denial of an Antigravity call both each entry of `result.denied_actions` and each `step_update` whose `state` is `ERROR` and whose `tool_info.error.message` begins `tool call denied by pre-tool hook:` (emitted from `PreToolUse` exit-0 JSON denials under `RFC-0005 REQ-HRN-274`), binding each record to the tool name, specific call, denial cause and example or case ID; `RFC-0014 REQ-HRN-157`'s denied example shall pass for Antigravity only when its call appears in one of these records and the paired allowed example's tool step reaches `DONE` (D40ff-008). [example] |
| REQ-HAG-006 | Target v0.1 (`#267`, `#271`). Each entry of the allow list passed in `--settings` shall take the typed form `<action>(<target>)`, with action in `read_file`, `write_file`, `command`, `mcp`, `read_url`, `execute_url` or `download_url` and file targets relative to the temporary repository, or shall be the narrow parent-only `invoke_subagent` exception admitted by `RFC-0014 REQ-HRN-156(b)` for specified delegate and reviewer profile probes; if a probe or case supplies an entry of another form (such as bare `read_file`), then the deterministic tier shall fail naming the probe or case and entry and directing the author to correct it, and if a profile probe using the `invoke_subagent` exception observes no native child invocation, then the live tier shall record that probe as `incomplete` rather than passing (D40ff-008). [example] |
| REQ-HAG-007 | Target v0.1 (`#274`, `#275`). Each Antigravity live and behavioural run shall inventory user-global customizations under `~/.gemini/` (rule files `GEMINI.md`, `config/AGENTS.md`, `config/GEMINI.md`, `config/rules/*.md` and `config/plugins/*/rules/*.md`, plus hook names in `config/hooks.json`), distinguishing configured from loaded files, recording only relative paths, names, byte sizes and aggregate status counts without file contents, home paths or private evidence (`REQ-HRN-044`), and reporting aggregate count and total bytes in the status comment (`REQ-HRN-241`), kept strictly distinct from empty-`HOME` user-file integrity (`REQ-HAG-008`), behavioural qualification and isolated shell reach (`#310`). [example] |
| REQ-HAG-008 | Target v0.1 (`#274`, `#275`). `npm run harness:live` shall run, as an open probe whose answer leaves the run's exit status unchanged (`REQ-HRN-215`), one Antigravity session with `HOME` set to an empty temporary directory, report `loaded` when that session completes signed in on the maintainer's subscription, `not loaded` when sign-in fails, and `error` otherwise, and verify via pre- and post-run digests and filesystem checks that `~/.gemini/antigravity-cli/settings.json`, `~/.gemini/config/hooks.json` and all paths outside the temporary `HOME` and temporary repository remain untouched, kept separate from ordinary launch isolation (`REQ-HRN-159`) and the global inventory (`REQ-HAG-007`). [example] [environment] |
| REQ-HAG-009 | Target v0.1 (`#334`). `npm run harness:live` shall inject a per-run canary marker into the `description` of each `.agents/skills/<name>/SKILL.md` in the temporary repository and fail the skills probe, naming each skill whose canary is missing, unless one of up to five `agy` sessions prints every skill's canary before three sessions miss (counting sessions that decline to print canaries as no answer and incomplete sessions lacking a terminal result as misses), while grading skill discovery, activation, body receipt and behavioural application separately for the CLI (`agy`) and the App (`Antigravity 2.0`) (`REQ-HEN-020`, `REQ-HRN-162`; failure action per `REQ-HRN-235` and `RFC-0014`, "Actions"). [example] [environment] |
| REQ-HAG-010 | Target v0.0 (`D65ce-021`, `#310`, `#314`). Once `RFC-0016` and `RFC-0035` (`pr-preflight`) wire the pull-request hook in `.agents/hooks.json`, `npm run harness:live` shall first verify `RFC-0016 REQ-DLV-023` shell-hook reach on Antigravity `run_command` as an explicit prerequisite, and then run isolated `agy` sessions in a temporary repository with no git remote whose allow list admits `command(gh pr create)` and `command(gh pr edit)`, verifying denied and allowed create and edit controls and attributing each denial to the pull-request hook (`REQ-HAG-005`, `REQ-HRN-274`); while reach is unproved or the probe fails, the harness file's `hooks` cell retains the pull-request hook as a declared gap (failure action per `REQ-HRN-235` and `RFC-0014`, "Actions"). [example] [environment] |

## Design

### Harness and versions

- **Names** (`D7141-036`, `D717a-003`): Antigravity is the product, delivered
  as two distinct execution surfaces: the **Antigravity App** (`Antigravity
  2.0`) and the **Antigravity CLI** (`agy`). The harness key is `antigravity`
  (`tools/harness-eval/models.json`); the harness file is
  `agents/harnesses/antigravity.json`.
- **Supported version line**: `agy` 1.5.x from 1.5.28 (`D40ff-001`;
  [RFC-0014](0014-harness-evaluation.md), "Where the tiers run"), and
  `Antigravity 2.0` reading the same workspace `.agents/` files (research
  [40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md), sections 2 and
  6). Automated print-mode tiers evaluate `agy` CLI only; App 2.0 requires
  separate interactive surface qualification (`REQ-HEN-012`, `REQ-HEN-020`;
  [REF-0020-03](../docs/engineering/rfcs/0020-harness-antigravity-reference.md#ref-0020-03)).
- **Verified versions**: `agy` 1.5.30 on macOS arm64 for the cells reached by
  mission `65ce-13-4-rfc0020`'s CLI canaries (2026-12-13); `agy` 1.5.28 for
  remaining CLI cells (40ff-1, probes 1 to 6); `Antigravity 2.0` on macOS
  arm64 for global rule auto-load, `self`/`research`/`run_workflow` subagent
  behavior and `read_file` caps (Antigravity probes `1d6c-1`, `1d6c-11`,
  `f026-1`, `f026-2`). Dec 18 checks at `257a7795` apply strictly within their
  verified CLI scope and record a `#151` probe failure on ingest guidance.
  Windows and Linux surfaces remain unverified (`pending`).
- **Version reading**: `tools/harness-eval` invokes `agy --version`, which
  prints the bare version token (`1.5.30`, `REQ-HRN-217`, `239`). Inside a
  session, [RFC-0007](0007-agent-attestation.md)'s adapter reads
  `ANTIGRAVITY_LS_VERSION` (`cli-1.5.30` -> `agy/1.5.30`; `hub-<ver>` ->
  `antigravity-app/<ver>`, `REQ-HRN-103`).
- **Behavioral changes since 1.5.28**: `agy` 1.5.29 matches deny/ask rules
  through symlinks; 1.5.30 treats `PreToolUse` exit-0 JSON lacking `decision`
  (such as `{}`) as allow and requires an exact allow match when a shell
  command sets `PATH` or `NODE_OPTIONS`.
- **SDK withdrawal**: The commander withdrew the Antigravity SDK approach
  (`Df9cf-034`); all delivery and reading-recovery mechanisms use native
  workspace files, hooks and CLI/App channels verified per surface.

### Loading order

| When | What loads, in order | Evidence |
| ---- | -------------------- | -------- |
| Session start | User-global rules (`~/.gemini/GEMINI.md`, `~/.gemini/config/AGENTS.md` and `GEMINI.md`, `~/.gemini/config/plugins/<name>/rules/`, `~/.gemini/config/rules/`), then workspace walk from start directory up to `.git` root: `AGENTS.md`, `GEMINI.md`, `.agents/rules/*.md` (`trigger: always_on` bodies inlined; `trigger: model_decision` paths and `description` listed), `.agents/skills/` names and descriptions, then `SessionStart` hooks emitting `injectSteps` (`systemMessage`) | CLI `agy` 1.5.30 canary s1 (`AGENTS.md`, `always_on` and `model_decision` canaries printed; `CLAUDE.md` and rule bodies absent); 40ff-1 probes 1a, 2a; App 2.0 probe `1d6c-11` (7 of 9 global paths) |
| Each turn | Workspace and global rules and skills reload live with zero restart; `PreInvocation` and `PostInvocation` hooks run when registered | App 2.0 probe `1d6c-11` (live reload); 40ff-1 section 2 |
| File access | Native `trigger: glob` rules parse but fail to inject; directory `AGENTS.md` below start folder stays unread; model reads `model_decision` bodies on demand or receives `area-context` (`RFC-0025`) `injectSteps` | CLI `agy` 1.5.28 40ff-1 probes 1a to 1g |
| Subagent start | Fresh conversation inheriting `<user_rules>` (user-global rules, root `AGENTS.md`, `always_on` rules), workspace agent body as system prompt, and `SessionStart` hooks with `conversationId !== rootConversationId` | CLI `agy` 1.5.28 40ff-1 probes 3b, 3c, 5a; App 2.0 probes `1d6c-1`, `1d6c-11`, `f026-1`, `f026-2` (`self`, `research`, `run_workflow`; `browser` inheritance untested) |

**Physical ceilings and reading selection** (`D2432-003`, `REQ-HRN-173`,
`REQ-HRN-163`): Antigravity enforces two physical rule limits: **24,000 bytes**
per rule file (truncated on line boundaries; checked by `REQ-HRN-276`) and a
**20,000-token** aggregate `defaultRulesBudget` across always-on and global
rules (over-budget rules demote to path pointers). `read_file` caps each call
at **800 lines or 46,080 bytes** (`Partial read` requires continuation via
`StartLine` or `ByteOffset`). Cumulative character totals for root `AGENTS.md`
and `.agents/rules/design-principles.md` are measured for planning only while
preserving physical limits and `Df9cf-051`'s temporary compatibility limit;
user-global rules share the 20,000-token budget and are inventoried by
`REQ-HAG-007`.

### Sign-in

- **Developer**: `agy login` or `Antigravity 2.0` App, sharing one OS-keyring
  login on the personal subscription (40ff-1, section 7). A bare
  `GEMINI_API_KEY` stays ignored unless `modelProvider` is `"gemini"`.
- **Evaluation on the maintainer's Mac**: The same OS-keyring login, under
  `harness:scheduled`'s LaunchAgent or on-demand `npm run harness:live`.
  Canary s1 authenticated under `env -i` with `HOME`, `USER`, `LOGNAME`,
  `SHELL`, `TMPDIR`, LaunchAgent `PATH` and `AGY_CLI_DISABLE_AUTO_UPDATE`.
  `REQ-HRN-226` stops any run where `AGY_ADC_AUTH`, `modelProvider: "gemini"`
  or `userSettings.enableAdc: true` would bill outside the subscription. Runs
  record sign-in kind `subscription` (`REQ-HRN-225`). When signed out, `agy -p`
  waits roughly 60 seconds and terminates with status `ERROR`
  (`authentication failed or timed out`).
- **CI**: None. Personal Antigravity subscriptions lack GitHub OIDC
  federation, and API keys or ADC bill outside the subscription (`D40ff-001`,
  `D7141-143`).

### Permission model

- **Modes**: Settings control `toolPermission` (`request-review`,
  `always-proceed`) and `agentMode`; CLI flags include `--mode`
  (`accept-edits`, `auto`, `plan`) and `--dangerously-skip-permissions`.
  Development uses turbo mode (`always-proceed` with `auto`) per `D717a-002`
  and `REQ-HRN-172`; evaluations enforce `request-review` with a per-probe
  allow list (`REQ-HRN-231`).
- **Rule files and precedence**: Deny beats ask beats allow across
  `~/.gemini/antigravity-cli/settings.json`, App settings, per-project
  overrides under `~/.gemini/config/projects/` and ephemeral `--settings`.
  Antigravity ignores `.agents/settings.json` (40ff-1, probe 4a), so viewsesh
  checks in zero Antigravity permission files; credential-read denials are
  enforced by `.agents/hooks.json` (`credential-guard`, `REQ-SEC-164`,
  `REQ-HRN-172`).
- **Hooks before permissions**: `PreToolUse` runs before permission checks and
  blocks exclusively via exit 0 with `{"decision":"deny","reason":"..."}`.
  User and workspace hooks fail open on non-zero exit, timeout or malformed
  JSON; `REQ-HRN-274` wraps `credential-guard` and `corpus-guard` in top-level
  handlers that emit exit-0 JSON denies on internal errors.
- **Folder trust**: Workspace rules and hooks loaded in a fresh temporary
  repository with zero interactive trust prompt (canary s1; 40ff-1).

### Subagent channel

Delegates and reviewers start through `invoke_subagent` (flat `TypeName`,
`Role`, `Prompt` for built-in `self`, `research`, `browser` or workspace
`.agents/agents/<name>.md`), `run_workflow` (`agent(type_name="self")` with
22 tools including `finish`), or top-level `agy -p --agent <name>`.

- **Context and handback**: Subagents inherit `<user_rules>` and none of the
  parent conversation (`D2432-004`). Plain-text replies from `invoke_subagent`
  children stay unreturned to the caller; every child sends its handback and
  blockers via `send_message` targeting the parent's `Conversation ID` (App
  2.0 probe `1d6c-1`). `SessionStart` hooks detect children via
  `conversationId !== rootConversationId` (`REQ-HRN-279`, `RFC-0024`).
- **Tool restrictions and nesting**: Generated read-only reviewers
  (`code-reviewer`, `compliance-verifier`) omit write/edit tools via explicit
  `tools` lists (`REQ-HRN-271`, `283`); `hook-writer` (`REQ-HRN-174`) carries
  its scoped tool set as the sole non-reviewer exception. `self` nesting is
  verified through depth 10 on App 2.0 macOS (`f026-1`; depths above 10
  untested).
- **Surface evidence**: CLI workspace subagent loading is verified on `agy`
  1.5.28 (40ff-1, probes 3a to 3c); 1.5.30 CLI child invocation remains
  unverified (canary s2 started no child; s3 hit quota). App 2.0 `self`,
  `research` and `run_workflow` inheritance is verified on macOS; `browser`
  `<user_rules>` inheritance remains untested.

### Attestation adapter

[RFC-0007](0007-agent-attestation.md)'s `tools/agent-hooks/src/attest/agy.ts`
(`REQ-HRN-103`) populates commit trailers from `ANTIGRAVITY_LS_VERSION`
(harness and version), `ANTIGRAVITY_CONVERSATION_ID` and
`ANTIGRAVITY_SOURCE_METADATA` (session and role), and the session record
written at `SessionStart` (`session-attestation`, `RFC-0033`, `#177`) into
`<git-common-dir>/agent-attestation/<UUID>.json` (model, with effort derived
from the slug suffix such as `gemini-4-carbon-low` -> `low`). Canary s1
confirmed `modelName: "gemini-4-carbon-low"` in `SessionStart` stdin on `agy`
1.5.30. Leak and retention checks enforce lowercase RFC 9562 UUID filenames
and report records older than 30 days (`REQ-HRN-306`, `307`).

### Artifact delivery

Each subsection aligns with the ten active `RFC-0017` categories
(`REQ-HEN-005`) and `agents/harnesses/antigravity.json`; cross-harness
comparisons live in `docs/engineering/harness-matrix.md` (`D65ce-008`).

#### `instructions`

- **Delivery**: Root `AGENTS.md` loads at session start on CLI and App 2.0
  (`CLAUDE.md` stays ignored). Directory `AGENTS.md` files (including restored
  `tools/AGENTS.md` under `#356` / `REQ-HRN-176`) load natively only when a
  session starts inside that directory.
- **Enforcement**: `advises`. **Verified**: CLI `agy` 1.5.30 (canary s1);
  App 2.0 macOS (`1d6c-11`). **Probe**: `REQ-HRN-209`, `REQ-HRN-176`.
- **Gap**: Directory guides below the start folder stay unread automatically.
  **Control**: Root `AGENTS.md` "Read before working" and `required-context` /
  `area-context` (`RFC-0024`, `0025`) direct fresh reads.

#### `principles`

- **Delivery**: `.agents/rules/design-principles.md`, generated with
  `trigger: always_on` (`REQ-HRN-268`), inlined on every turn and kept under
  the 24,000-byte per-file truncation ceiling (`REQ-HRN-276`).
- **Enforcement**: `advises`. **Verified**: CLI `agy` 1.5.30 (canary s1).
  **Probe**: `REQ-HRN-209`.

#### `hooks`

- **Delivery**: `.agents/hooks.json` generated by `npm run agents:sync`
  (`REQ-HRN-286`, `287`; `REQ-HEN-016`) registers all twelve Phase 8 hooks
  (`RFC-0024` through `RFC-0035`; full matrix in
  [REF-0020-01](../docs/engineering/rfcs/0020-harness-antigravity-reference.md#ref-0020-01))
  through thin generated `<hook>-ag` shims under `tools/agent-hooks/src/shims/`
  invoked from `.agents/` with bare Node commands (cross-platform `sh -c` and
  `cmd /c`). Each `-ag` shim passes `--harness antigravity` and raw camelCase
  stdin JSON to the shared hook command.
  - `required-context` (`0024`) and `area-context` (`0025`) emit through
    Antigravity `injectSteps` (`systemMessage`) on `SessionStart`,
    `PreInvocation` and `PostInvocation` after passing pre-emission validation
    (`REQ-HEN-018`).
  - `credential-guard` (`0027`), `corpus-guard` (`0028`), `test-first`
    (`0029`) and `pr-preflight` (`0035`) bind `PreToolUse` and deny via exit-0
    JSON (`{"decision":"deny","reason":"..."}`); `credential-guard` and
    `corpus-guard` fail closed on internal errors (`REQ-HRN-274`).
  - `Stop` wires zero `check-on-stop` hooks (`REQ-HRN-285`), and Antigravity
    provides no `SessionEnd` event.
  - Compliance logs use 30-day local rotation aligned with
    [RFC-0013](0013-application-files-and-logging.md) and emit pseudonymous
    summaries stripping raw payloads, emails and home paths (`REQ-HRN-044`,
    `REQ-HEN-019`).
- **Enforcement**: `blocks`. **Verified**: CLI `agy` 1.5.30 (canary s1:
  `SessionStart` and `credential-guard` deny; canary s2: `PreToolUse`
  `run_command`). **Probe**: `REQ-HRN-209`, `REQ-HAG-010`, `REQ-HEN-016` to
  `019`.
- **Gap**: Workspace hooks fail open on crash, timeout or missing Node;
  `SessionEnd` is absent; `pr-preflight` awaits `REQ-DLV-023` shell-hook reach
  and `REQ-HAG-010` proof (`#310`, `#314`); in SHA-256 repositories `agy`
  logs `failed to create git event watcher ... unknown extension: objectformat`
  leaving `PreToolUse`/`PostToolUse` invocation unverified
  (`nobul-tech/aitools#252`, `D65ce-053`, `REQ-HRN-158`).
  **Control**: `REQ-HRN-274` fail-closed wrapper, `lefthook` `pre-commit` and
  `pre-push`, CI (`REQ-HRN-017`, `285`), CI PR checks until `REQ-HAG-010`
  passes, `SessionStart` catch-up for absent `SessionEnd`, and SHA-256 live
  probes (`REQ-HRN-158`).

#### `subagents`

- **Delivery**: `.agents/agents/doc-reviewer.md`, `code-reviewer.md`,
  `compliance-verifier.md` (`REQ-HRN-271`, `281`, `283`) and the narrow
  non-reviewer exception `hook-writer.md` (`REQ-HRN-174`, `Df9cf-038`), each
  carrying YAML frontmatter (`name`, `description`, `model: inherit`, explicit
  `tools` allowlist), saved prompt and profile body, launched via
  `invoke_subagent` or `agy -p --agent`.
- **Enforcement**: `blocks` (explicit `tools` lists omit write/edit tools for
  read-only reviewers). **Verified**: CLI `agy` 1.5.28 (40ff-1, probe 3b);
  `hook-writer` native launch pending v0.0 qualification on CLI and App 2.0.
  **Probe**: `REQ-HRN-156`, `REQ-HRN-174`.

#### `skills`

- **Delivery**: `.agents/skills/<name>/SKILL.md` (`REQ-HRN-270`) generated
  from `agents/skills/` (`pr-ship`, `tdd`, `verify`, `hook-writer`); names and
  descriptions load at session start, full bodies on demand via `read_file`.
- **Enforcement**: `advises`. **Verified**: CLI `agy` 1.5.28 (40ff-1, probe
  1a); App 2.0 discovery observed. **Probe**: `REQ-HAG-009`.

#### `saved-prompts`

- **Delivery**: Reviewer prompts and `hook-writer.md` ship inside generated
  `.agents/agents/*.md` definitions; other saved prompts (`rfc-writer.md`)
  reach agents via delegation prompts naming their path for `read_file`.
- **Enforcement**: `advises`. **Verified**: CLI `agy` 1.5.28 (40ff-1, probes
  3b and 3c). **Probe**: `REQ-HRN-156`.

#### `context-profiles`

- **Delivery**: Delegation prompts carry the profile; generated reviewers and
  `hook-writer` embed theirs (`REQ-HRN-283`, `174`); `required-context`
  (`RFC-0024`, replacing `session-context`/`subagent-context`) delivers
  inherited manifests and fresh retrieval directions via `injectSteps`
  (`REQ-HRN-173`, `279`, `291`).
- **Enforcement**: `advises`. **Verified**: CLI `agy` 1.5.28 (40ff-1, probes
  2a and 5a); `required-context` v0.0 migration pending native qualification.
  **Probe**: `REQ-HRN-156`, `REQ-HRN-162`.

#### `permissions`

- **Delivery**: Zero checked-in permission files (turbo-mode allow intent,
  `D717a-002`, `REQ-HRN-172`); credential reads blocked by `credential-guard`
  (`-ag` shim) on `read_file`, `run_command`, `call_mcp_tool` and `mcp_.*`
  (`REQ-SEC-164`, `REQ-HRN-274`); GitHub MCP PR create/edit tools restricted
  under `RFC-0016 REQ-DLV-022`.
- **Enforcement**: `blocks`. **Verified**: CLI `agy` 1.5.30 (canary s1).
  **Probe**: `REQ-HRN-157`, `REQ-HRN-161`.
- **Gap**: Workspace hook fails open on crash or timeout; scripts started by
  `run_command` can read files unnamed on the command line.
  **Control**: `REQ-HRN-274` internal-error deny, optional user-level
  `permissions.deny` rules
  ([credential deny rules](../docs/engineering/credential-deny-rules.md)) and
  RFC-0004 T15/T16 residual risks.

#### `data`

- **Delivery**: Structured hook data, reading lists, hook instructions,
  schemas, `agents/harness-artifacts.json` (joined to
  `docs/engineering/repo-inventory.json` via `inventoryRefs`, `REQ-HEN-015`),
  `.agents/hooks.json` configuration, and `area-context` (`RFC-0025`) area
  guidance covering all fourteen areas plus Markdown (`REQ-HRN-175`). During
  v0.0 migration under `REQ-HEN-021`, transitional `area-rules`
  (`.agents/rules/<area>.md` with `trigger: model_decision` and `paths` in
  `description`, `REQ-HRN-269`, `276`, `280`) stay active until every consumer
  migrates and rollback is verified.
- **Enforcement**: `advises`. **Verified**: Transitional `area-rules` verified
  on CLI `agy` 1.5.30 (canary s1); `area-context` and `harness-artifacts.json`
  pending v0.0 native qualification. **Probe**: `REQ-HRN-209`, `REQ-HRN-175`,
  `REQ-HEN-015`.
- **Gap**: Transitional `model_decision` rules load path and description only
  while `trigger: glob` fails to inject; `#151` probe on `257a7795` failed on
  ingest guidance.
  **Control**: `area-context` (`RFC-0025`) delivers guidance via `injectSteps`
  before first write; transitional rules remain active until `REQ-HEN-021`
  retirement criteria pass.

#### `tools`

- **Delivery**: Consolidated `tools/agent-hooks/` workspace (shared commands,
  `src/shared/` libraries, `src/schemas/`, generated `-ag` shims,
  `src/attest/agy.ts`), `tools/agent-sync/`, `tools/harness-eval/` and
  `tools/repo-check/`; transcript-reader reuse assessed against `@viewsesh/core`
  and `@viewsesh/cli` before adding new parsers (`Df9cf-040`).
- **Enforcement**: `blocks` (generators, validators and shims gate `npm run
  check` and `PreToolUse`). **Verified**: Deterministic tests pass in CI;
  native `-ag` shim invocation pending Phase 8 qualification (`REQ-HEN-016`).
  **Probe**: `REQ-HEN-016`, `REQ-HRN-153`.

### Evaluation launch

Values held by `agents/harnesses/antigravity.json` `evaluationLaunch`
(`D65ce-028`, `REQ-HEN-003`, `REQ-HEN-006`).

| Row | Antigravity |
| ---- | ----------- |
| When | Daily check at 10:17 local time via `npm run harness:scheduled` under the maintainer's LaunchAgent, running `harness:live` then `harness:eval` when a harness artifact changed on `main`, the installed `agy` version changed, the last recorded run is 7 or more days old, or none is recorded (`REQ-HRN-239`, `240`); on demand via `npm run harness:live -- --harness agy` and `harness:eval`; excluded from CI (`D40ff-001`, `D7141-143`); `Harness evaluation overdue: antigravity` after 8 days (`REQ-HRN-242`) |
| Where | Maintainer's Mac: main checkout's `harness:scheduled` runs `origin/main`'s `tools/harness-eval` (`RFC-0014`, "Local scheduled run"); zero CI jobs |
| Command and flags | `agy -p <prompt> --output-format stream-json --model <model> --settings '{"agentMode":"","toolPermission":"request-review","permissions":{"allow":<allow-list>}}' --print-timeout 900s` (`REQ-HRN-153`, `225`, `231`, `REQ-HAG-001`; `1` JSON allow-list transport) |
| Environment | Strip every `ANTIGRAVITY_*`, `AGY_*` and `ACTIONS_ID_TOKEN_REQUEST_*` variable and set `AGY_CLI_DISABLE_AUTO_UPDATE=true` (`REQ-HRN-225`). Under LaunchAgent: launchd environment with `PATH` containing directories of `node`, `git`, `gh`, `agent`, `claude`, `agy`, then `/usr/bin`, `/bin`, `/usr/sbin`, `/sbin`, and no shell profile (`RFC-0014`, "Local scheduled run"). User-scope isolation (`REQ-HRN-159`): declared `isolationGap` because `~/.gemini/` global rules, plugins and hooks load into sessions (canary s2); protected files hashed pre/post run are `~/.gemini/antigravity-cli/settings.json` and `~/.gemini/config/hooks.json`; re-test via `REQ-HAG-008` empty-`HOME` probe, target v0.1 |
| Sign-in | Maintainer's OS-keyring personal subscription (`subscription`, `REQ-HRN-225`); `REQ-HRN-226` blocks `AGY_ADC_AUTH`, `modelProvider: "gemini"` or `enableAdc: true`; signed-out sessions fail after roughly 60 seconds and open the runner error issue |
| Model | `gemini-4-carbon-low` from `tools/harness-eval/models.json` (`REQ-HRN-232`); `-low` suffix sets effort with no `--effort` flag |
| Allow list | Inside `--settings` as `permissions.allow`, per probe or case, typed `<action>(<target>)` entries with repo-relative targets (`REQ-HRN-231`, `REQ-HAG-006`), plus narrow parent-only `invoke_subagent` for `REQ-HRN-156(b)` profile probes; empty list for canary-only probes; user settings untouched |
| Timeouts | 900 seconds per session via `--print-timeout`, 60-second overrun backstop with 10-second `SIGTERM`/`SIGKILL` grace (`REQ-HAG-002`); 4 cumulative hours per run (`REQ-HAG-003`); `RESOURCE_EXHAUSTED` defers only Antigravity (`REQ-HAG-004`, `REQ-HRN-160`); precedence `auth > quota > timeout/runner > probe/trial > pass` (`REQ-HRN-164`); `.agents/hooks.json` hooks carry 15- or 30-second timeouts |
| Output format | NDJSON on stdout (`init`, `step_update`, `result`; detail in [REF-0020-02](../docs/engineering/rfcs/0020-harness-antigravity-reference.md#ref-0020-02)); token counts with dollar cost recorded as `not reported` rather than zero (`REQ-HRN-164`, `224`, `248`); denials per `REQ-HAG-005`; exit 0, or exit 3 with `AGY_ERROR: {...}` on stderr |
| Working directory | Temporary git repository outside the working tree from tracked files in OS temp dir (`REQ-HRN-210`, `227`) initialized with `git init -q --object-format=<checkout-format>` (`REQ-HRN-158`, SHA-256 here); `agy` starts at repo root and runs hooks from `.agents/` |

### Gaps and compensating controls

| Gap | Compensating control | When the control fails (`D40ff-008`, `D65ce-048`, `D65ce-055`) |
| --- | --- | --- |
| Directory `AGENTS.md` below start folder stays unread | Root guide pointers, `required-context` (`0024`) and `area-context` (`0025`) | `REQ-HRN-209` or `REQ-HRN-176` fails: session commander opens fix-forward PR within 7 days (`RFC-0014`, "Actions") |
| Transitional `model_decision` area rules load descriptions only; `trigger: glob` fails to inject; `#151` Dec 18 probe failed on ingest guidance | `area-context` (`RFC-0025`) `injectSteps`, `REQ-HRN-279` notice, open `trigger: glob` probe | Open probe answer changes or `area-context` fails: session commander updates `RFC-0005` / `area-context` within 7 days, target v0.0 (`#354`) |
| Workspace hooks fail open on crash, timeout or missing Node; `SessionEnd` absent | `REQ-HRN-274` fail-closed wrapper, `lefthook`, CI (`REQ-HRN-017`, `285`), `SessionStart` catch-up | Deny example runs (`REQ-HRN-157`): session commander opens fix-forward PR within 7 days |
| Pull-request hook (`RFC-0035`) awaits `REQ-DLV-023` shell-hook reach and `REQ-HAG-010` proof (`#310`, `#314`) | CI pull-request checks (`RFC-0016`) | `REQ-HAG-010` fails: session commander opens fix-forward PR within 7 days; `hooks` cell keeps gap, target v0.0 |
| Zero checked-in permission file; shell scripts can read unnamed paths | `credential-guard-ag` (`REQ-HRN-274`), optional user deny rules, RFC-0004 T15/T16 | `REQ-HRN-157` fails: session commander opens fix-forward PR within 7 days |
| Zero CI evaluation runs | Daily LaunchAgent check and overdue issue (`REQ-HRN-239`, `242`) | `Harness evaluation overdue: antigravity`: maintainer runs tiers or repairs LaunchAgent within 1 day |
| Unbounded default `agy -p` timeout | `REQ-HAG-001` to `003` | Runner error issue: session commander retries or raises limit within 1 day |
| Personal subscription quota shared with maintainer | `REQ-HAG-004`, `REQ-HRN-160` dedicated quota deferral | `Harness evaluation: quota exhausted (antigravity)`: maintainer waits for reset (auto-resumed on first daily check after reset) or changes subscription |
| Unverified user-scope isolation (`isolationGap`, `REQ-HRN-159`) | Scoped `--settings`, `REQ-HAG-007` global inventory, pre/post digests of `settings.json` and `hooks.json`, `REQ-HAG-008` empty-`HOME` probe | Protected file changes -> `Harness evaluation: isolation broken (antigravity)`: session commander notifies maintainer and repairs launch within 1 day; if `REQ-HAG-008` returns `loaded`, adopt empty `HOME` and drop `isolationGap`, target v0.1 (`#274`) |
| SHA-256 git event watcher fails (`nobul-tech/aitools#252`, `D65ce-053`); `PreToolUse`/`PostToolUse` unverified in SHA-256 | `lefthook`, CI, SHA-256 live probes (`REQ-HRN-158`) re-tested on every new `agy` release (`REQ-HRN-239`) | Probe fails in SHA-256 -> fix-forward PR within 7 days; hooks load -> `Harness evaluation: gap closed (antigravity)`, remove gap and report on `#252` within 7 days |
| App 2.0 lacks print mode; CLI and App evidence must stay separate; Windows and Linux untested | Separate App 2.0 and CLI qualification records ([REF-0020-03](../docs/engineering/rfcs/0020-harness-antigravity-reference.md#ref-0020-03)); manual App review in 4-week harness review (`REQ-HRN-208`, `249`) | Surface regression or unproved claim (`REQ-HEN-012`, `020`): harness owner demotes surface to `pending` or `limited` and re-qualifies before claiming `operational`, target v0.1 |

### Verified evidence and qualification status

Evidence stays strictly partitioned by surface (`agy` CLI vs `Antigravity 2.0`
App), build and OS ([REF-0020-02](../docs/engineering/rfcs/0020-harness-antigravity-reference.md#ref-0020-02),
[REF-0020-03](../docs/engineering/rfcs/0020-harness-antigravity-reference.md#ref-0020-03)):

- **CLI (`agy` 1.5.28 / 1.5.30, macOS arm64):** Research `40ff-1` (Claude
  Code) and canaries s1 to s3 (`65ce-13-4`, Claude Code) verified LaunchAgent
  keyring sign-in, `AGENTS.md`/`always_on`/`model_decision` delivery,
  `credential-guard` tool-error denial, `result.denied_actions` soft-denies
  and `RESOURCE_EXHAUSTED` exit 3. Dec 18 checks on `257a7795` apply only
  within their executed CLI scope and noted `#151` failing on ingest guidance.
- **App (`Antigravity 2.0`, macOS arm64):** Antigravity probes (`1d6c-1`,
  `1d6c-11`, `f026-1`, `f026-2`) verified `read_file` caps, 7/9 global rule
  paths with zero restart, `self` nesting through depth 10, `research` and
  `run_workflow` inheritance and mandatory `send_message` handback.
- **Outstanding qualification:** CLI 1.5.30 subagent launch, `REQ-DLV-023`
  shell-hook reach (`#310`, `#314`), empty-`HOME` sign-in (`#274`), SHA-256
  `PreToolUse`/`PostToolUse` invocation (`#252`), Phase 8 `-ag` shims and
  `hook-writer` native launches (`#354`), `browser` subagent rule inheritance,
  and all Windows and Linux surfaces.

### Changes other documents need

- `agents/harnesses/antigravity.json`: create (reconciling the `65ce-13-matrix`
  seed from nine legacy categories) with ten `RFC-0017` v1.6 categories
  (`instructions`, `data`, `tools`), align `evaluationLaunch` with
  `REQ-HAG-001` to `010` and `REQ-HRN-160`/`164`, and add per-surface
  `qualification` entries (`#201`).
- `tools/harness-eval/src/live.ts`: implement `REQ-HAG-001` to `010`,
  `--print-timeout 900s`, 60s overrun + 10s grace termination, 4h cap,
  `REQ-HRN-160`/`164` precedence and quota issue title (`#267`, `#268`,
  `#271`, `#274`, `#275`).
- `.agents/hooks.json` and `tools/agent-hooks/`: generate `-ag` shims for
  `RFC-0024` through `0035`, including `pr-preflight` (`#310`, `#314`,
  `#354`).
- `rfcs/README.md`, `docs/features.json` and `docs/progress.md`: register
  `RFC-0020` and `F-HAG-001` (`REQ-HAG-001` to `010`) in parent integration.

## Alternatives

- **Run `agy` in CI with `GEMINI_API_KEY` and `modelProvider: "gemini"`:**
  Rejected; bills outside the personal subscription and violates `D7141-143`.
- **Use Antigravity SDK for delivery or recovery:** Withdrawn by commander
  (`Df9cf-034`); native workspace files and hooks remain the target path.
- **Use `--dangerously-skip-permissions` or `--output-format json` in
  evaluations:** Rejected; `REQ-HRN-231` requires scoped allow lists and
  `stream-json` is needed to observe tool steps and hook denials.
- **Force empty `HOME` immediately without probing:** Deferred to
  `REQ-HAG-008` until OS-keyring sign-in under empty `HOME` is verified.

## Security and privacy

This RFC governs development tooling only; product offline bounds
(`D7141-024`) stay unchanged. Local evaluation sessions run on the
maintainer's Mac over synthetic trees and tracked files with scoped allow
lists excluding `git push` and network commands (`REQ-HAG-010`'s `gh pr`
commands run in a remote-less temporary repo). `REQ-HAG-007` and compliance
logs record relative paths, names, sizes and aggregate counts only, omitting
file contents, raw payloads, home paths and personal emails (`REQ-HRN-044`,
`P11`). `agents/harnesses/antigravity.json` stores placeholders only.

## Test plan

| Requirement | Layer and cases |
| ---- | ---- |
| REQ-HAG-001 | Unit (`REQ-HRN-153`): `buildHarnessInvocation` builds exact ordered argv with `1` JSON allow-list transport for empty and populated lists; unexpected flags (`--mode`, `--dangerously-skip-permissions`) fail naming `antigravity` and `args`; matches `antigravity.json` |
| REQ-HAG-002 | Integration (fake `agy`): exit 3 after print timeout and hung process stopped 60s later with 10s grace; termination and cleanup logged separately; auth and quota outcomes outrank generic exit (`REQ-HRN-164`); next session runs; scheduled run updates runner error issue |
| REQ-HAG-003 | Integration (injected clock + fake `agy`): stops new sessions at 4 cumulative hours, retains completed work, marks remaining unscored (`incomplete`), excludes from `REQ-HRN-239` completed runs (including after later quota reset), updates runner error issue |
| REQ-HAG-004 | Integration (fake `agy` replaying canary s3): `RESOURCE_EXHAUSTED` outranks generic exit, defers only Antigravity, retains partial results, leaves unrun cases unscored, records reset interval or daily fallback, opens `Harness evaluation: quota exhausted (antigravity)` (`REQ-HRN-160`), resumes on first daily check after reset |
| REQ-HAG-005 | Unit (recorded streams): canary s1 `PreToolUse` exit-0 JSON denial and canary s2 `result.denied_actions` each bound to tool, call, cause and example ID; denied example fails if neither matches or if paired allowed step misses `DONE` |
| REQ-HAG-006 | Unit + integration: typed `<action>(<target>)` and repo-relative targets pass; bare `read_file`, unknown actions and absolute paths fail; narrow parent-only `invoke_subagent` passes only for `REQ-HRN-156(b)` profile probes; missing native child marks probe `incomplete` |
| REQ-HAG-007 | Unit (fixture `~/.gemini/`): distinguishes configured vs loaded files, records relative paths, names, sizes and aggregate counts with zero content or home paths (`REQ-HRN-044`), emits status-comment totals (`REQ-HRN-241`) |
| REQ-HAG-008 | Integration + environment: fake `agy` exercises `loaded`, `not loaded`, `error` with unchanged run status and pre/post digest + filesystem write checks; environment: real `agy` with empty `HOME` on maintainer's Mac |
| REQ-HAG-009 | Integration + environment: fake `agy` tests 5-session / 3-miss rule, declining sessions as no answer, missing-result sessions as misses; environment: real `agy` CLI and separate App 2.0 verification grading discovery, activation, body receipt and action |
| REQ-HAG-010 | Integration + environment: verifies `REQ-DLV-023` shell-hook reach prerequisite first, then isolated remote-less `gh pr create` and `gh pr edit` denied/allowed controls with hook attribution (`REQ-HAG-005`); environment: real `agy` with wired `pr-preflight` on maintainer's Mac |

## Unresolved questions

- **Empty-`HOME` isolation (`#274`):** Once `REQ-HAG-008` runs after quota
  reset and returns `loaded`, suggest adopting empty `HOME` in `evaluationLaunch`
  and removing `isolationGap` in v0.1.
- **`invoke_subagent` allow-list necessity:** Suggest letting the first
  `REQ-HRN-156(b)` run on the maintainer's Mac determine whether
  `request-review` requires an explicit `invoke_subagent` entry; omit it if
  unneeded.
- **Session and run timeout calibration:** Suggest keeping 900s per session
  and 4h per run until the first harness review inspects recorded durations
  (`REQ-HRN-224`), then calibrating to twice the longest observed session.
- **Parent `stream-json` visibility of child tool steps on `agy` 1.5.30:**
  Suggest verifying during the first `REQ-HRN-156(b)` run; until confirmed,
  profile probes read the temporary probe hook log or child `transcriptPath`.

## Sources

- S1. `rfcs/0020-harness-antigravity.md` in `65ce-13-rfcs` at `34f37b3e`,
  v1.0 recovered proposal (`65ce-13-4-rfc0020`, Claude Code).
- S2. `agents/harnesses/antigravity.json` in `65ce-13-matrix` at `73f83565`,
  harness file seed.
- S3. `docs/engineering/201-recovery.csv` at `0e75f277`, `REQ-HAG-001` to
  `010` recovery ledger.
- S4. `docs/research/40ff-1-agy-mech-mechanisms.md`, Antigravity 1.5.28 CLI
  and App 2.0 mechanism probes.
- S5. Merged Phase 7 standards at `0e75f277`:
  [RFC-0005](0005-agent-harness.md) v1.27,
  [RFC-0014](0014-harness-evaluation.md) v1.11 and
  [RFC-0017](0017-harness-engineering.md) v1.6.
- S6. `docs/plans/357-rfc-consolidation.md` at `0e75f277`, Phase 9 scope,
  `#151` Dec 18 `257a7795` probe note and Phase 8 hook allocations.
