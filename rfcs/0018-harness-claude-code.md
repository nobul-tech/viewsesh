# RFC-0018: Claude Code harness engineering

- Status: Proposed
- Created: 2026-12-13
- Authors: mission 65ce-13-2-rfc0018 for mission
  65ce-13-harness-engineering-rfcs (Claude Code), for the maintainer;
  recovered and reconciled in v1.1 by mission M6c72-001-rfc0018-claude-code
  for M8326-006-native-harnesses (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.1 (2026-12-21, mission M6c72-001-rfc0018-claude-code for
  M8326-006-native-harnesses): recovers v1.0 from `65ce-13-rfcs` (`34f37b3e`,
  crediting Claude Code session `65ce`, `D2882-013`) and reconciles it against
  merged Phase 7 (`RFC-0005` v1.27, `RFC-0014` v1.11, `RFC-0017` v1.6 at
  `0e75f277`) and Phase 8 hook specifications (`RFC-0024` to `0035`). Updates
  `### Artifact delivery` to all ten `RFC-0017` v1.6 categories
  (`instructions` replacing `guides`, `area-rules` transition under
  `REQ-HEN-021`/`REQ-HRN-175`, `hook-writer` under `REQ-HRN-174`,
  `REQ-HRN-171`/`172` and `REQ-DLV-022` permissions, `data` and `tools`). Maps
  all twelve Phase 8 hooks with `-cc` shims (`--harness claude-code`), native
  `additionalContext` delivery for `0024`/`0025`, `RFC-0033` session capture
  for `REQ-HCC-007`, and `RFC-0013` 30-day compliance log rotation. Reconciles
  `REQ-HCC-001` to `007` with `REQ-HRN-153`, `158` to `164` and
  `201-recovery.csv` while keeping `Status: Proposed` and one remaining design
  review round (`D7141-086`, `D8326-003`, `D8326-004`).

- v1.0 (2026-12-13, mission 65ce-13-2-rfc0018): first version, on
  [RFC-0017](0017-harness-engineering.md)'s template. Records how Claude Code
  delivers each of the nine artifact types, its loading order, sign-in,
  permission model, subagent channel and attestation adapter, the exact launch
  of its evaluation runs on the maintainer's Mac and in CI, and its gaps with
  their compensating controls; adds REQ-HCC-001 to 007 (D65ce-007, D65ce-008,
  D65ce-028). Mission 65ce-13-7-rfc-consistency aligned it with RFC-0005 v1.17
  and RFC-0014 v1.9: REQ-HRN-170 for REQ-HRN-282, the checkout's object format
  (REQ-HRN-158) and the named isolation (REQ-HRN-159); its second pass states
  each failure action as action, owner and target version, with no deadline
  (D65ce-048). Its third pass records mission 65ce-20's launch details: the
  probe hook in `.claude/settings.local.json`, the `ccprobe` repository and
  real `HOME`, the output buffer, the fixed prompts, and the per-invocation
  timeout as a code follow-up. Its fourth pass (review round 1): RFC-0014
  outcome and security actions in "Gaps and compensating controls" carry
  RFC-0014's deadlines and credential rotation is immediate (D65ce-055); the
  Explore, Plan and `web-fetch` row names its action and owner; the isolation
  of REQ-HRN-159 covers hooks and settings, and the user instructions that
  still load are the recorded gap; REQ-HCC-005, 006 and 007 take
  `[environment]` beside `[example]` (RFC-0000, "Proof tags"); the `live.ts`
  facts cite the code instead of a session file.

## Summary

This RFC specifies Claude Code's native harness engineering under
[RFC-0017](0017-harness-engineering.md): execution surfaces, loading order,
sign-in, permissions, subagent channel, attestation adapter, ten-category
artifact delivery (including all twelve Phase 8 hooks via `-cc` shims),
evaluation launch configuration, and gaps with compensating controls. Its
seven requirements (`REQ-HCC-001` to `007`) govern `claude -p` invocation
arguments and environment isolation, per-session and outer CI timeouts,
authentication-failure precedence, `InstructionsLoaded` probe logging, and
Claude Code commit attestation reconciled with `RFC-0033`.

## Motivation

Decisions `D65ce-007`, `D65ce-008` and `D65ce-028`
([decision log](../docs/decisions.md)) assign each supported harness one
engineering RFC, one machine-checked `agents/harnesses/<harness>.json` file,
and exact evaluation launch specifications feeding
`docs/engineering/harness-matrix.md`. Session `65ce` authored `RFC-0018` v1.0
(`34f37b3e`) and its matrix file (`73f83565`), which remained unmerged when
`#201` paused. Phase 7 (`RFC-0005` v1.27, `RFC-0014` v1.11, `RFC-0017` v1.6)
and Phase 8 (`RFC-0024` to `0035`) subsequently expanded the harness standard
to ten artifact categories, consolidated `-cc` hook shims, `D2432-003`
selection-before-measurement reading, seven-stage qualification (`Df9cf-035`),
and explicit outcome precedence (`REQ-HRN-160`, `164`).

Existing runner code (`tools/harness-eval/src/live.ts`) leaves five gaps that
this RFC resolves:

- `buildHarnessInvocation` omits `--include-hook-events`, `--setting-sources
  project,local`, `--strict-mcp-config`, `--no-session-persistence`, and a
  per-process timeout, allowing stalled sessions to block runs and user
  settings, hooks or MCP servers to leak into Mac probes.
- Without `--include-hook-events`, `stream-json` omits `SubagentStart` hook
  events (`RFC-0014 REQ-HRN-214`, `245`), while `InstructionsLoaded` fires
  asynchronously and requires a dedicated probe log (`REQ-HCC-006`).
- Expired sign-in runs (such as the 2026-12-13 `2.1.346` runs, `#151`) scored
  every probe as a probe failure instead of halting with one auth finding
  (`REQ-HCC-004`).
- `RFC-0007` lacks a Claude Code attestation adapter and `commit-msg` hook
  wired to `RFC-0033` session capture (`REQ-HCC-007`, `#161`, `#177`).
- All twelve Phase 8 hooks (`RFC-0024` to `0035`) require explicit Claude Code
  event bindings, `-cc` shim invocations, output channels and compliance log
  retention aligned with `RFC-0013` and `REQ-HRN-044`.

Governing decisions: `D7141-019`, `036`, `052`, `124`, `142`, `143`, `152`;
`D40ff-001`, `008`; `D717a-002`, `003`, `007`, `017`; `D65ce-007`, `008`,
`011`, `021`, `023`, `025`, `028`, `029`, `035`, `048`, `055`; `D2882-013`;
`D2432-003` to `009`; `Df9cf-035`, `038` to `045`, `055` to `062`;
`D8326-003`, `004`.

## Requirements

This RFC declares requirement area `HCC` (`REQ-HCC-001` to `007`;
[reserved ranges](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns and proof tags.
Every requirement targets v0.1 (`#201`, `D65ce-007`, `D717a-005`). "The
runner" means `npm run harness:live` and `npm run harness:eval`
(`tools/harness-eval`); "a Claude Code process" means one `claude` child
started by the runner; "in CI" means the `harness-eval` job of
`.github/workflows/harness-eval.yml`.

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HCC-001 | When the runner starts a Claude Code process, `buildHarnessInvocation` shall build the command `claude` with these arguments in order: `-p`, `<prompt>`, `--output-format`, `stream-json`, `--model`, `<model>`, `--verbose`, `--include-hook-events`, `--permission-mode`, `default`, `--setting-sources`, `project,local`, `--strict-mcp-config`, `--no-session-persistence`, and last, only when the probe's or case's allow list is non-empty, `--allowedTools` followed by that list joined by commas (allow-list transport `1` per RFC-0014 REQ-HRN-153); if it builds any other argument list, then the test of RFC-0014 REQ-HRN-153 shall fail, naming `claude-code` and `args` and directing the author to align `live.ts`, `agents/harnesses/claude-code.json` and this RFC's "Evaluation launch" together (`#267`; D65ce-028, D40ff-008). [example] |
| REQ-HCC-002 | When the runner starts a Claude Code process, it shall preserve the runner's existing full-prefix environment filter while removing `ACTIONS_ID_TOKEN_REQUEST_URL`, `ACTIONS_ID_TOKEN_REQUEST_TOKEN` and `CLAUDECODE`, setting `DISABLE_AUTOUPDATER=1`, and in CI setting `ANTHROPIC_IDENTITY_TOKEN_FILE` to that process's own OIDC token file (RFC-0014 REQ-HRN-237); if it makes any other environment change or exposes a credential token across processes, then the test of RFC-0014 REQ-HRN-153 shall fail, naming `claude-code` and `environment` and directing the author to align `live.ts`, `agents/harnesses/claude-code.json` and this RFC together (`#267`; D65ce-028, D40ff-008). [example] |
| REQ-HCC-003 | If a Claude Code process runs for 900 seconds, then the runner shall send `SIGTERM`, escalate to `SIGKILL` 10 seconds later if still alive, verify child cleanup, record that probe or trial as `error` with cause `timeout` and its measured duration separately from the outer CI job timeout (`REQ-HCC-005`), continue eligible remaining work in the run, and report one `auth-or-runner-error` finding naming the probe or case, the 900-second limit and the action: inspect that session's stream, re-run it, and raise the limit in this RFC with measured durations when the probe requires longer (`#268`; RFC-0014 "Actions", `REQ-HRN-164`; D40ff-008). [example] |
| REQ-HCC-004 | Following RFC-0014's outcome precedence (`auth failure > quota exhaustion > runner/timeout error > probe/trial failure > pass`, `REQ-HRN-160`, `164`), if a Claude Code process stream holds a `system/api_retry` event with `error` equal to `authentication_failed`, or an authentication error result before any assistant message, then the runner shall distinguish sign-in failure from timeout, quota exhaustion and other early errors, start no further Claude Code process in that run, retain completed partial results, leave unexecuted probes and trials unscored (counting none as failed), and report one `auth-or-runner-error` finding directing the owner to run `claude auth login` on the maintainer's Mac or verify federation variables and rules in CI so RFC-0014 REQ-HRN-238 opens `Harness evaluation: auth or runner error (claude-code)` (`#151`, `#271`; D40ff-008). [example] |
| REQ-HCC-005 | While the `harness-eval` job of `.github/workflows/harness-eval.yml` runs Claude Code's live or behavioural tier, it shall set `timeout-minutes: 180` and retain partial results separately from per-process timeouts (`REQ-HCC-003`); if a job reaches that 180-minute limit, then the job shall fail, and the session commander shall re-run it from `main` (`gh workflow run harness-eval.yml`), or when two consecutive runs reach the limit, review and raise the limit in this RFC with measured durations, target v0.1 (`#218`; D40ff-008, D65ce-048). [example] [environment] |
| REQ-HCC-006 | When `npm run harness:live` builds the temporary repository for a Claude Code probe, it shall wire into `.claude/settings.local.json` an `InstructionsLoaded` command hook backed by an untracked runtime `.mjs` script that appends one JSON line per event to `.git/viewsesh-probe/instructions.jsonl` containing only `load_reason`, `memory_type`, `agent_id` when present, and `file_path` and `trigger_file_path` as repository-relative paths (`<outside>` otherwise), and the runner shall take `InstructionsLoaded` evidence for RFC-0014 REQ-HRN-211, 212 and 245 from `memory_type: "Project"` lines alone while treating file loading as distinct from model receipt, truthful self-report and behavioural response (`Df9cf-035`, `REQ-HRN-162`); if the log holds zero `Project` lines after session exit, then the probe shall fail per REQ-HRN-212 (`#190`, `#223`; D40ff-008). [example] [environment] |
| REQ-HCC-007 | When the RFC-0007 `commit-msg` hook runs in a Claude Code session, the Claude Code attestation adapter (`tools/agent-hooks/src/attest/claude-code.ts`), reconciled with Phase 8 `RFC-0033` (`session-attestation`, preserving `#177` write-free probes, RFC 9562 UUIDs and failed-write handling), shall populate `Agent-Session` from `CLAUDE_CODE_SESSION_ID`, `harness=claude-code/<version>` from the `claude --version` token captured at `SessionStart`, `model` from `SessionStart`'s `model`, `effort` and `mode` from the latest `PreToolUse` `effort.level` and `permission_mode`, and `role=subagent` with `agent=<agent_id>` whenever the tool input carries `agent_id` (otherwise `role=session`, keeping parent and child identities distinct); if `harness`, `model` or `Agent-Session` remains unresolved or conflicting, then `commit-msg` shall exit non-zero naming each missing or conflicting key and directing the agent to set the matching `VIEWSESH_AGENT_*` variable or start a fresh session (`#161`, `#177`; RFC-0007 REQ-HRN-019; D40ff-008). [example] [environment] |

## Design

### Harness and versions

| Item | Value |
| ------ | ------- |
| Product | Claude Code, Anthropic's coding agent across CLI (`claude`), desktop app and IDE extensions (`D7141-036`) |
| Command | `claude` |
| Harness key | `claude-code` in `tools/harness-eval/models.json` and `RFC-0007` `harness=` (`--harness claude` or `claude-code` in the runner) |
| Execution surfaces | Terminal CLI (`claude` interactive and `claude -p` headless, primary qualified surface); Desktop app and IDE extensions (separate surface qualification required under `RFC-0017 REQ-HEN-020` before claiming `operational`) |
| Supported line | `2.x`, from `2.1.295` (first version supporting `onFailure: "block"` for `corpus-guard`; S1, section 2) |
| Verified version | `2.1.339` (S1 probes A to E and re-runs; mission `7141-35` credential-deny probes; mission `7141-54` MCP probe; S2) |
| Observed installed | `2.1.346` (`claude --version`, 2026-12-13); unverified because live runs halted on expired sign-in (`#151`) |
| Version reading | `claude --version` prints `<semver> (Claude Code)`; `tools/harness-eval` and `RFC-0033` session capture retain the semver token (`REQ-HRN-217`, `REQ-HCC-007`) |

Vendor version milestones (S3, read 2026-12-13): `--setting-sources` excludes
on-demand project rules from `2.1.211`; direct `AGENTS.md` reading starts at
`2.1.277`; interactive sessions default to `auto` permission mode from
`2.1.283`; `InstructionsLoaded` fires for directly read `AGENTS.md` from
`2.1.346`.

### Loading order

When a Claude Code session starts at the repository root, files and hooks load
in three phases (S1 sections 1 to 3; S3 memory, hooks and sub-agents pages):

1. **Session start**: managed policy files, user `~/.claude/CLAUDE.md` and
   `~/.claude/rules/*.md`, then root `CLAUDE.md` with its `@AGENTS.md` and
   `@docs/design-principles.md` imports (`load_reason: "include"`, each loaded
   once), plus any `.claude/rules/*.md` lacking `paths` frontmatter (zero in
   this repository). Next, `SessionStart` hooks fire (`session-context` today;
   migrating to `required-context-cc`, `dependency-check-cc`,
   `session-attestation-cc` and `engineering-status-cc` in Phase 8) and
   `.claude/skills/*/SKILL.md` descriptions register in the skill list.
2. **File access**: when `Read`, `Write`, `Edit` or a single-file shell read
   (`cat`, `head`) touches a path, Claude Code loads that directory's
   `CLAUDE.md` and `@AGENTS.md` once per directory (`nested_traversal`) and
   every `.claude/rules/*.md` whose `paths` glob matches (`path_glob_match`).
   Under `RFC-0025` (`area-context-cc`), `PreToolUse` delivers matched area
   guidance via `additionalContext` before the first write.
3. **Subagent start**: `SubagentStart` hooks fire (`subagent-context` today;
   `required-context-cc` in Phase 8), and the subagent inherits the main
   conversation's `CLAUDE.md` hierarchy except for `Explore`, `Plan` and
   `web-fetch` ("Subagent channel").

**Reading measurement (`D2432-003`, `REQ-HRN-163`, `173`):** Agents select
required reading from mission objectives, governing material, dependencies and
proof before measuring volume. At `8a736cd`, root `CLAUDE.md` (559 chars),
`AGENTS.md` (8,527 chars) and `docs/design-principles.md` (15,427 chars)
totaled 24,513 characters (within `REQ-HRN-289`'s 36,000-character soft
budget). Cumulative totals serve planning only; `RFC-0014 REQ-HRN-163`
replaces administrative reading-cap build failures with physical-limit and
truncation enforcement (`REQ-HEN-018`).

### Sign-in

- **Developers**: sign in via Claude subscription (`/login` or
  `claude auth login`). Claude Code resolves credentials in vendor precedence
  order: cloud-provider variables, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_API_KEY`,
  `apiKeyHelper`, `CLAUDE_CODE_OAUTH_TOKEN`, Anthropic profiles, federation
  variables, then subscription login (S3 authentication page).
- **Maintainer's Mac (evaluations)**: subscription login (`subscription`,
  `D7141-124`). `RFC-0014 REQ-HRN-226` blocks launch if `--bare`,
  `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_PROFILE`,
  `CLAUDE_CODE_USE_BEDROCK`/`VERTEX`/`FOUNDRY`, `apiKeyHelper`,
  `ANTHROPIC_FEDERATION_RULE_ID` or an `oidc_federation` profile would outrank
  the subscription.
- **CI (evaluations)**: GitHub OIDC workload identity federation
  (`oidc-federation`, `D7141-142`, `143`). The workflow reads
  `ANTHROPIC_FEDERATION_RULE_ID`, `ANTHROPIC_ORGANIZATION_ID`,
  `ANTHROPIC_SERVICE_ACCOUNT_ID` and `ANTHROPIC_WORKSPACE_ID` from repository
  variables (`D7141-145`), and the runner maintains a per-process
  `ANTHROPIC_IDENTITY_TOKEN_FILE` refreshed every two minutes (`REQ-HRN-237`).
  `REQ-HRN-226` blocks `CLAUDE_CODE_OAUTH_TOKEN` and missing variables;
  `REQ-HCC-001` omits `--bare` so federation variables apply.
- **Mid-run authentication failure**: classified first in outcome precedence
  (`REQ-HCC-004`, `REQ-HRN-164`) as one `auth-or-runner-error` finding with
  unexecuted cases left unscored.

### Permission model

- **Modes**: `default` (Manual), `acceptEdits`, `plan`, `auto`, `dontAsk` and
  `bypassPermissions`. Interactive sessions start in `auto` (from `2.1.283`);
  `claude -p` starts in `default`; `--permission-mode` outranks
  `permissions.defaultMode` (S3 permission modes page). In `default`, reads
  inside working directories and built-in read-only commands run without
  prompts, while other actions require an allow rule.
- **Rule files and precedence**: highest first — managed settings, CLI flags
  (`--settings`, `--allowedTools`, `--disallowedTools`),
  `.claude/settings.local.json`, `.claude/settings.json`, then
  `~/.claude/settings.json`. `permissions.allow` lists merge across loaded
  files, while any `deny` rule outranks every `allow` rule with no carve-out
  (S3 settings and permissions pages).
- **Repository policy**: `.claude/settings.json` holds credential-read denies
  (`RFC-0004 REQ-SEC-155`, `RFC-0005 REQ-HRN-171`), explicit `permissions.allow`
  entries (`REQ-HRN-080`, `REQ-HRN-172`), GitHub MCP pull-request tool denies
  (`RFC-0016 REQ-DLV-022`, outranking `mcp__github__*`), and native hook
  registrations.
- **Folder trust**: interactive sessions prompt once per folder. Under
  `claude -p` in an untrusted folder (including every temporary evaluation
  repository), settings hooks and `env` blocks execute, while project
  `permissions.allow`, `additionalDirectories` and subagent frontmatter hooks
  are skipped (S3 permissions page). Evaluation allow lists therefore arrive
  solely through `--allowedTools` (`REQ-HCC-001`).

### Subagent channel

- **Launch mechanisms**: the `Agent` tool (`general-purpose`, `Explore`,
  `Plan`, plus generated `code-reviewer`, `doc-reviewer`,
  `compliance-verifier` and `hook-writer` by name), `claude -p --agent <name>`
  for single-agent runs, and `Workflow` `agent()` with `agentType` (such as
  `.claude/workflows/doc-review.js`; S1 section 3).
- **Inheritance and handback**: a subagent receives its agent definition body,
  the delegation prompt, the main conversation's `CLAUDE.md` hierarchy, a git
  status snapshot, and project settings hooks (`SubagentStart`, `PreToolUse`,
  `PostToolUse`). It receives neither the parent's conversation history nor
  parent-invoked skills, so delegation prompts state required context and
  profile readings explicitly (`RFC-0005`, `REQ-HRN-173`). Results return as
  the `Agent` tool result, and `stream-json` emits subagent `tool_use` and
  `tool_result` blocks tagged with `parent_tool_use_id` (`REQ-HRN-245`).
- **Built-in exceptions**: `Explore`, `Plan` and `web-fetch` skip the root
  `CLAUDE.md` hierarchy (`Explore` and `Plan` still load subdirectory
  `CLAUDE.md` and matching path-scoped rules on file access). Claude Code
  restricts `SubagentStart` hooks on `web-fetch` to managed settings only (S3
  hooks page), so repository `SubagentStart` hooks reach `Explore` and `Plan`
  but omit `web-fetch`.

### Attestation adapter

`RFC-0007` populates commit trailers in two stages: session hooks record
observations in `<git-common-dir>/agent-attestation/<session-id>.json` (RFC
9562 lowercase UUID, `REQ-HRN-306`), and the Git `commit-msg` hook reads them
through `tools/agent-hooks/src/attest/claude-code.ts`. Phase 8 `RFC-0033`
(`session-attestation`) owns session capture (`#177` write-free probes, parent
vs child tracking, failed-write handling) while `REQ-HCC-007` specifies the
Claude Code adapter mapping (`#161`):

| Trailer value | Source in Claude Code |
| --------------- | ----------------------- |
| `Agent-Session` | `CLAUDE_CODE_SESSION_ID` in Bash and hook subprocesses, matching hook input `session_id` (S3 env-vars page) |
| `harness` | `claude-code/` plus the semver token of `claude --version` captured by `session-attestation-cc` at `SessionStart` |
| `model` | `SessionStart` hook input `model` |
| `effort` | `effort.level` from the latest `PreToolUse` (`Bash`) hook input recorded by `session-attestation-cc` (S3 hooks page) |
| `mode` | `permission_mode` from the same `PreToolUse` input |
| `role`, `agent` | `subagent` and `agent_id` when the `PreToolUse` input carries `agent_id`; otherwise `session` (parent vs child kept distinct) |
| `env`, `os` | `CI` environment flag and Node platform/architecture (`RFC-0007`) |

### Artifact delivery

The generated matrix (`docs/engineering/harness-matrix.md`, `RFC-0017
REQ-HEN-007`) summarizes `agents/harnesses/claude-code.json` and
`agents/harness-artifacts.json` across all ten `RFC-0017` v1.6 artifact
categories (`REQ-HEN-005`, `015`). Static `area-rules` remain active during
verified migration to `area-context` (`REQ-HEN-021`, `REQ-HRN-175`).

#### `instructions`

- **Delivery**: root `CLAUDE.md` imports `@AGENTS.md` and
  `@docs/design-principles.md` at start; directory twins (`<dir>/CLAUDE.md`
  importing `@AGENTS.md`) load on first directory access (`nested_traversal`;
  `REQ-HRN-001` to `004`). `tools/AGENTS.md` and `tools/CLAUDE.md` are
  scheduled for restoration and receipt verification (`REQ-HRN-176`, `#356`).
  Static `.claude/rules/*.md` (`area-rules`, fourteen areas plus `markdown.md`
  with `paths` frontmatter) remain transitional until `area-context`
  (`RFC-0025`) completes verified migration and consumer cutover
  (`REQ-HEN-021`, `REQ-HRN-175`).
- **Enforcement**: `advises`.
- **Verified**: `2.1.339` (S1 probe A and re-run; `path_glob_match` and
  `nested_traversal`).
- **Probe**: `RFC-0014 REQ-HRN-211` (one probe per directory guide and
  transitional area rule) with `REQ-HRN-212` failure and `REQ-HRN-162`
  seven-stage grading.

#### `principles`

- **Delivery**: `docs/design-principles.md`, imported once (`load_reason:
  "include"`) by root `CLAUDE.md` and `@AGENTS.md` without a generated copy
  (`REQ-HRN-003`, `027`, `265`, `268`).
- **Enforcement**: `advises`.
- **Verified**: `2.1.339` (2026-12-08 session commander probe, one `include`
  event).
- **Probe**: `RFC-0014 REQ-HRN-245` (`InstructionsLoaded` `Project` event via
  `REQ-HCC-006`).

#### `hooks`

- **Delivery**: `.claude/settings.json` currently wires `session-context`
  (`SessionStart`), `subagent-context` (`SubagentStart`), `corpus-guard`
  (`PreToolUse Write|Edit`, `onFailure: "block"`), `test-first` (`PreToolUse
  Write|Edit|Bash|PowerShell`) and `format-on-edit` (`PostToolUse Write|Edit`,
  30 s timeout) using `--via claude`, with zero `Stop` hooks (`REQ-HRN-285`).
  Under `RFC-0017 REQ-HEN-016` and Phase 8 (`RFC-0024` to `0035`), every hook
  migrates to a thin generated shim `<hook>-cc` in `tools/agent-hooks/src/shims/`
  invoking the shared command with `--harness claude-code` and raw stdin JSON.
  `required-context-cc` (`0024`) and `area-context-cc` (`0025`) target v0.0
  and emit through Claude Code's native reminder / `additionalContext` output
  channel; remaining hooks target v0.1 while preserving v0.0 commitments
  (`#177`, `#202`, `#314`):

| RFC | Hook & shim | Target | Claude Code native event & matcher | Output / decision channel |
| --- | --- | --- | --- | --- |
| `0024` | `required-context-cc` | v0.0 | `SessionStart` (startup/resume/compact), `SubagentStart` | Native reminder / `additionalContext` |
| `0025` | `area-context-cc` | v0.0 | `PreToolUse` (`Read\|Write\|Edit\|MultiEdit\|Glob\|Grep\|Bash\|PowerShell`) | Native reminder / `additionalContext` (advises; non-blocking on late guidance, `D2432-005`) |
| `0026` | `dependency-check-cc` | v0.1 | `SessionStart` | Native reminder / `additionalContext` (`Df9cf-042`) |
| `0027` | `credential-guard-cc` | v0.1 | `PreToolUse` (`Bash\|PowerShell\|Grep`) | `PreToolUse` deny complementing `.claude/settings.json` (`#216`, `#308`) |
| `0028` | `corpus-guard-cc` | v0.1 | `PreToolUse` (`Write\|Edit`, `onFailure: "block"`) | `PreToolUse` deny; fail-closed on internal error |
| `0029` | `test-first-cc` | v0.1 | `PreToolUse` (`Write\|Edit\|Bash\|PowerShell`) | `PreToolUse` deny in `enforce` mode (`D65ce-029`) |
| `0030` | `format-on-edit-cc` | v0.1 | `PostToolUse` (`Write\|Edit`, 30 s timeout) | Post-edit format; sanitized stderr on error |
| `0031` | `lint-on-edit-cc` | v0.1 | `PostToolUse` (`Write\|Edit`) | Non-destructive lint feedback preserving tool result |
| `0032` | `decision-consistency-cc` | v0.1 | `PostToolUse` (`Write\|Edit`) | Native reminder / `additionalContext` (`D7141-050`) |
| `0033` | `session-attestation-cc` | v0.0 / v0.1 | `SessionStart`, `PreToolUse` (`Bash`) | Writes `<git-common-dir>/agent-attestation/<uuid>.json` for `REQ-HCC-007` (`#177`, `#161`) |
| `0034` | `engineering-status-cc` | v0.0 / v0.1 | `SessionStart` | Native reminder / `additionalContext` (offline status, `#202`, `REQ-PRC-123`) |
| `0035` | `pr-preflight-cc` | v0.0 / v0.1 | `PreToolUse` (`Bash\|PowerShell`) | `PreToolUse` deny gating `gh pr create` / `gh pr edit` (`RFC-0016`, `#314`) |

- **Compliance logging (`REQ-HEN-019`, `REQ-HRN-044`)**: every hook emits
  structured records stripping raw payloads, emails and home paths, stored
  under 30-day local rotation aligned with `RFC-0013` (`P9`), with tracked
  summaries kept pseudonymous.
- **Enforcement**: `blocks` (`corpus-guard`, `test-first` in `enforce`,
  `credential-guard`, `pr-preflight`); other hooks advise or record.
- **Verified**: `2.1.339` (S1 probe A: TypeScript `PreToolUse` guard denied a
  write and `SessionStart` output reached context). Phase 8 shims remain
  `pending` native qualification until implemented (`REQ-HEN-020`).
- **Probe**: `RFC-0014 REQ-HRN-214` (`SubagentStart` via
  `--include-hook-events`, `REQ-HCC-001`).
- **Gap**: live probes leave `corpus-guard`, `test-first`, `format-on-edit`
  and Phase 8 shims unexercised; `Write|Edit` matchers miss raw Bash file
  writes; sessions started inside a subdirectory skip root hooks.
  **Control**: must-fail proofs (`REQ-HRN-201`), `lefthook` `pre-commit` and
  CI `corpus-guard` (`REQ-HRN-017`), and `npm run check` in `pre-push` and CI
  (`REQ-HRN-285`).

#### `subagents`

- **Delivery**: `npm run agents:sync` generates `.claude/agents/code-reviewer.md`,
  `doc-reviewer.md`, `compliance-verifier.md` (`model: inherit`; read-only
  roles set `disallowedTools: [Edit, Write, NotebookEdit]`) and, as the
  narrow non-reviewer exception of `REQ-HRN-174` (`Df9cf-038`),
  `.claude/agents/hook-writer.md`. Each reviewer carries its saved prompt
  followed by its profile body (`REQ-HRN-281`, `283`).
- **Enforcement**: `advises` (read-only reviewers retain `Bash` for git diff
  inspection, governed by prompt instructions and `REQ-HRN-045` tests).
- **Verified**: `2.1.339` for reviewer subagents (S1 probes B and C via
  `Agent` and `--agent`); `hook-writer` remains `pending` native launch
  qualification (`REQ-HRN-174`).
- **Probe**: `RFC-0014 REQ-HRN-245` (reviewer profile probes).

#### `skills`

- **Delivery**: `npm run agents:sync` copies `agents/skills/<name>/` into
  `.claude/skills/<name>/SKILL.md` (`pr-ship`, `tdd`, `verify`, plus
  `hook-writer` under `REQ-HRN-174`; `REQ-HRN-058` to `060`, `284`). Claude
  Code lists skill descriptions at start and loads bodies on `/name` or model
  invocation; `pr-ship` follows `RFC-0016` (`D65ce-023`).
- **Enforcement**: `advises`.
- **Gap**: zero live probes verify Claude Code skill discovery or body
  loading. **Control**: skill lint (`REQ-HRN-203`), generated golden files
  (`REQ-HRN-200`) and `tdd` behavioural cases (`REQ-HRN-236`).

#### `saved-prompts`

- **Delivery**: `agents/prompts/*.md` (`code-reviewer.md`, `doc-reviewer.md`,
  `compliance-verifier.md`, `rfc-writer.md`, `hook-writer.md`; `REQ-HRN-284`,
  `174`) reach Claude Code as generated subagent bodies, via
  `.claude/workflows/doc-review.js`, or by explicit read directives in
  delegation prompts (`REQ-HRN-015`, `041`, `068`).
- **Enforcement**: `advises`.
- **Verified**: `2.1.339` (S1 probes B and C via generated subagent bodies).
- **Probe**: `RFC-0014 REQ-HRN-245`.

#### `context-profiles`

- **Delivery**: `agents/profiles/*.md` (including `hook-writer.md`,
  `REQ-HRN-174`) and generated `docs/engineering/context-profiles.md` reach
  Claude Code via delegation prompts, `session-context` / `required-context-cc`,
  `subagent-context`, and generated reviewer bodies (`REQ-HRN-250` to `255`,
  `291`). Reading follows `D2432-003` selection-before-measurement
  (`REQ-HRN-173`), using totals for planning only (`Df9cf-051` temporary
  405,000-character compatibility cap for `session-commander`).
- **Enforcement**: `advises`.
- **Probe**: `RFC-0014 REQ-HRN-245`.
- **Gap**: zero live runs have confirmed `subagent-context` or profile reading
  reaching a Claude Code subagent (`2.1.346` runs halted at sign-in, `#151`).
  **Control**: snapshot tests (`REQ-HRN-255`, `291`), profile checks
  (`REQ-HRN-254`), and delegation prompts quoting profile instructions.

#### `permissions`

- **Delivery**: `.claude/settings.json` holds `permissions.deny` credential
  rules (`Read(//**/<name>)`, `Read(~/...)`, `RFC-0004 REQ-SEC-155`,
  `REQ-HRN-171`), `permissions.allow` rules (`REQ-HRN-080`, `REQ-HRN-172`),
  and GitHub MCP pull-request tool denies (`RFC-0016 REQ-DLV-022`, outranking
  `mcp__github__*`). Claude Code reads no ignore file; Cursor agent CLI 2.x
  shares `.claude/settings.json` (`REQ-HRN-171`, `172`).
- **Enforcement**: `blocks`.
- **Verified**: `2.1.339` (mission `7141-35` `claude -p` credential probes;
  mission `7141-54` MCP probe; S2).
- **Probe**: `RFC-0014 REQ-HRN-157` (proposed replacement for `REQ-HRN-207`)
  and deterministic `REQ-HRN-161` (proposed replacement for `REQ-HRN-202`).
- **Gap**: native `Read(...)` denies miss `grep -r` over directories and
  arbitrary scripts (S2). **Control**: `RFC-0004` T16 residual risk,
  `D7141-064` bypass rules, and planned `credential-guard-cc` (`RFC-0027`).

#### `data`

- **Delivery**: structured data artifacts (`RFC-0017` subtypes: `reading-list`,
  `hook-instructions`, `area-guidance`, `hook-configuration`, `schema`,
  `registry`) live under `agents/` (`harnesses/claude-code.json`,
  `harness-artifacts.json`, `deny-examples.json`, `gate-modes.json`,
  `hard-rules.json`, `instructions-allow.json`, `requirement-checks.json`) and
  `tools/agent-hooks/src/<hook>/`. Claude Code sessions consume them through
  hook commands, `npm run agents:sync`, and `tools/harness-eval`; every
  artifact registers in `agents/harness-artifacts.json` with `inventoryRefs`
  joining to `docs/engineering/repo-inventory.json` (`REQ-HEN-015`).
- **Enforcement**: `blocks` for schema/sync validation in `npm run check`;
  `advises` when emitted as hook context.
- **Gap**: `agents/harness-artifacts.json` and Phase 8 hook data schemas are
  pending implementation (`#354`). **Control**: deterministic JSON schema and
  trace checks (`REQ-HEN-004` to `010`, `015`).

#### `tools`

- **Delivery**: reusable TypeScript tooling (`RFC-0017` subtypes: `command`,
  `shared-library`, `transcript-reader`, `validator`, `generator`) lives in
  `tools/agent-hooks/` (consolidated hook commands, `src/shared/`,
  `src/schemas/`, `src/shims/`, `src/attest/claude-code.ts`),
  `tools/agent-sync/`, `tools/harness-eval/`, `tools/md-lint/`,
  `tools/repo-check/` and `tools/trace/`. Claude Code invokes hook shims
  directly via `.claude/settings.json` and CLI scripts via `npm run ...` on
  macOS, Windows 11 and Ubuntu LTS (`D7141-058`, `REQ-HEN-016`).
- **Enforcement**: `blocks` in `npm run check`, `pre-commit`, `pre-push` and
  CI.
- **Gap**: `tools/agent-hooks/src/attest/claude-code.ts` (`REQ-HCC-007`) and
  consolidated `-cc` shims (`REQ-HEN-016`) are pending implementation.
  **Control**: manual trailer authoring verified by `attest check-commit` and
  existing `--via claude` hook suites (`REQ-HRN-201`).

### Evaluation launch

Exact `RFC-0014` live and behavioural launch parameters for Claude Code,
matching `agents/harnesses/claude-code.json` `evaluationLaunch` (`D65ce-028`,
`RFC-0017 REQ-HEN-003`, `006`):

| Row | Claude Code |
| ----- | ------------- |
| When | CI: push to `main` touching a harness artifact, weekly Monday 05:17 UTC, and `workflow_dispatch` from `main` (`REQ-HRN-233`). Maintainer's Mac: daily LaunchAgent check at 10:17 local running when `REQ-HRN-239` finds tiers due (artifact change, new installed version, 7 days, or no recorded run) while the status issue records no `harness-eval` run on `main` in the last 8 days. Any checkout: on demand via `npm run harness:live -- --harness claude`. |
| Where | CI: `harness-eval` job in `.github/workflows/harness-eval.yml` on `ubuntu-24.04`, `refs/heads/main` of `nobul-tech/viewsesh` outside any GitHub environment, skipped when `HARNESS_EVAL_CI_ENABLED` is `false` (`REQ-HRN-150`, `234`). Maintainer's Mac: `npm run harness:scheduled` under LaunchAgent `tech.nobul.viewsesh.harness-scheduled` from a detached `origin/main` worktree. |
| Command and flags | `claude -p <prompt> --output-format stream-json --model <model> --verbose --include-hook-events --permission-mode default --setting-sources project,local --strict-mcp-config --no-session-persistence --allowedTools <allow-list>`, omitting `--allowedTools <allow-list>` when the allow list is empty (allow-list transport `1`; `REQ-HCC-001`, `REQ-HRN-153`). `<prompt>` is each probe's fixed prompt or a behavioural case prompt (`REQ-HRN-220`). |
| Environment | Runner environment preserving the existing full-prefix filter, stripping `ACTIONS_ID_TOKEN_REQUEST_URL`, `ACTIONS_ID_TOKEN_REQUEST_TOKEN` (`REQ-HRN-237`) and `CLAUDECODE`, setting `DISABLE_AUTOUPDATER=1`, and in CI setting per-process `ANTHROPIC_IDENTITY_TOKEN_FILE` plus the four repository federation variables (`REQ-HCC-002`). Mac LaunchAgent sets `PATH` from `--print-launchd` directories (`node`, `git`, `gh`, `agent`, `claude`, `agy`, then `/usr/bin`, `/bin`, `/usr/sbin`, `/sbin`) with no shell profile (`REQ-HRN-240`). User hooks and settings stay disabled via `--setting-sources project,local` and `--no-session-persistence` (`REQ-HRN-159`); user instructions (`~/.claude/CLAUDE.md`, `~/.claude/rules/`) remain a recorded Mac gap. |
| Sign-in | Mac: maintainer Claude subscription (`subscription`); CI: GitHub OIDC federation (`oidc-federation`). Guarded pre-launch by `REQ-HRN-226` and mid-run by `REQ-HCC-004` (`auth failure > quota > runner/timeout > probe/trial > pass`, `REQ-HRN-164`). |
| Model | `haiku` from `tools/harness-eval/models.json` (`reportsCostUsd: true`), unless `--model` overrides it (`REQ-HRN-232`). |
| Allow list | Passed via single final comma-joined `--allowedTools <allow-list>` (`REQ-HRN-231`, `REQ-HCC-001`): `Read` for guide, area-rule and deny probes; `Read,Agent` for subagent and profile probes; case-defined list omitting `gh`, `git push` and network tools. Temporary repository keeps `.claude/settings.json` denies with `permissions.allow` emptied; `--setting-sources project,local` blocks user allow-rule merging. |
| Timeouts | Per session: 900 seconds, then `SIGTERM` and `SIGKILL` 10 seconds later, recorded separately as `error` (`timeout`) with `auth-or-runner-error` (`REQ-HCC-003`). Inside it: Claude Code's 10-minute background wait ceiling and `.claude/settings.json` hook timeouts (15 s / 30 s). Per run: `timeout-minutes: 180` on the CI job (`REQ-HCC-005`), retaining partial results; Mac uses per-session limits and 24-hour scheduled-lock staleness (`REQ-HRN-239`). |
| Output format | Newline-delimited `stream-json` with `--verbose` (parsed in a 16 MB buffer): `system/init`, `hook_started`/`hook_progress`/`hook_response` (`--include-hook-events`), assistant/user messages (subagent events tagged `parent_tool_use_id`), `system/api_retry`, `permission_denied`, and final result (`total_cost_usd`, usage, `permission_denials`). `InstructionsLoaded` evidence comes from `.git/viewsesh-probe/instructions.jsonl` written by the temporary `.claude/settings.local.json` hook (`REQ-HCC-006`). |
| Working directory | Temporary repository (`REQ-HRN-210`, `227`) checked out into `<tmp>/viewsesh-live-*/ccprobe` via `git read-tree` and `git checkout-index`, initialized with `git init -q --object-format=<checkout-format>` (`REQ-HRN-158`, SHA-256 here). Leaf name `ccprobe` keeps probe sessions distinct from real archives. Runs at repo root with real `HOME` (for subscription auth on Mac) while `--setting-sources project,local` excludes user hooks (`REQ-HRN-159`). |

Rationale for flags added beyond baseline `live.ts`: `--include-hook-events`
surfaces `SubagentStart` events; `--setting-sources project,local` prevents
user `permissions.allow` and user hooks from contaminating Mac runs while
preserving subscription auth; `--strict-mcp-config` blocks user MCP servers
from `~/.claude.json`; `--no-session-persistence` keeps synthetic sessions out
of `~/.claude/projects/` (`P15`, `D7141-088`); `DISABLE_AUTOUPDATER=1` keeps
recorded versions stable (`REQ-HRN-216`); stripping `CLAUDECODE` prevents
nested-session drift.

### Gaps and compensating controls

| Gap | Compensating control | Action when the control fails |
| --- | --- | --- |
| Sessions started in a subdirectory skip root project hooks and root `@` imports (S1 probes D, E) | Root `CLAUDE.md` instructs starting at repo root; `lefthook` `pre-commit` and CI run `corpus-guard` (`REQ-HRN-017`); `pre-push` and CI run `npm run check` (`REQ-HRN-285`) | Failing check names offending file; PR author repairs before merge (`RFC-0014` deterministic action) |
| Bash and script writes bypass `Write\|Edit` matchers (`corpus-guard`, `format-on-edit`), and `test-first` matches recognized shell patterns only | Git `pre-commit`/`pre-push` hooks, CI `guard`, `red-first` and `test-integrity` (`RFC-0008 REQ-BLD-043`, `045` to `047`) | Failing CI job names file or test; PR author fixes before merge |
| Failing or timed-out hooks fail open except `corpus-guard` (`onFailure: "block"`, `REQ-HRN-012`) | CI `guard` and test-first jobs remain authoritative; Phase 8 `REQ-HEN-019` tracks native timeouts | Failing job or timeout report triggers owner repair within 7 days (scheduled) or before merge |
| Native `Read(...)` denies miss `grep -r` over directories and arbitrary scripts (S2) | `RFC-0004` T16 residual risk, `D7141-064` bypass rules, planned `credential-guard-cc` (`RFC-0027`) | Maintainer rotates exposed credential immediately; session commander logs T16 incident within 1 day (`D65ce-055`) |
| `Explore`, `Plan` and `web-fetch` skip root `CLAUDE.md`; `web-fetch` skips non-managed `SubagentStart` hooks | These built-in subagents hold no `Write`/`Edit` tools; the parent conversation and PR reviewer verify their output | Delegating session rejects rule-breaking output before merge (`RFC-0005` "What reaches each agent") |
| Zero passing live runs of viewsesh artifacts on `2.1.346` (`#151` sign-in expiry) | Deterministic tier (`REQ-HRN-200`, `201`, `161`), S1 probes on `2.1.339`, `REQ-HRN-217` startup notice | After `claude auth login` and runner updates land, session commander runs `npm run harness:live -- --harness claude` and updates `verifiedVersion` within 1 day (`D65ce-055`) |
| Zero live probes verify project skill discovery or body loading | Skill lint (`REQ-HRN-203`), golden snapshots (`REQ-HRN-200`), `tdd` behavioural cases (`REQ-HRN-236`) | Failing lint or case names skill; PR author repairs before merge |
| Mac runs still load `~/.claude/CLAUDE.md` and `~/.claude/rules/` under `--setting-sources project,local` (S1 probe A) | `REQ-HCC-006` filters to `Project` events only; CI runs carry zero user files | Session commander records Mac vs CI divergence cause in the status issue (`REQ-HRN-241`), target v0.1 |
| `tools/agent-hooks/src/attest/claude-code.ts`, `commit-msg` hook and Phase 8 `-cc` shims are unimplemented (`#161`, `#177`, `#354`) | Hand-written trailers checked by `attest check-commit` and CI `trailers` (`REQ-HRN-102`); existing `--via claude` hooks stay active | `attest check-commit` prints `RFC-0007` recovery; merging agent fixes squash body before merge |
| Asynchronous `InstructionsLoaded` hooks can flush after `claude -p` exits (`#190`, `#223`) | `REQ-HCC-006` reads log post-exit; `REQ-HRN-212` fails probes with zero `Project` lines; `REQ-HRN-162` separates loading from receipt | Missing line when stream shows `Read` reports `probe-failed`; session commander applies post-exit wait fix within 7 days (`D65ce-055`) |
| Desktop app and IDE extension surfaces lack separate qualification (`REQ-HEN-020`) | Terminal CLI (`claude`) is the sole qualified evaluation surface; Desktop/IDE stay `pending` | Harness owner qualifies Desktop/IDE separately before claiming `operational`, target v0.1 |

### Changes other documents need

- `agents/harnesses/claude-code.json` and `agents/harness-artifacts.json`:
  update to ten artifact categories, `artifactId` joins and `evaluationLaunch`
  matching this RFC (`#201`, `#354`).
- `tools/harness-eval/src/live.ts`: implement `REQ-HCC-001` to `004` and `006`
  plus `REQ-HRN-153`, `158`, `159`, `164` (`#267`, `#268`, `#271`).
- `.github/workflows/harness-eval.yml`: wire `timeout-minutes: 180`
  (`REQ-HCC-005`, `#218`) when Claude Code OIDC CI tiers activate.
- `tools/agent-hooks/`: implement `src/attest/claude-code.ts` (`REQ-HCC-007`),
  `commit-msg` (`#161`), and Phase 8 `-cc` shims (`RFC-0024` to `0035`,
  `#177`, `#354`).
- `docs/features.json` and `rfcs/README.md`: register `RFC-0018` and failing
  feature `F-HCC-001` (`REQ-HCC-001` to `007`) in the Phase 9 integration
  commit.

## Alternatives

- **`--bare` flag**: rejected; disables hooks, `CLAUDE.md`, skills, subagents
  and subscription sign-in needed by evaluations.
- **Unfiltered user settings (omitting `--setting-sources`)**: rejected;
  merges user `permissions.allow` (`REQ-HRN-231`), executes user hooks and
  breaks Mac-to-CI parity.
- **`--permission-mode dontAsk` or `--permission-prompts none`**: deferred
  pending the first live run ("Unresolved questions"); `default` matches
  current runner behavior.
- **Reading `InstructionsLoaded` from `stream-json`**: rejected; the event is
  an asynchronous observability hook omitted from the stream, requiring the
  isolated probe log (`REQ-HCC-006`).
- **`--max-turns` instead of 900-second wall clock**: rejected; turn counts
  vary widely across probes, whereas a wall-clock cap bounds every process
  uniformly (`REQ-HCC-003`).
- **`CLAUDE_CODE_SKIP_PROMPT_HISTORY=1` instead of `--no-session-persistence`**:
  rejected; the CLI flag appears directly in `argv` checked by `REQ-HRN-153`.

## Security and privacy

This RFC governs development tooling only; viewsesh product storage and its
sole update network access (`D7141-024`) stay unchanged.

- `--no-session-persistence` keeps synthetic probe sessions out of
  `~/.claude/projects/` (`P15`, `D7141-088`), and `REQ-HCC-006` logs relative
  paths and five allow-listed fields only in a temporary repository deleted
  after the run (`P11`).
- `--setting-sources project,local` and `--strict-mcp-config` isolate Mac
  runs from user hooks, helpers and MCP servers under unsandboxed execution
  (`D7141-052`).
- Untrusted `-p` runs execute only tracked commit hooks inside the temporary
  repository (`RFC-0004` T16, T26).
- CI processes strip OIDC request variables and read isolated per-process
  token files (`REQ-HRN-237`, `REQ-HCC-002`).
- Compliance logs strip raw payloads, email addresses and home paths
  (`REQ-HRN-044`, `REQ-HEN-019`) with 30-day local rotation aligned with
  `RFC-0013` (`P9`), and run summaries publish figures, IDs and versions only
  (`REQ-HRN-216`, `241`).

## Test plan

| Requirement | Layer and cases |
| ------------- | ----------------- |
| REQ-HCC-001 | Unit: `buildHarnessInvocation` for `claude-code` matches exact ordered `argv` for both populated (single final comma-joined `--allowedTools <list>`) and empty allow lists (ending at `--no-session-persistence`); `REQ-HRN-153` fails naming `claude-code` and `args` on any single-flag drift |
| REQ-HCC-002 | Unit: injected local and CI environments verify full-prefix filter preservation, removal of `ACTIONS_ID_TOKEN_REQUEST_URL`, `ACTIONS_ID_TOKEN_REQUEST_TOKEN` and `CLAUDECODE`, `DISABLE_AUTOUPDATER=1`, and isolated per-process `ANTHROPIC_IDENTITY_TOKEN_FILE` without leaking credentials; `REQ-HRN-153` fails naming `claude-code` and `environment` on divergence |
| REQ-HCC-003 | Integration (fake `claude` sleeping past injected short limit): verifies `SIGTERM` then `SIGKILL` child termination and cleanup, one `error` (`timeout`) cause with duration, continuation of remaining eligible sessions, and one `auth-or-runner-error` finding distinct from outer CI timeout |
| REQ-HCC-004 | Integration (recorded streams): `system/api_retry` with `authentication_failed` and pre-assistant auth error each trigger one `auth-or-runner-error` naming `claude auth login` (Mac) or federation vars (CI), halt further launches, leave unexecuted cases unscored, and preserve precedence (`auth > quota > runner/timeout > probe/trial > pass`) distinct from timeout, quota and other early errors |
| REQ-HCC-005 | Workflow check (`harness-eval.yml` sets `timeout-minutes: 180` for Claude Code live/behavioural tiers); environment: enabled GitHub runner job verifying cancellation, retained partial results separately from `REQ-HCC-003`, and repeated-overrun review escalation (`#218`) |
| REQ-HCC-006 | Unit: temporary `.claude/settings.local.json` wires `InstructionsLoaded` hook with untracked `.mjs` script logging five fields and relative/`<outside>` paths to `.git/viewsesh-probe/instructions.jsonl`, keeping `.claude/settings.json` denies intact; property over planted home paths/addresses confirms zero leaks; `User`-only logs fail `REQ-HRN-212`; environment: real `claude` under `npm run harness:live` checking delayed delivery and separating loading from receipt and behavioural response (`REQ-HRN-162`) |
| REQ-HCC-007 | Unit: adapter over recorded `SessionStart` and `PreToolUse` inputs plus `CLAUDE_CODE_SESSION_ID` emits `harness=claude-code/<ver>`, `model`, `effort`, `mode`, and `role=subagent` with `agent=<agent_id>` (parent vs child distinct), exiting non-zero naming missing or conflicting keys; environment: real Git `commit-msg` execution inside a Claude Code session reconciled with `RFC-0033` session capture (`#161`, `#177`) |
| All | Manual release gate: one live run on Claude Code with this launch before each release (`RFC-0014` Test plan) |

## Unresolved questions

- **Excluding user instructions on Mac:** Probe once after `#151` sign-in
  whether `CLAUDE_CONFIG_DIR` set to an empty temporary directory preserves
  macOS subscription auth. Suggest: if yes, add it in v0.1; otherwise keep
  `REQ-HCC-006`'s `Project`-only filter.
- **Permission prompt handling in `-p`:** Suggest: keep `--permission-mode
  default` until the first live run; add `--permission-prompts none` in v0.1
  only if a probe stalls on a permission prompt.
- **Live probe for project skills:** Suggest: add a v0.1 live probe reading
  the `system/init` skill list once a recorded stream confirms its schema.
- **Asynchronous `InstructionsLoaded` flush race:** Suggest: compare the
  probe log against stream `Read` calls on the first live run and add a
  bounded 2-second post-exit wait only if late lines occur.
- **Minimum version enforcement (`2.1.295`):** Suggest: rely on `REQ-HRN-217`
  startup notices in v0.1 and add a hard version gate only if an older build
  appears in practice.

## Sources

- S1. `docs/research/7141-13-claude-mech-mechanisms.md`, Claude Code `2.1.339`
  mechanism probes A to E and re-runs.
- S2. `docs/engineering/credential-deny-rules.md`, mission `7141-35` and
  `7141-54` credential-deny and MCP probes on `2.1.339`.
- S3. Vendor documentation on `code.claude.com/docs/en/` (`cli-reference`,
  `headless`, `permissions`, `permission-modes`, `settings`, `memory`,
  `hooks`, `sub-agents`, `authentication`, `env-vars`), read 2026-12-13 by
  Claude Code mission `65ce-13-2-rfc0018` (`34f37b3e`).
- S4. `docs/engineering/201-recovery.csv` (`REQ-HCC-001` to `007` rows) and
  `rfcs/0017-harness-engineering.md` v1.6 (`0e75f277`).
