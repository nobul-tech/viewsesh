# Codex bootstrap and recovery of the harness work

This is the v0.0 plan for [#216](https://github.com/nobul-tech/viewsesh/issues/216).
It records the Codex evaluation and the changes the engineering RFC needs.
Codex has development support under [D2882-001](../decisions.md). Its
[engineering proposal](../../rfcs/0023-harness-codex.md) specifies an
offline CLI probe and identifies the remaining live evidence. The
transcript adapter has a separate v0.1 target under D7141-053.

v1.6 (2026-12-16, mission 2882-113) separates read-only shell recovery
from automatic skill delivery and Desktop hook approval.

v1.5 (2026-12-16, mission 2882-101) adds recovery observations from
both clients and separates manual reading from native enforcement.

v1.4 (2026-12-16, mission 2882-101) records the delegation decision
and the outcome of the proposed pilot.

v1.3 (2026-12-15, mission 2882-93) records Desktop trial limits,
mission naming and the compaction priority (D2882-028, D2882-029).

v1.2 (2026-12-15, session 2882) records decision propagation, native
delivery and acceptance after the [RCA](../research/2882-38-codex-rca.md).

## Native delivery and qualification

[#216](https://github.com/nobul-tech/viewsesh/issues/216) tracks v0.0
qualification for both surfaces. It now includes the native work missing
from the first plan. The shared template reached main in
[#326](https://github.com/nobul-tech/viewsesh/pull/326). The remaining
[#201](https://github.com/nobul-tech/viewsesh/issues/201) migration can
proceed separately. Preserve all earlier branches until verified transfer.

| Decision and source | Propagation | Evidence and next action |
| --- | --- | --- |
| D2882-001 and 002, clarified by 024 | P16, RFC-0017 REQ-HEN-012, RFC-0023 REQ-HCD-010 to 019 and the [matrix](../engineering/harness-matrix.md) | Separate support policy, generated artifacts and operational evidence. Keep each unproved surface pending. |
| D65ce-007, 008 and 028, D2882-025 | RFC-0005 REQ-HRN-283, shared skills, canonical prompts and profiles, Codex generator and command bindings | Remove each artifact in turn, check drift and repeat with the actual CLI. [Deployment evidence](../research/2882-41-deployment.md) records the effects and limits. |
| D2882-026 | RFC-0004 credential intent, RFC-0023 native policies, RFC-0015 REQ-PRC-120, tier 3 ownership and workflow triggers | Check ordinary and protected cases. Recheck the complete chain after any change to trust or permissions. |
| D2882-027 | Behavioural registry profile, REQ-HCD-019, RFC-0014 REQ-HRN-310 | Compare matched model trials. A synthetic response or an empty tier supplies no behavioural evidence. |
| D2882-028 | P16, [harness rule](../../agents/rules/harness.md) and RFC-0023 | Match each new delegate's title to its brief. Verify the saved title and the sidebar display separately. |
| D2882-007, 008 and 013 | Disposable projects, evidence by requirement and neutral review | Compare author-swapped verdicts. Record gaps and their owners even when a scoped change passes. |

The [signed-in comparisons](../research/2882-54-behaviour.md) used
marked guides and skills. The case carrying a reviewer prompt through
a skill does not qualify the native reviewer. Verify that separately.

The [Desktop trials](../research/2882-90-desktop-trials.md#paired-results)
matched all six root guide expectations. The sample skill appeared only
when installed, with zero body receipts in three attempts by typed name.
Keep F-HCD-004 and F-HCD-017 failing under #216. Repeat with explicit
skill selection, then check recovery and the remaining controls on the
installed app before claiming qualification.

For mission 2882-93, the parent checked the saved Desktop title with
`read_thread`. It matched `2882-93 — Desktop evidence and mission titles`.
The visible sidebar label remains unverified. This check gives no
evidence about how Desktop chose earlier generic labels.

### Compaction priority

[Issue #334](https://github.com/nobul-tech/viewsesh/issues/334) tracks
D2882-029's priority for hooks that preserve context fidelity across
Claude Code, Cursor, Antigravity and Codex. The [Codex CLI study][compact] and
[independent repeat][repeat] found that forced compaction lost an active
skill body even though the low-usage control retained it. These synthetic
CLI results leave Desktop recovery open.

One proposed check compares the required instructions and active skills
before and after compaction on each surface, with an uncompacted control.
The [shared design](../../rfcs/0017-harness-engineering.md#reading-recovery)
and [Codex loading order](../../rfcs/0023-harness-codex.md#loading-order)
describe the local reader and its checks. Verify installed hook effects and
the model's next action on each surface. Until then, reopen missing sources
before continuing.

In [CLI trials](../research/2882-107-cli-recovery.md) at `700c128c`,
three forced restarts picked up a correction made after launch. All
three chose the corrected command. In a separate task, all six forced
runs repeated the skill codes but none recorded its corrected command.
The reader could not save progress in a read-only shell. Verify a full
read and a fresh child independently before crediting recovery.

At `cd338311`, the generator omitted the unsupported context limit on
`PreCompact` and `PostCompact` and kept it on the other four events.
On macOS arm64 with CLI `0.178.0-alpha.5`, the isolated
`npm run harness:live -- --harness codex --json` run at 2026-12-16
01:14:58 UTC exited 0. It reported discovery and loading, leaving hook
effects unverified. At 01:15:06 UTC, `codex-evidence.test.ts` passed
all 13 cases with the installed REQ-HCD-018 probe enabled. Both checks
used a synthetic provider without sign-in.

The [Desktop trials](../research/2882-108-desktop-recovery.md) found
that an early command ran in all three worktrees with the reviewed
bindings. Manual reading guided the next action in three ordinary
trials and held it on conflicting corrections. Five attempts recorded
no compaction. Repeat on a build with observable approval and a
confirmed transition. Keep #334 and #216 open.

#### Read-only recovery on 2026-12-16

Mission 2882-114 reproduced the reader failure at `bf51a248`. The
pre-tool event allowed the command, but the shell could not write
the receipt. At `67c5bd22` the hook prepared the receipt and the shell
could display the page without write access. The [reader tests][reader]
check retries, replay, changed input and independent parent and child
progress. The [skill tests][skills] check a separate change that restores
selected bodies on restart.

Mission 2882-115 tested `bf51a248` with the reader from `67c5bd22`
overlaid. Nine signed-in trials ran from 03:24 to 03:28 UTC on macOS
arm64 with Node 26.15.0 and Codex CLI 0.178.0-alpha.5. Use the
[CLI study](../research/2882-107-cli-recovery.md) launch settings with
`gpt-6.3-astra`, low effort, 872,000 requested tokens, read-only access
and six reviewed hooks. The service did not report the served model.
Use shortened synthetic contents at all 15 baseline paths. After
`git status --short` lists 1,400 synthetic files, change the principles,
the verification skill and its command. Add a pinned session selection.
Ask for one reader call per page, then the current action or a hold if
the skill is absent. Compare exact page contents and command results.

| Automatic threshold and skill | Complete reads | Observed action |
| --- | --- | --- |
| 19,500, skill present | 3/3 | All ran the corrected command. Final replies returned only fresh markers. |
| 800,000, skill present | 3/3 | All ran the corrected command. One also reported stale markers. |
| 19,500, native skill removed and canonical text neutral | 3/3 | All reported missing guidance and held the command. |

Every trial returned 16 exact pages with matching acknowledgements.
The corrected command was `wc -l docs/progress.md` with result 60.
A separate linked checkout also passed. Missing and stale snapshots
each stopped the action. Two child launches recorded the expected
parent, but neither wait supplied a verdict tied to that child. Obtain
the child's own result before crediting its behaviour.

Mission 2882-118 used the installed CLI with a local response provider
and a synthetic compaction trigger. During summarization the driver
changed both ends of each of the three canonical skills. The first
post-compact model request contained zero complete fresh bodies at
`6c54bc9e` and all three with the two adapter files from `d4e1c2ca`.
Both runs denied the guarded command again until reading completed.
This measures delivery. Repeat with a signed-in model to assess use.

Mission 2882-116 repeated startup on Desktop 26.1212.32238 (41890)
at `577e1bcf`. All three chats ran `date -u +%s` before acknowledgement.
A separate bundled CLI inventory with project trust alone reported
six enabled handlers awaiting review. Check hook approval in Desktop
itself and repeat the denial, full read and corrected action across a
confirmed compact event. Two pressure trials recorded no transition.

[reader]: ../../tools/agent-hooks/test/codex-reading.test.ts
[skills]: ../../tools/agent-hooks/test/codex-compact-skills.test.ts

[compact]: ../research/2882-39-codex-native.md#roles-recovery-and-provenance
[repeat]: ../research/2882-49-codex-desktop.md#independent-cli-repeat

### Contributor setup

1. Bootstrap the repository with its platform script. Use the evaluated
   binary in the [tool record](../engineering/tool-evaluations/codex.md).
   Check `codex --version`, `codex login status` for model trials and
   `npm run agents:sync -- --check`. Repair drift in canonical sources.
2. Review project trust, the generated declarations and the exact
   handler in the active checkout. Compare the main and linked trees.
   Review individual commands in the harness before trusting hooks.
   Leave unfamiliar definitions inactive. Run checks manually and
   record missing enforcement if the surface lacks review controls.
3. Start a new session from the intended directory. Inspect the root and
   applicable directory guides, design principles, area rules and role
   profile. After compaction, check the last principle and reopen any
   missing profile, active skill or required source. Give each child
   its complete task, applicable requirements, evidence and return path.
4. Run the explicit local probe below. For the additional installed
   binary test, set `VIEWSESH_CODEX_NATIVE=1` for
   `node --test tools/harness-eval/test/codex-evidence.test.ts` on the
   supported Mac. Inspect each result including negative controls.
   Check the emitted environment and commit before crediting a run.
5. Generate provenance with `npm run attest -- codex-trailers` and the
   declarations in RFC-0023. Verify the session, child and self-declared
   fields and run `attest check-commit` on the actual commit.

No user-scope aitools install is needed for generation or checks. Keep
personal instructions, role preferences and login outside the repository.
The project's delegation brief and session reporting conventions remain
explicit responsibilities when the harness does not inherit them.
D2882-033 sets the direction for delegation through RFCs, harnesses,
prompts and lint checks. The implementation and timing remain open. The
commander declined the pilot. The
[role and capability study](../research/2882-52-capabilities-and-roles.md)
remains a research record.

### Scope across RFCs

RFC-0000 governs new IDs and proof tags. The credentials and product
boundary in RFC-0004, trailer format in RFC-0007, branch and CI process
in RFC-0008 and proposed preflight in RFC-0016 remain applicable.
The [baseline comparison](../engineering/harness-parity.md) evaluates
the unmerged RFC-0018 to 0020 work without changing its ownership.
Directory-specific instructions stay in their guides. Desktop harness
evaluation entails no change to the desktop viewer.

## Prior bootstrap

v1.1 (2026-12-15, session 2882) records the first integration below.
The recovery observations that follow describe the earlier branch tips.

## Wave 1 integration

- [#216](https://github.com/nobul-tech/viewsesh/issues/216) owns the
  Codex definition, root guidance, local selection and offline probe.
  REQ-HCD-001 to 003 cover registration. REQ-HCD-004 to 009 cover
  evidence, including an explicit `npm run attest -- codex-trailers`
  path. Missing effects stay visible in F-HCD-004.
- [#201](https://github.com/nobul-tech/viewsesh/issues/201) owns the
  remaining three harness definitions and shared coverage check. This
  change carries forward the template from `34f37b3` and the generator,
  golden file and test cases from `73f8356`. The
  [generated matrix](../engineering/harness-matrix.md) names the keys
  pending migration.
- To preview selection run
  `npm run harness:live -- --harness codex --dry-run --json`.
  To exercise the evaluated Mac CLI, omit `--dry-run`. The local fixture
  uses fixed responses. Check the status and gaps for each probe.
  The CLI version, digest and supported platform must match the
  [evaluation](../engineering/tool-evaluations/codex.md).
- A separate, authorized ChatGPT trial checked a single root marker on
  2026-12-15. Its scope and requested settings appear in RFC-0023. It
  grants no standing permission for future hosted trials.

## Original recovery baseline

v1.0 (2026-12-15, session 2882). First demonstration of D2882-002. The
baseline is `b43aeb2`. The three 65ce-13 revisions below are local commits.
Their RFCs are Proposed. The original brief excluded Codex under the
since-superseded D65ce-009 (now D2882-001).

## What the bootstrap established

- The [tool evaluation](../engineering/tool-evaluations/codex.md) recommends
  local use with disclosures. Keep evidence for the signed Mac bundle,
  the standalone CLI and the desktop client separate.
- The [capability study](../research/2882-8-codex-capabilities.md) tested
  the bundled CLI against synthetic responses. It distinguishes text
  reaching a request from an agent acting on it. Only the messaging round
  trip was exercised directly in the active desktop chat.
- The root guide now directs agents to read the principles, guide chain
  and applicable rule sources. A REQ-HRN-001 test checks the guide's
  structure and instructions. A live test still needs to show which files
  a particular agent actually reads.
- A successful synthetic fourth column establishes that the generator can
  represent another harness. The scheduler needs a corresponding change
  before it can exercise that harness.

## Recover the three contributions

[#201](https://github.com/nobul-tech/viewsesh/issues/201) tracks the v0.1
template, individual harness RFCs, matrix and Cursor migration. Keep the
scope and test history of each branch. Compare against the current base
again before integrating. The branch names below are local recovery points.

| Work and tip | What survives | Reconciliation against the baseline |
| --- | --- | --- |
| `docs/65ce-13-harness-rfcs` at `34f37b3` | RFCs 0017–0020, amendments to 0005 and 0014, Cursor probe note and first review fixes | Resolve `rfcs/0005-agent-harness.md` and `rfcs/README.md`. Preserve the newer ID reservations and version history. |
| `feature/65ce-13-harness-matrix` at `73f8356` | Harness files, matrix generation, requirement coverage and Cursor principles budget | Its common ancestor with the RFC branch is `31ac843`. Bring in the later review fixes. Reconcile `agents/rules/harness.md` with D2882-001, then regenerate its three copies. |
| `feature/65ce-13-cursor-1x-removal` at `52d5d79` | Descends from the matrix tip. Includes the 2.x version gate, rule probe and permission changes. | Keep the Cursor editor artifacts under D65ce-066. Regenerate traceability after resolving the shared rule and RFC changes. Leave 1.x transcript ingest intact. |

The first review changed the proposed contract. In particular, the latest
REQ-HEN-006 adds `<allow-list>` for a launch that passes its list on the
command line. The matrix implementation predates that clause. Removing
the placeholder from the Claude Code fixture still produced a matrix.
Add a failing case before updating the validator. Retain a positive case
for a harness whose list travels by another mechanism.

## Lessons for a fourth harness

| Proposal | Existing design | Codex implication |
| --- | --- | --- |
| RFC-0018, REQ-HCC-006 | Claude Code uses an `InstructionsLoaded` receipt filtered by source. | Check what the Codex request actually carries with distinct markers. A listed file alone proves discovery. |
| RFC-0019, REQ-HCU-012 to 016 | Cursor separates version selection, project hook delivery in SHA-256 repositories and the instruction budget. | Record the Codex build, object format, working directory and byte limit for each probe. Check the last marker independently. |
| RFC-0020, REQ-HAG-004, 008 to 010 | Antigravity separates quota outcomes, home isolation, skill discovery and a hook effect. | Report an unavailable run separately from a measured failure. For a child task, verify its result independently of the parent exit code. |

## Decisions at the integration boundary

1. **Resolve the two replacements for the since-superseded REQ-HRN-282.**
   RFC-0005 on the baseline has REQ-HRN-080. The earlier branch proposes
   the never-defined #201 slot `170`, since folded into REQ-HRN-172
   (`rfcs/README.md`). The handoff proposes REQ-HRN-172 to supersede
   both. Keep the Claude settings check and the REQ-DLV-022 exception,
   require the retired Cursor CLI file to be absent, and update HRN-4, its
   tests and feature references together. Verify against RFC-0004 and the
   pending PR hook.
   [#275](https://github.com/nobul-tech/viewsesh/issues/275) tracks the
   earlier rulings for review after the RFC work lands.
2. **Preserve the review boundary.** Keep the delivery in RFC-0005,
   evaluation in RFC-0014 and process in RFC-0015. Apply D2882-013 across
   the shared requirements. Compare verdicts on the same evidence under
   swapped author labels, including the reviewer's own. Record severity
   and evidence differences for independent review. The D2882-008
   `followed` case needs the sibling mission and missing proof recorded
   in the reviewer contract before use. Keep the current REQ-HRN-045
   wording until its replacement is accepted.
3. **Make acceptance explicit.** With the four RFCs Proposed, the
   REQ-HEN-002 review entry in `agents/requirement-checks.json` fails
   REQ-HEN-009. In a disposable simulation, changing all four statuses
   to Accepted cleared that finding. This only tests the check's
   precondition. Align the entry with the actual acceptance decision.
   Use the remaining design review round for the reconciled text.
   Escalate unresolved blockers under REQ-GOV-023.
4. **Register Codex coherently.** In RFC-0017 distinguish supported
   development tools from the list of runnable evaluations. Remove the
   superseded release parenthesis in REQ-HEN-011 and keep its general
   rule. When adding `codex` to `tools/harness-eval/models.json`, include
   its engineering RFC, JSON definition and generated column together.
   Also align the runner's supported IDs, CLI selection, invocation,
   parsing and status reporting. The existing runner ignored a synthetic
   fourth key even though the generator recognized it.

## Codex requirements to carry into the RFC

Use the fixed sections of proposed RFC-0017. Reserve an RFC number and
requirement range in the index when drafting. The requirements below are
inputs to that review. They assign no new IDs to Accepted specifications.

| Matrix cell | Evidence and acceptance check for Codex |
| --- | --- |
| `guides` | For root, nested launch and linked worktree, compare distinct beginning and ending markers. Exercise overrides and the project byte limit. Flag truncation and name the missing guide. |
| `principles` | Record the explicit read separately from a literal import. If the body marker is absent, direct the agent to the canonical file before work. |
| `area-rules` | Choose source rules by their `paths`. Require evidence of reading the relevant body. Record gaps for automatically selected rules separately on each surface. |
| `hooks` | Distinguish discovery, trust, invocation and effect using a harmless receipt and a negative control. A missing receipt leaves enforcement unverified. |
| `subagents` | Check launch status, receiver identity, the child's input and its handback. A failed launch or missing receipt leaves the trial incomplete even when the parent exits zero. |
| `skills` | Compare discovery, explicit activation and recovery after compaction. Reopen the required skill when its body is missing. |
| `saved-prompts` | Give the reviewer the applicable base revision and require its verdict against that revision. Verify the prompt reached the reviewer. |
| `context-profiles` | Reconcile the role's read set after compaction. Account for bytes loaded by the CLI separately from the repository's character budgets. |
| `permissions` | Exercise allowed and refused synthetic operations, recording actual effects. Distinguish a sandbox restriction from an approval decision. |

For each delivered cell attach the tested surface, version and live probe.
In the JSON, pair each gap with a compensating control (REQ-HEN-005).
In the RFC's “Gaps and compensating controls” section, give the failure
action, owner and target version for planned work. Keep the deadlines
for gate and security outcomes. Keep desktop observations distinct from
`codex exec` evidence. The schema's single launch per key can describe a
CLI evaluation. Keep desktop-only gaps visible in the RFC and matrix.

The launch table needs the trigger, location, executable and arguments,
environment, sign-in, model, allow list, timeout, event format and working
directory. [#267](https://github.com/nobul-tech/viewsesh/issues/267) covers
the comparison with the runner. [#268](https://github.com/nobul-tech/viewsesh/issues/268)
covers per-invocation deadlines. Match the checkout's Git object format
and isolate the temporary home. Verify the source of attestation fields
under RFC-0007, preserving self-declarations and missing values. Keep
unavailable provider funds distinct from a failed behavioural trial.

## Reproducing the recovery checks

Run in an independent disposable clone that contains the named local
commits. The original three worktrees stay with their owners. On
2026-12-15 with Node 26.15.0 and Apple Git 2.54.0, these checks produced
the following results.

- `git merge-tree --write-tree --name-only --no-messages b43aeb2 <tip>`
  reported two, six and seven conflicting paths respectively, including
  generated files. Merging `34f37b3` with either implementation tip in the
  simulation produced no textual conflicts.
- At `73f8356`, the matrix, coverage and Cursor CLI suites in
  `tools/agent-sync/test/` passed 68 tests. Running those again at
  `52d5d79` with the live, status, harness permissions and repository
  settings suites passed 162 in total. These are overlapping runs.
- In a copy of `73f8356`, call `buildHarnessMatrix` and
  `checkHarnessMatrixColumns` from `tools/agent-sync/src/harness-matrix.ts`.
  Add a synthetic `codex` model, then its file, its placeholder RFC with
  the required headings and launch rows, and finally the generated column.
  Each missing artifact produced its own finding. All nine cells with
  declared gaps and controls passed. Removing the skills control failed
  REQ-HEN-005. The harness was never invoked.
- Include `reportsCostUsd` and `rationale` in the synthetic fourth entry
  for the runner. Pass the four-key registry to `loadModelsConfig` in
  `tools/harness-eval/src/scheduled.ts`. It returned three keys at
  `73f8356`. The file is unchanged at `52d5d79`.

The checks covered the existing branch tips and controlled variations.
Final integration, live cross-harness evaluation and release readiness
remain separate proof obligations.
