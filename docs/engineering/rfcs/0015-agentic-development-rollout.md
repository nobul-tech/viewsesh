# RFC-0015 Rollout: Agentic development process

- Supplement to: [RFC-0015](../../../rfcs/0015-agentic-development.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0015)

Source IDs `(S4)` through `(S7)` resolve to
[RFC-0015, Sources](../../../rfcs/0015-agentic-development.md#sources).

## REF-0015-01

Cross-document rollout and follow-up checklist for RFC-0015.

Already merged on `main`:

- `docs/decisions.md` (D40ff-009 to 011), `docs/design-principles.md` (v1.36)
  and prompts `agents/prompts/compliance-verifier.md` and
  `agents/prompts/rfc-writer.md` (mission `40ff-10-decisions-2`, PR #57).
- [rfcs/README.md](../../../rfcs/README.md) (`REQ-PRC-001` and up) and
  [agentic-development.md](../agentic-development.md) v1.18 (marking
  non-authoritative reference, raised thresholds and Accepted RFC-0004; mission
  `40ff-13-rfc15-process`, PR #58, `1225ab4`).
- Root `AGENTS.md`, [RFC-0007](../../../rfcs/0007-agent-attestation.md) v1.4 and
  [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.19 (mission
  `40ff-11-rfc7-8-merge`, PR #59, `55cb4e4`), plus
  [RFC-0005](../../../rfcs/0005-agent-harness.md) v1.9,
  [RFC-0004](../../../rfcs/0004-threat-model.md) v1.21 and
  [RFC-0014](../../../rfcs/0014-harness-evaluation.md) v1.3 (mission
  `40ff-12-rfc5-4-14-agy`, PR #60, `a036251`).
- `.github/PULL_REQUEST_TEMPLATE.md` (`Depends on:`, `Agent-Session:`,
  `Compliance review`, 1,500/800 thresholds; REQ-PRC-005) and
  `agents/prompts/code-reviewer.md` v1.1 (step 4 RFC-0015 link and step 5
  1,500/800 `NON-BLOCKING` rule; REQ-PRC-008) (mission `40ff-18`, PR #65,
  `96d35d3`).
- `tools/md-lint/src/pr-review-check.ts` (`ci:doc-review`, REQ-PRC-026) and
  initial `tools/ci/src/pr-metadata.ts` and `tools/ci/src/pr-size.ts` (mission
  `717a-13`, PR #79, `dd593fa`).
- v1.1 acceptance updates ([rfcs/README.md](../../../rfcs/README.md),
  `docs/decisions.md` D717a-011, `docs/design-principles.md` v1.38,
  `agents/prompts/doc-reviewer.md`, `agents/rules/harness.md`,
  [agentic-development.md](../agentic-development.md) v1.19,
  `docs/traceability.md`, `docs/engineering/rfc-summary.md`; mission
  `717a-17-accept-rfcs`, PR #85, `cc5f919`).
- `agents/risk-tiers.json` (REQ-PRC-006), `tools/repo-check` checks for
  REQ-PRC-005 and REQ-PRC-006, and `package.json`/`pr.yml` wiring for `pr-base`,
  `ci:pr-metadata`, `ci:pr-size` and `ci:doc-review` (mission `717a-19`, PR #86,
  `9b0c4f1`).
- `tools/ci/src/pr-metadata.ts` alignment with v1.1's reconciled REQ-PRC-001/002
  grammar (RFC-0007 REQ-HRN-104) and `docs/features.json` `F-PRC-*` entries for
  the partly superseded `REQ-PRC-001` to `027` (successors `REQ-GOV-023` and
  `REQ-PRC-098`, `100`, `101`, `121` and `122`; mission `717a-21`, PR #88,
  `7d7e525`).

Still needed in follow-up pull requests:

- `agents/prompts/code-reviewer.md`: add flaky-test quarantine `.skip` handling
  (REQ-PRC-024).
- `agents/profiles/` and [RFC-0005](../../../rfcs/0005-agent-harness.md): update
  `session-commander` and `code-reviewer` context profiles to read RFC-0015 in
  place of non-authoritative `agentic-development.md`.
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) already specifies
  the
  [metadata and size scripts](../../../rfcs/0008-repository-build-release.md#script-contract)
  and
  [checks on every PR base](../../../rfcs/0008-repository-build-release.md#ci-workflows)
  (S4). Proposed follow-ups cover the RFC-0015 exemptions in
  [Bot pull requests](../../../rfcs/0008-repository-build-release.md#bot-pull-requests)
  (REQ-BLD-055), a citation to REQ-PRC-006 in REQ-BLD-070 and a replacement for
  REQ-BLD-097. The proposed replacement would allow a temporary `.skip` when
  `Test changes` cites an open quarantine issue with evidence of intermittent
  failure (REQ-PRC-024).
- [RFC-0014](../../../rfcs/0014-harness-evaluation.md): register RFC-0015's
  model-judged requirements (including `REQ-PRC-134` pre-implementation test
  review at `pass^3 = 1` under `#372`, `D1062-006`) under "Model-judged
  requirements" (REQ-HRN-236). `REQ-PRC-134` applies immediately as blocking
  reviewer guidance without a CI gate while `F-PRC-018` remains `"failing"`
  pending `#372` behavioural proof, subject to `REQ-PRC-130` rollback on
  `> 20%` false-positive halts or net-negative catch. Residual risk (`P24`):
  `agents/rules/tests.md` delivers `REQ-PRC-134`/`REQ-BLD-236` pointers to
  Cursor (`.cursor/rules/tests.mdc`), while full `tdd/SKILL.md` delivery on
  Cursor and OpenCode remains tracked by the harness owner until `#431`
  (`RFC-0039`) and Proposed `RFC-0019` land.
- Review the [template's test plan](../../../rfcs/TEMPLATE.md#test-plan) against
  [RFC-0000's proof tags](../../../rfcs/0000-rfc-process.md#proof-tags) when
  updating the test strategy.
- [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md) (mission
  65ce-12): its maintenance section runs REQ-PRC-102 in the weekly job, adds
  note 65ce-15's items 16 to 19 to the schedule and the queue-hygiene pass to
  the `maintainer` skill (D65ce-049).
- Align [RFC-0005](../../../rfcs/0005-agent-harness.md) and the REQ-HRN-290
  startup report with the
  [milestone counts decision](../../../rfcs/0015-agentic-development.md#work-queue).
- [RFC-0008](../../../rfcs/0008-repository-build-release.md): "Script contract"
  gains `status` (REQ-PRC-105, v0.1).
- The aitools `/handoff` skill cites each open item by issue number with its
  condensed form, as REQ-PRC-101 asks (nobul-tech/aitools#256, D65ce-025).
- The queue's own work is in the queue: #239 (REQ-PRC-099's check), #240
  (behavioural cases for REQ-PRC-095 to 101), #202 (REQ-PRC-102 and the snapshot
  for REQ-PRC-123), #241 (REQ-PRC-133), #242 (REQ-PRC-105 and the `status` row)
  and #243 (REQ-PRC-106's review).

## REF-0015-02

Answered RFC-0015 question: shared PR-body parser and bot allow-list.

- Should `ci:pr-metadata` (REQ-PRC-001 to 004) and `ci:doc-review` (RFC-0005
  REQ-HRN-016, REQ-HRN-278 and REQ-PRC-026, in
  `tools/md-lint/src/pr-review-check.ts`) share a common PR-body parser and
  RFC-0008 REQ-BLD-055 bot allow-list helper? Answered in v1.5 by
  [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md#pre-flight-parser-and-hook)
  REQ-DLV-010, which specifies one module, `tools/ci/src/pr-body.ts` (target
  v0.0), that parses the PR body for every check that reads it, `ci:doc-review`
  included, and a contract test that fails when a consumer parses a heading
  differently. Both checks already read the bot allow-list from
  `.github/bot-authors.json`, the one list RFC-0008 REQ-BLD-055 defines.

Under D65ce-020, [#341](https://github.com/nobul-tech/viewsesh/pull/341) landed
the shared parser (S5). The metadata and doc-review checks use separate helpers
to read the same bot list (S6, S7).
