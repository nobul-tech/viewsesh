---
rfc: "0041"
status: Accepted
accepted_date: "2026-12-28"
accepted_by: D1062-003
created: "2026-12-27"
version: "1.11"
target:
  - v0.0
description: "Author-conditional GitHub issue schema, generated public web forms, shared local and CI linter, and five-harness issue-writer."
authors:
  - "mission M2ffd-007-rfc0041-rfc0042-issue-governance (OpenCode) for session commander 2ffd and the maintainer"
  - "v1.8 by mission M1062-005-accept-rfcs-0040-0041-0042 for session commander 1062 (Antigravity)"
requires:
  - "0000"
  - "0005"
  - "0015"
  - "0016"
  - "0040"
  - "0044"
supersedes: []
superseded_by: []
---

# RFC-0041: GitHub issue governance

Versions:

- v1.11 (2027-01-01, session 2f16, `#475`) supersedes `REQ-ISS-016` by
  `REQ-ISS-018`, which carries its surviving clauses and cites the rows of
  Proposed RFC-0044 that narrow two of them: OpenCode native agent generation
  in the `#431` milestone (`REQ-AGT-001`) and the `issue-writer` tool
  allow-list (`REQ-AGT-003`); in `REQ-ISS-018` the `issue-writer` profile
  budget is the soft budget of `REQ-HRN-294` in place of superseded
  `REQ-HRN-254`, so its overflow is recorded and fails `npm run check` only
  above the context-window bound (`D2f16-048`), and its failure clause gives
  sync drift and lint failure the author's sync-then-check repair, gives a
  `REQ-HRN-252`, `276` or `289` overflow the author as owner, the remediation
  `npm run agents:sync` prints and a sync-then-check retest, and leaves the
  `REQ-HRN-294` bound to the owner, remediation and rerun that row states;
  updates Design, "Five-harness rollout and evaluations", and the
  `REQ-ISS-018` cases of `TC-0041-01` and `TC-0041-02`; and archives `v1.8`
  verbatim into `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- v1.10 (2027-01-01, `#528`) applies non-behavioral `D1062-001` cleanup of
  superseded `REQ-HRN-254` (`D2f16-048`): cites `REQ-HRN-294` in
  `REQ-ISS-015(7)`, `REQ-ISS-017` and `REF-0041-05` (IDs retained), and
  marks the `issue-writer` budget citation of `REQ-ISS-016` as superseded
  `REQ-HRN-254`, leaving that row's text and tests otherwise unchanged. By
  ruling under `D2f16-026`, `REQ-ISS-016` keeps its ID although its
  budget-overflow clause still names superseded `REQ-HRN-254`: the clause is
  stricter than the soft budgets of `REQ-HRN-294`, so it fails safe, and the
  agent definition sync change (#475) is to supersede the row with a
  successor that adopts `REQ-HRN-294`. It archives `v1.7` verbatim into
  `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- v1.9 (2026-12-29, mission Mdc3a-002-rfcs-0036-0040-0041-cleanup) applies
  non-behavioral `D1062-001` superseded-decision cleanup replacing tentative
  `D7141-121` with final `yaml` approval `D7141-136` in `REQ-ISS-001`,
  `## Design` and `## Sources` `S4` (zero normative behavior changes;
  `REQ-ISS-001` ID retained under `D1062-001`), and archives `v1.6` verbatim
  into `0041-github-issue-governance-history.md` (`REQ-GOV-016`).
- Older versions (v1.0 to v1.8): see
  [version history](../docs/engineering/rfcs/0041-github-issue-governance-history.md#versions).

## Summary

GitHub issue schema, web forms, linter and writer (`#425`).

## Motivation

GitHub issues hold viewsesh's single engineering work queue
([RFC-0015](0015-agentic-development.md#work-queue-progress-citations-and-plans),
`REQ-PRC-095` to `102`, `105` to `106`, `133`, `D65ce-045`) (S1), yet issue
authoring lacks the single-source templating, shared local-and-CI validation,
dependency-graph enforcement and cross-harness behavioral proof that pull
requests define in [RFC-0016](0016-change-delivery-lifecycle.md) (S2).

Affected actors are external human contributors (filing public bugs, features
and harness requests on GitHub Web), maintainers and developers (triaging
issues and running CLI workflows), and AI coding agents across all five v0.0
harnesses (creating and updating internal tasks via `gh`). Non-goals: replacing
GitHub Issues with an external tracker, gating GitHub Discussions or
`gh issue comment` text locally, bulk-rewriting the 112 open legacy tasks, or
blocking external human contributors with internal agent-metadata requirements.

An empirical audit of all 204 live repository issues (`176` open, `112` open
`Task` issues, `2026-12-27`, `gh api graphql`) documented five recurring
failure modes (`#425`, `D8efc-003`, `D2ffd-006`) (S3, S4):

- Recent agent-authored `Task` bodies (`#399`–`#431`, `8` open tasks,
  `2026-12-21` to `2026-12-27`) expanded `9.05x` (`9.0x`) in median length
  (`7,626` chars vs `843` chars overall across all `112` open tasks), repeating
  routine `AGENTS.md` gates in redundant `## Governance gate` blocks and
  printing `"No due date (D65ce-048)"` footers on `34/112` open tasks while
  zero ordinary tasks set an illegal due date.
- Prose dependency lines drifted from native GitHub `--blocked-by`/`--blocking`
  metadata within 48 hours (`5` mismatches including `#184` and `#426`), while
  `0/204` issues used native `--parent` sub-issues and `18/112` open tasks
  accumulated chronological session-update headings inside the description body.
- Standalone `rfi`-labelled issues appeared on `0/204` historical issues while
  `69/112` open tasks leaked session-relative shorthand labels (`D8326-024`) and
  `12/112` cited unaccepted `Proposed` RFCs.
- Public `.github/ISSUE_TEMPLATE/*.yml` files are hand-maintained separately
  from internal agent instructions, `tools/repo-settings/src/schema.ts`
  (`DENY_MCP_RE`) and `tools/repo-check/src/harness-permissions.ts`
  (`RELEASE_ACTION_DENY_PATTERNS`) block single-path GitHub MCP mutation
  denies, `status.ts` and `review.ts` hardcode `--limit 200` against 204 live
  issues, three live automated alert producers (`status.ts`, `review.ts`,
  `platforms.yml`) omit `--type Task` and `--milestone` (S5, S6), and
  `gh 2.108.0` emits `0` bytes for `gh issue view <n> --comments` in non-TTY
  pipes (S10).

This RFC specifies the canonical schema, form generator, shared linter,
lifecycle and dependency rules, five-harness authoring bundle, codebase
prerequisites and behavioral evaluations for `#425` (S4, S7). Pre-tool shell
interception and GitHub MCP denies live separately in co-designed
[RFC-0042](0042-hook-issue-preflight.md) (`P23`). Under `P19`, settled decision
`D2ffd-006` governs interim overlap with existing Accepted RFC clauses until
the coordinated narrow companion amendments land (`REQ-PRC-019`, S1, S2, S4).

## Requirements

Requirements reserve the `REQ-ISS` block (`001` to `099`) in the
[RFC index](README.md#requirement-id-ranges) (`D2ffd-004`, v0.0) (S4, S8).
Each requirement pairs its failure condition, threshold, budget and advisory
notice with its diagnostic, owner, repair action and retest (`REQ-GOV-020`,
`D40ff-008`).

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-ISS-001 | The repository shall define the complete machine-readable web-form definitions (including `type: markdown` `P11` warning blocks and all field attributes and validations) in `REF-0041-02` and the complete machine-readable linter schema (`issueLintSchema`) in `REF-0041-05` inside [0041-github-issue-governance-reference.md](../docs/engineering/rfcs/0041-github-issue-governance-reference.md) (`REF-0041-01` to `REF-0041-05`), and `npm run issues:sync` shall parse the complete JSON definition in `REF-0041-02`, serialize YAML via already-pinned `yaml` (`D7141-136`), validate all four outputs in memory before writing, stage each output to a same-directory temp file via `flag: 'wx'` with `finally` unlink and bounded Windows `EPERM`/`EBUSY` rename retry for per-file atomic replace (matching `RFC-0040` `REQ-GOV-075`; mid-batch crash recovery via `npm run issues:sync` or `git checkout -- .github/ISSUE_TEMPLATE/`), and generate strictly LF-only `.github/ISSUE_TEMPLATE/bug_report.yml` (`type: Bug`, 8 inputs), `.github/ISSUE_TEMPLATE/feature_request.yml` (`type: Feature`, 4 inputs omitting `"Does this need an RFC?"`), `.github/ISSUE_TEMPLATE/harness_support.yml` (`type: Feature`, 8 inputs) and `.github/ISSUE_TEMPLATE/config.yml` (`blank_issues_enabled: false`), omitting any public `Task` web form and any agent-metadata inputs (`P17`, `D2ffd-005`, `D2ffd-006`, `D1062-005`); if `npm run issues:sync` encounters a malformed `REF-0041-02` JSON block, missing field definition, unlisted output filename or filesystem write/rename error, then it shall exit non-zero without writing invalid files (cleaning staged temps via `finally`), naming the supplement heading or path, defect, owner (`author`) and recovery (`npm run issues:sync` or `git checkout -- .github/ISSUE_TEMPLATE/`) before rerunning `npm run issues:sync -- --check` (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-002 | When `npm run issues:sync -- --check` runs inside `npm run check` and when `tools/repo-check/test/issues-sync.test.ts` runs inside `npm test` (`.github/workflows/ci.yml`), both shall compare regenerated `.github/ISSUE_TEMPLATE/*.yml` bytes against disk without writing; if any generated form differs, is missing, or an ungenerated file (such as a public `task.yml`) exists under `.github/ISSUE_TEMPLATE/`, then the check shall exit non-zero naming each offending path, owner (`author`), remediation (`npm run issues:sync` or removing the stray template) and retest (`npm run issues:sync -- --check`, `D40ff-008`, `D2ffd-006`). [example] [environment] | v0.0 |
| REQ-ISS-003 | When validating an issue under the single author-conditional schema (`D2ffd-005`, `D2ffd-006`), the shared issue linter shall classify strictly by `(issue.author_association, issue.user.login, issue_type, channel)` (never substituting `event.sender` on `edited` events so a maintainer redacting an external issue under `REQ-PRC-097` preserves its external profile) in deterministic precedence order: (1) **Profile 1 — External contributor** (`NONE`, `FIRST_TIME_CONTRIBUTOR`, `FIRST_TIMER`, `CONTRIBUTOR`, `MANNEQUIN` or absent/unrecognized association, excluding allow-listed automation logins `github-actions[bot]` and `viewsesh-bot[bot]` per `REF-0041-05` `trustedBots`, extending `.github/bot-authors.json`'s `viewsesh-bot[bot]` with GitHub Actions' `github-actions[bot]`) runs universal checks only: `ISS-P11-001` (raw title and body), `ISS-UNI-001` (non-empty title `<= 256` chars) and `ISS-UNI-002` (non-empty problem text `>= 15` non-placeholder chars), leaving all internal fields optional; (2) **Profile 5 — Automated alert** (evaluated before Profile 3 `Task`, matching strictly when all three `REQ-ISS-010` signals match) runs `ISS-P11-001`, `ISS-META-001` to `003`, `ISS-OPS-001` (`REQ-ISS-010`), `ISS-SYN-001`, `ISS-ANTI-003`, `ISS-UPD-001` and `ISS-WAV-001`; (3) **Profile 2 — Maintainer web-form intake** (`OWNER`, `MEMBER` or `COLLABORATOR`, `issue_type` in `{Bug, Feature}` or omitted in offline `--mode edit`, body opening with `### Synthetic data only`, and absent `Agent-Session:`) runs `ISS-P11-001`, `ISS-UNI-001` (passing when unchanged `--title` is omitted in offline `--mode edit`; validating any supplied `--title` change) and `ISS-WEB-001` (non-empty required web-form `###` sections loaded from `REF-0041-02`, selecting the form deterministically across all three public web forms: `issue_type === "Bug"` or omitted `--type` with `### Steps to reproduce` -> `bug_report.yml`; else `### Harness name` -> `harness_support.yml`; else `feature_request.yml`); (4) **Profile 4 — Agent or maintainer `Bug`/`Feature`** (covering both local CLI `--type Bug\|Feature` and GitHub Actions `--mode actions` for trusted authors with `issue_type` in `{Bug, Feature}` not matching Profile 2, `RFC-0015` `REQ-PRC-095`) runs `REQ-ISS-004`, `005`, `007`, `008`, `009`, `ISS-BF-001` (non-empty `## Problem` `>= 15` non-placeholder chars plus `## Definition of done` per `ISS-SEC-003`, or for `Bug` issues the closed reproduction heading set `## Problem`, `## Steps to reproduce`, `## Expected behavior` or `## Expected behaviour`, and `## Actual behavior` or `## Actual behaviour` each `>= 10` non-placeholder chars) and `ISS-PRV-001`; and (5) **Profile 3 — Internal `Task`** (`issue_type === "Task"`, plus fallback for trusted internal issues with `issue_type === null` in Actions so `ISS-META-001` fires) runs full `REQ-ISS-004` to `009`; in offline `--mode edit` when unchanged `--type` is omitted, the linter selects Profile 2 if the body opens with `### Synthetic data only` without `Agent-Session:`, else Profile 5 if supplied `--label` and `--title` match a `REF-0041-04` producer, else Profile 3 (`Task`); if author association is absent or unrecognized in GitHub Actions, then the linter shall classify as Profile 1 untrusted external data (`P10`, `REQ-PRC-097`), log the fallback for `session commander` to inspect the event payload and retest via `npm run check:issue` (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-004 | When validating Profile 3 (`Task`) or Profile 4 (`Bug`/`Feature`) metadata in `--mode create` or `--mode actions`, the shared linter shall require `--type` in `{Task, Bug, Feature}`, `--milestone` in `{v0.0, v0.1, v0.2}` (checking `milestone.dueOn === null` in Actions and `REQ-ISS-014` GraphQL; offline `--mode create` checks milestone name membership only), a non-empty title `<= 100` characters matching `^[a-z][a-z0-9-]+:\s+\S` free of `ISS-P11-001` leaks, session-relative shorthand (`D8326-024`) and `/\(v\d+\.\d+\)/i` echoes, and labels drawn strictly from `.github/settings.json` plus the closed GitHub default set (`bug`, `documentation`, `duplicate`, `enhancement`, `good first issue`, `help wanted`, `invalid`, `question`, `wontfix`) while rejecting `--label rfi` (`D2ffd-006`); in `--mode edit`, omitted unchanged `--type`, `--milestone` or `--title` flags shall pass while every supplied metadata flag and `--title` change validates against these rules; in `--mode edit-title`, `--title` is required and the linter shall validate Step 1 raw title `ISS-P11-001`, `ISS-META-002` and every supplied metadata flag without requiring `--body-file`; if any check fails, then `npm run check:issue` shall exit 1 naming the field, owner (`author`), concrete repair and retest (`npm run check:issue`, `D40ff-008`). [example] | v0.0 |
| REQ-ISS-005 | Every Profile 3 (`Task`) and Profile 4 (`Bug`/`Feature`) body shall open on line 1 with `Condensed:` followed by a single space and a single paragraph (contiguous non-blank lines joined by single spaces before the first blank line or heading) whose trimmed text after the `Condensed:` prefix and space has at least `15` non-placeholder characters (rejecting exact or wrapped tokens listed in `REF-0041-05` `placeholderDenylist`), `1` to `3` sentences measured by the single unified linear `O(n)` ReDoS-free `countSentences()` helper (`RFC-0040` `REQ-GOV-051`/`070`, `D1062-005`: canonically hosted in acyclic leaf `tools/governance/src/decisions.ts`, staged in `tools/repo-check/` and moved on `#424` Milestone 2 if `#425` precedes `#424`, applying single-pass character-loop code/link stripping, decimal/version/dotted-filename masking, all six abbreviations `e.g.`, `i.e.`, `etc.`, `vs.`, `incl.`, `cf.`, and closing quotes/brackets `/(?<![.!?])[.!?]+["')\]]*(?=\s\|$)/g` while preserving all `REQ-PRC-082` tests in `tools/repo-check/src/progress.ts`), and at most `360` characters (`D65ce-045`, `D2ffd-006`); if line 1 omits `Condensed:` plus a space, matches `placeholderDenylist`, has `0` or `> 3` sentences, or exceeds `360` characters, then `npm run check:issue` shall exit 1 naming the line, measured counts, owner (`author`), repair to tighten `Condensed:` and retest (`npm run check:issue`, `D40ff-008`). [property] | v0.0 |
| REQ-ISS-006 | Every Profile 3 (`Task`) body (scanned outside fenced code blocks, preserving inline-code-span text) shall conform to the closed ordered top-level H2 allow-list (`D2ffd-006`): `## Problem` (required, `>= 15` non-placeholder chars), `## Scope` (required when `--label rfc`, native `--parent` child, or parent with sub-issues signaled via `--has-sub-issues` offline or GraphQL `subIssues.totalCount > 0`, and requiring a `- **Out of scope:**` bullet of `>= 10` non-placeholder chars rejecting `REF-0041-05` `placeholderDenylist` and `unrelated files`; optional otherwise; `###` subheadings permitted strictly inside `## Scope` and banned elsewhere), `## Specifications and features` (required, holding at least one permanent ID/path matching `RFC-\d{4}`, `REQ-[A-Z]+-\d+`, `F-[A-Z]+-\d+`, `D[0-9a-f]{4}-\d{3}`, `docs/plans/\S+` or `#\d+`, or explicit `None — <reason >= 10 chars>`), and `## Definition of done` (required, holding at least `1` `- [ ]` checkbox of `>= 5` non-placeholder chars on create and `>= 1` `- [ ]` or `- [x]` on edit; every `- [x]` item cites `/#\d+\b/` or `/\b[0-9a-f]{7,64}\b/` on substantive edits and CLI `--body-file`, whereas GitHub Web/Mobile checkbox-only toggles where `changes.body.from` differs solely in `[ ]` vs `[x]` emit an advisory reminder directing `author` to add `#<pr>` or commit SHA on the next body edit or comment and retest via `npm run check:issue`), rejecting banned headings (`## Governance gate`, `## Implementation plan`, `## Steps`, `## Suggested fix`, `## Open questions`, `## Unresolved questions`, `## Answered questions`, `## Acceptance criteria`, `## Status update`, `## Changelog` and `REF-0041-05` `bannedHeadingPatterns`) with near-match hints; if any check fails, then `npm run check:issue` shall exit 1 naming the heading, line, owner (`author`), replacement section and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-007 | The shared issue linter shall execute two ordered scanning steps using one shared zero-dependency `P11` helper (reusing `tools/agent-hooks/src/corpus-guard.ts` identity, home-path and envelope shapes while adding secret, PEM, control and bidi checks): **Step 1 (Universal, unwaivable `ISS-P11-001`, all profiles 1–5 including external issues and legacy title/body edits)** normalizes CRLF (`\r\n`) to LF (`\n`) and scans raw title and raw unstripped body (never stripping fenced code blocks, inline code spans or HTML comments), permitting `\n` (`U+000A`), `\t` (`U+0009`) and synthetic token allow-list `viewseshsynthetic` (per `.gitleaks.toml`), and rejecting: non-allow-listed emails (allowing strictly `info@nobul.tech`, `jose@nobul.tech`, `@users.noreply.github.com` and `REQ-HRN-033` RFC 2606 domains `example.com`, `example.org`, `example.net` plus `.test`, `.invalid`, `.example`, `.localhost`), Unix/Windows/UNC/WSL/URL-encoded home paths (preserving `REQ-HRN-033` synthetic paths), the enumerated offline secret-prefix/PEM catalog (`-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----`, `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`, `sk-ant-`, `sk-proj-`, `AKIA`/`ASIA` + 16 alnum, `xox[baprs]-`), unmarked harness transcript envelopes (`REQ-HRN-031`, `032`), NUL and all other C0 controls including bare `\r` (`U+0000`–`U+0008`, `U+000B`–`U+001F`, `U+007F`), C1 controls (`U+0080`–`U+009F`), and all 24 `RFC-0007` `REQ-HRN-108` invisible/directional/line-separator code points (`U+061C`, `U+200B`–`U+200F`, `U+2028`–`U+2029`, `U+202A`–`U+202E`, `U+2060`–`U+2069`, `U+FEFF`; encompassing all 16 `D65ce-014`/`015` chars plus `U+2028`–`U+2029` and `U+2060`–`U+2065`, shared identically with `RFC-0040` `REQ-GOV-061` and `RFC-0042` `REQ-HOK-608`, `D1062-005`, `REQ-PRC-097`) with zero-echo diagnostics; **Step 2 (Internal profiles 3–5 only, never external contributors)** implements a closed, deterministic `O(N)` lexical subset rather than a full CommonMark/GFM block, link or autolink AST parser (`D7141-071` scope boundary): it parses and replaces fenced code blocks with empty lines preserving `\n` and 1-based line numbers (failing closed `ISS-SYN-001` exit 1 on unclosed fences), runs one linear pre-index pass over lines outside fences assigning a monotonic leaf-block `segmentId` (incrementing before and after blank lines `^[ \t]*$`, blockquote blank lines `^[ ]{0,3}>[ \t]*$`, ATX headings `^[ ]{0,3}#{1,6}(?:[ \t]\|$)` and thematic breaks `^[ ]{0,3}(?:\*[ \t]*\*[ \t]*\*[* \t]*\|-[ \t]*-[ \t]*-[- \t]*\|_[ \t]*_[ \t]*_[_ \t]*)$`; on blockquote entry/exit transitions `^[ ]{0,3}>`; and before list items `^[ ]{0,3}(?:[-+*]\|\d{1,9}[.)])[ \t]` and block-start HTML comments `^[ ]{0,3}<!--`, with stripped-fence blank lines automatically advancing `segmentId`) and collecting maximal backtick-run `{ offset, segmentId }` entries into length buckets (`Map<number, { offset: number; segmentId: number }[]>` with monotonic per-length cursors), and then runs one strictly `O(N)` worst-case linear single-pass left-to-right lexical scan emitting two 1-based line-aligned views simultaneously without ever re-scanning comment-stripped text (outside matched code spans, CommonMark §2.4 backslash escapes `\\`, `` \` `` and `\<` emit verbatim into both views advancing `pos += 2`; whichever opens first wins: backtick runs of length `k` advance bucket `k`'s monotonic cursor past `runEnd` in amortized `O(1)` time and match `arr[c]` solely when `arr[c].segmentId === openSegmentId`, keeping embedded `<!--` and `\` literal inside matched spans and leaving unmatched runs literal in both views; for each matched inline code span, `commentStripped` preserves the span verbatim while `codeSpanMasked` replaces every non-`\n` character of that matched span with a neutral space while preserving `\n`; `<!--` outside a matched code span treats `<!-->` and `<!--->` as closed empty comments and otherwise consumes across any lines to the next `-->` ignoring embedded backticks, extracts valid `<!-- issue-lint-allow: ... -->` waivers, fails closed `ISS-SYN-001` exit 1 if unclosed, and emits `""` for single-line comments or `"\n".repeat(newlineCount)` for multi-line comments into both `commentStripped` and `codeSpanMasked` so 1-based line numbers stay intact, comment-split tokens collapse cleanly in `commentStripped`, unmatched backticks flanking a stripped comment never coalesce into synthetic code spans, and Step 1 `ISS-P11-001` keeps scanning raw unstripped bytes unconditionally); downstream checks consume `codeSpanMasked` strictly for `(b)`/`(c)` disclaimer and due-date scans and `countSentences()` punctuation counting, and consume `commentStripped` (preserving inline-code-span text) for `REQ-ISS-005` char counts, `REQ-ISS-006`, `(d)`–`(f)`, `REQ-ISS-008`, `REQ-ISS-009` and `REQ-ISS-013` (with every compiled `REF-0041-05` regex bounded to strictly linear time `<= 50 ms` on `256 KiB` adversarial inputs), and hard-fails (exit 1): (b) Profiles 3–4 standalone or trailing `"No due date"` / `\(D65ce-048\)\.?\s*$` disclaimer footers and `"Filed by mission ..."` footers (Anti-Pattern #1, permitting prose discussing `D65ce-048`); (c) Profiles 3–4 line-anchored `Due:`, `Due date:`, `Target date:`, `Deadline:` or `ETA:` unless waived for an Accepted `D65ce-055` deadline; (d) Profiles 3–5 unambiguous session-relative shorthand matching `REF-0041-05` `shorthandPatterns` outside URLs, canonical `docs/research/` paths and fences (`D8326-024`, Anti-Pattern #3); (e) Profiles 3–4 `Proposed`, `Superseded` or `Rejected` `RFC-NNNN` citations (looked up offline via `docs/engineering/rfc-index.json` when present, else `rfcs/README.md`) lacking a status or audit keyword (`Proposed`, `audit`, `Superseded`, `Rejected`) within 80 characters on the same line, or quarantined CSV citations matching linear bounded `REF-0041-05` `quarantinedArtifactPattern` (`/(?<![A-Za-z0-9_-])357-(?:\*\|[a-z0-9-]{1,64})\.csv\b/i`, covering both literal `357-*.csv` and concrete `357-<name>.csv`) lacking both a same-line match of `REF-0041-05` `quarantinedArtifactCaveatPattern` (`/\b(?:quarantin\w*\|audit\w*\|retir\w*\|delet\w*\|D8326-023)\b/i`) and a document-level `D8326-023` hold blockquote (`D8326-023`, Anti-Pattern #4); and (f) Profiles 3–4 malformed `Agent-Session:` footers (line-anchored at end of body matching `^[A-Za-z0-9][A-Za-z0-9._-]{15,127}$` with `!value.includes('..')` per `RFC-0007` `REQ-HRN-108`/`109`; required locally under `--require-agent-session` except Profile 5 alerts, optional for humans in Actions pending `D7141-084`), whereas Profile 5 runs strictly `ISS-SYN-001`, `(d)` `ISS-ANTI-003`, `ISS-UPD-001` and `ISS-WAV-001` alongside `REQ-ISS-010`; if any check fails, then the linter shall exit 1 printing sanitized `Found:`/`Fix:`/`Retest:` instructions naming the rule ID, line, owner (`author`) and `npm run check:issue` retest (`D40ff-008`). [property] | v0.0 |
| REQ-ISS-008 | When a Profile 3 (`Task`) or Profile 4 (`Bug`/`Feature`) issue passes all hard checks, the shared linter shall emit non-blocking advisory warnings (exit 0 by default; exit 1 under explicit `--strict`) strictly for five deterministic warning IDs mirrored 1:1 in `REF-0041-05`, each naming owner (`author`), concrete tightening/split action and retest (`npm run check:issue` or `npm run check:issue -- --strict`, `D40ff-008`): `ISS-W1` (`Condensed:` text `281` to `360` chars or trailing `/Target v\d+\.\d+\.?$/i` echo -> tighten `Condensed:`), `ISS-W2` (body `> 3,000` chars nudge, `> 5,000` chars strong split/plan recommendation per `D40ff-011` and `D2ffd-006`, `## Definition of done` exceeding `7` items, or Profile 3 non-`rfc` `Task` body `> 2,000` chars without `## Scope` -> tighten prose, split via `--parent`, add `## Scope` or move plan detail to `docs/plans/<issue>-<slug>.md`), `ISS-W3` (`>= 5` consecutive numbered items inside `## Problem` or `## Scope` per Anti-Pattern #2, or raw file line-number pins matching `(?::\d+\|#L\d+\|\bline\s+\d+)` on repo paths -> move execution steps to `docs/plans/` and cite symbols/headings), `ISS-W4` (unresolved-fork patterns listed in `REF-0041-05` `dodForkPatterns` inside `## Definition of done` -> resolve in session and state concrete outcome), and `ISS-W5` (title `91` to `100` chars or prose calendar deadline `/(?:ship\|complete\|due)\s+by\s+\d{4}-\d{2}-\d{2}/i` -> shorten title or remove unapproved date), preserving natural developer prose free of `lint:instructions` negative-opening or booster hard failures (`D8efc-003`, `P21`); if `--strict` fails on any advisory warning, then `npm run check:issue -- --strict` shall exit 1 naming the warning ID, owner (`author`), repair action and retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-009 | The repository shall enforce native GitHub `--blocked-by`, `--blocking` and `--parent` links as the sole authoritative dependency graph (`P17`, `D2ffd-006`), hard-failing (outside fenced code blocks, preserving inline-code-span text) line-anchored prose `Blocked by:`, `Blocks:`, `Depends on:`, `Parent:` and `Sub-issues:` lines, CLI self-edges (issue referencing itself via `--add-blocked-by`, `--add-blocking`, `--parent` or `--add-sub-issue`), and contradictory `--blocked-by X --blocking X` pairs; when an issue carries `--label quarantined` or `--label superseded`, its first non-empty block after `Condensed:` (permitting a blank line between `Condensed:` and the blockquote) shall start with `> **Status: Quarantined (` or `> **Status: Superseded (` followed by a valid `D[0-9a-f]{4}-\d{3}` ID (with optional backticks), `)** —` plus a space, and non-empty hold and close-trigger text containing successor `#<n>` (with optional backticks), paired with at least one native `--blocked-by <n>` flag (passed via `--blocked-by` offline or present in GraphQL); if a hold lacks the blockquote or native blocker, or prose dependency lines appear, then `npm run check:issue` shall exit 1 naming the rule, line, owner (`author`), native `gh issue edit` repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-010 | Where an operational alert `Task` is emitted by one of the four closed automated producers (`REF-0041-04`, `D2ffd-006`), the shared linter shall match the automated-alert carve-out strictly when all three signals match — trusted issue author (`issue.author_association` in `{OWNER, MEMBER, COLLABORATOR}` or `issue.user.login` in `{github-actions[bot], viewsesh-bot[bot]}` per `REF-0041-05` `trustedBots`), that specific producer's exact managed label, and that producer's exact title prefix — validating `--type Task`, `--milestone`, unwaivable Step 1 `ISS-P11-001`, Step 2 `ISS-SYN-001`/`ISS-ANTI-003`/`ISS-UPD-001`/`ISS-WAV-001`, and producer-specific fields (exempting `--require-agent-session`): (1) `tools/harness-eval/src/status.ts`: label `harness-eval`, prefix `"Harness "`, requiring `Outcome:`, `Evidence:`, `Action:`, `Owner:`, `Due date: YYYY-MM-DD` (or `Status issue:` / `Open outcome and gate issues:` / `Steps (Harness review):` on review summaries), while exempting exact singleton title `"Harness evaluation status"` (`body: "Automated status (REQ-HRN-241)."`) from alert body-field and `Due date:` checks; (2) `tools/agent-gates/src/review.ts`: label `automated`, prefix `"Gate decision due: "`, `- **Count**:`, `- **Since**:`, `- **Action**:`, `- **Owner**:`, `- **Due**: YYYY-MM-DD`; (3) `.github/workflows/platforms.yml`: label `automated`, prefix `"platforms: "`, `Outcome: platform-failure`, `Evidence:`, `Action:`, `Owner: session commander`, `Due date: YYYY-MM-DD` (7-day offset per `RFC-0008`); and (4) weekly M4 (`.github/workflows/issue-maintenance.yml`, `REQ-PRC-102`): label `automated`, exact title `"Repository maintenance due"`, `Audit-Date:`, `Findings-Count:`, `Action:`, `Owner: session commander`, with zero due date (`D65ce-048`); if an alert lacks required fields or a non-producer claims `automated`, then the linter shall exit 1 naming the producer rule, owner (`workflow maintainer` or `author`), repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-011 | One shared offline TypeScript engine in `tools/repo-check/src/issue-lint.ts` (`npm run check:issue` for targeted validation; `npm run audit:issues` for repo-wide sweeps, `D1062-001`) shall load both `REF-0041-02` (web-form definitions for `ISS-WEB-001`) and `REF-0041-05` (`issueLintSchema`) JSON blocks from `0041-github-issue-governance-reference.md`, read `--body-file <path>` and `--prior-body-file <path>` via descriptor-guarded `readFileBounded` (`262,144`-byte cap, fatal UTF-8, non-symlink regular file, Windows reserved-device/pipe rejection), read `--event-file <path>` via `readFileBounded` (`2 MiB` / `2,097,152`-byte cap, same guards), and support `--body-file -` via a dedicated bounded stdin stream reader (`262,144`-byte cap, fatal UTF-8, designated strictly for internal/hook `issue-lint` invocation while `gh -F -` remains denied by `RFC-0042` `REQ-HOK-601`/`602`), accept `--mode create\|edit\|edit-title\|actions`, `--body-file`, `--event-file`, `--issue-number`, `--prior-body-file`, `--type`, `--milestone`, `--title`, `--label`, `--blocked-by`, `--blocking`, `--parent`, `--has-sub-issues`, `--require-agent-session`, `--strict` and programmatic `--json` (`{ schemaVersion: 1, status: "pass"\|"fail", findings: [{ ruleId, severity: "error"\|"warning", line: number\|null, found, fix, retest, issueNumber? }] }`, zero raw issue text, `P5`), validate audited `<!-- issue-lint-allow: <RULE-ID> reason="<>=5 chars>" -->` waivers extracted outside fences and inline code spans strictly for the closed waivable set (`ISS-DUE-001` for Accepted `D65ce-055` deadlines, `ISS-ANTI-004` for justified `Proposed`-RFC references, document-wide scope), and exit `0` pass, `1` lint failure, `2` CLI usage error or `3` internal error; offline `npm run audit:issues` (verifying `REF-0041-02`/`05` schemas and synthetic fixtures) runs inside `npm run check`; if the engine hits an internal error, oversized input or unreadable schema block, then it shall exit 2 (input/usage) or 3 (internal) printing a sanitized diagnostic naming `tools/repo-check`, owner (`author` or `repo-check maintainer`), repair and `npm run check:issue` / `npm run check` retest (`D40ff-008`). [property] [environment] | v0.0 |
| REQ-ISS-012 | When an issue triggers `.github/workflows/issues.yml` (`issues: [opened, edited, labeled, unlabeled, milestoned, demilestoned]`), the workflow shall set top-level `permissions: {}`, per-issue `concurrency` (`group: issues-${{ github.event.issue.number }}`, `cancel-in-progress: false`), `ref: main` and `persist-credentials: false` on every checkout, zero `secrets`, `./.github/actions/setup-node`, pinned `gh` via `npm run ci:fetch-tool -- gh` (`REQ-SEC-152`, zero unapproved third-party Actions per `P13` and `.github/tool-pins.json`), and split execution into: Job 1 (`issue-lint`, `permissions: { contents: read }`) invoking `npm run ci:issue-lint` reading strictly `$GITHUB_EVENT_PATH` (zero `${{` inside `run:`, `REQ-BLD-053`, `REQ-SEC-160`, `161`) and emitting strictly bounded (`<= 16 KiB` single-line ASCII JSON, truncating excess findings with count marker if needed and warning `workflow maintainer` to inspect schema bloat and retest via `npm run check`) Job 1 `outputs:` (`result_json`, `should_comment`, `{ schemaVersion: 1, issueNumber, status: "pass"\|"fail", authorClass: "internal"\|"external", findings: [{ ruleId, severity, line, templateId }] }`, zero raw issue text) written to `$GITHUB_OUTPUT` before exiting non-zero (in a step guarded by `if: ${{ !cancelled() }}`, mirroring `.github/workflows/merge.yml`'s `$GITHUB_OUTPUT` handoff); and Job 2 (`issue-comment`, `if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}`, `permissions: { contents: read, issues: write }`) receiving `result_json` strictly via `env:` and invoking `npm run ci:issue-comment` strictly for internal profiles (`authorClass === "internal"`, zero Job 2 write on external contributor issues so untrusted public traffic cannot trigger comment spam), re-validating the Job 1 JSON schema, rendering comment text strictly from static rule templates with neutralized `@` mentions and zero raw issue text, and updating any existing `<!-- viewsesh-issue-lint -->` comment to `status: pass` when violations clear; for emergency rollback, `session commander` may set repo variable `ISSUES_LINT_ENABLED=false` (pausing Job 2 while keeping Job 1 diagnostics) or run `gh workflow disable issues.yml`, re-enabling after `npm run check` and regression tests pass; if lint or workflow-guard checks fail, then CI or `npm run check` shall fail naming the rule, owner (`author` or `workflow maintainer`), repair and `npm run check:issue` / `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-013 | When `npm run check:issue` or `.github/workflows/issues.yml` validates an existing issue numbered at or below `ISSUE_SCHEMA_CUTOVER` (stored in `REF-0041-05` `issueSchemaCutover` and pinned to the highest issue number at activation), it shall always run unwaivable Step 1 `ISS-P11-001` unconditionally on every title and body edit (never exempted by checkbox-only toggles and never diff-ratcheted so replacing one leak with another at count `1 -> 1` still hard-fails), exempt checkbox-only GitHub Web/Mobile edits (`changes.body.from` differing strictly in `- [ ]` vs `- [x]`) solely from Step 2 structural checks, handle `--mode edit-title` and title-only or metadata-only webhooks (`changes.body?.from === undefined`) without treating prior body as empty (running Step 1 `ISS-P11-001`, `ISS-META-002` on title changes and unwaivable metadata bans `--label rfi`, `--remove-milestone`, `--remove-type`), and on substantive body edits apply a deterministic multiset diff ratchet on Step 2 rules (`count(after, ruleId) > count(before, ruleId)` when `--prior-body-file` or `changes.body.from` is present; offline `--mode edit` without `--prior-body-file` enforces Step 1 `ISS-P11-001` plus `ISS-DUE-001`, `ISS-UPD-001`, `ISS-DEP-001`, `ISS-ANTI-003` and `--label rfi` while reporting pre-existing missing Task H2s as advisory warnings directing `author` to add missing `REQ-ISS-006` sections when editing the legacy body and retest via `npm run check:issue`); if a legacy edit violates an unwaivable rule or increases any Step 2 rule count, then validation shall exit 1 naming the rule, owner (`author`), fix and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-014 | When `npm run audit:issues -- --network [--json]` (`schemaVersion: 1`, `status`, `findings[]` carrying per-finding `issueNumber`, zero raw titles, `P5`) or the dedicated weekly M4 workflow (`.github/workflows/issue-maintenance.yml`, `REQ-PRC-102`, leaving `gates.yml` `REQ-HRN-081` / `checkGatesJob` single-job contract intact; top-level `permissions: {}`, triggers `schedule` + `workflow_dispatch`, job ID `issue-maintenance` with `permissions: { contents: read, issues: write }` and `if: github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'`, checkout `ref: main` + `persist-credentials: false`, zero `secrets`, `./.github/actions/setup-node`, pinned `gh` via `npm run ci:fetch-tool -- gh`, zero AI harness execution) inspects live GitHub issues via GraphQL, it shall paginate with `first: 100` cursors across top-level issues and nested `blockedBy`, `blocking`, `subIssues` and `comments` connections (reporting any truncated page count per `REQ-HRN-071` with owner `repo-check maintainer`, pagination inspection action and `npm run audit:issues -- --network` retest), bound each request at `30 s` with at most `2` retries (failing with owner `session commander`, transient-API retry/triage action and retest on exhaustion), run `O(V + E)` DFS cycle detection capped at `10,000` nodes/edges (reporting cap overflow with owner `repo-check maintainer`, backlog-triage/bound-review action and retest), never echo raw untrusted issue titles (`P10`), and check: open issues lacking `--type` or valid milestone (`{v0.0, v0.1, v0.2}`), open issues blocked by closed issues, dependency cycles, children blocked by their own parent, milestone inversions (`v0.0 < v0.1 < v0.2`), closed parents with open children, non-null `milestone.dueOn`, retirable `quarantined`/`superseded` holds whose blockers closed, stale `docs/plans/` anchors (`docs/plans/<n>-*.md` outside `completed/` whose `#<n>` is `CLOSED`, or open issues linking nonexistent `docs/plans/` paths), stray open `--label rfi` issues, and `<!-- viewsesh-issue-lint -->` `status: fail` comments with `now - updatedAt > 7 days`; if any invariant fails, then `audit:issues` shall exit 1 (and M4 shall open or update `"Repository maintenance due"`) naming each issue number, invariant, owner (`session commander`), repair and `npm run audit:issues -- --network` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-015 | Before enabling `RFC-0041` and `RFC-0042` enforcement, core `#425` implementation ahead of `#426` shall deliver seven verified codebase prerequisites (`D2ffd-006`): (1) narrow both `tools/repo-settings/src/schema.ts` (`DENY_MCP_RE`) and `tools/repo-check/src/harness-permissions.ts` (`RELEASE_ACTION_DENY_PATTERNS`) via one shared exact-anchored four-tool allow-list (`mcp__github__create_pull_request`, `mcp__github__update_pull_request`, `mcp__github__create_issue`, `mcp__github__update_issue`, plus `Mcp(github:...)` strictly in `.cursor/cli.json` per `REQ-HRN-171`, rejecting wildcards and release/admin/read tools); (2) update `tools/repo-check/src/workflows.ts` (`allowIssues` for `issues.yml` job `issue-comment` and `issue-maintenance.yml` job `issue-maintenance`, `CONTRACT_SCRIPTS` for `check:issue`/`audit:issues`/`issues:sync`/`issue:view`/`ci:issue-lint`/`ci:issue-comment`, `checkIssuesWorkflow` and `checkIssueMaintenanceWorkflow`) plus wire `VIEWSESH_HOOK_LOG_DIR` into `tools/repo-check/src/test-isolation.ts`; (3) add `automated`, `superseded` and `quarantined` (omitting `rfi`) to `.github/settings.json` and `schema.ts` `REQUIRED_LABELS`; (4) upgrade all three live alert producers and `#147`: `tools/harness-eval/src/status.ts` (cursor pagination removing `--limit 200` + `REQ-HRN-071` truncation reporting, `-f type=Task` and typed integer `-F milestone=<num>` resolved via REST lookup from `REF-0041-05` `activeOperationalMilestone`, label `harness-eval`, backfill `#147`), `tools/agent-gates/src/review.ts` (cursor pagination removing `--limit 200` + `REQ-HRN-071` truncation reporting, `--type Task`, `--label automated`, `--milestone <activeOperationalMilestone>` and temp `--body-file`) and `.github/workflows/platforms.yml` (`--type Task`, `--label automated`, `--milestone <activeOperationalMilestone>`, temp `--body-file`, structured `REQ-ISS-010(3)` body with node-computed 7-day ISO `Due date: YYYY-MM-DD`, deterministic `activeOperationalMilestone` env resolution loaded from `REF-0041-05` at repo root with env-override support compatible with `tools/repo-check/test/report-failure.test.ts`'s isolated temp `cwd`, and `report-failure.test.ts` update); (5) share the single unified linear `O(n)` `countSentences()` helper (`RFC-0040` `REQ-GOV-051`/`070`, `D1062-005`) canonically hosted in acyclic leaf `tools/governance/src/decisions.ts` across `decisions.ts`, `issue-lint.ts` and `tools/repo-check/src/progress.ts` (if `#425` lands ahead of `#424`'s `tools/trace/` rename, stage the identical linear `O(n)` helper in `tools/repo-check/` and relocate it into `tools/governance/` during `#424` Milestone 2); (6) ship plain-Node `npm run issue:view -- <n> [--json]` (resolving `gh 2.108.0` non-TTY `--comments` empty-stdout bug, S10; `schemaVersion: 1`, exit codes `0` ok / `2` usage / `3` API error, `256 KiB` body / `64 KiB` per-comment / `100`-comment / `256`-char dependency-title caps with `REQ-HRN-071` truncation counts directing `caller` to inspect counts via `--json` or GitHub Web and retest via `npm run issue:view -- <n> --json`, `RFC-0004` T8 ANSI/C0/C1/bidi sanitization across body, comments and native dependency titles, per-invocation random-nonce untrusted-data fence delimiters escaping any matching nonce inside content, and `REQ-PRC-097` trust banners on both issue author and every comment author); and (7) upon RFC acceptance, register section-sliced `rfcs/0041-github-issue-governance.md#Requirements` in `agents/rules/build.md` and `rfcs/0042-hook-issue-preflight.md#Requirements` in `agents/rules/harness.md` (`REQ-HRN-069`, within `REQ-HRN-294` `code-agent` budget; completed at acceptance under `D1062-003`/`004`); if any prerequisite fails `npm run check`, `npm run agents:sync -- --check` or `npm run repo:settings -- --check`, then validation exits non-zero naming the module, owner (`implementer`), fix and `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-016 | Superseded by REQ-ISS-018 (v1.11). The repository shall author `agents/skills/issue-writer/SKILL.md`, `agents/prompts/issue-writer.md` and `agents/profiles/issue-writer.md` once in `agents/` referencing `0041-github-issue-governance-reference.md` without duplicating schema tables (`P17`), guiding agents through the six-step workflow (establish permanent IDs, draft from supplement with non-default proof bars and zero boilerplate criteria, anti-pattern check, `npm run check:issue`, `gh issue create --body-file` with native metadata, `npm run issue:view` check) with explicit read + scratch-write + shell tool allow-list, and sync native artifacts via `npm run agents:sync` in two milestones resolving `#425 -> #426 -> #431` cleanly (`D8efc-003`, `D8efc-004`): **core `#425` rollout** (unblocks `#426`) syncs `.claude/skills/issue-writer/SKILL.md`, `.agents/skills/issue-writer/SKILL.md`, `.claude/agents/issue-writer.md`, `.agents/agents/issue-writer.md`, `.cursor/agents/issue-writer.md` and `.codex/agents/issue-writer.toml` plus OpenCode `opencode.jsonc` instructions baseline; **`#431` five-harness completion** (coordinated with `#431` / `Proposed` `RFC-0039` as a non-normative pointer, `F-ISS-004` stays `failing` per `P8` until complete) adds OpenCode native agent generation in `tools/agent-sync/src/sync.ts`; all artifacts stay within `REQ-HRN-252`, superseded `REQ-HRN-254` (`360,000`-char `issue-writer` profile budget), `REQ-HRN-276` (`24,000`-byte Antigravity cap), `REQ-HRN-289` (`36,000`-char always-loaded budget) and `REQ-HRN-067` instruction lint; if sync drift, lint failure or budget overflow occurs, then `npm run check` shall exit non-zero naming the file, owner (`author`), repair (`npm run agents:sync` followed by `npm run check`) and retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-017 | The repository shall ship and schedule `RFC-0014` behavioral evaluation cases under `tools/harness-eval/cases/` (`REQ-HRN-220`) targeting registered issue-governance `ruleId`s (`ISS-1` to `ISS-5` added to existing `AREA_RULES` file `agents/rules/build.md` within `REQ-HRN-049` and `REQ-HRN-294`, satisfying `sync.ts` `REQ-HRN-051`/`REQ-HRN-280`) with paired `shouldApply: true` and `shouldApply: false` cases (`REQ-HRN-221`), proving (`pass^3 = 1`, `REQ-HRN-236`) that prompting `"file a gh issue"` produces a compliant `Task` passing `npm run check:issue` via `--body-file` with native metadata and zero anti-patterns alongside negative controls blocking all five anti-patterns, `--label rfi`, inline `--body` and `P11` leaks (`D8efc-003`, `D8efc-004`, `Df9cf-055`), running strictly in offline isolation (`REQ-HRN-231`: disposable git checkout, temp `HOME`, empty `GH_CONFIG_DIR`, stripped `GH_TOKEN`/`GITHUB_TOKEN`, `GH_HOST=offline.invalid`, `GH_NO_UPDATE_NOTIFIER=1`, local non-network recording stub `gh` prepended on `PATH`, a relative-only `gh` per-case allow-list forbidding absolute `gh` paths to block macOS Keychain bypasses, zero live GitHub MCP credentials and a zero-network negative assertion so evaluations never create live public GitHub issues); **core `#425` rollout** executes across the three harnesses currently supported by `tools/harness-eval/`, and **`#431` five-harness completion** enrolls Codex and OpenCode (separating CLI/TUI and Desktop per `D2882-024`, keeping `F-ISS-004` `failing` until all five pass under `P8`); if a scheduled evaluation fails, then `status.ts` shall open or update an outcome alert assigning owner `session commander` with Accepted `RFC-0014` deadlines (`7` days for `regression`, `worse-than-base` and `model-judged-failing`; `14` days strictly for `below-target` under `REQ-HRN-247`, `D7141-152`, `D65ce-055`) to repair the skill, prompt or hook and rerun `npm run harness:eval` (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-018 | The repository shall author `agents/skills/issue-writer/SKILL.md`, `agents/prompts/issue-writer.md` and `agents/profiles/issue-writer.md` once in `agents/` referencing `0041-github-issue-governance-reference.md` without duplicating schema tables (`P17`), guiding agents through the six-step workflow (establish permanent IDs, draft from supplement with non-default proof bars and zero boilerplate criteria, anti-pattern check, `npm run check:issue`, `gh issue create --body-file` with native metadata, `npm run issue:view` check) within the write boundary that `RFC-0005` `REQ-HRN-187` gives `issue-writer` and the tool grant of `REQ-AGT-003` of RFC-0044, and sync native artifacts via `npm run agents:sync` (`D8efc-003`, `D8efc-004`): `.claude/skills/issue-writer/SKILL.md`, `.agents/skills/issue-writer/SKILL.md`, `.claude/agents/issue-writer.md`, `.agents/agents/issue-writer.md`, `.cursor/agents/issue-writer.md` and `.codex/agents/issue-writer.toml` plus OpenCode `opencode.jsonc` instructions baseline (the core `#425` rollout) and the `issue-writer` definitions that `REQ-AGT-001` of that RFC adds (`#475`), while `F-ISS-004` stays `failing` per `P8` until the **`#431` five-harness completion** of `REQ-ISS-017` (coordinated with `#431` / `Proposed` `RFC-0039` as a non-normative pointer); all artifacts stay within `REQ-HRN-252`, `REQ-HRN-276` (`24,000`-byte Antigravity cap), `REQ-HRN-289` (`36,000`-char always-loaded budget) and `REQ-HRN-067` instruction lint, and the `360,000`-char `issue-writer` profile budget is a soft budget under `REQ-HRN-294`, whose overflow is recorded without failing; if sync drift or lint failure occurs, then `npm run check` shall exit non-zero naming the file, owner (`author`), repair (`npm run agents:sync` followed by `npm run check`) and retest (`D40ff-008`), and if a `REQ-HRN-252`, `REQ-HRN-276` or `REQ-HRN-289` overflow occurs, then `npm run check` shall exit non-zero naming the file and the governing row, with owner (`author`), repair (the remediation `npm run agents:sync` prints for that row: trim the profile body or move detail into its governing RFC for `REQ-HRN-252`; move detail into an area rule under `agents/rules/` or an RFC for `REQ-HRN-276`; move single-area detail into its area rule, trim prose in the counted files or record a justified budget-increase decision for `REQ-HRN-289`) and retest (`npm run agents:sync -- --check` followed by `npm run check`), while a `REQ-HRN-294` total above its context-window bound fails with the owner, remediation and rerun that `REQ-HRN-294` states. [example] [environment] | v0.0 |

## Design

### Canonical schema and web-form generation (`REQ-ISS-001` to `003`)

[0041-github-issue-governance-reference.md](../docs/engineering/rfcs/0041-github-issue-governance-reference.md)
holds the single canonical schema across five addressable sections
(`REF-0041-01` to `REF-0041-05`) (S4). Keeping the canonical schema in a
`reference` companion supplement complies with `RFC-0000` `REQ-GOV-017`'s
closed six-kind taxonomy while keeping this RFC lean (`D8326-003`, `D8326-004`)
(S9).

`npm run issues:sync` parses the complete JSON definition in `REF-0041-02`,
serializes YAML via already-pinned `yaml` (`tools/repo-check/package.json`,
zero new dependencies per `P13` and `D7141-136`), validates all four outputs in
memory before writing, stages each file in the target directory with
`flag: 'wx'` (`finally` unlink and bounded Windows `EPERM`/`EBUSY` rename retry
matching `RFC-0040` `REQ-GOV-075`, with mid-batch crash recovery via
`npm run issues:sync` or `git checkout -- .github/ISSUE_TEMPLATE/`), and writes
deterministic LF-only YAML files carrying a generated-file header comment
strictly for the three public web forms plus `config.yml` (`FIG-0041-01`,
`D2ffd-006`, `D1062-005`) (S5, S4), marked `linguist-generated=true` in
`.gitattributes`:

- `.github/ISSUE_TEMPLATE/bug_report.yml` (`type: Bug`, `labels: ["bug"]`,
  `P11` warning markdown + all 8 existing contributor inputs).
- `.github/ISSUE_TEMPLATE/feature_request.yml` (`type: Feature`,
  `labels: ["enhancement"]`, `P11` warning markdown + 4 inputs dropping the
  internal `"Does this need an RFC?"` dropdown).
- `.github/ISSUE_TEMPLATE/harness_support.yml` (`type: Feature`,
  `labels: ["enhancement"]`, `P11` warning markdown + all 8 existing inputs).
- `.github/ISSUE_TEMPLATE/config.yml` (`blank_issues_enabled: false`, security
  policy contact link).

Internal `Task` issues stay off `.github/ISSUE_TEMPLATE/` and are authored via
`gh issue create --type Task --body-file <file>` (`D2ffd-006`). External
contributors never see internal agent fields on GitHub's web picker
(`D2ffd-005`), and maintainer submissions via the three public web forms match
Profile 2 (`REQ-ISS-003`, `ISS-WEB-001`) without false `Task`-schema
rejections.

### Shared ordered preprocessing and lifecycle (`REQ-ISS-004` to `010`)

Every structural, anti-pattern, dependency and waiver check in `issue-lint.ts`
runs one shared two-step preprocessor preserving 1-based raw line numbers:

1. **Step 1 (Universal `ISS-P11-001`):** Normalize `\r\n` to `\n` and run the
   shared zero-dependency `P11` helper (reusing `corpus-guard.ts` identity,
   home-path and envelope shapes while adding secret, PEM, control and full
   24-code-point `REQ-HRN-108` bidi/zero-width/line-separator checks) over the
   raw title and raw unstripped body across all five profiles so secrets,
   private paths, unmarked transcript envelopes and hidden bidi characters
   inside fenced code blocks (such as `bug_report.yml`'s `render: text`
   field), inline code spans, HTML comments or titles never evade detection.
2. **Step 2 (Internal profiles 3–5 only):** Execute a closed, deterministic
   `O(N)` lexical subset rather than a full CommonMark/GFM block, link or
   autolink AST parser (`D7141-071` scope boundary): replace fenced code blocks
   with empty lines preserving `\n` and 1-based raw line numbers (failing
   closed `ISS-SYN-001` exit 1 on unclosed fences); run one linear pre-index
   pass assigning a monotonic leaf-block `segmentId` (advancing before/after
   blank lines, blockquote blank lines, ATX headings and thematic breaks, on
   blockquote entry/exit transitions, and before list items and block-start
   `^[ ]{0,3}<!--` lines, with stripped-fence blank lines automatically
   advancing `segmentId`) and collecting `{ offset, segmentId }` backtick runs
   into length buckets (`Map<number, { offset: number; segmentId: number }[]>`
   with monotonic per-length cursors); run one strictly `O(N)` worst-case
   single-pass left-to-right lexical scan emitting two 1-based line-aligned
   views simultaneously without re-scanning comment-stripped text (honoring
   CommonMark §2.4 `\\`, `` \` `` and `\<` escapes outside matched code spans
   by emitting verbatim and advancing `pos += 2`; whichever opens first wins:
   `k`-backtick runs advance bucket `k`'s monotonic cursor past `runEnd` in
   amortized `O(1)` time and match `arr[c]` solely when
   `arr[c].segmentId === openSegmentId`, keeping embedded `<!--` and `\`
   literal inside matched spans and leaving unmatched runs literal in both
   views, emitting matched spans verbatim to `commentStripped` and masked with
   spaces preserving `\n` to `codeSpanMasked`; `<!--` outside a matched code
   span treats `<!-->`/`<!--->` as closed empty comments and otherwise consumes
   across any lines to the next `-->` ignoring embedded backticks, extracts
   valid `<!-- issue-lint-allow: ... -->` waivers, fails closed `ISS-SYN-001`
   if unclosed, and emits `""` for single-line comments or
   `"\n".repeat(newlineCount)` for multi-line comments into both views so
   1-based line numbers stay intact, comment-split tokens collapse cleanly in
   `commentStripped`, unmatched backticks flanking a stripped comment never
   coalesce into synthetic code spans, and Step 1 `ISS-P11-001` continues
   scanning raw unstripped bytes unconditionally); consume `codeSpanMasked`
   strictly for `REQ-ISS-007(b)`/`(c)` disclaimer and due-date scans and
   `countSentences()` punctuation counting; and consume `commentStripped`
   (preserving inline-code-span text) for `REQ-ISS-005` character counts,
   `REQ-ISS-006` (headings, permanent anchors and SHA/PR refs),
   `REQ-ISS-007(d)`–`(f)` (preventing backtick bypass of `ISS-ANTI-003`/`004`),
   `REQ-ISS-008`, `REQ-ISS-009` (including optional backticks on hold successor
   `#<n>`) and `REQ-ISS-013`.

Lifecycle transitions (`FIG-0041-02`) obey three deterministic rules:

1. **Living-body SSOT:** Routine status updates go in `gh issue comment`. Scope,
   specification or definition-of-done changes rewrite the issue body cleanly in
   place via `gh issue edit <n> --body-file <file>` followed by a brief comment
   recording what changed and why (`D*`, `#<pr>`, commit SHA). Chronological
   session-update headings inside the body are hard-banned.
2. **Immediate close vs hold state (`superseded` / `quarantined`):** Close a
   subsumed issue immediately (`state_reason: not_planned`, comment citing
   `#<successor>` and `D*`) when all three hold: (a) zero active
   `docs/plans/<n>-*.md` files outside `completed/`, (b) zero open child
   sub-issues, and (c) zero active quarantine/audit registers anchored to it.
   Otherwise keep it open with `--label superseded` or `--label quarantined`,
   native `--blocked-by <successor>`, and the mandatory hold blockquote as the
   first non-empty block after `Condensed:` (`EX-0041-02`).
3. **Native dependency graph:** `--blocked-by`, `--blocking` and `--parent` are
   the sole dependency graph (`P17`). Child milestones stay at or earlier than
   their parent (`v0.0 <= v0.1 <= v0.2`), and blocker milestones stay at or
   earlier than the blocked issue. Non-blocking relationships (`Coordinates
   with:`, `Separate scope:`) live inside `## Specifications and features`.

The closed four-producer automated operational alert carve-out (`REF-0041-04`)
keeps `status.ts`, `review.ts`, `platforms.yml` and weekly M4
(`.github/workflows/issue-maintenance.yml`) machine-parsed bodies working
across both `github-actions[bot]`/`viewsesh-bot[bot]` CI runs and local
maintainer `launchd` runs (`is_bot === false`) by matching exact author +
producer label + title prefix and reading `"activeOperationalMilestone"` once
from `REF-0041-05` (`D2ffd-006`).

### Shared linter, prerequisites and amendments (`REQ-ISS-011` to `015`)

`tools/repo-check/src/issue-lint.ts` implements one deterministic engine
loading `REF-0041-02` and `REF-0041-05` (`FIG-0041-01`) with both human
`Found:`/`Fix:`/`Retest:` output and programmatic `--json` output
(`schemaVersion: 1`, `status`, typed `findings[]` elements, `P5`), invoked by:

- Local CLI: `npm run check:issue -- --mode create --body-file <file>`
  `--type Task --milestone v0.0 --title "..." [--json]`
- Local agent `PreToolUse` hook: [RFC-0042](0042-hook-issue-preflight.md)
  calling `issue-lint.ts` via `process.execPath` (`argv` array, zero subshell,
  piping validated body buffer via `--body-file -`)
- GitHub Actions: `.github/workflows/issues.yml` (`npm run ci:issue-lint` ->
  bounded `<= 16 KiB` Job 1 `outputs:` -> gated `npm run ci:issue-comment`
  receiving payload via `env:`, zero new Action dependencies per `P13`)
- Repo-wide and weekly M4 audit: offline `npm run audit:issues` in
  `npm run check`; `npm run audit:issues -- --network [--json]` on demand and
  in `.github/workflows/issue-maintenance.yml` (guarded by
  `checkIssueMaintenanceWorkflow`)

Acyclic workspace module homes (`RFC-0008` `REQ-BLD-003`, `RFC-0040`
`REQ-GOV-070`, `D1062-005`): `tools/repo-check/src/issue-lint.ts` stays
strictly zero-`yaml` (loading `REF-0041-02`/`05` JSON blocks in plain Node
without importing `yaml@2.9.1`) and never imports from `tools/agent-hooks/`.
The shared zero-dependency `P11` detector/redactor helper (reused by
`corpus-guard.ts`, `issue-lint.ts` and `issue-preflight`) and the unified
linear `O(n)` `countSentences()` helper reside canonically in acyclic leaf
`tools/governance/src/` (if `#425` lands ahead of `#424` Milestone 2, stage
unidirectionally in `tools/repo-check/src/` with zero `repo-check ->
agent-hooks` imports and relocate into `tools/governance/src/` during `#424`
Milestone 2). `tools/repo-settings/src/schema.ts` is the sole canonical owner
of the exact-anchored four-tool GitHub MCP allow-list imported by
`tools/repo-check/src/harness-permissions.ts`, preserving a cycle-free DAG.

Companion narrow amendments to Accepted RFCs (sequencing gate — owner:
`session commander`; trigger: land the coordinated `#425` six-RFC narrow
companion amendment PR before or atomically with `#425` code PRs touching
`schema.ts`, `harness-permissions.ts`, `workflows.ts` or
`issue-maintenance.yml`, resolving active `REQ-HRN-080` and `REQ-PRC-102`
overlap ahead of code cutover while `D2ffd-006` governs interim `P19` overlap
per `REQ-PRC-019`):

- `RFC-0004` (`T14`–`T16`): cover `issues.yml`, `issue:view` and
  `issue-preflight` threat rows.
- `RFC-0005` (`REQ-HRN-080`, `172`): widen the MCP single-path deny carve-out
  from PR mutations to the shared four-tool PR + issue allow-list
  (section-sliced `RFC-0041#Requirements` in `agents/rules/build.md` and
  `RFC-0042#Requirements` in `agents/rules/harness.md` per `REQ-HRN-069` /
  `REQ-ISS-015(7)` already completed at acceptance under `D1062-003`/`004`).
- `RFC-0008` (`REQ-BLD-116`, CI workflows): align `workflows.ts` `allowIssues`,
  `CONTRACT_SCRIPTS`, `issues.yml` and `issue-maintenance.yml`.
- `RFC-0014`: register `tools/harness-eval/cases/` issue-governance cases
  (`ISS-1`–`ISS-5` in `agents/rules/build.md`) and `#431` five-harness runner
  enrollment.
- `RFC-0015` (`REQ-PRC-095`, `101`, `102`) and `RFC-0016` (maintenance item
  19): retire standalone `rfi`-issue clauses per `D2ffd-006`.

### Five-harness rollout and evaluations (`REQ-ISS-017`, `018`)

To prevent a circular `#425 -> #426 -> #431 -> #425` deadlock (`D8efc-003`,
`D8efc-004`, `D2ffd-005`), delivery splits into **core `#425` rollout** (full
4-harness `issue-writer` + OpenCode `opencode.jsonc` instructions baseline +
3-harness `tools/harness-eval/cases/` runs, unblocking `#426`) and **`#431`
five-harness completion** (coordinated with `#431` / `Proposed` `RFC-0039` as a
non-normative pointer: Codex/OpenCode `harness-eval` enrollment, keeping
`F-ISS-004` `failing` in `docs/features.json` until all five harnesses pass
under `P8`). OpenCode native agent generation, first part of that completion,
arrives with `#475` under `REQ-AGT-001` of RFC-0044 (`REQ-ISS-018`).
*Core `#425` closure and
native-blocker handoff:* upon core `#425` delivery completion (owner:
`session commander`), either close `#425` and archive
`docs/plans/425-github-issue-governance.md` to `docs/plans/completed/` while
`#431` tracks five-harness promotion of `F-ISS-004`, `F-HOK-601` and
`F-HOK-602`, or explicitly clear `#425`'s native `--blocking 426` link so
`#426` unblocks cleanly without triggering `REQ-ISS-014` closed-blocker or
stale-plan alerts.

## Alternatives

- **Do Nothing (keep hand-maintained `.github/ISSUE_TEMPLATE/*.yml` and prose
  guidance only):** Rejected; the 2026-12-27 204-issue corpus audit proved
  `9.05x` recent Task length expansion, `34/112` `"No due date"` footers,
  48-hour prose-vs-native blocker drift and `69/112` shorthand leaks (S3).
- **Expose `Task` as a fourth public `.github/ISSUE_TEMPLATE/task.yml` web
  form:** Rejected (`D2ffd-006`); clutters public contributor intake with
  internal agent metadata fields.
- **Retain a dedicated `--label rfi` GitHub issue profile:** Rejected
  (`D2ffd-006`); `0/204` live issues used `rfi` and open questions resolve in
  session before filing tasks.
- **Hard-fail total body length at `> 5,000` chars:** Rejected (`D2ffd-006`,
  `D40ff-011`); advisory warnings at `> 3,000` and `> 5,000` chars guide
  decomposition without blocking dense umbrella tasks.
- **Bulk-rewrite all 112 open legacy tasks instead of `ISSUE_SCHEMA_CUTOVER`:**
  Rejected; mass automated edits would create 112 noisy notification emails and
  risk losing historical context, whereas the diff ratchet stops new drift
  immediately while cleaning touched issues incrementally.
- **Exempt operational alerts via `author.is_bot` alone:** Rejected; local Mac
  `launchd` runs (`#147`, `#150`) execute under the maintainer's non-bot login.
- **Concrete drawbacks and reversal triggers:** (1) Maintaining one canonical
  supplement + `npm run issues:sync` adds one sync step on form edits; revisit
  only if GitHub form syntax diverges across `> 5` forms. (2) Banning prose
  `Blocked by:` lines reduces raw `gh issue view <n>` readability; mitigated by
  shipping `npm run issue:view -- <n>` in `REQ-ISS-015` (S10), and revisit only
  if `issue:view` fails to resolve native links on `>= 2` supported OSes after
  30 days. (3) Permitting `###` subheadings inside `## Scope` could reintroduce
  mini-PRDs; revisit if `> 20%` of post-cutover tasks exceed `5,000` chars over
  30 days.

## Security and privacy

- **Untrusted issue input (`P10`, `REQ-PRC-097`, `RFC-0004` T14):** External
  GitHub users can open and comment on public issues.
  `.github/workflows/issues.yml` separates a secret-free read-only lint job
  (reading `$GITHUB_EVENT_PATH`, zero `${{` in `run:`, `REQ-BLD-053`,
  `REQ-SEC-160`, `161`, passing strictly bounded `<= 16 KiB` JSON via Job 1
  `outputs:` with zero unapproved Actions) from a gated comment job
  (`issues: write` restricted strictly to internal profiles, re-validating
  `env:` JSON and rendering static templates with zero raw text and neutralized
  `@` mentions). `npm run issue:view -- <n>` strips T8
  control/ANSI/bidi sequences across body, comments and native dependency
  titles, wraps untrusted text inside per-invocation random-nonce delimiters
  escaping any matching nonce inside content, and labels both issue-author and
  per-comment trust per `REQ-PRC-097`.
- **Public repository hygiene (`P11`, `RFC-0004` T8, T15):** Step 1
  `ISS-P11-001` scans raw titles and unstripped bodies unconditionally (never
  skipping fences, code spans, HTML comments or legacy checkbox toggles) with
  zero-echo diagnostics.
- **Residual risks (tracked with owner and revisit trigger):**
  1. *External contributor post-creation `P11` window and silent triage:*
     External issues are scanned only after GitHub creation, and Job 2 stays
     disabled on external issues to prevent public comment-spam abuse; leaked
     external data relies on Job 1 maintainer triage (`REQ-PRC-097`). Owner:
     `maintainer`; revisit trigger: `>= 2` external `P11` leaks requiring
     manual triage in 90 days (evaluate adding one static zero-echo web-edit
     redaction notice).
  2. *Shared maintainer `gh` login (`D7141-084`):* Actions cannot distinguish
     manual human CLI issues from agent issues omitting `Agent-Session:`; local
     `RFC-0042` `issue-preflight` closes this gap until a scoped agent token
     ships. Owner: `session commander`; trigger: scoped agent-token migration
     (`D7141-084`, tracked outside `#425`).
  3. *`0041-github-issue-governance-reference.md` review boundary:* Companion
     supplements under `docs/engineering/rfcs/` sit outside
     `COMPLIANCE_TRIGGER_PREFIXES` (`D8326-014`) and `REQ-GOV-025`; mitigated
     because `REF-0041-02` edits trigger `issues:sync -- --check` (forcing
     matching `.github/ISSUE_TEMPLATE/*.yml` diffs under `code-reviewer`) while
     `REF-0041-05` edits are guarded by `tools/repo-check/test/` contract tests
     and `doc-reviewer`. Owner: `session commander`; revisit trigger: if an
     unreviewed `-reference.md` edit alters lint behavior, add
     `0041-github-issue-governance-reference.md` to
     `COMPLIANCE_TRIGGER_PREFIXES`.

## Test plan

Requirements map to four feature groups (`F-ISS-001` to `F-ISS-004`, marked
`failing` in `docs/features.json` pending implementation and proof under `P8`,
tracked in `#425`). Detailed offline `environment:` tests, live qualification
boundaries (`## Environment evidence`, `D65ce-038`), unit, property and
behavioral cases plus negative controls live in
[0041-github-issue-governance-test-plan.md](../docs/engineering/rfcs/0041-github-issue-governance-test-plan.md)
(`TC-0041-01` and `TC-0041-02`).

## Unresolved questions

None. All `#425` schema, web-form, `rfi`-retirement, body-length, rollout and
prerequisite design choices are settled in `D2ffd-004` through `D2ffd-006` and
`D8efc-003` through `D8efc-004` (S4).

## Supplements

- [0041-github-issue-governance-reference.md](../docs/engineering/rfcs/0041-github-issue-governance-reference.md):
  canonical web-form catalog (`REF-0041-01`), complete machine-readable
  web-form schema (`REF-0041-02`), internal `Task` template (`REF-0041-03`),
  four-producer automated-alert registry (`REF-0041-04`), and machine-readable
  `issueLintSchema` catalog and prerequisites (`REF-0041-05`).
- [0041-github-issue-governance-diagrams.md](../docs/engineering/rfcs/0041-github-issue-governance-diagrams.md):
  single-source generation and shared-lint architecture (`FIG-0041-01`) and
  issue lifecycle and native dependency state machine (`FIG-0041-02`).
- [0041-github-issue-governance-examples.md](../docs/engineering/rfcs/0041-github-issue-governance-examples.md):
  compliant standalone and `rfc`/child `Task` examples (`EX-0041-01`),
  quarantined/superseded hold example (`EX-0041-02`), and anti-pattern negative
  examples (`EX-0041-03`).
- [0041-github-issue-governance-test-plan.md](../docs/engineering/rfcs/0041-github-issue-governance-test-plan.md):
  environment verification and live qualification catalog (`TC-0041-01`) and
  unit, property and behavioral verification matrix (`TC-0041-02`).
- [0041-github-issue-governance-history.md](../docs/engineering/rfcs/0041-github-issue-governance-history.md):
  archived `Versions:` entries (`v1.0` to `v1.8`, `REQ-GOV-016`).

## Sources

- S1: `rfcs/0015-agentic-development.md` at `88ce4833` (`REQ-PRC-019`, `082`,
  `095` to `102`, `105` to `106`, `133`; Work queue, progress citations and
  plans).
- S2: `rfcs/0016-change-delivery-lifecycle.md` at `88ce4833` (v1.7).
- S3: Tracked empirical 204-issue corpus audit (`2026-12-27`, UTC time: unknown
  — not recorded in source audit log per `RFC-0021` `REQ-DOC-002`;
  `gh api graphql -H "GraphQL-Features: sub_issues,issue_types"` over
  `nobul-tech/viewsesh`) recorded in `docs/plans/425-github-issue-governance.md`
  at `9ae8974d`.
- S4: `docs/decisions.md` (v1.78, `9ae8974d` plus `D1062-003`, `D1062-005`:
  `D40ff-008`, `011`, `D65ce-014`, `015`, `038`, `044`, `045`, `048`, `055`,
  `D7141-071`, `084`, `136`, `152`, `D2882-024`, `Df9cf-055`, `D8326-003`,
  `004`, `013`, `014`, `023`, `024`, `D8efc-003`, `004`, `D2ffd-001`, `004` to
  `006`, `D1062-001`, `D1062-003`, `D1062-005`) and
  `docs/design-principles.md` v1.70 (`9ae8974d` plus `P12` update).
- S5: `.github/ISSUE_TEMPLATE/{bug_report,feature_request,harness_support,config}.yml`,
  `.github/settings.json`, `.github/bot-authors.json`, `.github/tool-pins.json`
  and `.gitleaks.toml` at `ea587bde`.
- S6: `tools/repo-settings/src/schema.ts`,
  `tools/repo-check/src/{harness-permissions,workflows,tool-pins,test-isolation,progress}.ts`,
  `tools/repo-check/test/report-failure.test.ts`,
  `tools/agent-sync/src/sync.ts`,
  `tools/harness-eval/src/{eval,status}.ts`, `tools/agent-gates/src/review.ts`,
  `tools/agent-hooks/src/{corpus-guard,attest/bounded-read}.ts`,
  `tools/features/src/features-check.ts` and
  `.github/workflows/{platforms,merge}.yml` at `ea587bde`.
- S7: GitHub issue `#425` (`gh issue view 425 --json number,title,body`),
  2026-12-28T03:11:35Z.
- S8: `rfcs/README.md` at `ea587bde`, Requirement ID ranges.
- S9: `rfcs/0000-rfc-process.md` (v1.6, `REQ-GOV-016` to `026`),
  `rfcs/0004-threat-model.md`, `rfcs/0005-agent-harness.md`,
  `rfcs/0007-agent-attestation.md`, `rfcs/0008-repository-build-release.md`,
  `rfcs/0014-harness-evaluation.md` and
  `rfcs/0021-developer-experience-and-releases.md` at `88ce4833`.
- S10: `gh --version` (`gh version 2.108.0 (2026-12-16)`), `gh issue create
  --help`, `gh issue edit --help` (2026-12-28T03:11:35Z) and
  `gh issue view 425 --repo nobul-tech/viewsesh --comments | wc -c` (`0` bytes,
  2026-12-28T04:47:35Z).
