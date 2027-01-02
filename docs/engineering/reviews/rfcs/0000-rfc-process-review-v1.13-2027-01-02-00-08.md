# RFC-0000 Review: RFC-lite process (v1.13)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: a11a2167..627f78e3 (rfcs/0000-rfc-process.md v1.13, #517)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 2
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 4 (0 resolved, 4 unresolved)
UNRESOLVED-FEEDBACK: 4
DISPOSITION-LEDGER: none
BLOCKING: R1-COR-01 v1.13 Versions entry invokes the D1062-001/REQ-GOV-026 keep-ID exception for a change that edits no requirement row; R1-COR-02 ## Supplements still gives the archived history range as v1.0 to v1.9
EVIDENCE: rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-reference.md, docs/engineering/rfcs/0000-rfc-process-history.md, docs/progress.md, docs/engineering/governance-index.json, docs/engineering/rfc-index.json, docs/engineering/rfc-summary.md, docs/engineering/context-profiles.md, package.json, tools/governance/src/governance-sync.ts, tools/governance/src/rfc-reader.ts, tools/repo-check/src/doc-refs.ts at 627f78e3 (base a11a2167); RFC-0040 REQ-GOV-064, 072, 074, 075, 077, 078, 080; RFC-0000 REQ-GOV-016, 019, 025, 026; D1062-001, D1062-002, D8326-004, D8326-005, D8efc-001, D2ffd-001; #357, #424, #517, #565; governance:sync --check ok, agents:sync --check clean, check:refs 0 blocking
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.13-2027-01-02-00-08.md
```

Round 1 of the `#517` amendment. The rewrite of `REF-0000-02` `### Index`
meets the `#517` definition of done: it names `npm run governance:sync`,
`npm run check:refs`, `npm run audit:refs` and `npm run rfc`, drops the
"planned `npm run supersession`" wording and the pointer to closed `#357`,
and every command claim holds against `package.json`, the tool sources and
the cited `RFC-0040` rows. No requirement row changed. Two corrections block:
the `Versions:` entry mislabels the change and cites an exception that does
not apply, and archiving `v1.10` left a second copy of the history range
stale.

## REV-0000-02: Subagent dispatch and consolidation

- Pinned head `627f78e3`, merge base `a11a2167`; the worktree was clean at
  dispatch and after every pass.
- Dispatch: Pass 0 first, then Passes 1 to 4 in parallel, each an isolated
  read-only worker given only the target diff, its rubric and its
  authorities. Five dispatched, five completed, zero retries.
- Duplicates merged:
  - Pass 0 `P0-COR-01` and Pass 1 `P1-COR-02` (the `D1062-001` label on the
    `v1.13` entry) became `R1-COR-01`.
  - Pass 0 `P0-REC-01` and Pass 2 `P2-REC-01` (the `npm run rfc` bullet)
    became `R1-REC-01`.
- Cross-pass trade-off: Pass 2 asked for more detail in the `npm run rfc`
  bullet, and Pass 1 (`P1-REC-02`) asked for less restated command behavior.
  Resolved toward `P17`: short pointers to the canonical `RFC-0040` rows.
  Trimming the bullets under `R1-REC-02` also closes `R1-REC-01`; the two
  stay separate IDs so each gets a disposition.
- Routed to the caller, outside the RFC review (they concern
  `docs/progress.md` and issue housekeeping, which RFC-0000 does not govern
  here):
  - `P4-REC-01`: the `#552` bullet in the same `docs/progress.md` list still
    says "PR open", though `#552` merged as PR `#564` (squash `4ada3208`).
  - `P4-REC-02`: PRs `#562`, `#563` and `#566` (issues `#549`, `#547`,
    `#548`) merged before the base but appear nowhere in `docs/progress.md`.
  - `P4-REC-03`: after merge, `#424` still lists `#517` among its open
    trackers; update its criterion note with the squash SHA.
- Prose nits routed to `doc-reviewer`: none.
- Pass 3 returned no findings.

## REV-0000-03: Consolidated findings

### Pass 0 and Pass 1

```text
[R1-COR-01] Pass 0, 1 | rfcs/0000-rfc-process.md:32-38 (Versions: v1.13) | Authority: REQ-GOV-026, D1062-001, D7141-041
Finding: The v1.13 entry calls the change a "citation-only cleanup under `D1062-001`, IDs kept". D1062-001 and REQ-GOV-026 keep a frozen ID only when a citation inside an already-accepted requirement row is cleaned. This change edits no requirement row, so no exception applies and none is needed: every ID stays because no row changed. The change is also not citation-only: it rewrites the REF-0000-02 `### Index` prose and adds three command bullets carrying seven REQ-GOV citations. If the exception were invoked, REQ-GOV-026 would require "listing each retained ID in the RFC `Versions:` entry", and the entry lists none. A later author could cite this entry as precedent that a supplement rewrite is a D1062-001 cleanup.
Evidence: git diff a11a2167..627f78e3 -- rfcs/0000-rfc-process.md changes only `version:`, `Versions:` and the archive pointer. D1062-001 (docs/decisions.md at 627f78e3): "updating a superseded decision or requirement reference inside an already-accepted requirement row when normative behavior and tests stay unchanged retains the frozen requirement ID (logged in `Versions:`)". REQ-GOV-026: "retaining the frozen ID solely for two logged exceptions ... listing each retained ID in the RFC `Versions:` entry".
Resolution condition: The v1.13 entry describes the change as a non-normative supplement rewrite that edits no requirement row (every ID unchanged, zero normative changes) and no longer invokes the D1062-001 keep-ID exception.
```

```text
[R1-COR-02] Pass 1 | rfcs/0000-rfc-process.md:775 (## Supplements) | Authority: REQ-GOV-016, D8326-004, P17
Finding: Archiving v1.10 left the `## Supplements` bullet for the history file stale: it still gives the archived range as v1.0 to v1.9.
Evidence: rfcs/0000-rfc-process.md:775 reads "archived version history (`v1.0` to `v1.9`)." The same head reads at line 52 "Older versions (v1.0 to v1.10): see", and docs/engineering/rfcs/0000-rfc-process-history.md:7 reads "Archived `Versions:` entries (`v1.0` to `v1.10`, newest first)". At base a11a2167 the bullet was accurate.
Resolution condition: rfcs/0000-rfc-process.md `## Supplements` reads "(`v1.0` to `v1.10`)", matching the archive pointer and the history intro.
```

```text
[R1-REC-03] Pass 1 | rfcs/0000-rfc-process.md (whole diff) | Authority: REQ-GOV-025, #517 definition of done
Finding: [ambiguity] `EXEMPT: mechanical` would have been available. The only `rfcs/NNNN-*.md` change is to rfcs/0000-rfc-process.md (status M), and its hunks are the frontmatter version, the new Versions entry, the removed archived v1.10 entry and the archive-pointer range: zero `- Status:` edits, zero `| REQ-* |` row edits and zero normative edits. The prose rewrite sits in docs/engineering/rfcs/0000-rfc-process-reference.md, outside the REQ-GOV-025 trigger. The #517 definition of done allows either route. The full review stays valid; this records the judgment the brief asked for.
Evidence: git diff --stat a11a2167..627f78e3 shows 30 changed lines in rfcs/0000-rfc-process.md, all in frontmatter and Versions. REQ-GOV-025: "purely mechanical edits to an existing RFC ... (zero `- Status:` changes, zero `\| REQ-* \|` row edits and zero normative behavior edits) may record `EXEMPT: mechanical — <reason>`".
Resolution condition: The author records which route the pull request uses (this full review or `EXEMPT: mechanical` with a `--range` diff) as the disposition.
```

```text
[R1-REC-04] Pass 1 | rfcs/0000-rfc-process.md:126-127 (### Governance for v0.0, unchanged text) | Authority: #517 Problem, P19
Finding: Unchanged base text still reads "[Issue #357] tracks the planned checks", and #357 is closed. It is the same stale pointer #517 removes from `### Index`, but it is outside this amendment's scope.
Evidence: rfcs/0000-rfc-process.md:126 "[Issue #357](https://github.com/nobul-tech/viewsesh/issues/357) tracks"; gh issue view 357: CLOSED 2026-12-29T23:00:22Z.
Resolution condition: Deferred to a tracked issue (for example #477 or #558), or Answered with why the sentence stays.
```

### Pass 2

```text
[R1-REC-01] Pass 0, 2 | docs/engineering/rfcs/0000-rfc-process-reference.md:176-177 (REF-0000-02 ### Index, npm run rfc bullet) | Authority: REQ-GOV-064, D8326-005
Finding: [ambiguity] "`npm run rfc` prints compact RFC headers and lists or queries RFCs from `docs/engineering/rfc-index.json`" can be read as saying headers come from the index; REQ-GOV-064 parses headers from RFC frontmatter and reads the index only for `--list` and `--query`. The bullet also omits the reader's main slicing modes (`--toc`, `--section`, `--req`, `--reqs --active`), and the lead-in "the `RFC-0040` commands that replaced it" presents `npm run rfc` as an RFC-0040 command, although the reader predates RFC-0040 (D8326-005) and RFC-0040 extended it.
Evidence: REQ-GOV-064: "parse YAML frontmatter to emit compact default headers ... and implement `--list` and `--query` filtering ... over ... `docs/engineering/rfc-index.json`"; tools/governance/src/rfc-reader.ts:154-155; `npm run rfc -- --help` lists `--toc`, `--section`, `--req`, `--reqs`.
Resolution condition: The bullet separates sources (headers and slices from RFC files; `--list` and `--query` from rfc-index.json) or is trimmed per R1-REC-02, or an Answered disposition explains why the wording suffices for a historical pointer.
```

```text
[R1-REC-02] Pass 1 | docs/engineering/rfcs/0000-rfc-process-reference.md:165-177 (REF-0000-02 ### Index, replacement bullets) | Authority: P17, REQ-GOV-019
Finding: The new bullets restate RFC-0040 command behavior (output file list, `--check` exit and no-write behavior, check:refs and audit:refs scope) that RFC-0040 rows and the AGENTS.md Commands table already state. A third copy can drift when RFC-0040 rows are superseded, as REQ-GOV-071 and 073 already were. The supplement stays non-normative (REQ-GOV-019 met); the concern is drift. #517 only asks that `### Index` name the four commands.
Evidence: reference supplement:167-172 "`npm run governance:sync` compiles ... and its `--check` mode exits 1 on drift without writing (`REQ-GOV-072`, `REQ-GOV-074`, `REQ-GOV-075`, `REQ-GOV-077`, `REQ-GOV-078`)".
Resolution condition: Each bullet is cut to the command name plus its RFC-0040 requirement pointer, or an Answered disposition gives the rationale for keeping the restated behavior.
```

### Pass 3

None.

### Pass 4

None against the RFC text. Three operational notes went to the caller
(see `REV-0000-02`).

## REV-0000-04: Disposition Ledger

None (Round 1)

## REV-0000-05: Verification evidence

- `git rev-parse HEAD`: `627f78e3`, the pinned head; merge base `a11a2167`;
  `git status --porcelain` empty at dispatch and after all passes.
- `git diff --stat a11a2167..627f78e3`: eight files (RFC-0000, its
  reference and history supplements, `docs/progress.md`, three compiled
  governance indexes and `docs/engineering/context-profiles.md`).
- `git diff --color-moved=plain a11a2167..627f78e3` over the RFC and history
  file: the `v1.10` entry moved without change.
- `npm run --silent rfc -- 40 --req REQ-GOV-064,REQ-GOV-072,REQ-GOV-074,REQ-GOV-075,REQ-GOV-077,REQ-GOV-078,REQ-GOV-080`:
  all seven rows exist, are active and support the attributed behavior.
- `npm run --silent rfc -- 0 --req REQ-GOV-016,REQ-GOV-019,REQ-GOV-025,REQ-GOV-026`:
  rows read for `R1-COR-01`, `R1-COR-02` and `R1-REC-03`.
- `docs/decisions.md` at `627f78e3`: `D1062-001`, `D1062-002`, `D8326-004`,
  `D8326-005`, `D8efc-001` and `D2ffd-001` present with empty
  `superseded_by` (`REQ-GOV-034`).
- `package.json`: `governance:sync`, `check:refs`, `audit:refs` and `rfc`
  present; no `supersession` script. `git grep` at `627f78e3` finds the
  supersession command only in historical files and this amendment.
- `tools/governance/src/governance-sync.ts`: four outputs; `--check` writes
  nothing and exits 1 on drift. `tools/repo-check/src/doc-refs.ts`:
  `check:refs` takes files, `audit:refs` runs `--all`.
- `npm run --silent governance:sync -- --check`: ok, four outputs (plus an
  existing size advisory on `active-decisions.md` unrelated to this diff).
- `npm run --silent agents:sync -- --check`: clean.
- `npm run --silent check:refs --` over the four changed non-generated
  files: 0 blocking; four shorthand warnings, all on lines this diff does
  not touch.
- `gh issue view 357`: closed 2026-12-29. `git log origin/main` holds the
  `#565` squash `55fe9cae`, matching `docs/progress.md`.
- Commits in range: four, all by the agent address with RFC-0007 trailers.
