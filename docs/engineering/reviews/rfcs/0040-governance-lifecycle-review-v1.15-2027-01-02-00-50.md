# RFC-0040 Review: Unified governance lifecycle (v1.15)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.15, #525) at commit 844fc60e, delta 29b0302b..844fc60e
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 4
RISKS: 8 (6 resolved, 2 unresolved)
RECOMMENDATIONS: 10 (7 resolved, 3 unresolved)
UNRESOLVED-FEEDBACK: 5
DISPOSITION-LEDGER: incomplete
BLOCKING: R3-COR-01 REQ-GOV-096 indexes a header-only held file that REQ-GOV-095 rejects; R3-COR-02 --held argument form differs between Design (--held <NNNN>) and the guides (npm run rfc -- <N> --held); R3-COR-03 --toc and --json listing outcome undefined for a held path failing the REQ-GOV-064 checks; R3-COR-04 test-plan reason for keeping REQ-GOV-095 and 096 [example] contradicts RFC-0000 Proof tags
EVIDENCE: pinned commit 844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00, delta 29b0302b..844fc60e (c44cb139, 844fc60e; no rewrite, 29b0302b is an ancestor); rfcs/0040-governance-lifecycle.md (REQ-GOV-064, 072, 075, 087, 088, 094, 095, 096, Versions, Design reader contract and doc-refs exemptions, Implementation rollout and rollback, Security and privacy, Alternatives, Unresolved questions); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md TC-0040-01, TC-0040-02; rfcs/0000-rfc-process.md (Proof tags, REQ-GOV-023, 030, 032, 035, Hostile-input bounds, Rollout and rollback); docs/engineering/rfcs/0000-rfc-process-test-plan.md HN8, HN13, HP2; docs/engineering/reviews/HELD-TEMPLATE.md; docs/engineering/reviews/RRR-TEMPLATE.md; tools/governance/src/rfc-reader.ts; rfcs/AGENTS.md; agents/prompts/rfc-writer.md; docs/design-principles.md P12, P16; Round 2 report and Disposition Ledger; D2f16-035, D2f16-036, D40ff-008, D65ce-039 present in git show 844fc60e:docs/decisions.md; governance:sync --check exit 1 (rfc-index.json drifted), trace --check exit 0, lint:md exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-00-50.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-00-50.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Scope.** Round 3 of the synchronized two-RFC round over the pull
  request for `#525`. This report covers RFC-0040 only: the author's
  Disposition Ledger after Round 2, the delta `29b0302b..844fc60e` and its
  ripple effects. Out of scope: `#531`, `#558`, `#526`, and test code and
  implementation.
- **Pinned commit:**
  `844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00`. The
  worktree was clean before dispatch and after every worker returned. The
  delta holds three commits on top of `29b0302b` (`135c4c1c` holds only the
  Round 2 reports), so no rewrite is flagged.
- **Base rules (`REQ-HRN-181`).** The branch edits the `rfc-reviewer`
  prompt and skill, so this run followed their `origin/main` copies (prompt
  v2.8, skill and profile as committed there).
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  returned localized findings, so Passes 1 to 4 ran concurrently. Each pass
  ran as a general-purpose worker on Opus under read-only instructions,
  with its assigned ledger IDs, rubric and the delta.
- **Raw totals:** Pass 0 four met, one not met, two `COR`, two `REC`;
  Pass 1 two met, two `COR`; Pass 2 two met, two partly met, three `COR`,
  one `RISK`; Pass 3 four met, one partly met, three `RISK`; Pass 4 two
  partly met, two `COR`, one `RISK`, one `REC`.
- **Merged duplicates:**
  - The header-only held file that `REQ-GOV-095` rejects and `REQ-GOV-096`
    may index came from Passes 0, 1, 2 and 4 (`R3-COR-01`).
  - Pass 2's `--root` point joins Pass 1's argument-form finding, since
    both concern the argument grammar of `--held` (`R3-COR-02`).
  - Pass 0's mode ambiguity for the rows-less listing entry joins Pass 2's
    listing outcome for a malformed held path (`R3-COR-03`).
  - Pass 0's proof-tag `COR` and Pass 4's tag audit of `R1-REC-03` form
    `R3-COR-04`.
  - The rollback sentence from Passes 2, 3 and 4 forms `R3-RISK-01`.
  - Pass 3's claim that `audit:reviews` does not gate `main` in CI is the
    open part of `R1-RISK-02` and stays under that origin ID.
  - The CRLF question from Passes 0, 3 and 4 forms `R3-REC-01`.
- **Classification.** `R3-COR-04` is raised as a correction, not left under
  `R1-REC-03`: the delta added a sentence to the RFC's test plan whose
  reason ("the tests start [the tools] as child processes") is the trigger
  RFC-0000 Proof tags names for `[environment]`, so the RFC's files now
  contradict a governing rule. `R1-REC-03` closes on its property half,
  whose `Answered` is accepted, and its tag half continues as `R3-COR-04`.
  Pass 2 offered its `--root` point as `COR` or `REC`; it is kept inside
  `R3-COR-02` because one fix settles both.
- **Round limits (`D2f16-036`, `P19`).** Round 3 is the last round for
  non-blocking findings. The `REQ-GOV-023` origin-plus-two halt is read,
  under the later `D2f16-036`, as applying to blocking IDs: every Round 1
  `OBJ` and `COR` is closed, so no halt fires. `R1-RISK-02` is still open
  at origin plus two; with the three new `REC` and one new `RISK`, it is
  applied, held or sent to an issue and causes no further round. Each
  carries a `Proposed held row:` line. A Round 4 verifies `R3-COR-01` to
  `R3-COR-04` and raises only blocking findings.
- **Deadlock check.** `openTotal` falls from 12 in Round 2 to 9 here, so the
  no-decrease halt does not apply.
- **Dropped:** Pass 3's `## Alternatives` point on `R1-RISK-04` is kept as
  `R3-REC-02`; no other raw finding was dropped.
- **Routed to `doc-reviewer`:** `rfcs/0040-governance-lifecycle.md:580`
  runs past 80 columns; the Security bullet at `:871` says "control, bidi
  and zero-width characters" where the rows also name U+2028 and U+2029;
  the v1.15 `Versions:` entry (`:29-40`) could name the `REQ-GOV-096`
  character rejection, the rollback sentence and the test-plan tag
  paragraph; `:444-446` omits `--held` from the modes `--list` and
  `--query` exclude.
- **For the calling session and the RFC-0000 report of this round:**
  `npm run governance:sync -- --check` exits 1 at the pin because
  `docs/engineering/rfc-index.json` was not regenerated after `844fc60e`
  edited `rfcs/0000-rfc-process.md` (RFC-0000 `chars` stale), so the pinned
  commit fails `npm run check`. RFC-0000 `:359` carries the `--held` form of
  `R3-COR-02`. Pass 3 notes that the RFC-0000 security table rows at
  `:806` and `:810` still say the template comes from `<mergeBase>`
  without the `<head>` bootstrap `HELD-TEMPLATE.md:8-10` now states, and
  that TC-0000-03 HN8 has no image case. These count in no field here.

## REV-0040-03: Consolidated findings

### Still open from Round 1

```text
[R1-RISK-02] Pass 2 | rfcs/0040-governance-lifecycle.md:873-876 (## Security and privacy, Held rows) | Authority: P22; P14; REQ-GOV-070; RFC-0000 REQ-GOV-032, REQ-GOV-035
Finding: Partly met. The delta states that --held prints rows as parsed,
without the 12-row and 200-character rules of npm run audit:reviews,
"which npm run check runs before rows reach main". The code-set rule is
not named, no owner or trigger is recorded, and the stated control holds
only locally: audit:reviews runs in npm run check (lefthook pre-push) but
not in Linux PR CI until #244, and ci:doc-review checks Held added: and
row moves, not the cap. --held on an unreviewed branch was the original
exposure and no gate covers it.
Evidence: RFC-0040:873-876; package.json script check; ci.yml guard steps
(governance:sync --check, trace --check, audit:refs; no audit:reviews);
RFC-0000 Rollout text on #244.
Resolution condition: The Security bullet records the --held output-size
residual risk (no cap, length or code rule; audit:reviews local until
#244) with owner and revisit trigger, or --held enforces those rules with
negative controls.
Proposed held row: rfcs/0040-governance-lifecycle.md#security-and-privacy | Residual risk: --held skips the 12-row, 200-character and code rules, and audit:reviews runs only in local npm run check until #244; owner session commander, trigger first oversized output.
```

### New in Round 3

```text
[R3-COR-01] Pass 0, 1, 2, 4 | rfcs/0040-governance-lifecycle.md:169 (REQ-GOV-096 failure clause) vs :154 (REQ-GOV-095); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:59 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; D40ff-008; P17
Finding: The R1-COR-02 fix made a held file with a header and table but no
data row malformed for the reader only. REQ-GOV-096 reads the same file
with the same held-row parser and fails only on "no parseable row table",
so governance:sync may index { file, kind: "held", permanentIds: [],
rows: 0 } and exit 0 while --held exits 3 and the header prints Held:
unreadable. Two test authors derive different governance:sync oracles.
Evidence: :154 "holds no row table in the ... HELD-TEMPLATE.md layout or
no data row"; :169 "it holds no parseable row table"; test plan :51 has a
header-only control, :59 does not; HELD-TEMPLATE.md:16-17 (1 to 12 rows).
Resolution condition: The REQ-GOV-096 failure clause adds "or no data
row" with exit 1 without writing, naming the file, and test plan :59 adds
a header-only control with that outcome; or REQ-GOV-096 states rows: 0 as
the indexed outcome with a positive control and REQ-GOV-095 aligns.
```

```text
[R3-COR-02] Pass 1, 2 | rfcs/0040-governance-lifecycle.md:154 (REQ-GOV-095 "combinable only with --json"), :454 ("--held <NNNN> [--json]"); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51; rfcs/AGENTS.md:20; agents/prompts/rfc-writer.md:192; rfcs/0000-rfc-process.md:359 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; REQ-GOV-064; P5; P16; P17
Finding: The Design and the test plan give the mode as --held <NNNN>,
with the RFC as the flag's value (--held 0099), while the three carriers
of the read-before-amending duty give npm run rfc -- <N> --held, with the
RFC as a positional argument. The delta added the control "--held with no
RFC ... exits 2"; an implementation that follows the Design reads the
carriers' command as --held without a value and exits 2, so the duty
command fails. Separately, "combinable only with --json" read literally
makes --held 0099 --root <dir>, the reader's global option
(rfc-reader.ts:162), exit 2, while the --list and --query exclusions at
:444-446 leave --root allowed.
Evidence: RFC-0040:454; test plan :51 "--held 0099 prints ..." and
"--held with no RFC ... exits 2"; rfcs/AGENTS.md:20,
agents/prompts/rfc-writer.md:192 and RFC-0000:359 "npm run rfc -- <N>
--held"; tools/governance/src/rfc-reader.ts:162 and :821-824.
Resolution condition: REQ-GOV-095 or the Design names one argument form,
or states that both forms are accepted; the Design at :454, the test plan
:51 invocations and the three carriers use it, with a control per
accepted form; and REQ-GOV-095 states that --root combines with --held
(or lists the excluded flags as :444-446 does).
```

```text
[R3-COR-03] Pass 0, 2 | rfcs/0040-governance-lifecycle.md:154 (REQ-GOV-095 listing clause), :450-452, :461; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51 | Authority: REQ-GOV-064; RFC-0000 REQ-GOV-020, REQ-GOV-029; P5; P10
Finding: The --toc and --json listing of a held file happens "without
reading it", and the REQ-GOV-095 failure clause covers only --held and
the default header view. When the held path is a symbolic link, sits
under a symlinked directory, is a directory or resolves outside the root,
--toc, --section --json and --req --json have three plausible outcomes
(list it, omit it, exit 3); the existing supplement discovery exits 3 on
a symlinked or non-regular supplement (rfc-reader.ts:545-549, :631-646).
The clause also fixes the rows-less entry for "its --json supplement
listings" without naming the modes, while --list and --query --json copy
index entries that carry rows (:450-452, :461).
Evidence: :154 "as { file, kind: "held", permanentIds: [] }, in its
--json supplement listings without reading it"; :152 applies REQ-GOV-064
checks to every companion supplement read; test plan :51 checks only text
byte identity under a malformed held file.
Resolution condition: REQ-GOV-095 states the listing outcome for a held
path that fails the REQ-GOV-064 containment or regular-file checks and
names the modes that emit the rows-less entry (--toc, --section and --req
under --json) apart from --list and --query, which copy index entries;
test plan :51 adds --toc and --section --json controls on a symlinked held
file.
```

```text
[R3-COR-04] Pass 0, 4 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51 ("run as a child process"), :77-80; rfcs/0040-governance-lifecycle.md:152, :154, :169 | Authority: RFC-0000 Proof tags (rfcs/0000-rfc-process.md:175-190); D65ce-039; P8; REQ-GOV-064, REQ-GOV-075
Finding: [late-catch of R1-REC-03's tag half] The delta keeps REQ-GOV-095
and 096 [example] because "their subjects are command-line tools that the
tests start as child processes in temporary repositories". RFC-0000 Proof
tags say "Add [environment] beside that tag when the subject runs outside
the test process" and "Apply the tags to new rows now"; a child process
runs outside the test process. REQ-GOV-095 extends REQ-GOV-064, tagged
[example] [environment] and proved by TC-0040-01 :23 "as a real
subprocess"; REQ-GOV-075 (governance:sync) is proved the same way at :26.
The same subjects are now tagged two ways in one RFC, and features:check
demands different evidence for each. The cited precedent, RFC-0000
REQ-GOV-032 [example], states no child-process subject.
Evidence: test plan :51, :77-79; RFC-0000:175-178, :190; RFC-0040:152
"[example] [environment]" vs :154 and :169 "[example]"; test plan :23,
:26.
Resolution condition: REQ-GOV-095 and 096 carry [example] [environment]
(these rows are new on this branch; an [environment]-only retag keeps the
ID in any case), with REQ-GOV-095 environment: and REQ-GOV-096
environment: rows in TC-0040-01 over the temporary-repository runs on
macOS, Windows 11 and Ubuntu LTS, and the paragraph at :77-80 removed; or
the tests call the tools in process, test plan :51 drops "run as a child
process" and the paragraph gives that reason.
```

```text
[R3-RISK-01] Pass 2, 3, 4 | rfcs/0040-governance-lifecycle.md:461-464 (rollback sentence); :773-778 (Implementation rollout and rollback, Milestone 5) | Authority: RFC-0000 REQ-GOV-035; TC-0000-03 HN13; P24; D2432-008; D40ff-008
Finding: The rollback sentence the delta added to close R1-RISK-06 cannot
be carried out as worded. Its "deletes every held file" branch breaks
RFC-0000 REQ-GOV-035 ("no other pull request shall change or remove a
<mergeBase> row or delete the held file"; TC-0000-03 HN13 makes
ci:doc-review exit 1), and deletion drops accepted findings with no
record. It names no trigger, relaxed tests or retest files, and
Milestone 5, where an operator reads rollbacks, neither mentions held
files nor points to :461.
Evidence: RFC-0040:462-463; RFC-0000:171; 0000-rfc-process-test-plan.md
HN13; RFC-0040:773-778.
Resolution condition: The rollback applies each held queue through a
verdict-block amendment that moves its rows (or first lifts the RFC-0000
REQ-GOV-035 check and sends the rows to an issue), names a trigger and the
retests, and Milestone 5 points to it.
Proposed held row: rfcs/0040-governance-lifecycle.md#implementation-rollout-and-rollback-424 | Rollback of REQ-GOV-095/096: apply each held queue by a verdict-block amendment (no bare deletion, REQ-GOV-035), name a trigger and retests, and point Milestone 5 to it.
```

```text
[R3-REC-01] Pass 0, 3, 4 | rfcs/0040-governance-lifecycle.md:154, :169 (C0 rule); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51, :59 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029
Finding: Both rows reject any C0 control in a held cell, and CR (U+000D)
is a C0 control. Neither row, RFC-0000 Hostile-input bounds nor
HELD-TEMPLATE.md says the held-row parser drops a line-ending CR before
the cell check (REQ-GOV-061, 063 and 088 say so for their inputs). Test
plan :51 fixes the reader's outcome on CRLF checkouts; :59 gives
governance:sync no CRLF case.
Evidence: :154 and :169 "C0 and C1 controls"; test plan :51 "Windows 11
with CRLF checkouts"; :59 names no operating system; .gitattributes
eol=lf.
Resolution condition: The Design states that the held-row parser drops a
CR ending a line before the cell check, or test plan :59 adds a CRLF held
file that passes.
Proposed held row: rfcs/0040-governance-lifecycle.md#rfc-reader-yaml-and-query-contract | State that the held-row parser drops a CR ending a line before the cell check, so a CRLF held file passes --held and governance:sync alike.
```

```text
[R3-REC-02] Pass 3 | rfcs/0040-governance-lifecycle.md:## Alternatives (:780-865); :576-578 | Authority: P19; P25; REQ-GOV-087; D2f16-035
Finding: The remainder of R1-RISK-04's Round 2 condition. The residual
risk is recorded, but ## Alternatives does not weigh the narrower option
REQ-GOV-087 already offers (lineage syntax before the replaced ID) or
per-line waivers, so the file-wide exemption has no recorded reason over
them outside one Design clause.
Evidence: RFC-0040:182 lineage phrases; :576-578; no held entry between
:780 and :865.
Resolution condition: ## Alternatives records the lineage-syntax and
per-line-waiver options and why the file-wide exemption was kept.
Proposed held row: rfcs/0040-governance-lifecycle.md#alternatives | Record the lineage-syntax and per-line-waiver options for held-file citations and why the file-wide REQ-GOV-096 exemption was kept.
```

```text
[R3-REC-03] Pass 4 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:59 (REQ-GOV-096 row) | Authority: RFC-0000 REQ-GOV-029; P12
Finding: The exemption is scoped by the pattern
^docs/engineering/rfcs/\d{4}-[a-z0-9-]+-held\.md$, but the only contrast
case puts the superseded ID in rfcs/0099-sample.md. An implementation
that exempts every supplement under docs/engineering/rfcs/ passes every
listed case.
Evidence: test plan :59 "a held row naming a superseded REQ-* ID passes
check:refs, while the same text in rfcs/0099-sample.md exits 1".
Resolution condition: Test plan :59 adds a control in which a superseded
REQ-* ID in a non-held supplement of the sample RFC makes check:refs
exit 1.
Proposed held row: docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md#tc-0040-02 | In the REQ-GOV-096 row, add a control: a superseded REQ-* ID in a non-held supplement such as 0099-sample-reference.md makes check:refs exit 1.
```

## REV-0040-04: Disposition Ledger

`DISPOSITION-LEDGER: incomplete`: every entry uses an allowed disposition
and `P11`-clean evidence, but two are contradicted on disk. The `Fixed`
evidence of `R1-RISK-02` names `npm run check` as the control before rows
reach `main`, which CI does not run for `audit:reviews` until `#244`; the
`Answered` rationale of `R1-REC-03` keeps `[example]` for a reason RFC-0000
Proof tags name as the trigger for `[environment]`. Round 1 and Round 2
entries closed earlier stay closed and are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` (met; closed) | `HELD-TEMPLATE.md:62` Change rule bars Markdown links, images and HTML; `:37-43` applied header names the RFC without a link; RFC-0000 `REQ-GOV-035` binds the cell grammar; TC-0000-03 HN8 (link in a cell, exit 1) and HP2 (`check:refs` exit 0 on applied files) |
| `R1-COR-01` | `COR` | `Fixed` (met; closed) | RFC-0040:154 listing entry `{ file, kind: "held", permanentIds: [] }`; test plan :51 byte identity scoped to text output, also with a malformed held file; usage controls for no RFC, two RFCs, `--toc`, `--list`. Mode and malformed-path gaps continue as `R3-COR-03` |
| `R1-COR-02` | `COR` | `Fixed` (met; closed) | RFC-0040:154 zero data rows is malformed (exit 3, `Held: unreadable`); `file` is the repo-relative POSIX path; test plan :51 header-only control and exact `file` string. The sibling `REQ-GOV-096` gap is `R3-COR-01` |
| `R2-COR-01` | `COR` | `Fixed` (met; closed) | RFC-0040:169 `governance:sync` and `--check` exit 1 without writing on the held-cell character set; Security :868-873 matches; test plan :59 U+202E control |
| `R1-RISK-02` | `RISK` | `Fixed` (contradicted; open) | RFC-0040:873-876 states the gap; no owner or trigger, code rule unnamed, `audit:reviews` absent from PR CI until `#244`; held row proposed |
| `R1-RISK-03` | `RISK` | `Fixed` (met; closed) | Test plan :51 names U+202E and an ESC (U+001B) sequence; RFC-0040:154 lists C0 controls |
| `R1-RISK-04` | `RISK` | `Residual risk recorded` (met; closed) | RFC-0040:876-881 names risk, kept checks, owner session commander and trigger; Design :578-579 points to it. The `## Alternatives` remainder is `R3-REC-02` |
| `R1-RISK-05` | `RISK` | `Fixed` (met; closed) | RFC-0040:579-580 held rows describe `RFI` and shorthand cleanups without the token; :577 "name" replaces "quote"; test plan :59 `RFI` tag and shorthand controls under `--staged` |
| `R1-RISK-06` | `RISK` | `Fixed` (met; closed) | RFC-0040:461-464 rollback sentence with owner, as the condition asked; its executability and placement continue as `R3-RISK-01` |
| `R1-REC-01` | `REC` | `Fixed` (met; closed) | RFC-0040:461 `rows` serves index readers such as `--list --json`, which prints full index entries (:450-452) |
| `R1-REC-03` | `REC` | `Answered` (property half accepted; tag half contradicted; closed into `R3-COR-04`) | Test plan :77-80; property rows :56 and :66 need no held case (the held exemption is partial, not a full exemption); the tag reason contradicts RFC-0000:175-178 |
| `R2-REC-01` | `REC` | `Fixed` (met; closed) | RFC-0040:154 and :169 name the character set, matching RFC-0000 Hostile-input bounds :543-547 |
| `R2-OBS-01` | `OBS` | `Fixed` (closed) | Carried to RFC-0000 as its `R2-COR-01` and `R2-COR-05`; the carriers checked here name the verdict-block scope (`rfcs/AGENTS.md:19-23`, `agents/rules/rfcs.md` RFC-9 line, P12) |
| `R2-OBS-02` | `OBS` | `Fixed` (met; closed) | `docs/design-principles.md:8-10` v1.74 entry names the lifted `rfc-reader.ts` clause |

`R3-COR-01` to `R3-COR-04`, `R3-RISK-01` and `R3-REC-01` to `R3-REC-03`
are new in this round and have no ledger row yet.

## REV-0040-05: Verification evidence

- `git rev-parse HEAD` in the worktree printed the pinned commit
  `844fc60e0ba95613967d72fd30e64234fb523111e8ff69b8b5956470be186e00`;
  `git log` listed `844fc60e`, `c44cb139` and `135c4c1c` on top of
  `29b0302b`; `git status --porcelain` printed nothing before dispatch and
  after every worker.
- The orchestrator read `git diff 29b0302b..844fc60e` over the RFC-0040
  files, its test plan, `HELD-TEMPLATE.md`, `rfc-index.json`, the
  principles, `rfcs/AGENTS.md`, the agent sources, the pull request
  template and the RFC-0000 reference supplement; frontmatter
  `version: "1.15"` was confirmed.
- The orchestrator read on disk RFC-0040 :1-58, :436-465, :560-590,
  :866-895 and :984-1028, the RFC-0000 Proof tags section (:173-191) and
  the `REQ-GOV-023`, `REQ-GOV-032` and `REQ-GOV-035` rows, TC-0000-03 HN8,
  and, at the pin, the `--held` forms in RFC-0000 :359, `rfcs/AGENTS.md:20`
  and `agents/prompts/rfc-writer.md:192` and the `--root` option of
  `tools/governance/src/rfc-reader.ts`.
- `D2f16-026`, `D2f16-032`, `D2f16-035`, `D2f16-036`, `D2f16-041` and
  `D2f16-048` were read in `git show 844fc60e:docs/decisions.md`; Pass 0
  confirmed `D2f16-035`, `D40ff-008` and `D65ce-039` there
  (`REQ-GOV-034`).
- The orchestrator ran `npm run --silent governance:sync -- --check`: exit
  1, `docs/engineering/rfc-index.json` drifted. Pass 4 ran the same check
  with `--json` (only `rfc-index.json` drifted; advisory on
  `active-decisions.md` size) and `npm run --silent trace -- --check`
  (exit 0; `REQ-GOV-095` and `096` untested, as expected before tests).
  The orchestrator ran `npm run --silent lint:md` over RFC-0040, its test
  plan and `HELD-TEMPLATE.md`: 0 issues.
- Pass 3 read `package.json`, `lefthook.yml` and the CI workflows
  read-only to test the `audit:reviews` control claim.
- No pass worker wrote a file, ran a git mutation or launched an agent.
- This report was written at its assigned path, and no other repository
  file was changed. It was then checked with `npm run check:review` on
  this path.
