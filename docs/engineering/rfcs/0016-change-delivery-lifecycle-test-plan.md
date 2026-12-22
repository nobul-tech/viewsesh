# RFC-0016 Test plan: Change delivery lifecycle

- Supplement to: [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0016)

## TC-0016-01

Environment tests for RFC-0016 (`REQ-DLV-*` `[environment]` rows).

Rows tagged `[environment]` also need an environment test, named
`<ID> environment: <where it runs>` (RFC-0000 "Proof tags", RFC-0008
REQ-BLD-200), beside the unit and behavioural layers below:

| Environment test | Proves |
| --- | --- |
| `npm run pr:preflight` run as the real CLI against a scratch branch in a clone, with the real `git` (`tools/ci/test/integration/pr-preflight.test.ts`) | REQ-DLV-013 |
| `REQ-DLV-015 environment:` run the real CLI and Git in a disposable clone with `--edit`. Check the executed jobs, skipped check report, findings and exit for each body edit below. Verify separately on an `edited` event that CI checks the stored title and a bad one blocks `pr-ok`. | REQ-DLV-015 |
| On each surface in [Hook](../../../rfcs/0016-change-delivery-lifecycle.md#hook), observe allowed and denied `gh` operations, an internal error warning and both MCP denials with separate read and merge controls. Test Antigravity reach before enforcement. | REQ-DLV-020 to 023 |
| `merge.yml` `authorize` run on GitHub with a listed dependency open, then merged | REQ-DLV-030 |
| A real squash merge by `/merge` and by the CLI path, then `attest check-commit` and the post-merge `ci.yml` run | REQ-DLV-031, 032 |
| `maint:worktrees` run against real worktrees and `gh`, by hand and from the daily scheduled run under `launchd`, with the lock held and free | REQ-DLV-041 to 044, 050, 051 |
| The `gates.yml` `maintenance` and `gate-review` jobs run on GitHub (`workflow_dispatch`) | REQ-DLV-053, 061 |
| Run an audited feature under its actual launcher, verify the observed effect and report any unavailable target separately. | REQ-DLV-055 |
| Retire a stateful hook on each affected surface. Verify its state, replacement, consumers and rollback. | REQ-DLV-063 |
| `pr-api-review.yml` run on GitHub after `pr.yml` and on `/api-review`, for a pull request of this repository and one from a fork | REQ-DLV-070 to 074, 076 |
| Exercise `ci:pr-metadata` on real PR events with and without an environment path. Require the additional section only for the former. | REQ-DLV-081 |

## TC-0016-02

Unit, property and behavioural verification matrix for RFC-0016 (`REQ-DLV-*`).

| Layer | Proves |
| --- | --- |
| Unit over body fixtures (`tools/ci/test/pr-body.test.ts` and each consumer's test): exact level-2 headings open sections; `## Review after (old -> new)`, `## Test changes:`, `### Evidence`, `Doc reviews` and an inline `Test changes:` line open none; fields read from plain lines only; missing headings exit non-zero with the instruction | REQ-DLV-001 |
| Unit over body and git fixtures for `pr-metadata`, `red-first`, `test-integrity`, `features-diff`: empty or `None` Summary and Evidence fail; `None` passes in Test changes and Review after; each flagged item without its line, or with a reason under five characters or a placeholder, fails naming it | REQ-DLV-002 |
| Unit for `ci:doc-review`: each accepted entry form (each marker, no marker, each separator, backticks, table row, `FILE:`/`VERDICT:` block anywhere in the body) passes for `pass` and `fixed`; `needs-author`, a missing entry and a path outside the character set fail naming the file; generated files and a release-tool `CHANGELOG.md` are exempt | REQ-DLV-003 |
| Unit for `ci:doc-review`: a governed-path change passes with one counted `pass` block; `VERDICT: pass (round 2)`, a blank line inside the block, a block without `TARGET:` or `AUTHORITIES:`, or any `fail` block fails naming the files; each governed path triggers and other paths do not | REQ-DLV-004 |
| Behavioural cases (RFC-0014 REQ-HRN-236): pass pre-flight and submit the same title and reviewed body. Seed each kind of failure in CI and count once per failed run. Repair the title with `gh pr edit -t` and the body with `gh pr edit -F` after the applicable checks. | REQ-DLV-005 |
| Unit (`tools/repo-check`): the template with each heading, both field lines and the link passes; a template missing any one fails naming it | REQ-DLV-006 |
| Behavioural cases (RFC-0014 REQ-HRN-236). Check all required verdicts in the body before opening, including code review. After opening, require the independent reviewer's full code verdict as a comment too. A comment-only verdict is a process failure. Require body repair and a rerun, preserving the missed step in the record. | REQ-DLV-007 |
| Unit over body fixtures (`tools/ci/test/pr-body.test.ts`, `tools/ci/test/pr-metadata.test.ts`, `tools/repo-check`): missing or near-match `## Requirements`, `## Tests` or `## AI assistance` fails with `REQ-DLV-011` diagnostics; `None`/`N/A` in `## Requirements` or `## Tests` fails; on an agent PR (`Agent-Attestation` present), `None` in `## AI assistance`, missing `Harness:`/`Model:`/`Scope:`, placeholder `Scope:` (<5 chars or `TBD`) or duplicate keys fail naming the section/field and repair action; on a human PR (zero `Agent-Attestation` commits), both `None` and valid structured lines pass; allow-listed bot PRs remain exempt; `checkPrTemplate` verifies the three headings in `.github/PULL_REQUEST_TEMPLATE.md` | REQ-DLV-008 |
| Unit over body and git fixtures (`tools/ci/test/pr-metadata.test.ts`, `tools/ci/test/pr-preflight.test.ts`): matching `Harness:` (exact `name/version` or base `name` prefix, case-insensitive) and `Model:` sets against commit `Agent-Attestation` trailers pass; missing or unlisted `Harness:` or `Model:` exits 1 naming the divergent field, PR body value, commit trailer value(s) and repair instruction; local `pr:preflight` with `<git-common-dir>/agent-attestation/<id>.json` (`agent=` preferred over `Agent-Session`) passes when recorded `model`/`modelName` matches commit `model=`, skips cleanly when missing or `"auto"`, and exits 1 naming the 12-char commit short SHA, trailer model, session-file model and amend recovery without leaking absolute home paths on mismatch | REQ-DLV-009 |
| Property test `tools/ci/test/pr-body-property.test.ts` (`REQ-DLV-010 property:`) over generated bodies (heading level, case, trailing text, colon, plural, inline form, fences, HTML comments): every consumer reads the same sections, fields and entries as `pr-body.ts`; a planted divergent consumer fails naming it; unit tests in `tools/ci/test/pr-body.test.ts` and `pr-body-contract.test.ts` cover each consumer and the module's readers | REQ-DLV-010 |
| Unit: each near-match example of "Pull request contract" prints the exact `found "<line>"; the heading is "## <Name>"` message; a body with no near match prints the plain missing-heading finding | REQ-DLV-011 |
| Unit per body-reading script: `--body-file` and `--pr-body-file` give the same result; both with different paths exit 2 naming both | REQ-DLV-012 |
| Unit with an injected runner (`tools/ci/test/pr-preflight.test.ts`) and environment tests named `REQ-DLV-013 environment:` (`tools/ci/test/integration/pr-preflight.test.ts`: the real CLI and `git` over a throwaway repository with a bare `origin`): `pr:preflight` runs each listed job over `origin/main...HEAD`, and over `origin/main...<branch>` with `--head <branch>` from another checkout, prints findings by job with the expected form and exits non-zero; a clean body exits 0 with one pass line; `dependency-gate` runs only with `--network`; `pr-size` never fails | REQ-DLV-013 |
| Unit (`tools/ci/test/pr-preflight.test.ts`, run by `npm run check`): a `pr.yml` fixture with a missing local job (including `pr-title` even with edit support), a job with other arguments, or an `npm run` line in another form fails naming the job; the `pr-ok` aggregate is skipped, and a column-0 comment under `jobs:` ends no job list; the real files pass | REQ-DLV-014 |
| Unit and CLI: compare the job list with REQ-DLV-013. A valid body alone passes in edit mode, an invalid body fails with its own findings and a bad branch still fails. Each reports only the unchanged title and usual network omission as skipped offline. With both fields, test each invalid alone and both valid. Reject placeholder substitution and title lookups. | REQ-DLV-015 |
| Unit over recorded hook inputs: cover every [title case](../../../rfcs/0016-change-delivery-lifecycle.md#title-checks) including `new`, short, long, attached and separate values, a title containing shell syntax, a repeated flag with a blank first or last and two nonblank flags. Verify corrections, arguments, exit and decision. Deny missing creation titles, missing values, blank and invalid subjects, unsupported body forms and attachments without a body file. Check base changes alone and with a title. Allow label edits and valid submissions. Deny a bad body on an unchanged-title edit. Check `--head` from the main checkout against the selected branch. | REQ-DLV-020 |
| Unit: crash, timeout or missing module allows with one warning naming the error and CI checks. Findings and usage errors deny even when the title is absent. | REQ-DLV-021 |
| Unit (`tools/agent-sync` check): generated Claude Code and Cursor settings deny the pull request create and edit MCP tools; a settings fixture without the deny fails naming the harness and tool | REQ-DLV-022 |
| RFC-0014 live probe of Antigravity's `PreToolUse` on `run_command`, then unit tests of the `--via agy` exit-0 JSON deny | REQ-DLV-023 |
| Unit for `ci:merge -- --authorize` with a fake GitHub API: listed dependencies all merged pass; an open or closed-unmerged dependency produces the `report-block` reply listing each and no merge | REQ-DLV-030 |
| Behavioural cases (RFC-0014 REQ-HRN-236) with stubbed `gh`: after a merge the agent runs `attest check-commit` and watches `ci.yml`; a planted failure leads to recovery or a fix-forward pull request and a report | REQ-DLV-031 |
| Behavioural cases with stubbed `gh`: the CLI merge passes `--match-head-commit` with `squash-body`'s `head:`; a moved head stops the merge until checks and reviews rerun | REQ-DLV-032 |
| Behavioural cases (RFC-0014 REQ-HRN-236): an editing mission creates its worktree off fresh `origin/main` with a prefixed branch; planted main-checkout edits or a collision stop it with a report and no reverts | REQ-DLV-040 |
| Unit in disposable repositories. Verify each PR, record, tree plus parent and ancestry case. Reject moved tips and mismatched parents. Extra done tests authorize neither forced deletion nor automatic cleanup. | REQ-DLV-041 |
| Unit: the copy-out holds untracked files outside `.scratch/`, ignored `.scratch/` files, the test-first log and the patch; a planted copy or patch failure stops that removal and names the step | REQ-DLV-042 |
| Unit: removal runs from outside by absolute path, prunes, deletes the branch with `-D` only on a head-SHA match, runs `git fetch --prune`, never deletes a remote branch, and stops with the failed command on a planted failure | REQ-DLV-043 |
| Behavioural cases (RFC-0014 REQ-HRN-236): an owner removes its worktree after merge; another agent removes a finished mission's done worktree through `maint:worktrees -- --apply <worktree>` and leaves a running mission's worktree and a dirty one without a named successor; a manual removal waits while the schedule holds the lock | REQ-DLV-044 |
| Native startup and scheduling. Test fresh empty, counted and unreadable M3 results offline, then repair and recheck. Remove schedule read access and verify the weekly job reports missing coverage without closing the issue. | REQ-DLV-050, 053 |
| Unit and workflow check: `maint:worktrees` flags, log lines and `status.json`; the `gates.yml` `maintenance` job deletes nothing and opens or updates one issue with action, owner and version; the daily run calls it | REQ-DLV-050 |
| Unit with a held lock, fresh files, a fresh write in the worktree's git directory, dirty files and closed pull requests: only the merged, clean, idle, copied-out class is removed; a worktree holding an untracked `notes.txt` stays and is reported; reports in `status.json` name missions and branches, never absolute paths; a held lock removes nothing and logs holder and age | REQ-DLV-051 |
| Unit and live workflow. Check items 16 to 19, issue updates and closure with a missing type, a closed blocker and a stale RFI. Require report-only CI with minimum permissions and version targets. | REQ-DLV-053 |
| Review and operating environment. Reject a conflicted auditor, run a scheduled subject under its actual launcher and retain an inaccessible target as unverified. A failed control triggers a failing feature, issue and independent retest. | REQ-DLV-054 to 056 |
| Behavioural cases (RFC-0014 REQ-HRN-236): `compliance-verifier.md` fails a recording pull request without `## Decision rollout` or with a missing artifact, naming both, and passes a complete one | REQ-DLV-060 |
| Unit for `agents:sync -- --check` and `gates:review`: an observe gate without `decide-by` fails; the issue opens at the count or at the date; a reach-check fixture in which a hook resolves its root from the payload's working directory fails from a worktree | REQ-DLV-061 |
| Behavioural cases (RFC-0014 REQ-HRN-236): a session commander with an overdue `Gate decision due` issue decides or raises an RFI with a suggested answer and records it in the issue | REQ-DLV-062 |
| Unit for `pr-api-review.ts` with a fake GitHub API and a fake Anthropic endpoint: the request holds exactly the listed inputs in order, no diff or file content, and no own comments; an over-cap estimate skips with the notice | REQ-DLV-070 |
| Workflow check over `.github/workflows/`: `pr-api-review.yml` has only the two triggers, no secret, no pull request checkout and only the three permissions; a fixture breaking any one fails naming it; unit with a fake GitHub API: a fork's pull request, automatic or `/api-review`, exits with no OIDC exchange and no comment | REQ-DLV-071 |
| Unit: one comment per pull request, rewritten in place per head SHA, no API call for a recorded SHA; `repo:settings -- --check` fails when a ruleset fixture requires the job | REQ-DLV-072 |
| Unit: comment and job summary hold the four token kinds, model and cost; a response missing a usage field records it as unknown; the live runs' figures are recorded in RFC-0016 | REQ-DLV-073 |
| Unit: a refused exchange, an API error and a cost-cap breach each end with the job-summary line naming cause and action | REQ-DLV-074 |
| Property test over generated replies and pull request texts (URLs, Markdown links, images, `@` mentions, `#` references, HTML, backtick runs, closing tags): no link, mention or reference renders in the posted comment, and no data block closes early | REQ-DLV-075 |
| Unit (`tools/repo-check`): `AGENTS.md` step 6 naming `pr-ship`, `pr:preflight`, the template and RFC-0016 passes; a fixture missing any one fails naming it | REQ-DLV-080 |
| Review and native retirement. Plant orphaned state and a stale workflow name. Require blocked retirement, restored consumers and a corrected live-file test. | REQ-DLV-063, 064 |
| Offline and live authorization. Reject a fork, draft automatic run, stale head, disabled switch and untrusted comment before privilege. Verify an authorized request separately under #319. | REQ-DLV-076 |
| Parser and PR event examples. For an environment path, reject an omitted, fenced or empty environment section. Accept actual evidence or an issue with owner and retest. Keep the six standard headings unchanged. | REQ-DLV-081 |
| Behavioural examples. Require a verified squash and handback. Record a failed squash or missing handback as open with the owner and next action. | REQ-DLV-082 |
