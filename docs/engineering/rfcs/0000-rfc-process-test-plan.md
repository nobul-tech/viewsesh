# RFC-0000 Test plan: RFC-lite process

- Supplement to: [RFC-0000](../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0000)

Verification catalog for `F-GOV-001` (`REQ-GOV-001`–`003`, `005`, `016`–`020`,
`026`–`029`) and `F-GOV-002` (`REQ-GOV-021`–`025`, `030`–`035`); superseded
`REQ-GOV-006`–`015` are replaced by Accepted `RFC-0040` (`REQ-GOV-051`–`070`,
`072`, `074`–`078`, `080`, `085`–`090`, `094`, `F-GOV-003`, `#424`,
`D1062-002`) and Accepted `RFC-0016` `REQ-DLV-065` (`F-DLV-060`,
`#316`/`#424`).

## TC-0000-01

Verification matrix covering active `RFC-0000` requirements (`D8326-010`,
`P8`).

| Cases and expected observations | Proves |
| --- | --- |
| Review merged RFC-0017 and 0023 without an acceptance record. Both stay Proposed. Compare an authorized acceptance, a later restatement and a disputed same-day change. Only the first advances status. Hold the disputed clause for a ruling. | REQ-GOV-001 to 003 |
| Positive: link a superseded decision/requirement in canonical inline sources to all adopted successors, preserving text/provenance and resisting restatement. Negative: omit a split successor or provenance and confirm failure naming the missing link and fix. | REQ-GOV-005 |
| Superseded by `RFC-0040` (`REQ-GOV-051`–`053`, `060`; `TC-0040-02`). | REQ-GOV-006 to 007 |
| Superseded by `RFC-0040` (`REQ-GOV-052`, `055`, `073`, `090`) and `RFC-0016` `REQ-DLV-065` (`TC-0040-01`/`02`, `TC-0016-01`/`02`). | REQ-GOV-008 to 010 |
| Superseded by `RFC-0040` (`REQ-GOV-051`–`053`, `062`, `072`–`075`, `081`, `083`, `086`; `TC-0040-01`/`02`). | REQ-GOV-011 to 015 |
| Verify latest-3 inline `Versions:` with `-history.md` rollover (Proposed `RFC-0036` `REQ-RDR-012`), closed 6-kind supplements with 3-line headers, `## Supplements`, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`) and zero `## Sources` H2; reject excess inline versions, missing archive pointers, unlisted kinds, missing headers, `## Sources` H2 and colliding, misprefixed or dangling H2 IDs. Run `npm run trace -- --check` with a planted `REQ-*` table in a supplement (Proposed `RFC-0036` `REQ-RDR-013`) and verify rejection naming file, line and recovery action. Verify `compliance-verifier` rejects bare failure conditions lacking action, owner or retest (`D40ff-008`). | REQ-GOV-016 to 020 |
| Exercise `rfc-reviewer` subagent fan-out (Pass 0 pre-gate + Passes 1–4 parallel specialist subagents, SHA pinning, 1-retry cap, fail-closed `completed < dispatched`) and consolidation on a synthetic flawed RFC, verifying 4-code taxonomy (`OBJ`/`COR`/`RISK`/`REC` with `01`-based `<NN>`), concrete negative controls (`REQ-GOV-021` Pass 0 pervasive-ambiguity halt with `PASSES: 0`; `REQ-GOV-022` style-nit/preference demotion out of `OBJ`/`COR`; `REQ-GOV-024` incomplete/contradicted Disposition Ledger emitting `DISPOSITION-LEDGER: incomplete` and `VERDICT: fail`), and deadlock circuit-breaker (`origin + 2`, two non-decreasing transitions, `Round 5` ceiling, post-ruling retest). Run `tools/ci/src/pr-body.ts` and `tools/md-lint/src/pr-review-check.ts` (unit + CLI `--range` in isolated temp repos with temp `HOME` and stripped `GIT_*` across Apple-silicon macOS, Windows 11 CRLF/paths and Ubuntu LTS) on passing blocks, non-passing/cross-field-contradictory blocks, malformed blocks, near-match headings, valid mechanical exemptions and invalid/missing-`--range` exemptions on `A`/`D`/`M`/`T` RFC diffs. | REQ-GOV-021 to 025 |
| Exercise frozen-ID keep-ID exceptions (`REQ-GOV-026` superseding `REQ-GOV-004`: `[environment]` retag and non-behavioral legacy `RFI`/superseded-citation refresh logged in `Versions:` vs. rejected silent behavioral edit), post-acceptance PR squash-merge UTC adoption timestamps (`REQ-GOV-027`: `#23`, `#34`, `#44`, `#77` resolution and `REQ-GOV-003` escalation on disputed order), `docs/features.json` four-status lifecycle (`REQ-GOV-028`: `passing`, `failing`, `superseded`, `retired` rejecting silent deletion, unproved additions to passing groups and missing `supersededBy`/`retiredReason` fields; `D2ffd-001`, `D1062-001`), and paired negative controls (`REQ-GOV-029`, `D1062-006`: on new RFCs, `- Status:` promotions and new or amended rows, each distinct failure clause paired with concrete invalid input and expected diagnostic/exit/recovery outcome passes Pass 0/4 before acceptance or merge while untouched legacy Accepted rows route to `REC` per `REQ-GOV-022`; negative controls: a reviewed failure clause omitting a negative control, or a half-complete control stating input without expected outcome or expected outcome without concrete input, triggers blocking `COR` naming the requirement ID and missing element). Residual risk (`D1062-006`, `REF-0038-04`): forward completeness of every active parent `REQ-*` in `-test-plan.md` stays manual (`rfc-reviewer` Pass 4) until a post-`#424` `tools/governance/` follow-up adds automated coverage checking (owner: `#424` governance tooling; revisit trigger: post-`#424` cutover or any merged RFC omitting a `-test-plan.md` row). | REQ-GOV-026 to 029 |
| Cases and negative controls for durable review records live in [TC-0000-02](#tc-0000-02). | REQ-GOV-030 to 034 |
| Cases and negative controls for held files live in [TC-0000-03](#tc-0000-03). | REQ-GOV-035 |

## TC-0000-02

Cases and paired negative controls for durable review records
(`REQ-GOV-029`, `D8efc-002`, `D1062-001`, `D1062-006`). Their tests live in
the files `F-GOV-002` lists: `tools/governance/test/review-schema.test.ts`,
`tools/repo-check/test/review-reports.test.ts`,
`tools/repo-check/test/review-reports-bounds.test.ts`,
`tools/md-lint/test/pr-review-check.test.ts`,
`tools/md-lint/test/pr-review-gate.test.ts`,
`tools/md-lint/test/pr-review-report.test.ts`,
`tools/repo-check/test/decision-commitment.test.ts` and
`tools/ci/test/pr-body.test.ts`. Git cases run in isolated temporary
repositories with a temporary `HOME` and stripped `GIT_*`. `P` rows are
positive cases and `N` rows are negative controls. Unless a row says
otherwise, an exit `1` or `2` prints `P11`-sanitized `Found:`, `Fix:` and
`Retest:` lines naming the file and `npm run check:review -- <file>`.

### Storage, layout and immutability

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| P1 | A valid report at `docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md` beside `.gitkeep`, with `.gitkeep` alone in `compliance/`, `code/` and `docs/` | `check:review` and `audit:reviews` exit `0` | REQ-GOV-030, 032 |
| N1 | Filenames lacking `HH-MM`, ending in `-1`, or dated `2026-13-40-25-99` | Exit `1` naming the filename defect | REQ-GOV-030 |
| N2 | A report whose three-line header is missing or malformed | Exit `1` naming the header line | REQ-GOV-030 |
| N3 | A missing, duplicate, non-sequential or RFC-mismatched `REV-<NNNN>-<NN>` H2 | Exit `1` naming the heading | REQ-GOV-030 |
| N4 | A `REQ-*` table or first-column `REQ-*` row outside a code fence (the same row inside a fence passes) | Exit `1` naming the line | REQ-GOV-030 |
| N5 | An unlisted top-level directory `docs/engineering/reviews/misc/` or file `docs/engineering/reviews/notes.txt` | `audit:reviews` exits `1` naming the entry and directing its removal | REQ-GOV-030 |
| N6 | `docs/engineering/reviews/rfcs/notes.md`, which matches no report filename | `audit:reviews` exits `1` naming the file | REQ-GOV-030 |
| N7 | `docs/engineering/reviews/code/review.md` before the `#476` templates land | `audit:reviews` exits `1` naming the file and directing the verdict to the hand-back and pull request body | REQ-GOV-030 |
| N8 | After a reviewer run, `git status --porcelain` shows status `M` or `D` on a committed report | The calling session runs `git restore` on it and removes that run's uncommitted report, the reviewer writes a later-minute path, and `check:review` on the new file exits `0` before commit | REQ-GOV-030 |
| N9 | The assigned report path already holds a file from an earlier run | The reviewer returns without writing, the caller assigns a later minute, and the earlier file is byte-identical afterwards | REQ-GOV-030 |
| N41 | After a round, `git status --porcelain` shows an untracked report file left by an abandoned run, or a change (a difference from the dispatch record, which holds the object hash of each file dirty at dispatch) outside the assigned report paths; or `check:review` names a defect outside the two allowed edits, such as truncated content, in an uncommitted report of the round | The calling session removes the file or reverts the change before staging, counts the run that made the change as failed, lists the reverted paths in its hand-back, removes that run's report and reruns it once at a later-minute path; the staged set equals the assigned report paths. For the defective report, it removes the file and the reviewer reruns once at a later-minute path under the same cap. A second failure of either kind for one RFC in the round holds the round for a ruling under `REQ-GOV-003` | REQ-GOV-030 |
| N53 | A change that tightens a report validation rule so that a committed report fails it | `npm run audit:reviews` exits `1` naming the committed report; the author narrows the rule until the run exits `0`, and the report stays as committed | REQ-GOV-030, 032 |

### Single source

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| N42 | A temporary template gains `## REV-<NNNN>-06: Extra` in its skeleton, which a linter holding its own section list would ignore | A five-section report fails with exit `1` with no code change; the test reads its section titles from the template and holds no list of its own | REQ-GOV-031, 032 |
| N10 | A prompt under `agents/prompts/` that copies the 14-row verdict-field grammar table from `RRR-TEMPLATE.md` | `rfc-reviewer` emits a blocking `COR`, or `compliance-verifier` emits `VERDICT: fail`, naming the prompt and the table and directing a link to `RRR-TEMPLATE.md` | REQ-GOV-031 |
| P3 | A prompt that names `REPORT:` and links `RRR-TEMPLATE.md`, and a pull request template holding a blank block | No finding | REQ-GOV-031 |

### Linter rules, exit codes and bounds

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| N11 | A report that omits a required template section | Exit `1` naming the missing section | REQ-GOV-032 |
| N12 | H1 `(v1.9)` in a file named `...-v1.10-...`, or a `Review of:` link to `rfcs/0000-other.md` | Exit `1` naming the header line | REQ-GOV-032 |
| N13 | `## REV-0000-02: Wrong title`, or an extra `## Notes` H2 | Exit `1` naming the heading | REQ-GOV-032 |
| N14 | A report whose last code fence stays open | Exit `1` naming the opening line | REQ-GOV-032 |
| N43 | A report that holds, outside a code fence, an HTML comment, a line starting `<div>`, or a text line underlined with `---` (also indented, or with trailing spaces) as a setext heading (the same lines inside a code fence pass) | Exit `1` naming the line | REQ-GOV-032 |
| N51 | A report that holds, outside a code fence, a paragraph line ending in the comment opener `<!--`, or a list item whose text starts with it, each followed by fourteen passing field lines and a closing marker (the same opener on a line inside a code fence passes) | Exit `1` naming the line that holds the opener | REQ-GOV-032 |
| N15 | `npm run check:review -- docs/engineering/reviews/rfcs/absent.md`, or the grammar-valid absent report `docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-01-01-00-00.md` | Exit `1` naming the absent target; the grammar-valid name prints `review report file does not exist` | REQ-GOV-032 |
| N16 | `RRR-TEMPLATE.md` missing or unreadable | Exit `2` naming the template path and its restoration | REQ-GOV-032 |
| N17 | A template with no skeleton fence, two skeleton fences, an unclosed skeleton fence, a duplicate `REV-<NNNN>-02` or a gap from `02` to `04` | Exit `2` naming the template defect | REQ-GOV-032 |
| N18 | `npm run check:review` with no file, or with an unknown flag | Exit `2` with usage text that passes `P11` redaction, in place of `Found:`, `Fix:` and `Retest:` lines | REQ-GOV-032 |
| N19 | A report that is a symbolic link to a file outside the repository, or `rfcs/` replaced by a symbolic link | Exit `1` naming the path, with the link target unread | REQ-GOV-032 |
| N20 | `RRR-TEMPLATE.md` replaced by a symbolic link | Exit `2` | REQ-GOV-032 |
| N21 | A report of 1,048,577 bytes (1,048,576 passes) | Exit `1` naming the size bound; the same size on the template exits `2` | REQ-GOV-032 |
| P4 | Reports named with mixed-case sort keys on macOS, Windows 11 and Ubuntu LTS; a report with CRLF line endings; a Windows backslash path passed as a `check:review` argument | Identical diagnostics in code-unit order with forward-slash paths on all three; the CRLF report validates as its LF twin does. On Windows without the symbolic-link privilege, N19 and N20 record a skip naming the platform (`RFC-0008` `REQ-BLD-080`) and stay unverified there | REQ-GOV-032 |

### Pull request gate

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| P5 | A passing 14-field block whose `REPORT:` names one committed passing report for the one triggered RFC | `pr-review-check.ts --range` exits `0` | REQ-GOV-033 |
| P6 | Two triggered RFCs, two same-round passing reports that each name both paths, and one combined block whose counts are the sums | Exit `0` | REQ-GOV-033 |
| N22 | `REPORT:` missing, a placeholder, or a malformed filename | Non-zero exit citing the entry index, with no pull request text echoed | REQ-GOV-033 |
| N23 | Two triggered RFCs and a block citing a report for only one | Non-zero exit naming the uncovered RFC number | REQ-GOV-033 |
| N24 | Two reports cited for one RFC number, or one path cited twice | Non-zero exit naming the RFC number or entry index | REQ-GOV-033 |
| N25 | 65 distinct paths (64 pass the count check) | Non-zero exit naming the bound before any Git read | REQ-GOV-033 |
| N26 | A path written with a backslash | Non-zero exit citing the entry index | REQ-GOV-033 |
| N27 | A well-formed path absent from `<head>`, whose slug is the sentinel `zz-sentinel-slug` | Non-zero exit citing entry index and RFC number; the sentinel is absent from stdout and stderr | REQ-GOV-033 |
| N28 | A cited report that omits a required section | Non-zero exit naming the schema defect | REQ-GOV-033 |
| N29 | A cited report whose `REV-<NNNN>-01` block holds `VERDICT: fail` | Non-zero exit naming the non-passing report | REQ-GOV-033 |
| N30 | A cited report with `ROUND: 1` under a block with `ROUND: 2`, or whose `REPORT:` set differs from the block's | Non-zero exit naming the mismatch | REQ-GOV-033 |
| N31 | A cited `v1.10` report while the RFC frontmatter at `<head>` reads `1.11`, or a report slug that differs from the RFC file's | Non-zero exit naming the version or slug mismatch | REQ-GOV-033 |
| N32 | A block whose `RISKS:` total differs from the sum over its cited reports | Non-zero exit naming the field | REQ-GOV-033 |
| N33 | `<head>` strips `## REV-<NNNN>-05` from the template skeleton and cites a four-section report; `<mergeBase>` holds the five-section template | Non-zero exit: the report fails against the `<mergeBase>` template | REQ-GOV-033 |
| P7 | `<mergeBase>` holds no template and `<head>` adds it with a valid report | Exit `0` using the `<head>` template | REQ-GOV-033 |
| N34 | The template is absent at `<mergeBase>` and `<head>` while the working tree holds one | Non-zero exit naming the absent template; the working-tree copy is unread | REQ-GOV-033 |
| N35 | A cited report whose tree entry at `<head>` has mode `120000`, or a blob of 1,048,577 bytes | Non-zero exit naming the bound, with the content unread | REQ-GOV-033 |
| N36 | `GIT_DIR` set to another repository in the caller's environment | The check reads the intended repository | REQ-GOV-033 |
| N37 | A non-bot pull request that changes `RRR-TEMPLATE.md` without a passing `## Compliance review` | Non-zero exit naming the template path and directing a `compliance-verifier` run | REQ-GOV-033 |
| N38 | An open pull request with a passing 13-field block after cutover | Non-zero exit naming `REPORT:`; adding a committed passing report and `REPORT:` turns the check green | REQ-GOV-033 |
| N44 | A pull request moves `rfcs/0001-a.md` to `rfcs/0001-b.md` with a version change and cites a passing report on the slug `a` and the old version; or adds `rfcs/0001-c.md` beside a reviewed `rfcs/0001-a.md` | Non-zero exit citing the entry index and RFC number: the file at `<head>` is bound to no matching report | REQ-GOV-033 |
| P11 | A pull request deletes `rfcs/0001-a.md`, leaving no file numbered `0001` at `<head>`, and cites a passing report whose slug and version equal those at `<mergeBase>` | Exit `0`; the same report with another version exits non-zero | REQ-GOV-033 |
| N45 | Under `--range`, or under `--files` with the file present in `root`, a triggered RFC file that opens without YAML frontmatter or whose frontmatter holds no valid `version` | Non-zero exit citing the entry index and RFC number | REQ-GOV-033 |
| P12 | Under `--files`, a triggered RFC path absent from `root` and a passing report with its slug | Exit `0`, bound by slug alone | REQ-GOV-033 |
| N46 | Under `--files`, a cited report in `root` that is a symbolic link, or one of 1,048,577 bytes | Non-zero exit naming the bound, with the content unread | REQ-GOV-033 |
| N47 | A `## RFC review` section holding two identical passing blocks, or a passing block followed by a second complete block, with a blank line between the blocks | Non-zero exit naming the repeated block, before any report is read | REQ-GOV-033 |
| P13 | A `## RFC review` section holding one passing block, a blank line, then a `VERDICT: fail` line and three more field lines | Exit `0`; the output names the short run of lines as an ignored block | REQ-GOV-033 |
| N52 | A pull request amends a reviewed `rfcs/0001-a.md` and adds a second file numbered `0001` whose name holds a double quote, or a valid UTF-8 non-ASCII letter, and cites the passing report on `a` | Non-zero exit citing the entry index and RFC number: the second file is bound to no matching report | REQ-GOV-033 |
| N48 | A cited report whose `REV-<NNNN>-01` holds a passing block inside an HTML comment ahead of a visible `VERDICT: fail` block; or two fourteen-field blocks, the second inside an example fence | Non-zero exit: the first fails report validation on the comment line, the second on the two `VERDICT:` lines | REQ-GOV-033 |
| N49 | A two-RFC round in which one report path was reassigned to a later minute and the sibling report still names the old path in `REPORT:` | Non-zero exit naming the `REPORT:` set mismatch by entry index; after the calling session corrects the sibling's `REPORT:` line and commits, exit `0` | REQ-GOV-033 |
| N50 | A passing block whose `EVIDENCE:` value is the bare token `N/A` (likewise `TBD`, `TODO`, `---`) | Non-zero exit naming the field | REQ-GOV-033 |
| P8 | `REQ-GOV-033 environment:` `npm run ci:doc-review` in the `pr.yml` run of a real pull request that changes an RFC and cites committed reports | The job passes; removing `REPORT:` from the body turns the same job red | REQ-GOV-033 |
| P9 | The `--range` unit cases above on macOS, Windows 11 (CRLF checkout and backslash working-tree paths) and Ubuntu LTS | Identical verdicts and forward-slash paths in diagnostics. On Windows without the symbolic-link privilege, the working-tree link case of N46 records a skip naming the platform and stays unverified there | REQ-GOV-033 |

### Recorded inputs owned by issue 510

`G` rows record inputs that a check handles against its intent. G1 to G3
pass a check, and issue `#510` owns the code change that turns each into a
failing control with a requirement-named test. G4 fails closed today and
becomes a passing case with an ignored block after `#510`. Each is a
residual risk under "Thresholds and residual risks" of `RFC-0000`, owned by
the session commander, whose pre-merge checks there (fence openers of cited
reports, names under `rfcs/`, one `VERDICT:` line in `## RFC review`) hold
the merge on G1 to G3 until `#510` lands. G1, G2 (backslash and
line-feed names), G3 and G4 were run as probes in the review round recorded
in
`docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-06-35.md`;
the name with invalid UTF-8 bytes is reasoned from a decode probe.

| Case | Input | Observed outcome | After `#510` |
| --- | --- | --- | --- |
| G1 | A report whose first section holds a list item, a `text` fence indented two spaces under it, a comment opener at column 0, fourteen passing field lines, a closing fence, a comment closer and a visible line that does not start with `VERDICT:` (a bold `**VERDICT: fail**` line) | `check:review` exits `0` and the parsed verdict is `pass`, while a renderer shows the failing line alone | Exit `1` naming the opener line |
| G2 | A pull request amends a reviewed `rfcs/0001-a.md` and adds a second file numbered `0001` whose name holds a backslash or bytes that are not valid UTF-8 | The gate exits `0` with the added file bound to no report; `npm run governance:sync -- --check` exits `1` with `duplicate-rfc-number` for the backslash name. A name that holds a line feed is no triggered path: the gate and `governance:sync` both exit `0`, it lies outside `#510`, and the pre-merge name check of the merging session commander holds the merge until the file is renamed | Non-zero gate exit citing the entry index and RFC number, with no name echoed |
| G3 | A `## RFC review` section holding two complete passing blocks on consecutive lines | The parser counts one block that carries the second block's values and prints no ignored block; the gate judges that block | Non-zero exit naming the repeated block |
| G4 | A `## RFC review` section holding one passing block followed on the next line by a `VERDICT: fail` line and three more field lines | The parser counts one block whose verdict is `fail` and prints no ignored block; the gate exits non-zero naming the non-passing verdict | Exit `0` with the short run printed as an ignored block |

### Decision commitment

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| P10 | New `D*` rows committed in `docs/decisions.md` before review, with `docs/design-principles.md` unchanged | `check:refs` exits `0` and Pass 0 raises no citation finding | REQ-GOV-034 |
| N39 | An RFC cites a new `D*` ID that exists in the working-tree `docs/decisions.md` and is absent from `git show <pinned-sha>:docs/decisions.md` | Pass 0 emits a blocking `COR` naming the ID and directing the commit; `check:refs` exits `0` | REQ-GOV-034 |
| N40 | An RFC cites a `D*` ID absent from `docs/decisions.md` on disk | `npm run check:refs` exits `1` naming the ID | REQ-GOV-034 |

### Proof tags

`REQ-GOV-032` stays `[example]`: its subject is a command-line tool that the
tests start as a child process in a temporary repository they control, and
the row claims no CI wiring; `npm run check` is its only caller until the
`check` job of `#244` runs it in Linux pull request CI. `REQ-GOV-033` is
`[example] [environment]`: case P8 exercises `npm run ci:doc-review` in the
`pr.yml` run of a real pull request, whose run is its evidence.

`tools/repo-check/test/decision-commitment.test.ts` runs cases P10, N39 and
N40 of `REQ-GOV-034` in temporary repositories: `check:refs` exits `1`
naming a cited decision ID that `docs/decisions.md` lacks and exits `0` once
the row is there, and for N39 `git show <pinned-sha>:docs/decisions.md`
lacks an ID that the working tree holds, the comparison the `rfc-reviewer`
Pass 0 instructions name. The test reads those instructions and runs no
reviewer, so the Pass 0 observations of P10 and N39 (no citation finding,
and the blocking `COR`) stay under the residual risk below.

Residual risk: cases N8, N9, N10, N41 and N53, and the Pass 0 observations
of P10 and N39, describe reviewer, author and calling-session actions. Their
evidence today is the persisted report of the round in which they occur,
and no requirement-named test runs them, so `F-GOV-002` stays `failing`.
The session commander owns the gap. The trigger is any change that would set
`F-GOV-002` to `passing`: that change first adds an `RFC-0014` evaluation
case or a temporary-repository command-line test for each of them.

## TC-0000-03

Cases and paired negative controls for held files (`REQ-GOV-035`,
`REQ-GOV-029`, `D2f16-035`, `D2f16-036`). The pull request that closes
`#525` adds the tests in `tools/repo-check/test/held-files.test.ts`
(`audit:reviews`) and `tools/md-lint/test/pr-review-held.test.ts`
(`ci:doc-review`). They run in isolated
temporary repositories with a temporary `HOME` and stripped `GIT_*`, run on
Apple-silicon macOS, Windows 11 (CRLF checkouts and backslash paths) and
Ubuntu LTS. `HP` rows are positive cases and `HN` rows are negative
controls. Every `HN` exit `1` prints `P11`-sanitized `Found:`, `Fix:` and
`Retest:` lines citing the file and row, or a `Held added:` key, as
`RFC-0000` "Hostile-input bounds" states (naming a key only when it
matches its grammar), and passes once the input is repaired. The fixture
RFC is `rfcs/0099-sample.md`; its held file is
`docs/engineering/rfcs/0099-sample-held.md`.

### Held and applied files (`npm run audit:reviews`)

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| HP1 | A held file with three rows keyed to `R2-REC-01` and `R3-OBS-01` of a report on the fixture RFC and to a decision key with code `REC`, one `Change` holding `;`, each `Location` a path of the fixture RFC's files, one with the anchor `#tc-0099-01` | Exit `0`; `check:review -- <file>` exits `0` | REQ-GOV-035 |
| HP2 | An applied file `docs/engineering/reviews/rfcs/0099-sample-held-applied-2027-01-01.md` with the applied header (RFC named without a link) and two rows, and another ending `-2027-01-01-10-15.md` | Exit `0`; `check:review -- <file>` and `check:refs` exit `0` on both | REQ-GOV-035 |
| HP8 | As HP1 and HP2 after the cited decision and a `REQ-*` ID a `Change` cites are superseded and a cited supplement is deleted on `main`, and HP2 after the fixture RFC is renamed, retitled or deleted on `main` | `audit:reviews` and `audit:refs` exit `0`: committed rows are not re-resolved, and names and `Location` paths match by RFC number | REQ-GOV-035 |
| HN1 | A row with code `COR`, or a key whose finding ID's code differs from `Code` (`R1-RISK-01` with `OBS`), or a decision key with code `RISK` | Exit `1` naming the key and "blocking finding" or "code differs from its key" | REQ-GOV-035 |
| HN2 | 13 rows | Exit `1` naming the 12-row cap; `check:review -- <file>` exits `1` too | REQ-GOV-035 |
| HN3 | A held file, or an applied file, with a header and a table with no rows | Exit `1` naming "empty held file" and directing its deletion | REQ-GOV-035 |
| HN4 | The same key on two rows, or a key matching neither key form | Exit `1` naming the repeated key, or citing the row of the malformed key without echoing it | REQ-GOV-035 |
| HN5 | A `Location` of `tools/repo-check/src/doc-refs.ts`, another RFC's file, the held file itself, a supplement of an unlisted kind, a path with backslashes, or an anchor `#Bad_Anchor` | Exit `1` citing the row, echoing the location only when it matches the `Location` form, and directing an issue or a repair | REQ-GOV-035 |
| HN6 | A held file missing its `- Supplement to:` line, with a wrong H1 or status line, an H2 heading, or a table header other than the template's | Exit `1` naming the line | REQ-GOV-035 |
| HN7 | An applied file named `0099-sample-held-applied-2027-13-01.md` or `-2027-01-01-25-00.md`, carrying the held header, or holding a row with code `COR` | Exit `1` naming the filename, header line or key | REQ-GOV-035 |
| HN8 | A `Change` of 201 characters; a `\|` cell that unescapes past 200 characters; a cell holding U+202E, U+200B, U+2028, U+0007, U+007F, U+0085, U+00AD, U+2061 or U+E0041; a `Change` holding a Markdown link, a Markdown image or an HTML tag; a `Key` holding U+202E and U+001B | Exit `1` citing the row and the rule; the output holds none of the rejected code points and no `Change` text | REQ-GOV-035 |
| HN9 | A held file that is a symbolic link, resolves outside the repository, or holds 1,048,577 bytes | Exit `1` naming the file and the bound | REQ-GOV-035 |
| HN15 | `HELD-TEMPLATE.md` absent from the working tree, a symbolic link, over 1,048,576 bytes, or with the `## Held file` fence missing, repeated or unclosed | `audit:reviews` and `check:review -- <file>` exit `2` naming the template and directing its restoration | REQ-GOV-035 |

### Pull request gate (`npm run ci:doc-review -- --range`)

| Case | Input | Expected observation | Proves |
| --- | --- | --- | --- |
| HP3 | The pull request adds two rows, changes no RFC file and names both keys on `Held added:` after a blank line under `## RFC review`, whose `N/A` stays | Exit `0`; no ignored-block output | REQ-GOV-035 |
| HP4 | `<mergeBase>` holds a held file with two rows; the pull request amends `rfcs/0099-sample.md` with a passing verdict block, deletes the held file and adds an applied file holding exactly those two rows | Exit `0` | REQ-GOV-035 |
| HP5 | As HP4, and the pull request also adds one row it names on `Held added:`, which stays in the held file | Exit `0` | REQ-GOV-035 |
| HP6 | `<mergeBase>` holds a held file with two rows whose changes edit only `## Motivation`; the pull request makes a mechanical edit of `rfcs/0099-sample.md` under `EXEMPT: mechanical`, applies both rows, deletes the held file and adds an applied file holding exactly those two rows; and another pull request only edits a supplement and leaves the held file unchanged | Exit `0` for both | REQ-GOV-035 |
| HP7 | As HP3, opened by a bot author; and a bot pull request exempt from `REQ-GOV-025` that changes the fixture RFC while rows are pending and applies and moves them as HP4 does | The held check runs; both exit `0` | REQ-GOV-035 |
| HP9 | As HP3 where `HELD-TEMPLATE.md` exists at `<head>` and not at `<mergeBase>` | Exit `0`, the template read from `<head>` | REQ-GOV-035 |
| HP10 | No held file at `<mergeBase>`; the pull request amends the fixture RFC with a verdict block and adds no applied file | Exit `0` | REQ-GOV-035 |
| HP11 | `<mergeBase>` holds two rows; the pull request renames the RFC to `rfcs/0099-renamed.md` with a verdict block and adds `0099-renamed-held-applied-2027-01-01.md` holding both rows, whose `Location` paths keep the `0099-sample` slug | `ci:doc-review`, `audit:reviews` and `check:refs` exit `0` | REQ-GOV-035 |
| HP12 | `<mergeBase>` holds two rows; the pull request deletes `rfcs/0099-sample.md` with a verdict block, deletes the held file and adds `0099-sample-held-applied-2027-01-01.md` holding both rows | `ci:doc-review`, `audit:reviews` and `check:refs` exit `0` | REQ-GOV-035 |
| HP13 | The pull request adds a row keyed to a finding of a report it adds itself, and a row with a decision key whose row exists only at `<head>`, naming both on `Held added:` | Exit `0` | REQ-GOV-035 |
| HP14 | One `Held added:` line naming 12 keys whose report stems are 55 characters long | Exit `0` | REQ-GOV-035 |
| HN10 | The pull request adds a row that no `Held added:` line names, as a person's or a bot's pull request | Exit `1` naming the key and directing a `Held added:` line | REQ-GOV-035 |
| HN11 | The pull request amends `rfcs/0099-sample.md`, with a verdict block, under `EXEMPT: mechanical` or as a bot, and leaves a `<mergeBase>` row in the held file | Exit `1` naming the key and directing that every pending row be applied and moved | REQ-GOV-035 |
| HN12 | As HP4, but the applied file omits one row, changes a row's text, or is absent | Exit `1` naming the missing or changed key | REQ-GOV-035 |
| HN13 | With no change to `rfcs/0099-sample.md`: one `<mergeBase>` row deleted while a supplement changes, one `Change` cell edited, or the held file deleted; or, in an `EXEMPT: mechanical` pull request that edits the fixture RFC, a `<mergeBase>` row edited in place instead of moved | Exit `1` naming the key or file and directing its restoration | REQ-GOV-035 |
| HN14 | 65 `Held added:` keys, a key of 201 characters holding a home path and an email address, a line outside the `Held added:` grammar, or a well-formed key the pull request does not add, such as a `<mergeBase>` key of an amendment that moves the queue | Exit `1` citing the key or line by index and RFC number; the output holds neither the path nor the address | REQ-GOV-035 |
| HN16 | A new row whose report key names a report on another RFC, a finding ID the report lacks, a finding ID that appears in the report only in its `REV-<NNNN>-04` ledger, or a `D*` row absent or whose `Decision` cell does not name the fixture RFC | Exit `1` naming the unresolved key | REQ-GOV-035 |
| HN17 | A `Held added:` line inside the verdict block, with no blank line before it | Exit `1` naming the block | REQ-GOV-035 |
| HN18 | `HELD-TEMPLATE.md` absent from both `<mergeBase>` and `<head>`, or at `<mergeBase>` a blob of mode `120000`, over 1,048,576 bytes, or with the `## Applied file` fence missing, repeated or unclosed | Exit `2` naming the template | REQ-GOV-035 |
| HN19 | After a pull request renames the fixture RFC to `rfcs/0099-renamed.md`, a held file left at `0099-sample-held.md`; or a held file kept by a pull request that deletes the fixture RFC | `npm run governance:sync -- --check` exits `1` naming the file (`RFC-0040` `REQ-GOV-096`) | REQ-GOV-035 |

`REQ-GOV-035` is `[example] [environment]`: HP3 runs
`npm run ci:doc-review` in the `pr.yml` run of the first pull request that
adds held rows after the pull request that closes `#525` merges; that run
is the `environment:` evidence.

An applied file stays as committed under
[Report immutability](../../../rfcs/0000-rfc-process.md#report-immutability),
which the calling session applies; the held-queue integrity residual risk
of `RFC-0000` covers an edit that no check detects.
