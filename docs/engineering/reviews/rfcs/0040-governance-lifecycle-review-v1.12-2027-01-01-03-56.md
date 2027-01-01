# RFC-0040 Review: Unified governance lifecycle (v1.12)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.12, 26c98ccd..083b6165, #528)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 4
RISKS: 6 (0 resolved, 6 unresolved)
RECOMMENDATIONS: 7 (0 resolved, 7 unresolved)
UNRESOLVED-FEEDBACK: 13
DISPOSITION-LEDGER: none
BLOCKING: R1-COR-01 (the Test plan section and the test-plan header list the three new rows under F-GOV-003 while docs/features.json holds them in F-GOV-005); R1-COR-02 (the successor index row says later runs carry since forward unchanged, while its failure clause and test-plan row need a rerun to replace a missing or malformed since); R1-COR-03 (the test-plan row for the index says a generator rerun makes --check pass for cyclic supersession and dangling ID controls, which a rerun cannot repair); R1-COR-04 (one abbreviated citation of superseded REQ-GOV-093 at rfcs/0040-governance-lifecycle.md:943 still reads as active)
EVIDENCE: pinned 083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38, base 26c98ccd6e91c64e98fbc817bcce59c829d3e8d243320b0a82dec7483af2f83b; reviewer prompt, profile, skill and RRR-TEMPLATE.md unchanged in the range (REQ-HRN-181, no bootstrap); git diff 26c98ccd..083b6165 over rfcs/0040-governance-lifecycle.md and docs/engineering/rfcs/0040-governance-lifecycle-{examples,history,test-plan}.md read whole; rfcs/0040-governance-lifecycle.md lines 29-70, 138-141, 178-185, 210-211, 340-355, 396-407, 469-504, 628-730, 851-858, 860-955, 957-964; docs/features.json (F-GOV-003, F-GOV-005); docs/decisions.md (D2f16-048, D2f16-044, D2f16-034, D2f16-036, D8326-013, D40ff-008, D65ce-039, D8326-010, D1062-001, D1062-006, D2432-008, D7141-103); RFC-0000 REQ-GOV-016, 020, 022, 029, 034 and proof tags; RFC-0005 REQ-HRN-082, 294, 295, 296; RFC-0008 REQ-BLD-045, 236; RFC-0004 T14, T16; issue #528; git ls-tree of tools/governance at the pin; git grep for subprocess and git calls in tools/governance/src (none); npm run governance:sync -- --check --json exit 0; npm run check:refs on the four target files (0 blocking); wc -m docs/engineering/rfc-summary.md (12,094); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-03-56.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-03-56.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38`, base
  `26c98ccd`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --short` was empty before dispatch and after every pass.
- **Scope:** the `#528` amendment only: successor rows `REQ-GOV-077`, `078`
  and `079`, the `v1.12` version entry, the Requirements intro, Design
  ("Governance index schema", "Soft caps"), the new `## Alternatives`
  bullet, source `S5`, the citation cleanups, and the changed `TC-0040-01`,
  `TC-0040-02`, `EX-0040-02` and history text, with their ripple on unchanged
  RFC-0040 text. RFC-0005 text served as authority; its review is the other
  report of this round.
- **Reviewer sources (`REQ-HRN-181`):** the role prompt, profile, skill and
  `RRR-TEMPLATE.md` are unchanged in the range, so the base copies and the
  pinned copies are the same text.
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  returned localized findings, so Passes 1 to 4 ran concurrently with no
  shared context. The harness offers no `research` worker type; each pass ran
  as a general-purpose worker under read-only instructions. Passes 1 to 4
  received two shell usage notes from Pass 0, and Pass 4 was told of the
  Pass 0 feature-list finding to confirm or refute. Transcript checks show
  zero file-write tool calls, zero git mutations, zero nested agents and zero
  compactions in all five.
- **Duplicates merged (35 raw items -> 17 findings):**
  - Pass 0, Pass 1 and Pass 4 each reported the feature lists ->
    `R1-COR-01`.
  - Pass 0 (oracle determinacy), Pass 2 (read-back unspecified) and Pass 3
    (write-mode validation) on the carry-forward clause -> `R1-COR-02`.
  - Pass 0, Pass 1, Pass 2, Pass 3 and Pass 4 on what `since` names, with
    Pass 3 on the forgeable value and the missing Security line ->
    `R1-RISK-01`.
  - Pass 2, Pass 3 and Pass 4 on how `HEAD` is resolved -> `R1-RISK-02`.
  - Pass 0 and Pass 4 on the proof tag of the index row -> `R1-RISK-03`.
  - Pass 1 (remedy narrower than the decision) and Pass 4 (remedy owner and
    visibility) -> `R1-RISK-05`.
  - Pass 0, Pass 2 and Pass 4 on the failure clauses of the successor rows
    -> `R1-REC-01`.
  - Pass 0 and Pass 2 on `warnings[]`, with Pass 0 on the row measure and
    Pass 2 on the shared `since` helper -> `R1-REC-02`.
  - Pass 3 and Pass 4 test-plan gaps -> `R1-REC-05`.
- **Classification (`REQ-GOV-022`):**
  - Pass 0 proposed a correction for failure clauses that lack an owner or a
    retest. Both clauses are carried word for word from the Accepted
    predecessor rows, so the item is recorded as `R1-REC-01` under the
    narrow-amendment rule, joined with the repair wording that is new.
  - Pass 0 proposed a risk for the row measure (whether a row's line feed
    counts). The figure and its measure are inherited and the shipped
    generator fixes them, so it is part of `R1-REC-02`.
  - Pass 1 proposed a risk for the wording of the new `## Alternatives`
    bullet; its unrecorded drawback is carried by `R1-RISK-01` and the
    remaining wording is `R1-REC-06`.
  - Pass 3 proposed a risk for the Security section having no line on the new
    behavior; its two residual risks are the subject of `R1-RISK-01` and
    `R1-RISK-04`, whose resolution conditions cover them.
- **Nits routed to `doc-reviewer`:** short orphan lines left by rewrapping at
  `rfcs/0040-governance-lifecycle.md:680-681`, `:689-690`, `:721-722`,
  `:936-937` and `:961-962`.
- **Follow-up notes on unchanged text (no finding):** both feature lists and
  `rfcs/0040-governance-lifecycle.md:949` call `F-GOV-003` failing while
  `docs/features.json` records it as passing; RFC-0004 `T16` still cites the
  superseded rows, which belongs to the citation sweep `#528` already lists.
- **Cross-pass trade-offs:** none arose; no two passes asked for opposite
  changes.

## REV-0040-03: Consolidated findings

Every resolution condition below closes by a fix of a few words in text this
change adds, or by a deferral to `#528`.

### Pass 0

```text
[R1-COR-02] Pass 0 | rfcs/0040-governance-lifecycle.md:185 (REQ-GOV-078); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:54 | Authority: REQ-GOV-020, REQ-GOV-029, D40ff-008
Finding: [ears] The carry-forward rule contradicts the row's own repair path, and reading the committed index back is unspecified. The committed output is now an input in write mode, yet the row states validation only for --check.
Evidence: Row: "later runs carry it forward unchanged while the subject stays over". Failure clause: "a `since` is missing or malformed ... directing regeneration and recheck". Test-plan row: "directing `npm run governance:sync` and a recheck, which passes after that rerun" for "missing `since`" and "malformed `since`". Read literally, a write run carries the malformed value forward and --check never passes; one test author asserts carry-forward, another asserts repair. The first run (no `overflows` key), an absent file and an unparseable file have no stated behavior.
Resolution condition: The row reads so that later runs carry a valid `since` forward unchanged and write it anew when the entry or a valid `since` is absent (for example "later runs carry a valid one forward unchanged and otherwise write it anew").
```

```text
[R1-COR-03] Pass 0 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:54 (TC-0040-02, REQ-GOV-078 row) | Authority: REQ-GOV-029
Finding: The row gives one shared outcome for all its negative controls, and that outcome cannot hold for two of them.
Evidence: "each making `--check` exit 1 without writing, naming the record and directing `npm run governance:sync` and a recheck, which passes after that rerun: cyclic supersession, dangling ID and drifted file; ...". Rerunning the generator repairs neither a cyclic supersession nor a dangling ID; the source must be repaired first.
Resolution condition: "which passes after that rerun" applies only to the drifted-file, missing-entry, stale-entry and `since` controls, and the cyclic and dangling controls direct repairing the source.
```

```text
[R1-RISK-03] Pass 0 | rfcs/0040-governance-lifecycle.md:185; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:54 and TC-0040-01 | Authority: D65ce-039, P8, RFC-0000 proof tags
Finding: REQ-GOV-078 is tagged [property] only, yet `since` reads `HEAD` from a real git checkout, and the cases that need one sit in a property row over shuffled graphs.
Evidence: The property row covers "kept by a run after a further commit", "`none` outside a git checkout" and "as in a shallow clone or on a detached `HEAD`". TC-0040-01 has no REQ-GOV-078 row. git grep for child_process, execFile, spawnSync and rev-parse in tools/governance/src at the pin returns nothing, so this is the generator's first git read; a linked worktree, where `.git` is a file, is not named.
Resolution condition: The row is tagged [property] [environment] with the `since` cases in a TC-0040-01 row; or the phrase "as in a shallow clone or on a detached `HEAD`" leaves the property row and the environment proof, with the linked-worktree case, is deferred to #528.
```

```text
[R1-RISK-04] Pass 0 | rfcs/0040-governance-lifecycle.md:184 (REQ-GOV-077), :499 (Design "Soft caps") | Authority: D2f16-048, D2f16-044
Finding: The cited decision does not name the 1,000-per-row cap that the row makes soft, and with both caps soft nothing bounds the Requirements cell of a summary row except the 1 MiB input cap.
Evidence: D2f16-048 names "`docs/engineering/rfc-summary.md` its 40,000-character cap" and says "Caps this row does not name stay as they are". Neither D2f16-048 nor D2ffd-004 mentions a row cap. Issue #528 speaks of the caps of REQ-GOV-071 in the plural, and D2f16-044 of "the size caps on generated summary and index files".
Resolution condition: A session-commander ruling that the row cap is covered is recorded through #528 (deferral), or the residual risk is recorded with owner and revisit trigger.
```

```text
[R1-REC-01] Pass 0 | rfcs/0040-governance-lifecycle.md:184 (REQ-GOV-077), :211 (REQ-GOV-079) | Authority: REQ-GOV-020, D40ff-008, P17, RFC-0005 REQ-HRN-294
Finding: The failure clauses of two successor rows are incomplete or point at the wrong repair.
Evidence: REQ-GOV-077: "shall exit 1 printing the drift and direct rerunning `npm run governance:sync` and rechecking" names no owner (inherited). REQ-GOV-079: "a profile exceeds the context-window bound ... shall exit 1 naming file, owner and resync repair"; a resync does not repair an over-bound profile, REQ-HRN-294 prints "the three remediation actions" and also covers "one of its resolutions", and no retest is named. The parenthetical "which keeps each profile's read-in-full total down under `RFC-0005 REQ-HRN-294`" states no observable condition.
Resolution condition: In REQ-GOV-079 "resync repair" becomes "repair and a rerun" (or "per `RFC-0005 REQ-HRN-294`") and the parenthetical clause is deleted; the missing owner in REQ-GOV-077 is added or deferred to #528.
```

### Pass 1

```text
[R1-COR-01] Pass 1 | rfcs/0040-governance-lifecycle.md:959-961; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:7-9 and :34 | Authority: P8, P17, docs/features.json
Finding: Both feature lists, which this change edited, place the three new rows under F-GOV-003 and never name F-GOV-005.
Evidence: Both read "failing feature `F-GOV-003` (... `070`, `072`, `074`–`080`, `085`–`092`, `094`)"; the range 074 to 080 includes 077, 078 and 079. docs/features.json F-GOV-003 lists REQ-GOV-074, 075, 076 and 080 only; F-GOV-005 holds ["REQ-GOV-077", "REQ-GOV-078", "REQ-GOV-079"] with status failing. Test-plan line 34 says "all 30 requirements of RFC-0040 (`F-GOV-003` v0.0 and `F-GOV-004` v0.1)"; 30 is right (26 + 1 + 3) but three belong to F-GOV-005.
Resolution condition: Both lists read `074`–`076`, `080` under F-GOV-003 and name F-GOV-005 (REQ-GOV-077 to 079, #528), and the line-34 parenthesis names F-GOV-005.
```

```text
[R1-COR-04] Pass 1 | rfcs/0040-governance-lifecycle.md:942-943 | Authority: P19, D1062-001
Finding: One citation of superseded REQ-GOV-093 escaped the cleanup that the v1.12 entry records, because it is abbreviated.
Evidence: "`read-full` profiles to compiled `active-decisions.md` (`REQ-GOV-074`, `093`)". The same bullet group was cleaned at line 936 ("superseded `REQ-GOV-093`"). check:refs cannot see the bare `093`.
Resolution condition: Line 943 reads "superseded `REQ-GOV-093`".
```

```text
[R1-RISK-05] Pass 1 | rfcs/0040-governance-lifecycle.md:184 (REQ-GOV-077), :502-503 (Design "Soft caps") | Authority: D2f16-048 clause (3), D2f16-044 failure clause, D40ff-008
Finding: The stated remedy is narrower than the decision, cannot clear every overflow it is printed for, and names no particular owner; a recorded overflow can then stand with no one prompted to act.
Evidence: D2f16-048 (3): "tighten the source text it is generated from". REQ-GOV-077: "directs RFC authors to tighten descriptions"; Design: "until RFC authors tighten the descriptions it is compiled from". With `description <= 250` kept hard, a row over 1,000 carries at least 750 code units of title and requirement ranges, so tightening the description alone cannot bring it under. D2f16-044 names "the author of the change that took the file over its cap".
Resolution condition: Both places name the change author and the source text (for example "directs the author of the change to tighten the row's source text"), or the residual risk that an overflow may persist is recorded by deferral to #528.
```

```text
[R1-REC-06] Pass 1 | rfcs/0040-governance-lifecycle.md:851-858 (Alternatives, "Hard `rfc-summary.md` caps") | Authority: RFC-0000 alternatives rule, engineering
Finding: The bullet states an event that did not occur for this file and gives a reversal trigger with no action.
Evidence: "a summary a few code units over a cap failed `npm run check`": docs/engineering/rfc-summary.md is 12,094 characters of 40,000 at the pin; the near miss in #528 was the research summary. "Reversal trigger (owner: session commander): `rfc-summary.md` is truncated when an agent reads it." Sibling bullets pair their trigger with an action.
Resolution condition: "failed" reads "would fail" and the trigger ends with its action (for example "restore a hard cap below that size"), or the item is deferred to #528.
```

```text
[R1-REC-07] Pass 1 | rfcs/0040-governance-lifecycle.md:29-40 (Versions, v1.12) | Authority: REQ-GOV-016
Finding: The entry lists the changed sections and the test-plan supplement but not the EX-0040-02 edit.
Evidence: The diff changes docs/engineering/rfcs/0040-governance-lifecycle-examples.md at EX-0040-02; the entry names only `0040-governance-lifecycle-test-plan.md`.
Resolution condition: The entry names EX-0040-02 after the test-plan file, or the item is deferred.
```

### Pass 2

```text
[R1-RISK-01] Pass 2 | rfcs/0040-governance-lifecycle.md:501-502 (Design "Soft caps"), :856-857 (Alternatives drawback), :185 | Authority: D2f16-048 clause (2), D7141-103, D7141-038, P8
Finding: `since` does not name what the prose says it names, and its value is an unverified claim. `HEAD` at the first write is the parent of the commit that introduces the overflow and is a branch commit, which a squash-merge leaves off `main`; --check accepts any well-formed value.
Evidence: Design: "held in `governance-index.json` `overflows` with the commit since which it has been over". Row: "the commit `HEAD` names at the run that first writes the entry"; "which it shall accept as `none` or 12 lowercase hexadecimal characters". The repository squash-merges only. The Alternatives drawback names only checkout dependence. RFC-0005 REQ-HRN-082 uses a field of the same name with the opposite guarantee: "a `since` that names a commit on `main`".
Resolution condition: Lines 501-502 read "with the `HEAD` of the run that first recorded it", and the Drawback sentence adds that this commit is checked by form only and may be off `main` after a squash-merge; or the residual risk is recorded by deferral to #528.
```

```text
[R1-REC-02] Pass 2 | rfcs/0040-governance-lifecycle.md:184 (REQ-GOV-077), :403 (JSON contract), :185 | Authority: REQ-GOV-075, P17
Finding: Three implementation details of the new behavior are left open: the `warnings[]` `code` and `file` values and the output stream of the text line; whether a row's line feed counts toward 1,000; and one shared implementation of the `since` rule, which REQ-GOV-078 and RFC-0005 REQ-HRN-295 state nearly word for word for two workspaces.
Evidence: Line 403: "warnings: Array<{ file: string, code: string, message: string }>". The shipped hard failures use diagnostics codes `rfc-summary-row-cap` and `rfc-summary-total-cap` in tools/governance/src/governance-sync.ts. Design line 469 onward counts "UTF-16 code units including per-row LF newlines"; the test plan pairs a 1,000-code-unit row with a 1,001-code-unit row.
Resolution condition: Deferred to #528: the tests keep the two shipped codes as `warnings[].code` with `file` docs/engineering/rfc-summary.md, keep the shipped row measure, and one helper exported from tools/governance serves both generators.
```

```text
[R1-REC-03] Pass 2 | rfcs/0040-governance-lifecycle.md:350 (Design "Governance index schema") | Authority: REQ-GOV-078
Finding: "array sorted by `subject`" gives no collation, while the row requires "byte-order sorted keys and arrays" and an array of objects has no byte order of its own.
Evidence: Line 350 against line 185.
Resolution condition: Line 350 reads "array byte-order sorted by `subject`".
```

### Pass 3

```text
[R1-RISK-02] Pass 3 | rfcs/0040-governance-lifecycle.md:185 (REQ-GOV-078), :862 (Security, hostile input isolation) | Authority: P14, P10, REQ-GOV-075, RFC-0004 T14
Finding: `since` gives `npm run governance:sync` its first read of git state, and the text says neither how `HEAD` is resolved nor that the existing hardening applies. Only "outside a git checkout" maps to `none`.
Evidence: tools/governance/src has no subprocess or git call at the pin. REQ-GOV-075 accepts `--root <dir>`; a fixture root inside another checkout, or an inherited `GIT_DIR`, would record a foreign repository's `HEAD`. An unborn `HEAD` (a fresh disposable test repository), a missing git binary and a linked worktree are not covered. The Security section scopes `shell: false` and `/^GIT_/i` stripping to `doc-refs.ts`, `governance-diff.ts`, `pr-review-check.ts`, `pr-metadata.ts` and `features-diff.ts`.
Resolution condition: "or `none` outside a git checkout" reads "or `none` when `HEAD` cannot be resolved for the root", and the call form (`shell: false`, `GIT_*` stripped) is added to the Security list or deferred to #528.
```

### Pass 4

```text
[R1-RISK-06] Pass 4 | rfcs/0040-governance-lifecycle.md:628 (Implementation rollout and rollback) | Authority: D2432-008, REQ-BLD-045, P24
Finding: The amendment retires a protection (the hard caps) but states no ordered step or rollback for it; v1.12 touched the rollout text only for citation wording.
Evidence: The section has no step naming #528, and no docs/plans file for #528 exists at the pin. The first generator run changes the committed index (adds `overflows`). tools/governance/test/governance-sync.test.ts holds the row and file cap test of the superseded row under passing F-GOV-003, so changing it needs a `## Test changes` disclosure.
Resolution condition: Deferred to #528, whose plan or pull request records the order: failing REQ-GOV-077 and 078 tests; generator change; index regenerated in the same pull request; changed tests disclosed under REQ-BLD-045; citation sweep; rollback by reverting that pull request, which restores the hard caps.
```

```text
[R1-REC-04] Pass 4 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:29, :69 | Authority: P17, RFC-0005 REQ-HRN-295
Finding: Both REQ-GOV-079 rows assert that the overflow is recorded, which REQ-GOV-079 does not require; RFC-0005 REQ-HRN-295 owns that record. Row 29 is a real-tree run that needs an over-budget profile the tree does not have.
Evidence: Row 29: "exit 0 with the overflow recorded"; row 69: "passing `agents:sync -- --check` with its overflow recorded". REQ-GOV-079 has no record clause.
Resolution condition: The phrases "with the overflow recorded" and "with its overflow recorded" are deleted, or the item is deferred to #528.
```

```text
[R1-REC-05] Pass 4 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51, :54 | Authority: REQ-GOV-029, D8326-010, P10
Finding: Three small gaps between the new rows and the requirement text.
Evidence: Row 51 names tools/governance/test/sync.test.ts, which is absent at the pin; the file is governance-sync.test.ts (inherited name, shared by untouched rows). The malformed `since` set is "`HEAD`, 11 hexadecimal characters, or 12 upper-case hexadecimal characters", so an unanchored match of a value with a valid 12-character prefix would pass. No case checks the row subject form ending in #RFC- and the four-digit number, the `subject` order, or a file and a row over at once.
Resolution condition: Row 51 names the existing file and "11 hexadecimal characters" reads "11 or 13 hexadecimal characters"; the subject cases are deferred to #528 test authoring.
```

## REV-0040-04: Disposition Ledger

None (Round 1)

## REV-0040-05: Verification evidence

- `git rev-parse 083b6165` and `git rev-parse HEAD` in the branch checkout
  both returned
  `083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38`;
  `git status --short` printed nothing before dispatch.
- `git diff 26c98ccd..083b6165` over `rfcs/0040-governance-lifecycle.md` and
  its three changed supplements was read whole by the orchestrator and by
  each pass worker.
- `git diff --stat 26c98ccd..083b6165` over the reviewer prompt, profile,
  skill and `RRR-TEMPLATE.md` printed nothing.
- The orchestrator re-checked on disk, before consolidation: the quoted
  lines of `rfcs/0040-governance-lifecycle.md` (184, 185, 211, 350, 403,
  499-503, 851-858, 942-943, 959-961) and of the test plan (7-9, 29, 34, 51,
  54, 69); `docs/features.json` entries `F-GOV-003` (passing, without
  `REQ-GOV-077` to `079`) and `F-GOV-005` (failing, holding them);
  `git ls-tree 083b6165 tools/governance/test/` (no `sync.test.ts`,
  `governance-sync.test.ts` present); `git grep` for `child_process`,
  `execFile`, `spawnSync` and `rev-parse` in `tools/governance/src` at the
  pin (no match); the `D2f16-048` and `D2f16-044` rows of
  `docs/decisions.md`; RFC-0005 `REQ-HRN-082`.
- Pass workers ran, all read-only: `npm run --silent rfc` slices of RFC-0040,
  RFC-0000, RFC-0004, RFC-0005 and RFC-0008; `npm run check:refs` on the
  four target files (0 blocking, 0 warning);
  `npm run --silent governance:sync -- --check --json` (exit 0, empty
  `warnings`); `wc -m docs/engineering/rfc-summary.md` (12,094, longest line
  443); `git log ab530f45` for source `S5` (2026-12-31); decision-row greps
  for every `D*` ID the changed text cites (`REQ-GOV-034`: all present).
- Checked clean: supersession form and kept clauses of the three successor
  rows; fresh IDs (no `REQ-GOV-077` to `079` at the base); three inline
  `Versions:` entries with the `v1.9` entry moved word for word; seven
  byte-order sorted top-level index keys; the `EX-0040-02` sample entry;
  boundary pairs 1,000 and 1,001, 40,000 and 40,001; `REQ-BLD-236` seeding in
  the property row; no soft-cap bypass of `description <= 250`, drift or pipe
  escaping; no untrusted text in the warning line; `--check` independent of
  the checkout in shallow clones and on a detached `HEAD`; ownership split
  between `governance:sync` and `agents:sync` records.
- Not verified: runtime behavior of the three successor rows, since their
  tests and code follow this review; UTF-16 code-unit counts were measured as
  characters.
- `npm run check:review` on this report exited 0 (clean, 1 report checked).
