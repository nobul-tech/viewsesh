# Progress log

This log records what each session finished, what comes next and what
blocks progress. [docs/AGENTS.md](AGENTS.md) defines the entry format,
order and timing.

## 2026-12-30: session 04abba90 (Claude Code, 2f16)

Delivered [#454](https://github.com/nobul-tech/viewsesh/issues/454) in PR
`#485` (squash `be0779c3`): dated tool-evaluation snapshots become
reference-check archives, a repo-wide citation sweep clears every blocking
`audit:refs` finding, and `npm run audit:refs` joins `npm run check` and the
CI `guard` job. Made GitHub-hosted macOS runners best effort and added a
pull-based local macOS check for
[#473](https://github.com/nobul-tech/viewsesh/issues/473) in PR `#507` (squash
`9458d6f9`) under `D1062-009`, `D1062-010` and `D2f16-013`. Later merges
closed [#426](https://github.com/nobul-tech/viewsesh/issues/426) (`#540`),
[#264](https://github.com/nobul-tech/viewsesh/issues/264) (`#537`),
[#482](https://github.com/nobul-tech/viewsesh/issues/482) and
[#499](https://github.com/nobul-tech/viewsesh/issues/499) (`#534`), designed
the `#474` runners in Proposed RFC-0043 (`#514`) and recorded the session's
rulings in `#520`, `#521`, `#527`, `#529` and `#542`.

- **Done:**
  - [#485](https://github.com/nobul-tech/viewsesh/pull/485) (squash
    `be0779c3`): implements `D1062-008` in `doc-refs.ts` under `RFC-0040`
    `REQ-GOV-087` to `089` and `094`, sweeps stale citations in 57 files with
    no behavior change, wires `audit:refs` into `check` and `guard`, and
    moves `F-GOV-003` to `passing`.
  - [#473](https://github.com/nobul-tech/viewsesh/issues/473) in
    [#507](https://github.com/nobul-tech/viewsesh/pull/507) (squash
    `9458d6f9`): recorded `D1062-009` (superseding `D7141-095`),
    `D1062-010` and `D2f16-013`, amended RFC-0008 to v1.42 with `REQ-BLD-237`
    to `244`, split the `xcode-27` work into best-effort `test-macos` and
    `bootstrap-macos` jobs so a job that never gets a runner (`abandoned`) can
    no longer hide a Windows failure from `report-failure`, and added
    `npm run ci:local-mac-check` with its printed LaunchDaemon for a dedicated
    standard account.
  - [#474](https://github.com/nobul-tech/viewsesh/issues/474) design in
    [#514](https://github.com/nobul-tech/viewsesh/pull/514) (squash
    `8d750e93`): Proposed RFC-0043 (24 `REQ-VMR` rows: Tart-based throwaway
    VM runners with an automated setup command and HTML guide) and RFC-0004
    threat `T28` reached `rfc-reviewer` `VERDICT: pass` under `D2f16-025`. It
    adds five tool records, twelve decisions in [decisions.md](decisions.md)
    v1.84 and the plan
    [474-ephemeral-macos-vm-runners.md](plans/474-ephemeral-macos-vm-runners.md),
    which lists what awaits the commander and sub-issues `#504` to `#506`.
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) follow-ups in
    [#520](https://github.com/nobul-tech/viewsesh/pull/520) (squash
    `248b4dcc`): records `D2f16-026` to `D2f16-028` in
    [decisions.md](decisions.md) v1.85, adds the per-PR disposition note
    [2f16-22](research/2f16-22-357-pr-dispositions.md) for `#358` and `#384`
    to `#420`, and moves the `F-GOV-001` and `F-GOV-004` trackers to `#518`.
    Follow-up issues `#517` to `#519` hold the RFC-0000 wording, the feature
    lifecycle rule and the legacy shorthand sweep.
    [#521](https://github.com/nobul-tech/viewsesh/pull/521) (squash
    `ad0f0126`) records `D2f16-029`, which disposes of the rest of the retired
    `#357` ledger data.
  - [#525](https://github.com/nobul-tech/viewsesh/issues/525) plan in
    [#527](https://github.com/nobul-tech/viewsesh/pull/527) (squash
    `1de87291`): records, in [decisions.md](decisions.md) v1.87, the ruling
    that each RFC may queue accepted, unapplied review findings in one held
    file (now carried by `D2f16-035`) and `D2f16-032`, which removes
    `docs/engineering/201-recovery.csv` once its RFC citations are queued,
    and adds the rollout plan
    [525-held-findings.md](plans/525-held-findings.md).
  - [#529](https://github.com/nobul-tech/viewsesh/pull/529) (squash `526ec0d7`):
    records `D2f16-033` to `D2f16-037` in
    [decisions.md](decisions.md) v1.88: any agent may delete a local branch
    once its pull request is merged and the attestation check passes on its
    squash commit (noted in the root `AGENTS.md`); context-profile budgets
    become soft limits whose overflows are tracked, blocking work only when
    a profile's required context does not fit in the model's context window;
    an RFC amendment takes every pending held row and then moves the held
    file beside the review reports; RFC reviews run at most five rounds on
    blocking findings and three on non-blocking ones; and review briefs pin
    the issue text and the commit of `main`, with a loop restart only for a
    scope addition the writer agrees reaches 25%.
    [#528](https://github.com/nobul-tech/viewsesh/issues/528) (v0.0) makes
    the `agents:sync` budget check record overflows instead of failing, and
    [#531](https://github.com/nobul-tech/viewsesh/issues/531) (v0.0) writes
    the loop rules into the RFC process.
  - [#475](https://github.com/nobul-tech/viewsesh/issues/475) input in
    [#532](https://github.com/nobul-tech/viewsesh/pull/532) (squash
    `cdb2e438`): research note
    [2f16-23](research/2f16-23-rfc-writer-experiment/2f16-23-rfc-writer-experiment.md)
    keeps the RFC writer instruction replays and their test data. The refined
    instructions cut blocking review findings by 22 percent in total against
    the control, short of the 50 percent bar; the commander chose to ship
    them with `#475`.
  - [#482](https://github.com/nobul-tech/viewsesh/issues/482) in
    [#534](https://github.com/nobul-tech/viewsesh/pull/534) (squash
    `174e6548`): `ci:dependency-gate` and `ci:pin-bump` look up the CodeQL
    bundle Release only at `releases/tags/codeql-bundle-v<X.Y.Z>`
    (`REQ-BLD-270`), `ci:pin-bump` reports every unresolvable CodeQL candidate
    and moves the Action with `.github/tool-pins.json` in one pull request
    (`REQ-BLD-271`, `REQ-BLD-273`), and Dependabot leaves `github/codeql-action*`
    alone (`REQ-BLD-272`).
  - [#499](https://github.com/nobul-tech/viewsesh/issues/499) in
    [#534](https://github.com/nobul-tech/viewsesh/pull/534) with `#482`
    (squash `174e6548`): RFC-0008 v1.44 moves its non-normative text and,
    under `D2f16-030`, seven named design blocks into its reference
    supplement as `REF-0008-13` to `28` with no requirement row changed,
    leaving about 44,000 characters of `rfc-reviewer` room for `#426`;
    `rfc-reviewer` returned `VERDICT: pass` in Round 4.
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) in
    [#540](https://github.com/nobul-tech/viewsesh/pull/540) (squash
    `410b444a`): durable review records under `docs/engineering/reviews/`
    with the shared `RRR-TEMPLATE.md`, `check:review` and `audit:reviews`,
    write access for the generated reviewer agent types and the `REPORT:`
    field of the `## RFC review` gate. Six `rfc-reviewer` reports per RFC are
    committed; the findings left at the fifth-round ceiling were ruled under
    `D2f16-026`, the last round is closed by ruling under `D2f16-041`, and
    `#524` tracks five accepted observations.
  - [#264](https://github.com/nobul-tech/viewsesh/issues/264) in
    [#537](https://github.com/nobul-tech/viewsesh/pull/537) (squash
    `d326307a`): `ci:test-integrity` no longer reports a test, a title or an
    assertion count as changed when the change reached the branch only
    through a merge of `main`, and prints each skipped item on stdout with
    its reason; changes the branch made itself, before, inside or after the
    merge, are still reported, except an edit `main` made identically, so an
    open pull request can merge `main` in.
  - [#528](https://github.com/nobul-tech/viewsesh/issues/528), one part, in
    [#543](https://github.com/nobul-tech/viewsesh/pull/543) (squash
    `1a70db9d`): the superseded `REQ-GOV-093` environment test drops two
    assertions that required more than 50,000 characters of profile room, a
    floor no requirement row names, so a profile within its budget passes
    `npm run check` (`D2f16-034`). The rest of `#528` stays open.
  - [#542](https://github.com/nobul-tech/viewsesh/pull/542) (squash
    `2a06319b`): records `D2f16-038` to `D2f16-040` and `D2f16-044` in
    [decisions.md](decisions.md) v1.92: Markdown, HTML or JSON over plain
    `.txt` (noted in the root and `docs/` guides), research Markdown linted
    without agent verdicts, replaying private branches while merging `main`
    into open ones, and soft limits for the size caps on generated summary
    and index files.
    [#528](https://github.com/nobul-tech/viewsesh/issues/528) (v0.0) makes
    budget and summary cap overflows non-blocking, and
    [#533](https://github.com/nobul-tech/viewsesh/issues/533) (v0.0) carries
    out the research lint rule.
  - [#515](https://github.com/nobul-tech/viewsesh/pull/515) (squash
    `6890cae8`), [#538](https://github.com/nobul-tech/viewsesh/pull/538)
    (squash `e7df09c3`) and
    [#539](https://github.com/nobul-tech/viewsesh/pull/539) (squash
    `26c98ccd`): automated updates move `@tanstack/react-virtual` to
    3.14.31, `playwright` to 1.65.2 and `codeql-action` to v4.39.7 with
    CodeQL bundle 2.27.7.
  - [#502](https://github.com/nobul-tech/viewsesh/issues/502) in
    [#551](https://github.com/nobul-tech/viewsesh/pull/551) (squash
    `755cc07b`): `ci:dependency-gate` fails a toolchain pin change whose new
    version a published advisory covers (`REQ-BLD-277`), asks no new decision
    for a re-pin under an approval by exception (`REQ-BLD-274`) and
    fast-tracks a fix for a high or critical advisory past a version-scoped
    entry (`REQ-BLD-275`); `ci:pin-bump`
    fast-tracks only candidates no advisory covers (`REQ-BLD-278`), and
    `check:pins` warns on a stale listed version (`REQ-BLD-276`).
    `F-BLD-274` moves to `passing` and `F-BLD-190` stays `failing`; `#292`,
    `#503` and `#541` hold the merge-base decision check, the Node and Python
    advisory databases and the cover check for record-path packages.
  - [#528](https://github.com/nobul-tech/viewsesh/issues/528) in
    [#554](https://github.com/nobul-tech/viewsesh/pull/554) (squash
    `f26c18f4`): `D2f16-048` makes profile budgets and summary caps soft
    limits; `npm run agents:sync` and `npm run governance:sync` record each
    overflow, and only a profile over the 1,750,000-character context-window
    bound fails (RFC-0005 `REQ-HRN-294` to `296`, RFC-0040 `REQ-GOV-077` to
    `079`). `F-HRN-294` and `F-GOV-005` move to `passing`.
  - [#518](https://github.com/nobul-tech/viewsesh/issues/518) in
    [#561](https://github.com/nobul-tech/viewsesh/pull/561) (squash
    `7109f701`): `agents/rules/rfcs.md` points agents to `REQ-GOV-028` and
    `REQ-GOV-053` for the feature lifecycle, and the failing features
    `F-GOV-001`, `F-GOV-004`, `F-PRC-095`, `F-DLV-060` and `F-BLD-220` now
    name open Tasks (`#556`, `#557`, `#241`, `#316`, `#354`) in place of
    `#424` and `#518`.
  - [#475](https://github.com/nobul-tech/viewsesh/issues/475), first part,
    in [#565](https://github.com/nobul-tech/viewsesh/pull/565) (squash
    `55fe9cae`): RFC-0044, accepted under `D2f16-049`, defines the roster of
    agent types, and `npm run agents:sync` generates every roster type on all
    five harnesses with all tools and the decided models. New rows of
    RFC-0005 and RFC-0041 supersede the agent-generation rows RFC-0044
    narrows. The held launch tests keep `#475` open, and `F-AGT-004` stays
    `failing` on `#544`.
  - [#517](https://github.com/nobul-tech/viewsesh/issues/517) in
    [#573](https://github.com/nobul-tech/viewsesh/pull/573) (squash
    `47112b73`): RFC-0000 v1.13 rewrites the historical `### Index` of its
    reference supplement (`REF-0000-02`) in the past tense and points to the
    commands RFC-0040 defines or extends in place of the never-built
    `npm run supersession`. Every requirement ID stays; no feature changes
    status.
  - [#552](https://github.com/nobul-tech/viewsesh/issues/552) in
    [#564](https://github.com/nobul-tech/viewsesh/pull/564) (squash
    `4ada3208`): a failed admission read of repository advisories in
    `ci:pin-bump` now names the pin, endpoint and status in the job summary
    and exits 1 (`REQ-BLD-278`, `REQ-HRN-071`); `ci:dependency-gate` exits 2
    on a later-page HTTP 404 (`REQ-BLD-275`, `REQ-BLD-277`), withdraws its
    "No action is needed" warning for an endpoint it fails on and prints
    repository list URLs in rejected-value form (`REQ-BLD-270`). No feature
    changes status.
  - [#549](https://github.com/nobul-tech/viewsesh/issues/549) in
    [#562](https://github.com/nobul-tech/viewsesh/pull/562) (squash
    `47a49689`): the `pr-ship` skill fetches `main` before
    `npm run pr:preflight`, under `D2f16-040` and the existing RFC-0016
    requirements.
  - [#547](https://github.com/nobul-tech/viewsesh/issues/547) in
    [#563](https://github.com/nobul-tech/viewsesh/pull/563) (squash
    `e7bba894`): tests prove the `check:refs` clause and the pinned-commit
    comparison of RFC-0000 `REQ-GOV-034`; `F-GOV-002` lists them and stays
    `failing` on the open reviewer clause.
  - [#548](https://github.com/nobul-tech/viewsesh/issues/548) in
    [#566](https://github.com/nobul-tech/viewsesh/pull/566) (squash
    `a11a2167`): `ci:test-integrity` follows renamed test files (RFC-0008
    `REQ-BLD-045` to `047`); `F-BLD-043` stays `failing` on `#222`, `#303`
    and `#387`.
  - [#477](https://github.com/nobul-tech/viewsesh/issues/477) in
    [#576](https://github.com/nobul-tech/viewsesh/pull/576) (open, held for
    the commander's merge; squash SHA once merged): `check:refs` and
    `audit:refs` resolve bare three-digit list continuations and check
    continuation ranges (RFC-0040 `REQ-GOV-087`), `governance:sync` keeps
    every continuation successor in `superseded_by` (`REQ-GOV-078`), and the
    stale citations the new checks found in RFC-0005, RFC-0008, RFC-0014,
    RFC-0015 and RFC-0016 move to their successors after three
    `rfc-reviewer` rounds. `#574` and `#575` hold the deferred review items.
  - [#525](https://github.com/nobul-tech/viewsesh/issues/525), first part, in
    a pull request (open, held for the commander's merge; squash SHA once
    merged): RFC-0000 v1.14 adds `REQ-GOV-035` (per-RFC held files, `Held
    added:` lines, `HELD-TEMPLATE.md`, and every amendment, mechanical or
    not, taking the whole queue), and RFC-0040 v1.15 adds `REQ-GOV-095` and
    `REQ-GOV-096` for the reader, the index and the reference checker. The
    reviews closed by ruling at the fifth-round ceiling (`D2f16-026`,
    `D2f16-041`) and left their non-blocking findings in the first held
    files of RFC-0000 and RFC-0040 (`D2f16-036`); tests and checks follow
    in a second pull request that closes `#525`, and `F-GOV-006` stays
    `failing`.
- **Next:**
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (v0.0; unified
    governance lifecycle): close its remaining acceptance criteria, now that
    `#485` closed [#454](https://github.com/nobul-tech/viewsesh/issues/454).
    Sub-issue `#477` (PR open above) is one of them; the `F-GOV-001` and
    `F-GOV-004` trackers moved to `#556` and `#557` through `#518`.
  - [#574](https://github.com/nobul-tech/viewsesh/issues/574) (v0.0; part of
    `#424`): close the `check:refs` gaps the `#477` reviews found, such as
    continuations after a version-possessive qualifier and `supersede`
    fixtures.
  - [#575](https://github.com/nobul-tech/viewsesh/issues/575) (v0.0): settle
    the four RFC follow-ups the `#477` reviews deferred, such as named tests
    for `REQ-BLD-242` and `243` and the `REQ-HRN-245` hard budget.
  - [#474](https://github.com/nobul-tech/viewsesh/issues/474) (v0.0):
    automate throwaway macOS virtual-machine runners under `D1062-010`; its
    first runner job waits on
    [#486](https://github.com/nobul-tech/viewsesh/issues/486), which raises
    fork pull-request workflow approval to all outside contributors.
  - [#478](https://github.com/nobul-tech/viewsesh/issues/478) (v0.0):
    report a failed or stale local macOS check run through `harness:status`
    or `session-context`.
  - [#483](https://github.com/nobul-tech/viewsesh/issues/483) (v0.0): one
    setup command the maintainer authenticates once, with an HTML guide for
    any step it cannot run, creates the check's account and loads its
    LaunchDaemon by the `REF-0008-06` runbook (`D2f16-013`); one run is then
    recorded as `REQ-BLD-240` environment evidence.
  - [#484](https://github.com/nobul-tech/viewsesh/issues/484) (v0.0): map
    the local macOS check and its account into the `RFC-0004` threat table
    and record the residual risks of sharing the maintainer's Mac.
  - [#488](https://github.com/nobul-tech/viewsesh/issues/488) (v0.0): settle
    the RFC-0008 local macOS check notes the `#473` review left below
    finding level, each by a reviewed amendment or a recorded reason.
  - [#525](https://github.com/nobul-tech/viewsesh/issues/525) (v0.0): roll
    out per-RFC held files that queue accepted, unapplied review findings
    (`D2f16-035` in [decisions.md](decisions.md) v1.88; plan
    [525-held-findings.md](plans/525-held-findings.md)).
- **Blocked:**
  - [#526](https://github.com/nobul-tech/viewsesh/issues/526) (v0.0; blocked
    by `#525`): remove `docs/engineering/201-recovery.csv` under `D2f16-032`
    once the held files of `#525` can queue its RFC citation cleanup.

## 2026-12-28: session 84a0dba7 (Antigravity, 1062)

Hardened [compliance-verifier.md](../agents/prompts/compliance-verifier.md)
(v1.8–v1.9), recorded `D1062-001` (`P25`), merged Proposed
[RFC-0040](../rfcs/0040-governance-lifecycle.md) (`#441`, `88ce4833`) and
[RFC-0041](../rfcs/0041-github-issue-governance.md) /
[RFC-0042](../rfcs/0042-hook-issue-preflight.md) (`#438`, `9ae8974d`),
accepted and reconciled all three RFCs (`#442`, `9006eeee`,
`D1062-002`–`005`), fixed four v0.0 live hook bugs with research and exports
housekeeping (`#443`, `075d1bb8`, `#283`, `#400`, `#375`), rejected `RFC-0038`
under `D1062-006` (`#444`, `926ff0fe`), implemented Accepted `RFC-0040` core
lifecycle tooling, lossless migration, `#357` CSV retirement and five-harness
guidance (`#460`, `25bf8672`, `#424`; follow-up `#454`), closed
`credential-guard` and `test-first` symlink bypasses and hook gaps (`#462`,
`23292d06`, `#450`), landed `#425` GitHub issue governance and
`issue-preflight` (`#457`, `5fcdd272`), implemented `#452` context
deduplication and the synced `compliance-verifier` profile (`#466`,
`3daf5793`, `D1062-007`), fixed `#464` Windows `REQ-GOV-063` test parity
(`#468`, `9c6af64f`, `D1062-009`), fixed `#463` `validateCases` array-index
shadowing and diagnostics in `tools/harness-eval/src/eval.ts` (`#469`,
`9155c1cc`), fixed `#470` Windows `REQ-HOK-609` native-realpath and
`REQ-ISS-007` CPU-timer quantization failures (`D1062-009`), and implemented
`#426` unified durable review persistence, four-harness subagent write
permissions and `check:review`/`audit:reviews` (`D8efc-002`, `D1062-001`).

- **Done:**
  - [#437](https://github.com/nobul-tech/viewsesh/pull/437) (`c6f9fd55`):
    updated [compliance-verifier.md](../agents/prompts/compliance-verifier.md)
    (v1.8) with a blocking `D8326-024` check for session-relative shorthand
    labels in step 6 and extended step 1 through `D8326-001`–`024`,
    `D8efc-001`–`004` and `D2ffd-001`–`005` (`P20`/`D2ffd-002` standalone
    [design-principles.md](design-principles.md)). Synced generated harness
    copies, backfilled `#436` (`ea587bde`) and rotated older progress entries.
  - [#441](https://github.com/nobul-tech/viewsesh/pull/441) (`88ce4833`, part
    of [#424](https://github.com/nobul-tech/viewsesh/issues/424)): recorded
    `D1062-001` (superseding `D2ffd-003`) in [decisions.md](decisions.md)
    (v1.75), added `P25` in [design-principles.md](design-principles.md)
    (v1.68), updated [plan #424](plans/424-unified-governance-lifecycle.md)
    and synced `agents/` prompts and rules (`compliance-verifier.md` v1.9,
    `rfc-reviewer.md` v2.1, `rfc-writer.md` v1.8, `rfcs.md`, `harness.md`).
    Converged and merged Proposed
    [RFC-0040](../rfcs/0040-governance-lifecycle.md) (v1.7, `REQ-GOV-*`)
    and supplements plus coordinated amendments to `RFC-0000`, `0005`, `0008`,
    `0015`, `0016`, `0030`–`0032` (`0032` Rejected per `D2ffd-002`) and `0036`,
    registering `F-GOV-003` and `F-GOV-004` in [features.json](features.json).
  - [#438](https://github.com/nobul-tech/viewsesh/pull/438) (`9ae8974d`, part
    of [#425](https://github.com/nobul-tech/viewsesh/issues/425)):
    recorded `D2ffd-006` in [decisions.md](decisions.md) (v1.76), updated
    `P16` in [design-principles.md](design-principles.md) (v1.69), added
    [plan #425](plans/425-github-issue-governance.md), and reconciled
    converged Proposed [RFC-0041](../rfcs/0041-github-issue-governance.md)
    (v1.7) and [RFC-0042](../rfcs/0042-hook-issue-preflight.md) (v1.3) plus
    eight companion supplements onto `main` (`88ce4833`). Refreshed stale
    citations to `D1062-001`, verified independent `rfc-reviewer`,
    `doc-reviewer` and `compliance-verifier` (v1.9) passes, and registered
    `F-ISS-001` to `F-ISS-004` and `F-HOK-600` to `F-HOK-602` in
    [features.json](features.json).
  - [#442](https://github.com/nobul-tech/viewsesh/pull/442) (`9006eeee`, part
    of [#424](https://github.com/nobul-tech/viewsesh/issues/424) and
    [#425](https://github.com/nobul-tech/viewsesh/issues/425)): recorded
    commander acceptance decisions `D1062-002` (`RFC-0040` v1.7), `D1062-003`
    (`RFC-0041` v1.7), `D1062-004` (`RFC-0042` v1.3) and review-after
    reconciliation ruling `D1062-005` in [decisions.md](decisions.md) (v1.78),
    updated `P12` in [design-principles.md](design-principles.md) (v1.70), and
    promoted all three RFCs to `Accepted` in `rfcs/` and
    [rfcs/README.md](../rfcs/README.md). Applied acceptance-triggered
    supersessions (superseding `REQ-GOV-006`–`015` in `RFC-0000` and
    superseding `REQ-HRN-258`–`260` in `RFC-0005`), status updates (`RFC-0008`,
    `0015`, `0016`, `0036`) and pre-landing cross-RFC reconciliations across
    `RFC-0040`–`0042` and companion supplements, updated `F-GOV-001`/`003`/`004`
    (superseding `F-HRN-258`), `F-ISS-001`–`004` and `F-HOK-600`–`602` in
    [features.json](features.json), and registered section-sliced
    `RFC-0040`/`0041`/`0042` `#Requirements` in
    `agents/rules/{build,harness}.md` (`REQ-HRN-069`, `REQ-ISS-015(7)`).
  - [#443](https://github.com/nobul-tech/viewsesh/pull/443) (`075d1bb8`,
    closing [#283](https://github.com/nobul-tech/viewsesh/issues/283) and
    [#400](https://github.com/nobul-tech/viewsesh/issues/400), referencing
    [#375](https://github.com/nobul-tech/viewsesh/issues/375)): fixed
    `GROK_AGENT` detection in `commit-msg.ts` (`RFC-0007`), non-existent
    parent and dangling-symlink resolution plus Antigravity
    `write_file`/`edit_file` coverage in `credential-guard.ts` (`RFC-0004`,
    `RFC-0005`), linked-worktree denylist merging and error sanitization in
    `corpus-guard.ts` (`RFC-0005`), and bounded device- and
    credential-screened patch reads, zero-inode rejection and non-throwing
    `appendLog` in `test-first.ts` (`RFC-0004`, `RFC-0005`). Recovered and
    indexed [65ce-13-3](research/65ce-13-3-agent-cli-2-probes.md) in
    [research/README.md](research/README.md) (v1.40, rotating v1.37 to
    [README-history.md](research/README-history.md)), removed Proposed v0.2
    `RFC-0006` from [agents/rules/exports.md](../agents/rules/exports.md)
    frontmatter, and synced generated harness and traceability outputs.
  - [#444](https://github.com/nobul-tech/viewsesh/pull/444) (`926ff0fe`,
    `docs/M1062-010-rfc0038-explore-and-draft-pr`): audited all 36
    `REQ-TDD-*` rows and four supplements, recorded commander decision
    `D1062-006` (superseding `D8326-012`) that rejected `RFC-0038`, and folded
    paired negative controls (`RFC-0000 REQ-GOV-029`), pre-implementation
    adversarial test review (`RFC-0015 REQ-PRC-134`) and seeded `[property]`
    verification (`RFC-0008 REQ-BLD-236`). Cleaned active references to
    rejected `RFC-0038` across `rfcs/`, `docs/` and `agents/` and synced
    generated harness outputs.
  - [#460](https://github.com/nobul-tech/viewsesh/pull/460) (`25bf8672`, part
    of [#424](https://github.com/nobul-tech/viewsesh/issues/424)): implemented
    core Accepted [RFC-0040](../rfcs/0040-governance-lifecycle.md) lifecycle
    tooling — renamed `tools/trace/` to `tools/governance/`, migrated all 42
    RFCs to strict YAML frontmatter, implemented `governance:sync`,
    `check:refs`/`audit:refs`, PR governance diff checks and `REQ-HRN-182`
    reminder retirement, applied the 16 `decisions.md` backfills, retired all
    six `#357` CSV ledgers, archived
    [357-rfc-consolidation.md](plans/completed/357-rfc-consolidation.md),
    switched active profiles and Codex baseline to
    [active-decisions.md](engineering/active-decisions.md), retired
    `F-TDD-001`–`004` (`D1062-006`) and tracked deferred repo-wide legacy
    `audit:refs` cleanup and CI wiring in
    [#454](https://github.com/nobul-tech/viewsesh/issues/454).
  - [#462](https://github.com/nobul-tech/viewsesh/pull/462) (`23292d06`,
    closing [#450](https://github.com/nobul-tech/viewsesh/issues/450),
    referencing [#455](https://github.com/nobul-tech/viewsesh/issues/455) and
    [#458](https://github.com/nobul-tech/viewsesh/issues/458)): added
    component-wise `resolvePathSymlinkAware` with intermediate-hop tracing and
    a shared shell parser to `tools/agent-hooks/src/credential-guard.ts`,
    wiring them across `matchCredentialPath`, `scanCommandLine` and
    `tools/agent-hooks/src/test-first.ts` — denying credential targets via
    parent or dangling symlinks, whitespace-padded or trailing-space home
    paths, literal-home (regular or symlinked) or POSIX colon-named directories
    (such as `c:/`, `d:/`), multi-step `..` across symlinked home
    subdirectories, POSIX `//./` or backslash paths, and Windows device, UNC,
    `file://` URI, drive-root/drive-relative and NTFS forms; handling
    zsh/PowerShell/`~<user>` home, `HOME`/`PWD`/`OLDPWD` colon-modifier and
    substring-arithmetic, nested double-quoted and unquoted `${...}`, POSIX
    parameter-operand, and quoted-`$` brace-list and integer/ASCII-range
    expansions plus substitution-headed and zsh brace-delimited `case` blocks,
    `function`/`coproc` headers, bare `pushd` swaps, `pushd -n`/`+N`/`-N` and
    `popd -n`/`+N`/`-N` stack modifiers, elided empty `cd`/`pushd` parameters,
    `~N`/`~+N`/`~-N` directory-stack refs, strict FD-duplication plus zsh
    clobber/noclobber and `>>&`/`>>&!`/`>>&|` append-both redirects, colon-less
    and subscripted `$IFS` splitting, shell `<<<` here-strings, `csh`/`tcsh`
    and post-`-c` shell flags, parameter- and brace-expanded command/wrapper
    names and `env`/wrapper/shell flags, `env -S` embedded flags and expanded
    trailing arguments, `env -C` command targets,
    `nice`/`noglob`/`nocorrect`/`repeat` wrappers, `CDPATH`, `OLDPWD` and
    two-argument `cd`; failing closed on loops, >40-hop chains, >16 directory
    candidates (across `cd`, `pushd`, `Set-Location`, `env -C`/`-S` and
    `git -C`), >64 brace/parameter expansions and >32-deep command or MCP
    object/JSON-string nesting across Antigravity and Codex; and hardening
    `test-first` multi-candidate CWD propagation, duplicate `patch -d` loop and
    limit warnings, unified home-anchored directory and write-target expansion,
    `git -C`, `env -C`/`-S`, bundled `patch` flags, `patch -o`,
    `cd`/`pushd`/`popd` and escaped-redirect guards (`RFC-0004`, `RFC-0005`,
    `RFC-0023`). Updated `tools/repo-check/src/harness-hooks.ts` to enforce
    Antigravity `write_file`/`edit_file` `credential-guard` bindings, migrated
    silent Windows, POSIX-root and `EPERM` hook-test skips to tracked
    `t.skip()` and `ctx.skip()` calls, and fixed
    `tools/agent-hooks/src/attest/agy.ts` to omit `self=agent` when
    `VIEWSESH_AGENT_AGENT` matches observed `ANTIGRAVITY_CONVERSATION_ID`
    (`RFC-0007`).
  - [#457](https://github.com/nobul-tech/viewsesh/pull/457) (`5fcdd272`, part
    of [#425](https://github.com/nobul-tech/viewsesh/issues/425);
    <!-- check-refs-allow: REQ-ISS-016 — history as merged -->
    `RFC-0041` `REQ-ISS-001`–`017`, `RFC-0042` `REQ-HOK-600`–`610`,
    `D1062-003`–`005`; [plan #425](plans/425-github-issue-governance.md)):
    implemented generated `.github/ISSUE_TEMPLATE/` web forms and
    `config.yml`, shared local and Actions issue linter and auditor,
    `issue:view`, `issues.yml` and `issue-maintenance.yml`, upgraded alert
    producers, four-harness `issue-preflight` and MCP denies plus
    `opencode.jsonc` baseline, canonical `issue-writer` artifacts,
    `ISS-1`–`ISS-5` rules, and eight offline-isolated
    `tools/harness-eval/cases/` fixtures, rebased atop `#460`, `#429`, `#456`
    and `#462` with unified `countSentences()` in
    `tools/governance/src/decisions.ts`, hardened `body-file.ts`, cutover
    `464`, the six companion RFC cross-reference amendments (`RFC-0004`,
    `0005`, `0008`, `0014`, `0015`, `0016`) and regenerated governance
    indexes. Promoted `F-ISS-001`, `F-ISS-002`, and `F-HOK-600` to `passing`
    in [features.json](features.json) while keeping `F-ISS-003`, `F-ISS-004`,
    `F-HOK-601`, and `F-HOK-602` `failing` pending post-merge live
    verification and `#431` five-harness proof.
  - [#466](https://github.com/nobul-tech/viewsesh/pull/466) (`3daf5793`,
    closing [#452](https://github.com/nobul-tech/viewsesh/issues/452),
    `D1062-007`): recorded `D1062-007` in [decisions.md](decisions.md), added
    context-first read and `npm run --silent rfc` guidance to root
    [AGENTS.md](../AGENTS.md), created
    [compliance-verifier.md](../agents/profiles/compliance-verifier.md) wired
    into `tools/agent-sync/src/sync.ts`, and removed design-principles load
    directives across role prompts in favor of deployed-rule verification.
    Regenerated four-harness subagents, context profiles, and governance
    indexes under passing `npm run check` and `npm test`.
  - [#468](https://github.com/nobul-tech/viewsesh/pull/468) (`9c6af64f`,
    closing [#464](https://github.com/nobul-tech/viewsesh/issues/464),
    `D1062-009`): fixed CRLF-fragile `\n`-only fixture replacements in
    `tools/md-lint/test/pr-review-check.test.ts` (`delete-design-heading`,
    `delete-fence-in-motivation`, and `modify-fence-in-motivation`) that caused
    empty-commit failures under Git for Windows `core.autocrlf=true`, and added
    no-op mutation guards, `stdout`/`stderr` git-failure diagnostics, and
    cross-platform `core.autocrlf=true` and CRLF-blob parity coverage.
  - [#469](https://github.com/nobul-tech/viewsesh/pull/469) (`9155c1cc`,
    closing [#463](https://github.com/nobul-tech/viewsesh/issues/463),
    `RFC-0014` `REQ-HRN-220`, `RFC-0005` `REQ-HRN-071`, `D40ff-008`): fixed
    `validateCases` array-index shadowing in `tools/harness-eval/src/eval.ts`
    by replacing `ts.every(okT)` with indexed validation helpers so cases with
    three or more targets pass and invalid `adherenceTarget` or case fields
    fail closed with sanitized item, reason, and repair/retest diagnostics.
    Added five red-to-green regression tests in
    `tools/harness-eval/test/validate-cases.test.ts` (under independent
    `REQ-PRC-134` pre-implementation test review) and regenerated
    [traceability.md](traceability.md), keeping `F-HRN-220` `failing` per `P8`.
  - Fixed two `windows-2025` `platforms` failures
    ([#470](https://github.com/nobul-tech/viewsesh/issues/470), `RFC-0042`
    `REQ-HOK-609`, `RFC-0041` `REQ-ISS-007`, `D1062-009`): switched
    `resolveLogDir` in `tools/agent-hooks/src/issue-preflight/log.ts` and
    fixture path canonicalization in
    `tools/agent-hooks/test/issue-preflight-logging.test.ts` from
    `fs.realpathSync` to `fs.realpathSync.native` so Windows 8.3 short paths
    and linked worktrees resolve identically, added a red-to-green
    `REQ-HOK-609` native-realpath regression test (under independent
    `REQ-PRC-134` pre-implementation test review), and batched consecutive
    `lintIssue` calls inside `REQ-ISS-007` `measureMedianLint` in
    `tools/repo-check/test/issue-lint.test.ts` to amortize Windows 15.625 ms
    CPU clock ticks without relaxing ReDoS or linear-scaling bounds.
  - Durable review persistence and review-report linting
    ([#426](https://github.com/nobul-tech/viewsesh/issues/426), `D8efc-002`,
    `D1062-001`; `RFC-0000` `REQ-GOV-030`–`034`, `RFC-0005`
    <!-- check-refs-allow: REQ-HRN-183 — history as merged -->
    `REQ-HRN-183`–`184`): added unified `docs/engineering/reviews/` layout and
    single-source [RRR-TEMPLATE.md](engineering/reviews/RRR-TEMPLATE.md),
    implemented `tools/repo-check/src/review-reports.ts` (`check:review`;
    `audit:reviews` wired into `npm run check`; both listed in
    `workflows.ts`), granted
    file-write permissions across all four generated subagent harnesses with
    write-permission drift checks in `tools/agent-sync/src/sync.ts`, exempted
    `docs/engineering/reviews/**` in `lint:dupes`, enforced the 14th `REPORT:`
    field against committed `<head>`/`root` reports in `pr-body.ts` and
    `pr-review-check.ts` without echoing raw PR text, added
    `review-reports.ts` to `pr-preflight.ts`, and mapped `REQ-GOV-030`–`034`
    <!-- check-refs-allow: REQ-HRN-183 — history as merged -->
    into `F-GOV-002` and `REQ-HRN-183`–`184` into `F-HRN-179` (kept `failing`
    per `P8`; open proofs in [features.json](features.json)).
- **Next:**
  - [#454](https://github.com/nobul-tech/viewsesh/issues/454) (v0.0; blocks
    `#424`): clean remaining legacy `audit:refs` findings outside the `#460`
    diff across `packages/`, `apps/`, `fixtures/`, `tools/` and dated tool
    evaluations, wire `npm run audit:refs` into `npm run check` and CI `guard`,
    and promote `F-GOV-003` to `passing`.
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (v0.0; blocks
    `#426`; core PR [#457](https://github.com/nobul-tech/viewsesh/pull/457)
    landed as `5fcdd272`): run post-merge `issues.yml` webhook,
    `repo:settings`, and `#147` verification and complete `#431` five-harness
    proof.
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (v0.0; in
    review): merge durable review persistence, `RRR-TEMPLATE.md`, write-enabled
    generated subagents and `check:review`/`audit:reviews` after independent
    reviews and green CI.
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (v0.0; follows
    `#426`): author and converge full `rfcs/0039-harness-opencode.md`
    (`REQ-HOC-*`) once durable review storage lands, then run independent
    acceptance reviews across the remaining `Proposed` RFCs.
- **Blocked:**
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (full `RFC-0039`
    specification) waits on `#426` landing on `main` so its review records
    persist under `docs/engineering/reviews/rfcs/`.
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (paid API PR
    review proof) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (`RFC-0022`
    acceptance) remain paused pending explicit commander authorization.

## 2026-12-27: session ses_d473d344 (OpenCode, 2ffd)

Settled six governance architecture decisions (`D2ffd-001` through `D2ffd-006`)
grounded in [2ffd-1](research/2ffd-1-rfc-frontmatter-adr-sdlc.md) and the
tracked audits in [plan #424](plans/424-unified-governance-lifecycle.md) and
[plan #425](plans/425-github-issue-governance.md), converted
[design-principles.md](design-principles.md) into a standalone constitution,
reserved `RFC-0040`, authored Proposed `RFC-0041` and `RFC-0042` with six
companion supplements, and backfilled `#435`'s squash SHA (`80595d0d`).

- **Done:**
  - [#436](https://github.com/nobul-tech/viewsesh/pull/436) (`ea587bde`, part
    of [#424](https://github.com/nobul-tech/viewsesh/issues/424) and
    [#425](https://github.com/nobul-tech/viewsesh/issues/425)): recorded
    `D2ffd-001` through `D2ffd-005` in [decisions.md](decisions.md) (v1.74,
    superseding `D7141-050`, superseding `D2432-002`, superseding `Df9cf-050`,
    superseding `Df9cf-061`, superseding `D8326-021` and superseding
    `D8326-022`), converted
    [design-principles.md](design-principles.md) (v1.67) into a standalone
    constitution free of `(D*)` citation walls, updated
    [docs/AGENTS.md](AGENTS.md) and
    `tools/agent-sync/test/harness-scope.test.ts`, and reserved `RFC-0040`
    through `RFC-0042` in [rfcs/README.md](../rfcs/README.md). Promoted
    [2ffd-1](research/2ffd-1-rfc-frontmatter-adr-sdlc.md) in
    [research/README.md](research/README.md) (v1.39), added
    [424-unified-governance-lifecycle.md](plans/424-unified-governance-lifecycle.md),
    backfilled `#435` (`80595d0d`) and rotated older entries with
    `npm run progress:rotate`.
  - Prerequisite read-only research and forensic audits
    ([2ffd-1](research/2ffd-1-rfc-frontmatter-adr-sdlc.md),
    [plan #424](plans/424-unified-governance-lifecycle.md),
    [plan #425](plans/425-github-issue-governance.md)): completed the 61-source
    RFC frontmatter and SDLC study, audited all six `357-*.csv` files, 16
    `#357` PRs, eight `REQ-GOV-003` endpoints, 417 decision rows and the
    96-file `check:refs` baseline, audited Proposed `RFC-0035` (`VERDICT:
    fail`, 15 blocking defects and 12 reusable compliant patterns for
    `RFC-0042`), and audited all 204 live GitHub issues to ground `D2ffd-006`.
- **Next:**
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (highest
    priority; v0.0; blocks `#426` and `#357`): author and converge `RFC-0040`
    (`REQ-GOV-*`) plus coordinated RFC amendments, then implement
    `tools/governance/`, strict inline RFC YAML frontmatter, compact 5-column
    `rfc-summary.md`, `check:refs`/`audit:refs`, lossless migration and
    retirement of all six `357-*.csv` ledgers (`D2ffd-001`–`005`).
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (co-designed
    with `#424`; v0.0; blocks `#426`): accept Proposed `RFC-0041` and
    `RFC-0042` after independent review, then implement the
    `.github/ISSUE_TEMPLATE/*.yml` generator, shared local and Actions linter,
    five-harness `issue-writer`, `issue-preflight` hook, codebase prerequisites
    and behavioral evaluations.
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (v0.0; follows
    `#424` and `#425`; unblocks `#431`): persist durable review reports under
    `docs/engineering/reviews/`, define shared `RRR-TEMPLATE.md`, grant
    file-write access to all generated agent types across five harnesses with
    caller-owned commits and enforce `check:review`/`audit:reviews`
    (`D8efc-002`, `D1062-001`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (v0.0; bootstrap
    PR `#432` merged as `81f8b119`; `opencode.jsonc` PR `#435` merged as
    `80595d0d`): draft and converge full `rfcs/0039-harness-opencode.md`
    (`REQ-HOC-*`) right after `#426` lands, then complete independent
    acceptance reviews across the 22 `Proposed` RFCs (`D8efc-003`,
    `D8efc-004`).
- **Blocked:**
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (unified durable
    review storage and `check:review`/`audit:reviews`) is natively blocked on
    GitHub by both `#424` and `#425` pending the five-entity lifecycle and
    issue governance specifications (`D8efc-003`, `D2ffd-005`).
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) (RFC
    consolidation) remains quarantined and blocked by `#424` until migration
    deletes all six `357-*.csv` ledgers and archives
    [357-rfc-consolidation.md](plans/completed/357-rfc-consolidation.md)
    (`D8326-023`, `D2ffd-001`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (full `RFC-0039`
    OpenCode harness specification) waits on `#426` so its review records
    persist under `docs/engineering/reviews/rfcs/` (`D8efc-004`).
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (paid API PR
    review proof) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (acceptance of
    Proposed `RFC-0022`) wait on explicit commander authorization before
    activation.

## 2026-12-19: session 01a28ba7 (Codex, 560b)

Phases 1–3 merged. See the
[phase handoff](plans/completed/357-rfc-consolidation.md#phase-handoff),
[plans and waves](plans/completed/357-rfc-consolidation.md#plans-and-waves) and
[29 selections and instructions](plans/completed/357-rfc-consolidation.md#session-560b-reading-and-instructions).
If startup output cuts this entry, read it in full in `docs/progress.md`.

- **Done:**
  - [#384](https://github.com/nobul-tech/viewsesh/pull/384)
    (`b3f705b9`) established the [baseline](engineering/357-baseline.md)
    and [plan](plans/completed/357-rfc-consolidation.md). It reconciled 386
    decisions with 24 principles and mapped all 1,475 active Accepted
    requirements to features.
  - The baseline recorded the adapter version rule, partial replacements
    and gaps in proof. It listed 34 passing and 113 failing features,
    leaving 39 Proposed requirements unmapped pending acceptance review.
  - [#388](https://github.com/nobul-tech/viewsesh/pull/388)
    (`275a7ba8`) consolidated the
    [RFC process](../rfcs/0000-rfc-process.md) for
    [#195](https://github.com/nobul-tech/viewsesh/issues/195) and added
    the [allocation and recovery register](../rfcs/README.md).
    The [source records](../rfcs/0000-rfc-process.md#source-records)
    trace replacements to affected artifacts.
  - Verified [the source attestations](#renderer-merge-recovery) for
    session 65ce's renderer work after a title-only squash.
  - [#389](https://github.com/nobul-tech/viewsesh/pull/389)
    (`4c6af032`) recorded acceptance of RFC-0016 v1.4
    (D0ea4-001) and revised RFC-0007 and RFC-0015. The
    [delivery plan](plans/completed/357-rfc-consolidation.md#phase-3-results-and-ownership)
    traces the three replacements and remaining proof.
  - Reviewed the Phase 3–11 briefs against b518's research. Phase 4
    stopped during reading when the launch narrowed to Phase 3.
    Phases 5–11 remain unlaunched.
  - All four post-merge workflows passed for #389. The ledger now has
    34 passing and 123 failing features. The nine new delivery groups
    track missing proof.
  - [#390](https://github.com/nobul-tech/viewsesh/pull/390)
    (`29400c66`) indexes the phases, waves and reading set
    in `docs/plans/357-rfc-consolidation.md`. The queue review updated
    28 issue descriptions, filled four missing issue types and cleared
    three satisfied dependencies.
- **Next:**
  - [#343](https://github.com/nobul-tech/viewsesh/issues/343) covers
    shared API policy and budgets in the reserved RFC-0022.
  - [#201](https://github.com/nobul-tech/viewsesh/issues/201) tracks
    shared and native harness enrollment. Preserve the recovered work
    and verify each ruling in
    [#275](https://github.com/nobul-tech/viewsesh/issues/275) against
    merged provisions.
  - [#204](https://github.com/nobul-tech/viewsesh/issues/204) tracks
    remaining work on desktop hosts and workers after #293.
    [#261](https://github.com/nobul-tech/viewsesh/issues/261) tracks
    the range inversion test and tool-call source ranges after #304.
  - [#172](https://github.com/nobul-tech/viewsesh/issues/172) covers
    independent auditor tooling and first checks of passing
    features in their operating environments.
  - [#200](https://github.com/nobul-tech/viewsesh/issues/200) tracks
    change delivery, including the PR hook, merge checks and maintenance.
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) needs
    repairs to missing links and a checked index. F-GOV-001 remains
    `failing` pending implementation and independent proof.
  - [#273](https://github.com/nobul-tech/viewsesh/issues/273) extends
    coverage to every Accepted RFC before v0.1.
  - [#385](https://github.com/nobul-tech/viewsesh/issues/385) tracks
    the mobile squash failure and verification of safe merge paths.
  - [#386](https://github.com/nobul-tech/viewsesh/issues/386) requires
    both release and desktop tools to verify the same signed manifest.
  - [#387](https://github.com/nobul-tech/viewsesh/issues/387) needs an
    offline test that `red-first` keeps the full job summary and skips
    the PR comment with a read-only token.
  - [#354](https://github.com/nobul-tech/viewsesh/issues/354) covers
    the repository inventory, artifact and hook migration, and both
    v0.0 context hooks.
  - [#342](https://github.com/nobul-tech/viewsesh/issues/342) tracks
    recursive ownership, receipt and handback.
  - [#252](https://github.com/nobul-tech/viewsesh/issues/252) needs
    corrective versions and a disposition for older libraries.
    [Df9cf-049](decisions.md) settled the stored-record trigger.
- **Blocked:**
  - [#176](https://github.com/nobul-tech/viewsesh/issues/176) needs
    the launch, isolation, Git object format and scheduling provisions
    of [#201](https://github.com/nobul-tech/viewsesh/issues/201) for
    its runner self-test and heartbeat.
  - [#220](https://github.com/nobul-tech/viewsesh/issues/220) folds
    mission-specific ID ranges into the owning RFC rows. It needs the
    change delivery reservations released by
    [#200](https://github.com/nobul-tech/viewsesh/issues/200) and the
    harness reservations released by
    [#201](https://github.com/nobul-tech/viewsesh/issues/201).

### Renderer merge recovery

[#304](https://github.com/nobul-tech/viewsesh/pull/304) (`9c4c7b42`)
delivered renderer source ranges and gutter markers. The mobile squash
retained only the title. In the
[trailers job](https://github.com/nobul-tech/viewsesh/actions/runs/50438338140/job/155628292016),
`attest check-commit` exited 1 on REQ-HRN-022 and REQ-BLD-111. Where
the body was lost remains unknown. History stays intact under
[RFC-0007](../rfcs/0007-agent-attestation.md#failure-recovery).

All [eight commits](https://github.com/nobul-tech/viewsesh/pull/304/commits)
use the repository agent identity. The `attest squash-body` replay
recovered three distinct attestations in session
`00401494-29b9-4f51-a7ad-c2526cd165ce`. Each recorded v1, Claude Code
2.1.346, `claude-opus-5-5`, `local`, `darwin-arm64` and `role=subagent`.

| Agent | Source commits |
| --- | --- |
| `65ce-24-10-1-test-author` | `8906f1ef` |
| `65ce-24-10-2-implementer` | `8f92c7d6` |
| `65ce-24-10-render-followups` | `1a2e1700`, `eba32bb1`, `8cf6faf8`, `1c390c89`, `ab21bb05`, `ebd39f4e` |

## Archive

| Period | File | Entries | Date range | Sessions |
| --- | --- | --- | --- | --- |
| 2026-12 | [2026-12.md](progress-history/2026-12.md) | 14 | 2026-12-08 to 2026-12-27 | `ses_d51a4e27`, `0de76712`, `efcf58c7`, `01a28baf`, `01a286f1`, `01a2767a`, `00401494`, `27fe3bd6`, `893905db`, `64a39e81` |
