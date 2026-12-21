# RFC-0019: Cursor agent CLI harness engineering

- Status: Proposed
- Created: 2026-12-13
- Authors: mission 65ce-13-5-rfc0019 for mission
  65ce-13-harness-engineering-rfcs (Claude Code), for the maintainer;
  reconciled in v1.1 by mission M6c72-002-rfc0019-cursor for
  M8326-006-native-harnesses (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.1 (2026-12-21, mission M6c72-002-rfc0019-cursor for
  M8326-006-native-harnesses): recovers v1.0 from `65ce-13-rfcs` (`34f37b3e`,
  crediting Claude Code `65ce` per `D2882-013`) and reconciles against merged
  Phase 7 ([RFC-0005](0005-agent-harness.md) v1.27,
  [RFC-0014](0014-harness-evaluation.md) v1.11,
  [RFC-0017](0017-harness-engineering.md) v1.6 at `0e75f277`), Phase 8 hook
  specifications (`RFC-0024`–`0035`, `-cu` shims, compliance log retention),
  `D8326-003`/`004` (extracting non-normative reference tables and probe
  records to
  [0019-harness-cursor-agent-cli-reference.md](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md)),
  `#275` items 1–5 and 7, and all sixteen `REQ-HCU-001`–`016` dispositions:
  updates `REQ-HCU-006` (terminal success before scoring, unavailable cost as
  `not reported`), `REQ-HCU-008` (preserves editor output and separates
  displaced size cap), `REQ-HCU-010` (fixes inverted allow case and requires
  denied and benign proof in every reader before gap removal), `REQ-HCU-012`
  (SHA-1 control and discovery vs invocation), `REQ-HCU-014` and `015`
  (propose replacing active `REQ-HRN-219` and `213` pending adoption) and
  `REQ-HCU-016` (replaces displaced 48,000-character administrative rejection
  under `D2432-003` and `REQ-HRN-163` with planning measurement and physical
  delivery checks); aligns `## Design` with RFC-0017 v1.6's ten artifact
  categories (`instructions`, `principles`, `hooks`, `subagents`, `skills`,
  `saved-prompts`, `context-profiles`, `permissions`, `data`, `tools`).

- v1.0 (2026-12-13, missions 65ce-13-5-rfc0019 and
  65ce-13-7-rfc-consistency, Claude Code `65ce`): first version on
  [RFC-0017](0017-harness-engineering.md)'s template. Makes the agent CLI 2.x
  the supported and evaluated Cursor development harness and retires 1.x
  (`D65ce-035`), records 2.x artifact delivery, exact evaluation launch under
  `D65ce-028` with isolated `HOME`, and gaps including the SHA-256 hooks gap
  (`D65ce-053`); adds `REQ-HCU-001` to `016` from note `65ce-13-3` and probes
  `q1` to `q3` on `agent` 2.0.15; records `D65ce-048`, `052`, `055`, `065` and
  `066`, and tags `REQ-HCU-003`, `004`, `009` and `012` to `015` with
  `[environment]` beside `[example]` (review round 1).

## Summary

This RFC specifies Cursor agent CLI 2.x as the supported and evaluated Cursor
development harness (`D65ce-035`), while the product's `cursor-cli` ingest
adapter continues reading 1.x and 2.x transcripts (`D65ce-002`) and Cursor
editor `.cursor/` files remain unevaluated (`D65ce-066`). It defines how 2.x
delivers viewsesh's ten artifact categories and twelve Phase 8 hooks, how
`tools/harness-eval` launches `agent -p` on the maintainer's Mac with isolated
user state, and each native gap paired with its compensating control and
failure action.

## Motivation

Commander decisions `D65ce-007`, `D65ce-008`, `D65ce-028` and `D65ce-035` give
each supported development harness one engineering RFC, a machine-checked
`agents/harnesses/<harness>.json` file, exact evaluation launch parameters and
Cursor agent CLI 2.x support (retiring 1.x). On the maintainer's Mac, the 2.x
installer replaced `agent` ([research 7141-20](../docs/research/7141-20-agentcli2-format.md),
section 2; `#150`). Empirical probes by Claude Code `65ce` (note `65ce-13-3` at
`34f37b3e` and
[REF-0019-03](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-03))
on `agent` 2.0.15 revealed seven concrete defects that this RFC closes or
compensates:

- Omitting `--trust` and `GROK_FOLDER_TRUST=0` loads zero project instructions,
  rules or hooks (`p1a`), while `--trust` writes persistent grants into
  `~/.grok/trusted_folders.toml` (`p1b`).
- Running with the maintainer's real `HOME` loads user rules (~84,500 bytes)
  and fires user hooks (`65ce-13-3`, "Side effects").
- In git SHA-256 repositories, `agent` 2.0.15 loads zero project hooks,
  reporting `unknown object format 'sha256'` (`D65ce-053`,
  `nobul-tech/aitools#252`, `#219`).
- Design principles remain unloaded because `@docs/design-principles.md`
  imports are ignored and `[compat.cursor] rules = false` excludes
  `.cursor/rules/*.mdc` (`p1b`).
- The 32 repository-relative `Read(//**/<name>)` rules in
  `.claude/settings.json` treat leading `//` literally and deny nothing (`p4n`).
- `tools/harness-eval/models.json` names `auto`, which 2.0.15 records only as
  `default` without dollar cost (`#269`).
- `SessionStart` hook output fails to reach the tested 2.0.15 model (`#275`
  item 2), and `SubagentStart` delivery to children stays unverified (`#334`).

This RFC also aligns Cursor agent CLI 2.x with Phase 7 (`RFC-0005` v1.27,
`RFC-0014` v1.11, `RFC-0017` v1.6), Phase 8 hook contracts (`RFC-0024`–`0035`,
`-cu` shims, compliance log retention), `D2432-001`–`009` and `Df9cf-038`–`062`
(`P16`, `P18`, `P19`, `P21`–`P24`).

## Requirements

This RFC declares requirement area `HCU` (`REQ-HCU-001`–`016`;
[reserved ranges](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns and proof tags.
Every requirement targets v0.1 (`D65ce-007`, `D65ce-035`; Phase 8
`required-context` and `area-context` target v0.0 under `D2432-008`).

Terms: "the runner" is `tools/harness-eval` under `npm run harness:live` and
`npm run harness:eval`; "an agent CLI session" is one `agent` process started
by the runner; "the outcome issue" is RFC-0014's
`Harness evaluation: auth or runner error (cursor)` (`REQ-HRN-238`). Shared
requirements stay in RFC-0005, RFC-0014, RFC-0015 and RFC-0017
([RFC-0017](0017-harness-engineering.md), "Boundary"). Review-after items
remain tracked in [#275](https://github.com/nobul-tech/viewsesh/issues/275)
([REF-0019-04](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-04)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HCU-001 | When the runner starts an agent CLI session, `buildHarnessInvocation` shall build the command `agent` with these arguments in this order: `-p`, the prompt, `--output-format`, `stream-json`, `--model`, the model, `--permission-mode`, `default`, `--max-turns`, `40`, `--no-memory`, `--no-auto-update`, and then `--allow` and the entry once for each entry of the probe's or case's allow list, in its order (`many` allow-list transport per RFC-0014 REQ-HRN-153, omitting `--allow` for an empty list); if it builds any other argument list, such as one holding `--trust`, `--always-approve`, `--yolo` or another permission mode, then the test of RFC-0014 REQ-HRN-153 shall fail, naming `cursor` and `args` and directing the author to correct `live.ts`, this RFC's "Evaluation launch" and `agents/harnesses/cursor.json` together (D65ce-028, D40ff-008). [example] |
| REQ-HCU-002 | When the runner starts an agent CLI session, it shall pass the runner's environment without every variable whose name starts with `GROK_`, `CURSOR_` or `ACTIONS_ID_TOKEN_REQUEST_` and without `XAI_API_KEY`, then add `GROK_FOLDER_TRUST=0` (process-scoped trust, without persistent `--trust`), `GROK_DISABLE_AUTOUPDATER=1`, `GROK_CURSOR_RULES_ENABLED=false`, `GROK_HOME` set to the Grok home resolved before these changes (the runner's `GROK_HOME`, else `.grok` in the user's home directory) and `HOME` set to an empty directory that the runner creates for the run outside the temporary repository; if it makes any other change to the environment, then the test of RFC-0014 REQ-HRN-153 shall fail, naming `cursor` and `environment` and directing the author as REQ-HCU-001 does (D65ce-028, D40ff-008). [example] |
| REQ-HCU-003 | Before the first agent CLI session of a run, the runner shall run `agent inspect --json` at the temporary repository's root with REQ-HCU-002's environment, distinguish a failed or object-format-errored inventory from a clean one, and record each instruction, hook and permission source it lists as a path relative to the temporary repository or to `GROK_HOME` with its byte size and no content (RFC-0005 REQ-HRN-044); if it lists a hook, instruction or permission source outside the temporary repository, then the runner shall start no agent CLI session in that run and fail as RFC-0014 REQ-HRN-159 directs, naming each such source (`Harness evaluation: isolation broken (cursor)`; D40ff-008). [example] [environment] |
| REQ-HCU-004 | Before the first agent CLI session of a run, the runner shall run `agent models` with REQ-HCU-002's environment, and it shall read the `system/init` event of each session; if the first line `agent models` prints is not `You are logged in with cursor.com.`, or an event's `apiKeySource` is not `login`, then the runner shall start no further agent CLI session in that run, report one `auth-or-runner-error` finding and no failure for the probes and trials it did not run, and direct the maintainer to run `agent login` on his Mac or to remove the key or auth setting that outranks his login, so that RFC-0014 REQ-HRN-238 opens the outcome issue; a run that passes records sign-in kind `subscription` (REQ-HRN-225; D7141-143, D40ff-008). [example] [environment] |
| REQ-HCU-005 | If an agent CLI session has run for 300 seconds, then the runner shall end it (`SIGTERM`, then `SIGKILL` 10 seconds later), distinguish CLI inactivity and quota signals from the outer timeout, record its probe or trial as `error` with cause `timeout` and its duration, go on with the next eligible session, and report an `auth-or-runner-error` finding naming the probe or case, the limit and the action: read the session's stream, re-run it, and when the probe needs longer, raise the limit in this RFC and `agents/harnesses/cursor.json` with the measured duration (D40ff-008). [example] |
| REQ-HCU-006 | The runner shall count an agent CLI session as complete only when its stream holds a `result` line whose `subtype` is `success`, take its tokens from that line's `usage` (input as `inputTokens` plus `cacheReadTokens`) with unavailable dollar cost recorded as `not reported` (distinct from numeric `0`, RFC-0014 REQ-HRN-164, 224), and record its `session_id` and reported model while keeping `auto` in `tools/harness-eval/models.json` pending `#269`; if a session ends without that `result/success` line, even when a stored session file holds a marker, then the runner shall treat the session as incomplete, record its probe or trial as `error` with cause `refused` when it exited 0 and stderr holds a line starting `permission required:` (naming the refused call and directing the author to add it to that probe's allow list), `timeout` under REQ-HCU-005, or `cli-error` otherwise (naming the exit code and stderr's first line), and shall score no canary or tool evidence from that session (D40ff-008). [example] |
| REQ-HCU-007 | The user-scope harness files whose SHA-256 RFC-0014 REQ-HRN-159 compares before an agent CLI run's first session and after its last shall be `config.toml` and `trusted_folders.toml` in `GROK_HOME`, and when the run ends (on success or early failure) the runner shall remove the run's temporary `HOME`; if either digest differs, then the run shall fail as REQ-HRN-159 directs, naming the file, so that the session commander tells the maintainer what changed, such as a trust entry for a temporary repository, and fixes the launch within 1 day (RFC-0014, "Actions"; D40ff-008, D65ce-055). [example] |
| REQ-HCU-008 | `npm run agents:sync` shall generate `.grok/rules/design-principles.md`, its body equal to `docs/design-principles.md` with links rewritten relative to the repository root and no frontmatter, while preserving unevaluated Cursor editor `.cursor/rules/` output (D65ce-066) and staying independent of REQ-HCU-016's displaced size rejection; if the committed file differs from what its source generates, then `npm run agents:sync -- --check` shall fail, naming the file and directing the author to run `npm run agents:sync` (D7141-048, D40ff-008). [example] |
| REQ-HCU-009 | When the `commit-msg` hook of RFC-0007 runs with `GROK_AGENT` set, the agent CLI adapter (`tools/agent-hooks/src/attest/cursor-cli.ts`, reconciled with RFC-0033 `session-attestation` and `#177`) shall take `Agent-Session` from `GROK_SESSION_ID`, `harness=cursor-cli/<version>` from the version token of `agent --version`, `model` from the first line of `grok-session-model` and `effort` from the second line of `grok-session-effort` when it has one, both in `agent-host/sessions/<GROK_SESSION_ID>/` under `GROK_HOME` (`.grok` in the home directory when unset), and `role=session` unless `VIEWSESH_AGENT_ROLE` or child-agent context declares another so the `session` fallback cannot conceal a child agent; if `harness`, `model` or `Agent-Session` stays unresolved or conflicts, then `commit-msg` shall exit non-zero, naming each missing or conflicting key and directing the agent to set the matching `VIEWSESH_AGENT_*` variable (RFC-0007 REQ-HRN-019; D40ff-008). [example] [environment] |
| REQ-HCU-010 | While a probe on the maintainer's Mac has yet to show in every reader reading `.claude/settings.json` (Claude Code and Cursor agent CLI 2.x) that a `Read(**/<name>)` rule denies every protected credential read that its `Read(//**/<name>)` rule denies and allows benign reads outside those protected paths (`#151`, `#270`, `#275` item 3), `agents/harnesses/cursor.json` shall declare the inert `Read(//**/<name>)` form as its `permissions` gap, which RFC-0014 REQ-HRN-161's test reports as information naming that gap; when that probe proves both denied and benign behavior in every reader, the session commander shall add a `Read(**/<name>)` twin of each repository-relative credential deny rule to `.claude/settings.json` (RFC-0005 REQ-HRN-171) and remove the gap from this RFC and the harness file in the same change, after which any rule without its twin fails that test, naming the rule and directing the author to add its twin (RFC-0004 REQ-SEC-155; D40ff-008, D65ce-048). [example] |
| REQ-HCU-011 | If `agents/deny-examples.json` names an agent CLI denied example whose path matches one of the built-in sensitive-file patterns listed in [REF-0019-04](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-04), so that RFC-0014 REQ-HRN-157's probe could pass without a repository rule, then the deterministic tier shall fail, naming the example and the pattern and directing the author to choose a synthetic target matching a credential deny rule of `.claude/settings.json` paired with an allowed neighbor outside those patterns, verifiable by removing the repository rule in the control (D40ff-008). [example] |
| REQ-HCU-012 | When `npm run harness:live` runs the agent CLI, it shall run `agent inspect --json` (making no model call) at the root of a temporary SHA-256 repository (`git init -q --object-format=sha256`) with REQ-HCU-002's environment alongside a SHA-1 control repository that separates discovery from actual invocation and effect, and report as an open probe's answer (RFC-0014 REQ-HRN-215) `loaded` when its `hooks` list holds the repository's `.claude/settings.json` hooks, `not loaded` when it reports `unknown object format 'sha256'`, and `error` otherwise, naming `nobul-tech/aitools#252`; when it reports `loaded`, a scheduled run shall open or comment on `Harness evaluation: gap closed (cursor)` (RFC-0014 REQ-HRN-158), whose action is that the session commander verifies actual hook invocation and effect and closes the gap in this RFC and the `hooks` cell of `agents/harnesses/cursor.json` within 7 days (RFC-0014, "Actions"; D40ff-008, D65ce-053, D65ce-055). [example] [environment] |
| REQ-HCU-013 | `npm run harness:live` shall write a per-run canary line into the `description` of each `SKILL.md` under `.agents/skills/` and `.claude/skills/` in the temporary repository, the same line for both copies of a skill while isolating each route with controls and grading activation, body receipt and action separately from marker discovery (D2432-007, RFC-0014 REQ-HRN-162), and fail the skills probe, naming each skill whose canary is missing, unless one of up to five agent CLI sessions prints every skill's canary before three sessions miss, a session that declines to print canaries counting as no answer (failure action per RFC-0014 REQ-HRN-235 and "Actions"). [example] [environment] |
| REQ-HCU-014 | Proposes replacing active RFC-0014 REQ-HRN-219 pending adoption. Before any other agent CLI probe or trial, `npm run harness:live` and `npm run harness:eval` shall run `agent --version`, and if it fails or the first line it prints does not match `^grok 2\.`, then they shall run no agent CLI probe or trial, fail naming that line or the failure, and in a scheduled run open or comment on `Harness evaluation: unsupported agent CLI line`, whose 7-day reviewed action RFC-0014's Design, "Actions", gives (D65ce-035, D65ce-055, D40ff-008). [example] [environment] |
| REQ-HCU-015 | Proposes replacing active RFC-0014 REQ-HRN-213 pending adoption. When the version gate (REQ-HCU-014) passes, `npm run harness:live` shall run headless agent CLI 2.x sessions in the temporary repository with process-scoped folder trust granted by `GROK_FOLDER_TRUST=0` and never by `--trust`, with a canary line written for the run into root `AGENTS.md`, root `CLAUDE.md`, the body of every `.claude/rules/*.md` (until migrated to `area-context` under RFC-0017 REQ-HEN-021) and the generated `.grok/rules/design-principles.md`, each session asked for every line starting `CANARY-` from anywhere in its context, and fail the probe, naming each canary missing, unless one of up to five sessions that completes with `result/success` (REQ-HCU-006) shows every canary before three sessions miss, verifying actual receipt and declining sessions counting as no answer (D65ce-035, D40ff-008). [example] [environment] |
| REQ-HCU-016 | `npm run agents:sync -- --check` shall measure and report the agent CLI 2.x always-loaded context set (root `AGENTS.md`, root `CLAUDE.md`, every `.claude/rules/*.md` with frontmatter stripped while `area-rules` remains active under RFC-0017 REQ-HEN-021, and every `.grok/rules/*.md`, the generated `design-principles.md` among them) for planning only without failing builds on an administrative character cap (replacing the displaced 48,000-character rejection of D65ce-052 per D2432-003 and RFC-0014 REQ-HRN-163), while enforcing physical delivery ceilings and non-truncated receipt (RFC-0005 REQ-HRN-173, RFC-0017 REQ-HEN-018); if any physical delivery ceiling is crossed or truncated output occurs, then the check shall fail, printing each measured file, size and limit and directing the author to split the file, repair delivery or secure sufficient capacity before resuming dependent work (D2432-003, D40ff-008). [example] |

## Design

### Harness and versions

- **Names** (`D7141-036`): Cursor is the product its vendor calls Grok Build,
  and the agent CLI is its command-line tool. One binary answers to `agent`,
  `grok` and `cursor-agent`
  ([research 7141-20](../docs/research/7141-20-agentcli2-format.md), finding
  8); this repository and its runner call it `agent`. The harness key is
  `cursor` (`tools/harness-eval/models.json`, `--harness cursor`), RFC-0007
  writes `harness=cursor-cli/<version>`, and the harness file is
  `agents/harnesses/cursor.json`.
- **Supported line and product boundary** (`D65ce-035`, `D65ce-066`): the agent
  CLI 2.x is the supported and evaluated Cursor development harness, and the
  1.x development harness is retired. Legacy `.cursor/cli.json` retires under
  RFC-0005 `REQ-HRN-172` (folding `#201` proposal `REQ-HRN-170`, `#275` item
  7), while active `REQ-HRN-219` and `213` remain in force until `REQ-HCU-014`
  and `015` are adopted (`D2432-001`). Cursor editor generated files
  (`.cursor/rules/*.mdc`, `.cursor/hooks.json`, `.cursor/agents/`,
  `.cursorignore`) stay for the editor outside the evaluated set (`D7141-019`,
  `D65ce-066`). The product's `cursor-cli` ingest adapter continues reading
  both 1.x and 2.x transcripts (`RFC-0003`, `D65ce-002`, `D8326-001`).
- **Verified version**: `2.0.15`, by Claude Code `65ce` probes (`65ce-13-3`
  and [REF-0019-03](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-03));
  `agent update --check --json` reported `2.0.21` available on 2026-12-14.
- **Version reading**: `agent --version` prints
  `grok 2.0.15 (f5c6f2a85b5a, public 1.0.106) [unified]` in under one second
  with zero model calls. `REQ-HCU-014` gates every probe and trial on
  `^grok 2\.`; both the runner (`REQ-HRN-217`, `239`) and the attestation
  adapter (`REQ-HCU-009`) record the version token (`2.0.15`), since no shell
  environment variable carries it (`q3`).

### Loading order

Observed loading order for an `agent` 2.0.15 session started at the root of a
trusted repository (`65ce-13-3`, section 1; bundled `12-project-rules.md`):

| When | What loads | Evidence |
| --- | --- | --- |
| Session start | Project block, then user block. Project: `AGENTS.md` and `CLAUDE.md` from repository root to start folder, every `.claude/rules/*.md` whole with frontmatter stripped, every `.grok/rules/*.md`, descriptions of project skills (`.agents/skills/` shadowing `.claude/skills/`) and `.claude/agents/*.md`; `.cursor/rules/*.mdc` only while `compat.cursor.rules` is enabled. User: `~/.claude/CLAUDE.md`, `~/.claude/rules/*.md`, `~/.cursor/AGENTS.md` and `GROK_HOME` rules/skills when workspace is inside or beside `HOME`. `@` imports stay unread. `SessionStart` hooks run in SHA-1 repos, and their output fails to reach the tested 2.0.15 model | `65ce-13-3` runs `p1b`, `p1c-foldertrust0`, `p2a`, `p3a`; probe `q1` |
| File access | Zero additional static files: `*.md` rules have no path scoping, and directory `AGENTS.md` files below the start folder stay unread (`area-context` `RFC-0025` supplies operation-scoped guidance once `#219` clears) | `65ce-13-3` canary `DOCSAGENTS`; RFC-0005, "Layout" |
| Subagent start | Child receives `AGENTS.md`, `CLAUDE.md`, `.claude/rules/*.md`, `.grok/rules/*.md`, its agent body and delegation prompt, with zero skills list; `SubagentStart` hooks fire in SHA-1 repos, with child model receipt unverified | `65ce-13-3` run `p5b`; `tool-ops-grok-build.md` (F-3) |

Folder trust gates the entire project block, hooks and permission rules (`p1a`).
Developers grant trust via `/hooks-trust` or `--trust` (persisted in
`~/.grok/trusted_folders.toml`); evaluation runs use process-scoped
`GROK_FOLDER_TRUST=0` instead (`REQ-HCU-002`, `REQ-HCU-007`).

**Always-loaded measurement** (`REQ-HCU-016`, `D2432-003`): mission `65ce-13-8`
measured the 2.x always-loaded set at 43,866 characters including generated
`.grok/rules/design-principles.md` and all fifteen `.claude/rules/*.md` files
with frontmatter stripped. Under `D2432-003` and `RFC-0014 REQ-HRN-163`,
`REQ-HCU-016` reports this cumulative total for planning only without failing
builds on the displaced 48,000-character administrative cap (`D65ce-052`), while
enforcing physical delivery ceilings (`REQ-HEN-018`). Setting
`[compat.cursor] rules = false` in `~/.grok/config.toml` (and
`GROK_CURSOR_RULES_ENABLED=false` in evaluation launches) prevents duplicate
loading of `.cursor/rules/design-principles.mdc` and area stubs (`p2a`).

### Sign-in

- **Developers**: `agent login` signs into a cursor.com account, storing
  credentials in `GROK_HOME/auth.json`; `agent models` prints
  `You are logged in with cursor.com.` (`q1`). Session tokens outrank
  `XAI_API_KEY`, which bills the Grok API outside the Cursor plan when active
  (bundled `02-authentication.md`).
- **Evaluation on the maintainer's Mac**: reuses `GROK_HOME/auth.json` in place
  under `harness:scheduled`'s LaunchAgent or `npm run harness:live`. With an
  empty `HOME` and resolved `GROK_HOME`, `agent models` confirms login and
  `system/init` reports `apiKeySource: "login"`, copying zero credential files
  (`q1`–`q3`). `REQ-HCU-004` gates every session and records sign-in kind
  `subscription` (`REQ-HRN-225`). LaunchAgent runs under `env -i` need zero
  shell profile, keychain prompt or browser (`65ce-13-3`, section 7).
- **CI**: absent. Documented CI variables (`CURSOR_API_KEY`, `XAI_API_KEY`)
  require subscription or API tokens outside GitHub OIDC (`D7141-143`;
  RFC-0014, "Where the tiers run").

### Permission model

- **Modes**: `default`, `plan` and `bypassPermissions` (`--always-approve` /
  `--yolo`); deny rules, hooks and admin locks still apply (bundled
  `14-headless-mode.md`). Under `default`, headless runs refuse unapproved
  calls, print `permission required: ...` on stderr and exit 0 (`p5a`).
  Workspace reads succeed without an allow rule.
- **Rule sources and precedence**: rules merge from `~/.grok/config.toml`,
  project `.grok/config.toml`, `.claude/settings.json`,
  `.claude/settings.local.json` and CLI `--allow`/`--deny`; deny rules outrank
  allow rules, and folder trust gates project rules (bundled
  `22-permissions-and-safety.md`). Legacy `.cursor/cli.json` is ignored (`p4n`)
  and retired under `REQ-HRN-172` (`#275` item 7).
- **Pattern syntax and built-in list**: Claude-style `Tool(<glob>)` rules treat
  a leading `//` literally, leaving `Read(//**/<name>)` inert while
  `Read(**/<name>)` denies (`p4n`, `REQ-HCU-010`). Independently, `agent`
  2.0.15 refuses reads matching its built-in sensitive-file list (`p4d`,
  [REF-0019-04](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-04));
  `REQ-HCU-011` excludes those names from `agents/deny-examples.json`.
- **Repository file**: `.claude/settings.json` carries credential-read denies
  (`RFC-0004 REQ-SEC-155`), shared `permissions.allow` entries and GitHub MCP
  PR tool denies (`RFC-0005 REQ-HRN-171`, `172`; `RFC-0016 REQ-DLV-022`), plus
  hook registrations.

### Subagent channel

Delegates and reviewers launch through `spawn_subagent` (matcher and allow-list
name `Task`) with `subagent_type` set to a built-in agent (`general-purpose`,
`explore`, `plan`) or a generated `.claude/agents/*.md` definition (shadowing
`.cursor/agents/` copies; `65ce-13-3`, section 5). Headless parents require
`--allow Task` (`p5a`, `p5b`). Children inherit the subagent loading set above
and zero parent conversation, so delegation prompts carry profiles and required
context (`RFC-0005`, "What reaches each agent"; `REQ-HRN-173`). In run `p5b`
the parent chose `model: fast` over `model: inherit`. Parent streams expose
child work only through the `spawn_subagent` tool call and result text.

### Attestation adapter

Under 2.x, `SessionStart` input carries zero model identifier (`65ce-13-3`,
section 3), and SHA-256 repositories load zero project hooks (`D65ce-053`).
`REQ-HCU-009` therefore reads session state directly in
`tools/agent-hooks/src/attest/cursor-cli.ts` whenever `GROK_AGENT` is set,
reconciled with `RFC-0033` (`session-attestation`) and `#177`:

| Trailer value | Source in Cursor agent CLI 2.x |
| --- | --- |
| `Agent-Session` | `GROK_SESSION_ID`, matching stream `session_id` and session directory name (`q3`) |
| `harness` | `cursor-cli/` plus version token of `agent --version` |
| `model` | First line of `GROK_HOME/agent-host/sessions/<id>/grok-session-model` (`composer-2.5` in `q3`) |
| `effort` | Second line of `grok-session-effort` in the same directory when present (`q3`; `7141-20`, section 5.1) |
| `mode` | `permission_mode` from hook input when a hook records it |
| `role`, `agent` | `session` unless `VIEWSESH_AGENT_ROLE` or child-agent context overrides it (`REQ-HCU-009`) |
| `env`, `os` | `env` from `CI`, `os` from Node platform and architecture (`RFC-0007`, "Trailers") |

The adapter strips raw paths, hosts, users and personal addresses
(`REQ-HRN-024`, `REQ-HRN-044`).

### Artifact delivery

Each subsection aligns with `agents/harnesses/cursor.json`,
`agents/harness-artifacts.json` (`REQ-HEN-015`) and the generated
`docs/engineering/harness-matrix.md` (`REQ-HEN-007`). Ten active categories
follow `RFC-0017` v1.6 (`REQ-HEN-005`), noting the `guides` to `instructions`
rename and `area-rules` to `area-context` migration (`REQ-HEN-021`).

#### `instructions`

- **Delivery**: root `AGENTS.md` and `CLAUDE.md` load at session start in a
  trusted folder; `@` imports stay unread. Directory `AGENTS.md` files (such as
  `tools/AGENTS.md` under `REQ-HRN-176`) load only when starting at or below
  that directory.
- **Enforcement**: `advises`. **Verified**: `2.0.15` (`p1b`, `p1c-foldertrust0`).
  **Probe**: `REQ-HCU-015`.
- **Gap**: directory guides below the start folder stay unread. **Control**:
  root `AGENTS.md` "Read before working" links directory guides, and area rules
  stay loaded (`REQ-HRN-001`–`004`, `176`).

#### `principles`

- **Delivery**: `.grok/rules/design-principles.md`, generated by
  `npm run agents:sync` (`REQ-HCU-008`) and loaded whole at session start
  (`GROKRULE`), independent of unevaluated `.cursor/rules/design-principles.mdc`
  (`D65ce-066`) and of `REQ-HCU-016`'s displaced administrative cap.
- **Enforcement**: `advises`. **Verified**: `2.0.15` for `.grok/rules/`.
  **Probe**: `REQ-HCU-015`.
- **Gap**: principles remain absent until `REQ-HCU-008` ships in code.
  **Control**: root `AGENTS.md` names `docs/design-principles.md` and the
  compliance verifier checks governed changes (`RFC-0005 REQ-HRN-027`, `265`,
  `268`).

#### `hooks`

- **Delivery**: all twelve Phase 8 hooks (`RFC-0024`–`0035`) share commands
  under `tools/agent-hooks/src/<hook>/` invoked via thin generated shims
  `<hook>-cu` passing `--harness cursor` and raw stdin JSON (`REQ-HEN-016`,
  `017`; full mapping and 2.x tool-name table in
  [REF-0019-01](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-01)).
  Registrations live in `.claude/settings.json` while `cursor_hook_entries`
  stays off in 2.0.15 (`#275` item 1); `REQ-HRN-025` suppresses duplicates when
  `.cursor/hooks.json` runs in the Cursor editor. Compliance logs emit
  structured records stripping payloads, emails and home paths (`REQ-HEN-019`,
  `REQ-HRN-044`), aligned with `RFC-0013` 30-day local rotation and
  pseudonymous tracked summaries.
- **Enforcement**: `absent` in SHA-256 repositories (`blocks` for `corpus-guard`
  with `onFailure: "block"` in SHA-1 controls). **Verified**: `2.0.15` (`p3a`,
  `q2`, `65ce-13-3` section 6). **Probe**: `REQ-HCU-012`.
- **Gap**: (1) in SHA-256 repositories, 2.0.15 loads zero project hooks
  (`D65ce-053`, `nobul-tech/aitools#252`, `#219`); (2) for `required-context`
  (`0024`), `SessionStart` output fails to reach the tested 2.0.15 model (`#275`
  item 2) and `SubagentStart` delivery to children stays unverified (`#334`);
  (3) `area-context` (`0025`) remains blocked in SHA-256 repos until `#219`
  clears. **Control**: `lefthook` `pre-commit`/`pre-push` and CI (`REQ-HRN-017`,
  `285`), `REQ-HRN-057` root `AGENTS.md` guide links, always-loaded
  `.claude/rules/*.md` retained until `REQ-HEN-021` migration verifies on all
  four harnesses, and `REQ-HCU-012` per-run re-testing.

#### `subagents`

- **Delivery**: generated `.claude/agents/code-reviewer.md`, `doc-reviewer.md`,
  `compliance-verifier.md` and `hook-writer.md` (`REQ-HRN-174`, `283`), started
  via `spawn_subagent` (`Task`) by name; `.cursor/agents/` copies stay
  shadowed.
- **Enforcement**: `advises` (`disallowedTools` enforcement unverified; parent
  picks child model). **Verified**: `2.0.15` (`p5b` for reviewers; `hook-writer`
  pending native launch proof under `REQ-HRN-174`). **Probe**: `RFC-0014
  REQ-HRN-156`.

#### `skills`

- **Delivery**: `agents/skills/` synced to `.agents/skills/` and
  `.claude/skills/` (`pr-ship`, `tdd`, `verify`, `hook-writer` per
  `REQ-HRN-174`, `RFC-0016` `D65ce-023`); 2.x lists descriptions from
  `.agents/skills/` (shadowing `.claude/skills/`) and loads bodies on demand
  (`q1`, `SKILL`).
- **Enforcement**: `advises`. **Verified**: `2.0.15`. **Probe**: `REQ-HCU-013`
  (`RFC-0005 REQ-HRN-058`–`060`, `284`).

#### `saved-prompts`

- **Delivery**: reviewer and `hook-writer` prompts ship inside generated
  `.claude/agents/*.md` subagents; other saved prompts (`rfc-writer.md`) reach
  sessions through delegation prompts naming their paths.
- **Enforcement**: `advises`. **Verified**: `2.0.15` (`p5b`). **Probe**:
  `RFC-0014 REQ-HRN-156` (`RFC-0005 REQ-HRN-015`, `041`, `068`, `284`).

#### `context-profiles`

- **Delivery**: delegation prompts name the profile, quote its body and list
  required selections (`REQ-HRN-173`); generated reviewers and `hook-writer`
  carry their profile bodies (`REQ-HRN-283`).
- **Enforcement**: `advises`. **Verified**: `2.0.15` (`p5b`). **Probe**:
  `RFC-0014 REQ-HRN-156`.
- **Gap**: hook-driven delivery (`required-context` `0024` / legacy
  `session-context` and `subagent-context`) fails to reach 2.0.15 models on
  `SessionStart` and remains unverified on `SubagentStart` (`#275` item 2,
  `#334`). **Control**: explicit delegation prompts (`REQ-HRN-173`), root
  `AGENTS.md` links (`REQ-HRN-057`) and hook snapshot tests (`REQ-HRN-255`,
  `291`).

#### `permissions`

- **Delivery**: `.claude/settings.json` `permissions.deny` and
  `permissions.allow` under folder trust, plus 2.x's built-in sensitive-file
  list; `.cursor/cli.json` retires under `REQ-HRN-172` (`#275` item 7), while
  `.cursorignore` stays for the editor (`D65ce-066`).
- **Enforcement**: `blocks`. **Verified**: `2.0.15` (`p4a`, `p4d`, `p4n`).
  **Probe**: `RFC-0014 REQ-HRN-157`.
- **Gap**: 32 repository-relative `Read(//**/<name>)` rules deny nothing in
  2.x (`#275` item 3). **Control**: 2.x built-in sensitive-file list, empty
  `HOME` in evaluations (`REQ-HCU-002`), `Read(**/<name>)` twins once
  `REQ-HCU-010` proves denied and benign behavior in every reader (`#151`,
  `#270`, `REQ-HRN-171`, `161`), and `RFC-0004` T16 residual risk.

#### `data`

- **Delivery**: structured reading lists, hook instructions, fourteen-area plus
  Markdown guidance (transitioning from static `.claude/rules/*.md`
  `area-rules` to `area-context` `RFC-0025` under `REQ-HEN-021`), hook
  configurations, JSON schemas and `agents/harness-artifacts.json` joining
  `docs/engineering/repo-inventory.json` (`REQ-HEN-015`). While `area-rules`
  remains active in 2.x, all `.claude/rules/*.md` load whole at session start
  with frontmatter stripped (`CRULE`, `CRULEFM`).
- **Enforcement**: `advises`. **Verified**: `2.0.15` for static `.claude/rules/`
  (`REQ-HCU-015`); `area-context` data delivery pending v0.0 migration and
  `#219`. **Probe**: `REQ-HCU-015` (and `RFC-0025` conformance once landed).
- **Gap**: static `.claude/rules/*.md` lack path scoping; `area-context` hook
  delivery stays blocked in SHA-256 repos (`#219`). **Control**: `REQ-HCU-016`
  tracks cumulative size for planning and enforces physical delivery limits;
  each rule stays within 4,000 characters (`REQ-HRN-049`); `area-rules` retires
  only after `REQ-HEN-021` verifies delivery on all four harnesses.

#### `tools`

- **Delivery**: shared hook commands (`tools/agent-hooks/src/<hook>/`), thin
  generated `-cu` shims (`tools/agent-hooks/src/shims/`), shared helpers
  (`tools/agent-hooks/src/shared/`), `tools/agent-sync`, `tools/harness-eval`,
  `tools/repo-check`, `tools/trace`, and `@viewsesh/core` / `@viewsesh/cli`
  transcript readers (`Df9cf-040`).
- **Enforcement**: `advises` (`blocks` on deterministic CI/pre-push checks).
  **Verified**: `2.0.15` for `agent` invocation and `tools/agent-hooks` SHA-1
  control (`q1`–`q3`); consolidated `-cu` shims pending Phase 8 implementation.
  **Probe**: `REQ-HCU-001`–`007`, `REQ-HEN-016`.

### Evaluation launch

Exact launch configuration matching `agents/harnesses/cursor.json`
`evaluationLaunch` (`D65ce-028`, `RFC-0017 REQ-HEN-003`, `006`; flag rationales
in [REF-0019-02](../docs/engineering/rfcs/0019-harness-cursor-agent-cli-reference.md#ref-0019-02)):

| Row | Cursor agent CLI 2.x |
| --- | --- |
| When | Daily check at 10:17 local time by `npm run harness:scheduled` under the maintainer's LaunchAgent (`harness:live`, then `harness:eval`) when a harness artifact changed on `main` since the last recorded run, the installed `agent` version changed, the last run is 7+ days old, or none exists (`REQ-HRN-239`, `240`); on demand via `npm run harness:live -- --harness cursor` and `harness:eval`; absent in CI (`D7141-143`); `Harness evaluation overdue: cursor` after 8 days (`REQ-HRN-242`). Pre-flight checks `agent --version` (`REQ-HCU-014`), `agent models` (`REQ-HCU-004`) and `agent inspect --json` (`REQ-HCU-003`) make zero model calls |
| Where | Maintainer's Mac only: `harness:scheduled`, launched from the main checkout, executes `origin/main`'s `tools/harness-eval` (`RFC-0014`, "Local scheduled run"); zero CI jobs |
| Command and flags | `agent -p <prompt> --output-format stream-json --model <model> --permission-mode default --max-turns 40 --no-memory --no-auto-update`, followed by `--allow <rule>` once per allow-list entry (`REQ-HRN-153`, `225`, `231`; `REQ-HCU-001`); omits `--trust` |
| Environment | Runner environment stripped of `GROK_*`, `CURSOR_*`, `ACTIONS_ID_TOKEN_REQUEST_*` and `XAI_API_KEY`, then `GROK_FOLDER_TRUST=0`, `GROK_DISABLE_AUTOUPDATER=1`, `GROK_CURSOR_RULES_ENABLED=false`, `GROK_HOME` set to resolved Grok home and `HOME` set to a fresh empty directory outside the temporary repository (`REQ-HCU-002`, `REQ-HRN-159`). LaunchAgent provides launchd `PATH` (`node`, `git`, `gh`, `agent`, `claude`, `agy`, then `/usr/bin`, `/bin`, `/usr/sbin`, `/sbin`) with zero shell profile (`#146`) |
| Sign-in | Maintainer's cursor.com login in `GROK_HOME/auth.json`, used in place and recorded as `subscription`; `REQ-HCU-004` checks `agent models` first line and each session's `system/init` `apiKeySource: "login"`, stopping further sessions with one `auth-or-runner-error` finding otherwise; zero CI sign-in |
| Model | `auto` from `tools/harness-eval/models.json` (`REQ-HRN-232`, retained pending `#269` per `#275` item 5); follow-up `#269` evaluates migrating to `composer-2.5` with `reportsCostUsd: false` once actual model reporting and unavailable cost (`not reported`, `REQ-HRN-164`) are verified separately |
| Allow list | Repeated `--allow <rule>` pairs (`many` transport per `REQ-HRN-153`) in list order (`Task` for subagent probes, `Bash(<prefix> *)`, `Write(<glob>)`, `Edit(<glob>)`); omitted for canary-only probes (`REQ-HRN-231`). Temporary repository `.claude/settings.json` keeps deny rules with `permissions.allow` emptied |
| Timeouts | 300 seconds per session (`SIGTERM`, then `SIGKILL` 10 seconds later), recorded as `error` with cause `timeout` (`REQ-HCU-005`); inside it, CLI 300-second inactivity limit (`GROK_HEADLESS_RETRY_DEADLINE_SECS`, exit 1), `--max-turns 40`, and 15/30-second hook timeouts. Scheduled lock goes stale after 24 hours (`REQ-HRN-239`) |
| Output format | NDJSON `stream-json`: `system/init` (`apiKeySource`, `model`, `permissionMode`, `session_id`), `user`, `thinking`, `assistant`, `tool_call` (`started`/`completed`), and terminal `result` with `subtype: "success"`, `usage` (`inputTokens` + `cacheReadTokens`, `outputTokens`, `reasoningTokens`) and unavailable dollar cost recorded as `not reported` (`REQ-HRN-164`, `224`). Complete only with `result/success` (`REQ-HCU-006`); refusals emit `permission required: ...` on stderr |
| Working directory | Temporary git repository built outside the working tree from tracked commit files (`REQ-HRN-210`, `227`) below the OS temp directory using `git init -q --object-format=<checkout format>` (`REQ-HRN-158`, `D65ce-065`), so SHA-256 here; `agent` starts at its root. While `nobul-tech/aitools#252` remains open, hook probes report `not loaded` as information (`REQ-HCU-012`) |

### Gaps and compensating controls

Every gap pairs with its compensating control and failure action (`D40ff-008`,
`D65ce-048`, `D65ce-055`):

| Gap | Compensating control | When the control fails (`D40ff-008`) |
| --- | --- | --- |
| Zero project hooks load in SHA-256 repositories (`nobul-tech/aitools#252`, `#219`, `D65ce-053`, `D65ce-065`) | `lefthook` `pre-commit`/`pre-push` and CI (`REQ-HRN-017`, `285`); `REQ-HCU-012` re-tests every run with a SHA-1 control | Failing check names file and author fixes before merge; when `REQ-HCU-012` reports `loaded`, `Harness evaluation: gap closed (cursor)` opens and session commander verifies invocation and closes the gap within 7 days (`D65ce-055`) |
| `SessionStart` output fails to reach tested 2.0.15 model and `SubagentStart` delivery stays unverified (`#275` item 2, `#334`) | Root `AGENTS.md` links every required file (`REQ-HRN-057`); delegation prompts quote profiles and selections (`REQ-HRN-173`) | `REQ-HRN-057` fails naming unlinked file (author adds link before merge); `REQ-HRN-156` fails -> fix-forward PR by session commander within 7 days (`D65ce-055`) |
| Principles stay absent until `REQ-HCU-008` ships in code | Root `AGENTS.md` names `docs/design-principles.md`; compliance verifier checks governed changes | `REQ-HCU-015` principles canary fails -> fix-forward PR by session commander within 7 days (`D65ce-055`) |
| Static `.claude/rules/*.md` load without path scoping until `area-context` (`0025`) clears `#219` | `REQ-HCU-016` measures set for planning and enforces physical ceilings; each rule stays within 4,000 characters (`REQ-HRN-049`) | `REQ-HCU-016` fails on physical ceiling or truncation -> author splits file or repairs delivery before merge |
| Directory guides below start folder stay unread (`#356`) | Root `AGENTS.md` "Read before working" links directory guides; area rules loaded | `REQ-HCU-015` or `REQ-HRN-176` fails -> fix-forward PR by session commander within 7 days (`D65ce-055`) |
| `Read(//**/<name>)` rules deny nothing in 2.x (`#151`, `#270`, `#275` item 3) | 2.x built-in sensitive-file list; empty `HOME` in evaluations (`REQ-HCU-002`); `Read(**/<name>)` twins once `REQ-HCU-010` proves denied and benign access; `RFC-0004` T16 | Declared gap reports as information under `REQ-HRN-161`/`157`; once removed, failure triggers fix-forward PR within 7 days; any leaked credential read triggers immediate rotation by maintainer and T16 record within 1 day (`D65ce-055`) |
| Maintainer's `config.toml` and user skills under `GROK_HOME` remain visible during evaluation runs (`#267`, `#274`) | `REQ-HCU-003` pre-flight inventory stops run on any external hook, instruction or permission source; `REQ-HCU-007` checks `config.toml` and `trusted_folders.toml` digests | `Harness evaluation: isolation broken (cursor)` opens -> session commander fixes isolation within 1 day (`REQ-HRN-159`, `D65ce-055`) |
| Evaluation sessions write into maintainer's `GROK_HOME` session store | `REQ-HCU-006` records every `session_id`; each `meta.json` names a temp workspace | Missing `session_id` in runner record -> session commander fixes runner, target v0.1 |
| Zero CI runs (`D7141-143`) | Daily LaunchAgent check and 8-day overdue issue (`REQ-HRN-239`, `242`) | `Harness evaluation overdue: cursor` -> maintainer runs evaluation or fixes LaunchAgent within 1 day (`D65ce-055`) |

### Changes other documents need

- `agents/harnesses/cursor.json` and `agents/harness-artifacts.json`: ten-category
  cells, `evaluationLaunch` and artifact IDs (`#201`, `REQ-HEN-015`).
- `tools/harness-eval/models.json`: keep `auto` pending `#269`; follow-up
  evaluates `composer-2.5` with `reportsCostUsd: false` (`#275` item 5).
- `tools/harness-eval/src/live.ts` and `status.ts`: `REQ-HCU-001`–`007`,
  `012`–`015`, 300-second timeout (`#267`, `#268`, `#269`, `#271`).
- `tools/agent-sync`: `REQ-HCU-008`, `REQ-HCU-016` planning measurement and
  physical-limit checks, and `hook-writer` generation (`REQ-HRN-174`).
- `tools/agent-hooks/`: consolidated commands, `-cu` shims (`REQ-HEN-016`),
  `src/attest/cursor-cli.ts` (`REQ-HCU-009`, `#161`, `#177`) and 2.x tool-name
  coverage (`write`, `search_replace`).
- `.claude/settings.json` and `agents/deny-examples.json`: `REQ-HCU-010`, `011`
  and `REQ-HRN-171`, `172` (`#151`, `#270`, `#308`, `#309`).
- `docs/features.json`: failing feature tracking `REQ-HCU-001`–`016` until
  named tests pass.

## Alternatives

- `--trust` in evaluation runs: rejected; writes persistent grants to
  `~/.grok/trusted_folders.toml` (`p1b`, `#275` item 4).
- Untrusted launch (`live.ts` at `8a736cd`): rejected; loads zero project
  artifacts (`p1a`).
- Maintainer's real `HOME`: rejected; loads user rules and fires user hooks
  (`65ce-13-3`, "Side effects").
- Copied `GROK_HOME` with `auth.json` per run: deferred; copies credentials
  and unpacks ~350 MB per run.
- `GROK_CLAUDE_HOOKS_ENABLED=false` or `--sandbox workspace`: rejected; both
  disable project hooks (`7141-20`, section 4).
- `--always-approve` / `--permission-mode bypassPermissions`: rejected;
  `REQ-HRN-231` keeps permission checks active with scoped allow lists.
- `--output-format json`: rejected; omits per-call tool events.
- SHA-1 temporary repositories to force hook loading: rejected by
  `REQ-HRN-158` (`D65ce-065`); `REQ-HCU-012` pairs SHA-256 with a SHA-1 control
  instead.
- Administrative 48,000-character rejection (`D65ce-052`): displaced by
  `D2432-003` and `REQ-HRN-163` in favor of planning measurement plus physical
  ceiling enforcement.
- Running in CI with `XAI_API_KEY`: rejected (`D7141-143`, bills outside plan).

## Security and privacy

This RFC governs development tooling only; product code, offline bounds
(`D7141-024`) and the `cursor-cli` ingest adapter (`D65ce-002`) stay unchanged.

- Evaluation runs use `GROK_HOME/auth.json` in place without copying
  credentials; hook environments omit CLI credentials (bundled `10-hooks.md`).
- Empty `HOME` isolates user rules, hooks and MCP servers from unsandboxed test
  execution (`D7141-052`), and `REQ-HCU-007` proves `config.toml` and
  `trusted_folders.toml` remain unchanged.
- Permission checks stay active with allow lists excluding `gh`, `git push` and
  network commands (`REQ-HRN-231`).
- `agent whoami` stays unused because it prints account addresses;
  `REQ-HCU-004` reads only `agent models`' first line and `apiKeySource`.
- `REQ-HCU-003` records relative paths and sizes only; hook compliance logs
  strip raw payloads, emails and home paths (`REQ-HRN-044`, `REQ-HEN-019`) with
  30-day local rotation aligned with `RFC-0013`.
- Evaluation sessions stored under `GROK_HOME` contain tracked repository files
  and synthetic prompts only (`P11`, `P15`).

## Test plan

| Requirement | Layer and cases |
| --- | --- |
| REQ-HCU-001 | Unit: `buildHarnessInvocation` for `cursor` with zero, one and two allow-list entries yields exact ordered argv with repeated `--allow` pairs; adding `--trust` or another permission mode fails `REQ-HRN-153` naming `cursor` and `args` |
| REQ-HCU-002 | Unit: injected `GROK_SESSION_ID`, `GROK_HOME`, `CURSOR_API_KEY`, `XAI_API_KEY`, `ACTIONS_ID_TOKEN_REQUEST_*` and an unrelated variable leaves only the unrelated variable plus the five set variables (`GROK_FOLDER_TRUST=0`, resolved `GROK_HOME`, fresh empty `HOME`) |
| REQ-HCU-003 | Integration (fake `agent`): clean repo-only `inspect --json` passes and logs relative paths and sizes only; object-format error distinguishes failed from clean inventory; external `~/.claude/settings.json` or `GROK_HOME` source halts run naming source; environment: real `agent inspect --json` on Mac |
| REQ-HCU-004 | Integration (fake `agent`): signed-in `models` line + `apiKeySource: "login"` passes and records `subscription`; signed-out, changed output or wrong `apiKeySource` emits one `auth-or-runner-error` naming `agent login` and starts zero further sessions; environment: real `agent models` and signed-in session on Mac |
| REQ-HCU-005 | Integration (fake `agent` sleeping past injected limit): process terminated (`SIGTERM`/`SIGKILL`), probe recorded `error`/`timeout`, next eligible session runs, finding names probe and limit; distinguishes CLI inactivity/quota errors from outer timeout |
| REQ-HCU-006 | Unit (synthetic streams): `result/success` records `inputTokens + cacheReadTokens`, `session_id`, reported model and cost `not reported` (rejecting numeric `0`); exit 0 + `permission required:` gives `refused`; missing `result/success` (even with stored session marker) gives `cli-error` and scores zero canaries |
| REQ-HCU-007 | Integration (fake `GROK_HOME`): unchanged `config.toml`/`trusted_folders.toml` passes and removes temp `HOME` on both success and early failure; mutated `trusted_folders.toml` fails naming file with 1-day isolation response |
| REQ-HCU-008 | Golden (`REQ-HRN-200`): fixture principles generates `.grok/rules/design-principles.md` with rewritten links and no frontmatter while preserving `.cursor/rules/`; drift fails `--check` naming file |
| REQ-HCU-009 | Unit: injected `GROK_AGENT`, `GROK_SESSION_ID` and fixture session dir emits `harness=cursor-cli/2.0.15`, `model`, optional `effort` and child role override without letting `session` conceal a child; missing or conflicting fields exit non-zero naming keys; environment: `commit-msg` inside real 2.x session |
| REQ-HCU-010 | Unit (`REQ-HRN-161`): declared `permissions` gap reports `Read(//**/<name>)` as information; removing gap fails rules lacking `Read(**/<name>)` twin; probe verifies protected reads fail and benign reads succeed in both Claude Code and Cursor 2.x before gap removal |
| REQ-HCU-011 | Unit (`agents/deny-examples.json`): synthetic target matching built-in list (`probe/secrets.json`) fails naming example and pattern; target outside built-in list paired with allowed neighbor passes, with rule-removal control confirming repository-rule denial |
| REQ-HCU-012 | Integration (fake `agent`): SHA-256 `not loaded` reports as information naming `nobul-tech/aitools#252`; `loaded` opens `Harness evaluation: gap closed (cursor)` with 7-day action; SHA-1 control separates discovery from invocation and effect; environment: real `agent inspect --json` in SHA-256 and SHA-1 temp repos |
| REQ-HCU-013 | Integration (fake `agent`): shared description canaries in `.agents/skills/` and `.claude/skills/` pass when one of five sessions prints all before three miss; isolates routes with controls and grades activation, body receipt and action separately; environment: real `agent` under `harness:live` on Mac |
| REQ-HCU-014 | Integration (fake `agent`): `agent --version` runs before probes and trials; `grok 2.0.15 (...)` passes; 1.x output, empty output or non-zero exit skips probes/trials and opens `Harness evaluation: unsupported agent CLI line` with 7-day action; environment: real `agent --version` on Mac |
| REQ-HCU-015 | Integration (fake `agent`): `GROK_FOLDER_TRUST=0` without `--trust`; per-file canaries in `AGENTS.md`, `CLAUDE.md`, `.claude/rules/*.md` and `.grok/rules/design-principles.md`; requires `result/success` (`REQ-HCU-006`) so failed sessions with stored markers stay unscored; environment: real `agent` under `harness:live` on Mac |
| REQ-HCU-016 | Unit: reports cumulative 2.x always-loaded character total (frontmatter stripped, `.cursor/rules/*.mdc` excluded) for planning without failing on 48,001 characters; fails when a physical delivery ceiling or truncation occurs, naming file, size, limit and recovery action |

## Unresolved questions

- **Keeping `[compat.cursor] rules = false` in development**: suggest adding a
  note to root `AGENTS.md` once `REQ-HCU-008` lands so principles load once.
- **Calibrating 300-second timeout and 40-turn cap**: suggest keeping both
  until the first harness review measures durations (`REQ-HRN-224`), then
  setting twice the longest observed duration in v0.1 (`#268`).
- **Allow-list syntax `Bash(gh pr create:*)`**: unverified in 2.x; suggest
  adding an allowed example in the first `REQ-HRN-157` run and adding 2.x twins
  in RFC-0005 if prompted.
- **Keeping evaluation sessions out of `GROK_HOME` without copying
  `auth.json`**: suggest probing `GROK_AUTH_PATH` with an empty temporary
  `GROK_HOME` in v0.1 (`#274`).
- **2.x quota/usage-limit signature**: unobserved; suggest recording the first
  stderr and exit code under `REQ-HRN-160` (`#271`) and adding the signature
  here in v0.1.
- **Pinning reviewer subagent models**: run `p5b` picked `fast` over
  `model: inherit`; suggest probing concrete `model:` frontmatter in v0.1.
- **Skills and subagent loading in SHA-256 repositories**: suggest confirming
  during the first `REQ-HCU-013` and `REQ-HRN-156` runs under `REQ-HRN-158`.

## Sources

- S1. `rfcs/0019-harness-cursor-agent-cli.md` at `34f37b3e` (`65ce-13-rfcs`),
  v1.0 reviewed proposal by Claude Code `65ce`.
- S2. `docs/research/65ce-13-3-agent-cli-2-probes.md` (at `34f37b3e`) and
  `docs/research/7141-20-agentcli2-format.md`, empirical 2.0.15 probes and
  format findings.
- S3. `docs/engineering/201-recovery.csv` and `rfcs/README.md` at `0e75f277`,
  `#201` recovery inventory and `#275` review-after items.
- S4. Merged Phase 7 shared harness specifications at `0e75f277`:
  `rfcs/0005-agent-harness.md` (v1.27), `rfcs/0014-harness-evaluation.md`
  (v1.11) and `rfcs/0017-harness-engineering.md` (v1.6).
