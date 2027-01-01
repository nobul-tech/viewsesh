# RFC-0044 Review: Agent types (v1.3)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0044-agent-types.md (v1.3, #475), citation-only cleanup 80283e6a..d64c3d73
ROUND: 6
PASSES: 0
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 after the Round 5 ceiling (D2f16-036) of the citation-only cleanup under D1062-001 that landed after the Round 6 pin; pinned commit d64c3d730941248d6f827e61bdc3bff74318d7f4acf1306486ca35f1226df69c, base 80283e6aaa322fcba7528b93acafd1f4fc39e198d0720a81db621ce4b1032776 (the 05-45 pin 4a6da7be on this branch); git diff 80283e6a d64c3d73 over rfcs/0044-agent-types.md, docs/engineering/rfcs/0044-agent-types-reference.md, docs/engineering/rfcs/0044-agent-types-history.md and docs/engineering/rfcs/0044-agent-types-test-plan.md (net change is 48faa0b9 alone; 4edd7d95 and 8f3dff42 cancel out; history and test plan unchanged); successor rows read with npm run rfc: REQ-HRN-179 to 186, 183 to 187, 271 to 188, 281 to 189 in rfcs/0005-agent-harness.md and REQ-ISS-016 to 018 in rfcs/0041-github-issue-governance.md; rfcs/0044-agent-types.md:5 version 1.3; npm run check:refs on the two changed files exit 0, 0 blocking; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-45.md; docs/engineering/reviews/RRR-TEMPLATE.md; decisions D1062-001, D2f16-026, D2f16-036, D2f16-041; PASSES lists the one pass run (Pass 0; Passes 1 to 4 own no item of a citation-only change); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-08-27.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Scope of the review.** The Round 6 verification run
  [05-45](0044-agent-types-review-v1.3-2027-01-01-05-45.md), pinned to
  `4a6da7be` (`80283e6a` on this branch), found the four RFC-0044 files
  unchanged since Round 5. Three later commits changed two of them without
  a reviewer run: `48faa0b9` moved citations of the superseded
  `REQ-HRN-179`, `183`, `271`, `281` and `REQ-ISS-016` to their successors
  or marked them superseded, `4edd7d95` added a `Versions:` entry and
  version `1.4`, and `8f3dff42` removed that entry and restored `1.3` and
  the history supplement. This run checks that net change only, line by
  line, under the review ceiling: blocking findings only. It is recorded as
  `ROUND: 6`, like the other verification runs of this round.
- **Pinned commit:** `d64c3d73`. `git diff --stat 80283e6a d64c3d73` over the
  four RFC-0044 files lists two files, 26 insertions and 24 deletions:
  `rfcs/0044-agent-types.md` and
  `docs/engineering/rfcs/0044-agent-types-reference.md`. `git status
  --short` showed only the seven uncommitted `...-08-17.md` closure records
  before dispatch and after the worker returned.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 0 worker
  (specification precision and evidence) ran as a general-purpose worker
  under read-only instructions, because the harness offers no `research`
  type. It checked each changed line against the successor row, the
  requirement obligations, the frontmatter, the nearby prose and
  `check:refs`. No change falls in the domain of Passes 1 to 4 (no scope,
  interface, security or rollout text changed), so they were not run.
- **Finding IDs:** no Round 6 finding ID of RFC-0044 existed before this
  run (`grep` for `R6-` over the RFC-0044 reports printed nothing).
- **Consolidation:** the worker returned one candidate correction and
  applied the strictest reading of "the successor carries the same
  obligation". It said itself that a lineage reading makes the candidate
  non-blocking. The orchestrator demoted it to an observation (O1 below)
  after reading the rows on disk. Rows `REQ-HRN-186` to `189` and
  `REQ-ISS-018` were written to apply the `REQ-AGT` narrowing already. Each
  changed sentence names the superseded row first, labels it
  "superseded", and quotes text that row holds. "(now Y)" names the row
  that replaced it. Each quotation and each "narrowed by" claim therefore
  stays true of the row it is attributed to, and no reader is sent to a
  row that lacks the obligation the sentence states. Nothing was merged or
  dropped, and no prose nit was routed.
- **Observations (not findings; non-blocking under the ceiling; for the
  acceptance commit or `#546`):**
  - O1. In `REF-0044-03`
    (`docs/engineering/rfcs/0044-agent-types-reference.md:202`, `:203`,
    `:205`, `:211`, `:212`), the quoted Accepted text appears only in the
    superseded row. For example, "OpenCode native generation follows in
    `#431`" sits in `REQ-HRN-183` (`rfcs/0005-agent-harness.md:206`) and not
    in `REQ-HRN-187` (`:210`). The "explicit read + scratch-write + shell"
    allow-list sits in `REQ-ISS-016` and not in `REQ-ISS-018`
    (`rfcs/0041-github-issue-governance.md:137`). A wording such as
    "(superseded by Y, which applies `REQ-AGT-00N`)" would make the lineage
    explicit.
  - O2. Some text was already stale at `80283e6a` and the cleanup did not
    touch it. `REF-0044-03` says "every row below binds as written" (`:196`)
    and speaks of the RFC-0005 amendment in the future tense (`:206`,
    `:208`, `:213`, `:218-222`), but RFC-0005 v1.36 has made that amendment.
    The cleanup's "superseded" labels now sit directly under `:196`.
    Rounds 5 and 6 passed this text, and it is left for a past-tense
    restatement at acceptance.
  - O3. `REF-0044-03` plans the cleanup for when RFC-0044 is "by then
    Accepted" and logged in `Versions:` (`:235-237`, `D1062-001`). The
    cleanup ran while the RFC is Proposed, where in-place edits are allowed
    (`D2f16-017`), and `8f3dff42` left the `Versions:` entry to the
    acceptance commit on purpose, so the reviewed frontmatter stays `1.3`.
    That commit must carry the entry for the ID-keeping exception of
    RFC-0000 "Amendments" to hold.

## REV-0044-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None. Each changed line was checked:

- **`REQ-AGT-001`, `003`, `005`** (`rfcs/0044-agent-types.md:78`, `:80`,
  `:82`): only the leading "Narrowing under `P19` ..." citation clause
  changed. Every `shall`, `if`/`then`, owner, action, retest, tag and target
  is byte-identical to `80283e6a`, so no obligation changed and no fresh ID
  is needed (RFC-0000 "Amendments").
- **Successor map:** RFC-0005 rows read `Superseded by` as follows. 179 by
  186, 183 by 187 (`rfcs/0005-agent-harness.md:206`), 271 by 188 and 281 by
  189. RFC-0041 `REQ-ISS-016` is superseded by `REQ-ISS-018`. Rows 186 and
  188 cite `REQ-AGT-003`, 187 cites `REQ-AGT-001` and `003`, 189 cites
  `REQ-AGT-005`, and `REQ-ISS-018` cites `REQ-AGT-001` and `003`. This
  agrees with
  `docs/engineering/rfcs/0044-agent-types-reference.md:223-228`.
- **Plain swaps to `REQ-HRN-187`:** `rfcs/0044-agent-types.md:148` ("already
  removes every write restriction"), `:166` and `:250` (role prompts state
  the write boundary) and reference `:168`, `:169`, `:172`, `:204` and
  `:207` (no `disallowedTools`, `readonly: false`, `sandbox_mode` with
  `read-only`, `write_file` and `edit_file` in the allowlist, the
  `issue-writer` sentence of RFC-0005 Design). `REQ-HRN-187`
  (`rfcs/0005-agent-harness.md:210`) and RFC-0005 `:1379-1380` carry each
  clause. The rollback of `REQ-HRN-187` at reference `:208` matches
  RFC-0005 `:1609` and `:1645-1649`.
- **"Superseded" lineage:** `rfcs/0044-agent-types.md:209` and reference
  `:198` ("as superseded `REQ-HRN-183` named its own" and "narrowed the
  read-only clauses") hold against `REQ-HRN-183`, which narrows `005`,
  `041`, `045`, `179`, `271` and `281`. Reference `:243-245` (test names
  that carry now-superseded IDs) and `:332` (the `REQ-ISS-016` residual-risk
  row) are true as lineage.
- **Frontmatter and supplements:** `version: "1.3"` and `status: Proposed`
  (`rfcs/0044-agent-types.md:3`, `:5`). The history and test-plan files
  show no net change.
- **References:** `npm run check:refs` on the two changed files reports 0
  blocking, 0 warnings and 0 waivers, and exits 0.

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None (not run; no item).

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0044-04: Disposition Ledger

This ledger is the Round 6 ledger of RFC-0044, carried from
[05-45](0044-agent-types-review-v1.3-2027-01-01-05-45.md). Round 5 left
nothing open for RFC-0044: zero objections, zero corrections and zero
unresolved feedback. Round 6 raised no finding on it, in that run or in
this one. The cumulative 72-row ledger that Round 5 audited in full, in
[05-00](0044-agent-types-review-v1.3-2027-01-01-05-00.md), is unchanged.
Its rows cite `REQ-AGT` rows whose obligations are byte-identical at
`d64c3d73`. The ledger is `complete`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open after Round 5 | None | No row audited | `d64c3d73`; net diff from `80283e6a` changes only the citation clauses and prose listed in `REV-0044-03`; the 72 rows stand as recorded in the Round 5 report |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: 33, 20, 22, 0 and 0 for Rounds 1 to 5, 0 in the
`05-45` run and 0 in this run.

## REV-0044-05: Verification evidence

- `git log --oneline 80283e6a..d64c3d73` over the four RFC-0044 files lists
  `48faa0b9`, `4edd7d95` and `8f3dff42`. `git show 4edd7d95 8f3dff42` shows
  that the second commit reverses the first on both files.
- `git diff 80283e6a d64c3d73` over the four RFC-0044 files was read in
  full by the orchestrator.
- The orchestrator ran `npm run --silent rfc -- 5 --req REQ-HRN-183`, `-- 5
  --req REQ-HRN-187` and `-- 41 --req REQ-ISS-018` to check the worker's
  claims and O1 on disk. The worker ran the same lookups for
  `REQ-HRN-179`, `186`, `188`, `189`, `271`, `281` and `REQ-ISS-016`.
- `npm run --silent check:refs -- rfcs/0044-agent-types.md
  docs/engineering/rfcs/0044-agent-types-reference.md` was run by the
  orchestrator and by the worker. Output: "scanned 2 file(s) (0 blocking,
  0 warning, 0 active waiver(s))", exit 0.
- `grep -n` for `version:` in `rfcs/0044-agent-types.md` returns
  `version: "1.3"`. The orchestrator read reference `:192-243` in full.
- Worker transcript: one worker, zero compactions, zero file writes and
  zero git mutations. `git status --short` is unchanged apart from this
  report.
- Not run, by the scope of the review: Passes 1 to 4, a full read of
  RFC-0044, `npm run agents:sync`, `npm run governance:sync`, any test
  suite and `npm run check`.
- `npm run check:review` on this report: run after writing. The calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
