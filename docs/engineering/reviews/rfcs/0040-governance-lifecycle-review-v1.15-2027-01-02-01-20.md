# RFC-0040 Review: Unified governance lifecycle (v1.15)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.15, #525) at commit f3511837, delta 33244ebc..f3511837
ROUND: 4
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 2
RISKS: 8 (8 resolved, 0 unresolved)
RECOMMENDATIONS: 10 (10 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R4-COR-01 REQ-GOV-096 environment row in TC-0040-01 proves governance:sync only, not the doc-refs.ts held-file exemption the [environment] tag also covers; R4-COR-02 REQ-GOV-095 names held listing and exit 3 for the --json listings of --toc, --section and --req only, leaving the supplements the reader emits under --json for the default view, --header, --full, --reqs and --range undefined
EVIDENCE: pinned commit f351183734fa873a7d9056eb93011ee40a6d9ccad799b4e927f11d6f136149a1, delta 33244ebc..f3511837 (history rewrite under D2f16-040: branch replayed onto origin/main 47112b73, Round 3 pin 844fc60e now a2c858c6, RFC-0040 files byte-identical between them, full diff origin/main..f3511837 inspected); rfcs/0040-governance-lifecycle.md (Versions, REQ-GOV-095, REQ-GOV-096, Design RFC reader YAML and query contract, Security and privacy, Supplements); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md TC-0040-01, TC-0040-02; docs/engineering/rfcs/0040-governance-lifecycle-held.md; docs/engineering/reviews/HELD-TEMPLATE.md; docs/engineering/reviews/RRR-TEMPLATE.md; rfcs/0000-rfc-process.md Proof tags, Hostile-input bounds, REQ-GOV-035; tools/governance/src/rfc-reader.ts; rfcs/AGENTS.md; agents/prompts/rfc-writer.md; docs/features.json F-GOV-006; Round 3 report and Disposition Ledger; D2f16-023, D2f16-026, D2f16-035, D2f16-036, D2f16-040, D2f16-041, D2f16-048, D40ff-008, D65ce-039, D8326-016 present in git show f3511837:docs/decisions.md; governance:sync --check exit 0, audit:reviews exit 0, check:refs exit 0, trace --check exit 0, markdownlint exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-01-20.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-01-20.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Scope.** Round 4 of the synchronized two-RFC round over the pull
  request for `#525`. This report covers RFC-0040 only: the author's
  Disposition Ledger after Round 3, the delta `33244ebc..f3511837` and its
  ripple effects, and the new held file. Out of scope: `#531`, `#558`,
  `#526`, and test code and implementation (the second pull request).
- **Pinned commit:**
  `f351183734fa873a7d9056eb93011ee40a6d9ccad799b4e927f11d6f136149a1`. The
  worktree was clean before dispatch and after every worker returned.
- **History rewrite flagged.** The branch was replayed onto `origin/main`
  `47112b73` under `D2f16-040` before the delta. The Round 3 pin
  `844fc60e` still resolves; `git diff 844fc60e a2c858c6` over the RFC-0040
  files, supplements, templates, guides and principles shows changes only in
  the RFC-0000 history and reference supplements (the `#517` replay). The
  full diff `origin/main..f3511837` was inspected on disk.
- **Base rules (`REQ-HRN-181`).** The branch edits the `rfc-reviewer`
  prompt and skill, so this run followed their `origin/main` copies (prompt
  v2.8, skill and profile as committed there).
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  returned a localized finding, so Passes 1 to 4 ran concurrently. Each
  pass ran as a general-purpose worker on Opus under read-only instructions
  with its assigned ledger IDs, rubric and the delta.
- **Raw totals:** Pass 0 two met, one `COR`; Pass 1 one met, held file
  conforming, no finding; Pass 2 one met, one met as worded, one `COR`;
  Pass 3 four checks met, no finding; Pass 4 one partly met, one `COR`.
- **Merged duplicates:** the `COR` of Pass 0 and the `COR` of Pass 4 name
  the same gap, the `REQ-GOV-096` environment row, and form `R4-COR-01`.
  Pass 2's `COR` is `R4-COR-02`.
- **Classification.** `R3-COR-04` and `R3-COR-03` close: each resolution
  condition of Round 3 is met as worded. The gaps raised now were outside
  those conditions, so they take new IDs rather than keeping the Round 3
  IDs open. `R4-COR-02` arises in text the delta added, and the Round 3
  condition for `R3-COR-03` under-scoped it by naming the same three modes.
- **Round limits (`D2f16-036`).** Round 4 raises only `OBJ` and `COR`. The
  earlier `RISK` and `REC` items are held and count as resolved; the
  non-blocking points the workers noted are listed below and count in no
  field.
- **Deadlock check (`REQ-GOV-023`).** `openTotal` runs 12 (Round 2), 9
  (Round 3), 2 (Round 4): strictly decreasing, so the no-decrease halt does
  not apply. No ID is open at origin plus two; the Round 3 IDs would reach
  it at Round 5. No halt fires.
- **Not raised (Round 4), for the author and `doc-reviewer`:**
  - The held `R1-RISK-02` `Change` drops the proposed trigger "first
    oversized output"; `HELD-TEMPLATE.md` supplies the default trigger
    (the next amendment that needs a verdict block).
  - `## Supplements` (`:1010-1024`) does not list the held file; the
    template neither bars nor requires it.
  - Design `:445-447` still omits `--held` from the modes `--list` and
    `--query` exclude, and `:455` shows `<N> --held [--json]` without
    `--root`; `REQ-GOV-095` settles both.
  - The `REQ-GOV-095` environment row (`:26`) omits `--req --json` and a
    Windows 11 symbolic-link provision (junction or `REQ-BLD-080` skip) that
    the `REQ-GOV-080` row names.
  - `REQ-GOV-096` (`:170`) and the Security bullet credit the
    1,048,576-byte bound to `REQ-GOV-064`, which sets only the 4 MiB index
    bound (text before the delta).
  - The test plan has no `Zl` or `Zp` control for the held cells.
  - The implementation pull request keeps `held` out of the eager text
    `--section` supplement discovery (`rfc-reader.ts:1277`), as "no other
    view reads it" and test plan `:53` require.
- **For the calling session and the RFC-0000 report of this round:** at the
  pin, `npm run --silent rfc -- 40 --held` exits 2 with an unknown-option
  message, so the command in `rfcs/AGENTS.md:20` and
  `agents/prompts/rfc-writer.md:192` fails until the second pull request
  lands; only RFC-0000 `:367-368` adds "or open it directly". The RFC-0000
  cutover bullet is the place to confirm this interim. This counts in no
  field here.

## REV-0040-03: Consolidated findings

### New in Round 4

```text
[R4-COR-01] Pass 0, 4 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:27 (REQ-GOV-096 environment row) vs rfcs/0040-governance-lifecycle.md:170 (REQ-GOV-096 doc-refs.ts exemption clause); test plan :29 (REQ-GOV-080 environment row), :61 | Authority: RFC-0000 Proof tags (rfcs/0000-rfc-process.md:173-189); D65ce-039; P8; REQ-GOV-029
Finding: The R3-COR-04 fix tagged the whole REQ-GOV-096 row [example]
[environment]. The row has two subjects: governance:sync indexing held
files, and the doc-refs.ts exemption of files matching
^docs/engineering/rfcs/\d{4}-[a-z0-9-]+-held\.md$ from the superseded,
retired and Rejected checks of check:refs and audit:refs. The new
environment row at :27 runs only governance:sync and --check. The
REQ-GOV-080 environment row (:29) runs check:refs and audit:refs with no
held case, and the unit row at :61 does not run check:refs as a child
process. A test named for the :27 row satisfies the tag, so F-GOV-006 can
pass features:check while the exemption has only in-process evidence,
although doc-refs.ts runs as its own CLI (the RFC tags REQ-GOV-080
[environment] for that reason) and its file selection (audit:refs
candidates, --staged and --diff targets, POSIX path normalization) is where
the pattern can miss.
Evidence: test plan :27 "run `npm run governance:sync` and `--check` as
real subprocesses ... verifying the indexed `rows` count and exit `1`
without writing on the orphan"; RFC-0040:170 "and `doc-refs.ts` shall
exempt every file matching ..."; RFC-0000:183 "Exercise the actual subject
in its operating environment".
Resolution condition: The REQ-GOV-096 environment row of TC-0040-01 (or a
second REQ-GOV-096 environment row there) also runs npm run check:refs --
<held file>, check:refs --staged and npm run audit:refs as real
subprocesses in the same disposable repositories on macOS, Windows 11 and
Ubuntu LTS, verifying exit 0 for a held row citing a superseded REQ-* ID
and exit 1 for the same text in rfcs/0099-sample.md or a non-held
supplement.
```

```text
[R4-COR-02] Pass 2 | rfcs/0040-governance-lifecycle.md:155 (REQ-GOV-095 listing and exit-3 clauses); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:53 | Authority: REQ-GOV-064; RFC-0000 REQ-GOV-020, REQ-GOV-029; P5
Finding: [ambiguity] The R3-COR-03 fix names the held listing entry, and
exit 3 on a held path failing the REQ-GOV-064 containment or regular-file
checks, for the --json supplement listings of --toc, --section and --req
alone. The reader's --json carries a supplements array in every mode's
output: toJsonTarget (rfc-reader.ts:920-928) maps target.supplements, and
eagerSupplements (:1277) loads them whenever --json is set outside --req,
so the default view, --header, --full, --reqs and --range under --json list
supplements too. REQ-GOV-095 states no outcome for the held entry there.
For a symbolic-link held file, two outcomes are plausible: list it and exit
3 "as for any supplement", or leave it out and exit 0 because "no other
view reads it". Under `0099 --json` the text conflicts directly: the
default header view "shall end with Held: unreadable and exit 0" while its
JSON carries a supplement listing. Test plan :53 says "the --json
supplement listings hold { file, kind: "held", permanentIds: [] }" without
naming modes, so two test authors write different oracles for
`0099 --json`, `0099 --full --json` or `0099 --reqs --json`.
Evidence: RFC-0040:155 "in the `--json` supplement listings of `--toc`,
`--section` and `--req`" and "the listing modes above shall exit `3`";
:155 "the default header view shall end with `Held: unreadable` and exit
`0`"; rfc-reader.ts:920-928, :1198, :1277; test plan :53.
Resolution condition: REQ-GOV-095 states, for every --json output that
carries supplement listings (default, --header, --full, --toc, --section,
--req, --reqs, --range), whether the held entry appears and whether a held
path failing the REQ-GOV-064 checks exits 3, or states that only the named
modes list it and the others omit it and exit 0; either way it states the
outcome of the default view under --json. Test plan :53 scopes "the --json
supplement listings" to the same modes and adds symbolic-link held-file
controls for `0099 --json` and one further unnamed mode such as
`0099 --reqs --json`.
```

## REV-0040-04: Disposition Ledger

`DISPOSITION-LEDGER: complete`: every RFC-0040 entry of the Round 3 ledger
uses an allowed disposition with `P11`-clean evidence, each `Fixed` entry
holds on disk at the pin, and each `Held` key is a row of
`docs/engineering/rfcs/0040-governance-lifecycle-held.md` at the pin.
Round 1 to Round 3 entries closed earlier stay closed and are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R3-COR-01` | `COR` | `Fixed` (met; closed) | RFC-0040:170 failure clause "holds no parseable row table or no data row" with exit 1 without writing; test plan :61 header-only control; REQ-GOV-095 (:155) and REQ-GOV-096 now agree; TC-0000-03 HN3 matches the `audit:reviews` repair |
| `R3-COR-02` | `COR` | `Fixed` (met; closed) | One form `<N> --held` in REQ-GOV-095 (:155, "combinable with `--json` and `--root` alone"), Design :455, test plan :26 and :53 (`0099 --held --json --root <dir>`), `rfcs/AGENTS.md:20`, `agents/prompts/rfc-writer.md:192` and its generated copies, RFC-0000 :367; no `--held <NNNN>` form remains |
| `R3-COR-03` | `COR` | `Fixed` (met as worded; closed) | RFC-0040:155 names `--toc`, and `--section` and `--req` under `--json`, with `--list` and `--query` copying index entries, and exit 3 for the listing modes on a failed containment or regular-file check; test plan :53 symbolic-link controls for `--toc` and `--section Summary --json`. The unnamed `--json` modes are `R4-COR-02` |
| `R3-COR-04` | `COR` | `Fixed` (met as worded; closed) | REQ-GOV-095 (:155) and REQ-GOV-096 (:170) end `[example] [environment]`; TC-0040-01 rows :26 and :27; the `[example]` paragraph is removed; `Versions:` v1.15 (:38-39) names the tags. Whole-subject coverage of the :27 row is `R4-COR-01` |
| `R1-RISK-02` | `RISK` | `Held` (present; resolved) | `docs/engineering/rfcs/0040-governance-lifecycle-held.md`, key `0040-governance-lifecycle-review-v1.15-2027-01-02-00-50 R1-RISK-02`; Location `#security-and-privacy` resolves (:867); owner and trigger per `HELD-TEMPLATE.md` |
| `R3-RISK-01` | `RISK` | `Held` (present; resolved) | Same file, key `... R3-RISK-01`; Location `#implementation-rollout-and-rollback-424` resolves (:633) |
| `R3-REC-01` | `REC` | `Held` (present; resolved) | Same file, key `... R3-REC-01`; Location `#rfc-reader-yaml-and-query-contract` resolves (:432) |
| `R3-REC-02` | `REC` | `Held` (present; resolved) | Same file, key `... R3-REC-02`; Location `#alternatives` resolves (:781) |
| `R3-REC-03` | `REC` | `Held` (present; resolved) | Same file, key `... R3-REC-03`; Location `docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md#tc-0040-02` resolves (:35) |

Held file check (the reviewer checks held files until the second pull
request lands its checks): the file has the template H1 with the RFC title,
both header bullets, no H2, the four-column table and five rows. Each key's
stem is the committed Round 3 report, and a line of its `REV-0040-03`
section starts with the finding ID (`:104`, `:215`, `:234`, `:251`, `:265`)
with a code equal to the row's `Code`. `Change` lengths are 173, 175, 142,
132 and 150 characters. Each `Change` matches its `Proposed held row:` line
and resolution condition, cites permanent identifiers only and holds no
link, image or HTML. A byte scan found only ASCII, no carriage return and
no `Cc`, `Cf`, `Zl` or `Zp` code point other than the line feed.

`R4-COR-01` and `R4-COR-02` are new in this round and have no ledger row
yet.

## REV-0040-05: Verification evidence

- `git log` in the worktree showed `f3511837` on `33244ebc`; `git status
  --porcelain` printed nothing before dispatch, after every worker and
  before this report was written.
- `git merge-base --is-ancestor origin/main f3511837` exited 0
  (`origin/main` is `47112b73`); `git cat-file -t 844fc60e` printed
  `commit`; `git diff --stat 844fc60e a2c858c6` over the RFC-0040 files,
  `docs/engineering/rfcs/`, both templates, `agents/`, `rfcs/AGENTS.md` and
  the principles listed only the RFC-0000 history and reference
  supplements.
- The orchestrator read the `origin/main` copies of the `rfc-reviewer`
  skill, prompt and profile, `RRR-TEMPLATE.md` and `HELD-TEMPLATE.md` at
  the pin, the Round 3 report and ledger, and
  `git diff 33244ebc..f3511837` over the RFC-0040 files, the held file, the
  test plan, `HELD-TEMPLATE.md` and `rfc-index.json`.
- Read-only checks at the pin, run one at a time:
  `npm run --silent governance:sync -- --check` exit 0 (advisory on
  `active-decisions.md` size); `npm run --silent audit:reviews` exit 0
  (107 reports); `npm run --silent check:refs --` on the held file, the RFC
  and the test plan exit 0 (0 blocking); `npm run --silent trace -- --check`
  exit 0 (`REQ-GOV-095` and `096` untested, as expected before tests);
  `markdownlint-cli2` on the three files 0 issues;
  `npm run --silent rfc -- 40 --toc` exit 0 (held file not yet listed, as
  expected before `REQ-GOV-095` ships).
- `git show f3511837:docs/decisions.md` holds `D2f16-023`, `D2f16-026`,
  `D2f16-035`, `D2f16-036`, `D2f16-040`, `D2f16-041`, `D2f16-048`,
  `D40ff-008`, `D65ce-039` and `D8326-016`; Pass 0 confirmed every `D*` ID
  cited in `REQ-GOV-095` and `096` there (`REQ-GOV-034`).
- The orchestrator confirmed `R4-COR-02`'s code evidence with a search of
  `tools/governance/src/rfc-reader.ts` (`:920-928`, `:1198`, `:1277`).
- `docs/features.json` holds `F-GOV-006` with `REQ-GOV-095` and `096`,
  status `failing`, no tests.
- Pass workers wrote only scratch scripts under `.scratch/`, ran no git
  mutation and launched no agent; their transcripts show no compaction.
- This report was written at its assigned path, and no other repository
  file was changed. It was then checked with `npm run check:review` on
  this path.
