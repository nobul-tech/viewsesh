# viewsesh decision log: version history

This archive preserves earlier version entries from the
[decision log](decisions.md) so maintainers and agents can trace when rows were
added or corrected (D2f16-048). The decision log retains only its latest three
version entries inline. Entries appear newest first with their original wording.

v1.93 (2026-12-31, M2f16-036-codeql-pr-b) records `D2f16-012` (an approval
by exception of a GitHub Action or tool covers its later releases; `#502`),
`D2f16-014` (high- and critical-severity fixes are fast-tracked under all
conditions; supersedes `D65ce-069`; `#502`), `D2f16-042` (a superseded
requirement row's text may be kept word for word in the RFC's reference
supplement when its cell would take a profile over budget; `#502`) and
`D2f16-043` (accepted residual risks of the supply-chain policy and the
rule that the fast track passes no version another high or critical
advisory still covers; `#502`) and moves v1.90 to
[history](decisions-history.md).

v1.92 (2026-12-31, M2f16-032-finish-decisions-pr,
M2f16-038-decisions-pr-2) records `D2f16-038` (Markdown, HTML or JSON over
plain `.txt`, which stays for logs and other raw output), `D2f16-039`
(research Markdown is linted by script without an agent doc-review verdict,
and research agents review the notes they write; `#533`), `D2f16-040` (a
private branch is replayed onto `main`, while an open or stacked one has
`main` merged in with no rebase or force-push; `#264`) and `D2f16-044` (the
size caps on generated summary and index files are soft limits like the
profile budgets; `#528`) and moves v1.89 to
[history](decisions-history.md).

v1.91 (2026-12-31, M2f16-002, M2f16-016, M2f16-035) records `D2f16-017`
(requirement rows added on an unmerged branch stay editable until the
squash-merge adopts them, review after), `D2f16-023` (a review finding open
two rounds after it was raised while the open total keeps falling is settled
by the session commander's ruling and review continues, review after) and
`D2f16-041` (an RFC review closed by ruling counts as a pass of all five
review passes in its final round for the pull request gate; `#426`) and
moves v1.88 to [history](decisions-history.md).

v1.90 (2026-12-31, M2f16-024-499-rfc0008-supplements) records `D2f16-030`
(`#499`: RFC-0008 keeps named design blocks in its reference supplement as
part of its design, for length) and moves v1.87 to
[history](decisions-history.md).

v1.89 (2026-12-31, M2f16-017-codeql-gate-split) records `D2f16-010`
(CodeQL Action bundle lookup fixed test-first, loud `pin-bump` failure;
`#482`) and `D2f16-011` (`pin-bump` alone moves the CodeQL Action;
`#482`) and moves v1.86 to [history](decisions-history.md).

v1.88 (2026-12-31, M2f16-030-standing-rules-decisions) records `D2f16-033`
(any agent may delete a local branch once its pull request is merged and the
attestation check passes on its squash commit), `D2f16-034` (context budgets
for agent profiles are soft limits: overflows are tracked, caps stay, and
only a required context that does not fit the model's window blocks work;
`#528`), `D2f16-035` (held-file rules: an RFC amendment takes every pending
held row and then moves the file beside the review reports; supersedes
`D2f16-031`; `#525`), `D2f16-036` (RFC reviews run at most five rounds on
blocking findings and three on non-blocking ones; `#531`) and `D2f16-037`
(review briefs pin the issue text and the commit of `main`, and only a
scope addition the writer agrees reaches 25% restarts the loop; `#531`)
and moves v1.85 to [history](decisions-history.md).

v1.87 (2026-12-31, M2f16-027-held-findings-rollout) records `D2f16-031`
(each RFC may keep a held file queuing accepted review findings not yet
applied, a capped, text-only exception to the single issue queue; `#525`)
and `D2f16-032` (`docs/engineering/201-recovery.csv` is removed once its
last tracked link is fixed or exempted, with its RFC citation cleanup queued
as held rows; `#526`) and moves v1.84 to [history](decisions-history.md).

v1.86 (2026-12-31, M2f16-022-424-followups) records `D2f16-029` (the same
duplication finding also disposes of the retired `#357` ledgers'
artifact-action records and remaining endpoint adoption data, deleting no
file; `#424`) and moves v1.83 to [history](decisions-history.md).

v1.85 (2026-12-31, M2f16-022-424-followups) records `D2f16-026` (a
standing rule for RFC reviews that reach the fifth-round ceiling with zero
objections: the session commander rules the remaining findings and one
verification-only review checks the fixes; `#426`, `#482`), `D2f16-027` (the
earlier duplication finding disposes of the 332 unreconciled relationship
rows of the retired `#357` ledger; `#424`) and `D2f16-028` (setup steps on
the maintainer's Mac run automatically after one authentication, with an
HTML guide for what cannot be automated; `#473`, `#474`) and moves v1.82 to
[history](decisions-history.md).

v1.84 (2026-12-31, M2f16-004-474-macos-vm-runners-design and
M2f16-014-finish-474-design) records `D2f16-005` to `D2f16-009`,
`D2f16-015`, `D2f16-016`, `D2f16-018` to `D2f16-020`, `D2f16-024` and
`D2f16-025` (`#474`: Tart as the macOS runner VM hypervisor, its licence
and limits, the dedicated runner account, fork-approval and routing rules,
the maintainer's Mac as the VM host, a second GitHub App for runner
registration, a dedicated RFC for the runner infrastructure that keeps its
security requirements before and after acceptance, which credentials never
enter a runner VM, Softnet's root-owned install with automated setup, and
one bounded last review round) and moves v1.81 to
[history](decisions-history.md).

v1.83 (2026-12-30, M2f16-003) records `D1062-009` (GitHub-hosted macOS
runners optional and best effort, with a pull-based local Mac check,
superseding `D7141-095`), `D1062-010` (throwaway macOS runner
infrastructure, `#474`) and `D2f16-013` (the local check runs under a
dedicated non-admin account) for `#473`, and moves v1.80 to
[history](decisions-history.md).

v1.82 (2026-12-30, M1187-001) records `D1062-008` (`#454` immutable archive
exemption for dated tool-evaluation snapshots, keeping the index README active)
and moves v1.79 to [history](decisions-history.md).

v1.81 (2026-12-29, M1062-018) records `D1062-007` (`#452` context-first
read check, `npm run rfc` slicing, `compliance-verifier` profile, and
deployed-rule vs. canonical-source discipline) and moves v1.78 to
[history](decisions-history.md).

v1.80 (2026-12-29, Mff61-004) backfills 16 verified `superseded_by` cells
under `D2ffd-001` (`#424`), removes the retired `#357` CSV header note, and
moves v1.77 to [history](decisions-history.md).

v1.79 (2026-12-28, M1062-010) records `D1062-006` rejecting `RFC-0038`
(superseding `D8326-012`) and moves v1.76 to [history](decisions-history.md).

v1.78 (2026-12-28, M1062-005) logs `D1062-005` (`review after`) reconciling
`RFC-0040`–`0042`, updates `D1062-002`–`004` sources, and moves v1.75 to
[history](decisions-history.md).

v1.77 (2026-12-28, M1062-005) logs `D1062-002`–`004` accepting `RFC-0040`–`0042`
and moves v1.74 to [history](decisions-history.md).

v1.76 (2026-12-28, M1062-002) records `D2ffd-006` (`#425` CLI-only `Task`
schema, three public web forms, `rfi` retirement, alert carve-out,
prerequisites) and moves v1.73 to [version history](decisions-history.md)
(D8326-007).

v1.75 (2026-12-28, mission M1062-001-rfc0040-r3-and-pr) records `D1062-001`
(superseding `D2ffd-003` all-or-nothing per `D8efc-001`), establishing design
principle `P25` for holistic upward-only citation and reference discipline and
exempting committed `docs/decisions.md` `Decision` and `rationale` prose from
superseded-ID and legacy-RFI failures while blocking stale citations and
session RFIs on newly added decision rows, and moves v1.72 to
[version history](decisions-history.md) (D8326-007).

v1.74 (2026-12-27, mission M2ffd-004-2ffd-decisions-research-plan) records
`D2ffd-001` through `D2ffd-005` establishing the single-arrow zero-CSV
governance model, standalone [design-principles.md](design-principles.md)
without `(D*)` citation walls, `check:<target>` and `audit:<plural>` reference
and review linters, `RFC-0040` through `RFC-0042` (`tools/governance/`, strict
YAML frontmatter and compact 5-column `rfc-summary.md`), diff-derived PR
transitions and the single author-conditional GitHub issue schema, marks
`D7141-050`, `D2432-002`, `Df9cf-050`, `Df9cf-061`, `D8326-021` and
`D8326-022` superseded, and moves v1.71 to
[version history](decisions-history.md) (D8326-007).

v1.73 (2026-12-26, mission M8efc-001-governance-and-opencode-bootstrap) adds
`rationale` and all-or-nothing `superseded_by` columns (`D8efc-001`), logs
`D8efc-001` through `D8efc-004` (unifying durable review storage under
`docs/engineering/reviews/` with write permissions for all agent types and
caller-owned git commits, re-sequencing `#424` and `#425` ahead of `#426`, and
adding OpenCode as the fifth v0.0 development harness with `RFC-0039` and
9-harness `RFC-0007` attestation bootstrap), marks `D8326-018`, `D8326-019`,
`D8326-020`, `D8326-025` and `D8326-026` superseded, and moves v1.70 to
[version history](decisions-history.md) (D8326-007).

v1.72 (2026-12-25, mission M8326-040-session-close-housekeeping) records
D8326-019 through D8326-026 on persisted `rfc-reviewer` reports, single-source
`RRR-TEMPLATE.md`, `tools/repo-check` review and reference linters, `#357`
quarantine and holistic lifecycle redesign, permanent-identifier hygiene,
GitHub issue governance and issue-authoring anti-patterns, and moves v1.69 to
[version history](decisions-history.md) (D8326-007).

v1.71 (2026-12-22, mission M8326-039-attestation-pr-body-and-161) records
D8326-018 accelerating `#161` to `v0.0` (`commit-msg` hook, `agy-trailers`,
canonical 8-harness allow-list and subagent distinctness) and enforcing strict
PR body sections (`## Requirements`, `## Tests`, structured `## AI assistance`)
with provenance cross-checks (`RFC-0007`, `RFC-0016`), and moves v1.68 to
[version history](decisions-history.md) (D8326-007).

v1.70 (2026-12-22, mission M8326-037-rfc-reviewer-adversarial-redesign) records
D8326-016 (CI-checked subagent-orchestrating `rfc-reviewer` workflow and
convergence loop) and D8326-017 (Draft PR hold for competing `rfc-reviewer`
redesigns), and moves v1.67 to [version history](decisions-history.md)
(D8326-007).

v1.69 (2026-12-21, mission M8326-016-sdlc-context-hardening) records D8326-013
through D8326-015 on telegraphic tightening under cap limits, M8326-010
lean-RFC rollout choices, and 560b Phase 8 hook-policy recommendations, and
moves v1.66 and earlier to [version history](decisions-history.md) (D8326-007).

v1.68 (2026-12-21, mission M8326-008-independent-reconciliation) records
D8326-006, D8326-007 and D8326-009 through D8326-012 on progress rotation,
top-level governance supplements, pointer-only hook output, RFC test-plan
supplements, lean `session-context` summaries and Proposed RFC-0038.

v1.67 (2026-12-21, mission M8326-013-handoff-audit-and-retire) records
D8326-008 retiring `.aitools/channel/handoffs/` in viewsesh in favor of
`docs/progress.md` Entry 0, the GitHub issue queue and `docs/plans/`
(IDs D8326-006 and D8326-007 reserved for parallel session 8326 missions).

v1.66 (2026-12-21, mission M8326-002-product-architecture) records D8326-001
through D8326-005 on adapter provenance (`0.1.1`), search logging and CLI
stderr warnings, REQ-HRN-254 profile budgets, RFC supplements and `npm run rfc`
v2.

v1.65 (2026-12-19, mission 560b-4-engineering-delivery) records the
session commander’s acceptance of RFC-0016 v1.4 (D0ea4-001).

v1.64 (2026-12-19, mission 6105-6-canonical-links) adds both links for #357.

v1.63 (2026-12-19, mission 560b-1-phase-one-baseline) records Df9cf-001
through Df9cf-062 with their original adoption dates in UTC. Follow the
[baseline](engineering/357-baseline.md) for scope and outstanding work.

v1.62 (2026-12-18, session 2432) records D2432-001 through D2432-010 on
precedence, reading, hook migration, naming and the tools guides.

v1.61 (2026-12-16, mission 2882-109-governance) fills the reserved
D2882-014 through D2882-023 from the 15 December assessment and response.
D2882-034 through D2882-042 record the 65ce rulings in #278 under this
recording session's IDs. D2882-043 clarifies current CI coverage (#279)
and D2882-044 settles the title question for pull request edits (#314).

v1.60 (2026-12-16, mission 2882-101-windows-and-delivery) records
D2882-033 on engineering support for delegation.

v1.59 (2026-12-15, mission 2882-100-reading-recovery) records
D2882-030 through D2882-032 on reading scope and instructional rules.

v1.58 (2026-12-15, mission 2882) records D2882-024 through 027.
IDs 014 through 023 are reserved for prior session decisions.

v1.57 (2026-12-15, mission 2882-6) records D2882-002 to 013 on Codex
onboarding, advisory review, API budgets and skills, branch cleanup,
test isolation, outstanding proof, privacy, scope and neutral evaluation.
v1.56 (2026-12-14): D2882-001 moves Codex development support to v0.0.
v1.55 (2026-12-14): D65ce-075 (under the scope lock, bugs become issues,
not fixes, while missions still land their own passing PRs) and D65ce-076 to
079 (mission 65ce-25's ingest rulings, review after), recorded by mission
65ce-28 (D7141-051). D65ce-074 is held for RFC-0016's acceptance.
v1.54 (2026-12-14): D65ce-038 to 053 (the commander's answers to RFIs 65ce-12
and 65ce-18 to 31: real-environment proof, the `[environment]` tag, the
scheduled runner's self-test, untested default wiring, test isolation, the
feature audit, one GitHub issue queue cited by number and condensed form, no
due dates, `read:project`, the attestation-leak fixes, Cursor 2.x's 48,000
budget and its SHA-256 hooks gap), D65ce-054 to 063 (his answers to RFIs
65ce-32 to 41: an auditor, deadlines kept only for gates and security,
RFC-0021's development builds, beta and sources, and its acceptance, a call he
delegated to the session commander, review after), D65ce-064 (RFI 65ce-42: a
retag keeps its ID), D65ce-065 to 071 (session commander rulings, review
after), D65ce-072 (the scope lock) and D65ce-073 (a session commander ruling
on partly met requirements, review after), recorded by mission 65ce-28
(D7141-051). D65ce-037's date stays 2026-12-14, the UTC date of its Source's
timestamp. Note on D65ce-033, its meaning unchanged: GitHub held 15 spike
workflow registrations, not 16, and mission 65ce-19 disabled all 15.
v1.53 (2026-12-14): D65ce-018 to 037, session 65ce's answers in its turn
"Forge exception and RFIs" (the Forge `8.0.1` dependency exception, RFC-0016
and the PR contract, the limited Anthropic API PR review, aitools artifacts
as suggestions a repository may overrule, progress-format and feature-proof
checks, harness evaluation launches, the `test-first` gate to `enforce`, note
65ce-9's maintenance design, the Cursor agent CLI 2.x, and macOS metadata
files ignored everywhere and logged as skipped by folder ingest), recorded
by mission 65ce-11 (D7141-051).
v1.52 (2026-12-13): D65ce-014 and 015 (the commander's answers to RFIs
65ce-6-1 and 6-2: hidden code points rejected outside the generated fixtures,
the three directional marks added to the set), D65ce-016 (RFI 65ce-4-6:
each progress entry lists its PRs with a short overview) and D65ce-017 (RFI
65ce-3-1: REQ-UI-236's accessibility check gates v0.1), recorded by mission
65ce-8 (D7141-051).
v1.51 (2026-12-13): D65ce-013 (placeholder files count toward a budget being
hit; `doc-reviewer`, `mission-commander`, `researcher` and `code-reviewer`
raised by 50%), the session commander's rulings on RFIs 65ce-4-1 and 4-4,
recorded by mission 65ce-4 (D7141-051).
v1.50 (2026-12-13): D65ce-007 to 012 (session 65ce's answers to RFIs 65ce-4,
5, 6, 1-2 and 1-3 and its order to raise the context budgets being hit by
50%), recorded by mission 65ce-4 (D7141-051).
v1.49 (2026-12-13): D65ce-001 to 005 (session 717a's last decisions) and
D65ce-006 (RFI 65ce-1), recorded by session 65ce (D7141-051); doc review
a600-2 fixed D7141-022, 031, 051, 055 and D40ff-004 (cosmetic).
v1.48 (2026-12-13): D717a-018 (remove `check-on-stop` turn-end `Stop` hook
across Claude Code, Cursor and Antigravity; supersede RFC-0005 `REQ-HRN-009`,
`272` and `273` with `REQ-HRN-285` to `287`) and D717a-019 (fast `<10 ms`
`SessionStart` dependency staleness check in `session-context`, `REQ-HRN-288`);
D717a-018 aligns its failure action with `checkHarnessHooks` and RFC-0005
`REQ-HRN-285` and `286`, and D717a-019 names RFC-0005 and removes a repeated
clause (doc review 8ebe-4).
v1.47 (2026-12-13): D717a-012 (`/merge`-only `merge.yml`), D717a-013 (30-day
age-gated updates as RFC-0008/0004 amendments with `.github/tool-pins.json`),
D717a-014 (strict v0.0 approval for `<30d` transitive security updates),
D717a-015 (`viewsesh-bot` down-scoping for `pins.yml`), D717a-016 (`red-first`
conditional comment) and D717a-017 (trial CI Anthropic OIDC with Plan B toggle);
D717a-012, 016 and 017 align failure actions and Plan B CI scope with RFC-0008
REQ-BLD-128 and 134 to 136 and RFC-0014 REQ-HRN-150 (doc review 4dfd-5).
v1.46 (2026-12-12): D717a-008 to 011 (RFC-0011, 0012, 0014 and 0015 accepted
under D7141-071, review after); this paragraph refilled (doc review 39bc-3,
cosmetic). v1.45 (2026-12-12): D717a-001 (keep single `main`-scoped Anthropic
OIDC federation rule; reviews stay session-driven), D717a-002 (explicitly allow
release, repo-admin and PR create/merge actions across harnesses where settings
require allow entries; server-side and RBAC enforcement), D717a-003 (Antigravity
first-class harness parity across RFCs and docs), D717a-004 (agents run
`npm run repo:settings`), D717a-005 (explicit target version on every planned
and backlog item), D717a-006 (author high-leverage repo skills in v0.0 or v0.1)
and D717a-007 (agents install and load the generated macOS `launchd` plist);
D717a-001 adds item-7 context and D717a-002 and 003 mark the session commander's
reading after a semicolon in Source, as earlier rows do (doc review 104d-4).
v1.44 (2026-12-10): D40ff-009 (Option B multi-paragraph trailer parsing in
`attest check-commit` plus curated `merge.yml` GitHub Actions workflow using the
GitHub App token), D40ff-010 (`compliance-verifier.md` and `rfc-writer.md` saved
prompts; skills deferred) and D40ff-011 (RFC-0015 soft PR size thresholds of
1,500 general and 800 tier-3 changed lines with `NON-BLOCKING` reviewer action);
D40ff-009 to 011 fix the session turn in Source (turn 8 -> 10) and this
paragraph refilled (doc review 6dbb-1). v1.43 (2026-12-10): D40ff-001
(Antigravity added as a supported harness), D40ff-002 (GitHub web and app merges
pass post-merge attestation), D40ff-003 (pull requests record dependencies and
full session ID), D40ff-004 (`jose@nobul.tech` is the merging and commander
email and may be logged), D40ff-005 (RFCs define always-loaded context and
over-budget actions; single-area detail moves out of the principles into area
rules), D40ff-006 (`agentic-development.md` is non-authoritative reference;
binding practices move to RFC-0015), D40ff-007 (pull request line-count limits
raised; one-time exception for PR #47) and D40ff-008 (every failure condition
specifies the action to take when it triggers); D40ff-006 notes D7141-015,
D40ff-004 and 008 mark the session commander's reading in Source, and this
paragraph refilled (doc review 4161-1, cosmetic). v1.42 (2026-12-10): D7141-153
(the notarization credential stays in the commander's keychain), D7141-154
(synced and unknown library locations are confirmed at every open until
confirmed; the CLI needs that confirmation or `--allow-synced`), D7141-155 (how
evaluation costs are shown), D7141-156 (macOS signing and notarization run on
the commander's Mac), D7141-157 (delegates read the RFCs that govern their task
in full and search the rest) and D7141-158 to 162 (RFC-0001, 0002, 0003, 0004
and 0013 accepted); the Sources of D7141-155 and 156 mark the session
commander's reading after a semicolon, as the other rows do (doc review 745c-11,
cosmetic), and D7141-153's Source marks "login" and its D7141-064 clause as his
reading (RFI 745c-11-1); doc review 745c-13 reorders D7141-160's Source
(cosmetic). v1.41 (2026-12-10): D7141-151 (session 64a39e81's delegates keep
reading every RFC until the commander adopts RFC-0005's context profiles) and
D7141-152 (every harness artifact is evaluated, every evaluation runs on a
schedule, each outcome with a predetermined action, an owner and a deadline).
v1.40 (2026-12-09): D7141-149 (performance is judged on the commander's Mac,
never on GitHub's CI runners) and D7141-150 (blink-8M's test as a fast first
pass runs on his Mac); this paragraph refilled (doc review a464-4, cosmetic).
v1.39: D7141-142 (CI reaches Anthropic's API through GitHub OIDC federation),
D7141-143 (harness subscription tokens stay out of CI), D7141-144
(`@types/node`), D7141-145 (the OIDC federation spike), D7141-146 (no Spotlight
marker), D7141-147 (semantic search on by default, alpha) and D7141-148 (result
aggregation and presentation designed in v0.2, modular in v0.1); D7141-138
worded as RFC-0005 REQ-HRN-067 specifies the check (it skips quoted text and
code, and its allow-list holds the other exceptions), its meaning unchanged.
v1.38: D7141-138 (the `lint:instructions` check enforces D7141-125) and
D7141-139 to 141 (observe mode for the `test-first` hook and the mutation gate,
harness targets, no hosted review bot for now). v1.37: D7141-115 (axe-core,
test-only) and D7141-118 to 137 (an MCP server in v0.2, the CodeQL and
attestation Actions, Sigstore entries, `yaml`, release-please, the semantic
search backend, harness evals, plain positive instructions for agents, pausing,
resuming and reindexing embeddings, file locations on Windows and Linux, logs,
crash data, synced and network folders, backups and indexers, path hashes,
Windows access control, CPython for the test oracles); D7141-105's Source gives
the time of its first quotation; the Intent states its scope positively
(D7141-125). v1.36: D7141-116 (a separate derived search index file; D7141-115
is reserved for another row) and D7141-117 (the search model's pin moves only by
a release decision). v1.35: D7141-108 to 114 (search in v0.1, model, runtime,
pins, scale); the version and ID rules moved to their own paragraph (doc review
9deb-14, cosmetic). v1.34: D7141-105 to 107 (search; RFC-0008 accepted); this
paragraph refilled (doc review 9deb-11, cosmetic). v1.33: D7141-104, with squash
commits under the commander's own address for now (RFI 7141-89; GitHub refused
the merging account's noreply address), scoped to pull requests with any agent
commit by the session commander (RFI 9615-a; review after); D7141-103 and 104
cite RFIs 7141-82 and 83, renumbered from 7141-57 and 58, which turn 45's RFIs
had already used. v1.32: D7141-103. v1.31: D7141-102. v1.30: D7141-090's Source
marks the session commander's reading (doc review 2c6d-6, RFI 7141-54-3). v1.29:
D7141-101. v1.28: D7141-100. v1.27: D7141-098 and 099 (RFC-0005 and RFC-0009
accepted). v1.26: D7141-097 (RFC-0010 accepted). v1.25: D7141-093 to 096; scope
labels on D7141-026, 027, 034, 036, 037, 039 and 042 (D7141-096). v1.24:
D7141-082 to 092. v1.23: D7141-081. v1.22: D7141-080. v1.21: D7141-079. v1.20:
D7141-078 (RFC-0007 accepted). v1.19: the Source cells of D7141-001 to 013, 017
to 019, 021 to 023, 031 and 032 quote the commander's words, D7141-030 marks its
renamed ID, and D7141-016 says where its conditions come from (decision audit
7141-39); no decision changed. v1.18: D7141-073 to 077.
