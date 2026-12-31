---
rfc: "0008"
status: Accepted
accepted_date: "2026-12-09"
accepted_by: D7141-107
created: "2026-12-09"
version: "1.42"
target:
  - v0.0
  - v0.1
description: "Monorepo workspaces, pinned toolchains, cross-platform scripts, check gates, CI workflows, rulesets and release artifacts."
authors:
  - "mission 7141-33-repo-rfc for session commander 7141 (Claude Code), for the maintainer"
  - "v1.1 by mission 7141-38-rfc8-v11"
  - "v1.2 by mission 7141-46-followups"
  - "v1.3 by the session commander"
  - "v1.4 by mission 7141-51-accept-fixes"
  - "v1.5 by mission 7141-54-followups"
  - "v1.6 by mission 7141-55-rfc8-accept"
  - "v1.7 by mission 7141-58-rfc8-followup"
  - "v1.8 by mission 7141-60-squash-merge"
  - "v1.9 by mission 7141-62-rfc8-accept"
  - "v1.10 by mission 7141-73-harness-rfcs"
  - "v1.11 by mission 2e00-16-amend-rfc4-8 and orchestrator 7141-68-search-rfc"
  - "v1.12 by mission 7141-75-spike-amendments"
  - "v1.13 by mission 7141-74-files-logging-rfc and orchestrator 7141-77-pr34-finish"
  - "v1.14 by mission 7141-76-oidc-docs"
  - "v1.15 by mission 7141-83-accept"
  - "v1.16 by mission ba50-8-rfc8-gates of orchestrator 7141-81-context-evals"
  - "v1.17 by mission 305f-15-ci"
  - "v1.18 by mission 40ff-7-pr51"
  - "v1.19 by mission 40ff-11-rfc7-8-merge"
  - "v1.20 by mission 104d-2-rfc8-rfc10 of orchestrator 717a-2-decisions-allow-rules"
  - "v1.21 by mission 717a-8-macos-signing"
  - "v1.22 by mission 717a-26-unified-rfc-amendments-and-decisions"
  - "v1.23 by mission 65ce-18-features-proof-check"
  - "v1.24 by mission 65ce-23-ignore-macos-metadata"
  - "v1.25 by mission 65ce-29-environment-proof-tag"
  - "v1.26 by mission 65ce-12-1-rfc-0016"
  - "v1.27 by mission 65ce-27-wave-5f-6-forge"
  - "v1.28 by mission 2882-53-rfc21"
  - "v1.29 by missions 65ce-31-test-isolation and 2882-56-isolation"
  - "v1.30 by mission 2882-56-isolation"
  - "v1.31 by session 2882 with missions 2882-96-protected-ci and 2882-101-windows-and-delivery"
requires:
  - "0000"
  - "0005"
  - "0007"
supersedes: []
superseded_by: []
---

# RFC-0008: Repository, build and release

Versions:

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
  to `105`). Design, "CI workflows" names the `test-macos` and
  `bootstrap-macos` jobs and the `report-failure` condition, which
  compares each needed result with `success` so the undocumented
  `abandoned` result of a job no runner acquires reports (sources `S23`,
  `S24`, `S26`; `S25` for the account commands). The scheduled check is a
  LaunchDaemon that runs as a dedicated
  standard account with a group of its own (`D2f16-013`), with its setup
  runbook in `REF-0008-06`; `## Alternatives`, `## Security and privacy`
  and `## Unresolved questions` record the options, the residual risks and
  the open status reader. Prose citations of superseded `D7141-095` move to
  `D1062-009` (`D1062-001`). Archives `v1.39` in
  `0008-repository-build-release-history.md`.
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
  [RFC-0041](0041-github-issue-governance.md) (`D1062-003`) and
  [RFC-0042](0042-hook-issue-preflight.md) (`D1062-004`), preserving every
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
- Older versions (v1.0 to v1.39): see
  [version history](../docs/engineering/rfcs/0008-repository-build-release-history.md).

## Summary

This RFC specifies how viewsesh organizes, checks, builds and releases
the core, CLI, desktop app and repository tools. Their npm workspaces
share one Git repository, lockfile and pinned Node and npm versions
(D7141-057). The code is TypeScript. Independent test oracles may use
Python 3 with its standard library only (D7141-058). Common npm scripts
support local checks, hooks and CI, including test-first checks and
[RFC-0000's traceability rules](0000-rfc-process.md#traceability).
Linux jobs gate merges to `main` under committed rulesets. Windows and
Ubuntu platform jobs run after merges and report failures in an issue;
GitHub-hosted macOS jobs run there as best effort, and a local check on
the maintainer's Mac runs the tests on macOS (D1062-009). Automated pull
requests move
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

He answered v1.0's open questions on 2026-12-09: "i defer to you on repo
management.  define the naming conventions in the RFCs" and "idk if i want
to be locked into npm.  what about bazel? ... all code should be
cross-platform ready for windows mac linux" (D7141-057). The
[decision log](../docs/decisions.md) records his cross-platform script and
test requirements (D7141-058) and supported OS list (D7141-085, superseding
D7141-059). He also specified zero required approvals (D7141-062) and asked
to commit under his own address "without issues" (D7141-065, D7141-077). He
then approved the app stack ("59) all ten approved", D7141-069) and an
exception to the dependency age rule for security fixes ("60) approved",
D7141-070) and delegated RFC acceptance under D7141-071. Next he approved
Node 26 and Python 3.15 ("49-1) approved.", D7141-082) and D7141-058's
exceptions ("73) approved", D7141-083), kept agents on his own GitHub access
for now ("75) for now just use the authenticated gh cli or github
connector/mcp.  make it easy to move to an agent token later.", D7141-084),
narrowed the platforms ("76) 26 and 24 only, forget 22 77) yes", D7141-085)
and allowed merges whenever they make sense ("71) merges always allowed when
they make sense, yes now and yes later", D7141-087). He also approved the
Actions by exception ("79) approved as suggested", D7141-093), pins moved by
automated pull requests ("80) approved.", D7141-094) and pull requests gated
only by fast Linux checks ("81) ok lets go with all your suggestions here",
superseded D7141-095, now D1062-009). Under D7141-103, he settled the
merge method: "lets use squash, thats decided." Under D7141-104, he chose
the account that merges to author each squash commit of an agent pull
request and, after GitHub refused that
account's noreply address, chose the address it authors under "for now",
designated as `jose@nobul.tech` in D40ff-004. In session 40ff, he decided
that GitHub web and app merges pass post-merge attestation without requiring
CLI `attest squash-body`, adopting multi-paragraph trailer checking on
`COMMIT_MESSAGES` plus a curated `.github/workflows/merge.yml` workflow
(`ready-to-merge` label or `/merge` comment, using the GitHub App token of
D7141-122) while continuing to fail loudly on blank or title-only squash
bodies such as PR #52 `7a412a4` (D40ff-009, superseding D40ff-002), and
requiring every failure condition to specify the action to take when
triggered (D40ff-008). In session 717a, he kept CI on the single
`main`-scoped Anthropic OIDC federation rule with pull request reviews
staying session-driven (D717a-001), replaced checked-in release-action deny
rules with server-side enforcement, least-privilege identity/token RBAC and
explicit per-harness allow rules where needed (D717a-002, superseding
D7141-102), required first-class Antigravity parity with generic harness
naming across RFCs (D717a-003), authorized agents to run
`npm run repo:settings` (D717a-004), and required an explicit target version
on every planned item (D717a-005). On 2026-12-10, he stored an App Store
Connect team API key in his login keychain as `viewsesh-notary` (D7141-153)
and directed "133) sign and notorize wherever it is easiest.  i like
automating it as much as possible" (read as D7141-156, review after: local
macOS signing, notarization, stapling and manifest signing in one command on
his Mac, keeping Apple credentials out of GitHub secrets). On 2026-12-30,
after GitHub's hosted macOS runners repeatedly failed to start on `main`
and a macOS job without a runner kept three Windows failures out of the
failure issue (#473, #374; S23), he ruled: "we cant let gh mac runners be
a blocker, they are always a problem. ... for now we do not block on
those runners, they are optional and best effort.  thats a decision", and
approved a pull-based local check
on his Mac with no self-hosted runner (D1062-009, which supersedes
D7141-095 and carries its other clauses forward). Throwaway macOS runners
follow under D1062-010 (#474). Asked on 2026-12-30 whether that check
should run as his own user or under a dedicated account, he answered:
"lets do whatever is best practices. you have my permission to create
accounts here.  i can authenticate if you need root.  let me know", read
as a dedicated standard account whose creation and job installation stay
his own gated steps (D2f16-013, review after).

Decisions this builds on ([decision log](../docs/decisions.md)): D7141-001
(the repository), D7141-002 (MIT), D7141-004 (three OSes), D7141-009 (free
and open-source tools), D7141-010 (public, guarded before the first push),
D7141-012 (unsigned builds, CI ready for signing), D7141-016 (agents merge
after CI and a review), D7141-020 and D7141-035 (tooling is product-grade
TypeScript run by Node), D7141-022 and D7141-031 (the project identity and
attested agent commits), D7141-040 (the CLI ships inside the app), D7141-041
(IDs frozen at acceptance), D7141-045 (organized as a top-tier open-source
project), D7141-046 (Electron), D7141-056 (the commander accepts an RFC by
his word), D7141-057 to D7141-066 (monorepo, tooling and identity
decisions), D7141-069 to D7141-071 (approved app stack, security-fix age
exception and delegated RFC acceptance), D7141-075 to D7141-077 (the
decision audit), D7141-080 (the age rule covers runtimes and Actions),
D7141-082 to D7141-087 and D7141-090 (Node 26, Python 3.15, platform list
and merge policy; D7141-090: macOS builds can be Developer ID signed and
notarized), D7141-093 and D7141-094 (Actions and automated pin bumps),
D7141-101 ("Windows 11" means its two newest feature
updates), D7141-103 (pull requests merge by squash only), D7141-104 (squash
commits are authored by the merging account), D7141-153 (notarization team
API key in login keychain profile `viewsesh-notary`), D7141-156 (local macOS
signing, notarization, stapling and manifest signing on the commander's Mac
with no Apple secrets in GitHub), D40ff-004 (`jose@nobul.tech` is the
merging and commander email and may be logged), D40ff-008 (every failure
condition specifies the action to take when triggered), D40ff-009
(multi-paragraph trailer checking plus curated `merge.yml` workflow so
GitHub web and app merges pass post-merge attestation, superseding
D40ff-002), D717a-001 (single `main`-scoped OIDC rule and session-driven
reviews, superseding D7141-017; partly reversed by D65ce-024 with one
advisory API review), D717a-002 (server-side enforcement, least-privilege
RBAC and explicit harness allow rules, superseding D7141-102), D717a-003
(first-class Antigravity parity and generic harness naming), D717a-004
(agents may run `npm run repo:settings`), D717a-005 (explicit target version
on every planned item), D717a-012 (`/merge`-only `merge.yml`), D717a-013
(30-day age-gated Dependabot, `ci:pin-bump`, fail-closed
`ci:dependency-gate` and single-source `.github/tool-pins.json`), D717a-014
(strict v0.0 approval for `<30d` unapproved transitive security updates),
D717a-015 (`viewsesh-bot` per-workflow token down-scoping for `pins.yml`),
D717a-016 (`red-first` conditional PR comment), D717a-017 (trial CI
Anthropic OIDC with `HARNESS_EVAL_CI_ENABLED=false` Plan B contingency),
D1062-009 (fast Linux PR checks, required Windows and Ubuntu jobs after a
merge, best-effort GitHub-hosted macOS jobs and the local macOS check,
superseding D7141-095), D1062-010 (throwaway macOS runners, #474; the
local check tests `main` on macOS until they ship) and D2f16-013 (the
scheduled local check runs under a dedicated standard account, set up by
the commander).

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

### Repository naming and inventory (v0.0)

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-220 | The repository shall maintain `tools/repo-check/naming.json` validated against `tools/repo-check/naming.schema.json` (JSON Schema Draft 2020-12), declaring `schemaVersion: 1`, `patterns` and `exceptions` where each entry defines `id`, `kind` (`file` or `directory`), `type`, `allowed`, `purpose`, `placement`, `migrationStatus`, `owner`, `consumers`, `authority`, `requirements` and `historyRefs`, plus `generated` (`command`, `inputs`, `writer`) for generated outputs and `path`, `reason` and `overrides` for exceptions; if either file is missing, malformed or omits a required field, then `npm run inventory` shall exit non-zero naming the file, JSON pointer, owner, repair and retest command (D2432-009, Df9cf-044, D40ff-008). [example] |
| REQ-BLD-221 | Every pattern in `tools/repo-check/naming.json` shall use one anchored, case-sensitive, repository-relative POSIX path whose capture tokens (`<name>`, `<workspace>`, `<skill>`, `<area>`) match one lowercase kebab token (`[a-z0-9]+(?:-[a-z0-9]+)*`) with at most one capture per segment, consistent repeated captures and no arbitrary regular expressions or recursive globs; every tracked file and derived non-root directory shall resolve independently of list order to one pattern or one exact exception, where an exception with `overrides: null` matches zero patterns and an exception naming an overridden family matches precisely that one pattern; if any path matches zero declarations, more than one unresolved declaration, a duplicate ID or path, an unknown override, a stale exception or a case-fold or Unicode normalization collision, then `npm run inventory` shall exit non-zero naming the safe path, raw matches, reason, owner, repair and retest command (D2432-009, Df9cf-044, D40ff-008). [property] |
| REQ-BLD-222 | When `npm run inventory` enumerates repository paths, it shall read NUL-delimited tracked paths from Git at a specified revision or staged index snapshot, exclude `.DS_Store` and `._*` via the shared macOS metadata predicate before deriving parents while keeping REQ-BLD-181 enforcement independent, derive every non-root parent directory once, and reject unresolved index stages, invalid UTF-8, ambiguous separators, path traversal, absolute paths and unsupported symlink or gitlink entries without following them, reporting directories that lose their last child; on any rejection it shall exit non-zero naming the safe identifier, violation, owner, repair and retest command (D2432-009, D40ff-008). [example] |
| REQ-BLD-223 | `npm run inventory` shall generate `docs/engineering/repo-inventory.json` deterministically in bytewise POSIX path order with `path`, `kind`, `declaration`, `placement`, `migrationStatus`, `topic`, `owner`, `codeownersPattern`, `authority`, `requirements` and optional `exceptionId`, `rawMatches`, `outputs`, `generated` and `historyRefs`, including `docs/engineering/repo-inventory.json` itself as an expected output with no self-hash and omitting local paths, wall-clock timestamps, branch names, commit revisions, `objectId` and `lastEdit`; when run with `--check`, it shall compare regenerated bytes without modifying files and exit non-zero on any drift, missing expected output, missing input, unexpected output, stale metadata or duplicate destination claim, naming the affected path, owner, repair (`npm run inventory`) and retest command (D2432-009, Df9cf-044, D40ff-008). [example] |
| REQ-BLD-224 | When `npm run inventory -- --audit` runs, it shall emit a separate audit JSON envelope to stdout or to the path given by `--out <path>` containing the full Git `revision` and, per inventory entry, `path`, `kind`, `objectId`, `lastEdit` (for files), `codeownersLine`, `rawMatches` and classification status, keeping the audit envelope outside tracked `docs/engineering/repo-inventory.json`; if Git metadata cannot be read or `--out` targets a tracked inventory path, then it shall exit non-zero naming the error, owner, repair and retest command (Df9cf-044, D40ff-008). [example] |
| REQ-BLD-225 | `docs/engineering/repo-inventory.json` shall be generated independently of `agents/harness-artifacts.json` as the sole owner of path-level facts; when `agents/harness-artifacts.json` is present, `npm run inventory -- --check` shall verify that every `inventoryRefs[].path` resolves to an entry in `docs/engineering/repo-inventory.json` and that every structured `member` selector resolves unambiguously to one binding in its target file; if any reference is unmatched, ambiguous or duplicates path-level fields outside `repo-inventory.json`, then the check shall exit non-zero naming the `artifactId`, path, selector, owner, repair and retest command (Df9cf-045, D40ff-008). [example] |
| REQ-BLD-226 | Superseded by REQ-BLD-234 (v1.37). Every `historyRefs` entry in `tools/repo-check/naming.json` and `docs/engineering/repo-inventory.json` shall resolve to a canonical relationship ID in `docs/engineering/357-replacements.csv` or an adopted supersession link with no cycles or contradictory active replacements, and if any `historyRefs` entry is unresolved, cyclic or contradictory, then `npm run inventory -- --check` shall exit non-zero naming the path, offending `historyRefs` entry, reason, owner, repair (update `historyRefs` or `docs/engineering/357-replacements.csv`) and retest command; if a declaration marks a path `retired` or removes a path while active unmigrated consumers remain listed, then `npm run inventory -- --check` shall exit non-zero naming the path, remaining consumers, owner, migration repair and retest command (D2432-002, Df9cf-044, Df9cf-050, D40ff-008). [example] |
| REQ-BLD-234 | Every `historyRefs` entry in `tools/repo-check/naming.json` and `docs/engineering/repo-inventory.json` shall resolve to a canonical decision ID (`D<sid4>-<nnn>`), requirement ID (`REQ-<AREA>-<NNN>`) or adopted supersession link in canonical inline sources (`docs/decisions.md` `superseded_by`, `rfcs/*.md` `Superseded by`) or derived `docs/engineering/governance-index.json` (`D2ffd-001`) with zero cycles or contradictory active replacements, and if any `historyRefs` entry is unresolved, cyclic or contradictory, then `npm run inventory -- --check` shall exit non-zero naming the path, offending `historyRefs` entry, reason, owner, repair (update `historyRefs` or canonical inline governance sources and rerun `npm run governance:sync`) and retest command; if a declaration marks a path `retired` or removes a path while active unmigrated consumers remain listed, then `npm run inventory -- --check` shall exit non-zero naming the path, remaining consumers, owner, migration repair and retest command (`D2ffd-001`, `D2432-009`, `Df9cf-044`, `D40ff-008`). [example] |
| REQ-BLD-227 | If any declaration in `tools/repo-check/naming.json`, any generated entry of `docs/engineering/repo-inventory.json` or any tracked path lacks a valid owner handle or `.github/CODEOWNERS` resolution, then `npm run inventory` and `npm run inventory -- --check` shall stop without writing partial inventory output, exit non-zero and route the diagnostic to the repository maintainer fallback with the safe path identifier, declaration or artifact ID, reason, repair steps and retest command, without echoing unsafe path or payload text (D2432-009, D40ff-008). [example] |
| REQ-BLD-228 | Superseded by REQ-BLD-243 (v1.42). The root `package.json` shall define `inventory` (`tools/repo-check/src/inventory.ts`) in Design, "Script contract", and `npm run check` shall run `npm run inventory -- --check` so Linux PR CI and post-merge macOS and Windows runs verify inventory parity across all three operating systems (D7141-058, D7141-095, Df9cf-044). [example] [environment] |
| REQ-BLD-243 | The root `package.json` shall define `inventory` (`tools/repo-check/src/inventory.ts`) in Design, "Script contract", and `npm run check` shall run `npm run inventory -- --check`, so Linux PR CI and the required post-merge Windows run verify inventory parity. On macOS no job runs `npm run check` and the local macOS check (REQ-BLD-240) runs `npm test` instead, so macOS inventory parity stays unproven until the best-effort macOS twin of the planned `check` job lands (REQ-BLD-237); until then the session commander shall have `npm run check` run on the maintainer's Mac before each release, as the dedicated account of REQ-BLD-241 in its runner checkout brought to the release's commit (the form is in REF-0008-06), and record its result in that release's validation report. If that run fails, then the release shall wait, the session commander has the cause repaired by a fix-forward pull request, and the run is repeated on the new commit until it passes (D7141-058, D1062-009, D2f16-013, D40ff-008, Df9cf-044). [example] [environment] |
| REQ-BLD-229 | The committed repository tree shall pass `npm run inventory -- --check` with zero unclassified tracked files or derived directories and zero stale exceptions in `tools/repo-check/naming.json` (D2432-009, Df9cf-044). [example] |

### Languages and platforms

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-076 | If a tracked file is code in a language other than TypeScript, outside the exceptions of Design, "Languages", then a check shall fail and name it (D7141-058). [example] |
| REQ-BLD-077 | If a Python file imports a module that is neither in the Python standard library nor a file of its own `test/oracles/` directory, then a check shall fail and name the import (D7141-058). [example] |
| REQ-BLD-078 | CI shall run every Python test oracle, from the TypeScript test that uses it, in isolated mode (`-I`) under the exact Python release that `.python-version` names, on macOS, Windows and Linux. [example] |
| REQ-BLD-079 | Superseded by REQ-BLD-242 (v1.42). The `check` and `test` jobs shall run the tests of every workspace, `tools/` included, and of the fixture generators on Linux for each pull request and push to `main` (`ci.yml`), and on macOS and Windows after each push to `main` and nightly (`platforms.yml`) (D7141-058, D7141-095). [example] |
| REQ-BLD-242 | The `check` and `test` jobs shall run the tests of every workspace, `tools/` included, and of the fixture generators on Linux for each pull request and push to `main` (`ci.yml`), and on Windows after each push to `main` and nightly in required jobs of `platforms.yml` (REQ-BLD-237); on macOS those tests shall run after each push to `main` and nightly in the best-effort job `test-macos` (REQ-BLD-237), and daily, once its scheduled job is loaded, in the `test` stage of the local macOS check (REQ-BLD-240) (D7141-058, D1062-009). [example] |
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
| REQ-BLD-194 | Superseded by REQ-BLD-233 (v1.35). If a pull request adds or changes a `package-lock.json` entry (direct or transitive), then `ci:dependency-gate` shall fail closed unless the package exists on npm, its full packument `time[<version>]` is at least 30 days old, and its key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, or it qualifies under D7141-070 (already approved in `approvedPackages`, same major line, publisher verified via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap, and non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes naming a security fix; unapproved `<30d` transitives fail in v0.0, D717a-014), or a version-scoped `approvedPackages` entry lists its exact version (REQ-BLD-190, D65ce-018); on failure it shall exit 1 naming package, version, published and eligibility UTC timestamps, failed criterion and remedy (wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, override transitive, add `/tool-eval` + `approvedPackages` or open commander approval RFI), and on upstream API error it shall retry three times with backoff then exit 2 fail closed naming endpoint and HTTP status to re-run `pr.yml` once recovered (D717a-013, D717a-014, D65ce-018, D40ff-008). [example] |
| REQ-BLD-233 | If a pull request adds or changes a `package-lock.json` entry (direct or transitive), then `ci:dependency-gate` shall fail closed unless the package exists on npm, its full packument `time[<version>]` is at least 30 days old, and its key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, or it qualifies under D7141-070 (already approved in `approvedPackages`, same major line with strictly higher version, publisher verified via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap, and non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes naming a security fix; unapproved `<30d` transitives fail in v0.0, D717a-014), or a version-scoped `approvedPackages` entry approves its exact version under REQ-BLD-231 (using REQ-BLD-231's narrower remedy on rejection); on failure it shall exit 1 naming package, version, published and eligibility UTC timestamps, distinct failed criterion (distinguishing `downgrade (<prev> -> <ver>)` from `major bump (<prev> -> <ver>)`) and remedy, and on upstream API error it shall retry three times with backoff then exit 2 fail closed naming endpoint and HTTP status to re-run `pr.yml` once recovered (D717a-013, D717a-014, D65ce-018, D40ff-008, issues #291, #292, v0.1). [example] |
| REQ-BLD-190 | Superseded by REQ-BLD-231 (v1.35). If a pull request adds or changes a `package-lock.json` entry published less than 30 days before the job runs, and `.github/tool-pins.json` `approvedPackages` holds a version-scoped entry for its package (REQ-BLD-191), then `ci:dependency-gate` shall pass that entry when the entry's `versions` lists its exact version, and otherwise shall exit 1 naming the package, the version, its published and eligibility UTC timestamps, the versions the entry approves and the remedy (wait until the version is eligible, pin a listed version, or list the version in the entry under a commander decision ID); a version-scoped entry approves no other version, under D7141-070 included (D65ce-018, D40ff-008). [example] |
| REQ-BLD-231 | If a pull request adds or changes a `package-lock.json` entry published less than 30 days before the job runs, and `.github/tool-pins.json` `approvedPackages` holds a version-scoped entry for its package (REQ-BLD-232), then `ci:dependency-gate` shall validate that `versions` is a non-empty array of exact SemVer strings (exiting 1 naming the package key, field, each invalid item and repair to fix `.github/tool-pins.json` and rerun when malformed) and that `reason` matches a row in `docs/decisions.md` at the pull request's merge base whose `By` column is `commander` (exiting 1 naming the package, `reason`, merge-base mismatch and repair to land a commander decision in `docs/decisions.md` on `main` or remove the version-scoped approval and rerun when absent or not commander-approved), and shall pass the entry only when `versions` lists its exact version; otherwise it shall exit 1 naming the package, version, published and eligibility UTC timestamps, approved versions and narrower remedy (wait until eligibility UTC, pin a listed version or obtain a merge-base commander decision ID); a version-scoped entry approves no other version, under D7141-070 included (D65ce-018, D40ff-008, issues #186, #292, v0.1). [example] |
| REQ-BLD-088 | Superseded by REQ-BLD-131 (v1.22). If a pull request changes a toolchain pin (Design, "Toolchain pins"), then the `dependency-gate` job shall fail unless the new release meets REQ-SEC-151's age, counted from its publication, or its security-fix exception with the advisory or release notes cited, and the pull request body names the pin's tool-evaluation record (D7141-080). [example] |
| REQ-BLD-131 | If a pull request changes a toolchain pin (Design, "Toolchain pins"), then `ci:dependency-gate` shall fail closed unless its key maps to a tool-evaluation record in `.github/tool-pins.json` and its new release meets RFC-0004 REQ-SEC-199's 30-day age or D7141-070 security-fix exception: peeled Action tag Release `published_at` (rejecting untagged commits), `codeql-action` `src/defaults.json` `bundleVersion` age `max(action, bundle)`, `zizmor-action` `support/locks/` compatibility with pinned `zizmor` CLI and `max(action, pypi)` age, Node `max(index.json date 23:59:59Z, published_at)`, Python `max(tagger date, python.org release_date)`, npm packument `time` and CLI Release `published_at`; on failure it shall exit 1 naming pin, timestamps, eligibility UTC and remedy (pin an eligible release, cite advisory or update `tool-pins.json`), and on API error retry three times then exit 2 fail closed (D7141-080, D717a-013, D40ff-008). [example] |
| REQ-BLD-091 | `npm run ci:fetch-tool -- <name>` shall download only the release binary that `.github/tool-pins.json` names for that tool and the runner's OS and architecture, and if its SHA-256 differs from the pinned value, shall exit non-zero and leave no file at its destination. [example] |
| REQ-BLD-093 | Superseded by REQ-BLD-132 (v1.22). If a value that a workflow pins (a tool's version or SHA-256, a version an Action is told to install, the floor job's Node) differs from `.github/tool-pins.json`, or a release binary's or Node archive's version or SHA-256 there differs from the one its tool-evaluation record pins, then a check shall fail and name the value. [example] |
| REQ-BLD-132 | The repository shall maintain `.github/tool-pins.json` as the single machine-validated source of truth for live toolchain pins and `approvedPackages` (Node 26 and floor 24 with 5-platform SHA-256 and bundled `sqlite`, Python 3.15, npm, atomic `zizmor` Action SHA and `with.version`, `codeql` bundle tracking, and 5-platform `gh`, `gitleaks` and `actionlint` entries with archive `path` templates), leaving human-authored `docs/engineering/tool-evaluations/*.md` records unedited by `ci:pin-bump`; if a workflow pin, version file or structured `tool-pins.json` field disagrees or omits a required platform, `path` template or record path, then a repository check shall exit non-zero naming the mismatched key and file and direct the author to reconcile `.github/tool-pins.json` or the workflow (D717a-013, D40ff-008). [example] |
| REQ-BLD-191 | Superseded by REQ-BLD-232 (v1.35). Each value of `.github/tool-pins.json` `approvedPackages` shall be either a tool-evaluation record path or a version-scoped object holding exactly `record` (a tool-evaluation record path), `versions` (a non-empty list of exact SemVer versions) and `reason` (the ID, `D<sid4>-<nnn>`, of the commander decision that approves those versions); if a value has another shape, then `npm run check:pins` shall exit non-zero naming the key and the field (D65ce-018, D40ff-008). [example] |
| REQ-BLD-232 | Each value of `.github/tool-pins.json` `approvedPackages` shall be either a tool-evaluation record path or a version-scoped object holding exactly `record` (a tool-evaluation record path), `versions` (a non-empty list of exact SemVer versions, each present in `package-lock.json`) and `reason` (the ID, `D<sid4>-<nnn>`, of a commander decision in `docs/decisions.md`); if a value has another shape, omits a required field, contains a non-string or non-exact version, cites a missing or non-commander decision or lists a version absent from `package-lock.json`, then `npm run check:pins` shall exit non-zero naming the key, field, offending value and repair (update `.github/tool-pins.json`, cite a commander decision in `docs/decisions.md` or reconcile `package-lock.json` and rerun `npm run check:pins`) (D65ce-018, D40ff-008, issues #186, #292, v0.1). [example] |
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
| Code reviewer | each pull request | a declared change that weakens a failing test; a test that checks the code against itself; non-compliant `[property]` tests | REQ-BLD-097, 098, 236 |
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
| REQ-BLD-236 | Every new or modified `[property]` test (`<ID> property: <invariant>`, `REQ-BLD-137`; untouched `passing` suites like `F-DLV-010` stay grandfathered until touched/`#244`) shall run either an exhaustive finite-domain proof (100% of declared finite input space) or a deterministic replay seed (default deterministic, overridable via `VIEWSESH_PROP_SEED` or helper parameter, failing closed naming invalid seeds per `REQ-HRN-071`) printing failing seeds over `>= 100` generated boundary, applicable malformed and randomized inputs (or `>= 100` inner records for worker-spawning suites under `REQ-BLD-110` 60 s checks, `D1062-006`, `S22`); if a new/modified test uses fixed non-exhaustive examples, unseeded randomness, `< 100` inputs without basis, omits applicable classes, accepts invalid seeds or omits seed output, then independent review shall emit `BLOCKING` naming it and direct the test author to harden and retest (`D40ff-008`). [example] |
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
| REQ-BLD-095 | Superseded by REQ-BLD-239 (v1.42). If a job of `platforms.yml` fails or is cancelled, a job that times out or never gets a runner included, in a run on `main` of `nobul-tech/viewsesh` that was not cancelled as a whole, then its `report-failure` job shall open an issue under the workflow's fixed failure title, whose body names the run, its event and the commit, or comment on the open issue with that title when there is one; no other job of the workflow shall hold `issues: write`, and a run cancelled as a whole, a run on another branch and a run in a fork shall report nothing (D7141-095). [example] |
| REQ-BLD-239 | The `report-failure` job of `platforms.yml` shall list under `needs:` exactly the workflow's required jobs, neither fewer nor more (REQ-BLD-237; today `test` and `bootstrap`), and run under the condition of Design, "CI workflows", which reads each needed job's result as other than `success`; no required job shall carry an `if:`. If a required job ends with any result but `success`, a job that fails, times out (`cancelled`), never gets a runner (`abandoned`) or is skipped included, in a run on `main` of `nobul-tech/viewsesh` that was not cancelled as a whole, then `report-failure` shall open an issue under the workflow's fixed failure title, whose body names the run, its event and the commit, or comment on the open issue with that title when there is one; no other job of `platforms.yml` shall hold `issues: write`, and a run cancelled as a whole, a run on another branch, a run in a fork and a run in which only best-effort jobs failed, were cancelled, timed out or got no runner (`abandoned`) shall report nothing. If the workflow check finds a defect that the table of Design, "CI workflows" assigns to this requirement (`platforms.yml` or its `report-failure` job missing, `report-failure` without `issues: write`, a required job missing from `needs` or the condition, a job or result there that is not a required job's, a condition that differs from the one the check builds from the required jobs, a missing guard included, an `if:` on a required job, `issues: write` on a required job, or a `runs-on` it cannot resolve to a known OS), then it shall fail naming the job and the `needs`, condition, permission or `runs-on` it expects, and the author applies the repair that table gives and reruns `npm run check` (D1062-009, D40ff-008). [example] [environment] |
| REQ-BLD-237 | `platforms.yml` shall run every job that uses a macOS runner, one whose `runs-on` label starts with `xcode-` or `macos-`, as a best-effort job: one that sets `continue-on-error: true` and `timeout-minutes: 20`, holds `contents: read` only, runs on macOS runners alone and shares no matrix with another OS. Today the best-effort jobs are `test-macos` and `bootstrap-macos`, each with the steps of its required twin (`test-macos` with `npm run test:git-preservation`); a later job that needs macOS and another OS shall take a best-effort macOS twin. A required job is every job of `platforms.yml` that runs on no macOS runner, `report-failure` excepted, and shall set no `continue-on-error`. If a best-effort job fails, times out or never gets a runner, then no required job shall fail because of it, `report-failure` shall not run on its account and no issue shall open; macOS proof then rests on the next run of the local macOS check (REQ-BLD-240), which tests `main` as it stands at that run. If the workflow check finds a defect that the table of Design, "CI workflows" assigns to this requirement (a job on a macOS runner that lacks one of these keys or a step of its twin or holds any permission beyond `contents: read`, a matrix that mixes macOS with another OS, `continue-on-error` on a job that runs elsewhere, or a required job that lists a best-effort job under its own `needs:`), then it shall fail naming the job and the key, and the author applies the repair that table gives and reruns `npm run check`; a job on a macOS runner is judged under this requirement alone (D1062-009, D40ff-008). [example] [environment] |
| REQ-BLD-238 | The `bootstrap` job of `platforms.yml` shall set `timeout-minutes: 20`; REQ-BLD-237 sets the limit of `bootstrap-macos`. A `bootstrap` leg that reaches the limit ends as cancelled, which REQ-BLD-239 reports, and the author of the fix-forward pull request reruns the workflow; if the workflow check finds another value or none on `bootstrap`, then it shall fail naming the job and the required value, and the author sets it and reruns `npm run check` (D1062-009, D40ff-008). [example] |
| REQ-BLD-244 | Across `.github/workflows/`, `issues: write` shall be held at job level only, by the jobs that Design, "CI workflows" lists as issue writers, and no workflow or job shall set `permissions: write-all`; a permission on a job of `platforms.yml` is another requirement's case and reports there alone: REQ-BLD-237's when the job runs on a macOS runner, and for `issues: write` on a required job REQ-BLD-239's. If the workflow check finds `issues: write` on a job of another workflow that the list does not name, `issues: write` at the workflow level of any workflow, `permissions: write-all` at the workflow level of any workflow, or `permissions: write-all` on a job that is no macOS job of `platforms.yml`, then it shall fail naming the workflow, the job and the permission, and the author removes the permission, or names the permissions the job needs in place of `write-all`, and reruns `npm run check`; a new issue-writing job arrives by an amendment of this RFC that adds it to Design's list (D40ff-008, D7141-152). [example] |
| REQ-BLD-052 | If a pull request's title is not a Conventional Commits subject, then the `pr-title` job shall fail. [example] |
| REQ-BLD-053 | Workflows shall pass a pull request's title, body and branch name to a step only through an environment variable or the event payload file, never written into a `run:` line. [example] |
| REQ-BLD-054 | Superseded by REQ-BLD-111 (v1.19). If a commit that the `trailers` job checks (REQ-BLD-086) has an author email other than `info@nobul.tech`, an address on the bot allow-list or the address of one of its own `Signed-off-by` trailers, and is not a commit pushed to `main` that carries `Agent-Attestation` and whose author GitHub resolves to the pushing account (`attest check-commit --author-login`), then the `trailers` job shall fail (D7141-022, D7141-065, D7141-104). [example] |
| REQ-BLD-111 | If a commit that the `trailers` job checks (REQ-BLD-112) has an author email other than `info@nobul.tech`, an address on the bot allow-list or the address of one of its own `Signed-off-by` trailers, and is not a commit pushed to `main` that carries `Agent-Attestation` in any valid trailer-block paragraph after the subject and whose author GitHub resolves either to the pushing account (`attest check-commit --author-login`) or, when the pushing account matches a `"merge_app": true` entry in `.github/bot-authors.json`, to the author of the merged pull request (`merged_at` non-null) whose `merge_commit_sha` equals the commit, then the `trailers` job shall fail and print the failure recovery action of RFC-0007, "Failure recovery" (D7141-022, D7141-065, D7141-104, D40ff-004, D40ff-008, D40ff-009). [example] |
| REQ-BLD-055 | The CI checks that read commit trailers, the pull request body or dependency changes shall identify Dependabot and release-tool pull requests by the pull request author's login (never the workflow run's actor), and their commits by the author identities on the bot allow-list `.github/bot-authors.json`, and apply to them exactly the exemptions of Design, "Bot pull requests". [example] |
| REQ-BLD-086 | Superseded by REQ-BLD-112 (v1.19). When the `trailers` job runs for a pull request, it shall check exactly the commits that the pull request adds to its base, and no other commit (D7141-065); when it runs for a push to `main`, it shall check only the pushed commit, with RFC-0007's `attest check-commit --author-login` given the pushing account's login (REQ-HRN-101; D7141-103, D7141-104). [example] |
| REQ-BLD-112 | When the `trailers` job runs for a pull request, it shall check exactly the commits that the pull request adds to its base, and no other commit (D7141-065); when it runs for a push to `main`, it shall check only the pushed commit with RFC-0007's `attest check-commit --author-login` given the pushing account's login (REQ-HRN-102, holding read-only `contents: read` and `pull-requests: read`), accepting valid trailer-block paragraphs anywhere in a multi-paragraph squash body, failing loudly on any blank or title-only body whose author is not an allow-listed bot (preserving REQ-BLD-055) and printing the failure recovery action of RFC-0007, "Failure recovery" (D7141-103, D7141-104, D40ff-008, D40ff-009). [example] |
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
| REQ-BLD-230 | `npm run ci:release -- verify-manifest` and `npm run release:sign` shall read and write `viewsesh-update.json` strictly in the canonical `files`-array schema of [RFC-0010](0010-updates.md#feed), rejecting any legacy `assets`-map manifest, duplicate `asset` or `(platform, arch, route, role)` entry, invalid `size` or `sha256`, `SHA256SUMS` mismatch or signature failure (RFC-0010 REQ-UPD-017, REQ-SEC-312, 315) before `publish` runs; on failure the command shall exit 1 naming the rejected entry, field and check, and direct the maintainer to regenerate and re-sign the manifest via `npm run release:sign -- <tag>` or rerun Stage 1 (D40ff-008, issue #386, v0.1). [example] |

### Development builds and release candidates (v0.1)

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-140 | When the `package` job of `platforms.yml` builds an artifact, it shall embed the `test` flavour with updates off and retain the package only as a workflow artifact (RFC-0021 REQ-DEV-007). [example] [environment] |
| REQ-BLD-141 | When the maintainer selects a release candidate, `ci:release` shall validate the explicit `X.Y.Z-rc.N` version under RFC-0021 REQ-DEV-023 before any write, then use a one-run `release-as` override to produce the candidate pull request and tag. [example] [environment] |

### Maintenance

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-068 | Superseded by REQ-BLD-129 (v1.22). `.github/dependabot.yml` shall request daily, grouped version updates for the `npm` and `github-actions` ecosystems, with a cooldown equal to the package age RFC-0004 REQ-SEC-151 requires, so each new version enters a pull request on the day it meets that age (D7141-094). [example] |
| REQ-BLD-129 | `.github/dependabot.yml` shall request daily grouped version updates for `npm` (split into `dev-tooling`, `app-runtime`, `test-stack` and `search-runtime` groups) and `github-actions` (excluding `zizmorcore/zizmor-action`, owned atomically with `zizmor` CLI by `ci:pin-bump` per REQ-BLD-133), with `cooldown.default-days: 30` (matching RFC-0004 REQ-SEC-199 with no `cooldown.exclude`) and `ignore: version-update:semver-major` so unapproved major lines do not open PRs; if a repository check detects missing daily schedule, 30-day cooldown, `semver-major` ignore, split npm groups or `zizmor-action` exclusion, then it shall exit non-zero naming the offending ecosystem and field and print the required YAML snippet (D7141-094, D717a-013, D40ff-008). [example] |
| REQ-BLD-069 | If a tracked path has no owner in `.github/CODEOWNERS`, then a check shall fail. [example] |
| REQ-BLD-070 | `.github/CODEOWNERS` shall have its own line for each path of the tier-3 list in `agents/risk-tiers.json`, the path list that [agentic development, section G](../docs/engineering/agentic-development.md#g-parallel-agents-and-risk) keeps in `agents/` (created with the scaffolding). [example] |
| REQ-BLD-071 | If the installed Node release differs from `.node-version`, then the bootstrap scripts (`scripts/bootstrap.sh`, `scripts/bootstrap.ps1`) shall exit non-zero, naming the required release and the official Node.js download page. [example] |
| REQ-BLD-072 | When the installed Node release matches `.node-version`, the bootstrap scripts shall run `npm ci` and `npm run smoke`, and exit zero only if both pass. [example] |

### Local macOS check

D1062-009; Design, "Local macOS check". "The state directory" is the
directory that section names.

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-240 | When `npm run ci:local-mac-check` (`tools/ci/src/local-mac-check.ts`) runs, it shall first make sure it can create the state directory and write both `check.log` and `status.json` there, then run the stages of Design, "Local macOS check" in order (`clone`, `bootstrap`, `fetch-gitleaks`, `versions`, `test`, `git-preservation`): clone `main` of the public repository anonymously, with no credential helper and no token, into a new temporary directory, then run `scripts/bootstrap.sh`, `npm run ci:fetch-tool -- gitleaks`, `npm run ci:versions`, `npm test` and `npm run test:git-preservation` there with a temporary `HOME` and the allow-listed child environment of that section, which carries no credential variable; it shall write nothing outside that temporary directory except the log file and the status file of that section in the state directory, written on success and on failure, the log's first line naming the checker's own revision and the user and group the check runs as, looked up from the process's user and group IDs; it shall remove the temporary directory before it exits, and exit 0 when every stage passes. If the clone or a later stage fails, then it shall run no later stage, record the failure in the status file and exit 1 with a failure line naming the failed stage, the cloned revision (the word `none` when the clone failed), the stage's exit status and the rerun command; the maintainer then repairs the cause, by a fix-forward pull request for a fault in the code or on the Mac for a fault of the host (no network, a Node or Python release other than the pinned one), and has the check rerun as the dedicated account, in the form Design gives, until the status reads `ok: true`. If a run is started as root (uid 0), an option is unknown, repeated or without its value, a print-only option comes without `--print-launchd`, `--repo`, `--ref` or `--state-dir` falls outside the forms Design accepts, or the state directory cannot be created or written before the first stage, then it shall run no stage, print an error naming the cause and exit 2, and the caller corrects it and reruns; after the stages it shall write `status.json` before it prints the result line, and if that late write of the log or the status file fails, then it shall print the cause and the stages' result to standard error and exit 2, and the maintainer repairs the directory and has the check rerun (D1062-009, D2f16-013, D40ff-008). [example] [environment] |
| REQ-BLD-241 | On every OS, `npm run --silent ci:local-mac-check -- --print-launchd [--at <HH:MM>] [--user <name>] [--group <name>] [--repo-root <dir>] [--state-dir <dir>] [--python-dir <dir>]` shall print to standard output, and alone there, a launchd property list for a LaunchDaemon of the system domain with the fixed label `tech.nobul.viewsesh.local-mac-check` that runs `ci:local-mac-check` daily at that local time (11:17 by default) as the dedicated standard account `--user` names (`viewsesh-check` by default) and its group `--group` names (the user name by default), from the checkout `--repo-root` names, with the keys and defaults of Design, "Local macOS check" (`UserName`, `GroupName`, `ProgramArguments` ending in `--`, `--state-dir` and the state directory, and `EnvironmentVariables` holding exactly `HOME` and a `PATH` of the Node, `git` and Python directories followed by the macOS system directories, each once; no `StandardOutPath` or `StandardErrorPath`); it shall print to standard error the three commands that section names (install, load and unload), exit 0, and write no file, install nothing and start no process. If `--at` is not a valid 24-hour `HH:MM` time, `--user` or `--group` is `root`, starts with `_` or is otherwise no plain short name, `--group` is `staff`, `admin`, `wheel` or `everyone`, a directory option is outside the absolute-path form Design accepts, an option is repeated or without its value, or `--print-launchd` comes with `--repo`, `--ref` or an unknown option, then it shall print nothing but an error naming the option and the expected form and exit 2, and the caller reruns with a corrected option; if it is started without npm, so that `npm_execpath` is unset and the plist's npm CLI path is unknown, then it shall print nothing but an error naming that cause and exit 2, and the caller reruns it through `npm run --silent`. Creating the group and the account and installing and loading the job need the commander's authentication and are run by no agent; if the first line of `check.log` shows a run under the maintainer's user, an administrator or a group other than the account's own, or the account is found holding a credential, then the session commander shall ask the commander to stop and remove the job (`sudo launchctl bootout system/tech.nobul.viewsesh.local-mac-check`, then `sudo rm /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`, so that it does not load again at the next restart) and record it in an issue, and the commander recreates the account or the job from the runbook before the check counts as macOS proof again (D1062-009, D2f16-013, D40ff-008). [example] |

### macOS metadata files

D65ce-036; Design, "macOS metadata files". "A metadata file" is a file
named `.DS_Store` or whose name starts with `._` (an AppleDouble file).

| ID | Requirement (EARS) |
| --- | --- |
| REQ-BLD-180 | The root `.gitignore` shall ignore every metadata file at every depth of the repository, whatever the user's global git excludes hold (D65ce-036). [example] |
| REQ-BLD-181 | If a tracked file is a metadata file, then a check shall fail, name its path and print `git rm --cached <path>` as the remedy, so `npm run check` and CI's `check` job stop it before a merge (D65ce-036, D40ff-008). [example] |
| REQ-BLD-182 | When `npm pack` packs a workspace whose directory holds metadata files at its root and in each directory its `files` field names, the package shall hold none of them; a failing test is fixed by a `files` exclusion or an `.npmignore` line before the change merges (D65ce-036, D40ff-008). [example] |
| REQ-BLD-183 | When the fixture generators list a directory (the stale-file listing of `generate.ts` and the copy of a case's `input/` tree for a test), they shall skip every metadata file, so one neither enters a test's input nor counts as a stale fixture (D65ce-036). [example] |
| REQ-BLD-184 | Superseded by REQ-BLD-235 (v1.37). When a repository tool under `tools/` lists a directory of the repository, it shall skip every metadata file, through the one predicate of `tools/repo-check/src/macos-metadata.ts` wherever its own name filter would admit one, so one changes no check result, generated file or output (D65ce-036). [example] |
| REQ-BLD-235 | When a repository tool under `tools/` lists a directory of the repository, it shall skip every metadata file through the one canonical predicate in leaf `tools/governance/src/macos-metadata.ts` (re-exported by `tools/repo-check/src/macos-metadata.ts` while `#424` (`REQ-GOV-070`) migrates callers, preserving `REQ-BLD-003` acyclic workspaces) wherever its own name filter would admit one, so one changes no check result, generated file or output (`D65ce-036`, `D2ffd-004`); if any directory walker admits a metadata file or duplicates the predicate outside that single module, then its macOS metadata unit test shall exit non-zero naming the tool and walker and direct importing the single predicate and rerunning `npm test` (`D40ff-008`). [example] |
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

The fixture generators (`fixtures/synthetic/generators/`,
[RFC-0003](0003-ingest-adapters.md)) are not a workspace: no `package.json`
and no npm dependency, only Node's built-in modules (and, in one test, the
corpus guard's own file), run by Node directly. They keep their tests in
their own `test/` directory and their Python oracles in `test/oracles/`,
under the same rules as a workspace's (REQ-BLD-016 to 018, 031, 037, 076 to
080), and `npm test` runs them (REQ-BLD-032). They import the platform-skip
helper (REQ-BLD-080) by relative path from the `tools/` workspace that holds
it, as one test imports the corpus guard's file.

Code that differs by OS sits in one module per concern, `<name>.ts`, which
selects `<name>.darwin.ts`, `<name>.win32.ts` or `<name>.linux.ts` by
`process.platform`; each variant's tests run in CI on its own OS
(REQ-BLD-242).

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
| Labels | `rfc`, `structural`, `harness-eval`, `automated`, `superseded`, `quarantined` | "Rulesets" (omitting retired `rfi` per `D2ffd-006` and [RFC-0041](0041-github-issue-governance.md) `REQ-ISS-015(3)`); `harness-eval` marks [RFC-0014](0014-harness-evaluation.md)'s evaluation issues (REQ-HRN-238); `automated`, `superseded` and `quarantined` govern operational alerts and held issues (`RFC-0041` `REQ-ISS-009`, `010`); `merge.yml` uses `/merge` comments only (REQ-BLD-134, D717a-012) |
| Issue titles | `platforms: macOS or Windows tests fail on main` (REQ-BLD-239); `Gate decision due: <gate>` (RFC-0005 REQ-HRN-081); `Repository maintenance due` (live for weekly issue-queue sweeps in `issue-maintenance.yml`, [RFC-0041](0041-github-issue-governance.md) `REQ-ISS-014`; planned for `#202` branch, PR, worktree and schedule checks, [RFC-0016](0016-change-delivery-lifecycle.md#scheduled-maintenance) `REQ-DLV-050`); `Harness evaluation status`, `Harness evaluation overdue: <harness>`, `Harness review due: <UTC date>` and the outcome titles of RFC-0014, "Actions" | Fixed (or prefix `Harness review due:` for the dated review issue, RFC-0014 REQ-HRN-208, 249), so each writer finds its open issue ("CI workflows") |

The desktop workspace's `productName` is `viewsesh`. REQ-BLD-075's
user-data directory name is the "Application directories" row's
`viewsesh` (`viewsesh-dev` in dev and test builds; `nobul\viewsesh` on
Windows). RFC-0013's paths module takes its directory names from
REQ-BLD-075's constants, so the packager configuration, the app and the
CLI agree on them (RFC-0001 REQ-STO-055). The main process sets the app
name from those constants, and sets Electron's `userData` to the config
role's directory before `ready` (RFC-0013 REQ-PTH-009), so `userData`
and the CLI's lookup agree.

### Repository inventory and audit records

`tools/repo-check` owns repository structure validation (REQ-BLD-220 to 225,
227 to 229 and 234, D2432-009, Df9cf-044, Df9cf-045, #354). Keeping path rules
inside `tools/repo-check` reuses build-area ownership and keeps path metadata
separate from harness-specific qualification evidence in `agents/`.

| File | Kind | Responsibility |
| --- | --- | --- |
| `tools/repo-check/naming.json` | Authored | Path patterns and exact exceptions with `overrides`, `placement`, `migrationStatus`, `owner`, `consumers`, `authority`, `requirements`, `historyRefs` and optional `generated` metadata |
| `tools/repo-check/naming.schema.json` | Authored | JSON Schema (Draft 2020-12) validating `naming.json` structure |
| `tools/repo-check/src/inventory.ts` | Implementation | Generator, `--check` verifier and `--audit` envelope emitter |
| `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` | Authored (D8326-004, D8326-010) | Supplemental non-normative RFC material (`<kind>` in `diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`), cited by permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, or `## Versions` for `history`) and registered as a naming family in `tools/repo-check/naming.json` |
| `docs/engineering/repo-inventory.json` | Generated | Deterministic bytewise-ordered inventory of every tracked file and derived non-root directory; sole owner of path-level facts |
| Audit envelope (`--audit [--out <path>]`) | Ephemeral | Separate tree-comparison record holding Git `revision`, per-entry `objectId`, `lastEdit`, `codeownersLine`, `rawMatches` and diagnostics; kept outside tracked `docs/engineering/repo-inventory.json` |
| `agents/harness-artifacts.json` | Authored (RFC-0017) | Maps stable `art:<category>:<slug>` IDs, ten artifact categories, `data` and `tools` subtypes and `inventoryRefs[]` to `repo-inventory.json` paths and structured member selectors |
| `agents/harnesses/<harness>.json` | Authored (RFC-0017 / native RFCs) | Records per-harness, surface, build, OS and architecture qualification evidence keyed by `artifactId` |

#### Pattern grammar and resolution rules

1. **Anchored POSIX paths.** Every `pattern` and exception `path` is one
   anchored, case-sensitive, repository-relative POSIX path. Files and derived
   directories match independently according to `kind`.
2. **Capture tokens.** Literal segments match byte for byte. Pattern captures
   `<name>`, `<workspace>`, `<skill>` and `<area>` match one lowercase kebab
   token (`[a-z0-9]+(?:-[a-z0-9]+)*`), allowing at most one capture per segment
   with optional fixed literal prefix or suffix. Repeated captures in one
   pattern require identical values. `<workspace>` captures cross-check against
   tracked workspace manifests and approved root globs. Arbitrary regular
   expressions and recursive globs stay out of declarations.
3. **Order-independent resolution.** Every tracked file and derived non-root
   directory resolves to one declaration. An exception with `"overrides": null`
   requires zero raw pattern matches. An exception with
   `"overrides": "<family-id>"` requires precisely that one raw pattern match.
   Multiple unresolved matches, zero matches, duplicate IDs or paths, stale
   exceptions, unknown override targets and case-fold or Unicode normalization
   collisions fail closed.
4. **Safe Git enumeration.** Enumeration reads NUL-delimited tracked paths from
   Git at the requested revision or staged index snapshot. The shared macOS
   metadata predicate excludes `.DS_Store` and `._*` before parent derivation
   while REQ-BLD-181 rejects tracked metadata independently. Non-root parent
   directories derive once. Unresolved index stages, invalid UTF-8, traversal,
   absolute paths, ambiguous separators and unsupported symlinks or gitlinks
   fail closed without being followed.
5. **Deterministic output vs audit separation.**
   `docs/engineering/repo-inventory.json` sorts entries in bytewise POSIX path
   order and omits local paths, wall-clock timestamps, branch names, commit
   revisions, `objectId` and `lastEdit`. It lists itself as an expected
   generated output with no self-hash. The `--audit` command emits the Git
   `revision`, `objectId`, `lastEdit`, `codeownersLine` and raw match
   diagnostics in a separate envelope so committed inventory bytes remain
   reproducible across commits.
6. **Placement, migration and missing-owner stop.** Each entry records
   `placement` (`canonical`, `generated`, `native`, `legacy`, `test`, `fixture`,
   `doc`, `config`) and `migrationStatus` (`active`, `migrating`, `deprecated`,
   `retired`, `planned`), plus `historyRefs` linking to canonical inline
   supersession records (`docs/decisions.md` `superseded_by`, `rfcs/*.md`
   `Superseded by`) or `docs/engineering/governance-index.json` (`D2ffd-001`;
   see Accepted [RFC-0040](0040-governance-lifecycle.md)). Retiring or removing
   a path while active unmigrated consumers remain fails `--check`
   (`REQ-BLD-234`). When any declaration, inventory entry or tracked path lacks
   a valid owner handle or `.github/CODEOWNERS` resolution, `npm run inventory`
   and `--check` leave the committed inventory untouched, exit 1 and route the
   diagnostic (with a quoted ASCII-escaped path identifier, declaration or
   artifact ID, reason, repair steps and retest command) to the repository
   maintainer fallback (`REQ-BLD-227`).

#### Six canonical trace cases

Worked trace cases (a) exception overriding one family, (b) unclassified
directory, (c) rename, (d) one file with multiple bindings, (e) an
artifact spanning multiple files and (f) migration, drift and rollback
live in [RFC-0008 examples, EX-0008-02](../docs/engineering/rfcs/0008-repository-build-release-examples.md#ex-0008-02).
[RFC-0017](0017-harness-engineering.md) owns the ten artifact categories,
the `data` and `tools` subtypes and the joined harness matrix.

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
each merge and macOS and Windows after it (REQ-BLD-242, D1062-009; the
GitHub-hosted macOS jobs are best effort, REQ-BLD-237, and the local
macOS check runs `npm test` and the Git-preservation check on the
maintainer's Mac, REQ-BLD-240; "Local macOS check" lists what it leaves
to the best-effort jobs), a
test skips an OS only through the platform-skip helper (REQ-BLD-080), the
bootstrap twins run in the `bootstrap` job on all three (REQ-BLD-071,
072), and a new dependency's evaluation record covers all three
(REQ-BLD-081). A tool's Phase 2 test runs locally, on the commander's
Mac, his Windows machine and an Ubuntu container, and its record's
"Platforms" section names each run (D1062-009).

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
  (Df9cf-007, review after). Electron bundles its own Node (24.23
  in Electron 45, RFC-0001); the `electron` job runs the core's
  conformance tier and the capability test under it on the platform
  matrix, through `vitest run` with `ELECTRON_RUN_AS_NODE=1` against the
  unfused test build. Vitest does not document running there. Spike
  7141-65 ran Vitest 5.1.0 that way under Electron 45.6.2 on macOS arm64,
  on Ubuntu 24.04 and 26.04 x64 and arm64, on Windows Server 2025 x64 and
  on Windows 11 arm64, with the npm `electron` binary, unfused like the
  test build (research 7141-65 section 9): every pool's workers ran in
  Electron's Node and a failing test failed the run
  ([research 7141-65](../docs/research/7141-65-vitest-electron.md)). The job
  runs the default `forks` pool, and one of its tests fails unless
  `process.versions.electron` is the pinned Electron release, so a run that
  silently used the runner's Node fails.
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
  (`npm@12.2.2`); `ci:dependency-gate` enforces REQ-BLD-233 (D717a-014).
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
  its record and D65ce-018 (REQ-BLD-232), and `ci:dependency-gate` accepts
  those versions and no other version of those packages younger than 30
  days (REQ-BLD-231, 233). A later version of one of them passes once it is 30
  days old, as an unapproved transitive does (D717a-014), or sooner when a
  commander decision adds it to the entry's `versions`; known-advisory hard
  blocks still apply (D65ce-018;
  [Forge record](../docs/engineering/tool-evaluations/electron-forge.md),
  "D65ce-018 install").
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
  none has it (Df9cf-007); `ci:versions` finds Python the same way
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
`ci:dependency-gate` (REQ-BLD-233) enforces the 30-day rule on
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
other (REQ-BLD-131, 233); with zero `.md` edits, agents merge it (D7141-087). A
new major line needs its own evaluation and approval first.

The search model's manifest is not a pin the `pin-bump` job moves; a
model change is a release decision made by pull request, with
[RFC-0012](0012-search.md)'s transition (D7141-117, #379). Delivered pin
updates verified at `29400c66` include Vite `8.3.8` (#320), Biome `2.6.8`
(#351), Playwright `1.65.1` and axe-core `4.14.1` (#352), GitHub CLI
`2.108.0` (#353) and npm `12.2.3` (#359) (S19). Hardening of version-scoped
approvals against merge-base commander decisions, malformed `versions`
arrays and same-major downgrade diagnostics is specified in REQ-BLD-231 to
233 (#186, #291, #292), while #376 tracks default-client and
controlled-environment gate evidence.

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
| `check` | `check:leaks -- --before` first, then `format:check`, `lint`, `typecheck`, `test:unit`, `lint:md`, `lint:instructions`, the corpus guard over the tree (`guard -- --tree`), `governance:sync -- --check` (live ahead of `agents:sync -- --check`, `#424`), `agents:sync -- --check`, `trace -- --check`, `features:check`, the threat-table check (`check:threat-table`, RFC-0004 REQ-SEC-150, 159), `check:readme-platforms`, `check:codeowners`, `inventory -- --check`, `check:pins`, `audit:refs` (wired into `check` and `ci.yml` `guard` once `#454` clears legacy repo-wide findings; targeted `check:refs -- --diff` runs in `#424`), `check:progress`, `progress:rotate -- --check`, `issues:sync -- --check`, offline `audit:issues` ([RFC-0041](0041-github-issue-governance.md) `REQ-ISS-002`, `011`), and `check:leaks -- --after` last (REQ-BLD-214, 228, D1062-001, D2ffd-004); aim: under 60 s. At v1.26 `package.json` lacks `lint:md` here (Unresolved questions) |
| `issues:sync` | Generates `.github/ISSUE_TEMPLATE/{bug_report,feature_request,harness_support,config}.yml` from `REF-0041-02`; `-- --check` verifies byte parity without writing (`tools/repo-check/src/issues-sync.ts`, `RFC-0041` `REQ-ISS-001`, `002`) |
| `check:issue`, `audit:issues` | Targeted offline (`check:issue`) and repository-wide (`audit:issues`; `-- --network` live GraphQL sweep) issue-schema and dependency-graph checks (`tools/repo-check/src/{issue-lint,audit-issues}.ts`, `RFC-0041` `REQ-ISS-003` to `014`) |
| `issue:view` | Plain-Node GraphQL reader outputting T8-sanitized issue bodies, comments and native links inside random-nonce fences with `REQ-PRC-097` trust banners (`tools/repo-check/src/issue-view.ts`, `RFC-0041` `REQ-ISS-015(6)`) |
| `ci:issue-lint`, `ci:issue-comment` | `.github/workflows/issues.yml` Job 1 (`--lint`, read-only event scan exporting bounded `<= 16 KiB` JSON) and Job 2 (`--comment`, internal-only static lint comment upsert) commands (`tools/repo-check/src/issue-ci.ts`, `RFC-0041` `REQ-ISS-012`) |
| `governance:sync` | Compiles `docs/engineering/rfc-summary.md`, `rfc-index.json`, `governance-index.json` and `active-decisions.md` from canonical inline sources (`tools/governance/`, renamed from `tools/trace/` under `#424`, D2ffd-001, D2ffd-004); `-- --check` verifies byte-identical output without writing (in `tools/repo-check/src/workflows.ts` `CONTRACT_SCRIPTS`, `#424`) |
| `rfc` | Reads RFCs and companion supplements losslessly (`tools/governance/src/rfc-reader.ts`, D8326-005, D2ffd-004) |
| `check:refs`, `audit:refs` | Targeted (`check:refs -- <file...>`, `--staged`, `--diff`) and repo-wide (`audit:refs`) reference-integrity checks in `tools/repo-check/src/doc-refs.ts` (D1062-001, `#424`; in `CONTRACT_SCRIPTS`, with repo-wide `audit:refs` CI wiring tracked in `#454`) |
| `inventory` | Generates `docs/engineering/repo-inventory.json` from `tools/repo-check/naming.json` and Git tracked paths (`tools/repo-check/src/inventory.ts`); `-- --check` verifies schema, classification, joins, ownership, migration constraints and byte-identical output without editing files; `-- --audit [--out <path>]` emits the separate Git `revision`/`objectId`/`lastEdit` audit envelope (REQ-BLD-220 to 225, 227 to 229 and 234) |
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
| `ci:local-mac-check` | The local macOS check, on the maintainer's Mac and outside CI (`tools/ci/src/local-mac-check.ts`): an anonymous clone of `main` into a temporary directory, then `scripts/bootstrap.sh`, `ci:fetch-tool -- gitleaks`, `ci:versions`, `npm test` and `npm run test:git-preservation` there under a temporary `HOME` and an allow-listed environment, one log file and one status file in its state directory (REQ-BLD-240); its `ci:` prefix follows the `tools/ci` workspace that holds it, though no workflow runs it; `-- --print-launchd` prints its scheduled job, a LaunchDaemon that runs as a dedicated standard account, on any OS and installs nothing (REQ-BLD-241; "Local macOS check"; D1062-009) |
| `harness:status` | Writes RFC-0014's `status.json` from the status, outcome, gate and REQ-BLD-239 issues, on any OS where `gh` is signed in (REQ-HRN-243); `-- --issues`, in `harness-eval.yml`'s `harness-status` job, writes the outcome issues from the `harness-eval` job's artifact, rewrites that job's comment on `Harness evaluation status`, runs the overdue check on the weekly run and opens `Harness review due: <UTC date>` when it is due (REQ-HRN-238, 241, 242, 249); `-- --release <tag>`, in `release.yml`'s `harness-review` job, opens that issue for the release, or comments on the open one (REQ-HRN-208; "CI workflows") |
| `gates:review` | RFC-0005 REQ-HRN-263: each observe-mode gate's count and threshold; `-- --issues`, in `gates.yml`'s `gate-review` job, opens or comments on `Gate decision due: <gate>` (RFC-0005 REQ-HRN-081) |
| `guard` | Corpus guard (RFC-0005 REQ-HRN-007, 017) |
| `trace` | RFC-0000; REQ-BLD-037 to 042 (moves to `tools/governance/src/trace.ts` under `#424` preserving the `npm run trace` entrypoint, D2ffd-004) |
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
| `ci:pr-metadata`, `ci:pr-size`, `ci:red-first`, `ci:test-integrity`, `ci:features-diff`, `ci:pr-title`, `ci:pr-provenance`, `ci:doc-review`, `ci:dependency-gate` | The `pr.yml` jobs of "CI workflows"; `ci:pr-metadata` runs `pr-base` (`--base-only`) and `pr-metadata` (RFC-0015 REQ-PRC-001 to 004), `ci:pr-size` is RFC-0015 REQ-PRC-007, `ci:pr-provenance` is RFC-0007 REQ-HRN-104 (`Depends on:` and full `Agent-Session:`), `ci:doc-review` is RFC-0005 REQ-HRN-016, `ci:dependency-gate` RFC-0004 REQ-SEC-199 and REQ-BLD-081, 131, 231 and 233. `ci.yml`'s `trailers` job runs `attest -- check-commit` |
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
through an active requirement under D2432-001 and D2ffd-001 (S6, S22).

`trace` and `features:check` read a test's proof kind from the same name
(REQ-BLD-137): `test('REQ-HRN-007 property: no generated transcript is
written outside fixtures/synthetic/', ...)` is a property test of
REQ-HRN-007, and `test('REQ-CLI-100, REQ-CLI-101: stream discipline', ...)`
an example test of both IDs. A new or modified property test runs as an
exhaustive finite-domain proof (100% of declared finite space) or a seeded
generator (`VIEWSESH_PROP_SEED`/helper, fail-closed invalid-seed `REQ-HRN-071`,
printing failing seeds, `>= 100` inputs or `>= 100` inner records for
worker-spawning suites under `REQ-BLD-110` 60 s checks, `REQ-BLD-236`;
untouched `passing` suites grandfathered until touched/`#244`) or an evaluated
property-testing library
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
which `platforms.yml` runs on that OS (REQ-BLD-242) and, for macOS, the
local macOS check runs on the maintainer's Mac (REQ-BLD-240).
`features:check`
reads `[environment]` beside a row's `[example]` or `[property]` tag and
looks for an environment test of that requirement in the files the feature
lists. That test also counts as an example. A row with `[property]` and
`[environment]` needs both kinds of test (REQ-BLD-201). `features:check`
runs on its own host (REQ-BLD-049). A test skipped on that host leaves
execution on the target OS unverified. Reviewers check the subject and
the result on the tested revision separately from the test name
under P8 and D2882-019 (S6). When a required Windows or Ubuntu run fails
on `main`, `platforms.yml` opens its failure issue (REQ-BLD-239). A
GitHub-hosted macOS run is best effort and opens none (REQ-BLD-237); the
local macOS check records a macOS failure in its status file and log
(REQ-BLD-240, D1062-009).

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
2. creates `viewsesh-test-home-<random>` under `os.tmpdir()`, points
   `HOME` (plus `USERPROFILE`, `APPDATA` and `LOCALAPPDATA` on Windows) at
   it, and resets `VIEWSESH_HOOK_LOG_DIR` to `<temp-home>/hook-logs` so
   `os.homedir()`, git's global configuration, every path
   [RFC-0013](0013-application-files-and-logging.md) derives from the home
   and `issue-preflight` hook logs (`RFC-0041` `REQ-ISS-015(2)`,
   [RFC-0042](0042-hook-issue-preflight.md) `REQ-HOK-609`) land there;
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

See [RFC-0008 diagrams, FIG-0008-01](../docs/engineering/rfcs/0008-repository-build-release-diagrams.md#fig-0008-01)
for the Git-state isolation boundary diagram.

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
  on the failure issue (REQ-BLD-239) with the pinned `gh` that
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
(D1062-009). macOS, Windows and the arm64 runners run in `platforms.yml`
after each push to `main`, nightly at 03:17 UTC and on demand; the
platform-matrix jobs (`floor`, `electron`, `capability`) and the `e2e`,
`package` and `bootstrap` jobs live there too, on the Linux x64 runners
as well (the table below).

The jobs of `platforms.yml` fall into three groups (D1062-009,
REQ-BLD-237), told apart by runner. A runner label is macOS when it
starts with `xcode-` or `macos-`, Windows when it starts with `windows-`
and Linux when it starts with `ubuntu-`; the macOS label changes with each
Xcode major, so the rule reads the prefix and a later `xcode-28` is macOS
without an edit. A best-effort job is a job that runs on macOS runners; it
sets `continue-on-error: true`. `report-failure` is the reporter. A
required job is every other job, one that runs on no macOS runner: today
`test` over the matrix `[windows-2025]` and `bootstrap` over
`[windows-2025, ubuntu-24.04, ubuntu-26.04]`. This is the one definition
of the required set; REQ-BLD-239 and the test plan cite it. The macOS
(`xcode-27`) work runs in its own jobs, `test-macos` and
`bootstrap-macos`, with the steps of their required twins (`test-macos`
keeps `npm run test:git-preservation`), `contents: read` only,
`timeout-minutes: 20` and `continue-on-error: true`: GitHub's hosted
macOS runners repeatedly failed to start on `main` (#473), so a macOS job
that fails, times out or never gets a runner fails no required job and
opens no issue. The rule covers the planned jobs of the table below as
they land: each of `check`, `floor`, `electron`, `capability`, `e2e`,
`package` and `file-tree` is a required job on its Windows and Linux
runners, joins `needs` and the condition of `report-failure`, and takes a
best-effort macOS twin for its macOS runner, so no matrix again mixes
macOS with another OS.

The workflow check resolves each job's `runs-on` through its matrix keys,
`matrix.include` entries included, and reports each defect under one
requirement, so one case never reports twice. Two rules settle the cases
that could fall under two rows. A job on a macOS runner is judged under
REQ-BLD-237 alone: a permission on it, `issues: write` and `write-all`
included, and a job of `needs` such as `test` that gains a macOS runner
are REQ-BLD-237 findings, and a job with a REQ-BLD-237 finding is left
out of the REQ-BLD-239 comparison of `needs` and the condition. A fault
in `report-failure`'s own `needs` or condition is REQ-BLD-239's,
whichever job it names. The condition is compared whole: the check
builds the expected condition from the required job IDs and compares it
with the workflow's `if:` after normalizing whitespace and allowing the
`!= 'success'` comparisons in any order, so any other difference is a
finding:

| Defect the workflow check finds | Reports under | Repair, followed by `npm run check` |
| --- | --- | --- |
| A job on a macOS runner without `continue-on-error: true`, with a `timeout-minutes` other than 20, with any permission beyond `contents: read` (`issues: write` and `write-all` included), or missing a step of its required twin | REQ-BLD-237 | set the key, remove the permission, or add the step |
| A matrix that mixes a macOS runner with another OS, directly or through `matrix.include` | REQ-BLD-237 | move the macOS runner into a best-effort twin |
| A job with `continue-on-error: true` that runs on a Windows or Linux runner | REQ-BLD-237 | remove the key |
| A required job that lists a best-effort job under its own `needs:`, so that a macOS job no runner acquired would skip the required job and make `report-failure` report macOS noise | REQ-BLD-237 | remove it from `needs` |
| The `bootstrap` job with a `timeout-minutes` other than 20, or none | REQ-BLD-238 | set it to 20 |
| `platforms.yml` missing, or without a `report-failure` job | REQ-BLD-239 | restore the workflow, or the job, as this section describes it |
| `report-failure` without `issues: write`, which opening the issue needs | REQ-BLD-239 | add the permission to that job |
| A required job missing from `report-failure`'s `needs`, or from its condition | REQ-BLD-239 | add the job to both |
| A job in `report-failure`'s `needs`, or a result in its condition, that is not a required job's (a best-effort job such as `test-macos`, or `report-failure` itself) | REQ-BLD-239 | remove it |
| A condition that differs from the one the check builds (a dropped `!cancelled()`, a dropped `github.ref` or `github.repository` guard, values named by `==`, `&&` in place of `\|\|` between the result comparisons, an appended `\|\| true`) | REQ-BLD-239 | restore the condition |
| An `if:` on a required job, which would let it end as skipped | REQ-BLD-239 | remove the `if:`, or split the work into another job |
| `issues: write` on a required job of `platforms.yml` | REQ-BLD-239 | remove the permission |
| A `runs-on` the check cannot resolve, such as `${{ matrix.missing }}` (a matrix key the job does not define) or `${{ fromJSON(vars.RUNNERS) }}` (a value computed outside the file), or a label of no known OS | REQ-BLD-239 | name the runner by a literal label or a matrix key of the job |
| `issues: write` on a job of another workflow that the issue-writer list below does not name, or at the workflow level of any workflow, `platforms.yml` included | REQ-BLD-244 | remove the permission |
| `permissions: write-all` at the workflow level of any workflow, `platforms.yml` included, or on a job that is no macOS job of `platforms.yml` | REQ-BLD-244 | name the permissions the job needs |

`bootstrap` sets `timeout-minutes: 20` (REQ-BLD-238), and so does
`bootstrap-macos`, as every best-effort job does (REQ-BLD-237). The limit
was 15, which the Windows `bootstrap` leg of run 52800610785 exceeded
(S23), and 20 is the limit the `test` job of `platforms.yml` already set
at `c5e9107b`. In the runs read, the limit did not cover queue time: each
job no runner acquired ended about 15 minutes after its creation, under a
limit of 15 and of 20 alike (S23); GitHub's documentation does not say so,
so this is an observation of those runs.

The macOS work leaves the required matrices because one matrix job has one
result. In runs 52800610785 and 52632566577 a matrix with a failed Windows
leg and a macOS leg no runner acquired gave `needs.test.result` the value
`abandoned`, so while `xcode-27` shared the `test` and `bootstrap`
matrices a macOS leg without a runner hid Windows failures on `main` from
`report-failure` (S23); that `abandoned` wins over `failure` in every
matrix is inferred from those runs and from the runner's result-merging
code (S26). `continue-on-error` keeps a failed macOS job from failing the run (S24).
Its effect on a job that times out or gets no runner is unproven, so a run
may still show as failed or cancelled after a macOS outage; the failure
issue, and not the run's mark, is the signal. The report does not depend
on `continue-on-error`, because no best-effort job is among the jobs
`report-failure` needs.

A run on `main` whose required job fails, times out or never gets a runner
opens one issue, or comments on it while it stays open, from a
`report-failure` job that alone in `platforms.yml` holds `issues: write`
(REQ-BLD-239, 244). Its body also names the predetermined action, a
fix-forward pull request; the owner, the session commander, who owns the
issue and its due date while the maintainer repairs a fault of the Mac
(D1062-009); and the due date, seven days after the issue opened
([RFC-0014](0014-harness-evaluation.md), "Actions"; D7141-152), so
RFC-0014's `status.json` and `session-context` report it like any other
open action (REQ-HRN-243, 244). The body names the run, its event and the
commit and not the job results, so telling a runner outage (`abandoned`)
from a code fault means opening the run; adding the needed results to the
body through `env:` (REQ-BLD-053) belongs with follow-up F1 of the rollout
supplement. The fixed title, `platforms: macOS or Windows tests fail on
main`, stays in this version although a macOS failure never opens it and
an Ubuntu `bootstrap` failure does: `harness:status` and the tests match
the exact title, and renaming it means migrating the open issue, which a
follow-up carries.

`report-failure` lists under `needs:` exactly the required jobs, today
`needs: [test, bootstrap]`, and its condition reads one result per
required job:

```yaml
if: ${{ !cancelled() && (needs.test.result != 'success' || needs.bootstrap.result != 'success') && github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh' }}
```

Each part answers one case of REQ-BLD-239 (S23, S24):

| Case | What the condition sees | Outcome |
| --- | --- | --- |
| A required job fails | `needs.<job>.result` is `failure` | reports |
| A required job reaches `timeout-minutes` | the result is `cancelled`, and `cancelled()` stays false | reports |
| No runner acquires a required job | the result is `abandoned`, a value GitHub's documentation does not list, though the API and the web page show the job as cancelled; `cancelled()` stays false | reports |
| A required job is skipped, or ends with a value outside the documented ones | the result is `skipped` or that value, which differs from `success` | reports |
| Every required job passes | both results are `success` | silent |
| The run is cancelled as a whole | `cancelled()` is true by GitHub's documentation (S24); no run of this workflow has shown it for a job not yet started | silent |
| A run on another branch or in a fork | the `github.ref` or `github.repository` comparison is false | silent |
| Only `test-macos` or `bootstrap-macos` fails, times out or gets no runner (`abandoned`) | neither job is in `needs`, so both results read are `success` | silent |
| A manual run (`workflow_dispatch`) on `main` | the same condition; the body names the event | reports like a push |
| A rerun of a failed run | the condition is read again for the new attempt | comments again with the same run URL; the body names no attempt, and the repeat is accepted |
| `report-failure` itself fails | nothing reads its result | the report is lost and nothing signals it but the failed job on the run's page; a recorded limit, owned by the session commander, who opens the issue by hand and reruns the job when he sees one, and revisited with follow-up F1 of the rollout supplement |

The result domain is `success`, `failure`, `cancelled`, `skipped`,
`abandoned` and any value GitHub adds. The condition compares each result
with `success` instead of naming the failing values, so every value but
`success` reports, a value GitHub leaves undocumented, as it did
`abandoned`, included. Naming a status function also replaces the default
`success()` check, which would skip the job after any needed job that did
not pass (S24). The same documentation says `failure()` returns true if
an ancestor job fails (S24); that a condition built on it would miss the
cancelled and abandoned results is inferred from that sentence, since no
run in S23 used `failure()`. `test` and `bootstrap` carry no `if:`, and the
workflow check keeps it so (TC-0008-51). On macOS, the
local macOS check on the maintainer's Mac runs the tests once it is
installed (REQ-BLD-240; "Local macOS check" below), and Windows and Linux
stay tested after each merge.

| Workflow and events | Job | Runners |
| --- | --- | --- |
| `ci.yml`: pull request to `main`, push to `main` | `guard` (the corpus guard, RFC-0005 REQ-HRN-017; `ci:fetch-tool gitleaks`, then `ci:secret-scan` over the pull request's or the push's commits, REQ-BLD-090) | Linux |
| | `check` (`ci:check`; its checkout fetches full history, `fetch-depth: 0`, so `agents:sync -- --check` can test with `git merge-base --is-ancestor` that each gate's `since` is on `main`, RFC-0005 REQ-HRN-082) | Linux |
| | `test` (integration and conformance tiers, Python oracles included; `ci:fetch-tool gitleaks` first, for REQ-BLD-090's and 092's tests, then `ci:versions`, REQ-BLD-104) | `ubuntu-24.04` and `ubuntu-26.04` |
| | `trailers` (on a pull request, the commits it adds: RFC-0007 REQ-HRN-020 to 022, REQ-BLD-111, 112, arriving with the scaffolding and skipped until then; on a push to `main`, `npm run attest -- check-commit "$AFTER_SHA" --author-login "$ACTOR"`, with `AFTER_SHA: ${{ github.sha }}`, `ACTOR: ${{ github.actor }}` and `GH_TOKEN: ${{ github.token }}` in the step's `env:` (REQ-BLD-053) and read-only `permissions: contents: read` and `pull-requests: read`; `gh` is the pinned release from `ci:fetch-tool gh` (D7141-113); multi-paragraph parsing accepts GitHub web `COMMIT_MESSAGES` merges, fails loudly with recovery steps on blank or title-only bodies for non-bot commits, and resolves the merged PR's author when `$ACTOR` matches a `"merge_app": true` entry in `.github/bot-authors.json`: RFC-0007 REQ-HRN-102, REQ-BLD-111, 112, D7141-104, D40ff-008, D40ff-009) | Linux |
| | `workflow-lint` (zizmor's pinned Action with the pedantic persona, gating by exit code; `ci:fetch-tool actionlint`, then `ci:workflow-lint`; approved by D7141-063) | Linux |
| | `ci-ok` | Linux |
| `pr.yml`: pull request to any base (`opened`, `synchronize`, `reopened`, `edited`), so `pr-base` can reject a base other than `main` | `pr-base` (`ci:pr-metadata -- --base-only`, RFC-0015 REQ-PRC-004), `pr-title`, `pr-provenance` (RFC-0007 REQ-HRN-104), `pr-metadata` (RFC-0015 REQ-PRC-001 to 003), `pr-size` (advisory, exits 0; RFC-0015 REQ-PRC-007), `red-first`, `test-integrity`, `features-diff`, `doc-review` (RFC-0005 REQ-HRN-016, RFC-0015 REQ-PRC-026), `dependency-gate`, and `pr-ok` over all ten. [RFC-0016](0016-change-delivery-lifecycle.md#pull-request-contract) describes the body grammar. `pr-title` checks the event title even on `edited` under REQ-BLD-052 and 053, independently of [local pre-flight](0016-change-delivery-lifecycle.md#title-checks) | Linux |
| `codeql.yml`: pull request, push to `main`, weekly | CodeQL for `javascript-typescript` and `actions` | Linux |
| `platforms.yml`: push to `main`, nightly (03:17 UTC), manual (`workflow_dispatch`) | `test`, as in `ci.yml`; required. `check`, as in `ci.yml`, is planned; required, with a best-effort macOS twin | `windows-2025` |
| | `test-macos`: the macOS `test` work in its own best-effort job (`continue-on-error: true`, `timeout-minutes: 20`, `contents: read`; REQ-BLD-237), which also runs `npm run test:git-preservation` (REQ-BLD-219) | `xcode-27` |
| | `floor` (REQ-BLD-013); planned; required on Windows and Linux, with a best-effort macOS twin when it lands (REQ-BLD-237) | the platform matrix |
| | `electron` (the conformance tier and RFC-0001's REQ-STO-005 capability test under Electron's Node; RFC-0002 REQ-PRV-022's Node and Electron roots); planned; required, with a best-effort macOS twin | the platform matrix |
| | `capability` (REQ-STO-005 under the `.node-version` Node); planned; required, with a best-effort macOS twin | the platform matrix |
| | `e2e`; planned; required, with a best-effort macOS twin | three OSes; Linux under a virtual display, with `chrome-sandbox` root-owned and mode 4755 ("Builds") |
| | `package` (`test` flavour, artifacts kept 7 days, REQ-BLD-140); planned; required, with a best-effort macOS twin | three OSes |
| | `bootstrap` (REQ-BLD-071, 072; `timeout-minutes: 20`, REQ-BLD-238); required | `windows-2025`, `ubuntu-24.04` and `ubuntu-26.04`, before any Node setup step |
| | `bootstrap-macos`: the macOS `bootstrap` work in its own best-effort job (`continue-on-error: true`, `timeout-minutes: 20`, `contents: read`; REQ-BLD-237) | `xcode-27`, before any Node setup step |
| | `file-tree` ([RFC-0013](0013-application-files-and-logging.md)'s file-tree probe over the `package` job's artifact with fresh roots, its sentinel test, and its location checks against a loopback SMB share on Windows and loopback NFS and SMB mounts on Linux); planned; required, with a best-effort macOS twin | three OSes; on Linux with `chrome-sandbox` root-owned and mode 4755 ("Builds") |
| | `report-failure` (`needs:` exactly the required jobs, today `[test, bootstrap]`; after a required job whose result is not `success`, which covers one that fails, times out or never gets a runner, on `main` of `nobul-tech/viewsesh` only, not in a run cancelled as a whole and not after a best-effort macOS job; `contents: read` and `issues: write`, the workflow's only job with `issues: write`; checkout, Node setup and `ci:fetch-tool gh`, then the pinned `gh`; REQ-BLD-239, D7141-113) | Linux |
| `pins.yml`: daily off-hour (`23 6 * * *` UTC) and `workflow_dispatch` on `main` | `pin-bump` (`ci:pin-bump`, REQ-BLD-133; `ref: main`, `persist-credentials: false`, `viewsesh-bot` `contents: write`, `pull-requests: write`, `workflows: write`, D717a-015; >48h overdue check in `harness:status`, RFC-0014 REQ-HRN-151) | Linux |
| `merge.yml`: `issue_comment` (`created`) only (D717a-012); inactive until GitHub App setup (D7141-122) | `authorize` (`npm run ci:merge -- --authorize`; `if: github.event.issue.pull_request != null`; `ref: main`, `persist-credentials: false`, REQ-SEC-161; secret-free read-only `contents: read`, `pull-requests: read`, `checks: read`, `statuses: read`; REQ-BLD-134, 135), `report-block` (`--report-block`; secret-free `contents: read`, `pull-requests: write`; REQ-BLD-135), and `merge` (`needs: [authorize]`, `if: needs.authorize.outputs.authorized == 'true'`; `--execute`; `ref: main`; `ci:fetch-tool gh`; `attest squash-body`, `head` SHA check, `viewsesh-bot` token strictly `contents: write` + `pull-requests: write`, never `workflows: write`, D717a-015, and REST squash-merge; REQ-BLD-136) | Linux |
| `ci.yml`, once the mutation tool is approved | `mutation` (REQ-BLD-099 to 101; its mutant list uploaded as an artifact, "Mutation gate decision") | Linux |
| `platforms.yml`, nightly, once the mutation tool is approved | `mutation-full` (REQ-BLD-102; its mutant list uploaded as an artifact, "Mutation gate decision") | `ubuntu-24.04` |
| `gates.yml`: weekly (Monday 06:17 UTC), manual; its jobs run only for `main` of `nobul-tech/viewsesh` | `gate-review` (`npm run gates:review -- --issues`, RFC-0005 REQ-HRN-263, 081; checkout with full history and `persist-credentials: false`; `contents: read`, `actions: read` and `issues: write` only) | Linux |
| Planned (`#202`, outside `gates.yml` unless `checkGatesJob` is amended) | `maintenance`, planned (`npm run maint:worktrees`, report-only; `#202`). Weekly branch, PR, worktree and schedule reporting under [RFC-0016, "Scheduled maintenance"](0016-change-delivery-lifecycle.md#scheduled-maintenance) (`REQ-DLV-050`, `053`), narrowed off issue-queue checks now live in `issue-maintenance.yml`. Unimplemented `#202` maintenance stays absent from `tools/repo-check/src/workflows.ts` `allowIssues` today and cannot land in `gates.yml` without amending `checkGatesJob` (`RFC-0005` `REQ-HRN-081`) or hosting outside `gates.yml`; `REQ-DLV-051` keeps automatic removal local. | Linux |
| `issues.yml`: `issues` (`opened`, `edited`, `labeled`, `unlabeled`, `milestoned`, `demilestoned`) | `issue-lint` (`contents: read`, `ref: main`, `persist-credentials: false`, zero secrets, runs `npm run ci:issue-lint` on `$GITHUB_EVENT_PATH` and writes bounded `<= 16 KiB` ASCII JSON to `$GITHUB_OUTPUT`) and `issue-comment` (gated on `!cancelled()`, internal `should_comment == 'true'` and `vars.ISSUES_LINT_ENABLED != 'false'`; `contents: read` and `issues: write`, `allowIssues`, fetches pinned `gh` and runs `npm run ci:issue-comment` from `env: RESULT_JSON` using static templates with zero raw issue text; `RFC-0041` `REQ-ISS-012`, `P10`) | Linux (`ubuntu-24.04`) |
| `issue-maintenance.yml`: weekly (`23 7 * * 1`, Monday `07:23 UTC`), `workflow_dispatch`; `main` of `nobul-tech/viewsesh` only | `issue-maintenance` (weekly M4 live GraphQL issue-queue and plan-anchor sweep via `npm run audit:issues -- --network --open-maintenance-issue`; `ref: main`, `persist-credentials: false`, pinned `gh`, zero secrets, zero AI harness execution; `contents: read` and `issues: write` only, `allowIssues`; `RFC-0041` `REQ-ISS-014`, `RFC-0015` `REQ-PRC-102`) | Linux (`ubuntu-24.04`) |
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
Pull request reviews run in sessions (D717a-001, superseding D7141-017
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

Six live jobs across six workflows (one per workflow) hold `issues: write`,
each running no harness and permitted by `allowIssues` in
`tools/repo-check/src/workflows.ts` (`RFC-0041` `REQ-ISS-015(2)`). They
are the issue-writer list REQ-BLD-244 points to, and an amendment of this
RFC that adds a job to it is how a seventh arrives:
`platforms.yml:report-failure` (`REQ-BLD-239`, whose one-job limit covers that
workflow alone), `harness-eval.yml:harness-status`,
`release.yml:harness-review`, `gates.yml:gate-review` (under `gates.yml`'s
enforced single-job `gate-review` contract in `checkGatesJob`, `RFC-0005`
`REQ-HRN-081`), `issues.yml:issue-comment` (`RFC-0041` `REQ-ISS-012`, static
lint comments on internal issues only) and
`issue-maintenance.yml:issue-maintenance` (`RFC-0041` `REQ-ISS-014`, weekly M4
issue-queue sweep). Planned `#202` branch, PR, worktree and schedule
maintenance (`RFC-0016` `REQ-DLV-050`, `053`, narrowed off queue sweeps now
live in `issue-maintenance.yml`) is absent from `allowIssues` today and
cannot land in `gates.yml` without amending `checkGatesJob` or hosting outside
`gates.yml`. Give every issue its action and owner. Use target versions for
ordinary maintenance (REQ-DLV-053, D65ce-048). Keep the deadlines for gates,
security, evaluation outcomes and failure reports (D65ce-055). Limit evidence
to figures, IDs, commits and dates without log or record text (D7141-029).
Each job finds its open issue by the fixed title or the dated review prefix
in [Naming conventions](#naming-conventions).

The mutation jobs report surviving mutants on changed lines; candidate-tool
notes for StrykerJS 10.1.1 (pending tool evaluation) live in
[REF-0008-04](../docs/engineering/rfcs/0008-repository-build-release-reference.md#ref-0008-04).

The `mutation` job runs in `ci.yml` beside the other Linux jobs and counts
in `ci-ok` (REQ-BLD-051). In observe mode it fails on no mutant, and its
run time is measured there before a decision moves it to enforce, so pull
requests keep to fast checks (D1062-009; "Mutation gate decision").

### Local macOS check

GitHub's hosted macOS runners are best effort (REQ-BLD-237), so a check
the maintainer's Apple-silicon Mac pulls and runs itself tests `main` on
macOS (D1062-009). It follows the pattern D717a-017 set for harness
evaluations: the Mac fetches public code on its own schedule and registers
no self-hosted GitHub Actions runner, so the public repository gains no
inbound path to the machine and no workflow can schedule work on it
([RFC-0004](0004-threat-model.md) T26). Throwaway macOS runners replace it
once they ship and pass review (D1062-010, #474).

What the check covers, and what it leaves out (P8):

- It runs the six stages below on the head of `main` at the time of the
  run. A revision that another merge replaces before the next run is
  tested only as part of that later head.
- It runs `npm test` and the Git-preservation check. It does not run
  `npm run check` (so macOS inventory parity is unproven, REQ-BLD-243),
  the end-to-end, packaging or file-tree jobs, or a release's smoke run.
  A macOS `[environment]` tag is met only by a test named
  `<ID> environment:` that runs on macOS (REQ-BLD-201); the best-effort
  macOS jobs run such tests when they get a runner, and a run recorded in
  a pull request is rollout evidence that changes no feature's status.
- Before the commander's setup ("Scheduled job and its account") nothing
  carries local macOS proof: the account does not exist yet, and a run
  under the maintainer's own user does not count, because it runs `main`'s
  code where his keychain and files are in reach (D2f16-013). The
  best-effort hosted jobs are the only macOS signal in that interval.
  Owner of this gap: the session commander; it ends when the setup is
  done (#483), a rollout step of
  [REF-0008-01](../docs/engineering/rfcs/0008-repository-build-release-rollout.md#ref-0008-01).
- After setup the job runs daily. Nothing reads its `status.json` by
  itself yet; #478 adds that reader ("Unresolved questions"). Until then
  the session commander asks the maintainer for the status, which he reads
  with the command of "Scheduled job and its account", before a release
  and when a pull request changes macOS-only code: a `*.darwin.ts` file,
  `scripts/bootstrap.sh`, or the packaging and signing paths of "macOS
  signing". A status that is missing, has `ok: false`, or whose
  `finishedAt` is more than two days old has the check rerun in the form
  that section gives, until it reads `ok: true`. The merge does not wait
  for the answer; the duty is the session commander's and ends when #478
  ships. No merge check or skill carries it, a limit recorded below.
- Rollback: the commander stops and removes the scheduled job, by the
  runbook's "Remove the job" row (REF-0008-06), since an unloaded job
  whose plist stays in place loads again at the next restart; the
  best-effort jobs keep running, and returning macOS to the required jobs
  takes a decision that replaces D1062-009.

`npm run ci:local-mac-check` (`tools/ci/src/local-mac-check.ts`,
REQ-BLD-240) runs these stages in order, as the `test` job of
`platforms.yml` runs its steps, and stops at the first failure:

1. `clone`: create a new temporary directory under the OS temporary
   directory, then `git clone --branch <ref> --single-branch -- <repo>`
   into it, with an empty `credential.helper` and the child environment
   below, and record the cloned revision (`git rev-parse HEAD`). The
   defaults are `main` and `https://github.com/nobul-tech/viewsesh.git`,
   over anonymous HTTPS.
2. `bootstrap`: `bash scripts/bootstrap.sh` in the clone (REQ-BLD-071,
   072).
3. `fetch-gitleaks`: `npm run ci:fetch-tool -- gitleaks`, which the
   secret-scan tests need (REQ-BLD-090 to 092).
4. `versions`: `npm run ci:versions`, which fails when the Node, SQLite
   or `python3` on `PATH` differs from the pins (REQ-BLD-104), so a Mac
   without the `.python-version` Python stops here and not inside a test.
5. `test`: `npm test` in the clone.
6. `git-preservation`: `npm run test:git-preservation` in the clone
   (REQ-BLD-219).

The check sets `GITHUB_PATH` to a file inside the temporary directory, as
a GitHub runner does. After each stage, the directories that stage wrote
there, one a line, are prepended to `PATH` for the later stages, the
newest first as GitHub Actions does, each directory once, so the gitleaks
that `ci:fetch-tool` installs under the clone's `.tools/` is found by the
tests (REQ-BLD-091). On Windows the variable is the child's `Path` and
the separator `;`. `python3` comes from the caller's `PATH`; the Python
oracles need the `.python-version` minor release (REQ-BLD-078).

A run takes three options, each at most once, and no others:

| Option | Accepts | Otherwise |
| --- | --- | --- |
| `--repo <url-or-path>` | a value that starts with `https://`, or a local path that is absolute on the host OS; for tests | any other value (`http://`, `file://`, `git://`, `ssh://`, `git@host:path`, `ext::`, a relative path, a value that starts with `-`) exits 2 |
| `--ref <name>` | a branch or tag name of letters, digits, `.`, `_`, `/` and `-` that starts with a letter or digit; for tests | any other value exits 2; a commit ID passes this form and then fails in the `clone` stage, since it is no branch or tag |
| `--state-dir <dir>` | a path that is absolute on the host OS | a relative path exits 2 |

An unknown option, a repeated option, an option without its value and a
print-only option (`--at`, `--user`, `--group`, `--repo-root`,
`--python-dir`) without `--print-launchd` are refused the same way: before
any stage runs and before anything is written, the command prints an
error naming the option and exits 2, so a mistyped `--state-dir` cannot
fall back to the default (RFC-0005 REQ-HRN-071). A local `--repo` path
that does not exist is no option error: the `clone` stage fails on it.
The command also refuses to run as root (uid 0), with status 2 and before
any stage, since no stage needs root and `main`'s code must not have it.
A full run targets macOS; on Windows and Linux the unit tests run the
command with injected stages.

The child environment is built from an allow-list, so no credential
variable of the caller reaches a stage. `PATH` and the locale variables
pass through: `LANG`, `LANGUAGE`, `LC_ALL`, `LC_COLLATE`, `LC_CTYPE`,
`LC_MESSAGES`, `LC_MONETARY`, `LC_NUMERIC` and `LC_TIME`, and no other
name that starts with `LC_`. The command sets `HOME` and `TMPDIR` (and on
Windows also `USERPROFILE`, `TEMP` and `TMP`) to directories inside the
temporary directory, `GITHUB_PATH` as above, `GIT_CONFIG_NOSYSTEM=1` and
`GIT_TERMINAL_PROMPT=0`. Every other variable of the caller, tokens and
agent sockets included (`GH_TOKEN`, `GITHUB_TOKEN`, `NPM_TOKEN`,
`SSH_AUTH_SOCK`, `LC_SECRET_TOKEN` and the like), is dropped. The
operating system adds a few variables of its own to every child process,
which the command cannot remove; the test lists them per OS
(`OS_ADDED_KEYS` in `tools/ci/test/local-mac-check.test.ts`) and fails on
any name outside the allow-list and that list. The log holds one line
listing the caller's variables the allow-list dropped, by name only and
never with a value, so the drop is recorded (RFC-0005 REQ-HRN-071). The
clone, the temporary `HOME`, the npm cache of the stages and every file a
stage writes stay inside the temporary directory, which the command
removes before it exits, on success and on failure.

The state directory is `viewsesh/local-mac-check/` in the common git
directory of the checkout the command runs from, which git never tracks;
`--state-dir` names another, and the command creates the directory when
it is missing. Each run replaces two files there and writes nothing else
outside the temporary directory:

| File | Content |
| --- | --- |
| `status.json` | One JSON object: `schema` (`1`), `ok`, `repo`, `ref`, `revision` (the full commit ID, or `null` when the clone failed), `startedAt` and `finishedAt` (UTC, ISO 8601 with `Z`), `steps` (each stage run, in order, with `name`, `exitCode` and `durationMs`; `clone` is the first entry, with exit code 0 on success or git's exit status when the clone fails, and the later stages follow), `failedStep` (the stage name, or `null`) and `rerun` (`npm run ci:local-mac-check`, the command to run again; "Scheduled job and its account" says how it is started as the account) |
| `check.log` | A first line naming the checker's own revision, which is the commit of the checkout that holds the running `tools/ci/src/local-mac-check.ts`, and the user and group the check runs as: the names of the process's user ID and primary group ID, as `id -un` and `id -gn` print them, whatever `USER` or `LOGNAME` say, and on Windows, which has no such group, the literal `none` for the group. A runner checkout that lags `main` and a run under the wrong user or group both show there. Then the stages' combined standard output and error, each stage under a line naming it, one line naming the dropped variables, and a last non-empty line that states the result; after a failure that line names the failed stage, the revision (the word `none` when the clone failed), the exit status and the rerun command |

When every stage passes, the command writes both files with `ok: true` and
`failedStep: null`, prints the result line to standard output and exits 0.
When a stage fails, it runs no later stage, writes both files with
`ok: false`, prints the failure line to standard error, where it is also
the last non-empty line of `check.log`, and exits with status 1 exactly.
Status 2 is kept for a refused option, a run as root and an error of the
command itself, such as a state directory it cannot create or write, each
reported on standard error with its cause (REQ-BLD-240). The maintainer
reads the log and repairs the cause: a fault in the code by a fix-forward
pull request, a fault of the Mac itself (no network, a Node or Python
release other than the pinned one) on the Mac. Either way the check is
rerun as the account until `status.json` reads `ok: true` (D1062-009,
D40ff-008). A local failure opens no issue, so it has no row in RFC-0014's
"Actions"; #478 decides whether the status reader opens one. The status
and log hold stage names, exit statuses, times, the revision, a user name
and test output only, and only the failure line and the status fields are
quoted into an issue or pull request (D7141-029).

#### Scheduled job and its account

The scheduled check runs under a dedicated standard macOS account, not
under the maintainer's own user (D2f16-013). The stages run code from
`main`, `npm ci` lifecycle scripts included, as whatever user starts them;
under the maintainer's user that code could reach his login keychain, SSH
keys and home directory by path, however clean its environment. The
account, `viewsesh-check` by default, is a standard (non-admin), hidden
account with home `/Users/viewsesh-check`, login shell `/usr/bin/false`
and a primary group of its own, also `viewsesh-check`. The group matters:
a standard account's default primary group is `staff`, and a home
directory that grants its group read access, as the maintainer's does,
would then be listable by the account. With its own group the account is
no member of `staff`, and the maintainer's home is closed to it apart
from what he makes world-readable. The account holds no credential: no
keychain item, SSH key, `gh` sign-in or token. It is a different account
from the one that will host the throwaway runner virtual machines of
issue #474 (D1062-010): that account will hold runner registration credentials,
which code under test must never reach, so two accounts keep them apart
where one would put them in the check's own home.

The job is a LaunchDaemon in the system domain,
`/Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`, with
`UserName` and `GroupName` set to the account and its group. A LaunchAgent
loads into a logged-in user's session, and this account never logs in;
both keys apply only to services loaded into the system domain (S25). The
command keeps its option name, `--print-launchd`.

`npm run --silent ci:local-mac-check -- --print-launchd` with the options
below
prints the job definition and stays read-only: it writes no file, installs
nothing and starts no process (REQ-BLD-241). The property list goes to
standard output and nothing else does, so redirecting standard output
gives the file to install; without `--silent`, npm puts its own script
banner on standard output first. The printer runs through npm only: the
plist names npm's CLI script, which npm passes to the command as
`npm_execpath`, so a start without npm, as by `node` directly, is
refused with status 2 and an error naming that cause.
Three command lines go to standard error, each
on its own line: the install command (`sudo install -m 644 -o root -g
wheel <file> /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`),
the load command (`sudo launchctl bootstrap system
/Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`) and the
unload command (`sudo launchctl bootout
system/tech.nobul.viewsesh.local-mac-check`). A successful print exits 0.
Printing is allowed under any user, root included: it runs no stage and
writes nothing, and the refusal of uid 0 belongs to a run alone.
The output holds no user ID. Every path the options give or default to is
a POSIX path joined with `/` on every OS, so that part of the output is
the same on macOS, Windows and Linux for the same options and its test
runs on all three; the Node, npm and `git` paths are read from the host
and differ by machine. Only macOS checks the plist with `plutil`.

| Option | Default | Meaning |
| --- | --- | --- |
| `--at <HH:MM>` | `11:17`, an hour after RFC-0014's scheduled run | the daily local start time, 24-hour |
| `--user <name>` | `viewsesh-check` | the account the job runs as |
| `--group <name>` | the value of `--user` | the account's primary group |
| `--repo-root <dir>` | `/Users/<user>/viewsesh` | the account's own checkout, which holds the checker the job runs |
| `--state-dir <dir>` | `<repo-root>/.git/viewsesh/local-mac-check` | where `status.json` and `check.log` go |
| `--python-dir <dir>` | `/Users/<user>/.local/bin` | the directory that holds the account's `python3` |

Each option is given at most once. The command refuses, with an error
that names the option and the expected form, no other output and exit
status 2: an `--at` value that is not a 24-hour `HH:MM` time; a `--user`
or `--group` that is not a plain short name (`^[a-z][a-z0-9_-]{0,31}$`,
which leaves out `root` by an explicit rule and every name that starts
with `_`, as most of macOS's service accounts do); a `--group` of
`staff`, `admin`, `wheel` or `everyone`, since launchd runs the job with
the named group whether or not the account belongs to it, and those
groups would reopen the maintainer's home or grant administrators'
rights; an option without its value; a directory option that is not an
absolute POSIX path of letters, digits, `.`, `_`, `-` and `/`, which
leaves out relative paths, a `:` that would add a `PATH` entry, and the
characters XML treats specially; and `--print-launchd` beside `--repo`,
`--ref` or an unknown option, since a scheduled run always tests `main`
of the public repository. The Node, npm and `git` paths the command reads
from the host are XML-escaped when written. The command does not refuse
the name of the user who runs it; a job printed for the wrong account
shows in the first line of `check.log`.

| Key | Value |
| --- | --- |
| `Label` | `tech.nobul.viewsesh.local-mac-check`, after the app ID of "Naming conventions" |
| `UserName` | the account, `--user` |
| `GroupName` | the account's group, `--group` |
| `ProgramArguments` | the absolute paths of the Node binary and of npm's CLI script that ran the command, then `run`, `ci:local-mac-check`, `--`, `--state-dir` and the state directory; no shell. The state directory always travels in the arguments |
| `WorkingDirectory` | the repository root, `--repo-root` |
| `EnvironmentVariables` | exactly two: `PATH`, holding the Node directory, the `git` directory (both resolved from the `PATH` of the shell that ran the command) and the Python directory, in that order, then `/usr/bin`, `/bin`, `/usr/sbin` and `/sbin`, each directory once; and `HOME`, `/Users/<user>` |
| `StartCalendarInterval` | `Hour` and `Minute` of `--at`, in local time |

The plist sets neither `StandardOutPath` nor `StandardErrorPath`. launchd
opens those paths itself, and a path inside a directory the account can
write would let code under test choose what launchd opens. `check.log`
holds what the stages print once a run has started. What fails earlier
leaves no trace there: launchd sends the job's output nowhere, so a
status-2 error (a refused option, a state directory that cannot be
written), an npm that fails before the checker starts and a job launchd
cannot start at all show only as launchd's last exit status and a
`status.json` that is missing or stops changing. The runbook's diagnostic
row reads that exit status and starts a run in a terminal, where the
error is visible.

The plist names the Node that ran the printer, and the `bootstrap` stage
refuses any Node release but the one `.node-version` names, a newer patch
release included. The setup therefore gives the account its own copy of
that release, the official archive checked against the SHA-256 in
`.github/tool-pins.json` as `.github/actions/setup-node` does in CI and
unpacked under the account's home (`/Users/viewsesh-check/.local/node`),
and prints the plist as the account with that Node first on `PATH`, so
`ProgramArguments` and the plist's `PATH` name it and the Mac's own Node
can change without touching the job. The Python its `PATH` leads to must
be readable by the account: an installation under `/opt/homebrew` or
`/usr/local` is, and one under the maintainer's home directory is not,
since the account is outside his group. When a path is unreadable or
stale the job fails to start and `status.json` stops changing (#478).

Setup is a gated sequence that the commander runs once on the Mac: it
creates the group and the account, gives the account its checkout, the
pinned Node, dependencies and `python3`, prints the plist as the account,
installs it as root and loads
it. Every step that changes the system needs his authentication (`sudo`);
agents document the commands and run none of them (D2f16-013).
[REF-0008-06](../docs/engineering/rfcs/0008-repository-build-release-reference.md#ref-0008-06)
is the runbook: each command, what it does, how to verify it, and the
rows for starting a run, reading the status, diagnosing a run that
leaves no log, updating the runner checkout, renewing the tools after
`.node-version` or `.python-version` changes, and removing the job, the
account and its home.

A run by hand is the installed job started once
(`sudo launchctl kickstart system/tech.nobul.viewsesh.local-mac-check`),
so it runs as the account, with the plist's environment, and writes the
same state directory as the scheduled runs. That directory, with the
default names, is
`/Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check`, and its
`status.json` is the one status file that counts as local macOS proof.
The account's home is closed to other accounts, so the maintainer reads
the files as the account
(`sudo -u viewsesh-check cat <path>`, REF-0008-06); how the reader of
issue #478 gets access is that issue's to decide. The command run from the
maintainer's own checkout writes that checkout's state directory instead
and is for the unit tests with injected stages, not for running `main`'s
code and not as proof.

The account owns its checkout, `node_modules`, `python3` link and state
directory, and the stages run code from `main` as that account. A hostile
change on `main` could therefore alter the checker or write a passing
`status.json`. Three things bound this. The runbook's update step
restores the working tree to `origin/main` and reinstalls its
dependencies, discarding local changes there; it runs git and npm as the
account, though, and so trusts the account's own `.git/` directory and
configuration files, which that code could also have changed. After a
failed check that is not explained, or any sign of tampering, the remedy
is therefore the runbook's "Remove the account" row and a fresh setup.
The plist is printed as the account from its checkout while that
checkout is fresh, right after it is cloned or restored, and the
commander reads the printed file before he installs it as root. And
whoever reads the account's files, the reader of #478 included, treats
them as data from an untrusted source: a status is evidence that the
tests ran, and no proof against code written to deceive the check.

Every stage runs the clone's code, while the checker itself runs at
whatever commit the runner checkout holds, which is why `check.log` names
that commit. The stages' npm cache lives in the temporary directory and
goes with it; the checker's own start through npm writes to the account's
`~/.npm` (cache and logs), which nothing prunes and which grows slowly.
A Mac asleep at the scheduled time runs the job when it wakes, and a run
without network fails in the `clone` stage (RFC-0014, "Local scheduled
run").

If a run is found under the wrong user or group (the first line of
`check.log` names the maintainer, an administrator or a group other than
the account's own) or the account is found holding a credential, the
session commander asks the commander to stop and remove the job
(the runbook's "Remove the job" row: `sudo launchctl bootout
system/tech.nobul.viewsesh.local-mac-check`, then removal of the plist
from `/Library/LaunchDaemons`, since an unloaded job whose plist stays
loads again at the next restart; no agent runs either), records it in an
issue, and the commander recreates the
account or the job from the runbook before the check counts as macOS
proof again (D2f16-013, D40ff-008).

Limits of this version, with their owner (the session commander) and the
point at which each is revisited:

- The account shares the Mac with the maintainer. Code a stage runs can
  read what any account outside his group can read, world-readable files
  and the network among them, and nothing of his keychain, SSH keys or
  private home files. The throwaway virtual machines of #474 remove the
  shared machine (D1062-010).
- A passing status is no proof against hostile code from `main`, which
  runs as the owner of the checker, the status file and the account's git
  and npm configuration (above); the update step restores the working
  tree only. Revisit with #474, whose machines start clean.
- Nothing detects an account that was added to the admin group after
  setup; the runbook's verification step checks it once. Revisit with
  #478.
- No merge check or skill carries the session commander's duty to ask for
  the status, so it can be missed. Revisit when #478 ships, which ends
  the duty.
- No stage has a time limit, so a stage that hangs under launchd holds
  back later daily runs while the last status stays as it was. Revisit
  with #478, whose two-day staleness report surfaces it, or at the first
  hung run.
- A run by hand and a scheduled run take no lock, `status.json` is written
  at the end of a run and not replaced atomically, and a signal or power
  loss can leave the temporary directory, a full clone with its
  dependencies, behind. Revisit with #478 or when #474 replaces the check.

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
  fast checks (D1062-009).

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
| Dependency gate (REQ-SEC-199, REQ-BLD-081, 131, 231, 233) | applies; record resolved by exact key in `.github/tool-pins.json` `approvedPackages` | applies |
| Test-first gates (REQ-BLD-043, 045 to 049 and 128) | apply | apply |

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
D717a-015). Under Accepted [RFC-0040](0040-governance-lifecycle.md)
(`REQ-GOV-092(6)`, `D2ffd-005`, `D1062-002`), frozen `REQ-BLD-055` stays
intact while `pr-metadata.ts` loads `.github/bot-authors.json` from
`<mergeBase>` and revokes bot exemptions on pull requests modifying core
governance files or `.github/bot-authors.json` (`P19`).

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
multi-paragraph parsing (RFC-0007 REQ-HRN-102; REQ-BLD-111, 112;
D40ff-009). A squash commit's author follows RFC-0007, "Squash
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
| `main` | Pull request required; required checks `ci-ok`, `pr-ok` and CodeQL, all on Linux, and no job of `platforms.yml`, `pins.yml`, `gates.yml`, `harness-eval.yml` or `merge.yml`, which do not gate pull requests (D1062-009); conversations resolved; force pushes and deletion blocked; squash merges only (D7141-103) and linear history required; required approvals 0 while there is one maintainer (D7141-062); no bypass actor |
| `v*` tags | Creation only by the identity `release.yml` tags with (GitHub Actions as the ruleset's bypass actor, or the release tool's GitHub App if that App creates the tag); update and deletion blocked; only `release.yml` requests `contents: write` |

`.github/settings.json` holds the settings of 7141-5 section 9.4: secret
scanning and push protection, private vulnerability reporting (RFC-0004
REQ-SEC-158), Dependabot alerts and security updates, the merge method,
immutable releases, auto-delete of head branches, approval of first-time
contributors' workflow runs, a read-only default workflow token, wiki
off, Discussions on (D7141-062), and the six managed labels `rfc`,
`structural`, `harness-eval`, `automated`, `superseded` and `quarantined`
(omitting retired `rfi` per `D2ffd-006` and `RFC-0041` `REQ-ISS-015(3)`;
`harness-eval` in place before the first scheduled harness evaluation writes
an issue, RFC-0014 REQ-HRN-238; `merge.yml` uses `/merge` only, D717a-012,
REQ-BLD-134). The merge method is squash only, with rebase and merge commits
off (D7141-103); the squash commit's default subject is the pull request
title (`PR_TITLE`) and its default message the commits' messages
(`COMMIT_MESSAGES`), so a one-click merge in GitHub's web interface keeps
each commit's trailer block and passes `trailers`'s push run
(RFC-0007 REQ-HRN-102; REQ-BLD-111, 112; D40ff-009), while a
blank or title-only merge (such as an accidental GitHub mobile app merge)
fails loudly with recovery steps (D40ff-008) and
`.github/workflows/merge.yml` provides the curated one-tap web and mobile
merge path (REQ-BLD-134 to 136, D717a-012). Agents or the maintainer may run
`npm run repo:settings` to apply the committed rulesets and settings
(REQ-BLD-057, REQ-BLD-116, "Bring-up" step 5; D717a-004). Under `P19`,
`D2ffd-006`, `RFC-0041` `REQ-ISS-015(1)` and `RFC-0042` `REQ-HOK-606` admit
the shared exact four-tool GitHub MCP pull-request and issue allow-list
(`create_pull_request`, `update_pull_request`, `create_issue`,
`update_issue`) alongside frozen `REQ-BLD-116` without loosening its ban on
release or repository-administration denies (`tools/repo-settings/src/schema.ts`,
`tools/repo-check/src/harness-permissions.ts`).

### Bring-up

Steps 1 to 3 (security settings, verified leak check and SHA-256 `main` push)
completed on 2026-12-09; the full five-step bring-up checklist, including
scaffolding and `npm run repo:settings` (step 5, D717a-004), lives in
[REF-0008-02](../docs/engineering/rfcs/0008-repository-build-release-rollout.md#ref-0008-02).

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
  Use one of three squash paths (D7141-103, D40ff-009).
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
  superseding REQ-BLD-073 and superseding D7141-102; D717a-002). Across
  every supported harness (D717a-003, D2882-001), checked-in
  `permissions.allow` settings where needed for release actions,
  `npm run repo:settings`, `gh pr create` and
  `gh pr merge` are owned by [RFC-0005](0005-agent-harness.md)
  REQ-HRN-080 (superseding REQ-HRN-282), while agents keep configuring the
  GitHub MCP server as `github` across harnesses, with its tools that
  create or edit pull requests denied so `gh` stays the one path
  (D65ce-021, RFC-0016 REQ-DLV-022). Residual risk while agents
  share the maintainer's GitHub sign-in (D7141-084) lives in "Security and
  privacy" and [RFC-0004](0004-threat-model.md) T13 and T16.
- The historical 2026-12-09 MCP deny probe (predating D717a-002 superseding
  REQ-BLD-073) lives in
  [REF-0008-03](../docs/engineering/rfcs/0008-repository-build-release-reference.md#ref-0008-03).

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
     workflows"'s six live issue-writing jobs; `needs: [authorize]`,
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
(REQ-UPD-017, REQ-BLD-230, #386).

#### Canonical update manifest contract (#386)

RFC-0010's `files`-array schema (`apps/desktop/src/updates/verify.ts`) is
authoritative; `tools/ci/src/release.ts` and `npm run release:sign` align to
that exact wire format (REQ-BLD-230, S18):

- **Serialization.** UTF-8 with no BOM, LF endings, 2-space indentation and
  one trailing LF; top-level keys in order `v`, `repository`, `version`, `tag`,
  `build_hash`, `key`, `files`; `files` entries sorted ascending by
  `(platform, arch, route, role, asset)` with keys in order `platform`, `arch`,
  `route`, `role`, `asset`, `local_name`, `size` (decimal integer string),
  `sha256` (64 lowercase hex). Each `asset` and `(platform, arch, route, role)`
  tuple is unique.
- **Signature scope.** `viewsesh-update.json.sig` signs the exact raw UTF-8
  bytes of `viewsesh-update.json`; both readers verify the signature over those
  exact bytes without re-serializing and reject legacy `assets`-map manifests.
- **Public synthetic test vector (P11).** Deterministic synthetic Ed25519
  vector (`key` ID `fe812c12f3ab4ce6`, 1,172-byte `viewsesh-update.json`,
  SHA-256 `64b5e981e0702ba80e1362ea1b3d5960f32318c8b7813ff0947dcccd9eb26cbc`,
  and matching `viewsesh-update.json.sig`) lives in
  [RFC-0008 examples, EX-0008-01](../docs/engineering/rfcs/0008-repository-build-release-examples.md#ex-0008-01).

The app bundles the model files (97.9 MB) and the onnxruntime-web `.wasm`
(14.8 MB): about 113 MB more per release and update package (67 MB with
the English fallback; estimate), about 211 MB in a release that changes
the model (about 165 MB if the new model is the English one; RFC-0012
REQ-SRC-064); the third-party notices carry the model's Apache-2.0
licence.

Electron Forge 8 packages every artifact (D7141-069,
[Forge record](../docs/engineering/tool-evaluations/electron-forge.md)),
so its makers set the installer types. Which installers ship in v0.1 stays
open (Unresolved questions). No `.rpm`: Ubuntu is the only supported Linux
(D7141-085). Fetching updates from the project's GitHub Releases is the one
network access the product makes (D7141-061); the app updates itself where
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

D7141-085, which supersedes D7141-059, sets them, and D7141-101 reads its
"Windows 11" as the two newest feature updates; v0.1 claims support only
for what is tested
([principle P8](../docs/design-principles.md#evidence)):

| OS | Versions | Architectures | CI runner | Smoke-tested by |
| --- | --- | --- | --- | --- |
| macOS | 27 Golden Gate, the current release | arm64 | `xcode-27` (macOS 27.0.1), best effort (REQ-BLD-237) | the best-effort CI jobs when they get a runner, and the local macOS check on the maintainer's Mac for the unit, integration and conformance tiers (REQ-BLD-240); the release smoke run stays per artifact (REQ-BLD-062; "Unresolved questions") |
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
- **Tools and tests.** Leaf `tools/governance/src/macos-metadata.ts`
  (re-exported by `tools/repo-check/src/macos-metadata.ts` under `#424`
  (`REQ-GOV-070`) so `tools/governance/` stays free of `tools/repo-check/`
  imports per `REQ-BLD-003`) holds the one canonical predicate the directory
  walkers of the repository tools use (`REQ-BLD-235`, superseding
  `REQ-BLD-184`); the fixture generators import it by relative path, as their
  oracle test imports `tools/repo-check/src/oracle-runner.ts` (`REQ-BLD-183`).
  A walker whose own filter already admits no name starting with `.` (a
  `^\d{4}-` pattern, directories only) keeps that filter, and a guard test
  holds it. Biome's `files.includes` and markdownlint's `ignores` name both
  patterns, since neither is set to read `.gitignore`; Node's test runner globs
  and the TypeScript compiler skip dot-files already (`REQ-BLD-185`). A walker
  that reads only a temporary directory its own test made needs no change. A
  walker in a file another mission owns gets the same one-line skip, with its
  `REQ-BLD-235` test, from that owner; until the last one lands, the
  `F-BLD-184` feature in `docs/features.json` stays `failing` and names each
  walker left, its owner and its target version, and `features:check` counts it
  among the failing features (`D40ff-008`). Product tests under `packages/` and
  `apps/` that select repository files by suffix get the same skip from their
  owners; `REQ-BLD-185` covers the test runner's own file selection.
- **Other macOS files.** `.Spotlight-V100/`, `.Trashes/`, `.fseventsd/`
  and `.AppleDouble/` sit only at a volume's root or on network shares,
  and no tool here has met one; they join the list when a test shows one
  breaks a tool.

### Changes other documents need

Completed and pending companion-document rollout records for v1.0 through
v1.34, and for v1.42, live in
[REF-0008-01](../docs/engineering/rfcs/0008-repository-build-release-rollout.md#ref-0008-01)
(D8326-004). Companion updates for v1.35 and v1.37 live in `rfcs/README.md`,
`docs/features.json`, `docs/plans/424-unified-governance-lifecycle.md` and
`docs/progress.md` (with `docs/engineering/357-*.csv` retired under
`D2ffd-001`). The v1.42 items (#473), each with its owner, are the
"Needed for v1.42" list of REF-0008-01: the workflow split, the local
check, the account and scheduled-job setup, the status reader (#478), the
environment runs, the RFC-0004 amendment, `README.md`, the failure
issue's title and #474.

### Not in this RFC

- Supply-chain requirements: [RFC-0004](0004-threat-model.md) REQ-SEC-152
  to 154, 160, 161, 165 and 199.
- Agent hooks, git hooks, Markdown lint and the agent-file generator:
  [RFC-0005](0005-agent-harness.md).
- Tests and evaluations of the agent harness:
  [RFC-0014](0014-harness-evaluation.md).
- Commit trailers, the squash commit's message and author, and the
  post-merge check: [RFC-0007](0007-agent-attestation.md).
- The updater: [RFC-0010](0010-updates.md) (D7141-061).
- Shared metered API policy, provider budgets and `viewsesh-api` skill:
  [RFC-0022](0022-api-policy-and-budgets.md) (Proposed, #343).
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
- macOS x64 artifacts: dropped under D7141-085's platform list; macOS 27
  runs only on Apple silicon.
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
- `REQ-BLD-236` seeded/exhaustive `[property]` floor (`D1062-006`) vs. Do
  Nothing (`REQ-BLD-138` prefix-only), strict seeded-only (breaks finite
  proofs) or unevaluated library: drawback: review/seed plumbing; revisit if
  runs breach `REQ-BLD-110` 60 s or a library passes Phase 2 evaluation.
- v1.42, macOS in `platforms.yml` (#473, D1062-009). Chosen: separate
  best-effort macOS jobs, a `report-failure` condition that reads each
  required job's result as other than `success`, and a pull-based check
  run by its own scheduled job under a dedicated standard account
  (D2f16-013). Rejected:
  - Do Nothing: macOS legs without a runner kept failing runs on `main`
    and hid three Windows failures from the report (S23).
  - Keep the matrices and add `== 'abandoned'` to the condition: reports
    the Windows failures, and also every macOS runner outage, against
    D1062-009.
  - `continue-on-error` on the macOS leg inside the shared matrix: its
    effect on a job no runner acquires is undocumented, and the leg's
    `abandoned` result would still become the matrix job's result (S23).
  - Keep the matrices and decide in a `report-failure` step from the jobs
    API: keeps today's check names, but runs a job on every push to
    `main`, adds `actions: read`, ties the report to job names and puts
    parsing logic in the workflow, against REQ-BLD-030.
  - A persistent self-hosted macOS runner on the maintainer's Mac: gives
    native Actions runs, but lets a public repository's workflows start
    work on that machine and keeps state between jobs (RFC-0004 T26,
    D717a-017).
  - Add the stages to RFC-0014's `harness:scheduled` LaunchAgent: one job
    to install, but a product test failure and a harness evaluation would
    share a schedule, a lock and a status file, and the harness run holds
    harness sign-ins the product tests have no use for.
  - A LaunchAgent under the maintainer's own user: nothing to create and
    no `sudo`, but code from `main` could then reach his keychain, SSH
    keys and home files by path (D2f16-013).
  - One account for the check and for the #474 runner host: one account
    to create, but the host account will hold runner registration
    credentials, which the code under test must never reach.

  Drawbacks of the choice: macOS failures open no issue and wait for
  someone to read a local file (#478); a revision replaced within a day is
  tested only as part of a later head; the check needs an account, a
  second checkout and a system job that only the commander can set up, and
  that checkout is updated by hand; the account still shares the Mac
  ("Security and privacy"); the split renames the macOS checks; and each
  new platform job needs a macOS twin. Reversal: the session
  commander proposes returning macOS to the required jobs, or retiring the
  local check, when the throwaway runners of #474 ship and pass review
  (D1062-010).

## Security and privacy

- No transcript reaches a build or CI run: the corpus tier refuses to run
  in CI and no workflow names a corpus (REQ-BLD-033, 035); fixtures are
  synthetic (D7141-010); the corpus guard runs first (RFC-0005).
- Workflows run with least privilege and pinned Actions (REQ-SEC-152, 160), and
  contributor-controlled text reaches a step only through the environment
  or the event file (REQ-BLD-053).
- Pull requests wait only on Linux checks (D1062-009), so a change that
  breaks only macOS, Windows or an arm64 runner can reach `main`;
  `platforms.yml` finds a Windows or Linux break after the merge and opens
  an issue (REQ-BLD-239). On macOS the GitHub-hosted jobs are best effort
  (REQ-BLD-237), so a macOS break is found by the next run of the local
  macOS check, daily once the commander has set up its scheduled job,
  which records it in its status file (REQ-BLD-240). Before that setup
  nothing carries local macOS proof, and the best-effort hosted jobs are
  the only macOS signal; the session commander owns that gap until the
  setup is done. After it, nothing reads the status file by itself yet, so
  a failing, missing or stale status goes unnoticed unless someone looks:
  the session commander asks the maintainer for it before a release and
  when a pull request changes macOS-only code, until the reader of #478
  ships (Design, "Local macOS check"). No release is published until every artifact
  passes its smoke runner (REQ-BLD-062).
- The local macOS check runs code from `main` on the maintainer's Mac, so
  it pulls rather than serves: an anonymous clone, a temporary `HOME`, an
  allow-listed environment that carries no token, key or agent socket in
  its variables, git's credential helpers and system and global
  configuration off, and no self-hosted runner registration, so no
  workflow, fork or pull request can start work on the Mac (REQ-BLD-240,
  241; D1062-009, D717a-017; RFC-0004 T26). A clean environment alone
  would leave one exposure: run as the maintainer's user, code merged to
  `main`, a compromised dependency's `npm ci` script included, could reach
  by path his login keychain when it is unlocked (the Developer ID key and
  the `viewsesh-notary` profile of "macOS signing"), `~/.ssh` and his
  private files, a local corpus among them; review before merge
  (D7141-016) narrows that little while required approvals are 0
  (D7141-062) and agents merge pin updates (D7141-094). The dedicated
  account closes it (D2f16-013): the scheduled job, a LaunchDaemon with
  `UserName` and `GroupName` set, runs as a standard, hidden account with
  a primary group of its own, outside `staff`, that holds no keychain
  item, SSH key, `gh` sign-in or token. It cannot read the maintainer's
  keychain, and of his home directory it reads only what he has made
  world-readable. It is kept apart from the #474 runner host account,
  which will hold runner registration credentials. Creating the group and
  the account and installing and loading the job are gated steps that need
  the commander's authentication; agents document the commands
  (REF-0008-06) and run none. What remains, owned by the session
  commander: the account shares the Mac, so code under test reaches
  world-readable files and the network; it owns the checker and the status
  file, so a passing status is no proof against code written to deceive
  the check, and the account's files are read as untrusted data; nothing
  detects an account later added to the admin group; and a run under the
  maintainer's own user would keep the old exposure, which is why runs by
  hand start the installed job. The throwaway virtual machines of #474
  end these (D1062-010). If a run is found under the maintainer's user or
  an administrator or a wrong group, or the account holds a credential,
  the commander stops and removes the job, so that it does not load again
  at the next restart, and recreates it before it counts as proof again
  (REQ-BLD-241).
  [RFC-0004](0004-threat-model.md) maps REQ-BLD-240 and 241 in a follow-up
  amendment, beside the T13 and T16 text on local processes and the
  signing keys.
- Six live jobs across six workflows (one per workflow) write issues under
  `tools/repo-check/src/workflows.ts` `allowIssues`: `report-failure`
  (`platforms.yml`), `gate-review` (`gates.yml`, single-job `checkGatesJob`
  contract, `RFC-0005` `REQ-HRN-081`), `harness-status` (`harness-eval.yml`),
  `harness-review` (`release.yml`), `issue-comment` (`issues.yml`,
  `RFC-0041` `REQ-ISS-012`) and `issue-maintenance` (`issue-maintenance.yml`,
  `RFC-0041` `REQ-ISS-014`). Each runs without an AI harness; planned `#202`
  branch, PR and schedule maintenance (`RFC-0016` `REQ-DLV-050`) stays outside
  `allowIssues` today, and the [CI workflow rules](#ci-workflows) restrict
  evidence in each body with actions, owners and applicable deadlines
  (D7141-029, D65ce-048, D65ce-055).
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
  transitive ones included (REQ-BLD-233, D717a-014), and every toolchain pin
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
  `pull-requests: read`) verifies multi-paragraph trailer blocks and checks
  that GitHub resolves the commit's author to the pushing account or,
  under a `"merge_app": true` GitHub App login, to the merged pull
  request's author (RFC-0007 REQ-HRN-102; D7141-103, D7141-104, D40ff-009).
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
  055, 056, 062, 064, 066, 077, 083, 089 to 092, 103, 111, 112, 116 to
  127, 129, 131 to 136, 140, 141, 230 to 233, 239 to 241 and 244;
  superseded IDs replaced) are outside RFC-0004 REQ-SEC-150's cross-check,
  which covers `REQ-SEC` IDs; RFC-0004's threat table maps them across T2,
  T3, T12 to T16, T21, T24 and T27 (087 to 093 since v1.8, 010 and 094
  since v1.11, 068 since v1.12, 025 and 062 since v1.14, 103 in T13, 111 to
  116 in T13, T14, T16 and T24 since v1.22, 117 to 127 in v1.23, 129 to 136
  in T13 and T14 since v1.24, 140 and 141 in T13 since v1.27, 230 to 233 in
  T13 (230 also in T21) since v1.28, and 239 in T14 since v1.33), except
  240, 241 and 244: the local check's two rows join the threat table in a
  follow-up amendment of RFC-0004 now that D2f16-013 settles the account,
  and 244 is the repository-wide form of the one-job limit T14 already
  describes under 239.

## Test plan

Verification cases mapping `REQ-BLD-001` through `REQ-BLD-244` live in
[TC-0008-01](../docs/engineering/rfcs/0008-repository-build-release-test-plan.md#tc-0008-01)
(`D8326-010`).

## Unresolved questions

Resolved questions from v1.1 through v1.22 live in
[REF-0008-05](../docs/engineering/rfcs/0008-repository-build-release-reference.md#ref-0008-05).

- Which installers ship in v0.1? Suggested answer: follow the Forge
  evaluation record: `.zip` on every OS now; `.dmg`, the Windows installer
  and `.deb` after their makers pass the Forge record's test B with their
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
- What notices a local macOS check that failed, never ran or went stale
  (REQ-BLD-240)? Its `status.json` has no reader, and a local failure
  opens no issue. Issue
  [#478](https://github.com/nobul-tech/viewsesh/issues/478) tracks it.
  Suggested answer: `harness:status` or `session-context` reads the
  runner checkout's file,
  `/Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check/status.json`
  by default with an option for another path, as untrusted data, and
  reports a status that is missing, has `ok: false` or whose `finishedAt`
  is more than two days old, as RFC-0014 does for each harness. The
  dedicated account's home is closed to other accounts, so #478 also
  decides how the reader gets access (a copy the LaunchDaemon's account
  writes to a world-readable place, say) and whether a failing status
  opens an issue with an owner and a due date; the session commander owns
  both decisions and the issue's wording. Until it ships he asks the
  maintainer for the status as Design, "Local macOS check" says.
- Which threat rows of RFC-0004 map the local macOS check (REQ-BLD-240,
  241)? D2f16-013 settled its account, a dedicated standard one, so the
  exposure of the maintainer's keychain and home is closed and the shared
  machine remains ("Security and privacy"). Suggested answer: T13 for the
  dependency path and T16 for the local process, with the shared-machine
  residual and #474 as its end, in the RFC-0004 amendment that follows
  this one (#484), listed in the rollout supplement's "Needed for v1.42".
  Owner: the session commander.
- Does `report-failure` stay silent when a run is cancelled as a whole
  before the job starts? GitHub's documentation says `cancelled()` is then
  true (S24); no run of `platforms.yml` has shown it. Suggested answer:
  yes; one manual run on a branch, cancelled by hand, confirms it, and
  the `github.ref` guard keeps that run silent either way.
- Do D1062-009's review-after readings stand: the scope of the local
  check (the tests, the Git-preservation check and the bootstrap script on
  a clean checkout of `main`) and its failure action? Suggested answer:
  yes, as REQ-BLD-240 states them; the commander confirms or amends the
  decision at its review. Owner: the session commander.
- Does the macOS release smoke runner (REQ-BLD-062) stay a gate now that
  GitHub-hosted macOS runners are best effort? Suggested answer: yes; a
  release waits for its macOS smoke run, which is retried when no runner
  starts, and moves to the maintainer's Mac or the #474 runners if that
  keeps failing; decided with the release workflow (v0.1).

## Supplements

Non-normative companion documents for RFC-0008 under `docs/engineering/rfcs/`
(`D8326-004`, `D8326-010`, `D8326-014`); every normative `REQ-BLD-*` row
stays in RFC-0008:

- [Diagrams](../docs/engineering/rfcs/0008-repository-build-release-diagrams.md)
  (`FIG-0008-01`): Git-state isolation boundary diagram.
- [Examples](../docs/engineering/rfcs/0008-repository-build-release-examples.md)
  (`EX-0008-01`, `EX-0008-02`): synthetic Ed25519 update manifest vector and
  six repository inventory trace cases.
- [Reference](../docs/engineering/rfcs/0008-repository-build-release-reference.md)
  (`REF-0008-03` to `REF-0008-06`): historical MCP deny probe, StrykerJS 10.1.1
  candidate-tool notes, resolved questions (`v1.1` to `v1.22`) and the setup
  runbook of the local macOS check's account and scheduled job.
- [Rollout](../docs/engineering/rfcs/0008-repository-build-release-rollout.md)
  (`REF-0008-01`, `REF-0008-02`): companion-document rollout records (`v1.0` to
  `v1.34`, and `v1.42`) and repository bring-up checklist.
- [Test plan](../docs/engineering/rfcs/0008-repository-build-release-test-plan.md)
  (`TC-0008-01`): verification cases mapping `REQ-BLD-001` through
  `REQ-BLD-244`.
- [Version history](../docs/engineering/rfcs/0008-repository-build-release-history.md)
  (`Versions`): archived version entries (`v1.0` to `v1.39`).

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
- S17: `docs/decisions.md` at `29400c66` (`D2432-009`, `Df9cf-044`,
  `Df9cf-045`, `Df9cf-050`, `D2882-007`, `D2882-017`).
- S18: `rfcs/0010-updates.md` ("Feed"), `apps/desktop/src/updates/verify.ts`
  and `tools/ci/src/release.ts` at `29400c66` (issue #386).
- S19: `.github/tool-pins.json` and `tools/ci/src/dependency-gate.ts` at
  `29400c66` (PRs #320, #351 to #353, #359; issues #186, #291, #292).
- S20: `docs/plans/357-rfc-consolidation.md` at `29400c66` (CI and protection
  handoff for v0.0; issues #244, #246, #253, #276, #282, #300, #329, #330,
  #387).
- S21: `docs/decisions.md` at `ab9c34c4` (`D8326-004`, `D8326-010`,
  `D8326-014`).
- S22: `docs/decisions.md` v1.79 (`D2ffd-001`, `004`, `005`, `D1062-001`
  superseding `D2ffd-003`, `D1062-002`, `006`); 100-input floor aligns with
  QuickCheck/`fast-check` defaults vs `REQ-BLD-110` 60 s (`9006eeee`,
  2026-12-28).
- S23: Runs of `platforms.yml` on `main`, nobul-tech/viewsesh on GitHub,
  read with `gh api` on 2026-12-31 UTC (#473):
  [52800610785](https://github.com/nobul-tech/viewsesh/actions/runs/52800610785),
  whose `report-failure` log expands `needs.test.result` to `abandoned`
  for a matrix with a failed Windows leg and a macOS leg no runner
  acquired, `needs.bootstrap.result` to `cancelled` for the Windows leg
  that exceeded `timeout-minutes`, then 15 ("The job has exceeded the
  maximum execution time of 15m0s"), and `!cancelled()` to `!false`;
  [52632566577](https://github.com/nobul-tech/viewsesh/actions/runs/52632566577),
  the same `abandoned` result;
  [52817127147](https://github.com/nobul-tech/viewsesh/actions/runs/52817127147)
  and
  [50026762715](https://github.com/nobul-tech/viewsesh/actions/runs/50026762715),
  where `report-failure` was skipped after a macOS leg got no runner and
  each such leg ended about 15 minutes after its creation; and
  [52781736317](https://github.com/nobul-tech/viewsesh/actions/runs/52781736317),
  [52735153242](https://github.com/nobul-tech/viewsesh/actions/runs/52735153242)
  and
  [52634341198](https://github.com/nobul-tech/viewsesh/actions/runs/52634341198),
  Windows failures that went unreported. Archive: none (v0.1 archive work
  in #225).
- S24: GitHub Docs, read in a browser on 2026-12-31 UTC. Archive: none (v0.1
  archive work in #225).
  [Expressions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions):
  `cancelled` "Returns true if the workflow was canceled", and "A default
  status check of success() is applied unless you include one of these
  functions."
  [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax):
  `failure` "returns true if any ancestor job fails";
  `continue-on-error` "Prevents a workflow run from failing when a job
  fails", and `timeout-minutes` is "The maximum number of minutes to let a
  job run before GitHub automatically cancels it."
  [Contexts](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts):
  for `needs.<job_id>.result`, "Possible values are success, failure,
  cancelled, or skipped."
  [Workflow cancellation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-cancellation):
  "the server re-evaluates if conditions for all currently running jobs."
- S25: Apple's manual pages on the maintainer's Mac (macOS 27), read with
  `man` on 2026-12-31 UTC, and the usage text `sysadminctl -help` prints
  there. Archive: none (local system documentation).
  `launchd.plist(5)`: `UserName` "specifies the user to
  run the job as. This key is only applicable for services that are loaded
  into the privileged system domain", and `GroupName` likewise.
  `launchctl(1)`: "bootstrap | bootout domain-target [service-path
  service-path2 ...] | service-target", the `system/[service-name]`
  target, and "kickstart [-kp] service-target". `dscl(1)`: "Usage: create
  record_path [key [val ...]]", with the example
  `dscl . -create /Users/www UserShell /usr/bin/false`. `createhomedir(1)`:
  `-c` "creates home directories for local home paths only" and
  `-u username` "creates a home directory for a specific user".
  `sysadminctl` has no manual page on this system; its `-help` text lists
  `-addUser <user name> [-fullName <full name>] ... [-shell <path to
  shell>] [-password <user password>] ... [-home <full path to home>]
  [-admin]`, `-deleteUser <user name> [-secure || -keepHome]`,
  `-secureTokenStatus <user name>` and "Pass '-' instead of password in
  commands above to request prompt." `dseditgroup(8)`: `-o operation`
  with `read`, `create` and `delete`, `-r realname`, and for `-i gid`
  "This will be automatically created if not specified for a create."
  `IsHidden` is in none of these pages; that it keeps an account off the
  login window is Apple's documented account attribute, taken here without
  a page read, and the runbook's verify step only reads the value back.
- S26: `actions/runner` source, GitHub, read in a browser on 2026-12-31
  UTC. Archive: none (v0.1 archive work in #225).
  [TaskResult.cs](https://github.com/actions/runner/blob/main/src/Sdk/DTWebApi/WebApi/TaskResult.cs)
  lists `Succeeded`, `SucceededWithIssues`, `Failed`, `Canceled`,
  `Skipped` and `Abandoned`;
  [TaskResultUtil.cs](https://github.com/actions/runner/blob/main/src/Runner.Common/Util/TaskResultUtil.cs)
  merges two results to "the worst result". The runner is open source and
  the server that evaluates a job's `if:` is not, so this supports the
  inference and does not prove the server's behavior.
