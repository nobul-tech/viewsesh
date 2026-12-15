# Codex Desktop delivery and CLI replication

Mission `2882-49-desktop`, v1.0, 2026-12-15. **The Desktop child received
an older project guide.** Its skill paths pointed to the main checkout
even though the assigned worktree was attached to the chat. Open the
guides and skills at the assigned revision before starting work (S1, S2).
Desktop qualification stays pending for
[#216](https://github.com/nobul-tech/viewsesh/issues/216).

## Which app ran

Both installed Mac apps report bundle ID `com.openai.codex`. Process
ancestry and Launch Services identified ChatGPT.app as the running host.
The running app and CLI executable inodes matched the installed files.
The CLI inside ChatGPT has its own bundle ID `com.openai.codex.cli`,
build 1 (S3). OpenAI describes Codex in the ChatGPT desktop app (S5).

| macOS 27.0.1 arm64 | App version | Build | Bundled CLI | Desktop observation |
| --- | --- | --- | --- | --- |
| ChatGPT.app | 26.1212.32238 | 41890 | 0.178.0-alpha.5 | Active child session |
| Codex.app | 26.513.20950 | 2816 | 0.131.0-alpha.9 | Installed only |

## Active session

Before reading files, the child reported the root guide and the three
repository skill names `pr-ship`, `tdd` and `verify`. The guide retained
the literal principles reference. The principles body, nested docs guide
and skill bodies were absent. The opening and process sections matched
the older guide at `8533159`. They lacked the reading and neutrality
changes in `388d046` and the Codex directory addition in `82d5cfc`.
The native attachment list included the assigned worktree. This sample
cannot distinguish inherited context from fresh file discovery. It tests
neither a Desktop worktree handoff nor automatic skill activation (S1,
S2, S6 to S8).

The parent returned the requested marker. In two child shell checks,
`CODEX_SESSION_ID` matched the parent session. `CODEX_THREAD_ID` differed
and its SHA-256 prefix (16 hex digits) matched the receiver in the
parent's completed call records. The parent reported equal IDs in its
own shell. The child exposed a tool call ID but neither `CODEX_MODEL`
nor `VIEWSESH_AGENT_MODEL`. Record the parent and child separately and
declare missing model information before attestation. This checks one
message path and identity relationship. Trailer generation, a nested
spawn and delivery of a generated reviewer remain open (S1, S2).

## Independent CLI repeat

I reran 2882-39's unchanged disposable driver on SHA-256 repositories
with fresh homes, reviewed synthetic commands and a loopback-only
provider. All 13 older CLI launches matched the earlier records exactly.
On the newer CLI, all 36 launches and six hook inventories matched after
sorting hook receipts within each case. Twelve cases differed in receipt
order. Keep multiplicity and compare event order separately (S4).

- The older build retained the root guide under explicit project distrust.
  The newer build omitted it. Both delivered a nested skill body on
  explicit activation and the edited guide in a linked checkout.
- On the newer build, the linked case used main checkout hook declarations
  in the linked directory. The child lost the active skill body. Forced
  compaction lost it too, while the low-usage control kept it.
- Three role cases on that build returned matching child results. The
  malformed role produced no child receipt despite a completed parent
  turn and exit zero. Nested sandbox failure left ordinary shell effects
  unverified. These synthetic trials establish no hosted behaviour,
  usage, cost or Desktop hook effects.

## Retest

For v0.0 the harness engineering owner under #216 can repeat the
[RFC-0023 checks](../../rfcs/0023-harness-codex.md#artifact-delivery)
on a fresh, isolated Desktop project at the intended revision. Compare
root, nested and linked starts with distinct markers. Check skill bodies
after activation, delegation and compaction. Pair each generated role,
profile, area rule, hook and permission check with a removed or unrelated
control. Match receipts and actual effects. Repeat the same task with
and without each artifact under the approved model profile. This mission
started no new Desktop chat. Until those checks pass, read missing files
directly, verify the checkout and run repository checks independently.
Stop dependent work when isolation or a required control is unavailable.

## Sources

- S1. Repository `AGENTS.md` at `8533159`, `388d046` and `82d5cfc`,
  `rfcs/0023-harness-codex.md` at `6ffea56`. Compare
  `git diff 8533159 82d5cfc -- AGENTS.md` (2026-12-15 21:34 UTC).
- S2. Desktop child observations, 2026-12-15 21:31–21:34 UTC.
  Pre-read inventory, native `list_attachments`, `send_message` round
  trip, `node -p` comparisons of environment values and parent-side
  confirmation of receiver equality by digest prefix. Only the match
  results are reported here.
- S3. Local `sw_vers`, `uname -m`, `plutil -p` on each bundle's
  `Contents/Info.plist`, `ps -o pid,ppid,comm`, `lsappinfo info` by PID,
  `lsof -d txt` and `stat -f %i` on the app and CLI, 2026-12-15
  21:32–21:33 UTC. Both CLI versions came from S4's `--version` checks.
- S4. [2882-39 procedure](2882-39-codex-native.md#repeat-the-comparison)
  at `172d793`. Node 26.15.0, `node probe.ts old sha256` and
  `node probe.ts new sha256`, 2026-12-15 21:32:36–21:32:47 UTC.
  Both CLI fingerprints matched the prior run. Driver SHA-256
  `600e850912e35df51e5000c35faa5a3cf4f5273544ed9d0080d3eed12d63fdb0`.

OpenAI guides read via web page extraction on 2026-12-15. Publication
dates unknown because the pages showed none.

- S5. [ChatGPT desktop app](https://learn.chatgpt.com/docs/app)
- S6. [Worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees)
- S7. [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- S8. [Build skills](https://learn.chatgpt.com/docs/build-skills)
