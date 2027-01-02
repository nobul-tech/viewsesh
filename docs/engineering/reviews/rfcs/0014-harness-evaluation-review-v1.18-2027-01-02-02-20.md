# RFC-0014 Review: Harness evaluation (v1.18)

- Review of: [RFC-0014](../../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0014)

## REV-0014-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0014-harness-evaluation.md (v1.18, #477), 47112b73..910b87b1 (delta b393e076..910b87b1)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 3 dispatched, 3 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 1 (1 resolved, 0 unresolved)
RECOMMENDATIONS: 10 (10 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned 910b87b1b88a1952cb4b1d73b3e1126b86f500b590aee845f055fb98fce97efb (non-squashed delta on b393e076) against base 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55; git diff b393e076 910b87b1 changes no RFC-0014 file (rfcs/0014-harness-evaluation.md, docs/engineering/rfcs/0014-harness-evaluation-*.md); Round 2 report docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-10.md; open issues #574 and #575 and their Round 2 follow-up comments; rfcs/0014-harness-evaluation.md lines 234 and 870-873; docs/engineering/rfcs/0014-harness-evaluation-rollout.md line 103; rfcs/0005-agent-harness.md lines 184, 192, 196, 197, 236, 243, 246; docs/engineering/rfcs/0005-agent-harness-history.md; tools/governance/src/governance-sync.ts; tools/governance/test/soft-caps.test.ts; tools/repo-check/src/doc-refs.ts; D1062-001, D2f16-036; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-02-20.md
```

## REV-0014-02: Subagent dispatch and consolidation

- **Pinned commit:**
  `910b87b1b88a1952cb4b1d73b3e1126b86f500b590aee845f055fb98fce97efb`, the
  worktree head, a non-squashed delta on the Round 2 report commit
  `b393e076`. The delta touches RFC-0005, RFC-0008 and derived indexes only;
  the two `rfc-index.json` hunks change the `chars` values of RFC-0005 and
  RFC-0008. No RFC-0014 file changed, and no force-push or squash was found.
- **Dispatch:** targeted Round 3 verification (`REQ-GOV-023`) of the passes
  with open findings. Three isolated read-only `general-purpose` workers on
  Opus ran in parallel: Pass 0 (`R2-REC-01` and the ledger's correction to
  the Round 1 `R1-REC-02` rationale), Pass 2 (`R2-REC-02`) and Pass 4
  (`R2-REC-03`, `R2-REC-04`). Three dispatched, three completed, zero
  retries. Passes 1 and 3 had no open finding after Round 2, and RFC-0014 is
  unchanged since that round, so their Round 2 results stand; `PASSES:` lists
  all five on that basis.
- **Circuit-breaker:** every open ID has origin Round 2, so Round 3 is
  `origin + 1` for each. Open total fell from 8 (Round 1) to 4 (Round 2) to
  0, so no halt applies.
- **Duplicates merged:** all three workers reported the same observation:
  the Round 2 items deferred to #574 and #575 live in issue comments, and
  neither issue body's `## Scope` or `## Definition of done` checklist names
  them. Pass 0 drafted it as a `REC`. The consolidation drops it as a
  finding: it concerns issue-tracker hygiene, not RFC-0014 text, and each
  `Deferred` row meets the template's condition of a tracked open `#NNN`
  issue holding the item. It goes to the calling session as a
  recommendation in the hand-back (the same pattern applies to the RFC-0005
  `R2-REC-01` row deferred to #575).
- **Routed wording nit:** the ledger's correction paragraph and the #574
  comment call the `--check` drift failure a "warning code", but
  `output-drifted` is an error diagnostic with exit 1
  (`tools/governance/src/governance-sync.ts`, around lines 2096-2099). The
  item still points at the right lines and asks for the right fix; the
  wording goes to the calling session for the #574 implementation, with no
  effect on any disposition.

## REV-0014-03: Consolidated findings

None.

## REV-0014-04: Disposition Ledger

Round 3 ledger rows (the Round 1 rows closed in Round 2 stay closed):

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R2-REC-01` | `REC` | `Deferred` (accepted) | Open #574, comment item "`REQ-HRN-201` finding names": names the `REQ-GOV-077` cap report and drift failure in `tools/governance/src/governance-sync.ts`, asks for messages that meet `REQ-HRN-201` with a requirement-named test. Premise verified at the pin: warning templates near lines 1844-1846 and 1902-1904 carry codes `rfc-summary-row-cap` and `rfc-summary-total-cap` and no REQ ID; `tools/governance/test/soft-caps.test.ts:431-432` asserts only exit code, summary path and rerun command; `rfcs/0014-harness-evaluation.md:234` unchanged. The ledger's correction paragraph withdraws the Round 1 claim as the Round 2 resolution condition asked (Pass 0) |
| `R2-REC-02` | `REC` | `Deferred` (accepted) | Open #575, comment item "RFC-0014 \"Must-fail proofs\" coverage": lists exactly `REQ-HRN-174`, `182`, `186`, `187`, `286`, `293` and `296` and requires an amendment with `rfc-reviewer` and tests; the #575 body's scope constraint pairs each new or amended failure clause with a negative control (`REQ-GOV-029`). Verified at the pin: `rfcs/0014-harness-evaluation.md:870-873` omits those seven rows, each of which holds an `agents:sync` failure or report clause in `rfcs/0005-agent-harness.md`; widening the list is behavioral, so deferral out of a `D1062-001` citation-only amendment is correct (Pass 2) |
| `R2-REC-03` | `REC` | `Deferred` (accepted) | Open #574, comment item "Lineage across version possessives": names the exact shape and asks for a fixture in which `294` and `295` keep no `supersedes` exemption from `275`, matching the Round 2 resolution condition. Verified at the pin: `rfcs/0014-harness-evaluation.md:871-873` carries the shape, and `tools/repo-check/src/doc-refs.ts` continues chains only across `,`, `, and` and ` and `, so the risk is future-only as the item states (Pass 4) |
| `R2-REC-04` | `REC` | `Deferred` (accepted) | Open #575, comment item "RFC-0014 rollout owner for RFC-0005 'Still to make' items": asks to find or file the owning issue and cite it at rollout line 103, the first option of the Round 2 resolution condition. Verified at the pin: `docs/engineering/rfcs/0014-harness-evaluation-rollout.md:103` and the four items after it cite no issue (Pass 4) |

Every open Round 2 ID is covered with an allowed disposition whose premises
hold on disk, so the ledger is complete. Cumulative totals: 1 `RISK` (1
resolved) and 10 `REC` (10 resolved); nothing stays open.

## REV-0014-05: Verification evidence

- `git rev-parse HEAD` confirms the pin; `git status --porcelain` was empty
  at the start of this run.
- `git diff --stat b393e076 910b87b1` and
  `git diff b393e076 910b87b1` over the four RFC-0014 files and
  `docs/engineering/rfc-index.json`: no RFC-0014 change; the index hunks are
  the RFC-0005 and RFC-0008 `chars` values.
- Round 3 ledger section "RFC-0014 v1.18" read in full against the Round 2
  report's resolution conditions.
- The orchestrator spot-checked the central claims directly: the #574
  follow-up comment body (both RFC-0014 items present) through `gh api`, and
  #575 open through `gh issue view`. Workers read both issues with their
  comments and the pinned file lines named in the ledger table.
- `npm run check:review` on this report is run by the orchestrator after
  writing and again by the calling session.
