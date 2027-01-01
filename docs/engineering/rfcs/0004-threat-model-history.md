# RFC-0004 Version history: Threat model

- Supplement to: [RFC-0004](../../../rfcs/0004-threat-model.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0004)

Archived `Versions:` entries (`v1.0` to `v1.34`, newest first) moved verbatim
from `RFC-0004` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.34 (2026-12-31, missions M469f-004-rfc-amendments,
  M469f-008-rfc-sec-move, M469f-009-rfc-round2-revision,
  M7a31-002-rfc-round3-revision, M7a31-003-rfc-setup-automation,
  M7a31-006-rfc-round4-revision and M7a31-009-rfc-round5-revision,
  `#474`; no requirement changed, `D7141-041`): adds threat row `T28` for
  self-hosted macOS runner jobs in throwaway VMs on the maintainer's Mac
  and trust boundary 10, points `T26`'s residual-risk text at `T28`, and
  maps Proposed RFC-0043's `REQ-VMR` rows (`D2f16-018`, `D2f16-020`,
  pending acceptance) in `T28`, whose controls apply once RFC-0043 is
  accepted, whose rows stay in RFC-0043 and whose residual risks each
  name an owner and a revisit trigger, the network helper's install as
  the commander approved it and its gateway reach as he accepted it
  (`D2f16-024`), and, from the last review round (`D2f16-025`), the
  merged `setup` code that runs as the maintainer's user before any
  print, the first clone of the runner account, the cached
  authorization of a killed setup step, the helper's local escalation
  trigger, the gateway list as a snapshot, unread refused jobs, the
  twice-pinned releases and the missing per-request time limit; adds
  the `T28` sentence to the Threats note and the persistent runner
  bullet to `## Alternatives`; archives `v1.31` in
  `0004-threat-model-history.md`.
- v1.33 (2026-12-30, `#473`; no requirement changed, `D7141-041`): maps
  RFC-0008 `REQ-BLD-239` in place of superseded `REQ-BLD-095` in `T14`
  (`D1062-001`, `D1062-009`) and archives `v1.30` in
  `0004-threat-model-history.md`.
- v1.32 (2026-12-30, `#425`; no requirement changed, `D7141-041`): maps Accepted
  [RFC-0041](../../../rfcs/0041-github-issue-governance.md) (`D1062-003`) and
  [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md) (`D1062-004`) across
  `## Summary`, `T14` (six live `issues: write` jobs across six workflows in
  `allowIssues` — four pre-`#425` live jobs plus `issues.yml:issue-comment` and
  `issue-maintenance.yml:issue-maintenance`, separating one planned
  unimplemented `#202` maintenance job that stays outside `allowIssues` and
  requires amending `checkGatesJob` or hosting outside `gates.yml` — plus
  `audit-issues.ts` Invariant 9b plan-path output and the post-`#425`
  `0041-github-issue-governance-reference.md` review boundary), `T15` (local
  pre-publication vs external post-creation `ISS-P11-001` scanning,
  `REQ-HOK-604` fail-open warn-allow and routed `RFC-0042`/`RFC-0041`
  residual risks), `T16` (`RFC-0041` four-tool GitHub MCP policy allow-list,
  `RFC-0042` live two-tool issue-mutation denies, T8-sanitized `issue:view`,
  `issue-preflight` checks, routed residual risks and offline-isolated
  relative-only `gh` evaluation cases) and the trailing Threats note,
  preserving every frozen `REQ-SEC-*` row intact and archiving `v1.29` in
  `0004-threat-model-history.md`.
- v1.31 (2026-12-29, mission M914e-002-rfcs-0004-and-0005, `#424`;
  non-behavioral retained-ID cleanup per `D1062-001`): syncs `T7`, `T14`,
  `T16`, `T24`, Summary and Threats note with Accepted
  [RFC-0040](../../../rfcs/0040-governance-lifecycle.md) (`D1062-002`,
  `REQ-GOV-061`, `063(a)`, `064`, `071`, `072`, `073`, `074`, `075`, `080`,
  `085`, `090`–`092`), documenting `<mergeBase>` bot-exemption narrowing
  (`092(2)`/`092(6)`), governance-tool TOCTOU and `REQ-GOV-091` same-PR
  acceptance-row minting residual risks and compiled-index prompt-injection
  boundaries (including `rfc-index.json`); cleans active `check:refs`
  findings (`REQ-SEC-150 through 199`, `REQ-BLD-190` -> `231` in
  `REQ-SEC-199`, `D40ff-002` -> `D40ff-009` in `T24`, legacy
  `RFI 7141-128` -> `D7141-145` in `T26`, and undefined `REQ-HRN-170` in
  `T16` plus speculative `REQ-SEC-170` in `## Unresolved questions`);
  removes legacy shorthand in `T16` and archives `v1.28` in
  `0004-threat-model-history.md`.
- v1.30 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) moves the
  threat verification matrix (`TC-0004-01`) into
  `0004-threat-model-test-plan.md`, archives `v1.0` to `v1.27` in `-history.md`
  and adds `## Supplements` while keeping `### Threats` and all 17 requirement
  rows verbatim (`REQ-GOV-016` to `019`, `D8326-004`, `D8326-010`,
  `D8326-014`).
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
  [RFC-0021](../../../rfcs/0021-developer-experience-and-releases.md) to T13
  and T21. Existing requirements stand.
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
    [research 40ff-1](../../research/40ff-1-agy-mech-mechanisms.md)).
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
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)'s "Changes
  other documents need"): the threat table maps RFC-0013's REQ-SEC-500 to 533
  and RFC-0010's new REQ-SEC-316. New T25: record text or paths leaving the
  library by a side door (logs, SQLite's temporary files, crash dumps,
  Chromium's storage, the OS temporary directory, OS search indexes, backups),
  mapped to REQ-SEC-505 to 511, 518 to 523, 525 to 529, 532 and 533, REQ-LOG-012
  to 014 and 033, and REQ-PTH-001, 014 and 015, with its residual risks
  (D7141-028, 130, 134); T4 adds 524 (macOS consent prompts); T5 adds the log
  caps and the relay limit (REQ-LOG-014, 020 to 023, 035, 037); T12 adds the log
  privacy rules (525 to 528); T20 adds network and synced locations, modes, the
  umask and Windows ACLs (500 to 504, 512 to 517, 530, 531) and their residual
  risks; T21 adds 316. Summary and Motivation name RFC-0013. The REQ-SEC-150
  check finds 26 threats (T0 to T25) and every defined `REQ-SEC` ID mapped. Doc
  review fef5-13: wording only; T20's residual risk adds the CLI's warning
  (REQ-SEC-531). Conformance review fef5-11: T10 and T20 add RFC-0002's new
  REQ-SEC-094 (the Windows ACL, split from 061), and "Out of scope" says so; T2
  adds RFC-0011's new REQ-SEC-353 (Show Logs Folder); T20 adds RFC-0001's new
  REQ-UI-117 and 118 and T25 its REQ-UI-115 and 116 (the first-run notice);
  T25's residual risks add Windows backups, which honour no `CACHEDIR.TAG`, and
  say that viewsesh adds no macOS-only marker, so Spotlight may index the
  library's file names and sizes, though it extracts no text (D7141-146). Doc
  review 2cd1-6: wording only.
- v1.17 (2026-12-09, mission 2e00-16-amend-rfc4-8, from
  [RFC-0012](../../../rfcs/0012-search.md)'s "Changes other documents need"):
  the threat table maps RFC-0012's REQ-SEC-450 to 473: T3 452, 453 and 462 to
  464; T5 454, 465 and 466; T6 455 and 467 to 471; T9 457 and 473, with
  REQ-SRC-002 and 121 to 125; T12 456 and 472; T13 450, 451 and 458 to 461, with
  RFC-0008's new REQ-BLD-103 (model releases). New residual risks replace "none
  known" in T2 (`allow-jit` under the macOS hardened runtime) and T9 (records
  crafted to rank high), and are appended in T5 (the hours a large library takes
  to embed), T12 (the unencrypted vectors in the library folder) and T13 (the
  third party's ONNX conversion). Summary and Motivation name RFC-0012 among the
  RFCs it cross-checks.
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
