# RFC-0010 Version history: Updates

- Supplement to: [RFC-0010](../../../rfcs/0010-updates.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0010)

## Versions

- v1.10 (2026-12-15, mission 2882-53-rfc21, #173) adds candidate
  discovery (REQ-UPD-020) and records the separate v0.2 beta and removal
  of staged rollouts (D65ce-058, D65ce-059). Repairs table spacing.
- v1.9 (2026-12-12, mission 717a-8-macos-signing; by pull request,
  D7141-056), no requirement ID or obligation changed: Motivation adds
  D7141-153, D7141-156 and D717a-005; "Install routes", "Verification
  beyond TLS" and "Signing keys" align with RFC-0008 v1.21
  (`npm run release:sign -- <tag>` signs, notarizes and staples macOS
  artifacts on the commander's Mac, updates `SHA256SUMS` and
  `viewsesh-update.json` and signs the manifest locally before uploading,
  keeping Apple credentials out of GitHub secrets, while `release.yml`
  Stage 2 reads `.github/release-config.json` at `refs/tags/<tag>` to
  verify signature, notarization, staple and `app.asar` before publishing;
  REQ-BLD-118 to 127 for macOS, with REQ-BLD-117 to 127 replacing
  REQ-BLD-065 and 096), removing the stale `release`-secret certificate
  risk, noting the maintainer's Mac signing boundary (RFC-0004 T13, T16,
  T21) and Squirrel.Mac's Team ID continuity constraint; "Versions" and
  "Alternatives" assign explicit target version `v0.2` to previously
  unversioned "Later" and "deferred" items (D717a-005); "Changes other
  documents need" records RFC-0008 v1.21 and RFC-0004 v1.23. Design review
  7edc-1-desrev-macos-signing (round 1) applied: B2 (prepare and sign
  manifest before upload), B3 (`.github/release-config.json` at
  `refs/tags/<tag>`), B5 (REQ-BLD-117 to 127 citations) and N5 (Team ID
  change fallback to manual reinstall). Doc review 7edc-3-docrev-rfc10 (no
  requirement changed): fixes MD060 on the changed "Install routes" table,
  reflows its macOS paragraph, aligns wording in "Install routes",
  "Verification beyond TLS" and "Signing keys", and corrects the date and
  RFC-0004/RFC-0008 summaries in "Changes other documents need".
- v1.8 (2026-12-12, mission 104d-2-rfc8-rfc10 of orchestrator
  717a-2-decisions-allow-rules; by pull request, D7141-056), status and
  cross-reference update, no requirement ID or obligation changed:
  "Verification beyond TLS" updates v1.5's citation from superseded
  RFC-0008 REQ-BLD-073 (and D7141-102) to RFC-0008 REQ-BLD-116
  (D717a-002: server-side rulesets, protected `release` environment and
  least-privilege identity/token RBAC, while agents act with the
  maintainer's GitHub rights until moving to a scoped agent token per
  D7141-084); "Signing keys" cites both RFC-0004 REQ-SEC-155 and
  REQ-SEC-164 for harness parity across every supported harness
  (D717a-003). Doc review 104d-12-docrev-rfc10 (accuracy and links, no
  requirement changed): "Signing needs and costs" and "Linux in v0.2"
  cite D7141-100 in place of the closed Unresolved questions pointer;
  "What GitHub sees" and "Changes other documents need" link `PRIVACY.md`
  and `README.md`, and "Changes other documents need" replaces the
  pre-squash commit `5f6ef0a` with root commit `d505f5d`.
- v1.7 (2026-12-09, mission 7141-74-files-logging-rfc), by pull request
  (D7141-056), from
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)'s "Changes
  other documents need": update files move from the user-data directory to
  RFC-0013's cache role, a changed obligation, so REQ-SEC-307 is superseded by
  the new REQ-SEC-316, and "Feed", "Process", "Security and privacy" and the
  test row cite 316; "Process" names `update-state.json`, the highest verified
  version's file, in the user-data directory (RFC-0013's config role).
  `updates-off` (REQ-UPD-004) keeps its place: the user-data directory is the
  config role. Doc review fef5-13: "Changes other documents need" adds RFC-0004
  v1.18 (T21 maps REQ-SEC-316). Conformance review fef5-11: REQ-SEC-316 has the
  permissions of RFC-0002 REQ-SEC-061 and 094, since on Windows RFC-0002 now
  keeps the inherited ACL in place of an owner-only one, and its test row reads
  modes on macOS and Linux and inherited ACLs on Windows. Doc review 2cd1-6:
  wording only.
- v1.6 (2026-12-09, mission 7141-72-docs-followups), by pull request
  (D7141-056), no requirement ID or obligation changed: the manifest
  example's `build_hash` is 64 hex, as RFC-0008's "Build identity" has it
  (SHA-256 object names); each citation of a requirement that RFC-0001
  v1.12 or RFC-0002 v1.11 split now names the parts it means (REQ-UPD-011
  and 018, "Process", "Updates and evidence work").
- v1.5 (2026-12-09, mission 7141-59-accepted-fixes), by pull request,
  status text only, no requirement or design changed (D7141-056):
  "Verification beyond TLS" says RFC-0008 REQ-BLD-073 would deny
  deployment approval only to agents, and that its deny rules are not yet
  in place (D7141-102).
- v1.4 (2026-12-09, mission 7141-54-followups), status text only, no
  requirement or design changed (D7141-056): "Changes other documents
  need" moves the `PRIVACY.md` and `README.md`, RFC-0008, RFC-0001 and
  RFC-0004 items to the list of changes made, since each has landed; the
  question on the apt repository's key is answered by D7141-100. Doc
  review 2c6d-2: that list has one item per document, and the answered
  question joins the closed ones above the open list.
- v1.3 (2026-12-09, mission 7141-52-updates-sync): the commander's
  turn-48 answers (D7141-090). He is enrolled in the Apple Developer
  Program, so macOS takes the automatic route from the first Developer ID
  signed and notarized build, in v0.1 if signing lands first. One manifest
  key on his machine, no offline next key: REQ-SEC-312 embeds one key and
  keeps the 12-month rule for a planned rotation, REQ-UPD-017 checks the
  signatures it requires, and "Signing keys" covers a lost or stolen key.
  v0.2 Linux updates come through a signed apt repository ("Linux in
  v0.2"); Windows takes unsigned automatic updates only if the Smart App
  Control spike passes. Ubuntu 26.04 and 24.04, macOS on Apple silicon
  only (D7141-085). Agents reach GitHub through the maintainer's
  authenticated tools; the signing script needs no GitHub credential
  (D7141-084). The test plan follows D7141-095 (macOS and Windows after a
  merge). Four open questions close; one, the apt repository's key,
  opens. Design review 2bf4-1 (2 blocking, 8 minor findings), applied: a
  committed key record with a `lost` mark, so a lost key does not block
  releases; the 12-month window counts from publication; REQ-UPD-017
  fails a missing or an extra signature; the highest verified version is
  kept per key; macOS learns its route from a build-time constant, not an
  ad hoc signature; each spike gates its route, not acceptance, and has a
  fallback; how the apt index reaches release assets is open; the deny
  rule's limits and the hand-installed Developer ID build are stated.
  Round 2 (0 blocking, 3 minor findings, a nit), applied: the key record's
  path and owner; manifests name their key (`key`); new REQ-SEC-315 fails
  a key change unless the old key signs the manifest or is marked lost,
  and shows the change to the maintainer before he approves the release;
  macOS checks its run location if the spike needs it. Not taken: a
  separate v1.4 for the round-1 fixes, as nothing of v1.3 has merged.
- v1.2 (2026-12-09, mission 7141-44-rfc-sync): Linux packages are `.deb`
  only (D7141-059 names Ubuntu only); "Security and privacy" links
  RFC-0004's threats T21 to T23 instead of copying them; REQ-UPD-009 uses
  RFC-0002's writing jobs, and REQ-UPD-018 says when a previous release
  cannot open a migrated library; an update neither migrates nor re-parses
  without the user (RFC-0002 v1.8); "Changes other documents need" says
  which are made.
- v1.1 (2026-12-09): independent design review 224f-3 (7 blocking, 17
  minor findings): notify route without file entries; dual-signed key
  rotation; the signing key kept off GitHub; DNS and process attribution
  in the network proof; Smart App Control and rollback; no install after
  updates are turned off; which OS meets D7141-061 in which version; one
  tag per check, a version high-water mark, exact hosts, header and size
  bounds, resumed downloads, a file-based off switch. D7141-069 settles the
  packager question (Electron Forge).
- v1.0 (2026-12-09): first version.
