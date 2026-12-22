# RFC-0007 Test plan: Agent provenance attestation

- Supplement to: [RFC-0007](../../../rfcs/0007-agent-attestation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0007)

## TC-0007-01

Core attestation, squash-merge, Antigravity adapter and PR provenance
verification matrix (`REQ-HRN-018` to `024` and `102` to `105`).

| Layer | Proves |
| --- | --- |
| Unit: each harness adapter fed recorded hook input and environment; a commit in a worktree created after the session started, and two sessions in one checkout, each get their own session's values | REQ-HRN-018, 019 |
| Property-based: generated value sets never yield an invented key, and never a path, host or email | REQ-HRN-019, 024 |
| Unit and CI over generated pull-request ranges: each trailer combination; an agent-identity commit with and without the attestation; a person's commit signed off under their own address; an allow-listed bot's commit with neither trailer; a range that excludes an older failing commit | REQ-HRN-020 to 022 |
| Unit: `squash-body` over recorded `gh pr view` output: the three stdout lines, `head` included; the subject and the commit list; a headline cut with `…` and a body starting with `…` rebuilt into the full subject, used by the commit list and by the trailer reading; trailers read from the last paragraph only, never from the subject line; a last paragraph holding a `Key:value` line with no space after the colon is no trailer block; several attestations from several harnesses, duplicates dropped, first-seen order kept; a line that differs only by trailing whitespace or a carriage return dropped as a duplicate; a key in another case carried as written; `Co-Authored-By` and `Signed-off-by` kept, other trailers and trailers outside the last paragraph not carried; with no such trailer, the first paragraph alone; two runs give identical output; property over generated pull requests: the commit list and every distinct carried trailer, no trailer line that is not in the commits | REQ-HRN-023 |
| Unit and command line over recorded `gh pr view` output: `squash-body`'s author, taken from the first `authors` entry and never a co-author: the `--author` address for agents' commits and for an agent's and a person's commits; the person's address for one person's signed-off commits and the bot's for one allow-listed bot, `--author` ignored for both; for allow-listed bot commit(s) plus one person's signed-off commits, that person's address with every distinct carried trailer preserved and `--author` ignored; a pull request with any agent commit and no `--author` exits 2 naming `--author jose@nobul.tech` and writes no file, but commits at fault are reported first; exit 1, each commit at fault named by short SHA and rule with recovery guidance and no file written, for several people (every commit), a commit with neither trailer, both trailers, the agent identity without attestation, and a person's commit signed off under another address (only the commits at fault); addresses matched in another case, a `Signed-off-by` address taken from inside `<` and `>` and none from a sign-off without them, and the bot list read from the repository's `.github/bot-authors.json` by default; `--agent-email` sets the identity for the per-commit faults; the `gh` path, driven in-process with a fake `gh`: a commit count that differs from `gh api`'s exits 3, and so does `gh` failing; a pull request that lists no commits exits 1; usage errors exit 2: no `<pr>`, an extra or non-numeric `<pr>`, no `--body-file`, an option without its value, with an empty value or given twice, an unknown option or command, while `--name=value` is accepted; exit 3 for an unreadable or malformed pull request JSON, one of the wrong shape or for another number, an unreadable or malformed bot list, and a body file that cannot be written; `--help` exits 0; tests remove the temporary directories they create | REQ-HRN-105 |
| Unit and command line over generated git repositories, with a fake `gh`: each rule of `check-commit` passes and fails; trailers read from every valid trailer-block paragraph after paragraph 0 (multi-paragraph GitHub web `COMMIT_MESSAGES` squash bodies pass even when non-trailer prose or another commit follows an earlier trailer block; subject lines and non-trailer paragraphs never yield trailers; blank and title-only bodies fail loudly for non-bot commits while allow-listed bot commits stay exempt); on exit 1, stdout prints the findings, summary and recovery action steps ("Failure recovery"); a commit with `Agent-Attestation` by another address passes with `--author-login` when GitHub resolves its author to that login, or when `--author-login` matches a `"merge_app": true` entry in `.github/bot-authors.json` and paginated `commits/<sha>/pulls` returns a merged pull request (`merged_at != null`) whose `merge_commit_sha` equals `<sha>` and whose `user.login` matches the commit author, and fails without `--author-login`, with an unrelated login, with a non-`merge_app` bot like `dependabot[bot]`, or when no merged pull request matches `<sha>`; a `gh` failure or an empty login exits 3; an agent squash commit with `Signed-off-by` passes, by the agent identity, by `--author-login` or by the App-merged pull request's author; addresses matched in another case and a `Signed-off-by` address taken from inside `<` and `>`; `--agent-email` overrides the default; the named revision is checked, not `HEAD`; usage errors (no `<rev>`, an unknown option, an option without its value or with an empty one, `--author-login` included, a `<rev>` that starts with `-`, which never reaches `git`) exit 2, and an unknown revision or a run outside a git repository 3; workflow check: the `trailers` job runs `check-commit` on a push to `main` with `contents: read`, `pull-requests: read`, `--author-login "$ACTOR"` and `GH_TOKEN` from its `env:`, and `ci-ok` needs it | REQ-HRN-102 |
| Unit: `tools/agent-hooks/src/attest/agy.ts` fed recorded `ANTIGRAVITY_*` env vars and `SessionStart` files: `cli-1.5.28` yields `agy/1.5.28`, `hub-2.39.0` yields `antigravity-app/2.39.0`; top-level session sets `role=session` and `Agent-Session=ANTIGRAVITY_CONVERSATION_ID`; subagent (`conversationId != rootConversationId`, both non-empty) sets `role=subagent`, `agent=ANTIGRAVITY_CONVERSATION_ID` and `Agent-Session=rootConversationId`; malformed or empty `ANTIGRAVITY_SOURCE_METADATA` falls back to `role=session`; `env` is `ci` when `CI` is set and `local` otherwise (overridable via `VIEWSESH_AGENT_ENV` under `self`); `modelName` with effort suffix keeps the full slug in `model` and sets `effort`, while `"auto"` is omitted; `ANTIGRAVITY_APP_DATA_DIR` and internal paths/IDs never appear in any trailer; missing/unrecognized `ANTIGRAVITY_LS_VERSION`, missing `ANTIGRAVITY_CONVERSATION_ID` or missing/unreadable session file omits only unavailable keys and marks `VIEWSESH_AGENT_*` fallbacks under `self`; absent required fields (`harness`, `model`, `Agent-Session`) fail `commit-msg` naming the missing fields and actionable recovery steps | REQ-HRN-103 |
| Unit over generated pull request bodies for `ci:pr-provenance`: a body with `Depends on: #55 (merged), #57 (merged)` (or `Depends on: none`, with or without a `-` or `*` list marker or `**` Markdown framing) and `Agent-Session: <full-uuid>` (or >=16-char opaque ID, with optional trailing parenthetical mission note) passes; a body omitting `Depends on:`, giving an empty or invalid `Depends on:`, omitting `Agent-Session:`, or supplying a 4- to 8-char truncated session ID fails and prints the instruction to edit the pull request body; allow-listed bot pull requests (REQ-BLD-055) pass without either line | REQ-HRN-104 |

## TC-0007-02

Squash delivery cases for v0.0.

Use a disposable repository with synthetic multi-commit PRs (#385).
Capture the build, OS, head, separate title and body where visible,
resulting author, distinct trailer comparison and actual validator exit.
Keep scrubbed recorded CLI tests under #376 separate from these runs.

| Route | Negative control and recovery for REQ-HRN-023, 102 and 105 |
| --- | --- |
| Native mobile | Compare the visible default with the resulting commit. For a missing or unverifiable body, warn and route to `/merge`. Reproduce a title-only failure separately in isolation. |
| Web | Preserve multiple valid trailer paragraphs with intervening prose. Delete one paragraph to test the independent set comparison. A non-bot title alone fails validation. |
| CLI | Change the head after building the body. Expect refusal, renewed checks and review, then a rebuilt body and verified squash. |
| Curated workflow | Reject an unauthorized comment and an unmet dependency before mutation. On an authorized eligible PR, verify the App author exception, complete body and resulting push jobs. |

For each failed squash, verify the
[recovery record](../../../rfcs/0007-agent-attestation.md#failure-recovery) and
unchanged history. Leave unobserved routes unverified. F-HRN-010 retains the
gap.

## TC-0007-03

Commit hook cases for v0.1.

For F-HRN-007, compare two children of one parent and a manual commit
with an observed hook invocation (#161). Check each identity, declared
value and unavailable field under REQ-HRN-018 to 022 and REQ-HRN-024.
