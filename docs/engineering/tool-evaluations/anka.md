# Anka tool evaluation

This record evaluates Veertu's Anka, commercial macOS virtualization
software for CI, as the hypervisor for throwaway macOS GitHub Actions
runners on the maintainer's Apple-silicon Mac ([#474][474]). It is the
paid fallback if Tart, the commander's choice, hits a roadblock
(D2f16-005).

v1.0 (2026-12-31): first version, a desk evaluation for [#474][474].

## Status

Desk evaluation; Phase 2 not run; nothing installed. Every web fact below
was read in a real browser on 2026-12-31 (UTC); [Sources](#sources) gives
each URL.

## Verdict

**Recommend with disclosure, as the paid fallback to [Tart](tart.md).**
Anka is built for macOS CI: a full command line, macOS 27 guests, images in
its own registry or an OCI registry, and a GitHub Actions integration. Its
disclosures are cost beyond one VM, a free edition limited to laptops, a
host support table that stops at macOS 26, a privilege-escalation history,
advice to run every command as root, and a GitHub integration with little
adoption. Choose it only if Tart hits a roadblock (D2f16-005).

## Use in viewsesh

None unless the commander picks it at the Phase 2 gate. It would fill the
hypervisor role in the
[#474 plan](../../plans/474-ephemeral-macos-vm-runners.md): clone one VM per
queued `main` job, start it, run the just-in-time runner, then stop and
delete the VM.

## Facts and provenance

- **Product.** "Anka is self-hosted software, not SaaS." It is built on "a
  combination of custom and Apple hypervisor/virtualization technology"
  [S1]; the limits in [Apple's limits](tart.md#apples-limits) apply.
- **Releases.** "3.10.2 - November 17th, 2026", with 3.10.1 the day before
  [S2].
- **Host support.** The install page's Apple/ARM column marks macOS 13.x,
  14.x, 15.x and 26.x as supported; macOS 27 hosts are not listed [S3].
- **Local network prompt.** The first port-forward connection shows "Allow
  ankahv-arm64 to find devices on local networks", which "You will need to
  manually approve" [S3].

## Licence and cost

- Licensing is "determined based on host count and host model and not on
  CPU core count" [S4].
- "Anka Develop - Allows a developer to run a single VM at a time. Supported
  only on laptops (Macbook, Macbook Pro, and Macbook Air)." [S4]. In the
  feature table, Develop is "Free" and reads "No" for "Run more than 1 VM
  at a time"; "Runs on all macOS hardware models" reads "No (Macbook
  models only)" for Develop and "Yes" for Build [S4].
- The Anka Build offerings include "GitHub Actions" [S4]. Their prices are
  not published on the pages read; trial and sales contact only.
- "Licensing is not necessary if you’re using Anka Develop." [S3].

## macOS 27 support

- **Guest.** "macOS 27.2.1 (26B131)" is supported; it "Requires
  MobileDevice-27.2b2.pkg to be installed on the host." and "Requires
  setting a disk size of 50GB or more." [S5].
- **Host.** Not listed; the host table stops at macOS 26.x [S3]. The
  maintainer's Mac runs macOS 27, so host support is an open question.

## Headless lifecycle

```text
anka clone <template> runner-vm
anka start runner-vm
anka run runner-vm <command>
anka stop runner-vm
anka delete --yes runner-vm
```

- The command reference documents `clone` "Clone a VM", `start` "Start or
  resume a VM", `run` "Run a command inside of a VM", `stop` "Shut down a
  VM(s)" and `delete` "Delete a VM(s) and tags" [S6]. Their usage lines
  take the VM as `vmid`; `delete --yes` means "Do not expect user
  confirmation of the operation" [S6].
- The reference advises: "It’s suggested to just run all anka commands as
  root." [S6].
- Whether Anka runs without a logged-in session was not verified.
  Inference: Apple's keychain need, described in the Tart record's
  [headless lifecycle](tart.md#headless-lifecycle), likely applies.

## Image pinning

- Templates live in the Anka Registry "or in an OCI registry that you
  already use" [S1].
- Digest pinning of templates is unverified in the pages read; templates
  carry tags, which `delete` also removes [S6].
- Anka Develop has no "Ability to push/pull templates to the Anka Cloud
  Registry" [S4].

## GitHub Actions integration

- Veertu documents "Anklet GitHub Action plugins to run on-demand and
  ephemeral Anka macOS VMs" [S7].
- In Anklet a Receiver queues CI events in Redis and a Handler on each
  macOS host is "preparing a macOS VM, and registering the VM to the CI
  platform/tool" [S8]. Its plugins follow "Pick up job from DB -> Run Job
  -> Cleanup Job" and do "any VM deletion" without context cancellation
  [S8]. Inference: Anklet deletes the VM after the job.
- Anklet has "14 stars", "Contributors 6" and release v2.3.0, and its
  Receiver runs in "One linux container" [S8].

## Security history

NVD lists three records for "Veertu Anka", all published Oct 03, 2024 and
all in "Veertu Anka Build 1.42.0" [S9]:

- CVE-2024-41922 and CVE-2024-41163: directory traversal in the log files
  download and archive functionality, triggered by "an unauthenticated
  HTTP request" [S9].
- CVE-2024-39755: privilege escalation in "the node update functionality",
  where "A specially crafted PKG file can lead to execute priviledged
  operation" [S9].

Inference: 1.42.0 is a Build Cloud version, not a CLI version; the 3.10.2
CLI release notes require a Cloud Controller "1.50.0 or later" [S2].

## Hard blocks and yellow flags

No hard block was found for the current release: the three advisories name
Anka Build 1.42.0 [S9], and the November 2026 CLI release 3.10.2 needs a
Cloud Controller of 1.50.0 or later [S2].

- **Cost (yellow).** More than one VM at a time needs a paid Build licence
  [S4]; the price needs a sales contact.
- **Develop edition limited to laptops (yellow).** Develop runs only on
  "Macbook, Macbook Pro, and Macbook Air" [S4]. Open question: is the
  maintainer's Mac one of those models? Suggested answer: the commander
  checks the model; on a MacBook, trial Develop, since one VM at a time
  fits the planned concurrency; otherwise plan for a Build licence.
- **macOS 27 host unlisted (yellow).** Open question: does Anka 3.10.2
  support a macOS 27 host? Suggested answer: ask Veertu, and treat a
  missing answer as a Phase 2 failure.
- **Root advice and security history (yellow).** Running every command as
  root [S6] widens the effect of any flaw in the CLI; the published
  advisories include a privilege escalation, CVE-2024-39755 [S9].
- **Manual local network prompt (yellow).** The first port forward needs a
  person at the desktop [S3].
- **Low adoption of Anklet (yellow).** Fourteen stars, and its Receiver
  needs a Linux container and Redis [S8]; the #474 controller would
  replace it.
- **Unpinned installer (yellow).** The documented download URL serves the
  latest release [S3]; pin a versioned package and its SHA-256 instead.

## Install methods

| Method | Platforms | Trade-off |
| ------ | --------- | --------- |
| Universal PKG through the GUI [S3] | macOS 13 to 26 on Apple silicon or Intel [S3] | Interactive install |
| Terminal: `curl` the `anka-virtualization-latest` package, then `sudo installer -pkg <file> -tgt /` [S3] | Same | Scriptable, but the URL resolves to the latest release |
| Side-by-side versions with `anka-select` from 3.6.0 [S3] | Same | Keeps a known-good version beside a trial one; one is active at a time [S3] |
| Windows, Linux | none | Anka runs on macOS hosts [S3] |
| GitHub-hosted CI | none | No use |

## Recommended method

If chosen: the PKG of an exact version, its SHA-256 recorded in
`.github/tool-pins.json` on approval (REQ-SEC-199), installed after Veertu
confirms macOS 27 host support and the licence that covers the maintainer's
Mac.

## Phase 2 test

For the commander to run on the maintainer's Mac only if Tart hits a
roadblock (D2f16-005, D7141-095). Nothing here runs until then. The clone
needs a macOS 27 template made first with `anka create` "Creates a VM
Template" [S6], which for a 27.2.1 guest needs MobileDevice-27.2b2.pkg on
the host [S5].

```text
sudo installer -pkg <anka-package>.pkg -tgt /
anka version
anka clone <macos-27-template> phase2-vm
anka start phase2-vm
anka run phase2-vm sw_vers
anka stop phase2-vm
anka delete --yes phase2-vm
```

Pass: `anka version` prints the installed version, the clone boots a
macOS 27 guest, `run` prints the guest's macOS version, and `stop` and
`delete` exit 0. Record any local network prompt, the licence the run
used, and each exit status in this record's status.

## Platforms

| Platform | Health and evidence on 2026-12-31 (REQ-BLD-081) |
| -------- | ----------------------------------------------- |
| macOS 27 arm64 | Yellow. macOS 27 guests supported [S5]; macOS 27 host unlisted [S3]; no local run. |
| Windows 11 | Not applicable. Anka runs on macOS hosts [S3]. |
| Linux | Not applicable. Anka runs on macOS hosts [S3]. |

## Alternatives

[Tart](tart.md) is recommended; [UTM](utm.md) is free but weak for
unattended runners; [VMware Fusion](vmware-fusion.md) is excluded;
[Tartelet](tartelet.md) is a reference design. The Tart record's
alternatives section covers Parallels Desktop, Lume, VirtualBuddy, Orchard
and GitHub-hosted larger runners.

## Sources

All read in a real browser on 2026-12-31 (UTC). `S3` was read for this
record; the rest come from the research for [#474][474] on the same day.
The independent review re-read S1 to S9 the same day.

- S1 Veertu, [Anka documentation home][s1].
- S2 Veertu, [Anka Virtualization CLI release notes][s2].
- S3 Veertu, [Installing Anka][s3].
- S4 Veertu, [Anka licensing][s4].
- S5 Veertu, [Supported macOS versions][s5].
- S6 Veertu, [Command line reference][s6].
- S7 Veertu, [GitHub Actions integration][s7].
- S8 Veertu, [Anklet repository][s8].
- S9 NIST, [NVD search "Veertu Anka"][s9].

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[s1]: https://docs.veertu.com/anka/
[s2]: https://docs.veertu.com/anka/anka-virtualization-cli/release-notes/
[s3]: https://docs.veertu.com/anka/anka-virtualization-cli/getting-started/installing-the-anka-virtualization-package/
[s4]: https://docs.veertu.com/anka/licensing/
[s5]: https://docs.veertu.com/anka/anka-virtualization-cli/getting-started/creating-vms/supported-macos-versions/
[s6]: https://docs.veertu.com/anka/anka-virtualization-cli/command-line-reference/
[s7]: https://docs.veertu.com/anka/plugins-and-integrations/controller-less/github-actions/
[s8]: https://github.com/veertuinc/anklet
[s9]: https://nvd.nist.gov/vuln/search?sortOrder=6&sortDirection=2&keyword=%22Veertu%20Anka%22&resultType=records
