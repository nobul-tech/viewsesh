# Restoring required reading after compaction

2026-12-15, v1.0, mission 2882-100-reading-recovery. This comparison
supports [#334](https://github.com/nobul-tech/viewsesh/issues/334).
It separates documented events from evidence of recovery.

## Findings

A hook can fire without delivering the selected words. A reader can
return the right words without changing the next action. Test the two
steps independently. In earlier Codex CLI trials, a reviewer prompt
reached a child and the principles returned after a forced compaction.
An activated skill still needed reopening (S1). The prior Desktop
observation covers its own build and context only (S2).

## Event comparison

The proposals below describe how to recover a list. Only the Codex
proposal has new repository artifacts in this change.

| Surface | Evidence | Proposed recovery and open check |
| --- | --- | --- |
| Codex CLI | A root `SessionStart` can supply context after compaction. `PreCompact` and `PostCompact` report the trigger. `SubagentStart` identifies the child (S3). | Invalidate old receipts on either transition, restore through the start hook and test the next guarded action. Match child reads to the child independently. |
| Codex Desktop | The same guide describes a separate hook review UI. Project trust and approval of a hook are separate (S3). The active app and CLI have different build identifiers (S4). | Check discovery, approval, compaction, child receipt and tool effect inside Desktop. CLI evidence alone leaves the app pending. |
| Claude Code | The before event can guide the summary. The after event observes it. A subsequent `SessionStart` can supply context (S5). | Checkpoint before compaction, retire progress on transition and restore the list at startup or compact restart. Check child context separately. |
| Cursor agent CLI 2.x | The vendor redirects its hooks page to an Agents Window guide describing observational `preCompact` (S6). That page leaves CLI delivery unresolved. | Test the CLI first. Where observable, mark recovery pending before compaction and check at the next available tool event. Otherwise reopen manually. |
| Antigravity App and `agy` | The event table lists session, invocation, tool and stop events. It establishes no dedicated compact event (S7). | Test session and invocation continuity on each surface. On uncertain continuity require manual restoration, including the most recent correction, before a dependent tool call. |

## CLI comparison

The local fixture (S9) identified six enabled, untrusted handlers in the
trusted project. It approved those exact hashes for the disposable
configuration only. The command policy directory was absent. Fixed
responses requested tools and a separate process acknowledged the
reading pages. The process used the current thread ID and the same
checkout as the CLI. It consumed 88 pages from 15 entries, totalling
360,456 UTF-16 units. Counts describe the tested inputs.

| Trial | Observation |
| --- | --- |
| Before and after hook approval | The shell result carried a reading denial only after approval. |
| Partial and complete | After one page the model-list request returned a denial. After full acknowledgement the request returned without that denial in both the original and linked checkouts. |
| Forced compaction | After acknowledgement the first model-list request returned without a reading denial. The next request after compaction included the recovery command and both principle markers. Repeating the tool request returned a denial. |
| Child | A parent with completed reading started a document reviewer. The child saw the command, reviewer and profile headings. Its own shell request returned a denial. The receiver matched and its fixed reply returned to the parent. An unavailable child model-list tool earned no credit. |

The direct adapter check (S10) used an expanded list. Across 165 pages it
reassembled all 44 local selections with matching SHA-256 digests and
found both newer decision IDs and the open and deferred question IDs in
the selected checkpoint fields. An ordinary request was denied before
completion and again after `PreCompact`. After completion the four
protected read patterns still received denials and an ordinary read
did not. These were supplied requests with synthetic targets. The
initial checker expected an explicit allow. The corrected checker tests
for absence of a denial because a successful check leaves permission
undecided.

## Limits and retest

The local build checks in S4 identify installations. They establish
neither trust nor behaviour. The six generated Codex bindings and the
reading adapter have separate tests (S8). A simulated event can check
response shape and a generated command can check a local effect. Neither
proves which event the installed harness sent.

The CLI trials show a transition in the guard's decision. They leave open
whether a model reads the bodies and follows the recovered constraints.
The external process had writable scratch space. Its result cannot prove
that an agent confined to a read-only shell can record progress. The
tests leave hook effects in Desktop and operation with unapproved or
disabled hooks unqualified.

For each build, use distinct markers at both ends of an active skill and
a synthetic correction. Compare normal continuation, forced compaction
and a missing binding. Require the new action to respect the correction
and a fresh child to recover the same material independently. For an
unobserved event, retain manual reading and flag the risk that a tool
could run before recovery. Harness engineering owns the comparison
under #334 and the separate Codex qualification under
[#216](https://github.com/nobul-tech/viewsesh/issues/216).

## Sources

- S1. `docs/research/2882-41-deployment.md` and
  `rfcs/0023-harness-codex.md` at `dae33cd2`.
- S2. `docs/research/2882-49-codex-desktop.md` at `dae33cd2`.
- S3. OpenAI, [Hooks](https://learn.chatgpt.com/docs/hooks), session,
  child and compaction fields. Read online on 2026-12-15.
  (Erratum v1.1, mission 2882-100. For S3 and S5 through S7 I used
  the Codex web tool to open the vendor pages and find the cited
  sections on 2026-12-15. I rechecked page titles and redirects on
  2026-12-16 UTC using the same tool. The retrieved sections showed
  no publication date or page version. A separate interactive browser
  check was unavailable.)
- S4. On macOS at 2026-12-15 23:41:58 UTC, `codex --version` returned
  `codex-cli 0.178.0-alpha.5`. With the installed ChatGPT bundle's
  `Contents/Info.plist` as `PLIST`, `defaults read "$PLIST" CFBundleShortVersionString`
  returned `26.1212.32238` and `defaults read "$PLIST" CFBundleVersion`
  returned `41890`.
- S5. Anthropic, [Hooks reference](https://code.claude.com/docs/en/hooks),
  compact and start sections. Read online on 2026-12-15.
  (Erratum v1.1. See S3 for the web tool method and dates.)
- S6. SpaceXSI, [Agents Window hooks](https://docs.grok.com/build/agents-window/hooks),
  reached from [Cursor hooks](https://cursor.com/docs/agent/hooks).
  Read the event list and compact entry online on 2026-12-15.
  (Erratum v1.1. See S3 for the web tool method and dates.)
- S7. Google, [Hooks](https://antigravity.google/docs/hooks/), event
  table and session start. Read online on 2026-12-15.
  (Erratum v1.1. See S3 for the web tool method and dates.)
- S8. `tools/agent-hooks/test/codex-reading.test.ts`,
  `tools/agent-sync/test/codex-reading.test.ts` and
  `tools/harness-eval/test/codex-reading.test.ts` at `f4b9a81f`.
  `agents/codex.json`, `agents/codex-reading.json` and
  `.codex/hooks.json` at `5863edff`.
- S9. Mac arm64, CLI from S4, SHA-256
  `3b5d27fa797887349bf144e55dfcd1529edb0aee72f073d0f0ec1afacc7a8b56`.
  On 2026-12-15 UTC the local drivers ran as
  `node ack-inventory.ts new sha256` at 23:41:22,
  `node repeat-reading.ts new sha256` at 23:42:07 and
  `node reading-child.ts new sha256` at 23:42:43.
  The disposable SHA-256 repository used S8 bindings and reading
  inputs from `5863edff` with the adapter sources committed at
  `0bbc55bc`. Invocations used `codex --no-daemon exec --json`
  followed by `--ephemeral --sandbox read-only --model gpt-5.4 P39Parent`
  with a local Responses fixture, fresh home, Codex home and temporary
  directory, controlled path, updates and analytics off and outbound
  access limited to the loopback listener. The model label selected a
  fixture. No sign-in or model inference was involved. The fixture
  reported 20,000 input tokens against a 16,000 compaction threshold.
- S10. `node check-recovery2.ts`, 2026-12-15 23:43:53 UTC, exit 0.
  A local checker ran `tools/agent-hooks/src/codex.ts` at `472aad3f`
  in a disposable `git clone --no-local` with an isolated home, the
  command policy directory removed and local snapshots added. It
  supplied hook events and returned each page token to the reader.
  Private drivers and inputs stay local.
