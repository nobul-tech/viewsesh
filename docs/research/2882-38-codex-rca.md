# Why Codex registration preceded native harness delivery

Mission `2882-38-rca`, v1.0, 2026-12-15. This analysis covers development
support through `2b358c5`. It separates that record from the later
clarification of first-class support for CLI and Desktop (S1, S2).

## Findings

- D2882-001 moved Codex support to v0.0. The session commander narrowed
  the work plan to evaluation and specification without deriving the
  generator work implied by maintainer use and P16. D2882-002 made this
  onboarding the first demonstration of the new process. It inherited
  that omission before anyone wrote RFC-0023 (S1–S5).
- The plan treated an artifact as covered once its delivery or gap could
  be described and tested. The resulting PRs did useful engineering, but
  the briefs assigned no native generator work. A matrix declaring every
  artifact absent could still pass (S4–S9).
- Registration passed. Evidence and shared coverage remained explicitly
  incomplete. The principal review miss was the unassigned obligation,
  especially for generated reviewers. A passing PR verdict covered a
  narrower question than readiness of the harness (S6–S10).

## Five whys

1. **Why was there no Codex-specific output tree?** The change to
   `npm run agents:sync` added a matrix to the expected files. It left
   generated directories and reviewer targets unchanged. The checkout
   already had a root guide and three generated skills in `.agents/skills`.
   Codex recognizes that location. It has a separate project role path,
   `.codex/agents/` (S7, S9, S11).
2. **Why did the generator stop there?** REQ-HCD-001 to 003 required
   selection, scheduling and a column. REQ-HCD-004 to 009 required trial
   safeguards, child results, markers, provenance and reporting. None
   required a canonical input to produce a native role or hook file.
   The REQ-HCD-003 test checked enrollment using a fixture RFC (S6, S7).
3. **Why was that the contract?** The bootstrap had reproduced a fourth
   matrix column invisible to the scheduler. The plan and missions
   addressed that concrete failure. The parent supplied the HCD split to
   the writer and implementers. Missions 20–26 divided the RFC, runner,
   probe, smoke trial and attestation. Registration and probes had owners.
   Native generation lacked an equivalent assignment (S2, S4, S5).
4. **Why did the plan miss it?** Session 65ce had deliberately excluded
   Codex from its three-harness work under D65ce-009. D65ce-007, 008 and
   028 specified a template, coverage map and launch. The original
   REQ-HEN-011 anticipated Codex in v0.2 as an enrollment change. On
   December 14 the work plan and issue title shifted from general
   support to evaluation and specification. The v0.0 issue still depended
   on open v0.1 #201 at inspection. Even the local decision rollout example
   stopped at executable registration and product scope (S1–S5).
5. **Why did that survive review?** Tests, feature checks and reviews
   largely began with the declared requirements and changed files.
   Compliance also required agreement with sibling RFCs and decisions.
   That broader check missed a concrete inconsistency. RFC-0017 defines
   the subagent cell as generated reviewers and verifiers. RFC-0023 and
   its JSON gave advisory credit for an ordinary child exchange. A
   receiver and reply establish neither role selection nor delivery of
   the reviewer's saved prompt and profile (S6–S10).

These successive scopes suggest that evaluation displaced deployment in
planning. I found no order to abandon generation or evidence of a lost
generator patch. The December 15 clarification at 21:04 UTC came after
the 20:27 UTC merge of #326. It made native generation and separate CLI
and Desktop verification explicit (S1–S5, S8).

## Where the checks stopped

| Stage | What worked | What escaped |
| --- | --- | --- |
| [#323][pr323] at `b43aeb2` | `beff17b` to `8c11c98` tested the new P16 in Cursor and Antigravity copies. The reviewer checked REQ-HRN-027 and 268. | D7141-140 already linked maintainer use to adding generators. The harness rule still listed three targets. D40ff-001 had previously expanded delivery, permissions, attestation and evaluation together (S1, S7, S8). |
| [#324][pr324] at `388d046` | `6feb068` to `d9ca570` tested explicit reading guidance. Missions 2882-8 and 11 established and reproduced CLI delivery limits. The plan already showed that nine gaps could pass (S4, S8, S11). | REQ-HRN-001 checked the text of the guide. The rehearsal led to a scheduler fix but no test demanding a deployed artifact. The parent synthesis and plan review both missed that distinction (S2, S4). |
| [#326][pr326] at `2b358c5` | `81861a0` to `2d618ad` recovered matrix checks. Review surfaced child ordering, launch and scheduler problems. Corrective commits included `a51eb9e`, `a0b9f02` and `c307e68` (S2, S8). | Document and compliance verdicts passed. The final code review covered 12 claimed requirements and explicitly left HCD-004, 006, 008, 009 and HEN-002, 008–010 outside completion. It did not challenge what the subagent cell represented (S8). |
| CI and handback | All three PRs passed Linux, PR and CodeQL checks. The #326 post-merge workflows passed. The #324 platforms run reported failure with a cancelled Mac bootstrap (S8). | Deterministic CI excluded Codex by default. The progress entry assigned further hook, permission and Desktop proof to #216, leaving generation unnamed. The separate #325 Cursor line-probe failure says nothing about Codex (S4, S8, S10). |

P16 and accepted REQ-HRN-283 together exposed the tension. The latter
covers all supported harnesses but lists three output directories.
F-HRN-015 passed for those three. REQ-HRN-005, 006 and 289 and the
HRN-1 and HRN-4 invariants provided no fourth target or budget check.
F-HRN-002, 013 and 046 could stay green. The accepted permission rules
also named particular harnesses. These were reasons to reconcile scope
and allocate new IDs where needed (S7, S10).

The proposed template explicitly permitted a gap and fallback.
REQ-HEN-005 validates fields, 007 checks generated bytes and 011 binds
an enrolled key to its RFC, JSON and column. The pending HEN-008 to 010
check concerns existing Accepted requirements and permits a failing
feature as a declaration. It cannot discover an unwritten requirement
in a Proposed RFC. Both 0017 and 0023 were Proposed (S6, S9).

## Reproduction

At the baseline all nine Codex cells declared gaps. Three advised, six
reported absence and none named a probe. In an isolated copy I ran the
sync entry point after each variation, restoring controls between cases
(S7, S9).

| Variation | Observed result |
| --- | --- |
| Original tree with no `.codex/`, then an empty `.codex/agents/control.toml` | Check exited 0 both times. |
| Remove `.agents/agents/code-reviewer.md` | Exit 1, REQ-HRN-006 and 283. |
| Remove the hook cell's compensating control | Exit 1, REQ-HEN-005. |
| Set the skills probe to REQ-HCD-006, then REQ-HCD-001 | Generation rejected marker delivery as unknown but accepted dry-run registration. The resolver searches for a literal live command in harness requirement rows. |
| Replace every cell with enforcement `absent`, gap `Pending` and control `Read source` | Drift failed REQ-HEN-007. Regeneration changed one file. Check then exited 0. |

The bootstrap plan had already identified the all-gap case on the
earlier branch. This repeat confirms it survived integration. The probe
substitution additionally shows why requiring any known ID would still
allow a false match (S4, S9).

## Limits and unfinished work

- **Proved in part.** F-HCD-001 passed. Manual trailers and child result
  checks had independent tests. On the evaluated Mac CLI, fixed responses
  exposed literal imports, missing skill bodies after compaction and a
  failed child despite parent exit zero. One authorized hosted trial
  returned a root marker. Desktop showed one message exchange (S6–S8, S11).
- **Still open.** The fixture created synthetic files, supplied bodies
  directly in one case and placed a hook in temporary `CODEX_HOME`.
  It did not test the generated project tree. Trust, approval and actual
  policy effects remained unproved. F-HCD-004, F-HEN-001 and F-HRN-001,
  210 and 220 remained failing. Passing F-HRN-238 did not establish
  scheduled Codex behavioural grading (S6–S11).
- **Capability versus authorization.** OpenAI documents project agents,
  skills and trust-dependent hooks. That rules out a blanket lack of
  mechanisms. Support on a particular build still needs measurement.
  Deferral of mandatory delegation hooks did not defer ordinary artifact
  engineering. Project configuration, changed permission policy and
  trusted execution are distinct decisions (S2, S11).
- **Separate recovery.** The local Claude proposal distinguished source
  receipts. The Cursor proposal required generating its principles and
  testing their budget despite a hook limitation. Antigravity separated
  discovery from effect. #201 retained migration and shared coverage,
  including work related to launch comparison. Those branches demonstrate
  available design patterns, without proving deployment on main (S3–S6).

## Corrective actions in priority order

| Priority and owner | Acceptance and response to failure |
| --- | --- |
| P0, session commander and RFC owner, #216 | Map each decision to shared and surface-specific requirements, canonical inputs, outputs, owners and tests. Include guide budgets, reviewers, hooks, permissions, attestation and evaluation. For every gap distinguish inability, missing proof, deferred authority and unimplemented work. Return any unassigned item to planning before declaring readiness. |
| P0, generator and test owners | Derive the expected native files independently of enrollment. Verify clean regeneration, golden bytes, profile and prompt composition, drift, missing and stale outputs and unchanged shared skills. Reject the wrong probe even if its ID resolves. Name the source and repair before merge. |
| P0, evaluation owner | On each surface test the tracked revision in isolation. Compare marked and missing inputs, real role selection, hook receipts and effects, permission controls, child handbacks and recovery. Separate loading from repeated graded behaviour. Keep unproved features failing with owner and retry condition. Seek authorization before trust or spending changes. |
| P1, independent reviewer and delivery owner | Compare scope to prior onboarding and every applicable decision before reviewing the diff. Seed a missing target, all-gap registration and a generic child substituted for a reviewer. Require detection or a named, justified exception. Recheck after changes and report deployment separately from registration and CI. |

The same findings hold when swapping the authorship labels of the earlier
and current work, including the evaluator's own. The earlier scope exclusion
was valid then. The later planning omission remains material whoever owned
it. These judgments use the dated objectives and artifacts (D2882-013, S1).

## Sources

Repository paths below refer to `2b358c5` unless marked otherwise.
Local evidence is identified without publishing session text.

- S1. `docs/decisions.md`, D7141-140, D40ff-001, D65ce-007 to 009, 028,
  038, 039, 042, 053 and D2882-001, 002, 013. `docs/design-principles.md`,
  P8, P14 and P16 to P20.
- S2. Local session `01a2767a-f515-7612-bd24-01cec5072882`, user events
  412, 1104, 3889, 4358 and 6039, parent reports 1063, 3863 and 6032.
  Launch metadata 3955–3961, 4174–4188, 4339, 4584, 4819–4925 and 5344.
  Handbacks 4187, 4590, 4811, 4865, 4899, 5048–5065, 5525, 5604 and 6013.
  Message bodies in launch arguments were opaque. Assignment evidence
  comes from local briefs 2882-20 to 26, lines 10–18, and 27 to 30,
  lines 10–16. Local decision propagation proposal, lines 61–74.
- S3. Local session `00401494-29b9-4f51-a7ad-c2526cd165ce`, user events
  1886 and 6128, mission 65ce-13 brief line 33 and consolidated handoff
  lines 592–687. At `34f37b3`, `rfcs/0017-harness-engineering.md`,
  `rfcs/0018-harness-claude-code.md`, `rfcs/0019-harness-cursor-agent-cli.md`,
  `rfcs/0020-harness-antigravity.md` and `rfcs/0014-harness-evaluation.md`,
  HEN-011, HCC-006, HCU-008 and 012–016, HAG-008–010 and HRN-153.
  `tools/agent-sync/src/sync.ts` at `73f8356` and
  `tools/harness-eval/src/live.ts` at `52d5d79`.
- S4. `docs/plans/226-65ce-work-plan.md` at `afb2c59` and `b43aeb2`, #216.
  [Bootstrap plan](../plans/216-codex-bootstrap.md),
  `docs/plans/216-codex-bootstrap.md` at `388d046` and `2b358c5`.
  `docs/progress.md`, first entry. Local 2882-19 recovery report,
  lines 147–184.
- S5. GitHub issues [#216](https://github.com/nobul-tech/viewsesh/issues/216)
  and [#201](https://github.com/nobul-tech/viewsesh/issues/201), including
  #216's rename event and blocking dependencies, read via GitHub CLI on
  2026-12-15. Both issues were open. These are mutable records.
- S6. `rfcs/0017-harness-engineering.md`, requirements and artifact types.
  `rfcs/0023-harness-codex.md`, requirements, delivery and sign-in trial.
  `agents/harnesses/codex.json` and `tools/harness-eval/src/codex.ts`,
  lines 35–57 and 196–253.
- S7. `rfcs/0005-agent-harness.md`, HRN-001–006, 046, 070–074, 270,
  271, 283 and 289. `agents/rules/harness.md`, `docs/features.json`,
  `tools/agent-sync/src/sync.ts` and
  `tools/agent-sync/test/harness-matrix.test.ts`, lines 817–847.
- S8. GitHub PRs [#323][pr323], [#324][pr324] and [#326][pr326], commits,
  files, bodies, verdict comments and checks read via GitHub CLI on
  2026-12-15. [Mac bootstrap][mac], [harness run][run] and
  [Cursor issue](https://github.com/nobul-tech/viewsesh/issues/325).
  `.github/workflows/harness-eval.yml`.
- S9. `tools/agent-sync/src/harness-matrix.ts`, lines 191–209 and 245–273.
  Local `node tools/agent-sync/src/sync.ts --check`, omitting `--check`
  to generate, 2026-12-15 21:09:50 and 21:11:16 UTC. Independent SHA-256
  clone detached at the baseline, clean home and Git environment. An
  initial archive lacked history for HRN-262 and was discarded.
- S10. `rfcs/0004-threat-model.md`, SEC-155 and 164.
  `rfcs/0007-agent-attestation.md`, HRN-018–024.
  `rfcs/0008-repository-build-release.md`, BLD-043 and 045.
  `rfcs/0014-harness-evaluation.md`, HRN-200, 210, 224, 227, 236 and 238–244.
  `rfcs/0015-agentic-development.md`, PRC-009–015.
  `rfcs/0016-change-delivery-lifecycle.md`, DLV-013 and 020–023.
  `agents/prompts/compliance-verifier.md`, steps 1–4, and
  `agents/prompts/code-reviewer.md`, steps 1 and 3.
- S11. [Study](2882-8-codex-capabilities.md) and
  [tool evaluation](../engineering/tool-evaluations/codex.md) at `388d046`.
  OpenAI [Subagents][roles], [Hooks][hooks] and [Build skills][skills],
  undated, read directly online on 2026-12-15.

[pr323]: https://github.com/nobul-tech/viewsesh/pull/323
[pr324]: https://github.com/nobul-tech/viewsesh/pull/324
[pr326]: https://github.com/nobul-tech/viewsesh/pull/326
[mac]: https://github.com/nobul-tech/viewsesh/actions/runs/49600900984
[run]: https://github.com/nobul-tech/viewsesh/actions/runs/49639689516
[roles]: https://learn.chatgpt.com/docs/agent-configuration/subagents
[hooks]: https://learn.chatgpt.com/docs/hooks
[skills]: https://learn.chatgpt.com/docs/build-skills
