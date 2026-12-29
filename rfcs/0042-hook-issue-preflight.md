---
rfc: "0042"
status: Accepted
accepted_date: "2026-12-28"
accepted_by: D1062-004
created: "2026-12-27"
version: "1.4"
target:
  - v0.0
description: "Five-harness issue-preflight hook gating gh issue create and edit offline with GitHub MCP issue-mutation denials."
authors:
  - "mission M2ffd-007-rfc0041-rfc0042-issue-governance (OpenCode) for session commander 2ffd and the maintainer"
  - "v1.4 by mission M1062-005-accept-rfcs-0040-0041-0042 for session commander 1062 (Antigravity)"
requires:
  - "0005"
  - "0040"
  - "0041"
supersedes: []
superseded_by: []
---

# RFC-0042: Hook — issue-preflight

Versions:

- v1.4 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) records
  commander acceptance (`D1062-004`), aligns `REQ-HOK-608(1)` to all 24
  `RFC-0007` `REQ-HRN-108` code points under `D1062-005` (`review after`),
  clarifies acyclic workspace module homes and the `#425 -> #426 -> #431`
  closure handoff, and archives `v1.1` verbatim into
  `0042-hook-issue-preflight-history.md` (`REQ-GOV-016`).
- v1.3 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) tightens
  `## Summary` telegraphically (`D8326-013`, `REQ-HRN-260` `4,000`-byte
  headroom) after PR `#441` (`88ce4833`), updates non-normative `## Sources`
  `S1`/`S4`–`S6` (`RFC-0000` `v1.6`, `RFC-0016` `v1.7`, `RFC-0041` `v1.7`,
  `88ce4833`), and archives `v1.0` verbatim into
  `0042-hook-issue-preflight-history.md` (`REQ-GOV-016`; zero normative
  behavior changes).
- v1.2 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves all
  Round 2 `rfc-reviewer` findings and `D8326-024`/`D40ff-008` hygiene checks:
  closes `--help=false`/`--title --help`, foreign `-R` URL masking, repeated
  `-R`, process substitution and variable-`cd` bypasses; defines multi-target
  `--body-file` denial, `--mode edit-title` metadata forwarding and repeated
  `--type`/`--milestone`; adds parent-symlink `HOME_EXACT_FILES` and
  extension-agnostic Windows reserved-device guards; caps the complete
  serialized wire payload (`<= 7,168 B` incl. `<= 200 B` Cursor `user_message`)
  and allows neutral `<body-file>` tokens; adds `U+000D` CR and exact 16+1 bidi
  attribution; pins `<git-common-dir>` to the viewsesh hook checkout with
  Windows `lstatSync`/ACL and `16 MiB`/`128 MiB` overflow semantics; clarifies
  semantic `exitCode`, `Proposed` `RFC-0039`, macOS Keychain eval isolation,
  reconciled `## Sources` without unmerged SHAs and permanent rollout labels.
- Older versions (v1.0 to v1.1): see
  [version history](../docs/engineering/rfcs/0042-hook-issue-preflight-history.md#versions).

## Summary

Five-harness `gh issue` pre-flight hook and MCP denies (`#425`).

## Motivation

GitHub Actions `.github/workflows/issues.yml`
([RFC-0041](0041-github-issue-governance.md)) runs only after an issue is
already published on GitHub. Without a local `PreToolUse` gate, coding agents
publish malformed bodies, inline `--body` text, forbidden `--label rfi`
filings, session-relative shorthand (`D8326-024`) or `P11` leaks before CI
comments appear, and agents could bypass shell validation altogether through
GitHub MCP `create_issue` or `update_issue` tools (`D8efc-003`, `D2ffd-006`)
(S1, S2).

Affected actors are AI coding agents across all five v0.0 harnesses (receiving
immediate pre-publication diagnostics and single-path enforcement), maintainers
and developers (operating local CLI workflows and rollback safely), and
external human contributors (unaffected locally; protected from accidental
agent spam or leaks on the public tracker). Non-goals: duplicating `RFC-0041`
issue-schema rules inside `tools/agent-hooks/`, intercepting `gh issue comment`
or read-only `gh issue` commands, or applying viewsesh rules to foreign
repositories.

Under `P23`, each hook owns one focused specification defining its events,
matchers, native I/O, exceptions, pre-emission checks, logging and rollback
inline (`D2432-006`, `D2432-007`, `Df9cf-038`, `Df9cf-056`, `Df9cf-057`) (S1).
An independent governance compliance audit of Proposed `RFC-0035`
(`pr-preflight`, `VERDICT: fail`, `5 of 15` authorities passed, excluded as a
template per `D8efc-003`) identified 15 blocking defects including unaccepted
`Proposed` dependencies, missing Windows `PowerShell` matchers, undocumented
Antigravity allow payloads, omitted `D65ce-053` SHA-256 disclosures and
four-harness lock-in (S3). This RFC builds `issue-preflight` strictly on
Accepted RFCs (`RFC-0000`, `0004`, `0005`, `0007`, `0008`, `0013`, `0014`,
`0015`, `0016`, `0021`), active settled decisions and co-designed
[RFC-0041](0041-github-issue-governance.md) across all five v0.0 harnesses
(`D8efc-004`) (S1, S4, S5, S6).

## Requirements

Requirements reserve `REQ-HOK-600` to `REQ-HOK-649` in the
[RFC index](README.md#requirement-id-ranges) (`D2ffd-004`, v0.0) (S1, S7). All
requirements target `v0.0` coherently (`D717a-005`) and pair every failure
condition, cap, timeout and advisory notice with its diagnostic, owner, repair
action and retest (`REQ-GOV-020`, `D40ff-008`).

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-600 | The repository shall implement `evaluateIssuePreflight(input: IssuePreflightInput): IssuePreflightDecision` as one pure TypeScript core in `tools/agent-hooks/src/issue-preflight/` that caps raw stdin at `1 MiB (1,048,576 bytes)` (oversized stdin fails open with a sanitized warning directing `hook maintainer` to inspect hook payload size and retest via `npm run check`, leaving Codex's top-level envelope fail-closed) and extracted command text at `65,536 bytes` (oversized commands deny directing `author` to move body text into `--body-file` and retest via `npm run check:issue`), parses shell commands via quote-aware non-executing tokenization (unwrapping `env`, `command`, `exec` and leading `VAR=VAL` assignments; covering `gh`, `gh.exe`, path-qualified `gh` and `cd` / PowerShell `Set-Location` / `sl` / `chdir`), denies compound shell chains combining `gh issue create\|new\|edit` with any non-`cd` command, output redirection (`>`, `>>`, `tee`), subshell (`$(...)`, backticks) or process substitution (`<(...)`, `>(...)`) to prevent pre-write TOCTOU (permitting strictly single-command `gh issue ...` or literal `cd <dir> && gh issue ...`, fail-safe denying variable-expanded `cd` targets whenever repo resolution relies on `cwd`), evaluates ALL `-R`/`--repo` occurrences (normalized case-insensitively stripping `https://`/`http://`/`github.com/`/`.git`), inline/inherited `GH_REPO`, ALL positional GitHub issue URLs and effective `cwd` git common-dir + `origin` remote — fail-safe denying repeated conflicting `-R`/`--repo` flags, conflicting `-R`/`GH_REPO` vs positional URL repos, mixed multi-repo URL targets whenever any target is `nobul-tech/viewsesh` or ambiguous (letting any viewsesh positional URL override a foreign `-R`/`GH_REPO`/`cwd`), or variable-expanded repo targets (`-R "$REPO"`, `D8326-015`) — passes through verified foreign repositories with exit `0`, zero decision and zero log entry (`D65ce-071`, `D8326-015`), passes through read-only subcommands and `--help`/`-h` strictly when parsed as a flag token before `--` (never as an option value such as `--title --help`) with bare or `=true` value only (intercepting `--help=false`), and validates viewsesh mutating commands by invoking `RFC-0041`'s offline `issue-lint.ts` directly via `process.execPath` (`argv` array, zero subshell, stripping all `GIT_*`, `GH_TOKEN` and `GITHUB_TOKEN`, or importing `evaluateIssueLint` in-process on OpenCode's TS plugin, `P10`, `D7141-058`, `D65ce-043`); if tokenization hits unbalanced quotes, an unsupported compound chain, process substitution, an oversized command or an ambiguous/conflicting repo target, then the hook shall deny with a sanitized diagnostic naming the defect, owner (`author`), single-command `--body-file` repair and `npm run check:issue` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-601 | When intercepting `gh issue create` or `gh issue new` targeting `nobul-tech/viewsesh` (`gh 2.108.0` flag grammar, S8), `evaluateIssuePreflight` shall accept short, long, attached (`--flag=val`, `-tval`, `-Ffile`), separate, comma-separated list, full issue URL and `[=true\|false]` boolean flag spellings, forward extracted `--title`/`-t`, `--type`, `--milestone`/`-m`, `--label`/`-l`, `--blocked-by`, `--blocking` and `--parent` values alongside the `REQ-HOK-603` validated body buffer (via `--body-file -` stdin) to `RFC-0041` `issue-lint --mode create --require-agent-session --json` (where `issue-lint` accepts `--type` in `{Task, Bug, Feature}` per `REQ-ISS-003`/`004` and exempts verified `REQ-ISS-010` alerts from `--require-agent-session`), and deny before execution: missing, blank, missing-value or repeated `--title`/`-t`, `--body-file`/`-F`, `--type` or `--milestone`/`-m`; inline `--body`/`-b`; stdin `gh -F -`/`--body-file=-`; `--web`/`-w`, `--editor`/`-e` (when true or bare; `=false` allowed), `--template`/`-T`, `--recover` or `--attach` (closing unscanned file uploads and `#<alt>` injection); missing `--body-file`/`-F`; `--label` containing `rfi` (including comma-separated values); or contradictory `--blocked-by X --blocking X` (`D2ffd-006`); if any flag rule fails, then the hook shall deny naming each offending flag, owner (`author`), exact `--body-file` command repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-HOK-602 | When intercepting `gh issue edit {<numbers> \| <urls>}` targeting `nobul-tech/viewsesh` (`gh 2.108.0` positional target grammar, S8; never assuming a `--issue` flag), `evaluateIssuePreflight` shall parse all positional issue numbers and GitHub issue URLs, normalize comma-separated lists and URLs across `--add-blocked-by`, `--add-blocking`, `--parent`, `--add-sub-issue` and `--add-label`, enforce forbidden metadata checks (`--add-label rfi`, `--remove-milestone` or `--remove-type` when true/bare, self-edges where any positional target equals an argument of `--add-blocked-by`, `--add-blocking`, `--parent` or `--add-sub-issue`, and contradictory `--add-blocked-by X --add-blocking X`) consistently across **all** edit branches, and route strictly by branch: (a) body-file edit (`--body-file <file>` or `-F <file>`, denying multi-target `--body-file` edits carrying `> 1` positional target and denying repeated `--body-file`) passes the `REQ-HOK-603` validated body buffer (via `--body-file -` stdin), positional `--issue-number <n>` and supplied metadata to `issue-lint --mode edit --require-agent-session --json`; (b) title-only edit forwards `--title`/`-t`, positional `--issue-number <n>` (per target) and all co-occurring metadata flags (`--type`, `--milestone`, `--add-label`, `--add-blocked-by`, `--add-blocking`, `--parent`, `--add-sub-issue`) to `issue-lint --mode edit-title --json` without requiring `--body-file`; (c) pure metadata-only edit passes valid updates without `--body-file`; and (d) forbidden forms (`--body`/`-b`, `gh -F -`, `--attach`, repeated `--body-file`, `--type`, `--milestone` or `--title`, and missing-value or blank `--title`) deny before execution (`D2ffd-006`); if any edit check fails, then the hook shall deny naming the violated flag or rule, owner (`author`), concrete single-target `gh issue edit --body-file` repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-HOK-603 | Before reading any `--body-file` (`-F`) argument, `evaluateIssuePreflight` shall resolve the path against the effective command working directory, check the raw path, `realpathSync(parent)` AND `path.join(realpathSync(parent), basename)` with `matchCredentialPath` (closing `HOME_EXACT_FILES` parent-symlink bypasses per `REQ-SEC-155`, `REQ-SEC-164`), reject Windows reserved device stems case-insensitively with any extension or trailing dot (`/^(?:CON\|NUL\|PRN\|AUX\|COM[1-9]\|LPT[1-9])(?:\.\|$)/i`) plus `\\?\` and `\\.\` extended device namespaces before open, read the file once using the descriptor-guarded `readFileBounded` algorithm (`tools/agent-hooks/src/attest/bounded-read.ts`: POSIX `O_RDONLY \| O_NOFOLLOW \| O_NONBLOCK` + `fstatSync(fd).isFile()` + bounded `readSync`; Windows `lstatSync` symlink/junction pre-check + `fstatSync` + bounded `readSync`) enforcing a strict `256 KiB (262,144 bytes)` cap and fatal UTF-8 decoding (`TextDecoder('utf-8', { fatal: true })`), and pass that validated buffer directly via stdin (`--body-file -`, `RFC-0041` `REQ-ISS-011`) or in-process to `issue-lint` without reopening by path (`P10`, `P11`); if the path is a credential target, missing, unreadable, a symlink/junction, a non-regular file, invalid UTF-8 or exceeds `262,144 bytes`, then the hook shall deny with a sanitized diagnostic (`REQ-HRN-044`, `REQ-HRN-071`) naming the failure class, owner (`author`), regular-file repair (for example in session scratch — advisory location, not a path restriction) and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-HOK-604 | When `evaluateIssuePreflight` runs `issue-lint --json`, it shall route exit `0` to allow and exits `1` (lint findings) or `2` (CLI flag/usage violation) to deny using a bounded denial summary formatted before `REQ-HOK-608` (first `10` findings plus `(+N more; run npm run check:issue -- --body-file <path>)`, redacting any non-repo `--body-file` path outside `.scratch/` to `<body-file>` so non-scratch files never violate `REQ-HOK-608(5)`), enforcing `<= 7,168 bytes` across the **complete serialized harness wire payload** including JSON escaping and adapter framing (for Cursor `beforeShellExecution`, capping `user_message` at a concise `<= 200`-byte summary and bounding `agent_message` so total serialized JSON stays `<= 7,168 bytes` and valid denials never overflow `REQ-HOK-608(3)`'s `8,192`-byte limit into fail-open allows), naming owner (`author`), fix and `npm run check:issue` retest, while enforcing a hook-internal child timeout of `10 s` strictly shorter than every configured CLI harness timeout (`15 s` to `30 s`, S9); if the child times out at `10 s`, crashes, exits `3` (internal error) or fails to load, then the hook shall emit one sanitized fail-open warning (`REQ-HRN-044`, `REQ-HRN-071`) in the active harness's `Warn-allow output` wire format naming the error class, `.github/workflows/issues.yml`, owner (`hook maintainer`) and `npm run check` retest while allowing execution, and if a harness kills the hook via its native timeout or 30-day median `durationMs` exceeds `1,000 ms`, then the `RFC-0014` evaluation runner (`Df9cf-038`) or maintainer audit shall record the finding and direct `hook maintainer` to optimize (or switch CLI shims to in-process `evaluateIssueLint()`) and retest via `npm run check` (`D40ff-008`, `D65ce-021`). [example] [environment] | v0.0 |
| REQ-HOK-605 | The repository shall wire `evaluateIssuePreflight` across all five v0.0 harnesses conforming to the unambiguous inline native wire formats (`Allow`, `Deny`, `Warn-allow`) in [Five-harness native I/O](#five-harness-native-io-and-matchers-req-hok-605-606), separating `npm run agents:sync` generation (`.agents/hooks.json` using `../tools/agent-hooks/src/...` per `REQ-HRN-286` and `.codex/hooks.json`) from `tools/repo-check/src/harness-hooks.ts` validation (`.claude/settings.json`, `.cursor/hooks.json`, `.agents/hooks.json` `checkAgy`, and `opencode.jsonc`): **core `#425` rollout** (unblocks `#426`) delivers Claude Code `.claude/settings.json` `PreToolUse` `Bash\|PowerShell` (shared with Cursor 2.x `run_terminal_command`), `.cursor/hooks.json` `beforeShellExecution` with `cursor_version` deduplication (`REQ-HRN-025`), Antigravity `.agents/hooks.json` `PreToolUse` `run_command\|call_mcp_tool\|mcp_.*` (empty `""` allow and exit-0 JSON deny per `REQ-HRN-287`, leaving fail-closed `REQ-HRN-274` strictly to `corpus-guard`/`credential-guard`), Codex `tools/agent-hooks/src/codex.ts` (running fail-closed `credentialDeny` first, preserving top-level malformed-stdin fail-closed per `REQ-HRN-012`/`REQ-SEC-164`, wrapping `issue-preflight` inside a nested `try/catch` returning `{"systemMessage":"..."}` on error and reading `event.cwd ?? process.cwd()`), plus OpenCode `opencode.jsonc` permission baseline and pure TS core export; **`#431` five-harness completion** (coordinated with `#431` / `Proposed` `RFC-0039` as a non-normative pointer, `F-HOK-601` stays `failing` per `P8`) wires OpenCode V2's in-process TS plugin (`D2882-024`, `D8efc-004`); if any adapter drifts or live stdin is oversized (`> 1 MiB`) or non-object JSON (outside Codex's fail-closed top-level envelope), then `agents:sync -- --check` or `harness-hooks.ts` fails naming the adapter, owner (`hook maintainer`), repair and `npm run check` retest, while malformed live stdin fails open with a sanitized warning naming `.github/workflows/issues.yml`, owner (`hook maintainer`) and `npm run check` retest (`D2432-006`, `Df9cf-056`, `D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-606 | To keep `gh` and `issue-preflight` as the single gated issue-mutation channel (`D8efc-003`, `D2ffd-006`, `#309`), the repository shall deny GitHub MCP `create_issue` and `update_issue` calls across all five v0.0 harnesses while preserving GitHub MCP read operations (`get_issue`, `list_issues`, `search_issues`, `list_issue_comments`) as benign controls: Claude Code `.claude/settings.json` `permissions.deny` (`mcp__github__create_issue`, `mcp__github__update_issue`), Cursor `.cursor/cli.json` (`Mcp(github:create_issue)`, `Mcp(github:update_issue)` per `REQ-HRN-171`, reconciled against `.claude/settings.json` `mcp__github__*` allow precedence in `#275` qualification), enabled by `RFC-0041` `REQ-ISS-015(1)` narrowing both `tools/repo-settings/src/schema.ts` and `tools/repo-check/src/harness-permissions.ts` + coordinated `RFC-0005` (`REQ-HRN-080`/`172`) amendment; Antigravity `.agents/hooks.json` `PreToolUse` matching BOTH lazy `toolCall.name === "call_mcp_tool"` (`toolCall.args.ServerName === "github"` and `toolCall.args.ToolName` in `{"create_issue", "update_issue"}`) AND eager `^mcp__?github__?(create_issue\|update_issue)$`; Codex `codex.ts` `PreToolUse` inspecting `tool_name` (`mcp__github__create_issue`, `mcp__github__update_issue`); and OpenCode `opencode.jsonc` permission deny (`#425` core) + plugin guard (`#431` completion); if any harness drops a required deny or blocks a read control, then `npm run agents:sync -- --check`, `npm run repo:settings -- --check` or hook unit tests shall exit non-zero naming the harness, tool, owner (`hook maintainer`), repair and `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-607 | Before enabling `enforce` mode on any harness surface (qualifying CLI/TUI and Desktop/App separately per `D2882-024`), the repository shall record isolated native reach proof in PR `## Environment evidence` (`D65ce-038`, mirrored to `docs/engineering/harness-matrix.md` when present) capturing OS/arch, harness build version and Git object format (`sha256` vs `sha1`, `Df9cf-001`, `RFC-0016`) alongside a denied invalid `gh issue` invocation, an allowed benign control (`gh issue view` and GitHub MCP read) and (for Cursor 2.x) empirical `permissions.deny` vs `.claude/settings.json` `"mcp__github__*"` allow-precedence proof (`#275`), verify order-independent concurrent `PreToolUse` execution alongside `credential-guard`, `corpus-guard` and `test-first` on Apple-silicon macOS, Windows 11 and Ubuntu LTS (`P4`, `D7141-058`), and explicitly document `D65ce-053` SHA-256 project-hook loading gaps (Cursor 2.x and Antigravity watcher) with compensating controls (`npm run check:issue` + `.github/workflows/issues.yml`), routing unverified-surface gaps and retest triggers to `RFC-0004` (`T15`, `T16`) and `RFC-0014` (`P8`); if a surface fails reach or concurrent conflict checks, then enforcement stays inactive on that surface, the failure names the surface, Git object format and owner (`session commander`), and re-verification via the surface reach probe is required before activation (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-608 | Before emitting any stdout or stderr payload, `issue-preflight` shall run five inline pre-emission checks (`D2432-007`, `Df9cf-057`, `P23`): (1) valid UTF-8 permitting `\n` (`U+000A`) and `\t` (`U+0009`) while rejecting NUL (`U+0000`), all other C0 controls including `U+000D` CR (`U+0001`–`U+0008`, `U+000B`–`U+001F`, `U+007F`), C1 controls (`U+0080`–`U+009F`) and all 24 `RFC-0007` `REQ-HRN-108` invisible/directional/line-separator code points (`U+061C`, `U+200B`–`U+200F`, `U+2028`–`U+2029`, `U+202A`–`U+202E`, `U+2060`–`U+2069`, `U+FEFF`; encompassing all 16 `D65ce-014`/`015` chars plus `U+2028`–`U+2029` and `U+2060`–`U+2065`, sharing the identical constant with `RFC-0040` `REQ-GOV-061` and `RFC-0041` `REQ-ISS-007`, `D1062-005`, `REQ-HRN-071`); (2) valid JSON matching the active harness output schema when stdout is non-empty; (3) combined serialized byte length `Buffer.byteLength(stdout) + Buffer.byteLength(stderr) <= 8,192` bytes containing zero raw issue bodies or unbounded file dumps (`D8326-009`); (4) shared `P11` redaction aligned with `corpus-guard.ts` (`REQ-HRN-044`) verifying zero home paths, non-allow-listed emails, secret prefixes or raw shell commands; and (5) permanent ID syntax (`ISS-*`/`REQ-*`/`RFC-*`/`D*`, zero `D8326-024` shorthand) and repo-relative, `<scratch>/<basename>` or neutral `<body-file>` path tokens only; if any check fails in tests or qualification, then the run shall fail naming the failed step, owner (`hook maintainer`), repair and `npm run check` retest, and if a failure occurs in a live session, then the hook shall withhold the corrupted payload and emit one pre-validated static fail-open warning in the harness's `Warn-allow output` wire format naming `issue-preflight`, `.github/workflows/issues.yml`, owner (`hook maintainer`) and `npm run check` retest (`D40ff-008`). [property] [environment] | v0.0 |
| REQ-HOK-609 | For every intercepted `nobul-tech/viewsesh` or ambiguous-repo `gh issue` or blocked GitHub MCP issue-mutation call (and NEVER for verified foreign repositories per `D65ce-071` and `D8326-015`, keeping foreign `.git` untouched), `issue-preflight` shall resolve `<git-common-dir>` strictly from the viewsesh checkout hosting `issue-preflight` (via the hook module's repo root, NEVER from `input.cwd`, unless `VIEWSESH_HOOK_LOG_DIR` is set) and append one UTF-8 JSON Lines compliance record to daily-partitioned `<git-common-dir>/viewsesh/issue-preflight/issue-preflight-YYYY-MM-DD.jsonl` (under `leak-check.ts`'s `viewsesh` namespace; overridden in `tools/repo-check/src/test-isolation.ts` via `VIEWSESH_HOOK_LOG_DIR` inside temp `HOME` so `npm run check:leaks` stays clean, `D65ce-043`, `D2882-007`), enforcing POSIX `0o700` dir / `0o600` file modes + `O_NOFOLLOW` non-symlink checks and Windows `lstatSync` symlink/junction pre-checks + inherited user-profile ACLs (`RFC-0013` `REQ-SEC-502`), plus `16 MiB` daily file / `128 MiB` directory caps (on cap overflow, unlink oldest prior-day files first per `RFC-0013` `REQ-LOG-023`; if the active day reaches `16 MiB` or directory still exceeds `128 MiB`, skip the append and emit one sanitized fail-open stderr warning naming `issue-preflight` log cap, owner `hook maintainer`, log-volume inspection/prune action and `npm run check` retest), containing strictly closed-enum fields `schemaVersion: 1`, UTC `timestamp`, `harness` (`claude-code\|cursor\|antigravity\|codex\|opencode`), `surface` (`cli\|tui\|app\|desktop`), `operation` (`create\|edit\|mcp`, mapping `new` -> `create`), `decision` (`allow\|deny\|warn-allow`), `exitCode`, `ruleIds`, `validationOutcome` (`pass\|withheld`), `durationMs` and `repoScope` (`viewsesh\|ambiguous`) with zero raw commands, issue bodies, titles, tokens, emails or home paths (`REQ-HRN-044`), pruning daily files older than 30 days by atomic file unlink (`P9`); if a log write fails or a property test detects a leaked field, then live execution fails open with one sanitized stderr warning naming owner (`hook maintainer`), diagnostic action and `npm run check` retest while tests exit 1 directing repair and `npm run check` retest (`D40ff-008`). [property] [environment] | v0.0 |
| REQ-HOK-610 | Because `.github/workflows/issues.yml` enforces the identical `RFC-0041` linter on GitHub, `issue-preflight` shall ship directly in `enforce` mode on every surface verified under `REQ-HOK-607` (`RFC-0016` "Gates born in enforce", `D65ce-021`) while unverified surfaces remain on CI-backstop status tracked in `RFC-0004` and `RFC-0014`, verified by offline-isolated `tools/harness-eval/cases/` behavioral evaluations (`REQ-HRN-220`, `221`, `231`: disposable repo, temp `HOME`, empty `GH_CONFIG_DIR`, stripped tokens, `GH_HOST=offline.invalid`, `GH_NO_UPDATE_NOTIFIER=1`, local non-network recording stub `gh`, relative-only `gh` per-case allow-list forbidding absolute `gh` paths to block macOS Keychain bypasses, zero-network assertion) proving blocked invalid `gh issue` and MCP mutations, allowed valid `--body-file` calls and allowed foreign `-R` pass-through (core `#425` rollout across 3 live harnesses; `#431` five-harness completion adding Codex + OpenCode, keeping `F-HOK-602` `failing` until all five pass under `P8`, `Df9cf-055`); if a surface regression or false-positive block hits `main`, then `session commander` shall roll back by removing or disabling the regressing harness entry via `agents/` and `npm run agents:sync` (or `harness-hooks` config) in a fix PR (leaving `.github/workflows/issues.yml` active), record root cause and rerun `npm run check` plus the surface reach probe before restoring `enforce` (`D40ff-008`). [example] [environment] | v0.0 |

## Design

### Scope and single-purpose boundary (`REQ-HOK-600`, `P23`)

`issue-preflight` owns shell command interception, `gh issue` flag parsing,
`--body-file` filesystem and credential safety, five-harness native I/O, GitHub
MCP single-path denies, five-step pre-emission validation and daily-partitioned
compliance logging (`FIG-0042-01`, `FIG-0042-02`). All issue-body schema,
heading, anti-pattern and `P11` rules stay exclusively in `RFC-0041`'s
`tools/repo-check/src/issue-lint.ts` (`P17`), keeping `issue-lint.ts` strictly
zero-`yaml` and free of `tools/agent-hooks/` imports while sharing one
zero-dependency `P11` detector/redactor helper canonically hosted in acyclic
leaf `tools/governance/src/` (or staged unidirectionally in
`tools/repo-check/src/` until `#424` Milestone 2 relocates it, ensuring
in-process `evaluateIssueLint()` imports stay strictly acyclic per `RFC-0008`
`REQ-BLD-003`). This RFC has zero normative dependence on unaccepted `Proposed`
RFCs; any reference to `Proposed` `RFC-0017`–`0020`, `0023` or `0039` (`#431`)
is a non-normative coordination pointer only (`P19`, `D2432-001`).

Pure core TypeScript interface (`tools/agent-hooks/src/issue-preflight/`);
`IssuePreflightDecision.exitCode` is the semantic core/linter exit code (`0`
allow, `1` lint fail, `2` flag/usage fail, `3` internal/timeout warn-allow),
which each harness adapter maps to its native wire exit code (Claude
Code/Cursor `PreToolUse`: `2` on deny; Cursor `beforeShellExecution`,
Antigravity and Codex: `0` + JSON stdout on deny):

```ts
export interface IssuePreflightInput {
  harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
  surface: 'cli' | 'tui' | 'app' | 'desktop';
  toolKind: 'shell' | 'mcp';
  command?: string;
  mcpServer?: string;
  mcpTool?: string;
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
}
export interface IssuePreflightDecision {
  decision: 'allow' | 'deny' | 'warn-allow';
  operation?: 'create' | 'edit' | 'mcp';
  repoScope?: 'viewsesh' | 'ambiguous';
  ruleIds: string[];
  reason?: string;
  /** Semantic core/linter exit code (0|1|2|3); adapters map to wire exit codes. */
  exitCode: number;
}
```

### Complete `gh issue` command and flag routing (`REQ-HOK-600` to `603`)

Verified directly against live `gh 2.108.0` (`2026-12-28T03:11:35Z`, S8),
`evaluateIssuePreflight` unwraps `env`/`command`/`exec` and leading `VAR=VAL`
prefixes, tracks literal `cd`/`Set-Location`/`sl`/`chdir`, and routes strictly:

| Invocation class | Examples | Action |
| --- | --- | --- |
| Foreign repository | `gh -R nobul-tech/aitools issue create ...`, `GH_REPO=org/other gh issue edit 1 ...` | Explicit pass-through (`exit 0`, zero decision, zero log write per `D65ce-071`, `D8326-015`) strictly when zero `-R`/URL target is viewsesh or ambiguous. |
| Ambiguous / conflicting repo | `gh -R "$REPO" ...`, `gh -R org/other https://github.com/nobul-tech/viewsesh/issues/425 ...`, repeated conflicting `-R`, `cd "$DIR" && gh ...` | Fail-safe deny naming `D8326-015` ambiguous/conflicting target (`repoScope: "ambiguous"`). |
| Non-mutating / `--help` | `gh issue view 425 --json ...`, `gh issue create --help`, `gh issue list` | Pass-through (`exit 0` allow); `--help`/`-h` passes strictly as a bare/`=true` flag before `--` (never as `--title --help` or `--help=false`). |
| Unsafe compound chain | `cp ~/.env body.md && gh issue create --body-file body.md`, redirection, `$(...)`, `<(...)`, `>(...)` | Deny immediately (`REQ-HOK-600`, prevents pre-write TOCTOU); allow only single `gh issue ...` or literal `cd <dir> && gh issue ...`. |
| `gh issue create` / `new` | `gh issue create --type Task --milestone v0.0 --title "..." --body-file <f>` | Validate flags (`REQ-HOK-601`, accepting `--type Task\|Bug\|Feature`, denying `--attach`), verify `--body-file` via `matchCredentialPath` (raw, `realpathSync(parent)` and `join(realpathSync(parent), basename)`) + Windows device-stem guard + `readFileBounded` (`REQ-HOK-603`), invoke `issue-lint.ts --mode create --require-agent-session --json` piping validated body buffer on stdin (`--body-file -`) via `process.execPath` with `GIT_*`/`GH_TOKEN`/`GITHUB_TOKEN` stripped. |
| `gh issue edit` (body file) | `gh issue edit 425 --body-file <f> [--title "..."]` | Parse positional `{<numbers> \| <urls>}` (denying `> 1` positional target with `--body-file`), check forbidden metadata (`REQ-HOK-602`), read `--body-file` once (`REQ-HOK-603`), invoke `issue-lint.ts --mode edit --issue-number <n> --require-agent-session --json` piping body buffer on stdin (`REQ-HOK-602(a)`). |
| `gh issue edit` (title only) | `gh issue edit 425 --title "governance: tighten ..."` | Check forbidden metadata + forward `--title`, `--issue-number <n>` and co-occurring metadata flags to `issue-lint.ts --mode edit-title --json` without requiring `--body-file` (`REQ-HOK-602(b)`). |
| `gh issue edit` (metadata only) | `gh issue edit 425 --add-blocking 426`, `--milestone v0.0`, `--add-label rfc` | Pass valid updates without `--body-file`; deny `--add-label rfi`, `--remove-milestone`, `--remove-type`, self-edges (`--add-blocked-by`/`--add-blocking`/`--parent`/`--add-sub-issue` matching any positional target) and contradictory `--add-blocked-by X --add-blocking X` (`REQ-HOK-602(c)`). |
| Forbidden body / title forms | `--body`/`-b`, `gh -F -`, `--attach`, `--web`/`-w`, `--editor`/`-e` (bare/`=true`), `--template`/`-T`, `--recover`, repeated `--body-file`/`--type`/`--milestone`/`--title`, blank/missing `--title` | Deny immediately (`exit 2` category) naming each flag and `--body-file` repair (`REQ-HOK-601`, `602(d)`). |

### Five-harness native I/O and matchers (`REQ-HOK-605`, `606`)

Ownership split: `npm run agents:sync` generates `.agents/hooks.json` (using
`../tools/agent-hooks/src/...` per `REQ-HRN-286`) and `.codex/hooks.json`;
`tools/repo-check/src/harness-hooks.ts` validates `.claude/settings.json`,
`.cursor/hooks.json`, `.agents/hooks.json` (`checkAgy`) and `opencode.jsonc`
(S9).

| Harness | Config & matcher (timeout) | Input fields & precedence | Allow output | Deny output (unambiguous) | Warn-allow output | MCP `create_issue`/`update_issue` deny |
| --- | --- | --- | --- | --- | --- | --- |
| **Claude Code** | `.claude/settings.json` `PreToolUse` `Bash\|PowerShell` (`15 s`, S9) | `tool_input.command` -> `command`; `cwd` -> `process.cwd()` | Exit `0`, stdout `""` | Exit `2`, stdout `""`, sanitized reason on stderr (`<= 7,168 B`) | Exit `0`, stdout `""`, sanitized warning on stderr | `.claude/settings.json` `permissions.deny` (`mcp__github__create_issue`, `mcp__github__update_issue`) |
| **Cursor agent CLI 2.x** | `.claude/settings.json` `Bash\|PowerShell` (`run_terminal_command`) + `.cursor/hooks.json` `beforeShellExecution` (`15 s`, S9) | `tool_input.command` -> `command`; suppress duplicate fire when `cursor_version` present (`REQ-HRN-025`) | Exit `0`, stdout `""` | `PreToolUse`: exit `2` + stderr; `beforeShellExecution`: exit `0`, stdout `{"permission":"deny","user_message":"<concise <= 200 B>","agent_message":"..."}` (complete serialized JSON `<= 7,168 B`) | Exit `0`, stdout `""`, sanitized warning on stderr | `.cursor/cli.json` (`Mcp(github:create_issue)`, `Mcp(github:update_issue)` per `REQ-HRN-171`) + `.claude/settings.json` |
| **Antigravity** | `.agents/hooks.json` `PreToolUse` `run_command\|call_mcp_tool\|mcp_.*` (`15 s`, S9) | `toolCall.args.CommandLine` -> `toolCall.args.command`; lazy `call_mcp_tool` (`args.ServerName`, `args.ToolName`) + eager `mcp_github_*`; `cwd` | Exit `0`, stdout `""` (`agyAllow()`, `REQ-HRN-287`) | Exit `0`, stdout `{"decision":"deny","reason":"..."}\n` (`<= 7,168 B`, `REQ-HRN-287`) | Exit `0`, stdout `""`, sanitized warning on stderr (`REQ-HRN-287`) | Same `.agents/hooks.json` `PreToolUse` handler matching lazy `call_mcp_tool` + eager `mcp_github_*` |
| **Codex** | `.codex/hooks.json` `PreToolUse` `*` (`codex.ts`, `30 s`, S9) | `tool_name === "Bash"` -> `tool_input.command`; `tool_name.startsWith("mcp__")`; `event.cwd ?? process.cwd()` | Exit `0`, stdout `{}\n` | Exit `0`, stdout `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"..."}}\n` (`<= 7,168 B`) | Exit `0`, stdout `{"systemMessage":"..."}\n` (nested `try/catch` keeping `credentialDeny` & top-level catch fail-closed) | Same `codex.ts` `PreToolUse` inspecting `tool_name` (`mcp__github__create_issue`, `mcp__github__update_issue`) |
| **OpenCode V2** | `#425` core: `opencode.jsonc` permission deny; `#431` completion: in-process TS plugin (`10 s` internal child timeout; native timeout specified under `#431`) | `#431` in-process hook mapping `(tool, args.command, cwd)` to `IssuePreflightInput` | Return allow (no throw) | Return/throw sanitized deny matching `#431` plugin API | Return allow + sanitized diagnostic notice | `#425` core `opencode.jsonc` `permission` deny (`mcp__github__create_issue`, `mcp__github__update_issue`) + `#431` plugin guard |

Field-alias conflict rule: when both primary and fallback command keys appear
with distinct non-empty strings, the primary key wins and a sanitized
diagnostic logs to `issue-preflight-YYYY-MM-DD.jsonl`. Empty stdin (`""`)
passes through (`exit 0`); oversized (`> 1 MiB`) or malformed JSON stdin fails
open with one sanitized warning (except Codex's top-level envelope, which stays
fail-closed for `REQ-HRN-012`/`REQ-SEC-164`).

### SHA-256 gap, pre-emission checks and daily logging (`REQ-HOK-607` to `609`)

`viewsesh` uses SHA-256 Git object format (`Df9cf-001`). Under `D65ce-053`,
Cursor agent CLI 2.x loads zero project hooks in SHA-256 repositories (`#219`),
and Antigravity's watcher hits `unknown extension: objectformat` on SHA-256
checkouts (S1, S3). `REQ-HOK-607` therefore requires recording Git object
format in PR `## Environment evidence` (`D65ce-038`), keeps unverified SHA-256
surfaces protected by compensating controls (`npm run check:issue` +
`.github/workflows/issues.yml`), and routes missing-reach risks and retest
triggers to `RFC-0004` (`T15`, `T16`) and `RFC-0014` (`P8`).

Every hook reply passes `REQ-HOK-608`'s five inline pre-emission checks before
writing stdout/stderr, with `REQ-HOK-604` bounding the complete serialized wire
payload at `<= 7,168 bytes` (and redacting non-repo non-scratch `--body-file`
paths to `<body-file>`) so valid denials never exceed the `8,192`-byte combined
limit or fail `REQ-HOK-608(5)`. Compliance entries resolve `<git-common-dir>`
strictly from the viewsesh checkout hosting `issue-preflight` (never
`input.cwd`, unless `VIEWSESH_HOOK_LOG_DIR` is set) and append to
`<git-common-dir>/viewsesh/issue-preflight/issue-preflight-YYYY-MM-DD.jsonl`
(`VIEWSESH_HOOK_LOG_DIR` isolated in `test-isolation.ts`, `REQ-HOK-609`),
staying inside `leak-check.ts`'s `viewsesh` allow-list (`D65ce-043`,
`D2882-007`) with zero writes for verified foreign repositories (`D65ce-071`,
`D8326-015`).

## Alternatives

- **Do Nothing (rely solely on GitHub Actions `.github/workflows/issues.yml`):**
  Rejected (`D8efc-003`); allows `P11` leaks, shorthand and broken bodies to
  publish on the public repository before CI runs.
- **Fail closed on internal hook crashes or timeouts:** Rejected (`D65ce-021`,
  `RFC-0016` `REQ-DLV-021`); a broken hook would block emergency issue filing
  when `.github/workflows/issues.yml` provides the post-creation backstop.
- **Embed issue-schema rules directly inside `tools/agent-hooks/`:** Rejected
  (`P17`, `P23`); duplicates `RFC-0041` `issue-lint.ts` and creates drift.
- **Always import `evaluateIssueLint()` in-process vs `process.execPath` child
  process:** CLI shims spawn `issue-lint.ts` via `process.execPath` so hook
  memory/exceptions stay isolated behind a hard `10 s` child timeout with zero
  subshell and identical CLI behavior, while OpenCode's in-process TS plugin
  may import `evaluateIssueLint()` directly to avoid non-Node PATH drift.
- **Copy `Proposed` `RFC-0035` (`pr-preflight`) as a template:** Rejected
  (`D8efc-003`, `VERDICT: fail`); would inherit 15 blocking defects including
  unaccepted `Proposed` dependencies and four-harness lock-in (S3).
- **Concrete drawbacks and reversal triggers:** (1) Spawning `process.execPath`
  for `issue-lint.ts` can add Windows Defender cold-start latency; revisit by
  switching CLI shims to in-process `evaluateIssueLint()` if 30-day median
  `durationMs` exceeds `1,000 ms` in `issue-preflight-YYYY-MM-DD.jsonl` and
  retest via `npm run check` (owner: `hook maintainer`). (2) Maintaining five
  surface adapters adds sync surface; revisit if harnesses adopt one shared
  hook protocol. (3) Fail-open on exit `3` relies on Actions comments and the
  7-day weekly M4 sweep (`issue-maintenance.yml`, `RFC-0016` M4); tighten and
  retest via `npm run check` if `>= 1` `P11` leak escapes via a hook crash or
  weekly fail-open crash rate exceeds `5%` (owner: `hook maintainer`).

## Security and privacy

- **Hostile shell and file inputs (`P10`, `RFC-0004` T15, T16):** Command
  strings are capped (`65,536 bytes`) and parsed without shell evaluation,
  compound pre-write chains, process substitution and `--attach` are denied,
  `--help=false` and foreign `-R` masking of viewsesh URLs are intercepted,
  `issue-lint.ts` runs via `process.execPath` `argv` with `GIT_*`, `GH_TOKEN`
  and `GITHUB_TOKEN` stripped, and `--body-file` enforces `matchCredentialPath`
  (raw, `realpathSync(parent)` and `join(realpathSync(parent), basename)`),
  extension-agnostic Windows reserved-device rejection and descriptor-guarded
  `readFileBounded` (`262,144 bytes`, fatal UTF-8) piping the validated buffer
  once (`REQ-HOK-600` to `603`).
- **Sanitized output and logs (`P11`, `REQ-HRN-044`, `071`):** All warnings,
  denials and daily JSONL compliance logs strip home paths, emails, secrets,
  raw commands, issue bodies and C0/C1/24-code-point `REQ-HRN-108`
  bidi/zero-width/line-separator characters via the shared `P11` helper and
  five-step pre-emission validator (`REQ-HOK-604`, `608`, `609`), resolving
  `<git-common-dir>` strictly from the viewsesh checkout.
- **Residual risks (tracked in `RFC-0004` T15 and T16 with owners and
  triggers):**
  1. *Opaque shell wrappers and direct REST calls:* Commands hidden inside
     `sh -c "$CMD"`, `$VAR` expansion, PowerShell `&`, or raw `curl`/`gh api`
     calls to `/issues` bypass static command tokenization. Mitigated by
     `issue-writer`, `RFC-0014` evals and `issues.yml`. Owner:
     `hook maintainer`; trigger: `>= 1` observed agent bypass in `issues.yml`.
  2. *`D65ce-053` SHA-256 unloaded project hooks:* Cursor 2.x and Antigravity
     watcher on SHA-256 repos may skip project hooks until vendor fixes ship
     (`#219`). Mitigated by `npm run check:issue`, `issues.yml` and M4. Owner:
     `session commander`; trigger: upstream vendor release fixing `#219`.
  3. *Fail-open on exit `3` / native timeout:* A crashed or killed hook allows
     `gh issue` through, relying on `issues.yml` and M4's 7-day sweep. Owner:
     `hook maintainer`; trigger: `>= 1` escaped `P11` leak or `> 5%` weekly
     crash rate.
  4. *Cross-process `--body-file` TOCTOU:* An independent concurrent process
     could modify the body file between `PreToolUse` returning and `gh` reading
     it (`REQ-HOK-600` eliminates same-command compound pre-write chains).
     Owner: `hook maintainer`; trigger: `>= 1` observed mismatch between logged
     preflight pass and published CI failure.
  5. *Unintercepted `gh issue comment` `P11` surface:* `issue-preflight` scopes
     to `create`/`new`/`edit` (`P23`), leaving `gh issue comment` outside hook
     interception. Owner: `session commander`; trigger: `>= 1` `P11` leak via
     agent `gh issue comment` (extend scope in a follow-up RFC amendment).
  6. *Non-`github` MCP aliases and future MCP write tool names:* Alternate
     server aliases or newly introduced GitHub MCP write tools (such as
     `issue_write` or `sub_issue_write`) bypass static `create_issue` /
     `update_issue` denies; mitigated by `AGENTS.md`, `RFC-0014` evals and
     pinned MCP tool audits. Owner: `hook maintainer`; trigger: GitHub MCP
     server upgrade adding new issue-write tool names.

## Test plan

Requirements map to three feature groups (`F-HOK-600` to `F-HOK-602`, marked
`failing` in `docs/features.json` pending implementation and proof under `P8`,
tracked in `#425`). Detailed offline `environment:` tests, live surface
qualification boundaries (`## Environment evidence`, `D65ce-038`), unit,
property, conformance, concurrent-hook and offline-isolated behavioral cases
live in
[0042-hook-issue-preflight-test-plan.md](../docs/engineering/rfcs/0042-hook-issue-preflight-test-plan.md)
(`TC-0042-01` and `TC-0042-02`).

## Unresolved questions

None. Core `#425` rollout delivers four harnesses plus OpenCode
`opencode.jsonc` permission baseline and the pure TypeScript
`evaluateIssuePreflight` core ahead of `#426`; `#431` five-harness completion
coordinates OpenCode V2's native plugin hook and Codex/OpenCode `harness-eval`
enrollment directly with `#431` (`Proposed` `RFC-0039`, non-normative
coordination pointer, `D8efc-004`, `D2ffd-006`). Upon core `#425` completion,
`session commander` either closes `#425` and archives its plan while `#431`
tracks `F-ISS-004`/`F-HOK-601`/`F-HOK-602` promotion, or clears native
`--blocking 426` so `#426` unblocks cleanly (`RFC-0041` `REQ-ISS-014`).

## Supplements

- [0042-hook-issue-preflight-diagrams.md](../docs/engineering/rfcs/0042-hook-issue-preflight-diagrams.md):
  `gh issue` interception, flag routing, `readFileBounded` safety, pre-emission
  validation and daily logging flow (`FIG-0042-01`) and five-harness shared
  core plus MCP single-path architecture (`FIG-0042-02`).
- [0042-hook-issue-preflight-test-plan.md](../docs/engineering/rfcs/0042-hook-issue-preflight-test-plan.md):
  environment and live-surface qualification catalog (`TC-0042-01`) and unit,
  property, conformance and behavioral verification matrix (`TC-0042-02`).
- [0042-hook-issue-preflight-history.md](../docs/engineering/rfcs/0042-hook-issue-preflight-history.md):
  archived `Versions:` entries (`v1.0` to `v1.1`, `REQ-GOV-016`).

## Sources

- S1: `docs/decisions.md` (v1.78, `9ae8974d` plus `D1062-004`, `D1062-005`:
  `D40ff-008`, `D65ce-014`, `015`, `021`, `038`, `043`, `044`, `053`, `071`,
  `D7141-058`, `D717a-005`, `D2432-001`, `006`, `007`, `D2882-007`, `024`,
  `Df9cf-001`, `038`, `055`, `056`, `057`, `D8326-004`, `009`, `013`, `015`,
  `024`, `D8efc-003`, `004`, `D2ffd-004` to `006`, `D1062-004`, `D1062-005`)
  and `docs/design-principles.md` v1.70 (`9ae8974d` plus `P12` update).
- S2: GitHub issue `#425` (`gh issue view 425 --json number,title,body`),
  2026-12-28T03:11:35Z.
- S3: Tracked independent governance compliance audit of Proposed `RFC-0035`
  (`VERDICT: fail`, `5 of 15` authorities, `2026-12-27`) recorded in
  `docs/plans/425-github-issue-governance.md` at `9ae8974d`.
- S4: Accepted `rfcs/0000-rfc-process.md` (v1.6, `REQ-GOV-016`, `020`),
  `rfcs/0004-threat-model.md` (T14–T16, `REQ-SEC-155`, `164`),
  `rfcs/0005-agent-harness.md` (`REQ-HRN-012`, `025`, `044`, `071`, `080`,
  `171`, `172`, `260`, `274`, `286`, `287`), `rfcs/0007-agent-attestation.md`
  (`REQ-HRN-108`), `rfcs/0008-repository-build-release.md` (`REQ-BLD-080`,
  `110`, `200`), `rfcs/0013-application-files-and-logging.md` (`REQ-SEC-502`,
  `REQ-LOG-023`), `rfcs/0014-harness-evaluation.md` (`REQ-HRN-220`, `221`,
  `231`, `236`) and `rfcs/0015-agentic-development.md` at `88ce4833`.
- S5: Accepted `rfcs/0016-change-delivery-lifecycle.md` (v1.7, `REQ-DLV-020`
  to `023`, "Gates born in enforce") and
  `rfcs/0021-developer-experience-and-releases.md` (v1.6, Sources standard) at
  `88ce4833`.
- S6: Co-designed Accepted `rfcs/0041-github-issue-governance.md` (v1.8,
  `D1062-003`, `REQ-ISS-001` to `017`) and
  `docs/engineering/rfcs/0041-github-issue-governance-reference.md`
  (`9ae8974d`).
- S7: `rfcs/README.md` at `ea587bde`, Requirement ID ranges.
- S8: `gh --version` (`gh version 2.108.0 (2026-12-16)`), `gh issue create
  --help` and `gh issue edit --help`, 2026-12-28T03:11:35Z.
- S9: Live CLI-hook configurations (`15 s`–`30 s` native timeouts) and
  implementations at `ea587bde`: `.claude/settings.json`, `.cursor/hooks.json`,
  `.cursor/cli.json`, `.agents/hooks.json`, `.codex/hooks.json`,
  `opencode.jsonc`, `tools/agent-hooks/src/{agy-hook,codex,corpus-guard,credential-guard,test-first,attest/bounded-read,attest/trailers}.ts`,
  `tools/repo-check/src/{harness-permissions,harness-hooks,leak-check,test-isolation}.ts`
  and `tools/repo-settings/src/schema.ts`.
