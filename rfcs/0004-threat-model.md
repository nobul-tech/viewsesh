---
rfc: "0004"
status: Accepted
accepted_date: "2026-12-10"
accepted_by: D7141-161
created: "2026-12-08"
version: "1.33"
target:
  - v0.0
  - v0.1
description: "Threat model mapping product, supply-chain and repository agent risks to security requirements and residual risk disclosures."
authors:
  - "session commander 7141 (Claude Code), for the maintainer"
  - "mission M469f-004-rfc-amendments (v1.33)"
requires:
  - "0000"
  - "0001"
  - "0002"
  - "0003"
supersedes: []
superseded_by: []
---

# RFC-0004: Threat model

Versions:

- v1.33 (2026-12-31, mission M469f-004-rfc-amendments, `#474`): adds
  `REQ-SEC-180` to `186` and threat row `T28` for self-hosted macOS runner
  jobs in throwaway VMs on the maintainer's Mac (one VM per job from a
  digest-pinned image, teardown on every outcome, host-held just-in-time
  registration, `main`-only routing, guest isolation from host data and
  networks), with test plan rows and paired negative controls in
  `TC-0004-01` (`REQ-GOV-029`); adds trust boundary 10, points `T26`'s
  residual-risk text at `T28`, maps RFC-0008 `REQ-BLD-250` to `263` in
  `T28`, and archives `v1.30` in `0004-threat-model-history.md`. Every
  earlier `REQ-SEC-*` row stays as it was (`D7141-041`).
- v1.32 (2026-12-30, `#425`; no requirement changed, `D7141-041`): maps
  Accepted [RFC-0041](0041-github-issue-governance.md) (`D1062-003`) and
  [RFC-0042](0042-hook-issue-preflight.md) (`D1062-004`) across `## Summary`,
  `T14` (six live `issues: write` jobs across six workflows in `allowIssues`
  — four pre-`#425` live jobs plus `issues.yml:issue-comment` and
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
  [RFC-0040](0040-governance-lifecycle.md) (`D1062-002`, `REQ-GOV-061`,
  `063(a)`, `064`, `071`, `072`, `073`, `074`, `075`, `080`, `085`,
  `090`–`092`), documenting `<mergeBase>` bot-exemption narrowing
  (`092(2)`/`092(6)`), governance-tool TOCTOU and `REQ-GOV-091` same-PR
  acceptance-row minting residual risks and compiled-index prompt-injection
  boundaries (including `rfc-index.json`); cleans active `check:refs`
  findings (`REQ-SEC-150 through 199`, `REQ-BLD-190` -> `231` in
  `REQ-SEC-199`, `D40ff-002` -> `D40ff-009` in `T24`, legacy
  `RFI 7141-128` -> `D7141-145` in `T26`, and undefined `REQ-HRN-170` in
  `T16` plus speculative `REQ-SEC-170` in `## Unresolved questions`);
  removes legacy shorthand in `T16` and archives `v1.28` in
  `0004-threat-model-history.md`.
- Older versions (v1.0 to v1.30): see
  [version history](../docs/engineering/rfcs/0004-threat-model-history.md#versions).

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
[RFC-0014](0014-harness-evaluation.md),
[RFC-0016](0016-change-delivery-lifecycle.md),
[RFC-0040](0040-governance-lifecycle.md),
[RFC-0041](0041-github-issue-governance.md) and
[RFC-0042](0042-hook-issue-preflight.md), and adds requirements for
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

IDs are REQ-SEC-150 through 199
([reserved ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-150 | If a `REQ-SEC` requirement of any RFC that is not marked superseded (RFC-0008, "Script contract") maps to no threat in the threat table (Design, "Threats"), then a CI check shall fail. [example] |
| REQ-SEC-151 | Superseded by REQ-SEC-166 (v1.24). When a pull request adds or changes a dependency, CI shall fail unless the package exists on its registry, the lockfile pins it, the pull request names its tool-evaluation record or, for a Dependabot pull request (RFC-0008 REQ-BLD-055), the evaluation index holds its record, and its version is at least 30 days old or is a patch or minor release of an already-approved package, in the same major version and from the same publisher, whose published advisory or release notes name a security fix that the pull request cites (D7141-070). [example] |
| REQ-SEC-166 | Superseded by REQ-SEC-199 (v1.26). When a pull request adds or changes a dependency (direct or transitive), CI shall fail unless the package exists on its registry, the lockfile pins an exact version, its package key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, and its full packument `time[<version>]` is at least 30 days old or is a patch or minor release of an already-approved package in the same major line (rejecting unapproved `<30d` transitives in v0.0, D717a-014) whose publisher matches via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap and whose non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes name a security fix (D7141-070, D717a-013); if any check fails or an upstream API errors after three retries, then CI shall fail closed (exit 1 on policy failure, exit 2 on API error), name the package, failed criterion or endpoint and eligibility UTC date, and instruct the author to wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, add a `/tool-eval` record and `approvedPackages` entry, open a commander approval RFI or re-run CI (D40ff-008). [example] |
| REQ-SEC-199 | When a pull request adds or changes a dependency (direct or transitive), CI shall fail unless the package exists on its registry, the lockfile pins an exact version, its package key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, and its full packument `time[<version>]` is at least 30 days old or is a patch or minor release of an already-approved package in the same major line (rejecting unapproved `<30d` transitives in v0.0, D717a-014) whose publisher matches via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap and whose non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes name a security fix (D7141-070, D717a-013), or a version-scoped `approvedPackages` entry lists its exact version under a commander decision (RFC-0008 REQ-BLD-231, D65ce-018); if any check fails or an upstream API errors after three retries, then CI shall fail closed (exit 1 on policy failure, exit 2 on API error), name the package, failed criterion or endpoint and eligibility UTC date, and instruct the author to wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, add a `/tool-eval` record and `approvedPackages` entry, open a commander approval RFI or re-run CI (D40ff-008). [example] |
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
| REQ-SEC-180 | While this repository uses self-hosted macOS runners, each runner application shall run only inside a VM that the runner controller ([RFC-0008](0008-repository-build-release.md#ephemeral-macos-runners)) cloned for one job from the runner image whose SHA-256 digest equals the pin in the committed runner configuration, and no runner application shall be registered from or run on the runner host itself (#474); if the pin is missing or malformed, the local image's digest differs from it, or the repository lists a self-hosted runner whose name the controller did not issue, then the controller shall start no VM, exit 4 naming the expected and found digest or the runner's name, and direct the maintainer to pull or rebuild the pinned image, or remove that runner, and rerun `npm run vm-runner -- self-test` until it exits 0 (D40ff-008). [example] [environment] |
| REQ-SEC-181 | When a VM runner's job ends by success, failure, cancellation or timeout, or its VM fails before a job starts, the runner controller shall stop that VM and delete it with its disk before it starts another VM, so no VM, disk or runner registration serves a second job; if a stop or delete fails, or a VM carrying the controller's name prefix survives `cleanup`, then the controller shall write a teardown-failure record naming the VM, start no VM while the record stands, exit 1 and direct the maintainer to delete the VM with the hypervisor's own command and rerun `npm run vm-runner -- cleanup`, which clears the record only when no such VM remains (D40ff-008, #474). [example] [environment] |
| REQ-SEC-182 | The runner controller shall register each VM runner with a repository just-in-time runner configuration minted for that one VM and at most one job, using a GitHub App installation token that it mints on the runner host and limits to this repository and to the `administration: write` and `actions: read` permissions; the App's private key and every installation token shall stay on the runner host, outside every VM, runner image, guest-visible process argument, log and tracked file, and a just-in-time configuration shall reach only the VM it was minted for; if a controller test, `self-test` or the qualification run (RFC-0008 REQ-BLD-262) finds the key, a token or another VM's configuration in a guest, an image or a log, then it shall fail naming the location without the value, and the maintainer shall revoke and replace the App's key, rebuild the image when it held the value, and rerun the qualification before VM runners resume (D40ff-008, #474). [example] [environment] |
| REQ-SEC-183 | The runner controller shall mint a just-in-time configuration only for a matching job (a queued job of a `platforms.yml` run in `nobul-tech/viewsesh` whose event is `push`, `schedule` or `workflow_dispatch` and whose branch is `main`), and the runner image's job-started hook shall exit non-zero, before any step of the job runs, for every job whose repository, event, ref or workflow file differs from those values, so no pull-request or fork event runs on a VM runner (REQ-SEC-160, 161); if the hook refuses a job, then the controller shall destroy the VM, write a `job-refused` record holding the run ID, event and ref only, and keep serving matching jobs, and the session commander shall review the refused run and remove its route in a fix-forward pull request within seven days, after which the workflow check of REQ-SEC-184 passes on `main` (D40ff-008, #474). [example] [environment] |
| REQ-SEC-184 | A workflow job shall request the `self-hosted` label only when its workflow file is `platforms.yml`, that workflow's triggers are exactly `push` to `main`, `schedule` and `workflow_dispatch`, its `runs-on` resolves to the VM runner label set or to a named GitHub-hosted runner, and the job holds no secret, no `id-token: write` and no permission beyond `contents: read`; if the workflow check finds a `self-hosted` request in another workflow, under another trigger (`pull_request`, `pull_request_target`, `workflow_run` and `issue_comment` included) or with a secret or a wider permission, then it shall exit non-zero naming the file, job and field, and the author shall remove the route, trigger or permission and rerun `npm run check` (REQ-SEC-160, 161; D40ff-008, #474). [example] |
| REQ-SEC-185 | The runner controller shall start each VM with no host directory shared or mounted into the guest, no clipboard, USB or other host device passed through, and no host keychain item, SSH agent, Developer ID or notarization credential (D7141-153, D7141-156), update-manifest key, GitHub credential of the maintainer, transcript or corpus file copied or forwarded into it, and shall itself run under the dedicated runner account, whose keychain holds no code-signing identity; if the configuration or a start command names a shared directory or device, the controller runs under another account, or its preflight finds a code-signing identity in that account's keychain search list, then it shall start no VM, exit 4 naming the setting or finding, and direct the maintainer to remove it and rerun `npm run vm-runner -- self-test` (D40ff-008, #474). [example] [environment] |
| REQ-SEC-186 | The runner controller shall start each VM on a network in which the guest reaches public internet addresses and the virtual network's own gateway services for address assignment and name resolution only, and cannot open a connection to any other port of the runner host or to any private, link-local or loopback address of the host's networks; if the hypervisor cannot provide that isolation, or the qualification probe (RFC-0008 REQ-BLD-262) run inside a guest connects to a listener on the host or to a private address of the local network, then the controller shall start no VM, exit 4 naming the probe target, and the maintainer shall restore the isolated network mode and rerun the qualification probe until it passes (D40ff-008, #474). [example] [environment] |

Toolchain runtimes and GitHub Actions follow REQ-SEC-199's age and its
security-fix exception through RFC-0008 REQ-BLD-131 (D7141-080, D717a-013).

REQ-SEC-155 (Claude Code and Cursor) and REQ-SEC-164 (Antigravity) enforce
one credential-read deny intent across all supported harnesses, through
each harness's native permission rules or `PreToolUse` hook (D717a-003).

REQ-SEC-180 to 186 hold the security rules of the throwaway macOS VM
runners that #474 orders. They use the terms that
[RFC-0008](0008-repository-build-release.md#ephemeral-macos-runners)
defines (runner host, VM runner, runner controller, runner image, matching
job and VM runner label set) and its exit statuses; RFC-0008 REQ-BLD-250 to
263 hold the controller's lifecycle, routing, queue bound and
qualification. Target v0.0.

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
10. CI jobs of `main` to the maintainer's Mac: each job runs in a throwaway
    VM behind the hypervisor, an isolated network and the host's runner
    controller
    ([RFC-0008](0008-repository-build-release.md#ephemeral-macos-vm-runners),
    T28).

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
| T7 | Parser confusion: prototype keys, duplicate keys, number coercion | T | REQ-SEC-058, 082, 083, REQ-ING-008, 028, REQ-GOV-061 | none known |
| T8 | Deceptive text: terminal escapes, bidirectional and invisible characters, invalid UTF-8, formatting or column shifts that hide content | S, T | REQ-SEC-254, 351, REQ-UI-026, 027, 058, 059, 060, 095, 096, 097, 098, 099, 100, 119, REQ-CLI-005, 022, 023, 024, 025 | allow-listed SGR styles show without a marker in the formatted view; the raw toggle shows every escape |
| T9 | Search input changes the query | T | REQ-SEC-457, 473, REQ-UI-030, REQ-SRC-002, 121, 122, 123, 124, 125 | a record crafted to rank high (keyword stuffing, text tuned to sit near many query vectors) can push others down a result list; every keyword match stays listed, while the semantic leg keeps at most 200 (RFC-0012) |
| T10 | Evidence is altered after ingest, the custody log is cut or rewritten, two writers fork the chain or delete each other's working copies, or a failed or concurrent export leaves a partial export or a broken chain | T, R | REQ-SEC-061, 065, 087, 088, 094, 258, 259, REQ-PRV-021, 024, 035, 039, 070, 081, 082, 083, 084, REQ-STO-007, 020, 021, 022, 023, 024, 029, 035, 036, 037, 038, 039, 040, 041, 049, 056, 057, 102 | truncation of the newest entries is caught only against an anchor kept outside the machine (RFC-0002, "Custody chain") |
| T11 | A crash hides what was in progress | R | REQ-SEC-013, 016, 034, 035, 036, 037, 038, 039, 040, 041, 042, 043, 044, 045, 046 | none known |
| T12 | Secrets and credentials are exposed, or an export or a screenshot discloses more than the user meant | I | REQ-SEC-020, 048, 049, 101, 102, 106, 107, 108, 109, 261, 456, 474, 525, 526, 527, 528, REQ-PRV-011, 012, 054, 056, 057, REQ-ING-039, 040, REQ-BLD-025, REQ-HRN-024, 044 | secrets stay visible and searchable in v0.1, and secrets and personal data stay in exports until the v0.2 redaction overlays (D7141-013, D7141-043); the semantic index's vectors, derived from record text, sit unencrypted in the library folder and may reveal some of it (D7141-028, RFC-0012) |
| T13 | A dependency, Action or release is compromised | T, E | REQ-SEC-014, 152, 153, 165, 199, 450, 451, 458, 459, 460, 461, REQ-BLD-010, 015, 062, 064, 066, 077, 083, 089, 091, 103, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 129, 131, 132, 133, 140, 141, 230, 231, 232, 233, REQ-DEV-007, 020 | Windows and Linux builds are unsigned (D7141-012), and macOS builds until RFC-0008's local signing command (REQ-BLD-118, 124, 125) lands (D7141-090, D7141-156); because no Apple Developer ID certificate, private key or notarization credential is held as a GitHub secret (REQ-BLD-119, 123, D7141-153, D7141-156), a stolen GitHub token cannot publish a signed, notarized macOS artifact; instead, the maintainer's Mac holds both the Developer ID and `viewsesh-notary` login keychain credentials and the Ed25519 update-manifest key (RFC-0010 REQ-SEC-311) and re-signs and re-archives the CI-built macOS artifact locally before Stage 2 verifies `Resources/app.asar`, build identity and Stage 1 attestations (REQ-SEC-165, REQ-BLD-118, 121, 122, 124, 125, 127), so compromise of the maintainer's Mac — or an unsandboxed local process running as the maintainer's OS user while the login keychain is unlocked, especially if `codesign` has "Always Allow" access (T16) — can alter and sign both a macOS binary and an update manifest (though release publication still requires GitHub access); GitHub's checkout, setup-node and setup-python Actions run with advisories in the npm packages they bundle, by explicit exception until fixed releases ship, and setup-node only until REQ-BLD-010's checksum-checked Node download replaces it with the scaffolding (D7141-093); the SBOM lists npm packages but not the Chromium and Node binaries inside Electron, which no evaluated tool catalogs ([npm sbom evaluation](../docs/engineering/tool-evaluations/npm-sbom.md)); a security-fix release younger than 30 days may enter under D7141-070; a version that a version-scoped `approvedPackages` entry lists under a commander decision may enter younger than 30 days (D65ce-018, RFC-0008 REQ-BLD-231, 232); until issues #186 and #292 land, `ci:dependency-gate` reads `approvedPackages` from the pull-request head and validates `reason` by ID syntax rather than against a commander row in `docs/decisions.md` at the merge base, leaving `.github/**` `CODEOWNERS` review as the guard against self-approved young versions; until issue #386 aligns `tools/ci/src/release.ts` (REQ-BLD-230) to RFC-0010's `files`-array manifest schema, release-to-desktop manifest interoperability remains unproved offline; Dependabot's `github-actions` cooldown uses author-forgeable git `creatordate` on tag-backed SHA pins and fails open on errors, and its npm security updates pass global `--min-release-age=0` (potentially pulling `<30d` transitives), leaving fail-closed `ci:dependency-gate` (REQ-SEC-199, REQ-BLD-131, 233, D717a-014) as the authoritative security boundary; `zizmorcore/zizmor-action` couples CLI versions via internal `support/locks/`, mitigated by excluding it from Dependabot and bumping Action SHA and `with.version` atomically in `ci:pin-bump` (REQ-BLD-129, 131, 133); `pins.yml` alone mints a `viewsesh-bot` installation token with `workflows: write` (`schedule`/`workflow_dispatch` on `main`, `persist-credentials: false`, zero untrusted inputs, D717a-015; optional v0.2 split to `viewsesh-pins-bot`); supported harnesses allow release, repository-administration and publishing commands (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; RFC-0005 REQ-HRN-080, D717a-002, D717a-003, D717a-004), leaving server-side rulesets, protected environments and token RBAC (REQ-BLD-116) as the enforcement boundary; while agents still use the maintainer's token (D7141-084), that token holds administrator and deployment-approval rights, though both the offline manifest signature and local macOS signing credentials stay outside GitHub (RFC-0008, "Security and privacy"); the bundled model's ONNX conversion is a third party's, pinned by SHA-256, which stops a changed file but not one that was bad when pinned (RFC-0012, "Model supply") |
| T14 | A malicious pull request abuses CI or lands harmful code | T, E | REQ-SEC-152, 160, 161, REQ-BLD-053, 056, 116, 134, 135, 136, 239, REQ-HRN-053, 081, 208, 242, 278, REQ-GOV-061, 063, 064, 075, 080, 085, 090, 091, 092, REQ-ISS-012, 014, 015; review before merge (D7141-016) | an approval by a second human waits for a second maintainer (D7141-062); six live CI jobs across six workflows (one per workflow) hold `issues: write` under `tools/repo-check/src/workflows.ts` `allowIssues` (RFC-0008 v1.16, v1.26 and v1.41): `platforms.yml:report-failure`, `harness-eval.yml:harness-status`, `release.yml:harness-review`, `gates.yml:gate-review` (enforcing `gates.yml`'s single-job `gate-review` contract via `checkGatesJob`, `REQ-HRN-081`; unimplemented `#202` branch/PR/schedule maintenance stays absent from `allowIssues` and cannot enter `gates.yml` without amending `checkGatesJob` or hosting outside `gates.yml`), `issues.yml:issue-comment` (separated from secret-free read-only `issue-lint` across a bounded `<= 16 KiB` JSON output boundary with zero fork code execution and internal-profile gating; `REQ-ISS-012`), and `issue-maintenance.yml:issue-maintenance` (`main`-only weekly M4 audit with zero secrets; `REQ-ISS-014`); none runs an AI harness, and five write strictly static templates, figures or IDs, whereas `tools/repo-check/src/audit-issues.ts` Invariant 9b extracts `docs/plans/[A-Za-z0-9._/-]+.md` tokens outside fenced code blocks from open issue bodies (after `redactP11`) into `"Repository maintenance due"` under `github-actions[bot]`, leaving a bounded untrusted-token echo risk (owner: `repo-check maintainer`; revisit trigger: before broadening `audit-issues.ts` text extraction or if untrusted issues plant deceptive plan paths; mitigation: restrict extraction to trusted/internal authors or hash/cap path tokens); a pull request's own code produces its `mutation` artifact for `gate-review`, so it could misstate mutants or run time (a misstatement toward `enforce` only makes the gate stricter, and the owner inspects the evidence before deciding, RFC-0008 v1.16); `merge.yml` (D40ff-009, D717a-012, RFC-0008 v1.22) triggers on `issue_comment` `/merge` only (no `pull_request_target` or `ready-to-merge` label surface) and holds squash-merge authority via a `viewsesh-bot` token scoped strictly to `contents: write` and `pull-requests: write` (never `workflows: write`, D717a-015), mitigated by `main`-only checkout (REQ-SEC-161), secret-free read-only `authorize`, actor authorization and green required checks, staying inactive when App credentials are unset; `pins.yml` alone requests `workflows: write` from `viewsesh-bot` strictly on `schedule`/`workflow_dispatch` on `main` with zero untrusted inputs (D717a-015); supported harnesses allow `gh pr create`, `gh pr merge` and `npm run repo:settings` (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; D717a-002, D717a-003, D717a-004, RFC-0005 REQ-HRN-080), bounded by server-side rulesets and least-privilege token RBAC (REQ-BLD-116); governance tooling and PR checks ([RFC-0040](0040-governance-lifecycle.md) REQ-GOV-061, 063(a), 064, 075, 080, 085, 090, 091, 092(2), 092(6)) harden frontmatter parsing, enforce path containment and audited waivers, validate split diff endpoints, reject symlink or gitlink modes (`120000`/`160000`) across status `A` and `T` on governance paths, load `.github/bot-authors.json` from `<mergeBase>` and revoke bot exemptions whenever `docs/design-principles.md`, `docs/decisions.md`, `rfcs/NNNN-*.md`, `docs/features.json` or `.github/bot-authors.json` changes, leaving three residual risks: (1) both `rfcs/README.md` and `docs/engineering/rfcs/0041-github-issue-governance-reference.md` stay outside `isGovernanceOrBotListPath()` (bot-exemption revocation), whereas only `docs/engineering/rfcs/0041-github-issue-governance-reference.md` (which governs live `REF-0041-05` `trustedBots` and lint policy) also stays outside `COMPLIANCE_TRIGGER_PREFIXES` (while `rfcs/README.md` stays inside `COMPLIANCE_TRIGGER_PREFIXES` on non-bot PRs), mitigated by `npm run issues:sync -- --check`, `tools/repo-check/test/` contract tests, `doc-reviewer` and `.github/CODEOWNERS` (owner: `session commander`; revisit trigger: before permitting automated bot edits to `docs/engineering/rfcs/`, under `#426` governance-diff hardening, or immediately if any allow-listed bot modifies either file), (2) a PR author could syntactically mint an `accepted_by` row inside the same PR head under REQ-GOV-091 (mitigated by mandatory audit notices when `accepted_by` is absent from `<mergeBase>`, independent compliance checks and GitHub rulesets; see T24), and (3) governance tools (`governance:sync`, `rfc`, `check:refs`, `audit:refs`) check `lstatSync`/`realpathSync` before opening files, leaving a check-then-open TOCTOU window (POSIX intermediate-directory window; Windows absent `O_NOFOLLOW` leaf window; owner: `session commander`; compensating controls: this threat model's same-user local-privilege boundary and `REQ-GOV-080`'s `1 MiB` active text cap; revisit if governance tooling crosses a multi-user trust boundary or Node adds portable descriptor-confined opens); abuse of the automated API review that runs after `pr.yml` is T27 |
| T15 | A real transcript or secret reaches the public repository | I | REQ-SEC-154, REQ-HRN-007, 017, 228, 274, 286, 287, REQ-BLD-033, 035, 090, 092, REQ-ISS-007, 012, 014, REQ-HOK-600, 601, 602, 603, 604, 605, 607, 608 | local agent CLI issue writes pass `issue-preflight` (`REQ-HOK-600` to `604`) for pre-publication `ISS-P11-001` scanning and blocking (`REQ-HOK-608` strictly governs pre-emission diagnostic sanitization), whereas external contributor web issues undergo post-creation CI scanning only through `.github/workflows/issues.yml` (`REQ-ISS-007`, `012`; `RFC-0041` Security #1; Job 2 comment writes stay off on external issues to block public comment spam, so external leaks rely on Job 1 maintainer triage; owner: `maintainer`; revisit trigger: `>= 2` external `P11` leaks needing manual triage in 90 days), and `issues.yml` posts a sanitized notice without editing or deleting public text so exposed secrets still require manual redaction and rotation (RFC-0015 `REQ-PRC-097`), while issue comments and PR comments stay unscanned (`gh issue comment` remains outside `issue-preflight`; owner: `session commander`; revisit trigger: `>= 1` agent `gh issue comment` `P11` leak); Antigravity workspace `PreToolUse` hooks fail open on exit 1, exit 2, process crash or timeout in `agy` 1.5.28 with no per-hook `failClosed` field ([research 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md)), where fail-closed top-level `try/catch` returning exit-0 `{"decision":"deny"}` (`REQ-HRN-274`) applies strictly to `corpus-guard` and `credential-guard` (`REQ-HOK-605`), whereas `issue-preflight` intentionally fails open with a sanitized `REQ-HOK-604` warn-allow across harnesses on runtime error, 10 s child timeout, crash, exit 3, malformed or oversized stdin (outside Codex's fail-closed top-level envelope), or withheld `REQ-HOK-608` output (compensating controls: `.github/workflows/issues.yml` and weekly `issue-maintenance.yml`; owner: `hook maintainer`; revisit trigger: `>= 1` escaped `P11` leak or `> 5%` weekly crash rate); pre-publication `issue-preflight` leak prevention also carries two routed residual gaps (compensating controls: `npm run check:issue`, `.github/workflows/issues.yml`, weekly `issue-maintenance.yml`): (1) `D65ce-053` SHA-256 unloaded project hooks on Cursor 2.x (`#219`) and Antigravity's watcher, OpenCode's unhooked local shell surface pending `#431` (`opencode.jsonc` carries MCP denies only), Cursor 2.x's unproved `permissions.deny` vs `.claude/settings.json` `mcp__github__*` allow-precedence pending `#275`, and unverified-surface CI-backstop status (`REQ-HOK-607`, `F-HOK-601` `failing` under `P8`, separating CLI/TUI from Desktop/App surfaces per `D2882-024`; owner: `session commander`; revisit trigger: `#219`, `#275`, `#431`), and (2) cross-process `--body-file` TOCTOU between `PreToolUse` return and `gh` read (plus opaque shell wrappers, direct REST calls and alternate or future MCP issue tools detailed under `T16`; owner: `hook maintainer`; revisit trigger: if untrusted local processes share workspace or a `P11` mismatch escapes to CI); git pre-commit hooks (`REQ-HRN-017`) and CI (`guard`, `ci:secret-scan`) remain the hard guarantee for committed repository files |
| T16 | Prompt injection steers a development agent to leak the corpus or credentials, or to push or publish harmful changes | I, T, E | REQ-SEC-155, 156, 164, REQ-BLD-056, 116, 119, 123, 126, REQ-HRN-080, 231, 274, 286, REQ-DLV-022, REQ-GOV-071, 072, 073, 074, REQ-ISS-015, 017, REQ-HOK-600, 601, 602, 603, 604, 605, 606, 607, 608, 610 | agents read real corpus records (D7141-029) and run without a sandbox (D7141-052); supported harnesses allow PR, release, repository-administration (including `npm run repo:settings`) and publishing commands (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; D717a-002, D717a-003, D717a-004, RFC-0005 REQ-HRN-080, superseding REQ-HRN-282), where `tools/repo-settings/src/schema.ts` and `tools/repo-check/src/harness-permissions.ts` permit strictly the exact four-tool GitHub MCP policy allow-list (`create_pull_request`, `update_pull_request`, `create_issue`, `update_issue`; `RFC-0041` `REQ-ISS-015(1)`, `RFC-0016` `REQ-DLV-022`, `D65ce-021`, `D2ffd-006`, `#309`) across `.claude/settings.json`, `.cursor/cli.json` and optional `.agents/settings.json`, distinct from the live two-tool issue-mutation denies (`create_issue`, `update_issue`) actively enforced across all five harnesses under `RFC-0042` `REQ-HOK-606` so `gh` and `issue-preflight` stay the single issue-mutation path (while PR-tool denies and `pr-preflight` remain planned in `#314` and OpenCode's native shell plugin follows in `#431`), leaving server-side rulesets, protected environments, token RBAC (REQ-BLD-116), local manifest signing (RFC-0010 REQ-SEC-311) and local macOS signing credentials (Developer ID and `viewsesh-notary`; REQ-BLD-119, 123, 126; D7141-153, D7141-156) as the release boundary (while the maintainer's token still reaches repository settings, deployment approvals and merges until agents move to a scoped agent token, D7141-084); for GitHub issue reads and mutations, `npm run issue:view` (`REQ-ISS-015(6)`) strips T8 control and bidi sequences and wraps untrusted text inside per-invocation random-nonce fences with `REQ-PRC-097` trust banners, while `issue-preflight` runs pre-publication `ISS-P11-001` and schema checks (`REQ-HOK-600` to `604`), screens `--body-file` inputs via `matchCredentialPath` (failing closed on `REQ-HRN-071` resolution errors) and descriptor-bounded single-pass reads (`REQ-HOK-603`), enforces live two-tool GitHub MCP issue-mutation denies (`REQ-HOK-606`), and sanitizes its own diagnostics before emission (`REQ-HOK-608`), intentionally failing open with a sanitized `REQ-HOK-604` warn-allow across harnesses on runtime error, 10 s child timeout, crash, exit 3, malformed or oversized stdin (outside Codex's fail-closed top-level envelope), or withheld `REQ-HOK-608` output (distinct from fail-closed `REQ-HRN-274` `corpus-guard` and `credential-guard` under `REQ-HOK-605`; compensating controls: `.github/workflows/issues.yml` and weekly `issue-maintenance.yml`; owner: `hook maintainer`; revisit trigger: `>= 1` escaped `P11` leak or `> 5%` weekly crash rate), leaving four routed `RFC-0042`/`RFC-0041` residual risks (compensating controls: `npm run check:issue`, `.github/workflows/issues.yml`, weekly `issue-maintenance.yml`): (a) `D65ce-053` SHA-256 unloaded project hooks (Cursor 2.x `#219`, Antigravity watcher), OpenCode's unhooked local shell surface pending `#431` (`opencode.jsonc` carries MCP denies only), Cursor 2.x's unproved `permissions.deny` vs `.claude/settings.json` `mcp__github__*` allow-precedence pending `#275`, and unverified-surface CI-backstop status (`REQ-HOK-607`, `F-HOK-601` `failing` under `P8`, CLI/TUI vs Desktop/App separation per `D2882-024`; owner: `session commander`; revisit trigger: `#219`, `#275`, `#431`), (b) cross-process `--body-file` TOCTOU between `PreToolUse` return and `gh` read (`RFC-0042`; owner: `hook maintainer`; revisit trigger: if untrusted local processes share workspace), (c) opaque shell wrappers (`sh -c`, PowerShell `&`) and direct REST calls (`gh api` or `curl` to `/issues`, `RFC-0042`; owner: `hook maintainer`; revisit trigger: on escaped issue-schema bypass in CI), and (d) non-`github` MCP server aliases and future MCP write tool names (`issue_write`, `sub_issue_write`, `RFC-0042`; owner: `hook maintainer`; revisit trigger: when adding MCP servers or upgrading GitHub MCP versions); credential-read denies (REQ-SEC-155, 164) stay active across all supported harnesses (D717a-003, D2882-026) while RFC-0005 REQ-HRN-171 and 172 (Target v0.1, issues #308 and #309, reconciling #201 and #275) retire legacy `.cursor/cli.json` and enforce multi-reader credential-deny parity alongside RFC-0014 REQ-HRN-202's pending `agents/deny-examples.json` fixtures; superseding REQ-SEC-155 waits until that retirement is verified on every surface; REQ-SEC-155's deny rules reach Claude Code's and Cursor's file tools, but not every shell command or script, Cursor's terminal or MCP tools, and the maintainer may bypass them for a session (D7141-064; [credential deny rules](../docs/engineering/credential-deny-rules.md), "What it does not stop"); similarly, across Claude Code, Cursor and Antigravity (D717a-003), REQ-SEC-155 and REQ-SEC-164 deny credential file reads rather than shell invocations of `npm run release:sign`, `codesign`, `xcrun notarytool` or `security`, leaving the residual risk that an unsandboxed local agent running on the maintainer's Mac while the login keychain is unlocked (especially with `codesign` "Always Allow") could invoke those tools unless the maintainer uses per-release "Allow" prompts or a separate locked keychain; Antigravity ignores `.agents/settings.json` and its user-level `permissions.deny` lacks globs, is case-sensitive and omits `run_command`, so REQ-SEC-164 relies on `.agents/hooks.json` `PreToolUse` hooks (`read_file`, `run_command`, `call_mcp_tool\|mcp_.*`), which fail open on exit 1, exit 2, process crash, missing Node or 30 s timeout in `agy` 1.5.28 (mitigated for caught internal errors strictly in fail-closed `corpus-guard` and `credential-guard` by top-level `try/catch` returning exit-0 JSON deny with an actionable remediation message, REQ-HRN-274, `REQ-HOK-605`, D40ff-008, plus recommended layered user-level `permissions.deny` for home credential directories and MCP tools, while indirect shell-script reads still bypass); compiled governance indexes (`rfc-summary.md`, `rfc-index.json`, `active-decisions.md`, `governance-index.json`; [RFC-0040](0040-governance-lifecycle.md) REQ-GOV-071, 072, 073, 074) carry repository-authored prose, leaving the residual prompt-injection risk that an untrusted pull-request branch embeds hostile text in those files, mitigated by treating branch indexes and diffs strictly as untrusted data (D7141-029); unattended local `harness:scheduled` runs execute on the maintainer's Mac with his harness sign-ins and `gh`, mitigated by temporary repositories and per-case allow-lists omitting `gh`, `git push` and network commands (`REQ-HRN-231`) except offline-isolated issue-governance cases (`iss-*.json`, `REQ-ISS-017`, `REQ-HOK-610`), which admit strictly relative `"gh"` (forbidding absolute `gh` paths to block macOS Keychain live-auth bypasses) paired with a prepended local non-network stub `gh`, temp `HOME`, empty `GH_CONFIG_DIR`, stripped `GH_TOKEN` and `GITHUB_TOKEN`, `GH_HOST=offline.invalid`, `GH_NO_UPDATE_NOTIFIER=1`, zero live GitHub MCP credentials and a zero-network assertion, leaving the residual risk of an agent reaching real `gh` through an allow-listed command or absolute path outside `iss-*.json` isolation (`RFC-0014`) |
| T17 | A vulnerability report carries a real transcript | I | REQ-SEC-158, 163 | a reporter may ignore the request |
| T18 | A hostile PDF, HTML or session export, received from another party, attacks `viewsesh verify` | D, E | REQ-SEC-200, 263 | a flaw in the pinned extractor |
| T19 | A production or export writes outside its destination through a crafted prefix, stored value, name or zip entry | T | REQ-SEC-201, 250, 251, 265 | on Windows an export folder keeps the destination's inherited ACL, so another user who may write there can make an export fail by planting a name, which `O_EXCL` refuses ([RFC-0009](0009-session-exports.md), "Flow") |
| T20 | The library location harms the user's files or exposes evidence: a non-empty folder taken over, permissions changed recursively or left wide, working copies left behind, a library on a network file system or in a synced folder | T, I | REQ-SEC-067, 068, 089, 090, 091, 092, 094, 500, 501, 502, 503, 504, 512, 513, 514, 515, 516, 517, 530, 531, 534, 535, 536, 537, REQ-CLI-113, REQ-UI-117, 118 | a file reported at a wider mode stays as found until the user fixes it; on Windows a library keeps the ACL it inherits, which viewsesh does not check, and one outside the profile is only confirmed in the app and warned about in the CLI (D7141-135); the folders of sync clients viewsesh does not detect get no confirmation, only the first-run notice ([RFC-0013](0013-application-files-and-logging.md), "Location checks"); a CLI command given `--allow-synced` opens an unconfirmed synced or unknown location with a warning only (D7141-154) |
| T21 | A forged, replayed, downgraded or swapped update reaches the user's machine | S, T, E | REQ-SEC-301, 303, 304, 305, 306, 308, 310, 311, 312, 315, 316, REQ-BLD-117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 230, REQ-DEV-007, 020, 022, REQ-UPD-020 | the maintainer's Mac holds both the Ed25519 update-manifest key (REQ-SEC-311) and the macOS Developer ID and `viewsesh-notary` keychain credentials (D7141-153, D7141-156, RFC-0008 REQ-BLD-118, 119, 122 to 126), so a stolen GitHub token alone can sign neither an update manifest nor a macOS artifact, whereas an attacker who compromises the maintainer's Mac (or reaches those credentials from an unsandboxed local process while the login keychain is unlocked, T16) and can also publish a release (T13) can sign both a malicious macOS artifact and an update manifest that every install accepts until it has updated past a release that embeds a new key, and can raise an install's highest verified version, which only a release installed by hand resets; a lost key has no offline successor (D7141-090), so no installed build verifies a manifest signed by its replacement, and each falls back to REQ-UI-039's notice and a release installed by hand; a merged change that marks the key lost and adds another key, once the maintainer approves that release (REQ-SEC-315), gives a user who installs it by hand a build that trusts the new key ([RFC-0010](0010-updates.md), "Signing keys"); a genuine release older than the latest but newer than the running one, served by an attacker who controls GitHub's responses; a freeze shows only as REQ-UI-039's notice; unsigned Windows updates (D7141-012) rely on the manifest key alone, and on Linux, on macOS builds before the first Developer ID signed one and on portable copies the key guards only the notify route's notice; until issue #386 aligns `tools/ci/src/release.ts` (REQ-BLD-230) to RFC-0010's `files`-array schema and verifies the same signed bytes through both production readers, Stage 2 manifest checks and the desktop updater test different manifest shapes |
| T22 | The update check leaks data or tracks users | I | REQ-SEC-300, 302, 309, 314, REQ-UPD-003, 004, 005, 014 | GitHub sees each check's IP address and time, and each download's platform |
| T23 | An update interrupts evidence work, stalls the app or leaves it unable to start | D, T | REQ-SEC-313, REQ-UPD-009, 011, 012, 018 | an unsigned Windows update blocked by Smart App Control after install, with no rollback: Windows takes that route only if the Smart App Control spike passes (D7141-090), but each unsigned version builds its reputation anew ([RFC-0010](0010-updates.md), "Install routes"), and the release notes say how to reinstall the previous release |
| T24 | A commit misstates who made it: an agent's commit without its attestation, a squash commit that drops an attestation of its pull request's commits, an author address that is none of the project's, an allow-listed bot's, its signer's own or, for the squash commit of a pull request with any agent commit, the commander's merging address `jose@nobul.tech` (D7141-104, D40ff-004), or a bot exemption claimed by another author | S, R | REQ-BLD-055, 111, 112, REQ-HRN-018, 019, 020, 021, 022, 023, 102, 103, 104, 105, REQ-GOV-063, 091, 092 | trailers and author fields are claims, not proof: anyone who can push a branch can write them; a squash commit's author is the merging account (D7141-104, D40ff-004, or the PR author under `merge.yml`'s GitHub App token, D40ff-009), so only its attestation trailers record the agents; native GitHub web `COMMIT_MESSAGES` squash merges pass multi-paragraph trailer parsing (D40ff-009), while blank or title-only squash bodies on `main` fail the `trailers` push job loudly with a specified recovery procedure (D40ff-008); an Antigravity `SessionStart` workspace hook crash or timeout fails open (`agy` 1.5.28), leaving `model` omitted or self-declared (`self=model`) while `ANTIGRAVITY_*` env vars in `run_command` still deterministically identify harness and session; supported harnesses allow `gh pr create` and `gh pr merge` (checked-in allow rules in Claude Code and Cursor, and Antigravity turbo mode; D717a-002, D717a-003, RFC-0005 REQ-HRN-080), relying on server-side rulesets, required checks and post-merge `trailers` verification (REQ-BLD-112, REQ-HRN-102); on governance changes, [RFC-0040](0040-governance-lifecycle.md) narrows `RFC-0008 REQ-BLD-055` bot exemptions by reading `.github/bot-authors.json` strictly from `<mergeBase>` and revoking bot bypasses whenever core governance files or the bot list change (REQ-GOV-063(a), REQ-GOV-092(6)), while `REQ-GOV-091` verifies structural `accepted_by` decision anchors rather than cryptographic authority (D7141-038), leaving the residual risk that a PR author fabricates a matching acceptance row inside the same pull-request head (mitigated by mandatory audit notices whenever `accepted_by` is absent from `<mergeBase>`, independent compliance verification, maintainer review and GitHub rulesets); signed commits would add proof ([RFC-0007](0007-agent-attestation.md), "Alternatives") |
| T25 | Record text or paths leave the library by a side door: product logs, SQLite's temporary files, crash dumps, Chromium's storage, the OS temporary directory, OS search indexes or backups | I | REQ-SEC-505, 506, 507, 508, 509, 510, 511, 518, 519, 520, 521, 522, 523, 525, 526, 527, 528, 529, 532, 533, REQ-LOG-012, 013, 014, 033, REQ-PTH-001, 014, 015, 033, REQ-UI-115, 116, 121 | backups keep `viewsesh.db` with its record text, unencrypted (D7141-028); the OS's own crash handlers may keep process memory (D7141-130); on macOS no marker keeps Spotlight out, so it may index the library's file names and sizes in Application Support, though it extracts no text from them, as the first-run notice says (D7141-146); no Windows backup honours `CACHEDIR.TAG`, so a library the user places in a backed-up folder is backed up whole, `index/` and `work/` included; a path hash in a log can be matched by anyone who guesses the path (D7141-134); a compromised child process can still encode a few bytes per relayed log record, at most 100 records a second ([RFC-0013](0013-application-files-and-logging.md), "Security and privacy") |
| T26 | A CI job that can request GitHub OIDC tokens mints Anthropic access through the single `main`-scoped federation rule (D7141-142, D717a-001): merged code or a workflow change on `main`, or an agent under test in `harness-eval.yml`, uses the workspace's API | S, E | REQ-SEC-152, 160, 161, REQ-HRN-150, 226, 234, 237, 242, REQ-DLV-071; Proposed RFC-0022 (#343): REQ-API-001, 002, 003, 011, 013, 022, 023, 031 | the single `main`-scoped federation rule accepts every job on `main` that holds `id-token: write` and runs outside a GitHub environment (no second OIDC rule is created; D65ce-024 partly reverses D717a-001, so a second `main` job, the automated API review of [RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review), holds `id-token: write` beside `harness-eval.yml`, and T27 holds its own abuse), and agents merge with no required approval (D7141-062, D7141-087), so a merged workflow change can call the API, billed to the workspace, for as long as its job runs; each Anthropic token lasts minutes; `harness-eval` holds `contents: read` and `id-token: write` only (no `issues: write`, `persist-credentials: false`), while `harness-status` runs no harness and parses the uploaded artifact strictly against its schema, leaving the residual risk that an unsandboxed agent under test alters figures in the artifact or restored cache (never injecting free text into issues, RFC-0008 v1.16, RFC-0014 v1.2); an agent under test can read its own identity token file and exchange it once before Claude Code does; repository variables print unmasked in public Actions logs, so the federation IDs, which identify but do not authenticate, are public unless a workflow masks them (the D7141-145 spike run's log showed them until the commander deleted it); Cursor (`agent -p`) and Antigravity (`agy -p`) evaluations stay on the maintainer's machine with no token in CI (D40ff-001, D7141-143), and under Plan B contingency (D717a-017, RFC-0014 REQ-HRN-150) scheduled Claude Code evaluations shift to pull-based local Mac `launchd` execution rather than adding a public-repo self-hosted GitHub Actions runner (the throwaway-VM macOS runners of #474 run `platforms.yml` jobs only, hold no `id-token: write` under REQ-SEC-184 and are T28); the Console's authentication history records each exchange ([WIF with GitHub Actions](https://platform.claude.com/docs/en/manage-claude/wif-providers/github-actions), "Verify the setup"; [RFC-0014](0014-harness-evaluation.md), "Where the tiers run"); Proposed RFC-0022 (#343, pending acceptance) adds a pre-activation control gate (REQ-API-002), provider-enforced monthly spending (REQ-API-011), decoupled `HARNESS_EVAL_CI_ENABLED=false` Plan B fallback (REQ-API-013), secret-free diagnostic redaction (REQ-API-023), and static workflow checks (REQ-API-031), keeping static provider keys and subscription tokens out of CI secrets (REQ-API-003) and requiring any future OpenAI CI workload to obtain its own auth decision and threat entry before activation |
| T27 | The automated pull-request review through the Anthropic API ([RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)) is abused: prompt injection in a PR title, body, comment or file name steers the review comment; the job's GitHub OIDC token or its Anthropic credential is exfiltrated; comment spam or repeated pushes run up API cost; or a pwn-request through `workflow_run` runs pull-request code with the job's credential | T, I, D, E | REQ-DLV-070, 071, 072, 073, 074, 075, REQ-SEC-160, 161, REQ-BLD-053; Proposed RFC-0022 (#343): REQ-API-020, 021, 022, 023, 030, 031, 032 | the job runs on `main`-ref events only (`workflow_run` after `pr.yml`, and `/api-review` comments from an `OWNER`, `MEMBER` or `COLLABORATOR`), and only for a pull request whose head repository is this repository: for a fork's pull request it exits with no OIDC exchange and no comment, so REQ-SEC-160 holds for every fork job; it never checks out or runs pull-request code, and holds `contents: read`, `pull-requests: write` and `id-token: write` (REQ-DLV-071), so a merged workflow change on `main` can still call the API, billed to the workspace (T26); a workflow lint checks REQ-SEC-161 for `pull_request_target` only, so REQ-DLV-071's rule for this `workflow_run` job rests on its own test and review until the lint covers `workflow_run` (Unresolved questions); untrusted event fields reach the job only through `env:` or `$GITHUB_EVENT_PATH` (REQ-BLD-053) and the model gets PR text inside delimited data blocks with no tools (REQ-DLV-075, D7141-029), yet PR text can still try to steer the advisory comment's wording, bounded by plain-text output with links and mentions neutralized and a comment that is never a required check (REQ-DLV-072), so readers weigh it as advice, and development agents that read the comment, which arrives under `github-actions[bot]` with wording PR text may have steered, read it as data and take no instruction from it (D7141-029, A5); spam is bounded by one automatic run per head SHA, the trusted-author `/api-review` rerun and RFC-0016's per-run input and cost caps (REQ-DLV-070, 073, 074), with no monthly counter, so many pushes or frequent trusted reruns still add cost until the session commander lowers the caps; a GitHub token stolen from the job can write pull-request comments, titles and bodies for the job's lifetime, never repository contents; if the `main`-scoped federation rule (D7141-142) refuses the job's token, the review stays off and the job summary names the action: the session commander raises a commander-blocker RFI suggesting an Anthropic Console federation rule for the GitHub environment `pr-api-review` (REQ-DLV-074); the Console's authentication history records each exchange (T26); Proposed RFC-0022 (#343, pending acceptance) sets `claude-haiku-5-5` as the `PR_API_REVIEW_MODEL` default (D2882-003, #318), stops unpriced models before OIDC or HTTP calls (REQ-API-020, Df9cf-028), halts on exhausted funds without blocking independent work (REQ-API-022, D2882-012), adds static workflow and ruleset checks in `tools/repo-check` (#313, REQ-API-031), and keeps `PR_API_REVIEW_ENABLED` off pending commander opt-in under #319 (REQ-API-032, Df9cf-030) |
| T28 | A GitHub Actions job that runs on a self-hosted macOS runner inside a throwaway VM on the maintainer's daily Mac (#474) reaches what that Mac holds, or keeps a foothold there: a fork or pull-request workflow routes itself to the runner; job code outlives or escapes its VM; the guest reads a shared folder, the host's network services, the keychain, signing or notarization credentials, transcripts or the corpus; the registering credential or a just-in-time configuration leaks; a persistent runner is attached to the host itself; or a job exhausts the host | S, T, I, D, E | REQ-SEC-160, 161, 180, 181, 182, 183, 184, 185, 186, REQ-BLD-095, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263 | GitHub advises against self-hosted runners on public repositories, and this design departs from that advice on the controls above ([RFC-0008](0008-repository-build-release.md#ephemeral-macos-vm-runners) cites the guidance and each platform fact used here); a flaw in the hypervisor or in Apple's virtualization layer could let job code leave its VM and run as the dedicated runner account, from which a local privilege escalation would reach the maintainer's keychain, the signing credentials of T13 and T21, transcripts and the corpus (T16) (owner: maintainer; revisit trigger: any published guest-to-host advisory for the hypervisor or macOS, on which the maintainer stops the controller and sets `MACOS_VM_RUNNER_JOBS` to `[]` until a fixed release is qualified, REQ-BLD-259, 262); code merged to `main` is trusted only as far as T14 allows (agents merge with no required approval, D7141-062, D7141-087), so a harmful merged change runs in a VM with public internet access and the job's read-only token for up to the job limit, and finds no secret, credential or host file there (REQ-SEC-184, 185); runner labels route jobs and authorize nothing, so a pull request can name the VM runner label set, and GitHub may hand such a job to a runner minted for a `main` job: the job-started hook then refuses it before a step runs and the `main` job waits for the next VM (REQ-SEC-183), the hook relying on variables the runner sets, whose resistance to workflow overrides REQ-BLD-262's qualification proves before any leg is routed; the just-in-time configuration is a runner credential that job code in its own VM can read, bounded to that one job and destroyed with the VM (REQ-SEC-181, 182); the GitHub App's private key on the runner host carries repository `administration: write`, the narrowest repository permission GitHub offers for runner registration and wider than that task, so whoever reads the key from the runner account can change repository settings until the key is revoked, the same boundary as the maintainer's own token on that Mac (D7141-084, T13) (owner: commander; revisit trigger: GitHub offers a narrower repository permission, or the organization gains workflow-restricted runner groups); network isolation rests on the hypervisor's packet filter, and the guest still reaches the virtual network's gateway services (REQ-SEC-186); a failed teardown leaves one VM with a job's files on the host until `cleanup` succeeds, during which the controller starts no VM (REQ-SEC-181); diagnostic logs copied from a VM are untrusted text kept owner-only in the runner account for 30 days (REQ-BLD-263, P10); a job can use the VM's whole CPU, memory and disk allowance, which the configuration caps below the host's (REQ-BLD-253); the fork pull-request approval policy stays at first-time contributors until the commander rules on it (Unresolved questions) |

T21 to T23 hold the threats of [RFC-0010](0010-updates.md), which links
them instead of copying them; T25 holds those of
[RFC-0013](0013-application-files-and-logging.md), whose files and logs
also extend T4, T5, T12 and T20; T26 holds the CI threat of
[RFC-0014](0014-harness-evaluation.md)'s OIDC federation for every `main`
job that holds `id-token: write` (one `main`-scoped federation rule only):
`harness-eval.yml`, and the automated API review since D65ce-024 partly
reversed D717a-001; T27 holds the abuse of that review
([RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)); T28
holds the threats of the throwaway macOS VM runners of
[RFC-0008](0008-repository-build-release.md#ephemeral-macos-vm-runners)
(#474), which keep the persistent host runner of T26 and D717a-017 out. The
table also maps the security requirements of
[RFC-0005](0005-agent-harness.md), [RFC-0007](0007-agent-attestation.md),
[RFC-0008](0008-repository-build-release.md), RFC-0014, RFC-0016,
[RFC-0021](0021-developer-experience-and-releases.md) (release-publication
boundary in T13 and T21), [RFC-0040](0040-governance-lifecycle.md)
(frontmatter parser hardening, containment, governance integrity,
`<mergeBase>` bot-exemption narrowing and compiled-index trust boundaries
in T7, T14, T16 and T24), [RFC-0041](0041-github-issue-governance.md)
(split `issues.yml` workflow boundary, `issue-maintenance.yml`, four-tool
GitHub MCP policy allow-list, `ISS-P11-001` scanning and T8-sanitized
`issue:view` output in T14 to T16) and
[RFC-0042](0042-hook-issue-preflight.md) (`issue-preflight` `--body-file`
credential screening, `REQ-HOK-604` fail-open warn-allow, pre-emission
sanitization and live two-tool GitHub MCP issue-mutation denies in T15 and
T16); REQ-SEC-150's check covers `REQ-SEC` IDs only.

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
- A persistent self-hosted runner on the maintainer's Mac: rejected
  (D717a-017, T26); every job would run as a user of the machine that holds
  the signing credentials, transcripts and the corpus. Do Nothing keeps the
  GitHub-hosted macOS legs, which twice found no runner within 15 minutes
  (#474). Drawback of the throwaway VMs chosen instead: a hypervisor and a
  repository-administration credential on the daily Mac (T28). Reversal
  trigger, owned by the maintainer: a guest-to-host advisory with no fixed
  release, or two qualification failures in a row, returns every macOS leg
  to the GitHub-hosted runner (RFC-0008 REQ-BLD-259).

## Security and privacy

This RFC is the security analysis. It adds no product code path.

## Test plan

Verification cases for `RFC-0004` live in
[TC-0004-01](../docs/engineering/rfcs/0004-threat-model-test-plan.md#tc-0004-01)
(`D8326-010`).

## Unresolved questions

- Should issue and PR comments be scanned for transcript content (T15)?
  Suggested answer: not in v0.1; `SECURITY.md` and the contribution guide
  ask for synthetic reproductions.
- Should the workflow lint that proves REQ-SEC-161 also fail a
  `workflow_run` or `issue_comment` workflow that checks out, downloads
  artifacts of or runs the triggering pull request's code (T27)? Suggested
  answer: yes, in v0.0, as a new `REQ-SEC` requirement in this RFC's reserved
  block (`REQ-SEC-150` through `199`) superseding REQ-SEC-161 and covering
  every trigger that runs with base-repository credentials, written when
  `pr-api-review.yml` ships (#319); until then REQ-DLV-071's own test proves
  it for that workflow.
- Should the fork pull-request approval policy rise from first-time
  contributors to all outside contributors before the first VM runner job
  (T28)? Owner: commander, since it changes a repository setting. Suggested
  answer: yes, as a further layer; GitHub's settings page says approval
  alone does not protect a self-hosted runner
  ([RFC-0008](0008-repository-build-release.md#ephemeral-macos-vm-runners)),
  so REQ-SEC-183 and 184 stay the guards either way.
- Does the dedicated runner account of REQ-SEC-185 stand? Owner: commander,
  who creates the account. Suggested answer: yes; Apple's virtualization
  layer needs a logged-in user with an unlocked keychain (RFC-0008, same
  section), and a separate standard account keeps that keychain and the VM
  processes away from the maintainer's own.

## Supplements

- [Test plan](../docs/engineering/rfcs/0004-threat-model-test-plan.md):
  `TC-0004-01` (verification matrix).
- [Version history](../docs/engineering/rfcs/0004-threat-model-history.md):
  `Versions` (`v1.0` to `v1.30`).
