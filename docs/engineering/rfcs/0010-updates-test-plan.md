# RFC-0010 Test plan: Updates

- Supplement to: [RFC-0010](../../../rfcs/0010-updates.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0010)

## TC-0010-01

CI cadence and verification matrix for `RFC-0010` (`REQ-UPD-001` to `020`,
`REQ-SEC-300` to `306` and `REQ-SEC-308` to `316`).

Pull requests wait only on the fast Linux checks. The macOS and Windows
rows run after a merge or nightly; the GitHub-hosted macOS jobs run as best
effort (D1062-009; RFC-0008 REQ-BLD-237). RFC-0008's local macOS check runs
`npm test` on the maintainer's Mac, so it covers these rows only as far as
`npm test` runs them (REQ-BLD-240). The release smoke and network run stay
per artifact on each artifact's own runner (RFC-0008 REQ-BLD-062).

| Layer | Proves |
| ------- | -------- |
| Unit with an injected clock and settings: first check at 60 s, then every 24 hours, never twice within an hour; each mode; the variable and the file each override the setting and are named; no check before the first-run notice; a change away from automatic deletes a pending update | REQ-UPD-001 to 005 |
| On each OS install a release candidate with the isolated repository fixed at build time (REQ-SEC-303). Use its default latest feed and signed artifacts. Verify the stable upgrade, rejection of lower and equal versions and invalid signatures, continued operation, log and About results and retry on the next scheduled check (REQ-UPD-011). | REQ-UPD-020, REQ-DEV-022 |
| E2E on each OS: the variable and the file stop checks when the app is started from the OS shell (Finder, Start menu, desktop launcher) | REQ-UPD-004 |
| DOM tests: About shows version, build hash, mode and its source, last check time and result | REQ-UPD-006 |
| Unit per OS over install layouts (Squirrel, a macOS bundle with and without the Developer ID build constant, an ad hoc signed bundle counting as unsigned, and each location the Squirrel.Mac spike finds it cannot update from, `.deb`, portable `.zip`): the route of Design, "Install routes" | REQ-UPD-007 |
| E2E on Windows (x64 runner) against a local HTTPS test feed in a test build: an installed version updates when the user restarts with the control and when the user quits; the restart waits while a long ingest runs and says so; download, switch to off, restart: the version is unchanged and the files are gone | REQ-UPD-003, 008, 009, REQ-SEC-308 |
| E2E on macOS and Linux against the test feed with a manifest that has no entry for their route: the notice and link appear, nothing is downloaded | REQ-UPD-010, REQ-SEC-305 |
| Fault injection: no network, DNS failure, 500, truncated body, disk full; the app keeps working, logs, shows the result and retries at the next check | REQ-UPD-011, 012 |
| E2E: a library from version n opened by n+1 logs both versions and build hashes | REQ-UPD-013 |
| CLI tests under Node and in packaged `--cli` mode with a spy on the network module: no update process starts | REQ-UPD-014 |
| Unit: dev and test flavours have updates off; a test build accepts the test feed | REQ-UPD-015 |
| Fault injection: a download cut at half its size continues from that offset at the next check and verifies; a server without range support restarts it; a partial file older than 7 days is discarded | REQ-UPD-019 |
| Release dry run: every manifest file exists as an asset; a manifest entry altered in size or hash, a signature by an unknown key, and a signature file that lacks a signature REQ-SEC-312 requires, each fail the workflow before publishing; the notes name each artifact's route and the reinstall steps | REQ-UPD-016, 017, 018 |
| OS-level network accounting (RFC-0001 REQ-SEC-010's test) over a scripted session of a test build with updates off (no connection, no DNS query), and of the release artifact in the release smoke with updates on against the project's real feed: connections only to the two hosts on 443 and DNS queries only for them, attributed to the update process or to the OS resolver acting for it as the spike records per OS, and none from Squirrel | REQ-SEC-300, 301, 308, 314 |
| Property over generated redirect chains and host strings (case, trailing dot, IDN, user info, ports, other `githubusercontent.com` hosts): only the two hosts are followed, at most 5 hops, others refused and reported as hashes | REQ-SEC-301 |
| Test server records each request: GET, no body, exactly the allowed headers, nothing but the expected paths | REQ-SEC-302 |
| Packaging test: the release build ignores a feed URL in environment, arguments and settings | REQ-SEC-303 |
| Property over generated manifests and signature files: oversized, unsigned, wrong-key, altered-byte, other-repository, other-tag, equal, older, below the high-water mark and malformed versions, a missing entry on the automatic route; each rejected before or at parse | REQ-SEC-304, 305 |
| Property over generated downloads: short, long, altered by one byte; each deleted and reported; a file larger than declared stops at the declared size | REQ-SEC-306 |
| Unit on three OSes: `updates` directory modes on macOS and Linux and inherited ACLs on Windows, a planted symlink refused, generated `local_name` values with separators, `..`, leading dots and reserved names refused, leftovers deleted at start; the directory is under RFC-0013's cache role | REQ-SEC-316 |
| Lint fixtures: an HTTP client or `autoUpdater` import outside the two modules fails | REQ-SEC-309 |
| Unit: the link is built from the constant and the verified version; a manifest URL field is ignored; nothing opens without a click | REQ-SEC-310 |
| Workflow check of `release.yml`: no step holds or reads a private key, publishing waits for the uploaded signature file; a scan of the repository, logs and artifacts finds no private key | REQ-SEC-311 |
| Packaging test: a release build embeds exactly one manifest key, the key record's newest, and a configuration with two fails; unit over a generated rotation: a manifest signed by the old and the new key verifies on a build from before the rotation and on one from after it, and one signed only by a key no build embeds fails; unit over generated key records and release histories: the workflow requires the key of its own release and of every release published in the 12 months before it, and after a key is marked lost, a release embedding the new key publishes with the new key's signature alone; unit: a build with a new key starts with no high-water mark | REQ-SEC-312, 305 |
| Fault injection with a stalling test server: the idle and manifest-phase timeouts end the process and report a failed check | REQ-SEC-313 |
| Unit: the update process's requests carry no session or partition, and the resolver configuration has DNS-over-HTTPS off | REQ-SEC-314 |
| Unit over generated release histories and key records: a release whose key changed fails when the previous key neither signs nor is marked lost; one signed by both keys, and one after the previous key is marked lost, pass and name the key change in the job summary and the notes; a release with an unchanged key names none | REQ-SEC-315 |

## TC-0010-02

Pre-route verification spikes.

Spikes before each route ships, recorded here. Each outcome picks a route
or a client that the Design already allows, so none waits for acceptance;
an outcome that would change a requirement's text goes through RFC-0000's
process for changing an accepted RFC.

- Squirrel.Windows applies an update from a local directory through
  Electron's `autoUpdater`, on x64 and arm64, at a quit as well as at a
  restart. If it cannot, Windows takes the notify route in v0.1.
- An unsigned Squirrel update on Windows 11 with Smart App Control in
  evaluation mode and on. It passes if, in both modes, the updated version
  starts wherever the version it replaced started; if not, Windows takes
  the notify route until builds are signed (D7141-090).
- The update process's HTTP client (Node's `https`, or Electron `net` in
  the system network context): proxy and certificate-store behaviour, and
  which OS process owns its sockets and DNS queries on each OS. Its result
  picks the client and records per OS how the network test attributes
  them; no requirement depends on which client it picks.
- The `viewsesh` CLI launcher (D7141-040) keeps working after Squirrel
  moves the app to a new versioned directory, including while a CLI
  command runs from the old one. If it does not, Windows takes the notify
  route until it does.
- Once the first Developer ID signed build exists (D7141-090):
  Squirrel.Mac applies a verified zip from a local `file://` feed, at a
  quit as well as at a restart, and for an app run from the mounted
  `.dmg` or from a translocated location. Where it cannot, that install
  keeps the notify route.

## TC-0010-03

Implementation and evidence status.

Evidence separated per D2882-019 at revision `3a14a95d`:

- **Specification and acceptance:** Accepted at v1.0/v1.3 (D7141-097) and
  consolidated at v1.11 with all active `REQ-UPD-001` to `020`,
  `REQ-SEC-300` to `306` and `REQ-SEC-308` to `316` IDs intact
  (`REQ-SEC-316` superseding `REQ-SEC-307`).
- **Implementation and named tests:** PR `#131` added initial scheduler,
  transport, verification, key-record and import-rule examples; PR `#138`
  replaced fixed `REQ-UPD-009` `setTimeout` waits with deterministic waits
  (D65ce-010); PR `#142` added first-run, Settings and About views; PR `#293`
  added queued-job and drain-callback checks. Named test files at `3a14a95d`:
  `apps/desktop/test/update-scheduler.test.ts`,
  `apps/desktop/test/update-network.test.ts`,
  `apps/desktop/test/update-install.test.ts`,
  `apps/desktop/test/update-verify.test.ts`,
  `apps/desktop/test/signed-build.test.ts`,
  `apps/desktop/test/ingest-main.test.ts` and
  `tools/repo-check/test/typecheck-lint-format.test.ts`.
- **Execution, proof and open gaps:** All seven RFC-0010 features (`F-UPD-001`
  to `004`, `F-SEC-300`, `F-SEC-304`, `F-DEV-022`) remain `failing` in
  `docs/features.json`. Remaining v0.1 proof and operational verification are
  tracked under `#386` (canonical `files`-array manifest alignment and
  `EX-0008-01` cross-reader proof), `#208` (replacing the placeholder key in
  `apps/desktop/src/main/update-keys.json` with the maintainer's production
  key), `#214` (release publication, signing and release-note checks), `#312`
  (update network-timeout test timing), `#327` (candidate publication and
  `REQ-UPD-020` stable-upgrade proof) and `#204`/`#205`/`#290` (real update
  worker wiring, property tests for `REQ-SEC-301`, `305`, `306` and `316`,
  packaged per-OS network accounting, CLI non-update observation and platform
  E2E). Deferred v0.2 work is tracked under `#328` (separate beta app,
  D65ce-058) and `#366` (signed Ubuntu apt repository, D7141-090, D7141-100).
