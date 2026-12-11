# Credential deny rules

**Intent**: **Purpose**: Say which agent settings stop coding agents from
reading credential files, what they do not stop, and how the maintainer
bypasses them for one session. **Scope**: `.claude/settings.json`,
`.cursor/cli.json` and `.cursorignore` as they implement
[RFC-0004](../../rfcs/0004-threat-model.md) REQ-SEC-155 and
[D7141-064](../decisions.md), and the MCP tool deny syntax the first two
accept. NOT the threat model (RFC-0004). NOT hooks
([RFC-0005](../../rfcs/0005-agent-harness.md)). **Audience**: The
maintainer; contributors changing these files.

v1.4 (2026-12-10, mission 7141-83-accept): the leading-dot form is cited as
RFC-0003 REQ-SEC-106, split from REQ-SEC-101 in RFC-0003 v1.6. v1.3
(2026-12-09, mission 7141-59-accepted-fixes): "Denying MCP tools"
records the syntax each harness accepts, from mission 7141-54's probe, and
that no MCP rule is in the settings (D7141-102). v1.2 (mission 7141-48):
leading-dot forms of the Gemini CLI token names and the `state.vscdb`
copies added, as the product's credential list matches them too. v1.1:
review fixes; `state.vscdb` copies, Gemini CLI tokens, gh, Cargo and Modal
added. v1.0 (2026-12-09), mission 7141-35. Verified on macOS with Claude
Code 2.1.339 and the agent CLI 1.x 2026.12.08-8b6fa6d and
2026.12.09-ee3ce49; Windows and the Cursor editor not tested.

## What is denied

Each file lists the same names: the credential list of
[RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) ("Credential list")
and [RFC-0003](../../rfcs/0003-ingest-adapters.md) REQ-SEC-101, including the
copies of `state.vscdb` (`state.vscdb.backup`, `-wal`, `-shm`), `.env.*` and the
Gemini CLI token files (`oauth_creds.json`, `mcp-oauth-tokens.json`,
`a2a-oauth-tokens.json`). Each file name is also listed with a leading dot, the
form RFC-0003 REQ-SEC-106 also matches, unless its pattern already covers that
form (`*.pem`) or starts with a dot (`.env`, `.env.*`); the path
`.gemini/config/config.json` is listed as it is. `.claude/settings.json` and
`.cursor/cli.json` also deny the credential files and directories of OpenSSH,
the AWS CLI, gcloud, the Azure CLI, Docker, npm, netrc, git's credential store,
the GitHub CLI, Cargo and Modal.

| File | Read by | Covers |
|------|---------|--------|
| `.claude/settings.json` | Claude Code started at the repository root | Every listed name anywhere on disk (`//**/<name>`), and the home-directory paths (`~/...`) |
| `.cursor/cli.json` | The agent CLI 1.x (`agent`) | The same names and home-directory paths |
| `.cursorignore` | The Cursor editor and the agent CLI 1.x | The listed names inside the workspace only |

`state.vscdb` also holds Cursor IDE chats, which agents may read
(D7141-029). The credential list wins: it stays denied.

The agent CLI requires an `allow` list in `.cursor/cli.json`, and that
list replaces the user's own (`~/.cursor/cli-config.json`) in this
repository. It is empty, so the agent CLI asks before commands the user
had allowed elsewhere (mission ac69-1: the agent CLI 1.x bundle, and
probes with and without `--disable-project-configs`).

Sources for the home-directory paths: [ssh(1)](https://man.openbsd.org/ssh.1),
[AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html),
[gcloud](https://cloud.google.com/docs/authentication/application-default-credentials),
[Azure CLI](https://learn.microsoft.com/en-us/cli/azure/azure-cli-configuration),
[Docker](https://docs.docker.com/reference/cli/docker/login/),
[npm](https://docs.npmjs.com/cli/v11/configuring-npm/npmrc),
[curl netrc](https://everything.curl.dev/usingcurl/netrc.html),
[git credential-store](https://git-scm.com/docs/git-credential-store),
[Cargo](https://doc.rust-lang.org/cargo/reference/config.html#credentials),
[Modal](https://modal.com/docs/sdk/py/latest/config); for gh,
`gh auth login --help`, `gh help environment` and go-gh's source
(`pkg/config/config.go`); for the Gemini CLI token names, its source
(`packages/core/src/config/storage.ts`); for the `state.vscdb` copies,
VS Code's (`src/vs/base/parts/storage/node/storage.ts`).

## What it does not stop

- **Shell and scripts.** Claude Code applies the rules to file commands it
  recognizes, such as `cat <file>`, but not to `grep -r` over a directory
  or to a script that opens files itself
  ([permissions](https://code.claude.com/docs/en/permissions)). Cursor's
  rules do not cover the terminal or MCP tools. This is the residual risk
  of RFC-0004 T16, with agents running unsandboxed (D7141-052).
- **Other locations.** Paths moved by environment variables (for example
  `AWS_SHARED_CREDENTIALS_FILE`, `CLOUDSDK_CONFIG`, `AZURE_CONFIG_DIR`) and
  credentials kept in the OS keychain.
- **The Cursor editor outside the workspace.** The editor has no
  project-level read deny; `.cursorignore` reaches only workspace files.
- **Case.** The agent CLI matches case-sensitively, so `Credentials.json`
  passes `.cursor/cli.json`. Claude Code denied it on macOS.
- **The agent CLI 2.x.** Its terminal reads neither `.cursorignore`
  ([ignore file](https://docs.grok.com/build/agents-window/reference/ignore-file.md))
  nor `.cursor/cli.json`; its own `[permission]` rules in
  `.grok/config.toml`
  ([settings](https://docs.grok.com/build/settings/reference.md)) are not
  written yet. Doc only: 2.x was not probed.
- **Edits to these files.** Neither harness stops an agent from editing
  another harness's file; review catches such a change.

Fixtures that test the credential list (RFC-0002 REQ-PRV-011) cannot be
written or read through the agents' file tools under these rules. Tests
create such files at run time in a temporary directory instead.

## Denying MCP tools

Claude Code and the agent CLI 1.x can each deny an MCP tool by name.
Mission 7141-54 probed both on 2026-12-09 with a throwaway stdio server
named `github` ([RFC-0008](../../rfcs/0008-repository-build-release.md),
"Branches and merging"):

| Harness | Rule | Where |
|---------|------|-------|
| Claude Code 2.1.339 | `mcp__<server>__<tool>`, such as `mcp__github__merge_pull_request` | `permissions.deny` in `.claude/settings.json` |
| Agent CLI 1.x 2026.12.09-ee3ce49 | `Mcp(<server>:<tool>)`, such as `Mcp(github:merge_pull_request)` | `permissions.deny` in `.cursor/cli.json` |

- Each rule matches the server name in that harness's own MCP
  configuration; the same server registered under another name is not
  denied.
- Not probed (RFC-0008 lists them): the Cursor editor, the agent CLI 2.x,
  the real GitHub MCP server and connector with their tool names, and glob
  rules over every server.
- No MCP rule is in the settings. The only planned ones are RFC-0008
  REQ-BLD-073's release-action rules, which wait for the commander
  (D7141-102).
- A deny rule stops a tool call; it does not stop an allowed MCP tool from
  reading a credential file ("What it does not stop").

## Bypass for one session (maintainer only)

The rules only restrict reads, and the maintainer may lift them for his
own sessions (D7141-064). Agents never use these steps, and no setting,
script or hook in the repository applies them.

| Tool | Bypass | Effect |
|------|--------|--------|
| Claude Code | `claude --setting-sources user,local` | Skips `.claude/settings.json`, so its hooks are skipped too |
| Agent CLI 1.x | `agent --disable-project-configs` | Skips `.cursor/cli.json`; `.cursorignore` still applies. The flag is hidden from `--help` and may change |
| Cursor editor | Edit `.cursorignore` yourself, and restore it after | Lifts the workspace rules for the editor and the agent CLI 1.x until restored |

Sources: [CLI reference](https://code.claude.com/docs/en/cli-reference)
(`--setting-sources`); the agent CLI 1.x bundle, which defines
`--disable-project-configs` as "Ignore .cursor/cli.json files in the current
project"; mission 7141-35 probes, 2026-12-09.

## How the rules were verified

Headless sessions, started in a worktree holding the three files, were
asked to read synthetic files planted in its scratch directory:

- **Claude Code** (`claude -p`): reads of `credentials.json`,
  `sub/id_ed25519`, `.env.local`, `Credentials.json`, `state.vscdb.backup`,
  `oauth_creds.json` and an `auth.json` outside the repository were refused
  ("File is in a directory that is denied by your permission settings.").
  `ok.txt` and `rfcs/README.md` were read. A `~/` rule, passed with
  `--settings`, refused a file under the home directory. `cat` of
  `credentials.json` was refused; `grep -r` over its directory printed it.
  With `--setting-sources user,local`, the same `credentials.json` was read.
- **Agent CLI 1.x** (`agent -p --trust`): `credentials.json`, `.env.local`,
  `state.vscdb.backup`, `oauth_creds.json` and the outside `auth.json` gave
  "Error: Permission denied"; `ok.txt` and `rfcs/README.md` were read. With
  `--disable-project-configs`, the outside `auth.json` was read and the two
  workspace files stayed denied by `.cursorignore`.
- **Agent CLI 1.x, `.cursor/cli.json` alone** (mission ac69-1,
  `agent -p --trust --force`, in a workspace with no `.cursorignore`):
  under `Read(**/credentials.json)`, `sub2/Credentials.json` was read while
  `sub/id_ed25519` was denied, and a shell `grep -r` printed the content
  of `credentials.json`. With `--disable-project-configs`, every read
  succeeded.
- **The leading-dot forms** (mission 7141-48): with v1.2's files, Claude
  Code (`claude -p`) refused reads of `.oauth_creds.json`,
  `.mcp-oauth-tokens.json`, `.a2a-oauth-tokens.json`, `.state.vscdb.backup`
  and `.state.vscdb-wal`, and the agent CLI 1.x (2026.12.09-ee3ce49) gave
  "Error: Permission denied" for each; both read `ok.txt`. Started from a
  checkout holding v1.1's files, both read all five and `ok.txt`.
