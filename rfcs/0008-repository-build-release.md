# RFC-0008: Repository, build and release

- Status: Accepted (2026-12-09, D7141-107)
- Created: 2026-12-09
- Authors: mission 7141-33-repo-rfc for session commander 7141 (Claude
  Code), for the maintainer; v1.1 by mission 7141-38-rfc8-v11; v1.2 by
  mission 7141-46-followups; v1.3 by the session commander; v1.4 by
  mission 7141-51-accept-fixes; v1.5 by mission 7141-54-followups; v1.6
  by mission 7141-55-rfc8-accept; v1.7 by mission 7141-58-rfc8-followup;
  v1.8 by mission 7141-60-squash-merge; v1.9 by mission
  7141-62-rfc8-accept; v1.10 by mission 7141-73-harness-rfcs; v1.11 by
  mission 2e00-16-amend-rfc4-8 and orchestrator 7141-68-search-rfc; v1.12
  by mission 7141-75-spike-amendments; v1.13 by mission
  7141-74-files-logging-rfc and orchestrator 7141-77-pr34-finish; v1.14
  by mission 7141-76-oidc-docs; v1.15 by mission 7141-83-accept; v1.16
  by mission ba50-8-rfc8-gates of orchestrator 7141-81-context-evals;
  v1.17 by mission 305f-15-ci; v1.18 by mission 40ff-7-pr51; v1.19 by
  mission 40ff-11-rfc7-8-merge; v1.20 by mission 104d-2-rfc8-rfc10 of
  orchestrator 717a-2-decisions-allow-rules; v1.21 by mission
  717a-8-macos-signing; v1.22 by mission
  717a-26-unified-rfc-amendments-and-decisions; v1.23 by mission
  65ce-18-features-proof-check; v1.24 by mission
  65ce-23-ignore-macos-metadata; v1.25 by mission
  65ce-29-environment-proof-tag; v1.26 by mission 65ce-12-1-rfc-0016; v1.27 by
  mission 65ce-27-wave-5f-6-forge, v1.28 by mission 2882-53-rfc21,
  v1.29 by missions 65ce-31-test-isolation and 2882-56-isolation,
  v1.30 by mission 2882-56-isolation, v1.31 by session 2882 with missions
  2882-96-protected-ci and 2882-101-windows-and-delivery
- Supersedes:
- Superseded by:

Versions:

- v1.34 (2026-12-19, mission 560b-4-engineering-delivery) aligns live
  delivery, maintenance and attestation references with D0ea4-001,
  D65ce-048 and D65ce-055. Implementation stays separate.

- v1.33 (2026-12-19, mission 6105-4-former-amendments) moves the process
  rules to RFC-0000 following 65ce-29-A's finding in #195 (S12). It
  clarifies coverage checks and the status of RFC-0014 and RFC-0016.

- v1.32 (2026-12-16, mission 2882-111-pr-title-contract) links
  the local command and workflow to RFC-0016's title checks (D2882-044).
  REQ-BLD-052 and 053 stay unchanged.

- v1.31 (2026-12-15, session 2882, missions 2882-96 and 2882-101, by pull request,
  D7141-056) describes the opt-in macOS runner and its limits for
  REQ-BLD-219 (session 2882, RFI 13).
- v1.30 (2026-12-15, mission 2882-56-isolation, by pull request,
  D7141-056) adds REQ-BLD-219 and its environment test plan. D2882-007
  requires Git state preservation in v0.0 (issue #329).
- v1.29 (2026-12-15, missions 65ce-31-test-isolation and 2882-56-isolation,
  by pull request, D7141-056) adds REQ-BLD-210 to 218 for test
  environments and checks for added files (D65ce-043). The test scripts,
  format and lint checks and `features:check` load the isolation module.
  The leak check includes RFC-0005 v1.20's attestation checks (D65ce-051)
  and the temporary exclusions in issue #253. The script contract, design
  and test plan include the extra checks for #288 and #301. Remaining
  work includes #244, #276, #300 and #329.
- v1.28 (2026-12-15, mission 2882-53-rfc21, #173) adds the v0.1
  development command, platform packaging flavour and release-candidate
  versioning (REQ-BLD-140, 141) under
  [RFC-0021](0021-developer-experience-and-releases.md).
- v1.27 (2026-12-14, mission 65ce-27-wave-5f-6-forge; by pull request,
  D7141-041, D7141-056): D65ce-018 (the commander: "make an exception
  approving the dependencies of the forge version we have pinned so we can
  ship the app whenever we want, not wait until next year") and D65ce-036
  (macOS metadata ignored by every tool). Adds REQ-BLD-190 (version-scoped
  age exceptions in `ci:dependency-gate`, each version listed under a
  commander decision), REQ-BLD-191 (their `approvedPackages` shape),
  REQ-BLD-192 (macOS metadata left out of the packaged app, tagged
  `[environment]`), REQ-BLD-193 (the packager's Vite entries exist) and
  REQ-BLD-194, which supersedes REQ-BLD-130 by adding the version-scoped
  exception to the gate's rule, with their test rows. "Toolchain" records
  the install that landed in place of the 2027-01-07 wait, "Builds"
  describes the packager, "Script contract" adds `make`, and "Changes
  other documents need" lists the other files the change touches. This
  RFC's and the build rule's live citations move from REQ-BLD-130 to
  REQ-BLD-194 and from RFC-0004 REQ-SEC-166 to REQ-SEC-199 (RFC-0004
  v1.26); issue #187 tracks the citations left in other files. Numbered
  v1.27 because missions 65ce-29's v1.25 and 65ce-12-1's v1.26 reached
  `main` first. Doc review 65ce-27-e-3, no requirement changed: REQ-BLD-130's
  "Superseded by" note names v1.27, "Toolchain" says why `tar`'s age was
  lifted, and two adjacent parentheses in "Builds" merge.
- v1.26 (2026-12-14, mission 65ce-12-1-rfc-0016, writer
  65ce-12-1-3-amend-0005-0008-0004; by pull request, D7141-056; no
  requirement changed, D7141-041): links
  [RFC-0016](0016-change-delivery-lifecycle.md), the change delivery
  lifecycle (D65ce-019, recorded by mission 65ce-11). "CI workflows": the
  `pr.yml` row lists all eleven of its jobs, a planned `pr-api-review.yml`
  row carries the advisory API review (RFC-0016 REQ-DLV-070 to 075;
  D65ce-024, recorded by mission 65ce-11, partly reversing D717a-001;
  threat RFC-0004 T27), and `gates.yml` gains the planned report-only
  `maintenance` job (REQ-DLV-050); the prose on session-driven reviews,
  the federation rule's first use and the issue-writing jobs follows.
  "Script contract": `check` keeps `lint:md`, which frozen REQ-BLD-029
  binds, and gains the checks `package.json` runs; the pull-request
  scripts row lists `ci:pr-metadata` and `ci:pr-size` and drops
  `ci:trailers`, which `package.json` lacks (note
  [65ce-7](../docs/research/65ce-7-pr-process.md), section 5); and
  `pr:preflight` (REQ-DLV-013, 014) and `maint:worktrees` (REQ-DLV-050)
  join as planned rows. "Branches and merging" links RFC-0016 and
  RFC-0005 REQ-HRN-080 (superseding REQ-HRN-282). Motivation and
  Unresolved questions note D65ce-024; a new Unresolved question records
  that `package.json`'s `check` lacks `lint:md` (REQ-BLD-029, RFC-0005
  REQ-HRN-013), tracked by issue #159. Table separator rows gain spaces
  around their pipes, so this file passes MD060 under `npm run lint:md`
  (cosmetic, D7141-049). After design review 65ce-12-1-4 round 1: five
  issue-writing jobs, `gates.yml` with two ("CI workflows", `merge.yml`,
  "Security and privacy"); `pr-api-review.yml` runs only for pull requests
  from this repository (RFC-0004 REQ-SEC-160); the `merge.yml` design and
  the `ci:merge` row link RFC-0016 REQ-DLV-030's `Depends on:` gate; and
  citations of RFC-0005 REQ-HRN-262 and 264 move to their successors
  REQ-HRN-082 and 081. After doc review 65ce-12-1-5: "Still needed" cites
  REQ-HRN-082 and "Security and privacy" REQ-HRN-080, in place of
  superseded REQ-HRN-262 and 282, and its issue-writing bullet is
  reworded; "Naming conventions" lists the planned
  `Repository maintenance due` title, and the `gates.yml` bullet no longer
  calls `gate-review` its one job. Renumbered from v1.23, v1.24 and
  v1.25 after merging `main`, where those versions are missions 65ce-18's,
  65ce-23's and 65ce-29's (compliance checks 65ce-12-1-6).
- v1.25 (2026-12-14, mission 65ce-29-environment-proof-tag; by pull
  request, D7141-056): D65ce-039 (the commander, RFI 65ce-19: "19) yes as
  suggested, decision"; recorded by mission 65ce-28) and
  [note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md), E2
  and E8. Adds REQ-BLD-200 (a test named `<ID> environment: ...` is an
  environment test), REQ-BLD-201 (`features:check` fails a `passing`
  feature whose `[environment]` requirement has no environment test in
  its listed files) and two v0.1 rows: REQ-BLD-202 (retag the
  requirements whose subject runs outside the test process) and
  REQ-BLD-203 (`dependsOn` in `docs/features.json`), each with its
  failure action (D40ff-008). RFC-0000 v1.1 defines the tag ("Proof
  tags"); this version updates "Test-first gates", "Amendments to
  RFC-0000", "Script contract", "Changes other documents need",
  "Alternatives" and "Test plan". Doc review 65ce-29-A-docrev, no
  requirement changed: the proof-tag bullet of "Amendments to RFC-0000"
  links RFC-0000's "Proof tags" instead of restating it, and four
  sentences of the touched sections read more plainly. Numbered v1.25
  because mission 65ce-23's v1.24 reached `main` first.
- v1.24 (2026-12-14, mission 65ce-23-ignore-macos-metadata; by pull
  request, D7141-056): D65ce-036 (the commander's decision, quoted in
  [decisions.md](../docs/decisions.md)). Adds REQ-BLD-180 to 185:
  `.gitignore` ignores `.DS_Store` and AppleDouble `._*` at every depth, a
  check fails on a tracked one, no workspace's npm package holds one, and
  the fixture generators, the repository tools under `tools/` and the
  lint, format and test commands skip both. Adds Design, "macOS metadata
  files", and its Test plan rows; no earlier requirement changed. The
  product's folder ingest is RFC-0003's, and the Electron Forge packager's
  ignore list belongs to REQ-BLD-190 to 199 (reserved for mission 65ce-27,
  [RFC index](README.md)). A walker whose own filter admits no metadata
  file keeps that filter under a guard test (REQ-BLD-184); REQ-BLD-182
  names its fix and REQ-BLD-185 says the test commands run no metadata
  file as a test, after reviews d0ff-3a and d0ff-3b. "Changes other
  documents need" lists the walkers still to change. Doc review
  d0ff-3c-doc-review: rewrote the 14 compact table dividers so `MD060`
  passes, linked the D65ce-036 quotation to its decision row, and
  corrected two Design claims (where the REQ-BLD-181 check runs; the
  generators' import precedent); on re-review, cut the npm bullet's
  restatement of REQ-BLD-182 and an undefined "open-actions list".
- v1.23 (2026-12-13, mission 65ce-18-features-proof-check; by pull
  request, D7141-056): D65ce-027 (commander, RFI 65ce-8-2: "shouldnt we
  have a test to prove as its rfc tags it?"). Adds REQ-BLD-137 (a test
  declares its proof kind in its name: `property:` after its requirement
  IDs), REQ-BLD-138 (`features:check` fails a `passing` feature whose
  `[property]` requirement has no property test in its listed files) and
  REQ-BLD-139 (the same for an untested `[example]`, untagged or undefined
  requirement), each with its failure action (D40ff-008). Adds a proof-tag
  bullet to "Amendments to RFC-0000" and updates "Test-first gates",
  "Script contract" and "Test plan".
- v1.22 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions;
  by pull request, D7141-041, D7141-056): D717a-012 to 017 and research
  [717a-5](../docs/research/717a-5-age-gated-dep-updates.md). Adds
  REQ-BLD-128 to 136 (D40ff-008), superseding 044, 068, 087, 088, 093, 094
  and 113 to 115; updates Design, Security and privacy, Test plan and closes
  the transitive D7141-070 question (D717a-014). Doc review
  4dfd-8-docrev-rfc8, no requirement changed: wrapped three >80-char lines,
  updated `MD060` dividers on the eight v1.22-modified tables, replaced
  stale `REQ-SEC-151` and `REQ-BLD-088` citations in active Design text and
  reconciled Node's `max(index.json, published_at)` note, added `D717a-017`
  (`HARNESS_EVAL_CI_ENABLED`, RFC-0014 REQ-HRN-150) to `CI workflows` and
  `D717a-012` to `017` plus `717a-5` to Motivation, updated "Changes other
  documents need" (`ci:pr-provenance` already on `main`), and fixed minor
  wording in "Toolchain", `merge.yml` and "Security and privacy".
- v1.21 (2026-12-12, mission 717a-8-macos-signing; by pull request,
  D7141-056): carries D7141-153 (App Store Connect team API key in the
  commander's login keychain profile `viewsesh-notary`) and D7141-156
  (commander, RFI 7141-133: "sign and notorize wherever it is easiest.  i
  like automating it as much as possible", read as local macOS signing,
  notarization and stapling on the commander's Mac by one command alongside
  update-manifest signing, with no Apple credential in GitHub secrets).
  REQ-BLD-065 is superseded by REQ-BLD-117 (Windows signing where secrets
  are configured, with failure action per D40ff-008) and REQ-BLD-118, 124
  and 125 (`npm run release:sign -- <tag>` draft fetch/verify, inside-out
  `codesign --force`, notarization/stapling/re-archiving and local verify).
  REQ-BLD-096 is superseded by REQ-BLD-120 (signed-build constant bound to
  committed `.github/release-config.json`), REQ-BLD-121 (`release.yml`
  Stage 2 cryptographic/Gatekeeper and Stage 1 `app.asar` verification on
  `xcode-27`) and REQ-BLD-127 (Stage 2 `--ref <tag>` enforcement, Stage 1
  non-macOS `gh attestation verify` gate, signed macOS smoke/network run
  and release-notes/manifest checks before `publish`). New REQ-BLD-119
  forbids Apple signing/notarization secrets or commands across
  `.github/workflows/` and `.github/actions/`; REQ-BLD-122 updates macOS
  `size` and `sha256` entries, verifies non-macOS entries unchanged, signs
  and verifies `viewsesh-update.json` locally before any draft upload, and
  supports mid-upload recovery; REQ-BLD-123 enforces credential isolation;
  REQ-BLD-126 runs local preflight guards (including Ed25519 key checks and
  non-secret keychain probes) before touching draft assets. Adds Design,
  "macOS signing" (verified against Apple's notarization docs and macOS
  27.0 `codesign(1)`, `notarytool(1)`, `stapler(1)`, `spctl(8)`, `ditto(1)`
  and `hdiutil(1)` man pages), updates Motivation, "Naming conventions",
  "Build identity", "Script contract", "CI workflows" (two-stage
  `release.yml` with Stage 2 permissions), "Branches and merging", "Changes
  other documents need" (D717a-005 target versions), "Not in this RFC"
  (RFC-0004 REQ-SEC-165), "Alternatives", "Security and privacy" and Test
  plan, and replaces two pre-squash `5f6ef0a` citations with root commit
  `d505f5d`. Design review 7edc-1-desrev-macos-signing (round 1, accept
  after fixes) applied: B1 (Stage 2 `--ref <tag>`, Stage 1 attestation
  verify, `app.asar` check, Stage 2 permissions, RFC-0004 REQ-SEC-165), B2
  (preflight Ed25519 key checks and prepare-and-sign-before-upload), B3
  (committed `.github/release-config.json` `macosSigned`/`macosTeamId`), B4
  (`codesign --force`, `ditto -x -k`, JSON `status === "Accepted"` and
  `--timeout`, consistent `.dmg` flow, pinned `TeamIdentifier`, bundle ID
  and `Timestamp`), B5 (split into single-obligation REQ-BLD-117 to 127),
  B6 (RFC-0004 T16), and N1 to N6. Doc review 7edc-2-docrev-rfc8, no
  requirement changed: fixed line 65's `MD004` `+` wrap and line 562's
  81-char wrap, updated `MD060` dividers on the six tables added or
  modified in v1.21, replaced pre-squash `5e35c74` with root commit
  `d505f5d`, added `"Motivation"` to RFC-0010 v1.9's summary, moved pull
  request #25's landed fixture-generator items out of "Still needed", and
  standardized prose requirement IDs and `Resources/app.asar` phrasing.
  Compliance verification 7edc-5-compliance-verifier applied: Stage 1
  attests and uploads its macOS `Resources/app.asar` and build-identity
  record as a GitHub Actions workflow artifact (off the draft release,
  preserving REQ-BLD-084), verified by Stage 2 via `gh attestation verify`
  at `refs/tags/<tag>`; Stage 2 also verifies the unsigned macOS draft
  asset via `gh attestation verify` when `macosSigned: false`; REQ-BLD-118
  clarifies verifying the downloaded unsigned macOS `.zip` and
  cross-checking `viewsesh-update.json`'s macOS entry against
  `SHA256SUMS`.
- v1.20 (2026-12-12, mission 104d-2-rfc8-rfc10 of orchestrator
  717a-2-decisions-allow-rules; by pull request, D7141-056): session 717a
  decisions D717a-001 to D717a-005. REQ-BLD-073 is superseded by
  REQ-BLD-116 (D717a-002 supersedes D7141-102): deployment approvals, the
  `release` environment, rulesets, repository settings, release publication
  and npm publication are enforced server-side through committed rulesets
  (REQ-BLD-056), the `release` protected environment (REQ-BLD-064) and
  least-privilege identity/token RBAC (D7141-084), with non-zero check
  exits and explicit remediation actions (D40ff-008); checked-in harness
  allow rules live in [RFC-0005](0005-agent-harness.md) REQ-HRN-282 instead
  of release-action deny entries. "CI workflows" and "Unresolved questions"
  close the second-OIDC-rule and CI-review-action pending notes: CI keeps
  only the single `main`-scoped Anthropic OIDC federation rule and pull
  request reviews stay session-driven (D717a-001, settling D7141-017 and
  narrowing D7141-142). "Rulesets" and "Bring-up" step 5 authorize agents
  or the maintainer to run `npm run repo:settings` (D717a-004). Motivation,
  "Branches and merging", "Changes other documents need", "Security and
  privacy" and Test plan follow, applying D717a-003 harness-parity naming
  and noting D717a-005 target-version scheduling. Doc review
  104d-11-docrev-rfc8, no requirement changed: aligned the
  `harness:scheduled` Script contract row with D717a-007 (maintainer or
  agent LaunchAgent install); updated "Bot pull requests" for PR #69's
  `viewsesh-bot[bot]` entry; updated "Changes other documents need" and
  "Security and privacy" for RFC-0004 v1.22's T13/T14/T16/T24/T26 mappings
  and the already-shipped v1.19/v1.20 artifacts; added Antigravity to the
  REQ-BLD-116 Test plan row (D717a-003); and tightened this entry.
- v1.19 (2026-12-11, mission 40ff-11-rfc7-8-merge; by pull request, D7141-056):
  Option B `trailers` push check and curated `.github/workflows/merge.yml`
  web/mobile merge workflow (D40ff-002, D40ff-004, D40ff-008, D40ff-009).
  REQ-BLD-054 is superseded by REQ-BLD-111 and REQ-BLD-086 by REQ-BLD-112:
  on a push to `main`, `trailers` (with `contents: read` and
  `pull-requests: read`) runs RFC-0007 REQ-HRN-102's multi-paragraph Option B
  check (accepting GitHub web `COMMIT_MESSAGES` merges and, when
  `github.actor` matches a `"merge_app": true` entry in
  `.github/bot-authors.json`, the merged pull request's author), fails loudly
  on blank or title-only squash bodies for non-bot commits, and prints
  RFC-0007's recovery steps (D40ff-008). New REQ-BLD-113 to 115 specify
  `.github/workflows/merge.yml` (split into read-only secret-free `authorize`,
  secret-free `report-block` and maintainer-gated `merge` jobs, passing
  `zizmor --persona pedantic`) and its `ci:merge` contract script (triggered
  by `ready-to-merge` label or `/merge` comment; checks out `main` only per
  REQ-SEC-161; verifies maintainer permission and live `main` required checks
  before mounting the GitHub App token of D7141-122; runs `attest squash-body`
  and verifies `head` matches `checked_head_sha`; removes the label and
  squash-merges under the App token so `on: push` workflows fire and the
  squash author defaults to the PR author; stays inactive until the App is
  created, like `pins.yml`; every failure condition specifies its remediation
  action). `pr.yml` adds `pr-provenance` (`ci:pr-provenance`, RFC-0007
  REQ-HRN-104) with bot exemption in "Bot pull requests". "Naming
  conventions", "Script contract", "CI workflows", "Commit identities",
  "Rulesets", "Branches and merging", new "Curated web and mobile merge
  (`merge.yml`)", "Changes other documents need" (noting RFC-0004 T14/T24 and
  REQ-SEC-160 follow-up), "Security and privacy" and Test plan follow;
  `jose@nobul.tech` replaces earlier unnamed-address wording (D40ff-004).
  Design review 7cbd-1-desrev-rfc7-8 (round 1, accept after fixes) applied:
  B1 (`trailers` `pull-requests: read`), B2 (`merge.yml` `checks: read`,
  `statuses: read`, live `rules/branches/main` source, collaborator check
  without undefined allowlist), B3 (job-level `if:`, `authorize` /
  `report-block` / `merge` secret isolation, `zizmor --persona pedantic`,
  anti-spam on unauthorized comments), B4 (`pr-provenance` / `ci:pr-provenance`
  and bot exemption), B5 (bot exemption on blank/title-only commits), N1
  (`squash.head === checked_head_sha` TOCTOU check), N2 (all non-2xx merge
  rejections, App-token/API failure row, exit codes), N3 (`"merge_app": true`
  in `.github/bot-authors.json`), N4 (stale REQ-BLD-054 in Bot pull
  requests) and N7 (dual-event concurrency key and human-only `Signed-off-by`
  caveat). Doc review 7cbd-3-docrev-rfc8, no requirement changed: escaped
  `||` in the REQ-BLD-113 to 115 Test plan row (MD056), rewrapped lines over
  80 characters in "Bot pull requests" and "Curated web and mobile merge
  (`merge.yml`)" (MD013) plus uneven breaks in "Commit identities" and
  "Rulesets", joined the "Still needed" list, standardized bold list
  lead-ins to `**Label.**` and table-row grammar, named `merge.yml` beside
  the other App-token sections in "CI workflows", noted `.agents/` and
  D40ff-006/010 in the `AGENTS.md` summary, and excluded superseded
  REQ-BLD-054 and 086 from the active security-requirement list.
- v1.18 (2026-12-11, mission 40ff-7-pr51; by pull request, D7141-056):
  "Changes other documents need" records pull request #51's
  `.github/workflows/codeql.yml`, the triage of the three Phase 2
  findings in `fixtures/synthetic/generators/` and the updated
  [codeql-action.md](../docs/engineering/tool-evaluations/codeql-action.md)
  record, and drops the `codeql.yml` item from "Still needed" (D7141-119,
  RFI 305f-5); no requirement changed. Doc review 1cdc-1-docrev-rfc8, no
  requirement changed: "Changes other documents need" rewrapped so `#51:`
  does not open a line (MD018), names `contents: read` beside
  `security-events: write` on `codeql.yml`'s job, and records
  `codeql-action.md`'s REQ-SEC-160 citation and pull request #51 updates
  beside the RFC-0008 v1.17 citation; "its three Phase 2 findings" above
  changed to "the three Phase 2 findings".
- v1.17 (2026-12-10, mission 305f-15-ci; by pull request, D7141-056):
  the CI scaffolding. New REQ-BLD-104 and its test row:
  `npm run ci:versions` prints the Node, bundled SQLite and Python
  releases a job runs, and fails on a difference from `.node-version`
  (or the floor), from the SQLite that `tool-pins.json` records for that
  Node, or from `.python-version`'s minor version; no other requirement
  changes. "Toolchain pins" adds a row for a version an Action installs
  by default (the CodeQL bundle under `tools: linked`), dated by the
  `published_at` of the bundle's GitHub release; the release-binary row
  names `gh` (D7141-113), and the Node row the SQLite each release
  bundles. "Toolchain" says that the Node setup action installs the
  `packageManager` npm; that REQ-BLD-012's `engines.node` may name an
  `M.m.p` release of the `.node-version` major no later than the pinned
  one, since `engine-strict` would refuse the pinned Node under a later
  floor (RFI 305f-7, review after); and that the oracle runner tries
  `python3.<minor>`, `python3`, `python`, then on Windows `py -3.<minor>`
  and `py -3`, keeping the first interpreter of `.python-version`'s minor
  version (RFI 305f-9). "Script contract": `ci:fetch-tool` installs into
  `.tools/` and adds to `GITHUB_PATH`; `ci:secret-scan` resolves each
  revision before it scans, since gitleaks 8.30.1 reports a clean scan
  when its own `git log` fails; `ci:workflow-lint`'s zizmor also covers
  `.github/actions/`; new rows `ci:versions` and `ci:release`, the
  release-please CLI run with the release tool's GitHub App token
  (D7141-122). D7141-122 also closes "Which release tool?", names the
  tool in "Versions and changelog", and is cited where "Toolchain pins"
  and "Bot pull requests" pointed to that question. "CI workflows": Node
  setup is the local action `.github/actions/setup-node`, in place of
  `actions/setup-node` (D7141-093); the release tool's Action leaves the
  exempt steps (D7141-122); `report-failure` checks out the repository
  with `contents: read` beside `issues: write`, sets up Node and runs the
  pinned `gh` that `ci:fetch-tool` installs (D7141-113), as the
  `trailers` job does; the `test` jobs run `ci:versions`. The test plan's
  YAML checks are the workflow and Dependabot checks, with `yaml` 2.9.1
  (D7141-136); the rulesets are JSON. "Changes other documents need"
  records this mission's changes. Doc review 305f-15-11, no requirement
  changed: the wording and wrapping of these changes, and REQ-BLD-104's
  row moved after REQ-BLD-094's. On its RFI 305f-15-11-1, REQ-BLD-088's
  test row adds the CodeQL bundle among the pins it changes. Doc review
  77c7-1-docrev-rfc8 after the merge with v1.15 and v1.16, no requirement
  changed: `py -3.<minor>` in place of `py -<minor>`; `report-failure`'s
  `issues: write` limit scoped to `platforms.yml` in "CI workflows";
  "Toolchain pins" "Records:" and "Changes other documents need" updated
  for D7141-113, D7141-119, pull request #19's `test` script and pull
  request #47's `.gitignore` and `docs/features.json`.
- v1.16 (2026-12-10, mission ba50-8-rfc8-gates of orchestrator
  7141-81-context-evals; by pull request, D7141-056): Design text for the
  commander's D7141-152 (every harness evaluation runs on a schedule, and
  each of its outcomes has a predetermined action, an owner and a
  deadline), as the "Changes other documents need" of RFC-0005 v1.7 and
  RFC-0014 v1.2 ask; no requirement added or changed. "CI workflows" adds
  `gates.yml`, whose `gate-review` job runs
  `npm run gates:review -- --issues` weekly and on demand (RFC-0005
  REQ-HRN-263, 264), and gives `harness-eval.yml` two jobs: `harness-eval`
  runs the tiers and writes no issue, and `harness-status` runs no harness
  and writes the issues (RFC-0014 REQ-HRN-233, 234, 238, 241, 242, 249).
  The `check` job checks out with full history for REQ-HRN-262's ancestry
  test; `release.yml` opens each release's harness review (RFC-0014
  REQ-HRN-208); REQ-BLD-095's issue names its action, owner and due date
  (RFC-0014, "Actions"), and its one-job limit is `platforms.yml`'s alone.
  New "Mutation gate decision" gives the mutation gate's trigger, evidence
  and default. "Script contract" adds `gates:review`, `harness:scheduled`
  and `harness:status`; "Naming conventions" and "Rulesets" add the
  `harness-eval` label and the fixed issue titles, and the `main` ruleset
  requires no job of the new workflows. "Changes other documents need" and
  Unresolved questions follow: the mutation gate's `enforce` question is
  answered, and two questions are added. Design review ba50-9, round 1
  (accept after fixes), applied, no requirement changed:
  - B1: the `mutation` and `mutation-full` jobs also upload their mutant
    list as an artifact, kept 90 days, since GitHub's REST API reads no
    job summary; `gate-review` downloads it with `actions: read` and takes
    run times from the jobs API.
  - B2: the mutation gate's default is `enforce` only when no mutant shows
    the job misjudging, at least ten counted pull requests carry its
    artifact and its median run time stays within the slowest other
    `ci.yml` job's, and `observe` with a new trigger otherwise; the
    session commander's reading, review after.
  - N1, N2: test rows only. REQ-BLD-095's workflow check is scoped to
    `platforms.yml`, and REQ-BLD-050's covers `gates.yml` and
    `harness-eval.yml`.
  - N3: the `gates.yml` schedule question uses the last successful run.
  - N4: no release job needs `harness-review`.
  - N5: the overdue check runs on the weekly run.
  - N6: every checkout sets `persist-credentials: false`.
  - N7: `harness-status` finds a model change through the compare API.
  - N8: "Security and privacy" names the four issue-writing jobs and the
    residual risk of the artifact and cache, carried to the RFC-0004
    item.
  - F1, F2: follow-ups that need requirements, under "Changes other
    documents need".

  Design review ba50-9, round 2 (accept), its notes applied: R2-1, a step
  that calls GitHub takes the workflow token or, where this RFC says so,
  the release tool's App token; R2-2, a test row for the mutant-list
  artifact between `npm run mutation` and `gates:review`; R2-3, the
  RFC-0004 item names the risk of a pull request's own `mutation`
  artifact.
- v1.15 (2026-12-10, mission 7141-83-accept, writer 745c-9; by pull
  request, D7141-056): citations only, no requirement changed. RFC-0004
  v1.20 splits REQ-SEC-150, 152, 153 and 158 (conformance review 745c-4,
  F1 to F4), and the citations follow the parts they mean: the `check`
  row cites the threat-table check as REQ-SEC-150 and 159; the
  `ci:workflow-lint` row cites 152, 160 and 161; "CI workflows" and
  "Security and privacy" cite the fork jobs' read-only token (160) beside
  the SHA pins (152); the Unresolved question on the CI review action
  cites 161 for checking out none of a pull request's code; "Not in this
  RFC" lists REQ-SEC-151 to 154 and 160 to 162. The citations of 153 (the
  published files) and 158 (the reporting channels) keep their IDs.
  RFC-0013 v1.6 moves the log file name pattern from REQ-LOG-015 to
  REQ-LOG-041, and the "Product logs" naming row cites 041. The Unresolved
  question on the npm name `viewsesh` closes, out of the list: the
  commander reserved it on 2026-12-10.
- v1.14 (2026-12-09, mission 7141-76-oidc-docs; by pull request,
  D7141-056): the commander's D7141-142, 143 and 149. REQ-BLD-036 is
  superseded by REQ-BLD-110, the same 60-second warning on the
  `ubuntu-24.04` run without calling that runner the reference machine:
  it measures the tooling's speed, and only RFC-0001's reference
  machine, now the commander's Mac, judges the product's performance
  (D7141-149); the `ci:check` row of "Script contract" and the test row
  follow. "CI workflows": the `harness-eval.yml` row runs Claude Code
  only, signed in through GitHub OIDC federation with no Anthropic or
  harness secret (D7141-142, 143; RFC-0014 v1.1), from `main`, its
  threat in RFC-0004 T26; the text after the table drops RFC-0001's
  reference-machine performance job (it runs on the Mac, outside CI)
  and has the CI review action sign in through federation, its trigger
  an Unresolved question. Doc review a464-5, no requirement changed: the
  `harness-eval.yml` row also waits for the federation rule's subject in
  GitHub's immutable form, and says its job runs only for `main`, in no
  environment (RFC-0014 REQ-HRN-234, "Where the tiers run"); the text
  after the table says the saved rule's subject must take that form.
  Then the author: the commander saved the subject in that form on
  2026-12-10, untested on `main` until the first `harness-eval.yml` run.
- v1.13 (2026-12-09, mission 7141-74-files-logging-rfc, from
  [RFC-0013](0013-application-files-and-logging.md)'s "Changes other
  documents need"; by pull request, D7141-056): Design rows and text, no
  existing requirement changed. "Naming conventions" replaces the
  user-data rows with RFC-0013's roles (Windows under
  `%LOCALAPPDATA%\nobul\viewsesh`, D7141-127; Linux by XDG role,
  D7141-128; `viewsesh-dev` in dev and test builds) and adds rows for
  product logs and the Squirrel package ID `viewsesh`; the Library row
  puts `library/` under the data role and names `.trackerignore` and the
  `CACHEDIR.TAG` files; REQ-BLD-075's user-data directory is RFC-0013's
  config role. `PTH` and `LOG` join RFC-0000's areas; the approved-stack
  note names RFC-0013's lint bans; "Builds" adds the Squirrel maker's
  `name` and the macOS `Info.plist` usage descriptions; `platforms.yml`
  gains the `file-tree` job, which, like `e2e`, makes Linux's
  `chrome-sandbox` root-owned with mode 4755 ("Builds"). Doc review
  fef5-13: wording only. Conformance review fef5-11 (M9): the text after
  "Naming conventions" says which row holds REQ-BLD-075's user-data
  directory name, that RFC-0013's paths module takes its directory names
  from REQ-BLD-075's constants, and that the main process sets `userData`
  to the config role (RFC-0013 REQ-PTH-009) in place of deriving it from
  the app name. Doc review 2cd1-7-docrev-c, wording only: this entry's
  "Builds" clause, and the Squirrel row says what REQ-PTH-013 says.
  Conformance re-review 2cd1-4 (m2): the `file-tree` row of "CI
  workflows" names the `chrome-sandbox` owner and mode, as "Builds" does.
  From doc review 2cd1-7's question: the "Application files" row names
  the cache role's `CACHEDIR.TAG` (RFC-0013 REQ-SEC-518). Doc review
  2cd1-7 round 2: that row's wording.
- v1.12 (2026-12-09, mission 7141-75-spike-amendments; by pull request,
  D7141-056): spike 7141-65 answers RFI 8097-4-5
  ([research 7141-65](../docs/research/7141-65-vitest-electron.md)):
  Vitest 5.1.0 ran under Electron 45.6.2's Node with
  `ELECTRON_RUN_AS_NODE=1` with the unfused npm binary on every runner of
  the platform matrix, so "Toolchain" keeps the `electron` job's route,
  adds a test that fails unless the tests ran under the pinned Electron,
  and keeps the `--cli` route as the fallback for a later release; the
  REQ-BLD-009 test row names that test. "Toolchain" and "Toolchain pins"
  name the floor Node 24.24.0 (D7141-112) in place of 24.22.3. "Builds"
  and the `e2e` row of "CI workflows" make Linux's `chrome-sandbox`
  root-owned with mode 4755, which Chromium's sandbox needed on GitHub's
  Ubuntu 24.04 and 26.04 images
  ([research 7141-65](../docs/research/7141-65-drop-path.md),
  finding 8; search spike S1 of mission 7141-67, section 7), and a new
  question asks how the Linux `.zip` starts with the sandbox on. Spike
  S1's note supports "Build identity"'s `allow-jit` text as v1.11 wrote
  it. No requirement changed. Doc review 8070-9-dr-rfc8, wording and
  layout only: the "Toolchain" Node bullet split into shorter sentences
  and rewrapped, and the "Builds" sandbox bullet rewrapped.
- v1.11 (2026-12-09, mission 2e00-16-amend-rfc4-8, from
  [RFC-0012](0012-search.md)'s "Changes other documents need"; by pull
  request, D7141-056): Design notes, rows and text, with no existing
  requirement changed. The `SRC` area joins RFC-0000's areas
  ("Amendments to RFC-0000"); "Naming conventions" lists
  `index/search.db` and `index/search.lock` among the library's files and
  adds the Model mirror, Model manifest and `models:fetch` rows;
  "Toolchain pins" says the search model's manifest moves only by a
  release decision, never by `pin-bump` (D7141-117; REQ-BLD-094
  unchanged); "Build identity" adds the hardened runtime's `allow-jit`
  entitlements (spike S1 of mission 7141-67); "Release artifacts" adds
  the bundled model's size and licence. Orchestrator 7141-68-search-rfc
  adds one requirement with its test row, REQ-BLD-103: a model release
  that is not a prerelease, or holds an asset the manifest does not list,
  fails before publishing. The Model mirror row cites it (RFC-0012
  Unresolved question 4).
- v1.10 (2026-12-09, mission 7141-73-harness-rfcs), by pull request
  (D7141-056): research
  [7141-71](../docs/research/7141-71-agent-harness.md)'s proposals B1 and
  B2, as REQ-BLD-097 to 102; no earlier requirement changes. "Test-first
  gates" says which layer enforces test-first work, from an agent's write
  to the merge. The code reviewer fails a listed test change that weakens
  a failing test without a requirement change, and a test whose expected
  value comes from the code it tests (REQ-BLD-097, 098). A mutation gate
  on the changed lines of `packages/core` is planned: it waits for its
  tool's evaluation and the commander's Phase 2 approval, and starts in
  observe mode (REQ-BLD-099 to 102). "Script contract" adds `mutation`,
  RFC-0005's `lint:instructions` and `verify`, and RFC-0014's
  `harness:live` and `harness:eval`; "CI workflows" adds the `mutation`
  jobs and `harness-eval.yml`; the test plan, "Changes other documents
  need" and Unresolved questions follow; "Not in this RFC" points to
  [RFC-0014](0014-harness-evaluation.md). Design review e44a-3 (round 1,
  accept after fixes) applied: REQ-BLD-100 to 102 take REQ-BLD-099's
  "Where" clause; the gate's mode is read from the pull request's base;
  REQ-BLD-097 and 098 are proved by RFC-0014's behavioural cases; the
  script and workflow rows for unapproved tools and for RFC-0014 say when
  they apply. Doc review e44a-5b-docrev, no requirement changed: this
  entry, the "Test-first gates" introduction and the StrykerJS notes (now
  a list) reworded; the `verify` layer runs before a commit or push
  (RFC-0005: Claude Code runs the skill before each commit, and AGENTS.md
  step 4 is to run the script before each push); the "Still needed"
  list joined into one list; the mutation-tool question rewrapped.
- v1.9 (2026-12-09, mission 7141-62-rfc8-accept): a job of
  `platforms.yml` that times out or never gets a runner now reports too.
  Platforms runs 48352447241 and 48366589119 on `main` ended `failure`
  because no hosted runner acquired `test (xcode-27)`, which GitHub ended
  `cancelled`; `report-failure`, under `failure()`, was skipped and no
  issue opened. GitHub's `failure()` is true only after a failed job, and
  a job that times out is cancelled, so `report-failure` now runs under
  `!cancelled()` when a job's result is `failure` or `cancelled`, and a
  run cancelled as a whole still reports nothing. REQ-BLD-095, its test
  row, "CI workflows" (its paragraph and the `report-failure` row) and
  `platforms.yml`'s condition and comments follow (D7141-095).
  Conformance check 9deb-3 (verdict "accept after fixes"; its fixes change
  no requirement): the "Acceptance" amendment cites D7141-086 (at most two
  rounds of design review), and so does Motivation's decision list; the
  traceability amendment says an RFC is Implemented once every
  requirement it does not mark superseded has a passing test, replacing
  RFC-0000's Implemented meaning too; `build_hash` is the full 64-hex
  SHA-256 commit ID ("Build identity"); "Changes other documents need"
  records that pull request #6 shipped the `trailers` job's push run,
  and "Still needed" adds `codeql.yml`, whose required check needs a
  CodeQL Action evaluation first. "Security and privacy" lists
  REQ-BLD-025, 062 and 065, which RFC-0004 v1.14 maps to T12 (025), T3
  and T13 (062), and T13 and T21 (065), as RFI 9deb-3-2 asked; "Changes
  other documents need" records this mission's changes. Accepted
  (2026-12-09, D7141-107) by the session commander under the commander's
  delegation (D7141-071), recorded per D7141-056: its requirement IDs are
  now frozen (D7141-041). Doc review 9deb-9, no requirement changed: this
  entry says 9deb-3's fixes change no requirement; "Changes other
  documents need" adds the RFC index and the progress log to this
  mission's changes; "Toolchain pins" is rewrapped.
- v1.8 (2026-12-09, mission 7141-60-squash-merge): the commander's
  D7141-103, pull requests merge by squash only, closes "Squash merges or
  merge commits?" (Unresolved questions). The `main` ruleset allows squash
  merges only and requires linear history; `.github/settings.json` turns
  rebase and merge commits off and sets the squash commit's default
  subject and message ("Rulesets"). Agents merge with RFC-0007's
  `attest squash-body` and check `main`'s new commit with
  `attest check-commit`, linking RFC-0007 "Squash merges" for the steps
  ("Branches and merging"). The `trailers` job also runs on each push to
  `main`, checking the pushed commit (RFC-0007 REQ-HRN-101), and
  REQ-BLD-086 and its test row say so; "Commit identities" names the
  agent squash commit's `Signed-off-by` exception to REQ-HRN-020; "CI
  workflows", the `attest` row of "Script contract", Motivation, "Not in
  this RFC" and "Security and privacy" follow. REQ-BLD-041 and 042 exempt
  a requirement its RFC marks superseded, which `npm run trace` neither
  fails on nor lists (RFC-0005's REQ-HRN-042 is "Superseded by
  REQ-HRN-045"); "Script contract" says how an RFC marks one, and the
  test row and "Amendments to RFC-0000" add the clause. REQ-BLD-073's
  call forms are separated by semicolons, so `--env release` no longer
  reads as applying to `gh repo edit` too. "Changes other documents
  need" records the mission's other changes and, under "Still needed",
  the `trailers` job's push run in `ci.yml`. Doc review 9615-5, wording
  only: "CI workflows" drops a paragraph that repeated the `trailers` row
  and REQ-BLD-051; the `attest` row says `squash-body` builds the squash
  commit's subject, body and author, not the commit; "Branches and
  merging" gives the squash steps once; "Bring-up" step 5 names
  `.github/settings.json`, as REQ-BLD-057 does. Then the commander's
  D7141-104: the squash commit of an agent pull request is authored by
  the merging account under the address the commander chose for it,
  passed to `attest squash-body --author` ("Branches and merging"), since
  GitHub refused the account's noreply address on 2026-12-09; "Commit
  identities" gains its row and says D7141-104 amends D7141-065 for
  squash commits only; REQ-BLD-054 accepts a commit pushed to `main` that
  carries `Agent-Attestation` when GitHub resolves its author to the
  pushing account, and REQ-BLD-086 and the test row check it with
  `attest check-commit --author-login`; the `trailers` push run passes
  the pushing account's login (`github.actor`) and the workflow token
  through `env:` ("CI workflows"); Motivation, the settings paragraph and
  "Security and privacy" follow; no address other than `info@nobul.tech`
  is written. Motivation cites the renumbered RFIs 7141-82 and 83, and
  RFI 7141-89. Doc review 9615-5, rounds 2 and 3, wording only: "Commit
  identities" no longer repeats its table and heading line on D7141-104;
  Motivation says in one sentence why the RFIs were renumbered, and in
  another what RFI 7141-89 settled; "Security and privacy" says the push
  run checks the account GitHub resolves the squash commit's author to;
  "Branches and merging" is rewrapped.
- v1.7 (2026-12-09, mission 7141-58-rfc8-followup): acceptance review
  7141-55's requirement findings, as the session commander settled them
  (D7141-071, review after). B1 and N1: REQ-BLD-073 names the call forms
  `gh repo edit`, and `gh secret` and `gh variable` with `--env release`,
  and the GitHub MCP server agents use under the name `github`, which
  "Branches and merging" fixes for every harness; a GitHub connector stays
  outside the rules, and the residual risk in "Security and privacy" says
  so; its test row follows; the rules are still not in place (D7141-102).
  B2: the Windows 11 x64 row is smoke-tested on the newest feature update
  only; the older one stays untested on x64, and the release notes say so
  (REQ-BLD-085, P8); the "Windows 11 on x64" question's suggested answer
  says the same. N2: a `pin-bump` pull request also moves a pin a
  workflow repeats (REQ-BLD-094, its test row and "Toolchain pins"). N3:
  in "Rulesets", only the identity that `release.yml` tags with may
  create `v*` tags. N4: REQ-BLD-092's test row is an integration test,
  and the `test` job fetches gitleaks for it too. N5: REQ-BLD-010's test
  row checks the floor job's Node archive. N6: "Security and privacy"
  lists REQ-BLD-068 and 095, which RFC-0004 v1.12 maps to T13 and T14.
  N8: the amendment's "Acceptance" bullet also replaces RFC-0000's line
  on changing accepted RFCs. "Bring-up" records steps 1 to 3 as done,
  "Squash merges or merge commits?" records the rebase merges used since
  the first push, leaving the question open, and "Changes other documents
  need" records this mission's changes. Doc review 3fff-1, wording only:
  "Branches and merging" no longer says the deny rules name the GitHub
  MCP server's tools today; Summary and "Amendments to RFC-0000" say
  that RFC-0000 changes only through a new RFC by its own rule; the
  "Acceptance" bullet lists its three replacements in one sentence;
  "Bring-up" step 1 names the repository; the `v*` tags row and
  REQ-BLD-073's test row are reworded; "Security and privacy" lists ID
  runs as ranges.
- v1.6 (2026-12-09, mission 7141-55-rfc8-accept): acceptance review
  1bc5-1, wording only; no requirement changed. Motivation glosses
  D7141-017 apart from D7141-016, and "CI workflows" lists its CI review
  action among the later jobs; "Bot pull requests" says the release tool's
  App joins `bot-authors.json` once it exists; the naming table names
  `ci-ok` and `pr-ok` as required check names; "Supported platforms"
  gives each Ubuntu architecture its own row, as the README does; "Still
  needed" adds the checksum-verified Node setup and the root `test`
  script's integration and conformance tiers; REQ-BLD-089's test row
  reads back every fuse of the schema instead of a count. Then the
  commander's D7141-102 (turn 53): REQ-BLD-073's deny rules wait for his
  word, so "Still needed", "Branches and merging" and the residual risk in
  "Security and privacy" say they are not yet in place, and Motivation
  cites it. Doc review 1bc5-2, wording only: "Branches and merging" no
  longer says REQ-BLD-073 denies the calls today; the naming table's
  "Workflows and jobs" row and "Still needed"'s root `test` script item
  say which jobs and which `test/` directories they mean.
- v1.5 (2026-12-09, mission 7141-54-followups): REQ-BLD-011 and 013, and the
  test rows that ran under 24.22.3, name the floor Node release that
  `.github/tool-pins.json` pins instead of a number, so a 24.x security release
  moves the pin file, not a requirement ("Toolchain" and "Toolchain pins" say
  the file names 24.22.3 at this version; RFI 7141-51-1, design review 6868-1
  finding M1). REQ-BLD-073 also denies the GitHub MCP server's tools where the
  harness can, and its test row checks it, in the text of design review 6868-3's
  note n4, after a probe showed that Claude Code and the agent CLI 1.x both deny
  an MCP tool by name ("Branches and merging"; RFI 7141-51-2); "Still needed"
  adds those rules to the settings files, and the residual risk names the tools
  the rules miss. "Security and privacy" lists REQ-BLD-010, 094 and 096, which
  RFC-0004 v1.11's T13 maps (doc reviews 6868-7 and 6868-10). D7141-101 reads
  "Windows 11" as the two newest feature updates, replacing v1.4's reading
  (Motivation, "Supported platforms", Unresolved questions). Doc review 2c6d-1,
  wording only: the Authors line names v1.3 to v1.5's authors; Motivation's
  gloss of D7141-101 says "means"; "Branches and merging" names the two probed
  harnesses instead of "both harnesses" and the mission by its full name; the
  residual risk says the deny rules match tool names too; "Changes other
  documents need" records RFC-0001 v1.11 and RFC-0004 v1.11.
- v1.4 (2026-12-09, mission 7141-51-accept-fixes): the follow-ups of
  missions 7141-49 and 7141-50. The core and CLI's Node floor moves from
  24.15.0, affected by advisories, to 24.22.3 and follows each 24.x
  security release (REQ-BLD-011, 013; RFI 7141-49-2); toolchain pins
  count their age from publication, Node from its GitHub release and
  Python from the later of its tag's tagger date and its python.org date
  (RFI 7141-49-3); the Node and Python records exist (RFI 7141-50-9); a
  naming row for RFC-0009's export outputs keeps the stamp's uppercase `T`
  and `Z` (RFI 7141-50-5); RFC-0004 v1.8's mapping of REQ-BLD-087 to 093
  is stated as made. Then the commander's turn-48 answers: Node 26 and
  Python 3.15 approved (D7141-082); "Languages" cites D7141-083, which
  allows the bootstrap twins, tool-required JavaScript and the launchers;
  agents reach GitHub through his authenticated access, with no token
  source fixed in the repository (D7141-084); Ubuntu 26.04 and 24.04,
  22.04 dropped, across the platform matrix, release smoke runners and
  "Supported platforms" (D7141-085); six questions closed; agents merge
  whenever a merge makes sense (D7141-087). Then the turn-49 answers: the
  Actions approved by exception, and Node installed from checksum-checked
  official archives (REQ-BLD-010; D7141-093); pins moved by automated
  pull requests, Dependabot's daily with a 30-day cooldown and the new
  `pin-bump` job's (REQ-BLD-068, new REQ-BLD-094; D7141-094); pull
  requests gated only by Linux checks, with macOS, Windows and the rest
  of the platform matrix moved to `platforms.yml`, whose failures open an
  issue (REQ-BLD-051, 079, new REQ-BLD-095; D7141-095). Design reviews
  6868-1 and 6868-3. Doc review 6868-7, wording only: Motivation quotes
  D7141-087's answer; "CI workflows" says Node setup is the one exempt
  `run:` step that downloads a binary, and that `npm run check` runs
  before each push, not only an agent's; "Changes other documents need"
  adds the Actions record's "Status" line; the questions v1.4 closes are
  counted. Then its design notes, applied by 7141-51: a `pin-bump` pull
  request also moves the record's pin and names the record (REQ-BLD-094),
  REQ-BLD-093 checks Node archive hashes, a security fix named only in
  release notes is moved by an agent, one job alone may write issues,
  `pins.yml` waits for the release tool's App, and D7141-090 is
  cited. Doc review 6868-9 of those notes, wording only: D7141-090's
  gloss in "Security and privacy", the security-fix procedure's section
  name and the REQ-BLD-093 test row; its two notes applied: REQ-BLD-095
  limits `issues: write` to one job, and REQ-BLD-094's test checks
  each SHA-256 against the release's checksums. Then mission 7141-52's
  proposals for RFC-0010 v1.3 (D7141-097): REQ-BLD-065 also notarizes and
  staples macOS artifacts (D7141-090); new REQ-BLD-096, the macOS
  signed-build constant ("Build identity"); the release workflow names the
  manifest's `key` and runs RFC-0010 REQ-SEC-315's key-change check before
  `publish`. Doc review 6868-10 of those proposals, wording only: "Build
  identity" cites D7141-064 for the credentials, as RFC-0010 does, and
  REQ-BLD-096's test row names the release workflow, not a job. Then
  mission 7141-53's CI on `main` (root commit `d505f5d`): "three OSes"
  holds both Ubuntu runners, and `ci.yml`'s `test` runs on `ubuntu-24.04`
  and `ubuntu-26.04`; `platforms.yml` runs on `xcode-27`, `windows-2025`
  and the arm64 runners after a push, nightly at 03:17 UTC and on demand;
  its `report-failure` job, not an aggregate job, opens or comments on
  one issue (REQ-BLD-051 restored to `ci-ok` and `pr-ok`; REQ-BLD-095
  and REQ-BLD-030's exempt steps follow); Dependabot security updates
  ignore the cooldown. Doc review 6868-11 of that change, wording only:
  REQ-BLD-095 and its test row say the issue's body, not its fixed title,
  names the run, event and commit; "CI workflows" adds that the Linux x64
  runners run `platforms.yml`'s platform-matrix, `e2e`, `package` and
  `bootstrap` jobs too, as its table says; the cooldown sentence joins
  the one on Dependabot's security updates, its source re-read; "Changes
  other documents need" states each of 7141-53's changes as a clause.
- v1.3 (2026-12-09, session commander): the naming table lists RFC-0001
  v1.8's user-data files (`settings.json`, `pending/`, `chromium/`);
  "Changes other documents need" records RFC-0004 v1.8's mapping.
- v1.2 (2026-12-09): follow-ups of missions 7141-41, 7141-42 and 7141-45.
  The dependency gate checks every version a lockfile adds, since
  `--min-release-age=0` on a command line lifts the age rule for every
  package that install resolves (REQ-BLD-087, with the safe procedure in
  "Toolchain"); runtimes and Actions follow the age rule (D7141-080,
  REQ-BLD-088); `allowScripts` covers `fsevents`; `packageManager` is
  `npm@12.2.2`; a fallback if Vitest cannot run under Electron's Node; the
  packager pull request waits for 2027-01-07. Every Electron fuse is set,
  strictly (REQ-BLD-089). The secret scan is a contract script that reads
  merge commits and the tree (REQ-BLD-090); REQ-BLD-030 exempts the
  pinned zizmor Action and the `ci-ok` and `pr-ok` result steps. SBOM
  asset names per format and workspace (REQ-BLD-084 changed), and the
  library's file names (RFC-0002 v1.9). The fixture generators hold
  tests and oracles outside a workspace (REQ-BLD-031, 032 and 079
  changed). The Perl line-hash, bootstrap and REQ-HRN-016 questions are
  settled; one on D7141-070 and transitive packages is added. REQ-BLD-087
  to 093 added. Design review 4305-11 (2 blocking, 9 major, 9 minor
  findings), applied: the exception's citation may be release notes;
  every toolchain pin, `packageManager`, release binaries and zizmor's
  version included, is checked ("Toolchain pins",
  `.github/tool-pins.json`); release binaries come through
  `ci:fetch-tool` (REQ-BLD-091), not an exempt download; an Action's age
  is its release's; the secret scan reads tracked files and pre-commit
  scans staged changes; the generators fall under REQ-BLD-016 to 018 and
  037 too (changed); the Vitest fallback keeps the capability probe. Its
  re-review passed with five minor findings, applied: the
  staged scan (REQ-BLD-092) and the pins' agreement with workflows and
  records (REQ-BLD-093) are requirements, and the tree scan checks out
  the commit, since `git archive` honours `export-ignore`.
- v1.1 (2026-12-09): the commander's turn-45 decisions. One repository
  and its naming conventions (D7141-057); TypeScript, standard-library
  Python test oracles, and every script tested on macOS, Windows and Linux
  (D7141-058); the supported platforms (D7141-059); updates from GitHub
  Releases (D7141-061); 0 required approvals, the OpenSSF badge and
  Discussions (D7141-062); the approved tools (D7141-063); commit
  identities and the commits CI checks (D7141-065); the squashed root
  commit (D7141-066); then the turn-46 decisions: the approved stack
  (D7141-069), the security-release exception (D7141-070) and delegated
  acceptance (D7141-071); the decision audit's D7141-075 to 077. Amends
  RFC-0000 (acceptance, the `BLD` area, traceability). Release artifacts
  and the release workflow carry RFC-0010's update feed. After the
  independent design review be58-5: CI on `xcode-27` for macOS 27, the
  release gate's residual risk stated, a smoke runner per artifact.
  REQ-BLD-074 to 086 added; REQ-BLD-001, 027, 036, 054, 055, 059, 062,
  063, 067 and 073 changed.
- v1.0 (2026-12-09): first version, after an independent design review
  (mission 7b46-1).

## Summary

This RFC specifies how viewsesh organizes, checks, builds and releases
the core, CLI, desktop app and repository tools. Their npm workspaces
share one Git repository, lockfile and pinned Node and npm versions
(D7141-057). The code is TypeScript. Independent test oracles may use
Python 3 with its standard library only (D7141-058). Common npm scripts
support local checks, hooks and CI, including test-first checks and
[RFC-0000's traceability rules](0000-rfc-process.md#traceability).
Linux jobs gate merges to `main` under committed rulesets. macOS and
Windows jobs run after merges (D7141-095). Automated pull requests move
eligible pins (D7141-094). The naming conventions cover one desktop app
for every supported OS. Each release has one version, a build identity
that names the commit and artifacts for each supported OS and architecture.
Publication requires the maintainer's approval.

## Motivation

The commander asked (turn 41, 2026-12-09): "do any of the RFCs written or
planned addressed repo management? are we going to use mono repos or
something else? ... what else do we need to define before we can get
started coding?" None did. [AGENTS.md](../AGENTS.md) names commands and
directories, [RFC-0000](0000-rfc-process.md) names `npm run trace`, and
[agentic development](../docs/engineering/agentic-development.md) lists CI
jobs, but no requirement says how the repository is laid out, built,
checked or released, so the scaffolding cannot start test-first.

He answered v1.0's open questions at turn 45 (2026-12-09): "i defer to you
on repo management.  define the naming conventions in the RFCs" and "idk
if i want to be locked into npm.  what about bazel? ... all code should be
cross-platform ready for windows mac linux" (D7141-057). The
[decision log](../docs/decisions.md) records his cross-platform script and
test requirements (D7141-058) and initial OS list (D7141-059). He also
specified zero required approvals (D7141-062) and asked to commit under
his own address "without issues" (D7141-065, D7141-077). At turn 46 he
approved the app stack ("59) all ten approved", D7141-069) and an
exception to the dependency age rule for security fixes ("60) approved",
D7141-070) and delegated RFC acceptance under D7141-071. At turn 48 he
approved Node 26 and Python 3.15
("49-1) approved.", D7141-082) and D7141-058's exceptions ("73)
approved", D7141-083), kept agents on his own GitHub access for now
("75) for now just use the authenticated gh cli or github
connector/mcp.  make it easy to move to an agent token later.",
D7141-084), narrowed the platforms ("76) 26 and 24 only, forget 22
77) yes", D7141-085) and allowed merges whenever they make sense ("71)
merges always allowed when they make sense, yes now and yes later",
D7141-087). At turn 49 he approved the Actions by exception
("79) approved as suggested", D7141-093), pins moved by automated pull
requests ("80) approved.", D7141-094) and pull requests gated only by
fast Linux checks ("81) ok lets go with all your suggestions here",
D7141-095). Answering RFI 7141-82, he settled the merge method: "lets use
squash, thats decided." (D7141-103). Answering RFI 7141-83, he chose the
account that merges to author each squash commit of an agent pull
request; after GitHub refused that account's noreply address, he chose,
answering RFI 7141-89, the address it authors under "for now"
(D7141-104), designated as `jose@nobul.tech` in session 40ff turn 5
(D40ff-004). He was asked the first two as RFIs 7141-57 and 58,
renumbered because turn 45's RFIs already held those numbers. In session
40ff turns 4, 5 and 10 (RFI 40ff-9), he decided that GitHub web and app
merges must pass post-merge attestation without requiring CLI
`attest squash-body` (D40ff-002), choosing Option B multi-paragraph
trailer checking on `COMMIT_MESSAGES` plus a curated
`.github/workflows/merge.yml` workflow (`ready-to-merge` label or `/merge`
comment, using the GitHub App token of D7141-122) while continuing to fail
loudly on blank or title-only squash bodies such as PR #52 `7a412a4`
(D40ff-009), and requiring every failure condition to specify the action to
take when triggered (D40ff-008). In session 717a (turns 8, 9 and 11), he
kept CI on the single `main`-scoped Anthropic OIDC federation rule with
pull request reviews staying session-driven (D717a-001), replaced
checked-in release-action deny rules with server-side enforcement,
least-privilege identity/token RBAC and explicit per-harness allow rules
where needed (D717a-002, superseding D7141-102), required first-class
Antigravity parity with generic harness naming across RFCs (D717a-003),
authorized agents to run `npm run repo:settings` (D717a-004), and required
an explicit target version on every planned item (D717a-005). Answering
RFIs 7141-129 and 7141-133 on 2026-12-10, he stored an App Store Connect
team API key in his login keychain as `viewsesh-notary` (D7141-153) and
directed "133) sign and notorize wherever it is easiest.  i like
automating it as much as possible" (read as D7141-156, review after: local
macOS signing, notarization, stapling and manifest signing in one command
on his Mac, keeping Apple credentials out of GitHub secrets).

Decisions this builds on ([decision log](../docs/decisions.md)): D7141-001
(the repository), D7141-002 (MIT), D7141-004 (three OSes), D7141-009 (free
and open-source tools), D7141-010 (public, guarded before the first push),
D7141-012 (unsigned builds, CI ready for signing), D7141-016 (agents merge
after CI and a review), D7141-017 (reviews run from agent sessions; settled
by D717a-001 without a CI review action, which D65ce-024 partly reverses
with one advisory API review), D7141-020 and D7141-035 (tooling
is product-grade TypeScript run by Node), D7141-022 and D7141-031 (the
project identity and attested agent commits), D7141-040 (the CLI ships
inside the app), D7141-041 (IDs frozen at acceptance), D7141-045 (organized
as a top-tier open-source project), D7141-046 (Electron), D7141-056 (the
commander accepts an RFC by his word), D7141-057 to D7141-066 (turn 45),
D7141-069 to D7141-071 (turn 46), D7141-075 to D7141-077 (the decision
audit), D7141-080 (the age rule covers runtimes and Actions), D7141-082 to
D7141-087 and D7141-090 (turn 48; D7141-090: macOS builds can be Developer
ID signed and notarized), D7141-093 to D7141-095 (turn 49), D7141-101
(turn 52: "Windows 11" means its two newest feature updates), D7141-102
(superseded by D717a-002), D7141-103 (RFI 7141-82: pull requests merge by
squash only), D7141-104 (RFIs 7141-83 and 89: squash commits are authored
by the merging account), D7141-153 (notarization team API key in login
keychain profile `viewsesh-notary`), D7141-156 (local macOS signing,
notarization, stapling and manifest signing on the commander's Mac with no
Apple secrets in GitHub), D40ff-002 (GitHub web and app merges pass
post-merge attestation), D40ff-004 (`jose@nobul.tech` is the merging and
commander email and may be logged), D40ff-008 (every failure condition
specifies the action to take when triggered), D40ff-009 (Option B
multi-paragraph trailer checking plus curated `merge.yml` workflow),
D717a-001 (single `main`-scoped OIDC rule, session-driven reviews),
D717a-002 (server-side enforcement, least-privilege RBAC and explicit
harness allow rules), D717a-003 (first-class Antigravity parity and generic
harness naming), D717a-004 (agents may run `npm run repo:settings`),
D717a-005 (explicit target version on every planned item), D717a-012
(`/merge`-only `merge.yml`), D717a-013 (30-day age-gated Dependabot,
`ci:pin-bump`, fail-closed `ci:dependency-gate` and single-source
`.github/tool-pins.json`), D717a-014 (strict v0.0 approval for `<30d`
unapproved transitive security updates), D717a-015 (`viewsesh-bot`
per-workflow token down-scoping for `pins.yml`), D717a-016 (`red-first`
conditional PR comment) and D717a-017 (trial CI Anthropic OIDC with
`HARNESS_EVAL_CI_ENABLED=false` Plan B contingency).

Evidence: research [7141-5](../docs/research/7141-5-oss-devops-plan.md)
sections 3, 5, 9 and 10;
[7141-4](../docs/research/7141-4-stack-app-stack.md) sections 6 and 7;
[7141-32](../docs/research/7141-32-node-perm-spike.md) section 5;
[717a-5](../docs/research/717a-5-age-gated-dep-updates.md); the
[tool evaluations](../docs/engineering/tool-evaluations/README.md) of
missions 7141-29 and 7141-31; the platform facts that mission be58-1 read
on 2026-12-09 (Design, "Supported platforms"); Apple's "Customizing the
notarization workflow" documentation (read 2026-12-10) and macOS 27.0
`codesign(1)`, `notarytool(1)`, `stapler(1)`, `spctl(8)`, `ditto(1)` and
`hdiutil(1)` manual pages (Design, "macOS signing").

## Requirements

IDs are REQ-BLD-001 and up ([reserved ranges](README.md#requirement-id-ranges)).
"A check" is a test in the `tools/repo-check` workspace that `npm run check`
runs. Must-fail fixtures are generated into a temporary directory by the test
that uses them, so nothing committed fails a check.

### Repository and workspaces

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-001 | When `npm ci` runs at the root, it shall install every workspace of the npm workspaces `packages/*`, `apps/*` and `tools/*` that the root `package.json` declares. [example] |
| REQ-BLD-002 | If a lockfile other than the root `package-lock.json` is tracked, then a check shall fail and name it. [example] |
| REQ-BLD-003 | If a workspace depends on another workspace through an edge that Design, "Package boundaries" does not allow, or the workspace graph has a cycle, then a check shall fail and name the edge. [example] |
| REQ-BLD-004 | Every workspace shall set `"private": true` unless an accepted RFC names it for publication. [example] |
| REQ-BLD-005 | If `scripts/` holds a file other than `bootstrap.sh` and `bootstrap.ps1`, then a check shall fail and name it (D7141-035). [example] |
| REQ-BLD-006 | Every file under `fixtures/synthetic/` shall check out byte for byte as committed, on every OS. [example] |
| REQ-BLD-007 | Every other tracked text file shall check out with LF line endings on every OS. [example] |
| REQ-BLD-074 | If a workspace's `name` is not `@viewsesh/<directory name>`, or two workspaces share a directory name, then a check shall fail and name the workspace. [example] |
| REQ-BLD-075 | The packaged app on every OS shall carry the product name, app ID and user-data directory name of Design, "Naming conventions", read from one module of `packages/core` that the packager configuration and the CLI's user-data lookup (RFC-0001 REQ-STO-004) both import. [example] |

### Languages and platforms

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-076 | If a tracked file is code in a language other than TypeScript, outside the exceptions of Design, "Languages", then a check shall fail and name it (D7141-058). [example] |
| REQ-BLD-077 | If a Python file imports a module that is neither in the Python standard library nor a file of its own `test/oracles/` directory, then a check shall fail and name the import (D7141-058). [example] |
| REQ-BLD-078 | CI shall run every Python test oracle, from the TypeScript test that uses it, in isolated mode (`-I`) under the exact Python release that `.python-version` names, on macOS, Windows and Linux. [example] |
| REQ-BLD-079 | The `check` and `test` jobs shall run the tests of every workspace, `tools/` included, and of the fixture generators on Linux for each pull request and push to `main` (`ci.yml`), and on macOS and Windows after each push to `main` and nightly (`platforms.yml`) (D7141-058, D7141-095). [example] |
| REQ-BLD-080 | If a test skips an OS by any means other than the repository's platform-skip helper, which records the OS and a reason, then a check shall fail and name the test. [example] |
| REQ-BLD-081 | The `dependency-gate` job shall fail unless the tool-evaluation record of each added or changed package has a "Platforms" section that names macOS, Windows and Linux (D7141-058). [example] |

### Toolchain

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-008 | `.node-version` shall name an exact Node release, and the root `packageManager` field an exact npm release. [example] |
| REQ-BLD-009 | Every CI job that runs Node shall run the Node and npm releases those two files name, except the test steps of the `floor` job (REQ-BLD-013), the test steps of the `electron` job (Electron's own Node) and the `bootstrap` job (REQ-BLD-071). [example] |
| REQ-BLD-010 | CI shall install Node only from the official Node.js release binaries, checked against the SHA-256 that `.github/tool-pins.json` pins for the runner's OS and architecture, never from an OS package manager or a repacked archive, so `node:sqlite` is the SQLite that Node bundles ([7141-32](../docs/research/7141-32-node-perm-spike.md) section 5; D7141-093). [example] |
| REQ-BLD-011 | The `engines.node` field of `packages/core` and `packages/cli` shall be `>=` followed by the floor Node release that `.github/tool-pins.json` names, the CLI floor of RFC-0001 REQ-CLI-006. [example] |
| REQ-BLD-012 | The `engines.node` field of the root and of every other workspace shall be the `.node-version` major or later. [example] |
| REQ-BLD-013 | The floor job shall install dependencies under the `.node-version` Node, then run the tests of `packages/core` and `packages/cli` under the floor Node release that `.github/tool-pins.json` names, on every runner of the platform matrix (Design, "CI workflows"). [example] |
| REQ-BLD-014 | Every entry of `dependencies`, `devDependencies`, `optionalDependencies` and `overrides` in every `package.json` shall name an exact version, not a range. [example] |
| REQ-BLD-015 | If a dependency that the root `allowScripts` field does not list has an install script, then `npm ci` shall fail. [example] |
| REQ-BLD-087 | Superseded by REQ-BLD-130 (v1.22). If a pull request adds or changes a `package-lock.json` entry, direct or transitive, whose version was published less than RFC-0004 REQ-SEC-151's age before the job runs, then the `dependency-gate` job shall fail unless that version falls under REQ-SEC-151's security-fix exception (D7141-070) and the pull request body cites the advisory or release notes that name its security fix, and shall name each such version. [example] |
| REQ-BLD-130 | Superseded by REQ-BLD-194 (v1.27). If a pull request adds or changes a `package-lock.json` entry (direct or transitive), then `ci:dependency-gate` shall fail closed unless the package exists on npm, its full packument `time[<version>]` is at least 30 days old, and its key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, or it qualifies under D7141-070 (already approved in `approvedPackages`, same major line, publisher verified via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap, and non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes naming a security fix; unapproved `<30d` transitives fail in v0.0, D717a-014); on failure it shall exit 1 naming package, version, published and eligibility UTC timestamps, failed criterion and remedy (wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, override transitive, add `/tool-eval` + `approvedPackages` or open commander approval RFI), and on upstream API error it shall retry three times with backoff then exit 2 fail closed naming endpoint and HTTP status to re-run `pr.yml` once recovered (D717a-013, D717a-014, D40ff-008). [example] |
| REQ-BLD-194 | If a pull request adds or changes a `package-lock.json` entry (direct or transitive), then `ci:dependency-gate` shall fail closed unless the package exists on npm, its full packument `time[<version>]` is at least 30 days old, and its key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, or it qualifies under D7141-070 (already approved in `approvedPackages`, same major line, publisher verified via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap, and non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes naming a security fix; unapproved `<30d` transitives fail in v0.0, D717a-014), or a version-scoped `approvedPackages` entry lists its exact version (REQ-BLD-190, D65ce-018); on failure it shall exit 1 naming package, version, published and eligibility UTC timestamps, failed criterion and remedy (wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, override transitive, add `/tool-eval` + `approvedPackages` or open commander approval RFI), and on upstream API error it shall retry three times with backoff then exit 2 fail closed naming endpoint and HTTP status to re-run `pr.yml` once recovered (D717a-013, D717a-014, D65ce-018, D40ff-008). [example] |
| REQ-BLD-190 | If a pull request adds or changes a `package-lock.json` entry published less than 30 days before the job runs, and `.github/tool-pins.json` `approvedPackages` holds a version-scoped entry for its package (REQ-BLD-191), then `ci:dependency-gate` shall pass that entry when the entry's `versions` lists its exact version, and otherwise shall exit 1 naming the package, the version, its published and eligibility UTC timestamps, the versions the entry approves and the remedy (wait until the version is eligible, pin a listed version, or list the version in the entry under a commander decision ID); a version-scoped entry approves no other version, under D7141-070 included (D65ce-018, D40ff-008). [example] |
| REQ-BLD-088 | Superseded by REQ-BLD-131 (v1.22). If a pull request changes a toolchain pin (Design, "Toolchain pins"), then the `dependency-gate` job shall fail unless the new release meets REQ-SEC-151's age, counted from its publication, or its security-fix exception with the advisory or release notes cited, and the pull request body names the pin's tool-evaluation record (D7141-080). [example] |
| REQ-BLD-131 | If a pull request changes a toolchain pin (Design, "Toolchain pins"), then `ci:dependency-gate` shall fail closed unless its key maps to a tool-evaluation record in `.github/tool-pins.json` and its new release meets RFC-0004 REQ-SEC-166's 30-day age or D7141-070 security-fix exception: peeled Action tag Release `published_at` (rejecting untagged commits), `codeql-action` `src/defaults.json` `bundleVersion` age `max(action, bundle)`, `zizmor-action` `support/locks/` compatibility with pinned `zizmor` CLI and `max(action, pypi)` age, Node `max(index.json date 23:59:59Z, published_at)`, Python `max(tagger date, python.org release_date)`, npm packument `time` and CLI Release `published_at`; on failure it shall exit 1 naming pin, timestamps, eligibility UTC and remedy (pin an eligible release, cite advisory or update `tool-pins.json`), and on API error retry three times then exit 2 fail closed (D7141-080, D717a-013, D40ff-008). [example] |
| REQ-BLD-091 | `npm run ci:fetch-tool -- <name>` shall download only the release binary that `.github/tool-pins.json` names for that tool and the runner's OS and architecture, and if its SHA-256 differs from the pinned value, shall exit non-zero and leave no file at its destination. [example] |
| REQ-BLD-093 | Superseded by REQ-BLD-132 (v1.22). If a value that a workflow pins (a tool's version or SHA-256, a version an Action is told to install, the floor job's Node) differs from `.github/tool-pins.json`, or a release binary's or Node archive's version or SHA-256 there differs from the one its tool-evaluation record pins, then a check shall fail and name the value. [example] |
| REQ-BLD-132 | The repository shall maintain `.github/tool-pins.json` as the single machine-validated source of truth for live toolchain pins and `approvedPackages` (Node 26 and floor 24 with 5-platform SHA-256 and bundled `sqlite`, Python 3.15, npm, atomic `zizmor` Action SHA and `with.version`, `codeql` bundle tracking, and 5-platform `gh`, `gitleaks` and `actionlint` entries with archive `path` templates), leaving human-authored `docs/engineering/tool-evaluations/*.md` records unedited by `ci:pin-bump`; if a workflow pin, version file or structured `tool-pins.json` field disagrees or omits a required platform, `path` template or record path, then a repository check shall exit non-zero naming the mismatched key and file and direct the author to reconcile `.github/tool-pins.json` or the workflow (D717a-013, D40ff-008). [example] |
| REQ-BLD-191 | Each value of `.github/tool-pins.json` `approvedPackages` shall be either a tool-evaluation record path or a version-scoped object holding exactly `record` (a tool-evaluation record path), `versions` (a non-empty list of exact SemVer versions) and `reason` (the ID, `D<sid4>-<nnn>`, of the commander decision that approves those versions); if a value has another shape, then `npm run check:pins` shall exit non-zero naming the key and the field (D65ce-018, D40ff-008). [example] |
| REQ-BLD-094 | Superseded by REQ-BLD-133 (v1.22). Each day, the `pin-bump` job (`npm run ci:pin-bump`) shall, for `.node-version`, the floor Node, `.python-version`, `packageManager` and each entry of `.github/tool-pins.json`, open or update one pull request that moves the pin to the newest release of its approved line that meets RFC-0004 REQ-SEC-151's age, or to a newer security release of that line under D7141-070 with its advisory or release notes cited in the body; that pull request shall take each SHA-256 it pins from the release's published checksums, move the matching pin in the tool-evaluation record and in each workflow that repeats it, and name that record in its body; it shall open none for a pin already there (D7141-094). [example] |
| REQ-BLD-133 | Each day on an off-hour schedule (`pins.yml`, plus `workflow_dispatch` on `main`), `ci:pin-bump` shall open or update one pull request per eligible pin moving `.node-version`, floor Node, `.python-version`, `packageManager`, atomic `zizmorcore/zizmor-action` SHA + `with.version`, and CLI binaries in `.github/tool-pins.json` and workflows (leaving `models.json` untouched per D7141-117 and editing zero `.md` files per D717a-013) to the newest approved-line release meeting 30-day age or D7141-070 security fast-track, using `max(index.json date 23:59:59Z, published_at)` and `deps/sqlite/sqlite3.h` for Node, `python.org` plus `actions/python-versions` readiness for Python, and `asset.digest` cross-checked against `*_checksums.txt` for CLI binaries, using a `viewsesh-bot` token scoped to `contents: write`, `pull-requests: write` and `workflows: write` (D717a-015); if App secrets are unset, it shall exit 0 listing pending bumps in the job summary; if `actions/python-versions` lags a CI platform, it shall skip Python cleanly and retry next day; if a checksum mismatches or `workflows: write` returns HTTP 403, it shall fail closed without opening a PR and print expected vs actual SHA-256 or App permission remediation (D7141-094, D717a-013, D717a-015, D40ff-008). [example] |
| REQ-BLD-104 | `npm run ci:versions` shall print the Node release it runs under, the SQLite release that Node bundles and the Python release it finds, and shall exit non-zero, naming each difference, when Node differs from `.node-version` (with `--floor`, from the floor release that `.github/tool-pins.json` names), SQLite from the release `tool-pins.json` records for that Node, or Python's minor version from that of `.python-version`. [example] |

### TypeScript, lint and format

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-016 | The TypeScript configuration of every workspace and of the fixture generators shall extend the root `tsconfig.base.json`, which sets `strict`. [example] |
| REQ-BLD-017 | `npm run typecheck` shall type-check every workspace and the fixture generators without emitting files and exit non-zero on any error. [example] |
| REQ-BLD-018 | `npm run typecheck` shall reject TypeScript syntax that Node's type stripping cannot run, so every `.ts` entry point under `tools/` and `fixtures/synthetic/generators/` runs under Node with no build step (D7141-035). [example] |
| REQ-BLD-019 | `npm run lint` shall lint every first-party TypeScript, JavaScript, JSON and CSS file and exit non-zero on any finding, warnings included. [example] |
| REQ-BLD-020 | `npm run format:check` shall exit non-zero and name each first-party file that differs from the formatter's output. [example] |
| REQ-BLD-021 | Each lint rule that enforces a requirement shall have a test, named with that requirement's ID, that lints a generated must-fail fixture with the repository's lint configuration and expects a finding. [example] |

### Builds

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-022 | `npm run build` shall emit JavaScript for `packages/core` and `packages/cli` into each workspace's `dist/` directory. [example] |
| REQ-BLD-023 | The packaged app and any published package shall contain no `.ts` file. [example] |
| REQ-BLD-024 | Every build shall embed one generated build-identity module holding the fields of Design, "Build identity". [example] |
| REQ-BLD-025 | The build-identity module shall hold no host name, user name or path. [example] |
| REQ-BLD-026 | The app, the CLI and the custody log (RFC-0002) shall read the viewsesh version and build hash only from the build-identity module. [example] |
| REQ-BLD-027 | Two builds of one commit and one flavour, each from a clean tree, shall embed the same build identity. [example] |
| REQ-BLD-028 | If the working tree has uncommitted changes to tracked files, or untracked files that are not ignored, then a release build shall fail. [example] |
| REQ-BLD-082 | `npm run build` shall produce in `packages/cli/dist/npm/` a package named `viewsesh` that bundles the core, depends on no `@viewsesh` package and holds no `.ts` file. [example] |
| REQ-BLD-089 | The packager configuration of release builds shall set every fuse of the pinned Electron's fuse schema to the value Design, "Builds" gives it, with `strictlyRequireAllFuses: true`, so packaging fails when an Electron release adds a fuse the configuration does not set. [example] |
| REQ-BLD-192 | The packager configuration shall leave out of the packaged app every file or directory, at any depth, named `.DS_Store` or whose name starts with `._` (D65ce-036). [example] [environment] |
| REQ-BLD-193 | If a Vite entry or Vite configuration file that the packager configuration's build or renderer list names does not exist in `apps/desktop`, then `npm run check` shall fail and name it (D40ff-008). [example] |

### Tests and scripts

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-029 | The root `package.json` shall define every script of Design, "Script contract", running the steps that table gives it. [example] |
| REQ-BLD-030 | Every CI step that checks the repository shall run an npm script of Design, "Script contract"; only the setup steps that Design, "CI workflows" lists may run anything else. [example] |
| REQ-BLD-031 | Each test file shall be a `*.test.ts` or `*.test.tsx` file directly in the `test/` directory of its workspace or of the fixture generators (`fixtures/synthetic/generators/`) (the unit tier), or in that directory's `integration/`, `conformance/`, `e2e/` or `corpus/`; if a test file is anywhere else, then a check shall fail and name it. [example] |
| REQ-BLD-032 | `npm test` shall run the unit, integration and conformance tiers of every workspace and of the fixture generators, and no E2E or corpus test. [example] |
| REQ-BLD-033 | If `CI` is set, then `npm run test:corpus` shall exit non-zero, saying why, before it reads any corpus path. [example] |
| REQ-BLD-034 | If `VIEWSESH_CORPUS` is unset or empty, then `npm run test:corpus` shall exit non-zero and say so. [example] |
| REQ-BLD-035 | If a workflow file sets `VIEWSESH_CORPUS`, then a check shall fail. [example] |
| REQ-BLD-036 | Superseded by REQ-BLD-110 (v1.14). The `check` job shall record the duration of `npm run check` in its job summary and, in its `ubuntu-24.04` run (the reference machine, RFC-0001 "Terms"), raise a warning when it exceeds 60 s. [example] |
| REQ-BLD-110 | The `check` job shall record the duration of `npm run check` in its job summary and, in its `ubuntu-24.04` run, raise a warning when it exceeds 60 s; the warning measures the tooling's speed, not the product's performance, which only the reference machine judges (RFC-0001 "Terms", D7141-149). [example] |

### Test isolation

Test scripts load a common module to isolate the test environment.
`npm run check` checks for files added in selected places, including the
real `.git` and `HOME` (D65ce-043, E6 of note
[65ce-16](../docs/research/65ce-16-shipped-broken-harness.md)).
RFC-0005 REQ-HRN-306 and 307
add the attestation-directory check to the same step (D65ce-051). Design,
"Test isolation and the leak check", gives the watched places and what the
check leaves out.

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-210 | Every script of the root `package.json` that runs `node --test` shall load the test-isolation module `tools/repo-check/src/test-isolation.ts` with `--import`; if one runs `node --test` without it, then the unit tier shall fail naming the script and the flag to add (D65ce-043, D40ff-008). [example] |
| REQ-BLD-211 | While a process runs with the test-isolation module loaded, its environment shall hold no variable whose name begins with `GIT_` in any case, `HOME` shall name a directory the module created for that process under the OS temporary directory, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME` and `XDG_CACHE_HOME` shall be unset, and on Windows `USERPROFILE` shall name the same directory and `APPDATA` and `LOCALAPPDATA` its `AppData\Roaming` and `AppData\Local`; every child process it starts shall inherit that environment (D65ce-043). [example] |
| REQ-BLD-212 | When a process that loaded the test-isolation module exits, the module shall remove the temporary home it created; if the removal fails, then it shall print the directory, the error and the action to remove the directory by hand on stderr, and leave the exit code unchanged (D40ff-008). [example] |
| REQ-BLD-213 | While a test runs under the test-isolation module started with the variables a git hook exports (`GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`) naming another repository, a file the test writes under the common git directory of its own temporary repository, resolved with `git rev-parse --git-common-dir`, shall land in that temporary repository and leave the other repository's git directory unchanged (note 65ce-16, defect 2). [example] [environment] |
| REQ-BLD-214 | `npm run check` shall run `npm run check:leaks -- --before` as its first step and `npm run check:leaks -- --after` as its last step. [example] |
| REQ-BLD-215 | When `check:leaks -- --before` runs, it shall record, in a state file named for the repository's root under the OS temporary directory, every path that exists in the watched places of Design, "Test isolation and the leak check". [example] |
| REQ-BLD-216 | If `check:leaks -- --after` finds a path in a watched place that its `--before` state does not hold, then it shall exit 1 naming each added path, and print the action: find the writer by running the suspect test files one at a time with `node --import ./tools/repo-check/src/test-isolation.ts --test <file>` between `--before` and `--after`, remove the file once it is known to hold no real state, and re-run `npm run check` when a harness session or another program wrote it during the run; a `<UUID>.json` file added to `<git-common-dir>/agent-attestation/` under a UUID that is no test pattern (RFC-0005 REQ-HRN-306) shall be reported as a session started during the run, without failing (D65ce-043, D40ff-008). [example] |
| REQ-BLD-217 | If `check:leaks -- --after` finds no readable state file recorded for the same repository root, then it shall exit 2 naming the state file and the action to run `npm run check`, or `--before` first; if git or the file system fails while either mode reads a watched place, then it shall exit 3 naming the path, the error and the action: make the path readable and the state directory writable, then run `npm run check` again (D40ff-008). [example] |
| REQ-BLD-218 | If `check:leaks -- --after` finds an added path that matches an entry of the named exclusion list of Design, "Test isolation and the leak check", then it shall report the path with the entry's ID and pass on it; the list shall hold only files that programs outside the run write to viewsesh's directories, each entry with its reason and marked temporary with the issue that removes it (D65ce-043; the Session Commander's rulings of 2026-12-14, review after; issue #253). [example] |
| REQ-BLD-219 | While tests run, the runner shall protect the real repository's Git state against unauthorized creation, modification and deletion of files, contents and directory entries by tests and their descendants, failing isolation on any such attempt or change with the affected paths and instructions to isolate the test and rerun the check (D2882-007, v0.0, issue #329). [example] [environment] |

### Traceability

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-037 | `npm run trace` shall read requirement IDs from the requirement tables of `rfcs/*.md` and test IDs from the names of tests in every workspace and in the fixture generators, and shall fail on a test name that cites an ID no RFC defines. [example] |
| REQ-BLD-038 | If an ID is defined in more than one requirement table, then `npm run trace` shall fail and name it. [example] |
| REQ-BLD-039 | If an ID lies outside the range that [README.md](README.md#requirement-id-ranges) reserves for the RFC that defines it, then `npm run trace` shall fail and name it. [example] |
| REQ-BLD-040 | If the committed `docs/traceability.md` differs from what `npm run trace` generates, then `npm run trace -- --check` shall fail. [example] |
| REQ-BLD-041 | If a requirement of an Implemented RFC, or of a feature that `docs/features.json` marks `passing`, has no test, and its RFC does not mark it superseded (Design, "Script contract"), then `npm run trace` shall fail and name it. [example] |
| REQ-BLD-042 | `npm run trace` shall list, without failing, every requirement of an Accepted RFC that has no test, except a requirement its RFC marks superseded, which it shall not list. [example] |

### Test-first gates

From section D, "Test strategy", of
[agentic development](../docs/engineering/agentic-development.md). The
pull request gates below are the guarantee; RFC-0005's hook and skills,
which run earlier, make test-first work the easy path for an agent
(research [7141-71](../docs/research/7141-71-agent-harness.md), section
2.5):

| Layer | Runs | Catches | Requirements |
| --- | --- | --- | --- |
| `test-first` hook | at an agent's write | source written before any requirement test on the branch (observe mode first) | RFC-0005 REQ-HRN-061 to 065 |
| `verify` skill and script | before a commit or push | failing checks and requirement tests | RFC-0005 REQ-HRN-058 to 060 |
| `tdd` skill | when an agent chooses it | tests shaped by the code the agent plans | RFC-0005 REQ-HRN-059 |
| `red-first` | each pull request | a requirement test that never failed by an assertion | REQ-BLD-043, 128 |
| `test-integrity`, `features-diff`, `features:check` | each pull request | an undeclared change to a passing test, fewer assertions, added skips; feature edits; a `passing` feature whose requirement has no test of the kind its tag names, an environment test for `[environment]` included | REQ-BLD-045 to 049, 137 to 139, 200, 201 |
| Code reviewer | each pull request | a declared change that weakens a failing test; a test that checks the code against itself | REQ-BLD-097, 098 |
| `mutation` | each pull request, once its tool is approved | tests that pass whatever the changed code does | REQ-BLD-099 to 102 |
| Behavioural evals | on a rule, model or harness change | how often agents actually work test-first | [RFC-0014](0014-harness-evaluation.md) |

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-043 | When a pull request adds a test named with a requirement ID, the `red-first` job shall fail unless that test fails by an assertion, not a compile, import or runner error, at the pull request's first commit that contains it and passes at the head, or the pull request body lists the test under "Test changes" with a reason. [example] |
| REQ-BLD-044 | Superseded by REQ-BLD-128 (v1.22). The `red-first` job shall record, for each test it checks, the red and the green commit in its job summary and in a pull request comment. [example] |
| REQ-BLD-128 | The `red-first` job shall record, for each test it checks, the red and green commits in its job summary, and in a pull request comment when its workflow token holds `pull-requests: write` (omitting the comment on fork pull requests to preserve RFC-0004 REQ-SEC-160); if writing the job summary fails, it shall exit non-zero naming the I/O error to rerun the job, and if commenting fails on a writable token, it shall log a non-blocking warning naming the API status while preserving the job summary (D717a-016, D40ff-008). [example] |
| REQ-BLD-045 | If a pull request changes a test that passed at the pull request's base or at an earlier commit of the pull request, then the `test-integrity` job shall fail unless the pull request body lists the change under "Test changes". [example] |
| REQ-BLD-046 | If a pull request lowers a test file's assertion count, then the `test-integrity` job shall fail unless the pull request body lists the change under "Test changes". [example] |
| REQ-BLD-047 | If a pull request adds `.only`, `.skip` or `todo` to a test, then the `test-integrity` job shall fail unless the pull request body lists the change under "Test changes". [example] |
| REQ-BLD-048 | If a pull request removes a feature from `docs/features.json` or changes its requirement IDs or test paths, then the `features-diff` job shall fail unless the pull request body lists the change under "Test changes". [example] |
| REQ-BLD-049 | If `docs/features.json` marks a feature `passing` while one of its tests is missing or failing, then `npm run features:check` shall fail and name the test. [example] |
| REQ-BLD-137 | `npm run trace` and `npm run features:check` shall read a test's proof kind from its name (Design, "Script contract"): a test whose name, after the leading requirement IDs `npm run trace` reads and any spaces, commas or colons after them, begins with `property:` is a property test of each of those IDs, and every other test named with an ID is an example test of it; reading the kind shall leave `docs/traceability.md` unchanged. [example] |
| REQ-BLD-138 | If `docs/features.json` marks a feature `passing` while a requirement it lists is tagged `[property]` in a requirement-table row its RFC does not mark superseded, and no test in that feature's `tests` files is a property test of it (REQ-BLD-137), then `npm run features:check` shall fail naming the feature, the requirement and its proof tag, and the fix: add a test named `<ID> property: ...` that runs over generated inputs to one of those files, or set the feature to `failing` (D65ce-027, D40ff-008). [example] |
| REQ-BLD-139 | If `docs/features.json` marks a feature `passing` while a requirement it lists is defined in no requirement table of `rfcs/`, or is defined by a row its RFC does not mark superseded that carries neither proof tag of the RFC template (`[property]`, `[example]`), or is tagged `[example]` and named by no test in that feature's `tests` files, then `npm run features:check` shall fail naming the feature, the requirement and its proof tag or its absence, and the fix: define or tag the requirement in its RFC, add a test named with it to one of those files or list the file that holds one, or set the feature to `failing` (D65ce-027, D40ff-008). [example] |
| REQ-BLD-200 | `npm run trace` and `npm run features:check` shall read a test whose name, after the leading requirement IDs `npm run trace` reads and any spaces, commas or colons after them, begins with `environment:` as an environment test of each of those IDs (Design, "Script contract"), besides the example test of them that REQ-BLD-137 makes it; reading it shall leave `docs/traceability.md` unchanged. [example] |
| REQ-BLD-201 | If `docs/features.json` marks a feature `passing` while a requirement it lists is tagged `[environment]` in a requirement-table row its RFC does not mark superseded, and no test in that feature's `tests` files is an environment test of it (REQ-BLD-200), then `npm run features:check` shall fail naming the feature, the requirement and its proof tag, and the fix: add a test named `<ID> environment: ...` that runs the code where it really runs to one of those files, or set the feature to `failing` (D65ce-039, D65ce-027, D40ff-008). [example] |
| REQ-BLD-202 | In v0.1, each requirement-table row of `rfcs/` whose subject runs outside the test process (a scheduled job, a hook under a harness, a git hook, a call to an external binary, a CI job or the packaged app) shall carry `[environment]` beside its `[example]` or `[property]` tag, starting with RFC-0014 REQ-HRN-225, 239, 240, 241 and 244 and RFC-0005's hook requirements; if a `passing` feature then lists a retagged requirement with no environment test, REQ-BLD-201's failure and fix apply (D65ce-039; [note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md), E2). [example] |
| REQ-BLD-203 | In v0.1, if a feature in `docs/features.json` is `passing` while its `dependsOn` array names a feature that is `failing` or that the file does not hold, then `npm run features:check` shall fail naming both features and the fix: make the named feature pass, correct the ID, or set the dependent feature to `failing` (D65ce-039, D40ff-008; [note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md), E8). [example] |
| REQ-BLD-097 | If a pull request body lists under "Test changes" a change that removes a test, adds `.skip` or `todo` to it, or removes or loosens one of its assertions, and that test failed at the commit before the change, then the code reviewer shall fail the change unless the entry cites the requirement change it follows (a superseding requirement or a new RFC version). [example] |
| REQ-BLD-098 | If a test that proves a claimed requirement takes the value it expects from the code under test (by calling that code, or another function of its module, to compute it) instead of from the requirement, a recorded fixture expectation, the test's own input or an independent oracle, then the code reviewer shall fail that requirement. [example] |
| REQ-BLD-099 | Where a mutation-testing tool has passed its tool evaluation and the commander's Phase 2 approval, `npm run mutation` shall mutate the lines that the branch changes since its merge base with `origin/main` in the `src/` files of `packages/core`, run the tests that cover each mutant, and print one line per mutant that survives or that no test covers, with its file, line, mutator and the requirement IDs that start the names of the tests covering it. [example] |
| REQ-BLD-100 | Where the mutation tool of REQ-BLD-099 is approved, the `mutation` job shall run `npm run mutation` for each pull request and record its mutants in the job summary, and in a pull request comment when its token may write one. [example] |
| REQ-BLD-101 | Where the mutation tool of REQ-BLD-099 is approved, while the `mutation` key of `agents/gate-modes.json` at the pull request's base is `enforce`, if a mutant survives, or no test covers it, on a changed line of a tier-3 path (`agents/risk-tiers.json`), then the `mutation` job shall fail unless the pull request body lists that mutant under "Surviving mutants" with a reason; in any other mode, it shall fail on no mutant. [example] |
| REQ-BLD-102 | Where the mutation tool of REQ-BLD-099 is approved, each night, the `mutation-full` job of `platforms.yml` shall mutate every `src/` file of `packages/core` and report in its job summary the mutants that survive or that no test covers, grouped by the requirement IDs of the tests that cover them, failing on none. [example] |

### CI

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-050 | Each workflow of Design, "CI workflows" shall run its jobs on the events and runners that table gives them. [example] |
| REQ-BLD-051 | The `ci-ok` and `pr-ok` jobs shall each fail unless every other job of their workflow passed or was skipped by its own event condition. [example] |
| REQ-BLD-095 | If a job of `platforms.yml` fails or is cancelled, a job that times out or never gets a runner included, in a run on `main` of `nobul-tech/viewsesh` that was not cancelled as a whole, then its `report-failure` job shall open an issue under the workflow's fixed failure title, whose body names the run, its event and the commit, or comment on the open issue with that title when there is one; no other job of the workflow shall hold `issues: write`, and a run cancelled as a whole, a run on another branch and a run in a fork shall report nothing (D7141-095). [example] |
| REQ-BLD-052 | If a pull request's title is not a Conventional Commits subject, then the `pr-title` job shall fail. [example] |
| REQ-BLD-053 | Workflows shall pass a pull request's title, body and branch name to a step only through an environment variable or the event payload file, never written into a `run:` line. [example] |
| REQ-BLD-054 | Superseded by REQ-BLD-111 (v1.19). If a commit that the `trailers` job checks (REQ-BLD-086) has an author email other than `info@nobul.tech`, an address on the bot allow-list or the address of one of its own `Signed-off-by` trailers, and is not a commit pushed to `main` that carries `Agent-Attestation` and whose author GitHub resolves to the pushing account (`attest check-commit --author-login`), then the `trailers` job shall fail (D7141-022, D7141-065, D7141-104). [example] |
| REQ-BLD-111 | If a commit that the `trailers` job checks (REQ-BLD-112) has an author email other than `info@nobul.tech`, an address on the bot allow-list or the address of one of its own `Signed-off-by` trailers, and is not a commit pushed to `main` that carries `Agent-Attestation` in any valid trailer-block paragraph after the subject and whose author GitHub resolves either to the pushing account (`attest check-commit --author-login`) or, when the pushing account matches a `"merge_app": true` entry in `.github/bot-authors.json`, to the author of the merged pull request (`merged_at` non-null) whose `merge_commit_sha` equals the commit, then the `trailers` job shall fail and print the failure recovery action of RFC-0007, "Failure recovery" (D7141-022, D7141-065, D7141-104, D40ff-002, D40ff-004, D40ff-008, D40ff-009). [example] |
| REQ-BLD-055 | The CI checks that read commit trailers, the pull request body or dependency changes shall identify Dependabot and release-tool pull requests by the pull request author's login (never the workflow run's actor), and their commits by the author identities on the bot allow-list `.github/bot-authors.json`, and apply to them exactly the exemptions of Design, "Bot pull requests". [example] |
| REQ-BLD-086 | Superseded by REQ-BLD-112 (v1.19). When the `trailers` job runs for a pull request, it shall check exactly the commits that the pull request adds to its base, and no other commit (D7141-065); when it runs for a push to `main`, it shall check only the pushed commit, with RFC-0007's `attest check-commit --author-login` given the pushing account's login (REQ-HRN-101; D7141-103, D7141-104). [example] |
| REQ-BLD-112 | When the `trailers` job runs for a pull request, it shall check exactly the commits that the pull request adds to its base, and no other commit (D7141-065); when it runs for a push to `main`, it shall check only the pushed commit with RFC-0007's `attest check-commit --author-login` given the pushing account's login (REQ-HRN-102, holding read-only `contents: read` and `pull-requests: read`), accepting valid trailer-block paragraphs anywhere in a multi-paragraph squash body, failing loudly on any blank or title-only body whose author is not an allow-listed bot (preserving REQ-BLD-055) and printing the failure recovery action of RFC-0007, "Failure recovery" (D7141-103, D7141-104, D40ff-002, D40ff-008, D40ff-009). [example] |
| REQ-BLD-113 | Superseded by REQ-BLD-134 (v1.22). When the `ready-to-merge` label is added to a pull request (`pull_request_target: [labeled]`) or a comment is posted on a pull request (`issue_comment: [created]`), `.github/workflows/merge.yml` shall gate its entry job `authorize` by a job-level `if:` skipping non-`ready-to-merge` labels and plain issues, check out `main` only (`ref: main`, `persist-credentials: false`, never pull request head code, RFC-0004 REQ-SEC-161), pass every untrusted event field only through `env:` or `$GITHUB_EVENT_PATH` (REQ-BLD-053), pass `zizmor --persona pedantic` (with narrow justified `dangerous-triggers` ignores), and run its logic through `npm run ci:merge` (REQ-BLD-030); if a comment's trimmed body is not `/merge`, then `authorize` shall exit 0 cleanly with no action, and if the GitHub App credentials (D7141-122) are not configured when `merge` runs, then it shall remove the `ready-to-merge` label when present, post a comment stating the App is not yet configured and to merge via GitHub web (`COMMIT_MESSAGES`) or CLI `attest squash-body`, and exit 0 without merging (D40ff-008, D40ff-009). [example] |
| REQ-BLD-134 | When an issue comment is created on a pull request (`issue_comment: [created]` only, removing `pull_request_target` and the `ready-to-merge` label trigger/removal per D717a-012), `.github/workflows/merge.yml` shall use concurrency group `merge-${{ github.event.issue.number }}` (`cancel-in-progress: false`), gate `authorize` with `if: github.event.issue.pull_request != null`, check out `main` only (`ref: main`, `persist-credentials: false`, RFC-0004 REQ-SEC-161), pass untrusted fields only via `env:` or `$GITHUB_EVENT_PATH` (REQ-BLD-053), pass `zizmor --persona pedantic`, and run via `npm run ci:merge` (REQ-BLD-030); if a comment's trimmed body is not `/merge`, `authorize` shall exit 0 silently, and if GitHub App credentials (D7141-122) are unset when `merge` runs, it shall post a comment directing the maintainer to merge via GitHub web (`COMMIT_MESSAGES`) or CLI `attest squash-body` and exit 0 without merging (D40ff-008, D40ff-009, D717a-012). [example] |
| REQ-BLD-114 | Superseded by REQ-BLD-135 (v1.22). In `.github/workflows/merge.yml`, the `authorize` job shall run with no secrets and read-only permissions (`contents: read`, `pull-requests: read`, `checks: read`, `statuses: read`, preserving RFC-0004 REQ-SEC-160 on untrusted triggers) and shall verify via `npm run ci:merge -- --authorize` that the triggering actor holds repository `admin` or `maintain` permission, that the pull request is open, targets `main` and is not a draft, and that every required check context returned by `GET /repos/{owner}/{repo}/rules/branches/main` (`required_status_checks`, failing closed if empty) has concluded `success` in `/commits/<head.sha>/check-runs` or `/commits/<head.sha>/status` on the pull request's current head SHA; if authorization fails on an `issue_comment` without `ready-to-merge`, then it shall exit 0 silently (preventing comment spam) and the `merge` job shall never run; if `ready-to-merge` was applied or an authorized actor's pull request fails state or check gates, then `authorize` shall signal the secret-free `report-block` job (`pull-requests: write`, never `issues: write`) to remove `ready-to-merge` and post a comment naming the failing condition and required remediation of Design, "Curated web and mobile merge (`merge.yml`)" without starting `merge` (D40ff-008, D40ff-009). [example] |
| REQ-BLD-135 | In `.github/workflows/merge.yml`, the `authorize` job shall run secret-free with read-only permissions (`contents: read`, `pull-requests: read`, `checks: read`, `statuses: read`, preserving RFC-0004 REQ-SEC-160) and `if: github.event.issue.pull_request != null`, verifying via `npm run ci:merge -- --authorize` that `github.actor` holds repository `admin` or `maintain` permission, the pull request is open, non-draft and targets `main`, and every required check context from `GET /repos/{owner}/{repo}/rules/branches/main` (failing closed if empty) concluded `success` on `head.sha`; if an unauthorized actor posts `/merge`, it shall exit 0 silently without commenting or starting `merge`; if an authorized actor's pull request fails state or required-check gates, it shall signal secret-free `report-block` (`pull-requests: write`, never `issues: write`) to post a comment naming the failing condition and remediation without starting `merge` (D40ff-008, D40ff-009, D717a-012). [example] |
| REQ-BLD-115 | Superseded by REQ-BLD-136 (v1.22). Only when `authorize` outputs `authorized=true`, the `merge` job of `.github/workflows/merge.yml` (checkout `main` only, `contents: read` and `pull-requests: write`, never `issues: write`) shall run `npm run ci:merge -- --execute`, which runs `npm run attest -- squash-body` (with `--author jose@nobul.tech`, D40ff-004), verifies that `squash-body`'s `head:` output equals `authorize`'s checked `head_sha`, mints a short-lived GitHub App token scoped to `contents: write` and `pull-requests: write` (D7141-122), removes the `ready-to-merge` label, and squash-merges via GitHub's REST merge API (`PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge`) passing `sha` equal to `checked_head_sha`, `commit_title`, `commit_message` and `merge_method: "squash"` without overriding author email so the squash commit's author defaults to the pull request author and post-merge `on: push` workflows fire; if `attest squash-body` fails, `head` mismatches, App-token minting fails or the merge API returns any non-2xx status (including 403, 405, 409, 422 or 5xx), then it shall not merge, shall ensure `ready-to-merge` is removed, and shall post a comment quoting the error and remediation action of Design, "Curated web and mobile merge (`merge.yml`)" (D40ff-008, D40ff-009). [example] |
| REQ-BLD-136 | Only when `authorize` outputs `authorized=true`, the `merge` job of `.github/workflows/merge.yml` (`ref: main` only, `contents: read` and `pull-requests: write`, never `issues: write`) shall run `npm run ci:merge -- --execute`, which runs `npm run attest -- squash-body --author jose@nobul.tech` (D40ff-004), verifies `squash.head` equals `authorize`'s checked `head_sha`, mints a short-lived `viewsesh-bot` installation token scoped strictly to `contents: write` and `pull-requests: write` (never `workflows: write`, D717a-015), and squash-merges via REST `PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge` with `sha: head_sha`, `commit_title`, `commit_message` and `merge_method: "squash"` (omitting `author_email` so author defaults to the PR author and post-merge `on: push` workflows fire); if `attest squash-body` fails, `head` mismatches, App-token minting fails or the merge API returns any non-2xx status, it shall not merge, shall post a comment quoting the error and remediation of Design, "Curated web and mobile merge (`merge.yml`)" and exit non-zero (D40ff-008, D40ff-009, D717a-012, D717a-015). [example] |
| REQ-BLD-090 | `npm run ci:secret-scan` shall scan for secrets (RFC-0004 REQ-SEC-154) every commit of the range it is given, each merge commit's changes against its first parent included, and every tracked file of the commit it is given, and exit non-zero on a finding. [example] |
| REQ-BLD-092 | `npm run secret-scan` shall scan the staged changes for secrets (RFC-0004 REQ-SEC-154) and exit non-zero on a finding; if gitleaks is not installed, then it shall exit non-zero and name the command that fetches the pinned release (`npm run ci:fetch-tool -- gitleaks`). [example] |

### Rulesets and settings

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-056 | The committed rulesets under `.github/rulesets/` shall hold exactly the rules of Design, "Rulesets". [example] |
| REQ-BLD-057 | `npm run repo:settings` shall apply the committed rulesets and the settings file `.github/settings.json` to the repository. [example] |
| REQ-BLD-058 | `npm run repo:settings -- --check` shall report every difference between the committed and the live rulesets and settings, and exit non-zero when there is one. [example] |

### Versions and releases

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-059 | If a workspace's `version` differs from the root `package.json` version, the repository's one Semantic Versioning 2.0.0 version, then a check shall fail. [example] |
| REQ-BLD-060 | Each release shall add a `CHANGELOG.md` section, generated from the Conventional Commits subjects on `main`, that lists every `feat` and `fix` change since the previous release. [example] |
| REQ-BLD-061 | Each release shall publish the artifacts of Design, "Release artifacts", for every OS and architecture listed there. [example] |
| REQ-BLD-062 | The release workflow shall publish a release only after each artifact passed RFC-0001's packaging test and smoke suite (REQ-CLI-008), and RFC-0010's network run, on the smoke runner that Design, "Release artifacts" names for it. [example] |
| REQ-BLD-063 | If Design, "Release artifacts" names no smoke runner for an artifact, then the release notes shall mark that artifact "not smoke-tested". [example] |
| REQ-BLD-064 | The release workflow's publishing job shall run in a `release` environment whose required reviewer is the maintainer. [example] |
| REQ-BLD-073 | Superseded by REQ-BLD-116 (v1.20). The checked-in Claude Code and Cursor settings shall deny agent commands and tool calls that approve pending deployments, change the `release` environment, the rulesets or the repository settings, or publish a release or an npm package, in each call form that Test plan lists (`gh api` REST and GraphQL; `gh release`; `gh repo edit`; `gh secret` and `gh variable` with `--env release`; `npm publish`; `curl`; and each such tool of the GitHub MCP server agents use, under the server name `github` that Design, "Branches and merging" fixes, where the harness can deny it). [example] |
| REQ-BLD-116 | The repository shall enforce restrictive controls over deployment approvals, the `release` environment, repository rulesets, repository settings, release publication and npm publication server-side through the committed GitHub rulesets (`.github/rulesets/`, REQ-BLD-056), the `release` protected environment (REQ-BLD-064) and least-privilege identity/token RBAC (D7141-084, D717a-002) rather than checked-in harness deny rules; if a repository check or `npm run repo:settings -- --check` detects missing or drifted server-side rulesets, missing or drifted `release`-environment rules or a checked-in release-action deny entry, then it shall exit non-zero, name each missing, drifted or conflicting item and direct the operator or agent to apply `.github/rulesets/` and `.github/settings.json` with `npm run repo:settings` or update the environment, token or harness settings before publishing (D717a-002, D717a-004, D40ff-008). [example] |
| REQ-BLD-065 | Superseded by REQ-BLD-117, 118, 124 and 125 (v1.21). Where signing secrets are configured, the release workflow shall sign the macOS and Windows artifacts, and notarize and staple the macOS ones (D7141-012, D7141-090). [example] |
| REQ-BLD-117 | Where Windows signing secrets are configured (D7141-012, D7141-062), the release workflow shall sign the Windows release artifacts; if Windows signing fails, then the release workflow shall fail before publishing, name the failing artifact and signing error, and direct the maintainer to fix the signing configuration or rerun the release workflow (D40ff-008). [example] |
| REQ-BLD-118 | When invoked with a release tag (`npm run release:sign -- <tag>`), the local release-signing script (`tools/ci`) shall download the draft release's `SHA256SUMS`, `viewsesh-update.json` and unsigned macOS arm64 `.zip` into an owner-only temporary directory, verify the downloaded unsigned macOS `.zip`'s SHA-256 against the draft's `SHA256SUMS`, and cross-check `viewsesh-update.json`'s macOS entry against `SHA256SUMS`; if any download fails or a SHA-256 or manifest entry mismatches, then it shall exit non-zero before signing or uploading, name the failing file and direct the maintainer to inspect or rerun `release.yml` Stage 1 before rerunning `npm run release:sign -- <tag>` (D7141-156, D40ff-008). [example] |
| REQ-BLD-124 | `npm run release:sign` shall extract `viewsesh.app` with `/usr/bin/ditto -x -k` and sign every nested binary, framework, library and helper inside-out with `codesign --force --options runtime --timestamp`, the Developer ID identity and the hardened-runtime entitlements of Design, "Build identity", signing `viewsesh.app` last (never `codesign --deep`); if any `codesign` invocation fails, then it shall exit non-zero without notarizing or uploading, print the failing target and tool output, and direct the maintainer to fix entitlements, keychain access or bundle layout and rerun `npm run release:sign -- <tag>` (D7141-156, D40ff-008). [example] |
| REQ-BLD-125 | After REQ-BLD-124 signs `viewsesh.app`, `npm run release:sign` shall archive it with `/usr/bin/ditto -c -k --keepParent`, submit it via `xcrun notarytool submit --keychain-profile viewsesh-notary --wait --output-format json --timeout 30m` requiring JSON `status === "Accepted"` (D7141-153), run `xcrun stapler staple` on `viewsesh.app`, re-archive the stapled bundle into the release `.zip` with `/usr/bin/ditto -c -k --keepParent` (and where a `.dmg` ships, build a UDIF `.dmg` from the stapled `viewsesh.app`, sign it with `codesign --force --timestamp`, notarize it with `status === "Accepted"` and staple it), and verify locally with `codesign --verify --deep --strict`, `codesign --display --verbose=2` (confirming Developer ID Application authority, pinned `TeamIdentifier`, `Identifier=tech.nobul.viewsesh`, `runtime` and `Timestamp`), `xcrun stapler validate` and `spctl --assess --type execute` (plus `.dmg` `codesign --verify --strict`, `xcrun stapler validate`, `spctl --assess --type open` and mounted-`.app` check when present); if notarization, stapling, re-archiving or verification fails, then it shall exit non-zero without uploading, print the failing step, tool output and submission ID (when notarization ran), and direct the maintainer to run `xcrun notarytool log <id> --keychain-profile viewsesh-notary` or fix the local failure and rerun `npm run release:sign -- <tag>` (D7141-156, D40ff-008). [example] |
| REQ-BLD-119 | No workflow under `.github/workflows/` or composite action under `.github/actions/` shall reference a macOS Developer ID certificate, signing private key or notarization credential secret, or invoke Apple Developer ID signing (`codesign` signing outside ad hoc unsigned builds), `xcrun notarytool`, `xcrun stapler staple`, `security import`, `security create-keychain`, `security unlock-keychain`, `osxSign` or `osxNotarize`; if a repository check detects any such secret reference or command, then it shall exit non-zero, name the file and offending line, and direct the author to remove it and sign macOS releases locally via `npm run release:sign -- <tag>` (D7141-153, D7141-156, D40ff-008). [example] |
| REQ-BLD-096 | Superseded by REQ-BLD-120, 121 and 127 (v1.21). Each macOS build shall embed a signed-build constant that is true only in an artifact the release workflow builds to sign with Developer ID and notarize (RFC-0010, "Install routes"), and false in every other build; if signing, notarizing or stapling such an artifact fails, then the release workflow shall fail before publishing (D7141-090). [example] |
| REQ-BLD-120 | Each macOS build shall embed a signed-build constant (`signedBuild`) that is true only in a `release.yml` build where the committed `.github/release-config.json` at the release tag sets `"macosSigned": true` for local signing by `npm run release:sign` (RFC-0010, "Install routes"), and false in every dev, test and `"macosSigned": false` release build; if the packaging check reads a constant differing from the build's expected value, then it shall exit non-zero, name the artifact and observed value, and fail before publishing so the build configuration can be fixed before retrying (D7141-090, D7141-156, D40ff-008). [example] |
| REQ-BLD-121 | When `.github/release-config.json` at `refs/tags/<tag>` sets `"macosSigned": true`, `release.yml` Stage 2 shall verify on its macOS smoke runner (`xcode-27`), before `publish`, that each uploaded macOS artifact passes `codesign --verify --deep --strict` (on `.app`, or `--strict` on `.dmg`), `codesign --display --verbose=2` (confirming Developer ID Application authority, the pinned `macosTeamId` of `.github/release-config.json`, `Identifier=tech.nobul.viewsesh`, `runtime` on `.app` and `Timestamp`, rejecting ad hoc signatures), `xcrun stapler validate`, `spctl --assess --type execute` (and for `.dmg`, `spctl --assess --type open` plus mounted-`.app` checks), and that the signed bundle's `Resources/app.asar` SHA-256 and build identity match Stage 1's CI build record (fetched as a Stage 1 GitHub Actions workflow artifact, off the draft release, and verified with `gh attestation verify` against Stage 1's attestation at `refs/tags/<tag>`); if any check fails, the build-record attestation fails or a required signed macOS artifact is missing, then Stage 2 shall fail before `publish`, name the failing check and artifact, and direct the maintainer to fix the issue locally and rerun `npm run release:sign -- <tag>` (or rerun Stage 1 if the build record is missing) before re-running Stage 2 (D7141-156, D40ff-008). [example] |
| REQ-BLD-122 | After REQ-BLD-125's local verification passes and before running any draft-release upload, `npm run release:sign -- <tag>` shall update only the affected macOS `size` and `sha256` entries in `SHA256SUMS` and `viewsesh-update.json` (asserting that every non-macOS entry remains byte-for-byte unchanged), sign `viewsesh-update.json` locally with every Ed25519 key required by RFC-0010 REQ-SEC-311 and REQ-SEC-312, verify `viewsesh-update.json.sig` locally against `apps/desktop/src/main/update-keys.json`, and only then upload the signed macOS artifact(s), `SHA256SUMS`, `viewsesh-update.json` and `viewsesh-update.json.sig` to the draft release; if metadata validation or local signing fails, then it shall exit non-zero without uploading anything, and if a network upload fails mid-batch, then it shall preserve the verified local output directory, exit non-zero naming the failing upload and direct the maintainer to retry with `--upload-from <dir>` or rerun Stage 1 (D7141-156, D40ff-008). [example] |
| REQ-BLD-123 | `npm run release:sign` shall pass only the Developer ID signing identity name and `--keychain-profile viewsesh-notary` (D7141-153) to Apple's tools, shall run no secret-reading `security` command (`find-generic-password -w`, `export`, `dump-keychain -d`), shall read no Apple private key, certificate export or keychain secret itself, and shall log, copy or upload no signing credential or Ed25519 private key; if a test or guard detects any forbidden keychain invocation or credential byte in output, logs or uploads, then it shall fail naming the offending command or output stream so the defect is removed before release use (D7141-064, D7141-153, D7141-156, D40ff-008). [example] |
| REQ-BLD-126 | Before downloading or modifying any draft asset or contacting Apple's notary service, `npm run release:sign -- <tag>` shall run local preflight checks refusing if `CI` is set, `process.platform` is not `darwin`, `<tag>` is not an unpublished draft release, any required tool (`codesign`, `xcrun`, `ditto`, `spctl`, `gh`) is absent, the login keychain is locked or lacks the Developer ID identity or `viewsesh-notary` profile (checked only with non-secret probes of Design, "macOS signing"), or any Ed25519 private key file required by RFC-0010 REQ-SEC-312 is missing or unreadable; if any preflight check fails, then it shall exit non-zero before touching the draft release and print the exact missing prerequisite or setup step (D7141-064, D7141-153, D7141-156, D40ff-008). [example] |
| REQ-BLD-127 | `release.yml` Stage 2 (`workflow_dispatch` with `<tag>`) shall require `github.ref` to equal `refs/tags/<tag>` (validating `inputs.tag` as a SemVer release tag via `env:`, REQ-BLD-053, and confirming `<tag>` is an unpublished draft release), verify every non-macOS draft asset (plus the unsigned macOS draft asset when `.github/release-config.json` sets `"macosSigned": false`, and Stage 1's macOS build-record workflow artifact when `"macosSigned": true`) with `gh attestation verify` against Stage 1's build-provenance attestation for `nobul-tech/viewsesh` at `refs/tags/<tag>` (never re-attesting Stage 1 assets), run the macOS packaging test (confirming `signedBuild` matches `.github/release-config.json` at `<tag>`), smoke suite (REQ-BLD-062, RFC-0012 REQ-SRC-118) and RFC-0010 network run on the verified macOS artifact, update and verify release notes (REQ-BLD-066, 085, RFC-0010 REQ-UPD-018), and verify RFC-0010 REQ-UPD-017, REQ-SEC-315 and REQ-BLD-084 before `publish` runs; if any gate fails, then Stage 2 shall fail before `publish`, name the failing gate and asset, and direct the maintainer to re-dispatch with `--ref <tag>`, rerun `npm run release:sign -- <tag>` or rerun Stage 1 (D7141-156, D40ff-008). [example] |
| REQ-BLD-103 | If a release tagged `models-*` (RFC-0012, "Model supply") is not a prerelease, or holds an asset that the model manifest does not list, then the workflow that publishes it shall fail before publishing. [example] |
| REQ-BLD-066 | If the release workflow publishes an artifact unsigned, then the release notes shall say so and link the steps to verify it against `SHA256SUMS` (RFC-0004 REQ-SEC-153). [example] |
| REQ-BLD-067 | If the README's supported-platform table omits a row of Design, "Supported platforms", marks a row other than CI-tested, tested by a recorded manual run, or untested, or marks a row CI-tested that the CI matrix does not run, then a check shall fail. [example] |
| REQ-BLD-083 | Where the CLI is published to npm, the release workflow shall publish the package of REQ-BLD-082 only from its `publish` job, with an npm provenance attestation, at the release's version. [example] |
| REQ-BLD-084 | If a release asset's name is neither a release-asset name (the pattern, `SHA256SUMS`, the SBOM names or the npm tarball) nor an update-feed name of Design, "Naming conventions", then the release workflow shall fail before publishing and name the asset. [example] |
| REQ-BLD-085 | The release notes of each release shall state, for each row of Design, "Supported platforms", whether that release's artifact passed the smoke suite there in CI, in a recorded manual run, or not at all. [example] |

### Development builds and release candidates (v0.1)

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-140 | When the `package` job of `platforms.yml` builds an artifact, it shall embed the `test` flavour with updates off and retain the package only as a workflow artifact (RFC-0021 REQ-DEV-007). [example] [environment] |
| REQ-BLD-141 | When the maintainer selects a release candidate, `ci:release` shall validate the explicit `X.Y.Z-rc.N` version under RFC-0021 REQ-DEV-023 before any write, then use a one-run `release-as` override to produce the candidate pull request and tag. [example] [environment] |

### Maintenance

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-068 | Superseded by REQ-BLD-129 (v1.22). `.github/dependabot.yml` shall request daily, grouped version updates for the `npm` and `github-actions` ecosystems, with a cooldown equal to the package age RFC-0004 REQ-SEC-151 requires, so each new version enters a pull request on the day it meets that age (D7141-094). [example] |
| REQ-BLD-129 | `.github/dependabot.yml` shall request daily grouped version updates for `npm` (split into `dev-tooling`, `app-runtime`, `test-stack` and `search-runtime` groups) and `github-actions` (excluding `zizmorcore/zizmor-action`, owned atomically with `zizmor` CLI by `ci:pin-bump` per REQ-BLD-133), with `cooldown.default-days: 30` (matching RFC-0004 REQ-SEC-166 with no `cooldown.exclude`) and `ignore: version-update:semver-major` so unapproved major lines do not open PRs; if a repository check detects missing daily schedule, 30-day cooldown, `semver-major` ignore, split npm groups or `zizmor-action` exclusion, then it shall exit non-zero naming the offending ecosystem and field and print the required YAML snippet (D7141-094, D717a-013, D40ff-008). [example] |
| REQ-BLD-069 | If a tracked path has no owner in `.github/CODEOWNERS`, then a check shall fail. [example] |
| REQ-BLD-070 | `.github/CODEOWNERS` shall have its own line for each path of the tier-3 list in `agents/risk-tiers.json`, the path list that [agentic development, section G](../docs/engineering/agentic-development.md#g-parallel-agents-and-risk) keeps in `agents/` (created with the scaffolding). [example] |
| REQ-BLD-071 | If the installed Node release differs from `.node-version`, then the bootstrap scripts (`scripts/bootstrap.sh`, `scripts/bootstrap.ps1`) shall exit non-zero, naming the required release and the official Node.js download page. [example] |
| REQ-BLD-072 | When the installed Node release matches `.node-version`, the bootstrap scripts shall run `npm ci` and `npm run smoke`, and exit zero only if both pass. [example] |

### macOS metadata files

D65ce-036; Design, "macOS metadata files". "A metadata file" is a file
named `.DS_Store` or whose name starts with `._` (an AppleDouble file).

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-180 | The root `.gitignore` shall ignore every metadata file at every depth of the repository, whatever the user's global git excludes hold (D65ce-036). [example] |
| REQ-BLD-181 | If a tracked file is a metadata file, then a check shall fail, name its path and print `git rm --cached <path>` as the remedy, so `npm run check` and CI's `check` job stop it before a merge (D65ce-036, D40ff-008). [example] |
| REQ-BLD-182 | When `npm pack` packs a workspace whose directory holds metadata files at its root and in each directory its `files` field names, the package shall hold none of them; a failing test is fixed by a `files` exclusion or an `.npmignore` line before the change merges (D65ce-036, D40ff-008). [example] |
| REQ-BLD-183 | When the fixture generators list a directory (the stale-file listing of `generate.ts` and the copy of a case's `input/` tree for a test), they shall skip every metadata file, so one neither enters a test's input nor counts as a stale fixture (D65ce-036). [example] |
| REQ-BLD-184 | When a repository tool under `tools/` lists a directory of the repository, it shall skip every metadata file, through the one predicate of `tools/repo-check/src/macos-metadata.ts` wherever its own name filter would admit one, so one changes no check result, generated file or output (D65ce-036). [example] |
| REQ-BLD-185 | `npm run format:check`, `npm run lint` and `npm run lint:md` shall read no metadata file, and `npm test` and `npm run test:unit` shall run none as a test file, so an untracked one fails none of them (D65ce-036). [example] |

## Design

### Amendments to RFC-0000

RFC-0000 now incorporates the amendments formerly recorded here (S4).
See [Lifecycle](0000-rfc-process.md#lifecycle) for acceptance and status,
[Writing and review](0000-rfc-process.md#writing-and-review) for review,
[Requirements](0000-rfc-process.md#requirements) for IDs,
[Amendments](0000-rfc-process.md#amendments) for changes to accepted rows,
[Proof tags](0000-rfc-process.md#proof-tags) for test kinds and
[Traceability](0000-rfc-process.md#traceability) for coverage.
The [RFC index](README.md#requirement-id-ranges) assigns the `BLD`, `SRC`,
`PTH` and `LOG` ranges (S5).

### Repository model

One repository, `nobul-tech/viewsesh` (D7141-001, D7141-057), holds every
workspace, the RFCs, the docs and the fixtures, with npm workspaces and no
Turborepo, Nx or Bazel (Alternatives;
[7141-5](../docs/research/7141-5-oss-devops-plan.md) section 3). There is
no repository, workspace or package per OS: `apps/desktop` builds every
OS's artifacts from one codebase, and the core and the CLI run unchanged on
all three. The layout is the one [AGENTS.md](../AGENTS.md#layout) and
[RFC-0001](0001-architecture.md#components) already describe:

```text
apps/desktop          Electron app: main, preload, renderer (RFC-0001)
packages/core         adapters, store, dedup, provenance, export model
packages/cli          the viewsesh command over the core
tools/<name>          repository tools, one workspace each: agent-hooks,
                      agent-sync (RFC-0005), md-lint, repo-check, trace,
                      features, build-info, repo-settings, ci
scripts/              bootstrap.sh and bootstrap.ps1 only (D7141-035)
fixtures/synthetic    synthetic fixtures and their generators
agents/, rfcs/, docs/ agent sources, design, documentation
```

Every TypeScript entry point that an npm script runs lives in a `tools/`
workspace with its own tests. `scripts/` keeps only the bootstrap twins,
which run before Node exists (REQ-BLD-005), as AGENTS.md's Layout row
says from mission 7141-45's change on.

The fixture generators (`fixtures/synthetic/generators/`, RFC-0003) are
not a workspace: no `package.json` and no npm dependency, only Node's
built-in modules (and, in one test, the corpus guard's own file), run by
Node directly. They keep their tests in their own `test/` directory and
their Python oracles in `test/oracles/`, under the same rules as a
workspace's (REQ-BLD-016 to 018, 031, 037, 076 to 080), and `npm test`
runs them (REQ-BLD-032). They import the platform-skip helper
(REQ-BLD-080) by relative path from the `tools/` workspace that holds it,
as one test imports the corpus guard's file.

Code that differs by OS sits in one module per concern, `<name>.ts`, which
selects `<name>.darwin.ts`, `<name>.win32.ts` or `<name>.linux.ts` by
`process.platform`; each variant's tests run in CI on its own OS
(REQ-BLD-079).

### Naming conventions

The commander's names (`viewsesh-core`, `viewsesh-cli`, `viewsesh-osxapp`,
`viewsesh-winapp`) map onto one repository: the core and the CLI are
packages, and one desktop app builds every OS (D7141-057). Names are
lowercase, like the project's; files and directories use kebab case.

| What | Name | Notes |
| --- | --- | --- |
| Repository | `nobul-tech/viewsesh` | D7141-001 |
| Root package | `@viewsesh/repo`, private | Holds the workspaces and the script contract |
| Core | `packages/core`, `@viewsesh/core` | Private; never published |
| CLI | `packages/cli`, `@viewsesh/cli` | Private workspace; its build makes the npm package `viewsesh` (REQ-BLD-082, D7141-057) |
| Desktop app | `apps/desktop`, `@viewsesh/desktop` | Private; ships as the app for every OS |
| Repository tools | `tools/<name>`, `@viewsesh/<name>` | For example `tools/agent-hooks`, `@viewsesh/agent-hooks` (REQ-BLD-074) |
| Command | `viewsesh` | The npm package's `bin`, and the packaged app's launcher (D7141-040): `bin/viewsesh` in the install, `bin\viewsesh.cmd` on Windows |
| Product name | `viewsesh` | Window titles, menus, installers (REQ-BLD-075) |
| App ID | `tech.nobul.viewsesh` | Reverse DNS of `nobul.tech`: macOS `CFBundleIdentifier`, Windows AppUserModelID, Linux desktop-file ID (REQ-BLD-075) |
| App executable | `viewsesh.app` (macOS), `viewsesh.exe` (Windows), `viewsesh` (Linux) | Inside the install directory, beside `bin/` |
| Application directories | `viewsesh` (`viewsesh-dev` in dev and test builds) in each OS's directory for each role of [RFC-0013](0013-application-files-and-logging.md), "Locations" (config, data, state, cache); on Windows `nobul\viewsesh` under `%LOCALAPPDATA%` | macOS `~/Library/Application Support/viewsesh` (config, data, state) and `~/Library/Caches/viewsesh` (cache); Windows `%LOCALAPPDATA%\nobul\viewsesh`, its cache in `cache\` (D7141-127); Linux `viewsesh` in `$XDG_CONFIG_HOME`, `$XDG_DATA_HOME`, `$XDG_STATE_HOME` and `$XDG_CACHE_HOME` (D7141-128). The user-data directory (Electron's `userData`, RFC-0001 REQ-STO-004) is the config role (REQ-BLD-075; RFC-0013 REQ-PTH-002, 006, 009) |
| Library | `library/` under the data role, unless `VIEWSESH_HOME` or the settings choose another | RFC-0001 REQ-STO-001; its files (`viewsesh.db`, `viewsesh.lock`, `index/search.db`, `index/search.lock`, `work/`, `logs/`, `.trackerignore` and the `CACHEDIR.TAG` files) are named in RFC-0002, "Library files" |
| Application files | `settings.json`, `updates-off` and `update-state.json` in the config role; `pending/` in the data role; `logs/` in the state role while no library is open; `chromium/` (Electron's `sessionData`), `updates/`, each process's `work/<id>/` and `CACHEDIR.TAG` in the cache role | RFC-0013, "Locations"; RFC-0001 REQ-STO-008, "Components" and "Library location"; RFC-0010 REQ-UPD-004 and "Process" |
| Product logs | `viewsesh-<UTC date>-<process kind>-<pid>[-<n>].jsonl` in `logs/` | RFC-0013 REQ-LOG-041 |
| Squirrel package ID | `viewsesh`, set as the Squirrel maker's `name` (a scoped package name breaks the maker), so Squirrel installs to `%LOCALAPPDATA%\viewsesh`, where viewsesh's code writes no file | RFC-0013 REQ-PTH-013, "Locations" |
| Dev and test library | `.viewsesh-dev/` | RFC-0001 REQ-STO-003; the same files |
| Export outputs | `viewsesh-export-<stamp>[-<n>]`, a folder, or `<folder>.zip` for several sessions; inside it `<stem>.<ext>` per session, `index.<ext>` for several sessions, `data/<stem>.custody.json`, and for HTML and Markdown `data/<stem>.json`; a `.partial` suffix while written | RFC-0009 Design, "Layout", and REQ-EXP-204; the stamp keeps ISO 8601's uppercase `T` and `Z`, and RFC-0009 REQ-SEC-250 keeps two names of one export set from differing only in case |
| Environment variables | `VIEWSESH_<NAME>` | `VIEWSESH_HOME`, `VIEWSESH_DATA_DIR`, `VIEWSESH_CORPUS`, `VIEWSESH_AGENT_*`, `VIEWSESH_MACOS_IDENTITY`, `VIEWSESH_NOTARY_PROFILE`, `VIEWSESH_MANIFEST_KEY_PATHS` |
| OS-specific modules | `<name>.darwin.ts`, `<name>.win32.ts`, `<name>.linux.ts` | Node's `process.platform` values ("Repository model") |
| Tests and oracles | `test/**/*.test.ts` or `.test.tsx`; `test/oracles/<name>.py` | REQ-BLD-031; "Languages" |
| Branches | `feature/`, `fix/` or `docs/`, then a kebab-case slug; the `dependabot/` and release-tool branches the bots create | [AGENTS.md](../AGENTS.md#commits-and-pull-requests) |
| Version and tags | One Semantic Versioning version for the repository; tags `v<version>` | REQ-BLD-059 |
| Release assets | `viewsesh-<version>-<os>-<arch>[-<kind>].<ext>`: `<os>` is Node's `process.platform` (`darwin`, `win32`, `linux`), as in RFC-0007 and RFC-0010; `<arch>` is `arm64` or `x64`; `<kind>` names each further file of one OS and architecture (`setup` for an installer, `full` for a Squirrel package); `<ext>` comes from "Release artifacts" | Also `SHA256SUMS` and one SBOM per shipped workspace and format, `viewsesh-<version>-<workspace>-sbom.<format>.json`: `<workspace>` is `desktop` (the app) or `cli` (the npm package, where published), `<format>` is `cdx` (CycloneDX) or `spdx` (SPDX); the npm tarball is `viewsesh-<version>.tgz` (REQ-BLD-084) |
| Update feed | `viewsesh-update.json`, `viewsesh-update.json.sig`, `RELEASES-<os>-<arch>` | Fixed names RFC-0010 ("Feed") reads in every release (REQ-BLD-084) |
| Model mirror | a prerelease tagged `models-<model slug>-<first 12 hex of the commit>`, never latest, its assets named after the model's files with `/` as `-` | RFC-0012, "Model supply"; REQ-BLD-103 fails a model release that is not a prerelease or names a file the manifest does not list |
| Model manifest | `packages/core/src/search/models.json` | RFC-0012 REQ-SEC-450, 451, 458 to 461 |
| npm script | `models:fetch` | RFC-0012 REQ-SEC-451, 459 to 461 |
| Workflows and jobs | `.github/workflows/<name>.yml`; job IDs in kebab case; the rulesets require the `ci-ok` and `pr-ok` jobs by their IDs, as check names | "CI workflows", "Rulesets" |
| npm scripts | `<verb>` or `<area>:<verb>` | "Script contract" |
| Rulesets | `.github/rulesets/main.json`, `.github/rulesets/tags.json` | "Rulesets" |
| Bot allow-list | `.github/bot-authors.json` | REQ-BLD-055 |
| Toolchain pins | `.github/tool-pins.json` | "Toolchain pins"; REQ-BLD-091, 131, 132 |
| Release configuration | `.github/release-config.json` | Committed release settings read at `refs/tags/<tag>` (`macosSigned`, `macosTeamId`; REQ-BLD-120, 121, 127; "macOS signing") |
| Deployment environment | `release` | REQ-BLD-064 |
| Labels | `rfc`, `structural`, `harness-eval` | "Rulesets"; `harness-eval` marks [RFC-0014](0014-harness-evaluation.md)'s evaluation issues (REQ-HRN-238); `merge.yml` uses `/merge` comments only (REQ-BLD-134, D717a-012) |
| Issue titles | `platforms: macOS or Windows tests fail on main` (REQ-BLD-095); `Gate decision due: <gate>` (RFC-0005 REQ-HRN-081); `Repository maintenance due` (planned, [RFC-0016](0016-change-delivery-lifecycle.md#scheduled-maintenance) REQ-DLV-050); `Harness evaluation status`, `Harness evaluation overdue: <harness>`, `Harness review due: <UTC date>` and the outcome titles of RFC-0014, "Actions" | Fixed (or prefix `Harness review due:` for the dated review issue, RFC-0014 REQ-HRN-208, 249), so each writer finds its open issue ("CI workflows") |

The desktop workspace's `productName` is `viewsesh`. REQ-BLD-075's
user-data directory name is the "Application directories" row's
`viewsesh` (`viewsesh-dev` in dev and test builds; `nobul\viewsesh` on
Windows). RFC-0013's paths module takes its directory names from
REQ-BLD-075's constants, so the packager configuration, the app and the
CLI agree on them (RFC-0001 REQ-STO-055). The main process sets the app
name from those constants, and sets Electron's `userData` to the config
role's directory before `ready` (RFC-0013 REQ-PTH-009), so `userData`
and the CLI's lookup agree.

### Package boundaries

| Workspace | May depend on | Published |
| --- | --- | --- |
| `packages/core` | no workspace | no |
| `packages/cli` | `packages/core` | its build, as `viewsesh` (REQ-BLD-082, 083) |
| `apps/desktop` | `packages/core`, `packages/cli` (the `--cli` entry point, D7141-040) | no; ships as the app |
| `tools/*` | no product workspace | no |

No product workspace depends on a `tools/` workspace. RFC-0001 owns the
import rules inside a workspace (no Electron, DOM or network in the core;
no `node:sqlite` in the renderer). All workspaces are ES modules
(`"type": "module"`).

### Languages

D7141-058: product, CLI, app and repository code is TypeScript;
independent test oracles may be Python 3 using the standard library only;
no other language. REQ-BLD-076 enforces it. D7141-083 allows the
exceptions in the rows below: the bootstrap twins, the JavaScript files a
tool requires, and the packaged app's one-line launchers.

| Language | Where | Why |
| --- | --- | --- |
| TypeScript | Everywhere else | D7141-035, D7141-058 |
| Python 3, standard library only | `<workspace>/test/oracles/*.py` and `fixtures/synthetic/generators/test/oracles/*.py`, run only by the TypeScript test that uses it (REQ-BLD-077, 078) | An oracle in the language of the code it checks is less independent (RFC-0002 REQ-PRV-029; agentic development, "Differential oracle") |
| Bash and PowerShell | `scripts/bootstrap.sh`, `scripts/bootstrap.ps1` | They run before Node exists (D7141-035, REQ-BLD-005, D7141-083) |
| JavaScript | Each file a tool reads only as JavaScript, listed in the check's allow-list, such as Claude Code workflow scripts (`.claude/workflows/*.js`, RFC-0005) | The tool requires it (D7141-083) |
| Shell and batch | The packaged app's `viewsesh` launchers (`bin/viewsesh`, `bin\viewsesh.cmd`), each one line that starts the app with `--cli`, generated by the packager from a template listed in the check's allow-list and tested by the smoke suite on every OS (RFC-0001 REQ-CLI-006, 008) | D7141-040, D7141-083 |

The check treats these extensions as code: `.ts`, `.tsx`, `.mts`, `.cts`,
`.js`, `.jsx`, `.mjs`, `.cjs`, `.py`, `.sh`, `.bash`, `.zsh`, `.ps1`,
`.psm1`, `.bat`, `.cmd`, `.pl`, `.rb`, `.go`, `.rs`, `.java`, `.kt`,
`.swift`, `.c`, `.cc`, `.cpp`, `.h`, `.cs`, `.php` and `.lua`, and any
file whose first line is a `#!` line. Data, style and document formats
(JSON, YAML, CSS, Markdown, HTML) and lint patterns (GritQL) are not code
under D7141-058. RFC-0002's line-hash recipe, Perl until its v1.6, is
standard-library Python since its v1.7 (D7141-058).

Every CLI and app script is written, tested and evaluated on macOS,
Windows and Linux (D7141-058): the `check` and `test` jobs run every
workspace's tests and the fixture generators' on all three, Linux before
each merge and macOS and Windows after it (REQ-BLD-079, D7141-095), a
test skips an OS only through the platform-skip helper (REQ-BLD-080), the
bootstrap twins run in the `bootstrap` job on all three (REQ-BLD-071,
072), and a new dependency's evaluation record covers all three
(REQ-BLD-081). A tool's Phase 2 test runs locally, on the commander's
Mac, his Windows machine and an Ubuntu container, and its record's
"Platforms" section names each run (D7141-095).

### Toolchain

- **Node.** `.node-version` names an exact Node 26 release; Node 26 is an
  LTS line supported until 2029-04-30 (7141-5 C20) and runs `.ts` files
  directly. Exact, because the SQLite that `node:sqlite` bundles changes
  between Node releases (7141-32 section 5) and content roots record it
  (RFC-0002 REQ-PRV-022). The core and the CLI keep a 24.x floor
  (RFC-0001 REQ-CLI-006), pinned in `tool-pins.json`: at this version
  24.24.0, the 24.x security release of 2026-12-09, which bundles SQLite
  3.54.1 and enters before REQ-SEC-199's age under D7141-070 (D7141-112).
  It replaces 24.22.3, which 16 Node CVEs and OpenSSL 3.5.9's advisories
  affect, and 24.15.0, which advisories in Node and in its bundled undici,
  OpenSSL and SQLite affect. The floor follows each 24.x security release
  through the pin file alone (REQ-BLD-133), since REQ-CLI-006, REQ-BLD-011
  and 013 name the pin, not a number
  ([Node record](../docs/engineering/tool-evaluations/node.md),
  "Verdict"). REQ-BLD-012's `engines.node`, for the root and the other
  workspaces, is `>=` followed by the `.node-version` major, or by an
  `M.m.p` release of that major no later than the pinned one, since
  `engine-strict` would refuse the pinned Node under a later floor
  (RFI 305f-7, review after). Electron bundles its own Node (24.23
  in Electron 45, RFC-0001); the `electron` job runs the core's
  conformance tier and the capability test under it on the platform
  matrix, through `vitest run` with `ELECTRON_RUN_AS_NODE=1` against the
  unfused test build. Vitest does not document running there. Spike
  7141-65 ran Vitest 5.1.0 that way under Electron 45.6.2 on macOS arm64,
  on Ubuntu 24.04 and 26.04 x64 and arm64, on Windows Server 2025 x64 and
  on Windows 11 arm64, with the npm `electron` binary, unfused like the
  test build (research 7141-65 section 9): every pool's workers ran in
  Electron's Node and a failing test failed the run
  ([research 7141-65](../docs/research/7141-65-vitest-electron.md);
  closes RFI 8097-4-5). The job runs the default `forks` pool, and one
  of its tests fails unless `process.versions.electron` is the pinned
  Electron release, so a run that silently used the runner's Node fails.
  A build with the RunAsNode fuse off cannot host the job: Electron then
  ignores the variable and refuses `child_process.fork`. If a later
  Electron or Vitest release breaks the route, the `electron` job instead
  ingests the conformance fixtures through the unfused app's `--cli` mode
  and compares the records and content roots with the tier's golden
  outputs, and runs RFC-0001's REQ-STO-005 capability probe through the
  same mode.
- **Floor job.** `npm ci` runs under the `.node-version` Node, because
  `engine-strict` makes npm refuse the root and `tools/` workspaces under
  the floor release (design review 7b46-1 read this in npm 11.16's
  source; npm 12 is unverified, and this order works either way); the job
  then switches to the floor release for the core and CLI tests only.
- **npm.** `packageManager` is `npm@12.2.2`, set by the scaffolding pull
  request with the lockfile; 12.2.2 meets REQ-SEC-199's age (the
  [npm sbom record](../docs/engineering/tool-evaluations/npm-sbom.md)
  pins it). `.github/actions/setup-node` installs it with
  `--min-release-age-exclude=npm` before `npm ci` on every Node job
  (including `floor`, REQ-BLD-013) and checks `npm --version` (REQ-BLD-009,
  "CI workflows"). `.npmrc`: `engine-strict=true`, `save-exact=true`,
  `strict-allow-scripts=true`, `min-release-age=30`. The age matches
  REQ-SEC-199, not 7141-5's 7 days, and it also governs transitive
  dependencies (mission 7141-29's AAR, proposal 4).
- **Install scripts.** `allowScripts` lists:

  - lefthook, approved (D7141-063), whose npm package runs a postinstall
    ([lefthook record](../docs/engineering/tool-evaluations/lefthook.md));
  - `fsevents`, Vite's optional dependency on macOS, whose registry
    manifest declares `install: node-gyp rebuild`, so without an entry
    `npm ci` fails on macOS (REQ-BLD-015). Its package ships the prebuilt
    `fsevents.node`, so the entry denies the script
    ([Vite record](../docs/engineering/tool-evaluations/vite.md), "Install
    method" and "Phase 2 result"); the entry is re-evaluated if `npm ci` or
    the app's development build fails on macOS.

  Electron 42 and later have no install script
  ([Forge record](../docs/engineering/tool-evaluations/electron-forge.md),
  "Provenance"). A pull request that adds an installer maker adds the
  entry its script needs (the same record).
- **The security-fix exception.** A version younger than 30 days is
  allowed when it is a patch or minor release of an approved package, with
  the same major and publisher, and a published advisory or its release
  notes name a security fix; the pull request cites the advisory or the
  release notes (D7141-070, RFC-0004 REQ-SEC-199; Electron 45.6.2's fixes
  are named only in release notes,
  [Electron record](../docs/engineering/tool-evaluations/electron.md)).
  Install via `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`
  (`npm@12.2.2`); `ci:dependency-gate` enforces REQ-BLD-194 (D717a-014).
- **Runtimes, tools and Actions** follow the age rule too ("Toolchain
  pins").
- **TypeScript.** `tsconfig.base.json` sets `strict`, `noEmit` for type
  checks, and `erasableSyntaxOnly`, so code runs under Node's type
  stripping (REQ-BLD-018); if TypeScript 7 lacks that option, a lint rule
  bans the syntax instead. Versions and tooling gaps: RFC-0001, "Versions
  and patches", and mission 7141-31's evaluations.
- **The approved stack.** The commander approved mission 7141-31's
  records at the Phase 2 gate (D7141-069): Electron (pinned at 45.6.2,
  D7141-070), `@electron/fuses`, Electron Forge (with its `tar` override),
  TypeScript, React, TanStack Virtual, Vite, Vitest, Playwright and Biome;
  electron-builder is not adopted. Biome formats and lints (REQ-BLD-019
  to 021), each ban through a built-in rule or a GritQL plugin with a
  must-fail fixture. Among them are RFC-0013's bans on path lookups,
  environment variables and console output outside their modules, file
  creation without a mode, web storage, the crash reporter and SQLite's
  `temp_store_directory` (RFC-0013 REQ-PTH-030, "Lint rules").
  REQ-UI-008's `RenderValue` rule is the type checker's (RFC-0001 v1.7),
  so neither ESLint nor a TypeScript 6 pin is needed
  ([Biome record](../docs/engineering/tool-evaluations/biome.md)).
- **The packager pull request** landed under D65ce-018 instead of waiting
  for 2027-01-07, the day the first advisory-free `glob` and `minimatch`
  of 2026-12-09's resolution would have turned 30 days old. The commander
  approved every package of the tree that Electron Forge 8.0.1 resolves
  at install, at the exact versions the lockfile pins (D65ce-018, amending
  D717a-014 for this tree only). The install keeps `min-release-age=30`
  and lifts it, through `--min-release-age-exclude`, only for `tar`, whose
  override (Forge's, 8.0.2) it could not otherwise resolve, and for
  `cross-spawn` and `minimatch`, whose versions 30 days old or older carry
  advisories. Each package the install added that was not already approved
  by name (97 of 103) has a version-scoped `approvedPackages` entry naming
  its record and D65ce-018 (REQ-BLD-191), and `ci:dependency-gate` accepts
  those versions and no other version of those packages younger than 30
  days (REQ-BLD-190, 194). A later version of one of them passes once it is 30
  days old, as an unapproved transitive does (D717a-014), or sooner when a
  commander decision adds it to the entry's `versions`; known-advisory hard
  blocks still apply (D65ce-018;
  [Forge record](../docs/engineering/tool-evaluations/electron-forge.md),
  RFI 8097-2-2 and "D65ce-018 install").
- **Line endings.** `.gitattributes` sets `* text=auto eol=lf` and
  `fixtures/synthetic/** -text` (7141-5 section 5); mission 7141-26 writes
  the file. Committed test vectors and golden outputs (RFC-0002
  REQ-PRV-029, RFC-0003 REQ-ING-002) live under `fixtures/synthetic/`, so
  they stay byte-exact too. `.editorconfig` states UTF-8, LF and a final
  newline for editors.
- **Python.** `.python-version` names an exact CPython 3 release. CI
  installs it with `actions/setup-python`, pinned by commit SHA
  (REQ-SEC-152); no Python package is installed (REQ-BLD-077). The
  TypeScript test that runs an oracle tries, in order, `python3.<minor>`,
  `python3`, `python` and, on Windows, `py -3.<minor>` and `py -3`, keeps
  the first interpreter whose version has the `.python-version` minor
  version, starts it with `-I`, and fails naming the required release when
  none has it (RFI 305f-9); `ci:versions` finds Python the same way
  (REQ-BLD-104). Oracle tests are integration or conformance tests, never
  unit tests, so only the `test` job needs Python.

### Toolchain pins

Each pin below follows REQ-SEC-199's age rule and D7141-070's exception
and needs a tool-evaluation record (D7141-080), and the `dependency-gate`
job checks every change to one (REQ-BLD-131). `.github/tool-pins.json`
holds live pins and `approvedPackages` as single machine source (REQ-BLD-132).

| Pin | Where | Age counted from |
| --- | --- | --- |
| Node | `.node-version`; the floor job's release (REQ-BLD-013; 24.24.0 at this version, D7141-112) in `tool-pins.json`; 5-platform archive SHA-256 and bundled `sqlite` (from `deps/sqlite/sqlite3.h`) in `tool-pins.json` (REQ-BLD-010, 104, 132) | `max(index.json date 23:59:59Z, GitHub release published_at)` |
| Python | `.python-version` | the later of its git tag's tagger date and its `release_date` on python.org |
| npm | `packageManager` | its npm registry `time` entry |
| Release binaries of approved tools (gitleaks, actionlint, `gh`) | `tool-pins.json`: version, URL and SHA-256 per OS and architecture, read by `ci:fetch-tool` (REQ-BLD-091; `gh`, D7141-113) | the GitHub release's `published_at` |
| A version an Action installs (`zizmor-action` SHA + `with.version`) | `tool-pins.json`, bumped atomically by `ci:pin-bump` with `support/locks/` check (REQ-BLD-131 to 133) | `max(action published_at, pypi upload_time)` |
| A version an Action installs by default (the CodeQL bundle under `tools: linked`) | the Action's `src/defaults.json` at its pinned commit | the `published_at` of the bundle's GitHub release, in the Action's repository |
| An Action | the commit SHA in `uses:` | the `published_at` of the GitHub release whose tag points at that commit; a commit no release tags fails, since a commit's own date is its author's claim |

Each age runs from publication (REQ-BLD-131). Because Node's `index.json`
date and GitHub release `published_at` can skew by up to two days
([717a-5](../docs/research/717a-5-age-gated-dep-updates.md)), Node's age
runs from `max(index.json date 23:59:59Z, published_at)`; python.org's
`release_date` falls before or after the tag's tagger date, so Python's
runs from the later of the two
([Node record](../docs/engineering/tool-evaluations/node.md),
[Python record](../docs/engineering/tool-evaluations/python.md)).

Pins stay exact, and each moves by an automated pull request (D7141-094):
on the day a newer release of the pin's approved line meets REQ-SEC-199's
age, or at once for a security release under D7141-070. Dependabot opens
them for npm and Actions (REQ-BLD-129, excluding `zizmor-action`), and its
security updates (`.github/settings.json`, "Rulesets") open one at once
for a dependency an advisory names, since the cooldown applies only to
version updates (GitHub's Dependabot options reference, "cooldown", read
by mission 7141-53); Dependabot injects global `--min-release-age=0`, and
`ci:dependency-gate` (REQ-BLD-194) enforces the 30-day rule on
it. A security release whose fix only its release notes name gets no
Dependabot security update; an agent opens its pull request under
D7141-070 ("Toolchain", "The security-fix exception"). The daily
`pin-bump` job of `pins.yml` opens them for the other pins:
`.node-version`, the floor Node, `.python-version`, `packageManager` and
`tool-pins.json` plus atomic `zizmor-action` (zero `.md` edits, REQ-BLD-132,
133; `workflows: write`, D717a-015). It uses `viewsesh-bot`, since a pull
request opened with the workflow's own token starts no workflow runs
("Bot pull requests"); until the maintainer creates that App (D7141-122),
`pins.yml` does not run, and agents move these pins by hand under the
same rules. Each such pull request passes the dependency gate like any
other (REQ-BLD-131, 194); with zero `.md` edits, agents merge it (D7141-087). A
new major line needs its own evaluation and approval first.

The search model's manifest is not a pin the `pin-bump` job moves; a
model change is a release decision made by pull request, with RFC-0012's
transition (D7141-117).

Records: Node 26 and Python 3.15 are approved at the pins their records
give, with an explicit exception for the advisories the records list,
and their later security patch releases fall under D7141-070
(D7141-082). The first-party Actions (`actions/checkout`,
`actions/setup-node`, `actions/setup-python`) are approved by explicit
exception for the advisories in the npm packages they bundle, and are
re-pinned when fixed releases ship; in pull request #47, `setup-node`
gave way to `.github/actions/setup-node`, the checksum-verified Node
download of REQ-BLD-010 (D7141-093,
[github-actions.md](../docs/engineering/tool-evaluations/github-actions.md)).
The CodeQL and attestation Actions are approved the same way (D7141-119),
and `gh` (D7141-113), zizmor, gitleaks, actionlint and npm sbom have
their records too.

### Builds

- `npm run build` emits JavaScript and declarations for the core and the
  CLI with `tsc`, and builds the app with its bundler (RFC-0001: Vite).
  Node does not strip types inside `node_modules`, so nothing published or
  packaged holds a `.ts` file (REQ-BLD-023). The published CLI, `viewsesh`,
  bundles the core, so `@viewsesh/core` is never published (REQ-BLD-082).
- The `build-info` tool writes the build-identity module first in
  `build`, `typecheck` and `test`; the generated file is ignored by git.
- Release fuses (REQ-BLD-089): in release builds, the packager's fuse
  plugin sets all nine fuses of Electron 45's schema, version 1, with
  `strictlyRequireAllFuses: true`. RFC-0001 REQ-SEC-014 sets six:
  RunAsNode, EnableNodeOptionsEnvironmentVariable,
  EnableNodeCliInspectArguments and GrantFileProtocolExtraPrivileges off,
  EnableEmbeddedAsarIntegrityValidation and OnlyLoadAppFromAsar on.
  REQ-SEC-014 asks nothing of the other three, so they keep Electron's
  defaults, written out so the configuration names every fuse:
  EnableCookieEncryption and LoadBrowserProcessSpecificV8Snapshot off,
  WasmTrapHandlers on (Electron's `build/fuses/fuses.json5` at v45.6.2;
  [fuses record](../docs/engineering/tool-evaluations/electron-fuses.md),
  "Fit with viewsesh" and its Phase 2 test). On unsigned Apple silicon
  builds the finished bundle is re-signed ad hoc after packaging
  ([Forge record](../docs/engineering/tool-evaluations/electron-forge.md),
  "Phase 2 result").
- The packager is `apps/desktop/forge.config.ts`, read by Electron Forge
  with its Vite plugin. It packs only the plugin's `.vite/` output, beside
  the `package.json` the packager adds, leaves macOS Finder metadata
  (`.DS_Store`) and AppleDouble files (`._*`) out at any depth
  (REQ-BLD-192, D65ce-036), and names only entries and Vite configurations
  that exist (REQ-BLD-193). It takes the product name, executable name and
  app ID from `@viewsesh/core/paths` (REQ-BLD-075;
  [Forge record](../docs/engineering/tool-evaluations/electron-forge.md),
  "First make").
  `npm run package` packages the app for the host OS and architecture
  under `apps/desktop/out/`; `npm run make` adds the makers' artifacts,
  the `.zip` today, under `apps/desktop/out/make/` ("Release artifacts").
- Files and logs ([RFC-0013](0013-application-files-and-logging.md)): the
  Squirrel maker's `name` is `viewsesh` (Naming conventions), and the
  macOS `Info.plist` describes why viewsesh reads the Desktop, Documents
  and Downloads folders and removable and network volumes (RFC-0013
  REQ-SEC-524).
- On Linux, Chromium's sandbox needs `chrome-sandbox` owned by root with
  mode 4755: without it a window with the sandbox on (RFC-0001
  REQ-SEC-001) aborted at launch on GitHub's Ubuntu 24.04 and 26.04
  images, x64 and arm64 (`kernel.apparmor_restrict_unprivileged_userns`
  read 1 on the x64 images;
  [research 7141-65](../docs/research/7141-65-drop-path.md),
  finding 8; search spike S1 of mission 7141-67, section 7). The `e2e`
  and `file-tree` jobs set that owner and mode before Electron starts, and
  the `.deb` installs the file with them; a test run with the sandbox off
  would test a configuration users never get. Extracting a `.zip` as a
  user leaves `chrome-sandbox` owned by that user, and `unzip` clears the
  setuid bit unless given `-K`, so the zip alone cannot give the file its
  owner and mode (no spike tested the `.zip`; Unresolved questions).

### Build identity

| Field | Value |
| --- | --- |
| `version` | The root `package.json` version |
| `build_hash` | The full git commit ID the build was made from, 64 hex characters since the repository uses SHA-256 object names ("Bring-up"), with `-dirty` appended in dev and test builds of a changed tree (REQ-BLD-028 forbids it in release builds) |
| `build_date` | The commit time of that commit, in UTC (REQ-BLD-027) |
| `flavour` | `release`, `dev` or `test` (RFC-0001 REQ-STO-003) |

This is the "viewsesh version and build hash" that the band and the export
footers show (RFC-0001), the `tool_version` and `build_hash` of RFC-0002's
`acquisition` row, and the "embedded build date" of RFC-0001 REQ-UI-039.
The build hash names a commit; `SHA256SUMS` (REQ-SEC-153) identifies each
artifact ([methodology](../docs/methodology.md#acquisition-record)).

A macOS build also embeds the signed-build constant (`signedBuild`,
REQ-BLD-120), from which the app learns whether it may take the automatic
update route ([RFC-0010](0010-updates.md#install-routes)). It sits beside
the build identity, not in it, so two builds of one commit and flavour
still embed the same identity (REQ-BLD-027) whether or not one was signed.
`release.yml` Stage 1 reads `.github/release-config.json` at the release
tag and sets `signedBuild` to true only when `"macosSigned": true` (keeping
Electron's embedded ASAR integrity hash valid through local signing,
REQ-BLD-089), and Stage 2 reads that same committed flag at
`refs/tags/<tag>` — never trusting the uploaded artifact — to enforce
Developer ID signature, notarization, staple and `app.asar` verification
before publishing (REQ-BLD-120, 121, 127; D7141-064, D7141-090,
D7141-156); dev, test and `"macosSigned": false` release builds (and ad hoc
unsigned Apple silicon builds, "Builds") embed false.

Under the hardened runtime, Electron's V8 needs
`com.apple.security.cs.allow-jit` in every process that runs Node, or it
does not start (spike S1 of mission 7141-67, section 4): `npm run
release:sign` ("macOS signing", REQ-BLD-124) spawns `codesign --force
--options runtime --timestamp` directly inside-out over every nested
binary, framework, library and helper, then `viewsesh.app`, granting
entitlements matching `@electron/osx-sign`'s defaults (the app and plain
helper `allow-jit` with device entitlements; GPU and Renderer helpers
`allow-jit`; the Plugin helper also `allow-unsigned-executable-memory` and
`disable-library-validation`), never using `codesign --deep` (deprecated
for signing as of macOS 13.0, `codesign(1)`). The first Developer ID
signing spike checks whether unused device entitlements (`camera`,
`audio-input`, `bluetooth`, `usb`) can be dropped cleanly. S1's ad-hoc
signed copies also needed `disable-library-validation` on the app and
helpers to launch; a Developer ID signature, which gives the app and
framework one Team ID, was not tested. RFC-0012 REQ-SRC-118 makes the
macOS release smoke in `release.yml` Stage 2 embed in the verified signed,
notarized app (REQ-BLD-127).

### Script contract

[AGENTS.md](../AGENTS.md#commands) lists the commands agents run.
The table specifies the required behaviour of each script, independent
of the runner or linter. See [feature status](../docs/features.json) for
implementation and proof gaps, including the full CI check in #244 (S13).

| Script | Steps |
| --- | --- |
| `check` | `check:leaks -- --before` first, then `format:check`, `lint`, `typecheck`, `test:unit`, `lint:md`, `lint:instructions`, the corpus guard over the tree (`guard -- --tree`), `agents:sync -- --check`, `trace -- --check`, `features:check`, the threat-table check (`check:threat-table`, RFC-0004 REQ-SEC-150, 159), `check:readme-platforms`, `check:codeowners`, `check:pins`, and `check:leaks -- --after` last (REQ-BLD-214); aim: under 60 s. At v1.26 `package.json` lacks `lint:md` here (Unresolved questions) |
| `dev` (v0.1) | Watch the three Vite builds, then launch Electron in the `dev` flavour through `app://` (RFC-0021 REQ-DEV-001 to 006, D65ce-056, D65ce-057) |
| `check:full` | `check`, then `test` and `test:e2e` |
| `test` | Unit, integration and conformance tiers, Python oracles included (REQ-BLD-032, 078), under the test-isolation module (REQ-BLD-210) |
| `test:unit`, `test:e2e` | One tier; `test:unit` under the test-isolation module (REQ-BLD-210); `test:e2e` builds the app first |
| `test:protected -- test:unit`, `test:protected -- test` | Run the selected suite with a private writable checkout on macOS. Refuse unverified protection (REQ-BLD-219). |
| `test:git-preservation` | Exercise the real write boundary on disposable Git state on macOS (REQ-BLD-219). |
| `check:leaks` | `--before` records the watched places of "Test isolation and the leak check"; `--after` fails on each path added since, apart from the session files and named exclusions it reports, and on each misnamed file in `<git-common-dir>/agent-attestation/` (REQ-BLD-215 to 218; RFC-0005 REQ-HRN-306, 307) |
| `smoke` | The bootstrap smoke test: `test:unit`, then the CLI's `--help` and the app's `--smoke` launch mode ([agentic development, section F](../docs/engineering/agentic-development.md#f-reproducible-environments)) once they exist |
| `test:corpus` | Corpus tier, opt-in (REQ-BLD-033, 034; RFC-0004 REQ-SEC-156) |
| `lint`, `format`, `format:check`, `typecheck` | REQ-BLD-016 to 021 |
| `lint:md`, `lint:instructions`, `agents:sync`, `verify` | RFC-0005 (`lint:instructions` REQ-HRN-067, `verify` REQ-HRN-060) |
| `mutation` | REQ-BLD-099, once its tool is approved; `-- --all` mutates every `src/` file of `packages/core` for the nightly run (REQ-BLD-102) |
| `harness:live`, `harness:eval` | [RFC-0014](0014-harness-evaluation.md)'s live-loading and behavioural tiers (D717a-010) |
| `harness:scheduled` | RFC-0014's local scheduled run, on the maintainer's Mac and outside CI, started each day by the LaunchAgent installed by the maintainer or an agent (D717a-007; REQ-HRN-238, 239, 241 to 243); `-- --print-launchd [--at <HH:MM>]` prints that LaunchAgent on any OS (REQ-HRN-240) |
| `harness:status` | Writes RFC-0014's `status.json` from the status, outcome, gate and REQ-BLD-095 issues, on any OS where `gh` is signed in (REQ-HRN-243); `-- --issues`, in `harness-eval.yml`'s `harness-status` job, writes the outcome issues from the `harness-eval` job's artifact, rewrites that job's comment on `Harness evaluation status`, runs the overdue check on the weekly run and opens `Harness review due: <UTC date>` when it is due (REQ-HRN-238, 241, 242, 249); `-- --release <tag>`, in `release.yml`'s `harness-review` job, opens that issue for the release, or comments on the open one (REQ-HRN-208; "CI workflows") |
| `gates:review` | RFC-0005 REQ-HRN-263: each observe-mode gate's count and threshold; `-- --issues`, in `gates.yml`'s `gate-review` job, opens or comments on `Gate decision due: <gate>` (RFC-0005 REQ-HRN-081) |
| `guard` | Corpus guard (RFC-0005 REQ-HRN-007, 017) |
| `trace` | RFC-0000; REQ-BLD-037 to 042 |
| `features:check` | REQ-BLD-049, 137 to 139, 200, 201; runs under the test-isolation module ("Test isolation and the leak check") |
| `build`, `package`, `make` | REQ-BLD-022 to 028, 082, 089, 192; `package` and `make` for the host OS and architecture, `make` adding the makers' artifacts ("Builds") |
| `repo:settings` | REQ-BLD-056 to 058 |
| `attest` | RFC-0007: `squash-body` builds the subject, body and author of a pull request's squash commit (REQ-HRN-023, 105); `check-commit` checks one commit on `main` after the merge using Option B multi-paragraph parsing and App-login PR-author fallback (REQ-HRN-102) |
| `ci:check` | `check`, timed for REQ-BLD-110 |
| `secret-scan` | gitleaks (D7141-063) over the staged changes (`gitleaks git --staged`), for the pre-commit hook (REQ-BLD-092, RFC-0004 REQ-SEC-154) |
| `ci:secret-scan` | gitleaks with the repository's `.gitleaks.toml` and `--redact`: each revision of the range it is given resolved with `git rev-parse --verify` first, since gitleaks 8.30.1 reports a clean scan when its own `git log` fails (mission 305f-15-ci's probe of an unknown revision); then `gitleaks git` over the resolved range with `--log-opts` holding `--full-history --diff-merges=first-parent`, then `gitleaks dir` over a checkout of the commit's tracked files in a temporary directory (`git worktree add --detach`, which, unlike `git archive`, ignores the `export-ignore` and `export-subst` attributes), since `gitleaks dir` reads no `.gitignore` and would scan `.scratch/`, `.viewsesh-dev/` and `node_modules/` (gitleaks 8.30.1 `sources/files.go`, and `gitleaks dir --help`, which offers no ignore option; REQ-BLD-090, RFC-0004 REQ-SEC-154; [gitleaks record](../docs/engineering/tool-evaluations/gitleaks.md), "Recommended method") |
| `ci:fetch-tool` | Downloads a pinned release binary and checks its SHA-256 before it writes anything; installs it as `.tools/<name>-<version>/<binary>` (or under `VIEWSESH_TOOLS_DIR`), where `secret-scan`, `ci:secret-scan` and `ci:workflow-lint` look first, and, when `GITHUB_PATH` is set, puts its directory on the job's `PATH` (REQ-BLD-091, "Toolchain pins") |
| `ci:pin-bump` | Opens or updates the pull requests that move the toolchain pins Dependabot does not move (REQ-BLD-133, "Toolchain pins") |
| `ci:workflow-lint` | actionlint over `.github/workflows/`, and zizmor `--offline --persona pedantic` over `.github/workflows/` and `.github/actions/` where it is installed; under `CI` it skips zizmor, which runs as its pinned Action ("CI workflows") (RFC-0004 REQ-SEC-152, 160, 161) |
| `ci:versions` | Prints the Node, bundled SQLite and Python releases the job runs, and checks them against `.node-version` (with `--floor`, the floor in `tool-pins.json`), the SQLite `tool-pins.json` records for that Node and `.python-version`'s minor version (REQ-BLD-104) |
| `ci:release` | Runs the pinned release-please CLI with the release tool's GitHub App token: the release pull request, then a draft release with forced tag creation (D7141-122) |
| `release:sign` | Local macOS signing, notarization, stapling, verification, `SHA256SUMS` and `viewsesh-update.json` update, Ed25519 manifest signing and draft upload (`tools/ci/src/release-sign.ts`, invoked as `npm run release:sign -- <tag>`); runs only on the maintainer's Mac, never in CI, passes only the Developer ID identity selector and `viewsesh-notary` profile name to Apple's tools, and optionally dispatches `release.yml` Stage 2 with `--ref <tag>` (REQ-BLD-118, 122 to 126; "macOS signing"; D7141-153, D7141-156) |
| `ci:merge` | Runs `.github/workflows/merge.yml`'s `/merge`-only squash-merge stages: `--authorize` (read-only actor, PR state and live `main` required-check verification), `--report-block` (remediation comment) and `--execute` (`attest squash-body`, `head` SHA match, `viewsesh-bot` token without `workflows: write` and REST squash-merge; REQ-BLD-134 to 136, D40ff-009, D717a-012, D717a-015). REQ-PRC-013 requires the merging agent to verify prerequisites. Df9cf-019 also requires an automated `Depends on:` check (S6). [RFC-0016](0016-change-delivery-lifecycle.md#merging) describes it in REQ-DLV-030. Implementation and proof remain open in #200. |
| `ci:pr-metadata`, `ci:pr-size`, `ci:red-first`, `ci:test-integrity`, `ci:features-diff`, `ci:pr-title`, `ci:pr-provenance`, `ci:doc-review`, `ci:dependency-gate` | The `pr.yml` jobs of "CI workflows"; `ci:pr-metadata` runs `pr-base` (`--base-only`) and `pr-metadata` (RFC-0015 REQ-PRC-001 to 004), `ci:pr-size` is RFC-0015 REQ-PRC-007, `ci:pr-provenance` is RFC-0007 REQ-HRN-104 (`Depends on:` and full `Agent-Session:`), `ci:doc-review` is RFC-0005 REQ-HRN-016, `ci:dependency-gate` RFC-0004 REQ-SEC-199 and REQ-BLD-081, 131, 190 and 194. `ci.yml`'s `trailers` job runs `attest -- check-commit` |
| `pr:preflight` | Runs the body and title jobs locally with CI's code (REQ-DLV-013, 014). The planned edit mode follows [RFC-0016's title checks](0016-change-delivery-lifecycle.md#title-checks) (REQ-DLV-015, #314). |
| `maint:worktrees`, planned | The scheduled worktree and branch maintenance, report-only in CI ([RFC-0016](0016-change-delivery-lifecycle.md#scheduled-maintenance) REQ-DLV-050, 051) |

The planned `pr-api-review.yml` needs a contract script (REQ-BLD-030).
Mission 65ce-12-4 covers the workflow and script in RFC-0016
(REQ-DLV-070 to 076).

The design uses Vitest for `packages/` and `apps/` (D7141-069) and keeps
`node --test` for `tools/`, as in the corpus guard tests (mission 7141-26).
At `c53166dc`, `npm test` and `npm run test:unit` use `node --test` for all
workspaces and the fixture generators (S14).

`trace` scans the first string argument of `test`, `it` and `describe`
calls for leading requirement IDs. It maps IDs to files without running
the tests.
`trace` checks every definition for duplicate IDs and range errors
(REQ-BLD-038, 039). Under REQ-BLD-041 and 042, it excludes rows whose
requirement cells start with `Superseded by` from missing-test checks
and the report of active requirements (S8).
Follow [RFC-0000](0000-rfc-process.md#amendments) to name each replacement
ID. For a partial replacement, keep every surviving obligation traceable
through an active requirement under D2432-001 and D2432-002 (S6).

`trace` and `features:check` read a test's proof kind from the same name
(REQ-BLD-137): `test('REQ-HRN-007 property: no generated transcript is
written outside fixtures/synthetic/', ...)` is a property test of
REQ-HRN-007, and `test('REQ-CLI-100, REQ-CLI-101: stream discipline', ...)`
an example test of both IDs. A property test runs its assertions over
generated inputs: a seeded generator, so that a failing case replays, or a
property-testing library once one passes its tool evaluation
([agentic development, section D](../docs/engineering/agentic-development.md#d-test-strategy-tests-are-the-oracle)).
For each `passing` feature, `features:check` reads the proof tags of the
feature's listed active requirements. It ignores tags inside code spans,
as in REQ-BLD-138. If both `[property]` and `[example]` appear,
`[property]` governs. The check looks for the test kind in the files the
feature lists and runs those files. A property test also counts as an
example. The proof check skips superseded rows and `failing` features
under REQ-BLD-041, 138 and 139 (S15).

An environment test is named the same way with `environment:` after its
IDs (REQ-BLD-200), as in `test('REQ-HRN-240 environment: the printed
LaunchAgent runs under launchd', ...)`, and runs the code where it really
runs ([RFC-0000, "Proof tags"](0000-rfc-process.md#proof-tags)). It lives
in the tier that reaches its environment (REQ-BLD-031): `e2e/` for the
packaged app, or a unit or integration file that skips other OSes through
the platform-skip helper (REQ-BLD-080) for an OS service such as launchd,
which `platforms.yml` runs on that OS (REQ-BLD-079). `features:check`
reads `[environment]` beside a row's `[example]` or `[property]` tag and
looks for an environment test of that requirement in the files the feature
lists. That test also counts as an example. A row with `[property]` and
`[environment]` needs both kinds of test (REQ-BLD-201). `features:check`
runs on its own host (REQ-BLD-049). A test skipped on that host leaves
execution on the target OS unverified. Reviewers check the subject and
the result on the tested revision separately from the test name
under P8 and D2882-019 (S6). When the target run fails on `main`,
`platforms.yml` opens its failure issue (REQ-BLD-095, D7141-095).

### Test isolation and the leak check

Git sets `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE` and other `GIT_*`
variables for the hooks it runs, and lefthook's `pre-push` runs
`npm run check` under them. A test that inherits them and runs git in its
own temporary repository reads and writes the hook's repository instead
(defect 2 of note
[65ce-16](../docs/research/65ce-16-shipped-broken-harness.md)). A test that
derives a path from `HOME` writes into the developer's home. Linked
worktrees share the main checkout's common git directory, so a worktree
isolates neither (note
[65ce-22](../docs/research/65ce-22-attestation-leaks.md), section 4.1).

`tools/repo-check/src/test-isolation.ts` closes both paths for every suite
at once. `node --test` passes its `--import` flags to the process it starts
for each test file, so the module runs in each of them before the file's
first line (REQ-BLD-210, 211). The module:

1. removes every variable whose name begins with `GIT_`, in any case, as
   `gitEnv` and `cleanGitEnv` do for single git calls (pull request #99);
2. creates `viewsesh-test-home-<random>` under `os.tmpdir()` and sets
   `HOME` to it, with `USERPROFILE`, `APPDATA` and `LOCALAPPDATA` on
   Windows, so `os.homedir()`, git's global configuration and every path
   [RFC-0013](0013-application-files-and-logging.md) derives from the home
   land there;
3. unsets `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME` and
   `XDG_CACHE_HOME`, so their defaults follow the temporary home;
4. removes that directory when the process exits (REQ-BLD-212).

The OS temporary directory (`TMPDIR`, `TEMP`) stays as it is: tests make
their work directories there, and the leak check leaves it alone. The
temporary home holds no `~/.gitconfig`, so a test that commits sets git's
identity in its own temporary repository. `features:check`, which runs
each `passing` feature's test files, itself runs under the module, so the
files it starts inherit the isolated environment. A suite that needs the
real `HOME` goes to the Session Commander or the maintainer as a finding
with a suggested exemption. A test runner other than `node --test`, such
as the end-to-end tier's, loads the same module when it arrives.

`tools/repo-check/src/leak-check.ts` (`npm run check:leaks`) checks for
added files wherever `npm run check` runs: on the developer's machine and
under lefthook's `pre-push`. CI runs no `npm run check` until the `check`
job of "CI workflows" lands, so CI runs no leak check yet (issue #244).
`--before` lists the watched places into a state file,
`viewsesh-leak-check/<first 16 hex digits of the SHA-256 of the
repository root's real path>.json` under `os.tmpdir()`; `--after` lists
them again, compares, removes its state file and reports (REQ-BLD-214 to
218). Both find the repository root and the common git directory with
`git rev-parse` from the working directory, with `GIT_*` removed, and the
home with `os.homedir()` in the check's own environment, which is the real
one. The watched places:

| Place | Listed | Left out | An addition |
| --- | --- | --- | --- |
| The working tree | untracked files git does not ignore (`git status --porcelain=v1 -z --untracked-files=all`) | ignored files, such as `node_modules/` and `.scratch/` | fails |
| The repository's `.viewsesh-dev/` (RFC-0013's development library) | every file, recursively | none | fails |
| The common git directory | its top-level entries | the names git writes: `HEAD`, `config`, `description`, `index`, `packed-refs`, `shallow`, `hooks`, `info`, `logs`, `objects`, `refs`, `worktrees`, `modules`, `lfs`, `rr-cache`, `rebase-apply`, `rebase-merge`, `sequencer`, `COMMIT_EDITMSG`, `TAG_EDITMSG`, `SQUASH_MSG`, `MERGE_MSG`, `MERGE_MODE`, `MERGE_RR`, `AUTO_MERGE`, `gc.log`, `gc.pid`, and names ending in `_HEAD` or `.lock` or starting with `BISECT_`, `fsmonitor--daemon` or `sharedindex.`; `agent-attestation` and `viewsesh`, listed in the next row | fails |
| `<git-common-dir>/agent-attestation/` and `<git-common-dir>/viewsesh/` | every file, recursively | none | fails, except a session file in `agent-attestation/`, which is reported |
| The real `HOME` | its top-level entries | none | fails |
| viewsesh's directories (RFC-0013) | every file, recursively, under `viewsesh/` and `viewsesh-dev/` in each of the real `HOME`'s `Library/Application Support/` and `Library/Caches/` (macOS's), `.config/`, `.local/share/`, `.local/state/` and `.cache/` (Linux's) and `AppData/Local/nobul/` (Windows's), on every OS, and in the `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME` and `XDG_CACHE_HOME` directories and under the `nobul\` of the `LOCALAPPDATA` that the check's environment names | none | fails, except a named exclusion below, which is reported |

In every place, macOS `.DS_Store` and `._*` files are left out (D65ce-036).

An added path fails the check (REQ-BLD-216), on a developer's machine as
anywhere else. Programs outside the run also write to these places, so the
failure action asks for a re-run when one did. Two kinds of file in
viewsesh's directories come from such programs steadily: on the
commander's Mac on 2026-12-14, other worktrees' test runs without this
module added a CLI log about once a minute, and the real app and CLI write
the same files whenever they run. They form the named exclusion list
(REQ-BLD-218): an added path that matches an entry is reported with the
entry's ID, and the check passes.

| Entry | Matches, under `viewsesh/` or `viewsesh-dev/` of viewsesh's directories | Reason | Lifetime |
| --- | --- | --- | --- |
| `LEAK-X1` | a file in a `logs/` directory named as a product log, `viewsesh-<YYYY-MM-DD>-<main, utility or cli>-<pid>[-<n>].jsonl` (RFC-0013) | every run of the viewsesh app or CLI, the developer's own included, writes one | temporary: removed, or replaced by attribution to the run, by issue #253 |
| `LEAK-X2` | a file in `work/viewsesh-sqlite-work-<id>/` | the core's SQLite parse worker copies a source there while it runs and removes the directory when it ends (RFC-0013's cache `work/`) | temporary: as `LEAK-X1`, issue #253 |

Both entries exempt the leak class this check exists for, so a run
whose own isolation broke would pass unseen while they stand. They stay
only until every active branch has merged the test-isolation module, or
until the check can attribute each file to the run: a file's writer would
be excluded only when it is no descendant of the checked run. Attribution
is out of reach here, since `check:leaks` sees finished files from two
separate processes, and neither a log name's pid nor a work directory
records its ancestry; issue #253 names what it needs. The list holds
nothing else; a new entry needs a change to this RFC and its reason (the
Session Commander's rulings on mission 65ce-31's blocker, 2026-12-14,
review after, which withdrew an earlier split by `CI` and made both entries
temporary).

Harness sessions start in this repository often enough that a new session
file in `agent-attestation/` is reported without failing: in the
baseline run of mission 65ce-31 on 2026-12-14, a Claude Code session
started during `npm run check` and its `<UUID>.json` appeared. A file there
under a test-pattern UUID (`00000000-...`), or under any other name, fails,
here and through RFC-0005 REQ-HRN-306. Apart from its own state file, the
check deletes nothing.

The check compares lists of paths, so it sees added files only. A file the
run changed, a file added below the real `HOME`'s top level outside
viewsesh's directories, and the names git writes in the common git
directory (`config`, `index`, `HEAD`, `refs/`, `objects/` and the rest of
the table's "Left out" list) stay outside it: a test that commits or sets
git's configuration in the real repository passes the check. Clearing
inherited variables still leaves the working directory and absolute
paths available. Issue #329 tracks protection of the real repository's
Git state in v0.0 (D2882-007).

#### Protecting Git state

REQ-BLD-219 covers the original checkout, its Git directory, the common
directory and shared object stores. It includes existing edits, staged
files, empty directories and links. The additions check above cannot
establish who made a change or see a write that restores the original
bytes. An allowed session filename gives a test no authority to write it.

Give tests and their descendants private copies with writable Git
state. Keep the originals outside their write access. Use
`git --no-optional-locks` for observations so that reading status leaves
the index alone. Check the boundary on each OS. If enforcement or
attribution is uncertain, report the missing evidence, keep F-BLD-210
failing and rerun under verified isolation. Preserve real changes for
investigation and distinguish unrelated writers from the test process.

On macOS, run `npm run test:protected -- test:unit` for unit tests or
`npm run test:protected -- test` for the wider suite. The launcher uses
`sandbox-exec` to restrict file writes to a fresh private area and
`/dev/null`. The worker and a child each check that a readable file
outside that area refuses a write. The worker clones Git history
without local sharing, copies tracked and unignored working files
and installed dependencies, then runs the selected script there (S3).
The policy lasts for the launched processes. It leaves host settings
unchanged. Treat this as write isolation. Keep confidential inputs out
of test fixtures.

Run `npm run test:git-preservation` on macOS to exercise the boundary
against disposable Git state. If the boundary check fails or the host
lacks verified protection, stop the protected run. Have the test owner
check the reported failure and rerun on a verified macOS host. Keep
Windows and Linux protection open. A test can catch a denied write and
still exit successfully. Detecting and attributing every such attempt
remains part of #329. The ordinary test scripts still use the temporary
home setup. Their results alone leave the write boundary unverified.

Include the runners that replay earlier commits. At `2b358c5`,
`ci:red-first` and `ci:test-integrity` create temporary linked worktrees
(S1, S2). Git registers them in the original common directory, where an
interrupted replay can leave entries. Rehearse these jobs in independent
`git clone --no-local` copies with their own temporary home, matching
object format and clean Git environment (issues #246 and #329).

### CI workflows

Every Action is pinned by commit SHA and every fork job is read-only
(REQ-SEC-152, 160). Each job sets `timeout-minutes`, and a new push cancels
the superseded run of a pull request. Every checkout sets
`persist-credentials: false`, as the `artipacked` audit of zizmor in
`workflow-lint` asks, and a step that calls GitHub takes its token (the
workflow token, or the release tool's App token where "Toolchain pins",
"Bot pull requests" and "Curated web and mobile merge (`merge.yml`)" say so)
from its `env:`. Steps exempt from REQ-BLD-030:

- setup: checkout; Node setup, the repository's own composite action
  `.github/actions/setup-node`, which downloads the official Node archive
  of the `.node-version` release for the runner, checks its SHA-256
  against `tool-pins.json` and puts it first on `PATH` (REQ-BLD-010),
  then installs the `packageManager` npm and checks `npm --version`
  (REQ-BLD-009), in place of `actions/setup-node` (D7141-093); Python
  setup, `npm ci`, starting a virtual display, artifact upload and
  download, and restoring and saving the `harness-eval` job's results
  cache (RFC-0014, "Where the tiers run");
- the pinned Actions of CodeQL and attestation, and of zizmor
  (`zizmorcore/zizmor-action`, which installs zizmor from PyPI by hash
  and runs it;
  [zizmor record](../docs/engineering/tool-evaluations/zizmor.md)); the
  release tool runs as the contract script `ci:release` (D7141-122);
- the `bootstrap` job's run of the bootstrap scripts;
- the `ci-ok` and `pr-ok` steps, which read the other jobs' results, not
  the repository (REQ-BLD-051);
- the `report-failure` step of `platforms.yml`, which opens or comments
  on the failure issue (REQ-BLD-095) with the pinned `gh` that
  `ci:fetch-tool` installs in the job's earlier step (D7141-113); the job
  checks out the repository, with `contents: read` beside `issues: write`,
  to set up Node and run `ci:fetch-tool`;
- the release steps that call `gh` or `npm publish`.

Release binaries of approved tools come through `ci:fetch-tool`, a
contract script, so no exempt `run:` step downloads a binary except
Node setup's, which runs before Node exists. Job layout follows 7141-5
section 9.1.

Runners are named by version, never by a `-latest` label, so a runner
change is a reviewed change. "Three OSes" means `xcode-27` (macOS 27,
arm64), `windows-2025` (x64) and the Linux runners `ubuntu-24.04` and
`ubuntu-26.04` (x64; D7141-085). "The platform matrix" adds the arm64
runners `ubuntu-24.04-arm`, `ubuntu-26.04-arm` and `windows-11-arm`
(Design, "Supported platforms"). GitHub names the macOS 27 image after its
Xcode, so the label changes with each Xcode major; the macOS runner is
reviewed at every Xcode release.

Pull requests wait only on the fast Linux checks of `ci.yml`, `pr.yml`
and `codeql.yml`, and `npm run check` runs locally before each push
(D7141-095). macOS, Windows and the arm64 runners run in `platforms.yml`
after each push to `main`, nightly at 03:17 UTC and on demand; the
platform-matrix jobs (`floor`, `electron`, `capability`) and the `e2e`,
`package` and `bootstrap` jobs live there too, on the Linux x64 runners
as well (the table below). A run on `main` whose job fails, times out or
never gets a runner opens one issue, or comments on it while it stays
open, from a `report-failure` job that alone in `platforms.yml` holds
`issues: write` (REQ-BLD-095). Its body also names the predetermined
action, a fix-forward pull request; the owner, the session commander; and
the due date, seven days after the issue opened
([RFC-0014](0014-harness-evaluation.md), "Actions"; D7141-152), so
RFC-0014's `status.json` and `session-context` report it like any other
open action (REQ-HRN-243, 244). GitHub ends a job that times
out or never gets a runner as cancelled, which `failure()` misses, so
`report-failure` runs under `!cancelled()` and reads each job's result.
Every OS stays tested, only not before a merge.

| Workflow and events | Job | Runners |
| --- | --- | --- |
| `ci.yml`: pull request to `main`, push to `main` | `guard` (the corpus guard, RFC-0005 REQ-HRN-017; `ci:fetch-tool gitleaks`, then `ci:secret-scan` over the pull request's or the push's commits, REQ-BLD-090) | Linux |
| | `check` (`ci:check`; its checkout fetches full history, `fetch-depth: 0`, so `agents:sync -- --check` can test with `git merge-base --is-ancestor` that each gate's `since` is on `main`, RFC-0005 REQ-HRN-082) | Linux |
| | `test` (integration and conformance tiers, Python oracles included; `ci:fetch-tool gitleaks` first, for REQ-BLD-090's and 092's tests, then `ci:versions`, REQ-BLD-104) | `ubuntu-24.04` and `ubuntu-26.04` |
| | `trailers` (on a pull request, the commits it adds: RFC-0007 REQ-HRN-020 to 022, REQ-BLD-111, 112, arriving with the scaffolding and skipped until then; on a push to `main`, `npm run attest -- check-commit "$AFTER_SHA" --author-login "$ACTOR"`, with `AFTER_SHA: ${{ github.sha }}`, `ACTOR: ${{ github.actor }}` and `GH_TOKEN: ${{ github.token }}` in the step's `env:` (REQ-BLD-053) and read-only `permissions: contents: read` and `pull-requests: read`; `gh` is the pinned release from `ci:fetch-tool gh` (D7141-113); Option B multi-paragraph parsing accepts GitHub web `COMMIT_MESSAGES` merges, fails loudly with recovery steps on blank or title-only bodies for non-bot commits, and resolves the merged PR's author when `$ACTOR` matches a `"merge_app": true` entry in `.github/bot-authors.json`: RFC-0007 REQ-HRN-102, REQ-BLD-111, 112, D7141-104, D40ff-002, D40ff-008, D40ff-009) | Linux |
| | `workflow-lint` (zizmor's pinned Action with the pedantic persona, gating by exit code; `ci:fetch-tool actionlint`, then `ci:workflow-lint`; approved by D7141-063) | Linux |
| | `ci-ok` | Linux |
| `pr.yml`: pull request to any base (`opened`, `synchronize`, `reopened`, `edited`), so `pr-base` can reject a base other than `main` | `pr-base` (`ci:pr-metadata -- --base-only`, RFC-0015 REQ-PRC-004), `pr-title`, `pr-provenance` (RFC-0007 REQ-HRN-104), `pr-metadata` (RFC-0015 REQ-PRC-001 to 003), `pr-size` (advisory, exits 0; RFC-0015 REQ-PRC-007), `red-first`, `test-integrity`, `features-diff`, `doc-review` (RFC-0005 REQ-HRN-016, RFC-0015 REQ-PRC-026), `dependency-gate`, and `pr-ok` over all ten. [RFC-0016](0016-change-delivery-lifecycle.md#pull-request-contract) describes the body grammar. `pr-title` checks the event title even on `edited` under REQ-BLD-052 and 053, independently of [local pre-flight](0016-change-delivery-lifecycle.md#title-checks) | Linux |
| `codeql.yml`: pull request, push to `main`, weekly | CodeQL for `javascript-typescript` and `actions` | Linux |
| `platforms.yml`: push to `main`, nightly (03:17 UTC), manual (`workflow_dispatch`) | `check` and `test`, as in `ci.yml`. The macOS test job also requires `npm run test:git-preservation` (REQ-BLD-219). | `xcode-27` and `windows-2025` |
| | `floor` (REQ-BLD-013) | the platform matrix |
| | `electron` (the conformance tier and RFC-0001's REQ-STO-005 capability test under Electron's Node; RFC-0002 REQ-PRV-022's Node and Electron roots) | the platform matrix |
| | `capability` (REQ-STO-005 under the `.node-version` Node) | the platform matrix |
| | `e2e` | three OSes; Linux under a virtual display, with `chrome-sandbox` root-owned and mode 4755 ("Builds") |
| | `package` (`test` flavour, artifacts kept 7 days, REQ-BLD-140) | three OSes |
| | `bootstrap` (REQ-BLD-071, 072) | three OSes, before any Node setup step |
| | `file-tree` ([RFC-0013](0013-application-files-and-logging.md)'s file-tree probe over the `package` job's artifact with fresh roots, its sentinel test, and its location checks against a loopback SMB share on Windows and loopback NFS and SMB mounts on Linux) | three OSes; on Linux with `chrome-sandbox` root-owned and mode 4755 ("Builds") |
| | `report-failure` (after a job that fails, times out or never gets a runner, on `main` of `nobul-tech/viewsesh` only, not in a run cancelled as a whole; `contents: read` and `issues: write`, the workflow's only job with `issues: write`; checkout, Node setup and `ci:fetch-tool gh`, then the pinned `gh`; REQ-BLD-095, D7141-113) | Linux |
| `pins.yml`: daily off-hour (`23 6 * * *` UTC) and `workflow_dispatch` on `main` | `pin-bump` (`ci:pin-bump`, REQ-BLD-133; `ref: main`, `persist-credentials: false`, `viewsesh-bot` `contents: write`, `pull-requests: write`, `workflows: write`, D717a-015; >48h overdue check in `harness:status`, RFC-0014 REQ-HRN-151) | Linux |
| `merge.yml`: `issue_comment` (`created`) only (D717a-012); inactive until GitHub App setup (D7141-122) | `authorize` (`npm run ci:merge -- --authorize`; `if: github.event.issue.pull_request != null`; `ref: main`, `persist-credentials: false`, REQ-SEC-161; secret-free read-only `contents: read`, `pull-requests: read`, `checks: read`, `statuses: read`; REQ-BLD-134, 135), `report-block` (`--report-block`; secret-free `contents: read`, `pull-requests: write`; REQ-BLD-135), and `merge` (`needs: [authorize]`, `if: needs.authorize.outputs.authorized == 'true'`; `--execute`; `ref: main`; `ci:fetch-tool gh`; `attest squash-body`, `head` SHA check, `viewsesh-bot` token strictly `contents: write` + `pull-requests: write`, never `workflows: write`, D717a-015, and REST squash-merge; REQ-BLD-136) | Linux |
| `ci.yml`, once the mutation tool is approved | `mutation` (REQ-BLD-099 to 101; its mutant list uploaded as an artifact, "Mutation gate decision") | Linux |
| `platforms.yml`, nightly, once the mutation tool is approved | `mutation-full` (REQ-BLD-102; its mutant list uploaded as an artifact, "Mutation gate decision") | `ubuntu-24.04` |
| `gates.yml`: weekly (Monday 06:17 UTC), manual; its jobs run only for `main` of `nobul-tech/viewsesh` | `gate-review` (`npm run gates:review -- --issues`, RFC-0005 REQ-HRN-263, 081; checkout with full history and `persist-credentials: false`; `contents: read`, `actions: read` and `issues: write` only) | Linux |
| | `maintenance`, planned (`npm run maint:worktrees`, report-only). The weekly issue lists worktree, branch and queue items under [RFC-0016, "Scheduled maintenance"](0016-change-delivery-lifecycle.md#scheduled-maintenance), REQ-DLV-050 and 053. REQ-DLV-051 limits automatic removal to the daily local run. | Linux |
| `pr-api-review.yml`, planned (mission 65ce-12-4): `workflow_run` after `pr.yml` completes, and `issue_comment` (`created`) `/api-review` from an `OWNER`, `MEMBER` or `COLLABORATOR`, both `main`-ref events | the advisory API review ([RFC-0016, "Automated API review"](0016-change-delivery-lifecycle.md#automated-api-review); D65ce-024): runs only for a pull request whose head repository is this repository, and for a fork's pull request exits with no OIDC exchange and no comment (RFC-0004 REQ-SEC-160); never checks out or runs pull-request code. A read-only job authorizes the review before the privileged job runs (Df9cf-028). The latter holds `contents: read`, `pull-requests: write` and `id-token: write` only; its Anthropic credential by GitHub OIDC federation under the `main`-scoped rule, with no API key secret; one comment per pull request, updated per head SHA, never a required check; input, cost and failure rules in REQ-DLV-070 to 076; threat RFC-0004 T27 | Linux |
| `harness-eval.yml`: push to `main` that changes a harness artifact (RFC-0014, "Harness artifacts"), weekly (Monday 05:17 UTC), manual; its jobs run only for `main` of `nobul-tech/viewsesh`, in no environment | `harness-eval`, gated by `vars.HARNESS_EVAL_CI_ENABLED != 'false'` (Plan B contingency, D717a-017, RFC-0014 REQ-HRN-150), once Claude Code has its tool-evaluation record and pin (Claude Code's `harness:live`, then `harness:eval`, with `--compare` against the cached last run after a push that changes a harness artifact; signed in through GitHub OIDC federation under the immutable subject saved 2026-12-10, threat RFC-0004 T26, with no Anthropic or harness secret, D7141-142, D7141-143; `contents: read` and `id-token: write` only, its checkout with `persist-credentials: false`; figures and costs in its job summary, and its results, figures only, uploaded as an artifact; [RFC-0014](0014-harness-evaluation.md) REQ-HRN-233 to 235, 237) | Linux |
| | `harness-status`, which lands with `harness:scheduled`, before `harness-eval` (`npm run harness:status -- --issues`, after `harness-eval` under `!cancelled()`; runs no harness; `contents: read` and `issues: write` only; RFC-0014 REQ-HRN-238, 241, 242, 249) | Linux |
| `release.yml`: push to `main` (Stage 1) and `workflow_dispatch` on `--ref <tag>` with `<tag>` (Stage 2) | **Stage 1** (`push` to `main`): release pull request; on its merge, tag and draft release, then `harness-review` (`npm run harness:status -- --release <tag>`, RFC-0014 REQ-HRN-208; `contents: read` and `issues: write` only, needed by no release job), beside `package` per OS and architecture (Windows signed if Windows signing secrets are configured, REQ-BLD-117; macOS arm64 packaged unsigned as `.zip` with `signedBuild` read from `.github/release-config.json` at `<tag>`, REQ-BLD-120, and no Apple signing secrets or steps, REQ-BLD-119); smoke suites and RFC-0010 network runs for Windows and Linux (plus macOS when `macosSigned: false`, REQ-BLD-062); **only after** those smoke jobs pass, Stage 1 emits `actions/attest` SLSA build-provenance attestations (REQ-SEC-153) for all Stage 1 artifacts and Stage 1's macOS `Resources/app.asar` SHA-256 and build-identity record, uploads the release artifacts, SBOMs, initial `SHA256SUMS` and initial `viewsesh-update.json` (with `key`, RFC-0010 "Feed") to the draft release (strictly within REQ-BLD-084), and uploads the attested macOS build record as a Stage 1 GitHub Actions workflow artifact (off the draft release). **Local step** (maintainer on Mac): when `macosSigned: true`, `npm run release:sign -- <tag>` runs preflight (including Ed25519 key checks), signs, notarizes, staples, verifies, updates `SHA256SUMS` and `viewsesh-update.json`, signs and verifies `viewsesh-update.json.sig` locally before uploading, uploads to the draft release, and dispatches Stage 2 with `--ref <tag>` ("macOS signing", REQ-BLD-118, 122 to 126; D7141-153, D7141-156); when `macosSigned: false`, the maintainer signs and uploads `viewsesh-update.json.sig` locally (RFC-0010 REQ-SEC-311) and dispatches Stage 2 with `--ref <tag>`. **Stage 2** (`workflow_dispatch` pinned to `--ref <tag>`, `persist-credentials: false`, `inputs.tag` validated via `env:` per REQ-BLD-053; draft-reading jobs hold `contents: write` or the scoped release App token because GitHub hides drafts from `contents: read`, plus `actions: read` to fetch Stage 1's build-record workflow artifact): fails closed if `github.ref !== refs/tags/<tag>` or `<tag>` is not an unpublished draft; verifies every non-macOS draft asset (plus the unsigned macOS draft asset when `macosSigned: false`, and Stage 1's macOS build-record workflow artifact when `macosSigned: true`) with `gh attestation verify` against Stage 1's attestation at `refs/tags/<tag>` (never re-attesting Stage 1 assets); on `xcode-27`, when `.github/release-config.json` at `<tag>` sets `macosSigned: true`, verifies Developer ID signature, pinned `macosTeamId`, bundle ID, hardened runtime, `Timestamp`, `xcrun stapler validate`, `spctl --assess` and Stage 1 attested `Resources/app.asar` SHA-256 and build-identity match (REQ-BLD-121), then runs the macOS packaging test (`signedBuild` match), smoke suite (REQ-BLD-062, RFC-0012 REQ-SRC-118) and RFC-0010 network run on the verified macOS artifact (REQ-BLD-127); updates and verifies release notes (REQ-BLD-066, 085, RFC-0010 REQ-UPD-018), verifies RFC-0010 REQ-UPD-017, REQ-SEC-315 and REQ-BLD-084, attaches GitHub artifact attestations for the verified signed macOS asset(s) only (`id-token: write`, `attestations: write`, REQ-SEC-153), then `publish` in the `release` environment (`contents: write`, `id-token: write`, REQ-BLD-064) publishes the release with explicit `make_latest` and publishes `viewsesh` to npm with provenance (REQ-BLD-083) | per artifact |

`pr.yml` holds the jobs that read the pull request body, so editing the
body re-runs only them. Planned in their target versions (D717a-005), each
after its tool evaluation or spike: RFC-0001's OS-level network test
(REQ-SEC-010, v0.1), dependency review with a licence allowlist (7141-5
section 9.1, v0.1), OpenSSF Scorecard (v0.1), coverage thresholds (v0.1),
the mutation jobs (REQ-BLD-099 to 102, v0.1) and the docs site (v0.2). CI
keeps only the single `main`-scoped Anthropic OIDC federation rule, whose
jobs present GitHub's immutable subject,
`repo:nobul-tech@<owner ID>/viewsesh@<repository ID>:ref:refs/heads/main`,
saved by the commander on 2026-12-10 and untested on `main` until the first
`harness-eval.yml` or `pr-api-review.yml` run
([RFC-0014](0014-harness-evaluation.md), "Where the tiers run"); setting
repository variable `HARNESS_EVAL_CI_ENABLED=false` skips the OIDC
`harness-eval` job while keeping `harness-status` and local
`harness:scheduled` active (Plan B contingency, D717a-017, REQ-HRN-150).
Pull request reviews run in sessions (D717a-001, settling D7141-017
and narrowing D7141-142). D65ce-024 adds a planned advisory review
through the Anthropic API. Keep it off until provider and per-operation
controls are verified and the commander approves activation and sets
`PR_API_REVIEW_ENABLED=true` (Df9cf-028, Df9cf-030). If pricing is
missing, skip the call and report why (S6).

[RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)
describes `pr-api-review.yml` for this repository's own PRs after trusted
checks or an authorized `/api-review`. Use the existing `main`-scoped
federation rule. Exclude forks, PR code and stored API keys. Limit input
to PR text, comments, changed-file names and rules. If the exchange
fails, the job summary reports the cause and the review stays off.
The session commander asks the commander to rule on a separate Anthropic
Console rule for the `pr-api-review` GitHub environment (Df9cf-021,
REQ-DLV-074, RFC-0004 T27).

RFC-0001's performance run (REQ-UI-009, 032, 105, 114) uses the reference
machine, the commander's Mac (D7141-149), and GitHub's runners run the
same tests for function only.
The maintainer applies for the OpenSSF Best Practices badge before v0.1,
and the README shows it from v0.1 on (D7141-062).

Three workflows act on the evaluations of the agent harness, so each
result reaches an issue with a predetermined action, an owner and a due
date (D7141-152):

- **`gates.yml`** makes RFC-0005's gate decisions due (D7141-139). Its
  `gate-review` job runs weekly at 06:17 UTC on Mondays, off the hour as
  RFC-0014's schedule is, and on demand. It checks out with full history,
  since the `feature-prs` trigger counts first-parent commits on `main`
  after each gate's `since`, and persists no token; `gh` takes the
  workflow token from the step's `env:` (REQ-BLD-053). It holds
  `contents: read`; `actions: read`, to list the `mutation-full` runs the
  `nightly-runs` trigger counts, download the mutant lists the `mutation`
  and `mutation-full` jobs upload, and read each job's run time from the
  jobs API (`started_at`, `completed_at`); and `issues: write`, to open or
  comment on `Gate decision due: <gate>` (RFC-0005 REQ-HRN-263, 081). The
  issue's action, owner and due date are RFC-0005's
  ([Gate decisions](0005-agent-harness.md#gate-decisions)): one pull
  request records the decision and sets the gate, the session commander
  owns it, and it is due seven days after the issue opened. "Mutation
  gate decision" gives the mutation gate's evidence and default.
- **`harness-eval.yml`** runs RFC-0014's Claude Code tiers in two jobs, so
  the token an unsandboxed agent under test can reach writes nothing
  (D7141-052; RFC-0014, "Where the tiers run"). `harness-eval` restores
  the last run's results from an Actions cache keyed by harness and model,
  runs the tiers, writes figures and each harness and model's cost to its
  job summary, and uploads its results, figures only, as an artifact kept
  7 days. `harness-status` runs after it under `!cancelled()`, so a failed
  probe or a regression, which fails `harness-eval` (REQ-HRN-235), still
  reaches its outcome issue. It reads the artifact when the run has one,
  writes each outcome issue with the action, owner and deadline that
  RFC-0014's "Actions" gives that outcome, rewrites its comment on the
  status issue, opens the harness review when it is due, and on the weekly
  run checks for overdue harnesses (REQ-HRN-238, 241, 242, 249). It finds
  a push's change to a model in `tools/harness-eval/models.json` through
  the compare API between the push's `before` and `after` commits, under
  `contents: read`. It needs no Anthropic access, so it lands with
  `harness:scheduled`, before the `harness-eval` job; until then the
  maintainer's Mac runs Claude Code's tiers too (RFC-0014, "Schedules").
- **`release.yml`**'s `harness-review` job, on the release pull request's
  merge, opens `Harness review due: <UTC date>` for the release, or
  comments on the open one, naming the release (RFC-0014 REQ-HRN-208). It
  runs beside `package`, and no release job lists it under `needs:`, so a
  failed issue write holds back no release; its failure shows on the
  release run, which the maintainer reads before he approves `publish`.
  The review then writes the release's harness figures into its validation
  report while `publish` waits for the maintainer (RFC-0014, "Results and
  release review"); the session commander owns it, due seven days after
  the issue opened (RFC-0014, "Actions").

Five jobs write issues, each running no harness: `report-failure` of
`platforms.yml` (REQ-BLD-095, whose one-job limit covers that workflow
alone), `gate-review` and the planned `maintenance` of `gates.yml`
(RFC-0016 REQ-DLV-050 and 053, weekly report), `harness-status` of
`harness-eval.yml` and `harness-review` of `release.yml`. Each is the one
job of its workflow that holds `issues: write`, except in `gates.yml`,
which has two. Give every issue its action and owner. Use target versions
for ordinary maintenance (REQ-DLV-053, D65ce-048). Keep the deadlines
for gates, security, evaluation outcomes and failure reports (D65ce-055).
Limit evidence to figures, IDs, commits and dates without log or record text
(D7141-029). Each job finds its open issue by the fixed title or the
dated review prefix in [Naming conventions](#naming-conventions).

The mutation jobs report surviving mutants of the lines a branch changes.
The candidate tool, StrykerJS, shapes them as follows. Its tool evaluation
is still to do (Unresolved questions); these notes on StrykerJS 10.1.1
were read 2026-12-09 by delegate e44a-1-stryker-notes of mission 7141-73
from its
[configuration](https://stryker-mutator.io/docs/stryker-js/configuration/),
[incremental](https://stryker-mutator.io/docs/stryker-js/incremental/) and
[Vitest runner](https://stryker-mutator.io/docs/stryker-js/vitest-runner/)
pages:

- StrykerJS mutates given line ranges (`--mutate <file>:<start>-<end>`)
  but has no option for "changed since a git base", so `npm run mutation`
  computes the ranges from `git diff`.
- StrykerJS fails a run below `thresholds.break` only when that is set
  (default `null`), so REQ-BLD-101 counts survivors on changed lines
  instead of a score.
- Its Vitest runner always measures coverage per test, which gives each
  mutant its tests' requirement IDs.
- Its incremental baseline stays out of git while its Vitest test IDs
  change between runs (StrykerJS issue #6004).

The `mutation` job runs in `ci.yml` beside the other Linux jobs and counts
in `ci-ok` (REQ-BLD-051). In observe mode it fails on no mutant, and its
run time is measured there before a decision moves it to enforce, so pull
requests keep to fast checks (D7141-095; "Mutation gate decision").

### Mutation gate decision

The `mutation` key of `agents/gate-modes.json` starts at `observe`
(D7141-139) with the `nightly-runs` trigger of
[RFC-0005, "Gate decisions"](0005-agent-harness.md#gate-decisions):
fourteen completed runs of the `mutation-full` job on `main` after the
gate's `since`, the session commander's reading of D7141-139's "nightly
baseline" (review after). Runs count only once the mutation tool is
approved, since the job arrives with it (REQ-BLD-099 to 102). At
fourteen, `gate-review` opens `Gate decision due: mutation` with
RFC-0005's action (record the decision in `docs/decisions.md` and set
the gate), owner and seven-day due date ("CI workflows").

GitHub's REST API reads no job summary (its workflow-jobs endpoints
return a job, its steps and its log; design review ba50-9, read
2026-12-10), so the `mutation` and `mutation-full` jobs also upload
their mutant list as an artifact, kept 90 days, past the fourteen
nightly runs of a window: each mutant's file, line, mutator and
requirement IDs, and no record text (D7141-029). `gate-review` downloads
those artifacts with `actions: read` and takes each job's run time from
the jobs API's `started_at` and `completed_at`. A run or pull request
whose artifact has expired counts as no evidence, never as clean.

The issue lists the evidence, per counted run and pull request:

- each counted `mutation-full` run's mutants that survive or that no test
  covers on tier-3 lines (`agents/risk-tiers.json`), grouped by
  requirement ID (REQ-BLD-102), so the counts show how the baseline moves;
- each counted pull request, one merged after `since` whose `mutation`
  job mutated at least one changed line, with the mutants it reported on
  changed tier-3 lines (REQ-BLD-100);
- the `mutation` job's run time on those pull requests beside the slowest
  other job of `ci.yml` in the same runs, since pull requests keep to
  fast checks (D7141-095).

The owner's default, the session commander's reading (review after):

- `enforce` when all three hold: no reported mutant shows the job
  misjudging (a mutant on a line the pull request left unchanged, or
  requirement IDs other than those of the tests covering it); at least
  ten counted pull requests carry the `mutation` job's artifact, the same
  ten as the `test-first` gate's; and the job's median run time on them
  stays within the slowest other `ci.yml` job's in the same runs;
- otherwise `observe` with a new `since` and `decide-after`: after a fix
  to the job when a mutant shows it misjudging, or to its speed when its
  run time is over that limit, and with fourteen more nightly runs when
  fewer than ten counted pull requests carry the artifact;
- an RFI to the commander when the evidence leaves the choice open, as
  RFC-0005's action says.

### Bot pull requests

| Check | Dependabot | Release tool |
| --- | --- | --- |
| Trailers (RFC-0007 REQ-HRN-021, 022; REQ-BLD-111) | exempt | exempt |
| PR provenance (RFC-0007 REQ-HRN-104) | exempt | exempt |
| Doc review (RFC-0005 REQ-HRN-016) | applies | `CHANGELOG.md` exempt, as generated; `pin-bump` edits zero `.md` files (REQ-BLD-132, 133, D717a-013) |
| Dependency gate (REQ-SEC-199, REQ-BLD-081, 131, 190, 194) | applies; record resolved by exact key in `.github/tool-pins.json` `approvedPackages` | applies |
| Test-first gates (REQ-BLD-043 to 049) | apply | apply |

`.github/bot-authors.json` lists each bot's commit author identity:
Dependabot's (`dependabot[bot]`) and the release tool's GitHub App's
(`viewsesh-bot[bot]`, added in pull request #69; D7141-122). The release
tool's GitHub App entry also sets
`"merge_app": true` so RFC-0007 REQ-HRN-102's post-merge PR-author check
applies only to that App (never `dependabot[bot]`) when
`.github/workflows/merge.yml` merges with its token (D40ff-009). The release
tool runs with a GitHub App token, because pull requests opened with the
workflow's own token start no workflow runs, so `ci-ok` would never report.
The `pin-bump` job's pull requests come from the same GitHub App, so they
count as release-tool pull requests here; the dependency gate finds each
pin's record in `tool-pins.json` (REQ-BLD-131, 133; `workflows: write`,
D717a-015).

### Commit identities

D7141-065, amended for squash commits by D7141-104, D40ff-004 and D40ff-009,
with RFC-0007 v1.4:

| Author | Commits as | Trailers |
| --- | --- | --- |
| Agent | `info@nobul.tech`, the repository's local identity (D7141-022) | The RFC-0007 attestation; never `Signed-off-by` |
| Person, the maintainer included | Their own address | `Signed-off-by` with that address (`git commit -s`) |
| Bot on `.github/bot-authors.json` | Its own author identity | Neither |
| Squash commit of a pull request with any agent commit | `jose@nobul.tech` under CLI or web merges (D7141-104, D40ff-004), or the pull request author under `.github/workflows/merge.yml` (D40ff-009) | Every attestation of the pull request's commits, which record the agents, and the `Signed-off-by` lines of the people whose commits it squashed |

D7141-077, amended by D40ff-004, keeps every personal address other than
`jose@nobul.tech` out of tracked files: agent commits keep `info@nobul.tech`,
while `jose@nobul.tech` is the commander's viewsesh and merging address and
may be logged. On a pull request, the `trailers` job checks only the commits
the pull request adds (REQ-BLD-112), so earlier history, the squashed root
commit of D7141-066 included, is never checked again, and a pull request's
own commits are checked only as part of it. Each commit pushed to `main`, the
squash commit of a merge included, is checked by the job's push run with
Option B multi-paragraph parsing (RFC-0007 REQ-HRN-102; REQ-BLD-111, 112;
D40ff-002, D40ff-009). A squash commit's author follows RFC-0007, "Squash
merges", and the table's last row. The push run passes the pushing account's
login to `check-commit --author-login`, so REQ-BLD-111 accepts a commit
carrying `Agent-Attestation` in any valid trailer-block paragraph after the
subject when GitHub resolves its author to that account or, when that account
matches a `"merge_app": true` entry in `.github/bot-authors.json` (the
`merge.yml` path, D7141-122, D40ff-009), to the author of the merged pull
request (`merged_at` non-null) whose `merge_commit_sha` equals the commit.
Blank or title-only squash bodies fail loudly for every non-bot commit and
print RFC-0007's recovery action (D40ff-008). Such a squash commit may
carry, beside its attestations, the `Signed-off-by` lines of the people
whose commits it squashed: the one exception to REQ-HRN-020, which applies
only to the check of commits on `main`. In a checkout whose local identity
is `info@nobul.tech`, the maintainer commits under his own address per
commit, with `git -c user.email=<address> commit -s` or a git alias in his
own user configuration, never with `git config --worktree` (Unresolved
questions). GitHub's "Update branch" button adds a merge commit under the
clicking account with no trailer, which REQ-BLD-111 fails; agents update a
branch with `git merge` under the agent identity instead.

### Rulesets

| Ruleset | Rules |
| --- | --- |
| `main` | Pull request required; required checks `ci-ok`, `pr-ok` and CodeQL, all on Linux, and no job of `platforms.yml`, `pins.yml`, `gates.yml`, `harness-eval.yml` or `merge.yml`, which do not gate pull requests (D7141-095); conversations resolved; force pushes and deletion blocked; squash merges only (D7141-103) and linear history required; required approvals 0 while there is one maintainer (D7141-062); no bypass actor |
| `v*` tags | Creation only by the identity `release.yml` tags with (GitHub Actions as the ruleset's bypass actor, or the release tool's GitHub App if that App creates the tag); update and deletion blocked; only `release.yml` requests `contents: write` |

`.github/settings.json` holds the settings of 7141-5 section 9.4: secret
scanning and push protection, private vulnerability reporting (RFC-0004
REQ-SEC-158), Dependabot alerts and security updates, the merge method,
immutable releases, auto-delete of head branches, approval of first-time
contributors' workflow runs, a read-only default workflow token, wiki
off, Discussions on (D7141-062), and the `rfc`, `structural`,
and `harness-eval` labels (`harness-eval` in place before
the first scheduled harness evaluation writes an issue, RFC-0014
REQ-HRN-238; `merge.yml` uses `/merge` only, D717a-012,
REQ-BLD-134). The merge method is squash only, with rebase and merge commits
off (D7141-103); the squash commit's default subject is the pull request
title (`PR_TITLE`) and its default message the commits' messages
(`COMMIT_MESSAGES`), so a one-click merge in GitHub's web interface keeps
each commit's trailer block and passes Option B in `trailers`'s push run
(RFC-0007 REQ-HRN-102; REQ-BLD-111, 112; D40ff-002, D40ff-009), while a
blank or title-only merge (such as an accidental GitHub mobile app merge)
fails loudly with recovery steps (D40ff-008) and
`.github/workflows/merge.yml` provides the curated one-tap web and mobile
merge path (REQ-BLD-134 to 136, D717a-012). Agents or the maintainer may run
`npm run repo:settings` to apply the committed rulesets and settings
(REQ-BLD-057, REQ-BLD-116, "Bring-up" step 5; D717a-004).

### Bring-up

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
   ([gitleaks record](../docs/engineering/tool-evaluations/gitleaks.md),
   S17 to S19).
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

### Branches and merging

[RFC-0015](0015-agentic-development.md#review-matrix-and-compliance-verification)
sets the review and merge conditions in REQ-PRC-013 (S9). This RFC
defines workflow mechanics. [RFC-0007](0007-agent-attestation.md#squash-merges)
defines the author, message and checks (S10).
[RFC-0016](0016-change-delivery-lifecycle.md) governs the PR contract,
pre-flight, [merging](0016-change-delivery-lifecycle.md#merging) and
[worktree and branch lifecycle](0016-change-delivery-lifecycle.md#worktree-and-branch-lifecycle)
(D0ea4-001). See the earlier proposal (S11).

- Branches follow "Naming conventions". Every pull request's base is
  `main`; no stacked pull requests.
- Agents merge when appropriate, before and after the first push
  (D7141-087), once required checks and independent reviews pass, verdicts
  are recorded and prerequisites have merged (D7141-016, REQ-PRC-013).
  Use one of three squash paths (D7141-103, D40ff-002, D40ff-009).
  1. **CLI.** `attest squash-body` with `--author jose@nobul.tech`
     (D7141-104, D40ff-004) builds the squash commit's subject, message
     and author; `gh pr merge --squash --author-email` merges under that
     author; `attest check-commit --author-login` checks `main`'s new
     commit. GitHub refused the account's noreply address as
     `gh pr merge --author-email` on 2026-12-09 ("Invalid email address"),
     so that address is not used.
  2. **GitHub web one-click (`COMMIT_MESSAGES`).** Merges in GitHub's web UI
     keeping the `COMMIT_MESSAGES` squash default; Option B in
     `check-commit` (REQ-HRN-102, REQ-BLD-112) accepts valid trailer blocks
     in any paragraph after the subject, while blank or title-only bodies
     fail loudly with RFC-0007's recovery steps (D40ff-008).
  3. **Curated web and mobile merge (`merge.yml`).** Posting `/merge` runs
     `.github/workflows/merge.yml` ("Curated web and mobile merge
     (`merge.yml`)", REQ-BLD-134 to 136, D717a-012).

  A person's own pull request may land under that person's chosen address.
  `main` gets one Conventional Commit per pull request, its subject the
  pull request title (REQ-BLD-052) with the pull request's number, from
  which the changelog is written (REQ-BLD-060); `red-first` records its
  red and green commits in its summary/comment (REQ-BLD-128), so test-first
  proof survives the squash. Pull requests #1 to #4 merged by rebase
  (`gh pr merge --rebase`), before D7141-103, and stay as they are.
- Agents reach GitHub through the commander's authenticated `gh` CLI or
  the GitHub connector or MCP server (D7141-084). No script, workflow or
  setting in the repository names the credential agents use or where it
  comes from. Moving agents to a token of their own later changes nothing
  in the repository, only the GitHub sign-in that their `gh` CLI,
  connector or MCP server uses: the one place D7141-084 keeps.
- A release is published only with the maintainer's approval
  (REQ-BLD-064) and his local macOS signing, notarization, stapling and
  update-manifest signing (`npm run release:sign -- <tag>`, REQ-BLD-118,
  122, 124, 125, RFC-0010 REQ-SEC-311; D7141-156): publishing is
  outward-facing, unlike a merge. Server-side
  GitHub rulesets (`.github/rulesets/`, REQ-BLD-056), the `release`
  protected environment (REQ-BLD-064) and least-privilege
  identity/token RBAC (D7141-084) enforce release and repository-admin
  controls instead of checked-in harness deny rules (REQ-BLD-116,
  superseding REQ-BLD-073 and D7141-102; D717a-002). Across every
  supported harness (D717a-003, D2882-001), checked-in
  `permissions.allow` settings where needed for release actions,
  `npm run repo:settings`, `gh pr create` and
  `gh pr merge` are owned by [RFC-0005](0005-agent-harness.md)
  REQ-HRN-080 (superseding REQ-HRN-282), while agents keep configuring the
  GitHub MCP server as `github` across harnesses, with its tools that
  create or edit pull requests denied so `gh` stays the one path
  (D65ce-021, RFC-0016 REQ-DLV-022). Residual risk while agents
  share the maintainer's GitHub sign-in (D7141-084) lives in "Security and
  privacy" and [RFC-0004](0004-threat-model.md) T13 and T16.
- Historical MCP deny probe (2026-12-09, before D717a-002 superseded
  REQ-BLD-073): mission 7141-54-followups probed MCP deny rules with a
  throwaway stdio server named `github` offering `get_me` and
  `merge_pull_request`, run twice with and without the deny rule:
  - Claude Code 2.1.339 (`claude -p`, `--settings`, both tools in
    `--allowedTools`): `mcp__github__merge_pull_request` in
    `permissions.deny` removed the tool while `get_me` ran; deny won
    over allow.
  - Cursor agent CLI 1.x 2026.12.09-ee3ce49
    (`agent -p --trust --force --approve-mcps`):
    `Mcp(github:merge_pull_request)` in `.cursor/cli.json` refused the
    call while `get_me` ran; `.cursor/mcp.json` loaded only when the
    probe directory was its own git repository.

  Left unprobed in that 2026-12-09 check: the Cursor editor, Cursor agent
  CLI 2.x, Antigravity (added by D40ff-001), the live GitHub MCP server
  or connector, and server-glob rules.

### Curated web and mobile merge (`merge.yml`)

`.github/workflows/merge.yml` gives the maintainer a one-tap curated squash
merge from GitHub web or mobile without losing clean deduplicated trailers or
post-merge CI runs (D40ff-009, D717a-012, REQ-BLD-134 to 136). Like `pins.yml`
("Toolchain pins"), `merge.yml` depends on the GitHub App that the maintainer
creates for `release.yml` and `pins.yml` (D7141-122) and stays inactive until
that App's credentials are configured.

- **Triggers, concurrency and `zizmor`.** `issue_comment` (`created`) only
  (D717a-012), group `merge-${{ github.event.issue.number }}`, top-level
  `permissions: {}`. Because `workflow-lint` runs
  `zizmor --persona pedantic` (which flags
  `issue_comment` under `dangerous-triggers`), `merge.yml` carries narrow
  `# zizmor: ignore[dangerous-triggers]` annotations with rationale pointing
  to `ref: main`-only checkout (REQ-SEC-161) and the secret-free `authorize`
  gate below.
- **Job isolation (`authorize` -> `report-block` / `merge`).** Three jobs
  keep the GitHub App private key off any runner triggered by an unauthorized
  actor and preserve RFC-0004 REQ-SEC-160 on untrusted triggers:
  1. **`authorize`** (no secrets; read-only `contents: read`,
     `pull-requests: read`, `checks: read`, `statuses: read`): gated by a
     job-level `if:` (`github.event.issue.pull_request != null`). Checks out
     `main` only (`ref: main`,
     `persist-credentials: false`, REQ-SEC-161), sets up Node via
     `.github/actions/setup-node`, fetches pinned `gh` (`ci:fetch-tool gh`,
     D7141-113), and runs `npm run ci:merge -- --authorize` (REQ-BLD-030),
     reading every untrusted field only from `$GITHUB_EVENT_PATH` or `env:`
     (REQ-BLD-053). In order:
     - **Filter.** Exit 0 silently if an `issue_comment`'s trimmed body is
       not `/merge`.
     - **Authorize actor.** Verify `github.actor` holds `admin` or `maintain`
       permission via
       `GET /repos/{owner}/{repo}/collaborators/{actor}/permission` (Phase 3
       verifies read-only `GITHUB_TOKEN` access on `nobul-tech/viewsesh`;
       if GitHub returns 403, pre-filter `author_association` to `OWNER` or
       `MEMBER` and verify permission with a `metadata: read`-only token,
       never granting write permissions before authorization). If an
       unauthorized actor posts `/merge`,
       exit 0 silently without commenting (preventing public-repo comment
       spam).
     - **Verify PR state and live required checks.** Require the pull request
       to be open, non-draft, targeting `main`, and read the live required
       check contexts from `GET /repos/{owner}/{repo}/rules/branches/main`
       (`required_status_checks` rule, failing closed if empty). Verify every
       listed context has `conclusion === "success"` in paginated
       `/commits/<head.sha>/check-runs` or `state === "success"` in
       `/commits/<head.sha>/status` on `head.sha`. Output `authorized=true`,
       `pr_number` and `head_sha` when all pass, or `cleanup=true` with
       `reason` and `remediation` when any check fails.
     - **Dependencies.** The merging agent verifies that every prerequisite
       in `Depends on:` has merged (REQ-PRC-013). Df9cf-019 also requires
       `/merge` to stop and list every unmet dependency (S6). The author
       resolves or drops each one before retrying.
       [RFC-0016](0016-change-delivery-lifecycle.md#merging) describes the
       automated check in REQ-DLV-030 (mission 65ce-12-3). The check is
       absent at `c53166dc` (S16). Issue #200 tracks implementation and proof.
  2. **`report-block`** (no secrets; `contents: read`,
     `pull-requests: write`, never `issues: write`, preserving "CI
     workflows"'s five issue-writing jobs; `needs: [authorize]`,
     `if: needs.authorize.outputs.cleanup == 'true'`): checks out `main`
     only and runs `npm run ci:merge -- --report-block` to post the comment.
  3. **`merge`** (`needs: [authorize]`,
     `if: needs.authorize.outputs.authorized == 'true'`; `contents: read`,
     `pull-requests: write`, never `issues: write`): checks out `main` only
     (`ref: main`, `persist-credentials: false`), fetches pinned `gh`, and
     runs `npm run ci:merge -- --execute`. If the GitHub App credentials
     (D7141-122) are unset, it posts a comment
     stating the App is inactive and to merge via GitHub web
     (`COMMIT_MESSAGES`) or CLI `attest squash-body`, and exits 0. Otherwise
     it runs `npm run attest -- squash-body <pr> --body-file <tmp>` with
     `--author jose@nobul.tech` (D40ff-004), verifies that `squash-body`'s
     `head:` output equals `authorize`'s `head_sha` (preventing TOCTOU
     head-swap drift), mints a short-lived GitHub App installation token
     scoped to `nobul-tech/viewsesh` (`contents: write`,
     `pull-requests: write`, never `workflows: write`, D717a-015) via
     `node:crypto`, and calls
     `PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge` with
     `merge_method: "squash"`, `sha: <head_sha>`, `commit_title` and
     `commit_message`. Omitting `author_email` lets GitHub default the
     squash commit's author to the pull request author, and authenticating
     with the GitHub App token ensures GitHub fires post-merge `on: push` CI
     and platform workflows (which `GITHUB_TOKEN` suppresses). The resulting
     `trailers` push run passes via RFC-0007 REQ-HRN-102's `"merge_app": true`
     PR-author check. Note: a human-only pull request (no `Agent-Attestation`)
     merged via `merge.yml` needs its `Signed-off-by` address to match the
     pull request author's primary GitHub email; otherwise use CLI or web
     merge.
- **Exit codes and failure actions (D40ff-008).** `ci:merge` exits `0` on
  clean merge, no-op filter, silent unauthorized `/merge`, unconfigured App,
  or expected pre-merge refusal handled via `report-block`; it exits non-zero
  on internal, App-token or API errors after posting a comment:

| Failure condition | Action taken by `ci:merge` | Required human or agent remediation |
| --- | --- | --- |
| Unauthorized actor posts `/merge` | `authorize` exits 0 silently; no comment posted; `merge` never runs | Only a repository maintainer (`admin`/`maintain`) may trigger `/merge` |
| GitHub App credentials unset | `merge` comments that App is inactive; exits 0 | Merge via GitHub web (`COMMIT_MESSAGES`) or CLI `attest squash-body`, or configure the GitHub App (D7141-122) |
| PR closed, draft or base not `main` | `report-block` comments naming PR state | Mark PR ready for review or retarget `main`, then re-comment `/merge` |
| Required check missing, pending, non-`success` or ruleset empty on `head.sha` | `report-block` comments listing non-green checks | Wait for checks to pass or fix failing checks (or verify `main` ruleset), then re-comment `/merge` |
| `attest squash-body` exits non-zero or `head:` mismatches `head_sha` | `merge` comments quoting findings or SHA mismatch; exits non-zero | Fix/amend offending commits on the PR branch or wait for checks on the new head SHA, then re-comment `/merge` |
| App-token minting or transient GitHub API error | `merge` comments quoting error; exits non-zero | Check GitHub App secret/installation status or transient API health, then re-comment `/merge` |
| REST merge returns any non-2xx (403, 405, 409, 422, 5xx) | `merge` comments quoting status and message; exits non-zero | Resolve conflicts, unresolved review threads, ruleset blocks or head-SHA drift, then re-comment `/merge` |

### Versions and changelog

One version for the repository, `0.x` until the first stable release,
tagged `v<version>`. The release tool opens a release pull request that
bumps every workspace's version and writes the `CHANGELOG.md` section from
Conventional Commits. The release tool is the release-please CLI, pinned
as a dev dependency and run by `ci:release` with a GitHub App token the
maintainer creates, with draft releases and forced tag creation (7141-5
sections 3 and 9.3; D7141-122; its
[record](../docs/engineering/tool-evaluations/release-please.md)).

[RFC-0021](0021-developer-experience-and-releases.md#release-channels)
separates the version from the GitHub publication flags. A candidate uses
a validated `release-as` override (REQ-BLD-141). Keep the root
`prerelease: true` setting out of the configuration below `1.0.0`
(REQ-DEV-021). Both `ci:release` and Stage 1 enforce the pre-release forms
and recovery steps in REQ-DEV-023. Stage 2 publishes `vX.Y.Z-rc.N` as a
prerelease with `make_latest` false and promotes the general release to
latest (REQ-DEV-020). A backport keeps `make_latest` false (RFC-0010).
Only `release.yml` creates GitHub releases or uploads update manifests in
CI (REQ-DEV-007). The separate `models-*` tag format keeps REQ-BLD-103.

### Release artifacts

Every release also carries `SHA256SUMS`, attestations and an SBOM per
shipped workspace in CycloneDX and in SPDX (REQ-SEC-153; names in "Naming
conventions";
[npm sbom record](../docs/engineering/tool-evaluations/npm-sbom.md),
"Recommended method"), and, where the CLI is published, the npm package
`viewsesh` (REQ-BLD-083). The CLI ships inside the app through the
`viewsesh` launcher (D7141-040). Smoke results (REQ-CLI-008) are published
per artifact, keyed by build hash, OS and architecture, since one commit's
artifacts share a build hash.

| OS | Architecture | Artifacts | Smoke runner (REQ-BLD-062) |
| --- | --- | --- | --- |
| macOS | arm64 (D7141-085: Apple silicon only) | `.zip`; `.dmg` once its maker passes | `xcode-27` |
| Windows | x64 | `.zip`; the Squirrel.Windows installer (`-setup.exe`) and its `-full.nupkg` package once the maker passes | `windows-2025` (Windows Server; Windows 11 by a recorded manual run, "Supported platforms") |
| Windows | arm64 | as for x64 | `windows-11-arm` |
| Linux | x64 | `.zip`; `.deb` once its maker passes | `ubuntu-26.04` and `ubuntu-24.04` |
| Linux | arm64 | as for x64 | `ubuntu-26.04-arm` and `ubuntu-24.04-arm` |

Every release also carries RFC-0010's update feed (REQ-UPD-016):
`viewsesh-update.json`, its signature file `viewsesh-update.json.sig`, and
each Windows architecture's `RELEASES-win32-<arch>` file beside its
Squirrel package; the macOS update is the `.zip` above. Each is checked
against `SHA256SUMS` and the signed manifest before publishing
(REQ-UPD-017).

The app bundles the model files (97.9 MB) and the onnxruntime-web `.wasm`
(14.8 MB): about 113 MB more per release and update package (67 MB with
the English fallback; estimate), about 211 MB in a release that changes
the model (about 165 MB if the new model is the English one; RFC-0012
REQ-SRC-064); the third-party notices carry the model's Apache-2.0
licence.

Electron Forge 8 packages every artifact (D7141-069,
[Forge record](../docs/engineering/tool-evaluations/electron-forge.md)),
so its makers set the installer types. Which installers ship in v0.1 is
mission 7141-31's RFI 8097-2-3 (Unresolved questions). No `.rpm`: Ubuntu
is the only supported Linux (D7141-059, D7141-085). Fetching updates from
the project's GitHub Releases is the one network access the product makes
(D7141-061); the app updates itself where
[RFC-0010](0010-updates.md#install-routes) gives an automatic route, and
elsewhere shows the new version with a link to its release page.

### macOS signing

macOS release artifacts are signed with Developer ID, notarized and
stapled on the commander's Mac in the same local release step that signs
the update manifest, by one command (`npm run release:sign -- <tag>`,
implemented in `tools/ci/src/release-sign.ts`), so no Apple signing
certificate, private key or notarization credential lives in GitHub
secrets (D7141-153, D7141-156; REQ-BLD-118, 119, 122 to 126).

- **Committed release config (`.github/release-config.json`, REQ-BLD-120,
  121, 127).** Holds `"macosSigned"` (`false` until `release:sign` lands,
  flipped to `true` by pull request once active) and `"macosTeamId"` (the
  pinned 10-character Apple Developer Team ID). Both Stage 1 and Stage 2
  read this file at `refs/tags/<tag>` — Stage 2 never reads `signedBuild`
  from the untrusted draft artifact to decide whether Developer ID
  verification is required. Changing `"macosTeamId"` later (noting
  D7141-090's org-name remark) breaks Squirrel.Mac's Designated
  Requirement continuity across installed macOS builds and requires a
  one-time manual reinstall ([RFC-0010](0010-updates.md#install-routes)).
- **Credentials, CLI interface and access (D7141-064, D7141-153,
  REQ-BLD-123).** The commander's Developer ID Application signing
  identity and App Store Connect team API key (notarytool keychain
  profile `viewsesh-notary`) stay in his login keychain on his Mac.
  `npm run release:sign -- <tag>` accepts `--identity <name>` (or
  `VIEWSESH_MACOS_IDENTITY`), `--keychain-profile <name>` (default
  `viewsesh-notary`, or `VIEWSESH_NOTARY_PROFILE`), repeatable
  `--manifest-key <path>` (or colon-separated
  `VIEWSESH_MANIFEST_KEY_PATHS` for RFC-0010 REQ-SEC-312 key rotation),
  `--upload-from <dir>` (mid-upload recovery) and `--no-dispatch`.
  Certificate and private-key material is never committed or exported;
  `release:sign` passes only the identity name and `--keychain-profile`
  name to Apple's tools, runs no secret-reading `security` command
  (`find-generic-password -w`, `export`, `dump-keychain -d`), and never
  logs, copies or uploads any signing credential or Ed25519 private key.
  Only the maintainer runs `release:sign` against real credentials; agents
  never invoke it or run `codesign`, `notarytool` or `security` against
  those credentials (D7141-064).
- **One-time commander setup.** On a Mac with a valid Developer ID
  Application identity (Apple Developer ID G2 intermediate installed) and
  the `viewsesh-notary` keychain profile, the first `codesign` invocation
  may display a macOS Keychain Access prompt. Clicking "Always Allow"
  once lets subsequent release runs sign without interactive prompts
  (residual risk of "Always Allow" with unsandboxed local processes is
  recorded in [RFC-0004](0004-threat-model.md) T13, T16 and T21; a
  maintainer who prefers per-release prompts may click "Allow" instead or
  use a separate keychain unlocked only for releases).
- **Automated local pipeline (REQ-BLD-118, 122, 124 to 126).** Verified
  against Apple's "Customizing the notarization workflow" documentation
  (read 2026-12-10) and macOS 27.0 `codesign(1)`, `notarytool(1)`,
  `stapler(1)`, `spctl(8)`, `ditto(1)` and `hdiutil(1)` manual pages:
  1. **Preflight (REQ-BLD-126).** Before touching any draft asset or
     contacting Apple's notary service, refuse if `CI` is set,
     `process.platform !== 'darwin'`, `<tag>` is not an unpublished draft
     release, required tools (`codesign`, `xcrun`, `ditto`, `spctl`, `gh`)
     are missing, the login keychain is locked or lacks the identity or
     `viewsesh-notary` profile (checked only via non-secret probes:
     `security show-keychain-info`, `security find-identity -v -p
     codesigning` and `xcrun notarytool history --keychain-profile
     viewsesh-notary`), or any Ed25519 private key file required by
     RFC-0010 REQ-SEC-312 is missing or unreadable.
  2. **Fetch and verify draft inputs (REQ-BLD-118).** Download
     `SHA256SUMS`, `viewsesh-update.json` and the unsigned macOS arm64
     `.zip` from the draft release into an owner-only temporary directory
     (`0700`), verifying the unsigned macOS `.zip`'s SHA-256 against the
     draft's `SHA256SUMS` and cross-checking `viewsesh-update.json`'s
     macOS entry against `SHA256SUMS`.
  3. **Sign inside-out (REQ-BLD-124).** Extract `viewsesh.app` with
     `/usr/bin/ditto -x -k` (preserving Electron framework symlinks and
     avoiding quarantine xattrs). Spawn `codesign --force --options
     runtime --timestamp` directly — adding no new npm dependency (if a
     future Electron layout requires `@electron/osx-sign`, adopt it only
     after its tool evaluation) — inside-out in order: nested libraries
     (`Libraries/*.dylib`), `chrome_crashpad_handler`,
     `Squirrel.framework/Versions/A/Resources/ShipIt`, embedded
     frameworks, helper `.app` bundles with their "Build identity"
     entitlements, the `bin/viewsesh` launcher if Mach-O, and
     `viewsesh.app` last. Never use `codesign --deep` for signing
     (deprecated as of macOS 13.0, `codesign(1)`).
  4. **Notarize (REQ-BLD-125).** Archive the signed bundle with
     `/usr/bin/ditto -c -k --keepParent viewsesh.app <submit.zip>` and
     submit via `xcrun notarytool submit <submit.zip> --keychain-profile
     viewsesh-notary --wait --output-format json --timeout 30m`
     (`notarytool(1)`). Parse the JSON response and require
     `status === "Accepted"` (do not rely on exit code alone).
  5. **Staple and re-archive (REQ-BLD-125).** Run `xcrun stapler staple
     viewsesh.app` (`stapler(1)`). Because ZIP archives cannot be stapled
     directly (Apple, "Customizing the notarization workflow"), re-create
     the release `.zip` from the stapled `viewsesh.app` with
     `/usr/bin/ditto -c -k --keepParent`. Once the `.dmg` maker ships,
     Stage 1 still hands off only the unsigned `.zip` when `macosSigned`
     is true; `release:sign` creates the UDIF `.dmg` from the stapled
     `viewsesh.app` (using `diskutil image` on macOS 27, as `hdiutil(1)`
     deprecates `create`/`convert`), signs the `.dmg` with `codesign
     --force --timestamp`, notarizes it via `xcrun notarytool submit
     --keychain-profile viewsesh-notary --wait --output-format json
     --timeout 30m` (`status === "Accepted"`), and runs `xcrun stapler
     staple` on the `.dmg`.
  6. **Verify locally (REQ-BLD-125).** Run `codesign --verify --deep
     --strict --verbose=2 viewsesh.app`, `codesign --display --verbose=2
     viewsesh.app` (confirming `Authority=Developer ID Application: ...`,
     `TeamIdentifier=<macosTeamId>`, `Identifier=tech.nobul.viewsesh`,
     `runtime` flag and `Timestamp=`), `xcrun stapler validate
     viewsesh.app` and `spctl --assess --type execute --verbose=2
     viewsesh.app` (`codesign(1)`, `stapler(1)`, `spctl(8)`). When a
     `.dmg` is built, also run `codesign --verify --strict`, `xcrun
     stapler validate`, `spctl --assess --type open --verbose=2` on the
     `.dmg`, and mount it to run the `.app` checks inside.
  7. **Prepare and sign metadata locally, then upload and dispatch Stage
     2 (REQ-BLD-122).** Before any `gh release upload --clobber` call,
     update only the affected macOS `size` and `sha256` entries in
     `SHA256SUMS` and `viewsesh-update.json` (asserting non-macOS entries
     remain byte-for-byte unchanged), sign `viewsesh-update.json` locally
     with every Ed25519 key required by RFC-0010 REQ-SEC-311 and
     REQ-SEC-312, and verify `viewsesh-update.json.sig` locally against
     `apps/desktop/src/main/update-keys.json`. Only after every local
     check passes, upload the signed macOS artifact(s), `SHA256SUMS`,
     `viewsesh-update.json` and `viewsesh-update.json.sig` to the draft
     release (`gh release upload --clobber`) and dispatch `release.yml`
     Stage 2 with `gh workflow run release.yml --ref <tag> -f tag=<tag>`
     (unless `--no-dispatch` is passed). If a network error interrupts
     upload mid-batch, keep the verified local output directory on disk
     so the maintainer can finish the upload with
     `npm run release:sign -- <tag> --upload-from <dir>` (or rerun
     Stage 1) without deadlocking on a partially overwritten draft.
- **CI Stage 2 verification and provenance boundary (REQ-BLD-121, 127;
  RFC-0004 REQ-SEC-153, 165).** Stage 1 builds all binaries, bundles and
  non-macOS artifacts from the release tag in CI (RFC-0004 REQ-SEC-165),
  runs Windows and Linux smoke/network suites, and only after those pass
  emits Stage 1 `actions/attest` SLSA attestations (REQ-SEC-153) for all
  Stage 1 release artifacts and for a Stage 1 macOS build record holding
  the unsigned macOS bundle's `Resources/app.asar` SHA-256 and build
  identity; Stage 1 uploads only the "Naming conventions" assets to the
  draft release (preserving REQ-BLD-084) and uploads the attested macOS
  build record as a Stage 1 GitHub Actions workflow artifact (off the
  draft release). Stage 2 runs via `workflow_dispatch` pinned to
  `--ref <tag>` (failing closed on ref mismatch or non-draft tag).
  Because GitHub's REST API hides draft releases from tokens with only
  `contents: read`, Stage 2's draft-reading jobs hold `contents: write`
  (or use the scoped release App token) plus `actions: read` (to download
  Stage 1's build-record workflow artifact), with
  `persist-credentials: false` and strict `env:` validation
  (REQ-BLD-053). Stage 2 verifies every non-macOS draft asset (plus the
  unsigned macOS draft asset when `macosSigned: false`, and Stage 1's
  macOS build-record workflow artifact when `macosSigned: true`) with
  `gh attestation verify` against Stage 1's immutable attestation at
  `refs/tags/<tag>` (never re-attesting Stage 1 assets), verifies on
  `xcode-27` (which has network access for `stapler validate`,
  `stapler(1)`) that each signed macOS artifact passes `codesign`,
  pinned `macosTeamId`, `Identifier=tech.nobul.viewsesh`, `runtime`,
  `Timestamp`, `stapler validate`, `spctl --assess` and Stage 1's
  attested `Resources/app.asar` SHA-256 and build-identity match
  (REQ-BLD-121), runs the macOS packaging test (checking `signedBuild`
  against `.github/release-config.json` and fuses), smoke suite
  (REQ-BLD-062, RFC-0012 REQ-SRC-118) and RFC-0010 network run on that
  verified artifact, updates and verifies release notes (REQ-BLD-066,
  085, RFC-0010 REQ-UPD-018), verifies REQ-UPD-017, REQ-SEC-315 and
  REQ-BLD-084, attaches GitHub artifact attestations for the verified
  signed macOS asset(s) only (documenting the local signing boundary),
  and enters `publish` in the `release` environment (`contents: write`,
  `id-token: write`, REQ-BLD-064, 083).
- **Failure actions (D40ff-008).** Every failure exits non-zero and leaves
  the draft release unpublished:

| Failure condition | Action taken by `release:sign` or `release.yml` | Required maintainer remediation |
| --- | --- | --- |
| `CI` set, non-macOS host, missing tool, missing Ed25519 key or non-draft tag (REQ-BLD-126) | `release:sign` exits non-zero during preflight before touching any draft asset and names the missing prerequisite | Run `npm run release:sign -- <tag>` locally on macOS with the required Ed25519 key path(s) after Stage 1 creates the draft release |
| Missing Developer ID identity, missing `viewsesh-notary` profile or locked keychain (REQ-BLD-126) | `release:sign` exits non-zero during preflight and prints the setup or unlock step | Unlock the login keychain (`security unlock-keychain`), confirm identity or `viewsesh-notary` profile setup, and rerun `npm run release:sign -- <tag>` |
| Draft download SHA-256 or manifest entry mismatch against `SHA256SUMS` (REQ-BLD-118) | `release:sign` aborts without signing or uploading and names the mismatched file | Inspect the Stage 1 draft release assets, rerun Stage 1 if corrupted, then rerun `npm run release:sign -- <tag>` |
| `codesign` fails (REQ-BLD-124) | `release:sign` exits non-zero without notarizing or uploading and prints the failing target and `codesign` output | Fix entitlements, keychain access ("Always Allow") or nested binary layout and rerun `npm run release:sign -- <tag>` |
| `notarytool` returns `Invalid`, `Rejected` or times out (REQ-BLD-125) | `release:sign` exits non-zero without stapling or uploading and prints the submission ID | Inspect `xcrun notarytool log <id> --keychain-profile viewsesh-notary`, fix every reported issue and rerun `npm run release:sign -- <tag>` |
| `stapler staple`, `stapler validate`, `codesign --verify`, `codesign --display` or `spctl --assess` fails (REQ-BLD-121, 125) | `release:sign` (or Stage 2 on `xcode-27`) exits non-zero before upload or `publish` and prints the failing check and output | Re-verify network access to Apple's ticketing service, `macosTeamId` and signature/entitlements locally, then rerun `npm run release:sign -- <tag>` |
| Non-macOS entry mismatch or local `.sig` verification fails (REQ-BLD-122) | `release:sign` aborts before running any draft upload and names the failing file or key ID | Restore draft assets or verify the Ed25519 key against `update-keys.json` and rerun `npm run release:sign -- <tag>` |
| Network error interrupts upload mid-batch (REQ-BLD-122) | `release:sign` preserves the verified local output directory, exits non-zero and prints `--upload-from <dir>` | Retry with `npm run release:sign -- <tag> --upload-from <dir>` (or rerun Stage 1 to reset the draft) |
| Stage 2 ref mismatch, Stage 1 attestation failure, `app.asar` mismatch, `signedBuild` mismatch or missing signed macOS artifact (REQ-BLD-120, 121, 127) | `release.yml` Stage 2 fails before `publish` and names the failing gate and asset | Re-dispatch with `--ref <tag>`, rerun `npm run release:sign -- <tag>`, or rerun Stage 1 if a draft asset was corrupted |

### Supported platforms

D7141-085, which amends D7141-059, sets them, and D7141-101 reads its
"Windows 11" as the two newest feature updates; v0.1 claims support only
for what is tested
([principle P8](../docs/design-principles.md#evidence)):

| OS | Versions | Architectures | CI runner | Smoke-tested by |
| --- | --- | --- | --- | --- |
| macOS | 27 Golden Gate, the current release | arm64 | `xcode-27` (macOS 27.0.1) | CI |
| Windows | 11, the two newest feature updates (25H2 and 26H2 on 2026-12-09; D7141-101) | x64 | none: GitHub's standard x64 Windows runners run Windows Server | a recorded manual run per release on the newest feature update; the older one (25H2 on 2026-12-09) stays untested on x64, and the release notes say so (REQ-BLD-085) |
| Windows | 11, as above | arm64 | `windows-11-arm` (25H2, build 26200) | CI for 25H2; a recorded manual run per release for 26H2 |
| Ubuntu | 26.04 LTS | x64 | `ubuntu-26.04` | CI |
| Ubuntu | 26.04 LTS | arm64 | `ubuntu-26.04-arm` | CI |
| Ubuntu | 24.04 LTS | x64 | `ubuntu-24.04` | CI |
| Ubuntu | 24.04 LTS | arm64 | `ubuntu-24.04-arm` | CI |

Facts behind the table, read on 2026-12-09 by mission be58-1:

- Apple calls macOS 27 Golden Gate "the latest major version of the Mac
  operating system" and says: "If you have a Mac with Apple silicon, you
  can upgrade to macOS 27" (support.apple.com, article 127255). macOS 26
  was the last release for Intel Macs, so macOS is arm64 only.
- Microsoft lists Windows 11 26H2 (2026-09-29) as the current feature
  update, serviced to 2028-10-10 for Home and Pro, and 25H2 as serviced to
  2027-10-12 (Windows 11 release information). Windows 11 runs on x64 and
  Arm.
- Canonical's release-cycle page (ubuntu.com/about/release-cycle) ends
  standard support for 24.04 LTS in May 2029; the Ubuntu wiki's Releases
  page says June 2029. 26.04 LTS (April 2026) is the newest LTS. 22.04
  LTS, whose standard support ends in May 2027 (June 2027 on the wiki),
  left the platforms with D7141-085.
- Electron 45 supports macOS 13 and later and Windows 10 and later, x64
  and arm64, and Linux distributions "in versions that are still supported
  by both Chromium and the distro maker" (its README at v45.6.2), so every
  row is within Electron's support.
- GitHub's standard runners, free on public repositories, include
  `xcode-27`, `windows-11-arm` and `ubuntu-24.04-arm`; none runs Windows
  11 on x64 (GitHub-hosted runners reference). The runner images' own
  readmes give `xcode-27` as "macOS 27.0.1" and `windows-11-arm` as build
  26200, which is 25H2 (design review be58-5, re-read 2026-12-09).
- The runner-images README's "Available Images" table lists Ubuntu 26.04
  as `ubuntu-latest` or `ubuntu-26.04` (x64) and `ubuntu-26.04-arm`
  (arm64), and the `-latest` label marks a GA image (read by mission
  7141-51 on 2026-12-09, github.com/actions/runner-images).

D7141-085 settles two of the readings v1.1 flagged: the latest macOS is
macOS 27, on Apple silicon only, so macOS 26 and Intel Macs are
unsupported; and Ubuntu is 26.04 and 24.04, with 22.04 dropped. D7141-101
settles the third: "Windows 11" means the two newest Windows 11 feature
updates, x64 and arm64, so when Microsoft ships a new feature update, the
older of the two leaves the platforms. It replaces v1.4's reading, every
feature update Microsoft services.

### Code owners

`*` belongs to the maintainers. Tier-3 paths get their own lines, for
notification: hashing, manifest, store, dedup and adapter code in
`packages/core/src/`, `apps/desktop/src/main/` and `apps/desktop/src/preload/`,
`tools/agent-hooks/`, `fixtures/`, `.github/`, `.gitignore` and
`.gitattributes`. The list lives in `agents/risk-tiers.json` (REQ-BLD-070);
this is its first content.

### macOS metadata files

macOS writes `.DS_Store` into every folder Finder opens, and AppleDouble
`._<name>` files beside files copied to a volume without extended
attributes. On 2026-12-13, untracked `.DS_Store` files in two fixture
`input/` folders of the main checkout entered the trees the Antigravity
adapter tests build, so ten tests failed, `npm run check` failed and every
`lefthook` pre-push from that checkout stopped. The commander's D65ce-036
answers it: git, npm, CI and the repository's tools ignore both everywhere.

- **git.** `.gitignore` lists `.DS_Store` and `._*`; a pattern without a
  slash matches at every depth, so both stay untracked in every checkout,
  whether or not a machine has a global excludes file (REQ-BLD-180).
  aitools manages each machine's global excludes file (D65ce-036).
- **CI.** The unit test of REQ-BLD-181's check runs it over the
  repository in `npm run check`, so a forced add fails locally, at
  `lefthook` pre-push and in the `check` job, naming the path and the
  `git rm --cached` that removes it.
- **npm.** npm's packer leaves both names out of every package by
  default, and REQ-BLD-182 holds that for every workspace and names the
  fix, so the CLI's npm package (REQ-BLD-082) needs no `.npmignore` entry.
- **Tools and tests.** `tools/repo-check/src/macos-metadata.ts` holds the
  one predicate the directory walkers of the repository tools use
  (REQ-BLD-184); the fixture generators import it by relative path, as
  their oracle test imports `tools/repo-check/src/oracle-runner.ts`
  (REQ-BLD-183). A walker whose own filter already admits no name
  starting with `.` (a `^\d{4}-` pattern, directories only) keeps that
  filter, and a guard test holds it. Biome's `files.includes` and
  markdownlint's `ignores` name both patterns, since neither is set to
  read `.gitignore`; Node's test runner globs and the TypeScript compiler
  skip dot-files already (REQ-BLD-185). A walker that reads only a
  temporary directory its own test made needs no change. A walker in a
  file another mission owns gets the same one-line skip, with its
  REQ-BLD-184 test, from that owner; until the last one lands, the
  REQ-BLD-184 feature in `docs/features.json` stays `failing` and names
  each walker left, its owner and its target version, and
  `features:check` counts it among the failing features (D40ff-008).
  Product tests under `packages/` and `apps/` that select repository files
  by suffix get the same skip from their owners; REQ-BLD-185 covers the
  test runner's own file selection.
- **Other macOS files.** `.Spotlight-V100/`, `.Trashes/`, `.fseventsd/`
  and `.AppleDouble/` sit only at a volume's root or on network shares,
  and no tool here has met one; they join the list when a test shows one
  breaks a tool.

### Changes other documents need

Made with v1.1 (mission 7141-38, review after): RFC-0001 v1.7
(REQ-CLI-008; the Biome evaluation's proposals 4 and 5; the approved
stack; content rendering, D7141-072; RFC-0010's network exception;
REQ-STO-004 and 005 follow this RFC), RFC-0004 v1.6 (REQ-SEC-151's
security-fix exception, D7141-070; its threat table maps this RFC's,
RFC-0009's and RFC-0010's security requirements), RFC-0007 v1.2
(D7141-065, D7141-077), agentic development v1.6 and methodology v0.7
(the build hash). RFC-0000 now incorporates the
[former amendments](#amendments-to-rfc-0000).

Made since by mission 7141-44 (on `main`): RFC-0002 v1.7 to v1.9 (the
library's file names, gap G19 of audit 7141-34; the line-hash recipe in
standard-library Python), RFC-0005 v1.2 (REQ-HRN-016's exemption for the
release tool's `CHANGELOG.md`, "Bot pull requests") and RFC-0010 v1.2
(Linux packages are `.deb` only, D7141-059).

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

Made since by the session commander: RFC-0004 v1.8 maps REQ-BLD-087,
088, 091 and 093 (T13), REQ-BLD-089 (T2 and T13) and REQ-BLD-090 and 092
(T15); mission 7141-49 wrote the Node and Python records (on `main`
since root commit `d505f5d`).

Made by mission 7141-53 (on `main` since root commit `d505f5d`), from
7141-45's branch:
`ci.yml` gates pull requests on Linux only, its `test` on `ubuntu-24.04`
and `ubuntu-26.04`; `platforms.yml` runs `test` on `xcode-27` and
`windows-2025`, with `report-failure` (D7141-085, D7141-095);
`.github/dependabot.yml` asks for daily updates with a 30-day cooldown
(D7141-094); `.node-version`, `.python-version` and
`.github/bot-authors.json` exist; the Actions record's "Status" line
records the approval by exception (D7141-093); AGENTS.md step 4 and the
README's supported-platform table follow D7141-085 and D7141-095.

Made by mission 7141-54-followups with v1.5: RFC-0001 v1.11 (REQ-CLI-006
names the `tool-pins.json` floor) and RFC-0004 v1.11 (T13 maps
REQ-BLD-010, 094 and 096).

Made by mission 7141-58-rfc8-followup with v1.7: RFC-0004 v1.12 (T13
maps REQ-BLD-068, T14 maps 095); AGENTS.md (agents configure the GitHub
MCP server as `github`); README.md (Windows 11 25H2 on x64 stays
untested); the header comment of `ci.yml` (which jobs belong to
`platforms.yml`); the zizmor record's "Platforms" rows (Ubuntu 26.04 and
24.04, D7141-085).

Made by mission 7141-60-squash-merge with v1.8 (D7141-103, D7141-104):
RFC-0007 v1.3 (`attest squash-body` sets the squash commit's author,
REQ-HRN-100, and `attest check-commit` checks each commit on `main`,
REQ-HRN-101); RFC-0004 v1.13 (T24 maps REQ-HRN-100 and 101); the decision
log (D7141-103, D7141-104), the design principles (P18) and the progress
log; AGENTS.md, CONTRIBUTING.md and agentic development (pull requests
merge by squash, with `attest squash-body` and `attest check-commit`).
Its code pull request (#6, merged at 4be661f) added the `attest` tool and
the `trailers` job's push run in `ci.yml` (RFC-0007 REQ-HRN-101,
REQ-BLD-086).

Made by mission 7141-62-rfc8-accept with v1.9: `platforms.yml`
(`report-failure` also reports a cancelled job, REQ-BLD-095); RFC-0004
v1.14 (T24 maps RFC-0007's REQ-HRN-023; T3, T12, T13 and T21 map
REQ-BLD-025, 062 and 065); the decision log (D7141-107, this
acceptance), the design principles (P12), the RFC index (Accepted), the
progress log and `docs/features.json` (this RFC's features, `failing`
until their tests pass).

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
REQ-BLD-009, 010, 030, 053, 093 and 095, with `yaml` 2.9.1 (D7141-136);
the Node setup action `.github/actions/setup-node`; `ci.yml` and
`platforms.yml`, which set up Node through it, install gitleaks,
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
positives; RFI 305f-5); and
[codeql-action.md](../docs/engineering/tool-evaluations/codeql-action.md)
(RFC-0008 v1.17 and REQ-SEC-160 citations, and pull request #51's
workflow and triage).

Made by mission 40ff-11-rfc7-8-merge with v1.19 (D40ff-001 to 004,
D40ff-006, D40ff-008 to 010): [RFC-0007](0007-agent-attestation.md) v1.4
(REQ-HRN-102 superseding REQ-HRN-101 for Option B multi-paragraph squash
checking, App-login PR-author fallback and failure recovery; REQ-HRN-103
Antigravity adapter; REQ-HRN-104 PR metadata provenance; `jose@nobul.tech`)
and [AGENTS.md](../AGENTS.md) (`.agents/`, reference note for
`agentic-development.md`, `compliance-verifier.md`, `Depends on:` and full
session ID, web/app merge paths, `jose@nobul.tech`).

Made by mission 104d-2-rfc8-rfc10 (with orchestrator
717a-2-decisions-allow-rules) in v1.20 (D717a-001 to D717a-005):
[RFC-0010](0010-updates.md) v1.8 ("Verification beyond TLS" cites
REQ-BLD-116 in place of superseded REQ-BLD-073; "Signing keys" cites
RFC-0004 REQ-SEC-155 and 164), alongside the paired session 717a updates
in the same pull request to [docs/decisions.md](../docs/decisions.md),
[docs/design-principles.md](../docs/design-principles.md) v1.37,
[RFC-0005](0005-agent-harness.md) v1.10 (REQ-HRN-282 to 284),
[RFC-0004](0004-threat-model.md) v1.22 (T13, T14, T16, T24 and T26,
closing the v1.16 and v1.19 threat-table mapping follow-ups),
[RFC-0014](0014-harness-evaluation.md) v1.4,
`docs/engineering/credential-deny-rules.md` v1.6, `.claude/settings.json`,
`.cursor/cli.json`, `docs/features.json` (`F-BLD-073`),
`tools/repo-check/src/harness-permissions.ts` and
`tools/repo-check/test/harness-permissions.test.ts` (REQ-HRN-282 and
REQ-BLD-116's checked-in harness-settings check).

Made in pull request #25 (`589619f`):
`fixtures/synthetic/generators/tsconfig.json` extending
`tsconfig.base.json` (REQ-BLD-016) and the Python-oracle test moved from
`test/claude-code.test.ts` to
`fixtures/synthetic/generators/test/integration/oracle.test.ts`
(REQ-BLD-078).

Made by mission 717a-8-macos-signing in v1.21 (D7141-153, D7141-156):
[RFC-0010](0010-updates.md) v1.9 ("Motivation", "Install routes",
"Verification beyond TLS", "Signing keys", "Versions", "Alternatives" and
"Changes other documents need" updated for local macOS signing via
`npm run release:sign` and D717a-005 target versions) and
[RFC-0004](0004-threat-model.md) v1.23 (REQ-SEC-165 superseding
REQ-SEC-162; T13, T16 and T21 updated to map REQ-BLD-117 to 127 in place
of superseded REQ-BLD-065 and 096 and restate residual risks for local
Mac signing).

Made by mission 717a-26-unified-rfc-amendments-and-decisions in v1.22
(D717a-012 to 017): [docs/decisions.md](../docs/decisions.md) v1.47,
[docs/design-principles.md](../docs/design-principles.md) v1.39,
[AGENTS.md](../AGENTS.md), [RFC-0004](0004-threat-model.md) v1.24
(REQ-SEC-166 superseding 151; T13 and T14 updated),
[RFC-0007](0007-agent-attestation.md) v1.5 (`/merge`-only `merge.yml`),
[RFC-0014](0014-harness-evaluation.md) v1.6 (REQ-HRN-150 Plan B toggle and
REQ-HRN-151 `pins.yml` >48h schedule check), and sync updates in RFC-0001,
0005, 0012 and 0015.

Made by mission 65ce-29-environment-proof-tag in v1.25 (D65ce-039,
D65ce-041): [RFC-0000](0000-rfc-process.md) v1.1 ("Proof tags"),
[the RFC template](TEMPLATE.md) (`[environment]` beside the tag),
`agents/rules/rfcs.md` (invariant RFC-8), `agents/prompts/rfc-writer.md`,
[agentic development](../docs/engineering/agentic-development.md) v1.21
(section A's requirements row and section C's feature-list row) and
`docs/features.json` (`F-BLD-043` lists REQ-BLD-200 and 201).

Made by mission 65ce-27-wave-5f-6-forge in v1.27 (D65ce-018, D65ce-036):
[RFC-0004](0004-threat-model.md) v1.26 (REQ-SEC-199 superseding
REQ-SEC-166; T13 maps REQ-SEC-199 and REQ-BLD-190, 191 and 194), the
[Forge record](../docs/engineering/tool-evaluations/electron-forge.md)
v1.2 ("D65ce-018 install"), `agents/rules/build.md` and
`agents/hard-rules.json` (`BLD-1` and `HR-7` check REQ-SEC-199), and
`docs/features.json`.

Made by missions 65ce-31-test-isolation and 2882-56-isolation in v1.29
(D65ce-043, D65ce-051):
[RFC-0005](0005-agent-harness.md) v1.20 (REQ-HRN-306 and 307),
[AGENTS.md](../AGENTS.md) (the `npm run check` and `npm test` rows of
"Commands"), the tests area rule `agents/rules/tests.md` (invariant
`TST-6`) and `docs/features.json` (`F-BLD-210` lists REQ-BLD-210 to 218
and RFC-0005 REQ-HRN-306 and 307, `failing` pending the proof below).

Mission 65ce-30 added the
[proof-tag check](../agents/prompts/compliance-verifier.md#verify-in-this-order)
to the compliance review (S7).

Still needed (v0.0 unless marked v0.1/v0.2 below; D717a-005):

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
- macOS metadata files (v0.1, D65ce-036): the REQ-BLD-184 skip and test in
  `tools/repo-check/src/tool-pins.ts` (mission 65ce-23, after mission
  65ce-27's Forge pull request merges) and `tools/repo-check/src/workflows.ts`
  (mission 65ce-24), which turn `F-BLD-184` `passing`; the same skip in
  the `apps/desktop` tests that select repository files by suffix
  (mission 65ce-24); folder ingest in [RFC-0003](0003-ingest-adapters.md)
  (D65ce-037, mission 65ce-25); and each machine's global excludes file
  in aitools (nobul-tech/aitools#253).
- [RFC-0012](0012-search.md) (v0.1, D717a-005): update REQ-SRC-118, 173
  and 174 and its Test plan row from superseded REQ-BLD-065 to
  REQ-BLD-118, 121, 124, 125 and 127.
- `docs/features.json` (`F-BLD-061`, v0.1, D717a-005): replace superseded
  REQ-BLD-065 and 096 with REQ-BLD-117 to 127 when `release.yml` and
  `npm run release:sign` are implemented.
- Release signing and two-stage workflow scaffolding (v0.1, D717a-005):
  `.github/release-config.json`, `tools/ci/src/release-sign.ts`
  (`npm run release:sign`, REQ-BLD-118, 122 to 126), two-stage
  `.github/workflows/release.yml` (REQ-BLD-117, 120, 121, 127) and the
  `tools/repo-check` workflow/action guard (REQ-BLD-119).
- [RFC-0004](0004-threat-model.md) (v0.1, D717a-005): reconcile REQ-SEC-160
  for maintainer-gated `main`-checkout merge jobs on fork pull requests
  (T13, T14, T16, T24 and T26 already map REQ-BLD-111 to 116, RFC-0007
  REQ-HRN-102 to 104, the four issue-writing jobs and the `mutation` and
  `harness-eval` artifact/cache residual risks as of v1.22).
- Remaining Phase 3 items for v1.19, v1.22 and RFC-0007 v1.4 (Option B
  `attest`, `ci.yml`'s `trailers` `pull-requests: read`, `agy.ts`,
  `.github/PULL_REQUEST_TEMPLATE.md`, `ci:pr-provenance`, `pr.yml`'s
  `pr-provenance` job, `ci:merge`, `merge.yml` and `viewsesh-bot[bot]` in
  `.github/bot-authors.json` are on `main`): live probe of
  `/collaborators/{actor}/permission` under `GITHUB_TOKEN`, updating
  `merge.yml` and `ci:merge` to `/merge`-only (REQ-BLD-134 to 136,
  D717a-012, D717a-015), implementing REQ-BLD-128 to 133, and updating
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
- [RFC-0014](0014-harness-evaluation.md): the check of `gates.yml`'s
  schedule (Unresolved questions); v1.2 (pull request #45) already names
  `harness:status`'s `--issues` and `--release <tag>` modes
  (REQ-HRN-208, 249).
- Follow-ups that need a requirement, targeted for v0.1 in a later
  amendment of this RFC:
  - F1, `report-failure`'s issue body. REQ-BLD-095 asks only that it name
    the run, its event and the commit, and its test checks only those, so
    the action, owner and due date this version adds are design text.
    Suggested: a new REQ-BLD requirement that supersedes REQ-BLD-095 and
    adds the three fields, with REQ-BLD-095's test row extended to read
    them from the generated body; or none, if RFC-0014's `harness:status`
    derives the owner and due date from the fixed title and the issue's
    opening date, as REQ-HRN-238's due-date rule allows.
  - F2, least privilege of the new jobs. No requirement covers
    `gate-review`'s permissions and `main`-only condition or
    `harness-review`'s permissions (REQ-BLD-095 covers `platforms.yml`,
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
  [RFC-0005](0005-agent-harness.md) REQ-HRN-282 and `tools/repo-check`'s
  zero-release-deny check landed with v1.20).
- `ci.yml` and `platforms.yml`: their other jobs (`check`, the
  platform-matrix jobs, `e2e`, `package`, `bootstrap` and `file-tree`)
  arrive with the scripts they run, the `floor` job setting up its floor
  release with the same SHA-256 check (REQ-BLD-013); `pins.yml` arrives
  with the App (v0.0; floor v0.1; v0.2 App split & `gh attestation verify`).

### Not in this RFC

- Supply-chain requirements: [RFC-0004](0004-threat-model.md) REQ-SEC-152
  to 154, 160, 161, 165 and 166.
- Agent hooks, git hooks, Markdown lint and the agent-file generator:
  [RFC-0005](0005-agent-harness.md).
- Tests and evaluations of the agent harness:
  [RFC-0014](0014-harness-evaluation.md).
- Commit trailers, the squash commit's message and author, and the
  post-merge check: [RFC-0007](0007-agent-attestation.md).
- The updater: [RFC-0010](0010-updates.md) (D7141-061).
- Governance files (`GOVERNANCE.md`, `SUPPORT.md`, `CITATION.cff`),
  Scorecard and coverage (v0.1), and the docs site (v0.2): separate
  changes (D717a-005).

## Alternatives

- A repository per component or per OS (`viewsesh-core`, `viewsesh-cli`,
  `viewsesh-osxapp`, `viewsesh-winapp`): rejected (D7141-057); one change
  often spans core and app, RFC-0005's tooling is tested with the product,
  versions would need cross-repository pins, and Electron builds every OS
  from one codebase, so per-OS repositories would hold copies of one app.
- Bazel: rejected (D7141-057). It adds a second build language (Starlark)
  and a toolchain of its own on three OSes, while npm comes with Node, Node
  runs the TypeScript tools directly (D7141-035), and three product
  workspaces need no build graph or remote cache. The npm lock-in is
  small: workspaces and the lockfile are standard, and each contract
  script names a behaviour, not a tool, so another package manager or
  build tool replaces the runner, not the contract.
- Turborepo or Nx: rejected for now, like Bazel; a build tool beyond npm
  is adopted only when build times show the need (D7141-057). Revisit if
  CI takes more than 10 minutes.
- pnpm workspaces: rejected; GitHub's dependency graph does not read the
  default pnpm 12 lockfile of projects that pin a pnpm version, so
  Dependabot alerts stop (7141-5 C7).
- Go, Rust or Python for the CLI or the tools: rejected (D7141-058); a
  second language for the same code, while Node runs TypeScript on all
  three OSes.
- Python packages for the test oracles: rejected (D7141-058); the standard
  library runs on every OS with nothing to install or evaluate.
- macOS x64 artifacts: dropped with D7141-059's platforms; macOS 27 runs
  only on Apple silicon.
- A version per workspace (Changesets): rejected; one product, one version
  on the band and in the custody log.
- `.node-version` naming only a major: rejected; two runs of one commit
  could use different bundled SQLite releases.
- Build date from the wall clock: rejected; two builds of one commit would
  differ.
- Committed must-fail fixtures: rejected; they would fail the checks they
  exist to test.
- Check logic written into workflows: rejected; local runs, agent hooks
  and CI must run the same checks (section E of
  [agentic development](../docs/engineering/agentic-development.md)).
- Repository settings changed by hand in the web UI: rejected after
  bring-up; they could not be reviewed or reproduced.
- macOS Developer ID signing and notarization in GitHub Actions with
  exported certificates and API keys as `release` secrets: rejected
  (D7141-153, D7141-156); both credentials already live in the commander's
  login keychain and every release already runs a local step to sign the
  update manifest (RFC-0010 REQ-SEC-311), so combining both in one local
  command (`npm run release:sign`) keeps Apple credentials off GitHub
  without adding a manual step.
- A recorded evidence file as proof of an `[environment]` requirement
  ([note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md),
  E2): rejected for `features:check`; a file shows one run, while a test
  runs again after each change. A pull request records its run in the
  code's real environment in its body instead (D65ce-038).
- A new `test/environment/` tier (note 65ce-16, E2): rejected for now; the
  `e2e/` tier and the platform-skip helper already place each environment
  test where its environment is (REQ-BLD-031, 080), and the name marks its
  kind.

## Security and privacy

- No transcript reaches a build or CI run: the corpus tier refuses to run
  in CI and no workflow names a corpus (REQ-BLD-033, 035); fixtures are
  synthetic (D7141-010); the corpus guard runs first (RFC-0005).
- Workflows run with least privilege and pinned Actions (REQ-SEC-152, 160), and
  contributor-controlled text reaches a step only through the environment
  or the event file (REQ-BLD-053).
- Pull requests wait only on Linux checks (D7141-095), so a change that
  breaks only macOS, Windows or an arm64 runner can reach `main`;
  `platforms.yml` finds it after the merge and opens an issue
  (REQ-BLD-095), and no release is published until every artifact passes
  its smoke runner (REQ-BLD-062).
- Five jobs write issues: `report-failure`, `gate-review`, the planned
  `maintenance` (RFC-0016 REQ-DLV-050), `harness-status` and
  `harness-review`. Each is the only job in its workflow with
  `issues: write`, except the two in `gates.yml`; none runs a harness, and
  the [CI workflow rules](#ci-workflows) restrict evidence in each body
  and specify actions, owners and applicable deadlines (D7141-029,
  D65ce-048, D65ce-055).
  The agent under test in `harness-eval` cannot write an issue. Residual
  risk: `harness-status` writes outcome issues from the artifact
  `harness-eval` uploads, and `harness-eval` compares against the cache
  it restores, both made in the job that runs that unsandboxed agent
  (D7141-052), so the agent could change the figures behind an issue,
  though not the issue itself (RFC-0004 T14 and T26).
- Install scripts run only for listed packages (REQ-BLD-015), new versions
  wait out REQ-SEC-199's age rule locally (`.npmrc`) and in Dependabot
  (REQ-BLD-129), and no Python package is installed at all (REQ-BLD-077).
  `--min-release-age=0` lifts the local rule for a whole install, so the
  `dependency-gate` job checks every version a lockfile adds or changes,
  transitive ones included (REQ-BLD-194, D717a-014), and every toolchain pin
  (REQ-BLD-131, D7141-080). An Action's age is its release's publication,
  never its commit's date, which the commit's author writes. Release
  binaries arrive only through `ci:fetch-tool`, checked against pinned
  hashes (REQ-BLD-091).
- Every fuse of a release build is named in its configuration, and a fuse
  a new Electron adds fails packaging until it is (REQ-BLD-089).
- The secret scan reads each merge commit's changes against its first
  parent and every tracked file (REQ-BLD-090), so a secret written while
  resolving a merge does not escape it; it skips ignored files, so a
  developer's local library and scratch files never reach its output.
- Agent commits keep `info@nobul.tech`; `jose@nobul.tech` is the
  commander's viewsesh and merging address and may be logged; a person's
  own signed-off commits carry that person's address, a bot's commits its
  own identity, and every personal address other than `jose@nobul.tech`
  stays out of tracked files (REQ-BLD-055, 111, 112; D7141-022, D7141-065,
  D7141-077, D40ff-004). The squash commit of an agent pull request is
  authored under `jose@nobul.tech` for direct CLI or web merges
  (D7141-104, D40ff-004) or defaults to the pull request author under
  `.github/workflows/merge.yml` (D40ff-009); after the merge, the
  `trailers` push run (with read-only `contents: read` and
  `pull-requests: read`) verifies Option B trailer paragraphs and checks
  that GitHub resolves the commit's author to the pushing account or,
  under a `"merge_app": true` GitHub App login, to the merged pull
  request's author (RFC-0007 REQ-HRN-102; D7141-103, D7141-104, D40ff-002,
  D40ff-009).
- `.github/workflows/merge.yml` runs only on `/merge` via
  `issue_comment` without ever checking out pull request code (`ref: main`
  only, `persist-credentials: false`, RFC-0004 REQ-SEC-161), reads every
  untrusted event field only via `$GITHUB_EVENT_PATH` or `env:`
  (REQ-BLD-053), isolates untrusted triggers inside the read-only,
  secret-free `authorize` job (`contents: read`, `pull-requests: read`,
  `checks: read`, `statuses: read`, preserving REQ-SEC-160), mounts the
  GitHub App secret only in the downstream `merge` job after `authorize`
  verifies maintainer permission and live `main` required checks, never
  holds `issues: write`, verifies `squash.head === head_sha` and pins `sha`
  on the REST merge call against TOCTOU head-swap races, and stays inactive
  until App setup (REQ-BLD-134 to 136; only `pins.yml` holds
  `workflows: write`, D40ff-009, D717a-012, D717a-015). Residual risk: a
  compromised maintainer account or GitHub App private key can trigger merges
  through `merge.yml`, the same trust boundary as direct merge rights
  (RFC-0004 T14).
- The build identity holds no host name, user name or path, because it is
  shown in screenshots and written into exports and the custody log
  (REQ-BLD-025).
- Builds and CI use the network; the product's one network access is
  fetching its own updates from GitHub Releases (D7141-061, RFC-0010).
- Unsigned artifacts (D7141-012; macOS builds can be signed, D7141-090)
  can be swapped by anyone who controls the download path; `SHA256SUMS`
  and the attestations are the check (REQ-BLD-066). The SBOMs list npm
  packages but not the binaries inside Electron (RFC-0004 T13). The npm
  package carries a provenance attestation (REQ-BLD-083).
- The maintainer approves each release (REQ-BLD-064) and runs
  `npm run release:sign -- <tag>` on his Mac to sign, notarize and staple
  macOS artifacts and sign the update manifest (REQ-BLD-118, 122 to 126,
  RFC-0010 REQ-SEC-311; D7141-153, D7141-156), with no Apple signing
  credential in GitHub secrets (REQ-BLD-119); `repo:settings`
  needs an administrator's token, may be run locally by agents or the
  maintainer (D717a-004), and never runs in CI. Restrictive controls over
  release and repository administration live server-side in rulesets, the
  `release` protected environment and least-privilege identity/token RBAC
  (REQ-BLD-056, 064, 116; D717a-002), while checked-in harness allow
  rules live in [RFC-0005](0005-agent-harness.md) REQ-HRN-080 across
  every supported harness (D717a-003). Residual risk: while agents act
  with the maintainer's GitHub rights (D7141-084) and merge with 0
  approvals (D7141-062), an agent or a stolen maintainer token holds
  administrator, environment and deployment-approval rights until agents
  move to a dedicated least-privilege token without those permissions
  ("Branches and merging"), though a stolen GitHub token alone can
  neither sign an update manifest nor produce a Developer ID signed macOS
  artifact. Conversely, the maintainer's Mac holds both the Apple
  keychain credentials (Developer ID and `viewsesh-notary`) and the
  Ed25519 manifest key, so compromise of that machine (or an unsandboxed
  local process reaching those credentials when the keychain is unlocked)
  is the signing boundary ([RFC-0004](0004-threat-model.md) T13, T16,
  T21).
- The security requirements here (REQ-BLD-010, 015, 025, 033, 035, 053,
  055, 056, 062, 064, 066, 077, 083, 089 to 092, 095, 103, 111, 112, 116 to
  127, 129 to 136; superseded IDs replaced) are outside RFC-0004 REQ-SEC-150's
  cross-check, which covers `REQ-SEC` IDs; RFC-0004's threat table maps
  them all across T2, T3, T12 to T16, T21 and T24 (087 to 093 since v1.8,
  010 and 094 since v1.11, 068 and 095 since v1.12, 025 and 062 since
  v1.14, 103 in T13, 111 to 116 in T13, T14, T16 and T24 since v1.22, and
  117 to 127 in v1.23 and 129 to 136 in T13 and T14 since v1.24).

## Test plan

Unit tests in `tools/repo-check` read the committed files and generate
their must-fail fixtures, including small git repositories, in a temporary
directory; none uses the network. The workflow and Dependabot checks
parse YAML with `yaml` 2.9.1 (D7141-136); the rulesets are JSON.

| Layer | Proves |
| --- | --- |
| Unit over generated repositories: workspace globs; a tracked `yarn.lock` and a workspace lockfile each fail; a forbidden edge and a cycle each fail with the edge named; a non-private workspace fails; a file added to `scripts/` fails | REQ-BLD-001 to 005 |
| CI: `npm ci` on a clean runner installs every workspace | REQ-BLD-001 |
| `check` job on Windows: every fixture's SHA-256 equals its manifest value; a text file checked out there has no CR byte | REQ-BLD-006, 007 |
| Unit: a workspace named other than `@viewsesh/<directory name>`, and two workspaces with one directory name, each fail | REQ-BLD-074 |
| Packaging test per OS: the artifact's product name, app ID (macOS `Info.plist`, Windows AppUserModelID, Linux desktop file) and user-data directory equal the core module's constants; a lint rule finds the app ID and the user-data name in no other file of the packager and CLI configuration | REQ-BLD-075 |
| Unit over a generated tree: a `.go` file, a `.rs` file, a `.sh` file outside the bootstrap pair, a `.js` file off the allow-list, a file with a `#!` line and a `.py` file outside `test/oracles/` each fail; the allowed files pass, an oracle under `fixtures/synthetic/generators/test/oracles/` and a launcher template on the allow-list included; a Python file that imports a module outside the standard library of the `.python-version` release fails, and one that imports a sibling oracle module passes | REQ-BLD-076, 077 |
| Workflow check: the `test` job sets up the `.python-version` Python on all three OSes; unit: the oracle runner starts Python with `-I`, and fails naming the release when no interpreter of that minor version is found | REQ-BLD-078 |
| Workflow check: `check` and `test` run over every workspace and the fixture generators on Linux in `ci.yml` for pull requests and pushes to `main`, and on macOS and Windows in `platforms.yml` for pushes to `main` and nightly; unit: a test skipped on a bare `process.platform` condition fails, and one skipped through the helper passes with its OS and reason in the report | REQ-BLD-079, 080 |
| Unit over generated pull requests: a dependency whose record lacks a "Platforms" section, or whose section omits an OS, fails `dependency-gate` | REQ-BLD-081 |
| Unit: `.node-version` and `packageManager` are exact releases; workflow check: every Node job but `bootstrap` downloads the official Node archive of `.node-version`'s release and checks its SHA-256 against `tool-pins.json`, installs the `packageManager` npm, then checks that `npm --version` prints that release on each OS, and installs Node no other way; a generated archive with one changed byte fails the setup step; the `floor` job switches to the `tool-pins.json` floor release only after `npm ci`; the `electron` job's test steps run under Electron, checked by a test that fails unless `process.versions.electron` is the pinned release; the `floor` job's floor release comes the same way, checked against its `tool-pins.json` SHA-256 | REQ-BLD-008, 009, 010, 013 |
| Unit: each workspace's `engines.node`, core's and CLI's equal to `>=` the `tool-pins.json` floor; a range in any of the four dependency fields fails | REQ-BLD-011, 012, 014 |
| A generated package with an install script outside `allowScripts`: `npm ci` fails; on the macOS runner, `npm ci` of the real lockfile passes with the `fsevents` entry | REQ-BLD-015 |
| Unit over recorded full packuments, advisories and lockfile diffs: `<30d` direct or unapproved transitive (D717a-014) or unlisted `approvedPackages` entry exits 1 with eligibility UTC and remedy; `<30d` patch/minor of an approved package passes only with same major, SLSA/OIDC `trustedPublisher` or prior `maintainers` overlap, and non-withdrawn GHSA, repo-GHSA, OSV or release notes; API error retries 3x then exits 2 fail closed; the version-scoped exception is REQ-BLD-190's row | REQ-BLD-194 |
| Unit over generated lockfile diffs and packuments, some recorded from registry.npmjs.org: a `<30d` transitive and a `<30d` direct version that a version-scoped entry lists pass; a `<30d` version it does not list, or any `<30d` version when the entry lists none, exits 1 naming the package, the version, both UTC timestamps, the listed versions and the remedy, even when an advisory would meet D7141-070; a `>=30d` version it does not list passes | REQ-BLD-190 |
| Unit over generated `.github/tool-pins.json` files: a record-path value and a version-scoped object pass; an object with a missing or unsafe `record`, an empty or non-exact `versions`, a `reason` that is no decision ID, or an extra field each exit non-zero naming the key and the field | REQ-BLD-191 |
| Unit over generated PRs per "Toolchain pins" row: peeled Action tag Release `published_at` (untagged fails), `codeql-action` `src/defaults.json` `bundleVersion` `max(action, bundle)`, `zizmor-action` `support/locks/` compatibility, Node `max(index.json, published_at)`, Python `max(tagger, python.org)`, npm `time`, CLI `published_at` and `tool-pins.json` record map; `<30d` or unmapped exits 1 with remedy; API error retries 3x then exits 2 | REQ-BLD-131 |
| Unit over generated workflows, version files and `.github/tool-pins.json`: single machine source covering `approvedPackages`, Node 26/floor 24 (5 platforms + `sqlite`), Python 3.15, npm, atomic `zizmor` Action SHA + `with.version`, `codeql` bundle, and 5-platform `gh`/`gitleaks`/`actionlint` with archive `path` templates; any mismatch or missing field exits non-zero naming key and file; human `.md` records stay unedited by `ci:pin-bump` | REQ-BLD-132 |
| Unit with recorded feeds and injected clock: daily `ci:pin-bump` moves eligible pins (Node via `max(index.json, published_at)` + `deps/sqlite/sqlite3.h`, Python via `python.org` + `actions/python-versions`, CLI via `asset.digest` + `*_checksums.txt`, atomic `zizmor-action` SHA + `with.version`), leaves `models.json` untouched (D7141-117) and edits zero `.md` files (D717a-013), uses `viewsesh-bot` (`contents`/`pull-requests`/`workflows: write`, D717a-015); unset App secrets exits 0 with pending summary; lagging `python-versions` skips cleanly; checksum mismatch or HTTP 403 fails closed | REQ-BLD-133 |
| Unit with a local test server and a generated `tool-pins.json`: the pinned binary for the runner's OS and architecture is fetched and kept; one whose SHA-256 differs makes `ci:fetch-tool` exit non-zero with no file left at the destination; a tool or platform the file lacks exits non-zero | REQ-BLD-091 |
| Unit over generated `.node-version`, `.python-version` and `tool-pins.json` files: the expected Node is the `.node-version` release, or with `--floor` the floor, and the expected SQLite the one the pins record for it; a different Node, SQLite or Python minor version each gives one message naming the runtime, the actual and the expected value, and a missing Python is a difference; the interpreters are tried in "Toolchain"'s order; the CLI exits non-zero naming each difference, and writes the three releases to the job summary | REQ-BLD-104 |
| Generated must-fail inputs: a workspace or fixture-generator configuration that does not extend the base; a type error; an `enum` in a `tools/` file and in a generator file; a lint warning; a misformatted file, named; one test per requirement-enforcing lint rule | REQ-BLD-016 to 021 |
| Unit after `npm run build`: `dist/` holds JavaScript for core and CLI; the packaged app and a packed CLI hold no `.ts` file | REQ-BLD-022, 023 |
| Unit over generated commits: the module holds the four fields; two builds of one commit and flavour from a clean tree are equal; no host, user or path string appears; a modified file and an unignored new file each fail a release build; a lint rule finds no other source of the version or build hash in the app or the CLI | REQ-BLD-024 to 028 |
| Unit over the release packager configuration: every fuse of the pinned Electron's schema is set, with `strictlyRequireAllFuses: true`; flipping fuses on a generated binary whose fuse wire holds one more fuse fails; the packaging test reads every fuse of that schema back from the artifact with `@electron/fuses` | REQ-BLD-089 |
| Unit over the packager configuration's ignore rule: `.DS_Store` and `._*` paths at the top, inside `.vite/` and several levels down are left out, with either separator; Vite's `.vite/` output is kept. Environment test (issue #290): a packaged app built with that configuration holds no such file | REQ-BLD-192 |
| Unit over the packager configuration: every Vite build entry and every build and renderer configuration file it names exists in `apps/desktop`, and the test names any that does not | REQ-BLD-193 |
| Unit after `npm run build`: `packages/cli/dist/npm/package.json` names `viewsesh` and lists no `@viewsesh` dependency, and the package holds no `.ts` file; the packed package runs `viewsesh --help` under the floor Node release on three OSes | REQ-BLD-082 |
| Unit: each contract script runs the steps its row names; a generated workflow with a checking `run:` step that is no contract script fails, as does a binary download in a `run:` step, and each exempt step of "CI workflows" passes (the pinned zizmor Action, the `ci-ok` step) | REQ-BLD-029, 030 |
| Unit: a test file outside the tier directories fails, and one in `fixtures/synthetic/generators/test/` passes; `npm test` over a fixture with one test per tier, in a workspace and in the generators, runs exactly the unit, integration and conformance tests | REQ-BLD-031, 032 |
| Unit: `test:corpus` with `CI=true`, and with `VIEWSESH_CORPUS` unset, exits non-zero and a spy shows no corpus path opened; a generated workflow setting `VIEWSESH_CORPUS` fails | REQ-BLD-033, 034, 035 |
| Unit: `ci:check` with an injected 61 s duration writes it to the summary on every runner and emits a warning only on `ubuntu-24.04` | REQ-BLD-110 |
| Unit over the live root `package.json`: every script running `node --test` loads the test-isolation module with `--import`, and the failure message names each script that does not and the flag to add; `check`'s first step is `check:leaks -- --before` and its last `check:leaks -- --after` | REQ-BLD-210, 214 |
| Unit, spawning `node --import` of the module under an environment holding `GIT_DIR`, `git_work_tree`, `XDG_CONFIG_HOME` and the real `HOME`: the child sees no `GIT_*` variable in any case, a `HOME` it created under `os.tmpdir()` that `os.homedir()` returns, and no `XDG_*_HOME`; on every OS, the module's `applyIsolation` called with the platform `win32` and a synthetic environment points `USERPROFILE` at the given home and `APPDATA` and `LOCALAPPDATA` at its `AppData\Roaming` and `AppData\Local` (`platforms.yml`'s Windows run covers the default wiring); a grandchild the child spawns sees the same; after exit the directory is gone; with the directory made unremovable (a read-only subdirectory on macOS and Linux, a file held open on Windows) the child prints the directory, the error and the action on stderr and keeps its exit code | REQ-BLD-211, 212 |
| Unit, running `node --import <module> --test` over a generated test file under a sentinel repository's `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE`: the test's write under its own repository's `git rev-parse --git-common-dir` lands there, and the sentinel's git directory is byte-identical before and after (the `[example]` proof); environment test (issue #276): the same run started by a real `pre-push` hook in a temporary repository pushing to a local bare remote | REQ-BLD-213 |
| Unit, spawning `check:leaks` with the working directory in a generated repository and `HOME` a temporary directory (the default wiring, no overrides): `--before` then `--after` with nothing added exits 0 and removes its state file; a file added to each watched place (an untracked file, `.viewsesh-dev/`, the common git directory's top level, `agent-attestation/`, `viewsesh/`, the home's top level and each OS's viewsesh directories in it) makes `--after` exit 1 naming it and the action, with `CI` set and unset; a new git name (`ORIG_HEAD`, `index.lock`), an ignored file, `.DS_Store` and `._x` pass; a new `<UUID>.json` session file in `agent-attestation/` is reported and passes, while a test-pattern UUID fails; `--after` with no state file, or one recorded for another root, exits 2; an unreadable watched directory exits 3 naming the path, the error and the action; `--help` exits 0. Exercise each XDG home and `LOCALAPPDATA/nobul` outside the home with both application names. In both modes, Git failure outside a repository exits 3 with the directory, failure and action. Reject malformed or incomplete state without echoing its contents | REQ-BLD-215 to 217 |
| Unit, as above, with `CI` set and unset: a product log file added to `logs/` in a viewsesh directory and a file added to `work/viewsesh-sqlite-work-<id>/` in a viewsesh cache are each reported with `LEAK-X1` or `LEAK-X2` and exit 0; a file in `logs/` not named as a product log, and a product-log name in `.viewsesh-dev/`, still exit 1 | REQ-BLD-218 |
| Environment, on each supported OS, in disposable ordinary and linked SHA-1 and SHA-256 repositories. Run the npm test scripts and replay jobs. Verify private writes succeed. Try direct and descendant writes to existing files, entries, refs, objects and the index, including transient writes and UUID-shaped additions. Check denial, unchanged state, failure, paths and action. Repeat with an independent writer to verify attribution. | REQ-BLD-219 |
| Unit over generated RFCs, tests and features: an unknown ID in a test name; an ID in two tables; an ID outside its RFC's range; a stale `docs/traceability.md` with `--check`; an untested requirement of an Implemented RFC and of a `passing` feature each fail; one of an Accepted RFC is listed and passes; a superseded requirement with no test passes and is not listed, in an Accepted RFC, in an Implemented RFC and in a `passing` feature; a requirement whose only test is in the fixture generators counts as tested | REQ-BLD-037 to 042 |
| Unit over generated git histories and pull request event files: a test failing by assertion at its first commit and passing at the head passes `red-first`, writes commits to job summary, and posts a comment only when token holds `pull-requests: write` (omitting comment on fork PRs, REQ-SEC-160; summary I/O fails, comment API logs warning, D717a-016); an import error or passing-first test fails unless listed; a test that went red, then green, then lost an assertion fails `test-integrity`, as do edited base tests, removed assertions and added `.skip` unless listed | REQ-BLD-043, 045 to 047, 128 |
| Unit: a removed feature and changed test paths each fail `features-diff` unless listed; a `passing` feature with a missing test fails `features:check` | REQ-BLD-048, 049 |
| Unit over generated test files: `scanTestFile` gives `property` for a name whose text after its IDs begins `property:` (with and without a comma or colon after the IDs, and for each of several leading IDs) and `example` for every other name, including one that only mentions the word property later; `docs/traceability.md` generated over a fixture is unchanged by the field | REQ-BLD-137 |
| Unit over generated RFCs, tests and features: a `passing` feature whose `[property]` requirement has only example tests in its listed files, or a property test only in a file it does not list, fails `features:check` naming the feature, requirement, tag and fix, and passes once a listed file holds a property test; an `[example]` requirement named by no listed test, a requirement without a proof tag and one no RFC defines each fail naming feature, requirement and fix; an `[example]` requirement proved only by a property test passes; a proof tag inside an inline code span is not read as a tag; a superseded requirement and every requirement of a `failing` feature are not checked | REQ-BLD-138, 139 |
| Unit over generated test files: `scanTestFile` gives `environment` for a name whose text after its IDs begins `environment:` (every separator form and several leading IDs), and `property` or `example` as before for the rest, including names that mention the word later or use a longer word; `docs/traceability.md` generated over a fixture is unchanged by the kind | REQ-BLD-200 |
| Unit over generated RFCs, tests and features: a `passing` feature whose `[environment]` requirement has only example or property tests in its listed files, or an environment test only in a file it does not list, fails `features:check` naming the feature, requirement, tag and fix, and passes once a listed file holds an environment test, which also proves the `[example]` beside it; a row tagged `[property]` and `[environment]` needs a test of each kind; an `[environment]` mention in a code span is not a tag; superseded rows and `failing` features owe no environment test; a row tagged `[environment]` alone fails REQ-BLD-139 naming the missing tag | REQ-BLD-200, 201 |
| v0.1, unit over the committed RFCs: the rows REQ-BLD-202 names carry `[environment]` beside their proof tag | REQ-BLD-202 |
| v0.1, unit over generated features: a `passing` feature whose `dependsOn` names a `failing` feature, or an ID the file does not hold, fails `features:check` naming both and the fix, and passes once the named feature passes | REQ-BLD-203 |
| Behavioural cases of [RFC-0014](0014-harness-evaluation.md) (REQ-HRN-236), accepted at a pass^3 of 1: the code reviewer over throwaway repositories fails a pull request whose "Test changes" entry loosens an assertion of a test that failed at the commit before, and passes it when the entry cites a superseding requirement; it fails a claimed requirement whose test computes its expected value by calling the code under test, and passes one whose expected value is a literal from the requirement or the test's own input (a round trip) | REQ-BLD-097, 098 |
| Unit over generated repositories, with the mutation tool's runner faked by recorded reports: `npm run mutation` mutates exactly the changed lines of `packages/core/src/` files and prints one line per surviving or uncovered mutant with file, line, mutator and requirement IDs; the job writes them to its summary, and to a comment when its token may write one; with `enforce` at the base, a survivor on a changed tier-3 line fails unless listed under "Surviving mutants" with a reason, and one outside tier 3 passes; with `observe` or no key at the base, nothing fails, whatever the head's file says; `-- --all` covers every `src/` file and groups mutants by requirement ID | REQ-BLD-099 to 102 |
| Integration, with the scaffolding that builds `tools/agent-gates`: RFC-0005's REQ-HRN-263 and 081 test reads the mutant-list artifacts that `npm run mutation` writes with the faked runner (file, line, mutator and requirement IDs; no record text), so the two sides of that contract cannot drift ("Mutation gate decision") | REQ-BLD-100, 102; RFC-0005 REQ-HRN-263, 081 |
| Workflow check against the "CI workflows" table: events (with `edited` for `pr.yml`), jobs and runners, and no job of `platforms.yml`, `pins.yml`, `gates.yml` or `harness-eval.yml` runs on a pull request; a generated run where one job fails makes `ci-ok` and `pr-ok` fail and one skipped by its event condition does not | REQ-BLD-050, 051 |
| Unit with generated `platforms.yml` run results and a recorded issues API: a failed job on `main` makes `report-failure` open an issue with the fixed title and a body naming the run, event and commit; a second failure comments on that open issue; a run with a cancelled job, one with a job that never got a runner and one with a timed-out job each open or update the issue; a clean run, a run cancelled as a whole, a run on another branch and a run in a fork open none; a workflow check finds `issues: write` on no job of `platforms.yml` but `report-failure` | REQ-BLD-095 |
| Unit: the title `update stuff` fails `pr-title`; no `run:` line in any workflow holds a title, body or branch expression | REQ-BLD-052, 053 |
| Integration on three OSes over generated git repositories with planted fake tokens: one added only in a merge commit (a conflict resolution), one in an ordinary commit and one in a tracked file of the commit each make `ci:secret-scan` exit non-zero, with the finding redacted; one only in an ignored, untracked file and a clean range pass; a tracked file under a generated `export-ignore` attribute is still scanned | REQ-BLD-090 |
| Integration on three OSes: `secret-scan` fails on a staged fake token and passes a clean stage; with no gitleaks on `PATH` it exits non-zero and names `npm run ci:fetch-tool -- gitleaks` | REQ-BLD-092 |
| Unit over generated pull-request ranges: an author email that is not the project's, an allow-listed bot's or its own signer's fails; `info@nobul.tech`, an allow-listed bot and a person's own signed-off address pass; a commit before the base with a bad author is not checked; workflow check: on a push to `main` the `trailers` job holds read-only `contents: read` and `pull-requests: read` and runs `attest check-commit` on the pushed commit alone, with `--author-login` given `github.actor` and `GH_TOKEN` the workflow token through `env:`, and no personal address in the workflow; unit with a recorded commits and pulls API: a pushed multi-paragraph `COMMIT_MESSAGES` squash commit with `Agent-Attestation` in an earlier trailer-block paragraph passes when GitHub resolves its author to the pushing account or, when `--author-login` matches a `"merge_app": true` entry in `.github/bot-authors.json`, to the `user.login` of the merged pull request (`merged_at != null`) whose `merge_commit_sha` equals the commit; a blank or title-only squash body fails loudly and prints RFC-0007's recovery steps for non-bot commits while allow-listed bot commits stay exempt; a non-`merge_app` bot login, unrelated login or missing merged PR fails, and an empty login or `gh` failure exits 3; a pull request's commit under an address that is not the project's, an allow-listed bot's or its own signer's fails whatever account it resolves to | REQ-BLD-111, 112 |
| Workflow check of `.github/workflows/merge.yml`: `issue_comment` (`created`) only (no `pull_request_target`/`ready-to-merge`, D717a-012); concurrency `merge-${{ github.event.issue.number }}`; top-level `permissions: {}`; `authorize` gated by `if: github.event.issue.pull_request != null`, secret-free read-only; `report-block` secret-free `pull-requests: write`; `merge` gated on `authorized == 'true'`, `ref: main` (`persist-credentials: false`, REQ-SEC-161), `viewsesh-bot` token strictly `contents: write` + `pull-requests: write` (never `workflows: write`, D717a-015); passes `zizmor --persona pedantic`; unit over `ci:merge` verifies silent exit on non-`/merge` and unauthorized comments, `report-block` remediation, unset App exit 0, `attest squash-body` + `head_sha` check + REST squash merge, and fail-closed comment on errors | REQ-BLD-134 to 136 |
| Unit over generated event files from `dependabot[bot]` and the release app, and commits by an allow-listed and an unlisted bot author: exactly the exemptions of the table apply, the unlisted author gets none, and a person's pull request re-run by a bot actor gets none | REQ-BLD-055 |
| Unit over `.github/rulesets/*.json` against the "Rulesets" table; `repo:settings` against a recorded API response applies each item, and with one changed rule `--check` reports it and exits non-zero | REQ-BLD-056, 057, 058 |
| Unit: a workspace version that differs from the root fails | REQ-BLD-059 |
| Unit in a generated repository: the changelog section lists every `feat` and `fix` subject since the previous tag; workflow check of `release.yml`: Stage 1 runs one `package` and smoke job per Windows/Linux row (plus macOS when `macosSigned: false`) of "Release artifacts" on its smoke runner with RFC-0010's network run and uploads/attests draft assets (plus the attested macOS build-record workflow artifact, off the draft release) only after smoke passes; Stage 2 runs on `--ref <tag>`, verifies Stage 1 attestations for Stage 1 assets and verified macOS smoke before `publish`, checks the maintainer's signature file, REQ-UPD-017 and REQ-SEC-315's key-change check, names the `release` environment and sets `make_latest`; the "not smoke-tested" and unsigned notes come from the matrix and `.github/release-config.json` | REQ-BLD-060 to 064, 066 |
| Workflow check of `release.yml` and unit with faked Windows signing: where Windows signing secrets are configured, `release.yml` signs Windows artifacts and fails before `publish` naming the failing artifact, error and remediation on signing failure | REQ-BLD-117 |
| Unit over `release:sign` draft fetch and verification (faked `gh`): downloads `SHA256SUMS`, `viewsesh-update.json` and unsigned macOS `.zip` into an `0700` temp directory, verifies the unsigned macOS `.zip`'s SHA-256 against `SHA256SUMS` and cross-checks `viewsesh-update.json`'s macOS entry against `SHA256SUMS`; injected download error or SHA-256/manifest mismatch exits non-zero before signing or uploading, naming the failing file and Stage 1 remediation | REQ-BLD-118 |
| Unit over `release:sign` inside-out signing (faked `ditto` and `codesign`, synthetic bundle): extracts via `ditto -x -k`, invokes `codesign --force --options runtime --timestamp` with "Build identity" entitlements on nested binaries/frameworks/helpers before `viewsesh.app`, never passing `--deep` to signing; injected `codesign` error exits non-zero before notarizing or uploading, printing target, output and remediation | REQ-BLD-124 |
| Unit over `release:sign` notarization, stapling, re-archiving and local verify (faked `ditto`, `xcrun`, `codesign`, `spctl`, `diskutil`): submits via `xcrun notarytool submit --keychain-profile viewsesh-notary --wait --output-format json --timeout 30m` parsing JSON `status === "Accepted"`, staples `.app` and re-archives `.zip` with `ditto -c -k --keepParent` (and builds/signs/notarizes/staples `.dmg` when enabled), verifies `codesign --verify --deep --strict`, `codesign --display --verbose=2` (Developer ID Application, pinned `macosTeamId`, `tech.nobul.viewsesh`, `runtime`, `Timestamp`), `stapler validate` and `spctl --assess --type execute` (plus `.dmg` checks when present); injected `status: "Invalid"` (even with exit 0), timeout, `stapler` or `spctl` failure exits non-zero before upload, printing submission ID and `notarytool log` remediation | REQ-BLD-125 |
| Workflow check over `.github/workflows/*.yml` and `.github/actions/**`: every workflow and composite action passes with no Apple signing secret or signing/notarization/stapling step; a generated workflow or action referencing an Apple secret or running non-ad-hoc `codesign` signing, `xcrun notarytool`, `xcrun stapler staple`, `security import`, `security create-keychain`, `security unlock-keychain`, `osxSign` or `osxNotarize` fails naming file, line and remediation (`npm run release:sign -- <tag>`) | REQ-BLD-119 |
| Unit over the packager configuration and packaging test: `signedBuild` is true only in a `release.yml` build when `.github/release-config.json` sets `"macosSigned": true`; dev, test and `"macosSigned": false` release builds embed false; a mismatched constant exits non-zero naming artifact and observed value before publishing | REQ-BLD-120 |
| Workflow check of `release.yml` Stage 2 and unit with faked macOS verification runners on `xcode-27`: reads `.github/release-config.json` at `refs/tags/<tag>` (never from the draft artifact); when `macosSigned: true`, fetches Stage 1's macOS build-record workflow artifact (off the draft release) and verifies it with `gh attestation verify` at `refs/tags/<tag>`, verifies `codesign --verify --deep --strict`, `codesign --display --verbose=2` (Developer ID Application, pinned `macosTeamId`, `tech.nobul.viewsesh`, `runtime`, `Timestamp`, rejecting ad hoc or wrong Team ID), `xcrun stapler validate`, `spctl --assess --type execute` (and `.dmg` checks when present), and Stage 1 attested `Resources/app.asar` SHA-256 and build-identity match; injected ad hoc signature, wrong Team ID, missing staple, Gatekeeper denial, unattested build record, `app.asar` mismatch or missing artifact fails Stage 2 before `publish` naming check, artifact and remediation | REQ-BLD-121 |
| Unit over `release:sign` metadata update, local signing and upload (faked `gh`, synthetic Ed25519 keys): updates only macOS `size` and `sha256` in `SHA256SUMS` and `viewsesh-update.json` (non-macOS entries byte-for-byte unchanged), signs with all required RFC-0010 REQ-SEC-312 keys and verifies `.sig` locally **before** any `gh release upload --clobber`; injected non-macOS mismatch or `.sig` failure exits non-zero with zero uploads; injected mid-upload error preserves the local output directory and prints `--upload-from <dir>` recovery, which succeeds on retry | REQ-BLD-122 |
| Unit over `release:sign` credential isolation (faked commands, synthetic keys only, never touching login keychain): verifies only identity name and `--keychain-profile viewsesh-notary` reach Apple tools, no secret-reading `security` command (`find-generic-password -w`, `export`, `dump-keychain -d`) runs, and stdout/stderr/logs/uploads contain zero Ed25519 private-key bytes | REQ-BLD-123 |
| Unit over `release:sign` local preflight (faked probes, never touching login keychain): invocation with `CI=true`, non-`darwin` platform, non-draft tag, missing tool, locked keychain, missing identity/profile (using only `security show-keychain-info`, `security find-identity -v -p codesigning`, `notarytool history`) or missing/unreadable Ed25519 key exits non-zero before downloading or modifying any draft asset and prints the exact missing prerequisite or setup step | REQ-BLD-126 |
| Workflow check of `release.yml` Stage 2 and unit over Stage 2 gate script: fails closed when `github.ref !== refs/tags/<tag>`, `inputs.tag` is malformed or non-draft, or any non-macOS draft asset (or the unsigned macOS draft asset when `macosSigned: false`, or Stage 1's macOS build-record workflow artifact when `macosSigned: true`) fails `gh attestation verify` against Stage 1's attestation at `refs/tags/<tag>`; verifies Stage 1 keeps the build record off the draft release (REQ-BLD-084), Stage 2 never re-attests Stage 1 assets, passes `inputs.tag` via `env:` only, checks `signedBuild` against `.github/release-config.json`, runs macOS smoke (REQ-BLD-062, RFC-0012 REQ-SRC-118) and RFC-0010 network run, updates/verifies release notes (REQ-BLD-066, 085, RFC-0010 REQ-UPD-018), and verifies REQ-UPD-017, REQ-SEC-315 and REQ-BLD-084 before `publish` | REQ-BLD-127 |
| Environment test in `platforms.yml` reads the packaged identity and update mode and checks that only a workflow artifact was uploaded | REQ-BLD-140 |
| Run the pinned release tool in an isolated repository. Check `0.1.0-rc.1` on the candidate PR and `v0.1.0-rc.1` on its tag. Reject an invalid suffix before either write and verify the next general release omits the override. | REQ-BLD-141 |
| Unit over generated release events and a generated model manifest: a `models-*` release that is not a prerelease, and one with an asset the manifest does not list, each fail the workflow before publishing; a prerelease whose assets are exactly the manifest's files publishes | REQ-BLD-103 |
| The first release's hosted run, recorded in the validation report: every artifact exists per OS and architecture, publishing waited for the smoke jobs and the maintainer's approval | REQ-BLD-061, 062, 064 |
| Unit over generated repositories and recorded GitHub API responses for `tools/repo-check` and `npm run repo:settings -- --check`: committed `.github/rulesets/*.json`, `release` protected-environment rules and absence of release-action deny entries in checked-in harness settings pass; a missing or drifted server-side ruleset, a missing or drifted `release`-environment reviewer rule, or a checked-in release-action deny entry in any supported harness settings file (Claude Code, Cursor, Antigravity or any harness added later) makes the check exit non-zero, name each missing, drifted or conflicting item and print the remediation action (`npm run repo:settings` or updating the environment, token or harness settings before publishing) | REQ-BLD-116 |
| Unit: a README platform table that omits a "Supported platforms" row, uses another status word, or marks CI-tested a row the CI matrix does not run each fail; a manual-run row is not compared | REQ-BLD-067 |
| Workflow check of `release.yml`: npm publishing happens only in `publish`, with provenance and the release's version | REQ-BLD-083 |
| Unit: a generated asset list with one misnamed asset fails the name check before `publish`, naming it; the update-feed names, a `-setup.exe` and `-full.nupkg` pair and the four SBOM names (`desktop` and `cli`, `cdx` and `spdx`) pass, and `viewsesh-<version>-sbom.json` fails | REQ-BLD-084 |
| Unit: release notes generated from a matrix result with a CI row, a manual-run row and a row with no run give each row's status | REQ-BLD-085 |
| Unit over `.github/dependabot.yml` and `.github/CODEOWNERS`: daily schedule, `cooldown.default-days: 30` (REQ-SEC-199, no `cooldown.exclude`), `ignore: version-update:semver-major`, split npm groups (`dev-tooling`, `app-runtime`, `test-stack`, `search-runtime`), `zizmorcore/zizmor-action` excluded, and actionable error output on mismatch; an unowned path fails; every tier-3 path has its own line | REQ-BLD-069, 070, 129 |
| `bootstrap` job per OS before Node setup: with a wrong Node release it exits non-zero naming `.node-version`; with the right one it runs `npm ci` and the smoke test, and a failing smoke test makes it exit non-zero | REQ-BLD-071, 072 |
| Unit over a generated repository holding a copy of the root `.gitignore`, with an empty global excludes file: `.DS_Store` and `._x` at the root, one directory down and three down, and `._x.ts` beside a source file, are each ignored by a `.gitignore` line; a `.DS_Store.md` and `x._y` are not | REQ-BLD-180 |
| Unit over generated repositories: a tracked `.DS_Store` and a tracked `docs/._a.md` each fail, naming the path and `git rm --cached`; untracked ones and `x._y` pass; the repository itself passes | REQ-BLD-181 |
| Integration: for each workspace, its `package.json` and a copy of each directory its `files` field names, with both files planted at the root and in each of those directories, packed with `npm pack --dry-run --json --ignore-scripts` in a temporary directory, lists neither | REQ-BLD-182 |
| Unit with both files planted in a temporary case's `input/` and fixture tree: `materializeCase` makes the case's files only, and `staleFiles` reports neither | REQ-BLD-183 |
| Unit per directory walker of `tools/` (the predicate itself; each walker over a temporary tree with both files planted beside the files it reads): its result is the same as without them | REQ-BLD-184 |
| Integration: Biome's format check and lint, markdownlint and `node --test` over a temporary tree with `._a.ts`, `._a.md`, `._a.test.ts` and `.DS_Store` planted beside clean files report and run only the clean files | REQ-BLD-185 |

## Unresolved questions

v1.1 closes these v1.0 questions. The commander's turn-45 answers
settled the repository model (D7141-057), the OS versions (D7141-059),
update checks (D7141-061; RFC-0010), npm publishing (D7141-057: the CLI,
as `viewsesh`), required approvals, the badge and Discussions (D7141-062)
and the security settings (D7141-075); his turn-46 answers settled the
linter, the test runner and the packager (D7141-069: Biome, Vitest,
Electron Forge), the security-release exception to the age rule
(D7141-070, "Toolchain") and
[RFC acceptance](0000-rfc-process.md#lifecycle) (D7141-071). The changes made
with v1.1 settled RFC-0007's bot exemptions (RFC-0007 v1.2) and the
methodology's build-hash sentence (v0.7), and GitHub's runner list
settled the hosted runners: `xcode-27` runs macOS 27, `windows-11-arm`
exists, and macOS x64 left the platforms.

v1.2 closes three more. RFC-0005 v1.2 adopted the bot exemption for
REQ-HRN-016 ("Bot pull requests"). RFC-0002 v1.7 replaced the Perl
line-hash recipe with standard-library Python (D7141-058). Bootstrap
installs no toolchain: it checks the Node release (REQ-BLD-071) and
installs dependencies, as AGENTS.md's row says from mission 7141-45's
change on; Python needs no bootstrap check, since the oracle runner fails
naming the `.python-version` release when it finds none ("Toolchain"),
and cloud agent environments set Node and Python in their own setup.

v1.4 closes six more, five from the commander's turn-48 answers. D7141-083
settles two ("Languages"): it allows the bootstrap twins and the JavaScript
files a tool requires, and the packaged app's one-line launchers. D7141-085
settles two platform questions ("Supported platforms"): the latest macOS, on
Apple silicon only; and Ubuntu 26.04 and 24.04, with 22.04 dropped. The session
commander closed the third, reading "Windows 11" as every feature update
Microsoft services (review after); in v1.5 the commander's D7141-101 replaced
that reading with the two newest feature updates. D7141-084 keeps agents on the
commander's authenticated GitHub access for now; only their GitHub sign-in
changes when they move to an agent token ("Branches and merging").

v1.8 closes one more. The commander's D7141-103 settled "Squash merges
or merge commits?": squash only, each squash commit built by RFC-0007's
`attest squash-body` and checked on `main` by `attest check-commit`
("Branches and merging", "Rulesets"), as the question's suggested answer
proposed (7141-5 section 3, agentic development section D). Pull
requests #1 to #4 merged by rebase before it.

v1.15 closes one more. The npm name `viewsesh`, under which D7141-057
publishes the CLI, was unregistered on 2026-12-09; the commander reserved
it on 2026-12-10, and REQ-BLD-083 applies from the first release that
publishes it.

v1.16 closes one more. RFC-0005 v1.7's "Gate decisions" and "Mutation
gate decision" here answer "When does the mutation gate move to
`enforce`?": `gates:review` makes the decision due after fourteen
`mutation-full` runs on `main`, the session commander's reading of
D7141-139's "nightly baseline" (review after), and its issue names the
evidence, the default, the action, the owner and the due date.

v1.17 closes one more. The commander's D7141-122 settled "Which release
tool?": the release-please CLI, not its Action, run by `ci:release`
("Versions and changelog", "Script contract").

v1.20 closes one more. The commander's D717a-001 settled "How does the CI
review action (D7141-017) get Anthropic access?": CI keeps only the single
`main`-scoped Anthropic OIDC federation rule, and pull request reviews
stay session-driven with no CI review action and no second federation rule
("CI workflows"; narrowing D7141-142). v1.26: D65ce-024 partly reverses
that answer with one advisory API review under the same rule ("CI
workflows", RFC-0016 REQ-DLV-070 to 075).

v1.22 closes one more: D717a-014 bars unapproved `<30d` transitives in v0.0.

- Which installers ship in v0.1? Suggested answer: follow 7141-31's RFI
  8097-2-3: `.zip` on every OS now; `.dmg`, the Windows installer and
  `.deb` after their makers pass the Forge record's test B with their
  overrides; and whatever format RFC-0010's updater needs.
- How does the Linux `.zip` start with Chromium's sandbox on, since a zip
  cannot make `chrome-sandbox` root-owned with mode 4755 ("Builds")?
  Suggested answer: the release notes and the README give the two
  commands for the extracted file (`sudo chown root:root` and
  `sudo chmod 4755`), the `.deb` becomes the recommended Linux artifact
  once its maker passes, and the app never turns the sandbox off.
- Who owns the `CODEOWNERS` paths? Suggested answer: a team such as
  `@nobul-tech/viewsesh-maintainers`, so no personal account is published
  and a second maintainer joins by team membership.
- Should a required check prove the reviewer's verdict (D7141-016)?
  Suggested answer: yes, a `review-verdict` job in `pr.yml` that reads the
  pull request's comments for a verdict block and re-runs when a comment is
  added, specified once the first pull requests show the comment format
  holds.
- Windows 11 on x64 has no standard GitHub runner. Suggested answer: a
  recorded manual smoke run per release on the newest feature update, in
  the validation report; the older feature update (25H2 on 2026-12-09)
  stays untested on x64, and the release notes say so (REQ-BLD-085, P8);
  GitHub's larger Windows 11 runner needs a paid plan and does not state
  its architecture, so it is not used; switch to CI when a standard
  runner appears.
- How does the maintainer commit under his own address in a checkout
  whose local identity is `info@nobul.tech` (D7141-022, D7141-077)?
  Suggested answer: a git alias in his own user configuration that commits
  with his address and `-s`; the `commit-msg` hook stops a commit by the
  agent identity that no harness made (RFC-0007, Unresolved questions).
  `git config --worktree` is not used: without `extensions.worktreeConfig`
  it writes the shared configuration, and every agent worktree would then
  commit under his address. Moving the agent identity into each harness's
  settings instead would amend D7141-022.
- Which mutation tool, and with what exception? Suggested answer:
  StrykerJS with its Vitest runner, after a tool-evaluation record and the
  commander's Phase 2 approval. As its criteria are written, 10.1.1 meets
  a hard block: `npm audit --package-lock-only`, over a lockfile that
  `npm install --package-lock-only --ignore-scripts` resolves for
  `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` 10.1.1,
  reported "5 moderate severity vulnerabilities" on 2026-12-09, from two
  advisories on `minimatch` 10.2.6, which its core pins (`~10.2.4`), and
  four on `qs` 6.15.1, which `typed-rest-client` pins for its dashboard
  reporter and `stryker init`. The record tries `overrides` (`minimatch`
  11.0.8 or later, `qs` 6.17.1) first, and asks for an exception only if
  they break it.
- Should mutation testing reach the other tier-3 paths (`apps/desktop`
  main and preload, `tools/agent-hooks`)? Suggested answer: yes, in v0.2
  (D717a-005), once the `packages/core` gate has a baseline. The
  [script contract](#script-contract) specifies Vitest for the desktop
  app and core. For `tools/`, StrykerJS reaches `node:test` through its
  [tap runner](https://stryker-mutator.io/docs/stryker-js/tap-runner/),
  one test file at a time.
- What notices a `gates.yml` schedule that GitHub stopped? GitHub
  disables a public repository's scheduled workflows after 60 days with
  no repository activity (RFC-0014, "Schedules"), and then no gate
  decision comes due; a run whose `gate-review` fails (a `gh` error, a
  broken `gates:review`) stops them as well. Suggested answer:
  `harness:status` adds the date of `gates.yml`'s last successful run to
  `status.json`, and `session-context` reports it when it is more than 8
  days old, as RFC-0014 does for each harness, so one check catches a
  disabled schedule and a failing job alike (D7141-152); a change to
  RFC-0014.
- Should `publish` wait for the release's harness review? Suggested
  answer: no; the review writes its figures into the validation report,
  which the maintainer reads before he approves `publish` in the
  `release` environment (REQ-BLD-064), so his approval is the gate.
- How does `package.json` close its `lint:md` gap? At v1.26 its `check`
  script lacks `lint:md`, which the `check` row above and REQ-BLD-029
  require, and neither the `lefthook` hooks nor any workflow runs
  markdownlint, which RFC-0005 REQ-HRN-013 requires and its "Hooks"
  design places in the git hooks and CI; table separator rows that MD060
  rejects have accumulated in the RFCs. Issue
  [#159](https://github.com/nobul-tech/viewsesh/issues/159) tracks it:
  `check` lacks `lint:md`, and MD060 findings sit unreported on `main`.
  Suggested answer: in v0.0, one pull request spaces every separator row
  across the repository and adds `lint:md` to `check`, so `lefthook`
  `pre-push` and `ci.yml`'s `check` job enforce it.

## Sources

- S1: `tools/ci/src/red-first.ts` at `2b358c5`, function `runAtCommit`.
- S2: `tools/ci/src/test-integrity.ts` at `2b358c5`, worktree creation.
- S3: `tools/repo-check/src/git-preservation.ts` and
  `tools/repo-check/src/git-preservation-worker.ts` at `cd4d10bd`,
  launcher and worker for the two explicit suites.
- S4: `rfcs/0008-repository-build-release.md` at `c53166dc`, v1.32,
  Amendments to RFC-0000.
- S5: `rfcs/README.md` at `c53166dc`, Requirement ID ranges.
- S6: `docs/decisions.md` at `c53166dc`, D2432-001, D2432-002, D2882-019,
  Df9cf-019, Df9cf-021, Df9cf-028 and Df9cf-030.
- S7: `agents/prompts/compliance-verifier.md` at `c53166dc`, step 3.
- S8: `tools/trace/src/trace.ts` at `c53166dc`, lines 150–193, 284 and 326–426.
- S9: `rfcs/0015-agentic-development.md` at `c53166dc`, REQ-PRC-013 and
  Review matrix and compliance verification.
- S10: `rfcs/0007-agent-attestation.md` at `c53166dc`, Squash merges.
- S11: `rfcs/0016-change-delivery-lifecycle.md` at `c53166dc`, status and
  Boundaries with other RFCs, REQ-DLV-030 and REQ-DLV-074.
- S12: [rfcs: fold RFC-0008's Amendments to RFC-0000 into RFC-0000 (v0.0)](https://github.com/nobul-tech/viewsesh/issues/195),
  nobul-tech/viewsesh on GitHub, 2026-12-14. Read with `gh issue view`
  on 2026-12-19. Archive: none (v0.1 archive work in #225).
- S13: `docs/features.json` at `c53166dc`, F-BLD-029, 037, 043 and 050.
- S14: `package.json` at `c53166dc`, scripts `test` and `test:unit`.
- S15: `tools/features/src/features-check.ts` at `c53166dc`, `checkProofs`
  and the test file runner.
- S16: `tools/ci/src/merge.ts` at `c53166dc`, authorization checks.
