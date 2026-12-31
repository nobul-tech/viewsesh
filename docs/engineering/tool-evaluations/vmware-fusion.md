# VMware Fusion tool evaluation

This record evaluates Broadcom's VMware Fusion Pro as the hypervisor for
throwaway macOS GitHub Actions runners on the maintainer's Apple-silicon
Mac. [#474][474] names it first, so the record states why it is excluded
and which tool takes its place.

v1.0 (2026-12-31): first version, a desk evaluation for [#474][474].

## Status

Desk evaluation; Phase 2 not run; nothing installed. [Sources](#sources)
gives each URL and its read date.

## Verdict

**Not recommended: excluded for [#474][474].** A Broadcom author's
community article on Arm guests says: "The Arm variants of the macOS
operating system is not supported in a Fusion VM." [S1]. Apple silicon is
an Arm platform, so on the maintainer's Mac Fusion cannot host the macOS
runner VMs. This is a hard block for this use, not a finding against
Fusion for Linux or Windows guests. The [Tart record](tart.md) holds the
recommended replacement.

## Use in viewsesh

None. The macOS runner design in the
[#474 plan](../../plans/474-ephemeral-macos-vm-runners.md) needs a macOS
guest, which Fusion does not provide on Apple silicon.

## Facts and provenance

- **macOS guests.** Section "9. macOS" of the community article states the
  line quoted in the verdict [S1]. No `knowledge.broadcom.com`
  knowledge-base copy of that text was found.
- **Host support.** The 26H2 release notes list "macOS 27 Golden Gate
  (Apple Silicon only)" as a host and say "support for Intel-based
  (x86_64) Mac computers will be deprecated" [S2].
- **Release and cadence.** "VMware Fusion Pro 26H2 | 17 DEC 2026 | Build
  25993742" [S2]; the FAQ promises "two major releases per year" [S3].
- **Headless control.** `vmrun` takes a `nogui` option that "suppresses the
  Fusion Pro interface, including the startup dialog box, to allow
  noninteractive scripting", with `start`, `stop`, `clone` (`full` or
  `linked`), `deleteVM`, `runProgramInGuest` and `getGuestIPAddress` [S4].
  None of it helps without a macOS guest.
- **Downloads.** The FAQ describes a manual download after "Broadcom
  Profile Registration" and an export compliance review [S3].

## Licence and cost

- Fusion Pro is "available at no charge for all use cases, including
  personal, educational, and commercial use." [S3].
- Free users are "not entitled to support through the Broadcom Global
  Support Team" [S3].

## macOS 27 support

Fusion 26H2 supports a macOS 27 host on Apple silicon [S2], but it runs no
Arm macOS guest [S1], so no macOS 27 guest is possible.

## Headless lifecycle and image pinning

Not applicable: with no macOS guest there is nothing to clone, boot, pin
or destroy for this use. Image handling, network isolation, shared folders
and concurrency were therefore not researched.

## Security history

- The 26H2 notes say "This release resolves CVE-2026-149556,
  CVE-2026-149557, CVE-2026-149558, and CVE-2026-149563." [S2].
- An NVD keyword search for "VMware Fusion" returned "1–25 of 70"; the
  newest, CVE-2026-41702, is a setuid time-of-check race that can
  "escalate privileges to root" [S5].
- The FAQ notes "there is a gap in automated update notifications" [S3].

## Hard blocks and yellow flags

- **Hard block for this use.** No macOS guest on Apple silicon [S1].
- **Security history (yellow).** Seventy NVD records [S5], and the newest
  release resolves four CVEs [S2]; an install would need prompt manual
  updates given the notification gap [S3].
- **No support (yellow).** Free use comes without Broadcom support [S3].
- **Gated download (yellow).** Profile registration and an export
  compliance review gate the manual download [S3], so installs cannot be
  scripted from the pages read.

## Install methods

| Method | Platforms | Trade-off |
| ------ | --------- | --------- |
| Broadcom download after profile registration [S3] | macOS on Apple silicon [S2] | Manual, gated download; the pages read document no package manager path |
| Windows, Linux | not evaluated | Outside #474, which needs a macOS host |
| GitHub-hosted CI | none | No use |

## Recommended method

None. Do not install Fusion for [#474][474].

## Phase 2 test

None proposed. The exclusion rests on Broadcom's statement [S1]; if the
commander wants to confirm it, a trial would try to create a macOS guest in
Fusion 26H2 on the maintainer's Mac and expect Fusion to refuse it.

## Platforms

| Platform | Health and evidence on 2026-12-31 (REQ-BLD-081) |
| -------- | ----------------------------------------------- |
| macOS 27 arm64 | Red for this use. Host supported [S2]; macOS guests unsupported [S1]; no local run. |
| Windows 11 | Not evaluated; outside #474. |
| Linux | Not evaluated; outside #474. |

## Alternatives

[Tart](tart.md) is recommended; [Anka](anka.md) is the paid fallback;
[UTM](utm.md) and [Tartelet](tartelet.md) have their own records, and the
Tart record's alternatives section covers Parallels Desktop, Lume,
VirtualBuddy, Orchard and GitHub-hosted larger runners.

## Sources

All read in a real browser on 2026-12-31 (UTC) by the research for
[#474][474]. The FAQ is a PDF whose text was read in the browser tab.

- S1 Broadcom community, [Compatibility considerations for Arm guest
  operating systems in Fusion VMs on Apple silicon][s1], 2026-12-02.
- S2 Broadcom, [VMware Fusion 26H2 release notes][s2].
- S3 Broadcom, [Desktop hypervisor FAQs][s3] (PDF).
- S4 Broadcom, [Syntax of vmrun commands][s4] (Fusion Pro 25H2).
- S5 NIST, [NVD search "VMware Fusion"][s5].

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[s1]: https://community.broadcom.com/vmware-cloud-foundation/blogs/jahnin-rajamoni/2026/12/02/compatibility-considerations-for-arm-guest-operating-systems-in-fusion-vms-on-apple-silicon
[s2]: https://techdocs.broadcom.com/us/en/vmware-cis/desktop-hypervisors/fusion-pro/26H2/release-notes/vmware-fusion-26h2-release-notes.html
[s3]: https://www.vmware.com/docs/desktop-hypervisor-faqs
[s4]: https://techdocs.broadcom.com/us/en/vmware-cis/desktop-hypervisors/fusion-pro/25H2/using-vmware-fusion/using-the-vmrun-command-to-control-virtual-machines/running-vmrun-commands/syntax-of-vmrun-commands.html
[s5]: https://nvd.nist.gov/vuln/search?sortOrder=6&sortDirection=2&keyword=%22VMware%20Fusion%22&resultType=records
