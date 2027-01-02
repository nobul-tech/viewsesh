# RFC-0008 Rollout: Repository, build and release

- Supplement to: [RFC-0008](../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0008)

## REF-0008-01

Historical and pending companion-document rollout records for v1.0 through
v1.34, for v1.42 and v1.45, and the v1.43 CodeQL ownership record (referenced
from
[RFC-0008, "Changes other documents need"](../../../rfcs/0008-repository-build-release.md#changes-other-documents-need)):

Made with v1.1 (mission 7141-38, review after): RFC-0001 v1.7
(REQ-CLI-008; the Biome evaluation's proposals 4 and 5; the approved
stack; content rendering, D7141-072; RFC-0010's network exception;
REQ-STO-004 and 005 follow this RFC), RFC-0004 v1.6 (the security-fix
exception of the since-superseded REQ-SEC-151, now REQ-SEC-199,
D7141-070; its threat table maps this RFC's, RFC-0009's and RFC-0010's
security requirements), RFC-0007 v1.2 (D7141-065, D7141-077), agentic
development v1.6 and methodology v0.7 (the build hash). RFC-0000 now
incorporates the
[former amendments](../../../rfcs/0008-repository-build-release.md#amendments-to-rfc-0000).

Made since by mission 7141-44 (on `main`): RFC-0002 v1.7 to v1.9 (the
library's file names, gap G19 of audit 7141-34; the line-hash recipe in
standard-library Python), RFC-0005 v1.2 (REQ-HRN-016's exemption for the
release tool's `CHANGELOG.md`, "Bot pull requests") and RFC-0010 v1.2
(Linux packages are `.deb` only, under the since-superseded D7141-059,
now D7141-085).

Made by mission 7141-45 on its branch, `chore/7141-45-repo-sync`, not yet
on `main` when v1.2 was written: AGENTS.md (the Layout row for `scripts/`
holds bootstrap only; bootstrap checks the toolchain; `npm test` runs the
conformance tier too and `check:full` adds `test` before E2E; the hard
rule on scripts names D7141-058's languages), the root `package.json`
named `@viewsesh/repo`, `.github/workflows/ci.yml` (runners named by
version, the `.node-version` Node, gitleaks with merge-commit and tree
scans, zizmor's pinned Action and actionlint), README.md (the
supported-platform table, REQ-BLD-067, and the update check),
CONTRIBUTING.md (people sign off under their own address; bots need
neither trailer) and `PRIVACY.md` (the update check, RFC-0010).

Made since by the session commander: RFC-0004 v1.8 maps the
since-superseded REQ-BLD-087, since-superseded REQ-BLD-088 and
since-superseded REQ-BLD-093 (now REQ-BLD-233, 131 and 132) and
REQ-BLD-091 (T13), REQ-BLD-089 (T2 and T13) and REQ-BLD-090 and 092
(T15); mission 7141-49 wrote the Node and Python records (on `main` since
root commit `d505f5d`).

Made by mission 7141-53 (on `main` since root commit `d505f5d`), from
7141-45's branch: `ci.yml` gates pull requests on Linux only, its `test` on
`ubuntu-24.04` and `ubuntu-26.04`; `platforms.yml` runs `test` on `xcode-27`
and `windows-2025`, with `report-failure` (D7141-085, superseded D7141-095);
`.github/dependabot.yml` asks for daily updates with a 30-day cooldown
(D7141-094); `.node-version`, `.python-version` and
`.github/bot-authors.json` exist; the Actions record's "Status" line
records the approval by exception (D7141-093); AGENTS.md step 4 and the
README's supported-platform table follow D7141-085 and the
since-superseded D7141-095, now D1062-009.

Made by mission 7141-54-followups with v1.5: RFC-0001 v1.11 (REQ-CLI-006
names the `tool-pins.json` floor) and RFC-0004 v1.11 (T13 maps
REQ-BLD-010, the since-superseded REQ-BLD-094, now REQ-BLD-133, and the
since-superseded REQ-BLD-096, now REQ-BLD-120, 121 and 127).

Made by mission 7141-58-rfc8-followup with v1.7: RFC-0004 v1.12 (T13 maps the
since-superseded REQ-BLD-068, then superseded REQ-BLD-129 and now REQ-BLD-272,
T14 maps the since-superseded REQ-BLD-095, now REQ-BLD-239); AGENTS.md (agents
configure the GitHub MCP server as `github`); README.md (Windows 11 25H2 on x64
stays untested); the header comment of `ci.yml` (which jobs belong to
`platforms.yml`); the zizmor record's "Platforms" rows (Ubuntu 26.04 and 24.04,
D7141-085).

Made by mission 7141-60-squash-merge with v1.8 (D7141-103, D7141-104):
RFC-0007 v1.3 (`attest squash-body` sets the squash commit's author, the
since-superseded REQ-HRN-100, now REQ-HRN-105, and `attest check-commit`
checks each commit on `main`, the since-superseded REQ-HRN-101, now
REQ-HRN-102); RFC-0004 v1.13 (T24 maps both); the decision log (D7141-103,
D7141-104), the design principles (P18) and the progress log; AGENTS.md,
CONTRIBUTING.md and agentic development (pull requests merge by squash,
with `attest squash-body` and `attest check-commit`). Its code pull
request (#6, merged at 4be661f) added the `attest` tool and the
`trailers` job's push run in `ci.yml` (the since-superseded RFC-0007
REQ-HRN-101, now REQ-HRN-102, and the since-superseded REQ-BLD-086, now
REQ-BLD-112).

Made by mission 7141-62-rfc8-accept with v1.9: `platforms.yml`
(`report-failure` also reports a cancelled job, the since-superseded
REQ-BLD-095, now REQ-BLD-239); RFC-0004 v1.14 (T24 maps RFC-0007's
REQ-HRN-023; T3, T12, T13 and T21 map REQ-BLD-025, 062 and the
since-superseded REQ-BLD-065, now REQ-BLD-117, 118, 124 and 125); the
decision log (D7141-107, this acceptance), the design principles (P12),
the RFC index (Accepted), the progress log and `docs/features.json` (this
RFC's features, `failing` until their tests pass).

Made by mission 7141-73-harness-rfcs with v1.10: RFC-0005 v1.6 (the area
rules, `verify`, `lint:instructions` and the `test-first` hook), RFC-0014
v1.0 (harness evaluation), the RFC index, and agentic development v1.16,
whose "Mutation testing" row cites REQ-BLD-099 to 102, in the same pull
request.

v1.16 makes the RFC-0008 changes that RFC-0005 v1.7 (pull request #44)
and RFC-0014 v1.2 (pull request #45) list under their "Changes other
documents need", and changes no other document.

Made by mission 305f-15-ci with v1.17, in pull request #47:
`.github/tool-pins.json`; `.gitignore` (`.tools/`); the `tools/ci`
workspace (`ci:fetch-tool`, `ci:secret-scan`, `secret-scan`,
`ci:workflow-lint`, `ci:versions`); `tools/repo-check`'s checks of
REQ-BLD-009, 010, 030 and 053 and of the since-superseded REQ-BLD-095 and
since-superseded REQ-BLD-093 (their later successors REQ-BLD-239 and
REQ-BLD-132 add obligations #47 did not build), with `yaml` 2.9.1
(D7141-136); the Node setup action `.github/actions/setup-node`; `ci.yml`
and `platforms.yml`, which set up Node through it, install gitleaks,
actionlint and `gh` through `ci:fetch-tool`, scan and lint through the
contract scripts, run `ci:versions` in the `test` jobs and give
`report-failure` the pinned `gh` (D7141-093, D7141-113); and
`docs/features.json` (`F-BLD-090` and new `F-BLD-104` passing).

Made in pull request #51 by missions 305f-15-ci and 40ff-7-pr51 with
v1.18: `.github/workflows/codeql.yml` (`github/codeql-action` v4.39.3
SHA-pinned, `tools: linked`, `build-mode: none`, uploading to code
scanning with `contents: read` and `security-events: write` on its one
job; D7141-119); triage of the three Phase 2 findings in
`fixtures/synthetic/generators/` (one regex fix and two annotated false
positives; Df9cf-005); and
[codeql-action.md](../tool-evaluations/codeql-action.md)
(RFC-0008 v1.17 and REQ-SEC-160 citations, and pull request #51's
workflow and triage).

Made by mission 40ff-11-rfc7-8-merge with v1.19 (D40ff-001 to 004,
D40ff-006, D40ff-008 to 010):
[RFC-0007](../../../rfcs/0007-agent-attestation.md) v1.4
(REQ-HRN-102 superseding REQ-HRN-101 for Option B multi-paragraph squash
checking, App-login PR-author fallback and failure recovery; REQ-HRN-103
Antigravity adapter; REQ-HRN-104 PR metadata provenance; `jose@nobul.tech`)
and [AGENTS.md](../../../AGENTS.md) (`.agents/`, reference note for
`agentic-development.md`, `compliance-verifier.md`, `Depends on:` and full
session ID, web/app merge paths, `jose@nobul.tech`).

Made by mission 104d-2-rfc8-rfc10 (with orchestrator
717a-2-decisions-allow-rules) in v1.20 (D717a-001 to D717a-005):
[RFC-0010](../../../rfcs/0010-updates.md) v1.8 ("Verification beyond TLS" cites
REQ-BLD-116 in place of superseded REQ-BLD-073; "Signing keys" cites
RFC-0004 REQ-SEC-155 and 164), alongside the paired session 717a updates
in the same pull request to [docs/decisions.md](../../decisions.md),
[docs/design-principles.md](../../design-principles.md) v1.37,
[RFC-0005](../../../rfcs/0005-agent-harness.md) v1.10 (the
since-superseded REQ-HRN-282, now REQ-HRN-080, and REQ-HRN-283 and 284),
[RFC-0004](../../../rfcs/0004-threat-model.md) v1.22 (T13, T14, T16, T24
and T26, closing the v1.16 and v1.19 threat-table mapping follow-ups),
[RFC-0014](../../../rfcs/0014-harness-evaluation.md) v1.4,
`docs/engineering/credential-deny-rules.md` v1.6, `.claude/settings.json`,
`.cursor/cli.json`, `docs/features.json` (`F-BLD-073`),
`tools/repo-check/src/harness-permissions.ts` and
`tools/repo-check/test/harness-permissions.test.ts` (the checked-in
harness-settings check of REQ-BLD-116 and the since-superseded
REQ-HRN-282, now REQ-HRN-080).

Made in pull request #25 (`589619f`):
`fixtures/synthetic/generators/tsconfig.json` extending
`tsconfig.base.json` (REQ-BLD-016) and the Python-oracle test moved from
`test/claude-code.test.ts` to
`fixtures/synthetic/generators/test/integration/oracle.test.ts`
(REQ-BLD-078).

Made by mission 717a-8-macos-signing in v1.21 (D7141-153, D7141-156):
[RFC-0010](../../../rfcs/0010-updates.md) v1.9 ("Motivation", "Install routes",
"Verification beyond TLS", "Signing keys", "Versions", "Alternatives" and
"Changes other documents need" updated for local macOS signing via
`npm run release:sign` and D717a-005 target versions) and
[RFC-0004](../../../rfcs/0004-threat-model.md) v1.23 (REQ-SEC-165 superseding
REQ-SEC-162; T13, T16 and T21 updated to map REQ-BLD-117 to 127 in place
of superseded REQ-BLD-065 and superseded REQ-BLD-096 and restate residual
risks for local Mac signing).

Made by mission 717a-26-unified-rfc-amendments-and-decisions in v1.22
(D717a-012 to 017): [docs/decisions.md](../../decisions.md) v1.47,
[docs/design-principles.md](../../design-principles.md) v1.39,
[AGENTS.md](../../../AGENTS.md),
[RFC-0004](../../../rfcs/0004-threat-model.md) v1.24
(the since-superseded REQ-SEC-166, now REQ-SEC-199, replacing 151; T13
and T14 updated),
[RFC-0007](../../../rfcs/0007-agent-attestation.md) v1.5 (`/merge`-only
`merge.yml`), [RFC-0014](../../../rfcs/0014-harness-evaluation.md) v1.6
(REQ-HRN-150 Plan B toggle and REQ-HRN-151 `pins.yml` >48h schedule check),
and sync updates in RFC-0001, 0005, 0012 and 0015.

Made by mission 65ce-29-environment-proof-tag in v1.25 (D65ce-039,
D65ce-041): [RFC-0000](../../../rfcs/0000-rfc-process.md) v1.1 ("Proof tags"),
[the RFC template](../../../rfcs/TEMPLATE.md) (`[environment]` beside the tag),
`agents/rules/rfcs.md` (invariant RFC-8), `agents/prompts/rfc-writer.md`,
[agentic development](../agentic-development.md) v1.21
(section A's requirements row and section C's feature-list row) and
`docs/features.json` (`F-BLD-043` lists REQ-BLD-200 and 201).

Made by mission 65ce-27-wave-5f-6-forge in v1.27 (D65ce-018, D65ce-036):
[RFC-0004](../../../rfcs/0004-threat-model.md) v1.26 (REQ-SEC-199 superseding
REQ-SEC-166; T13 maps REQ-SEC-199 and the since-superseded REQ-BLD-190,
since-superseded REQ-BLD-191 and since-superseded REQ-BLD-194, now
REQ-BLD-275, 276 and 233), the
[Forge record](../tool-evaluations/electron-forge.md)
v1.2 ("D65ce-018 install"), `agents/rules/build.md` and
`agents/hard-rules.json` (`BLD-1` and `HR-7` check REQ-SEC-199), and
`docs/features.json`.

Made by missions 65ce-31-test-isolation and 2882-56-isolation in v1.29
(D65ce-043, D65ce-051):
[RFC-0005](../../../rfcs/0005-agent-harness.md) v1.20 (REQ-HRN-306 and 307),
[AGENTS.md](../../../AGENTS.md) (the `npm run check` and `npm test` rows of
"Commands"), the tests area rule `agents/rules/tests.md` (invariant
`TST-6`) and `docs/features.json` (`F-BLD-210` lists REQ-BLD-210 to 218
and RFC-0005 REQ-HRN-306 and 307, `failing` pending the proof below).

Mission 65ce-30 added the
[proof-tag check](../../../agents/prompts/compliance-verifier.md#verify-in-this-order)
to the compliance review (S7).

Needed for v1.42 (#473, D1062-009, D2f16-013; v0.0), each with its owner
and tracker. The first two land in the #473 pull request. The others
outlive it, each under an issue that stays open after #473 closes or as
a recorded limit with its owner:

- `.github/workflows/platforms.yml`: the `test-macos` and
  `bootstrap-macos` jobs, the 20-minute limits and the `report-failure`
  condition (REQ-BLD-237 to 239), with the workflow check and its tests
  in `tools/repo-check` (REQ-BLD-244); owner: the author of the #473 pull
  request; tracker: #473.
- `npm run ci:local-mac-check` and `tools/ci/src/local-mac-check.ts`
  (REQ-BLD-240, 241); owner: the author of the #473 pull request;
  tracker: #473.
- Creating the dedicated group and standard account on the maintainer's
  Mac, giving the account its runner checkout, the pinned Node and
  `python3`, and installing and loading the printed LaunchDaemon, by the
  runbook
  [REF-0008-06](0008-repository-build-release-reference.md#ref-0008-06)
  (D2f16-013); owner: the commander, whose authentication the steps need;
  agents run none of them; tracker: #483. Until it is done nothing
  carries local macOS proof, a gap the session commander owns.
- A reader that reports a missing, failing or stale local status; owner:
  the session commander; tracker: #478. Until it ships it asks the
  maintainer for the status before a release and when a pull request
  changes macOS-only code (RFC-0008, "Local macOS check").
- Environment runs, recorded in a pull request's environment evidence: a
  run on `main` with a failed, timed-out or runner-less required job that
  opens or updates the issue (REQ-BLD-239; tracker: #374); one with a
  macOS job that fails or gets no runner while the required jobs pass and
  no issue opens (REQ-BLD-237; tracker: #374, kept open); and one run of
  the installed job on the maintainer's Mac, started by
  `sudo launchctl kickstart` as the dedicated account (REQ-BLD-240;
  tracker: #483). Owner: the session commander. These runs are rollout
  evidence.
  `F-BLD-050` and `F-BLD-240` stay `failing` until a test named
  `<ID> environment:` exists for each `[environment]` row (REQ-BLD-201),
  which a hosted run cannot be; the test plan says the same. For
  `F-BLD-050` that is a recorded limit, owned by the session commander and
  revisited when #374's run is recorded; the `REQ-BLD-240 environment:`
  test comes with #483.
- [RFC-0004](../../../rfcs/0004-threat-model.md): map REQ-BLD-240 and 241
  into its threat table with the shared-machine residual (the limits of
  [REF-0008-08](0008-repository-build-release-reference.md#ref-0008-08));
  owner: the session commander; tracker: #484, whose scope covers T13,
  T14, T16 and T26.
- `README.md`: its platform notes still say a macOS failure opens an issue
  and call macOS CI-tested; change both to the best-effort jobs and the
  local check; owner: the author of the #473 pull request; tracker: #473.
- Throwaway macOS runners, which replace the local check (D1062-010);
  owner: the session commander; tracker: #474.
- The failure issue's title, which names macOS though macOS never opens
  it: rename with the open issue and `harness:status` migrated. No open
  issue covers it (#478 is the status reader's and #374 the live-run
  proof's), so it stands here as a recorded limit beside follow-ups F1
  and F2 below; owner: the session commander, who files an issue when one
  of the three is taken up.

Needed for v1.45 (#502, `D2f16-012`, `D2f16-014`; v0.0), in this order,
each with its owner; tracker: #502 for the first two, and for the last two
the daily `pins.yml` run and pull request #487:

- The 19 citations under `tools/ci/` and `tools/repo-check/` of the two rows
  that REQ-BLD-275 and 276 supersede are repointed in the commit that adds the
  failing tests; owner: the author of the #502 pull request.
- The recorded advisory responses file under `tools/ci/test/` lands with those
  tests, which TC-0008-114, 115, 117 and 118 read; owner: the author of the #502
  pull request.
- The first move of the CodeQL Action pin off `v4.39.3`, by a `pin-bump` pull
  request or by hand while the App's secrets are unset; owner: the maintainer.
- Dependabot pull request #487 (`ws` 8.23.4) is rerun under the fast track of
  REQ-BLD-275; owner: the maintainer.

Made since (D717a-005; confirmed by `git grep` under #477):
[RFC-0012](../../../rfcs/0012-search.md) REQ-SRC-118, 173 and 174 cite
REQ-BLD-124 and 125, and `docs/features.json` `F-BLD-061` lists REQ-BLD-117
to 127; neither superseded REQ-BLD-065 nor superseded REQ-BLD-096 appears in
`rfcs/0012-search.md`, its test plan or `docs/features.json`. The
`release.yml` and `npm run release:sign` work stays open below.

Still needed (v0.0 unless marked v0.1/v0.2 below; D717a-005):

- CodeQL Action ownership (v0.0, RFC-0008 v1.43, owner: the maintainer). The
  Dependabot exclusion of REQ-BLD-272 merges only with or after the lookup fix
  of REQ-BLD-270, 271 and 273, in the pull request that closes #482, so the
  Action always has an automated owner. That pull request also makes the header
  comment of `.github/workflows/codeql.yml` version-neutral and brings the
  header of `.github/dependabot.yml` and the remediation snippet of
  `tools/repo-check/src/workflows.ts` to both exclusions. Fallback while
  `pins.yml` fails or the App's secrets are unset: a person or agent moves the
  Action by hand under REQ-BLD-131 and 132; restoring the Dependabot entry is no
  fallback, since its pull requests fail REQ-BLD-132. Closing condition for pull
  request #394 (owner: the maintainer), the real-environment observation of
  REQ-BLD-270, 272 and 273 (REQ-BLD-271's failure reporting shows only when a
  run fails)
  ([REF-0008-10](0008-repository-build-release-reference.md#ref-0008-10)): three
  observations are recorded on #394 as comments, each with its run URL or
  commit. (1) The URL of the first `pins.yml` run after the merge whose job
  summary shows the CodeQL evaluation: a move, a pending move while the App's
  secrets are unset, or its candidates `waiting`; a red run counts when its
  summary shows one of these. (2) The CodeQL pin on `main` stands at or above
  `v4.39.5`, the version #394 proposed on 2026-12-31, moved by a `pin-bump` pull
  request or, while the secrets are unset, by hand from the pending list. (3) In
  the first Dependabot `github-actions` run after the merge, Dependabot opens no
  new CodeQL pull request and pushes no update to #394; Dependabot closing #394
  itself counts as passing. Observation (3) is a regression check: no release
  above #394's proposal leaves Dependabot's 30-day cooldown before 2027-01-08,
  so until that date it gives the same result whether or not the wildcard
  matches. The maintainer closes #394, or leaves it closed, once all three are
  recorded. The wildcard of REQ-BLD-272 stays unproved (owner: the maintainer)
  until the first Dependabot `github-actions` run after a CodeQL release above
  the pin has passed that cooldown opens no CodeQL pull request; the maintainer
  records that run on #394 as a fourth comment. Failure actions: a run in (1)
  whose summary lacks the CodeQL evaluation follows the remedy of the row that
  failed and is rerun; a candidate still `waiting` delays (2) until it is 30
  days old; if Dependabot opens a CodeQL pull request or updates #394, in (3) or
  in that later run, the wildcard misses the sub-path names, so the maintainer
  closes that pull request, files an issue for a successor of REQ-BLD-272 that
  lists each sub-path name and repeats the fourth comment's observation once the
  successor merges. The re-pin rule, the advisory block and the high-severity
  fast track are #502.
- REQ-BLD-202 and 203 (v0.1): the retagging (issue #178; a retag keeps
  the ID, D65ce-064) and `dependsOn` (issue #179), each proved by its
  "Test plan" row.
- REQ-BLD-213's environment test under a real git hook (v0.1, issue #276).
- Enforcement of REQ-BLD-219 on each OS (v0.0, issue #329, D2882-007).
  Detection of changes to existing home files stays at v0.1 (issue #300).
- The temporary exclusions `LEAK-X1` and `LEAK-X2`, removed or replaced
  by attribution (v0.0, issue #253).
- The leak check in a CI job (v0.0, issue #244), the `npm_config_*`
  values that still point into the real `HOME` under the module (v0.0,
  issue #245), and the `red-first` and `test-integrity` runners that start
  `node --test` without the module (v0.0, issue #246).
- The end-to-end tier (v0.1, Wave 5F-5a): its runner loads
  `tools/repo-check/src/test-isolation.ts` or gives each run the same
  environment ("Test isolation and the leak check").
- macOS metadata files (v0.1, D65ce-036): the REQ-BLD-235 skip, replacing
  REQ-BLD-184, and its test in `tools/repo-check/src/tool-pins.ts`
  (mission 65ce-23, after mission 65ce-27's Forge pull request merges) and
  `tools/repo-check/src/workflows.ts` (mission 65ce-24), which turn
  `F-BLD-184` `passing`; the same skip in the `apps/desktop` tests that
  select repository files by suffix
  (mission 65ce-24); folder ingest in
  [RFC-0003](../../../rfcs/0003-ingest-adapters.md) (D65ce-037, mission
  65ce-25); and each machine's global excludes file in aitools
  (nobul-tech/aitools#253).
- Release signing and two-stage workflow scaffolding (v0.1, D717a-005):
  `.github/release-config.json`, `tools/ci/src/release-sign.ts`
  (`npm run release:sign`, REQ-BLD-118, 122 to 126), two-stage
  `.github/workflows/release.yml` (REQ-BLD-117, 120, 121, 127) and the
  `tools/repo-check` workflow/action guard (REQ-BLD-119).
- [RFC-0004](../../../rfcs/0004-threat-model.md) (v0.1, D717a-005): reconcile
  REQ-SEC-160 for maintainer-gated `main`-checkout merge jobs on fork pull
  requests (T13, T14, T16, T24 and T26 already map REQ-BLD-111, 112 and
  116 and the since-superseded REQ-BLD-113 to 115, now REQ-BLD-134 to 136,
  RFC-0007 REQ-HRN-102 to 104, the four issue-writing jobs and the `mutation`
  and `harness-eval` artifact/cache residual risks as of v1.22).
- Remaining Phase 3 items for v1.19, v1.22 and RFC-0007 v1.4 (Option B
  `attest`, `ci.yml`'s `trailers` `pull-requests: read`, `agy.ts`,
  `.github/PULL_REQUEST_TEMPLATE.md`, `ci:pr-provenance`, `pr.yml`'s
  `pr-provenance` job, `ci:merge`, `merge.yml` and `viewsesh-bot[bot]` in
  `.github/bot-authors.json` are on `main`): live probe of
  `/collaborators/{actor}/permission` under `GITHUB_TOKEN`, updating
  `merge.yml` and `ci:merge` to `/merge`-only (REQ-BLD-134 to 136,
  D717a-012, D717a-015), implementing REQ-BLD-128, REQ-BLD-272 (which
  replaced REQ-BLD-129), REQ-BLD-131 to 133 and REQ-BLD-233, which
  replaced REQ-BLD-194 (itself replacing REQ-BLD-130), and updating
  `docs/features.json` and `agents/rules/build.md` from superseded IDs.
- With the scaffolding (mission 7141-70): `gates.yml` and
  `gates:review` (RFC-0005 REQ-HRN-263, 081); the `check` job's checkout
  with `fetch-depth: 0` in `ci.yml` and `platforms.yml` (REQ-HRN-082);
  the action, owner and due date in `report-failure`'s issue body; the
  `harness-eval` label in `.github/settings.json`; and, with
  `harness:scheduled` and `harness:status`, `harness-eval.yml` with its
  `harness-status` job.
- `harness-eval.yml`'s `harness-eval` job, once Claude Code has its
  tool-evaluation record and pin, after records for `actions/cache`,
  `actions/upload-artifact` and `actions/download-artifact` (D7141-080),
  which the `package` job's artifacts also use.
- `release.yml`'s `harness-review` job (v0.1), with the release workflow.
- [RFC-0014](../../../rfcs/0014-harness-evaluation.md): the check of
  `gates.yml`'s schedule (RFC-0008, "Unresolved questions"); v1.2 (pull
  request #45) already names `harness:status`'s `--issues` and
  `--release <tag>` modes (REQ-HRN-208, 249).
- Follow-ups that need a requirement, targeted for v0.1 in a later
  amendment of RFC-0008:
  - F1, `report-failure`'s issue body. REQ-BLD-239 asks only that it name
    the run, its event and the commit, and its test checks only those, so
    the action, owner and due date that RFC-0008 v1.16 added are design
    text, and the body leaves out the needed jobs' results, which would
    tell a runner outage (`abandoned`) from a code fault. Suggested: a new
    REQ-BLD requirement that supersedes REQ-BLD-239 and adds those
    fields, passed through `env:` (REQ-BLD-053), with REQ-BLD-239's test
    row extended to read them from the generated body; or none, if
    RFC-0014's `harness:status` derives the owner and due date from the
    fixed title and the issue's opening date, as REQ-HRN-238's due-date
    rule allows.
  - F2, least privilege of the new jobs. No requirement covers
    `gate-review`'s permissions and `main`-only condition or
    `harness-review`'s permissions (REQ-BLD-239 covers `platforms.yml`,
    RFC-0014 REQ-HRN-234 and 242 cover `harness-eval.yml`). Suggested: a
    requirement in RFC-0005 for `gates.yml` and a new REQ-BLD requirement
    for `release.yml`'s `harness-review`, each with a workflow-check test
    row that finds exactly the permissions "CI workflows" gives the job
    and, for `gate-review`, its `main`-only condition.
- `agents/prompts/code-reviewer.md`: REQ-BLD-097 and 098, in its "Test
  integrity" and "Tests first" steps.
- The mutation tool's evaluation record (v0.1), then `npm run mutation`, the
  `mutation` and `mutation-full` jobs, and the "Surviving mutants" section
  of the pull request template (REQ-BLD-099 to 102).
- `tools/repo-settings` enforcement (v0.0/v0.1, D717a-002, D717a-004,
  D717a-005): `npm run repo:settings -- --check` verifying server-side
  rulesets and `release`-environment rules per REQ-BLD-116 (checked-in
  per-harness `permissions.allow` settings per
  [RFC-0005](../../../rfcs/0005-agent-harness.md) REQ-HRN-080, superseding
  REQ-HRN-282, and `tools/repo-check`'s zero-release-deny check landed with
  v1.20).
- `ci.yml` and `platforms.yml`: their other jobs (`check`, the
  platform-matrix jobs, `e2e`, `package`, `bootstrap` and `file-tree`)
  arrive with the scripts they run, the `floor` job setting up its floor
  release with the same SHA-256 check (REQ-BLD-013); `pins.yml` arrives
  with the App (v0.0; floor v0.1; v0.2 App split & `gh attestation verify`).
  Each job that lands in `platforms.yml` is a required job on its Windows
  and Linux runners, joins `report-failure`'s `needs` and condition, and
  takes a best-effort macOS twin (REQ-BLD-237, 239).

## REF-0008-02

One-time repository bring-up checklist (referenced from
[RFC-0008, "Bring-up"](../../../rfcs/0008-repository-build-release.md#bring-up)):

Steps 1 to 3 are done: the security settings are on (D7141-075), the
leak check was clean, and `main` was squashed and pushed on 2026-12-09,
in a SHA-256 repository, with `origin` configured. Steps 4 and 5 are
pending. Order:

1. The repository's security settings are turned on with `gh`
   (D7141-075): secret scanning, push protection, private vulnerability
   reporting, Dependabot alerts and security updates and Discussions on,
   the wiki off.
2. The guards and the verified leak check, gitleaks over the tree and the
   history included, land on the local `main` (D7141-010, D7141-063);
   until then agents merge mission branches locally whenever a merge
   makes sense (D7141-087). The history scan passes
   `--log-opts="--all --full-history --diff-merges=first-parent"`, since
   `git log` shows no patch for a merge commit without a `--diff-merges`
   option and gitleaks drops its own `--all` once `--log-opts` is given;
   `gitleaks dir` scans the tree
   ([gitleaks record](../tool-evaluations/gitleaks.md), S17 to S19).
3. `main` is squashed to one root commit, the earlier history kept only
   on the commander's machine (D7141-066), then pushed.
4. The scaffolding pull request adds the workflows and `tools/`: the
   `guard` job runs `ci:secret-scan` on every pull request, and lefthook's
   pre-commit hook runs `secret-scan` over the staged changes once
   lefthook lands (REQ-SEC-154, D7141-063).
5. An agent or the maintainer runs `npm run repo:settings`, which applies
   the committed rulesets and `.github/settings.json` (REQ-BLD-057,
   REQ-BLD-116; D717a-004). From then on every change reaches `main` by
   pull request.
