# Agent generation by agents:sync plan (#475)

This plan guides the work tracked in [#475][475]: make `npm run agents:sync`
the single source of every agent definition each harness needs, with full
tool access, no self-prompt re-reads and per-harness models, specified in a
master agent RFC and one RFC per new agent type. It builds on the
write-permission and review-record work of [#426][426], now merged.
Move this file to `docs/plans/completed/` once [#475][475] closes
(`REQ-PRC-100`, `D65ce-045`).

v1.14 (2027-01-01): independent doc review: "RFC structure", "The
generator change" and "Progress" follow the branch: the generator change
and the citation moves are committed, RFC-0044 v1.4 is Accepted under
`D2f16-049`, and [#528][528] merged on `main` (`f26c18f4`).
v1.13 (2027-01-01): after the replay onto `main`, names this branch's
entries by their renumbered versions: RFC-0005 v1.38, RFC-0041 v1.11 and
decisions v1.95.
v1.12 (2027-01-01): independent doc review: "RFC structure", the task
table and the [#354][354] line name RFC-0044 and follow `D2f16-047`
(agent RFCs for `researcher` and `code-agent` only); cosmetic fixes.
v1.11 (2027-01-01): adds "The generator change" below: the amendment of
RFC-0005 and RFC-0041 and its review closed by ruling, the committed
failing tests and their review, what the generator change implements by
file, the consumers of the superseded rows it moves, the acceptance of
RFC-0044, the first Antigravity launch and the order against
[#528][528]. Where it differs from "Next steps after the RFC-0044
review", it governs.
v1.10 (2027-01-01): records the closed review of RFC-0044 (v1.3, Round 4
`VERDICT: pass`), the queue issue [#546][546], the Antigravity base tool
list (`D2f16-046`), the seven types that need no agent RFC (`D2f16-047`),
the rule that a failed first Antigravity launch holds the first pull
request, and the fixture changes the failing tests bring.
v1.9 (2027-01-01): records the third review round of RFC-0044 v1.2 (no
blocking finding left, 22 non-blocking ones open), the tracking issues
[#544][544] and [#545][545], what the next session starts from and the
`## Test changes` line the first pull request owes.
v1.8 (2026-12-31): adds "Next steps after the RFC-0044 review" (open
review findings, failing tests by requirement, generator changes by file,
the first pull request under either answer on existing agent types) and
the Antigravity tool rule of that date (`D2f16-045`, superseded by
`D2f16-046`). Where "RFC structure" and "Design choices to settle in the
RFCs" below differ from RFC-0044, the RFC governs.
v1.7 (2026-12-31): replays the work onto `main` after [#426][426] merged,
gives the master agent RFC the requirement area `REQ-AGT`, records what changed
on `main` since the audit and narrows the RFC-0005 changes.
v1.6 (2026-12-31): restructures the work around the master agent RFC
and per-agent RFCs (`D2f16-021`), adds the harness-parity
remediation items, OpenCode generation, the Antigravity launch rule and the
gated live requalification.
v1.5 (2026-12-31): records the Antigravity model-field probe result.
v1.4 (2026-12-31): cites `D2f16-001` to `D2f16-004` in place of quoted
rulings, applies the per-harness model decision, drops the Cursor agent CLI
alias probe and records the Antigravity model-field question.
v1.3 (2026-12-31): independent doc review: OpenCode scope, model lines and
the RFC-structure choice aligned across sections.
v1.2 (2026-12-31): records the commander's rulings, the Antigravity and
Cursor agent CLI probe results, all five harnesses in scope, the open
RFC-structure choice and follow-ups #479 to #481.
v1.1 (2026-12-31): independent doc review: issue summaries condensed from
each issue body, a progress section (`REQ-PRC-100`), canonical harness names.
v1.0 (2026-12-31): initial plan from the read-only audit of
`tools/agent-sync/` and `agents/` at `c5e9107`.

## Open issues in sequence

- [#426][426] (closed; merged on 2026-12-31): persisted review records under
  `docs/engineering/reviews/` and granted write permission to every
  generated agent type (now-superseded `REQ-HRN-183`). This work builds on
  `main` and leaves those rows unchanged.
- [#475][475] (this plan; v0.0): the master agent RFC, the new agent RFCs and
  the generator, checks and fixes below.
- [#354][354] (v0.0): migrates the repository hooks to one responsibility
  per command across all harnesses; its build step adds the named
  `hook-writer` agent, which the first pull request of this work generates
  (`D2f16-047`).
- [#431][431] (v0.0): adds OpenCode under RFC-0039 and keeps its plugin and
  permission keys; this work generates the OpenCode agent definitions.
- [#479][479] (v0.0, blocked by #475): leave prompt version history out of
  generated agent definitions.
- [#480][480] (v0.0, blocked by #475): have CI remediation messages name the
  generated agent types.
- [#481][481] (v0.0): skip the base-commit prompt reads when the loaded
  definition already matches the base.
- [#491][491]: require launch evidence on each surface for new agent types
  and dispatches in CI. The agent RFCs name that evidence; the CI check
  stays with #491.
- [#495][495]: generate `.grok/` targets for Cursor agent CLI 2.x. This
  work generates the `.grok/agents/` copies; the other `.grok/` targets
  stay with #495.
- [#497][497]: specify and generate doc-review batch workflow parity; it
  owns the `.claude/workflows/doc-review.js` fix this plan listed before.
- [#498][498]: require an open Task issue for every failing feature and
  audit it (`D2f16-022`); the check stays with #498.
- [#522][522] (open) and [#528][528] (closed, merged as `f26c18f4`): move
  non-normative RFC-0005 text into supplements and make profile budget
  overflows tracked and non-blocking; both bear on the `harness` area room
  this work measures.
- [#525][525], [#530][530] and [#531][531]: held review findings per RFC,
  earlier reports for later review rounds, and review round caps in the RFC
  process; the RFC reviews of this work follow the decisions behind them.
- [#546][546] (v0.0): queues fifteen non-blocking findings from the Round
  3 review of RFC-0044 for its next amendment, which applies each one
  under `rfc-reviewer` review.

## Audit summary

At `c5e9107`, `npm run agents:sync -- --check` exits 0, yet:

- The generator emits five agent types per harness (`SUBAGENTS` in
  `tools/agent-sync/src/sync.ts`). The `rfc-reviewer` prompt and skill
  dispatch `research` pass workers and hand edits to `rfc-writer`; Claude
  Code, Cursor, Codex and OpenCode offer neither type, and only Antigravity
  has a built-in `research`.
- `REQ-HRN-174` requires generated `hook-writer` definitions on four
  harnesses; none exists, and the check does not notice.
- The `tdd` skill launches a test author and an implementer with no agent
  type; the `researcher` and `code-agent` profiles have no prompt and no
  agent.
- Tool restrictions: Claude Code `disallowedTools` and Cursor
  `readonly: true` on three reviewers, and Antigravity `tools` allowlists on
  all five types. Codex roles already inherit the parent's tools.
- Every Claude Code, Cursor and Antigravity definition sets
  `model: inherit`, so each role runs on its caller's model, and a Fable
  `rfc-reviewer` would run its pass workers on Fable too.
- `agents/prompts/issue-writer.md` and `agents/prompts/rfc-reviewer.md` send
  the agent to read the profile its definition inlines; the `hook-writer`
  and `rfc-writer` sources and `agents/rules/rfcs.md` would do the same once
  those types are generated, and `subagent-context` names the inlined
  profile path (`REQ-HRN-255`).
- Related drift: the `rfc-reviewer` skill still loads the design principles
  from disk (`D1062-007`); the RFC-0005 "Antigravity subagents" table says
  `compliance-verifier` appends no profile, which the generator does, and
  names `issue-writer` only by a pointer to RFC-0041;
  `.claude/workflows/doc-review.js` launches a generic agent instead of
  `doc-reviewer`, and its help text says `maxRounds` 2 while the code
  defaults to 3.

Live probes on the maintainer's Mac (2026-12-31):

- Antigravity (`agy` 1.6.6): a custom subagent with no `tools` field got no
  `write_file`, `edit_file`, `run_command` or delegation tool, so "all
  tools" needs an explicit, proven tool list. Its `model` field rejects full
  model IDs (a definition naming `gemini-4-carbon-high` is not loaded) and
  maps `pro` to a Helium model.
- Cursor agent CLI (`grok 2.0.31`, `grok inspect --json`, no model call): the
  CLI reads `.grok/agents/` before `.claude/agents/` and ignores
  `.cursor/agents/`, which serves only the Cursor editor and its Agents
  Window.

## Changes on main since the audit

- [#426][426] merged: every generated definition already has file-write
  permission (`REQ-HRN-187`: no `disallowedTools`, `readonly: false`,
  `write_file` and `edit_file` in each Antigravity list), so the tool work
  left is the full Antigravity list and the check for any restricting
  field. Review reports persist under `docs/engineering/reviews/rfcs/`, and
  `check:review` gates them.
- Decisions now on `main` that shape the RFC reviews: `D2f16-017` (rows
  added on an unmerged branch stay editable), `D2f16-026`, `D2f16-036`,
  `D2f16-037` and `D2f16-041` (round caps, pinned briefs, closure by
  ruling), `D2f16-034` (profile budgets are soft limits) and `D2f16-035`
  (held review findings, a duty the `rfc-writer` prompt carries).
- Research note `docs/research/2f16-23-rfc-writer-experiment/` holds the
  refined `rfc-writer` instructions the commander decided to ship with this
  work.
- The RFC-0005 requirement numbers that earlier drafts of this work
  proposed are released unused; the new rows take the `REQ-AGT` area.

## Decisions governing the work

- `D2f16-001`: generate every dispatched agent type that is ready, for all
  harnesses.
- `D2f16-002`: every generated agent gets its harness's full tool set.
- `D2f16-003`: no agent is told to re-read its own prompt or profile.
- `D2f16-004`: models per harness. Claude Code names Fable for `rfc-writer`
  and `rfc-reviewer` and Opus for the rest; Antigravity agents carry
  `model: inherit` and are launched from a session on Carbon (high) or Neon
  (high); Cursor, OpenCode and Codex name none.
- `D2f16-021`: one master agent RFC holding the harness mechanics and the
  per-agent RFC template, and one RFC per new agent type; existing types
  need no RFC of their own.
- `D2f16-022`: every failing feature maps to an open Task issue; the
  automated check for it is tracked in its own issue, outside this work.
- `D2f16-046`: every generated Antigravity definition carries a `tools`
  list with a base set of eight tools, and a type that needs more lists
  its extra tools.
- `D2f16-047`: `rfc-writer` and `hook-writer` count as existing types and
  need no agent RFC; `researcher` and `code-agent` each get one.

## RFC structure

- **Master agent RFC** ([RFC-0044](../../rfcs/0044-agent-types.md),
  Accepted under `D2f16-049`, requirement area `REQ-AGT`): the roster
  rules (one roster file under `agents/` as the source of generated
  types), the per-harness mechanics (directory, frontmatter, tool grant
  form, model field and value form for Claude Code, Cursor editor and agent
  CLI, Antigravity, Codex and OpenCode), dispatch coverage, the self-read
  rule, the `subagent-context` pointer and the generator's checks. Its
  `reference` supplement holds the per-agent RFC template, which the RFC
  checks and the `rfc-writer` source the way the issue checks source the
  RFC-0041 reference.
- **New agent RFCs**, one each from the template, numbered after RFC-0044
  as the session commander assigns them: `researcher` (the `rfc-reviewer`
  pass worker) and `code-agent` (test author and implementer). Each holds
  its role, dispatchers, inputs and outputs, per-harness table and its own
  test and evaluation plan. `rfc-writer` and `hook-writer` need none
  (`D2f16-047`).
- **RFC-0005 stays as it is wherever it can** (v1.7): superseded
  `REQ-HRN-183` already narrowed the read-only clauses of superseded
  `REQ-HRN-179`, superseded `REQ-HRN-271` and superseded `REQ-HRN-281`, so
  the master agent RFC supersedes an RFC-0005 row only where its own rows
  contradict one, and names each such row. `REQ-HRN-174` stays in RFC-0005,
  and the first pull request meets it (`D2f16-047`). The five existing
  types keep their role requirements in RFC-0005 (for example
  `REQ-HRN-041`, `REQ-HRN-045`, `REQ-HRN-068`, `REQ-HRN-181`), and its
  "Antigravity subagents" table and agent rows of "What reaches each agent"
  become pointers to the master agent RFC.

## Tasks and definitions of done

Each task is done only when its line below holds, with the evidence named,
and its owner's report has been checked against git.

| Task | Owner | Done when |
| --- | --- | --- |
| Decisions | mission commander | `D2f16-001` to `D2f16-004`, `D2f16-021` and `D2f16-022` committed before any review (done on this branch) |
| Rebase | mission commander | Done in v1.7: the work is replayed onto `main` after #426 merged, with the six decision rows under one version entry and the derived indexes regenerated |
| Master agent RFC | `rfc-writer` author (Fable), then `rfc-reviewer` (Fable) | The master agent RFC with its template supplement and the superseding rows; RFC-0005 rows prefixed `Superseded by` (`REQ-GOV-026`); test plan rows with negative controls (`REQ-GOV-029`); `VERDICT: pass` (verdict block); accepted with the first pull request (`D2f16-049`) |
| New agent RFCs | `rfc-writer` author (Fable), then `rfc-reviewer` (Fable), one pair per RFC | Two RFCs from the template (`researcher`, `code-agent`; `D2f16-047`), each `VERDICT: pass` (verdict blocks) |
| Failing tests | test author (Opus) | Requirement-named tests fail by assertion, including the requirement-scanning roster test, the dispatch-target scan, the `REQ-HRN-174` failure clause on a fixture without `hook-writer`, the self-read scan over prompts, skills and profiles, and the OpenCode outputs; changed assertions of superseded rows listed for `## Test changes`; no implementation file changed (command, exit status, commit SHA) |
| Pre-implementation review | independent `code-reviewer` (Opus) | `PRE-IMPL-VERDICT: pass` covering the eight defect checks (`REQ-PRC-134`) |
| Implementation | implementer (Opus, `code-agent` profile) | The committed tests pass unmodified; roster file, generator, prompts, profiles, skills, rules, hook, `REVIEW.md` rules, `.claude/workflows/doc-review.js` and the drift fixes change; generated outputs for all five harnesses committed (commit SHA) |
| Reviews | `compliance-verifier` and `code-reviewer` (Opus), `doc-reviewer` per changed Markdown file | Each returns a passing verdict; fixes loop until every verdict passes (verdict blocks) |
| Verify and ship | mission commander | `npm run check` (now including `audit:refs`), `npm test`, `npm run governance:sync -- --check`, `npm run trace -- --check`, `npm run lint:instructions`, `npm run lint:md` and `npm run guard -- --range origin/main..HEAD` exit 0; PR open with `Closes #475`, `Depends on:` the #426 PR and `## Environment evidence`; checks green; held before merge for the commander (PR URL, head SHA) |
| Live requalification (gated: after merge) | mission commander with an evaluation child | One token-spending run per installed harness (Claude Code, Cursor agent CLI, Antigravity on a Carbon or Neon session) launching a generated agent of each kind; command, model, exit status and cost recorded on #475 or its follow-up |

## Design choices to settle in the RFCs

- **Roster source.** `agents/agent-types.json` replaces the `SUBAGENTS`
  constant, with per-harness tool and model fields as data (`P17`).
- **Types.** `rfc-writer`, `hook-writer`, `researcher` and `code-agent` join
  the five existing types on every harness. `mission-commander` and
  `session-commander` stay profiles; built-in harness types stay as they
  are.
- **All tools.** Claude Code omits `tools` and `disallowedTools`; Cursor sets
  `readonly: false`; Codex stays as it is; OpenCode omits `permissions`.
  Antigravity lists the eight base tools of `D2f16-046`, then the roster
  entry's extra tools, and one recorded launch shows that the installed
  build accepts the list.
- **Models (`D2f16-004`).** Claude Code names `fable` or `opus`; Antigravity
  carries `model: inherit`; Cursor, OpenCode and Codex carry no model field.
  The Cursor agent CLI reads `.claude/agents/`, so generated
  `.grok/agents/` copies without a model field take precedence there.
- **Skills.** Claude Code definitions preload their own skill through the
  `skills` frontmatter field, and the "read SKILL.md" lines go.
- **Self-reads.** Sources name the inlined sections instead of their paths;
  base-commit review reads stay (`REQ-HRN-068`, `REQ-HRN-181`,
  `REQ-PRC-009`). The check scans generated bodies, prompts, skills and
  profiles.
- **Review rules.** `REVIEW.md`'s harness area gains two rules: a change
  naming an agent type cites its roster entry, and a finding inside a
  decision's own failure clause blocks even when outside the diff.

## Next steps after the RFC-0044 review

Status on 2027-01-01: the review of Proposed
[RFC-0044](../../rfcs/0044-agent-types.md) (v1.3, `REQ-AGT-001` to `010`)
is closed. Four reports are committed under
`docs/engineering/reviews/rfcs/`; the Round 4 report
(`0044-agent-types-review-v1.3-2027-01-01-03-40.md`) reads `VERDICT: pass`
with no objection, no correction, no unresolved feedback and a complete
72-row disposition ledger.

### How the review closed

- Round 3 raised 22 non-blocking findings and was the last round for such
  findings (`D2f16-036`). v1.3 applies six (`R3-RISK-01`, `02`, `06`, `07`,
  `R3-REC-04`, `13`); one was settled on [#544][544], which no longer shows
  a "blocked by" edge to [#475][475] (`R3-REC-09`).
- [#546][546] queues the other fifteen for the next amendment of RFC-0044:
  eleven recommendations deferred there and four risks (`R3-RISK-03`,
  `04`, `05`, `08`) that the RFC's reference supplement records as
  residual with that issue as owner.
- v1.3 also folds in two commander rulings. `D2f16-046` replaces the
  omitted Antigravity `tools` key with a list: eight base tools, then the
  roster entry's `antigravityTools`. `D2f16-047` adds `rfc-writer` and
  `hook-writer` to the types that need no agent RFC.
- Round 4 was a verification round that raised blocking findings only. It
  audited the ledger, the six applied edits and, in full, the requirement
  change the two rulings made.
- The base list writes `read_file` where the decision says `view_file`,
  and keeps `grep_search` as the decision names it although no repository
  record shows that tool on the installed build. The commander has been
  asked about both spellings; an answer that changes a name edits
  `REF-0044-02` and case 03 of the test plan.

### What the next session starts from

- Branch `feature/M2f16-040-agent-sync`, local only, with RFC-0044 v1.3,
  its three supplements, the four review reports and the decision rows
  `D2f16-001` to `D2f16-004`, `D2f16-021`, `D2f16-022`, `D2f16-046`
  (with the row it supersedes) and `D2f16-047`.
  It is replayed onto `main` before anything else (`main` has moved).
- A failed first Antigravity launch (case 04 of `TC-0044-01`) holds the
  first pull request from merging until the commander rules (RFC-0044,
  "Tools"); the session commander reports the definition, what is missing
  and the `agy` version.
- [#544][544] is the open Task issue for the `REQ-AGT-004` feature: a
  generated Antigravity definition is qualified by a live launch, the
  result and the `agy` version are recorded there, and the launch is
  repeated on each `agy` release. It stays open after [#475][475] closes.
- [#545][545] owns the `credential-guard` matcher gap: four of the eight
  base tools, and any extra tool a type lists, sit outside the matcher,
  so a listed tool that reads files passes unguarded. The issue lists a
  launched agent's tools against the matcher and widens it.
- [#495][495] now holds the settings-load question for a project `.grok/`
  directory, to be answered by that issue's discovery check before the
  first `.grok/` file is generated.
- `REQ-AGT-010` also bars a plain `rfc-writer` type name in the
  `rfc-reviewer` prompt and skill, so that test passes only once the
  pass-worker type has its roster entry and the listed instructions are
  rewritten; [#475][475] stays open until then.
- `## Test changes` owed by the first pull request:
  `tools/governance/test/frontmatter-codemod.test.ts` raises its expected
  RFC count from 43 to 44 because RFC-0044 is new; the entry names the
  requirement that test carries. The count rises again with each agent
  RFC.

### Failing tests, by requirement

One test author writes these in `tools/agent-sync/test/` (a new file, so
the existing `sync.test.ts` assertions stay as they are), each named with
its requirement ID and failing by assertion before any generator change:

| Requirement | Test (from `TC-0044-01`) |
| --- | --- |
| `REQ-AGT-001` | Roster drives six definition paths; missing or malformed roster, missing source, differing or leftover definition each fail |
| `REQ-AGT-002` | A dispatch reference naming a type outside the roster fails, naming file, line and type |
| `REQ-AGT-003` | A restricting tool key on five paths fails in generated text and on disk; on Antigravity the `tools` line equals the eight base tools plus the entry's `antigravityTools`, and a missing line, a missing base name or an unlisted name fails |
| `REQ-AGT-005` | Claude Code model by type name; `inherit` on Antigravity; a model key elsewhere fails |
| `REQ-AGT-006` | The Antigravity description ends with the launch sentence |
| `REQ-AGT-007` | A generated body linking to its own prompt or profile fails |
| `REQ-AGT-008`, `REQ-AGT-009` | A new roster type without its agent RFC, or an agent RFC missing a template heading, fails |
| `REQ-AGT-010` | The `rfc-reviewer` prompt and skill hold a dispatch reference |

`REQ-AGT-004` is proved by one recorded Antigravity launch, not by a unit
test; its feature stays `failing`, mapped to [#544][544], until that
launch passes. The first launch runs on the generator pull request's
branch before it merges. The change claims more than one requirement, so
an independent reviewer audits the committed tests before implementation
(`REQ-PRC-134`).

Fixture impact (`REF-0044-03`, "Tests"): once the generator meets
`REQ-AGT-001`, every existing test that runs sync over a fixture tree and
expects success fails, because the tree holds no
`agents/agent-types.json`, and a fixture `.gitattributes` that marks only
the four trees generated today fails `REQ-HRN-066` once `.grok/agents/`
and `.opencode/agents/` are outputs. The test author lists those tests
first (Round 3 named fixture trees in `tools/agent-sync/test/` and
`tools/harness-eval/test/`, a list nobody has rerun), gives each fixture a
roster and the two patterns, and names every changed test for
`## Test changes`.

### Generator changes, by file

- `agents/agent-types.json` (new): the roster, with the five types
  generated today plus `rfc-writer` and `hook-writer`.
- `tools/agent-sync/src/sync.ts`: read the roster in place of `SUBAGENTS`;
  emit `.grok/agents/` and `.opencode/agents/`; write the Antigravity
  `tools` line as the eight base tools plus the entry's
  `antigravityTools`; write the Claude Code model by type name and no model
  key for Cursor; add the dispatch, link, restricting-key and agent RFC
  checks.
- `tools/agent-sync/src/codex.ts`: no model or feature key (as today).
- `tools/governance/`: the template-heading check of `REQ-AGT-009`.
- `agents/prompts/rfc-reviewer.md`, `agents/skills/rfc-reviewer/SKILL.md`,
  `agents/prompts/issue-writer.md`: dispatch references and no links to
  inlined sources.
- Path lists that name generated trees (`REF-0044-04` lists them) gain
  `.grok/` and `.opencode/`.
- RFC-0005: the amendment that `REF-0044-03` describes, in the same pull
  request, with its changed tests listed under `## Test changes`.

### First pull request and the ones after it

The first pull request carries RFC-0044 with its supplements and review
reports, the decision rows, the failing tests, the generator changes above
applied to seven types, and two `failing` features (`D2f16-022`): one for
`REQ-AGT-001` to `003` and `005` to `010` mapped to [#475][475], and one
for `REQ-AGT-004` mapped to [#544][544]. The seven are the five types
generated today plus `rfc-writer` and `hook-writer`, which have saved
prompts and join the roster with no agent RFC (`D2f16-047`). The refined
writer instructions and the held-findings duty (`D2f16-035`) change
`agents/prompts/rfc-writer.md` in this pull request, and it carries the
`REQ-HRN-174` failure-clause test.

`researcher` (the `rfc-reviewer` pass worker) and `code-agent` have a
profile only. Each arrives in its own pull request with its agent RFC from
`REF-0044-01` and a saved prompt, as a sub-issue of [#475][475],
`researcher` first: its pull request rewrites the `rfc-reviewer` dispatch
instructions and carries the `REQ-AGT-010` test, after which [#475][475]
can close. Each sub-issue is a Task issue, and each failing feature names
the issue that tracks it. The branch is replayed onto `main` before the
first pull request opens.

## The generator change

Status on 2027-01-01 (v1.14): the generator change, the move of every
citation to its successor and the acceptance commit of RFC-0044 are on the
branch, which is local, replayed onto `main` and not pushed. What is left
is the first Antigravity launch, the remaining reviews and the pull
request.

### What the branch holds

- **RFC-0044 v1.4** (Accepted under `D2f16-049`) with its supplements and
  review reports.
- **The amendment:** RFC-0005 v1.38 adds `REQ-HRN-186` to `189` and
  RFC-0041 v1.11 adds `REQ-ISS-018`. Each supersedes one Accepted row,
  which keeps its text, and takes the Antigravity tool list, the roster
  and the model values from rows of RFC-0044. RFC-0005 "Layout"
  names `.grok/agents/` and `.opencode/agents/`, "Antigravity subagents"
  points to `REF-0044-02`, and the rollback gap for the two new
  directories is a recorded residual risk.
- **The review:** the pull request's shared Round 5 covered the three
  RFCs with blocking findings only. RFC-0044 passed; RFC-0005 and RFC-0041
  ended with three corrections, which the session commander ruled
  (`D2f16-026`). The rulings are applied, a verification-only review found
  them on disk, and three closure records dated `2027-01-01-06-00` under
  `docs/engineering/reviews/rfcs/` close the round (`D2f16-041`). The
  `## RFC review` block of the pull request names those three records,
  `ROUND: 6`, all five passes; `npm run ci:doc-review -- --rfc-only`
  accepts that block and rejects a copy with a wrong tally. Rounds 6 and 7
  then verified the seven RFCs the branch changes (RFC-0000, RFC-0005,
  RFC-0018, RFC-0020, RFC-0040, RFC-0041 and RFC-0044); their reports sit
  in the same directory.
- **Failing tests:** 38 requirement-named tests in eight new files under
  `tools/agent-sync/test/` and `tools/governance/test/`, committed failing
  by assertion, with a passing pre-implementation review (`REQ-PRC-134`)
  after one rework round.
- **Features:** `F-AGT-001` (`REQ-AGT-001` to `003`, `005` to `010`,
  [#475][475]), `F-AGT-004` (`REQ-AGT-004`, [#544][544]), `F-HRN-188`
  (`REQ-HRN-188`, `189`), and the successors listed in `F-HRN-179` and
  `F-ISS-004`; all `failing`.
- **Budgets** after the replay: `code-agent` 3,513 characters of room
  (the `harness` area, which counts RFC-0005 whole), `rfc-reviewer` 1,211,
  `rfc-writer` 31,208, `session-commander` 53,126, `build` area 23,121.
  [#528][528] has since merged on `main` (`f26c18f4`), so an overflow is
  recorded and blocks nothing (`D2f16-048`), and the earlier rule pairing
  further RFC-0005 text with a word-for-word move to a supplement lapsed.

### What the generator change implements, by file

- `agents/agent-types.json` (new): seven types, the five generated today
  plus `rfc-writer` and `hook-writer`.
- `tools/agent-sync/src/sync.ts`: the roster in place of `SUBAGENTS`;
  `.grok/agents/` and `.opencode/agents/`; the Antigravity `tools` line
  (eight base tools, then the entry's `antigravityTools`); Claude Code
  models by type name, `model: inherit` on Antigravity, no model key
  elsewhere; the launch sentence; the dispatch, self-read link,
  restricting-key and agent RFC checks; the prompt statement citing
  `REQ-HRN-187`.
- `tools/governance/`: the skeleton-heading check of `REQ-AGT-009`.
- `agents/prompts/rfc-writer.md` and `agents/prompts/hook-writer.md`: the
  write-boundary statement citing `REQ-HRN-187` and the sentence that
  `git add`, `commit` and `push` stay with the calling session, worded so
  it does not contradict the lines that tell those roles to commit in
  their own worktree; the refined writer instructions of research note
  `2f16-23`; the held-findings duty of `D2f16-035`; the pointer to
  `REF-0044-01`.
- `agents/prompts/rfc-reviewer.md` and
  `agents/skills/rfc-reviewer/SKILL.md`: the `rfc-writer` hand-off as a
  dispatch reference (the first half of `REQ-AGT-010`).
- `agents/prompts/issue-writer.md`: no link to its own inlined profile.
- `agents/rules/rfcs.md`: the first-read line for `rfc-writer` reworded
  (self-read route 2).
- The path lists `REF-0044-04` names gain `.grok/` and `.opencode/`.
- Constraints the tests put on the generator: expected files are
  collected in a `Map` keyed by repository-relative path with `Buffer`
  values, written from those values, and the `REQ-AGT-003`, `005` and
  `006` checks read them; a failing check prints one line on standard
  error holding the path and the key, value, type or line, and exits with
  a status other than 3; the Codex model diagnostic names the key `model`
  and the value.

### Consumers of the five superseded rows

Before the generator change, `npm run audit:refs` failed on the branch
with 125 findings, all citations of the five rows that `REQ-HRN-186` to
`189` and `REQ-ISS-018` supersede, in 29 files. The branch has since moved
each to its successor, and the audit reports no blocking finding:

| Kind | Files (findings) | `## Test changes` line |
| --- | --- | --- |
| Role sources that `sync.ts` checks for the literal | `agents/prompts/` five files (12), `agents/profiles/` four files (5), `agents/skills/rfc-reviewer/SKILL.md` (5), `agents/skills/issue-writer/SKILL.md` (1), `tools/agent-sync/src/sync.ts` (6), `opencode.jsonc` comment | no |
| Test titles and assertions | `tools/agent-sync/test/agent-write-perms.test.ts` (13), `sync.test.ts` (12), `issue-writer-sync.test.ts` (6), `codex-native.test.ts` (1), `codex-policy.test.ts` (1) | yes: a renamed test is a removed test plus an added one, so each needs a bullet under the old title and one under the new |
| Features | `docs/features.json` (3): passing `F-HRN-013` still lists two superseded rows; its tests are renamed with the move | no |
| RFC-0044 and its reference supplement | 33 citations; the narrowing openings of `REQ-AGT-001`, `003` and `005` need lineage wording, not an ID swap; logged in `Versions:` as a citation-only cleanup (`D1062-001`) | no |
| Other RFCs, plans and progress | RFC-0000 (3), RFC-0018 (1), RFC-0020 (2), RFC-0040 and its test plan (5), RFC-0017 reference (1), `docs/plans/` two files (12), `docs/progress.md` (3) | no |

Existing tests that change for other reasons (`REF-0044-03`, "Tests"):
those that assert `model: inherit` on a Claude Code or Cursor definition
or an Antigravity `tools` line, and about a hundred that run sync over a
fixture tree, whose builders gain a roster, the `REQ-HRN-187` statement in
fixture prompts and the two `.gitattributes` patterns. Each changed test
is listed under `## Test changes`, with the `REQ-AGT` row and the
superseding row it follows. The pull request also owes the line for
`tools/governance/test/frontmatter-codemod.test.ts` (RFC count 43 to 44).

### Tests held off the first pull request

- `REQ-AGT-004 environment:` (the launch): a guarded shell without a
  launch body, kept on a local branch. The `red-first` check exempts a
  listed test only when it passes at the head commit, so an added test
  that is skipped there fails it. The launch work on [#544][544] first
  changes that check under its own requirement row, then writes the launch
  body, run directly on the maintainer's Mac with the real `HOME`.
- The `research` half of `REQ-AGT-010`: committed failing first in the
  pull request that adds the pass-worker type. [#475][475] stays open
  until both halves pass.

### Acceptance, launch and order

- **Acceptance of RFC-0044 (`D2f16-049`):** the commander's merge of the
  first pull request accepts it. The acceptance commit, which the
  commander approved before the pull request opens, is on the branch: it
  sets RFC-0044 v1.4 to Accepted, drops "Proposed" before RFC-0044 in
  RFC-0005, RFC-0018, RFC-0020 and RFC-0041, adds the `requires` edge from
  RFC-0041 (RFC-0005 takes none, since RFC-0044 requires it) and names
  the RFC-0044 `#Requirements` section in the `rfcs` area rule
  (`REQ-HRN-069`), because the `harness` area had no room for it.
- **First Antigravity launch** (case 04 of `TC-0044-01`): on the pull
  request's branch before merge, by the session commander with the
  commander's word. If the installed build does not load the definition,
  `grep_search` leaves the base set first, then `run_workflow`, each by a
  decision row that amends `D2f16-046`, and the launch is repeated. A
  failed first launch holds the pull request.
- **Order against [#528][528]:** both change `rfcs/0005-agent-harness.md`,
  `tools/agent-sync/src/sync.ts` (`checkBudget`) and
  `tools/agent-sync/test/sync.test.ts`. [#528][528] merged first
  (`f26c18f4`); this branch was replayed onto it with its RFC-0005
  `Versions:` entry renumbered, the budget checks stopped failing and the
  paired-move rule lapsed.
- **Reviews owed before the pull request opens:** `doc-reviewer` on each
  changed non-generated Markdown file (the changed RFCs' files are frozen
  for everyone but the assigned writer, so their reviews report and do
  not edit), `compliance-verifier`, `code-reviewer`, and `npm run check`.
- **Pull request body:** the review reports name commits as first made on
  the private branch; the body carries the table from first-made to
  current abbreviations, since the branch was replayed more than once.
- **Queue for [#546][546]:** the non-blocking observations the Round 5
  passes noted and did not raise (about sixty, in the three orchestrators'
  hand-backs), the open readings the test author listed for
  `TC-0044-01`, the `TC-0044-01` case 03 control 3 input that today's
  check already rejects, the undecided rule for a required type the
  roster lacks, the pre-replay commits in RFC-0044 "Sources", and a body
  edit of [#544][544] once the decision rows are on `main`.

## Progress

- 2026-12-31: audit of `tools/agent-sync/` and `agents/` done at `c5e9107`;
  [#475][475] filed.
- 2026-12-31: Antigravity and Cursor agent CLI probes run (above); #479,
  #480 and #481 filed; OpenCode permission-key evidence posted on #431.
- 2026-12-31: `D2f16-001` to `D2f16-004` committed, then `D2f16-021`,
  `D2f16-022` and the Antigravity launch rule; #475's body extended. Every
  other task in the table is open; record each task's outcome, evidence and
  decision IDs here as it finishes (`REQ-PRC-100`).
- 2026-12-31: work replayed onto `main` after #426 merged; the six decision
  rows sit under decisions v1.95. After the replay the `rfc-writer` profile
  has 48,538 characters of room, `rfc-reviewer` 2,944 and the `harness`
  area 9,329.
- 2026-12-31: RFC-0044 proposed and reviewed twice (both `fail`; 33
  findings in Round 1, 20 open after Round 2, four of them blocking);
  the Antigravity rule to omit the `tools` key recorded, which
  `D2f16-046` has since superseded. The review continues at Round 3.
- 2027-01-01: RFC-0044 v1.2 answers Round 2; Round 3 leaves no blocking
  finding and 22 non-blocking ones, and its report is committed.
  [#544][544] and [#545][545] filed. After the v1.2 commit the
  `rfc-writer` profile has 46,942 characters of room, `rfc-reviewer`
  2,944, `code-agent` 9,329, `session-commander` 67,127 and the `rfcs`
  area 55,878.
- 2027-01-01: `D2f16-046` and `D2f16-047` recorded; RFC-0044 v1.3 applies
  them and six Round 3 findings; [#546][546] filed for the other fifteen;
  Round 4 passes and its report is committed, which closes the review.
  After the v1.3 commit the `rfc-writer` profile has 45,735 characters of
  room, `rfc-reviewer` 2,944, `code-agent` 9,329, `session-commander`
  65,920 and the `rfcs` area 54,671.
- 2027-01-01: branch replayed onto `main` twice (its decision rows now sit
  under decisions v1.95); RFC-0005 v1.38 and RFC-0041 v1.11 supersede five
  rows; shared Round 5 reviewed the three RFCs, three corrections were
  ruled and verified, and three closure records are committed; 38 failing
  tests committed with `PRE-IMPL-VERDICT: pass`; `F-AGT-001`, `F-AGT-004`
  and `F-HRN-188` registered `failing`; two comments on [#544][544]
  correct its description of the definition and state what the launch
  test needs. Budgets: "The generator change" above.
- 2027-01-01: the generator change and the move of every citation to its
  successor committed (`npm run audit:refs`: no blocking finding); Rounds
  6 and 7 verified the seven changed RFCs; RFC-0044 v1.4 accepted under
  `D2f16-049` by a commit the commander approved; the branch replayed onto
  `main` after [#528][528] merged (`f26c18f4`).

## Verification per harness

Native launch evidence is recorded per surface the maintainer's Mac can run
(`P18`, `P24`): Claude Code, Cursor agent CLI 2.x (`grok 2.0.31`) and
Antigravity (`agy`) are installed. Codex and OpenCode are not, so their
generated files are checked by tests only and named as unobserved in the
pull request.

[354]: https://github.com/nobul-tech/viewsesh/issues/354
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[475]: https://github.com/nobul-tech/viewsesh/issues/475
[479]: https://github.com/nobul-tech/viewsesh/issues/479
[480]: https://github.com/nobul-tech/viewsesh/issues/480
[481]: https://github.com/nobul-tech/viewsesh/issues/481
[491]: https://github.com/nobul-tech/viewsesh/issues/491
[495]: https://github.com/nobul-tech/viewsesh/issues/495
[497]: https://github.com/nobul-tech/viewsesh/issues/497
[498]: https://github.com/nobul-tech/viewsesh/issues/498
[522]: https://github.com/nobul-tech/viewsesh/issues/522
[525]: https://github.com/nobul-tech/viewsesh/issues/525
[528]: https://github.com/nobul-tech/viewsesh/issues/528
[530]: https://github.com/nobul-tech/viewsesh/issues/530
[531]: https://github.com/nobul-tech/viewsesh/issues/531
[544]: https://github.com/nobul-tech/viewsesh/issues/544
[545]: https://github.com/nobul-tech/viewsesh/issues/545
[546]: https://github.com/nobul-tech/viewsesh/issues/546
