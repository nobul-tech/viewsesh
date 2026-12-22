# RFC-0021: Developer experience, development builds and releases

- Status: Accepted (2026-12-15, D65ce-063, D7141-071)
- Created: 2026-12-13
- Authors: mission 65ce-14-5-write-rfc21 of mission
  65ce-14-dx-dev-environment-and-releases, for Session Commander 65ce
  (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.5 (2026-12-22, mission M8326-017-rfc0000-governance-and-rules) clarifies
  in `### Sources standard` that `docs/engineering/rfcs/*-<kind>.md` companion
  supplements inherit their owning RFC's `## Sources` section and omit their
  own `## Sources` H2 (`REQ-DOC-001`, `REQ-DOC-005`, `RFC-0000` `REQ-GOV-017`,
  `D8326-004`, `D8326-014`). Accepted requirement rows stay unchanged.
- v1.4 (2026-12-21, mission M8326-001-repository-services) reconciles the
  release-channel and signing cross-links with RFC-0008 v1.35 (`REQ-BLD-230`
  canonical `files`-array update manifest contract for #386), notes live
  Vite `8.3.8` (#320) alongside historical snapshot `8.3.7` (S6), and links
  Proposed RFC-0022 (#343) for engineering API policy.
- v1.3 (2026-12-19, mission 560b-4-engineering-delivery) links the
  development and release terms to Accepted RFC-0016 (D0ea4-001).
- v1.2 (2026-12-19, mission 560b-3-specification-governance) links the
  consolidated process and allocation register (#195 and #220), separates
  reservations from defined IDs and identifies pending source checks.
- v1.1 (2026-12-15, mission 2882-53-rfc21, #173) resolves RFIs 65ce-14-1
  to 8 under [D65ce-056 to D65ce-063](../docs/decisions.md). Aligns the
  watch entry with Forge, keeps beta data separate, drops staged rollouts
  and specifies public archives and TypeScript checks. Adds environment
  proof for REQ-DEV-001 to 007, 020, 022, 023, 024 and REQ-DOC-009, 010
  (RFC-0000 v1.1). Independent compliance passed at `ae2a2c8` after
  adding the installed-candidate proof (D65ce-063).
- v1.0 (2026-12-13, mission 65ce-14-5-write-rfc21 of mission
  65ce-14-dx-dev-environment-and-releases): first version, from
  [research 65ce-14](../docs/research/65ce-14-dx-and-releases.md) and the
  mission's design contract. Declares the area `DEV`, defines REQ-DEV-001
  to 007, 020 to 024 and REQ-DOC-001 to 012, and reflects D65ce-018
  (recorded by mission 65ce-11) in the release-channel design.

## Summary

This RFC specifies `npm run dev` for watch builds through the release
`app://` loading path and explains how those builds differ from releases.
It defines stable releases in v0.1, candidates as GitHub prereleases,
a separate beta in v0.2 and nightlies as workflow artifacts only.
It also sets the standard for storing, indexing and citing sources in
research notes, tool evaluations and RFCs.

## Motivation

The commander asked how to run a development build, distinguish it from a
release and keep the evidence behind design decisions usable over time.
[Research 65ce-14](../docs/research/65ce-14-dx-and-releases.md) found three
gaps at `8a736cd` (S26).

- **Development.** The app lacked a runnable entry and the Vite record
  left renderer loading open. A contributor needs a command that repeats
  the checks the release renderer faces (research sections 4 and 7).
- **Releases.** Build flavours alone did not say which versions users
  receive. Marking every `0.x` release as a prerelease would hide every
  update from the stable feed (research section 5).
- **Sources.** Citation formats varied across notes, records and RFCs.
  Some citations lacked a matching entry. The RFC template offered no
  place for sources and the checks missed broken links (research section 6).

Decisions this builds on: D7141-003 and D7141-041 (RFC-lite, IDs frozen
once Accepted), D7141-014 and D7141-029 (real transcripts stay local and are
data), D7141-024 and D7141-061 (no network but the update check), D7141-035
and D7141-058 (TypeScript scripts on every OS), D7141-038 (claims
discipline), D7141-069 (Electron Forge and Vite approved; electron-builder
not adopted), D7141-090, D7141-156 (signing on the maintainer's Mac),
D7141-095 (Linux checks on pull requests, macOS and Windows after merge),
D7141-122 (release-please CLI), D7141-149 (performance judged on the
commander's Mac), D40ff-008 (failure actions) and D717a-005 (target
versions).

## Requirements

Mission 65ce-11 reserved the `DEV` area from `REQ-DEV-001` onward and
`REQ-DOC-001` to `049` for this RFC in the
[register](README.md#requirement-id-ranges) (PR #153, S30). The Target
column gives each requirement's version (D717a-005).

### Development loop

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-DEV-001 | When a contributor runs `npm run dev` at the repository root, the dev script shall build the main, preload and renderer bundles with the pinned Vite in watch mode into `apps/desktop/.vite/` and, once each bundle's first build completes, start the pinned Electron on `apps/desktop` with the embedded build flavour `dev` (RFC-0001 REQ-STO-003). [example] [environment] | v0.1 |
| REQ-DEV-002 | The development build shall load its renderer only through `app://` from `apps/desktop/.vite/renderer/`, which is its renderer directory under RFC-0001 REQ-SEC-006, with RFC-0001 REQ-SEC-003, 004 and 006 applied unchanged; it shall start no development server and load no `http:` origin, `http://localhost` included. [example] [environment] | v0.1 |
| REQ-DEV-003 | When a watch build of the renderer bundle completes, the dev script shall keep Electron running, so the change shows after a window reload; when a watch build of the main or preload bundle completes, the dev script shall restart Electron. [example] [environment] | v0.1 |
| REQ-DEV-004 | If a bundle's first build fails, then the dev script shall start no Electron, print the error with the bundle's name and rebuild on the next change, starting Electron once every bundle has built; if a later watch build fails, then the dev script shall keep the last good build running, print the error with the name of the failing bundle (main, preload or renderer) and rebuild on the next change; if Electron exits with a non-zero code, then the dev script shall stop the watchers, print that code and exit non-zero; when Electron exits with code zero other than for a restart, the dev script shall stop the watchers and exit zero. [example] [environment] | v0.1 |
| REQ-DEV-005 | `npm run dev -- --help` shall print the dev script's usage and options and exit zero; the dev script shall be TypeScript run by Node, add no dependency, and run on macOS, Windows and Linux, which a test proves by starting it with the app's `--smoke` launch mode and expecting a zero exit, on Linux for each pull request and on macOS and Windows in `platforms.yml` (D7141-095). [example] [environment] | v0.1 |
| REQ-DEV-006 | When run with `--timings`, the dev script shall print the time from its start to the first window shown and the duration of each rebuild; targets for these times are set and judged only on the commander's Mac (D7141-149). [example] [environment] | v0.1 |
| REQ-DEV-007 | A workflow other than `.github/workflows/release.yml` that packages the app shall build only the `dev` or `test` flavour, with updates off (RFC-0010 REQ-UPD-015), and upload its output only as workflow artifacts; if a workflow file other than `release.yml` creates a GitHub release or uploads `viewsesh-update.json`, then a repository check shall fail, naming the workflow file and step, and the author moves the step into `release.yml` or removes it. [example] [environment] | v0.1 |

### Release channels

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-DEV-020 | When the release workflow publishes a release tagged `v<version>`, it shall set the GitHub release's `prerelease` flag to true exactly when the version has a SemVer 2.0.0 pre-release part, and set `make_latest` to true for the current general release and false for prereleases and backports (RFC-0010); if a flag it would set disagrees with the tag or backport status, then it shall fail before publishing, naming the tag and the flag, and leave the release a draft; the maintainer fixes the workflow and reruns it on the same tag, which RFC-0008's tag ruleset keeps unchanged. [example] [environment] | v0.1 |
| REQ-DEV-021 | While the root `package.json` version is below `1.0.0`, the release-please configuration shall set no `prerelease: true` for the root package; if it does, then a repository check shall fail, naming the configuration file and key, since every `0.x` release would become a prerelease that the update check (RFC-0010 REQ-UPD-001) skips, and the author removes the key. [example] | v0.1 |
| REQ-DEV-022 | While a `release` build whose version has a pre-release part runs, the update process shall compare versions under RFC-0010 REQ-SEC-305, whose other checks still apply, by SemVer 2.0.0 precedence, so that a manifest version with the same major, minor and patch and no pre-release part counts as greater than the running version and a version of lower or equal precedence is rejected with RFC-0010 REQ-UPD-011's reporting and retry. [property] [environment] | v0.1 |
| REQ-DEV-023 | When the release tool (`npm run ci:release`) computes a release version, it shall accept a pre-release part only of the form `alpha.N`, `beta.N` or `rc.N`, with `N` a number without leading zeros; if the version has any other pre-release part, then it shall fail before it opens the release pull request or creates a tag, naming the version and the allowed forms, and the maintainer corrects the release configuration and reruns it; if a release tag of another form exists anyway, then the release workflow shall fail before building, naming the tag, and the maintainer deletes its draft release, keeps the tag (RFC-0008's tag ruleset) and releases the next version. [example] [environment] | v0.1 |
| REQ-DEV-024 | Where the beta channel exists, a beta build shall carry its own product name, application ID, user-data directory and default library location, so a beta install never opens or migrates the library of a stable install. [example] [environment] | v0.2 |

### Sources

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-DOC-001 | Each research note, tool-evaluation record and RFC that relies on a source outside its own text, and that is created after this RFC is accepted or gets a version after it that adds or changes a source, shall end with a `## Sources` section whose entries each carry an ID `S<n>` unique within the file; if such a file has no `## Sources` section or repeats an `S<n>`, then the docs check shall fail, naming the file, line and ID, and the author adds the section or renumbers the entry and its citations. [example] | v0.0 |
| REQ-DOC-002 | Each `## Sources` entry shall give: for a web page, its title, author or publisher, URL (a permalink or versioned URL where the site offers one), the version or page date when the page shows one, the date read as `YYYY-MM-DD` and how it was read; for a repository file, its path and commit; for a command, the command and its UTC time; for a transcript, the session ID and line, kept to local files (D7141-029); and for a source that could not be read, the reason, without citing it as read; if an entry lacks a field its kind requires, then the docs check shall fail, naming the file, ID and missing field, and the author adds the field or, when it is unknown, writes `unknown` with the reason. [example] | v0.0 |
| REQ-DOC-003 | If a file cites an `S<n>` that its `## Sources` section does not define, then the docs check shall fail, naming the file, line and ID, and the author adds the entry or corrects the citation. [example] | v0.0 |
| REQ-DOC-004 | If a `## Sources` entry links a file on GitHub by a branch name rather than a commit SHA or tag, then the docs check shall fail, naming the file and URL, and the author replaces the link with its permalink. [example] | v0.0 |
| REQ-DOC-005 | Each web entry in the `## Sources` section of an RFC or tool-evaluation record shall give an Internet Archive Save Page Now URL and archive date for a public page or `archive: none (<reason>)`, with only public pages eligible for submission and every URL from transcript text excluded (D65ce-061, D7141-029, P10); if a web entry has neither, then the docs check shall fail, naming the file and ID, and the author archives an eligible page or states the reason. [example] | v0.1 |
| REQ-DOC-006 | A file under REQ-DOC-001 shall quote each source at most once, in quotation marks and in fewer than 15 words, and paraphrase the rest; if the docs check finds a quotation of 15 or more words, or two quotations cited to one `S<n>`, then it shall fail, naming the file, line and ID, and the author shortens or paraphrases it. [example] | v0.0 |
| REQ-DOC-007 | If a file in `docs/research/` other than its README has no row in the index of `docs/research/README.md`, then the docs check shall fail, naming the file, and the author adds the row in the same change. [example] | v0.0 |
| REQ-DOC-008 | If a tracked file outside `docs/research/` links a research note and the note's "Cited by" cell in `docs/research/README.md` does not name that file, then the docs check shall fail, naming both files, and the author adds the file to the cell. [example] | v0.1 |
| REQ-DOC-009 | `npm run check` shall check every relative link and heading anchor in tracked Markdown without network access, and if a target file or heading does not exist, then it shall fail, naming the file, line and target, and the author fixes the link. [example] [environment] | v0.0 |
| REQ-DOC-010 | A scheduled workflow shall check the public external links of every `## Sources` section, excluding transcript URLs, with a cache and per-host request limits and, when a link is dead or redirects to another page, open or update one issue listing the file, ID, URL, status and an archive copy or the reason none is available; it shall edit no file, the maintainer (regular maintenance, research 65ce-14 section 8) owns the issue, and each repair lands as a `Since` marker in a research note or as a new version of an RFC or tool-evaluation record; if the job itself fails, then its run shall fail, naming the step and error, and the maintainer reruns it after the fix. [example] [environment] | v0.1 |
| REQ-DOC-011 | New text shall use `S<n>` only as a source ID and give spikes and other items other names; RFC-0012 keeps its accepted spike names `S1` to `S8`; if a file under REQ-DOC-001 cites an `S<n>` whose entry is not a source, or defines a non-source item as `S<n>`, then the docs check shall fail, naming the file, line and ID, and the author renames the item. [example] | v0.0 |
| REQ-DOC-012 | Before the first general release, the repository root shall hold a `CITATION.cff` in Citation File Format 1.2.0; if it is missing or lacks a required key (`cff-version`, `message`, `title`, `authors`), then a repository check shall fail, naming the file or key, and the v0.1 release checklist holds the release until the check passes. [example] | v0.1 |

## Design

### Terms

| Term | Meaning here | Defined in |
| --- | --- | --- |
| Developer experience (DX) | How the people and coding agents who build viewsesh experience the work: its feedback loops, cognitive load and flow (S1; research section 3) | this RFC |
| Development environment | The pinned toolchain, dependencies, scripts and settings that build, run and test viewsesh from a clone: `.node-version`, `npm ci`, the bootstrap twins and the npm scripts | RFC-0008 ("Toolchain", "Script contract", REQ-BLD-071, 072) |
| Inner loop | Edit, build, run and test on one machine: `npm run dev`, `npm run check` | this RFC; RFC-0008 |
| Outer loop | Pull request checks, review, merge and release | RFC-0015; RFC-0016 |
| Build flavour | `release`, `dev` or `test`, embedded at build time | RFC-0008 "Build identity"; RFC-0001 REQ-STO-003 |
| Development build | A `dev` or `test` flavour build | this RFC |
| Channel | An ordered stream of `release` builds that update: `stable` in v0.1, `beta` in v0.2 | this RFC |
| General release | A `release` build whose version has no pre-release part, published as the latest GitHub release | this RFC |
| Release candidate | A `release` build tagged `vX.Y.Z-rc.N`, published as a GitHub prerelease and installed by hand | this RFC |
| Nightly | Unsigned, updates-off workflow artifacts of a `dev` or `test` build; never a GitHub release and never an update feed | this RFC |
| Software development life cycle, Definition of Done, delivery pipeline | The lifecycle of a change, from requirement to release | RFC-0016 |

### Where each thing is defined

Electron projects keep their development loop in a how-to (a contributing
guide or wiki) beside `package.json` scripts or a launcher script, and none
of the four Electron projects read specifies it in an RFC (S2, S3; research
section 3.2).
viewsesh specifies tested behaviour in RFCs (P12), so it keeps both:
requirements here, and a short how-to that links to them.

| Subject | Requirements | How-to and facts |
| --- | --- | --- |
| Toolchain, bootstrap, `npm run check` | RFC-0008 | `AGENTS.md` "Commands"; `CONTRIBUTING.md` |
| Development loop (`npm run dev`) | This RFC, REQ-DEV-001 to 006 | `CONTRIBUTING.md` "Development" and `AGENTS.md` "Commands", added when `npm run dev` ships (v0.1) |
| Build flavours and build identity | RFC-0001 REQ-STO-003; RFC-0008 | this RFC, "Development builds versus general releases" |
| Packaging, signing and the release workflow | RFC-0008 | RFC-0008 "macOS signing" |
| Update feed and install routes | RFC-0010 | RFC-0010 "Feed", "Install routes" |
| Channel model | This RFC, REQ-DEV-007 and 020 to 024 | RFC-0008 and RFC-0010 cross-links |
| Change lifecycle (pull requests, merging, Definition of Done) | RFC-0016; RFC-0015 | `AGENTS.md` "Process for every task" |
| Sources standard | This RFC, REQ-DOC-001 to 012 | `docs/research/README.md` "How to read a note"; `rfcs/TEMPLATE.md` `## Sources` |

### Development loop

`npm run dev` is a TypeScript tool under `tools/` (one workspace, RFC-0008
"Repository model"), run by Node with no new dependency (D7141-035,
D7141-058). It:

1. Starts three `vite build --watch` builds with the pinned Vite and the
   existing configurations (`vite.main.config.mts` and
   `vite.preload.config.mts` into `apps/desktop/.vite/build/`,
   `vite.renderer.config.mts` into `apps/desktop/.vite/renderer/`), each
   embedding the build identity with flavour `dev`. Vite's watcher rebuilds
   on each change to a bundled file (S6).
2. Once each bundle has built once, starts the pinned Electron on
   `apps/desktop`, whose `package.json` `main` then names
   `.vite/build/main.mjs` (S27).
3. On a renderer rebuild, leaves Electron running: the change shows after a
   window reload. On a main or preload rebuild, stops Electron and starts it
   again. VS Code and GitHub Desktop work this way, with a watch build, a
   launcher and a window reload (S2, S3).
4. Keeps the last good build when a build fails, prints the error with the
   bundle's name, and stops the watchers when Electron exits (REQ-DEV-004).
5. With `--timings`, prints the time to the first window (a line the `dev`
   flavour's main process prints when its first window is shown) and each
   rebuild's duration: the inner loop's feedback time, the DX measure of S1
   (REQ-DEV-006).

The development build uses the `dev` flavour's library
(`VIEWSESH_DATA_DIR`, else `.viewsesh-dev/`, RFC-0001 REQ-STO-003) and has
updates off (RFC-0010 REQ-UPD-015), so it never touches a release library or
the network. Code tells a development build from a release by the embedded
flavour, never by `app.isPackaged` (S9), because the unfused E2E build is
packaged and still not a release (research section 4).

**Why no development server.** Forge's Vite plugin loads the renderer from
a Vite development server over `http://localhost` with a hot-reload
WebSocket (S4), as electron-vite does (research section 4). RFC-0001
REQ-SEC-003 cancels every request whose scheme is not `app:`, `data:` or
`blob:`, and REQ-SEC-004's content security policy holds
`connect-src 'none'`, so a window that meets them cannot load from that
server. Electron recommends a custom protocol for local pages (S8).
Opening a port would change the release loading path (S10) and widen
access if configured too broadly (S7). In v0.1 a contributor reloads the
window after a renderer change. A later development server needs its own
security design before use (D65ce-056, RFI 8097-3-1).

**Forge (D65ce-018, Wave 5F-6).** RFC-0008's script contract names
behaviour, not a tool. `electron-forge start` with the Vite plugin starts the
development server (S4, S5), so `dev` keeps its own watch path and Forge
serves `package` and `make`. If Forge later proves able to start the app
without its development server, `dev` may run it with no change to these
requirements.

**When it ships.** Issue #175 pairs the command with Wave 5F-5a's first
runnable Electron host in v0.1 (D65ce-057).

### Development builds versus general releases

| Aspect | `dev` | `test` | `release` |
| --- | --- | --- | --- |
| Built by | `npm run dev`; `npm run build` | E2E runs; workflow artifacts (REQ-DEV-007) | `release.yml` only |
| Library | `VIEWSESH_DATA_DIR`, else `.viewsesh-dev/` (REQ-STO-003) | as `dev` | the default library (RFC-0013) |
| Updates | off (REQ-UPD-015) | off, except a test feed (REQ-SEC-303) | on, per RFC-0010 |
| Fuses | the stock binary's defaults (unpackaged) | the unfused E2E build | every fuse set (REQ-BLD-089) |
| Signing | none | none | per RFC-0008 "macOS signing"; `signedBuild` (REQ-BLD-120) |
| Debug switches | allowed | allowed | refused at start |
| Distribution | the contributor's machine | workflow artifacts, kept by GitHub's retention | GitHub Releases |

A general release is the `release` column with a version that has no
pre-release part. Twelve-factor's dev/prod parity (S10) is kept where it
tests the product: the same renderer protocol, content security policy and
code; the differences above exist to keep development builds away from real
libraries, the update path and the signing keys.

### Release channels

| Channel | Version and tag | Target | How a user gets it | Updates |
| --- | --- | --- | --- | --- |
| `stable` | `vX.Y.Z`, the latest GitHub release | v0.1 | download, or an update | RFC-0010 |
| Release candidate | `vX.Y.Z-rc.N`, a GitHub prerelease | v0.1 | by hand from its release page | offered `vX.Y.Z` once it ships (REQ-DEV-022) |
| `beta` | `vX.Y.Z-beta.N`, a GitHub prerelease, as a side-by-side app | v0.2 | its own download (D65ce-058) | a discovery path that RFC-0010's v0.2 change defines |
| Nightly | none: a `dev` or `test` workflow artifact | v0.1, where a workflow packages | a workflow run's artifacts | none |

`alpha.N` stays a valid pre-release identifier (REQ-DEV-023) for builds
before a beta; no alpha channel is planned.

**How a release candidate works.** The update check reads the latest
release, which is never a prerelease or a draft (S12): "Drafts and
prereleases cannot be set as latest." So stable installs never see a
release candidate, and a candidate, whose version sorts below its stable
version (S11), is offered that stable version once it is published
(REQ-DEV-022, RFC-0010 REQ-SEC-305). A v0.1 candidate needs no new channel
mechanism, only the release workflow's prerelease and latest flags
(REQ-DEV-020). The identifiers carry a dot before the number
(`rc.2`, REQ-DEV-023), because an identifier that is not purely numeric
compares as text, so `rc11` would sort below `rc2` (S11).

**The `0.x` trap.** release-please's `prerelease: true` marks every
pre-major version a GitHub prerelease (S14). viewsesh stays `0.x` until its
first stable release (RFC-0008 "Versions and changelog"), so the setting
would hide every release from the update check (REQ-DEV-021).
For a candidate, validate the explicit version before passing it to
release-please as a one-run `release-as` override. The pinned base strategy
parses this value directly (S28). The prerelease strategy alone can drop
the suffix when the prerelease flag is off (S29). Keep the override out
of the next general release.

**The signing constraint.** Every build that updates needs a manifest signed
on the maintainer's machine (RFC-0010 REQ-SEC-311, D7141-090), and a macOS
build on the automatic route needs a Developer ID signature and
notarization made there too (RFC-0008 REQ-BLD-119 and 126, D7141-156). A
scheduled nightly that updates itself would need a key or credential in CI,
which those requirements rule out, so a nightly stays an unsigned,
updates-off artifact (REQ-DEV-007). Release candidates and betas run at the
maintainer's own cadence, each signed by `npm run release:sign`.

**Beta in v0.2.** A library migrates forward only (RFC-0002 REQ-STO-027 and
046 to 048, as RFC-0010 REQ-UPD-018's release notes say),
and REQ-SEC-305 refuses a move back to a lower version, so a beta that
shared the stable app's library could neither hand it back nor return to
stable. Chrome's channels and Signal Beta install side by side with their
own identity and data (S16, S17); viewsesh's beta does the same
(REQ-DEV-024, D65ce-058). The latest-release read skips prereleases.
RFC-0010 rules out the REST API for checks and leaves beta discovery to
its v0.2 amendment.

**Staged rollouts.** Electron places percentage rollouts in the update
server (S13), and electron-builder's rollout percentage sits inside the
signed feed file, so each change means signing the feed again (S15).
viewsesh's releases are immutable, its manifest is signed per release on
the maintainer's machine, and the product sends no telemetry to watch a
cohort. D65ce-059 drops staged rollouts from v0.2.

**The road to `v0.1.0` (D65ce-018).** With Forge 8.0.1's tree approved,
nothing on the path is date-gated. A `v0.1.0-rc.1` prerelease, then
`v0.1.0`, follow once these land: Wave 5F-6 packaging (plan item 4), Wave
5F-5a's update wiring (plan item 2), `release.yml`'s `publish` job, the
manifest signing key (plan item 6) and the v0.1 release checklist (plan item
13, D65ce-017). The checklist holds the candidate step: publish
`v0.1.0-rc.N` as a prerelease, install it by hand on each supported
platform, and confirm it is offered `v0.1.0`.

### Sources standard

**Store.** Each file under REQ-DOC-001 ends with `## Sources`, holding entries
only, in one style per file, with no URL standing alone (S18). Inline
citations use `(S<n>)`; a file cites another file's evidence by linking that
file and its section, as this RFC cites research 65ce-14. Non-normative RFC
companion supplements under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md`
([RFC-0000](0000-rfc-process.md#companion-supplements-and-version-history),
`REQ-GOV-017`, `D8326-004`, `D8326-014`) are extensions of their owning RFC
rather than standalone RFCs under `REQ-DOC-001` and `REQ-DOC-005`: they inherit
the owning RFC's `## Sources` section via their `- Supplement to:` header,
omit any `## Sources` H2 of their own, and record any newly introduced external
sources (including `REQ-DOC-005` archive entries) in the owning RFC's
`## Sources` section. Entry form:

```markdown
- S1: DevEx: What Actually Drives Productivity; A. Noda, M.-A. Storey,
  N. Forsgren, M. Greiler, ACM Queue; <https://queue.acm.org/detail.cfm?id=3595878>;
  Queue 21(2), 2023-05-03; read 2026-12-13 in a real browser (Chrome
  DevTools MCP); archive: <archive URL>, <YYYY-MM-DD>.
- S2: `rfcs/0010-updates.md` at `<commit>`.
- S3: `gh api repos/<owner>/<repo>/releases/latest`, 2026-12-13T21:40Z.
- S4: <title>; <publisher>; <URL>; unreadable: <reason>.
```

A web entry records the date read because a page can change under a
citation; Wikipedia's citation template treats the access date as the day the
URL was checked to support the text (S19, S20). How it was read matters here
because web pages are read through a real browser, and a summary tool is a
lead, not a source.

**Index.** `docs/research/README.md` indexes every note with its missions,
verification, corrections and "Cited by" files (REQ-DOC-007, 008), and the
tool-evaluation README indexes the records. A generated index of every
entry is an alternative (Alternatives).

**Archive.** About a quarter of the pages seen from 2013 to 2023 were gone
by October 2023 (S21). From v0.1, use Save Page Now (S22) for public
pages cited in RFCs and tool evaluations. If a page is private or a save
fails, record the reason. Keep transcript URLs local and out of archive
submissions and scheduled checks (D7141-029, D65ce-061).

**Quotes.** One short quotation per source keeps a passage findable (S19).
Paraphrase the rest. The project limits quotations to fewer than 15 words
(REQ-DOC-006, research 65ce-14 section 6.6). This editorial limit makes
no claim about fair use (S24).

**Citing viewsesh.** A `CITATION.cff` at the repository root gives
GitHub's "Cite this repository" link with APA and BibTeX forms (S25), which
suits a tool meant for legal use; it lands before the first general release
(REQ-DOC-012).

**Checks.** Use TypeScript in `tools/md-lint/` for both link checks
(D65ce-062). The [feature records](../docs/features.json) track pending
proof for the v0.0 offline checks (F-DOC-001, #174) and the v0.1 archive,
citation and scheduled checks (F-DOC-005, #225). The offline check belongs
in `npm run check` independently of the missing `lint:md` step (#159, S32).

| Check | Requirements | Runs in | Target |
| --- | --- | --- | --- |
| Sources section, IDs, entry fields, quotes | REQ-DOC-001 to 004, 006, 011 | `npm run check` | v0.0 |
| Research index rows | REQ-DOC-007 | `npm run check` | v0.0 |
| Relative links and anchors, offline | REQ-DOC-009 | `npm run check` | v0.0 |
| Archive fields | REQ-DOC-005 | `npm run check` | v0.1 |
| "Cited by" cells | REQ-DOC-008 | `npm run check` | v0.1 |
| External links, cached and rate-limited | REQ-DOC-010 | a scheduled workflow | v0.1 |
| `CITATION.cff` keys | REQ-DOC-012 | `npm run check` | v0.1 |

The planned legacy list in `tools/md-lint/` names every file that predates
acceptance. REQ-DOC-001 to 006 skip listed files. REQ-DOC-007 covers all
notes and REQ-DOC-009 covers all tracked Markdown. REQ-DOC-011 applies to
new text, so existing spike names stay intact (D65ce-060).
Research notes keep their form and take corrections only as `Erratum` and
`Since` markers (`docs/AGENTS.md`). An RFC or record leaves the list in the
change that gives it a version adding or changing a source, which brings its
whole Sources section to this standard, keeping each cited ID.

Missions 65ce-14-1 to 65ce-14-3 read S1 to S25 in a browser using
Chrome DevTools MCP. Research 65ce-14 section 10 catalogs those sources.
Session 2882 read the pinned release tool source for S28 and S29 through
web text extraction. REQ-DOC-005 adds public archive copies in v0.1.

### Relationship to other RFCs

- [RFC-0000](0000-rfc-process.md#requirements) defines the process.
  The [reservation history](README.md#reservation-history) records which
  ranges returned to their owning RFCs after mission 65ce-14.
- [RFC-0001](0001-architecture.md): REQ-SEC-003, 004 and 006 bind the
  development build unchanged; REQ-STO-003 gives it its library.
- [RFC-0008](0008-repository-build-release.md): toolchain, script contract,
  build identity, the release workflow, release-please and signing. The
  mechanisms of REQ-DEV-007, 020, 021 and 023 live in its workflows and
  `tools/ci`. PR #332 defined REQ-BLD-140 and 141 (S31) within the earlier
  reservation of 140 to 159 (S30). RFC-0008 v1.35 (`REQ-BLD-230`, #386)
  aligns `tools/ci/src/release.ts` and `npm run release:sign` to RFC-0010's
  canonical `files`-array manifest bytes, and PR #320 updated Vite to `8.3.8`
  (historical S6 retains `8.3.7` at `2b358c5`).
- [RFC-0010](0010-updates.md): the feed, REQ-SEC-305's precedence and the
  separate v0.2 beta. PR #332 defined REQ-UPD-020 (S31) within the earlier
  reservation of 020 to 029 (S30).
- [RFC-0012](0012-search.md): keeps its spike names `S1` to `S8`
  (REQ-DOC-011).
- [RFC-0015](0015-agentic-development.md): the binding agentic process;
  `npm run check` before every push.
- [RFC-0016](0016-change-delivery-lifecycle.md#lifecycle-and-terms)
  covers the change lifecycle and its terms (mission 65ce-12).
- [RFC-0022](0022-api-policy-and-budgets.md) (Proposed, #343): shared
  engineering API policy and provider budgets, kept outside the offline
  product and its release channels.

### Companion changes

The v0.0 amendment (#173) connects this design to RFC-0001's renderer
directory, [RFC-0004](0004-threat-model.md) threats T13 and T21,
[RFC-0008](0008-repository-build-release.md#versions-and-changelog)
(REQ-BLD-140, 141) and [RFC-0010](0010-updates.md#feed) (REQ-UPD-020).
The [RFC template](TEMPLATE.md#sources), build and RFC area rules and
[Vite record](../docs/engineering/tool-evaluations/vite.md) carry the
authoring and development decisions. The [research index][index] points
authors to this standard.

When #174 ships in v0.0, add the docs check to `AGENTS.md` "Commands".
When #175 ships in v0.1, add the development command there and link its
requirements from [CONTRIBUTING.md](../CONTRIBUTING.md).

[index]: ../docs/research/README.md

## Alternatives

- Vite's server and hot module replacement stay out of v0.1. A future
  security design would need to account for its origin and WebSocket under
  REQ-SEC-003 and 004 (D65ce-056, S4, S8).
- `electron-forge start` as `dev`: not now; it starts the development
  server (S5). It may replace the runner later with no requirement change.
- electron-vite: not an approved tool (D7141-069).
- `app.isPackaged` as the development switch: rejected; the unfused E2E
  build is packaged (S9).
- A development container as the default environment: rejected for now; a
  desktop GUI and a contributor's local real corpus (D7141-014) fit a native
  setup pinned by `.node-version` and the bootstrap twins.
- Shipping the command before the host would leave it unable to open a
  window (D65ce-057).
- A self-updating nightly channel: rejected; it would need signing in CI
  (RFC-0010 REQ-SEC-311, RFC-0008 REQ-BLD-119 and 126).
- A beta that switches the stable app to a beta feed: rejected for v0.2
  (D65ce-058).
- Staged rollouts by editing the feed: rejected; releases are immutable and
  manifests signed per release (D65ce-059).
- Remote or dynamic feature flags: rejected; they need a configuration
  source on the network, which D7141-061 rules out. Static, committed toggles
  keyed by build flavour stay open.
- A TypeScript link check avoids adding lychee and its tool evaluation
  (S23, D65ce-062).
- Perma.cc for archives: rejected; free only to academic institutions and
  courts (research section 6.3).
- A generated JSON index of every Sources entry, or CSL-JSON or BibTeX:
  not now; Markdown entries and the checks cover v0.1's needs.
- The sources standard as a how-to only: rejected; nothing would test it
  (P12).

## Security and privacy

- **The development build keeps the release renderer's protections.** It
  opens no listening port, so no local process or web page can reach a
  development server, and the renderer runs under the same protocol and
  content security policy as a release (REQ-DEV-002).
- **Development builds stay away from evidence and keys.** They use their
  own library and have updates off (REQ-STO-003, REQ-UPD-015); a real corpus
  used in local development stays local (D7141-014, D7141-029).
- **Only the release workflow publishes updates.** REQ-DEV-007 keeps every
  workflow but `release.yml` from publishing a release or a feed, and
  nightlies are unsigned and updates-off.
- **Channels keep the update checks.** Release candidates and betas pass the
  same signed-manifest checks as stable releases; SemVer precedence stops a
  downgrade (REQ-DEV-022), and a side-by-side beta keeps a migrated library
  from meeting an older stable build (REQ-DEV-024).
- **Sources.** Archiving sends a cited public URL to the Internet Archive, a
  third party; transcript URLs and record text never leave the machine
  (REQ-DOC-005, D7141-029). Transcript sources name a session and line, kept
  in local files only. The link check runs in CI, never in the product,
  which stays offline but for its update check (D7141-061).

## Test plan

Pull requests wait on the Linux checks; the macOS and Windows rows run after
a merge or nightly and open an issue when they fail (D7141-095).

| Test | Layer | Requirements |
| --- | --- | --- |
| `npm run dev` with the `--smoke` launch mode: three bundles appear in `apps/desktop/.vite/`, Electron starts with flavour `dev`, exit zero | integration (Linux per PR; macOS and Windows in `platforms.yml`) | REQ-DEV-001, 005 |
| The development window's request log holds only `app:`, `data:` and `blob:` requests, and no process of the script listens on a port | E2E | REQ-DEV-002 |
| Injected watcher events and a fake Electron launcher: a renderer rebuild restarts nothing; a main or preload rebuild restarts once | unit | REQ-DEV-003 |
| Injected failing builds and Electron exit codes: last build kept, bundle named, exit codes as required | unit | REQ-DEV-004 |
| `--help` output and exit code; the workspace adds no dependency | unit; `ci:dependency-gate` | REQ-DEV-005 |
| `--timings` with an injected clock | unit | REQ-DEV-006 |
| Repository check over fixture workflows: a release or feed upload outside `release.yml` fails, naming file and step | unit | REQ-DEV-007 |
| Flag computation for candidates, current general releases and backports; a mismatch fails before publishing | unit | REQ-DEV-020 |
| Repository check over fixture release-please configurations | unit | REQ-DEV-021 |
| Generated SemVer pairs cover stable, lower and equal precedence | property | REQ-DEV-022 |
| Installed release candidate on each OS, following [RFC-0010's update test](0010-updates.md#test-plan) for acceptance, rejection, reporting and retry | environment | REQ-DEV-022 |
| Tag validation over allowed and refused pre-release forms | unit | REQ-DEV-023 |
| Packaging test of a beta build's name, application ID and paths | packaging (v0.2) | REQ-DEV-024 |
| Docs check over fixture Markdown, each rule passing and failing once, then over the tree | unit; `npm run check` | REQ-DOC-001 to 007, 009, 011 |
| "Cited by" check over fixture notes and linking files | unit | REQ-DOC-008 |
| Link job with injected HTTP responses and a fake issue client; no file written | unit | REQ-DOC-010 |
| `CITATION.cff` check over fixture files | unit | REQ-DOC-012 |

For each `[environment]` row, use the
[RFC-0000 proof names](0000-rfc-process.md#proof-tags). The following
checks exercise the actual commands and jobs alongside the unit cases.

| Environment | Evidence | Requirements |
| --- | --- | --- |
| Pinned Vite and Electron on each OS | Launch, reload, restart, break and repair builds, inspect origins and ports, check exits, help and timings | REQ-DEV-001 to 006 |
| Platform and release workflows in an isolated test repository | Inspect artifact identity and publication flags, exercise the CLI on valid and invalid tags and verify failed runs leave releases unpublished | REQ-DEV-007, 020, 023 |
| Beta and stable installed together | Check names, application IDs and data paths and verify the stable library stays untouched | REQ-DEV-024 |
| Offline `npm run check` | Run with valid and broken relative links and anchors and confirm the file and line in each failure | REQ-DOC-009 |
| Scheduled workflow in a test repository | Use controlled public test pages, check issue creation and update, and verify the tree stays unchanged | REQ-DOC-010 |

## Unresolved questions

None. The commander answered RFIs 65ce-14-1 to 7. The session commander
set the acceptance condition for 65ce-14-8 under D7141-071.

| RFI | Decision | Outcome |
| --- | --- | --- |
| 65ce-14-1 | D65ce-056 | Load watch builds through `app://` in v0.1. A future server needs its own security design. |
| 65ce-14-2 | D65ce-057 | Ship `npm run dev` with Wave 5F-5a (#175). |
| 65ce-14-3 | D65ce-058 | Install beta beside stable with separate identity and data. |
| 65ce-14-4 | D65ce-059 | Drop staged rollouts from v0.2. |
| 65ce-14-5 | D65ce-060 | Reserve `S<n>` for sources in new text. |
| 65ce-14-6 | D65ce-061 | Archive only public pages from v0.1, excluding transcript URLs. |
| 65ce-14-7 | D65ce-062 | Check links offline and on schedule with TypeScript. |
| 65ce-14-8 | D65ce-063 | Accept v1.1 after it records these answers and passes compliance. Until then the author resolves findings and requests another check. |

## Sources

- S1: DevEx: What Actually Drives Productivity; A. Noda, M.-A. Storey,
  N. Forsgren, M. Greiler, ACM Queue;
  <https://queue.acm.org/detail.cfm?id=3595878>; Queue 21(2), 2023-05-03;
  read 2026-12-13 in a real browser.
- S2: How to Contribute; Microsoft, `microsoft/vscode` wiki;
  <https://github.com/microsoft/vscode/wiki/How-to-Contribute>; last edited
  2026-11-25; read 2026-12-13 in a real browser.
- S3: Development Environment Setup; GitHub, `desktop/desktop`;
  <https://github.com/desktop/desktop/blob/a8f9eea5177bf3bb0456d6b65b6563498c408bd3/docs/contributing/setup.md>;
  commit `a8f9eea`; read 2026-12-13 in a real browser.
- S4: Vite Plugin; Electron Forge;
  <https://www.electronforge.io/config/plugins/vite>; "Last updated 3 months
  ago" as shown; read 2026-12-13 in a real browser.
- S5: CLI; Electron Forge; <https://www.electronforge.io/cli>; no version
  shown; read 2026-12-13 in a real browser.
- S6: Building for Production ("Rebuild on Files Changes"); Vite;
  <https://vite.dev/guide/build>; documentation v8.4.2 (viewsesh pinned
  8.3.7 at the revision in S27); read 2026-12-13 in a real browser.
- S7: Server Options; Vite; <https://vite.dev/config/server-options>;
  documentation v8.4.2; read 2026-12-13 in a real browser.
- S8: Security; Electron;
  <https://www.electronjs.org/docs/latest/tutorial/security>; documentation
  `latest` as served; read 2026-12-13 in a real browser.
- S9: app; Electron; <https://www.electronjs.org/docs/latest/api/app>;
  documentation `latest` as served; read 2026-12-13 in a real browser.
- S10: X. Dev/prod parity; A. Wiggins et al., The Twelve-Factor App;
  <https://12factor.net/dev-prod-parity>; no version shown; read
  2026-12-13 in a real browser.
- S11: Semantic Versioning 2.0.0; T. Preston-Werner;
  <https://semver.org/spec/v2.0.0.html>; version 2.0.0; read 2026-12-13 in
  a real browser.
- S12: REST API endpoints for releases; GitHub Docs;
  <https://docs.github.com/en/rest/releases/releases>; API version
  2026-03-10; read 2026-12-13 in a real browser.
- S13: Updating Applications; Electron;
  <https://www.electronjs.org/docs/latest/tutorial/updates>; documentation
  `latest` as served; read 2026-12-13 in a real browser.
- S14: Manifest Driven release-please; Google, `googleapis/release-please`;
  <https://github.com/googleapis/release-please/blob/v17.11.2/docs/manifest-releaser.md>;
  tag `v17.11.2`; read 2026-12-13 in a real browser.
- S15: Auto Update; electron-builder;
  <https://www.electron.build/docs/features/auto-update/>; no version shown;
  read 2026-12-13 in a real browser.
- S16: Chrome Release Channels; The Chromium Projects;
  <https://www.chromium.org/getting-involved/chrome-release-channels/>; no
  version shown; read 2026-12-13 in a real browser.
- S17: Signal Beta; Signal support;
  <https://support.signal.org/hc/en-us/articles/360007318471-Signal-Beta>;
  no version shown; read 2026-12-13 in a real browser.
- S18: RFC 7322, RFC Style Guide, section 4.8.6; H. Flanagan, S. Ginoza, RFC
  Editor; <https://www.rfc-editor.org/rfc/rfc7322.html>; September 2014;
  read 2026-12-13 in a real browser.
- S19: Wikipedia:Citing sources; Wikipedia editors;
  <https://en.wikipedia.org/wiki/Wikipedia:Citing_sources>; last edited
  2026-11-24; read 2026-12-13 in a real browser.
- S20: Template:Cite web; Wikipedia editors;
  <https://en.wikipedia.org/wiki/Template:Cite_web>; template page last
  edited 2016-12-05; read 2026-12-13 in a real browser.
- S21: When Online Content Disappears; A. Chapekis, S. Bestvater, E. Remy,
  G. Rivero, Pew Research Center;
  <https://www.pewresearch.org/data-labs/2024/05/17/when-online-content-disappears/>;
  2024-05-17; read 2026-12-13 in a real browser.
- S22: Save Pages in the Wayback Machine; Internet Archive Help Center;
  <https://help.archive.org/help/save-pages-in-the-wayback-machine/>; no date
  shown; read 2026-12-13 in a real browser.
- S23: Command-Line Flags; lychee; <https://lychee.cli.rs/guides/cli/>; no
  version shown; read 2026-12-13 in a real browser.
- S24: U.S. Copyright Office Fair Use Index; U.S. Copyright Office;
  <https://www.copyright.gov/fair-use/>; index last updated November 2026;
  read 2026-12-13 in a real browser.
- S25: About CITATION files; GitHub Docs;
  <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-citation-files>;
  no date shown; read 2026-12-13 in a real browser.
- S26: `rfcs/0001-architecture.md`, `rfcs/0008-repository-build-release.md`,
  `rfcs/0010-updates.md`, `apps/desktop/package.json`,
  `tools/ci/src/release.ts` and
  `docs/engineering/tool-evaluations/vite.md`, at commit
  `8a736cdb851d50f85131116272dd92e087df2e30a4990209e1401860038e9ec5`.
- S27: `apps/desktop/package.json` and `apps/desktop/vite.main.config.mts`
  at commit `2b358c5922b6058089da2bf6043481ba13b5f9f14502f671dc27d08086adc60d`.
- S28: Google, [release-please base strategy](https://github.com/googleapis/release-please/blob/v17.11.2/src/strategies/base.ts#L525-L530),
  v17.11.2. Read the source text through the web on 2026-12-15.
- S29: Google, [release-please prerelease strategy](https://github.com/googleapis/release-please/blob/v17.11.2/src/versioning-strategies/prerelease.ts#L226-L234),
  v17.11.2. Read the source text through the web on 2026-12-15.
- S30: `rfcs/README.md` at `aca02cdb` and `c53166dc`, Requirement ID ranges.
- S31: `rfcs/0008-repository-build-release.md` and `rfcs/0010-updates.md`
  at `f8e85e2b`, PR #332.
- S32: `docs/features.json` and `package.json` at `c53166dc`, F-DOC-001,
  F-DOC-005 and the `check` script.
