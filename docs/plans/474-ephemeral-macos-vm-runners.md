# Ephemeral macOS VM runners plan (#474)

This plan carries [#474][474] from design to qualified throwaway macOS
GitHub Actions runners on the maintainer's Apple-silicon Mac. Canonical
policy lives in [decisions.md](../decisions.md),
[design-principles.md](../design-principles.md), the
[RFC-0004][rfc4] threat model, RFC-0008's
[Ephemeral macOS VM runners][rfc8-vm] section and the tool evaluation
records under [tool-evaluations](../engineering/tool-evaluations/README.md).
Move this file to `docs/plans/completed/` once [#474][474] closes
(`REQ-PRC-100`, `D65ce-045`).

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
  non-alerting, adds a pull-based local Mac check, and records the two
  macOS runner decisions in `docs/decisions.md`.
- [#374][374] (v0.0): makes `platforms.yml` report a cancelled matrix job
  when the workflow itself fails, which the self-hosted macOS legs inherit.

## Goal and constraints

The maintainer's Mac (Apple M5 Max, 128 GB, `D7141-149`) hosts the VMs,
and GitHub dispatches each Actions job to a runner that lives only inside
one throwaway VM. The host keeps no persistent runner, and the guest
receives no host keys, signing or notarization credentials, keychain,
shared folders, transcripts or corpus (`D7141-153`, `D7141-156`,
`D717a-017`). Only `main` pushes, schedules and manual runs on `main` use
the VM runners: the image's job-started hook refuses every other job, fork
pull requests included, and fork jobs keep a read-only token and no
secrets (`REQ-SEC-160`).

## Design summary

- **Hypervisor.** VMware Fusion runs no macOS guest on Apple silicon, so
  the commander chose Tart, on Apple's Virtualization.framework, with Anka
  only if Tart hits a roadblock (`D2f16-005`). Tart's licence is accepted
  for internal CI, with one VM at a time and no spend (`D2f16-006`); its
  Phase 2 trial still runs before anything is pinned.
- **Registration.** A host controller polls GitHub, opening no inbound
  port, and mints a repository just-in-time runner configuration for one
  matching job through a GitHub App installation token that stays on the
  host. The runner inside the VM runs at most one job, and GitHub removes
  it afterwards.
- **Lifecycle.** For each queued matching job the controller clones a VM
  from a digest-pinned image, boots it headless with network isolation,
  starts the runner with its just-in-time configuration, waits for the job
  to end, and stops and deletes the VM on success, failure, cancellation
  and timeout.
- **Routing.** Repository variable `MACOS_VM_RUNNER_JOBS` names the macOS
  legs that use the VM runners. It starts unset, so every leg stays on
  GitHub-hosted `xcode-27` until it qualifies.
- **Limits.** Apple's macOS licence allows at most two additional macOS
  instances per Mac; the controller runs one VM at a time (`D2f16-006`).
- **Runner account and the keychain.** The keychain is Apple's requirement,
  not a design choice: Tart's FAQ reports "an undocumented requirement from
  Virtualization.Framework (which Tart uses) to have an unlocked
  login.keychain available" ([Tart FAQ][tart-faq]), so VMs start only in a
  logged-in session. The controller therefore runs in a dedicated standard
  macOS account, `viewsesh-vmhost`, kept logged in, whose own login
  keychain serves the VMs and keeps the maintainer's keychain, signing
  credentials and data out of reach (`D2f16-007`). It is a different
  account from the credential-free account that runs the local Mac check
  of [#473][473]: this one holds the registration key and hypervisor
  access, so the two stay separate. Storing the GitHub App's private key in that
  keychain is a separate, recommended choice, following GitHub's advice to
  keep an App key in a key vault ([GitHub App best practices][gh-app]); a
  file readable only by the runner account would also work.

## Work sequence

Each step ends with its evidence; a step starts once the one before it is
done.

### Design (this pull request)

- Tool evaluation records for each candidate, the RFC-0004 threat-model
  and RFC-0008 runner amendments with their test plan rows, reviewed to
  `VERDICT: pass`, and this plan.
- Done when: the pull request is green and the commander approves it.

### Commander decisions and setup

Recorded: Tart (`D2f16-005`), its licence and limits (`D2f16-006`), the
dedicated runner account (`D2f16-007`), fork approval for all outside
contributors with `main`-only routing (`D2f16-008`), and the maintainer's
Mac as host (`D2f16-009`). Still open, with suggested answers under
"Unresolved questions" in RFC-0004 and RFC-0008:

- Which GitHub App mints the runner registrations: a second App with only
  repository Administration write and Actions read, whose key lives only on
  the runner host, or a widened `viewsesh-bot`.
- Gated setup steps the maintainer authenticates: creating that App,
  creating the dedicated standard `viewsesh-vmhost` account, and raising
  the fork approval setting before the first VM runner job.
- Done when: the open ruling is recorded in `docs/decisions.md` and each
  setup step is confirmed on the maintainer's Mac or in the repository
  settings.

### Tool trial on the maintainer's Mac

- Run Tart's Phase 2 test on the maintainer's Mac (`D7141-095`) once the
  commander approves installing it; an agent may then file the aitools
  tool request (`/tool-eval`).
- Done when: the record's status names the run, its version and result.

### Base image

- Add the pinned `actions/runner` release to `.github/tool-pins.json` with
  its own tool evaluation record. Build a macOS 27 image from Apple's IPSW
  with that runner release, the job-started hook and a generated guest
  password, and push it to a `nobul-tech` package registry. The image
  holds no toolchain; each job's workflow setup steps install it.
- Done when: a pull request records the image digest and a clone of that
  digest boots headless.

### Controller, test-first

- Write failing requirement-named tests for the RFC-0008 runner
  requirements, then the TypeScript controller (`npm run vm-runner`, a
  workspace under `tools/`), with independent pre-implementation review
  (`REQ-PRC-134`), compliance and code review.
- Done when: the tests pass in `npm run check` and the reviews pass.

### Workflow wiring

- Add the `vm-route`, `vm-runner-watch`, `vm-runner-release` and
  `vm-probe` jobs to `platforms.yml`. `vm-route` sends a macOS leg to the
  VM runner labels only when `MACOS_VM_RUNNER_JOBS` names it; every other
  leg stays on GitHub-hosted `xcode-27` as a best-effort leg.
- Done when: workflow checks pass and, with the variable unset, every
  macOS leg still runs on `xcode-27`.

### Environment qualification

- On the maintainer's Mac, run `qualify` through the `vm-probe` trials: a
  passing job, a failing job, a hung job cancelled by hand, a hung job
  stopped by `timeout-minutes`, a hung job stopped by the job limit, and
  the suite of `npm test`, `npm run test:git-preservation` and
  `scripts/bootstrap.sh`, proving teardown after each (`[environment]`).
- Done when: each trial is recorded under `## Environment evidence`, a
  pull request lists each qualified leg for the image digest before the
  leg enters `MACOS_VM_RUNNER_JOBS`, and the feature for these
  requirements turns `passing`.

## Risks

- Tart's licence is source-available rather than OSI open source, and its
  repository moved from Cirrus Labs to OpenAI; a roadblock sends the work
  to Anka under `D2f16-005`.
- GitHub lists ARM64 self-hosted runners as public preview.
- GitHub advises against self-hosted runners on public repositories; the
  design answers with one-job VMs, `main`-only triggers and host-held
  credentials.
- GitHub assigns no jobs to a runner left more than 63 days behind a newer
  release, so the base image is rebuilt within that window.

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[473]: https://github.com/nobul-tech/viewsesh/issues/473
[374]: https://github.com/nobul-tech/viewsesh/issues/374
[rfc4]: ../../rfcs/0004-threat-model.md
[rfc8-vm]: ../../rfcs/0008-repository-build-release.md#ephemeral-macos-vm-runners
[tart-faq]: https://tart.run/faq/
[gh-app]: https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app
