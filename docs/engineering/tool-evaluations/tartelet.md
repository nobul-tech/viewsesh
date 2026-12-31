# Tartelet tool evaluation

This record evaluates Tartelet, a macOS app that runs self-hosted GitHub
Actions runners in Tart virtual machines, as the orchestrator for throwaway
macOS runners on the maintainer's Mac ([#474][474]). It records why the
design for #474 takes Tartelet's lifecycle as a model and writes its own
controller instead of depending on the app.

v1.0 (2026-12-31): first version, a desk evaluation for [#474][474].

## Status

Desk evaluation; Phase 2 not run; nothing installed. Every web fact below
was read in a real browser on 2026-12-31 (UTC); [Sources](#sources) gives
each URL.

## Verdict

**Not recommended as a dependency; useful as a reference design.**
Tartelet implements the one-job VM cycle #474 needs on top of
[Tart](tart.md), but it is a GUI app that, by inference, needs a logged-in
session; its last release is from June 2025; and it downloads the newest
runner at each boot instead of a pinned one.

## Use in viewsesh

None as a dependency. The controller in the
[#474 plan](../../plans/474-ephemeral-macos-vm-runners.md) follows the same
cycle (clone, boot, register for one job, run, delete) in TypeScript under
`tools/`, tested first, with the runner baked into a digest-pinned image.

## Facts and provenance

- **Publisher.** `github.com/framna-dk/tartelet`, an organization account,
  reached by redirect from `shapehq/tartelet` [S1].
- **Purpose.** "a macOS app that launches self-hosted GitHub Actions
  runners in virtual machines using Tart" that manages "up to two GitHub
  Actions runners in ephemeral virtual machines on a single host" [S1].
- **Adoption.** "830 stars" and "Contributors 13" [S1].
- **Releases.** The latest, 0.12.0, shipped on 2025-06-13T06:15:48Z [S2].
- **Lifecycle.** Tartelet clones a VM with Tart and boots it; a setup
  script "downloads the newest version of GitHub's runner application and
  registers the runner"; after the job "the runner automatically removes
  itself"; the VM shuts down and "Tartelet uses Tart to delete the virtual
  machine" [S1].
- **Timing.** Recreating a VM "takes about 25 - 30 seconds", and two VMs in
  parallel ran "about 12% slower" than one; the figures were "last updated
  in January/February 2023" [S1].
- **Scope and credentials.** Tartelet registers runners "on a GitHub
  organization or on a specified repository" through a GitHub App; the
  wiki asks organizations for "Organization: Self-hosted runners (Read and
  write)" and personal accounts for repository Administration (read and
  write) and Metadata (read-only) [S3]. The App's private key "is stored
  securely in the keychain of the host machine" [S3].
- **Concurrency.** "By default Tartelet will run a single virtual machine",
  and the setting goes up to two [S3]. The README calls two the most
  "Apple’s Virtualization framework allows us to run at once" [S1]; see
  [Apple's limits](tart.md#apples-limits).

## Licence and cost

The repository carries the "MIT license" [S1]; Tartelet costs nothing.
[Tart](tart.md), which it needs, carries its own licence.

## macOS 27 support

Tartelet runs whatever guest Tart runs, so macOS 27 guest support follows
the [Tart record](tart.md#macos-27-support). Its last release predates
macOS 27, and no statement about macOS 27 hosts was found.

## Headless lifecycle

Tartelet is driven through its settings and menu bar, and it uses Tart to
"clone, run, and delete virtual machines" [S3]; no command line of its own
was found. Building from source requires editing a keychain access group
so the app can "persist settings to the keychain" [S1]. Inference: the app
needs a logged-in desktop session, in addition to Apple's keychain need
described in the [Tart record](tart.md#headless-lifecycle).

## Image pinning

Tartelet runs a VM the operator created with Tart, for example from an
Apple restore image with `tart create --from-ipsw` [S3], so pinning
follows the [Tart record](tart.md#image-pinning). The runner itself is not
pinned: the setup script downloads the newest release at each boot [S1].

## Security history

The repository has a `SECURITY.md` with a reporting contact and shows
"There aren't any published security advisories" [S4].

## Hard blocks and yellow flags

No hard block was found: an organization publishes Tartelet under MIT, its
last release is 18 months old (under the two-year inactivity block), and it
has no published advisory.

- **No release in 12 months (yellow).** 0.12.0 is from 2025-06-13 [S2].
- **GUI app (yellow).** It stores its settings and key in the host
  keychain [S1, S3], so by inference it needs a logged-in desktop session.
- **Unpinned runner (yellow).** The newest runner downloads at each boot
  [S1], so a job could start on a runner version nobody reviewed.
- **Organization-first permissions (yellow).** For an organization the
  wiki asks for the organization "Self-hosted runners" permission and
  organization scope [S3]; a public repository's runner at organization
  scope needs a runner group open to public repositories [S6]; the plan
  for #474 avoids that by registering at repository scope.

## Install methods

| Method | Platforms | Trade-off |
| ------ | --------- | --------- |
| Signed ZIP from the release page, dragged into `~/Applications` [S5] | macOS with Tart installed | Needs Tart first; the wiki's Tart command is `brew install cirruslabs/cli/tart` [S5], older than the tap in the [Tart record](tart.md#install-methods) |
| Build from source with XcodeGen and SwiftGen [S1] | macOS | Needs keychain access group edits [S1] |
| Any method on Windows or Linux | none | A macOS app built on Tart [S1] |
| GitHub-hosted CI | none | Not used |

## Recommended method

None for [#474][474]. Read its source and wiki as a reference for the
controller's lifecycle.

## Phase 2 test

None proposed, because the verdict is not recommended. A trial would
register a runner on a repository, which needs a GitHub App the commander
creates; if the commander wants one, use a private scratch repository
rather than `viewsesh`, and record the runner version the setup script
downloaded.

## Platforms

| Platform | Health and evidence on 2026-12-31 (REQ-BLD-081) |
| -------- | ----------------------------------------------- |
| macOS 27 arm64 | Yellow. No macOS 27 statement found; last release 2025-06-13 [S2]; no local run. |
| Windows 11 | Not applicable. A macOS app [S1]. |
| Linux | Not applicable. A macOS app [S1]. |

## Alternatives

The #474 controller, written in the repository, is the chosen path. Orchard
and Anklet, the other orchestrators found, are described in the
[Tart](tart.md#alternatives) and [Anka](anka.md#github-actions-integration)
records.

## Sources

All read in a real browser on 2026-12-31 (UTC). `S3`, `S4` and `S5` were
read for this record; the rest come from the research for [#474][474] on
the same day.

- S1 Framna, [Tartelet repository and README][s1].
- S2 Framna, [Tartelet releases][s2].
- S3 Framna, [Configuring Tartelet][s3].
- S4 Framna, [Tartelet security overview][s4].
- S5 Framna, [Installing Tartelet][s5].
- S6 GitHub, [Managing access to self-hosted runners using groups][s6].

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[s1]: https://github.com/framna-dk/tartelet
[s2]: https://github.com/framna-dk/tartelet/releases
[s3]: https://github.com/framna-dk/tartelet/wiki/Configuring-Tartelet
[s4]: https://github.com/framna-dk/tartelet/security
[s5]: https://github.com/framna-dk/tartelet/wiki/Installing-Tartelet
[s6]: https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access
