# RFC-0044 Review: Agent types (v1.3)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0044-agent-types.md (v1.3, #475) at commit a1554b66
ROUND: 4
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 24 (24 resolved, 0 unresolved)
RECOMMENDATIONS: 31 (31 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: commit a1554b66 (two delta commits since a7708f8f, 3982f3f3 and a1554b66, not squashed; main judged at 410b444a); rfcs/0044-agent-types.md; docs/engineering/rfcs/0044-agent-types-reference.md; docs/engineering/rfcs/0044-agent-types-test-plan.md; docs/engineering/rfcs/0044-agent-types-history.md; the diff a7708f8f to a1554b66 over those files, docs/decisions.md and rfcs/README.md; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.2-2027-01-01-03-30.md; docs/engineering/reviews/rfcs/0044-agent-types-review-v1.0-2027-01-01-01-10.md; the author's 72-row cumulative Disposition Ledger; docs/engineering/reviews/RRR-TEMPLATE.md; rfcs/0000-rfc-process.md; rfcs/0005-agent-harness.md; rfcs/0004-threat-model.md; rfcs/0020-harness-antigravity.md; rfcs/0041-github-issue-governance.md; tools/agent-sync/src/sync.ts at 410b444a; .agents/hooks.json; docs/research/40ff-1-agy-mech-mechanisms.md; docs/decisions.md rows D2f16-001 to D2f16-004, D2f16-017, D2f16-021, D2f16-022, D2f16-034, D2f16-036, D2f16-045, D2f16-046, D2f16-047, D40ff-008, D65ce-066, D8326-004, D8326-010, D1062-001; issues #475 (pinned text), #544, #546, #495 and #545 (read live); npm run check:refs on the four RFC-0044 files (0 blocking, 0 warning), npm run governance:sync -- --check, npm run agents:sync -- --check and npm run trace -- --check (no error)
REPORT: docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-03-40.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Pinned commit:** `a1554b66` (v1.3). Round 3 reviewed `a7708f8f`. The
  author's delta is two commits, neither squashed: `3982f3f3` adds the
  decision rows `D2f16-046` and `D2f16-047` and sets the `superseded_by`
  cell of `D2f16-045`, and `a1554b66` carries the v1.3 text. The commits
  between `a7708f8f` and `3982f3f3` add the Round 3 report and a plan edit.
  `main` is judged at `410b444a`. Issue `#475` is judged by its pinned
  text; issues `#544`, `#546`, `#495` and `#545` were read live.
- **Scope of this round (`D2f16-036`):** this is the fourth round, a
  verification round that raises blocking findings only. It covers three
  things: the audit of the author's 72-row ledger; the six edits that apply
  `R3-RISK-01`, `R3-RISK-02`, `R3-RISK-06`, `R3-RISK-07`, `R3-REC-04` and
  `R3-REC-13`; and, in full, the requirement change v1.3 makes for
  `D2f16-046` and `D2f16-047` (rows `REQ-AGT-003`, `REQ-AGT-004` and
  `REQ-AGT-008`, cases 01b, 03, 04, 08 and 09a, and every edit the ledger
  lists under "Changes outside the findings"). Every pass applied its
  rubric to that new text.
- **Dispatch:** five isolated read-only pass workers, one per pass (Pass 0
  to Pass 4), as `general-purpose` agents under read-only instructions,
  because Claude Code offers no `research` type. Five dispatched, five
  completed, no retry. All five ran in one batch; none saw another pass's
  output. The ten rows are readable EARS sentences, so the Pass 0 halt for
  pervasive ambiguity could not apply.
- **Result of the passes:** no pass reported a blocking defect of any of
  the five kinds the template gives to objections and corrections (a wrong
  or undetermined test outcome; a contradiction between a row, Design and
  its case; a failure clause without owner, action, retest or negative
  control; a cited `D*` ID absent from `docs/decisions.md` at the pinned
  commit; a factual, citation, ID or arithmetic error). No pass reported an
  earlier finding reopened by a v1.3 edit.
- **Non-blocking observations:** the passes counted 31 observations that
  are preferences between compliant designs, precision points on inputs
  that do not occur, or risks (Pass 0: 7, Pass 1: 6, Pass 2: 7, Pass 3: 5,
  Pass 4: 6; some overlap the findings queued on `#546`). `D2f16-036` bars
  raising them from the fourth round on, so none is listed as a finding and
  none has an ID.
- **Duplicates merged, class changes, nits routed:** none, since no finding
  was raised.
- **Orchestrator's own reading of the requirement change:** the whole diff
  from `a7708f8f` to `a1554b66` over the four RFC-0044 files,
  `docs/decisions.md` and `rfcs/README.md` was read hunk by hunk against
  the ledger's list of changes outside the findings; every hunk is in that
  list or answers a named Round 3 finding. Points checked:
  - `REQ-AGT-003`, Design "Tools", `REF-0044-02` and case 03 give one
    literal `tools` line per type: the eight base names in one order, then
    the entry's `antigravityTools`. Each failure arm of `D2f16-046` (no
    list, a missing base name, a name outside both lists) has a control
    with input and outcome in case 03, control 2; the generated-text arm is
    control 3.
  - A wrong-typed `antigravityTools` value is kind 2 of "Malformed" and has
    input 12 in case 01b, with the outcome the row gives.
  - `REQ-AGT-008` exempts seven names, the five generated today plus
    `rfc-writer` and `hook-writer`, as "Existing types" and `D2f16-047`
    have them; case 08 passes those two without an RFC path and fails the
    `researcher` entry under five controls.
  - `REQ-AGT-004` changed its decision citation only, and its failure
    action matches the second failure clause of `D2f16-046`.
  - `## Unresolved questions` reads "None", which is right now that
    `D2f16-047` answers the one question v1.2 held.
  - Arithmetic: eight base tools; four of them outside the
    `credential-guard` matcher; four names added to the `REQ-HRN-179`
    literal and three to the `REQ-HRN-271` allowlist, each giving eight;
    five or six names in the generator at `410b444a`.
- **Author's stated context, tested:**
  - The spelling of the base list (`read_file` for the decision's
    `view_file`; `grep_search` kept as named and marked unobserved) is a
    recorded session commander ruling under review by the commander, and
    `D2f16-046` itself says each tool is "spelled with the name the
    installed build accepts". Case 03 fixes the literal line, so test
    outcomes are determined. It is not a finding.
  - `REQ-AGT-010` and case 10 keep their stricter form and `#475` stays
    open until that row passes: confirmed at `REF-0044-01`; v1.3 changes
    neither the row nor the case.
  - `D2f16-017` lets the three rows be edited in place on this unmerged
    branch; the v1.3 `Versions:` entry names the three rows the diff
    changes.
- **Review caps (`D2f16-036`) and halts (`REQ-GOV-023`):** open totals by
  round are 33, 20, 22 and 0. No finding is open, so neither the halt for a
  finding open two rounds after origin, nor the halt for a total that fails
  to fall twice in a row, nor the Round 5 ceiling applies.

## REV-0044-03: Consolidated findings

None

No objection and no correction was raised in Pass 0, Pass 1, Pass 2, Pass 3
or Pass 4, and no risk or recommendation is raised from the fourth round on
(`D2f16-036`). No earlier finding remains open; all 72 appear in the ledger
section below.

## REV-0044-04: Disposition Ledger

The author's cumulative ledger answers all 72 earlier findings: the 33 of
Round 1, the 17 of Round 2 and the 22 of Round 3. Each row below gives the
author's disposition, the evidence the author cites in short form, and this
round's audit after "Audit:". RFC is `rfcs/0044-agent-types.md`, REF is
`docs/engineering/rfcs/0044-agent-types-reference.md`, TP is
`docs/engineering/rfcs/0044-agent-types-test-plan.md`, HIS is
`docs/engineering/rfcs/0044-agent-types-history.md` and DEC is
`docs/decisions.md`.

Line numbers: the author's `R1-*` and `R2-*` rows are copied from the v1.2
ledger and cite lines as at `a7708f8f`, where Round 3 opened each of them.
Where this round's audit names a line for those rows, it is a line as at
`a1554b66`. The `R3-*` rows cite lines as at `a1554b66`.

Audit result: the ledger is complete.

- **The 22 `R3-*` rows, audited in full.** Every ID of Round 3 is present
  with a disposition its class allows. Each of the six `Fixed` rows names
  the delta commit `a1554b66` and file lines; each cited line was opened at
  `a1554b66`, holds the text the row describes and meets the resolution
  condition of its finding. Each of the four `Residual risk recorded` rows
  names an owner (`#546`), a revisit trigger (the next amendment of
  RFC-0044) and a row on disk in the residual table of `REF-0044-04`.
  Earlier rounds accepted an issue as owner (`#545`) and a row of that
  table as the recorded section (`R1-RISK-03`, `R1-RISK-09`), and the same
  standard is applied here. Each of the eleven `Deferred` rows names
  `#546`, which is open, of type Task, and lists that finding by ID: its
  body lists fifteen findings, the eleven deferred recommendations and the
  four risks recorded as residual. The `Answered` row engages its finding:
  `#544`, read live, is open, of type Task, and shows no "blocked by" edge.
- **The 50 `R1-*` and `R2-*` rows, audited for reopening.** The Round 3
  audit at `a7708f8f` is the baseline. No v1.3 edit reopens a row. The two
  rows the author calls out are judged so: `R1-OBJ-02` stays closed and now
  rests on `D2f16-046`, a committed row that supersedes `D2f16-045`, and
  its rule is applied on disk; `R1-RISK-01` stays resolved, its pending
  ruling now recorded as `D2f16-047` and applied on disk.
- **Hygiene:** the ledger holds no private path, personal address or
  transcript text (`P11`). No row is evaded or contradicted on disk.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: closed, not reopened. v1.3 changes neither `REQ-AGT-010` (RFC:87), Design "Dispatch references" (RFC:128-144) nor case 10 (TP:35). |
| `R1-OBJ-02` | `OBJ` | `Ruled` | `D2f16-045`, since superseded by `D2f16-046`. Audit: closed, not reopened. DEC:512 holds `D2f16-046` and DEC:511 carries it in the `superseded_by` cell of `D2f16-045`. The ruling names the tool set (eight base names plus the entry's extra tools), RFC:154-160 says a list is the permitted set, and the list is one literal in RFC:80, REF:153-155 and TP:26. The unresolved question the finding named is gone (RFC:276-278). |
| `R1-COR-01` | `COR` | `Fixed` | `097f8e5c`. Audit: closed, not reopened. RFC:85 keeps the name and form clauses; TP:32 controls 3 to 5 keep an input for each, renamed for `researcher`. |
| `R1-COR-02` | `COR` | `Fixed` | `097f8e5c`. Audit: closed, not reopened. RFC:83 and TP:30 are unchanged. |
| `R1-COR-03` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`. Audit: closed, not reopened. RFC:81 changed its citation only; TP:27 control 2 now replaces the `tools` line, which fits a definition that carries one. |
| `R1-COR-04` | `COR` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: closed, not reopened. RFC:78, TP:21 and TP:24 are unchanged. |
| `R1-COR-05` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit: closed, not reopened. The roster gains the optional entry key `antigravityTools` (RFC:95-100); kind 2 of "Malformed" covers a wrong-typed value (RFC:103-104) and TP:22 input 12 exercises it. |
| `R1-COR-06` | `COR` | `Fixed` | `097f8e5c`. Audit: closed, not reopened. RFC:84, RFC:181-191 and TP:31 are unchanged. |
| `R1-COR-07` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`. Audit: closed, not reopened. The generator-template control is now TP:26 control 3 and the body-text control is control 4; TP:28 to TP:30 are unchanged. |
| `R1-COR-08` | `COR` | `Fixed` | `097f8e5c`. Audit: closed, not reopened. The roster still holds no model (RFC:170-174); TP:22 input 5 is unchanged. |
| `R1-COR-09` | `COR` | `Fixed` | `ad29ecc5`. Audit: closed, not reopened. v1.3 generates a list again and states no stop-responding claim; REF:155-157 says only that case 04 shows whether the installed build loads the list. |
| `R1-COR-10` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`. Audit: closed, not reopened. RFC:80, REF:166-173 and TP:26 agree on the keys of all six paths; "Today" at REF:171 equals the generator at `410b444a` (five names for four types, six for `rfc-reviewer`). |
| `R1-COR-11` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit: closed, not reopened. RFC:80 no longer names the allowlist clause of `REQ-HRN-183`, and REF:204 and REF:207 now read "Unchanged", so row and table agree in both directions. |
| `R1-COR-12` | `COR` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit: closed, not reopened. RFC:242-248 keeps a control or a residual risk per path; RFC:256-265 restates the matcher risk for listed tools with owner and trigger. |
| `R1-RISK-01` | `RISK` | `Residual risk recorded` | Owner: the commander. Trigger: the ruling. Audit: resolved, not reopened. The ruling is recorded as `D2f16-047` (DEC:513) and applied at RFC:85, RFC:112-116, REF:30-37 and TP:32; RFC:276-278 reads "None". |
| `R1-RISK-02` | `RISK` | `Residual risk recorded` | Owners and triggers per route. Audit: resolved, not reopened. REF:319-321; route 2 now names the author of the generator change and the `rfc-writer` roster entry that change adds. |
| `R1-RISK-03` | `RISK` | `Residual risk recorded` | Owner: the session commander who records acceptance. Audit: resolved, not reopened. REF:322 is unchanged. |
| `R1-RISK-04` | `RISK` | `Residual risk recorded` | Owner: the session commander who starts the session. Audit: resolved, not reopened. REF:317 is unchanged. |
| `R1-RISK-05` | `RISK` | `Residual risk recorded` | Owner: `#545`. Trigger: each case 04 launch recorded on `#544`. Audit: resolved, not reopened. RFC:256-265 keeps owner and trigger; the matcher at `tools/agent-sync/src/sync.ts:429` covers the four names the text gives. |
| `R1-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. Audit: resolved, not reopened. TP:45-55 is unchanged. |
| `R1-RISK-07` | `RISK` | `Fixed` | `097f8e5c`, `ad29ecc5`, `a7708f8f`. Audit: closed, not reopened. REF:238-253 keeps the rule and widens it (`R3-RISK-06`). |
| `R1-RISK-08` | `RISK` | `Residual risk recorded` | Owner: session commander. Audit: resolved, not reopened. REF:318 keeps the version-change trigger and the record on `#544`; its no-passing-launch arm is removed under `R3-REC-13`. |
| `R1-RISK-09` | `RISK` | `Residual risk recorded` | Owners, triggers and recovery per surface. Audit: resolved, not reopened. REF:323-326 and REF:332-335 are unchanged. |
| `R1-RISK-10` | `RISK` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: closed, not reopened. REF:294-311 is unchanged. |
| `R1-REC-01` | `REC` | `Fixed` | `097f8e5c`. Audit: resolved, not reopened. The vendor pages were not re-read in this round; v1.3 changes no quote from them. |
| `R1-REC-02` | `REC` | `Adopted` | `REF-0044-05`. Audit: resolved, not reopened. The `tools` bullet at RFC:225-230 states the rejected option, its drawback, the drawback of the chosen list and a reversal trigger. |
| `R1-REC-03` | `REC` | `Adopted` | Scope table. Audit: resolved, not reopened. Every item of `#475` keeps a home at REF:261-273. |
| `R1-REC-04` | `REC` | `Fixed` | `097f8e5c`. Audit: resolved, not reopened. TP:32 keeps fixture number `9001`. |
| `R1-REC-05` | `REC` | `Answered` | Landing order. Audit: resolved, not reopened. REF:25-37 states one order. |
| `R1-REC-06` | `REC` | `Adopted` | Writer pointer, block convention, example. Audit: resolved, not reopened. REF:122-141 shows one existing and one new type. |
| `R1-REC-07` | `REC` | `Adopted` | Requirements preamble. Audit: resolved, not reopened. RFC:69-74 is unchanged. |
| `R1-REC-08` | `REC` | `Fixed` | `097f8e5c`, `a7708f8f`. Audit: resolved, not reopened. RFC:250-254 is unchanged. |
| `R1-REC-09` | `REC` | `Adopted` | Line endings. Audit: resolved, not reopened. TP:13-16 and TP:25 are unchanged. |
| `R2-COR-01` | `COR` | `Fixed` | `a7708f8f`. Audit: closed, not reopened. Both RFC-0005 passages keep a row with an effect (REF:207, REF:208); the stated additions to the `REQ-HRN-179` literal and the `REQ-HRN-271` allowlist each give the eight base names. |
| `R2-COR-02` | `COR` | `Fixed` | `a7708f8f`. Audit: closed, not reopened. RFC:69-74 agrees with the ten rows. |
| `R2-COR-03` | `COR` | `Fixed` | `a7708f8f`. Audit: closed, not reopened. The roster keeps one top-level key; `antigravityTools` is an entry key (RFC:95-100), and no sentence relies on a launch value stored in the roster. |
| `R2-RISK-01` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. REF:223-236 keeps every consumer kind and adds one (`R3-RISK-07`). |
| `R2-RISK-02` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. TP:55-67; the gate now sits in Design (RFC:161-163). |
| `R2-RISK-03` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. RFC:87 and REF:287-292 are unchanged. |
| `R2-RISK-04` | `RISK` | `Residual risk recorded` | Owner: `#545`. Audit: resolved, not reopened. RFC:256-265. |
| `R2-RISK-05` | `RISK` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. RFC:246 now says `#495` records the settings-load question, and `#495`, read live, carries it in a comment of 2027-01-01. |
| `R2-RISK-06` | `RISK` | `Residual risk recorded` | Owner: session commander. Audit: resolved, not reopened. TP:68-75 is unchanged. |
| `R2-REC-01` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. REF:30-37 states one order under `D2f16-047`: the generator change adds `rfc-writer` and `hook-writer`, and the change that adds the pass-worker type's entry carries the case 10 test. |
| `R2-REC-02` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. RFC:121-123 is unchanged. |
| `R2-REC-03` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened, all five parts. |
| `R2-REC-04` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. The three sentences are rewritten for `D2f16-046` and each still states what the finding asked: RFC:258-261, RFC:227-230 and RFC:163-166. |
| `R2-REC-05` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. RFC:63-65 names `REF-0044-04` and `#475`. |
| `R2-REC-06` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. RFC:244 and RFC:250-254. |
| `R2-REC-07` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. RFC:105-107 and TP:22 input 9. |
| `R2-REC-08` | `REC` | `Fixed` | `a7708f8f`. Audit: resolved, not reopened. REF:332-335; S1 now pins `3982f3f3`, which holds both new decision rows. |
| `R3-RISK-01` | `RISK` | `Fixed` | `a1554b66`; RFC:161-163, TP:65-67. Audit: resolved. Design "Tools" states that a failed first case 04 launch holds the generator pull request from merging until the commander rules; the proof note refers to that sentence and states no gate of its own. |
| `R3-RISK-02` | `RISK` | `Fixed` | `a1554b66`; REF:208. Audit: resolved. The row says the RFC-0005 steps stand as written, that on Antigravity they leave a list lacking base names and need a commander decision amending `D2f16-046`, and it records `.grok/agents/` and `.opencode/agents/` as a residual risk with owner (the session commander who writes the RFC-0005 amendment) and trigger (that amendment). The steps at `rfcs/0005-agent-harness.md:1588-1605` name neither directory. |
| `R3-RISK-03` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:327; RFC:256-265. Audit: resolved. The row is on disk with owner, trigger and action, and `#546` lists the finding. |
| `R3-RISK-04` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:328; RFC:246. Audit: resolved. The row is on disk, `#546` lists the finding, and `#495` holds the question. |
| `R3-RISK-05` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:329. Audit: resolved. The row is on disk and `#546` lists the finding. |
| `R3-RISK-06` | `RISK` | `Fixed` | `a1554b66`; REF:245-250. Audit: resolved. The test rule names fixture trees without a roster and fixture `.gitattributes` files, and says each gains a roster and the two patterns. |
| `R3-RISK-07` | `RISK` | `Fixed` | `a1554b66`; REF:223-236. Audit: resolved. Active RFCs, supplements and plans that cite one of the four IDs are named as consumers, and the Accepted rows of RFC-0044 are treated as a citation-only cleanup logged in `Versions:`. The row each successor cites (`REQ-AGT-003` for `179` and `271`, `REQ-AGT-001` for `183`, `REQ-AGT-005` for `281`) agrees with the table and the row preambles. |
| `R3-RISK-08` | `RISK` | `Residual risk recorded` | Owner: `#546`. Trigger: the next amendment of RFC-0044. REF:330. Audit: resolved. The row is on disk and `#546` lists the finding. |
| `R3-REC-01` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-02` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-03` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-04` | `REC` | `Fixed` | `a1554b66`; RFC:22-29, RFC:41-42, HIS:10-16, RFC:288-289. Audit: resolved. The v1.3 entry names the two changes v1.2 made to the malformed roster; three entries stay inline with one pointer, and the v1.0 entry in the history supplement equals the text the diff removes. |
| `R3-REC-05` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-06` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding; the part `D2f16-047` moved is applied at REF:30-37. |
| `R3-REC-07` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-08` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding; part 1 is applied at RFC:63-65. |
| `R3-REC-09` | `REC` | `Answered` | The dependency on `#544` was removed. Audit: resolved. `#544`, read live, is open, of type Task, with no "blocked by" edge, which is the second branch of the resolution condition. |
| `R3-REC-10` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-11` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-12` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |
| `R3-REC-13` | `REC` | `Fixed` | `a1554b66`; REF:318. Audit: resolved. The trigger names an event a session can observe, the no-passing-launch arm is gone, and the hold of `REQ-AGT-004` takes precedence. |
| `R3-REC-14` | `REC` | `Deferred` | `#546`. Audit: resolved. `#546` lists the finding. |

Counts: 24 risks (16 from Rounds 1 and 2, 8 from Round 3) and 31
recommendations (17 and 14), all resolved. Open totals for the halts of
`REQ-GOV-023`: 33, 20, 22 and 0.

## REV-0044-05: Verification evidence

- **Commit and files:** `a1554b66`; `git status --porcelain` printed
  nothing before dispatch and again after the five passes handed back. The
  orchestrator read in full the four RFC-0044 files, the diff from
  `a7708f8f` over those files, `docs/decisions.md` and `rfcs/README.md`,
  the author's ledger, the Round 3 report, the pinned text of `#475`, the
  report template and the review contract of `rfcs/0000-rfc-process.md`.
  Each pass worker read the four files, the ledger, the diff and its part
  of the Round 3 report.
- **Ledger audit by the orchestrator:** every file line cited in the six
  `Fixed` rows and the four `Residual risk recorded` rows of Round 3 was
  opened at `a1554b66` and holds the text its row describes. Issues `#546`
  and `#544` were read live: `#546` is open, of type Task, and its body
  lists fifteen findings by ID; `#544` is open, of type Task, with no
  dependency.
- **Orchestrator spot-checks of pass claims, each rerun at the pinned
  commit:**
  - `npm run --silent check:refs` over the four RFC-0044 files scans 4
    files with 0 blocking and 0 warnings.
  - The four files cite 16 distinct `D*` IDs, and each is a row in
    `docs/decisions.md` at `a1554b66`.
  - `rfcs/0005-agent-harness.md:186` holds the `REQ-HRN-179` literal of
    four names (`read_file`, `run_command`, `send_message`,
    `invoke_subagent`).
  - `tools/agent-sync/src/sync.ts` at `410b444a` holds five-name lists at
    lines 134, 142, 150 and 166, a six-name list at line 158 and the
    matcher at line 429.
  - Issue `#495`, read live, is open and carries the settings-load question
    in a comment of 2027-01-01.
- **Checks run by passes:** `npm run governance:sync -- --check` reported
  "ok (check; 4 outputs)"; `npm run agents:sync -- --check` reported "check
  clean"; `npm run trace -- --check` completed with its summary and no
  error; `npm run check:refs` as above.
- **Not re-read:** the vendor pages S4 to S8. v1.3 changes no quote from
  them; the S5 statement behind control 2 of case 04 stands as Round 3
  left it.
- **Not run:** `npm run agents:sync` without `--check`, any harness
  command-line tool, any test suite and `npm run check`; the generator
  changes this RFC specifies are not written.
- **Not rerun by the orchestrator:** the passes' readings of the research
  note behind the spelling table of `REF-0044-02` and of the `REQ-HRN-271`
  allowlist in RFC-0005 Design; four passes reported the same result for
  each.
- **Outside the reviewed files:** the body of `#544` still describes the
  omitted `tools` key of `D2f16-045`. The issue is not RFC text and the
  observation is passed to the calling session.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file. Pass workers wrote one diff log each under the ignored scratch
  directory.
