# UTM tool evaluation

This record evaluates UTM, a free virtual machine app for macOS, as the
hypervisor for throwaway macOS GitHub Actions runners on the maintainer's
Apple-silicon Mac ([#474][474]). It records why UTM ranks below Tart for
unattended runners.

v1.0 (2026-12-31): first version, a desk evaluation for [#474][474].

## Status

Desk evaluation; Phase 2 not run; nothing installed. Every web fact below
was read in a real browser on 2026-12-31 (UTC); [Sources](#sources) gives
each URL.

## Verdict

**Not recommended for [#474][474].** UTM runs macOS guests on Apple
silicon, including macOS 27, and is free and open source. Its command line
"is a wrapper around the AppleScript interface" [S5], so by inference it
needs the UTM app running in a logged-in desktop session, and the pages
read show no image registry or digest pinning. Those gaps make it a good
desktop tool and a weak base for unattended, one-job runners. The
[Tart record](tart.md) holds the recommended choice.

## Use in viewsesh

None planned. A maintainer may use UTM by hand for local experiments; the
runner controller in the
[#474 plan](../../plans/474-ephemeral-macos-vm-runners.md) needs a
scriptable, headless lifecycle and pinned images.

## Facts and provenance

- **Publisher.** `github.com/utmapp/UTM`, an organization account [S1].
- **Adoption.** "37.7k stars" and "Contributors 115" [S1].
- **Releases.** v5.0.9 on 2026-11-18 and v5.0.8 on 2026-10-17 [S2].
- **Framework.** The README lists "Boot macOS guests with
  Virtualization.framework" [S1], so
  [Apple's limits](tart.md#apples-limits) in the Tart record apply.

## Licence and cost

- The repository carries the "Apache-2.0 license" and notes that UTM "uses
  several (L)GPL components" [S1].
- "UTM is and always will be completely free and open source." The Mac App
  Store copy "is identical to the GitHub version", and buying it funds
  development and adds automatic updates [S3].

## macOS 27 support

- "macOS guests are supported on Apple Silicon hosts running macOS 12 or
  higher" [S4].
- Unattended provisioning "requires macOS 27 or later on both the host and
  the guest" [S5]. The first boot of a macOS 27 guest takes this command
  [S5]:

  ```text
  utmctl start "macOS" --provision-username user --provision-password-stdin --provision-auto-login --provision-ssh
  ```

- The macOS guest page lists "Snapshots and disposable mode (before macOS
  27)" among features missing for macOS guests [S4].

## Headless lifecycle

```text
utmctl clone <vm>
utmctl start <vm> --disposable
utmctl ip-address <vm>
utmctl exec <vm> <command>
utmctl stop <vm>
utmctl delete <vm>
```

- The scripting page documents `clone`, `start` ("Use --disposable to run
  without saving changes"), `exec` ("requires the guest agent"),
  `ip-address`, `stop` and `delete` ("there is no confirmation") [S5].
  The block above names the subcommands; confirm each one's arguments with
  `utmctl --help` before use.
- Inference: because the command line drives the UTM app through
  AppleScript, a logged-in desktop session must run the app, in addition to
  Apple's keychain need described in the
  [Tart record](tart.md#headless-lifecycle).

## Image pinning

No image registry or digest pinning was found; UTM keeps VMs as local
bundles. Image distribution is unverified in the pages read. Pinning would
rest on copying and hashing a local bundle by hand.

## Network and host isolation

A configured VirtioFS share mounts in the guest with
`mount_virtiofs share [mount point]` [S4]. The default sharing and network
settings for macOS guests are unverified.

## Security history

- The repository's security page shows "There aren't any published
  security advisories" [S6].
- NVD keyword searches for "utmapp" and "UTM virtual machines macOS"
  returned "No results found" [S7].

## Hard blocks and yellow flags

No hard block was found: an organization publishes UTM under Apache-2.0,
it released in November 2026, and it has no published advisory.

- **Automation surface (yellow).** The command line wraps AppleScript
  [S5]; by inference, the runner controller would depend on a GUI app
  staying open.
- **No pinned images (yellow).** No registry or digest reference, so the
  "pinned snapshot" #474 asks for needs a hand-built process.
- **No GitHub Actions integration (yellow).** None was found.
- **Mixed licences (yellow).** Bundled (L)GPL components [S1] need a
  licence check before any redistribution of UTM.

## Install methods

| Method | Platforms | Trade-off |
| ------ | --------- | --------- |
| Mac App Store [S3] | macOS | Automatic updates; paid, and the purchase funds development |
| GitHub release DMG [S3] | macOS | Free; open the DMG and drag the app into place; replace the app to update |
| TestFlight or beta builds [S3] | macOS | "less stable" [S3]; not for runners |
| Windows, Linux | none | Only the macOS install page was read; #474 needs a macOS host |
| GitHub-hosted CI | none | No use |

## Recommended method

None for [#474][474]. For a manual trial, the GitHub release DMG of an
exact version keeps the version visible and costs nothing.

## Phase 2 test

None proposed, because the verdict is not recommended. If the commander
wants a comparison run on the maintainer's Mac (D7141-095), install the
v5.0.9 DMG from the GitHub release page, find `utmctl` inside the app
bundle (its path is unverified), and run:

```text
utmctl --help
```

Then create a macOS 27 VM in the app, clone it, start the clone with
`--disposable`, run one command through `exec` and delete the clone,
recording each exit status.

## Platforms

| Platform | Health and evidence on 2026-12-31 (REQ-BLD-081) |
| -------- | ----------------------------------------------- |
| macOS 27 arm64 | Yellow. macOS guests on Apple-silicon hosts from macOS 12 [S4]; no local run. |
| Windows 11 | Not applicable to #474; the install page covers macOS [S3]. |
| Linux | Not applicable to #474; the install page covers macOS [S3]. |

## Alternatives

[Tart](tart.md) is recommended; [Anka](anka.md) is the paid fallback;
[VMware Fusion](vmware-fusion.md) is excluded; [Tartelet](tartelet.md) is
a reference design. The Tart record's alternatives section covers Parallels
Desktop, Lume, VirtualBuddy, Orchard and GitHub-hosted larger runners.

## Sources

All read in a real browser on 2026-12-31 (UTC). `S3` was read for this
record; the rest come from the research for [#474][474] on the same day.

- S1 UTM, [UTM repository and README][s1].
- S2 UTM, [UTM releases][s2].
- S3 UTM, [Installation on macOS][s3].
- S4 UTM, [macOS guest support][s4].
- S5 UTM, [Scripting][s5].
- S6 UTM, [UTM security overview][s6].
- S7 NIST, [NVD keyword search][s7].

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[s1]: https://github.com/utmapp/UTM
[s2]: https://github.com/utmapp/UTM/releases
[s3]: https://docs.getutm.app/installation/macos/
[s4]: https://docs.getutm.app/guest-support/macos/
[s5]: https://docs.getutm.app/scripting/scripting/
[s6]: https://github.com/utmapp/UTM/security
[s7]: https://nvd.nist.gov/vuln/search?sortOrder=6&sortDirection=2&keyword=utmapp&resultType=records
