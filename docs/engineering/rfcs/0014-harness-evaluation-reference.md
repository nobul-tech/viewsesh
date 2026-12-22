# RFC-0014 Reference: Harness evaluation

- Supplement to: [RFC-0014](../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0014)

Historical always-loaded character snapshots and archived resolved questions
moved from RFC-0014 under `D8326-004` and `D8326-014`.

## REF-0014-02

Historical character-count snapshots for RFC-0014 `### Always-loaded text`
(`ce3e010` through `e3a9fdb` and principles `v1.42`).

At `e3a9fdb` (2026-12-13), `npm run agents:sync -- --check` counted
23,740 characters for Claude Code, 23,961 for Cursor and 23,403 for
Antigravity (root `CLAUDE.md` 559, `AGENTS.md` 8,527,
`docs/design-principles.md` 14,654, `.cursor/rules/design-principles.mdc`
14,875, `.agents/rules/design-principles.md` 14,876, matching Python's
`len()`), 260, 39 and 597 characters under REQ-HRN-204's 24,000. D65ce-011
raised the budget by half to 36,000 characters (REQ-HRN-152), which leaves
12,260, 12,039 and 12,597 characters of room at that commit. With
principles v1.42 (pull request #140) the totals are 24,152, 24,373 and
23,815 characters, 11,848, 11,627 and 12,185 under 36,000; the first two
would have failed REQ-HRN-204's 24,000.

On 2026-12-12, after principles v1.37 recorded D717a-001 to 007 and
`npm run agents:sync` regenerated `.agents/rules/design-principles.md`,
these were 22,795 characters for Claude Code, 23,011 for Cursor and 22,328
for Antigravity, counted with Python's `len()` (root `CLAUDE.md` 684,
`AGENTS.md` 8,432, `docs/design-principles.md` 13,679,
`.cursor/rules/design-principles.mdc` 13,895,
`.agents/rules/design-principles.md` 13,896), leaving 1,205, 989 and
1,672 characters under REQ-HRN-204's 24,000-character soft budget. Earlier
snapshots (Claude Code and Cursor): 22,131 and 22,350 at `729857b`
(principles v1.36; Antigravity estimated ~21,607 before generation);
21,246 and 21,470 at `5287e89` (principles v1.35); 23,753 and 23,985 at
`60efe56` (principles v1.34); 23,273 and 23,505 at `a71d4b8` (RFC-0005
v1.7); 26,876 and 27,118 at `ce3e010` before version history moved to
`docs/design-principles-history.md` (RFC-0005 REQ-HRN-265).

## REF-0014-03

**Resolved questions.** Six answered questions archived from RFC-0014
`## Unresolved questions`:

- Budget, cadence and credentials (RFI 05fc-2, asked as RFI 7141-112).
  Answered by the commander ([D7141-124](../../decisions.md), summarized
  in Motivation); "Where the tiers run" applies it.
- Anthropic's advice to "Avoid boosters (IMPORTANT, MUST, CRITICAL)"
  ([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/))
  against the commander's rules (RFI 05fc-4, asked as RFI 7141-113).
  Answered by the commander (D7141-125): instructions are plain and
  positive; RFC-0005 REQ-HRN-067 checks the repository's agent-facing
  files, and the behavioural tier measures the rules as written.
- Harnesses beyond Claude Code and Cursor. Answered by the commander
  (D40ff-001, D717a-003, D2882-001, D2882-027, amending D7141-019 and
  D7141-140): Antigravity (App 2.0 and `agy` CLI) and Codex
  ([RFC-0023](../../../rfcs/0023-harness-codex.md)) join Claude Code and
  Cursor agent CLI 2.x (D65ce-035) as supported and evaluated harnesses,
  running locally on the maintainer's machine on his personal
  subscriptions; other harnesses wait until a maintainer uses one.
- May the live and behavioural tiers run in CI with the maintainer's
  subscription tokens as repository secrets (RFI 7141-118, from design
  review e44a-3's finding M2)? Answered by the commander (D7141-142,
  D7141-143, quoted in Motivation): no; Claude Code's tiers run in CI
  through OIDC federation, and Cursor's and Antigravity's stay on his
  machine (D40ff-001). Before `harness-eval.yml`'s `harness-eval` job is
  added: Claude Code's tool-evaluation record and exact pin, plus
  tool-evaluation records and pins for the three Actions the workflow uses
  (`actions/cache`, `actions/upload-artifact` and
  `actions/download-artifact`; D7141-080, matching RFC-0008 v1.22), moved
  by Dependabot (RFC-0008 REQ-BLD-129) and gated by `ci:dependency-gate`
  (RFC-0008 REQ-BLD-131), rather than `pin-bump` (D717a-013). The other
  preconditions are met: RFC-0004 T26 holds the threat (RFC-0004 v1.19),
  and the federation rule, limited to `main` (D7141-142), has its subject
  in this repository's immutable format since 2026-12-10 (Design, "Where
  the tiers run"). The records and pins hold back the `harness-eval` job
  only: the `harness-status` job needs none of them, and until the
  `harness-eval` job runs, `harness:scheduled` runs Claude Code's tiers
  ("Schedules").
- At what local time does the LaunchAgent run, and who installs it?
  Answered by the session commander (2026-12-10, review after) and the
  commander (D717a-007): 10:17 local, when the maintainer's Mac is usually
  awake, and `--at` changes it when printing the plist; launchd runs a
  check the Mac slept through at wake. Once `harness:scheduled` ships,
  agents or the maintainer may install and load the printed plist into
  `~/Library/LaunchAgents/` (D717a-007), while `--print-launchd` itself
  stays read-only (REQ-HRN-240; "Local scheduled run").
- How are cost figures shown, in a public status issue? Answered by the
  commander (RFI 7141-132, D7141-155): as the run's total and its mean
  per trial, per harness and model, in the status issue and the job
  summary (REQ-HRN-233, 241), with no switch to hide them, the session
  commander's reading of his answer (review after); they hold no
  account or billing detail, as the release's validation report already
  publishes such figures ("Results and release review").
