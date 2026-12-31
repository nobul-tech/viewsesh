# Ephemeral macOS VM runners plan (#474)

This plan carries [#474][474] from design to qualified throwaway macOS
GitHub Actions runners on the maintainer's Apple-silicon Mac. Canonical
policy lives in [decisions.md](../decisions.md),
[design-principles.md](../design-principles.md), the RFC-0004 and RFC-0008
amendments and the tool evaluation records under
[tool-evaluations](../engineering/tool-evaluations/README.md). Move this
file to `docs/plans/completed/` once [#474][474] closes (`REQ-PRC-100`,
`D65ce-045`).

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
`D717a-017`). Only `main` pushes, schedules and manual runs on `main` reach
the VM runners; pull requests from forks never do (`REQ-SEC-160`).

## Design summary

- **Hypervisor.** VMware Fusion runs no macOS guest on Apple silicon, so
  the design uses another hypervisor. Tart, on Apple's
  Virtualization.framework, is the recommended candidate, with Anka as the
  paid fallback; the tool evaluation records hold the evidence and the
  commander picks the tool at its Phase 2 gate.
- **Registration.** A host controller mints a repository just-in-time
  runner configuration for one job, through a GitHub App installation
  token that stays on the host. The runner inside the VM runs at most one
  job and GitHub removes it afterwards.
- **Lifecycle.** For each queued matching job the controller clones a VM
  from a digest-pinned image, boots it headless with network isolation,
  starts the runner with its just-in-time configuration, waits for the job
  to end, and stops and deletes the VM on success, failure, cancellation
  and timeout.
- **Limits.** Apple's macOS licence allows at most two additional macOS
  instances per Mac; the controller starts with one VM at a time.
  Virtualization.framework needs an unlocked login keychain, so the
  controller runs in a dedicated logged-in macOS user.

## Work sequence

Each step ends with its evidence; a step starts once the one before it is
done.

### Design (this pull request)

- Tool evaluation records for each candidate, RFC-0004 threat `T28` and
  RFC-0008 runner requirements with test plan rows, reviewed to
  `VERDICT: pass`, and this plan.
- Done when: the pull request is green and the commander approves it.

### Commander decisions

- Pick the hypervisor at its Phase 2 gate; accept or reject its licence.
- Create the GitHub App (repository Administration write and Actions read,
  installed on `viewsesh` only) and hold its private key in a keychain
  agents never read.
- Create the dedicated macOS user that runs the controller.
- Raise the fork pull-request approval policy to all outside contributors.
- Done when: each ruling is recorded as a decision in `docs/decisions.md`.

### Tool trial on the maintainer's Mac

- The commander runs the chosen tool's Phase 2 test command; an agent may
  file the aitools tool request then (`/tool-eval`).
- Done when: the record's status names the run, its version and result.

### Base image

- Build a macOS 27 image from Apple's IPSW, install the pinned
  `actions/runner` release and the toolchain pins, rotate the guest
  password, push it to a `nobul-tech` package registry, and record its
  digest.
- Done when: a clone of the digest boots headless and its toolchain check
  passes.

### Controller, test-first

- Write failing requirement-named tests for the RFC-0008 runner
  requirements, then the TypeScript controller under `tools/`, with
  independent pre-implementation review (`REQ-PRC-134`), compliance and
  code review.
- Done when: the tests pass in `npm run check` and the reviews pass.

### Workflow wiring

- Route the macOS legs of `platforms.yml` to the VM runner labels, keeping
  the GitHub-hosted legs as the best-effort fallback until qualification.
- Done when: workflow checks pass and a `main` run picks up a VM runner.

### Environment qualification

- On the maintainer's Mac, run `npm test`, `npm run test:git-preservation`
  and `scripts/bootstrap.sh` in a VM runner, and prove teardown after a
  passing job, a failing job and a timed-out job (`[environment]`).
- Done when: each run is recorded under `## Environment evidence` and the
  feature for these requirements turns `passing`.

## Risks

- Tart's licence is source-available rather than OSI open source, and its
  repository moved from Cirrus Labs to OpenAI.
- GitHub lists ARM64 self-hosted runners as public preview.
- GitHub advises against self-hosted runners on public repositories; the
  design answers with one-job VMs, `main`-only triggers and host-held
  credentials.
- A runner kept past 63 days without updating stops receiving jobs, so the
  base image is rebuilt on each runner release.

[474]: https://github.com/nobul-tech/viewsesh/issues/474
[473]: https://github.com/nobul-tech/viewsesh/issues/473
[374]: https://github.com/nobul-tech/viewsesh/issues/374
