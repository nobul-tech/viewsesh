# RFC-0014 rollout: Completed document changes

Archived completed document-change records for
[RFC-0014](../../../rfcs/0014-harness-evaluation.md) under `D8326-004`.

## Completed document changes on main

Completed document changes shipped in earlier RFC-0014 versions (v1.2
through v1.8):

- Made with v1.8 (pull request #152, `8a736cd`, mission
  65ce-10-5-rfc14-v1-8): the generated `docs/engineering/rfc-summary.md`
  and `docs/engineering/context-profiles.md` (RFC-0014's version and
  sizes). v1.8 changes no requirement; its design text follows the code
  of pull requests #146 (`df1eb39`) and #149 (`ae12809`), and the ruling
  it applies is the session commander's on RFI 65ce-10-A, so no other
  document needs a change.
- Made with v1.7 (pull request #140, `525377b`, mission
  65ce-4-budgets-and-decisions): `docs/decisions.md` (D65ce-011),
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
  [RFC-0005](../../../rfcs/0005-agent-harness.md) v1.10 (REQ-HRN-282 to
  284 and "Harness permissions and allow rules"),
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
  beside RFC-0014's full `REQ-HRN-200` to `249` range, giving headroom
  to split Cursor and Antigravity profile probes in REQ-HRN-246 and for
  future post-acceptance amendments.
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
  7-day deadline for REQ-BLD-095's issue; and adds the `harness-eval`
  label to `.github/settings.json`'s specification.
