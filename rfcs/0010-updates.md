---
rfc: "0010"
status: Accepted
accepted_date: "2026-12-09"
accepted_by: D7141-097
created: "2026-12-09"
version: "1.13"
target:
  - v0.1
description: "Isolated desktop auto-updater fetching GitHub Releases and verifying Ed25519-signed update manifests offline."
authors:
  - "mission 7141-37-updates-rfc for session commander 7141 (Claude Code), for the maintainer"
requires:
  - "0000"
  - "0001"
  - "0008"
supersedes: []
superseded_by: []
---

# RFC-0010: Updates

Versions:

- v1.13 (2026-12-29, mission M914e-004-rfcs-0009-to-0012): non-behavioral
  updater reference cleanup (`D1062-001`, `#424`) writes `D7141-085`
  lineage as `replacing D7141-059`, changes the security block declaration
  to `REQ-SEC-300` through `349`, and archives `v1.10` to `-history.md`
  with all update requirement IDs preserved.
- v1.12 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) moves the
  update component diagram (`FIG-0010-01`), signing notes and closed questions
  (`REF-0010-01`, `REF-0010-02`), completed rollout items (`REF-0010-03`) and
  test matrices (`TC-0010-01`, `TC-0010-02`, `TC-0010-03`) to typed
  supplements, archives `v1.0` to `v1.9` in `-history.md` and adds
  `## Supplements` (`D8326-004`, `D8326-010`, `D8326-014`). All 37 requirement
  rows stay unchanged.
- v1.11 (2026-12-21, mission Mb3e6-003-consolidate-rfc0006-0009-0010), by pull
  request (D7141-056); no requirement ID or obligation changed: aligns the
  `viewsesh-update.json` contract with RFC-0008 v1.35 (`REQ-BLD-230`, `#386`)
  and cites the verified synthetic Ed25519 test vector (`EX-0008-01`),
  reconciles key-transition rules (`REQ-UPD-017`, `REQ-SEC-312`, `315`, `#208`)
  and portable-build notify routing, preserves v0.2 channel decisions
  (D65ce-058 `#328`, D65ce-059, D7141-090/100 `#366`), adds a signed-update
  user path and mismatch recovery case, and records implementation and evidence
  status at `3a14a95d` (D2882-019).
- Older versions (v1.0 to v1.10): see
  [version history](../docs/engineering/rfcs/0010-updates-history.md#versions).

## Summary

The desktop app keeps itself up to date from the project's GitHub Releases
(D7141-061). One short-lived update process, the product's only network
client, talks only to GitHub; every file it fetches is checked against an
update manifest signed with the project's one Ed25519 key, kept on the
maintainer's machine (D7141-090), so an update is verified whether or not
its build is signed. No other hosting is needed: no Amazon S3, Azure Blob
or Google Cloud storage.

Which OS meets D7141-061 ("checks for, downloads and installs updates in
the background") when:

- **Windows, v0.1:** Squirrel installs unsigned updates in the background
  if the Smart App Control and local-feed spikes show that they apply and
  start; otherwise Windows gets the notify route until builds are signed
  (D7141-090).
- **macOS, from the first signed build:** Squirrel.Mac installs updates in
  the background from the first Developer ID signed and notarized build,
  in v0.1 if signing lands before its release, else in v0.2; the commander
  is enrolled in the Apple Developer Program (D7141-090). Earlier builds
  get the notify route.
- **Linux, v0.2:** a signed apt repository on GitHub delivers new versions
  with the system's own updates (D7141-090), as Slack's and Spotify's
  Linux packages are delivered; this is not unattended unless the user
  opts in, and v0.1 has the notify route.

The notify route shows the new version with a link to its release page.
The CLI never touches the network. This RFC declares the requirement area
`UPD` (updates), beside the areas of
[RFC-0000](0000-rfc-process.md#requirements).

## Motivation

The commander asked (turn 45, 2026-12-09): "i want updates to be seemless
like on spotify and slack apps.  can we write that into the RFCs now? can
be v 0.1 or 0.2.  do we need other web infrastructure other than github
for that? do we need to host s3 objects or blow or gcp stuff?" D7141-061
records the first part and makes "fetching updates from the project's
GitHub Releases" the one network access the product makes, amending
D7141-024 ([decision log](../docs/decisions.md)).

Before this RFC every RFC kept the product offline:
[RFC-0001](0001-architecture.md) banned network modules and `autoUpdater`
(REQ-SEC-009) and any outbound connection (REQ-SEC-010), and
[RFC-0008](0008-repository-build-release.md) said "No artifact updates itself".
Research [7141-5](../docs/research/7141-5-oss-devops-plan.md) (section 3,
row "Auto-update") left updates out of v0.1 before D7141-061 existed.

His turn-48 answers (2026-12-09) closed v1.2's open questions: he is
enrolled in the Apple Developer Program; on the manifest keys, "just use
the key on my machine, dont worry about offline"; and yes to the signed
apt repository and to Windows' conditional route (D7141-090). He narrowed
the platforms to the latest macOS on Apple silicon, Windows 11, and Ubuntu
26.04 and 24.04 LTS, x64 and arm64 where the OS runs on both ("26 and 24
only, forget 22"; D7141-085, replacing D7141-059). He said agents reach
GitHub "for now" through "the authenticated gh cli or github
connector/mcp", made "easy to move to an agent token later" (D7141-084).

Other decisions this builds on: D7141-012 (unsigned builds; CI ready for
signing), D7141-038 (claims discipline), D7141-062 (the SignPath question
waits until after v0.1), D7141-064 (agents read no credentials), D7141-069
(Electron Forge is the packager; electron-builder is not adopted),
D7141-153 (notarization team API key kept in the commander's login
keychain as `viewsesh-notary`), D7141-156 (macOS signing, notarization,
stapling and manifest signing run in one local command on the commander's
Mac with no Apple secrets in GitHub) and D717a-005 (explicit target
versions on planned items). The facts below were read from official
documentation on 2026-12-09 ("Sources").

Why the check ships in v0.1: a release without an updater can only be
replaced by hand, so every user of such a build must find the next release
alone. Every OS therefore gets at least the notify route in the first
release.

## Requirements

IDs are `REQ-UPD-001` and up, and `REQ-SEC-300` through `349`
([reserved ranges](README.md#requirement-id-ranges)). Every requirement is
for v0.1; Design, "Versions" says what v0.2 adds.

### Checking and settings

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UPD-001 | The desktop app shall look for updates only by reading the signed update manifest of the project's latest GitHub release (Design, "Feed"). [example] |
| REQ-UPD-002 | While updates are on, the app shall check 60 s after it starts and then 24 hours after the previous check while it runs, and never more than once an hour. [example] |
| REQ-UPD-003 | The settings shall offer three update modes, automatic (the default), notify only and off; a change shall take effect without a restart, and a change away from automatic shall delete any update not yet handed to the installer. [example] |
| REQ-UPD-004 | If the environment variable `VIEWSESH_UPDATES` is `off`, or a file named `updates-off` exists in the app's user-data directory, then the app shall make no update check whatever the setting, and the settings view shall show updates as off and name the variable or file. [example] |
| REQ-UPD-005 | On first run, the app shall show, with the notices of RFC-0001 REQ-UI-010, that it checks GitHub for updates, what a check reveals (Design, "What GitHub sees") and how to turn checks off, and shall make no check before that notice has been shown. [example] |
| REQ-UPD-006 | The About view shall show the running version and build hash, the update mode and where it comes from (setting, variable or file), and the time and result of the last check. [example] |

### Installing

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UPD-007 | The app shall take the automatic route only where Design, "Install routes" gives it one for the running build and the mode is automatic, and the notify route otherwise. [example] |
| REQ-UPD-008 | When the automatic route has downloaded and verified an update, the app shall show a non-blocking "Restart to update to `<version>`" control, and shall hand the update to the platform installer only when the user restarts with that control or quits the app while the mode is automatic. [example] |
| REQ-UPD-009 | While a writing job of RFC-0002, "One writer" (an ingest, reparse, export, verification, hand-over, migration or location change), runs or is queued, the app shall not restart to install an update; a restart the user asks for shall wait until that work ends, and the app shall say that it waits. [example] |
| REQ-UPD-010 | When the notify route finds a newer verified version, the app shall show that version with a link to its release page and download no update file. [example] |
| REQ-UPD-011 | If a check, download, verification or install fails, then the app shall keep running without an error dialog, write the outcome to the product log (RFC-0001 REQ-SEC-020, 048 and 049), show it in the About view and try again at the next scheduled check. [example] |
| REQ-UPD-012 | While no network is reachable, every app function other than the update check shall work as it does with updates off. [example] |
| REQ-UPD-013 | When the app starts as a version other than the one it last ran, it shall write the old and the new version and build hash to the product log. [example] |
| REQ-UPD-014 | The CLI shall never check for, download or install updates, under plain Node or in the packaged `--cli` mode. [example] |
| REQ-UPD-015 | Dev and test builds shall have updates off, except a test build given a test feed (REQ-SEC-303). [example] |
| REQ-UPD-019 | If a download stops before it completes, then the next check shall continue it from the bytes already written, where the server accepts range requests, and shall discard a partial file older than 7 days. [example] |
| REQ-UPD-020 | When a release candidate checks for updates, the app shall use the same latest-release feed as stable and offer the corresponding general release once it is latest and passes the existing manifest and route checks (REQ-SEC-305, RFC-0021 REQ-DEV-022). [example] [environment] |

### Publishing

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UPD-016 | Each release shall publish, as assets of its GitHub release, the update manifest, its signature file and every file the manifest names. [example] |
| REQ-UPD-017 | If a manifest entry's size or SHA-256 differs from the asset it names or from `SHA256SUMS` (RFC-0004 REQ-SEC-153), or the signature file lacks a valid signature by each key that REQ-SEC-312 requires or holds a signature by any other key, then the release workflow shall fail before publishing. [example] |
| REQ-UPD-018 | Each release's notes shall state, for each artifact, whether installs of it reach the next release by the automatic or the notify route, how to reinstall the previous release, and whether this release raises the library's schema version, so that the previous release cannot open a library it has migrated (RFC-0002 REQ-STO-027 and 046 to 048). [example] |

### Security

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-300 | Only the update process (Design, "Process") shall open network connections; it shall hold no library handle and receive from the main process only the running version, platform, architecture, install route, highest verified version under the build's key and its download directory. [example] |
| REQ-SEC-301 | The update process shall connect only by HTTPS on port 443 to `github.com` and `release-assets.githubusercontent.com`, matched exactly against the parsed URL's host in lower-case ASCII, follow at most 5 redirects, each to one of those hosts, and refuse any other host, reporting it to the main process only as its SHA-256. [property] |
| REQ-SEC-302 | Each update request shall be a GET with no body that sends only the headers `Host`, `User-Agent: viewsesh-updater`, `Accept: */*` and, for a resumed download, `Range`, and shall carry no library, transcript, path, locale or usage data. [example] |
| REQ-SEC-303 | Release builds shall take the feed's repository from a build-time constant and ignore any environment variable, argument or setting that names another feed; only test builds shall accept a test feed URL. [example] |
| REQ-SEC-304 | The app shall parse a manifest only if it is at most 64 KiB, its signature file at most 4 KiB, and one of the signature file's Ed25519 signatures over the manifest's exact bytes verifies against a public key embedded in the build. [example] |
| REQ-SEC-305 | The app shall reject a manifest whose repository or tag differs from the build's repository and the tag it read, whose version is not a SemVer 2.0.0 version greater than both the running version and the highest version it verified before under the key it embeds, or, on the automatic route, that has no entry for the running platform, architecture and route. [property] |
| REQ-SEC-306 | The update process shall accept a downloaded file only if its size and SHA-256 equal its signed manifest entry, shall stop reading at the declared size, and shall delete a file that fails. [property] |
| REQ-SEC-307 | Superseded by REQ-SEC-316 (v1.7). Update files shall be written only in an `updates` directory under the app's user-data directory, owner-only as RFC-0002 REQ-SEC-061, opened without following links, under names that match `[A-Za-z0-9][A-Za-z0-9._-]{0,127}`; at start, the app shall delete the files of updates that failed or are installed. [property] |
| REQ-SEC-316 | Update files shall be written only in an `updates` directory under the cache role of [RFC-0013](0013-application-files-and-logging.md) ("Locations"), with the permissions of RFC-0002 REQ-SEC-061 and 094, opened without following links, under names that match `[A-Za-z0-9][A-Za-z0-9._-]{0,127}`; at start, the app shall delete the files of updates that failed or are installed. [property] |
| REQ-SEC-308 | The automatic route shall give the platform installer only files that passed REQ-SEC-306, by local path, and never a network URL. [example] |
| REQ-SEC-309 | Only the update process's network module shall import an HTTP client, and only the main process's install module shall import Electron `autoUpdater`; a lint rule shall fail any other import. [example] |
| REQ-SEC-310 | The notify route shall open only `https://github.com/<repository>/releases/tag/v<version>`, built from the build's repository constant and a version that passed REQ-SEC-305, and only when the user clicks it. [example] |
| REQ-SEC-311 | Manifests shall be signed only on the maintainer's machine, with private keys that never reach GitHub, CI, the repository, a log or an artifact. [example] |
| REQ-SEC-312 | Release builds shall embed exactly one public key for update manifests, the newest in the committed key record (Design, "Signing keys"), and each manifest shall be signed by the key its own release embeds and by every key that a release published in the 12 months before it embeds, except a key the key record marks lost. [example] |
| REQ-SEC-313 | The update process shall drop a connection that receives nothing for 30 s and end a check whose manifest phase lasts more than 120 s, reporting each as a failed check (REQ-UPD-011). [example] |
| REQ-SEC-314 | The update process shall make its requests outside every Electron session and resolve host names only through the operating system's resolver, never by DNS-over-HTTPS. [example] |
| REQ-SEC-315 | If a release embeds a key other than the key the previous release embeds, then the release workflow shall fail unless that previous key signs the release's manifest or the key record marks it lost; when it does not fail, it shall name the key change in the job summary that the maintainer reads before approving the `release` deployment (RFC-0008 REQ-BLD-064) and in the release notes. [example] |

## Design

### Hosting: GitHub only

The answer to "do we need other web infrastructure other than github":
no. A release's assets serve every OS:

- GitHub Releases takes up to 1000 assets per release, each under 2 GiB,
  with "no limit on the total size of a release, nor bandwidth usage"
  (S1).
- The latest release is "the most recent non-prerelease, non-draft
  release, sorted by the created_at attribute", and a newly published
  release becomes latest by default (S25), so the feed needs no server.
  The release workflow sets `make_latest` explicitly, so a backport never
  becomes latest.
- A download from `github.com` is redirected to
  `release-assets.githubusercontent.com` with a short-lived signed URL
  (S3, tested with headers only), so the app talks to those two hosts.
- The GitHub REST API is not used: unauthenticated callers get 60
  requests per hour per IP address (S4), which users behind one NAT
  would share.

Electron's documentation names Amazon S3 only as an example of static storage
for its own feed files (S5); those files can be release assets as well. Not
needed: update.electronjs.org, which adds a host besides GitHub and logs an
unsalted hash of each client's IP address (S6), and any cloud bucket. Signing
services (below) are not hosting, and the v0.2 apt repository stays on GitHub
(Design, "Linux in v0.2").

### Install routes

| Build | v0.1 | Automatic when |
| ----- | ---- | -------------- |
| Windows, Squirrel.Windows installer (x64, arm64) | automatic, unsigned, if the Smart App Control and local-feed spikes pass; notify otherwise | in v0.1 if the spikes pass, else once builds are signed |
| macOS `.dmg` or `.zip` install (arm64) | automatic if v0.1 is Developer ID signed and notarized; notify otherwise | from the first Developer ID signed and notarized build (D7141-090, D7141-156, RFC-0008 REQ-BLD-118, 120, 121, 124, 125, 127); Squirrel.Mac then applies the verified zip |
| Linux `.deb` | notify | never by the app; v0.2 delivers through the signed apt repository and the system's package manager ("Linux in v0.2") |
| Any `.zip` run in place (Windows, Linux) | notify | never: a portable copy is the user's to replace |

The app learns its route from how it was installed: Squirrel's install layout on
Windows, and the package manager's record on Linux (the REQ-UPD-007 unit tests
over install layouts check each). Portable `.zip` builds on Windows and Linux,
unsigned macOS builds, and macOS locations Squirrel.Mac cannot update from stay
on the notify route (REQ-UPD-007, 010), downloading no installer files and
leaving replacement to the user. On macOS it reads a build-time constant that
`release.yml` Stage 1 sets from the committed `.github/release-config.json` at
the release tag (`"macosSigned": true`) only for a release artifact built for
local Developer ID signing, notarization and stapling by `npm run release:sign`
and verified by Stage 2 against that same committed flag before publishing
(RFC-0008 REQ-BLD-120, 121, 127; D7141-156); the ad hoc signature every
unsigned Apple silicon build gets (RFC-0008, "Builds") does not count. If the
Squirrel.Mac spike finds a location it cannot update from (a mounted `.dmg`, a
translocated path), the macOS route also checks the app's location at run time.

- **Windows.** Electron's `autoUpdater` uses Squirrel.Windows for
  installers made by Forge's Squirrel maker (S7), which installs per user
  in `%LocalAppData%` with no UAC prompt and updates in the background
  (S8). Squirrel checks only each package's SHA1 against its `RELEASES`
  file (S8), so the signed manifest is the real check. Microsoft: unsigned
  files "must build reputation anew with every update", and Smart App
  Control "will block execution of unsigned files unless the file has a
  positive reputation", for "all executable files, not just those
  downloaded from the Internet" (S9). Squirrel has "no built-in support
  for rolling back" (S8). So an unsigned update could install and then be
  blocked from starting; the automatic route waits for a spike on
  Windows 11 with Smart App Control on and in evaluation mode.
- **macOS.** "Your application must be signed for automatic updates on
  macOS", a requirement of Squirrel.Mac (S7), and Developer ID software
  must be notarized (S10). An unsigned app opens only after the user
  clicks "Open Anyway" in Privacy & Security (S11); whether that exception
  survives an app that replaced its own bundle is not documented, so an
  unsigned build does not try. The commander is enrolled in the Apple
  Developer Program (D7141-090) and keeps his Developer ID identity and
  App Store Connect team API key (`viewsesh-notary`) in his login
  keychain (D7141-153), so one local command on his Mac
  (`npm run release:sign -- <tag>`, RFC-0008 REQ-BLD-118, 122 to 126)
  signs, notarizes, staples and verifies macOS release builds alongside
  the update manifest, keeping every Apple credential out of GitHub
  secrets (RFC-0008 REQ-BLD-119; D7141-156); agents never create, read or
  hold them (D7141-064). Stage 2 of `release.yml` verifies the signature,
  pinned Team ID, notarization, staple and `app.asar` on `xcode-27`
  before publishing (REQ-BLD-121, 127). The first signed build starts the
  automatic route: v0.1 if local signing lands before that release, else
  v0.2. Changing the Apple Developer Team ID later (noting D7141-090's
  org-name remark) breaks Squirrel.Mac's Designated Requirement
  continuity across installed macOS builds and requires a one-time manual
  reinstall. Because no Apple signing credential lives in GitHub, a
  stolen GitHub token cannot produce a Developer ID signed macOS
  artifact; the signing boundary is the maintainer's Mac, which holds
  both the Apple credentials and the update-manifest key (RFC-0004 T13,
  T16, T21).
- **Linux.** Electron has no built-in updater on Linux and recommends the
  distribution's package manager (S7); Slack and Spotify ship Linux
  updates through apt or rpm repositories and snaps, not self-update
  (S12). A `.deb` installed system-wide would need a root prompt for every
  self-update. Ubuntu 26.04 and 24.04 LTS are the only supported Linux
  (D7141-085), so no `.rpm` is built.

### Feed

Each release carries these assets (REQ-UPD-016), named so that x64 and
arm64 never collide:

- `viewsesh-update.json`, the manifest, and `viewsesh-update.json.sig`,
  one line per signature: `ed25519 <key id> <base64 signature>` over the
  manifest's exact bytes, the key ID being the first 16 hex characters of
  the SHA-256 of the raw public key.
- Windows: each architecture's Squirrel full package and `RELEASES` file,
  renamed with the architecture; both are manifest entries.
- macOS: the arm64 update `.zip` (already a release artifact; macOS runs
  only on Apple silicon, D7141-085).

```json
{
  "v": 1,
  "repository": "nobul-tech/viewsesh",
  "version": "0.1.1",
  "tag": "v0.1.1",
  "build_hash": "<64 hex>",
  "key": "<16 hex: the ID of the key this release's build embeds>",
  "files": [
    {"platform": "win32", "arch": "x64", "route": "squirrel-windows",
     "role": "package", "asset": "viewsesh-0.1.1-win32-x64-full.nupkg",
     "local_name": "viewsesh-0.1.1-full.nupkg",
     "size": "123456789", "sha256": "<64 hex>"},
    {"platform": "win32", "arch": "x64", "route": "squirrel-windows",
     "role": "releases", "asset": "RELEASES-win32-x64",
     "local_name": "RELEASES", "size": "92", "sha256": "<64 hex>"}
  ]
}
```

A check reads one tag, so a manifest and a signature always come from the
same release; two reads of `/releases/latest/download/<asset>` (S2) could
straddle a release published between them:

1. `https://github.com/<repository>/releases/latest`, without following
   its redirect: the `Location` names the latest release's tag, as
   electron-updater's GitHub provider reads it (S20); the tag must match
   `v<SemVer 2.0.0 version>`.
2. The manifest and signature file from
   `https://github.com/<repository>/releases/download/<tag>/`.
3. On the automatic route, each file from the same directory.

Every URL is built from constants and verified values, never from manifest
text (REQ-SEC-303, 305); `local_name` must match REQ-SEC-316's pattern
before it names a file. `key` serves the release workflow (REQ-SEC-312,
315); the app does not act on it. Prereleases and drafts are never latest
(S25), so v0.1 has one channel.

This `files`-array schema is the sole canonical wire format for
`viewsesh-update.json` across both the release producer
(`tools/ci/src/release.ts`, `npm run release:sign`,
[RFC-0008, "Canonical update manifest contract (#386)"](0008-repository-build-release.md#canonical-update-manifest-contract-386),
REQ-BLD-230) and the desktop updater (`apps/desktop/src/updates/verify.ts`,
REQ-SEC-304, 305, `#386`): UTF-8 without BOM, LF endings, 2-space indentation,
one trailing LF, fixed top-level and entry key order, entries sorted ascending
by `(platform, arch, route, role, asset)` with unique `asset` and
`(platform, arch, route, role)` tuples, and rejection of any legacy
`assets`-map JSON. Both paths verify `viewsesh-update.json.sig` over the exact
raw manifest bytes against the shared public synthetic Ed25519 test vector in
[RFC-0008 examples, EX-0008-01](../docs/engineering/rfcs/0008-repository-build-release-examples.md#ex-0008-01)
(`key` ID `fe812c12f3ab4ce6`, 1,172-byte manifest, SHA-256
`64b5e981e0702ba80e1362ea1b3d5960f32318c8b7813ff0947dcccd9eb26cbc`, P11).

A user installs a candidate by hand. Its `-rc.N` tag stays off the stable
feed ([RFC-0021](0021-developer-experience-and-releases.md#release-channels),
REQ-DEV-020, `#327`). Under REQ-UPD-020 the candidate follows that feed, where
`X.Y.Z` outranks `X.Y.Z-rc.N` (REQ-DEV-022). The highest verified version
still applies. A failed verification follows REQ-UPD-011.

### Process

See [FIG-0010-01](../docs/engineering/rfcs/0010-updates-diagrams.md#fig-0010-01)
for the main-process and update-process (short-lived Electron `utilityProcess`)
component diagram.

1. The scheduler starts the update process with the version, platform,
   architecture, route, highest verified version under the build's key
   and download directory (REQ-SEC-300).
2. The update process reads the tag, the manifest and its signatures,
   verifies them, and on the automatic route downloads and verifies each
   file into `updates/<version>/` (REQ-SEC-316), continuing a partial
   download (REQ-UPD-019).
3. It reports the result, refused hosts as hashes, and exits; the main
   process writes the product log (RFC-0001 REQ-SEC-020, 048 and 049) and
   records the highest verified version, keyed by the key ID of the
   build's key, in `update-state.json` in the user-data directory
   (RFC-0013's config role), written through RFC-0013's file helper
   (REQ-PTH-020).
4. The app shows the restart control (REQ-UPD-008) or the notify notice
   (REQ-UPD-010). Only on a restart with the control, or a quit in
   automatic mode, does the install module point `autoUpdater` at the
   local directory (REQ-SEC-308); Squirrel then copies, never downloads,
   and applies the update at the next start (S7). Turning updates off
   before that deletes the files (REQ-UPD-003), so a lab that pins a
   version keeps it.

The update process is the one exception to RFC-0001 REQ-SEC-032's startup
replacement of network globals. Its requests run outside every Electron session,
so RFC-0001 REQ-SEC-003's request blocking, which applies to sessions, stays as
it is. Its host names resolve with DNS-over-HTTPS off (REQ-SEC-314), since
Electron's resolver tries it first by default (S26). Its exit is a finished or
failed check, never a `process-exit` custody entry. It never runs in `--cli`
mode (REQ-UPD-014). On Windows the app makes no check during Squirrel's first
run, when Squirrel holds a lock on the app (S7).

A system proxy, or an interception certificate the user's OS trusts, can
see and block update traffic but cannot forge an update: the signature and
hashes are checked after TLS.

### Verification beyond TLS

TLS proves only that the bytes came from GitHub. With unsigned builds
(D7141-012) no OS signature check guards an update on Windows. The
`release` environment does not protect a key held as its secret: its
required reviewer is the maintainer, pull requests need no approval
(D7141-062), and a stolen maintainer token can approve a deployment
through the API. RFC-0008 REQ-BLD-116 (superseding REQ-BLD-073 per
D717a-002) enforces release controls server-side through rulesets, the
protected `release` environment and least-privilege identity/token RBAC
rather than harness deny rules; until agents move to a scoped token of
their own (D7141-084), they reach GitHub through the maintainer's
authenticated `gh` CLI, connector or MCP server and act with his GitHub
rights. Both the manifest private key (REQ-SEC-311) and the macOS
Developer ID and `viewsesh-notary` credentials (D7141-153, D7141-156,
RFC-0008 REQ-BLD-119) therefore stay on the maintainer's Mac: Stage 1 of
`release.yml` builds the unsigned draft release and its initial manifest,
the maintainer runs `npm run release:sign -- <tag>` locally to sign,
notarize, staple and verify the macOS artifact(s), update `SHA256SUMS`
and `viewsesh-update.json` and sign and verify `viewsesh-update.json.sig`
locally before uploading the signed macOS artifact(s) and metadata
together (RFC-0008 REQ-BLD-118, 122 to 126), and Stage 2 verifies Stage 1
attestations, the macOS signature, notarization, staple, `app.asar` and
manifest signatures before publishing (RFC-0008 REQ-BLD-121, 127,
REQ-UPD-017). A stolen GitHub token, or an agent acting with the
maintainer's GitHub rights, can publish a release, but can neither sign a
manifest that an installed build accepts nor produce a Developer ID signed
macOS artifact.

- Order: size bounds, signatures, parse, repository and tag, version,
  entry, then each file's size and SHA-256 (REQ-SEC-304 to 306). Nothing
  is parsed before a signature verifies.
- Downgrade and replay: a manifest older than the running version, or than the
  highest version the app verified before under its key, is rejected
  (REQ-SEC-305). An older manifest that is still newer than the running version
  passes, if an attacker controls what GitHub serves; the app then installs a
  genuine, signed but not latest release.
- Freeze: a server that keeps serving an old manifest stops updates
  without an error; RFC-0001 REQ-UI-039's notice for a build older than
  90 days is the backstop.
- Swap after publication: immutable releases lock a release's assets and
  tag (S13; RFC-0008 `.github/settings.json`).
- Artifact attestations (RFC-0004 REQ-SEC-153) stay the user's manual
  check; GitHub documents only `gh` as their verifier (S14), so the app
  does not verify them in v0.1.

### Signing keys

Ed25519 through `node:crypto`, with no dependency: signing and verifying
work in Node 26.3.1 (probes, 2026-12-09: a 64-byte signature verifies and
a changed message fails; a private key exported as PKCS#8 PEM and read
back signs the same way). A `tools/` script signs a manifest. It makes no
network call and needs no GitHub credential, so moving agents to a token
of their own later (D7141-084) leaves it unchanged; `npm run release:sign
-- <tag>` invokes this local signing step after signing macOS artifacts
and uploads `viewsesh-update.json.sig` alongside the signed macOS
artifact(s) and updated metadata with the maintainer's authenticated `gh`
CLI (RFC-0008 REQ-BLD-122; D7141-156), while the manifest-signing script
also remains runnable standalone.

One key (D7141-090): the maintainer generates it on his own machine and
keeps the private key there, with no offline second key, in a PKCS#8 PEM
file named `*.pem` outside every repository. The agent settings and hooks
across supported harnesses deny that name to agents' file tools (RFC-0004
REQ-SEC-155 and REQ-SEC-164; D717a-003), but not to every shell command
or script, the residual risk of RFC-0004 T16
([credential deny rules](../docs/engineering/credential-deny-rules.md),
"What it does not stop"). Agents never create, read or hold it
(D7141-064; Microsoft: "Don't let an AI agent create, export, or commit
release certificates or signing credentials", S15).

The committed key record, `apps/desktop/src/main/update-keys.json` (a
tier-3 path, RFC-0008 "Code owners"), lists every manifest key: its key
ID, its public key and a `lost` mark. Only the maintainer changes it, in a
commit he makes himself. Each release build embeds the newest key, and
each manifest names that key's ID (`key`, "Feed"), so the release
workflow learns from the past 12 months' published manifests which keys
REQ-SEC-312 requires. A release whose key changed fails unless the old
key signs it or is marked lost, and the maintainer sees the change before
he approves the release (REQ-SEC-315). The app keeps its highest verified
version per key ID (REQ-SEC-305), so a build that embeds a new key starts
with no mark.

- **Lost key.** No installed build can verify a manifest signed by a new
  key. The maintainer marks the key lost in the record, so the next
  release, which embeds the new key, publishes with the new key's
  signature alone (REQ-SEC-312), and its notes say what happened. Each
  install keeps its version: its checks fail in About (REQ-UPD-011),
  REQ-UI-039's notice appears 90 days after its build date, and the user
  installs that release by hand from its release page. A merged change
  that marks the key lost and adds another key passes REQ-SEC-315 only
  with the maintainer's approval of that release; installed builds still
  reject its manifest, but a user who installs it by hand trusts its key
  (RFC-0004 T21).
- **Stolen key.** Whoever holds it and can also publish a release (a
  stolen token, RFC-0004 T13) can sign an update that every install
  accepts, with any version, which raises each install's highest verified
  version. The maintainer then rotates; until an install has updated past
  the rotating release, the stolen key still verifies there (RFC-0004
  T21). An install whose mark the attacker raised above the rotating
  release recovers when the user installs a release with the new key by
  hand, since that build's mark starts empty.
- **Rotation.** A release that embeds a new key has its manifest signed by
  the old key and the new one, and each later manifest carries the old
  key's signature until 12 months after the last release that embedded it
  (REQ-SEC-312), so a build that skipped releases still verifies. A build
  older than that falls back to REQ-UI-039's notice. Together, REQ-UPD-017,
  REQ-SEC-312 and REQ-SEC-315 reject any missing required signature, any extra
  unknown signature and any unmarked key transition before publication; before
  the first v0.1 release, the maintainer replaces the placeholder key in
  `apps/desktop/src/main/update-keys.json` with the production key (`#208`).

### What GitHub sees

Each check reveals to GitHub the machine's IP address, the time, and
that a copy of viewsesh is checking. A download also reveals the new
version, platform, architecture and install route, through the asset
name. The running version, the library, paths, the locale and usage are
never sent (REQ-SEC-302). How long GitHub keeps request logs is governed
by its privacy statement (not read for this RFC). [PRIVACY.md](../PRIVACY.md)
and the first-run notice say this (REQ-UPD-005).

### Offline and failures

- No network: the check fails quietly, is logged and shown in About,
  and runs again at the next scheduled time (REQ-UPD-011, 012).
- A stopped download continues at the next check from the bytes written,
  through range requests on a freshly redirected URL (REQ-UPD-019); the
  hash is checked only on the complete file. A slow link therefore
  finishes over several checks instead of restarting every day.
- An update that installs but will not start (Smart App Control, a bad
  build): Squirrel cannot roll back (S8); the release notes say how to
  reinstall the previous release (REQ-UPD-018).
- Updates off: the app behaves exactly as RFC-0001 specifies offline,
  including the 90-day notice (REQ-UI-039). The file switch of
  REQ-UPD-004 serves launches that do not pass environment variables,
  such as a click in Finder or the Start menu.

### Updates and evidence work

An update changes the tool between acquisitions. RFC-0002 records the
viewsesh version and build hash in every acquisition, reparse and custody
entry, so each record stays attributable to the build that read it. A new
version migrates the library's schema only after the user confirms, and
logs each step (RFC-0002 REQ-STO-026, 043 and 044, REQ-PRV-037); a newer
adapter re-parses stored versions only when the user asks, beside the old
records (REQ-PRV-063). An update never restarts the app during evidence
work (REQ-UPD-009). A lab that must keep one version for a matter turns
updates off (REQ-UPD-003, 004), which also discards a downloaded update.

### Signing needs and costs

Published signing costs, account requirements and vendor notes (2026-12-09)
live in
[REF-0010-01](../docs/engineering/rfcs/0010-updates-reference.md#ref-0010-01).

### Versions

| OS | v0.1 | v0.2 |
| ---- | ------ | ------ |
| Windows (Squirrel) | automatic if the spikes pass, else notify | automatic if the spikes passed or builds are signed (SignPath or Artifact Signing, decided after v0.1), else notify |
| macOS (arm64) | automatic if v0.1 is Developer ID signed and notarized, else notify | automatic from the first signed and notarized build |
| Linux (`.deb`) | notify | the signed apt repository, through the system's updater |
| Portable `.zip` | notify | notify |

The v0.2 plan retains delta packages and in-app attestation checks, each
by its own amendment (D717a-005). The beta installs beside stable with its
own product name, application ID, user data and library (D65ce-058,
RFC-0021 REQ-DEV-024, `#328`). Its v0.2 amendment will specify discovery.
D65ce-059 removes staged rollouts from the plan.

### User path and recovery case

- **User path — Background signed update on an automatic route.**
  - *Platform and version:* macOS (Apple silicon, Developer ID signed and
    notarized build) and Windows 11 (x64/arm64 Squirrel install where the
    spikes pass); v0.1.
  - *Flow:* After the first-run notice (REQ-UPD-005), the scheduler waits 60 s
    after startup and 24 h between checks (REQ-UPD-002) and launches the
    isolated update `utilityProcess` with running version, platform,
    architecture, route, highest verified version under the embedded key and
    cache directory (REQ-SEC-300). The update process reads the latest tag from
    `github.com` (REQ-SEC-301, 302, 314), fetches `viewsesh-update.json` and
    `viewsesh-update.json.sig` under size bounds, verifies the Ed25519
    signature over the exact raw bytes against the single embedded key before
    parsing (REQ-SEC-304, 312, RFC-0008 REQ-BLD-230), checks repository, tag,
    SemVer progression and matching `files` entry (REQ-SEC-305), downloads
    each asset into RFC-0013's cache `updates/<version>/` (resuming partials
    up to 7 days old, REQ-UPD-019), verifies exact byte size and SHA-256
    (REQ-SEC-306, 316), records the high-water mark in `update-state.json` and
    exits. The app shows a non-blocking "Restart to update to `<version>`"
    control (REQ-UPD-008); when the user restarts or quits in automatic mode,
    active or queued writing jobs finish first while the app states that it
    waits (REQ-UPD-009, D65ce-010), and the install module hands the verified
    local directory to `autoUpdater` (REQ-SEC-308, 309). On next launch, the
    updated build logs old and new versions and build hashes (REQ-UPD-013).
  - *Requirement IDs and test layer:* REQ-UPD-001 to 003, 005, 007 to 009,
    013, 019 and REQ-SEC-300 to 306, 308, 309, 312, 314, 316; unit and property
    tests, cross-reader `EX-0008-01` interoperability test, OS-level network
    accounting and platform E2E ([Test plan](#test-plan)).
  - *Remaining owner:* `#386` (canonical manifest alignment), `#208`
    (production key) and `#204`/`#205`/`#290` (per-OS E2E and network proof).
- **Recovery case — Manifest signature or SHA-256 mismatch with notify
  fallback.**
  - *Platform and version:* All v0.1 desktop platforms (macOS Apple silicon,
    Windows 11, Ubuntu 26.04 and 24.04 LTS).
  - *Flow and recovery:* When `viewsesh-update.json.sig` fails Ed25519
    verification against the embedded key (such as after a lost-key rotation or
    tampered manifest, REQ-SEC-304, 312), or a downloaded file fails its signed
    size or SHA-256 check (REQ-SEC-306), the update process deletes the invalid
    file immediately, hands zero files to the installer (REQ-SEC-308) and
    reports failure. The app keeps running without a blocking dialog, writes a
    product log line, shows the result in the About view and retries at the
    next scheduled check (REQ-UPD-006, 011, 012). For persistent mismatch or a
    lost key, the About view and 90-day build-age notice (RFC-0001 REQ-UI-039)
    direct the user to the verified GitHub Releases page (the notify/manual
    route, REQ-UPD-010, REQ-SEC-310) to inspect release notes for key-change or
    schema-migration warnings (REQ-UPD-018, REQ-SEC-315) and reinstall by hand;
    on startup the app removes leftover failed files from the cache directory
    (REQ-SEC-316).
  - *Requirement IDs and test layer:* REQ-UPD-006, 010, 011, 012, 018 and
    REQ-SEC-304, 306, 308, 310, 312, 315, 316; property tests over tampered
    manifests and downloads, fault-injection tests and key-rotation unit tests
    ([Test plan](#test-plan)).
  - *Remaining owner:* `#386`, `#208`, `#312`, `#204` and `#205`.

### Linux in v0.2

The commander chose a signed apt repository (D7141-090), for Ubuntu 26.04
and 24.04 LTS (D7141-085), hosted on GitHub: its index on GitHub Pages,
and its packages on Pages or as release assets. A package's index entry
names its path "relative to the base directory of the repository" (S27),
so an index on Pages reaches release assets only if Pages redirects those
paths to them, which is unknown; if it cannot, the packages live on Pages
within its 1 GB size and 100 GB a month soft bandwidth limits (S18). The
v0.2 spike settles which. Updates then arrive with the user's system
updates, as Slack's and Spotify's do (S12), but not unattended: Ubuntu's
unattended-upgrades ignores third-party repositories unless the user adds
them (S23). v0.2's own change to this RFC specifies the repository and its
signing key (D7141-100, `#366`).

### Changes other documents need

All companion document changes for `RFC-0010` through 2026-12-21 have landed;
see [REF-0010-03](../docs/engineering/rfcs/0010-updates-rollout.md#ref-0010-03).

## Alternatives

- update.electronjs.org with update-electron-app: rejected; a third host
  that logs an unsalted SHA-256 of each client's IP (S6), no Linux, and
  Squirrel fetches from the main process, outside the update process.
- electron-updater: rejected; Electron Forge is the packager and
  electron-builder is not adopted (D7141-069), and electron-updater's
  documentation says auto update is "only available when using
  electron-builder as your primary build tool" (S20). Its v26 also installs
  unsigned Windows updates without verifying them; v27 adds signed
  manifests but is a pre-release (S20).
- Amazon S3, Azure Blob or Google Cloud Storage for feed files: rejected; GitHub
  Releases serves them with no bandwidth limit (S1).
- The GitHub REST API for checks: rejected; 60 unauthenticated requests
  an hour per IP (S4).
- TLS alone, without a signed manifest: rejected; unsigned builds leave
  no other check against a release published with a stolen token.
- The signing key as a `release` environment secret: rejected; a stolen
  maintainer token can approve the deployment that uses it (Design,
  "Verification beyond TLS").
- A current key and an offline next key (v1.2): dropped by D7141-090; one
  key on the maintainer's machine, and the 12-month rule of REQ-SEC-312
  for a planned rotation.
- In-app verification of GitHub artifact attestations: planned for v0.2
  (D717a-005); it needs a Sigstore verifier and trusted-root updates, and
  GitHub documents only `gh` (S14).
- Self-replacing an unsigned macOS app: rejected; Gatekeeper "tracks the
  provenance of files written by downloaded software" (S11), and whether
  the "Open Anyway" exception survives is undocumented.
- AppImage self-update on Linux: rejected; Forge has no AppImage maker,
  AppImages built by electron-builder "cannot be updated using the usual
  tools", running one may need `libfuse2` (`libfuse2t64` on 24.04), and
  the AppImage project asks for consent before every version check (S21).
- A snap: rejected; a strictly confined snap's `home` interface reaches
  only "non-hidden files" (S22), so `~/.claude` could not be ingested, and
  the classic confinement that could needs store approval (the Snap Store
  itself is free and refreshes four times a day, S24).
- `pkexec` installs of `.deb` updates: rejected; a root prompt
  for every update is not seamless.
- Restarting without asking: rejected; a restart could interrupt
  evidence work.

## Security and privacy

The update process is the product's only network client, and an untrusted
server or network sits on the other side of it: responses are bounded,
manifests are verified before parsing, every file is checked against the
signed manifest, hosts are fixed, and the process holds no library handle
and no transcript data. RFC-0004 maps these requirements to its threats
[T3 and T21 to T23](0004-threat-model.md#threats): a forged, replayed,
downgraded or swapped update; an update check that leaks data or tracks
users; and an update that interrupts evidence work, stalls the app or
leaves it unable to start, each with its residual risk.

The CLI stays offline. With updates off the app is exactly as offline as
RFC-0001 specifies. Update files live under RFC-0013's cache role, never in
the library, so no evidence store holds downloaded code (REQ-SEC-316).

## Test plan

Verification cases, pre-route spikes and `3a14a95d` evidence status for
`RFC-0010` live in
[TC-0010-01](../docs/engineering/rfcs/0010-updates-test-plan.md#tc-0010-01),
[TC-0010-02](../docs/engineering/rfcs/0010-updates-test-plan.md#tc-0010-02)
and
[TC-0010-03](../docs/engineering/rfcs/0010-updates-test-plan.md#tc-0010-03)
(`D8326-010`).

## Unresolved questions

Closed `v1.2` and `v1.3` questions (`D7141-090`, `D7141-100`): archived in
[REF-0010-02](../docs/engineering/rfcs/0010-updates-reference.md#ref-0010-02).

- Squirrel.Windows has had no release since 2.0.1 in 2020 and asks for
  maintainers (S8). Suggested answer: accept it for v0.1, the only
  Forge-supported Windows installer that updates unsigned; revisit MSIX,
  which needs signing, with the Windows signing decision.
- Should updates default to automatic? Suggested answer: yes, as
  D7141-061 asks, with the first-run notice and the off switches; the
  AppImage project's advice to ask before checking (S21) does not bind a
  non-AppImage build.
- What if GitHub moves release assets to another host? Suggested answer:
  checks fail visibly in About, REQ-UI-039 still warns after 90 days, and
  a patch release, installed by hand, widens REQ-SEC-301.

## Supplements

- [Diagrams](../docs/engineering/rfcs/0010-updates-diagrams.md) (`FIG-0010-01`):
  main-process and update-process component diagram.
- [Reference](../docs/engineering/rfcs/0010-updates-reference.md) (`REF-0010-01`,
  `REF-0010-02`): published signing costs, vendor notes and closed `v1.2`–`v1.3`
  question record.
- [Rollout](../docs/engineering/rfcs/0010-updates-rollout.md) (`REF-0010-03`):
  completed companion document changes through 2026-12-21.
- [Test plan](../docs/engineering/rfcs/0010-updates-test-plan.md)
  (`TC-0010-01`, `TC-0010-02`, `TC-0010-03`): verification matrix, spikes and
  `3a14a95d` evidence status.
- [Version history](../docs/engineering/rfcs/0010-updates-history.md)
  (`v1.0` to `v1.10`): archived `RFC-0010` changelog prior to `v1.11`.

## Sources

Read on 2026-12-09, with the chrome-devtools MCP unless an entry names another
method: S18 and S22 by mission 7141-37; S25 and S26 by its design reviewer
224f-3; the rest by its delegates 224f-1 and 224f-2, whose records stay in the
mission's scratch directory (not committed). 7141-37 re-read the quotes it
relies on from S7, S9, S25 and S26.

- S1: <https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases>
- S2: <https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases>
- S3: `curl -sI` on
  `https://github.com/electron/electron/releases/latest/download/SHASUMS256.txt`
  and its redirect, headers only: two 302 responses, ending at
  `release-assets.githubusercontent.com`
- S4: <https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api>
- S5: <https://www.electronjs.org/docs/latest/tutorial/updates>
- S6: <https://github.com/electron/update.electronjs.org> and its
  `src/updates.ts` on `main` (request logging with `hashIp`)
- S7: <https://www.electronjs.org/docs/latest/api/auto-updater>
- S8: <https://github.com/Squirrel/Squirrel.Windows> and its
  `docs/using/install-process.md`, `update-process.md`;
  `gh api repos/Squirrel/Squirrel.Windows` (last push 2024-07-24, latest
  release 2.0.1 of 2020-09-27)
- S9: <https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation>
- S10: <https://developer.apple.com/programs/enroll/> and
  <https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution>
- S11: <https://support.apple.com/en-us/102445> and
  <https://support.apple.com/guide/security/gatekeeper-and-runtime-protection-sec5599b66df/web>
- S12: <https://slack.com/help/articles/360048367814-Update-the-Slack-desktop-app>,
  <https://slack.com/help/articles/212924728-Download-Slack-for-Linux--beta->
  and <https://www.spotify.com/us/download/linux/>
- S13: <https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases>
- S14: <https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/verify-attestations-offline>
- S15: <https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options>
  and <https://azure.microsoft.com/en-us/pricing/details/artifact-signing/>
- S16: <https://signpath.org/> and <https://signpath.org/terms>
- S17: <https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart>
- S18: <https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits>
- S19: <https://www.electronjs.org/docs/latest/tutorial/code-signing>
- S20: <https://www.electron.build/v26/docs/features/electron-forge/>,
  <https://www.electron.build/v26/docs/features/auto-update/>,
  <https://www.electron.build/docs/migration/v27-build-changes/>, and
  electron-updater's `GitHubProvider.ts` on `master` (the latest tag read
  from `releases/latest`)
- S21: <https://docs.appimage.org/packaging-guide/optional/updates.html> and
  <https://docs.appimage.org/user-guide/troubleshooting/fuse.html>
- S22: <https://snapcraft.io/docs/home-interface>
- S23: <https://documentation.ubuntu.com/server/how-to/software/automatic-updates/>
- S24: <https://snapcraft.io/docs/managing-updates>
- S25: <https://docs.github.com/en/rest/releases/releases> ("Get the
  latest release"; `make_latest`)
- S26: <https://www.electronjs.org/docs/latest/api/app>
  (`configureHostResolver`)
- S27: <https://wiki.debian.org/DebianRepository/Format> ("Filename"),
  read by design reviewer 2bf4-1 and re-read by mission 7141-52
