# RFC-0005 Review: Agent harness (v1.36)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.36, #528), commit range 26c98ccd..083b6165, pinned 083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 2
RISKS: 11 (0 resolved, 11 unresolved)
RECOMMENDATIONS: 5 (0 resolved, 5 unresolved)
UNRESOLVED-FEEDBACK: 16
DISPOSITION-LEDGER: none
BLOCKING: R1-COR-01 REQ-HRN-295 carries a missing or malformed Since forward, so the rerun it directs cannot repair it and TC-0005-59 controls (3) and (4) contradict the row; R1-COR-02 REF-0005-12 gives the window input W no dated model or vendor source and claims it for every launching session
EVIDENCE: pinned commit 083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38 (base 26c98ccd6e91c64e98fbc817bcce59c829d3e8d243320b0a82dec7483af2f83b); rfcs/0005-agent-harness.md; docs/engineering/rfcs/0005-agent-harness-reference.md (REF-0005-12); docs/engineering/rfcs/0005-agent-harness-rollout.md; docs/engineering/rfcs/0005-agent-harness-test-plan.md (TC-0005-25, 40, 58 to 60); rfcs/README.md; rfcs/0000-rfc-process.md (REQ-GOV-016, 020, 026, 029, 034); rfcs/0008-repository-build-release.md (REQ-BLD-236, test isolation); rfcs/0040-governance-lifecycle.md (REQ-GOV-077 to 079); docs/decisions.md rows D2f16-048, D2f16-034, D2f16-044, D2f16-036, D2432-003, D2432-008, Df9cf-051, D8326-003, D8326-004, D8326-010, D40ff-008, D1062-001, D1062-006, D7141-038, D7141-103; docs/engineering/context-profiles.md; tools/agent-sync/src/sync.ts and tools/agent-hooks/src/session-context.ts read as evidence of existing interfaces; issue #528 as pinned text; npm run check:refs on the four amended files (0 blocking); git status clean before and after the pass workers; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-03-56.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-03-56.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:**
  `083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38`, equal
  to the branch head when every pass ran. Base `26c98ccd`. The review is
  scoped to what the range changes in RFC-0005 and its three supplements,
  and to the ripple of those changes on unchanged text.
- **Dispatch:** five isolated read-only pass workers, five completed, no
  retry. Pass 0 ran first; its findings were localized, so Passes 1 to 4
  ran in parallel. Each worker received its own rubric, its narrow
  authority list and the amendment diff, and no other worker's output.
  Claude Code offers no `research` agent type, so the workers were
  general-purpose agents under read-only instructions, as the skill's
  runtime note states. No worker wrote a file.
- **Raw findings:** 42 (Pass 0: 11, Pass 1: 8, Pass 2: 9, Pass 3: 6,
  Pass 4: 8). Consolidated to 18.
- **Duplicates merged:**
  - `R1-COR-01`: three passes (0, 2, 4) reported the carry-forward
    contradiction independently.
  - `R1-COR-02`: the evidence for `W` (Passes 0, 3, 4).
  - `R1-RISK-06`: what `Since` can name after a squash merge (all five
    passes).
  - `R1-RISK-07`: unresolved `HEAD` cases and the `git` call (Passes 2, 3,
    4).
  - `R1-RISK-09`: where the bound is and is not compared (Passes 1, 2, 3,
    4).
  - `R1-RISK-04`: two meanings of "soft" (Passes 0, 1, 3).
  - `R1-RISK-10`: the 405,000 figure in `REQ-HRN-173` (Passes 0, 1, 2).
  - `R1-RISK-03`: remediation actions and owner (Passes 0, 1).
  - `R1-RISK-02`: test-oracle gaps in `TC-0005-58` to `60` (Passes 0, 2,
    4), gathered into one item with lettered parts so one edit pass or one
    deferral closes it.
  - `R1-REC-04`: the room of an over-budget subject (Passes 0, 1, 2).
- **Classification changes during consolidation:**
  - The stale ID ledger in `rfcs/README.md` came in as a correction and is
    a `RISK`: the three IDs lie inside the range reserved for RFC-0005, so
    no ID rule is broken; only the ledger's "open" note is stale.
  - The evidence for `W` came in as three non-blocking items and is a
    `COR`: the Pass 0 rubric requires a dated source for a figure that a
    blocking threshold rests on, and the cell also states more than was
    observed.
  - The divergence between `REQ-HRN-294`'s failure clause and the failure
    action of `D2f16-048` stays a `RISK`: whether moving a profile entry
    from `read-full` to `search` drops a selection under `D2432-003` is a
    reading, and the action is inherited from today's generator message.
- **Dropped or routed:**
  - The claim that the `r` evidence contradicts itself was dropped: the
    cell says the 1.74 figure includes the baseline overhead, which
    accounts for its being below 2.
  - A note that the unchanged "Security and privacy" sentence on what
    `context-profiles.md` holds omits the commit identifier was dropped as
    churn on unchanged text with no effect on behaviour.
  - No prose, wrapping or lint nit was raised; none is routed to
    `doc-reviewer`.
- **Session commander rulings:** the bound formula and its single figure,
  the default-window-only generator check, the record's location, the
  `Since` definition and the `--check` exemption for `Since` are recorded
  rulings. No finding asks to change one; the findings that touch them ask
  for their limits to be stated or for the point to be deferred.
- **Cross-pass trade-off:** several fixes add words while the `code-agent`
  `harness` resolution has 5,020 characters of room and the RFC's own
  revisit trigger sits at 5,000. Every resolution condition therefore
  offers a replacement of similar or shorter length, a change in a
  supplement, or a deferral to `#528`. `R1-REC-01`, `R1-REC-03`,
  `R1-RISK-03` and `R1-RISK-04` shorten the RFC and can pay for the rest.
- **Known state, not raised:** `docs/features.json` holds the new rows as
  failing features; citations of the superseded rows in other RFCs,
  prompts, code and tests wait for the code phase of `#528`; the generators
  still enforce the hard limits until that code lands.

## REV-0005-03: Consolidated findings

### Pass 0: specification precision, evidence and EARS verifiability

```text
[R1-COR-01] Pass 0 | rfcs/0005-agent-harness.md:248 (REQ-HRN-295) with docs/engineering/rfcs/0005-agent-harness-test-plan.md:80 (TC-0005-59) | Authority: REQ-GOV-029, REQ-GOV-020, D40ff-008
Finding: [ambiguity] The repair REQ-HRN-295 directs for a missing or malformed Since does not repair it under the row's own carry-forward rule, and the test plan asserts the opposite outcome. Read literally, a rerun carries the empty or malformed cell forward and --check fails again, so two test authors derive opposite tests and the failure action is effective under only one reading.
Evidence: rfcs/0005-agent-harness.md:248 "later runs carry it forward unchanged while the subject stays over" and "if a row is missing or stale, or a `Since` is missing or malformed, then `--check` shall exit 1 naming the subject and direct the author to rerun `npm run agents:sync` and commit the result". test-plan.md:80 "each making `npm run agents:sync -- --check` exit 1 ... and each passing after that rerun: ... (3) missing `Since`: the cell emptied; (4) malformed `Since`".
Resolution condition: REQ-HRN-295 limits carry-forward to a valid Since by a replacement of about the same length (for example "later runs carry a valid one forward unchanged"), so that a run rewrites an empty or malformed cell as a first write does; TC-0005-59 then agrees with the row. RFC-0040 REQ-GOV-078 uses the same wording and is the sibling review's to judge; the same words fit both.

[R1-COR-02] Pass 0 | docs/engineering/rfcs/0005-agent-harness-reference.md:653 (REF-0005-12, input W) | Authority: Pass 0 rubric (dated source for a threshold input), P8, D7141-038
Finding: The only blocking threshold of the amendment, 1,750,000 characters, rests on W = 1,000,000 tokens, and the evidence cell for W names no model, no date and no vendor or plan source, and states as general fact that the sessions launching generated agents run 1,000,000-token models. `model: inherit` fixes no window, the cited REQ-HRN-271 covers Antigravity definitions only, the cell lists three of the four generated agent trees, and the measurement in the next row is from one agent of one session.
Evidence: reference.md:653 "Every generated agent definition sets `model: inherit` (RFC-0005 `REQ-HRN-271`; `.claude/agents/`, `.cursor/agents/`, `.agents/agents/`), and the sessions that launch them run 1,000,000-token models". The tree holds `model: inherit` in the 15 definitions of those three directories and no model key in `.codex/agents/`. reference.md:657 "The sample is small (11 steps of one agent), so the inputs are estimates."
Resolution condition: the W cell names the model identifier or identifiers and the date on which the 1,000,000-token window was observed, and limits its claim to what was observed (for example "the measured session ran" in place of "the sessions that launch them run"). The change is in the supplement and adds nothing to the RFC.

[R1-RISK-01] Pass 0 | rfcs/README.md:124 | Authority: REQ-BLD-039, P17
Finding: The requirement-ID ledger still lists the three new IDs as open. The file is outside the commit range, so a later amendment reading the ledger could allocate 294 to 296 again.
Evidence: rfcs/README.md:124 "`192`–`199` and `294`–`299` open, #201, #424, #426". rfcs/0005-agent-harness.md:247-249 define REQ-HRN-294, 295 and 296.
Resolution condition: rfcs/README.md:124 marks 294 to 296 defined and 297 to 299 open, or the update is deferred to #528.

[R1-RISK-02] Pass 0 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:79-81 (TC-0005-58 to 60) with rfcs/0005-agent-harness.md:247-249 | Authority: REQ-GOV-029, REQ-BLD-236, P4, P8
Finding: [ambiguity] Six points a test author must guess, each observable in output that --check or a snapshot compares. (a) Whether a run that exits 1 above the bound writes context-profiles.md and its row; a subject over the bound is also over its budget. (b) The unit of "character": the generator today trips the research summary cap on string length or on UTF-8 bytes, and the new rows name neither. (c) The order of rows in `## Overflows` and the position of the heading in the file. (d) The exact Subject of a file row and whether it uses forward slashes on every system; the cases do not say where they run. (e) No case exercises the Subject form "profile with its resolution in parentheses". (f) TC-0005-58 names the seed and input count but not the failing-seed output or an input whose budget itself exceeds the bound.
Evidence: test-plan.md:79 "(1) a resolution of 1,750,001 characters makes both forms exit 1, printing each counted file with its size and the three remediation actions" (no write clause; TC-0005-55 control (8) states "write no file" for its case). tools/agent-sync/src/sync.ts:820 "if (doc.length > RESEARCH_SUMMARY_MAX || byteLen > RESEARCH_SUMMARY_MAX)". rfcs/0005-agent-harness.md:248 "with one row per profile or resolution ... and per file" (no order). test-plan.md:81 names `Limit` 8000 and `Excess` 1 and no Subject value.
Resolution condition: each part is closed by a few words in TC-0005-58, 59 or 60 (for example "and write no file", "UTF-16 code units", the row order, the Subject `docs/engineering/research-summary.md`, "printing the failing seed"), or the whole item is deferred to the pre-implementation test review of #528.

[R1-REC-01] Pass 0 | rfcs/0005-agent-harness.md:249 (REQ-HRN-296) | Authority: D40ff-008, REQ-GOV-020
Finding: REQ-HRN-296 cites D40ff-008 and defines no failure condition; the test plan says so itself.
Evidence: row 249 ends "(`D2f16-048`, `D40ff-008`)". test-plan.md:81 "The row defines no failure clause".
Resolution condition: the row drops the D40ff-008 citation, which shortens the RFC, or the ledger records why it stays.

[R1-REC-02] Pass 0 | rfcs/0005-agent-harness.md:24-30 (v1.36 entry) | Authority: REQ-GOV-016, REQ-GOV-026
Finding: The version entry names the new rows, "Context profiles", Alternatives and the retained IDs, and leaves out the RFC-0040 successor citations this change also makes in the files table, "Area rules", the RFC-4 invariant and "RFC summary".
Evidence: rfcs/0005-agent-harness.md:24-30; the diff replaces REQ-GOV-071 and REQ-GOV-093 with REQ-GOV-077 to 079 and D8326-013 with D2f16-048 in those four places.
Resolution condition: the entry names them in a few words (for example "and RFC-0040 successor citations `REQ-GOV-077` to `079`"), or the item is deferred to #528.
```

### Pass 1: problem framing, scope, UX and alternatives

The amendment touches developer and agent tooling only; product UI, `P1`,
`P2` and the product CLI's `--json` boundary are not involved.

```text
[R1-RISK-03] Pass 1 | rfcs/0005-agent-harness.md:247 (REQ-HRN-294 failure clause) and test-plan.md:79 (TC-0005-58 control (1)) | Authority: D2f16-048 failure clause, D2432-003, Df9cf-051
Finding: The above-bound clause widens the decision it cites in two ways. It gives three remediation actions where the decision gives two, and the third, moving a file from read-full to search, removes a required read, which D2432-003 and Df9cf-051 keep; the decision's source note says it chose not to carry the earlier move-to-search rule. It also names the author of the change where the decision names the profile's owner.
Evidence: rfcs/0005-agent-harness.md:247 "the three remediation actions (move non-normative text to supplements, section-scope an RFC reference, or move a file from `read-full` to `search`), and the author of the change that crosses the bound shall take one". docs/decisions.md:509 "the profile's owner moves non-normative text to supplements or reads by section until it fits" and "leaving what a brief names to `D2432-003` instead of carrying the earlier rule that moved files past a profile's room to the search list". docs/decisions.md:416 "Retain all readings". The third action matches today's generator message at tools/agent-sync/src/sync.ts:1525.
Resolution condition: REQ-HRN-294 and TC-0005-58 control (1) list the decision's two actions and its owner, which shortens both, or the row is kept and the ledger records a residual risk with owner and revisit trigger, or the question of the third action is deferred to #528 for a ruling.

[R1-RISK-04] Pass 1 | rfcs/0005-agent-harness.md:792 (changed) and :817 (unchanged) against :661-666 | Authority: D2f16-048 clause (4), P21
Finding: [ambiguity] The RFC now uses "soft" in two opposite senses. The new paragraph defines a soft budget as one that "blocks nothing", while "Always-loaded text" still calls the 36,000-character limit a "soft budget", now citing D2f16-048, which lists that limit among those that stay hard. A reader can take the always-loaded check as non-blocking.
Evidence: rfcs/0005-agent-harness.md:663 "keeps its figure and blocks nothing". :792 "36,000-character soft budget (D40ff-005, D40ff-008, D2f16-048;". :817 "36,000-character limit is a soft budget checked by". docs/decisions.md:509 "(4) Limits that stay hard: the always-loaded text budget".
Resolution condition: the word "soft" is deleted at line 792 and at line 817, which shortens the RFC; frozen REQ-HRN-289 keeps its wording. Otherwise deferred to #528.

[R1-RISK-05] Pass 1 | rfcs/0005-agent-harness.md:247 (REQ-HRN-294 failure clause) and test-plan.md:79 (TC-0005-58 control (1)) | Authority: D40ff-008, P12
Finding: [ears] The failing output is not required to name the profile or resolution, its total or the bound. The exit-0 line names subject, total, budget and excess; the exit-1 output lists only counted files and actions. With `rfc-writer` resolved once per RFC and `code-agent` once per area, the actor cannot tell which resolution failed or by how much. The superseded row had the same gap.
Evidence: rfcs/0005-agent-harness.md:247 "if the total exceeds the bound, then both shall exit 1 and print each file counted with its size and the three remediation actions".
Resolution condition: the failure clause and TC-0005-58 control (1) name the subject and its total in a few words, paid for by R1-REC-03 or R1-RISK-03, or the item is deferred to #528.

[R1-REC-03] Pass 1 | rfcs/0005-agent-harness.md:247 (REQ-HRN-294) | Authority: D8326-003, D8326-004, P17
Finding: The row repeats the derivation that REF-0005-12 holds. The amendment added 4,305 characters to the RFC and left the `code-agent` `harness` resolution 20 characters above the RFC's own revisit trigger, so any Round 1 fix that adds more than 20 characters net crosses it.
Evidence: docs/engineering/context-profiles.md:216 "| 354980 | 360000 | 5020 |". rfcs/0005-agent-harness.md:247 "(`(W - B) x r` with `W` = 1,000,000 tokens, `B` = 125,000 tokens and `r` = 2 characters per token; `REF-0005-12`)".
Resolution condition: the parenthetical is cut to "(`REF-0005-12`)", freeing about 95 characters, or the ledger answers that it stays because D2f16-048 asks the harness specification to state the bound and its derivation.
```

### Pass 2: architecture, data model, interfaces and bounded paths

The product store, adapters and export paths are untouched; the schema and
CLI contract under review are the generator's.

```text
[R1-RISK-06] Pass 2 | rfcs/0005-agent-harness.md:248 (REQ-HRN-295, Since) and :1546 (Alternatives drawback) | Authority: D2f16-048 clause (2), D7141-103, P8
Finding: Since does not reliably identify "the commit since which it has been over", and the text does not state that limit. A run with uncommitted changes, the normal first write, records the parent commit. A value first written on a pull-request branch names a commit that main does not hold after the squash merge, and a replayed branch carries a pre-replay value. --check accepts any well-formed value, and deleting a row and rerunning moves the recorded start forward without a trace. The definition is a recorded ruling; this finding is about its unstated consequence.
Evidence: rfcs/0005-agent-harness.md:248 "the commit `HEAD` names at the run that first writes the row" and "which it shall accept as `none` or 12 lowercase hexadecimal characters". docs/decisions.md:509 "the commit since which it has been over". AGENTS.md step 7 "Squash-merge only (D7141-103)". :1546 "Drawback: an overflow can persist; the record keeps it visible." Contrast REQ-HRN-082, whose `since` "names a commit on `main`".
Resolution condition: the drawback sentence at :1546 changes its words to name the limit (for example "an overflow can persist, and `Since` is an unchecked marker that can name a branch commit absent from `main`"), or the item is recorded as a residual risk or deferred to #528 with that limit named.

[R1-RISK-07] Pass 2 | rfcs/0005-agent-harness.md:248 (REQ-HRN-295, `none`) and test-plan.md:80 | Authority: D40ff-008, P14, RFC-0008 test isolation
Finding: [ambiguity] The only stated case for `none` is "outside a git checkout". A checkout with no commit yet, a failed `git` call (missing binary, ownership refusal) and a fixture tree inside an enclosing repository have no defined outcome, and a `none` once written is carried forward for the life of the overflow. The row also implies a `git` call without saying that it asks the generated tree's own checkout with inherited `GIT_*` variables removed, as the generator's existing calls do.
Evidence: rfcs/0005-agent-harness.md:248 "or `none` outside a git checkout, later runs carry it forward unchanged". test-plan.md:80 "a run outside a git checkout writes `none`". tools/agent-sync/src/sync.ts:1941-1943 builds its existing `git -C` call from an environment with `GIT_*` filtered out.
Resolution condition: the row and TC-0005-59 replace "outside a git checkout" with wording of about the same length that covers every case (for example "when `HEAD` names no commit"), and the isolation of the call and a case with an inherited `GIT_DIR` are deferred to the code phase of #528; or the whole item is deferred there.

[R1-RISK-08] Pass 2 | rfcs/0005-agent-harness.md:248 (REQ-HRN-295) | Authority: REQ-HRN-006, engineering (interface)
Finding: [ambiguity] "The committed table" is not what --check reads, and the row does not say where a run reads the previous Since from. Every other generated-file check compares the file on disk with the regenerated bytes. Read as the `HEAD` blob, a correct regeneration that is not yet committed would fail --check and `npm run check`.
Evidence: rfcs/0005-agent-harness.md:248 "`npm run agents:sync -- --check` shall compare the committed table with the regenerated one". tools/agent-sync/src/sync.ts:2284-2285 compares the working-tree file; the generator reads no committed blob.
Resolution condition: "the committed table" becomes "the table on disk" or equivalent wording of the same length, which also fixes the source of the carried Since.

[R1-RISK-09] Pass 2 | rfcs/0005-agent-harness.md:661-666 and :729-730; docs/engineering/rfcs/0005-agent-harness-reference.md:658-659 | Authority: P22, P24, D2432-003, D2f16-034
Finding: The one blocking condition is checked on part of the context path, and the text names nobody for the rest. The generator's totals leave out the files a delegating agent puts in `{brief}`, `{named}`, `{diff}` and `{file}`, and the amended sentence drops the old launch-time comparison and says those files stay selected "whatever the room" without naming the bound as the stop. For a model with a smaller window, the supplement says a launch applies the formula with that model's W, with no actor: at W = 400,000 the formula gives 550,000 characters, below the 600,000 `rfc-writer` budget, so a profile within its budget can fail to fit with no report. The default-window-only check is a recorded ruling; the finding is that the remaining duty has no owner in the text.
Evidence: tools/agent-sync/src/sync.ts:1500 skips placeholder references. rfcs/0005-agent-harness.md:729-730 "and states the sum and that room in the delegation prompt; what the brief names stays selected whatever the room (`D2432-003`, `D2f16-048`)". reference.md:658 "The generator checks this default window only; a launch on a model with a smaller window applies the formula with that model's `W`." (400,000 - 125,000) x 2 = 550,000.
Resolution condition: at :730 "whatever the room" is replaced by wording that names the stop (for example "up to the launch model's bound (`REF-0005-12`, `REQ-HRN-173`)"), and reference.md:658 names the delegating agent as the one who applies the formula; or the item is deferred to #528.

[R1-RISK-10] Pass 2 | rfcs/0005-agent-harness.md:190 (REQ-HRN-173) against :668-671 | Authority: D2f16-048, D1062-001, REQ-GOV-026
Finding: The citation-only edit leaves REQ-HRN-173 listing the 405,000-character figure among the "physical delivery limits" to preserve, now "under `REQ-HRN-294`", where it is a soft budget that blocks nothing. The row and the design paragraph class the same figure differently. The obligations of the row on agents are unchanged, so the retained ID stands.
Evidence: rfcs/0005-agent-harness.md:190 "while preserving physical delivery limits (`REQ-HRN-276`, and `Df9cf-051`'s temporary 405,000-character compatibility limit for `session-commander` under `REQ-HRN-294`)". :670-671 "temporarily raises that budget to 405,000 ... Physical delivery limits still apply."
Resolution condition: deferred to #528 with a note that the next successor of REQ-HRN-173 drops the 405,000 figure from the physical-limit list; no text is added now.

[R1-REC-04] Pass 2 | rfcs/0005-agent-harness.md:206 (REQ-HRN-253) and :727-730 | Authority: REQ-HRN-253, engineering
Finding: [ambiguity] Ripple on unchanged text: once a total may exceed its budget, "the room each total leaves under its budget" is negative, and the amended paragraph still has the delegating agent state "that room". No text says what the room of an over-budget subject shows; the generator would print a negative number in four places.
Evidence: rfcs/0005-agent-harness.md:206 "stating the room each total leaves under its budget". :729 "states the sum and that room in the delegation prompt". tools/agent-sync/src/sync.ts:1557, 1568, 1585, 1595 print `p.budget - m.total`.
Resolution condition: deferred to #528, whose tests pin the room of an over-budget subject; no RFC text is added.
```

### Pass 3: security, hostile input, privacy and forensic integrity

The product renderer, the store and metered APIs are untouched. Pass 3
raised no finding of its own that survives consolidation: its points on the
unverifiable `Since`, the unchecked parts of the context path, the claim for
`W`, the two meanings of "soft" and the `git` call are merged into
`R1-RISK-06`, `R1-RISK-09`, `R1-COR-02`, `R1-RISK-04` and `R1-RISK-07`.
Checked clean: the added lines of the four files hold no local path,
personal address, machine name, session-relative label, transcript text or
non-ASCII character; the version entry's mission name and the session
identifier in `REF-0005-12` follow existing convention; `## Overflows` rows
do not reach agent context, because the `session-context` hook reads only
tables whose first header cell is `profile`; no network access, dependency
or write to Git state is added.

### Pass 4: operability, rollout, migration and verification

```text
[R1-RISK-11] Pass 4 | docs/engineering/rfcs/0005-agent-harness-rollout.md (no v1.36 entry) and rfcs/0005-agent-harness.md:24-30 | Authority: D2432-008, P24, P8
Finding: The amendment retires a protection, the hard failure of REQ-HRN-254, while its consumers still cite it, and neither the RFC nor the rollout supplement records the migration order, its owner or where the remaining citations are tracked. The remainder itself is known state for the code phase; the finding is only that the RFC set does not record it.
Evidence: the rollout supplement's only change in the range is the reworded `docs/features.json` bullet at line 85; its checklists stop at v1.25. REQ-HRN-254 is still cited in more than 40 tracked files at the pinned commit, among them tools/agent-sync/src/sync.ts:1525 (the live failure message) and tools/agent-sync/test/sync.test.ts.
Resolution condition: one "still needed for v1.36" bullet in the rollout supplement that points to #528 for the order (failing tests, generator, then citations) and owner, or the item is deferred to #528 with that list recorded there.

[R1-REC-05] Pass 4 | rfcs/0005-agent-harness.md:1543-1548 (Alternatives) | Authority: D2f16-034, P14, D40ff-008
Finding: Nothing assigns who reads the overflow record or when. An overflow prints one line at exit 0 and sits in a generated file; the Alternatives entry admits that an overflow can persist and gives a reversal trigger for truncation only. "Find ways to reduce tokens later" has no owner or trigger, unlike the neighbouring residual-risk paragraph, which names both.
Evidence: rfcs/0005-agent-harness.md:1546-1548 "Drawback: an overflow can persist; the record keeps it visible. Reversal trigger (owner: session commander): an agent reports truncated required context for a profile within the bound."
Resolution condition: the drawback sentence names an owner and a review trigger for standing rows in a few words, or the item is deferred to #528.
```

Checked clean in Pass 4: every clause and failure clause of `REQ-HRN-294`
and `295` maps to a case and a negative control with retest in
`TC-0005-58` and `59` (apart from `R1-COR-01`); `REQ-HRN-296` has no
failure clause and `TC-0005-60` says so; the proof tags match the cases;
the edits to `TC-0005-25` and `TC-0005-40` and the requirement-range
sentence match the supersession; the version entry lists every retained
ID; line endings of the generated files are fixed by `.gitattributes`; no
profile and no summary is over its limit at the pinned commit, so the
first run after the code lands writes no row.

## REV-0005-04: Disposition Ledger

None (Round 1)

## REV-0005-05: Verification evidence

- Pinned commit confirmed with `git rev-parse`:
  `083b61652c833faed1cad880979bed2caa6e7ca99f32b48c3285243298b85b38`; the
  branch head equalled it when each pass started.
- The orchestrator read the full diff of the range for
  `rfcs/0005-agent-harness.md` and its reference, rollout and test-plan
  supplements, and the decision rows `D2f16-048`, `D2f16-034`, `D2f16-044`,
  `D2f16-036`, `D2f16-037`, `D65ce-011`, `D65ce-013`, `D8326-003`,
  `D8326-004`, `D8326-007`, `D8326-013`, `D2432-003` and `Df9cf-051` at
  the pinned commit.
- Spot checks of worker evidence, each reopened on disk by the
  orchestrator: `rfcs/README.md:124`; `rfcs/0005-agent-harness.md` lines
  24, 190, 206, 207, 242, 247 to 249, 661 to 671, 730, 792, 817 and 1543
  to 1546; test plan lines 46, 61 and 79 to 81; reference supplement lines
  634 and 653 to 658; `tools/agent-sync/src/sync.ts` lines 820, 1500, 1525
  and 1557; `docs/engineering/context-profiles.md:216`. All matched the
  quoted text. One clean claim was also reopened: the three inline
  `Versions:` entries are v1.36, v1.35 and v1.34.
- Workers ran `npm run check:refs` on the four amended files: 0 blocking
  findings, 20 warnings, all on lines the range did not touch.
- `git status --short` printed nothing before dispatch and after every
  pass worker; the workers changed no file, and this report is the only
  file this review writes.
- `npm run check:review` on this report: result recorded in the hand-back
  to the calling session, which validates, commits and pushes the report.
- Not run: `npm run check`, tests and `npm run audit:refs`, which the
  calling session reports as failing on the branch until the code phase of
  `#528`.
