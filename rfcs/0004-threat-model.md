# RFC-0004: Threat model

- Status: Accepted (2026-12-10, D7141-161)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.29 (2026-12-21, mission M8326-003-product-capabilities; no
  requirement changed, D7141-041): maps RFC-0012 REQ-SEC-474 in place of
  superseded 472 in T12 (D8326-002, #379).
- v1.28 (2026-12-21, mission Mcdf7-006-consolidate-rfc0004 under
  M8326-002-product-architecture; no requirement changed, D7141-041):
  integrates Phase 4 (`M8326-001`) threat-table clauses into T13 (maps
  RFC-0008 REQ-BLD-230 to 233 in place of superseded 190, 191 and 194,
  keeping REQ-SEC-199 pending #376 alignment; updates the `approvedPackages`
  residual risk for #186 and #292 and adds the #386 manifest-schema gap),
  T16 (maps REQ-HRN-080 and RFC-0016 REQ-DLV-022, replaces legacy
  REQ-HRN-272 with 286 per D717a-018, updates the harness-settings and
  credential-deny residual risk for D65ce-021/#309, D2882-026, Phase 7
  reconciliation of REQ-HRN-170/#308/legacy `.cursor/cli.json` and RFC-0014
  REQ-HRN-202, holding REQ-SEC-155 supersession until verified on every
  surface), T21 (maps REQ-BLD-230 and appends the #386 manifest-schema
  residual risk), T26 and T27 (cites Proposed RFC-0022 #343 controls
  REQ-API-001, 002, 003, 011, 013, 020 to 023, 030 to 032 as Proposed
  pending acceptance per P19); updates T15 to replace legacy REQ-HRN-272
  and 273 with 286 and 287 (D717a-018); notes RFC-0003 REQ-ING-039 and 040
  macOS metadata skip (D65ce-036, D65ce-037, #230) in T4 and T12; verifies
  all active product `REQ-SEC` mappings across RFC-0001 to RFC-0003 and
  RFC-0013.
- v1.27 (2026-12-15, mission 2882-53-rfc21, #173) maps the publication
  boundary and release flags of
  [RFC-0021](0021-developer-experience-and-releases.md) to T13 and T21.
  Existing requirements stand.
- v1.26 (2026-12-14, mission 65ce-27-wave-5f-6-forge; by pull request,
  D7141-041, D7141-056; Session Commander grant (2026-12-14) under
  D65ce-041): D65ce-018 (the commander: "make an exception approving the
  dependencies of the forge version we have pinned so we can ship the app
  whenever we want, not wait until next year"). REQ-SEC-199 supersedes
  REQ-SEC-166, adding the version-scoped `approvedPackages` exception of
  RFC-0008 REQ-BLD-190 and keeping REQ-SEC-166's D40ff-008 failure action;
  T13 names the exception and maps REQ-SEC-199 and RFC-0008 REQ-BLD-190,
  191 and 194 in place of superseded REQ-SEC-166 and REQ-BLD-130; the
  toolchain note and the Test plan row move to REQ-SEC-199. Numbered v1.26
  because mission 65ce-12-1's v1.25 reached `main` first. Doc review
  65ce-27-e-4-docrev-rfc4 (no requirement changed): REQ-SEC-166's row
  names v1.26 as the version that supersedes it, and the REQ-SEC-199 Test
  plan row says "commander decision", as the requirement does.
- v1.25 (2026-12-13, mission 65ce-12-1-rfc-0016, writer
  65ce-12-1-3-amend-0005-0008-0004; no requirement changed, D7141-041):
  adds T27, abuse of the automated pull-request review through the
  Anthropic API (D65ce-024, recorded by mission 65ce-11; RFC-0016
  REQ-DLV-070 to 075, REQ-SEC-160, 161, RFC-0008 REQ-BLD-053), trust
  boundary 9 and comments to A4's reach; updates T26 (a second `main` job,
  the API review, holds `id-token: write`, D65ce-024 partly reversing
  D717a-001; maps REQ-DLV-071), T14 (five issue-writing CI jobs, the
  planned `maintenance` making two in `gates.yml`; RFC-0005 REQ-HRN-081 in
  place of 264; points to T27) and the note under the Threats table; T13,
  T14, T16 and T24 cite RFC-0005 REQ-HRN-080 in place of REQ-HRN-282,
  which it supersedes (RFC-0005 v1.17); adds an Unresolved question on
  linting `workflow_run` workflows. After design review 65ce-12-1-4 round
  1, T27 states that the review runs only for pull requests from this
  repository (fork pull requests get no OIDC exchange and no comment,
  REQ-SEC-160 kept) and that agents read its comment as data (D7141-029).
  Doc review 65ce-12-1-5-docrev-rfc0004 (no requirement changed): the
  Summary names RFC-0016; T14's job list groups the jobs by workflow; T27
  states REQ-DLV-074's action for a refused exchange; the Unresolved
  question names REQ-SEC-161 as the requirement REQ-SEC-170 would
  supersede.
- v1.24 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions;
  D7141-041, D7141-056): REQ-SEC-166 supersedes 151 (D717a-013, 014, D40ff-008);
  updates note, Test plan, T13 (RFC-0008 REQ-BLD-129 to 133,
  Dependabot/`pins`/`zizmor`), T14 (REQ-BLD-134 to 136, `/merge` D717a-012,
  `workflows: write` D717a-015), T24 (RFC-0007 REQ-HRN-105 replacing superseded
  100) and T26 (Plan B `launchd`, D717a-017, RFC-0014 REQ-HRN-150). Doc review
  4dfd-9-docrev-rfc4 (no requirement changed): updates T24 and T26 mappings,
  fixes typo in T13 and tightens Test plan and T26 wording.
- v1.23 (2026-12-12, mission 717a-8-macos-signing), by pull request
  (D7141-056); all frozen accepted IDs stay intact (D7141-041):
  - Supersedes REQ-SEC-162 with REQ-SEC-165 (in reserved `REQ-SEC-150` to
    `199`, with D40ff-008 failure action) so CI builds every release
    binary, bundle and non-macOS artifact from the release tag while macOS
    artifacts may undergo local Developer ID signing, notarization,
    stapling and re-archiving or repacking of the CI-built `viewsesh.app`
    (RFC-0008 REQ-BLD-118, 124 to 126; D7141-156), verified in Stage 2
    against Stage 1's `Resources/app.asar` SHA-256 and build identity
    (REQ-BLD-121, 127). Updates Test plan accordingly.
  - Updates T13 and T21 to map REQ-SEC-165 (replacing REQ-SEC-162 in T13)
    and RFC-0008 v1.21's REQ-BLD-117 to 127 (replacing superseded
    REQ-BLD-065 and 096; D7141-153, D7141-156) and restates their residual
    risks for local Mac signing: no Apple signing credential lives in
    GitHub secrets (REQ-BLD-119), so a stolen GitHub token alone cannot
    sign an update manifest or a macOS artifact, while compromise of the
    maintainer's Mac (holding both Developer ID and `viewsesh-notary`
    keychain credentials and the Ed25519 manifest key) paired with release
    publication can sign both.
  - Updates T16 to map REQ-BLD-119, 123 and 126, add local macOS signing
    (Developer ID and `viewsesh-notary`) beside RFC-0010 REQ-SEC-311 in
    the release boundary, and record the cross-harness residual risk
    (Claude Code, Cursor, Antigravity; D717a-003) that credential-read
    denies (REQ-SEC-155, 164) do not stop an unsandboxed local shell from
    invoking `npm run release:sign`, `codesign`, `xcrun notarytool` or
    `security` while the login keychain is unlocked (D7141-064, D7141-153).
  - Design review 7edc-1-desrev-macos-signing (round 1) applied: B1
    (REQ-SEC-165 superseding REQ-SEC-162), B5 (REQ-BLD-117 to 127
    mappings) and B6 (T16 mapping and residual risk).
  - Doc review 7edc-4-docrev-rfc4 applied (no requirement changed): fixes
    MD060 on the three v1.23-changed tables, tightens v1.23 prose and
    aligns REQ-SEC-165 test-plan wording.
  - Compliance verification 7edc-5-compliance-verifier applied: aligns
    REQ-SEC-165 and its Test plan row so Stage 2 verifies Stage 1's
    attested macOS build-record workflow artifact (when `macosSigned:
    true`) and verifies the unsigned macOS draft asset via
    `gh attestation verify` when `macosSigned: false`.
- v1.22 (2026-12-12, mission 717a-2-decisions-allow-rules, delegate
  104d-3-rfc5-rfc4-rfc14), by pull request (D7141-056); all frozen accepted
  IDs stay intact (D7141-041), including REQ-SEC-155 and REQ-SEC-164:
  - Adds a cross-harness parity note below the Requirements table framing
    REQ-SEC-155 (Claude Code and Cursor) and REQ-SEC-164 (Antigravity) as
    one credential-read deny intent enforced through each harness's native
    permission rules or `PreToolUse` hook (D717a-003).
  - Updates T13 and T16 to map RFC-0008 REQ-BLD-116 in place of superseded
    REQ-BLD-073 (removing D7141-102 wait text) and records the cross-harness
    allow intent (checked-in allow rules in Claude Code and Cursor, and
    Antigravity turbo mode; RFC-0005 REQ-HRN-282, D717a-002, D717a-003,
    D717a-004), relying on server-side rulesets, protected environments,
    token RBAC and local manifest signing (RFC-0010 REQ-SEC-311) while
    keeping credential-read denies active.
  - Updates T14 to map REQ-BLD-113, 114, 115 and 116 and note the
    cross-harness allow intent for `gh pr create`, `gh pr merge` and
    `npm run repo:settings`, bounded by server-side rulesets and token RBAC.
  - Updates T24 to replace superseded REQ-BLD-054, 086 and REQ-HRN-101 with
    REQ-BLD-111, 112 and REQ-HRN-102, 103, 104 (closing RFC-0008 v1.19's
    follow-up) and note the cross-harness allow intent for `gh pr create`
    and `gh pr merge` (D717a-002, D717a-003, RFC-0005 REQ-HRN-282).
  - Updates T26 and the note below the Threats table for D717a-001: viewsesh
    keeps one `main`-scoped Anthropic OIDC federation rule, pull-request
    reviews stay session-driven, and T26 covers `harness-eval.yml` on `main`
    alone.
  - Doc review 104d-9-docrev-rfc4 (no requirement changed): aligns T13, T14,
    T16 and T24 with D717a-002 (Antigravity turbo mode without a checked-in
    allow file) and RFC-0008 "Security and privacy" (maintainer-token admin
    and deployment-approval reach), updates Motivation for D40ff-006, T14
    for App-credential gating and T26 for Cursor local eval parity, and
    tightens wording in the Requirements and Threats notes.
- v1.21 (2026-12-11, mission 40ff-12-rfc5-4-14-agy), by pull request
  (D7141-056); all frozen accepted IDs stay as they were (D7141-041):
  - Adds REQ-SEC-164 (within REQ-SEC-150 to 199, mapped to T16) for
    Antigravity's checked-in `.agents/hooks.json` `PreToolUse`
    credential-read guard (`read_file`, `run_command` and recursive
    string-argument scanning on `call_mcp_tool|mcp_.*`), noting
    `.agents/settings.json` is ignored and user-level `permissions.deny`
    lacks globs and is case-sensitive; the top-level fail-closed error
    handler and remediation message live in RFC-0005 REQ-HRN-274 (also
    mapped to T15 and T16), keeping one obligation per ID (D40ff-001, D40ff-008;
    [research 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md)).
  - Documents the Antigravity workspace hook fail-open residual risk
    (exit 1 and exit 2 fail open in `agy` 1.5.28; only exit 0 with
    `{"decision":"deny"}` blocks, with no per-hook `failClosed` field)
    in T15, T16 and T24, with its defensive `try/catch` mitigation,
    layered user-level `permissions.deny` guidance and git/CI guarantees.
  - Maps RFC-0008 v1.16's issue-writing jobs (`gate-review`,
    `harness-status`, `harness-review`, beside `report-failure`; RFC-0005
    REQ-HRN-264, RFC-0014 REQ-HRN-208 and 242), RFC-0005 v1.9's
    compliance-verifier gate (REQ-HRN-278, D40ff-010) and RFC-0008 v1.19's
    curated `merge.yml` workflow (D40ff-009) in T14, updates T16 with the
    local scheduled evaluation residual risk (RFC-0014 v1.2), updates T24
    with Option B multi-paragraph squash checks, `merge.yml` and
    `jose@nobul.tech` (D40ff-002, D40ff-004, D40ff-009), and updates T26
    with `harness-eval`'s no-`issues: write` / `persist-credentials: false`
    split (REQ-HRN-242) and artifact/cache tampering residual risk
    (RFC-0008 v1.16, RFC-0014 v1.2).
  - Design review 2b3f-1-desrev-agy round 1 (accept after fixes) applied:
    narrowed REQ-SEC-164 to a single obligation with explicit MCP
    argument-path scanning (delegating internal-error handling to RFC-0005
    REQ-HRN-274) and mapped REQ-HRN-278 in T14 and REQ-HRN-242 in T26.
- v1.20 (2026-12-10, mission 7141-83-accept, writer 745c-9): the fixes of
  conformance review 745c-4 (accept after fixes). One obligation per ID (F1 to
  F4): REQ-SEC-150 keeps the unmapped requirement and new 159 takes the threat
  with neither a requirement nor a residual risk (T0 maps both); 152 keeps the
  SHA pins, new 160 takes the fork jobs' read-only token and no secrets, and new
  161 no fork checkout under `pull_request_target` (T14 and T26 map all three);
  153 keeps the published checksums, attestation and SBOM, and new 162 takes the
  build by CI from the release's tag (T13); 158 keeps the reporting channels,
  and new 163 takes the synthetic reproduction (T17); the test rows split the
  same way. REQ-SEC-155 cites D7141-064, and T16's residual risk says what the
  deny rules miss and that the maintainer may bypass them (F8). The table maps
  RFC-0005's REQ-HRN-044 (T12) and 053 (T14), RFC-0007's REQ-HRN-018 and 019
  (T24) and 024 (T12), and RFC-0014's REQ-HRN-228 (T15) and 231 (T16) (F9). The
  assets add the Anthropic workspace and its billing, and trust boundary 8 is CI
  to the Anthropic API (F10). The note under the table says RFC-0008's CI review
  action will share T26 once it is added (F11); the Motivation admits a stated
  residual risk in place of a requirement (F12); a sentence after the
  Requirements table points toolchain runtimes and GitHub Actions to RFC-0008
  REQ-BLD-088 (D7141-080, F13). Session commander ruling 745c-16 (F5), review
  after: REQ-SEC-151 accepts, for a Dependabot pull request (RFC-0008
  REQ-BLD-055), a record the evaluation index holds, and its test row adds that
  case. Session commander ruling 745c-17 (F6, and F7 in its "if F6 is yes"
  form), review after: REQ-SEC-150 skips a requirement marked superseded, as
  RFC-0008's `trace` does (REQ-BLD-041, 042), its test row adds a superseded
  fixture, T19 drops REQ-SEC-257 and T21 drops 307. The splits of the mission's
  other RFCs follow: T4 maps RFC-0003's REQ-SEC-103 to 105 (split from 100), T12
  its 106 to 109 (from 101 and 102) and T7 its REQ-ING-028 (from 008); T6 maps
  RFC-0002's REQ-SEC-095 to 098 (from 060) and T10 its REQ-STO-102 (from 029);
  T8 maps RFC-0001's REQ-UI-119 (from 097) and T25 its REQ-UI-121 (from 116);
  T25 maps RFC-0013's new REQ-PTH-033 (a process deletes its own `work/<id>/` at
  exit). RFC-0013's REQ-LOG-039 (from 014: the throttle's log record) stays
  unmapped, since T5 and T25 rest on the drop, which 014 keeps. The commander's
  D7141-154 (RFI 7141-131): T20 maps RFC-0013's new REQ-SEC-534 to 536 (a synced
  or unknown location confirmed at every open until confirmed, and refused by
  the CLI without that confirmation or `--allow-synced`), 537 (a declined
  confirmation opens no library; session commander ruling 745c-12-1, review
  after) and REQ-CLI-113 (the flag); its residual risk adds that
  `--allow-synced` opens such a location with a warning only (re-check
  745c-12, R10).
- v1.19 (2026-12-09, mission 7141-76-oidc-docs): new T26, a CI job that
  can request GitHub OIDC tokens minting Anthropic access through the
  federation rule (D7141-142, D7141-143; RFC-0014 v1.1), mapped to
  REQ-SEC-152 and RFC-0014's REQ-HRN-226, 234 and 237, with its residual
  risks, and the note under the threat table names it. T19 adds RFC-0009's
  new REQ-SEC-265, which supersedes REQ-SEC-257 for an export's permissions
  on Windows (the inherited ACL, RFC-0002 REQ-SEC-094, D7141-135). Doc
  review a464-5: the Summary and the note under the threat table name
  RFC-0014 among the RFCs whose requirements the table maps; T26's
  residual risk says the rule accepts only jobs outside a GitHub
  environment, as RFC-0014 says.
- v1.18 (2026-12-09, mission 7141-74-files-logging-rfc, from
  [RFC-0013](0013-application-files-and-logging.md)'s "Changes other
  documents need"): the threat table maps RFC-0013's REQ-SEC-500 to 533
  and RFC-0010's new REQ-SEC-316. New T25: record text or paths leaving
  the library by a side door (logs, SQLite's temporary files, crash
  dumps, Chromium's storage, the OS temporary directory, OS search
  indexes, backups), mapped to REQ-SEC-505 to 511, 518 to 523, 525 to
  529, 532 and 533, REQ-LOG-012 to 014 and 033, and REQ-PTH-001, 014 and
  015, with its residual risks (D7141-028, 130, 134); T4 adds 524 (macOS
  consent prompts); T5 adds the log caps and the relay limit
  (REQ-LOG-014, 020 to 023, 035, 037); T12 adds the log privacy rules
  (525 to 528); T20 adds network and synced locations, modes, the umask
  and Windows ACLs (500 to 504, 512 to 517, 530, 531) and their
  residual risks; T21 adds 316. Summary and Motivation name RFC-0013.
  The REQ-SEC-150 check finds 26 threats (T0 to T25) and every defined
  `REQ-SEC` ID mapped. Doc review fef5-13: wording only; T20's residual
  risk adds the CLI's warning (REQ-SEC-531). Conformance review fef5-11:
  T10 and T20 add RFC-0002's new REQ-SEC-094 (the Windows ACL, split from
  061), and "Out of scope" says so; T2 adds RFC-0011's new REQ-SEC-353
  (Show Logs Folder); T20 adds RFC-0001's new REQ-UI-117 and 118 and T25
  its REQ-UI-115 and 116 (the first-run notice); T25's residual risks
  add Windows backups, which honour no `CACHEDIR.TAG`, and say that
  viewsesh adds no macOS-only marker, so Spotlight may index the
  library's file names and sizes, though it extracts no text (D7141-146).
  Doc review 2cd1-6: wording only.
- v1.17 (2026-12-09, mission 2e00-16-amend-rfc4-8, from
  [RFC-0012](0012-search.md)'s "Changes other documents need"): the threat
  table maps RFC-0012's REQ-SEC-450 to 473: T3 452, 453 and 462 to 464;
  T5 454, 465 and 466; T6 455 and 467 to 471; T9 457 and 473, with
  REQ-SRC-002 and 121 to 125; T12 456 and 472; T13 450, 451 and 458 to
  461, with RFC-0008's new REQ-BLD-103 (model releases). New residual
  risks replace "none known" in T2 (`allow-jit` under the macOS hardened
  runtime) and T9 (records crafted to rank high), and are appended in T5
  (the hours a large library takes to embed), T12 (the unencrypted
  vectors in the library folder) and T13 (the third party's ONNX
  conversion). Summary and Motivation name RFC-0012 among the RFCs it
  cross-checks.
- v1.16 (2026-12-09, mission 7141-66-ui-rfc): T2, T3 and T8 map RFC-0011's
  REQ-SEC-350 to 352: T2 the release menus with no developer items (350)
  and the settings channel (352), T3 the menus that open no URL (350), T8
  OS chrome that shows no transcript-derived text (351). Summary and
  Motivation name RFC-0011 among the RFCs it cross-checks.
- v1.15 (2026-12-09, mission 7141-63-req-splits): RFC-0001 v1.12 and
  RFC-0002 v1.11 split their compound requirements, one obligation per
  ID; each threat that cited a split ID now also cites its new parts
  (T1 to T8, T10 to T12, T20), and T5 swaps REQ-UI-057 for 094, its
  nesting part. The REQ-SEC-150 check finds every REQ-SEC ID mapped.
  Doc review 01ea-11: wording only.
- v1.14 (2026-12-09, mission 7141-62-rfc8-accept, from mission 7141-60's
  follow-ups): T24 maps RFC-0007's REQ-HRN-023 (when an agent
  squash-merges a pull request, the commit message carries every
  distinct attestation of its commits). Its threat adds a squash commit
  that drops one, and names the address the commander chose for the
  merging account as a legitimate author of the squash commit of a pull
  request with any agent commit (D7141-104). Doc review 9deb-4: wording
  only. Then RFC-0008's REQ-BLD-025 (the build identity holds no host
  name, user name or path) maps to T12, whose threat adds a screenshot;
  062 (a release publishes only after each artifact passed its
  packaging, smoke and network runs) to T3 and T13; and 065 (signing and
  notarizing where secrets are configured) to T13 and T21. These are the
  security requirements RFC-0008's "Security and privacy" lists that no
  threat yet mapped (RFI 9deb-3-2 of conformance check 9deb-3). Doc
  review 9deb-10: wording only.
- v1.13 (2026-12-09, mission 7141-60-squash-merge): T24 maps RFC-0007
  v1.3's REQ-HRN-100 (`attest squash-body` sets the squash commit's
  author) and 101 (`attest check-commit` checks the commit each push
  brings to `main`), which follow the commander's D7141-103: pull
  requests merge by squash only. T24's residual risk adds his D7141-104:
  a squash commit's author is the merging account, so only its
  attestation trailers record the agents.
- v1.12 (2026-12-09, mission 7141-58-rfc8-followup): T13 maps RFC-0008's
  REQ-BLD-068 (Dependabot holds new versions to REQ-SEC-151's age) and
  T14 its REQ-BLD-095 (only `platforms.yml`'s `report-failure` job may
  write issues, and only for a run on the project's `main`), the two
  security requirements acceptance review 7141-55 found unmapped
  (finding N6). T13's and T16's residual risks say REQ-BLD-073's deny
  rules are not in place (D7141-102). Doc review 3fff-2, wording only:
  T16's residual risk reads "once the rules are in place".
- v1.11 (2026-12-09, mission 7141-54-followups): T13 maps RFC-0008's
  REQ-BLD-010 (Node installed only from checksum-checked official
  archives), 094 (pins moved by automated pull requests) and 096 (the
  macOS signed-build constant), the security requirements of RFC-0008
  v1.4 that no threat yet mapped (doc reviews 6868-7 and 6868-10 of
  RFC-0008). Doc review 2c6d-3, wording only: T13's residual risk adds
  that setup-node runs only until REQ-BLD-010's download replaces it
  (D7141-093); the Summary and the note under the threat table name
  RFC-0005, whose REQ-HRN-007 and 017 T15 maps, and the note no longer
  calls T21 to T23 RFC-0010's proposal, RFC-0010 being accepted
  (D7141-097).
- v1.10 (2026-12-09, session commander, RFI 7141-52-2): T13's residual
  risk says which builds are unsigned (D7141-090), what a Developer ID
  certificate held as a `release` secret risks, and that three GitHub
  Actions run under D7141-093's exception.
- v1.9 (2026-12-09, mission 7141-52-updates-sync): T21 and T23 follow
  RFC-0010 v1.3 and D7141-090 (one manifest key on the maintainer's
  machine, no offline next key; macOS builds can be signed). T21's
  residual risk says what a lost or stolen key means and that only
  unsigned Windows updates rely on the manifest key alone; T23's follows
  Windows' conditional route. T21 also maps RFC-0010's new REQ-SEC-315
  (a key change fails unless the old key signs or is marked lost); no
  other mapping changed.
- v1.8 (2026-12-09, session commander, from mission 7141-46's proposal
  3): RFC-0008 v1.2's REQ-BLD-087, 088, 091 and 093 map to T13,
  REQ-BLD-089 to T2 and T13, and REQ-BLD-090 and 092 to T15.
- v1.7 (2026-12-09, mission 7141-48-cross-sync): T10 names concurrent
  writers and maps RFC-0002's one-writer requirements (REQ-STO-020 to 024,
  029) and RFC-0001's REQ-STO-007.
- v1.6 (2026-12-09): REQ-SEC-151 allows a younger security-fix release
  of an approved package (D7141-070); REQ-SEC-150 covers every RFC with a
  `REQ-SEC` range. The threat table maps RFC-0008's security requirements
  (T13 to T16), RFC-0001 v1.7's content rendering (T1, T5, T8), RFC-0009's
  exports (T1, T2, T5, T8, T10, T12, T18, T19) and RFC-0010's updates (T3,
  new T21 to T23, as RFC-0010 proposes them); the commit-identity
  requirements of RFC-0008 and RFC-0007 get T24. Trust boundary 4 and the
  assets admit the update process, and adversary A6 reaches it. The
  workflow linter and SBOM tool are approved (D7141-063).
- v1.5 (2026-12-09): REQ-SEC-158 also names `info@nobul.tech`
  (D7141-055); T3, T4 and T6 map RFC-0001's REQ-SEC-021; T13 names the
  SBOM's gap (Electron's bundled binaries).
- v1.4 (2026-12-08): T20 maps RFC-0002 v1.6's REQ-SEC-067 and 068.
- v1.3 (2026-12-08): the development-agent sandbox requirement,
  REQ-SEC-157, is dropped and its ID left unused (D7141-052); T16's
  residual risk says so.
- v1.2 (2026-12-08): RFC-0001 v1.6's REQ-SEC-019 and REQ-SEC-020 join
  the threat table (T2, T12); T2 covers launch by another process.
- v1.1 (2026-12-08): RFC-0006's security requirements join the threat
  table (T18, T19); IDs narrowed to REQ-SEC-150 to 199.
- v1.0 (2026-12-08): first version.

## Summary

One table names every threat to viewsesh, its users and the repository,
and maps each to the requirements that defend against it or to the risk
that remains. It cross-checks the security requirements of
[RFC-0001](0001-architecture.md),
[RFC-0002](0002-data-model-provenance-dedup.md),
[RFC-0003](0003-ingest-adapters.md),
[RFC-0006](0006-exports-and-bates-numbering.md),
[RFC-0009](0009-session-exports.md), [RFC-0010](0010-updates.md),
[RFC-0011](0011-user-interface.md), [RFC-0012](0012-search.md) and
[RFC-0013](0013-application-files-and-logging.md), maps the
repository requirements of [RFC-0005](0005-agent-harness.md),
[RFC-0007](0007-agent-attestation.md),
[RFC-0008](0008-repository-build-release.md),
[RFC-0014](0014-harness-evaluation.md) and
[RFC-0016](0016-change-delivery-lifecycle.md), and adds requirements for
two areas they leave open: the supply chain, and the agents that build
viewsesh.

## Motivation

Transcripts are hostile input: they hold web pages, tool output and model
text written by third parties, along with the user's secrets and personal
data ([D7141-043](../docs/decisions.md)). viewsesh is meant for legal
matters (D7141-006), so a defect that alters or leaks evidence does the
most harm. RFC-0001 to RFC-0003, RFC-0006 and RFC-0009 to RFC-0013 each
own the threats of their components (RFC-0001,
["Security and privacy"](0001-architecture.md#security-and-privacy)); this
RFC checks that the set is complete.

The research adds two areas:

- **The agents that build viewsesh.** A developer machine holds the real
  corpus (private data), reads third-party content and can push to a public
  repository: the three conditions for data theft by prompt injection
  ([7141-9](../docs/research/7141-9-sweep-practice-findings.md) finding 1;
  [7141-8](../docs/research/7141-8-sweep-academic-findings.md) F14). Agents
  may read real corpus records (D7141-029), and the repository is public
  from day 1 (D7141-010).
- **The supply chain.** Dependencies, CI and releases
  ([7141-5](../docs/research/7141-5-oss-devops-plan.md) sections 4.2, 8 and
  9; [agentic development](../docs/engineering/agentic-development.md),
  section I).

Following agentic development section I (non-authoritative reference,
D40ff-006), every threat gets a requirement and a failing test before its
defence, or a stated residual risk (REQ-SEC-159; 7141-8 F15, D7141-003).

## Requirements

IDs are REQ-SEC-150 to 199
([reserved ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-150 | If a `REQ-SEC` requirement of any RFC that is not marked superseded (RFC-0008, "Script contract") maps to no threat in the threat table (Design, "Threats"), then a CI check shall fail. [example] |
| REQ-SEC-151 | Superseded by REQ-SEC-166 (v1.24). When a pull request adds or changes a dependency, CI shall fail unless the package exists on its registry, the lockfile pins it, the pull request names its tool-evaluation record or, for a Dependabot pull request (RFC-0008 REQ-BLD-055), the evaluation index holds its record, and its version is at least 30 days old or is a patch or minor release of an already-approved package, in the same major version and from the same publisher, whose published advisory or release notes name a security fix that the pull request cites (D7141-070). [example] |
| REQ-SEC-166 | Superseded by REQ-SEC-199 (v1.26). When a pull request adds or changes a dependency (direct or transitive), CI shall fail unless the package exists on its registry, the lockfile pins an exact version, its package key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, and its full packument `time[<version>]` is at least 30 days old or is a patch or minor release of an already-approved package in the same major line (rejecting unapproved `<30d` transitives in v0.0, D717a-014) whose publisher matches via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap and whose non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes name a security fix (D7141-070, D717a-013); if any check fails or an upstream API errors after three retries, then CI shall fail closed (exit 1 on policy failure, exit 2 on API error), name the package, failed criterion or endpoint and eligibility UTC date, and instruct the author to wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, add a `/tool-eval` record and `approvedPackages` entry, open a commander approval RFI or re-run CI (D40ff-008). [example] |
| REQ-SEC-199 | When a pull request adds or changes a dependency (direct or transitive), CI shall fail unless the package exists on its registry, the lockfile pins an exact version, its package key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, and its full packument `time[<version>]` is at least 30 days old or is a patch or minor release of an already-approved package in the same major line (rejecting unapproved `<30d` transitives in v0.0, D717a-014) whose publisher matches via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap and whose non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes name a security fix (D7141-070, D717a-013), or a version-scoped `approvedPackages` entry lists its exact version under a commander decision (RFC-0008 REQ-BLD-190, D65ce-018); if any check fails or an upstream API errors after three retries, then CI shall fail closed (exit 1 on policy failure, exit 2 on API error), name the package, failed criterion or endpoint and eligibility UTC date, and instruct the author to wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, add a `/tool-eval` record and `approvedPackages` entry, open a commander approval RFI or re-run CI (D40ff-008). [example] |
| REQ-SEC-152 | Every GitHub Action that a workflow uses shall be pinned by full commit SHA. [example] |
| REQ-SEC-153 | Each release shall publish `SHA256SUMS`, a GitHub artifact attestation (SLSA provenance) and an SBOM for its artifacts. [example] |
| REQ-SEC-154 | The pre-commit hook and CI shall scan every added or changed file for secrets and fail on a finding, except tokens listed as synthetic in the scanner's allow-list. [example] |
| REQ-SEC-155 | The checked-in Claude Code and Cursor settings shall deny agent reads of SSH keys, cloud credentials, `.env` files and the credential list of RFC-0002 and RFC-0003 (D7141-064). [example] |
| REQ-SEC-156 | The corpus tier shall write to its output, logs and files only counts, hashes, byte offsets, locators and catalogue vocabulary, never record content. [property] |
| REQ-SEC-158 | `SECURITY.md` shall direct reports to GitHub private vulnerability reporting or to `info@nobul.tech` (D7141-055). [example] |
| REQ-SEC-159 | If a threat in the threat table names neither a requirement nor a residual risk, then a CI check shall fail. [example] |
| REQ-SEC-160 | A workflow job that runs for a pull request from a fork shall run with a read-only token and no secrets. [example] |
| REQ-SEC-161 | No workflow shall check out a fork's code under `pull_request_target`. [example] |
| REQ-SEC-162 | Superseded by REQ-SEC-165 (v1.23). Each release's artifacts shall be built by CI from the release's tag. [example] |
| REQ-SEC-165 | CI shall build every release binary, application bundle and non-macOS artifact from the release's tag, while macOS release artifacts may undergo local Developer ID signing, notarization, stapling and re-archiving or repacking of the CI-built `viewsesh.app` via `npm run release:sign` (RFC-0008 REQ-BLD-118, 124 to 126; D7141-156); if Stage 2 verification detects an unattested Stage 1 artifact (any non-macOS draft asset, the unsigned macOS draft asset when `macosSigned: false`, or Stage 1's macOS build-record workflow artifact when `macosSigned: true`), a wrong tag ref, or a signed macOS bundle whose `Resources/app.asar` SHA-256 or build identity differs from Stage 1's attested build record, then `release.yml` shall fail before `publish`, name the failing artifact and check, and direct the maintainer to re-dispatch with `--ref <tag>`, rerun `npm run release:sign -- <tag>` or rerun Stage 1 (RFC-0008 REQ-BLD-121, 127; D40ff-008). [example] |
| REQ-SEC-163 | `SECURITY.md` shall ask each reporter for a synthetic reproduction, never a real transcript. [example] |
| REQ-SEC-164 | The checked-in `.agents/hooks.json` `PreToolUse` credential-guard hook shall deny Antigravity agent calls (`read_file`, `run_command` and `call_mcp_tool\|mcp_.*`) whose path, command line or string argument values (scanned recursively across `toolCall.args` and nested `Arguments`) match SSH keys, cloud credentials, `.env` files or the credential list of RFC-0002 and RFC-0003 case-insensitively by exiting 0 with `{"decision":"deny","reason":"..."}` (D7141-064, D40ff-001). [example] |

Toolchain runtimes and GitHub Actions follow REQ-SEC-199's age and its
security-fix exception through RFC-0008 REQ-BLD-131 (D7141-080, D717a-013).

REQ-SEC-155 (Claude Code and Cursor) and REQ-SEC-164 (Antigravity) enforce
one credential-read deny intent across all supported harnesses, through
each harness's native permission rules or `PreToolUse` hook (D717a-003).

## Design

### Assets

- The integrity of stored evidence: source bytes, records, custody log and
  exports (RFC-0002).
- The privacy of transcript content: secrets, personal data, client
  matters.
- The user's machine, reachable through the renderer, the parsers and the
  update process.
- The public repository and the release artifacts.
- The developer's credentials and the real corpus on development machines.
- The Anthropic workspace that CI reaches through OIDC federation, and its
  billing (D7141-142).

### Adversaries

| ID | Adversary | Reaches viewsesh through |
| ---- | ----------- | -------------------------- |
| A1 | An author of hostile content: any web page, file, tool output or model text that an agent recorded | transcript bytes, file names, SQLite stores |
| A2 | A party that alters evidence after ingest | the library, exports, the custody log |
| A3 | A compromised dependency, Action or build step | `package.json`, workflows, releases |
| A4 | A malicious contributor | pull requests, issues, comments |
| A5 | An attacker steering a development agent by prompt injection | corpus records, web pages, issues the agent reads |
| A6 | An attacker who controls a network path or GitHub's responses | update requests and release assets (RFC-0010) |

Out of scope:

- Malware running as the same OS user: the library is unencrypted
  (D7141-028), owner-only on macOS and Linux and under its folder's
  inherited ACL on Windows (RFC-0002 REQ-SEC-061, 094). The release build
  still refuses the launch paths such a process could use to drive it
  (fuses and debugging switches, T2).
- Physical access and a compromised OS.
- Bytes a harness wrote wrong before ingest: RFC-0002 attests only to bytes
  since ingest.

### Trust boundaries

1. Source files to ingest: every byte is hostile (RFC-0002, RFC-0003).
2. Parse process to store process: the parse process holds no library
   handle (RFC-0002 REQ-SEC-060).
3. Renderer to main process: IPC by sender, channel, schema and token
   (RFC-0001).
4. The app to the network: only the update process, to GitHub
   (D7141-061, RFC-0010); the CLI never.
5. Export files to their readers: escaped data, strict CSP (RFC-0001,
   RFC-0009).
6. Development agents to the corpus, credentials, network and the public
   repository.
7. Registries, CI and release infrastructure to users.
8. CI to the Anthropic API: a job's GitHub OIDC token exchanged under the
   federation rule (D7141-142, [RFC-0014](0014-harness-evaluation.md)).
9. Pull-request text to the Anthropic API: the automated API review passes
   PR text to the model as data
   ([RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review),
   T27).

### Threats

STRIDE: S spoofing, T tampering, R repudiation, I information disclosure,
D denial of service, E elevation of privilege.

| ID | Threat | STRIDE | Requirements | Residual risk |
| ---- | -------- | -------- | -------------- | --------------- |
| T0 | A defence with no modelled threat, or a threat with no defence | all | REQ-SEC-150, 159 | none |
| T1 | A script or markup in a record runs, loads or misleads in the renderer, an export or a reader of an export (a browser, a Markdown viewer, a JSON tool), through raw HTML, a link, an image or a terminal escape | T, E | REQ-SEC-001, 004, 005, 011, 252, 253, 254, 255, 256, 264, REQ-UI-007, 057, 059, 091, 092, 093, 094, 099, REQ-EXP-006, 007, 009, 014, 025 | a Chromium flaw, or a flaw in the Markdown parser; Electron is kept current and the renderer builds only allow-listed elements |
| T2 | A compromised renderer, or a process that launches the app, reaches the host: IPC abuse, a path or file name it supplies, `shell` calls, Node through fuses, debugging switches | E | REQ-SEC-002, 006, 007, 008, 014, 015, 017, 019, 022, 023, 024, 025, 026, 027, 028, 029, 030, 262, 350, 352, 353, 401, REQ-BLD-089 | under the macOS hardened runtime every process that runs Node holds `allow-jit`, as Electron's V8 needs (RFC-0008, spike S1 of mission 7141-67), which widens what an exploited flaw in one could do |
| T3 | Data leaves the machine through a request from content or code | I | REQ-SEC-003, 009, 010, 021, 031, 032, 300, 301, 309, 314, 350, 400, 452, 453, 462, 463, 464, REQ-BLD-062 | the update check itself (T22) |
| T4 | Ingest reads outside the chosen root, or writes beside a source: traversal, links, devices, cloud placeholders, its own library, a path inside a record | T, I | REQ-SEC-021, 050, 051, 052, 053, 062, 063, 064, 069, 070, 071, 072, 073, 074, 075, 076, 093, 100, 103, 104, 105, 400, 524, REQ-ING-039, 040 | none known |
| T5 | Resource exhaustion: long lines, bombs, deep nesting, large pages, export memory, one failing file | D | REQ-SEC-012, 018, 033, 047, 054, 055, 056, 057, 066, 077, 078, 079, 080, 081, 260, 454, 465, 466, REQ-UI-094, REQ-LOG-014, 020, 021, 022, 023, 035, 037 | a slow ingest on a huge but valid store; embedding a library of tens of GB takes hours (RFC-0012, spike S2), during which semantic coverage is partial and labelled |
| T6 | Hostile SQLite: malformed files, slow statements, schema tricks, a tampered library | T, D, E | REQ-SEC-021, 059, 060, 065, 084, 085, 086, 087, 088, 095, 096, 097, 098, 400, 455, 467, 468, 469, 470, 471 | a SQLite flaw; `node:sqlite` is kept current, and Node's permission model does not confine it (spike 7141-32) |
| T7 | Parser confusion: prototype keys, duplicate keys, number coercion | T | REQ-SEC-058, 082, 083, REQ-ING-008, 028 | none known |
| T8 | Deceptive text: terminal escapes, bidirectional and invisible characters, invalid UTF-8, formatting or column shifts that hide content | S, T | REQ-SEC-254, 351, REQ-UI-026, 027, 058, 059, 060, 095, 096, 097, 098, 099, 100, 119, REQ-CLI-005, 022, 023, 024, 025 | allow-listed SGR styles show without a marker in the formatted view; the raw toggle shows every escape |
| T9 | Search input changes the query | T | REQ-SEC-457, 473, REQ-UI-030, REQ-SRC-002, 121, 122, 123, 124, 125 | a record crafted to rank high (keyword stuffing, text tuned to sit near many query vectors) can push others down a result list; every keyword match stays listed, while the semantic leg keeps at most 200 (RFC-0012) |
| T10 | Evidence is altered after ingest, the custody log is cut or rewritten, two writers fork the chain or delete each other's working copies, or a failed or concurrent export leaves a partial export or a broken chain | T, R | REQ-SEC-061, 065, 087, 088, 094, 258, 259, REQ-PRV-021, 024, 035, 039, 070, 081, 082, 083, 084, REQ-STO-007, 020, 021, 022, 023, 024, 029, 035, 036, 037, 038, 039, 040, 041, 049, 056, 057, 102 | truncation of the newest entries is caught only against an anchor kept outside the machine (RFC-0002, "Custody chain") |
| T11 | A crash hides what was in progress | R | REQ-SEC-013, 016, 034, 035, 036, 037, 038, 039, 040, 041, 042, 043, 044, 045, 046 | none known |
| T12 | Secrets and credentials are exposed, or an export or a screenshot discloses more than the user meant | I | REQ-SEC-020, 048, 049, 101, 102, 106, 107, 108, 109, 261, 456, 474, 525, 526, 527, 528, REQ-PRV-011, 012, 054, 056, 057, REQ-ING-039, 040, REQ-BLD-025, REQ-HRN-024, 044 | secrets stay visible and searchable in v0.1, and secrets and personal data stay in exports until the v0.2 redaction overlays (D7141-013, D7141-043); the semantic index's vectors, derived from record text, sit unencrypted in the library folder and may reveal some of it (D7141-028, RFC-0012) |
| T13 | A dependency, Action or release is compromised | T, E | REQ-SEC-014, 152, 153, 165, 199, 450, 451, 458, 459, 460, 461, REQ-BLD-010, 015, 062, 064, 066, 077, 083, 089, 091, 103, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 129, 131, 132, 133, 140, 141, 230, 231, 232, 233, REQ-DEV-007, 020 | Windows and Linux builds are unsigned (D7141-012), and macOS builds until RFC-0008's local signing command (REQ-BLD-118, 124, 125) lands (D7141-090, D7141-156); because no Apple Developer ID certificate, private key or notarization credential is held as a GitHub secret (REQ-BLD-119, 123, D7141-153, D7141-156), a stolen GitHub token cannot publish a signed, notarized macOS artifact; instead, the maintainer's Mac holds both the Developer ID and `viewsesh-notary` login keychain credentials and the Ed25519 update-manifest key (RFC-0010 REQ-SEC-311) and re-signs and re-archives the CI-built macOS artifact locally before Stage 2 verifies `Resources/app.asar`, build identity and Stage 1 attestations (REQ-SEC-165, REQ-BLD-118, 121, 122, 124, 125, 127), so compromise of the maintainer's Mac — or an unsandboxed local process running as the maintainer's OS user while the login keychain is unlocked, especially if `codesign` has "Always Allow" access (T16) — can alter and sign both a macOS binary and an update manifest (though release publication still requires GitHub access); GitHub's checkout, setup-node and setup-python Actions run with advisories in the npm packages they bundle, by explicit exception until fixed releases ship, and setup-node only until REQ-BLD-010's checksum-checked Node download replaces it with the scaffolding (D7141-093); the SBOM lists npm packages but not the Chromium and Node binaries inside Electron, which no evaluated tool catalogs ([npm sbom evaluation](../docs/engineering/tool-evaluations/npm-sbom.md)); a security-fix release younger than 30 days may enter under D7141-070; a version that a version-scoped `approvedPackages` entry lists under a commander decision may enter younger than 30 days (D65ce-018, RFC-0008 REQ-BLD-231, 232); until issues #186 and #292 land, `ci:dependency-gate` reads `approvedPackages` from the pull-request head and validates `reason` by ID syntax rather than against a commander row in `docs/decisions.md` at the merge base, leaving `.github/**` `CODEOWNERS` review as the guard against self-approved young versions; until issue #386 aligns `tools/ci/src/release.ts` (REQ-BLD-230) to RFC-0010's `files`-array manifest schema, release-to-desktop manifest interoperability remains unproved offline; Dependabot's `github-actions` cooldown uses author-forgeable git `creatordate` on tag-backed SHA pins and fails open on errors, and its npm security updates pass global `--min-release-age=0` (potentially pulling `<30d` transitives), leaving fail-closed `ci:dependency-gate` (REQ-SEC-199, REQ-BLD-131, 233, D717a-014) as the authoritative security boundary; `zizmorcore/zizmor-action` couples CLI versions via internal `support/locks/`, mitigated by excluding it from Dependabot and bumping Action SHA and `with.version` atomically in `ci:pin-bump` (REQ-BLD-129, 131, 133); `pins.yml` alone mints a `viewsesh-bot` installation token with `workflows: write` (`schedule`/`workflow_dispatch` on `main`, `persist-credentials: false`, zero untrusted inputs, D717a-015; optional v0.2 split to `viewsesh-pins-bot`); supported harnesses allow release, repository-administration and publishing commands (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; RFC-0005 REQ-HRN-080, D717a-002, D717a-003, D717a-004), leaving server-side rulesets, protected environments and token RBAC (REQ-BLD-116) as the enforcement boundary; while agents still use the maintainer's token (D7141-084), that token holds administrator and deployment-approval rights, though both the offline manifest signature and local macOS signing credentials stay outside GitHub (RFC-0008, "Security and privacy"); the bundled model's ONNX conversion is a third party's, pinned by SHA-256, which stops a changed file but not one that was bad when pinned (RFC-0012, "Model supply") |
| T14 | A malicious pull request abuses CI or lands harmful code | T, E | REQ-SEC-152, 160, 161, REQ-BLD-053, 056, 095, 116, 134, 135, 136, REQ-HRN-053, 081, 208, 242, 278; review before merge (D7141-016) | an approval by a second human waits for a second maintainer (D7141-062); five CI jobs hold `issues: write` (RFC-0008 v1.16 and v1.26): `report-failure`, `harness-status` and `harness-review`, each the only one in its workflow, and `gate-review` and the planned `maintenance`, both in `gates.yml`; none runs a harness, and each writes figures and IDs only; a pull request's own code produces its `mutation` artifact for `gate-review`, so it could misstate mutants or run time (a misstatement toward `enforce` only makes the gate stricter, and the owner inspects the evidence before deciding, RFC-0008 v1.16); `merge.yml` (D40ff-009, D717a-012, RFC-0008 v1.22) triggers on `issue_comment` `/merge` only (no `pull_request_target` or `ready-to-merge` label surface) and holds squash-merge authority via a `viewsesh-bot` token scoped strictly to `contents: write` and `pull-requests: write` (never `workflows: write`, D717a-015), mitigated by `main`-only checkout (REQ-SEC-161), secret-free read-only `authorize`, actor authorization and green required checks, staying inactive when App credentials are unset; `pins.yml` alone requests `workflows: write` from `viewsesh-bot` strictly on `schedule`/`workflow_dispatch` on `main` with zero untrusted inputs (D717a-015); supported harnesses allow `gh pr create`, `gh pr merge` and `npm run repo:settings` (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; D717a-002, D717a-003, D717a-004, RFC-0005 REQ-HRN-080), bounded by server-side rulesets and least-privilege token RBAC (REQ-BLD-116); abuse of the automated API review that runs after `pr.yml` is T27 |
| T15 | A real transcript or secret reaches the public repository | I | REQ-SEC-154, REQ-HRN-007, 017, 228, 274, 286, 287, REQ-BLD-033, 035, 090, 092 | content pasted into an issue or a PR comment is not scanned; Antigravity workspace `PreToolUse` hooks fail open on exit 1, exit 2, process crash or timeout in `agy` 1.5.28 with no per-hook `failClosed` field ([research 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md)), mitigated for caught internal errors by top-level `try/catch` returning exit-0 `{"decision":"deny"}` (REQ-HRN-274), while git pre-commit hooks (REQ-HRN-017) and CI (`guard`, `ci:secret-scan`) remain the hard guarantee |
| T16 | Prompt injection steers a development agent to leak the corpus or credentials, or to push or publish harmful changes | I, T, E | REQ-SEC-155, 156, 164, REQ-BLD-056, 116, 119, 123, 126, REQ-HRN-080, 231, 274, 286, REQ-DLV-022 | agents read real corpus records (D7141-029) and run without a sandbox (D7141-052); supported harnesses allow PR, release, repository-administration (including `npm run repo:settings`) and publishing commands (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; D717a-002, D717a-003, D717a-004, RFC-0005 REQ-HRN-080, superseding REQ-HRN-282), admitting only the narrow GitHub MCP pull-request create and edit tool denies of RFC-0016 REQ-DLV-022 (D65ce-021, issue #309) so `gh` and its PR hook stay the single PR path, while leaving server-side rulesets, protected environments, token RBAC (REQ-BLD-116), local manifest signing (RFC-0010 REQ-SEC-311) and local macOS signing credentials (Developer ID and `viewsesh-notary`; REQ-BLD-119, 123, 126; D7141-153, D7141-156) as the release boundary (while the maintainer's token still reaches repository settings, deployment approvals and merges until agents move to a scoped agent token, D7141-084); credential-read denies (REQ-SEC-155, 164) stay active across all supported harnesses (D717a-003, D2882-026) while Phase 7 reconciles competing REQ-HRN-170, suggested REQ-HRN-172 (undefined on `main`, issue #308), legacy `.cursor/cli.json` retirement, and RFC-0014 REQ-HRN-202's pending `agents/deny-examples.json` fixtures; superseding REQ-SEC-155 waits until that retirement is verified on every surface; REQ-SEC-155's deny rules reach Claude Code's and Cursor's file tools, but not every shell command or script, Cursor's terminal or MCP tools, and the maintainer may bypass them for a session (D7141-064; [credential deny rules](../docs/engineering/credential-deny-rules.md), "What it does not stop"); similarly, across Claude Code, Cursor and Antigravity (D717a-003), REQ-SEC-155 and REQ-SEC-164 deny credential file reads rather than shell invocations of `npm run release:sign`, `codesign`, `xcrun notarytool` or `security`, leaving the residual risk that an unsandboxed local agent running on the maintainer's Mac while the login keychain is unlocked (especially with `codesign` "Always Allow") could invoke those tools unless the maintainer uses per-release "Allow" prompts or a separate locked keychain; Antigravity ignores `.agents/settings.json` and its user-level `permissions.deny` lacks globs, is case-sensitive and omits `run_command`, so REQ-SEC-164 relies on `.agents/hooks.json` `PreToolUse` hooks (`read_file`, `run_command`, `call_mcp_tool\|mcp_.*`), which fail open on exit 1, exit 2, process crash, missing Node or 30 s timeout in `agy` 1.5.28 (mitigated for caught internal errors by top-level `try/catch` returning exit-0 JSON deny with an actionable remediation message, REQ-HRN-274, D40ff-008, plus recommended layered user-level `permissions.deny` for home credential directories and MCP tools, while indirect shell-script reads still bypass); unattended local `harness:scheduled` runs execute on the maintainer's Mac with his harness sign-ins and `gh`, mitigated by temporary repositories and per-case allow-lists omitting `gh`, `git push` and network commands (REQ-HRN-231), leaving the residual risk of an agent reaching `gh` through an allow-listed command (RFC-0014) |
| T17 | A vulnerability report carries a real transcript | I | REQ-SEC-158, 163 | a reporter may ignore the request |
| T18 | A hostile PDF, HTML or session export, received from another party, attacks `viewsesh verify` | D, E | REQ-SEC-200, 263 | a flaw in the pinned extractor |
| T19 | A production or export writes outside its destination through a crafted prefix, stored value, name or zip entry | T | REQ-SEC-201, 250, 251, 265 | on Windows an export folder keeps the destination's inherited ACL, so another user who may write there can make an export fail by planting a name, which `O_EXCL` refuses ([RFC-0009](0009-session-exports.md), "Flow") |
| T20 | The library location harms the user's files or exposes evidence: a non-empty folder taken over, permissions changed recursively or left wide, working copies left behind, a library on a network file system or in a synced folder | T, I | REQ-SEC-067, 068, 089, 090, 091, 092, 094, 500, 501, 502, 503, 504, 512, 513, 514, 515, 516, 517, 530, 531, 534, 535, 536, 537, REQ-CLI-113, REQ-UI-117, 118 | a file reported at a wider mode stays as found until the user fixes it; on Windows a library keeps the ACL it inherits, which viewsesh does not check, and one outside the profile is only confirmed in the app and warned about in the CLI (D7141-135); the folders of sync clients viewsesh does not detect get no confirmation, only the first-run notice ([RFC-0013](0013-application-files-and-logging.md), "Location checks"); a CLI command given `--allow-synced` opens an unconfirmed synced or unknown location with a warning only (D7141-154) |
| T21 | A forged, replayed, downgraded or swapped update reaches the user's machine | S, T, E | REQ-SEC-301, 303, 304, 305, 306, 308, 310, 311, 312, 315, 316, REQ-BLD-117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 230, REQ-DEV-007, 020, 022, REQ-UPD-020 | the maintainer's Mac holds both the Ed25519 update-manifest key (REQ-SEC-311) and the macOS Developer ID and `viewsesh-notary` keychain credentials (D7141-153, D7141-156, RFC-0008 REQ-BLD-118, 119, 122 to 126), so a stolen GitHub token alone can sign neither an update manifest nor a macOS artifact, whereas an attacker who compromises the maintainer's Mac (or reaches those credentials from an unsandboxed local process while the login keychain is unlocked, T16) and can also publish a release (T13) can sign both a malicious macOS artifact and an update manifest that every install accepts until it has updated past a release that embeds a new key, and can raise an install's highest verified version, which only a release installed by hand resets; a lost key has no offline successor (D7141-090), so no installed build verifies a manifest signed by its replacement, and each falls back to REQ-UI-039's notice and a release installed by hand; a merged change that marks the key lost and adds another key, once the maintainer approves that release (REQ-SEC-315), gives a user who installs it by hand a build that trusts the new key ([RFC-0010](0010-updates.md), "Signing keys"); a genuine release older than the latest but newer than the running one, served by an attacker who controls GitHub's responses; a freeze shows only as REQ-UI-039's notice; unsigned Windows updates (D7141-012) rely on the manifest key alone, and on Linux, on macOS builds before the first Developer ID signed one and on portable copies the key guards only the notify route's notice; until issue #386 aligns `tools/ci/src/release.ts` (REQ-BLD-230) to RFC-0010's `files`-array schema and verifies the same signed bytes through both production readers, Stage 2 manifest checks and the desktop updater test different manifest shapes |
| T22 | The update check leaks data or tracks users | I | REQ-SEC-300, 302, 309, 314, REQ-UPD-003, 004, 005, 014 | GitHub sees each check's IP address and time, and each download's platform |
| T23 | An update interrupts evidence work, stalls the app or leaves it unable to start | D, T | REQ-SEC-313, REQ-UPD-009, 011, 012, 018 | an unsigned Windows update blocked by Smart App Control after install, with no rollback: Windows takes that route only if the Smart App Control spike passes (D7141-090), but each unsigned version builds its reputation anew ([RFC-0010](0010-updates.md), "Install routes"), and the release notes say how to reinstall the previous release |
| T24 | A commit misstates who made it: an agent's commit without its attestation, a squash commit that drops an attestation of its pull request's commits, an author address that is none of the project's, an allow-listed bot's, its signer's own or, for the squash commit of a pull request with any agent commit, the commander's merging address `jose@nobul.tech` (D7141-104, D40ff-004), or a bot exemption claimed by another author | S, R | REQ-BLD-055, 111, 112, REQ-HRN-018, 019, 020, 021, 022, 023, 102, 103, 104, 105 | trailers and author fields are claims, not proof: anyone who can push a branch can write them; a squash commit's author is the merging account (D7141-104, D40ff-004, or the PR author under `merge.yml`'s GitHub App token, D40ff-009), so only its attestation trailers record the agents; native GitHub web `COMMIT_MESSAGES` squash merges pass multi-paragraph trailer parsing (D40ff-002, D40ff-009), while blank or title-only squash bodies on `main` fail the `trailers` push job loudly with a specified recovery procedure (D40ff-008); an Antigravity `SessionStart` workspace hook crash or timeout fails open (`agy` 1.5.28), leaving `model` omitted or self-declared (`self=model`) while `ANTIGRAVITY_*` env vars in `run_command` still deterministically identify harness and session; supported harnesses allow `gh pr create` and `gh pr merge` (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; D717a-002, D717a-003, RFC-0005 REQ-HRN-080), relying on server-side rulesets, required checks and post-merge `trailers` verification (REQ-BLD-112, REQ-HRN-102); signed commits would add proof ([RFC-0007](0007-agent-attestation.md), "Alternatives") |
| T25 | Record text or paths leave the library by a side door: product logs, SQLite's temporary files, crash dumps, Chromium's storage, the OS temporary directory, OS search indexes or backups | I | REQ-SEC-505, 506, 507, 508, 509, 510, 511, 518, 519, 520, 521, 522, 523, 525, 526, 527, 528, 529, 532, 533, REQ-LOG-012, 013, 014, 033, REQ-PTH-001, 014, 015, 033, REQ-UI-115, 116, 121 | backups keep `viewsesh.db` with its record text, unencrypted (D7141-028); the OS's own crash handlers may keep process memory (D7141-130); on macOS no marker keeps Spotlight out, so it may index the library's file names and sizes in Application Support, though it extracts no text from them, as the first-run notice says (D7141-146); no Windows backup honours `CACHEDIR.TAG`, so a library the user places in a backed-up folder is backed up whole, `index/` and `work/` included; a path hash in a log can be matched by anyone who guesses the path (D7141-134); a compromised child process can still encode a few bytes per relayed log record, at most 100 records a second ([RFC-0013](0013-application-files-and-logging.md), "Security and privacy") |
| T26 | A CI job that can request GitHub OIDC tokens mints Anthropic access through the single `main`-scoped federation rule (D7141-142, D717a-001): merged code or a workflow change on `main`, or an agent under test in `harness-eval.yml`, uses the workspace's API | S, E | REQ-SEC-152, 160, 161, REQ-HRN-150, 226, 234, 237, 242, REQ-DLV-071; Proposed RFC-0022 (#343): REQ-API-001, 002, 003, 011, 013, 022, 023, 031 | the single `main`-scoped federation rule accepts every job on `main` that holds `id-token: write` and runs outside a GitHub environment (no second OIDC rule is created; D65ce-024 partly reverses D717a-001, so a second `main` job, the automated API review of [RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review), holds `id-token: write` beside `harness-eval.yml`, and T27 holds its own abuse), and agents merge with no required approval (D7141-062, D7141-087), so a merged workflow change can call the API, billed to the workspace, for as long as its job runs; each Anthropic token lasts minutes; `harness-eval` holds `contents: read` and `id-token: write` only (no `issues: write`, `persist-credentials: false`), while `harness-status` runs no harness and parses the uploaded artifact strictly against its schema, leaving the residual risk that an unsandboxed agent under test alters figures in the artifact or restored cache (never injecting free text into issues, RFC-0008 v1.16, RFC-0014 v1.2); an agent under test can read its own identity token file and exchange it once before Claude Code does; repository variables print unmasked in public Actions logs, so the federation IDs, which identify but do not authenticate, are public unless a workflow masks them (the spike run's log showed them until the commander deleted it, RFI 7141-128); Cursor (`agent -p`) and Antigravity (`agy -p`) evaluations stay on the maintainer's machine with no token in CI (D40ff-001, D7141-143), and under Plan B contingency (D717a-017, RFC-0014 REQ-HRN-150) scheduled Claude Code evaluations shift to pull-based local Mac `launchd` execution rather than adding a public-repo self-hosted GitHub Actions runner; the Console's authentication history records each exchange ([WIF with GitHub Actions](https://platform.claude.com/docs/en/manage-claude/wif-providers/github-actions), "Verify the setup"; [RFC-0014](0014-harness-evaluation.md), "Where the tiers run"); Proposed RFC-0022 (#343, pending acceptance) adds a pre-activation control gate (REQ-API-002), provider-enforced monthly spending (REQ-API-011), decoupled `HARNESS_EVAL_CI_ENABLED=false` Plan B fallback (REQ-API-013), secret-free diagnostic redaction (REQ-API-023), and static workflow checks (REQ-API-031), keeping static provider keys and subscription tokens out of CI secrets (REQ-API-003) and requiring any future OpenAI CI workload to obtain its own auth decision and threat entry before activation |
| T27 | The automated pull-request review through the Anthropic API ([RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)) is abused: prompt injection in a PR title, body, comment or file name steers the review comment; the job's GitHub OIDC token or its Anthropic credential is exfiltrated; comment spam or repeated pushes run up API cost; or a pwn-request through `workflow_run` runs pull-request code with the job's credential | T, I, D, E | REQ-DLV-070, 071, 072, 073, 074, 075, REQ-SEC-160, 161, REQ-BLD-053; Proposed RFC-0022 (#343): REQ-API-020, 021, 022, 023, 030, 031, 032 | the job runs on `main`-ref events only (`workflow_run` after `pr.yml`, and `/api-review` comments from an `OWNER`, `MEMBER` or `COLLABORATOR`), and only for a pull request whose head repository is this repository: for a fork's pull request it exits with no OIDC exchange and no comment, so REQ-SEC-160 holds for every fork job; it never checks out or runs pull-request code, and holds `contents: read`, `pull-requests: write` and `id-token: write` (REQ-DLV-071), so a merged workflow change on `main` can still call the API, billed to the workspace (T26); a workflow lint checks REQ-SEC-161 for `pull_request_target` only, so REQ-DLV-071's rule for this `workflow_run` job rests on its own test and review until the lint covers `workflow_run` (Unresolved questions); untrusted event fields reach the job only through `env:` or `$GITHUB_EVENT_PATH` (REQ-BLD-053) and the model gets PR text inside delimited data blocks with no tools (REQ-DLV-075, D7141-029), yet PR text can still try to steer the advisory comment's wording, bounded by plain-text output with links and mentions neutralized and a comment that is never a required check (REQ-DLV-072), so readers weigh it as advice, and development agents that read the comment, which arrives under `github-actions[bot]` with wording PR text may have steered, read it as data and take no instruction from it (D7141-029, A5); spam is bounded by one automatic run per head SHA, the trusted-author `/api-review` rerun and RFC-0016's per-run input and cost caps (REQ-DLV-070, 073, 074), with no monthly counter, so many pushes or frequent trusted reruns still add cost until the session commander lowers the caps; a GitHub token stolen from the job can write pull-request comments, titles and bodies for the job's lifetime, never repository contents; if the `main`-scoped federation rule (D7141-142) refuses the job's token, the review stays off and the job summary names the action: the session commander raises a commander-blocker RFI suggesting an Anthropic Console federation rule for the GitHub environment `pr-api-review` (REQ-DLV-074); the Console's authentication history records each exchange (T26); Proposed RFC-0022 (#343, pending acceptance) sets `claude-haiku-5-5` as the `PR_API_REVIEW_MODEL` default (D2882-003, #318), stops unpriced models before OIDC or HTTP calls (REQ-API-020, Df9cf-028), halts on exhausted funds without blocking independent work (REQ-API-022, D2882-012), adds static workflow and ruleset checks in `tools/repo-check` (#313, REQ-API-031), and keeps `PR_API_REVIEW_ENABLED` off pending commander opt-in under #319 (REQ-API-032, Df9cf-030) |

T21 to T23 hold the threats of [RFC-0010](0010-updates.md), which links
them instead of copying them; T25 holds those of
[RFC-0013](0013-application-files-and-logging.md), whose files and logs
also extend T4, T5, T12 and T20; T26 holds the CI threat of
[RFC-0014](0014-harness-evaluation.md)'s OIDC federation for every `main`
job that holds `id-token: write` (one `main`-scoped federation rule only):
`harness-eval.yml`, and the automated API review since D65ce-024 partly
reversed D717a-001; T27 holds the abuse of that review
([RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)). The
table also maps the security requirements of
[RFC-0005](0005-agent-harness.md), [RFC-0007](0007-agent-attestation.md),
[RFC-0008](0008-repository-build-release.md), RFC-0014 and RFC-0016;
REQ-SEC-150's check covers `REQ-SEC` IDs only.

## Alternatives

- One threat table per RFC: rejected; no single place would show a threat
  with no defence.
- Denying agents all reads of the corpus: rejected by D7141-029; the
  defences are content-free outputs and credential deny rules.
- An OS sandbox or devcontainer for development agents: dropped for now by
  D7141-052, as overkill; only a sandbox that serves every harness and
  environment would be considered, never one per harness.
- Encrypting the library: rejected by D7141-028; same-user malware is out of
  scope.

## Security and privacy

This RFC is the security analysis. It adds no product code path.

## Test plan

| Layer | Proves |
| ------- | -------- |
| A script over `rfcs/`: every `REQ-SEC` ID defined in any RFC and not marked superseded is in the threat table; a fixture `REQ-SEC` requirement marked superseded passes unmapped | REQ-SEC-150 |
| Unit and CI over recorded full packuments, advisories and lockfile diffs: unknown, unpinned, `<30d` (direct or unapproved transitive, D717a-014) or unlisted in `.github/tool-pins.json` `approvedPackages` each exits 1 with eligibility UTC and remedy; a `<30d` patch/minor of an approved package in the same major line passes only with SLSA/OIDC `trustedPublisher` or prior `maintainers` overlap and non-withdrawn GHSA, repo-GHSA, OSV or cited release notes, while withdrawn advisory, major bump, unverified publisher change or unapproved transitive fails; API error retries 3x then exits 2 fail closed; after installing via `--min-release-age-exclude=<pkg>`, `npm ci` installs the locked version; a version that a version-scoped `approvedPackages` entry lists under a commander decision passes (RFC-0008 REQ-BLD-190) | REQ-SEC-199 |
| Workflow lint over `.github/workflows/`: an unpinned Action fails | REQ-SEC-152 |
| A release dry run: the checksums verify, `gh attestation verify` passes, and the SBOM lists every npm dependency, Electron included | REQ-SEC-153 |
| A commit with a planted fake token fails pre-commit and CI; an allow-listed synthetic token passes | REQ-SEC-154 |
| The settings files hold the required deny patterns; a scripted agent read of a planted credential fixture is denied in Claude Code and Cursor | REQ-SEC-155 |
| The corpus tier over a synthetic corpus with a sentinel string in every field: no sentinel appears in its output, logs or files | REQ-SEC-156 |
| `SECURITY.md` names both reporting channels | REQ-SEC-158 |
| The threat-table script over `rfcs/`: every threat row names a requirement or a residual risk, and a fixture threat row with neither fails | REQ-SEC-159 |
| Workflow lint over `.github/workflows/`: a write token or a secret in a job that runs for a fork's pull request fails | REQ-SEC-160 |
| Workflow lint over `.github/workflows/`: a `pull_request_target` workflow that checks out the pull request's head fails | REQ-SEC-161 |
| A release dry run and workflow check of `release.yml`: Stage 1 builds every binary, bundle and non-macOS artifact from the release tag and emits Stage 1 attestations (including Stage 1's macOS build-record workflow artifact, kept off the draft release); Stage 2 enforces `--ref <tag>`, verifies non-macOS draft assets (plus the unsigned macOS draft asset when `macosSigned: false`, and Stage 1's macOS build-record workflow artifact when `macosSigned: true`) via `gh attestation verify` against Stage 1, and verifies the locally signed macOS bundle's `Resources/app.asar` SHA-256 and build identity match Stage 1's attested build record; an injected wrong ref, unattested Stage 1 asset or build record, `app.asar` or build-identity mismatch fails before `publish` naming the failing artifact, check and remediation | REQ-SEC-165 |
| `SECURITY.md` asks for a synthetic reproduction, never a real transcript | REQ-SEC-163 |
| Unit and integration over `.agents/hooks.json` and `credential-guard --via agy`: `read_file` paths, `run_command` lines and string values recursively scanned in `call_mcp_tool\|mcp_.*` `toolCall.args` / `Arguments` targeting planted credential fixtures (mixed case included) exit 0 with `{"decision":"deny","reason":"..."}`, while benign calls pass (internal error handling is proved by RFC-0005 REQ-HRN-274) | REQ-SEC-164 |

## Unresolved questions

- Should issue and PR comments be scanned for transcript content (T15)?
  Suggested answer: not in v0.1; `SECURITY.md` and the contribution guide
  ask for synthetic reproductions.
- Should the workflow lint that proves REQ-SEC-161 also fail a
  `workflow_run` or `issue_comment` workflow that checks out, downloads
  artifacts of or runs the triggering pull request's code (T27)? Suggested
  answer: yes, in v0.0, as REQ-SEC-170, superseding REQ-SEC-161 and
  covering every trigger that runs with base-repository credentials,
  written when mission 65ce-12-4 ships `pr-api-review.yml`; until then
  REQ-DLV-071's own test proves it for that workflow.
