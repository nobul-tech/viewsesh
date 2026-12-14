# Tool evaluation: the `claude-api` agent skill

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Anthropic's
`claude-api` agent skill, decide how viewsesh adopts it (D65ce-024, recorded
by mission 65ce-11), and give every supported harness a documented way to
load it. **Scope**: the skill as Claude Code bundles it and as Anthropic
publishes it in `anthropics/skills`; its licence, maintenance and fit with
this repository's gates. NOT the Anthropic SDK or the API review job that
uses the API (RFC-0016, mission 65ce-12-4). NOT other skills of
`anthropics/skills`. **Audience**: The commander, and every agent that
writes code calling the Anthropic API in this repository.

v1.1 (2026-12-13), independent doc review 65ce-12-4-4-doc-review-record:
the commit history starts 2026-03-04, not 2026-05-17; the review job's
model is the one pinned in its workflow; the instruction-lint counts,
exemptions and import triggers match their sources; D7141-083 cited. v1.0
(2026-12-13), mission 65ce-12-4-1-tool-eval (delegate of
65ce-12-4-api-pr-review).

Status: adopted by reference under D65ce-024: no file of the skill enters
the repository; this record is the adoption, and section "Recommended
method" is how each harness loads it. Phase 2: the skill loaded in Claude
Code 2.1.345 on macOS arm64 on 2026-12-13; not run in Cursor or
Antigravity, or on Windows or Linux. The choice of reference over a
vendored copy waits on the commander (RFI 65ce-12-4-1-1 in the mission's
report).

## Summary

| Field | Value |
| --- | --- |
| Artifact | Agent Skill `claude-api`: a `SKILL.md` (641 lines, 114,951 characters in the public copy) and, in the bundled copy, 124 supporting files for Python, TypeScript, Go, Java, Ruby, C#, PHP and cURL, 3.1 MB on disk |
| Role in viewsesh | Reference for agents that write Anthropic API code, first the API review job of D65ce-024 (RFC-0016 REQ-DLV-070 to 075); the job itself never loads it |
| Sources | Bundled in Claude Code (this session: 2.1.345); published at `github.com/anthropics/skills`, path `skills/claude-api` |
| Licence | Public copy: Apache-2.0 (`skills/claude-api/LICENSE.txt`, copyright 2026 Anthropic, PBC; the `SKILL.md` frontmatter `license` field points to that file). Bundled copy: no licence file; Claude Code's own terms govern it (section "Licence") |
| Publisher | `anthropics`, a GitHub organization with the Verified badge, linked to `anthropic.com` |
| Adoption | `anthropics/skills`: 208k stars, 24.3k forks (2026-12-13) |
| Activity | 33 commits to `skills/claude-api` from 2026-03-04 to 2026-12-04, each GitHub-verified; latest `c82f95bc9d46711013adb11f692bcd915f559ce0` (2026-12-04) |
| Advisories | none: the skill is text and seven helper scripts the agent runs on request; no package, no install step |
| Hard blocks | none |
| Yellow flags | none under the criteria; four disclosures (section "Hard blocks and yellow flags") |
| Repository gates for a vendored copy | fail: `lint:instructions` 248 findings in 60 of 117 checked files (`SKILL.md` not among them), markdownlint about 5,300 errors, seven `.py` and `.mjs` files outside the language rule; a project skill of the same name replaces Claude Code's bundled one (section "Fit with viewsesh") |
| Verdict | adopt by reference; vendor no copy |

## Use in viewsesh

- D65ce-024 (recorded by mission 65ce-11): "If an Anthropic API skill
  exists, it is evaluated, adopted, documented and added to the
  repository". This record is the evaluation and the documentation; the
  adoption is by reference (section "Verdict").
- The skill helps agents write `tools/ci/src/pr-api-review.ts` and later
  Anthropic API code: model IDs and prices, the TypeScript SDK, prompt
  caching, token counting, Workload Identity Federation and error
  handling.
- The review job never reads the skill. REQ-DLV-070 limits its input to
  the PR text, comments, changed-file paths, `pr-ship` and RFC-0016's pull
  request contract.
- Where the skill and this repository disagree, this repository's
  decisions and RFCs win (D65ce-025): the review job uses the one model ID
  pinned in its workflow, within RFC-0016's caps (Design, "Automated API
  review"; REQ-DLV-073 records each run's tokens and cost), not the skill's
  default model; agents read web pages through a real browser (user rule
  `web-sources.md`) where the skill names `WebFetch`.

## Facts

### Two copies

| | Bundled in Claude Code | `anthropics/skills`, `skills/claude-api` |
| --- | --- | --- |
| Where | extracted per session under the Claude Code temporary directory (this session: `<temporary directory>/bundled-skills/2.1.345/<hash>/claude-api/`); the `SKILL.md` text is served by the Skill tool, not written there | the public repository, branch `main` |
| Version | follows the Claude Code release (2.1.345 here) | commit history (latest `c82f95b`, 2026-12-04) |
| Files | 124 (117 Markdown, five Python, two `.mjs`) plus the served `SKILL.md` | the same folder layout plus `LICENSE.txt` and `SKILL.md` |
| Licence | no licence file; Claude Code's terms | Apache-2.0 |
| Model table | "cached: 2026-11-03" | "cached: 2026-11-03" |
| Description | differs in wording from the public copy | the 2026-12-04 text |

Both copies name `claude-opus-5-5` as the default model and carry the same
subcommands (`migrate`, `prompt-audit`, `harness-audit`, `cost-optimize`
and others).

### Maintenance

- `skills/claude-api` history (S3): 33 commits since 2026-03-04, at most
  eight weeks apart (2026-10-09 to 2026-12-01), the last three on
  2026-10-09, 2026-12-01 and 2026-12-04. Authors include Anthropic staff
  accounts and the `claude` co-author; each commit is marked Verified.
- Claude Code documents the bundled skill on its skills page (S5), with a
  table of subcommands and the Claude Code version that added each.

### Licence

- Public copy: Apache License 2.0, its appendix notice filled in with a
  2026 copyright line for Anthropic, PBC (S2). Section 4 allows
  reproduction and distribution, modified or not, provided the recipient
  gets a copy of the licence, modified files carry "prominent notices
  stating that You changed the files", and the source's copyright and
  attribution notices are kept. The repository has no `NOTICE` file at its
  root (S1). viewsesh is MIT (D7141-002); an Apache-2.0 folder inside it
  keeps its own licence file and notices.
- Bundled copy: Claude Code's repository licence reserves all rights and
  subjects use to Anthropic's Commercial Terms of Service (S4). A copy for
  redistribution comes from the public repository, never from the bundled
  extraction.

### Fit with viewsesh

A vendored copy would sit in `agents/skills/claude-api/` and be generated
into `.claude/skills/` and `.agents/skills/` by `npm run agents:sync`
(RFC-0005 REQ-HRN-058, 270). A probe ran this repository's own checks over
a scratch copy of the bundled files in that layout (S6):

- `lint:instructions` (REQ-HRN-067, P21): 248 findings in 60 of the 117
  checked files. The bundled extraction holds no `SKILL.md`; that file
  itself holds booster words such as ALWAYS and NOT and sentences that
  open with Never or Do not. The check covers every Markdown file under
  `agents/skills/`; beyond quoted text and code, its only exemption is a
  reasoned entry per literal in `agents/instructions-allow.json`, a file
  the repository does not have yet.
- markdownlint with the repository configuration (REQ-HRN-013): about
  5,300 error lines, mostly MD013 line length.
- The language rule (`AGENTS.md`, D7141-035, D7141-058, D7141-083): five
  Python scripts and two `.mjs` files, outside the allowed oracles and
  tool-required JavaScript.
- Apache-2.0 allows rewriting the text to pass these checks, with change
  notices, but the result is a fork of a folder that changed 33 times in
  nine months.
- Name collision: Claude Code runs a project skill in place of a bundled
  skill of the same name (S5, "Resolve skills that share a name"). A
  pinned `claude-api` copy in `.claude/skills/` would replace the bundled
  skill, which updates with each Claude Code release.

By reference, the repository gains no file under `agents/`, nothing in the
always-loaded context set (REQ-HRN-289) and no dependency, so
`.github/tool-pins.json` needs no entry and REQ-SEC-166's dependency gate
does not apply.

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`:
a verified organization, the canonical upstream, active this month, a clear
licence on the public copy, no advisory.

Yellow flags, in the criteria's disclosure format:

```text
I'd suggest the claude-api skill for this, but note:
- Two licences: the public copy is Apache-2.0; the copy Claude Code bundles
  falls under Claude Code's commercial terms, so any copy that ships comes
  from anthropics/skills.
- The repository README presents its skills as demonstrations whose
  behaviour may differ from what Claude itself does; test before relying
  on them.
- The skill sets defaults this repository does not follow (a fixed default
  model, WebFetch for live docs); RFC-0016 and the repository rules win.
- Size: SKILL.md is about 115,000 characters and loads whole when invoked.
Want to proceed, or should I look for alternatives?
```

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Code bundled skill `/claude-api` | yes (S5) | yes | yes (S5 names no OS limit; not run) | yes (same; not run) | n/a: CI runs no harness | On unless `disableBundledSkills` is set; activates when code imports `anthropic` or `@anthropic-ai/sdk` |
| Claude Code plugin `claude-api@anthropic-agent-skills` | yes (S1, marketplace `anthropic-agent-skills`) | yes | yes | yes | n/a | Adds the public copy; the bundled skill already covers Claude Code |
| User-level copy of `skills/claude-api` at a pinned commit | partly: the README offers the plugin and the Skills API; Cursor documents user skill folders (S1, S7) | yes | yes | yes | n/a | For Cursor (`~/.agents/skills/`, S7) and Antigravity (`read_file`, S8) |
| Vendored copy in `agents/skills/claude-api/` | licence allows | n/a | n/a | n/a | n/a | Rejected: gates and name collision (section "Fit with viewsesh") |

Health flags (`/tool-eval` criteria): Claude Code on macOS is green,
verified by this session's load. Windows and Linux, Cursor and Antigravity
stay yellow until the Phase 2 steps below run there.

## Recommended method

Adopt by reference. Each harness loads the skill from outside the
repository:

- **Claude Code**: the bundled skill. Type `/claude-api` (or
  `/claude-api <subcommand>`), or let Claude invoke it through the Skill
  tool; it also activates when code imports `anthropic` or
  `@anthropic-ai/sdk`. Keep
  `disableBundledSkills` off, and keep any skill named `claude-api` out of
  `agents/skills/`.
- **Cursor** (app and agent CLI 2.x): a user-level copy in
  `~/.agents/skills/claude-api/`, the one user directory both Cursor
  surfaces read (S7), taken from the public repository at a pinned commit
  with its `LICENSE.txt`. Invoke it as `/claude-api` or let the agent pick
  it.
- **Antigravity** (App and `agy`): `read_file` on the pinned copy's
  `skills/claude-api/SKILL.md`, continuing with `ByteOffset` past each
  46,080-byte read (S8), then the supporting file the task names.
  Automatic loading from `~/.gemini/config/skills/` is untested (S8).

Pin: `c82f95bc9d46711013adb11f692bcd915f559ce0` (2026-12-04). The copy is
outside the repository, so REQ-SEC-166's 30-day age does not bind it; the
newest commit 30 days old on 2026-12-13 is `dbd4588` (2026-10-09), which
lacks the 2026-12-01 model and API-version updates. Move the pin when a
newer commit changes a model, price or SDK fact the repository's code
relies on.

Against the ranked principles: (1) Anthropic's own skill for its own API;
(2) verified organization and verified commits; (3) the latest commit;
(4, 5) one folder on every platform; (6) no repository automation needed;
(7) weekly to monthly updates; (8) no build.

## Phase 2 test command

Claude Code (any OS): start a session at the repository root, type
`/claude-api`, and check that the skill loads and names `claude-opus-5-5`
in its model table.

Cursor and Antigravity copy, macOS and Linux (bash or zsh):

```bash
git clone --filter=blob:none --no-checkout https://github.com/anthropics/skills.git ~/repos/anthropic-skills
git -C ~/repos/anthropic-skills sparse-checkout set skills/claude-api
git -C ~/repos/anthropic-skills checkout c82f95bc9d46711013adb11f692bcd915f559ce0
mkdir -p ~/.agents/skills
cp -R ~/repos/anthropic-skills/skills/claude-api ~/.agents/skills/claude-api
head -n 12 ~/.agents/skills/claude-api/SKILL.md
```

Windows (PowerShell 7):

```powershell
git clone --filter=blob:none --no-checkout https://github.com/anthropics/skills.git $HOME/repos/anthropic-skills
git -C $HOME/repos/anthropic-skills sparse-checkout set skills/claude-api
git -C $HOME/repos/anthropic-skills checkout c82f95bc9d46711013adb11f692bcd915f559ce0
New-Item -ItemType Directory -Force -Path $HOME/.agents/skills
Copy-Item -Recurse $HOME/repos/anthropic-skills/skills/claude-api $HOME/.agents/skills/claude-api
Get-Content -TotalCount 12 $HOME/.agents/skills/claude-api/SKILL.md
```

Then, in Cursor, type `/claude-api` in Agent chat and in `agent`; in
Antigravity, ask the agent to `read_file` the clone's `SKILL.md` in full.
Expected: the frontmatter shows `name: claude-api`; each harness answers
"which model ID is the default?" with `claude-opus-5-5` from the skill.

Removal: delete `~/.agents/skills/claude-api` and `~/repos/anthropic-skills`.

Result on 2026-12-13: Claude Code 2.1.345 on macOS arm64 (Darwin 27.0.0)
loaded the skill through the Skill tool, with its model table and the
TypeScript reference for the detected language (S6). The copy steps,
Cursor and Antigravity: not run. Windows and Linux: not run.

## Platforms

| OS (D7141-085) | Claude Code | Cursor | Antigravity |
| --- | --- | --- | --- |
| macOS 27, arm64 | bundled; loaded 2026-12-13 (2.1.345) | not run | not run |
| Windows 11, x64 and arm64 | bundled in the same release (S5); not run | not run | not run |
| Linux (Ubuntu 26.04, 24.04) | bundled in the same release (S5); not run | not run | not run |

The skill is text plus optional Python and Node helper scripts, so it has
no native parts; the helpers need Python 3 or Node only when a subcommand
runs them.

## Alternatives

- Vendor the public copy into `agents/skills/claude-api/`: rejected
  (section "Fit with viewsesh").
- Vendor it under another name, or outside `agents/`, with an exemption
  from `lint:instructions`, markdownlint and the language rule: possible
  only through a new decision, since P21 and P17 cover agent-facing
  Markdown; left to the commander (RFI 65ce-12-4-1-1).
- A short repository skill written in this repository's style that points
  to the upstream skill: adds a second, competing trigger for the same
  requests and would need its own pressure tests (`writing-skills`); not
  chosen.
- No skill: agents would work from memory of the API, which the skill
  warns drifts; not chosen.

## Sources

Read 2026-12-13 (UTC) with the chrome-devtools MCP unless noted.

- S1: <https://github.com/anthropics/skills> (README, root listing) and
  <https://raw.githubusercontent.com/anthropics/skills/main/.claude-plugin/marketplace.json>
  (plugin `claude-api`, skills `./skills/claude-api`)
- S2: <https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/LICENSE.txt>
  (Apache-2.0, section 4, the appendix notice) and
  <https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/SKILL.md>
  (frontmatter, 641 lines, 114,951 characters)
- S3: <https://github.com/anthropics/skills/commits/main/skills/claude-api>
  and <https://github.com/anthropics> (Verified badge, star counts)
- S4: <https://raw.githubusercontent.com/anthropics/claude-code/main/LICENSE.md>
- S5: <https://code.claude.com/docs/en/skills> ("Bundled skills", "Work on
  Claude API projects", "Resolve skills that share a name")
- S6: the bundled skill of Claude Code 2.1.345, loaded with the Skill tool
  in this mission's session; `probe-vendor-gates.sh` and its outputs in the
  mission's scratch folder
  `.scratch/worktrees/65ce-12-4-api-pr-review/.scratch/session-65ce-12-4-1-tool-eval/`,
  not committed: the repository's `tools/md-lint/src/instructions.ts` with
  `--root` and its `markdownlint-cli2` over a scratch copy of the bundled
  files at `agents/skills/claude-api/`
- S7: Cursor's skills page, <https://cursor.com/docs/context/skills>, which
  redirected to <https://docs.grok.com/build/agents-window/skills> ("Skill
  directories")
- S8: aitools `reference/tool-ops-antigravity.md` (`read_file` limits; no
  Skill tool for skills outside Antigravity's own directories; user
  `skills/` auto-load untested), read from `~/.aitools/reference/`
