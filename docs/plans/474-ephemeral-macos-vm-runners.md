# Ephemeral macOS VM runners plan (#474)

This plan carries [#474][474] from design to qualified throwaway macOS
GitHub Actions runners on the maintainer's Apple-silicon Mac. The design
and its requirements live in Proposed [RFC-0043][rfc43]; the threat lives
in [RFC-0004][rfc4] T28; the evidence for the tool choice lives in the
[tool evaluation records](../engineering/tool-evaluations/README.md); the
rulings live in [decisions.md](../decisions.md). This plan holds only the
sequence and its open items. Move it to `docs/plans/completed/` once
[#474][474] closes (`REQ-PRC-100`, `D65ce-045`).

v1.0 (2026-12-31): first version, written with the design pull request for
[#474][474].

## Open issues

- [#474][474] (this plan; v0.0): build automated infrastructure that
  provisions, wires, runs and decommissions throwaway macOS GitHub Actions
  runners on Apple-silicon Mac hardware. GitHub-hosted `xcode-27` runners
  failed to start within 15 minutes, and a persistent self-hosted runner on
  the maintainer's daily Mac would expose signing keys, credentials and
  transcripts.
- [#473][473] (v0.0; lands before this plan's design pull request): makes
  the GitHub-hosted macOS legs of `platforms.yml` optional and
  non-alerting, adds a pull-based local Mac check under its own
  credential-free account, and records the two macOS runner decisions in
  `docs/decisions.md`.
- [#486][486] (v0.0; blocks #474): makes the repository settings tool hold
  fork pull-request workflow approval at all outside contributors instead
  of first-time contributors, as `D2f16-008` requires before the first VM
  runner job.
- [#374][374] (v0.0): makes `platforms.yml` report a cancelled matrix job
  when the workflow itself fails.

## Rulings

- `D2f16-005`: Tart is the hypervisor; VMware Fusion runs no macOS guest on
  Apple silicon; Anka only if Tart hits a roadblock.
- `D2f16-006`: Tart's licence is accepted for internal CI; one VM at a
  time; no spend.
- `D2f16-007`: a dedicated standard account, `viewsesh-vmhost`, kept logged
  in, runs the controller. It is separate from the credential-free account
  of [#473][473]'s local check, because this one holds the registration
  key and hypervisor access.
- `D2f16-008`: fork approval for all outside contributors; only `main`
  pushes, schedules and manual runs reach the VM runners.
- `D2f16-009`: the maintainer's Mac hosts the VMs, and GitHub's own Actions
  dispatch delivers each job, with no inbound connection to the Mac.
- `D2f16-015`: a second GitHub App, `viewsesh-runner`, registers the
  runners; its key lives only in the runner account.
- `D2f16-018`: the design lives in Proposed RFC-0043, its security
  requirements included until the commander accepts it.
- `D2f16-019`: the rule that no token enters a VM covers the App's
  installation tokens and its key; a VM receives only GitHub's one-job
  runner configuration.
- `D2f16-020`: the security requirements stay in RFC-0043 after its
  acceptance, and RFC-0004 T28 points to them.

## Why the runner account needs a keychain

The keychain is Apple's requirement, not a design choice: Tart's FAQ
reports "an undocumented requirement from Virtualization.Framework (which
Tart uses) to have an unlocked login.keychain available"
([Tart FAQ][tart-faq]), so VMs start only inside a logged-in session. The
runner account's own login keychain serves the VMs, which keeps the
maintainer's keychain, signing credentials and data out of reach. Storing
the App's private key in that keychain is a separate, recommended choice,
following GitHub's advice to keep an App key in a key vault
([GitHub App best practices][gh-app]); a file readable only by the runner
account would also work.

## Work sequence

RFC-0043's "Bring-up and requalification" list is the single ordered
sequence, with an owner and a gate for every step; the delivery steps
below map onto it. Each ends with its evidence, and steps marked
"commander" wait for his word.

1. **Design (this pull request).** Tool records, Proposed RFC-0043, threat
   T28 and this plan, reviewed to `VERDICT: pass`. Done when the pull
   request is green and the commander approves it.
2. **Prerequisites.** [#473][473] and [#486][486] merge, and the settings
   tool applies the new approval setting. Done when
   `npm run repo:settings -- --check` exits 0.
3. **Commander rulings still open** (RFC-0043 "Unresolved questions"):
   the root-owned install of the Softnet network helper, the gateway
   reach it leaves and the listener of the qualification's network
   probe; Tart's and Softnet's trial approval; and the registration
   key's residual risk at App creation. The commander's acceptance of
   RFC-0043 comes before the first qualification.
4. **Gated host setup the maintainer authenticates.** The runner account,
   then Tart's trial with Softnet in that account, the pinned Tart and
   Softnet installs, the App and its key.
5. **Controller, workflow and checks, test-first.** Failing
   requirement-named tests, independent pre-implementation review
   (`REQ-PRC-134`), then the implementation by a different agent, with
   compliance and code review, landing with the routing variable unset.
6. **Image, pin and qualification.** Build the image, pin it, run
   `qualify` with its trials on the maintainer's Mac (`[environment]`),
   and land the evidence pull request.
7. **Switch on.** Start the controller and enable the routing variable.
   Done when `status` exits 0 and the three `F-VMR` features turn
   `passing` together.

## Risks

- Tart's licence is source-available rather than OSI open source, and its
  repository moved from Cirrus Labs to OpenAI; a roadblock sends the work
  to Anka under `D2f16-005`.
- GitHub lists ARM64 self-hosted runners as public preview.
- GitHub advises against self-hosted runners on public repositories; the
  design answers with one-job VMs, `main`-only triggers and host-held
  credentials.
- Softnet runs with root privileges and still lets a guest reach the host
  at the gateway address, pending the commander's ruling.

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[473]: https://github.com/nobul-tech/viewsesh/issues/473
[486]: https://github.com/nobul-tech/viewsesh/issues/486
[374]: https://github.com/nobul-tech/viewsesh/issues/374
[rfc4]: ../../rfcs/0004-threat-model.md
[rfc43]: ../../rfcs/0043-ephemeral-macos-vm-runners.md
[tart-faq]: https://tart.run/faq/
[gh-app]: https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app
