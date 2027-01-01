# RFC-0014 Rollout: Harness evaluation

- Supplement to: [RFC-0014](../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0014)

Completed companion document updates (`v1.2` through `v1.10`) and remaining
cross-document migration items moved from RFC-0014 under `D8326-004`.

## REF-0014-01

Completed companion document changes shipped on `main` (`v1.2` through
`v1.10`):

- Made alongside v1.10 (shared-harness consolidation,
  `M8326-004-shared-harness`): [RFC-0005](../../../rfcs/0005-agent-harness.md)
  and [RFC-0017](../../../rfcs/0017-harness-engineering.md) align on
  `REQ-HRN-153`, `156` to `165`, `REQ-HRN-171`/`172` (folding the unallocated
  slot `170` into `172`) and coverage obligations, while `rfcs/README.md`,
  `docs/features.json` and `docs/progress.md` record the updated ranges and
  status. Follow-up implementation and harness RFCs (`RFC-0018`,
  `RFC-0019`, `RFC-0020`, [RFC-0023](../../../rfcs/0023-harness-codex.md))
  cover `#201`, `#267` to `#271`, `#274`, `#275`, `#334`, `#344`, `#354` and
  `#176` (the open reserved slots `166` to `169`).
- Made with v1.8 (pull request #152, `8a736cd`, mission
  65ce-10-5-rfc14-v1-8): the generated `docs/engineering/rfc-summary.md`
  and `docs/engineering/context-profiles.md` (RFC-0014's version and
  sizes). v1.8 changes no requirement; its design text follows the code
  of pull requests #146 (`df1eb39`) and #149 (`ae12809`), and the ruling
  it applies is the session commander's Df9cf-018, so no other document
  needs a change.
- Made with v1.7 (pull request #140, `525377b`, mission
  65ce-4-budgets-and-decisions): `docs/decisions.md` (since-superseded
  D65ce-011),
  `docs/design-principles.md` (v1.42),
  [RFC-0005](../../../rfcs/0005-agent-harness.md) v1.15 (REQ-HRN-289 to
  292), the deterministic tier's budget constant and its tests
  (`tools/harness-eval/src/eval.ts`,
  `tools/harness-eval/test/eval.test.ts`), `docs/features.json`
  (REQ-HRN-152) and the generated `docs/traceability.md` and
  `docs/engineering/rfc-summary.md`.
- Made with v1.6 (pull request #96, `bc2ef53`, mission
  717a-26-unified-rfc-amendments-and-decisions): `docs/decisions.md`
  (D717a-013, D717a-017), `docs/design-principles.md` (v1.39),
  [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.22,
  [RFC-0005](../../../rfcs/0005-agent-harness.md) v1.13,
  [RFC-0004](../../../rfcs/0004-threat-model.md) v1.24,
  `docs/traceability.md` and `docs/engineering/rfc-summary.md`.
- Made with v1.5 (pull request #85, `cc5f919`, mission
  717a-17-accept-rfcs): [rfcs/README.md](../../../rfcs/README.md) (mark
  RFC-0014 Accepted), `docs/decisions.md` (D717a-010),
  `docs/design-principles.md` (v1.38), `docs/traceability.md` and
  `docs/engineering/rfc-summary.md`.
- Made with v1.4 (pull request #71, `3f1e784`, mission
  717a-2-decisions-allow-rules):
  [RFC-0005](../../../rfcs/0005-agent-harness.md) v1.10 (REQ-HRN-283 and
  284, since-superseded REQ-HRN-282, and "Harness permissions and allow
  rules"),
  [RFC-0004](../../../rfcs/0004-threat-model.md) v1.22 (cross-harness
  parity note and T13, T14, T16, T24, T26 updates),
  [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.20
  (REQ-BLD-116), [RFC-0010](../../../rfcs/0010-updates.md) v1.8,
  [credential deny rules](../credential-deny-rules.md) v1.6,
  `docs/decisions.md` v1.45 (D717a-001 to 007) and
  `docs/design-principles.md` v1.37.
- Made with v1.3 (pull request #60, `a036251`, mission
  40ff-12-rfc5-4-14-agy): [RFC-0005](../../../rfcs/0005-agent-harness.md)
  v1.9 (Antigravity harness generation, always-loaded context and
  over-budget policy, `compliance-verifier.md` and `rfc-writer.md`),
  [RFC-0004](../../../rfcs/0004-threat-model.md) v1.21 (REQ-SEC-164,
  Antigravity fail-open residual risk, RFC-0008 v1.16 and v1.19
  issue-writing/merge jobs in T14, local scheduled eval residual risk in
  T16, and `harness-eval`/`harness-status` split in T26) and
  [credential deny rules](../credential-deny-rules.md) v1.5.
- [rfcs/README.md](../../../rfcs/README.md#requirement-id-ranges): pull
  request #65 (`96d35d3`, mission 40ff-18) carved `REQ-HRN-150` to `169`
  beside RFC-0014's full `200` to `249` range, giving headroom to split
  Cursor and Antigravity profile probes in REQ-HRN-246 and for future
  post-acceptance amendments.
- [agentic development](../agentic-development.md) v1.17, made with v1.2
  (pull request #45, `96f6185`), section K ("Mistake to rule",
  "Rule-to-check map", "Harness review").
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) (Accepted):
  v1.16, on `main` since 2026-12-10 (pull request #48, `a31b6dd`), adds
  `harness:scheduled` and `harness:status` (`--issues`,
  `--release <tag>`) to "Script contract"; gives `harness-eval.yml` its
  `harness-status` job (`contents: read`, `issues: write`, no harness),
  which lands with `harness:scheduled`, and its `harness-eval` job
  (`contents: read`, `id-token: write`, `persist-credentials: false`,
  results as an artifact), which keeps the row's conditions; adds
  `release.yml`'s `harness-review` job; records the session commander and
  7-day deadline for REQ-BLD-239's issue; and adds the `harness-eval`
  label to `.github/settings.json`'s specification.

Still to make, each by its own pull request:

- [RFC-0005](../../../rfcs/0005-agent-harness.md) (Accepted): v1.7, on `main`
  since 2026-12-10 (pull request #44, `a71d4b8`), specifies the context
  profiles REQ-HRN-245 and 246 probe (REQ-HRN-250 to 253 and 255,
  since-superseded REQ-HRN-254, since-superseded REQ-HRN-256 and
  since-superseded REQ-HRN-257),
  supersedes REQ-HRN-055 by
  REQ-HRN-255, which REQ-HRN-214 cites, supersedes REQ-HRN-054 by
  REQ-HRN-266, and adds `gates:review` (REQ-HRN-263 and since-superseded
  REQ-HRN-264). Still to make, by a later RFC-0005 pull request or mission
  7141-70, which own those files:
  - `session-context` prints REQ-HRN-244's report beside REQ-HRN-217's
    notice and REQ-HRN-291's profile list, within REQ-HRN-290's 15,000
    characters.
  - The `session-commander` profile's body and the root `AGENTS.md`
    "Process for every task" gain one plain, positive line: at session
    start, put each open or overdue harness action you own to the
    commander as an RFI, with its predetermined action as the suggested
    answer, or delegate it.
  - The same body and "Process for every task" also say: run
    `npm run harness:status` when `session-context` names it.
  - "Moving to profiles" step 2 names the Cursor subagent path as
    unprobed until the open probe on headless subagents is answered.
