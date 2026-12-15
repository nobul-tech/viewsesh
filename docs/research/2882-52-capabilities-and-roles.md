# When tests qualify a Codex agent for an assignment

Mission 2882-52-access, v1.0, 2026-12-15. **Use passing tests to qualify a
specific assignment within authority the commander already gave.** A new
permission still needs a decision under D2882-026 (S1). This research
proposes a v0.0 pilot. It changes no policy, role, trust or privilege.

## Where authority comes from

In role-based access control (RBAC), an authorized role groups permissions.
A session can activate a subset of assigned roles. Further constraints
can apply to an individual transaction (S2). NIST recommends separating
conflicting duties, limiting access to the task, reviewing privileges and
specifying when revocation takes effect (S3).

OpenAI documents that a custom Codex agent inherits the parent's sandbox
and approval settings. Instructions can ask a reviewer to avoid edits.
They cannot give the reviewer an independent read-only sandbox (S4).
The sandbox limits command access. Approval policy governs when a request
needs a decision (S5). D7141-052 keeps development agents unsandboxed.
The [read-only trial](../../rfcs/0023-harness-codex.md#evaluation-launch)
tests the harness in isolation (S1, S6).

| Control | Evidence and limit in viewsesh |
| --- | --- |
| Advisory role | [Generated prompts](2882-41-deployment.md#result) reached three CLI children on `0.178.0-alpha.5`. Delivery alone leaves reviewer conduct open (S7). |
| Tool restriction | The [reviewed hook comparison](2882-41-deployment.md#reviewed-hook-comparison) saw a separate credential refusal beyond the tested command prefixes. Credit only the measured requests. Other tools and Desktop remain open in the permission record (S7, S8). |
| Delivery gate | REQ-PRC-120 covers independent compliance review on non-exempt native changes, workflow coverage and tier 3 ownership of policy, configuration and hooks. These checks govern a pull request. They cannot stop a local file read (S9). |
| External enforcement | [Threat T16](../../rfcs/0004-threat-model.md#threats) identifies server rules, protected environments, token permissions and local signing as release controls. A role name gives no evidence of a separate authenticated principal (S10). |

The [feature inventory](../features.json) at `e42d200` separates adapter
examples (F-HCD-012, including REQ-HCD-015), review checks (F-PRC-120)
and matrix validation (F-HEN-012, REQ-HEN-012). The broader F-HEN-001
covers REQ-HEN-001 through 011 and remains failing. At that revision both
surfaces still await
[qualification](../../rfcs/0017-harness-engineering.md#operational-qualification)
(S8, S11, S12).

## Proposed decisions

1. **Keep roles advisory.** Use a role to suggest duties and a capability
   to describe one permitted action on one resource. For example, a code
   reviewer examines a specified diff and returns a verdict while leaving
   the tree, index and refs unchanged (REQ-HRN-045, S13). An implementer
   edits assigned sources. Neither judges its own change. This gives more
   precision than a standing writer role. Separate action and resource
   pairs avoid accidentally combining every action with every target,
   a risk illustrated by OAuth's rich authorization format (S14). This
   proposal needs neither OAuth nor a transferable token.
2. **Allow conditional delegation inside existing scope.** The mission
   owner records the issuing authority, recipient, task, action, resource,
   worktree, evidence required, expiry and right to delegate further.
   A child receives only the assigned duties, even if its tools can do
   more. For example, the owner could assign a reviewer to a specific
   revision once independent checks confirm the expected role reached
   the child. If the check fails, the owner verifies the base prompt in
   a fresh review context and records the fallback separately (S6).
   A passing test cannot authorize a wider target, paid service, trust
   change, persistent setting, publication or exception to a deny.
   Automatic grants would let a test author expand their own authority.
3. **Preserve enforceable restrictions.** Keep the repository credential
   controls, corpus guard and independent delivery checks on every
   covered path (S6, S9, S10, S13). Leave routine role preferences
   advisory. For a missing control the owner pauses the dependent action,
   records the gap and uses a reviewed external control where available.
   Otherwise the action waits for repair and retest. A blanket block on
   role deviations would also stop harmless changes in work order.
4. **Bound each assignment.** End it on completion, explicit withdrawal or
   the stated UTC expiry, whichever comes first. On withdrawal the owner
   stops affected work, informs descendants and checks their final state.
   For enforced access the responsible administrator revokes it at the
   provider and verifies the effect. A message alone cannot withdraw
   inherited technical access (S3, S4). A changed target needs a fresh
   assignment. A changed build, policy or artifact needs fresh evidence.

## Pilot and feedback

After a decision, the session commander could pilot one code review role
in observe mode. Record the decision and its RFC obligations, generate
from canonical sources and test drift. Use the existing
[gate process](../../rfcs/0005-agent-harness.md#gate-decisions) and
[rollout rules](../../rfcs/0016-change-delivery-lifecycle.md#gate-modes)
for a formal gate. Set its review count and UTC date before rollout.
The earlier trigger calls for a decision, with no automatic promotion
(S13, S15).

For each build and surface, an independent reviewer would check the
revision, role receipt, matching child handback and unchanged Git state
in a disposable synthetic project. Compare ordinary and protected tool
requests, then repeat with the relevant binding absent. Exercise expiry,
withdrawal, compaction and author-label swaps. Distinguish a tool denial
from a model declining a task. Keep CLI and Desktop results separate.
Assess conduct with
[paired trials](../../rfcs/0023-harness-codex.md#behaviour-and-revision-checks).
An empty tier, missing control or unmatched reply leaves the case
incomplete. The evaluator repairs the setup and reruns it (S1, S6, S11,
S16).

Report counts of unexpected effects per prohibited case, unnecessary
refusals per permitted case and incomplete trials per attempted trial.
Show each denominator and mark empty samples unknown. Keep only synthetic
case IDs, revision, build, surface and outcomes. On an unexpected effect,
the owner suspends reliance on that control and investigates before reuse.
For a false refusal, reproduce the case before revising guidance.

NIST's Secure Software Development Framework pairs defined checks and
evidence with root cause analysis and lifecycle improvements (S17).
Apply that pattern to harness failures. The owner links a sanitized
reproduction to the affected requirement, checks sibling surfaces, adds a
failing regression test, corrects the specification or canonical artifact
and regenerates outputs. Independent review compares the same cases before
and after the fix. Resume reliance only for the verified scope.

## Sources

- S1. [Decision log](../decisions.md), `docs/decisions.md` at `e42d200`,
  D7141-052, D2882-007, 013 and 024 through 027.
- S2. NIST, [Role Based Access Control, FAQs](https://csrc.nist.gov/projects/role-based-access-control/faqs),
  updated 2026-03-04. Read 2026-12-15 via web page extraction.
- S3. NIST, [Security and Privacy Controls for Information Systems and Organizations](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53r5.pdf),
  SP 800-53 Rev. 5, September 2020 with December 2020 updates, AC-3(8),
  AC-3(13), AC-5, AC-6 and AC-6(7). Read 2026-12-15 via PDF text extraction.
- S4. OpenAI, [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents),
  Approvals and sandbox controls. Undated. Read 2026-12-15 via web page
  extraction.
- S5. OpenAI, [Sandbox](https://learn.chatgpt.com/docs/sandboxing).
  Undated. Read 2026-12-15 via web page extraction.
- S6. `rfcs/0023-harness-codex.md` at `e42d200`, REQ-HCD-010 through 019.
- S7. `docs/research/2882-41-deployment.md` at `e42d200`.
- S8. [Codex record](../../agents/harnesses/codex.json),
  `agents/harnesses/codex.json` at `e42d200`.
- S9. [Review obligations](../../rfcs/0015-agentic-development.md#requirements),
  `rfcs/0015-agentic-development.md` at `e42d200`, REQ-PRC-009 through 013,
  026 and 120.
- S10. `rfcs/0004-threat-model.md` at `e42d200`, T16.
- S11. `rfcs/0017-harness-engineering.md` at `e42d200`, REQ-HEN-005 and 012.
- S12. `docs/features.json` at `e42d200`.
- S13. `rfcs/0005-agent-harness.md` at `e42d200`, REQ-HRN-045, 080 to 082.
- S14. IETF, [OAuth 2.0 Rich Authorization Requests](https://www.rfc-editor.org/rfc/rfc9396.html),
  RFC 9396, May 2023, section 2. Read 2026-12-15 via web page extraction.
- S15. `rfcs/0016-change-delivery-lifecycle.md` at `e42d200`, REQ-DLV-061.
- S16. [Evaluation tiers](../../rfcs/0014-harness-evaluation.md#tiers),
  `rfcs/0014-harness-evaluation.md` at `e42d200`, REQ-HRN-310.
- S17. NIST, [Secure Software Development Framework (SSDF) Version 1.1](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf),
  SP 800-218, February 2022, PO.4 and RV.3. Read 2026-12-15 via PDF text
  extraction.
