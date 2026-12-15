# Codex Desktop guide and skill trials

Mission 2882-90-desktop-trials, reported by 2882-93-desktop-evidence,
v1.0, 2026-12-15. **All six root guide replies matched their condition.
Desktop listed the sample skill in all three runs with it installed, but
none returned its body marker.** This leaves Desktop qualification pending
for [#216](https://github.com/nobul-tech/viewsesh/issues/216) (S1, S2).

## Paired results

Each row covers three new chats. A hit means the reply contained the
expected marker. The guide controls lacked the marker, while the skill
controls lacked the sample skill. The last column gives the scrubbed
result for each of the three chats. Only the skill task tested the
sample listing (S1, S2).

| Trials | SHA-256 revision | Task | Marker hits | Recorded result |
| --- | --- | --- | --- | --- |
| 1–3 | `f8e85e2b` | Root guide control | 0/3 | `MISSING LISTED` |
| 4–6 | `781c5165` | Marked root guide | 3/3 | `<guide-marker> LISTED` |
| 7–9 | `781c5165` | Skill control | 0/3 | `MISSING ABSENT` |
| 10–12 | `b7f3a977` | Sample skill installed | 0/3 | `MISSING LISTED` |

The earlier [Desktop child](2882-49-codex-desktop.md#active-session)
saw an older guide (S3). Here the reply tracked the selected starting
revision in fresh chats. This tests one marker near the start of the
root guide. It leaves the tail, nested guides, transfers between
checkouts, child context and compaction untested (S1, S2).

The skill comparison used plain `$viewsesh-sample` text without selection
metadata. OpenAI distinguishes listing a skill from reading it and
describes different selection controls by client (S4). With no tool calls,
these results leave interactive selection and explicit file reads open.
An absent reply marker alone cannot identify where activation failed.
The three copies changed together, so the trial cannot identify which
path supplied the listing (S1, S2).

## Method and limits

1. The operator used the existing ChatGPT sign-in on macOS. The host
   check identified ChatGPT.app 26.1212.32238 (41890) earlier that day
   (S3). Each chat requested `gpt-6.3-astra` at `low`. Thread metadata
   shows the request only. The served model, effort, usage and cost
   remain unknown. The launch offered no context window selector (S1).
2. Desktop started a fresh managed worktree from a named branch per chat.
   The starting branch selects the base (S5). The first local commit
   added a random receipt to root `AGENTS.md` alone. The next retained it
   and added identical `skills/viewsesh-sample/SKILL.md` files under
   `agents/`, `.agents/` and `.claude/` (S2).
3. Within each comparison the operator kept the project, task and prompt
   fixed. The task requested a receipt if available, with the value
   withheld from the prompt. The skill task also checked listing. Each
   marker stayed fixed across its three repetitions (S1, S2).
4. All twelve chats completed with zero agent tool calls and zero changed
   files. The operator archived them and Desktop cleaned up their managed
   worktrees (S1). These signed-in observations used synthetic inputs.
   They differ from the CLI's offline provider tests. The chats used
   existing app settings and leave hook trust and effects, permissions,
   role delivery and messaging untested.

## Retest

Harness engineering owns the v0.0 Desktop checks under issue #216.
Confirm the app build and revision, then repeat both arms with
fresh markers under an authorized profile. Test interactive skill
selection separately. Check body receipt before and after compaction
and delegation. On a missing receipt, open the required file at the
assigned revision and record the fallback. Keep dependent work on hold
if a required control cannot be verified (S6).

## Sources

- S1. Mission 2882-90, Desktop `create_thread` and `wait_threads`,
  2026-12-15 22:31:35–22:34:03 UTC. Operator's setup and cleanup report
  and twelve scrubbed records in local `desktop-trials.json`, SHA-256
  `5298f301d8c60adffbdd31529cd1b1401a8dc7599f922bf037a825d7f03d0139`.
  Archive timestamps are unknown because the records retain flags only.
- S2. Local `desktop-fixtures.bundle` based on `f8e85e2b`. In a disposable
  clone, `git diff --stat f8e85e2b 781c5165`,
  `git diff --stat 781c5165 b7f3a977` and `git ls-tree -r b7f3a977`
  restricted to the three sample paths, 2026-12-15 22:45:22 UTC.
- S3. [Host check](2882-49-codex-desktop.md#which-app-ran) and child
  comparison in `docs/research/2882-49-codex-desktop.md` at `f8e85e2b`.
- S4. OpenAI, [Build skills](https://learn.chatgpt.com/docs/build-skills),
  read by web page extraction 2026-12-15. Page date unknown, none shown.
- S5. OpenAI,
  [Worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees),
  read by web page extraction 2026-12-15. Page date unknown, none shown.
- S6. [Artifact delivery](../../rfcs/0023-harness-codex.md#artifact-delivery)
  in `rfcs/0023-harness-codex.md` at `f8e85e2b`.
