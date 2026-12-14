# Session 65ce work plan

v1.0 (2026-12-13), Session Commander 65ce (session
`00401494-29b9-4f51-a7ad-c2526cd165ce`). One list of this session's
decisions, delivered work, running missions, queued work and open items, so
no detail is lost across missions and sessions (D65ce-030; REQ-PRC-022).
Decisions live in [decisions.md](../decisions.md); this plan points to them.
When every item is done or carried into a later plan, this file moves to
`docs/plans/completed/` (REQ-PRC-022).

## Decisions this session

| IDs | Subject | Target |
| --- | ------- | ------ |
| D65ce-001 | Single-file import in v0.2; v0.1 imports folders | v0.1, v0.2 |
| D65ce-002 | Cursor in v0.1 is the agent CLI; Agents and IDE apps in v0.2 (product ingest) | v0.1, v0.2 |
| D65ce-003 | Clean up worktrees whose work is done | v0.0 |
| D65ce-004 | Bundled documents ship as stand-ins in Wave 5F-4 | v0.1 |
| D65ce-005 | F-ING-006 re-audited, back to failing | v0.1 |
| D65ce-006 | CLI single-file ingest stays in v0.1, specified in v0.2 | v0.1, v0.2 |
| D65ce-007, 008 | Per-harness engineering RFCs; two-step requirement-to-harness mapping and generated matrix | v0.1 |
| D65ce-009 | Codex supported in v0.2 | v0.2 |
| D65ce-010 | REQ-UPD-009 test waits deterministically | v0.0 |
| D65ce-011, 013 | Context budgets being hit raised by 50%; placeholder files count | v0.0 |
| D65ce-012, 014, 015 | One standard for hidden code points: strategy B plus LRM, RLM, ALM | v0.1 |
| D65ce-016 | Progress-entry format | v0.0 |
| D65ce-017 | REQ-UI-236 gates the v0.1 release | v0.1 |
| D65ce-018 | Forge 8.0.1's dependency tree approved now (30-day exception) | v0.1 |
| D65ce-019 to 023 | RFC-0016 change-delivery lifecycle; parser and `pr:preflight`; PR hook in every harness; verdicts in the body; `pr-ship` rewrite | v0.0 |
| D65ce-024 | Limited-scope Anthropic API PR review (partly reverses D717a-001) | v0.0 |
| D65ce-025 | aitools artifacts as overridable suggestions; repo decisions and RFCs override aitools and superpowers | v0.0 |
| D65ce-026, 027 | Progress format enforced; progress-tracking research; features proved as RFC tags say | v0.0 |
| D65ce-028 | Each harness's evaluation launch specified in its engineering RFC | v0.1 |
| D65ce-029 | `test-first` gate to `enforce`; `gates.yml`; RFC-0016 specifies decision rollout and observe-to-enforce | v0.0 |
| D65ce-030 to 034 | Note 65ce-9 accepted; M1 now; worktree removal rule; spike branches and workflows deleted; local backlog cleaned | v0.0 |
| D65ce-035 | Cursor agent CLI 2.x is the development harness; 1.x unsupported (product ingest unchanged) | v0.1 |
| D65ce-036 | macOS `.DS_Store` and `._*` files ignored by every repository and tool | v0.1 |
| D65ce-037 | Folder ingest never opens `.DS_Store` or `._*` files and records each as a `skipped` occurrence, reason `os-metadata` (updates D65ce-036; RFI 65ce-17) | v0.1 |

## Delivered this session

Pull requests #134, #136, #138 to #146, #149, #152 and #153 merged. Closed
issues #127 to #129 and #137. Issues #130, #135, #147, #148, #150 and #151
stay open. Cross-repo: aitools#251 and aitools#252. Details: the 65ce entry
of [progress.md](../progress.md).

## Missions launched 2026-12-13 (turn "Forge exception and RFIs")

| Mission | Delivers | Decisions |
| ------- | -------- | --------- |
| 65ce-11-record-decisions-and-plan | decision rows D65ce-018 to 037, principles, this plan, ID ranges (PR #153 and its second PR), progress entry, `features.json` row | all |
| 65ce-12-delivery-lifecycle-rfc | RFC-0016; RFC-0015 M1 supersession; parser, `pr:preflight`, PR hooks, `pr-ship`, `merge.yml` check, automated API PR review with cost measurement, aitools issues, decision-rollout and observe-to-enforce rules, the maintenance schedule's autonomy | D65ce-019 to 025, 029 (RFC part), 031, 034 (schedule) |
| 65ce-13-harness-engineering-rfcs | RFC-0017 template, RFC-0018 Claude Code, RFC-0019 Cursor 2.x, RFC-0020 Antigravity, evaluation launch specs, harness JSON, matrix generator and coverage check | D65ce-007, 008, 028, 035 |
| 65ce-14-dx-dev-environment-and-releases | research and sources catalog, `docs/research/README.md` audit, RFC-0021 developer experience, development environment and release channels, sources standard, `dev` script decision | commander item 2, D65ce-018 |
| 65ce-15-progress-tracking-research | research note on tracking progress and to-dos, and whether tracking belongs to maintenance (note 65ce-9; the commander's 8-1 question) | D65ce-026 |
| 65ce-16-rca-shipped-broken-harness | RCA of the LaunchAgent, status-file and version-token defects shipped under TDD, with prevention | commander note |
| 65ce-17-enforce-gates-now | `test-first` to `enforce`, `gates.yml`, progress-format check | D65ce-026, 029 |
| 65ce-18-features-proof-check | `features:check` proves requirements as their RFC tags them | D65ce-027 |
| 65ce-19-branch-and-workflow-cleanup | done: 5 remote and 76 local branches deleted, 15 spike workflows disabled, 15 leaked attestation files removed, #101's work confirmed landed as #102 | D65ce-033, 034 |
| 65ce-20-harness-runner-stream-parser | the real runner parses stream-json for Claude Code, agent CLI 2.x and Antigravity | REQ-HRN-224, 225, 226, 235, 245, 246 |
| 65ce-21-kept-branches-check | done: the three kept local branches landed in #13, #35 and #77, and were deleted | RFI 65ce-13, D65ce-034 |
| 65ce-22-attestation-leak-rca | (v0.0) research note on the attestation files leaked into `.git/agent-attestation/`, and deletion of seven named files (REQ-HRN-300 to 309, REQ-PRC-090 to 094) | RFI 65ce-14 |
| 65ce-23-ignore-macos-metadata | `.gitignore`, npm packaging excludes, directory walkers in tools and tests, issues and `.gitignore` PRs in other nobul-tech repositories (REQ-BLD-180 to 189) | D65ce-036 |
| 65ce-24-wave-5f-5a-desktop-ingest | Wave 5F-5a (REQ-UI-243 to 259) | D65ce-001, 004 |
| 65ce-25-ingest-conformance | RFC-0003 conformance runner, property tests, skipping OS metadata files in folder ingest (REQ-ING-039 to 049) | D65ce-005, 036, 037 |
| 65ce-26-attest-agy-subagent | issue #135: the Antigravity subagent trailer meets REQ-HRN-103 | REQ-HRN-103 |
| 65ce-27-wave-5f-6-forge | Wave 5F-6: Electron Forge 8.0.1, fuses, `forge.config.ts`, approved packages (REQ-BLD-190 to 199) | D65ce-018 |

## Queued (owner, target, trigger)

1. Maintenance implementation of note 65ce-9 (M2 `maint:worktrees`, M3
   `session-context` line, M4 weekly maintenance job, M5 local daily run, M6
   `maintainer` skill, M10 CI `npm run check` job and small defects, M11
   dated triggers to issues): session commander, v0.0, after RFC-0016's
   maintenance requirements merge. M7 (profile and subagent): v0.1 with the
   harness matrix.
2. Wave 5F-5a (v0.1), launched as mission 65ce-24: the folder ingest path
   first, for drops and File > Add Folder... with the Ingest dialog
   (F-UI-001, D65ce-001); then the utility, search and index workers and
   their main-process hosts, the E2E runner, the real `utilityProcess.fork`
   and `autoUpdater` wiring with `cleanupStaleUpdates` (F-SEC-300,
   F-SEC-304), the 5F-1 protocol and settings fixes, the dialogs moved out
   of 5F-4, and the real bundled documents with build-time rendering
   (D65ce-004).
3. Wave 5F-5b (v0.1): the ten Playwright, axe-core and pdfjs E2E suites
   behind most `F-UI-*`, `F-EXP-*` and `F-SRC-*` features.
4. Wave 5F-6 (v0.1), launched as mission 65ce-27: Electron Forge 8.0.1,
   nine `@electron/fuses` and `forge.config.ts`; no longer date-gated
   (D65ce-018).
5. `lefthook` 2.2.1 to 2.2.4 (v0.1) on or after 2026-12-26, with its
   `allowScripts` entry in the root `package.json`.
6. Release signing key (v0.1, before release; REQ-SEC-311): the maintainer's
   offline key replaces the placeholder Ed25519 update key in a
   `Signed-off-by` commit.
7. Markdown cleanup (v0.0): four `lint:dupes` findings, MD060 tables
   (F-HRN-005); note that `npm run check` does not run `lint:md`.
8. Ingest conformance (v0.1), launched as mission 65ce-25: RFC-0003
   conformance runner and property tests for REQ-ING-006, 008, 011, 013,
   026 and 028 (F-ING-006, F-ING-012).
9. v0.2 RFC work: single-file import in RFC-0001, 0011 and 0003, and Cursor
   Agents and IDE sessions in RFC-0003 or a new RFC, each requirement
   targeted v0.2 (D65ce-001, 002, 006).
10. Review follow-ups (v0.1): `parseContentAst` syntax ranges,
    `session-view.ts` labels, `workflows.ts` message, `models.json` change
    detection; Wave 5F-5a items from PR #142 (menu commands to the
    renderer, context-dependent menus, settings persistence, Go to Record,
    search focus, bundled-document focus return).
11. Hidden code points (v0.1, D65ce-014, 015): corpus-guard rule in all
    five modes, RFC-0008 requirement, RFC-0004 T8, RFC-0005 "Corpus guard".
12. RFC-0007 `commit-msg` hook (v0.1, REQ-HRN-018): fill the attestation
    trailers agents write by hand today (mission 65ce-5).
13. v0.1 release checklist (v0.1, D65ce-017): create it; it names
    REQ-UI-236.
14. Harness review, issue #130 (v0.0, session commander): after Claude Code
    signs in and 65ce-20 merges.
15. Mission 65ce-10 follow-ups (v0.0): the REQ-HRN-217 notice reuses
    `parseHarnessVersion`; `KEPT_ROW_RE` lets plain words through; kept rows
    lose their Node-mismatch line; `publishResults`' default wiring is tested
    only by injection; REQ-HRN-241 needs a superseding ID to name rejection
    lines; the isolation test could hash file contents.
16. Codex (v0.2, D65ce-009): tool evaluation, then its engineering RFC.
17. `pins.yml` overdue (v0.0, REQ-HRN-151): run
    `gh workflow enable pins.yml` and `gh workflow run pins.yml`; session
    commander, 7 days.
18. Worktrees (v0.0, D65ce-003, 032): remove each remaining mission
    worktree once its pull request merges. Mission 65ce-12 writes M1
    (D65ce-031), superseding REQ-PRC-018 and RFC-0015's "worktree
    retention until session end" wording (lines 129 and 478 at `8a736cd`).
19. Issue #135 (v0.1), launched as mission 65ce-26: the Antigravity
    attestation adapter's subagent trailer breaks RFC-0007 REQ-HRN-103
    (`agent` equals `Agent-Session`).
20. Issues #148 (Antigravity probes) and #151 (Claude Code probes), v0.0:
    resolve after 65ce-20 merges and the commander signs in; owner session
    commander, 7 days (RFC-0014 "Actions").
21. Smaller findings (v0.1): the REQ-HRN-244 test still asserts under
    10,000 characters; Cursor's JSON-escaped `session-context` output has
    about 106 characters of margin under 15,000; `expandTabs` in the core
    `render.ts` builds strings by repeated concatenation; commit messages
    sit outside the hidden-code-point rule (mission 65ce-6); RFC-0014
    REQ-HRN-217, 244 and 245 still cite superseded REQ-HRN-010 and 256.
22. F-HRN-220 (v0.0): stays failing until the CI OIDC `harness-eval` job
    lands (handoff 717a section 1).
23. Dot-files in fixture and ingest folders (v0.1, mission 65ce-19
    finding): untracked macOS `.DS_Store` files under
    `fixtures/synthetic/antigravity/{conversation-db,missing-required-table}/input/`
    made 10 Antigravity fixture tests fail ("actual 6, expected 5") and
    blocked every pre-push from the main checkout. The files were removed on
    2026-12-13. Still to do, test-first: the fixture tests and folder
    enumeration in ingest skip OS metadata files (`.DS_Store`, `Thumbs.db`,
    `desktop.ini`, `._*`). Owners: missions 65ce-23 (tools and tests) and
    65ce-25 (ingest), under D65ce-036.
24. Cursor 2.x skips project hooks in this SHA-256 repository (v0.1, RFI
    65ce-12, accepted by the commander 2026-12-13): RFC-0019 records it as
    a gap, with git hooks and CI as the compensating control; tracked in
    nobul-tech/aitools#252. Re-test on each agent CLI release.
25. Mission 65ce-19 leftovers (v0.0): the three kept local branches were
    checked and deleted by mission 65ce-21; seven unexplained files in
    `.git/agent-attestation/` (`child.json`, `measure.json`,
    `probe-before.tmp.json`, `probe-after.tmp.json`, `65ce-10-check.json`,
    `65ce-10-check-2.json`, an orphaned `50ee2b75-...stop.json`) are traced
    by mission 65ce-22. The 15 spike workflows stay disabled, and their runs
    are kept as evidence that tracked documents cite.
26. Issue #150 (v0.1): closes when mission 65ce-13's Cursor 2.x change
    lands (D65ce-035).
27. RFI 65ce-7-6's own question, a `Depends on:` check in `merge.yml`
    (v0.0): mission 65ce-12 builds it as note 65ce-7's P7, whose suggestions
    the commander's RFI 65ce-7-4 answer (D65ce-022's source) treats as
    accepted; his answer under the 7-6 number became D65ce-024 (mission
    65ce-11's reading, review after).
28. Requirement ID ranges (v0.0, session commander): `REQ-HRN-070` to `079`
    (RFC-0005) is unassigned; once the missions with mission rows in
    [rfcs/README.md](../../rfcs/README.md) merge, fold those rows back into
    their RFCs' rows (doc review 65ce-11-1a). Missions 65ce-12 and 65ce-14
    add the index rows for RFC-0016 and RFC-0021, as 65ce-13 does for
    RFC-0017 to 0020.
29. D65ce-024's per-PR budget (v0.0, mission 65ce-12): RFC-0016 states the
    over-budget action (D40ff-008); a credential design that needs a stored
    key needs a new decision first (P14, D717a-001; compliance review
    65ce-11-2d).

## Commander actions

- Run `claude auth login` in a terminal so the scheduled Claude Code
  evaluations can sign in (issue #151).
- Create any Anthropic federation rule mission 65ce-12 names for the
  automated PR review (D65ce-024).
