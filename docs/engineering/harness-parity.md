# Development harness parity at 2b358c5

This audit shows contributors which instructions and controls reached each
development harness, what the repository checks and where to verify a gap.
It covers [main at 2b358c5][base] on 2026-12-15, before the next native Codex
changes. Paths and counts refer to that snapshot. The [generated matrix][map]
is the current declaration. This audit compares it with files and observations.

v1.0 (2026-12-15), mission 2882-40-inventory.

## Executive summary

- Four development harnesses have first-class support in v0.0 under
  [P16](../design-principles.md#agents-and-documentation). Evidence varies
  by surface. Each still needs behavioural proof.
- The registry has four keys. Only [Codex CLI][definition] has a column. All
  nine cells record gaps, including the three with advisory evidence.
  The CLI loaded a guide and an activated skill and launched a child in
  controlled trials. Desktop evidence covers a message exchange.
- Cursor's evaluator still expects 1.x. The supported CLI is 2.x.
  Antigravity's probe cannot distinguish three instruction sources.
  Claude Code can miss project hooks on a nested launch.
- In the [baseline checks](#reproduction), tier 2 and tier 3 of
  `harness:eval -- --harness all` each exited zero with zero checks.
  Treat missing trials as incomplete. The separate `harness:live` command
  has its own runner.

## Evidence and ownership

For each row read across both tables. **File** means tracked or configured,
with runtime effect open. **Advises** means text reached a session.
**Blocks** means an observed refusal for the named operation only.
**Gap** means absent, missed or unverified as stated. A probe of a mechanism
leaves deployment of the current file open. The evidence for each column is
limited to the following sources.

| Surface | Version and source of runtime evidence |
| --- | --- |
| Claude Code | [7141-13, probes A–E][cc] on CLI 2.1.339 and the [deny trials][deny]. Desktop and web have [specified routes][routes] only here. |
| Cursor agent CLI | 2.0.15, local mission 65ce-13-3 at `34f37b3:docs/research/65ce-13-3-agent-cli-2-probes.md`, sections 1–6 and verification q1–q3. [Recovery record][plan] and D65ce-035, 052, 053. Trusted disposable project observations have limited scope. |
| Cursor editor | File inventory only. Retained outside the evaluated CLI under D65ce-066. [7141-80][old] measured 1.x and supplies neither editor nor 2.x proof. |
| Antigravity | [40ff-1, probes 1–6 and App environment][agy] on `agy` 1.5.28 and App 2.0 (`hub-2.39.0`). Only the environment check ran in the App. |
| Codex CLI | [2882-8, reproduced by 2882-11][study], macOS arm64 CLI 0.178.0-alpha.5 with a synthetic provider. A [single signed-in trial][smoke] checked a root marker. |
| Codex Desktop | [2882-8, S3][study] observed messaging in one chat. [Bundle 26.1212.21740][tool] identifies the distribution. Its CLI results stay in the CLI column. |

The session commander owns each gap through retest. Codex targets
[v0.0, #216][216]. The other harness RFCs and matrix migration target
[v0.1, #201][201]. Editor files stay in scope for maintenance only.
The PR author repairs failed checks before delivery. For scheduled findings
use [RFC-0014's owners, actions and deadlines][actions]. Retest after a build,
source, trust or launch change. Stop dependent work when isolation or a
required control fails. Keep the gap open until the effect is reproduced.

## Artifact delivery

The first column uses the keys of [RFC-0017][template]. Each key joins the
[source and recovery table](#source-and-recovery). A path relative to a
harness directory names the copy in that column.

| Key | Claude Code | Cursor CLI 2.x | Cursor editor | Antigravity CLI | Antigravity App | Codex CLI | Codex Desktop |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `guides` | Advises via root `CLAUDE.md` imports and nested reads. Nested launch missed root import | Advises via both root guides under trust. Nested guide absent at startup | File pair | Advises via `AGENTS.md` up to Git root. Deeper guides skipped | File `AGENTS.md` | Advises from root to launch directory. Override replaces same-level guide. Tail can truncate | Guide seen by child. Delivery source unknown |
| `principles` | File import in root `CLAUDE.md`. Import mechanism observed | Gap. Literal import, compatibility-dependent MDC, no `.grok/rules/` output | File `rules/design-principles.mdc`, always apply | Advises via `rules/design-principles.md`, always on. Bare import only points | Same file, loading open | Gap. Literal import only | Gap. Expansion unverified |
| `area-rules` | Advises via `.claude/rules/*.md` on matching reads | Advises via Claude rule bodies at start. Frontmatter stripped, 15 listed, two sampled | Files `rules/*.mdc` with globs | Advises via `.agents/rules/*.md` descriptions. Model selects body. Glob trial missed | Same files, selection open | Gap. Test `.agents/rules/` marker absent | Gap. Selection open |
| `hooks` | File `.claude/settings.json`. Root test guard blocks. Nested launch missed hooks | Gap in SHA-256 checkout. Claude hooks fired in a different test repository | File `.cursor/hooks.json` | `.agents/hooks.json` route blocks on explicit JSON deny. Process failure can allow | Same file, effects open | Gap. Listed untrusted test hook had no receipt | Gap. Project hook absent |
| `subagents` | Project agent ran via Agent and `--agent`. Definition hooks missed in test | Claude doc reviewer ran with Task. Other roles open | Files `.cursor/agents/*.md`, two marked read-only | Project agent ran via `--agent` and `invoke_subagent` with tool limits | Files `.agents/agents/*.md` | Child reply observed. Parent skill and task text missing. Failed fork also exited zero | Round trip observed. Role and inherited context open |
| `skills` | Files `.claude/skills/` | Discovery via `.agents/skills/` and a listed skill description. Body open | Shared files only, selection open | Advises via `.agents/skills/` descriptions | Same files, activation open | Name listed. Explicit activation advises. Body lost on forced compaction | Shared files, activation and recovery open |
| `saved-prompts` | Three embedded files and doc review workflow | Claude definitions discovered. Full prompt receipt open | Three embedded files | Three embedded files | Same files | Gap. Explicit handoff only | Gap. Explicit handoff only |
| `context-profiles` | Two embedded bodies and `SubagentStart` pointer configured | Two Claude bodies available. Hook injection open | Two embedded bodies. No child injection configured | Two embedded bodies. Child `SessionStart` observed, pointers configured | Same route, injection open | Gap. Explicit read only | Gap. Explicit read only |
| `permissions` | Native deny blocks sampled reads. Allow entries configured | Gap. Legacy `cli.json` ineffective. Claude deny pattern missed test. Built-in refusals can mask gaps | File `.cursorignore` for workspace paths | Credential hook mechanism blocks sampled read. No workspace settings file for allows | Same guard file. App policy effects open | Sandbox blocked test write in read-only mode and allowed workspace write. Repository deny and approvals open | Gap. App approvals and effects open |

## Source and recovery

[Sync][sync] generates the copies below. Under `.claude/`, 21 of 23 files
are generated, under `.cursor/` 19 of 21, and under `.agents/` all 23.
The other four are the Claude settings and workflow and Cursor hook and CLI
configuration. The root `.cursorignore` is separate. The baseline tracks
neither `.codex/` nor `.grok/`. File presence leaves installation, trust
and user overrides unresolved.

| Key and requirements | Canonical source and output | Fallback, residual risk and retest |
| --- | --- | --- |
| `guides` REQ-HRN-001–004, REQ-HCD-006 | [Root guide](../../AGENTS.md) and `CLAUDE.md` pairs at root, `apps/desktop`, `docs`, `fixtures`, `packages/cli`, `packages/core`, `rfcs`. Maintained directly | Open the full path chain. Compare distinct first and last markers at root, nested launch and linked worktree. Check overrides and a missing tail |
| `principles` REQ-HRN-027, 268, 289 | [Principles](../design-principles.md) feed the two generated rules and root references | Read explicitly. Verify a body marker distinct from the reference. Count project bytes separately from character budgets |
| `area-rules` REQ-HRN-005, 043, 046–052, 269 | [15 sources](../../agents/rules/) including Markdown feed three rule trees. [Hard rules](../../agents/hard-rules.json) also feed [review rules](../../REVIEW.md) and the [check map](rule-checks.md) | Match source paths directly. Test matching and unrelated files, checking the chosen body separately from a listed description |
| `hooks` REQ-HRN-008, 012, 061–065, 255, 274, 279, 285–287 | [Hook code][hooks], [gate modes](../../agents/gate-modes.json), [Claude settings][settings], [Cursor hooks][cursor], generated [Antigravity hooks][ag] | Use the Git and CI checks below. They cannot undo an earlier read or supply missing context. Exercise every event with a receipt and compare allowed and refused effects |
| `subagents` REQ-HRN-015, 041, 271, 281, 283, REQ-HCD-005 | [Prompts](../../agents/prompts/) generate `code-reviewer`, `doc-reviewer`, `compliance-verifier` in each `agents/` output directory. Code and compliance roles restrict edits. Shell access can remain | Send full brief, role and allowed paths. Match receiver, input and final result. Test a failed child and an out-of-scope synthetic edit |
| `skills` REQ-HRN-058, 059, 270, 284 | [Skill sources](../../agents/skills/) feed `pr-ship`, `tdd`, `verify` in both trees. No dedicated Cursor copy | Open each required `SKILL.md`. Check discovery, body, child receipt and recovery after compaction against a low-usage control |
| `saved-prompts` REQ-HRN-053, 068, 278, 284 | Three reviewer prompts above plus manual `rfc-writer.md`. [Claude workflow](../../.claude/workflows/doc-review.js) batches doc reviews. No separate generated command set | Supply the correct revision explicitly. Check the verdict cites it. Repeat under swapped author labels to detect inconsistent findings |
| `context-profiles` REQ-HRN-250–253, 255, 283, 294, 295, REQ-GOV-060, 070, 072, 075–077 | [Seven roles](../../agents/profiles/) feed the [budget report](context-profiles.md). Code and doc reviewer definitions include their profile bodies. The RFC index feeds the [summary](rfc-summary.md) | Resolve role placeholders and read the assigned sources. Check child and resumed sessions for missing bodies and budget overflow |
| `permissions` REQ-SEC-155, 164, REQ-HRN-080, REQ-BLD-116, REQ-HCD-008 | [Deny record][deny], Claude settings, `.cursor/cli.json`, `.cursorignore` and generated Antigravity guard. PR, release and admin allow intent relies on server controls | Keep real credentials outside trials. Pair benign allowed and denied examples with a control lacking the test rule. Verify the specific action and resulting state, including approval separately |

[OpenAI's guides][oa-guides] and [skills][oa-skills] describe the shared
Codex paths. Its [agent TOML][oa-agents] in `.codex/agents/` and
[trusted project hooks][oa-hooks] in `.codex/hooks.json` are candidates
for generated output. Check both the main checkout and
linked worktree for hook sources. A local CLI receipt cannot establish an
App effect.

## Engineering and evaluation

| Capability | Baseline evidence by surface | Control and next check |
| --- | --- | --- |
| Onboarding | [Contributor setup](../../CONTRIBUTING.md), [guide](../../AGENTS.md), bootstrap twins in `scripts/` and profile reports apply to all. Codex adds [tool evaluation][tool] and [plan][plan] | Start at the intended root. Verify version, clean checkout, guide chain and current dependencies. Repeat in each UI and CLI with isolated user state |
| Startup and edits | [Hook contracts][contracts] wire session context, corpus guard before edits, test-first before edits and shell calls, and formatting after edits. Claude and Antigravity also route child context. Cursor editor has a separate shell event. Codex lacks this wiring | Check a stale dependency warning, a benign edit, a rejected synthetic write, test-first enforcement and formatter output in each host. Verify root and nested starts independently |
| Attestation | [RFC-0007][att], REQ-HRN-018–024, 103. Session context can record session data in common Git state. [Antigravity adapter][adapter] has both environment signals. [Codex formatter][formatter] uses thread ID or declaration plus declared version and model. [Git hooks][git] lack `commit-msg` for all | Supply trailers manually, using `npm run attest -- codex-trailers` for Codex. Check each commit and squash with `attest check-commit`. Test missing fields and isolated Git state, including linked checkouts |
| Delivery | [Git hooks][git] guard staged content and secrets and run `check` before push. [PR jobs][pr] cover metadata, review, red-first and test integrity. [CI][ci] checks trailers on main. No turn-end check. Proposed [preflight][dlv] and MCP controls remain open | Run checks and independent review before publication. Verify rejected and accepted PR metadata and the exact squash. Check [risk tiers](../../agents/risk-tiers.json), [ownership](../../.github/CODEOWNERS) and workflow path filters when adding native paths |
| Deterministic | [Feature ledger][ledger] lists F-HRN-002, 013, 015, 046 and F-HCD-001 passing. F-HRN-001, F-HCD-004 and F-HEN-001 remain failing. [Matrix checker][checker] allows the original three pending keys | Regenerate from sources. Test missing files, unknown probe, stale column and launch drift. Review coverage separately from successful generation |
| Live loading | F-HRN-210 failing. [Live runner][live] probes Claude loaded paths and child hook, legacy Cursor line and rules, and a shared Antigravity marker. [Codex probe][probe] runs local fixtures. Neither App has a dedicated launch | Isolate home and Git, match object format and verify distinct per-file receipts. Test failed launches, timeouts and the exact denied call. Preserve unknowns on each interface |
| Behaviour | F-HRN-220 failing. [Evaluator][eval] accepts results or injected trials. No tracked cases or default trial executor. Codex tier 3 unavailable. No App trials | Require nonzero trials with independent expected outcomes and base comparison. Record skipped or unfunded work separately and resume only authorized trials |
| Scheduling and CI | F-HRN-238 listed passing. [Scheduler][schedule] selects Cursor and Antigravity locally and adds Claude when CI is stale. Codex requires `--include-codex` and has separate synthetic history. [Workflow][workflow] runs deterministic evaluation and status updates | Verify the installed job and status against actual completed trials. Keep dry runs, synthetic history, signed-in usage and cost separate. Check the workflow trigger list for native paths |

The [model registry][models] selects `haiku`, `auto` and `gemini-4-carbon-low`
for `claude`, `agent` and `agy`. [Invocation code][live] uses print mode,
stream JSON and a model argument. Claude adds hook events, default
permissions and allowed tools. Antigravity adds review settings. Cursor
gets neither addition. The general runner inherits filtered environment
variables and has no per-process timeout. Its Git init leaves the object
format to the environment. Compare each actual launch with the recovered
contracts before enabling new trials. The [Codex launch][map] uses a
separate loopback fixture with `gpt-5.4` as a label.

## Smallest corrective changes

- **Shared.** Reconcile the [local recovery points][plan] before generating
  columns. At `34f37b3` RFCs 0018–0020 are proposals. `73f8356` adds their
  definitions and coverage work. `52d5d79` adds Cursor migration work.
  Preserve the shared boundary and test REQ-HEN-001–007 and 011 against
  all four keys. Finish REQ-HEN-008–010 under [#273][273]. Keep
  acceptance separate from a registered check.
- **Claude Code.** Reuse the instruction log, require the expected project
  source on root and nested controls and bound each launch. Check the
  authentication failure path and actual CI scope against REQ-HCC-001–007.
- **Cursor.** Recover the 2.x gate for both entry points and replace the
  old line probe, model rationale and cost flag. Generate the proposed
  `.grok/rules/design-principles.md` and count the 48,000-character set.
  Reconcile REQ-HRN-080 with proposed 170 before retiring `.cursor/cli.json`.
  Keep editor files. Retest SHA-256 hook delivery and deny controls before
  changing permissions (REQ-HCU-001–016).
- **Antigravity.** Give each source a distinct marker. Check the requested
  call and an allowed control, then repeat in the App. Preserve the
  [reported denial failure][322] and [later result][status] separately.
  Verify isolation, quota handling and timeout behaviour (REQ-HAG-001–010).
- **Codex.** Generate supported artifacts from the same sources. Test
  project discovery, role receipt, recovery, hook effects and approvals
  independently in CLI and Desktop. Keep REQ-HCD-001–003 registration
  separate from REQ-HCD-004–009 evidence under [RFC-0023][codex].

## Reproduction

Run on an independent SHA-256 checkout of [the baseline][base] with Git
history, a temporary home and no inherited Git variables. This mission
used Node 26.15.0 on macOS. A history-free archive failed the
since-superseded REQ-HRN-262 (now REQ-HRN-082) because the gate ancestor was
missing. Restoring history fixed the setup.

| Check at 2b358c5 | Result |
| --- | --- |
| `git ls-files .claude .cursor .agents` and `git ls-files .grok .codex agents/requirement-checks.json tools/harness-eval/cases` | 67 files and zero files respectively |
| `node tools/agent-sync/src/sync.ts --check` | Exit 0. Character counts 28,540 Claude, 28,766 Cursor using MDC, 28,208 Antigravity. Moving the generated TDD skill out of `.agents/skills/tdd/` failed REQ-HRN-006 with exit 1. Restoring it returned exit 0 |
| `node --test tools/agent-sync/test/*.test.ts tools/repo-check/test/harness-*.test.ts tools/agent-hooks/test/attest-*.test.ts tools/harness-eval/test/codex-{recovery,registration,receipts}.test.ts` in zsh | 251 passed, zero skipped. Includes generator and adapter checks |
| `node tools/harness-eval/src/eval.ts --harness all --tier 1 --json` | Exit 0, three skill checks and three budget checks. Repeating with tier 2 and then 3 returned exit 0 with empty check lists and zero trials |
| Same command with `--harness codex --tier 3` | Exit 2, unavailable. With `--dry-run` in place of the tier, Codex selected only its fixture. The `all` dry run selected the other three keys |

See [threat model](../../rfcs/0004-threat-model.md), [harness][routes],
[build](../../rfcs/0008-repository-build-release.md) and
[process](../../rfcs/0015-agentic-development.md) for shared obligations.
The [decision log](../decisions.md) records scope. This audit used no
hosted model calls or changes to local trust.

[base]: https://github.com/nobul-tech/viewsesh/tree/2b358c5922b6058089da2bf6043481ba13b5f9f14502f671dc27d08086adc60d
[map]: harness-matrix.md
[definition]: ../../agents/harnesses/codex.json
[cc]: ../research/7141-13-claude-mech-mechanisms.md
[deny]: credential-deny-rules.md
[plan]: ../plans/216-codex-bootstrap.md
[old]: ../research/7141-80-cursor-context.md
[agy]: ../research/40ff-1-agy-mech-mechanisms.md
[study]: ../research/2882-8-codex-capabilities.md
[smoke]: ../../rfcs/0023-harness-codex.md#one-authorized-sign-in-trial
[tool]: tool-evaluations/codex.md
[216]: https://github.com/nobul-tech/viewsesh/issues/216
[201]: https://github.com/nobul-tech/viewsesh/issues/201
[273]: https://github.com/nobul-tech/viewsesh/issues/273
[322]: https://github.com/nobul-tech/viewsesh/issues/322
[status]: https://github.com/nobul-tech/viewsesh/issues/147#issuecomment-7681739568
[actions]: ../../rfcs/0014-harness-evaluation.md#actions
[template]: ../../rfcs/0017-harness-engineering.md#artifact-categories
[sync]: ../../tools/agent-sync/src/sync.ts
[hooks]: ../../tools/agent-hooks/src/
[settings]: ../../.claude/settings.json
[cursor]: ../../.cursor/hooks.json
[ag]: ../../.agents/hooks.json
[oa-guides]: https://learn.chatgpt.com/docs/agent-configuration/agents-md
[oa-skills]: https://learn.chatgpt.com/docs/build-skills
[oa-agents]: https://learn.chatgpt.com/docs/agent-configuration/subagents
[oa-hooks]: https://learn.chatgpt.com/docs/hooks
[routes]: ../../rfcs/0005-agent-harness.md#what-reaches-each-agent
[contracts]: ../../rfcs/0005-agent-harness.md#hooks
[att]: ../../rfcs/0007-agent-attestation.md
[adapter]: ../../tools/agent-hooks/src/attest/agy.ts
[formatter]: ../../tools/agent-hooks/src/attest/codex.ts
[git]: ../../lefthook.yml
[pr]: ../../.github/workflows/pr.yml
[ci]: ../../.github/workflows/ci.yml
[dlv]: ../../rfcs/0016-change-delivery-lifecycle.md
[ledger]: ../features.json
[checker]: ../../tools/agent-sync/src/harness-matrix.ts
[live]: ../../tools/harness-eval/src/live.ts
[probe]: ../../tools/harness-eval/src/codex.ts
[eval]: ../../tools/harness-eval/src/eval.ts
[schedule]: ../../tools/harness-eval/src/scheduled.ts
[workflow]: ../../.github/workflows/harness-eval.yml
[models]: ../../tools/harness-eval/models.json
[codex]: ../../rfcs/0023-harness-codex.md
