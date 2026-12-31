# Tart tool evaluation

This record evaluates Tart, a command-line tool that runs macOS virtual
machines on Apple silicon, as the hypervisor for throwaway macOS GitHub
Actions runners on the maintainer's Mac ([#474][474]). It gives the
commander the evidence for the choice at the Phase 2 gate and gives
contributors the commands the runner controller would use.

v1.0 (2026-12-31): first version, a desk evaluation for [#474][474].

## Status

Desk evaluation; Phase 2 not run; nothing installed. Every web fact below
was read in a real browser on 2026-12-31 (UTC); [Sources](#sources) gives
each URL. Under D7141-095 the Phase 2 test runs on the commander's Mac.

## Verdict

**Recommend with disclosure; chosen by the commander (D2f16-005), pending
its Phase 2 test.** Tart is the hypervisor for [#474][474]. It runs
macOS 27 guests on Apple's Virtualization.framework, covers clone, headless
boot, command execution, stop and delete from its command line, and pins
images by OCI digest. Its disclosures are a source-available licence
instead of an OSI open-source one, a recent move from Cirrus Labs to
OpenAI, `admin`/`admin` credentials in the published images, no security
policy, and Apple's need for an unlocked login keychain. This record adds
no dependency, pin or workflow; `.github/tool-pins.json` changes only after
the commander approves a version.

## Use in viewsesh

The [#474 plan](../../plans/474-ephemeral-macos-vm-runners.md) has a host
controller on the maintainer's Mac clone one VM per queued `main` job from
a digest-pinned image, boot it headless behind Softnet, start a
just-in-time GitHub runner for that one job, and stop and delete the VM on
success, failure, cancellation and timeout. The guest receives no host
keys, keychain, shared folders, transcripts or corpus (D7141-153,
D7141-156, D717a-017, RFC-0004 threat T28). Tart runs only on the
maintainer's Mac; nothing from it ships in viewsesh or reaches its users.

## Apple's limits

The licence limits bind every candidate that runs a macOS guest on Apple
silicon, because each guest runs macOS under Apple's licence. The framework
limit binds the candidates built on Apple's Virtualization.framework,
including Tart and UTM; Anka's documentation describes "a combination of
custom and Apple" virtualization technology ([Anka record](anka.md)). The
other records link here.

- Apple's macOS 27 licence, section 2B(iii), allows "up to two (2)
  additional copies or instances" of macOS in virtual machines on each
  Apple-branded computer "you own or control" [A1].
- Its permitted purposes are "(a) software development; (b) testing during
  software development; (c) using macOS Server; or (d) personal,
  non-commercial use" [A1]. It excludes use "in connection with service
  bureau, time-sharing" [A1].
- Inference: running viewsesh's own CI jobs on the maintainer's own Mac
  fits purposes (a) and (b), and two concurrent guests is the ceiling.
  Offering the runners to other parties would not fit.
- Apple's error `virtualMachineLimitExceeded` occurs when a start "would
  exceed the system’s limit on the number of simultaneously running
  virtual machines"; Apple's page gives no number [A2]. Tartelet's README
  calls two "the maximum number of virtual machines that Apple’s
  Virtualization framework allows us to run at once" [A3].
- Apple's Virtualization sample for macOS guests lists "macOS 27.0+" [A4].

## Facts and provenance

- **Publisher.** `github.com/cirruslabs/tart` redirects to
  `github.com/openai/tart`, an organization account [S1]. The site footer
  reads "© OpenAI 2022-present" [S2], and the Cirrus Runners site says
  "we’re joining OpenAI to work on Agent Infrastructure" [S3].
- **Releases.** 2.43.0 on 2026-12-10T00:09:00Z, 2.42.0 on 2026-11-17 and
  2.41.1 on 2026-10-15, about one release a month [S4].
- **Adoption.** "8.5k stars", "487 forks" and "Contributors 72" [S1];
  the site counts "more than 285,000 installations to date" [S2].
- **Telemetry.** `OTel.swift` sets up trace export only when the
  `TRACEPARENT` environment variable is present [S5]; the controller leaves
  it unset.

## Licence and cost

- The licence is the "Functional Source License, Version 1.1, ALv2 Future
  License", "Copyright 2022-2026 OpenAI" [S6].
- "A Permitted Purpose is any purpose other than a Competing Use."
  Permitted Purposes "specifically include using the Software: 1. for your
  internal use and access" [S6].
- Each version becomes Apache-2.0 "on the second anniversary of the date we
  make the Software available" [S6].
- The text sets no seat, core or organization limit and no fee [S6].
  Inference: viewsesh's CI on the maintainer's Mac is internal use.
- The hosted Cirrus Runners service costs "$150 per month per concurrent
  Cirrus Runner" [S3]; the #474 design runs on the maintainer's own Mac
  and needs no hosted service.

## macOS 27 support

- **Host.** The quick start asks for an "Apple Silicon device running
  macOS 13.0 (Ventura) or later" [S7].
- **Guest.** The image template repository builds
  `macos-{golden-gate,tahoe,sequoia,sonoma}-vanilla`; Golden Gate is
  macOS 27 [S8]. The quick start's own image list still stops at
  "macOS 26 (Tahoe)" [S7].
- **macOS 27 host feature.** "On macOS 27 or newer, use --stacked" to keep
  a remote image as an immutable base and store only the VM's own writes
  [S7].
- **Own image.** `tart create --from-ipsw=latest <name>` builds a VM from
  Apple's restore image, followed by a manual first-boot setup [S7].

## Headless lifecycle

```text
tart clone ghcr.io/<owner>/<image>@sha256:<digest> runner-vm
tart run runner-vm --no-graphics --net-softnet
tart ip runner-vm
tart exec runner-vm <command>
tart stop runner-vm
tart delete runner-vm
```

- `clone` pulls the image if needed and copies it [S7]; a clone "won't
  actually claim all the space right away" [S9].
- `--no-graphics` means "Don't open a UI window." [S10].
- `Root.swift` registers `IP`, `Exec`, `Stop` and `Delete` among the
  subcommands, with the version from `CI.version` behind `--version` [S11].
- **Logged-in user.** The FAQ names "an undocumented requirement from
  Virtualization.Framework (which Tart uses) to have an unlocked
  login.keychain available" [S12]. It offers auto-login or a scripted
  `security create-keychain` and `unlock-keychain` workaround that "might
  stop working at some point in the future" [S12].

## Image pinning

- Tart pulls from and pushes to OCI registries "but only runs images
  created and pushed by Tart" [S7].
- `RemoteName.swift` parses a reference that starts with `@sha256:` as a
  digest reference, so `tart clone <image>@sha256:<digest>` pins the exact
  image [S13].
- No image signature check was found in the documentation or source read;
  signing is unverified.
- The published images use "Username: admin Password: admin" [S7], and
  the quick-start image is a "25 GB image" download [S7]. A VM defaults to
  "2 CPUs and 4 GB of memory" [S7].

## Network and host isolation

- `tart run` offers shared NAT by default, `--net-bridged`,
  `--net-softnet`, `--net-host` (macOS 26 and later) and `--net-fd` [S10].
- Softnet by default lets the guest "send traffic to globally routable IPv4
  addresses" and reach the vmnet gateway; `--net-softnet-allow` and
  `--net-softnet-block` adjust it [S10]. The FAQ says that with Softnet
  "it's not possible to access the host" [S12].
- On NAT the FAQ warns of "DHCP exhaustion if you run more than ~253 VMs
  per day", which Softnet avoids [S12].
- Host folders reach the guest only through `--dir`, optionally read-only
  with `:ro` [S7]. The controller passes no `--dir`.

## Security history

- The repository's security page shows "There aren't any published
  security advisories" and "No security policy detected" [S14].
- NVD keyword searches for "cirruslabs tart" and "tart macOS virtual
  machines" returned "No results found" [S15].

## Hard blocks and yellow flags

No hard block was found: an organization account publishes Tart, it
releases monthly, it has no published advisory, and it is the official
repository.

- **Licence (yellow).** FSL-1.1-ALv2 is source-available, not OSI open
  source, and P13 prefers free open-source tools ([open question
  2](#open-questions)).
- **Ownership change (yellow).** The repository moved from Cirrus Labs to
  OpenAI recently [S1, S3]; watch the licence and release cadence.
- **No security policy (yellow).** The repository has no `SECURITY.md`
  [S14]; report issues through the repository until one exists.
- **Default credentials (yellow).** The published images log in as
  `admin`/`admin` [S7]. The #474 plan builds its own macOS 27 image from
  Apple's restore image and rotates the guest password at build time.
- **Unsigned images (yellow).** Build the image locally from Apple's
  restore image and pin its content hash, as RFC-0043 specifies, rather
  than pulling a published image.
- **Softnet needs root (yellow).** Tart's isolated network mode runs a
  separate Softnet helper with root privileges, and a guest can still
  reach the host at the gateway address; the commander approved the
  root-owned install and accepted the gateway reach as a residual risk
  (D2f16-024), and Softnet's record and pin join Tart's Phase 2.
- **Logged-in session (yellow).** Virtualization.framework needs an
  unlocked login keychain [S12] ([open question 5](#open-questions)).
- **Concurrency (yellow).** The Tart pages read state no limit; Apple's
  licence allows two guests (see [Apple's limits](#apples-limits)) ([open
  question 3](#open-questions)).

## Install methods

| Method | Platforms | Trade-off |
| ------ | --------- | --------- |
| Homebrew tap `brew install openai/tools/tart` [S7] | macOS 13 or later on Apple silicon | The publisher's current tap (older guides name `cirruslabs/cli/tart` [A3]); a third-party tap, not `homebrew-core`; updates through `brew upgrade` |
| Release archive `https://github.com/openai/tart/releases/latest/download/tart.tar.gz` [S7] | macOS on Apple silicon | The binary must run as `./tart.app/Contents/MacOS/tart` so macOS picks up the bundle's provisioning profile [S7]; the operator manages updates and `PATH` |
| Windows, Linux | none | Tart needs an Apple-silicon Mac [S7]; its Linux images run on Vetu, a separate product [S7] |
| GitHub-hosted CI | none | GitHub's larger macOS runners state "Nested-virtualization is not supported" [G1] |

## Recommended method

The release archive of an exact version, with its SHA-256 recorded in
`.github/tool-pins.json` once the commander approves it (REQ-SEC-199, as
the [`gh` record](gh.md) does for its archive). Use the Homebrew tap for
the first interactive trial. On 2026-12-31 the newest version past the
30-day minimum is 2.42.0; 2.43.0 qualifies from 2027-01-09T00:09:00Z [S4].
Whether each release publishes its own checksum, and the archive URL of a
tagged release, are to be confirmed at Phase 2.

## Phase 2 test

For the maintainer to run on his Mac, in a logged-in session of the runner
account that will run the controller (D7141-095), as step 4 of RFC-0043's
"Bring-up and requalification" list: after the account exists (step 2),
under the commander's approval of Softnet's root-owned install (step 3,
D2f16-024), with Softnet installed root-owned first. The commander
approves the result at step 5. The clone downloads a large image; the
quick start's base image is 25 GB [S7]. Nothing here runs until then.
Run `tart` with the directory of the root-owned Softnet install on the
`PATH`, where Tart looks for it (RFC-0043, source S26). Step 4 also asks
for four measurements beside the pass criteria below: where Tart is
installed (`command -v tart`); where it keeps its VM store and control
sockets (the files and sockets the `tart run` process holds open, for
example with `lsof -p <pid>`, inside the runner account's home or
outside it); whether `tart exec` forwards
standard input (`echo probe | tart exec phase2-vm cat` prints `probe`);
and whether a VM ends when the process that started it is killed (kill
the `tart run` process of a second run, then read `tart list`). Record
the four results with the pass criteria.

```text
brew install openai/tools/tart
tart --version
tart clone ghcr.io/cirruslabs/macos-tahoe-vanilla:latest phase2-vm
tart run phase2-vm --no-graphics --net-softnet
```

In a second terminal, while the VM runs:

```text
tart ip phase2-vm
tart exec phase2-vm true
tart stop phase2-vm
tart delete phase2-vm
tart list
```

Pass: `--version` prints the installed version, `run` opens no window,
`ip` prints an address, `exec` exits 0 (the sources read do not say which
images support `exec`, so record a failure rather than skip it), `stop`
and `delete` exit 0, and `list` no longer shows `phase2-vm`. Then repeat
the clone with the image's `@sha256:<digest>` reference to prove digest
pinning, and repeat the whole cycle on a macOS 27 guest built with
`tart create --from-ipsw=latest`. Record the version, each exit status and
the boot time in this record's status.

## Platforms

| Platform | Health and evidence on 2026-12-31 (REQ-BLD-081) |
| -------- | ----------------------------------------------- |
| macOS 27 arm64 | Yellow. Supported host per the quick start [S7]; no local run. |
| Windows 11 | Not applicable. Tart needs an Apple-silicon Mac [S7]. |
| Linux | Not applicable. Tart needs an Apple-silicon Mac [S7]. |

## Alternatives

Each alternative runs a macOS guest through the same Apple framework, or
does not run one at all, and ranks below Tart for [#474][474].

- **Anka** ([record](anka.md)): the paid fallback if Tart's licence is
  rejected.
- **UTM** ([record](utm.md)): free desktop app whose command line wraps
  AppleScript; not recommended for unattended runners.
- **VMware Fusion** ([record](vmware-fusion.md)): excluded; it runs no
  macOS guest on Apple silicon.
- **Tartelet** ([record](tartelet.md)): a GUI runner manager on Tart; a
  reference design for the controller rather than a dependency.
- **Orchard.** OpenAI's "Orchestrator for running Tart Virtual Machines on
  a cluster of Apple Silicon devices" [O1], at 0.59.0 with "666 stars"
  [O1]; "only one Controller instance is currently supported" and workers
  join with a "Bootstrap Token" [O2]. Its licence file was last changed by
  "Relicense under FSL-1.1-ALv2" [O1]. It ranks lower because a
  controller, worker and API for one Mac add parts without a GitHub runner
  lifecycle.
- **Parallels Desktop.** Pro lists at "$119.99" a year and Business at
  "$149.99" [P1]. Its macOS VMs "are built using Apple's Virtualization
  framework", support `prlctl` "start, stop, register, destroy, clone",
  and default to a 60 GB disk that cannot change after creation [P2]. NVD
  lists 82 records for "Parallels Desktop", including guest-to-host
  escalation CVE-2024-6154 [P3]. macOS 27 guest support is unverified. It
  ranks lower as a paid wrapper of the same framework with a longer
  advisory history.
- **Lume.** MIT, in the `trycua/cua` monorepo [U1], with `create`, `run`,
  `stop`, `clone`, `delete` and OCI `pull`/`push` [U2]. Releases
  v0.11.20 to v0.11.24 shipped on 2026-12-29 and 2026-12-30 [U3]. Its
  command reference manages "pseudonymous telemetry settings" [U2], whose
  default is unverified, and its unattended presets stop at Tahoe [U2]. It
  ranks lower for its churn, telemetry and missing macOS 27 preset.
- **VirtualBuddy.** BSD-2-Clause, "9.3k stars", from a personal account
  [V1]. It installs macOS Golden Gate 27 from a restore image on a macOS 26
  or later host, and its `vbctl` command line is "currently in development"
  [V1]. It ranks lower as a GUI-first app without automation.
- **GitHub-hosted larger macOS runners.** The XLarge runner is "arm64
  (M2)" with "14 GB" of memory [G1] and costs "$0.102" a minute; larger
  runners "are only available for organizations and enterprises using the
  GitHub Team or GitHub Enterprise Cloud plans" and "are not free for
  public repositories" [G2]. It ranks lower because `nobul-tech` is on the
  Free plan and the hosted pool's start delays are what #474 addresses.

## Open questions

The rulings that remain open sit in
[RFC-0043](../../../rfcs/0043-ephemeral-macos-vm-runners.md)
"Unresolved questions". The commander approved Softnet's root-owned
install and accepted the gateway reach it leaves (D2f16-024), and
settled the five choices this record raised:

1. **Tool.** Tart, with VMware Fusion excluded and Anka only if Tart hits
   a roadblock (D2f16-005).
2. **Licence.** FSL-1.1-ALv2 is accepted for internal CI as an explicit
   exception to P13's preference; each version still turns Apache-2.0 two
   years after its release (D2f16-006).
3. **Concurrency.** One VM at a time; Apple's licence allows two
   (D2f16-006).
4. **GitHub App.** A second App with only repository Administration write
   and Actions read, installed on `viewsesh` only, its private key held in
   the runner account and never stored as a GitHub secret, rather than
   widening `viewsesh-bot` (D2f16-015).
5. **Host user.** A dedicated standard macOS account, kept logged in for
   Virtualization.framework's keychain need, so the commander's own login
   keychain, which holds the notarization key (D7141-153), never serves
   the VMs (D2f16-007).

## Sources

All read in a real browser on 2026-12-31 (UTC). `A3`, `S5`, `S7`, `S10`
and `S11` were read for this record; the rest come from the research for
[#474][474] on the same day.

- A1 Apple, [macOS 27 software licence agreement][a1], section 2B(iii).
- A2 Apple, [`virtualMachineLimitExceeded`][a2].
- A3 Framna, [Tartelet README][a3] and [installation wiki page][a3w].
- A4 Apple, [Running macOS in a virtual machine on Apple silicon][a4].
- S1 OpenAI, [Tart repository][s1].
- S2 OpenAI, [tart.run][s2].
- S3 Cirrus Labs, [Cirrus Runners][s3].
- S4 OpenAI, [Tart releases][s4].
- S5 OpenAI, [`OTel.swift`][s5].
- S6 OpenAI, [Tart licence][s6].
- S7 OpenAI, [Tart quick start][s7].
- S8 Cirrus Labs, [macOS image templates][s8].
- S9 OpenAI, [`Clone.swift`][s9].
- S10 OpenAI, [`Run.swift`][s10].
- S11 OpenAI, [`Root.swift`][s11].
- S12 OpenAI, [Tart FAQ][s12].
- S13 OpenAI, [`RemoteName.swift`][s13].
- S14 OpenAI, [Tart security overview][s14].
- S15 NIST, [NVD keyword search][s15].
- O1 OpenAI, [Orchard repository][o1].
- O2 OpenAI, [Orchard architecture and security][o2].
- P1 Parallels, [Parallels Desktop pricing][p1].
- P2 Parallels, [KB 128867, macOS virtual machines][p2].
- P3 NIST, [NVD search "Parallels Desktop"][p3].
- U1 Cua, [Cua repository][u1].
- U2 Cua, [Lume command reference][u2].
- U3 Cua, [Lume releases][u3].
- V1 Guilherme Rambo, [VirtualBuddy repository][v1].
- G1 GitHub, [Larger runners reference][g1].
- G2 GitHub, [Actions runner pricing][g2].

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[a1]: https://www.apple.com/legal/sla/docs/macOS27.pdf
[a2]: https://developer.apple.com/documentation/virtualization/vzerror/code/virtualmachinelimitexceeded
[a3]: https://github.com/framna-dk/tartelet
[a3w]: https://github.com/framna-dk/tartelet/wiki/Installing-Tartelet
[a4]: https://developer.apple.com/documentation/virtualization/running-macos-in-a-virtual-machine-on-apple-silicon
[s1]: https://github.com/openai/tart
[s2]: https://tart.run/
[s3]: https://cirrus-runners.app/
[s4]: https://github.com/openai/tart/releases
[s5]: https://raw.githubusercontent.com/openai/tart/main/Sources/tart/OTel.swift
[s6]: https://github.com/openai/tart/blob/main/LICENSE
[s7]: https://tart.run/quick-start/
[s8]: https://github.com/cirruslabs/macos-image-templates
[s9]: https://raw.githubusercontent.com/openai/tart/main/Sources/tart/Commands/Clone.swift
[s10]: https://raw.githubusercontent.com/openai/tart/main/Sources/tart/Commands/Run.swift
[s11]: https://raw.githubusercontent.com/openai/tart/main/Sources/tart/Root.swift
[s12]: https://tart.run/faq/
[s13]: https://raw.githubusercontent.com/openai/tart/main/Sources/tart/OCI/RemoteName.swift
[s14]: https://github.com/openai/tart/security
[s15]: https://nvd.nist.gov/vuln/search?sortOrder=6&sortDirection=2&keyword=tart%20macOS%20virtual%20machines&resultType=records
[o1]: https://github.com/openai/orchard
[o2]: https://tart.run/orchard/architecture-and-security/
[p1]: https://www.parallels.com/products/desktop/buy/
[p2]: https://kb.parallels.com/en/128867
[p3]: https://nvd.nist.gov/vuln/search?sortOrder=6&sortDirection=2&keyword=%22Parallels%20Desktop%22&resultType=records
[u1]: https://github.com/trycua/cua
[u2]: https://cua.ai/docs/lume/reference/cli
[u3]: https://github.com/trycua/cua/releases?q=lume&expanded=false
[v1]: https://github.com/insidegui/VirtualBuddy
[g1]: https://docs.github.com/en/actions/reference/runners/larger-runners
[g2]: https://docs.github.com/en/billing/reference/actions-runner-pricing
