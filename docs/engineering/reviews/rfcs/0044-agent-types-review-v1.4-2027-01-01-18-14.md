# RFC-0044 Review: Agent types (v1.4)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0044-agent-types.md (v1.4, #475), acceptance and citation-only delta 908763f9..b0b07712
ROUND: 7
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 and D2f16-041 of the acceptance commit 8c5b9ea3 and the REF-0044-04 rewording 564a2d2c; pinned commit b0b07712777edde1bf772e2c73dcfc319c0816a8ad05b1a4fc1967909a7a82e5; base 908763f9 (the replayed copy of the Round 6 pin d64c3d73 per the branch replay onto origin/main f26c18f4); git diff 908763f9 b0b07712 over rfcs/0044-agent-types.md, docs/engineering/rfcs/0044-agent-types-reference.md, docs/engineering/rfcs/0044-agent-types-history.md and docs/engineering/rfcs/0044-agent-types-test-plan.md (test plan unchanged); D2f16-049 present and not superseded at docs/decisions.md:523 of b0b07712 (REQ-GOV-034); D7141-041, D1062-001, D2f16-048; rows read with npm run rfc: REQ-GOV-060 (RFC-0040), REQ-HRN-179, 183, 254, 271, 281, 294, 295 (RFC-0005), REQ-ISS-016 (RFC-0041); tools/agent-sync/src/overflows.ts and sync.ts; agents/rules/rfcs.md; npm run check:refs on the three changed files exit 0, 0 blocking; npm run governance:sync -- --check ok; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-08-27.md; docs/engineering/reviews/RRR-TEMPLATE.md; PASSES lists the one pass run (Pass 0; Passes 1 to 4 own no item of an acceptance and citation-only change); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0044-agent-types-review-v1.4-2027-01-01-18-14.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Scope of the review.** The last committed report of RFC-0044,
  [08-27](0044-agent-types-review-v1.3-2027-01-01-08-27.md), passed v1.3 at
  `d64c3d73`. The branch was then replayed onto `origin/main` `f26c18f4`
  (`#554`); `d64c3d73` became `908763f9`. Two later commits change RFC-0044
  files: `564a2d2c` rewords the `REF-0044-04` area-rule budget row for
  `REQ-HRN-294`, and `8c5b9ea3` accepts the RFC (frontmatter, `v1.4`
  `Versions:` entry, `v1.1` archived, `REF-0044-03` binding sentence). This
  run reads every claim of that delta, and of the sentences, rows and
  `Versions:` list it touches, under the review ceiling: blocking findings
  only. RFC-0044 does not exist on `origin/main`, so no `main` text meets
  branch text in its files.
- **Pinned commit:** `b0b07712`. `git status --porcelain` was empty at
  dispatch.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker ran
  as a general-purpose agent under read-only instructions, because the
  harness offers no `research` type. It checked six claim groups: C1
  frontmatter and `accepted_by`; C2 every clause of the `v1.4` entry; C3 the
  `Versions:` rules and the `v1.1` archive; C4 the `REF-0044-03` binding
  sentence and the table it governs; C5 the `REF-0044-04` budget row against
  `REQ-HRN-294`, `REQ-HRN-295` and the generator; C6 the rest of the delta.
  No change falls in the domain of Passes 1 to 4 (no scope, interface,
  security or rollout obligation changed), so they were not run.
- **Finding IDs:** no Round 7 finding ID of RFC-0044 existed before this
  run.
- **Consolidation:** the worker returned zero blocking findings and one
  observation on unchanged text. The orchestrator re-read the rows behind
  C2(f) and the observation on disk and kept it as an observation. Nothing
  was merged or dropped, and no prose nit was routed.
- **Observation (not a finding; unchanged text, non-blocking under the
  ceiling; for `#546`):**
  - O1. The `REF-0044-04` residual row at
    `docs/engineering/rfcs/0044-agent-types-reference.md:333` says it is
    "unstated" whether the RFC-0041 amendment gives superseded
    `REQ-ISS-016` a `Superseded by` fresh row. At the pin RFC-0041 does
    ("Superseded by REQ-ISS-018 (v1.11)"), so the gap the row tracks has
    closed and its trigger ("The next amendment of RFC-0044") has arguably
    fired with `v1.4`. The row predates `908763f9` and Rounds 5 and 6 passed
    it; a later edit can close or remove it.

## REV-0044-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each claim of the delta was checked:

- **Frontmatter** (`rfcs/0044-agent-types.md:1-10`): `status: Accepted`,
  `accepted_date: "2027-01-01"`, `accepted_by: D2f16-049`,
  `version: "1.4"`, in the `REQ-GOV-060` key order. `version` equals the
  top `Versions:` entry. `D2f16-049` sits at `docs/decisions.md:523` of
  `b0b07712`, dated 2027-01-01, accepts RFC-0044 with the first agent-sync
  pull request of `#475`, and has an empty `superseded_by` cell
  (`REQ-GOV-034`).
- **`v1.4` entry** (`rfcs/0044-agent-types.md:24-34`): it records
  `D2f16-049`; `D7141-041` freezes requirement IDs of an Accepted RFC; the
  delta changes no `REQ-AGT` row, so "change no obligation" holds under
  `D1062-001`. The lineage wording it logs is present at the pin in
  `REQ-AGT-001`, `003` and `005`, Design, `REF-0044-03` and `REF-0044-04`
  (reference `:333`). The `Superseded by` cells read 179 by 186, 183 by
  187, 271 by 188, 281 by 189 and `REQ-ISS-016` by `REQ-ISS-018`.
  `REQ-HRN-254` reads "Superseded by REQ-HRN-294 and REQ-HRN-295 (v1.36)",
  and `REF-0044-04` no longer cites `REQ-HRN-254`.
- **`Versions:` rules** (`REQ-GOV-016`): three inline entries (`v1.4`,
  `v1.3`, `v1.2`); the pointer reads "Older versions (v1.0 to v1.1)" and
  links the history anchor; the `v1.1` bullet removed from the RFC and the
  one added to `docs/engineering/rfcs/0044-agent-types-history.md` are
  identical line for line, newest first, under an updated intro sentence.
- **`REF-0044-03` binding sentence** (reference `:195-199`): true at the
  pin. RFC-0005 and RFC-0041 are Accepted and unedited by RFC-0044;
  "Since its acceptance (`D2f16-049`)" fits the decision's acceptance
  mechanism; superseded `REQ-HRN-183` narrows the read-only clauses under
  `P19`. No sentence of the table (`:201-217`) or the Order prose after it
  is made false by acceptance.
- **`REF-0044-04` budget row** (reference `:325`): `REQ-HRN-294` makes a
  profile over budget exit 0 with a report and an Overflows row, failing
  only above the context-window bound; `REQ-HRN-295` defines the tracked
  row; `tools/agent-sync/src/overflows.ts` and `sync.ts` implement that
  ("a budget is soft (reported and recorded)"), agreeing with `D2f16-048`.
  "9,329 characters of room at `410b444a`" stays a dated fact.
  `agents/rules/rfcs.md` names RFC-0044 in its frontmatter list only, as
  the session ruling requires.
- **References:** `npm run check:refs` on the RFC and its reference and
  history supplements reports 0 blocking, 0 warnings and 0 waivers, exit 0.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0044-04: Disposition Ledger

This is the Round 7 ledger of RFC-0044. Round 5 left nothing open for it,
Round 6 raised no finding on it (the
[05-45](0044-agent-types-review-v1.3-2027-01-01-05-45.md) and
[08-27](0044-agent-types-review-v1.3-2027-01-01-08-27.md) runs), and the
round closed by ruling. The cumulative 72-row ledger audited in
[05-00](0044-agent-types-review-v1.3-2027-01-01-05-00.md) is unchanged: the
delta changes no `REQ-AGT` row. The ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open after Round 6 | None | No row audited | `b0b07712`; the delta from `908763f9` changes only the frontmatter, `Versions:`, the history supplement and the two reference sentences listed in `REV-0044-03` |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: 33, 20, 22, 0 and 0 for Rounds 1 to 5, 0 in Round 6
and 0 in this run.

## REV-0044-05: Verification evidence

- `git log --oneline` over the RFC-0044 files lists `8c5b9ea3` and
  `564a2d2c` after `27c88005`; the replay map pairs `d64c3d73` with
  `908763f9`.
- `git diff 908763f9 b0b07712` over the four RFC-0044 files was read in full
  by the orchestrator: three files change, the test plan does not.
- `git show b0b07712:docs/decisions.md` holds `D2f16-049` at line 523.
- The orchestrator ran `npm run --silent rfc -- 5 --req REQ-HRN-254` and
  read reference `:193-222` and `grep -n "ISS-016"` over the reference
  supplement to check the worker's C2(f), C4 and O1 claims on disk. The
  worker ran `npm run --silent rfc` for `REQ-GOV-060` (RFC-0040),
  `REQ-HRN-179`, `183`, `254`, `271`, `281`, `294`, `295` and `REQ-ISS-016`,
  `npm run --silent governance:sync -- --check` ("ok (check; 4 outputs)")
  and `npm run --silent check:refs` on the three changed files ("0
  blocking"), and read `tools/agent-sync/src/overflows.ts`,
  `tools/agent-sync/src/sync.ts` and `agents/rules/rfcs.md`.
- Worker: one worker, zero file writes and zero git mutations.
  `git status --porcelain` was empty at dispatch; afterwards it showed only
  sibling Round 7 reports of RFC-0000 and RFC-0040, which this run did not
  write, and this report.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0044, `npm run agents:sync`, any test suite and `npm run check`.
- `npm run check:review` on this report: run after writing. The calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
