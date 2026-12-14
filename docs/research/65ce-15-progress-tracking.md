# Progress and to-do tracking: options, state of the art and a recommendation

**Intent**: **Purpose**: Weigh how viewsesh could track progress and to-dos
across agents, harnesses and machines, against the state of the art, and
recommend one model with target versions, its place in maintenance and the
`maintainer` agent type, and RFIs. **Scope**: Where viewsesh keeps done work,
next work, blockers, plans, dated triggers and open questions at `8a736cd`;
Linear and Plane; GitHub Issues, milestones, issue types, fields, statuses,
sub-issues, dependencies and Projects; repository-native trackers (Beads,
Backlog.md, git-bug); the task tools of Claude Code, Cursor and Antigravity;
and tools-free practice (progress files, execution plans, decision records,
changelogs, generated status pages). The maintenance design itself belongs to
[research 65ce-9](65ce-9-maintenance.md) and the change-delivery RFC
(RFC-0016, mission 65ce-12); this note extends them and repeats neither.
Writing requirements, checks or issues belongs to the missions that follow
the commander's choice. **Audience**: The commander, who decides, and the
missions that build what he picks.

v1.0 (2026-12-13), mission 65ce-15-progress-tracking-research, delegated by
Session Commander 65ce (D65ce-026), from the findings of its delegates
c678-1-linear-eval (Linear and Plane), c678-2-github-native (GitHub) and
c678-3-agent-native-sota (agent harness practice, repository-native trackers
and tools-free practice). Every web page was read on 2026-12-13 in a real
browser; `gh` reads are marked as such. No independent verifier: the author
re-checked five delegate claims (section 10). RFC-0016's maintenance section
did not exist yet when this note was written; section 8 is written so mission
65ce-12 can take it over as requirements.

v1.1 (2026-12-13), doc review c678-4-docrev-note: the work plan's queued
count (28 at `8e6f07a`), where the 65ce decisions, plan and contract were
read, the Wave 5F-6 drift as it stood at `8a736cd`, dated references in
place of "this turn", the questions row of section 3.1, Beads' release age,
Claude Code's second task-tool switch, and RFI 65ce-15-2's wording on
D7141-073.

## 1. Summary

The commander's questions (session 65ce, 2026-12-13, RFI 65ce-8-1), answered
in order:

- **A better way to track progress and to-dos?** Yes. Keep the repository as
  the record of what happened and why, and give open to-dos one queue with
  IDs: GitHub issues, with a milestone per target version (`v0.0`, `v0.1`,
  `v0.2`). The progress log keeps its Done lines (D65ce-016) and points at
  issue numbers for Next and Blocked instead of copying prose forward; plans
  under `docs/plans/` take their issue's number, as REQ-PRC-022 already says.
  Section 7 lists nine proposals, T1 to T9.
- **Part of maintenance and the `maintainer`?** In part. Recording a to-do
  stays the duty of whoever finds it, at the moment they find it, as
  progress is today (REQ-PRC-021). Keeping the queue healthy (overdue,
  unplanned, stale, blocked by closed work, plans not archived, the log
  rolled) is regular maintenance: four new items for note 65ce-9's list,
  checked by its weekly job (M4) and handled by the `maintainer` skill (M6)
  (section 8).
- **Linear?** Not now. It is strong for agents (one hosted MCP server all
  three harnesses reach, agents as free delegate seats), but its costs fall
  on viewsesh's constraints: state outside git and outside PR review and
  attestation, no anonymous public view for a public project, linkbacks
  that copy issue text into public PRs anyway, a 250-issue cap on the free
  plan, no Linux desktop, and nothing readable offline. Revisit only on the
  triggers in section 6.2.
- **Pros and cons:** section 6 weighs eight options for multi-agent,
  multi-harness and multi-machine work, cost, enforcement and maintenance
  load.
- **State of the art?** Vendors and agent-built trackers agree: the
  repository is the system of record, state is split by lifetime (a short
  map, a machine-readable status list, living plans, an append-only
  history), machine-edited status goes in structured files, and staleness is
  the main cost, met by mechanical checks rather than prose. viewsesh
  already follows most of this; what it lacks is a single ID-bearing queue of
  open work and a staleness check (section 5).

## 2. Method and sources

- Delegates read vendor documentation, engineering posts, READMEs and two
  2026 preprints in the chrome-devtools browser on 2026-12-13, with `gh api`
  for repository metadata, and wrote working notes now in the session
  archive (`.scratch/session-00401494-29b9-4f51-a7ad-c2526cd165ce/`
  `worktree-scratch-archive/65ce-15-progress-tracking-research/` in the main
  checkout, not tracked). Each claim there is marked verified or
  unverified; only verified claims are stated as fact here.
- Live reads of `nobul-tech/viewsesh` with `gh` on 2026-12-13: issues,
  labels, milestones, organisation issue types and fields, issue statuses.
  `gh project list` failed: the commander's token lacks `read:project`.
- Repository reads at `8a736cd`: `docs/progress.md`, `docs/features.json`,
  `docs/plans/`, `docs/decisions.md`, RFC-0015, `session-context`; note
  65ce-9; mission 65ce-17's progress-format requirements on its branch
  (REQ-PRC-080 to 083).
- Not yet on `main`: decisions D65ce-018 to 035 and the 65ce work plan
  (`docs/plans/65ce-work-plan.md`) on mission 65ce-11's branch at `8e6f07a`,
  and the 65ce coordination contract in the session archive.
- Web sources are listed at the end with the date read. Quotes from web
  sources are kept to one; the rest is paraphrase.

## 3. How viewsesh tracks work today

### 3.1 Where each kind of information lives

| Kind | Where | Written by | Reaches other machines and harnesses |
| --- | --- | --- | --- |
| Done work | `docs/progress.md` Done lists (D7141-073, D65ce-016), git history, PR bodies | session commander, every prompt turn | Yes, through git |
| Next and blocked | `docs/progress.md` Next and Blocked lists (16 lists in 8 entries); session work plans (the 65ce plan's Queued list has 28 items); handoffs; open issues (6) | session commander | The log and plan yes; handoffs no (below) |
| Feature status | `docs/features.json` (116 features), checked by `npm run features:check` | the author of the change | Yes |
| Multi-session plans | `docs/plans/` (one plan; REQ-PRC-022) | the responsible agent | Yes |
| Decisions | `docs/decisions.md` (`D<sid4>-<nnn>`) | the session commander's record of the commander's words | Yes |
| Questions for the commander | RFI sections of research notes and session messages; "Unresolved questions" in 15 RFCs | missions | Notes yes; messages only in transcripts |
| Dated triggers | prose in decisions, RFCs and the log (for example `lefthook` 2.2.4 from 2026-12-26) | anyone | Yes, but nothing reads the date |
| Session handoffs | `.scratch/handoff-2026-12-10_7141-to-cursor.md` and `.scratch/session-27fe3bd6-.../handoff-717a-to-claude-code.md` in the main checkout | departing session commander | No: `.scratch/` is ignored and never leaves the Mac |

### 3.2 What goes wrong

- **One to-do in several places, drifting apart.** Wave 5F-6 (Electron
  Forge) appears in the 717a entry and as item 3 of the 65ce entry's Next
  list, both gated on `2027-01-07`. D65ce-018 removed that gate on
  2026-12-13, but at `8a736cd` both entries still carry it. Nothing ties the
  copies together, so the newest entry went stale the day it was written.
- **Next lists are carried forward by copying.** The 65ce entry's Next list
  opens by citing handoff 717a section 3 "whose items 8 and 9 are done
  above": a to-do is done when a reader notices it is. With no ID, no check
  can tell an open item from a finished one.
- **One hot file.** Every prompt turn edits the top of
  `docs/progress.md` (D7141-073). With ten missions in parallel, the 65ce
  coordination contract of 2026-12-13 lets only mission 65ce-11 edit it
  (its section 4); every other mission reports through its AAR. The log has
  become a serialisation point.
- **Carry-forward state on one machine.** Both handoffs that held open work
  live in untracked `.scratch/`, against the commander's rule that working
  state carries forward across machines in git (user `CLAUDE.md`,
  "Cross-Platform Awareness").
- **The plan rule is barely used.** REQ-PRC-022 names plans
  `docs/plans/<issue>-<slug>.md` and archives them to
  `docs/plans/completed/`. The one plan has no issue number, waits on an
  issue "once the repository is pushed" (note 65ce-9 section 6.3), and
  `completed/` does not exist.
- **Target versions are prose.** P12 asks every planned item to carry a
  target version (D717a-005); entries write `` `v0.1` `` in text, which no
  query can collect. The repository has no milestones.
- **Issues serve mostly automations.** Of 14 issues ever, eight were
  opened by GitHub Actions (`platforms.yml`, `harness-eval.yml`), four by
  harness evaluation runs under the commander's `gh` identity (#147, #148,
  #150, #151) and two by agents (#135, #137) (`gh issue list`, 2026-12-13).
  The organisation already has issue types (Task, Bug, Feature) and four
  issue fields (Priority, Effort, Start date, Target date) switched on; no
  viewsesh issue uses them.
- **The log grows without bound.** `docs/progress.md` is 76,574 bytes and
  1,198 lines after six days; `session-context` prints only the newest
  entry, inside its 15,000-character budget (REQ-HRN-290), so older entries
  are read by search only.

## 4. What a tracker must do here

Drawn from the decisions and principles, these are the criteria section 6
scores against:

1. **Every harness, every machine.** Claude Code, Cursor agent CLI 2.x and
   Antigravity are equal (P16, D65ce-035); the commander works on macOS,
   Windows and Linux. A to-do written in one must be readable and closable in
   the others, with no per-machine state.
2. **Parallel writers.** Ten missions at once must add and close to-dos
   without merge conflicts or a single editor.
3. **Stable IDs and target versions.** An item is cited by ID from PRs,
   plans and the log, and carries a target version (P12, D717a-005).
4. **Public-safe** (P11) and **hostile-text aware** (P10): anything stored
   may be public, and outside text is data, not an order.
5. **Checked, not trusted.** Staleness and missing fields fail a check with
   an action (D40ff-008), not a reminder.
6. **Low ceremony.** Recording a to-do must cost less than the PR, doc
   review and attestation cycle a tracked Markdown change needs (P17,
   REQ-HRN-016), or agents will skip it.
7. **Cost and dependencies.** Free and open tools first (P13); the product
   stays offline (D7141-024), development tools may use the network.

## 5. State of the art

What the sources read on 2026-12-13 agree on:

1. **The repository is the system of record.** Anthropic's harness for
   long-running agents keeps a progress file, a JSON feature list and git
   history, which a fresh session reads first; OpenAI's harness-engineering
   post keeps active and completed execution plans and a technical-debt
   tracker in `docs/`, reasoning that knowledge an agent cannot reach in
   context does not exist for it. Harness task stores are per machine or per
   vendor cloud: Claude Code's task lists and auto memory under `~/.claude/`
   (auto memory is documented as machine-local), Cursor's plans in the home
   directory by default and its Projects board in Cursor's cloud,
   Antigravity's artifacts under `~/.gemini/antigravity/brain/`. Only
   repository files, and the repository host, reach all three harnesses on
   every machine.
2. **State is split by lifetime.** A short entry map (`AGENTS.md`), a
   machine-readable status list (Anthropic's feature list with a pass flag;
   spec-kit's and Kiro's `tasks.md`), one living plan per piece of work
   (OpenAI's ExecPlans, with mandatory Progress, Decision Log and Outcomes
   sections) and an append-only history (git, a progress log, a changelog).
3. **Machine-edited status belongs in structured files.** Anthropic chose
   JSON because the model is "less likely to inappropriately change or
   overwrite JSON files compared to Markdown files". Backlog.md uses front
   matter, Beads a database.
4. **One task per session, with start and end rituals.** Read the progress
   file, git log and status list at start; commit and record progress at the
   end (Anthropic); Backlog.md's rule is one task, one context window, one
   PR.
5. **Mechanical enforcement beats prose.** OpenAI runs linters and CI jobs
   over its knowledge base and a recurring "doc-gardening" agent; Claude
   Code's agent teams expose task-created and task-completed hooks.
   Anthropic's and the ExecPlan guidance rely on prompt wording alone.
6. **Staleness is the main cost.** A 2026 study of 732 agent runs on stale
   instruction files found that no agent repaired the file
   (arXiv:2611.09802); committed agent plans are rare in open source (85
   plan files in 10 of 36,710 repositories screened, arXiv:2608.04661).
7. **Parallel writers need IDs that cannot collide.** Beads uses hash IDs and
   an atomic claim, git-bug merges concurrent edits as CRDTs, Backlog.md uses
   one file per task; viewsesh's `D<sid4>-<nnn>` decision IDs follow the
   same idea.
8. **Product-management tools are optional.** No vendor source requires an
   external tracker. The trackers built for agents keep their data in git,
   and two of them (Beads, git-bug) bridge to GitHub Issues.

Against this, viewsesh already has items 1, 2 and 3 (`AGENTS.md`,
`features.json` with `features:check`, `docs/plans/`, the log, git) and part
of 5 (REQ-PRC-080 to 083 will check the newest entry's format). It lacks an
ID-bearing queue of open work (7), a staleness check (5, 6) and a bounded
log.

## 6. Options weighed

### 6.1 Comparison

| Option | Keeps | Loses | Cost | Enforcement | Maintenance load |
| --- | --- | --- | --- | --- | --- |
| A. Today: log, plans, handoffs, RFIs in notes | Everything in git, offline, reviewed | IDs, parallel writers (one editor per turn), handoffs per machine, no query by version or date | none | format check on the newest entry (REQ-PRC-080 to 083) | high: hand copying between entries |
| B. A plus tracked open-item files (one file per item, front matter, generated index) | Offline, reviewed, attested, travels with branches | Every to-do change needs a PR, doc review and attestation (criterion 6); sequential IDs collide across branches unless prefixed; no close-on-merge | none; a small check and generator | schema check and generated index | medium: PR per change |
| C. GitHub issues with milestones per target version, types, sub-issues and blocked-by links; log and plans point to them | Server-assigned IDs, any number of writers, every harness through `gh`, close on merge (`Fixes #n`), free, public, already used by automations and by accepted M4 and M11 | Nothing readable offline; text outside git review; outside text is hostile; statuses and forms are preview | none | weekly job and `session-context` line (section 7) | low: mostly automated |
| D. C plus GitHub Projects | Boards, roadmap, iterations, burn-up charts | Needs `read:project`/`project` scope; Actions automation needs a GitHub App, not `GITHUB_TOKEN` | none | Project workflows | medium: views to keep |
| E. Linear with GitHub sync | Agent delegation, one MCP server for all harnesses, agents free | State outside git; no anonymous public view; 250-issue Free cap; linkbacks copy text into public PRs; GitHub App writes code and workflows; no Linux desktop; offline only as a failsafe | Free capped; $10 to $16 per seat per month | Linear automations | medium |
| F. Plane, self-hosted | Open source (AGPL-3.0), data ownership, official MCP server | A service to run, back up and patch (about 100 advisories in eight months); GitHub sync and public views paid on Cloud | free self-hosted up to 12 seats | its own | high |
| G. Repository-native tracker (Beads, Backlog.md, git-bug) | Offline, in git, agent CLIs, collision-free IDs | A new binary on every machine; `bd init` and `backlog init` edit `AGENTS.md` and harness files, against `npm run agents:sync`; Beads data in Dolt, git-bug in refs: invisible on GitHub | none | tool hooks | medium |
| H. Harness task tools (Claude Code tasks, Cursor plans and Projects, Antigravity artifacts) | Native to one harness | Per machine or per vendor cloud; no cross-harness view | free to paid | per harness | none, and no shared state |

### 6.2 Linear

From c678-1's evaluation (all verified on Linear's pages, 2026-12-13):

- **For agents:** a hosted MCP server (`https://mcp.linear.app/mcp`,
  Streamable HTTP, OAuth or API key, a read-only endpoint and team scoping)
  that Claude Code, the Cursor agent CLI and Antigravity (through Linear's
  own plugin) each connect to; assigning an issue to an agent makes it the
  delegate while a person stays owner; agents are not billable seats; PR
  linking by branch name or magic words; SOC 2 Type II and ISO 27001; no
  training on customer data.
- **Against, for viewsesh:** the Free plan stops new issues at 250; the
  workspace is never public to anonymous readers, so outside contributors
  see only issues synced to one GitHub repository; linkbacks post the issue
  title and description into public PRs; the GitHub App asks write access to
  code, workflows and actions; offline use is documented as a failsafe only,
  and there is no Linux desktop app; the CSV export leaves out comments and
  attachments; every agent shares the commander's OAuth identity and its
  2,500 requests per hour unless an app identity is built.
- **Tool-evaluation quick check:** no hard block (verified publisher, active,
  no known unpatched advisory). Yellow flags: proprietary service, the
  issue cap, broad GitHub App permissions, two plugins with no licence file,
  lock-in through partial export.
- **Verdict:** not adopted in v0.0 or v0.1. Revisit in v0.2 if people other
  than the commander plan work here and need private triage, or if open
  issues outgrow milestones (for example several hundred open at once).

### 6.3 GitHub

From c678-2's reads (docs and live `gh` calls, 2026-12-13):

- On this free organisation and public repository, at no cost: sub-issues
  (up to 100 per parent, eight levels), issue types, dependencies (blocked
  by, blocking), milestones with due date and completion percentage, issue
  fields (a `Target date` field already exists, at Restricted visibility, so
  the public cannot see its values) and issue statuses (public preview; every
  viewsesh issue already has one).
- `gh` 2.107.0 sets parents, sub-issues, types, blocked-by links and
  milestones on `issue create` and `issue edit`; milestones are created with
  `gh api`; fields and statuses are set only through `gh api` or the GitHub
  MCP server. Search supports `status:` and `field."target date":` filters.
- The GitHub MCP server has issue, sub-issue, field and status tools in its
  default `issues` toolset; Projects need the `projects` toolset and a
  `project` scope. No harness here configures it today; agents in all three
  use `gh`.
- Projects add boards, roadmaps, iterations and insights, but GitHub's
  Actions token cannot reach them (a GitHub App or token with project scope
  is needed), and the commander's token lacks the scope.
- Copilot cloud agent assignment needs a paid Copilot plan; it is not
  needed for this design.

### 6.4 Repository-native trackers

From c678-3's reads and `gh api` checks: Beads (now `gastownhall/beads`,
MIT, Dolt-backed, atomic claims, GitHub sync), Backlog.md (MIT, one Markdown
file per task, MCP server, effectively one maintainer) and git-bug
(GPL-3.0, CRDT data in git refs, GitHub bridge) have no hard block. Each
adds a binary to every machine and harness, and the first two write their
own blocks into `AGENTS.md` and harness files at `init`, which conflicts with
generating `.claude/`, `.cursor/` and `.agents/` from `agents/`. Beads'
current release (v1.4.0, 2026-12-10) is younger than P13's 30 days. If the
commander wants to-dos in git rather than on GitHub, Backlog.md is the
closest fit (plain Markdown, no server, no account), after a full tool
evaluation and with `init` kept away from `AGENTS.md`.

### 6.5 Harness task tools

Claude Code's task tools are off by default on the current model (Opus 5.5)
and need `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` or `--allowedTools TaskCreate`;
its shared task lists live in `~/.claude/tasks/`, and its agent teams share
a task list only inside one lead session. Cursor's plans and Antigravity's
artifacts stay on one machine unless copied into the repository. They are
good scratch space inside a session and the wrong place for anything another
session needs.

### 6.6 Tools-free practices

- **Decision records:** `docs/decisions.md` is already a decision log with
  collision-free IDs, supersession and sources; MADR's one file per decision
  adds nothing here.
- **Changelogs:** Keep a Changelog, or one generated from the squash
  commits' Conventional Commit subjects (release-please, changesets), records
  shipped changes per release, not to-dos; release notes belong to the
  release work of mission 65ce-14 (RFC-0021).
- **Issue templates:** the repository has three issue forms; their required
  fields are checked only in the web form, so they do not constrain agents
  using `gh`. A check (section 7) does.
- **Generated status pages:** Python's PEP 0 index is generated from each
  PEP's headers; OpenAI generates graded quality pages. The same pattern
  here is a status report built from `features.json`, the open issues and
  `docs/plans/` (T8).

### 6.7 Why C over B, the strongest alternative

B fits the commander's lean best: everything stays in git, offline,
reviewed and attested. It loses on criteria 2 and 6. A to-do opened or
closed as a tracked file is a pull request with doc review (REQ-HRN-016),
attestation and CI; at this session's rate (ten missions, each with
follow-ups and RFIs) that would be several extra PRs per turn by estimate,
or a single editor again. C's to-dos are not evidence and need no
attestation; the evidence (PRs, commits, plans, decisions) stays in git and
cites the issue number.

C is also already the accepted design: note 65ce-9's M4 and M11 (D65ce-030)
open issues for maintenance and dated triggers, and `platforms.yml` and
`harness-eval.yml` file theirs. GitHub is the repository host the project
already depends on, not a new product-management tool, so C keeps to the
commander's lean as well as B does.

## 7. Recommendation

### 7.1 The model

| Layer | Holds | Where | Lifetime |
| --- | --- | --- | --- |
| History | What was done, by PR and squash SHA | `docs/progress.md` Done lines (D65ce-016), git | append-only, rolled monthly (T6) |
| Status | Where each feature stands | `docs/features.json`, `features:check` | until the feature passes |
| Queue | Every open to-do, blocker, dated trigger and unanswered RFI | GitHub issues, one per item, milestone = target version | open until closed by a PR or a decision |
| Plans | Multi-session work: steps, progress, decisions, outcomes | `docs/plans/<issue>-<slug>.md`, then `completed/` | the life of the work |
| Decisions | Settled words | `docs/decisions.md` | permanent |

A to-do that is finished within the prompt turn never becomes an issue; one
that outlives the turn does, and the log cites it.

### 7.2 Proposals

Each names its target version (D717a-005), artifacts, governing RFC, how it
reaches each harness and its failure action (D40ff-008).

| # | Item | Target | Artifacts | Governing RFC | Harness reach | Failure action |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Open to-dos live in GitHub issues: every Next or Blocked item that outlives a prompt turn, every dated trigger (as M11 already says) and every RFI still open at session end is an issue with a type, a milestone `v0.0`, `v0.1` or `v0.2` (the target version, P12), `Due: YYYY-MM-DD` in the body when dated, and `--blocked-by` links for blockers; a PR that finishes one says `Fixes #<n>` | v0.0 | RFC-0015 requirement after REQ-PRC-027 (or RFC-0016, mission 65ce-12); `AGENTS.md` step 1 names issues; the three milestones | RFC-0015 or RFC-0016 | `gh` in all three harnesses | The weekly job (T4) lists open issues with no milestone or type and issues past `Due:`, with action, owner and due date |
| T2 | Progress entries cite, not copy: Next and Blocked bullets of the newest entry each name an issue (`#<n>`) or a plan path, one line each; Done keeps D65ce-016's PR lines | v0.0 | `docs/AGENTS.md` `progress.md` row; RFC-0015 REQ-PRC-021 superseded by a new ID; an extension of the REQ-PRC-080 check | RFC-0015 | All, through `docs/AGENTS.md` and `session-context` | The progress check fails a Next or Blocked bullet with no issue or plan reference, naming the line |
| T3 | Plans follow REQ-PRC-022 as written: named after their issue, with ExecPlan-style Progress, Decision log and Outcomes sections, moved to `docs/plans/completed/` when the issue closes; the existing plan and the 65ce work plan get issues | v0.0 | `docs/plans/`; RFC-0015 Design note | RFC-0015 | All | The weekly job lists a plan whose issue is closed or that has no issue |
| T4 | The weekly maintenance job (M4) adds the queue checks: open issues with no milestone or type, issues past `Due:`, milestones past their due date, issues blocked by a closed issue, plans as in T3, RFI issues unanswered for 7 days | v0.0, with M4 | `.github/workflows/gates.yml` maintenance job, `tools/maint/` | RFC-0008, RFC-0016 | GitHub; every harness reads the issue | Opens or updates the `Repository maintenance due` issue with action, owner and due date, as M4 does |
| T5 | `session-context` adds the queue to M3's fact line, read offline from M5's cached result: open issues per milestone and the overdue count | v0.0, with M3 and M5 | `tools/agent-hooks/src/session-context.ts`; the M5 local run caches `gh issue list --json` in the common git directory | RFC-0005 | Claude Code `SessionStart`; Cursor and Antigravity session-start hooks as RFC-0005 maps them | A missing or stale cache prints one line with its age and fails open (REQ-HRN-012) |
| T6 | Bound the log: at the start of each month the maintainer moves entries older than the previous month to `docs/progress/<yyyy-mm>.md`, linked from the top of `docs/progress.md` | v0.1 | `docs/progress.md`, `docs/progress/`, `docs/AGENTS.md` row | RFC-0015 | All | The monthly maintainer pass (M6) lists a log over its size target |
| T7 | Handoffs hold no carry-forward state: open items are issues and the log entry, so a handoff printed in the terminal (the `/handoff` default) loses nothing; REQ-PRC-027's handoff names issue numbers and the milestone view | v0.0 | RFC-0015 REQ-PRC-027 superseded by a new ID | RFC-0015 | All | A resuming session reconstructs from `gh issue list`, the log and git, as REQ-PRC-027 already says |
| T8 | `npm run status`: features by status, open issues per milestone with overdue items, active plans; `--offline` reads M5's cache | v0.1 | `tools/maint/` or a new workspace, tested test-first on every OS | RFC-0008 script contract | Any harness; Node and `gh` | Exits non-zero naming what it could not read |
| T9 | Not adopted, with triggers to revisit: Linear and Plane (v0.2 at the earliest, section 6.2), GitHub Projects (v0.2, when a board or roadmap is wanted; needs the `project` scope and an App permission), repository-native trackers (only on the commander's order, after a full tool evaluation) | v0.2 review | this note | none | none | none |

Barrier replay against section 3.2: the Wave 5F-6 drift cannot recur once
the gate lives on one issue that D65ce-018's PR edits or closes; a copied
Next list becomes a list of issue numbers the weekly job can test; parallel
missions open and close issues without touching the log; handoffs carry
nothing only one machine holds; plans get issue numbers; target versions
become milestones a query can count. What the design does not prevent: an
agent that finishes a turn without opening an issue for a to-do it found. T2
catches it only when the to-do reached the log; the rest depends on the
`maintainer` pass and review.

### 7.3 Risks and their answers

- **No network, no queue.** Development already needs the network for `gh`,
  CI and PRs; T5 and T8 read a cached copy offline, and the log and plans
  stay in git.
- **Public, hostile text** (P10, P11). Issues hold only what may be public,
  as every tracked file already does. Agents take an issue as work only when
  it was opened by the commander, a workflow or a session agent under his
  identity; text from other authors is data until the commander or session
  commander labels it.
- **Preview features.** T1 uses only generally available features
  (milestones, types, sub-issues, dependencies). Issue statuses and the
  `Target date` field wait for RFI 65ce-15-4.
- **Two sources of truth.** The rule is one queue: the log, plans and
  handoffs cite issues and never carry an open item of their own.

## 8. Maintenance and the `maintainer` agent type

Should tracking be part of maintenance and the `maintainer`? Split by kind,
as note 65ce-9 section 7 splits worktree work:

- **At the moment of discovery (every agent):** open the issue, link the
  blocker, cite it in the log or plan. This is authoring, like
  REQ-PRC-021's progress update, and stays with whoever finds the to-do.
- **Every time, mechanical (tools and schedule):** the queue checks of T4 in
  the weekly job, the cached count of T5, the progress-format check of
  REQ-PRC-080 to 083 and its T2 extension.
- **Judgment (the `maintainer`):** whether an overdue item is still wanted,
  which milestone a stray issue belongs to, whether a closed blocker frees
  its dependants, rolling the log (T6), archiving plans, and turning a stale
  RFI into a question for the commander.

So the `maintainer` skill (M6, v0.0) gains a queue-hygiene pass, and its
profile and subagent (M7, v0.1) need no new reading beyond `gh issue list`
and `docs/plans/`. Four regular items extend note 65ce-9 section 8.2:

| # | Maintenance | Cadence | Owner | Trigger and mechanism | Failure action | Target |
| --- | --- | --- | --- | --- | --- | --- |
| 16 | To-do queue: issues with no milestone or type, past `Due:`, or blocked by a closed issue; milestones past their date | weekly | session commander, 7 days | M4 with T4 | Item in the maintenance issue | v0.0 |
| 17 | Progress log: newest entry's Next and Blocked cite issues (T2); monthly roll (T6) | every change; monthly | the entry's author; `maintainer` (M6) | REQ-PRC-080 check and its T2 extension; M6 pass | Check fails naming the line; M6 lists the oversize log | v0.0 check; v0.1 roll |
| 18 | Plans: one per multi-session issue, archived when it closes | weekly | session commander | M4 with T3 | Item in the maintenance issue | v0.0 |
| 19 | Open RFIs: an RFI open at session end becomes an `rfi`-labelled issue; one unanswered for 7 days is listed | weekly | session commander; the commander answers | M4 with T4 | Item in the maintenance issue | v0.0 |

For mission 65ce-12: T1, T2, T3 and T7 are process requirements (RFC-0015 or
RFC-0016), T4 and T5 extend M4 and M3, and items 16 to 19 join the
regular-maintenance schedule RFC-0016 defines. None needs an ID outside the
ranges already reserved for those missions.

## 9. RFIs

- **RFI 65ce-15-1: Adopt the tracking model of section 7 (one queue of
  GitHub issues with a milestone per target version; the log, plans and
  handoffs cite issues; no Linear, Plane, Projects or repository-native
  tracker before v0.2)?** It answers RFI 65ce-8-1 and D65ce-026. Suggest:
  yes, T1 to T5 and T7 in v0.0, T6 and T8 in v0.1, T9's review in v0.2,
  written by mission 65ce-12 into RFC-0016 or RFC-0015 and built test-first.
- **RFI 65ce-15-2: May progress entries list Next and Blocked as issue
  references instead of prose (T2)?** D7141-073 records your order that
  each entry says what is next and what is blocked; T2 keeps both lists
  and changes only what a bullet holds, but it changes `docs/AGENTS.md`'s
  row and REQ-PRC-021. Suggest: yes, recorded as a decision amending
  D7141-073's content, not its timing.
- **RFI 65ce-15-3: Create the milestones `v0.0`, `v0.1` and `v0.2` and
  backfill the queue now?** That means public issues for the 65ce entry's
  sixteen Next items, the work plan's 28 queued items (merged where they
  repeat), any RFI still open after this turn's answers, and an issue for
  each of the two plans. Outward-facing, so it waits for your
  order. Suggest: yes, one small mission after T1 is written, closing each
  copy's prose with the issue number.
- **RFI 65ce-15-4: Dates as a `Due:` body line or the organisation's
  `Target date` field?** The line works for every author and tool today and
  is what M11 specifies; the field is typed and searchable but needs `gh api`
  to set and is Restricted (hidden from the public) unless an organisation
  owner makes it Public. Suggest: the `Due:` line in v0.0; revisit the field,
  and issue statuses once they leave preview, in v0.1.
- **RFI 65ce-15-5: Add maintenance items 16 to 19 to note 65ce-9's schedule
  and the queue-hygiene pass to the `maintainer` skill (M6)?** Suggest: yes,
  in RFC-0016's maintenance section with M4 and M6 (mission 65ce-12).
- **RFI 65ce-15-6: Grant `gh` the `read:project` scope?** Only GitHub
  Projects needs it. Suggest: no until Projects is adopted (T9).

## 10. Verification

- Spot checks of delegate claims, 2026-12-13: Linear's pricing page lists
  "250 issues" on Free (browser); the organisation's four issue fields are
  `organization_members_only` (`gh api orgs/nobul-tech/issue-fields`);
  `steveyegge/beads` resolves to `gastownhall/beads`, MIT (`gh api`);
  `gh issue list --search "status:Backlog"` returns the six open issues; the
  Anthropic harness post's JSON quote and its progress-file description
  (browser).
- Repository facts re-read at `8a736cd`: sizes of `docs/progress.md`,
  `docs/features.json` and `docs/plans/`; the Wave 5F-6 dates (progress
  lines 92 and 317); issue authors (`gh issue list --json author`); the two
  handoff files under `.scratch/`; the 15 RFCs with an open-questions
  section.
- Not verified here: whether archived Linear issues count toward the
  250-issue cap; Linear's exact MCP tool names (both need an account);
  whether `viewsesh-bot` could hold a Projects permission; how Kiro writes
  task status; the two preprints beyond their abstracts.

## Sources

All read 2026-12-13 in the chrome-devtools browser unless marked.

- Anthropic, "Effective harnesses for long-running agents":
  <https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents>
- Anthropic, "Effective context engineering for AI agents":
  <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- Anthropic, "How we built our multi-agent research system":
  <https://www.anthropic.com/engineering/multi-agent-research-system>
- Claude Code docs: <https://code.claude.com/docs/en/tools-reference.md>,
  <https://code.claude.com/docs/en/agent-teams.md>,
  <https://code.claude.com/docs/en/memory.md>
- OpenAI, ExecPlans cookbook (archived):
  <https://developers.openai.com/cookbook/articles/codex_exec_plans>
- OpenAI, "Harness engineering": <https://openai.com/index/harness-engineering/>
- Cursor plan mode and Projects (served by the vendor at `docs.grok.com`):
  <https://docs.grok.com/build/features/plan-mode.md>,
  <https://docs.grok.com/build/agents-window/agent/projects.md>
- Antigravity artifacts: <https://antigravity.google/docs/artifacts.md>
- GitHub spec-kit: <https://github.com/github/spec-kit>; Kiro specs:
  <https://kiro.dev/docs/specs/>
- Beads: <https://github.com/gastownhall/beads>; Backlog.md:
  <https://github.com/MrLesk/Backlog.md>; git-bug:
  <https://github.com/git-bug/git-bug> (`gh api` for metadata)
- MADR: <https://adr.github.io/madr/>; Keep a Changelog 1.1.0:
  <https://keepachangelog.com/en/1.1.0/>; release-please:
  <https://github.com/googleapis/release-please>; PEP 0:
  <https://peps.python.org/pep-0000/>
- arXiv:2608.04661 and arXiv:2611.09802 (abstracts):
  <https://arxiv.org/abs/2608.04661>, <https://arxiv.org/abs/2611.09802>
- Linear: <https://linear.app/pricing.md>,
  <https://linear.app/docs/get-the-app.md>,
  <https://linear.app/docs/mcp.md>, <https://linear.app/docs/github.md>,
  <https://linear.app/docs/exporting-data.md>,
  <https://linear.app/docs/agents-in-linear.md>,
  <https://linear.app/docs/security.md>,
  <https://linear.app/developers/rate-limiting.md>
- Plane: <https://plane.so/pricing>,
  <https://developers.plane.so/self-hosting/methods/docker-compose>
  (`gh api` for advisories and releases)
- GitHub docs: sub-issues
  <https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues>,
  dependencies
  <https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies>,
  issue fields
  <https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields>,
  issue statuses
  <https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses>,
  milestones
  <https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/about-milestones>,
  Projects
  <https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects>,
  Projects from Actions
  <https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions>,
  issue forms
  <https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema>
- GitHub MCP server README:
  <https://raw.githubusercontent.com/github/github-mcp-server/main/README.md>
- `gh` 2.107.0 reads of `nobul-tech/viewsesh` and the `nobul-tech`
  organisation (issues, labels, milestones, issue types, issue fields).
