# RFC-0042 Test plan: Hook — issue-preflight

- Supplement to: [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0042)

## TC-0042-01

Environment and native-surface verification tests for RFC-0042 (`[environment]`
rows). Each test runs against the actual Node CLI, git worktree, or live
harness surface and is named `<ID> environment: <where it runs>` (`RFC-0000`
"Proof tags", `RFC-0008` `REQ-BLD-200`).

| Environment test | Feature | Proves |
| --- | --- | --- |
| `REQ-HOK-600 environment:` execute the real `issue-preflight` adapter via `node` inside a disposable repo and linked git worktree (temp `HOME`, stripped `GIT_*`) on Apple-silicon macOS, Windows 11 and Ubuntu LTS; verify `cd <worktree> && gh issue create ...`, `gh.exe`, foreign `-R nobul-tech/aitools` pass-through, stripped `GIT_*`/`GH_TOKEN`/`GITHUB_TOKEN` in the child `issue-lint` process and zero subshell spawning | `F-HOK-600` | REQ-HOK-600 |
| `REQ-HOK-604 environment:` execute `issue-preflight` against a stalling child stub exceeding the `10 s` internal child timeout (faster than the `15 s`–`30 s` harness timeout) and a crashing/exit-3 child; verify sanitized fail-open warning naming `.github/workflows/issues.yml` and clean exit before native kill | `F-HOK-600` | REQ-HOK-604 |
| `REQ-HOK-605 environment:` run `npm run agents:sync -- --check` and execute each generated harness adapter (`--via claude`, `--via cursor`, `--via agy`, `codex.ts` and `#431` OpenCode plugin harness) against real native JSON payloads verifying empty stdout `""` on Antigravity allow, `REQ-HRN-287` exit-0 JSON deny, `PowerShell` matcher on Claude Code and `cursor_version` duplicate suppression | `F-HOK-601` | REQ-HOK-605 |
| `REQ-HOK-606 environment:` run `npm run repo:settings -- --check` and `npm run agents:sync -- --check`, plus native tool-denial checks across all five harnesses confirming GitHub MCP `create_issue` and `update_issue` are blocked while `get_issue` and `list_issues` succeed as benign controls | `F-HOK-601` | REQ-HOK-606 |
| `REQ-HOK-607 environment:` run isolated native reach probes per surface (Claude Code, Cursor 2.x, Antigravity App/`agy`, Codex CLI & Desktop, OpenCode CLI/TUI & Desktop) recording OS/arch, build version and Git object format (`sha256` vs `sha1`) with denied invalid `gh issue` and allowed benign controls; run concurrent `PreToolUse` ordering tests alongside `credential-guard`, `corpus-guard` and `test-first` on macOS, Windows and Linux; verify `D65ce-053` SHA-256 gaps are logged to `RFC-0004`/`RFC-0014` | `F-HOK-601` | REQ-HOK-607 |
| `REQ-HOK-608 environment:` inject a corrupted stdout fixture in a live adapter run verifying the hook withholds the bad payload and emits the pre-validated static fail-open warning naming `.github/workflows/issues.yml` | `F-HOK-602` | REQ-HOK-608 |
| `REQ-HOK-609 environment:` run real hook invocations inside `npm run check` (`VIEWSESH_HOOK_LOG_DIR` pointed to a temp directory) and in a disposable clone verifying JSONL creation at `<git-common-dir>/viewsesh-hooks/issue-preflight.jsonl`, 30-day pruning, zero leaked payloads and clean `npm run check:leaks` | `F-HOK-602` | REQ-HOK-609 |
| `REQ-HOK-610 environment:` execute five-harness `RFC-0014` behavioral evaluations confirming `enforce` blocks invalid `gh issue` calls and MCP mutations, allows valid `--body-file` calls and foreign `-R` pass-through, and verify rollback to `observe`/CI-backstop leaves `.github/workflows/issues.yml` active | `F-HOK-602` | REQ-HOK-610 |

## TC-0042-02

Unit, property, conformance and behavioral verification matrix for RFC-0042
(`REQ-HOK-600` to `REQ-HOK-610`).

| Layer and negative controls | Feature | Proves |
| --- | --- | --- |
| Unit (`tools/agent-hooks/test/issue-preflight-parse.test.ts`): quote-aware tokenizer covering `gh`, `gh.exe`, `/opt/homebrew/bin/gh`, env prefixes (`FOO=1 gh ...`), compound `&&`/`\|\|` / `;` / `\|` / newlines, `cd <wt>` root resolution, foreign `-R`/`--repo` pass-through and unbalanced-quote denial | `F-HOK-600` | REQ-HOK-600 |
| Unit (`tools/agent-hooks/test/issue-preflight-flags.test.ts`): exhaustive `gh issue create`/`new` matrix covering short/long/attached/separate flags, missing/blank/repeated `--title`, `--body`/`-b`, `-F -`, `--web`/`-w`, `--editor`/`-e`, `--template`/`-T`, `--recover`, `--attach` without `--body-file`, missing `--type`/`--milestone`, `--label "bug,rfi"` and contradictory `--blocked-by X --blocking X` | `F-HOK-600` | REQ-HOK-601 |
| Unit (`tools/agent-hooks/test/issue-preflight-flags.test.ts`): all four `gh issue edit` branches (body-file edit, title-only edit, valid metadata-only edit pass-through, forbidden body/title flags, `--add-label rfi`, `--remove-milestone`, `--remove-type`, self-blocking `--issue N --add-blocked-by N`) | `F-HOK-600` | REQ-HOK-602 |
| Unit (`tools/agent-hooks/test/issue-preflight-fs.test.ts`): `--body-file` `lstat` rejections for symlink, directory, FIFO/special file (where supported), missing/unreadable file and `256 KiB + 1` byte file; positive control accepts regular `<= 256 KiB` UTF-8 file; verifies sanitized zero-home-path error messages | `F-HOK-600` | REQ-HOK-603 |
| Unit (`tools/agent-hooks/test/issue-preflight-routing.test.ts`): exit `0` -> allow, exit `1`/`2` -> deny naming rule/owner/fix/retest, exit `3`/crash/`10 s` timeout -> sanitized warn-and-allow naming `.github/workflows/issues.yml`; negative control verifies emails, home paths, tokens and bidi chars are stripped from warnings and denials | `F-HOK-600` | REQ-HOK-604 |
| Conformance (`tools/agent-hooks/test/issue-preflight-adapters.test.ts`): recorded native payloads for Claude Code (`Bash`, `PowerShell`), Cursor (`run_terminal_command`, `beforeShellExecution`, `cursor_version` dedup), Antigravity (`run_command`, `call_mcp_tool`, empty `""` allow, `REQ-HRN-287` JSON deny), Codex (`Bash`, `mcp__*`, `hookSpecificOutput`) and OpenCode plugin adapter; covers field-alias precedence, empty stdin allow and malformed JSON fail-open | `F-HOK-601` | REQ-HOK-605 |
| Unit (`tools/agent-sync/test/`, `tools/agent-hooks/test/`): verify GitHub MCP `create_issue` and `update_issue` denies across all five harnesses and benign pass-through on `get_issue`, `list_issues`, `search_issues` and `list_issue_comments`; negative control fails when any harness omits a deny | `F-HOK-601` | REQ-HOK-606 |
| Unit & concurrent (`tools/agent-hooks/test/issue-preflight-concurrent.test.ts`): conflicting deny + allow decisions in both execution orders with `credential-guard`, `corpus-guard` and `test-first`; verify reach-evidence validator rejects records missing Git object format or benign controls | `F-HOK-601` | REQ-HOK-607 |
| Property (`REQ-HOK-608 property:`): generated hook outputs with invalid UTF-8, NUL/control/bidi chars, malformed JSON, `> 8,192` bytes, planted home paths/emails/tokens and session shorthand verify all five pre-emission steps catch and withhold every defect | `F-HOK-602` | REQ-HOK-608 |
| Unit (`tools/agent-hooks/test/issue-preflight-log.test.ts`): verify exact JSONL schema fields, zero raw command/body/email/home-path strings, 30-day entry pruning and fail-open sanitized stderr warning on unwritable log directory | `F-HOK-602` | REQ-HOK-609 |
| Behavioral (`RFC-0014` `REQ-HRN-236`): five-harness tests verifying `enforce` blocks bad `gh issue` / MCP mutation calls, allows valid `--body-file` and foreign `-R` calls, and rollback cleanly restores CI-only enforcement | `F-HOK-602` | REQ-HOK-610 |
