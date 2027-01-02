# viewsesh design principles: version history

This archive helps maintainers and agents trace when and why the
[design principles](design-principles.md) changed. The principles file
keeps only the latest version entry (RFC-0005 REQ-HRN-265). The
[decision log](decisions.md) records the decisions these version entries cite.

Keeping earlier entries here reduces the text loaded at session start.
Under D2432-003, the context budget in RFC-0014 REQ-HRN-152 now serves
only as a planning estimate.

The [docs guide](AGENTS.md) calls for the original wording, newest first.
Each version has its own paragraph here, including v1.0 through v1.32,
which shared a single paragraph in the v1.32 principles file.

v1.73 (2027-01-01, `#528`) makes the `P17` research summary and `P22` RFC
summary caps soft (`D2f16-048`: overflow tracked, caps not raised), cites
`REQ-GOV-077` for superseded `REQ-GOV-071` and keeps the `REQ-HRN-276` cap
hard. See [version history](design-principles-history.md) through v1.72.

v1.72 (2026-12-29, Mff61-004) drops the `#357` CSV quarantine banner, retires
shadow-ledger CSV references, and updates `P18`, `P20` and `P22` active
requirement references (`#424`). See
[version history](design-principles-history.md) through v1.71.

v1.71 (2026-12-28, M1062-010) updates P12 for `D1062-006` (paired test-plan
negative controls, pre-implementation test review and seeded `[property]`
verification). See [version history](design-principles-history.md) through
v1.70.

v1.70 (2026-12-28, M1062-005) updates P12 separating queued Proposed
RFC-0038/0039 from Accepted RFC-0040–0042 (`D1062-002`–`004`). See
[version history](design-principles-history.md) through v1.69.

v1.69 (2026-12-28, M1062-002) updates P16 for `D2ffd-006`: three generated
public web forms + `config.yml`, CLI-only templated `Task` issues (`## Problem`,
optional `## Scope`, `## Specifications and features`, `## Definition of done`,
native dependency graph), zero standalone `rfi` issues, automated-alert
carve-out, advisory length warnings and `#425` codebase prerequisites. See
[version history](design-principles-history.md) through v1.68.

v1.68 (2026-12-28, M1062-001) adds P25 establishing holistic upward-only
citation and reference discipline and updates P19 for committed decision-log
immutability (`D1062-001`, superseding `D2ffd-003`). See
[version history](design-principles-history.md) through v1.67.

v1.67 (2026-12-27, M2ffd-004) converts this file into a standalone constitution
free of decision-ID citation walls (`D2ffd-002`) and updates P12, P14, P16, P17,
P18, P19, P20, P22, P23 and P24 for the single-arrow zero-CSV governance
lifecycle, `check:<target>`/`audit:<plural>` linters, `RFC-0040`–`0042`
(`tools/governance/`, strict YAML frontmatter, 5-column `rfc-summary.md`),
diff-derived PR transitions and single author-conditional GitHub issue schema
(`D2ffd-001` to `D2ffd-005`). See
[version history](design-principles-history.md) through v1.66.

v1.66 (2026-12-26, M8efc-001) adds D8efc-001 to 004 (P12/P14/P16–P21/P23/P24:
`rationale` + all-or-nothing `superseded_by`, `docs/engineering/reviews/`
all-agent write + caller commit, `#424+#425 -> #426 -> RFC-0039/22 Proposed`,
OpenCode v0.0 harness + 9-harness `RFC-0007`). See
[version history](design-principles-history.md) through v1.65.

v1.65 (2026-12-25, M8326-040) adds D8326-019 to 026 (P8/P11/P12/P14/P16/P17/
P19/P21/P23: RFC review persistence, `RRR-TEMPLATE.md`, review/ref linters,
`#357` quarantine, permanent IDs, issue governance). See
[version history](design-principles-history.md) through v1.64.

v1.64 (2026-12-22, M8326-039) adds D8326-018 (P18 `#161` v0.0 `commit-msg` hook,
canonical 8-harness/subagent checks, PR body `## Requirements`/`## Tests`/
`## AI assistance` cross-checks). See
[version history](design-principles-history.md) through v1.63.

v1.63 (2026-12-22, M8326-037) adds D8326-016 (P12 subagent-orchestrating
CI-checked `rfc-reviewer`) and D8326-017 (P18 Draft PR hold). See
[version history](design-principles-history.md) through v1.62.

v1.62 (2026-12-21, M8326-016) adds D8326-013 to 015 (P12, P17, P22, P23) and
tightens prose telegraphically. See [version history](design-principles-history.md)
through v1.61.

v1.61 (2026-12-21, M8326-008) adds D8326-006, 007 and 009 to 012 across P12,
P16, P17, P22 and P23. See [version history](design-principles-history.md)
through v1.60.

v1.60 (2026-12-21, M8326-013) adds D8326-008 in P16. See
[version history](design-principles-history.md) through v1.59.

v1.59 (2026-12-21, M8326-002-product-architecture) adds D8326-001 to 005 in
P2, P4, P12, P14, P16, P17 and P22. See
[version history](design-principles-history.md) through v1.58.

v1.58 (2026-12-19, mission 560b-4-engineering-delivery) records
RFC-0016 acceptance in P12 and updates P18. See
[version history](design-principles-history.md) through v1.57.

v1.57 (2026-12-19, mission 6105-6-canonical-links) adds source links (#357).
See [version history](design-principles-history.md) through v1.56.

v1.56 (2026-12-19, mission 560b-1-phase-one-baseline) reconciles
provenance, proof, delivery and context under Df9cf-001 through Df9cf-062.
See the [version history](design-principles-history.md) for v1.55 and earlier.

v1.55 (2026-12-18, session 2432) updates P16 and P19 and adds P22 to P24
for D2432-001 through D2432-010. See the
[version history](design-principles-history.md) for v1.54 and earlier.

v1.54 (2026-12-16, mission 2882-109-governance) updates P8, P12, P14,
P16, P18 and P19 for D2882-014 to 023 and 034 to 044. See history for v1.53.

v1.53 (2026-12-16, mission 2882-101-windows-and-delivery) updates P16
for delegation (D2882-033). See history for v1.52.

v1.52 (2026-12-15, mission 2882-100-reading-recovery) updates P16 for
scoped reading and rules (D2882-030 to D2882-032). See history for v1.51.

v1.51 (2026-12-15, mission 2882-93) adds delegate titles and the
compaction priority to P16 (D2882-028, D2882-029). See history for v1.50.

v1.50 (2026-12-15, mission 2882) clarifies P16 for D2882-024 through
D2882-027. See history for v1.49.

v1.49 (2026-12-15, mission 2882-6) updates P8, P11, P14 and P16 for
D2882-002 to 013. The v1.48 entry moved to history.

v1.48 (2026-12-14) updates P16 to include Codex as a supported development
harness in v0.0 (D2882-001). The v1.47 entry moved to history.

v1.47 (2026-12-14): P16 cites D65ce-075 (under the scope lock a bug becomes
an issue, while missions still land their own passing PRs) and P2 D65ce-076
to 079 (how the parsed output carries raw numbers and when an adapter's
version moves); v1.46 moved to history.

v1.46 (2026-12-14): P4 cites D65ce-056, 058 and 059, P5 D65ce-057, P8
D65ce-039, 042, 044, 064, 068 and 073 (`[environment]` proof, the feature
audit, partly met requirements), P10 D65ce-056, P12 D65ce-048, 055, 063 and
064 (no deadlines on releases or planned work; RFC-0021's acceptance terms;
a proof tag added beside a frozen requirement keeps its ID), P13 D65ce-067
and 069, P14 D65ce-040, 043, 051, 055, 065, 070 and 071 (test isolation, the
runner's self-test, the `test-first` hook's reach), P15 D65ce-042 (the
tooling's parsers of CLI output), P16 D65ce-041, 045 to 047, 049, 052 to 054,
066 and 072 (one GitHub issue queue cited by number and condensed form, the
scope lock), P17 D65ce-060 to 062 and P18 D65ce-038 and 050 (environment
evidence before merge; the `gh` token's `read:project` scope); v1.45 moved to
history.

v1.45 (2026-12-14): P8 cites D65ce-027 (`features:check` proves each
requirement as its RFC tags it), P13 D65ce-018 (Forge `8.0.1`'s tree
approved by exception), P13 and P14 D65ce-036 (macOS metadata files ignored
everywhere), P2 and P14 D65ce-037 (folder ingest logs them as skipped), P14
D65ce-024 and 029 (a limited API review of PR text; gates move to `enforce`
by decision), P16 D65ce-025, 026, 028 and 030 to 035 (repository decisions
over aitools, a checked progress format, evaluation launches in harness
RFCs, the maintenance design, the Cursor agent CLI 2.x) and P18 D65ce-019 to
023 (RFC-0016's delivery contract, checked before a PR opens); v1.44 moved
to history.

v1.44 (2026-12-13): P8 cites D65ce-017 (the automated accessibility check
gates v0.1), P14 D65ce-014 and 015 (no hidden bidirectional, directional-mark
or zero-width code points outside the generated fixtures) and P16 D65ce-016
(each progress entry lists its PRs with a short overview); v1.43 moved to
history.

v1.43 (2026-12-13): P16 cites D65ce-013 (placeholder files count toward a
budget being hit); v1.42 moved to history.

v1.42 (2026-12-13): P8 cites D65ce-010 (event waits for flaky delays), P14
D65ce-012 (one standard for hidden code points) and P16 D65ce-007, 008, 009
and 011 (an engineering RFC per harness, a generated harness matrix, Codex in
v0.2, the context budgets being hit raised by 50%); v1.41 moved to history.

v1.41 (2026-12-13): P1 cites D65ce-001 and 002 (single-file import in v0.2;
Cursor's agent CLI in v0.1, its applications in v0.2), P5 D65ce-006 (CLI
single-file ingest in v0.1), P8 D65ce-004 and 005 (stand-ins and
`[property]` requirements leave a feature failing) and P16 D65ce-003
(worktrees removed once their work is done); v1.40 moved to history.

v1.40 (2026-12-13): P14 cites D717a-018 and D717a-019 (remove `check-on-stop`
turn-end hook; fast `SessionStart` stale-deps check); v1.39 moved to history;
doc review 8ebe-5.

v1.39 (2026-12-13): P13 cites D717a-013 to 015, P14 cites D717a-016 and 017,
and P18 cites D717a-012; v1.38 moved to history; doc review 4dfd-6.

v1.38 (2026-12-12): P12 cites D717a-008 to 011 (RFC-0011, 0012, 0014 and 0015
accepted under D7141-071); v1.37 moved to history.

v1.37 (2026-12-12): P12 cites D717a-005 and D717a-006 (versioned backlog items;
repo skills in v0.0 or v0.1), P14 cites D717a-001, D717a-002, D717a-004 and
D717a-007 (single `main`-scoped OIDC rule, explicit allow rules with
server-side/RBAC enforcement, agent-run `repo:settings` and macOS `launchd`
install), and P16 and P17 cite D717a-003 (Antigravity first-class harness
parity); v1.36 moved to history; doc review 104d-5.

v1.36 (2026-12-10): P12 cites D40ff-010 (`compliance-verifier.md` and
`rfc-writer.md` saved prompts; skills deferred), P14 cites D40ff-011 (RFC-0015
soft PR size thresholds and `NON-BLOCKING` reviewer action) and P18 cites
D40ff-009 (Option B multi-paragraph trailer parsing and curated `merge.yml`
workflow); v1.35 moved to history; doc review 6dbb-2.

v1.35 (2026-12-10): P4, P11, P12, P13, P14, P16, P18 and P19 cite D40ff-001
to 008; single-area detail in P4, P13 and P14 points to governing RFCs and
area rules (D40ff-005); v1.34 moved to history; doc review 4161-2.

v1.34 (2026-12-10): P4, P13, P14 and P16 cite D7141-153 to 157; P12 cites
D7141-158 to 162 (five RFCs accepted); doc review 745c-11.

v1.33 (2026-12-10): P14 cites D7141-152, P16 cites D7141-151.

v1.32 (2026-12-09): P8 cites D7141-149 (performance judged on the commander's
Mac, never on CI runners), P4 cites D7141-150 (blink-8M tested on his Mac only);
doc review a464-4 brought both new clauses to their decisions' wording and
refilled this paragraph.

v1.31: P1 cites D7141-147 and 148 (semantic search on by default as an alpha;
result aggregation and presentation designed in v0.2 behind a modular v0.1), P4
cites D7141-146 (no Spotlight marker), P13 cites D7141-144 and 145
(`@types/node`, the OIDC federation spike), P14 cites D7141-142 and 143 (OIDC
federation in CI, harness subscription tokens kept out of it); P4, P10, P11 and
P14 state their rules positively (D7141-125), each checked against the decisions
it cites, with no principle changed; doc review a464-2 brought the new clauses
of P1, P4, P10, P13 and P14 to their decisions' wording.

v1.30: P21 cites D7141-138 (the `lint:instructions` check); P13 cites D7141-141
(`REVIEW.md` in place of a hosted review bot), P14 cites D7141-139 (observe mode
for the `test-first` hook and the mutation gate), P16 cites D7141-140 (harness
targets); doc review 7084-11 brought the new clauses of P13 and P14 to their
decisions' wording.

v1.29: P1 cites D7141-123 (the semantic search backend always runs); P4 cites
D7141-123, 126 to 128, 131 to 133 and 135 (embedding whatever the setting;
pause, resume and reindex; file locations, synced and network folders, backups
and indexers, Windows access control); P5 cites D7141-118 (the CLI's JSON output
in v0.1, an MCP server in v0.2); P9 cites D7141-129 (log retention); P11 cites
D7141-130 and 134 (crash data, path hashes); P13 cites D7141-115, 119 to 122 and
136 (axe-core, the CodeQL and attestation Actions, Sigstore entries, `yaml`,
release-please); P14 cites D7141-124 and 137 (harness evals, CPython for the
oracles); new P21 (D7141-125); the Intent states its scope positively
(D7141-125); doc review 7084-8 brought the new clauses of P4, P9, P11, P13 and
P14 to their decisions' wording.

v1.28: P3 places the search index file in a subdirectory of the library, as
D7141-116 does (doc review 2e00-5); doc review 2e00-6 dropped a comma from that
clause (no principle changed).

v1.27: P3 cites D7141-116 (a separate derived search index file); P13 cites
D7141-117 (the search model's pin).

v1.26: P1, P4, P9 and P13 cite D7141-108 to 114 (semantic search alpha in v0.1,
bundled model, runtime, pins, scale); P9 retitled for deletion in v0.2; doc
review 9deb-14 split P1, P4, P9 and P13 into shorter sentences and shortened
P9's new title (no principle changed).

v1.25: P1 cites D7141-105 and P4 cites D7141-106 (search), P12 cites D7141-107
(RFC-0008 accepted); doc review 9deb-11 reworded P1 (no principle changed).

v1.24: P18's squash author is the address the commander chose for the merging
account (D7141-104, RFI 7141-89).

v1.23: P18 adds the squash commit's author (D7141-104).

v1.22: P18 adds squash-only merges (D7141-103).

v1.21: the version paragraph, P13 and P14 refilled (cosmetic, D7141-049; no
principle changed).

v1.20: P14 cites D7141-102.

v1.19: doc review 2c6d-6 applied to P4, P13, P14 and P15 (wording; no principle
changed).

v1.18: P4 cites D7141-101.

v1.17: P4 cites D7141-100.

v1.16: P12 cites D7141-098 and 099 (RFC-0005 and RFC-0009 accepted).

v1.15: P12 cites D7141-097 (RFC-0010 accepted).

v1.14: P13, P14 and P19 cite D7141-093 to 096.

v1.13: P4, P10, P12 to P16 and P18 cite D7141-082 to 092.

v1.12: P17 cites D7141-081.

v1.11: P13 cites D7141-080.

v1.10: P17 cites D7141-079.

v1.9: P12 cites D7141-078 (RFC-0007 accepted).

v1.8: P11, P12 and P16 cite D7141-073 to D7141-077 (decision audit 7141-39).

v1.7: P10 (rendering), P12 (delegated acceptance) and P13 (approvals, security
releases) cite D7141-069 to D7141-072.

v1.6: D7141-056 to D7141-068 cited; P4 allows the update fetch (D7141-061).

v1.5: P11 cites D7141-055, P13 cites D7141-054.

v1.4: P14 cites D7141-052, P15 cites D7141-053.

v1.3: P20 (decisions and principles check each other); decision IDs are
`D<sid4>-<nnn>`.

v1.2: citations list decisions first.

v1.1: P17 cites D7141-049.

v1.0: first version.
