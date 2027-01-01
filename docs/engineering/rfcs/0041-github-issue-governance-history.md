# RFC-0041 History: GitHub issue governance

- Supplement to: [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0041)

Archived `Versions:` entries (`v1.0` to `v1.8`, newest first) moved verbatim
from `RFC-0041` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.8 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) records
  commander acceptance (`D1062-003`), reconciles three pre-landing cross-RFC
  items under `D1062-005` (`review after`: honest `REQ-ISS-001` `'wx'` temp
  atomic replace + recovery, unified linear `O(n)` `countSentences()` in leaf
  `tools/governance/` across `REQ-ISS-005`/`015(5)`, and full 24-code-point
  `REQ-HRN-108` set in `REQ-ISS-007`), records acyclic workspace boundaries,
  completed `REQ-ISS-015(7)` rule registration, `#425` six-RFC amendment gate
  and `#425 -> #426 -> #431` closure handoff, and archives `v1.5` verbatim into
  `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- v1.7 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) applies a
  non-behavioral citation-only refresh and telegraphic `## Summary` tightening
  after PR `#441` (`88ce4833`, `D1062-001`, `D8326-013`, `P25`): replaces
  superseded `D2ffd-003` with `D1062-001` in `REQ-ISS-011`, `## Sources` `S4`
  and `REF-0041-05`, excludes superseded `REQ-PRC-104` in favor of
  `REQ-PRC-133` in `## Motivation` and `S1`, updates `EX-0041-02` to exclude
  superseded `REQ-GOV-004` in favor of `REQ-GOV-026`, tightens `## Summary` to
  preserve `REQ-HRN-260` `4,000`-byte summary headroom, and archives `v1.4`
  verbatim into `0041-github-issue-governance-history.md` (`REQ-GOV-016`; zero
  normative behavior changes).
- v1.6 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves the
  sole Round 6 `rfc-reviewer` correction (`R6-COR-01`; post-Round-6
  verification and closed-lexical-subset scope boundary authorized under
  `D7141-071`): scopes Step 2 backtick-run length buckets with monotonic
  leaf-block `segmentId` values (incrementing on blank lines, blockquote blank
  lines, stripped fences, blockquote entry/exit transitions, ATX headings,
  thematic breaks, list items and block-start `<!--` lines), honors CommonMark
  §2.4 backslash escapes (`\\`, `` \` ``, `\<`) outside matched code spans,
  defines Step 2 explicitly as that closed, deterministic `O(N)` lexical subset
  rather than claiming full CommonMark/GFM AST equivalence (while Step 1 raw
  `ISS-P11-001` remains unconditional), adds `R6-COR-01` tests in `TC-0041-02`,
  and archives `v1.3` into `0041-github-issue-governance-history.md`
  (`REQ-GOV-016`).
- v1.5 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves all
  three Round 5 `rfc-reviewer` findings (`R5-OBJ-01`, `R5-COR-01`, `R5-COR-02`;
  post-Round-5 verification authorized under `D7141-071`): replaces
  `taskHeadings.bannedHeadingPatterns[0]` with a strictly linear
  whitespace-disjoint regex (and uses `[ \t]+` across
  `bannedHeadingPatterns[0..2]`), upgrades Step 2 to true `O(N)` pre-indexed
  backtick-run length buckets with monotonic per-length cursors emitting both
  aligned `commentStripped` and `codeSpanMasked` views in one single pass
  (eliminating descending-backtick slowdowns and backtick-coalescing bypasses),
  aligns `ISS-WAV-001` wording with Step 2, and archives `v1.2` into
  `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- v1.4 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves all
  three Round 4 `rfc-reviewer` findings (`R4-OBJ-01`, `R4-COR-01`, `R4-REC-01`):
  replaces `quarantinedArtifactPattern` and `dodForkPatterns[1]` with strictly
  linear bounded regexes verified under `<= 50 ms` at `256 KiB` (eliminating
  quadratic ReDoS against `RFC-0042` `REQ-HOK-604`'s `10 s` timeout), upgrades
  Step 2 to `O(N)` CommonMark §6.1/§6.6 single-pass left-to-right lexical
  scanning with `""` / `"\n".repeat(newlineCount)` comment stripping (closing
  comment-backtick and comment-splitting bypasses), and archives `v1.1` into
  `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- v1.3 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves all
  three Round 3 `rfc-reviewer` corrections (`R3-COR-01` to `03`): specifies the
  closed `357-*.csv` detection pattern, caveat keywords and scope in
  `REQ-ISS-007(e)` matching `EX-0041-02`, restores Step 2 closed HTML-comment
  stripping after waiver extraction, completes 3-form `ISS-WEB-001`
  disambiguation and `ISS-UNI-001` omitted-`--title` pass-through for offline
  `--mode edit`, and rolls `v1.0` into
  `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- v1.2 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves all
  Round 2 `rfc-reviewer` findings and `D8326-024`/`D40ff-008` hygiene checks:
  completes five-profile precedence and `ISS-WEB-001`/`ISS-BF-001` schemas,
  adds `--body-file -` bounded stdin and `--mode edit-title` plus typed
  `--json` `findings[]` keys, refines Step 1 (`ISS-P11-001` LF/tab, RFC 2606,
  secret/PEM catalog, 16+1 bidi) and Step 2 selective inline-code masking,
  replaces unapproved Actions artifacts with bounded Job 1 `outputs:`, adds
  `issue-maintenance.yml` security invariants and
  `checkIssueMaintenanceWorkflow`, restores complete
  `status.ts`/`review.ts`/`platforms.yml` upgrades, registers `ISS-1`–`ISS-5`
  and acceptance `rfcs:` in existing `AREA_RULES`, hardens `issue:view` and
  macOS offline eval isolation, reconciles `## Sources` without unmerged SHAs
  and removes provisional delivery labels.
- v1.1 (2026-12-28, mission M1062-002-rfc0041-0042-review-and-pr) resolves
  Round 1 `rfc-reviewer` findings: separates Step 1 raw `ISS-P11-001` from
  Step 2 internal checks, adds the five-profile author-by-type matrix, embeds
  complete machine-readable schemas in `REF-0041-02` and `REF-0041-05`, pins
  the `check:issue` CLI/`--json` and legacy-edit contracts, hardens `issues.yml`
  and `workflows.ts` prerequisites, defines core `#425` and `#431` five-harness
  sequencing, isolates `tools/harness-eval/cases/` runs and fixes provenance.
- v1.0 (2026-12-27, mission M2ffd-007-rfc0041-rfc0042-issue-governance) states
  the initial proposal for single-source GitHub issue standardization, web-form
  generation, shared local and Actions linting, native dependency graph rules,
  five-harness `issue-writer` authoring artifacts and `#425` prerequisites
  (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`, v0.0).
