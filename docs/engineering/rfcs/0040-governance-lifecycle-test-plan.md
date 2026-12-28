# RFC-0040 Test plan: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

Verification catalog for failing feature `F-GOV-003` (`#424`, `P8`).

## TC-0040-01

Environment tests for RFC-0040 (`REQ-GOV-*` `[environment]` rows), named
`<ID> environment: <where it runs>` (`RFC-0000` "Proof tags", `RFC-0008
REQ-BLD-200`) and run in disposable repositories with temporary `HOME` and
stripped `GIT_*` across Apple-silicon macOS, Windows 11 and Ubuntu LTS.

| Environment test | Proves |
| --- | --- |
| `REQ-GOV-063 environment:` run `npm run ci:doc-review -- --range <base>..<head>` in disposable repositories with real `git diff` over YAML frontmatter edits (`status:`, `accepted_by:`, `requires:`, `target:`), `\| REQ-* \|` row edits, file add/delete/retype, and mechanical typo edits; verify fail-closed rejection on disqualified diffs or absent `--range` and exit 0 on genuine mechanical edits | REQ-GOV-063 |
| `REQ-GOV-064 environment:` run `npm run --silent rfc --` as a real subprocess over migrated YAML-frontmatter RFCs and supplements (`--header`, `--full`, `--toc`, `--section TC-0040-01`, `--list`, `--query --status=Accepted --req-area=GOV --json`), verifying byte-exact slices, `TC-` discovery, safe fallback on malformed frontmatter, and nonzero stderr guidance on invalid args | REQ-GOV-064 |
| `REQ-GOV-065 environment:` run the frontmatter migration codemod in a disposable copy of the live repository (`TST-7`), asserting exact SHA-256 parity from `## Summary` to EOF on every RFC plus passing `npm run governance:sync -- --check` and `npm run lint:md` | REQ-GOV-065 |
| `REQ-GOV-070 environment:` run `npm run check` and Linux PR CI steps after renaming `tools/trace/` to `tools/governance/`, verifying `governance:sync -- --check` executes ahead of `agents:sync -- --check`, zero stale `tools/trace/` imports remain, and `agents:sync` compiles zero RFC summaries | REQ-GOV-070 |
| `REQ-GOV-075 environment:` run `npm run governance:sync` and `--check` as real CLI subprocesses against writable, read-only and invalid fixtures, verifying atomic temp-plus-rename writes, untouched files on error or `--check`, and exit codes `0`, `1`, `2` and `3` | REQ-GOV-075 |
| `REQ-GOV-080 environment:` run `npm run check:refs -- <file>`, `--staged`, `--diff <base>..<head>` and `npm run audit:refs` as real subprocesses in disposable repositories on macOS, Windows (CRLF/paths) and Linux, verifying binary/oversized skipping, symlink escape rejection and exit codes `0`, `1`, `2`, `3` | REQ-GOV-080 |
| `REQ-GOV-090 environment:` run `npm run pr:preflight` and `ci:pr-metadata -- --range` in disposable repositories over PRs touching `docs/decisions.md`, `rfcs/*.md` and `docs/features.json`, verifying conditional `## Decision rollout` (including `None — <reason>`), stale-index blocking and targeted `check:refs --diff` enforcement | REQ-GOV-090 |
| `REQ-GOV-092 environment:` run `tools/ci/src/governance-diff.ts` over disposable repositories testing all seven edge cases: paired `D`+`A` file moves, deleted decision rows, `superseded_by`-only legacy backfills, atomic multi-entity PRs, shallow clones (`--depth 1`, exit 3), allow-listed bot PRs and Draft PR events | REQ-GOV-092 |
| `REQ-GOV-093 environment:` run `npm run agents:sync -- --check` and `npm run audit:refs` after Stage 2 guidance updates across all five `v0.0` harness trees (Claude Code, Cursor, Antigravity, Codex, OpenCode), verifying zero `357-*.csv` guidance and synchronized command pointers | REQ-GOV-093 |

## TC-0040-02

Unit, property, integration and negative-control verification matrix covering
all 32 requirements of RFC-0040.

| Layer and negative controls | Proves |
| --- | --- |
| Unit (`tools/agent-sync`, `tools/repo-check`): standalone `docs/design-principles.md` passes within 24,000 bytes; negative controls: 24,001-byte `.agents/rules/design-principles.md` fails `agents:sync -- --check`, and a nonexistent or superseded `D*` citation fails `check:refs` | REQ-GOV-050 |
| Property (`REQ-GOV-051 property:` over generated decision logs): valid post-`D8efc-001` rows with 1–3 sentence rationale and valid single `superseded_by` plus grandfathered blank legacy rows pass; negative controls: missing/placeholder/4-sentence rationale on a new row, partial markers (`partial`), multiple IDs, self-loop, 2-node/3-node cycle and `old.date > new.date` inversion each exit 1 | REQ-GOV-051 |
| Unit (`tools/governance`): upward-only `REQ -> D`, `F -> REQ`, `test -> REQ` graph compiles cleanly with separate evidence stages (`D2882-019`); negative controls: unmapped active Accepted requirement and dangling `D*`/`REQ-*` upward link exit 1 | REQ-GOV-052 |
| Unit (`tools/features`, `tools/repo-check`): all four feature statuses (`passing`, `failing`, `superseded`, `retired`) validate; negative controls: unknown status, `superseded` missing `supersededBy` or listing active unreplaced requirement, and `retired` missing `retiredReason` or active `D*` exit 1 | REQ-GOV-053 |
| Unit (`tools/ci/src/features-diff.ts`, `tools/governance`): extending `failing` features and transitioning obsolete groups to `superseded`/`retired` with `## Test changes` disclosure pass; negative controls: silent feature deletion and unproved additions to a `passing` feature exit 1 | REQ-GOV-054 |
| Unit (`tools/repo-check/src/doc-refs.ts`): repo free of `docs/engineering/357-*.csv` with retained `357-baseline.md` and `357-consolidation-report.md` passes; negative controls: planted `docs/engineering/357-replacements.csv` file or active normative link to `357-*.csv` exits 1 | REQ-GOV-055 |
| Unit (`tools/governance`): post-acceptance amendment PR merge timestamps resolve all eight historical `REQ-GOV-003` endpoints (`#23`, `#34`, `#44`, `#77`); negative control: missing or disputed amendment timestamp exits 1 directing `REQ-GOV-003` escalation | REQ-GOV-056 |
| Property (`REQ-GOV-060 property:` over generated RFC frontmatter fixtures): valid `Proposed`, `Accepted`, `Implemented`, `Rejected` and `Superseded` headers pass; negative controls: `title:`, `decisions:`, `not_for:`, 251-char `description`, Markdown links or `<tag>` in `description`, `accepted_by` on `Proposed`, missing `accepted_date` on `Accepted`, and `version` mismatch with `Versions:` each exit 1 | REQ-GOV-060 |
| Property (`REQ-GOV-061 property:` over generated LF/CRLF YAML strings): quoted/plain strings preserve exact values (`"0040"`, `"1.0"`, `no`, `2026-12-27`) identically on LF and CRLF; negative controls: missing byte-0 `---`, >16,384-byte or >256-line header, duplicate key, unknown key, tab indent, `&anchor`/`*alias`/`!tag`, nested map, unclosed quote, bidi char and invalid UTF-8 each exit 1 | REQ-GOV-061 |
| Unit (`tools/governance`, `tools/repo-check`): integer RFC uniqueness (`0040 == 40`), reciprocal `supersedes`/`superseded_by`, `Accepted` requiring `Proposed` warns while `Accepted` requiring `Rejected`/`Superseded` exits 1, and archived `Rejected`/`Superseded` RFCs downgrade non-structural tightenings to warnings | REQ-GOV-062 |
| Unit (`tools/md-lint/test/pr-review-check.test.ts`): unit diff fixtures confirm legacy `- Status:` and YAML normative keys (`status`, `accepted_by`, `target`, `requires`, `supersedes`, `superseded_by`) disqualify `EXEMPT: mechanical` while non-normative typo fixes pass | REQ-GOV-063 |
| Unit (`tools/governance/test/rfc-reader.test.ts`): YAML compact header rendering, `TC-0040-01` lookup via `--section`, `--list`/`--query` over `rfc-index.json`, and negative controls for malformed frontmatter fallback and unknown `--query` filters | REQ-GOV-064 |
| Unit (`tools/governance/test/frontmatter-codemod.test.ts`): codemod migrates single-line and multi-line `- Authors:` headers preserving body SHA-256 identically; negative control: planted 1-byte body mutation fails parity check | REQ-GOV-065 |
| Unit (`tools/repo-check`, `tools/agent-sync`): verifies `tools/governance/` workspace registration, zero RFC summary logic in `tools/agent-sync/`, and `npm run check` script ordering; negative control: planted `tools/trace/` import or missing `governance:sync -- --check` fails | REQ-GOV-070 |
| Unit (`tools/governance/test/sync.test.ts`): 5-column `rfc-summary.md` renders ascending integer order with all domains (`SEC-*` included) and `—` for zero-REQ RFCs; negative controls: 1,001-char row, 40,001-char file and stale committed summary each exit 1 | REQ-GOV-071 |
| Property (`REQ-GOV-072 property:` over shuffled RFC/link graphs): `rfc-index.json` emits byte-identical sorted JSON (`schemaVersion: 1`, `requirements_by_domain`, `required_by`, zero timestamps); negative control: stale file fails `--check` without writing | REQ-GOV-072 |
| Property (`REQ-GOV-073 property:` over shuffled five-entity graphs): `governance-index.json` compiles deterministic bidirectional edges and separate evidence stages; negative controls: cyclic supersession, dangling ID and drifted file fail `--check` without partial writes | REQ-GOV-073 |
| Unit (`tools/governance/test/sync.test.ts`): `active-decisions.md` includes only active rows without `Source` quotes and prints accurate active/superseded counts; negative controls: included superseded row or drifted file fails `--check` | REQ-GOV-074 |
| Unit (`tools/governance/test/sync.test.ts`): injected write/validation failure leaves existing committed indexes byte-identical and returns exact exit codes (`0`, `1`, `2`, `3`) | REQ-GOV-075 |
| Unit (`tools/governance/test/sync.test.ts`): `rfcs/README.md` parity passes when all RFC rows match frontmatter; negative controls: missing RFC row, stale status and orphaned README row each exit 1 | REQ-GOV-076 |
| Unit (`tools/repo-check/test/doc-refs.test.ts`): CLI flag matrix (`<file...>`, `--staged`, `--diff`, `--strict`, `--json`, `--help`), binary-file skipping with count notice, and >1 MiB / symlink-escape rejections | REQ-GOV-080 |
| Property (`REQ-GOV-081 property:` over generated documents): nonexistent and superseded/retired `D*`, `P*`, `REQ-*`, `F-*`, `RFC-*` citations fail in active files while exempt archives, `docs/decisions.md` `Source`, automatic lineage phrases (`supersedes <ID>`, `folded into <ID>`) and valid waivers pass | REQ-GOV-081 |
| Property (`REQ-GOV-082 property:` over single-line and line-wrapped prose): specific `RFI <id>` and `RFIs <id>` (including `RFI\n7141-82`) exit 1 in active files while generic `"a session RFI"`, `"open RFIs"` and `docs/decisions.md` `Source` cells pass | REQ-GOV-082 |
| Unit (`tools/repo-check/test/doc-refs.test.ts`): broken relative file links, missing supplement H2 anchors (`FIG-`/`EX-`/`REF-`/`TC-`), external URLs ignored, post-`D8efc-001` missing rationale, cyclic `superseded_by`, and `Accepted` RFC requiring `Superseded` RFC each verified with negative controls | REQ-GOV-083 |
| Property (`REQ-GOV-084 property:` over generated shorthand and benign prose): `Option B`, `Wave 5F-5a`, `turn 45`, `Phase 8`, `R434`/`A0815` and `TBD` warn on legacy `audit:refs` and exit 1 on `--diff`/`--strict`; tool-eval `Phase 2`, bare `step 6`, code fences and canonical `docs/research/` paths stay unflagged | REQ-GOV-084 |
| Unit (`tools/repo-check/test/doc-refs.test.ts`): valid same-line and preceding-line `check-refs-allow: <ID> — <reason >= 10 chars>` waivers pass and increment summary count; negative controls: wildcard `*`, 9-char or placeholder `TBD` reason, malformed syntax and stale waiver matching zero findings each exit 1 | REQ-GOV-085 |
| Property (`REQ-GOV-086 property:` over hostile paths and strings with planted home paths, emails and bidi/control chars): every emitted diagnostic includes `Found:`, `Fix:` and `Retest:`, strips unsafe bytes, and matches `--json` (`schemaVersion: 1`) | REQ-GOV-086 |
| Unit (`tools/ci/test/governance-diff.test.ts`): `docs/decisions.md` diff without `## Decision rollout` exits 1; valid section or `None — <reason >= 10 chars>` passes; non-decision PR passes without `## Decision rollout`; stale index exits 1 | REQ-GOV-090 |
| Unit (`tools/ci/test/governance-diff.test.ts`): RFC promotion to `Accepted` without `accepted_by` or non-commander/non-delegated `D*` row exits 1; `Superseded by` naming a Proposed or unknown ID exits 1; authorized acceptance commit passes | REQ-GOV-091 |
| Unit (`tools/ci/test/governance-diff.test.ts`): unit coverage of each of the seven edge cases (paired moves, decision-row deletion hard-fail, legacy `superseded_by` backfill, atomic multi-entity PR, shallow-clone exit 3, bot exemption vs. governance edit, Draft PR parity) | REQ-GOV-092 |
| Unit (`tools/agent-sync/test/sync.test.ts`): five-harness guidance checks verify zero `357-*.csv` instructions and synchronized governance command references across Claude Code, Cursor, Antigravity, Codex and OpenCode outputs | REQ-GOV-093 |
| Unit (`tools/governance`, v0.1): SHA-256 content-fingerprint generation in `governance-index.json` emits advisory suspect-link notice on upstream text mutation without exit 1; negative control: unreadable file exits 3 naming path | REQ-GOV-100 |
