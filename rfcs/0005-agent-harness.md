# RFC-0005: Agent harness

- Status: Accepted (2026-12-09, D7141-098)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.5 (2026-12-09, mission 7141-59-accepted-fixes), by pull request
  (D7141-056): REQ-HRN-045 supersedes REQ-HRN-042, whose ID stays frozen
  (D7141-041), and adds the code reviewer's `followed` result for a
  claimed requirement whose test arrives with the scaffolding, as
  `code-reviewer.md` already reports it; "Code reviewer", the test plan
  and the `readonly` question name REQ-HRN-045. Layout: RFC-0008
  REQ-BLD-073's release-action deny rules are not in the agent settings
  until the commander decides (D7141-102).
- v1.4 (2026-12-09, mission 7141-51-accept-fixes): requirement fixes from
  acceptance review 7141-50 (RFIs 7141-50-1 to 3). Files that
  `npm run agents:sync` or `npm run trace` generates leave `lint:dupes`
  (REQ-HRN-014) and the pull-request review check (REQ-HRN-016), their
  sources being reviewed instead (D7141-081), and REQ-HRN-006 also fails a
  file in a generated directory that has no source; REQ-HRN-001 names the
  root guide's required sections in place of "no prose overview";
  REQ-HRN-005's brace-expansion clause becomes REQ-HRN-043, and
  REQ-HRN-026's log clause REQ-HRN-044, which also names emails and home
  paths; MD013 skips code blocks. `format-on-edit` gives REQ-HRN-028's
  reminder; Layout gains `tools/md-lint/` and names the guides that carry
  REQ-HRN-004's pointer, and `.cursor/cli.json`'s allow list stays empty
  (D7141-089); a probe in a Cursor session, not the generator's test,
  settles the code reviewer's `readonly` question. Design reviews 6868-1
  and 6868-3; doc review 6868-4 (Motivation's decisions as a list, Hooks'
  paragraphs regrouped, REQ-HRN-044 in Security and privacy).
- v1.3 (2026-12-09, mission 7141-50-accept-review): wording fixes from
  acceptance review 806b-1 and doc review 806b-7, no requirement changed.
  The Summary names the code reviewer; Motivation cites the decisions the
  RFC already follows; Hooks says the `session-context` hook also writes
  RFC-0007's attestation values; the D7141-010 guarantee covers committed
  transcripts, and RFC-0004 REQ-SEC-154 the secret scan; the guard's
  rules refine research 7141-5's; the reminder test names both files.
- v1.2 (2026-12-09, mission 7141-44-rfc-sync): the saved code reviewer
  (REQ-HRN-041, 042; D7141-016); REQ-HRN-016 exempts the release tool's
  generated `CHANGELOG.md` (RFC-0008 REQ-BLD-055); Layout rows for the
  credential deny rules (D7141-064); the synthetic marker's fields as the
  fixtures guide fixes them; lefthook and markdownlint-cli2 are approved
  (D7141-063), and lefthook's wiring follows in the scaffolding;
  `lint:dupes` also skips `docs/engineering/tool-evaluations/`
  (D7141-079).
- v1.1 (2026-12-09, mission 7141-26): REQ-HRN-029 to 040 (the corpus
  guard's rules, allowlist, output and modes) and the Design section
  "Corpus guard".
- v1.0 (2026-12-08): first version.

## Summary

Repo-level and directory-level guides, path-scoped rules, hooks and saved
doc and code reviewers keep every coding agent (Claude Code, Cursor and
others) on the project's process. Rules and saved prompts are written
once in `agents/` and generated for each tool. Hooks are TypeScript,
tested like product code.

## Motivation

Agents lose the process between sessions and when they work deep in a
directory. Per-tool copies of the same rule drift. Decisions D7141-019,
D7141-020, D7141-021, D7141-048 and D7141-050
([decision log](../docs/decisions.md)) require guides at both levels,
product-grade hooks, an independent review of every Markdown file, the
design principles in every agent's context, and a reminder to check
decisions and principles against each other. D7141-010 requires leak
guards before the first push, D7141-016 an independent review before a
merge, and D7141-064 agent settings that deny reads of credential files.

The RFC also follows:

- D7141-018: guides point to the methodology.
- D7141-023: the doc reviewer is also a Cursor subagent.
- D7141-029: no record text in tracked files, findings or logs.
- D7141-033, D7141-079 and D7141-081: what the duplicate-sentence check
  skips, and the generated files the pull-request review check skips.
- D7141-035 and D7141-058: hooks in TypeScript, tested on three OSes.
- D7141-036: the names Cursor and agent CLI.
- D7141-063: lefthook and markdownlint-cli2 approved.
- D7141-089: the agent CLI's `allow` list kept empty.

## Requirements

REQ-HRN-018 to 024 and 100 to 149 belong to
[RFC-0007](0007-agent-attestation.md).

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-HRN-001 | The repository shall have a root `AGENTS.md` of at most 150 lines that imports `@docs/design-principles.md` and has the sections "Process for every task", "Commands" and "Hard rules". [example] |
| REQ-HRN-002 | Each working directory listed under Design shall have an `AGENTS.md` of at most 40 lines and a `CLAUDE.md` that imports it. [example] |
| REQ-HRN-003 | Each `CLAUDE.md` shall contain an `@AGENTS.md` import, the root one also an `@docs/design-principles.md` import, and only Claude Code-specific lines besides. [example] |
| REQ-HRN-004 | The root guide and the guides of directories holding ingest, store or export code shall require reading `docs/methodology.md` before changing that code. [example] |
| REQ-HRN-005 | `npm run agents:sync` shall generate the Claude Code rules and subagents (`.claude/rules/*.md`, `.claude/agents/*.md`) and the Cursor rules and subagents (`.cursor/rules/*.mdc`, `.cursor/agents/*.md`) from `agents/`. [example] |
| REQ-HRN-006 | If a generated file differs from what its source generates, or a file in a generated directory (Design, "Layout") has no source, then `npm run agents:sync -- --check` shall exit non-zero and name the file. [example] |
| REQ-HRN-007 | If an agent writes a transcript-shaped file outside `fixtures/synthetic/`, then the corpus-guard hook shall block the write and state the reason. [property] |
| REQ-HRN-008 | When an agent edits a file, the format hook shall format it, and lint it if it is Markdown. [example] |
| REQ-HRN-009 | If `npm run check` fails when an agent ends its turn, then the stop hook shall return the first 40 failing lines: in Claude Code as a block, in Cursor as a follow-up message (Cursor cannot block a stop). [example] |
| REQ-HRN-010 | When an agent session starts, the context hook shall print the failing features from `docs/features.json` and the latest `docs/progress.md` entry, in under 10,000 characters and without repeating instruction files. [example] |
| REQ-HRN-011 | Each hook shall accept its tool's stdin JSON and behave the same on macOS, Windows and Linux. [example] |
| REQ-HRN-012 | If the corpus guard fails internally, then it shall block (fail closed); if any other hook fails internally, then it shall report the error and allow (fail open). [example] |
| REQ-HRN-013 | Every Markdown file shall pass markdownlint with the repository configuration, and `npm run lint:md -- <file>` shall check one file. [example] |
| REQ-HRN-014 | If a sentence of 12 or more words appears in two `.md` files that are outside `docs/research/` (D7141-033) and `docs/engineering/tool-evaluations/` (D7141-079) and not generated by `npm run agents:sync` or `npm run trace` (D7141-081), then `npm run lint:dupes` (part of `npm run lint:md`) shall report both locations. [example] |
| REQ-HRN-015 | The doc reviewer shall run from one saved prompt as a Claude Code subagent, as a Cursor subagent, and as instructions for any agent told to read and follow it. [example] |
| REQ-HRN-016 | If a pull request changes a Markdown file, then CI shall fail unless the PR body lists that file with a doc-review verdict; a file that `npm run agents:sync` or `npm run trace` generates is exempt, its source being reviewed instead (D7141-081), and so is a release-tool pull request's generated `CHANGELOG.md`, as RFC-0008 REQ-BLD-055 identifies such pull requests ("Bot pull requests"). [example] |
| REQ-HRN-017 | If a commit or pull request adds a transcript-shaped file outside `fixtures/synthetic/`, then the git pre-commit hook and CI shall reject it, whether or not agent hooks ran. [example] |
| REQ-HRN-025 | If a hook invoked through the Claude Code wiring (`--via claude`) receives input that carries `cursor_version`, then it shall exit 0 with no output, so each hook runs once per event in Cursor. [example] |
| REQ-HRN-026 | Each hook shall normalize Claude Code, Cursor and agent CLI 2.x input into one shape. [example] |
| REQ-HRN-027 | `npm run agents:sync` shall generate `.cursor/rules/design-principles.mdc` with `alwaysApply: true` and a body equal to `docs/design-principles.md`, its links rewritten relative to the repository root (D7141-048). [example] |
| REQ-HRN-028 | When an agent writes `docs/decisions.md` or `docs/design-principles.md`, a hook shall remind it to check the other file in the same change (D7141-050). [example] |
| REQ-HRN-029 | If a scanned file lies in a real-data directory, or has a transcript or database name (Design, "Corpus guard") and is not a `.jsonl` file under `fixtures/synthetic/`, or begins with the SQLite header, then the corpus guard shall report it (G1). [example] |
| REQ-HRN-030 | If a file under `fixtures/synthetic/` (other than its `README.md`, `AGENTS.md`, `CLAUDE.md`, `MANIFEST.json` and `generators/`) is missing from `fixtures/synthetic/MANIFEST.json`, or its entry lacks `"synthetic": true` or a generator, or its SHA-256 differs, or the manifest lists a missing file, then the corpus guard shall report it (G2). [example] |
| REQ-HRN-031 | If a non-empty `.jsonl` file under `fixtures/synthetic/` lacks the synthetic marker, or a transcript-shaped record in any file there lacks it in its own designated field (Design, "Corpus guard"), then the corpus guard shall report it (G3). [example] |
| REQ-HRN-032 | If a text file outside `fixtures/synthetic/` holds a harness record shape (Design, "Corpus guard") on one line, or in one block of consecutive non-blank lines, without the marker, then the corpus guard shall report it (G4). [property] |
| REQ-HRN-033 | If a file other than `.guard-allow` holds a home-directory path (Design, "Corpus guard") whose name is not `fixture-user`, `Shared`, `Public`, `Default` or a placeholder, or an email address outside `example.com`, `example.org`, `example.net` and the `.test`, `.invalid`, `.example` and `.localhost` domains, then the corpus guard shall report it (G5). [example] |
| REQ-HRN-034 | If a file is larger than 1 MiB, or a file under `fixtures/synthetic/` larger than 256 KiB, or a file starts with a compressed or archive header (Design, "Corpus guard"), then the corpus guard shall report it (G6); it shall scan the content of every file up to 64 MiB and report every larger file whatever `.guard-allow` says. [example] |
| REQ-HRN-035 | If a file's path or content holds a term of `.viewsesh-guard.local` at the repository root (gitignored; one term per line, `#` comments, ASCII case-insensitive), then the corpus guard shall report it (G7). [example] |
| REQ-HRN-036 | Where `VIEWSESH_CORPUS` is set, if a file lies inside one of its directories or holds one of its paths, then the corpus guard shall report it (G8). [example] |
| REQ-HRN-037 | If a workflow in `.github/workflows/` mentions `VIEWSESH_CORPUS`, or a corpus-tier test (`*.corpus.test.*`, or a test under a `corpus/` directory) uses a snapshot matcher, then the corpus guard shall report it (G9). [example] |
| REQ-HRN-038 | The corpus guard shall skip a G4, G5 or G6 finding that an entry of the tracked `.guard-allow` covers (`<rule> <path-glob> <value or *> -- <reason>`), and shall report an entry without a reason, for another rule, or for G4 or G6 with a value other than `*`. [example] |
| REQ-HRN-039 | The corpus guard shall report each finding as its file, line, rule, the first 12 hex characters of the SHA-256 of the match and its byte offset, never the matched text, and shall show a path that matches G7 or G8 as its SHA-256 prefix. [example] |
| REQ-HRN-040 | The corpus guard CLI shall scan the staged bytes (`--staged`), every commit of a range (`--range`), every commit being pushed (`--pre-push`, refs on stdin) or a revision (`--tree`), and exit 0 when clean, 1 on findings, 2 on a usage error and 3 on an internal error. [example] |
| REQ-HRN-041 | The code reviewer shall run from one saved prompt, `agents/prompts/code-reviewer.md`, as a Claude Code subagent, as a Cursor subagent, and as instructions for any agent told to read and follow it. [example] |
| REQ-HRN-042 | Superseded by REQ-HRN-045 (v1.5). The code reviewer shall leave the working tree, the index and every ref unchanged, writing only inside a temporary directory, and shall end with the verdict block of its prompt: `pass`, `fail` or `needs-author`, with each claimed requirement and each applicable review rule passed or failed. [example] |
| REQ-HRN-043 | If a source path pattern in `agents/rules/` contains a brace expansion, then `npm run agents:sync` shall fail and name the rule. [example] |
| REQ-HRN-044 | Each hook shall never write its raw input, or an email address or home-directory path taken from it, to a log (Cursor sends the user's email on every call; D7141-029). [property] |
| REQ-HRN-045 | The code reviewer shall leave the working tree, the index and every ref unchanged, writing only inside a temporary directory, and shall end with the verdict block of its prompt: `pass`, `fail` or `needs-author`, with each applicable review rule passed or failed, and each claimed requirement passed or failed, or `followed` when its test cannot exist yet because the workspace, test runner or script it needs arrives with the scaffolding (RFC-0008), which neither passes nor fails it. [example] |

## Design

### Layout

| Path | Content | Edited by hand |
|------|---------|----------------|
| `AGENTS.md` | Canonical guide for all agents | yes |
| `CLAUDE.md` | `@AGENTS.md` plus Claude Code specifics | yes |
| `docs/design-principles.md` | Principles, imported by the root `AGENTS.md` and `CLAUDE.md` (D7141-048) | yes |
| `<dir>/AGENTS.md`, `<dir>/CLAUDE.md` | Directory guides for `packages/core`, `packages/cli`, `apps/desktop`, `tools`, `fixtures`, `rfcs`, `docs` | yes |
| `agents/rules/*.md` | Source of path-scoped rules (`description`, `paths`) | yes |
| `agents/prompts/*.md` | Saved prompts: `doc-reviewer.md`, `code-reviewer.md` | yes |
| `.claude/rules/*.md`, `.claude/agents/*.md`, `.cursor/rules/*.mdc`, `.cursor/agents/*.md` | Generated by `tools/agent-sync` | no |
| `.claude/settings.json` | Claude Code hook wiring, and the `permissions.deny` rules for credential reads (RFC-0004 REQ-SEC-155, D7141-064); RFC-0008 REQ-BLD-073's release-action rules are not in place until the commander decides (D7141-102) | yes |
| `.cursor/hooks.json` | Cursor hook wiring | yes |
| `.cursor/cli.json` | The agent CLI 1.x's permissions: the same deny rules, and the `allow` list it requires, kept empty (D7141-089) | yes |
| `.cursorignore` | Workspace files the Cursor editor and the agent CLI 1.x do not read: the credential names | yes |
| `.claude/workflows/doc-review.js` | Runs the doc reviewer over many files in parallel | yes |
| `tools/agent-hooks/` | Hook implementations and tests | yes |
| `tools/agent-sync/` | Generator and tests | yes |
| `tools/md-lint/` | markdownlint wrapper, `lint:dupes` and the PR-body review check | yes |
| `.guard-allow` | Corpus guard exceptions, each with a reason (REQ-HRN-038) | yes |

What `.claude/settings.json`, `.cursor/cli.json` and `.cursorignore`
deny, what they miss and how the maintainer bypasses them:
[credential deny rules](../docs/engineering/credential-deny-rules.md).

Directory guides say how to work in a directory; the guides of
`packages/core`, `packages/cli` and `apps/desktop` carry REQ-HRN-004's
methodology pointer. Path-scoped rules cover file types that cut across
directories: tests (`**/*.test.ts`), Markdown (`**/*.md`) and fixtures
(`fixtures/**`). A rule never repeats a guide.

Naming (D7141-036): Cursor is the product its vendor calls Grok Build; the
agent CLI is its command-line tool. Version 1.x is the legacy `agent`
command; 2.x is the new `grok` terminal that reads `.grok/`. The 2.x
installer re-links `agent` to 2.x
([mission 7141-20](../docs/research/7141-20-agentcli2-format.md), section 8).

How each tool reads these files
([mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
[mission 7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md)):

- Claude Code imports `@AGENTS.md`. Cursor applies every `CLAUDE.md` it
  loads, whatever its frontmatter, reads `AGENTS.md` itself and treats
  `@AGENTS.md` as a pointer, not an import. So `CLAUDE.md` lines must be
  harmless to other agents, and the principles reach Cursor through a
  generated always-apply rule (REQ-HRN-027). Claude Code loads a file once
  even when `CLAUDE.md` imports it directly and through `@AGENTS.md`
  (session commander probe, 2026-12-08: one `include` event).
- The Cursor editor and the agent CLI 1.x ignore `.claude/rules/`; the
  generator writes `.mdc` files with `description`, `alwaysApply: false`
  and `globs` as a YAML list of quoted patterns relative to the repository
  root. The agent CLI 2.x terminal applies `.claude/rules/*.md` to every
  session with frontmatter stripped, so rules stay short.
- Codex and the agent CLI 2.x terminal read `AGENTS.md` only from the
  repository root down to their start directory, so the root guide keeps
  pointing agents to the directory guide of the files they change.

### Hooks

One implementation per hook, run as `node tools/agent-hooks/src/<hook>.ts`,
wired in `.claude/settings.json` and `.cursor/hooks.json`.

| Hook | Claude Code event | Cursor event | On internal error |
|------|-------------------|--------------|-------------------|
| `corpus-guard` | `PreToolUse` (Write, Edit), `onFailure: "block"` | `preToolUse`, matcher `Write`, `failClosed: true`; `tool_input.content` holds the whole new file | block |
| `format-on-edit` | `PostToolUse` (Write, Edit) | `postToolUse`, matcher `Write`, lint findings as `additional_context` | allow |
| `check-on-stop` | `Stop`, block with reason | `stop`, `followup_message`, `loop_limit: 3` | allow |
| `session-context` | `SessionStart` | `sessionStart`, `additional_context` | allow |

`format-on-edit` also gives REQ-HRN-028's reminder after a write to
`docs/decisions.md` or `docs/design-principles.md` (in Cursor as
`additional_context`), and `session-context` also writes the session's
harness-reported attestation values for the `commit-msg` hook
([RFC-0007](0007-agent-attestation.md), "Filling the values").

Cursor also runs the hooks wired in `.claude/settings.json`, with
Cursor-shaped input, so the Claude Code wiring passes `--via claude` and
the hook steps aside in Cursor (REQ-HRN-025). In headless runs of the
agent CLI 1.x, `stop` never fires, so CI stays the check gate.

Agent hooks are a convenience layer, not the guarantee
([mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
section 6):

- A failed or timed-out Claude Code hook lets the call through unless its
  wiring sets `onFailure: "block"` (v2.1.295+). The `corpus-guard` wiring
  sets it, and `permissions.deny` rules back it up.
- A session started in a subdirectory loads none of the root project hooks
  and misses the root `@` imports: `@AGENTS.md` (probes D, E) and
  `@docs/design-principles.md` (session commander probe, 2026-12-08).
  `CLAUDE.md` tells agents to start at the repository root.
- `PostToolUse` does not fire for files written through Bash, so
  `check-on-stop` checks the whole working tree, not only edited files.

The guarantee against committed transcripts (D7141-010) is REQ-HRN-017:
git hooks (lefthook) run `corpus-guard` and markdownlint on staged files,
and CI runs both on every pull request. The secret scan D7141-010 also
requires is RFC-0004 REQ-SEC-154. The markdownlint configuration
disables MD041 (first line is a heading) for `**/CLAUDE.md`, whose first
line is the `@AGENTS.md` import, and sets MD013 (line length) to skip
tables and code blocks, whose rows and lines cannot wrap.

Both tools are approved at the versions their records pin (D7141-063,
[tool evaluations](../docs/engineering/tool-evaluations/README.md)):
lefthook 2.2.1, which passed its Phase 2 test (mission 7141-40), and
markdownlint-cli2 0.24.0. The lefthook wiring follows in the scaffolding;
until then the CI `guard` job is the only automatic check, and agents run
the guard by hand before a commit ([commands](../AGENTS.md#commands)).

### Corpus guard

`tools/agent-hooks/src/corpus-guard.ts` is one file with no dependencies.
Its rules G1 to G9 refine those of
[research 7141-5](../docs/research/7141-5-oss-devops-plan.md), section 8.2.
`npm run guard -- --help` lists its modes and exit codes.

| Mode | Scans | Used by |
|------|-------|---------|
| `--hook` | the path and new content of an agent's write or edit: G1, G3 and G4 only, so agents can still write scratch notes that name local paths | agent hooks (REQ-HRN-007) |
| `--staged` | the staged bytes of added and changed files | git pre-commit |
| `--pre-push` | every commit being pushed; for a new branch, every commit not on the remote | git pre-push |
| `--range <base>..<head>` | every commit of a pull request, so a leak removed later still fails | CI `guard` job |
| `--tree [--ref <rev>]` | every file of a revision, without a checkout | CI `guard` job; leak checks |

- G1 real-data directories, in any case: `corpus/` and `.corpus-out/` at
  the root; anywhere, `.viewsesh-dev/` (the development library of
  [RFC-0001](0001-architecture.md) REQ-STO-003) and any `*.viewsesh`
  directory or file.
- G1 extensions: `.jsonl`, `.ndjson` and `.pb`, with or without a further
  extension (`.gz`, `.zst`, `.1`, `.bak`); and the databases `.db`,
  `.sqlite`, `.sqlite3` and `.vscdb`, with or without a hyphen suffix
  (`-wal`, `-shm`, `-journal`) or a further extension (`.backup`). A name
  ending in a source, configuration or document extension is never G1 by
  extension, so generated sources such as `x.pb.go` pass: `.sql`, `.json`,
  `.textproto`, `.txt`, `.md`, `.csv`, `.yaml`, `.yml`, `.toml`, `.html`,
  `.css`, `.ts`, `.mts`, `.cts`, `.tsx`, `.js`, `.mjs`, `.cjs`, `.jsx`,
  `.go`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.py`, `.rs`, `.swift`,
  `.java`, `.kt`, `.rb`, `.php` and `.cs`. `.gitignore` ignores the
  transcript names (`.pb` only without a further extension) and the
  databases with their hyphen suffixes.
- G4 shapes, by an object's own keys: three of the Claude Code keys
  `sessionId`, `parentUuid`, `uuid`, `cwd`, `gitBranch`, `isSidechain`,
  `userType`, `requestId`, `leafUuid`, `logicalParentUuid`, `agentId` and
  `toolUseResult`; or the Codex, Antigravity and Cursor signatures of
  [RFC-0003](0003-ingest-adapters.md#content-signatures), loosened: Codex
  needs `timestamp`, `type` and `payload` with any `type`, Antigravity
  `step_index` and two more of its keys, Cursor exactly two keys, a string
  `role` and a `message`. A key counts only with a scalar value, except
  `toolUseResult` and `payload`, so a field catalog that maps keys to
  statistics is not a record.
- Where records are found: a line or block that parses as JSON, every
  balanced `{...}` or `[...]` span of up to 4 MiB in other text that
  parses, and JSON held in a string value, up to 12 levels of nesting;
  past that, a Claude Code, Codex or Antigravity shape found by key
  patterns anywhere in what is left counts as unmarked (fails closed, even
  for marked records). Every object whose own keys form a shape needs its
  own marker, so a marked record covers neither a neighbour nor a record
  nested in it. Text outside such spans is judged by key patterns,
  JSON-escaped ones included, and needs the marker with an unescaped
  quote. The span search is linear in the text's length: parsing stops
  after about 8 times that length, and any shape in the unparsed text then
  counts as unmarked (fails closed).
- The synthetic marker counts only in each record's own designated field
  (7141-5 section 8.2), as rule 4 of the
  [fixtures guide](../fixtures/synthetic/README.md) fixes them: a Claude
  Code record's own `cwd` under `/synthetic/viewsesh-fixture/`; in other
  formats, the key `viewsesh_fixture` with the value
  `viewsesh-synthetic-fixture` at the top level (inside `message` for an
  agent CLI `role` and `message` line), or a path under
  `/synthetic/viewsesh-fixture/` as a value of the record or of an object
  directly in it, such as a Codex `payload.cwd`. For formats other than
  Claude Code, the guard accepts any own string value, or one in an own
  object, equal to `viewsesh-synthetic-fixture` or starting with
  `/synthetic/viewsesh-fixture/`, which covers those fields.
- G5 home paths: `/Users`, `/home` and `/var/home` in any case, also under
  a Git Bash drive (`/c/Users`), a WSL or Cygwin mount (`/mnt/c/Users`,
  `/cygdrive/c/Users`), `/Volumes/<disk>` or `/System/Volumes/Data`, and
  JSON-escaped once or twice; `C:\Users` with either separator or a
  URL-encoded colon; UNC paths (`\\wsl.localhost\<distro>\home\<name>`,
  `\\<host>\c$\Users\<name>`, deeper shares); WSL and `vscode-remote://`
  URIs. Each line is also read with `%2F`, `%5C`, `%3A`, `%2B`, `%40` and
  `%25` decoded up to three times, for paths and emails. `$USER`,
  `%USERNAME%`, `${...}`, `<name>` and `...` are placeholders.
- G6 also reports a file that starts with a gzip, zip (empty and spanned
  too), 7z, xz, zstd, bzip2, lz4 (legacy too) or zlib header, whose
  content the guard cannot read. The zlib header `78 5e` is plain text
  (`x^`), so it counts only when the first 16 bytes hold a non-whitespace
  control byte or are not valid UTF-8. Raw deflate and Brotli have no
  header and are not detected.
- UTF-16 files are decoded before the text rules run, and are read as raw
  bytes too, so a UTF-16 prefix or a stray byte-order mark hides nothing.
  In files with NUL bytes the rules run twice: with NULs as line breaks,
  and with NULs removed, which turns UTF-16 or UTF-32 text after other
  bytes back into ASCII.
- `.viewsesh-guard.local` (G7) and `VIEWSESH_CORPUS` (G8) stay on the
  developer's machine and never reach CI.

### Doc reviewer

[`agents/prompts/doc-reviewer.md`](../agents/prompts/doc-reviewer.md) is the
single prompt. The generator wraps it as a Claude Code subagent
(`.claude/agents/doc-reviewer.md`) and a Cursor subagent
(`.cursor/agents/doc-reviewer.md`, `model: inherit`, `readonly: false`,
D7141-023), so the reviewer runs in its own context in both tools. It reviews a
file it did not write, fixes it in place and returns a verdict (`pass`, `fixed`
or `needs-author`) for the PR body. Cursor has no counterpart to
`.claude/workflows/doc-review.js`, so a Cursor agent reviews many files by
launching parallel `doc-reviewer` subagents. Deterministic checks (REQ-HRN-013
and 014) run first; the reviewer judges what tools cannot: concision, single
source, accuracy.

### Code reviewer

[`agents/prompts/code-reviewer.md`](../agents/prompts/code-reviewer.md) is
the independent review that D7141-016 requires before a merge. The
generator wraps it as the doc reviewer is wrapped (REQ-HRN-041). It
reviews a pull request or a commit range it did not write: tests first,
then the code against each claimed requirement, then the review rules of
the `AGENTS.md` files the diff touches. It never edits, stages, commits or
pushes (REQ-HRN-045); the caller posts its output as a pull request
comment. A change to Markdown files only, none under `agents/`, gets the
doc reviewer's verdicts instead.

## Alternatives

- Symlinked guides: rejected; unreliable on Windows checkouts.
- Hand-kept copies per tool: rejected; they drift.
- `AGENTS.md` only: rejected; path scoping needs each tool's rule format,
  and Claude Code reads a directory's `AGENTS.md` only through a
  `CLAUDE.md` that imports it once any `CLAUDE.md` exists above
  ([mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md)).
- Hooks as `.sh` and `.ps1` pairs: rejected; two implementations of one
  behaviour. Node runs TypeScript directly on all three systems.
- A review ledger file of content hashes: rejected; churns on every edit.
  The PR-body check enforces the same thing.

## Security and privacy

Hooks run with the developer's permissions and never use the network.
They log nothing outside the repository, and never their raw input or an
email address or home-directory path from it (REQ-HRN-044). The corpus
guard fails closed, and the git and CI checks back it up, because a leaked
transcript cannot be recalled from a public repository (D7141-010).

## Test plan

| Layer | Proves |
|-------|--------|
| Unit: guide checks (line caps, the root guide's required sections, a `CLAUDE.md` twin for every `AGENTS.md`, imports, methodology pointer) | REQ-HRN-001 to 004 |
| Integration: an `InstructionsLoaded` hook logs which guide loaded for which file; a headless session reads one file per directory and the log is asserted | REQ-HRN-002, 003 |
| Unit: generator golden files and `--check` drift detection, a hand-added file with no source in `.claude/agents/` included; both reviewers' subagents included; a rule whose path pattern holds a brace expansion fails and is named | REQ-HRN-005, 006, 015, 027, 041, 043 |
| Integration: the code reviewer, run headless over a throwaway repository and a commit range with one passing and one missing requirement test, and a third requirement whose test workspace is absent, leaves the working tree, index and refs unchanged and ends with a `fail` verdict block naming the missing test and reporting the third requirement `followed` | REQ-HRN-045 |
| Unit: each hook fed recorded input from Claude Code, Cursor and the agent CLI 2.x (emails and paths replaced), asserted on exit code and output; a write to `docs/decisions.md` and one to `docs/design-principles.md` each get the reminder | REQ-HRN-007 to 010, 012, 025, 026, 028 |
| Property-based: the corpus guard never allows a generated transcript outside `fixtures/synthetic/`; no hook's log holds a sentinel email or home-directory path planted in generated input | REQ-HRN-007, 032, 044 |
| CI matrix (macOS, Windows, Linux): all of the above | REQ-HRN-011 |
| CI: markdownlint, `lint:dupes`, PR-body review check; a generated release-tool pull request whose only unlisted Markdown file is `CHANGELOG.md` passes, and the same file in a person's pull request fails; a generated subagent that repeats its saved prompt passes `lint:dupes`; a pull request whose only unlisted Markdown files are generated `.claude/agents/*.md` and `docs/traceability.md` passes | REQ-HRN-013, 014, 016 |
| Unit and CI: a staged synthetic transcript outside `fixtures/synthetic/` fails the pre-commit hook and the CI job | REQ-HRN-017 |
| Unit: each corpus guard rule over in-memory files, failing and passing cases; `.guard-allow` entries; findings and hook messages hold no matched text | REQ-HRN-029 to 039 |
| Integration: `--staged`, `--range`, `--pre-push` and `--tree` over throwaway repositories in the OS temp directory, and their exit codes | REQ-HRN-017, 040 |

## Unresolved questions

- Should the Cursor code-reviewer subagent set `readonly: true`? Suggested
  answer: yes, if a read-only Cursor subagent can still run tests in a
  temporary checkout; a probe in a Cursor session settles whether it can,
  the generator's golden file follows the result, and REQ-HRN-045 holds
  either way.
- Does Claude Code resolve `@AGENTS.md` imports in nested `CLAUDE.md`
  files? Answered yes, on first access to the directory:
  [mission 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
  probe A. The fallback (generated nested `CLAUDE.md` content) is not needed.
- Cursor hook events, input and subagent format: answered by
  [mission 7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md) and
  its verifier (54 of 58 rows confirmed, 2 refuted, 2 unverifiable); see
  the Hooks and Doc reviewer sections.
- Should the generator also write agent CLI 2.x files (`.grok/rules`,
  `.grok/agents`, `.grok/hooks`)? Suggested answer: not until a maintainer
  uses that surface.
  [Mission 7141-20](../docs/research/7141-20-agentcli2-format.md),
  sections 6.5 and 8, found:
  - 2.x already reads `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/*.mdc` (by
    frontmatter since 2.0.13, documented) and the `.claude/` and `.cursor/`
    hook files.
  - Its hook input carries Claude's keys plus `hookEventName` in snake_case
    (`pre_tool_use`), which marks a 2.x run.
  - It runs no user hooks under `--sandbox workspace`, so the git hooks and
    CI stay the guarantee (REQ-HRN-017).

  Before 2.x is supported: extend REQ-HRN-025 to that marker so each hook
  runs once, and wire the corpus guard with `failClosed` and an explicit
  `timeout`. In 2.x, `failClosed` covers only `PreToolUse` and
  `UserPromptSubmit`, and `PreToolUse` hooks time out after 5 s by default
  (documented;
  [mission 7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md),
  section 2).
