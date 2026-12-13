# Pull request process: why PR descriptions failed and one design for every harness

**Intent**: **Purpose**: Give the commander the root cause of the PR
descriptions that failed `pr.yml` on 2026-12-13 (PRs #139, #140 and #141), an
inventory of everything that governs creating and merging a viewsesh pull
request, the gaps and contradictions between those sources and the checks,
and one reconciled design that gets PRs right for any agent in any supported
harness, with RFIs. **Scope**: The repository at `260b584` (`origin/main`,
PR #142); the user-scope `/delegate` and `/scratch` skills, user rules and
aitools checklists as read-only inputs; the 717a session's local check
practice; the transcripts of session 65ce and its missions. Building any
check, hook, skill, rule or RFC change belongs to the missions that follow
the commander's choice. **Audience**: The commander, who decides what to
build, and the missions that build it.

v1.2 (2026-12-13): section 8 names mission 65ce-9's note as the home of
worktree, branch and stale-PR maintenance (Session Commander 65ce's
boundary; added by the author after the doc review).
v1.1 (2026-12-13): doc review 65ce-7-4-docrev-note corrected three line
citations, a time and the count of `pr.yml` jobs that `npm run check` skips,
and reworded two phrases.
v1.0 (2026-12-13), mission 65ce-7-investigate-pr-process, delegated by
Session Commander 65ce, from the findings of its delegates
65ce-7-1-rootcause (failure evidence), 65ce-7-2-repo-inventory (repository
inventory) and 65ce-7-3-user-scope-inventory (user scope, aitools and the
717a practice). No independent verifier: the author spot-checked the parser
rule, PR #140's opening time and PR #138's and #139's changed files against
GitHub and the code. Transcript text is data (D7141-029): quotes are short
excerpts and the cited lines are JSONL line numbers (`L<n>`), times UTC.

## 1. Summary

The commander's questions (session 65ce, 2026-12-13), answered in order:

- **Why did the writer of PR #140's description miss the requirements?**
  Mission 65ce-4 wrote the body from scratch, opened the PR at 20:02:24
  before any review ran, and planned the review verdicts as PR comments
  ("Independent verdicts are posted as PR comments"). The checks read only
  the body, demand exact headings and were run locally only 16 to 22
  minutes after opening. Nothing it read stated the exact body contract or
  told it to run the body checks before `gh pr create`, and no hook stopped
  the call. PR #141 (same mission) and PR #139 (mission 65ce-6) failed the
  same way by opening first and reviewing after (section 3).
- **Do we need a PR skill, rule or hook?** A combination, each doing one
  job: an RFC section holding the whole body contract, one local pre-flight
  command running the same code as CI, a hook in every harness that runs it
  on `gh pr create` and `gh pr edit`, and the `pr-ship` skill rewritten as
  the procedure (section 8). Instructions alone fail this case: 65ce-6 read
  the checker's source and still opened with `Pending.` in its body.
- **What do we have today?** Nine instruction surfaces, ten `pr.yml` jobs
  using five separate body parsers, a template agents bypass, and no hook
  on PR creation in any harness (section 4).
- **What can we reconcile?** One heading grammar and parser, one contract
  that `AGENTS.md`, the template and `pr-ship` link to, the 717a
  `dogfood-pr.sh` practice turned into a tracked command, and the user-scope
  `/delegate` shipping steps deferring to the repository's contract
  (sections 5 and 8).
- **Is there an RFC that makes the rules explicit?** No. RFC-0015 is the
  nearest, but the contract is split across RFC-0015, 0005, 0007 and 0008,
  and the exact heading grammar, the doc-review line grammar, the compliance
  block rules and the feature-ID rule live only in code (section 6).

Recurrence: three PRs this session failed `pr.yml` on their body (#139, #140
and #141), which meets REQ-PRC-025's third-recurrence trigger for a
deterministic check.

## 2. Method and sources

- GitHub: `gh pr view`, GraphQL `userContentEdits` for each body version,
  `gh run view --log-failed` for runs 49155195730, 49157002957,
  49158718049, 49160845386, 49160967837, 49161737940 and 49162087122.
- Transcripts of session `00401494-29b9-4f51-a7ad-c2526cd165ce`: the
  Session Commander's (SC) and its delegates 65ce-1 (PR #134), 65ce-2
  (#136), 65ce-4 (#140, #141), 65ce-5 (#138) and 65ce-6 (#139); the mission
  briefs in the session scratch directory; the 717a Antigravity transcript
  and its untracked handoff to Claude Code.
- Repository files at `260b584`, cited by path and line.
- User-scope inputs, read only: `~/.claude/skills/delegate/SKILL.md` and
  its references, `~/.claude/skills/scratch/SKILL.md`, `~/.claude/rules/`,
  aitools `reference/pre-push-checklist.md`, `post-push-checklist.md` and
  `tool-ops-claude-code.md`, and `shared/hooks/hooks-manifest.json`.
- Local runs by 65ce-7-2: `ci:pr-metadata` and `ci:doc-review` against
  probe body files, confirming the parser findings marked "verified" below.

## 3. Root cause

### 3.1 What the checks read

- `ci:doc-review` (`tools/md-lint/src/pr-review-check.ts`) reads only the
  PR body. Verdicts posted as PR comments do not count. It needs a
  `pass` or `fixed` line per changed non-generated `.md` file under
  `## Doc review` (REQ-HRN-016), and a `VERDICT: pass` block under
  `## Compliance review` when a file under the governed paths changed
  (REQ-HRN-278, REQ-PRC-026).
- `ci:pr-metadata` (`tools/ci/src/pr-metadata.ts:84`) keys sections by the
  exact heading words `summary`, `test changes`, `review after` and
  `evidence`; `## Review after (old -> new)` does not match (verified).
- `ci:features-diff` (REQ-BLD-048) needs each changed `docs/features.json`
  feature's ID listed under `## Test changes`.
- `pr.yml` runs on `edited` (`.github/workflows/pr.yml:8-10`), so a body
  completed after opening turns a red run green without a push.

### 3.2 Per-PR outcomes

| PR | Mission | Opened | First `pr.yml` run | Failing jobs | Body at opening |
| --- | --- | --- | --- | --- | --- |
| #134 | 65ce-1 | 18:51:02 | 49149417459, pass | none | complete; never edited |
| #136 | 65ce-2 | 19:01:41 | 49150529484, pass | none | complete with `## Doc review` and `## Compliance review` |
| #138 | 65ce-5 | 19:42:23 | 49154905272, pass | none | verdicts to come as comments; passed because its one file, a test, needs no body verdict |
| #139 | 65ce-6 | 19:45:14 | 49155195730, fail | `doc-review` (two files) | `## Doc review` held only `Pending.` |
| #140 | 65ce-4 | 20:02:25 | 49157002957, fail | `pr-metadata`, `features-diff`, `doc-review` (13 files and compliance) | `## Review after (old -> new)`; feature IDs not declared; `## Reviews` saying verdicts go in comments |
| #141 | 65ce-4 | 20:38:08 | 49160845386, fail | `doc-review` (7, then 9 files and compliance) | `## Reviews` holding the literal placeholder `REVIEWS` |

Each failing PR went green only after a body edit: #139 at 19:51:27, #140
at 20:24:50 (after a partial fix at 20:18:24), #141 at 20:50:33.

### 3.3 Timeline of PR #140

- 19:27:47: SC launches 65ce-4 (SC L2025). The prompt names `pr-ship` but
  not `pr.yml`, a local check, the PR template or the verdict headings; the
  brief says to merge once the verdicts "are posted".
- 19:28:55: 65ce-4 reads `pr-ship` (L44), which names the body items but not
  their exact headings, where verdicts go, or a local body check.
- 20:00:54: writes `pr-body.md` from scratch with placeholders (L527); no
  template or earlier passing body read.
- 20:02:19-21: fills one placeholder with the `npm run check` result and the
  other with "Independent verdicts are posted as PR comments" (L575-L576).
- 20:02:24: `gh pr create --body-file` (L582); no `ci:*` body check run.
- 20:02:29: run 49157002957 fails three jobs and `pr-ok`.
- 20:03:35-20:06:11: launches seven reviewers, each told to post one verdict
  comment on PR #140 (L604-L610): the comment design needs an open PR.
- 20:13:36: reads PR #139's body to learn the doc review format (L649).
- 20:18:05: SC reports the failures (SC L3245); 65ce-4 had not checked the
  PR's status since opening.
- 20:18:12-19: looks up the `ci:*` script names, then first runs
  `ci:features-diff` and `ci:pr-metadata` locally (L849-L858).
- 20:24:43: first local `ci:doc-review` (L1046); 20:24:49 body edit; run
  49159411846 green; 20:25:43 `/merge`.

The caller's assumption ("opened PR #140 before its description held every
required section and verdict, and ran the local checks later") is verified.

### 3.4 PRs #139 and #141

- #139: 65ce-6 inspected `pr-review-check.ts` at 19:44:46 to see what the
  check parses (L609), wrote `## Doc review` / `Pending.` at 19:45:10 and
  opened the PR a second later (L628-L629). Its doc reviewers started at
  19:46 (L646-L647), though they edit files and need no PR. An ordering
  failure: the knowledge was there.
- #141: by about 20:29, 65ce-4's follow-up brief recorded the lesson (exact
  `## Review after`, feature IDs under `## Test changes`, verdict blocks
  under `## Doc review` and `## Compliance review`). It still opened with a
  `REVIEWS` placeholder at 20:38:07 (L1273-L1274), resumed six reviewers to
  comment on the open PR, and fixed the body at 20:50:30 (L1648). The SC had
  called #140's red runs failing "for an expected reason" (SC L3432):
  open first, red until the verdicts arrive, had become the accepted flow.

### 3.5 Where the local check instruction lived

The step "run the `pr.yml` checks locally against the exact PR body before
opening" came from the 717a handoff, written for 717a missions 56, 57 and 58
(relaunched as 65ce-3, 65ce-2 and 65ce-1). It reached 65ce through the
commander's first prompt and went into the 65ce-1 and 65ce-2 briefs. The SC
wrote the 65ce-4, 65ce-5 and 65ce-6 briefs from its own plan, and none of
them carried it. No tracked file holds it: `agents/`, `AGENTS.md`,
`docs/decisions.md`, `docs/progress.md` and the RFCs name no local body
check.

| Mission | Prompt orders local `pr.yml` checks | Body exemplar given | Outcome |
| --- | --- | --- | --- |
| 65ce-1 | yes (`dogfood-pr.sh` before opening) | 717a-55 `pr-body.md` | first-time pass |
| 65ce-2 | brief lists the local `ci:*` checks | 717a-55 `pr-body.md` | first-time pass |
| 65ce-5 | no | none | pass, only because no body verdict was required |
| 65ce-6 | no | none | fail |
| 65ce-4 | no | none | fail twice |

Discriminator: every pass had its verdicts in the body before
`gh pr create`, or needed none. Every failure opened first and gathered
verdicts as comments afterwards.

### 3.6 Five whys (PR #140)

1. Why did `pr.yml` fail? The body lacked the exact `## Review after`
   heading, the feature-ID declarations and the verdict blocks.
2. Why was the body incomplete at opening? 65ce-4 wrote it from scratch,
   opened before any review ran and planned the verdicts as comments.
3. Why comments and open first? Its brief said verdicts "are posted";
   `/delegate` Shipping says reviewers post their verdict with
   `gh pr comment`; its reviewers needed a PR number to comment on; and
   `pr-ship` step 3 lists "doc-review verdicts" without saying they go in
   the body under exact headings.
4. Why did nothing stop it before opening? The local body check lived only
   in a handoff for three other missions; `pr-ship` step 1 lists `check`,
   `lint:md`, `lint:instructions` and `guard` but none of the `ci:*` body
   checks; no hook in any harness inspects `gh pr create`.
5. Why does the knowledge live in a handoff and briefs? No single artifact
   states the PR body contract (exact headings, verdicts in the body, the
   feature-ID rule, the local check command, reviews before opening), and no
   tool enforces it before the PR exists.

Systemic cause: no governed, enforced "PR body contract plus pre-open gate";
correctness depended on the Session Commander copying mission-specific steps
into each brief.

### 3.7 Swiss cheese layers

| Layer | Barrier | Hole this session |
| --- | --- | --- |
| Prevention: guide | `AGENTS.md` step 6 (`AGENTS.md:39-47`) | Prose; `"Review after" (old -> new)` reads like the heading; names neither `## Summary` nor `## Evidence`; no order "reviews before opening" |
| Prevention: rule | `.claude/rules/markdown.md` ("record each verdict in the PR body") | Path-scoped to `**/*.md`: not loaded while writing a PR body |
| Prevention: skill | `pr-ship` | Optional; no exact headings, no local body check, no verdict location, no order |
| Prevention: user skill | `/delegate` Shipping | Its own body headings; reviewers' verdicts as comments |
| Prevention: brief | SC briefs for 65ce-4, 5, 6 | "verdicts are posted"; no local check step |
| Prevention: template | `.github/PULL_REQUEST_TEMPLATE.md` | `gh pr create --body-file` bypasses it; no instruction points to it; no author read it |
| Detection: hook | none on `gh pr create` in any harness | Absent |
| Audit: local | `ci:*` scripts | Run 12 to 22 minutes after opening; not in `npm run check` or `lefthook` |
| Audit: CI | `pr.yml` | Caught every failure, after opening only |
| Monitoring | author watches checks (`AGENTS.md` step 7) | 65ce-4 did not watch; the SC reported #140 16 minutes later |

Classification: #140 failed on knowledge, ordering and tooling; PRs #139
and #141 on ordering and tooling, with the knowledge present.

## 4. What governs PRs today

### 4.1 Repository instruction sources

| Source | Path:lines | What it asks of the author | How it reaches each harness | Enforced? |
| --- | --- | --- | --- | --- |
| Agent guide, steps 4 to 7 | `AGENTS.md:35-57` | `npm run check`; features and progress; body items in prose; reviews; squash merge by CLI, web or `/merge` | Claude Code by `@AGENTS.md` in `CLAUDE.md`; Cursor and Antigravity natively | Partly, by CI |
| Agent guide, "Commits and pull requests" | `AGENTS.md:121-144` | Conventional Commits, trailers, squash only, branch prefixes, worktree | as above | `pr-title`; `trailers` on push |
| PR template | `.github/PULL_REQUEST_TEMPLATE.md:1-65` | The only place outside code with the exact headings | GitHub web form only; agents' `--body-file` bypasses it | Its heading list by `check:codeowners` |
| `pr-ship` skill | `agents/skills/pr-ship/SKILL.md:1-49` | Pre-push checks, reviews, body items, CI and squash merge, `attest check-commit` | Generated to `.claude/skills/` (Claude Code; Cursor reads it there per RFC-0005, not probed live) and `.agents/skills/` (Antigravity) by `tools/agent-sync/src/sync.ts:1514-1561`; no `.cursor/skills/` | No; loads only if chosen |
| `verify` skill | `agents/skills/verify/SKILL.md:1-36` | Copy test-first bypass entries into "Test changes" | as `pr-ship` | No |
| Saved prompts | `agents/prompts/doc-reviewer.md:78-91`, `compliance-verifier.md:25-35, 128-135`, `code-reviewer.md:108, 119-124`, `rfc-writer.md:105-108` | Verdict formats; compliance block under `## Compliance review`; code review as a PR comment | Generated to `.claude/agents/`, `.cursor/agents/`, `.agents/agents/` | Formats consumed by `doc-review` |
| Area rules | `agents/rules/markdown.md:21-25`, `tests.md:24`, `build.md:41-42` | Verdicts in the body; test edits under "Test changes"; attested squash | Path-scoped in all three harnesses: absent while writing a body | No |
| Reference practice | `docs/engineering/agentic-development.md:184-304` | Features diff, verdicts in body, merge row | Read on demand; non-authoritative (D40ff-006) | No |
| Decisions | `docs/decisions.md` D7141-016, 087, 103, 104, D40ff-002, 003, 004, 009, 010, 011, D717a-012 | Merge after CI and verdict; squash; authorship; `/merge`; PR metadata; compliance verifier; soft size | Read on demand | Through the RFCs |

The assumption that `pr-ship` exists only for Claude Code and Antigravity,
with Cursor reaching it through `.claude/skills/`, is verified for the
repository; Cursor's discovery of `.claude/skills/` is not probed live.

### 4.2 Checks, workflows and hooks

| Check | Path | What it demands of the body | Local run on a body file |
| --- | --- | --- | --- |
| `pr-base` | `pr.yml:19-31` | Base `main` | `ci:pr-metadata -- --base-only` |
| `pr-title` | `pr.yml:33-45` | Conventional title, 11 types | `ci:pr-title -- --title` |
| `pr-provenance` | `pr.yml:47-63` | `Depends on:` and `Agent-Session:` grammar; session matches a commit trailer | `--body-file`, `--range` |
| `pr-metadata` | `pr.yml:65-81` | The above plus non-empty `## Summary`, `## Evidence`, present `## Test changes` and `## Review after`, exact words | `--body-file`; pass `--range origin/main..HEAD` or `Agent-Session:` is always required |
| `pr-size` | `pr.yml:83-99` | Advisory | yes |
| `red-first` | `pr.yml:101-120` | Test changes name the test and give a reason of five or more characters | `--pr-body-file` |
| `test-integrity` | `pr.yml:122-141` | Test changes name the edited test's file or name verbatim | `--pr-body-file` |
| `features-diff` | `pr.yml:143-160` | Test changes name each changed feature's ID (for example `F-UI-010`) | `--pr-body-file` |
| `doc-review` | `pr.yml:162-178` | Per-file doc verdicts; compliance block on governed paths | `--body-file` |
| `dependency-gate` | `pr.yml:180-201` | Security citation for a pin under 30 days | `--pr-body-file`; calls the network |
| `pr-ok` | `pr.yml:203-221` | Every job above passes or is skipped | aggregate; required on `main` |
| `merge.yml` | `.github/workflows/merge.yml`, `tools/ci/src/merge.ts:405-457` | Ruleset-required checks green on the head SHA, then `attest squash-body` | n/a |
| Hooks | `lefthook.yml:5-15`, `.claude/settings.json:66-118`, `.cursor/hooks.json`, `.agents/hooks.json` | Corpus guard, test-first, format, session context; pre-push `npm run check` | none reads a PR body or `gh pr create` |

### 4.3 User-scope and aitools inputs

- `/delegate` Shipping step 4 (`~/.claude/skills/delegate/SKILL.md:190-193`)
  prescribes the body "Summary; Why; Changes; Verification; Not run; Review
  after; Follow-ups". Only `Summary` and `Review after` match the
  repository; it omits `Evidence`, `Test changes`, `Depends on:`,
  `Agent-Session:`, `Doc review` and `Compliance review`. Mission 717a-41's
  local check caught `## Verification` written for `## Evidence` (717a
  transcript L1042, 07:49:43).
- `/delegate` also says "merge commits only" and never merge without a
  quoted commander order (`SKILL.md:196-198`), skips review on docs-only
  PRs (`:132`), asks for a `RELEASE_NOTES.md` entry (`:137`), and has
  reviewers post verdicts with `gh pr comment` (`:206-208`). The repository
  merges by squash only (D7141-103), lets agents merge when it makes sense
  (D7141-087), reviews every changed `.md` file and records verdicts in the
  body. Repository scope wins (D-DEL6 tier 4; D7141-087 and D7141-103 also
  quote the commander).
- The same `/delegate` file is deployed to Claude Code, Cursor and
  Antigravity (identical copies), so these mismatches reach every harness.
- The aitools pre-push and post-push checklists cover the aitools repository
  only; none of the 23 aitools hooks inspects a PR body or `gh pr create`.
  aitools tool-ops #33 shows `gh pr merge --merge` and adds a
  `--match-head-commit` safeguard that viewsesh's CLI path lacks.

### 4.4 The 717a practice

`dogfood-pr.sh` was a per-mission scratch script, never tracked (25 copies
under 717a worktree scratch directories). It wrote a synthetic
`pull_request` event from the exact `pr-body.md`, title and SHAs, exported
`GITHUB_EVENT_PATH`, and ran the ten `pr.yml` jobs' commands in order. 717a
made it a standing brief duty when `pr-ok` became required (717a transcript
L539, 00:39:43), with the order "local full verification + `pr.yml`
dogfooding -> independent verdicts -> open PR" (L1192). It caught a missing
`## Evidence` (717a-18), merge-induced `red-first` and `test-integrity`
failures (717a-20) and the `/delegate` heading mismatch (717a-41), and gave
first-push passes of 18 and 19 checks. Nothing tracked replaced it.

## 5. Contradictions, duplicates and gaps

Contradictions:

- **Three heading grammars for "Test changes".** `pr-metadata` needs the
  bare words; `red-first` and `features-diff` accept a trailing colon;
  `test-integrity` also accepts an inline `Test changes: ...` line. So
  `## Test changes:` passes two jobs and fails `pr-metadata` (verified).
- **"Review after" wording.** `AGENTS.md:42`, `pr-ship` step 3 and
  `rfc-writer.md:107` write `"Review after" (old -> new)`, which an author
  turns into the rejected heading `## Review after (old -> new)`.
- **Compliance trigger paths.** REQ-HRN-278 and the template list fewer
  paths than REQ-PRC-026 and the code; `AGENTS.md` step 6 and the verifier
  prompt add "applicable code", which nothing checks.
- **Body-file flag.** `--body-file` in two scripts, `--pr-body-file` in four.
- **Verdict location.** The repository records verdicts in the body;
  `/delegate` and `code-reviewer.md` post them as comments. Only the code
  review comment is the repository's intent (REQ-PRC-010).
- **Drift.** RFC-0008's CI table (`:1611`) omits `pr-base`, `pr-metadata`
  and `pr-size`; its script contract says `check` runs `lint:md` and names
  a `ci:trailers` script that `package.json` lacks; RFC-0007 and RFC-0015
  word the `Agent-Session:` grammar differently; the reference merge row
  cites a superseded requirement.

Duplicates: the body element list appears five times in different words
(`AGENTS.md` step 6, template, `pr-ship`, RFC-0015 Design, `rfc-writer.md`)
with no single source; the heading list exists twice in code
(`pr-metadata.ts:84`, `codeowners.ts:196`) and the verdict headings twice
more (`pr-review-check.ts:86, 194`); HTML-comment stripping is written five
times; one `Depends on:` defect fails two jobs.

Gaps:

- No instruction tells an author to run the body checks before opening,
  though every one runs on a local file.
- The template's exact headings never reach agents.
- No hook on `gh pr create` or `gh pr edit` in any harness, although RFC-0005
  says "If something has to happen every time, make it a hook, a deny rule,
  or a managed setting" (`rfcs/0005-agent-harness.md:348-349`).
- `pr-ship` is optional, and RFC-0005 itself cites a 56% skip rate for
  skills (`:1210`); `AGENTS.md` steps 6 and 7 do not name it.
- `npm run check` is the stated local gate, but it runs none of the eight
  `pr.yml` jobs that read the PR's body or title.
- `pr-metadata`'s failure text names the missing heading without noting a
  near match, so authors fix by guesswork.
- Merge preconditions with no check: the code review verdict comment
  (REQ-PRC-010) and `Depends on:` PRs being merged (REQ-PRC-013).
  Review-thread resolution is enforced by the ruleset but named in no
  author instruction.
- No artifact says how Cursor or Antigravity agents find the PR process
  beyond `AGENTS.md`; D65ce-008's harness matrix is planned for v0.1.

## 6. Does an RFC make the rules explicit?

No. RFC-0015 (REQ-PRC-001 to 005, 009 to 013, 026; Design "Pull request
metadata and bot exemptions" and "Review matrix") comes nearest, but:

1. REQ-PRC-003 names the `Summary`, `Test changes`, `Review after` and
   `Evidence` sections, not the heading grammar the code enforces.
2. `Test changes` content is left to RFC-0008 REQ-BLD-043 to 048 ("lists the
   test/change under "Test changes""), which do not say that
   `features-diff` needs the feature ID, `test-integrity` the file path or
   test name, or `red-first` a reason of five or more characters.
3. The doc review line grammar is REQ-HRN-016's "lists that file with a
   doc-review verdict"; the compliance block's fields are in RFC-0005's
   Design, without the rule that `VERDICT: pass` stands alone and the block
   has no blank lines (`VERDICT: pass (round 2)` fails, verified).
4. No RFC requires a local pre-flight, a shared parser, a hook, starting
   from the template, or the order "reviews and verdicts before opening".
5. REQ-PRC-001 to 005 are Accepted and frozen (D7141-041), so a full
   contract needs new requirement IDs.

## 7. Options

Each option is replayed against the three failures (barrier analysis).

| Option | What it is | #139 | #140 | #141 | Harness reach | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| A. Instructions only | Exact headings, verdicts-in-body and the order in `AGENTS.md` step 6 and `pr-ship` | Not stopped: the author read the checker and opened anyway | Probably stopped, if read | Not stopped: the lesson was in its brief | Every harness reads `AGENTS.md` | Needed, not sufficient |
| B. Local pre-flight command | `npm run pr:preflight -- --body-file <f>` running every body-reading `pr.yml` job with CI's code | Stopped if run | Stopped if run | Stopped if run | Any harness (npm script) | Needed; optional without C |
| C. Hook on PR creation | A pre-tool hook in each harness that runs B on `gh pr create` and `gh pr edit` with a body file and denies on findings | Stopped | Stopped | Stopped | Claude Code `PreToolUse` on `Bash`; Cursor `beforeShellExecution`; Antigravity hook config (to probe under RFC-0014) | Deterministic; needs B and a closed MCP bypass |
| D. RFC contract section | New REQ-PRC IDs holding the full contract, linked from `AGENTS.md`, template and `pr-ship` | Indirect | Indirect | Indirect | Through the artifacts that link it | Needed as the single source and for REQ-PRC-025 |
| E. Accept open-first | Treat red runs before the verdicts land as expected | n/a | n/a | n/a | n/a | Rejected: hides real failures, wastes CI, and was the attitude behind #141 |
| F. CI reads comments | Let `doc-review` accept verdicts from PR comments | Passes | Passes body verdicts; still fails headings and feature IDs | Passes | CI | Rejected: comments are editable by anyone with access and are not in the squash body's provenance |

## 8. Recommended design

Boundary: this design covers how PRs are authored, checked and merged.
Worktree and branch lifecycle around PRs, stale PRs and scheduled checks
belong to mission 65ce-9's note `docs/research/65ce-9-maintenance.md`, which
is the home of any proposal that touches both.

One contract, one checker, one gate, one procedure, reaching every harness.
Each item names its target version (D717a-005), artifacts and governing RFC,
how it reaches each harness, and its failure action (D40ff-008).

| # | Item | Target | Artifacts | Governing RFC | Harness reach | Failure action |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | PR contract section: exact heading grammar; each section's content rule (feature IDs, test names, reasons); doc review line and compliance block grammars; verdicts in the body; reviews before opening; pre-flight before `gh pr create`; the hook | v0.0 | `rfcs/0015-agentic-development.md` (new REQ-PRC IDs after 027); `AGENTS.md` step 6, template and `pr-ship` link to it; aligns REQ-HRN-278 paths, RFC-0008's CI table and script contract, RFC-0007's wording | RFC-0015 | All, through `AGENTS.md` | A body that breaks the contract fails P3 locally and `pr-ok` in CI |
| P2 | One shared body parser (`tools/ci/src/pr-body.ts`) used by `pr-metadata`, `red-first`, `test-integrity`, `features-diff`, `doc-review` and the template check; near-match messages ("found `## Review after (old -> new)`; the heading is `## Review after`") | v0.0 | `tools/ci/src/`, `tools/md-lint/src/pr-review-check.ts`, `tools/repo-check/src/codeowners.ts` | RFC-0008 script contract, RFC-0015 | CI and local alike | A parser disagreement fails a contract test naming the heading |
| P3 | `npm run pr:preflight -- --body-file <f> --title <t>`: builds the event as `dogfood-pr.sh` did and runs every body-reading `pr.yml` job over `origin/main...HEAD`, accepting either flag spelling | v0.0 | `package.json`, `tools/ci/src/` | RFC-0008, RFC-0015 | Any harness; Node only | Exits non-zero listing each finding with the expected form; the author fixes the body and re-runs |
| P4 | Pre-tool hook on `gh pr create` and `gh pr edit` with `--body-file`, running P3; GitHub MCP tools that create or edit PRs denied in harness settings so the hook cannot be bypassed | v0.0 Claude Code and Cursor; Antigravity v0.0 after an RFC-0014 live probe of its hook firing | `tools/agent-hooks`, `agents/` sources synced to `.claude/settings.json`, `.cursor/hooks.json`, `.agents/hooks.json`; per-harness rows in D65ce-008's matrix (v0.1) | RFC-0005 now; each harness RFC under D65ce-007 when written | Claude Code `PreToolUse` `Bash`; Cursor `beforeShellExecution`; Antigravity per its hook config | Denies the call with P3's findings; on an internal error it warns and allows, since CI stays authoritative (RFI 65ce-7-3) |
| P5 | `pr-ship` rewritten as the ordered procedure: copy the template; reviewers return verdict blocks to the author (not comments); fill the body; P3; open; watch `pr-ok`; fix with `gh pr edit --body-file`; merge by `/merge`; `attest check-commit`; the code review comment posted after opening | v0.0 | `agents/skills/pr-ship/SKILL.md`, `agents/prompts/doc-reviewer.md`, `compliance-verifier.md`, `code-reviewer.md` | RFC-0005 Skills, RFC-0015 | `.claude/skills/` (Claude Code, Cursor) and `.agents/skills/` (Antigravity) | A skipped step is caught by P4 and CI; RFC-0014 evaluates the skill |
| P6 | `AGENTS.md` step 6 names `pr-ship`, `pr:preflight` and the template, and gives the bare headings | v0.0 | `AGENTS.md` | RFC-0005 always-loaded context | All three, always loaded | Within the always-loaded budget (REQ-HRN-289) or the line moves to `pr-ship` |
| P7 | `merge.yml` authorize checks that every `Depends on:` PR is merged; the code review comment stays an instruction | v0.0 | `tools/ci/src/merge.ts` | RFC-0008 REQ-BLD-134 to 136, RFC-0015 REQ-PRC-013 | GitHub, any harness | `/merge` replies with the unmerged PRs and stops |
| P8 | Cross-repo: `/delegate` Shipping defers to the repository's PR contract and merge policy (body sections, squash, merge authority, docs review, progress record), and its mission brief schema gains a `pr_contract` slot naming the repository's PR skill and pre-flight | aitools, after the commander's order | aitools `shared/skills/delegate/SKILL.md` and references | aitools governance | Every harness (one source deployed three ways) | A brief without `pr_contract` fails the `delegation-duty-guard` element check |
| P9 | Session commanders stop treating red `pr.yml` runs before the body is complete as expected; a red body run is a process failure that P4 should have caught | v0.0 | RFC-0015 (REQ-PRC-025 counting) | RFC-0015 | All | Each recurrence is counted under REQ-PRC-025 |

Why this mix: P1 makes the rules explicit; P2 and P3 give the rules one
executable form that runs the same way locally and in CI; P4 makes the
pre-open check happen every time in every harness, as RFC-0005's motivation
asks; P5 and P6 tell the agent the order, so P4 rarely fires. A rule file
alone is not proposed: the area rules are path-scoped and absent while a
body is written, and `AGENTS.md` already loads everywhere.

Barrier replay with P1 to P6 in place: #139's `Pending.` body, #140's
heading, feature IDs and comment-only verdicts, and #141's `REVIEWS`
placeholder each fail P3, so P4 denies `gh pr create` in all three cases.
What the design does not prevent: an agent that creates a PR through a
path no hook watches (a browser, or an MCP tool left allowed), and a body
that passes the checks with a wrong verdict; CI and the independent
reviewers remain the backstop for those.

## 9. RFIs

- **RFI 65ce-7-1: Write the PR contract as one RFC-0015 section?** The
  contract is split over four RFCs and its exact forms live only in code;
  REQ-PRC-001 to 005 are frozen. Suggest: yes, v0.0, an `rfc-writer`
  mission adding new REQ-PRC IDs (P1) and aligning the drifted text, with
  `AGENTS.md` step 6, the template and `pr-ship` linking to it.
- **RFI 65ce-7-2: Build the shared parser and `npm run pr:preflight`?**
  Suggest: yes, v0.0 (P2, P3), test-first, as the tracked replacement for
  `dogfood-pr.sh`; it is the control that would have stopped all three
  failures before opening.
- **RFI 65ce-7-3: Gate PR creation with a hook in every harness?** Suggest:
  yes (P4): Claude Code and Cursor in v0.0, Antigravity in v0.0 once an
  RFC-0014 probe shows its hook fires; on an internal hook error, warn and
  allow (CI stays authoritative); deny the GitHub MCP tools that create or
  edit PRs so `gh` is the one path.
- **RFI 65ce-7-4: Verdicts in the body before opening, and red body runs as
  failures?** Suggest: yes. Reviewers return verdict blocks to the author,
  who records them before `gh pr create`; only the code review verdict is
  also posted as a comment after opening (P5, P9).
- **RFI 65ce-7-5: Rewrite `pr-ship` and name it in `AGENTS.md` step 6?**
  Suggest: yes, v0.0 (P5, P6), in the same PR as P3 so the skill points at a
  command that exists.
- **RFI 65ce-7-6: Check `Depends on:` in `merge.yml`?** Suggest: yes, v0.0
  (P7); keep the code review comment instruction-only until the CI review
  action of D7141-017 exists.
- **RFI 65ce-7-7: Open an aitools issue to reconcile `/delegate`?** Its
  Shipping body headings, merge method, merge authority, docs-only review
  skip and release notes contradict the repository, and its brief schema
  has no PR contract slot. Suggest: yes, file one issue on
  `nobul-tech/aitools` (P8) on your order, since it is outward-facing and
  cross-repo.

## 10. Verification

- Spot checks by the author: `pr-metadata.ts:84` keys sections by the exact
  words `summary`, `test changes`, `review after` and `evidence`; PR #140 was
  created at 2026-12-13T20:02:25Z; PR #138 changed only
  `apps/desktop/test/update-install.test.ts`; PR #139's changed files are
  Markdown files.
- Not verified here: Cursor's discovery of `.claude/skills/`; Antigravity's
  hook firing on shell commands; whether the ruleset rejects
  `gh pr merge --merge`; the reasoning text of 65ce-4 and 65ce-6 around
  `gh pr create`, which their transcripts do not hold (motive is inferred
  from their actions).
