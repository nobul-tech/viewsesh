# RFC-0008 Version history: Repository, build and release

- Supplement to: [RFC-0008](../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0008)

Archived `Versions:` entries (`v1.0` to `v1.44`, newest first) moved verbatim
from `RFC-0008` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.44 (2026-12-31, M2f16-024-499-rfc0008-supplements, `#499`,
  `D8326-003`, `D8326-004`) moves non-normative text into the reference
  supplement to restore `REQ-HRN-254` budget room, meaning unchanged; no
  requirement or test-case row changed: `REF-0008-13` (Motivation history,
  decision list and evidence), `REF-0008-14` (test-first layer overview),
  `REF-0008-15` (inventory file table), `REF-0008-16` (floor job order and
  packager pull request record), `REF-0008-17` (Node and Python age
  rationale), `REF-0008-18` (test-isolation background), `REF-0008-19`
  (platform facts), `REF-0008-20` (rejected alternatives) and `REF-0008-21`
  (restatement of the issue-writing jobs and threat-table mapping), leaving
  pointers, and archives `v1.41` to `v1.43`. Design detail kept there for
  length and still part of this design (`D2f16-030`): `REF-0008-22`
  (`merge.yml` trigger and jobs), `REF-0008-23` (inventory pattern rules),
  `REF-0008-24` (mutation gate decision), `REF-0008-25` (commit identities),
  `REF-0008-26` (leak-check exclusion lifetime, session files and limits),
  `REF-0008-27` (Linux sandbox evidence) and `REF-0008-28` (Security's
  commit-identity bullet); "CI workflows" extends its change-control
  sentence to these seven, and "Unresolved questions" records the residual
  risk (`#517`).
- v1.43 (2026-12-31, `#482`) adds `REQ-BLD-270` (one CodeQL bundle lookup
  that reads the upstream `codeql-bundle-v<X.Y.Z>` value, `D2f16-010`),
  `REQ-BLD-271` (`ci:pin-bump` reports an unresolvable CodeQL release and
  exits 1) and `REQ-BLD-273` (`ci:pin-bump` alone moves
  `github/codeql-action`, `D2f16-011`), supersedes `REQ-BLD-129` with
  `REQ-BLD-272` (Dependabot also excludes `github/codeql-action*`), updates
  `### Toolchain pins`, `### Script contract`, `### CI workflows`,
  `### Bot pull requests`, `### Changes other documents need`,
  `## Alternatives`, `## Security and privacy`,
  `## Unresolved questions`, `## Sources` (S27, S28) and the ID ranges of
  `## Test plan` and `## Supplements`, adds `TC-0008-110` to `TC-0008-113`,
  edits `TC-0008-81`, updates the rollout supplement's citations and adds
  its CodeQL ownership record, and archives `v1.40` (`v1.42`, `REQ-BLD-237`
  to `269` and `TC-0008-101` to `109` belong to #473 and #474). To keep the
  `REQ-HRN-254` budgets it moves non-normative text, meaning unchanged apart
  from the review edits to risks (6) and (7) of `REF-0008-10`, to
  `REF-0008-09` (CodeQL pin narrative, delivered pin updates and approval
  records), `REF-0008-10` (CodeQL residual risks), `REF-0008-11` (CI
  workflow notes) and `REF-0008-12` (macOS signing pipeline and Stage 2
  boundary), leaving pointers; no requirement row moves.
- v1.42 (2026-12-30 UTC-8, `#473`, `D1062-009`, `D2f16-013`; mission
  Mbbc4-003-rfc0008-amendment): makes GitHub-hosted macOS jobs of
  `platforms.yml` best effort (new `REQ-BLD-237`), sets the `bootstrap`
  timeouts (new `REQ-BLD-238`), supersedes `REQ-BLD-095` with `REQ-BLD-239`
  (failure issue for the required jobs only) and `REQ-BLD-244` (the
  repository-wide `issues: write` list), supersedes `REQ-BLD-079` with
  `REQ-BLD-242` and `REQ-BLD-228` with `REQ-BLD-243` (macOS runs in the
  best-effort jobs and the local check), and adds the local macOS check
  (new `REQ-BLD-240`, `241`; Requirements and Design, "Local macOS check";
  `ci:local-mac-check` in "Script contract"; `TC-0008-51`, `TC-0008-101`
  to `105`). Design, "CI workflows" gives the `report-failure` condition,
  which reads each needed result as other than `success` so the
  undocumented `abandoned` result reports (sources `S23` to `S26`). The
  scheduled check is a LaunchDaemon under a dedicated standard account
  (`D2f16-013`). Design detail lives in `REF-0008-06` (setup runbook),
  `REF-0008-07` (defect and case tables) and `REF-0008-08` (local check).
  Prose citations of superseded `D7141-095` move to `D1062-009`
  (`D1062-001`). Archives `v1.39` in `-history.md`.
- v1.41 (2026-12-30, `#425`; no requirement changed, `D7141-041`): aligns
  `### Naming conventions` (six managed labels omitting retired `rfi` and live
  `REQ-ISS-014` maintenance title), `### Script contract` (`issues:sync`,
  `check:issue`, `audit:issues`, `issue:view`, `ci:issue-lint`,
  `ci:issue-comment` and `check`), `### Test isolation and the leak check`
  (`VIEWSESH_HOOK_LOG_DIR`), `### CI workflows` (`issues.yml`,
  `issue-maintenance.yml`, six live `issues: write` jobs across six workflows,
  one per workflow, under `allowIssues` and planned `#202` maintenance scope),
  `### Rulesets` (six `.github/settings.json` labels omitting retired `rfi`
  and live `P19` four-tool GitHub MCP overlap on `REQ-BLD-116`) and
  `## Security and privacy` with Accepted
  [RFC-0041](../../../rfcs/0041-github-issue-governance.md) (`D1062-003`) and
  [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md)
  (`D1062-004`), preserving every
  frozen `REQ-BLD-*` row intact and archiving `v1.38` in
  `0008-repository-build-release-history.md`.
- v1.40 (2026-12-29, mission M914e-003-rfcs-0007-and-0008) migrates stale
  cross-references (`REQ-SEC-166` to `REQ-SEC-199`, `REQ-BLD-073` to
  `REQ-BLD-116`, split ranges excluding `REQ-BLD-044` and `REQ-BLD-226`,
  `D2432-002` to `D2ffd-001`, `D40ff-002` to `D40ff-009`, `D7141-017` to
  `D717a-001`, `D7141-059` to `D7141-085`, `D7141-102` to `D717a-002`) and
  legacy session RFI and shorthand tokens across prose and retained Accepted
  `REQ-BLD-111`, `REQ-BLD-112`, `REQ-BLD-129` and `REQ-BLD-131` under
  `D1062-001`/`REQ-GOV-026` and `P25` (zero behavioral or ID changes),
  records live `governance:sync -- --check`, `#454`-deferred `audit:refs`
  wiring and live `<mergeBase>` `REQ-BLD-055` bot-exemption narrowing, and
  archives `v1.37` in `-history.md`.
- v1.39 (2026-12-28, M1062-010) adds `REQ-BLD-236` (`F-BLD-043`, `TC-0008-100`,
  `D1062-006`) requiring deterministic seeded `[property]` tests (`>= 100`
  inputs or exhaustive finite-domain proofs) and archives `v1.36`.
- v1.38 (2026-12-28, M1062-005) updates `RFC-0040` refs to `Accepted`
  (`D1062-002`; zero normative changes) and archives `v1.35`.
- v1.37 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) supersedes
  `REQ-BLD-226` with `REQ-BLD-234` replacing hardcoded
  `docs/engineering/357-replacements.csv` lookups in `historyRefs` with
  canonical inline supersession records and derived
  `docs/engineering/governance-index.json` (`D2ffd-001`), supersedes
  `REQ-BLD-184` with `REQ-BLD-235` relocating the single canonical macOS
  metadata predicate to leaf `tools/governance/src/macos-metadata.ts`
  (re-exported by `tools/repo-check/src/macos-metadata.ts` for `#424`
  `REQ-BLD-003` acyclic workspaces, `D2ffd-004`), removes live `357-*.csv`
  design prose references, adds `governance:sync`, `rfc`, `check:refs` and
  `audit:refs` to Design "Script contract" (`D1062-001`, `D2ffd-004`), records
  the pending `P19` `REQ-BLD-055` bot-exemption narrowing cross-reference under
  `### Bot pull requests` (`D2ffd-005`) and updates `EX-0008-02`, `TC-0008-87`
  and `TC-0008-95` (`S22`). Archives `v1.34` in
  `0008-repository-build-release-history.md`.
- v1.36 (2026-12-22, mission M8326-019-lean-rfc-heavyweights) completes the
  lean-RFC refactor under D8326-004, D8326-010 and D8326-014 (S21) with zero
  normative changes: moves `## Test plan` to `-test-plan.md` (`TC-0008-01`),
  moves the bring-up checklist to `-rollout.md` (`REF-0008-02`), moves the
  historical MCP probe, StrykerJS notes and resolved questions (`v1.1` to
  `v1.22`) to `-reference.md` (`REF-0008-03` to `05`), archives `v1.33` in
  `-history.md`, updates the inventory table for `test-plan` (`TC-`) and
  `## Security and privacy` for RFC-0004 v1.27–v1.28 (`REQ-BLD-140`, `141`,
  `230` to `233`, `T27`), standardizes all six companion supplements, adds
  `## Supplements` and restores inline RFC-0003 and RFC-0012 links.
- v1.35 (2026-12-21, mission M8326-001-repository-services) consolidates
  repository naming, generated inventory, separate audit records and
  missing-owner routing (REQ-BLD-220 to 229, #354, D2432-009, Df9cf-044,
  Df9cf-045), resolves #386 with the canonical RFC-0010 `files`-array
  update manifest contract and synthetic Ed25519 test vector (REQ-BLD-230),
  hardens version-scoped dependency approvals and downgrade diagnostics
  (REQ-BLD-231 to 233 superseding REQ-BLD-190, 191 and 194; #186, #291,
  #292), reconciles delivered pin updates (#320, #351 to #353, #359),
  records CI and Git-state protection handoffs (#387, #282, #244, #330,
  #276, #253, #300, #329, #246) with the preserved isolation diagram, and
  links Proposed RFC-0022 (#343).
- v1.34 (2026-12-19, mission 560b-4-engineering-delivery) aligns live
  delivery, maintenance and attestation references with D0ea4-001,
  D65ce-048 and D65ce-055. Implementation stays separate.
- v1.33 (2026-12-19, mission 6105-4-former-amendments) moves the process
  rules to RFC-0000 following 65ce-29-A's finding in #195 (S12). It
  clarifies coverage checks and the status of RFC-0014 and RFC-0016.
- v1.32 (2026-12-16, mission 2882-111-pr-title-contract) links
  the local command and workflow to RFC-0016's title checks (D2882-044).
  REQ-BLD-052 and 053 stay unchanged.
- v1.31 (2026-12-15, session 2882, missions 2882-96 and 2882-101, by pull
  request, D7141-056) describes the opt-in macOS runner and its limits for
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
  [RFC-0021](../../../rfcs/0021-developer-experience-and-releases.md).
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
  [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md), the change
  delivery lifecycle (D65ce-019, recorded by mission 65ce-11). "CI workflows":
  the `pr.yml` row lists all eleven of its jobs, a planned `pr-api-review.yml`
  row carries the advisory API review (RFC-0016 REQ-DLV-070 to 075;
  D65ce-024, recorded by mission 65ce-11, partly reversing D717a-001;
  threat RFC-0004 T27), and `gates.yml` gains the planned report-only
  `maintenance` job (REQ-DLV-050); the prose on session-driven reviews,
  the federation rule's first use and the issue-writing jobs follows.
  "Script contract": `check` keeps `lint:md`, which frozen REQ-BLD-029
  binds, and gains the checks `package.json` runs; the pull-request
  scripts row lists `ci:pr-metadata` and `ci:pr-size` and drops
  `ci:trailers`, which `package.json` lacks (note
  [65ce-7](../../research/65ce-7-pr-process.md), section 5); and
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
  [note 65ce-16](../../research/65ce-16-shipped-broken-harness.md), E2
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
  [decisions.md](../../decisions.md)). Adds REQ-BLD-180 to 185:
  `.gitignore` ignores `.DS_Store` and AppleDouble `._*` at every depth, a
  check fails on a tracked one, no workspace's npm package holds one, and
  the fixture generators, the repository tools under `tools/` and the
  lint, format and test commands skip both. Adds Design, "macOS metadata
  files", and its Test plan rows; no earlier requirement changed. The
  product's folder ingest is RFC-0003's, and the Electron Forge packager's
  ignore list belongs to REQ-BLD-190 to 199 (reserved for mission 65ce-27,
  [RFC index](../../../rfcs/README.md)). A walker whose own filter admits no
  metadata file keeps that filter under a guard test (REQ-BLD-184); REQ-BLD-182
  names its fix and REQ-BLD-185 says the test commands run no metadata file as
  a test, after reviews d0ff-3a and d0ff-3b. "Changes other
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
  [717a-5](../../research/717a-5-age-gated-dep-updates.md). Adds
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
  allow rules live in
  [RFC-0005](../../../rfcs/0005-agent-harness.md) REQ-HRN-282 instead of
  release-action deny entries. "CI workflows" and "Unresolved questions"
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
  [codeql-action.md](../tool-evaluations/codeql-action.md)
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
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)'s "Changes
  other documents need"; by pull request, D7141-056): Design rows and text, no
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
  ([research 7141-65](../../research/7141-65-vitest-electron.md)):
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
  ([research 7141-65](../../research/7141-65-drop-path.md),
  finding 8; search spike S1 of mission 7141-67, section 7), and a new
  question asks how the Linux `.zip` starts with the sandbox on. Spike
  S1's note supports "Build identity"'s `allow-jit` text as v1.11 wrote
  it. No requirement changed. Doc review 8070-9-dr-rfc8, wording and
  layout only: the "Toolchain" Node bullet split into shorter sentences
  and rewrapped, and the "Builds" sandbox bullet rewrapped.
- v1.11 (2026-12-09, mission 2e00-16-amend-rfc4-8, from
  [RFC-0012](../../../rfcs/0012-search.md)'s "Changes other documents need";
  by pull request, D7141-056): Design notes, rows and text, with no existing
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
  [7141-71](../../research/7141-71-agent-harness.md)'s proposals B1 and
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
  [RFC-0014](../../../rfcs/0014-harness-evaluation.md). Design review e44a-3
  (round 1, accept after fixes) applied: REQ-BLD-100 to 102 take REQ-BLD-099's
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
