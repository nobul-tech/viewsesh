---
rfc: "0043"
status: Proposed
created: "2026-12-31"
version: "1.0"
target:
  - v0.0
description: "Throwaway macOS VM runners on the maintainer's Mac: one VM per job, a host controller, a separate best-effort VM workflow, queue watch, image pinning and qualification."
authors:
  - "mission M469f-004-rfc-amendments"
  - "mission M469f-008-rfc-sec-move"
requires:
  - "0000"
  - "0004"
  - "0008"
supersedes: []
superseded_by: []
---

# RFC-0043: Ephemeral macOS VM runners

Versions:

- v1.0 (2026-12-31, missions M469f-004-rfc-amendments and
  M469f-008-rfc-sec-move, `#474`; `D2f16-005` to `009`, `D2f16-015`,
  `D2f16-016`) states the first proposal, target v0.0: `REQ-VMR-001` to
  `025` (the security rules are `REQ-VMR-018` to `025`), the Design,
  `TC-0043-01` to `25` with paired negative controls (`REQ-GOV-029`) and
  sources `S1` to `S24`; RFC-0004 `T28` is the threat mapping.
  Just-in-time runner configurations meet the one-job intent of #474's
  `--ephemeral` wording.

## Summary

A controller on the maintainer's Mac serves each macOS job of a separate
GitHub Actions workflow from a throwaway virtual machine: it clones a VM
from a pinned image, registers it with GitHub for one job, and destroys
it when the job ends. This RFC specifies the controller, the dedicated
account it runs in, the registration identity, the VM workflow with its
routing and queue watch, the image, and the qualification on the Mac.
REQ-VMR-018 to 025 hold the security rules, which
[RFC-0004](0004-threat-model.md) threat T28 maps. VM jobs are best effort
in v0.0: they gate nothing and open no issue.

## Motivation

GitHub-hosted `xcode-27` jobs twice found no runner within 15 minutes in
one `platforms.yml` run (S12), and GitHub's limits page says hosted macOS
jobs can start late under high demand (S13). The commander ordered
infrastructure that provisions, wires, runs and decommissions throwaway
macOS runners (#474, S12) and ruled that his Mac hosts the VMs, with
GitHub's own dispatch delivering each job and no inbound connection to
the host (D2f16-009). He chose Tart as the hypervisor, accepted its
licence for internal CI with one VM at a time and no spend (D2f16-005,
D2f16-006), approved a dedicated standard account for the controller
(D2f16-007), approval for all outside contributors with `main`-only
routing (D2f16-008), a second GitHub App for runner registration
(D2f16-015), and this RFC as the design's home (D2f16-016); S24 holds his
words.

The users are the maintainer, who operates the host, and the session
commander and agents, who read the VM workflow's results. D717a-017 kept
self-hosted runners away from this public repository; the later order
departs from that reasoning for the VM workflow's macOS jobs only, and
harness evaluation stays as D717a-017 sets it (RFC-0004 T26). The
GitHub-hosted macOS jobs and the local macOS check of #473 stay in place
beside the VM workflow. Building and installing wait for the gated steps
each decision names and for "Unresolved questions".

## Requirements

IDs are REQ-VMR-001 to 099
([reserved ranges](README.md#requirement-id-ranges)). The Design holds
the tables these rows cite. REQ-VMR-001 to 017 hold the controller, the
VM workflow, the image and the qualification; REQ-VMR-018 to 025 hold
the security rules of [RFC-0004](0004-threat-model.md) threat T28.
Terms:

- **Runner host**: the maintainer's Mac, which hosts the VMs (D2f16-009).
- **Runner account**: the dedicated standard macOS account
  `viewsesh-vmhost` in whose logged-in session the controller runs
  (D2f16-007).
- **VM runner**: a GitHub Actions runner application inside a throwaway
  macOS VM on the runner host, for one job.
- **Runner controller**: the repository's tool that provisions, registers,
  watches and destroys VM runners (`npm run vm-runner`).
- **Runner configuration**: the controller workspace's one committed JSON
  file; **host settings**: an untracked file in the controller's state
  directory.
- **Runner image**: the local VM image whose content SHA-256 the runner
  configuration pins.
- **VM workflow**: `.github/workflows/macos-vm.yml`; a **VM job** is a job
  of it whose `runs-on` is the **VM runner label set** (`self-hosted`,
  `macOS`, `ARM64`, `viewsesh-macos-vm`).
- **Matching job**: a queued VM job of a VM-workflow run in
  `nobul-tech/viewsesh` whose event is `push`, `schedule` or
  `workflow_dispatch` and whose ref is `refs/heads/main`.
- **Destroy**: stop a VM and delete it with its disk; a VM or registration
  that is already gone counts as removed.
- **Refuse**: start no VM and name the failed preflight check, the finding
  and the repair; a command refuses at its start by exiting 4, and `run`
  refuses later by writing a `preflight` record and checking again before
  each clone.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-VMR-001 | The runner controller shall be one TypeScript npm workspace under `tools/` that imports the Node standard library only, run as `npm run vm-runner -- <command>`, and shall validate the runner configuration against the key table of Design, "Configuration" before any other action; if the file is missing or malformed, holds a key outside that table or a value outside its key's form, sets a VM count other than 1, breaks its timing rule, or lists qualified jobs for a digest other than the pinned one, then every command shall exit 2 naming the file, the JSON pointer and the expected form without contacting GitHub or the hypervisor, and the author shall repair the file and rerun `npm run vm-runner -- self-test` (D7141-035, D2f16-006, D40ff-008). [example] | v0.0 |
| REQ-VMR-002 | Each controller command shall follow its row of the command table (Design, "Commands"): `run`, `once`, `cleanup`, `qualify` and `update` take the host's single lock, `status` and `self-test` only read, and the controller judges which VMs and registrations belong to a running lifecycle from its state file alone; `once` shall wait at most the configured time for a matching job and exit 0 when none arrives, and on a termination signal `run` shall take no new job, destroy its VM, remove its registration and exit 0; if a lock-taking command starts while a live process holds the lock, then it shall exit 3 naming the holder's process ID, command and start time and change nothing, and the maintainer shall stop that process, or run `cleanup` once it no longer exists, and start again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-003 | When the controller serves a matching job, it shall, in this order, re-hash the runner image and compare it with the pin, clone a VM named with its prefix and a serial number, boot it without a window, wait for the guest to answer, mint the just-in-time configuration, start the runner application in the guest, wait for the runner's job to end and destroy the VM, recording per step in its state file and log the VM name, step, outcome and duration and, once GitHub's API shows which job the runner took, that job's run and job IDs as the API gives them, and no token, configuration or guest output (#474). [example] [environment] | v0.0 |
| REQ-VMR-004 | If a lifecycle step before the job starts fails or passes its configured limit, then the controller shall destroy the VM, remove the registration it created and try again with a new VM, three attempts in all, after which it shall write a `provisioning-failure` record naming the step and the last error, start no VM until its preflight checks next pass (it repeats them every ten minutes under `run`) and exit 1 from `once`, and the maintainer shall repair the named step and confirm with `self-test`; if a started runner takes no job within the assignment limit, or no matching job remains queued, then the controller shall destroy the VM, remove the registration, log an `assignment-timeout` event and go on polling (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-005 | The controller shall run one VM at a time, within the configured CPU, memory and disk sizes (D2f16-006). [example] [environment] | v0.0 |
| REQ-VMR-006 | The controller shall find matching jobs by listing the queued and in-progress runs of the VM workflow on `main` and their queued jobs through GitHub's REST API over outbound HTTPS at the configured interval, and shall open no listening port on the runner host (D2f16-009); after a response that names a retry time it shall wait that long, and after any other error it shall double its wait from the poll interval up to five minutes; if no poll succeeds for the configured outage limit, then it shall write a `github-unreachable` record with the last status, let a running VM finish, start no VM until a poll succeeds and clear the record then, and the maintainer, who reads the record in `status`, shall restore the network or the App's access (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-007 | Each VM job shall set `timeout-minutes` to 30 or less, and the controller shall destroy the VM of a runner whose job has been in progress, by the host's wall clock with time asleep included, longer than the configured job limit, logging a `job-limit` event with the run and job IDs, which Design, "Records and events" gives the session commander to follow up on the run; if the workflow check finds a VM job with no `timeout-minutes`, or with one above 30 or not below the configured job limit, then it shall fail naming the job and both values, and the author shall correct the timeout or the limit and rerun `npm run check` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-008 | When `run`, `once` or `qualify` starts, and when `cleanup` runs, the controller shall destroy every VM and remove every runner registration that carries its name prefix and that its state file gives to no live lifecycle, and print each one; `cleanup` shall also clear the `job-refused` and `refusal-limit` records, as the maintainer's acknowledgement; if a removal fails, then REQ-VMR-019's rule shall apply, `cleanup` shall exit 1 naming the item and the error, and the maintainer shall remove the item with the hypervisor's own command or GitHub's runner settings and rerun `cleanup` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-009 | The VM workflow shall run on `push` to `main`, a nightly schedule and `workflow_dispatch` only, in a concurrency group of its own that cancels no run in progress, and shall hold only the jobs of the job table (Design, "VM workflow"): `route` and `watch` on a GitHub-hosted Linux runner, and VM jobs that need `route`, name the VM runner label set as a literal list, hold `contents: read` only and repeat the steps of `platforms.yml`'s macOS test and bootstrap work; a VM job's result shall fail no job of another workflow and open no issue, and the GitHub-hosted macOS jobs and the local macOS check (#473) shall keep running beside the VM workflow; if the workflow check (`tools/repo-check`, in `npm run check`) finds another trigger, job or permission in the VM workflow, or a VM job whose steps differ from its `platforms.yml` twin's, then it shall fail naming the job and the difference, and the author shall align the workflow and rerun `npm run check` (D2f16-008, D40ff-008). [example] | v0.0 |
| REQ-VMR-010 | The `route` job (`npm run ci:vm-runner-route`; `contents: read` and `actions: read`) shall output `true` for a VM job only when the ref is `refs/heads/main`, the repository is `nobul-tech/viewsesh`, repository variable `MACOS_VM_RUNNERS_ENABLED` is `true`, the runner configuration lists the job as qualified for the pinned digest and routing is not paused (REQ-VMR-012), and `false` otherwise, reading no configuration and no run history while the variable is not `true`; for `vm-probe` it shall output `true` on a `workflow_dispatch` run of `main` whose `vm_probe` input names a trial, whatever the variable holds; a VM job shall start only on `true`; if the variable is `true` and a VM job is not qualified, then `route` shall output `false` for it, name the job in a warning in the job summary and exit 0, and the session commander shall have the job qualified (REQ-VMR-015) or leave it off (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-011 | While a run of the VM workflow has a routed VM job, its `watch` job (`npm run ci:vm-runner-watch`; `contents: read` and `actions: write`; checkout and Node setup with no dependency install; a `timeout-minutes` above the sum, over the routed VM jobs, of each job's timeout plus the queue cap) shall poll the run's jobs every 30 seconds with the backoff of REQ-VMR-006 and end with outcome `served`, exit 0, once a runner has taken every routed VM job, whatever the jobs' results; if a routed VM job stays queued for a continuous time above the configured queue cap during which no VM job of the run is in progress, the controller's provisioning and refusals included, then the watch shall record outcome `stalled` with the job and the minutes, request cancellation of its own run and of no other, and exit 1; if GitHub's API fails for ten minutes, then it shall record outcome `watch-error` and exit 1 without cancelling; after either the session commander shall read the run and the maintainer shall run `npm run vm-runner -- status` in the runner account and repair what it names before a new run is started (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-012 | If the two latest `push` or `schedule` runs of the VM workflow on `main` that had a routed VM job both ended `stalled`, and no later run with a routed VM job ended `served`, then `route` shall treat routing as paused: output `false` for every VM job except `vm-probe`, write `paused` with both run IDs to the job summary and exit 0, until a `vm-probe` trial ends `served`, which the maintainer runs after `self-test` passes; if `qualify` fails, or a guest-to-host advisory for the hypervisor or macOS has no fixed release installed on the runner host, then the maintainer shall stop the controller and set `MACOS_VM_RUNNERS_ENABLED` to `false`, and shall set it to `true` again only after `self-test` and `qualify` pass on the runner host, with a new evidence pull request when the committed qualified entry changes; while routing is off or paused, macOS proof rests on the GitHub-hosted macOS jobs and the local macOS check (#473) (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-013 | The runner image shall be built on the runner host by a committed procedure from the Apple restore image and the runner application release that the runner configuration pins by version and SHA-256, the runner release at least 30 days after its publication (RFC-0004 REQ-SEC-199's age), shall hold the job-started hook of REQ-VMR-021, a guest password generated at build time and no token, key, repository checkout, transcript or default account of an upstream template, and shall enter use only through a pull request that records its content SHA-256, runner release and hook SHA-256 in the runner configuration; if the configuration check finds a runner release younger than 30 days at the commit's date, then it shall fail naming the release and its eligible date, and the author shall pin an eligible release; `status` shall print the rebuild-by date, 63 days after GitHub published the first runner release newer than the image's, and shall write a `rebuild-due` record from 14 days before it, on which the maintainer shall rebuild the image and have it qualified (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-014 | `npm run vm-runner -- self-test` shall run every preflight check of Design, "Preflight checks" without changing state, print one line per check and exit 0 when all pass, and `run`, `once` and `qualify` shall run the same checks at their start and before each clone; if a check fails, then the command shall refuse, naming the check, the finding and the repair command, and the maintainer shall apply the repair and rerun `self-test`; `npm run vm-runner -- status` shall print the lock holder, the VMs in the state file, each standing record with its age, recent events, the image's rebuild-by date and the state directory's free space against the log cap, exit 0 when no record stands and 1 otherwise, and, run from another account, print only that it must run in the runner account and exit 4 (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-015 | Before a pull request lists a VM job as qualified, `npm run vm-runner -- qualify` shall pass on the runner host for the pinned image and that pull request shall record its summary under `## Environment evidence` (D65ce-038), the committed qualified entry naming the image digest, the hypervisor release and the host's macOS major version; `qualify` shall take the lock, serve only its own trials and check, in a VM cloned from the pinned image: the hook's SHA-256 and the absence of the contents REQ-VMR-013 forbids; that the hook refuses a pull-request event, a ref other than `main`, another repository, another workflow file and a job whose workflow sets `GITHUB_EVENT_NAME`, `GITHUB_REF`, `GITHUB_WORKFLOW_REF` and the hook's own setting in `env:`, and accepts a matching job; the network and host-file probes of REQ-VMR-023 and 024; and, through `vm-probe` trials that the maintainer dispatches and cancels with his own `gh` while `qualify` waits, that the VM and its registration are gone after a passing job, a failing job, a cancelled job, a job GitHub ends at its timeout and a job the controller ends at a job limit lowered for the trial, and that `npm test`, `npm run test:git-preservation` and `scripts/bootstrap.sh` pass on a VM runner; on success it shall write a host receipt naming the digest, hypervisor release, macOS major version and hook SHA-256; if any check fails, then `qualify` shall exit 1 naming it and write no receipt, REQ-VMR-012 shall apply, and the maintainer shall repair the cause, rebuild the image when its contents failed, and rerun `qualify` (D7141-149, D2f16-009, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-016 | The controller shall take from a guest only the exit statuses of the commands it starts there and one byte stream of the runner application's output, shall base no decision on that stream, and shall write it, as bytes it neither runs nor posts to GitHub (D7141-029), to a file it names itself in a per-job directory under the runner account's state directory, created owner-only and opened for exclusive creation without following links, cutting it at the configured per-job cap; it shall delete log files older than 30 days at start, naming each in its log; if the stream passes the cap or the file cannot be created or written, a destination that already exists or is a link included, then the controller shall stop writing, log a `log-capture` event with the VM name and reason, and still destroy the VM, and the maintainer, who sees free space against the cap in `status`, shall free space or raise the cap by pull request (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-017 | The runner account shall hold its own clone of the public repository, fetched anonymously, and `npm run vm-runner -- update` shall be the one way the controller's code and configuration change there: it shall take the lock, fetch `origin/main`, print the commits and the changed paths under the controller workspace and the pinned Node release since the checked-out commit, and move the checkout to `origin/main` only after the maintainer confirms; preflight shall compare the checkout's runner configuration with `origin/main`'s; if they differ, then the controller shall refuse naming both commits and the `update` command, and the maintainer shall read the printed changes and run `update` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-018 | While this repository uses self-hosted macOS runners, each runner application shall run only inside a VM that the runner controller cloned for one job from the runner image, whose content it re-hashes before each clone and compares with the SHA-256 the runner configuration pins, and no runner application shall be registered from or run on the runner host itself (D2f16-009); if the image's hash differs from the pin, or the repository, after the controller's start-up cleanup (REQ-VMR-008), lists a self-hosted runner whose name lacks the controller's prefix, then the controller shall refuse, naming the expected and found hash or the runner's name, and the maintainer shall restore or rebuild the pinned image, or remove that runner, and rerun `npm run vm-runner -- self-test` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-019 | When a VM runner's job ends by success, failure, cancellation or timeout, or its VM fails before a job starts, the runner controller shall destroy that VM before it starts another, so no VM, disk or runner registration serves a second job; if a stop or delete fails, or a VM carrying the controller's prefix survives `cleanup`, then the controller shall write a `teardown-failure` record naming the VM and start no VM while it stands, `once`, `cleanup` and `qualify` exiting 1 and `run` continuing to poll, and the maintainer shall delete the VM with the hypervisor's own command and rerun `npm run vm-runner -- cleanup`, which clears the record only when no such VM remains (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-020 | The runner controller shall register each VM runner with a repository just-in-time runner configuration minted for that one VM and at most one job, through installation tokens of the `viewsesh-runner` App that it mints on the runner host for this repository alone, one limited to `actions: read` for polling and one limited to `administration: write` for the configuration, runner-list and removal calls (D2f16-015); the App's private key shall exist only in the runner account and never as a GitHub secret, the key and every token shall stay outside every VM, runner image, log and tracked file, and a just-in-time configuration shall reach only the VM it was minted for, on the standard input of the command that starts its runner; if a controller test, a preflight check or `qualify` (REQ-VMR-015) finds the key, a token or another VM's configuration in a guest, an image or a log, or a token granted more than was asked, then it shall fail naming the location without the value, and the maintainer shall revoke and replace the App's key, rebuild the image when it held the value, and rerun `qualify` before VM runners resume (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-021 | The runner controller shall mint a just-in-time configuration only for a matching job, and the runner image's job-started hook shall exit non-zero, before any step of the job runs, for every job whose repository is not `nobul-tech/viewsesh`, whose event is not `push`, `schedule` or `workflow_dispatch`, whose ref is not `refs/heads/main` or whose workflow is not `macos-vm.yml` of `main`, so no pull-request or fork event runs on a VM runner (D2f16-008; RFC-0004 REQ-SEC-160, 161); if the hook refuses a job, then the controller shall destroy the VM, write a `job-refused` record whose run ID, event and ref come from GitHub's API and pass a character check, and keep serving, and after the configured number of refusals within 60 minutes it shall write a `refusal-limit` record and start no VM; the maintainer, to whom `status` then exits 1, shall tell the session commander, who within seven days of the record's time shall, for a run from a pull request or fork, cancel its queued jobs and review its author and workflow change, and for a route found on `main`, remove it by a fix-forward pull request that passes REQ-VMR-022's check, after which the maintainer clears the records with `cleanup` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-022 | Across `.github/workflows/`, a job shall request a self-hosted runner only as a VM job of `macos-vm.yml`, whose `runs-on` is the literal VM runner label set, in a workflow whose triggers are exactly `push` to `main`, `schedule` and `workflow_dispatch`, holding `contents: read` only, no `id-token: write` and no secret (no `secrets.` reference in the job or in workflow-level `env:`, and no `secrets: inherit`); every `runs-on` shall be a literal or a `matrix` key that resolves to literals, and `actions: write` shall appear only on that workflow's `watch` job; if the workflow check (`tools/repo-check`, in `npm run check`) finds the label `self-hosted` or `viewsesh-macos-vm` anywhere else, a VM job with another label set, a `runs-on` it cannot resolve to literals, another trigger (`pull_request`, `pull_request_target`, `workflow_run` and `issue_comment` included), a secret, a wider permission or a second `actions: write`, then it shall fail naming the file, job and field, and the author shall remove it and rerun `npm run check` (RFC-0004 REQ-SEC-160, 161; D2f16-008, D40ff-008). [example] | v0.0 |
| REQ-VMR-023 | The runner controller shall run only as the runner account, a standard account outside the administrator group that can read neither the maintainer's home directory nor the transcript, corpus and other protected paths its host settings list, holds no code-signing identity, and is separate from the maintainer's account and from the account of the local macOS check (#473), neither of which shall be able to read its keychain or state directory (D2f16-007); it shall start each VM with no host directory shared or mounted, no clipboard, USB or other host device passed through, and no host keychain item, SSH agent, signing or notarization credential (D7141-153, D7141-156), update-manifest key, GitHub credential, transcript or corpus file copied or forwarded into it, and shall reach a guest only through commands it starts there from the host; if a preflight check, run as the runner account, finds another current user, membership of the administrator group, a readable protected path, a code-signing identity or a state directory another account can read, or a start command would carry a share or device option, then the controller shall refuse, and the maintainer shall correct the account, permission or option and rerun `npm run vm-runner -- self-test` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-024 | The runner controller shall start each VM in a network mode in which the guest reaches public internet addresses and, on the virtual network's gateway, address assignment and name resolution, and apart from those two services reaches no port of the runner host and no address in `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10`, `127.0.0.0/8`, `::1`, `fc00::/7` or `fe80::/10`; if that mode is unavailable, then the controller shall refuse; if `qualify`'s probe from inside a guest connects to a listener on the host, to the gateway on another port or to an address in those ranges, then `qualify` shall exit 1 naming the target and write no receipt; in both cases the maintainer shall restore the isolated mode and rerun `qualify` (REQ-VMR-015; D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-025 | Before the first VM job runs, and at each `qualify`, the repository's setting for pull-request workflows from forks shall require approval for all outside contributors (D2f16-008); if `qualify`, reading the setting through the maintainer's `gh`, finds a lower setting or cannot read it, then it shall exit 1 naming the setting and its value and write no receipt, and the maintainer shall raise the setting in the repository's Actions settings and rerun `qualify` (D40ff-008). [example] [environment] | v0.0 |

## Design

The requirements name behaviour and no tool. Tart is the hypervisor
(D2f16-005); its
[tool evaluation record](../docs/engineering/tool-evaluations/tart.md)
holds the licence, publisher and security findings, and the records for
Anka, VMware Fusion, UTM and Tartelet sit beside it. Anka enters use only
on a roadblock (D2f16-005) and only after it passes the network probes of
REQ-VMR-024 in `qualify`.

### Platform facts

- Apple's macOS 27 licence allows "two (2) additional copies or instances"
  of macOS in virtual machines on each Apple-branded computer, for
  software development and testing (S1). The design runs one
  (D2f16-006).
- VMware Fusion, which #474 names first, runs no Arm macOS guest on Apple
  silicon (S2), so the hypervisor is one built on Apple's Virtualization
  framework.
- That framework needs a logged-in user with an unlocked login keychain
  (S3), so the controller runs in a logged-in session, not as a boot-time
  daemon.
- Tart clones a VM from a local image, boots it without a window
  (`--no-graphics`: "Don't open a UI window."), runs a command in the
  guest, stops and deletes the VM from the command line, and offers a
  network mode in which the guest cannot reach the host or private
  addresses (S3, S4).
- GitHub says self-hosted runners "should almost never be used for public
  repositories", because a pull request can run code on them, and offers
  just-in-time runners, which run one job at most and are then removed,
  each on a clean machine (S5). The design departs from the first advice
  on the strength of the second.
- Runner labels select a runner and authorize nothing: a job runs on any
  runner that holds all the labels its `runs-on` names (S14), and a
  self-hosted runner carries `self-hosted`, an OS label and an architecture
  label by default (S15).
- A script named by the runner's job-started hook setting runs when a job
  is assigned, with the default variables, and a non-zero exit means "the
  job will not run and will be marked as failed" (S8). A workflow cannot
  overwrite the default `GITHUB_*` and `RUNNER_*` variables the hook reads
  (S21).
- A job waiting for a self-hosted runner fails only after it has been
  "queued for more than 24 hours" (S6). The same page lists ARM64 runners
  as a public preview and requires a runner whose automatic updates are
  off to move to a newer release within 63 days of its publication (S6).
- The repository just-in-time call and runner removal need repository
  "Administration" write (S7); listing runs and their jobs needs Actions
  read (S9, S19); cancelling a run and creating a dispatch event need
  Actions write (S9). Installation tokens expire after one hour and can
  be narrowed to named repositories and permissions (S10). GitHub removes
  a just-in-time runner after its job, and one that never ran a job (S11).
- Repository "Administration" write also creates deploy keys, write access
  included (S22), so RFC-0004 T28 treats the registration key as a broad
  credential.
- GitHub's settings can require approval for workflows from all outside
  contributors, and the same page warns that with self-hosted runners
  user-controlled workflow code "will execute automatically" (S17); hence
  both the setting (D2f16-008, REQ-VMR-025) and the guards of REQ-VMR-021
  and 022.

### Parts

| Part | Where it runs | Holds |
| --- | --- | --- |
| Runner controller, `npm run vm-runner` (a workspace under `tools/`, D7141-035) | The runner host, in the `viewsesh-vmhost` session | The `viewsesh-runner` App's key, short-lived tokens, the lock, the state file, records and captured output |
| Runner configuration | The repository, and the runner account's checkout | The keys of "Configuration" |
| Runner image | The runner host's local image store | macOS, the pinned runner application, the job-started hook; no secret |
| VM runner | One throwaway VM | One just-in-time configuration, the job's checkout and its read-only token |
| `route`, `watch`, the VM jobs and `vm-probe` | `macos-vm.yml` | Routing, the queue bound and the qualification trials |

### Accounts

The controller runs in the logged-in session of `viewsesh-vmhost`, a
standard account outside the administrator group (D2f16-007). Apple's
virtualization framework runs VMs only with an unlocked login keychain
(S3), which is why the session stays logged in; that keychain also holds
the registration App's key. The account is separate from the maintainer's
own and from the account under which the local macOS check of #473 runs:
the check account holds no credential and runs unattended code from `main`
outside any VM, so it gets no access to the runner account's keychain,
state directory or hypervisor, and the runner account gets none to the
maintainer's home or the check account's files (REQ-VMR-023).

### Registration identity

The existing `viewsesh-bot` App is installed on this repository with its
key stored as a GitHub Actions secret, and each workflow that uses it
mints a narrowed installation token (REQ-BLD-133, 136; S23). Runner
registration needs repository "Administration" write (S7). Widening
`viewsesh-bot` is rejected: every workflow that holds its secret could
then mint administration-capable tokens, and the key would live in two
places. A second App, `viewsesh-runner`, which the maintainer creates,
carries only repository Administration write and Actions read, is
installed on this repository alone, and its key exists only in the runner
account, never as a GitHub secret (D2f16-015); `viewsesh-bot` keeps its
permissions. The controller signs a short-lived token request on the host
as `merge.yml` does (S23), mints one-hour installation tokens (S10), a
read-only one for polling and an administration one only for the
configuration, runner-list and removal calls, and passes neither into a VM
(REQ-VMR-020). The maintainer's own `gh` dispatches and cancels
the qualification trials, so the App needs no Actions write (S9).

### Configuration

The runner configuration (REQ-VMR-001). Every "configured" value in a row
is a key of this table; any other key is invalid.

| Key | Form | Default |
| --- | --- | --- |
| `image.name`, `image.sha256`, `image.hookSha256` | local image name; SHA-256 of the image's disk content; SHA-256 of the hook | none |
| `image.restoreBuild`, `image.restoreSha256` | Apple restore image build and SHA-256 | none |
| `image.runnerRelease`, `image.runnerSha256`, `image.runnerPublished` | runner application version, archive SHA-256, publication date | none |
| `labels` | the VM runner label set | fixed |
| `vmNamePrefix` | lowercase letters, digits and `-` | `viewsesh-vm-` |
| `runnerAccount` | account name | `viewsesh-vmhost` |
| `vm.count`, `vm.cpu`, `vm.memoryMb`, `vm.diskGb` | integers; `vm.count` is 1 | 1, 4, 8192, 80 |
| `limits.cloneSeconds`, `bootSeconds`, `guestAnswerSeconds`, `registerSeconds`, `runnerStartSeconds` | the pre-job steps; clone includes the image re-hash | 120, 120, 60, 30, 30 |
| `limits.assignmentSeconds`, `pollSeconds`, `onceWaitSeconds` | integers | 120, 15, 300 |
| `limits.jobLimitMinutes`, `outageMinutes`, `queueCapMinutes` | integers | 45, 15, 25 |
| `limits.refusals` | hook refusals within 60 minutes before minting stops | 3 |
| `limits.logCapMb`, `minFreeGb` | per-job output cap; free space needed before a clone | 50, 100 |
| `qualified` | `imageSha256`, `hypervisorRelease`, `hostMacosMajor`, `jobs` (VM job names) | no jobs |

Timing rule: `pollSeconds` + 3 × (the five pre-job limits) +
`assignmentSeconds` stays below `queueCapMinutes` × 60 (1,215 against
1,500 seconds with the defaults), so the watch never reports a controller
that is still retrying within its bounds. The host settings file holds
what stays out of the repository: the App and installation IDs, the
keychain item's name and the paths the runner account must be unable to
read.

### Commands

REQ-VMR-002. Exit 2 is an invalid configuration and exit 3 a held lock,
for every command that can meet them.

| Command | Lock | Does | Other exits |
| --- | --- | --- | --- |
| `run` | takes | Preflight, start-up cleanup, then polls and serves jobs until a termination signal | 4 refused at start; 0 after a signal and a clean teardown, 1 when that teardown fails. A failure while serving writes a record and `run` keeps polling |
| `once` | takes | The same for at most one job, waiting `onceWaitSeconds` | 4 refused; 0 served or nothing queued; 1 a provisioning or teardown failure |
| `cleanup` | takes | REQ-VMR-008 | 0; 1 a removal failed |
| `qualify` | takes | REQ-VMR-015; requires `run` stopped and serves only its trials | 4 refused; 0 passed; 1 a check failed |
| `update` | takes | REQ-VMR-017 | 0 updated or already current; 1 fetch failed or the maintainer declined |
| `status` | reads | REQ-VMR-014 | 0 no standing record; 1 otherwise; 4 from another account |
| `self-test` | reads | Every preflight check; judges leftovers against the state file, so a live job's VM is no finding | 0; 4 a check failed |

### Preflight checks

REQ-VMR-014. (1) macOS on Apple silicon, at the qualified entry's major
version; (2) the hypervisor at the qualified entry's release; (3) the
current user is `runnerAccount`, outside the administrator group, unable
to read each protected path of the host settings, with no code-signing
identity in its keychain search list and a state directory no other
account can read; (4) the isolated network mode is available; (5) the
image's content SHA-256 equals the pin and the host holds a `qualify`
receipt for that digest, hypervisor release, macOS major version and hook
SHA-256 (`qualify` itself skips the receipt); (6) the checkout's runner
configuration equals `origin/main`'s; (7) the App mints a read token and
an administration token for this repository only, and a grant wider than
asked fails; (8) after start-up cleanup the repository lists no
self-hosted runner whose name lacks `vmNamePrefix`; (9) no prefixed VM or
registration exists outside the state file's live lifecycles; (10) free
space is at least `minFreeGb`. A host setting that lets the Mac sleep is
printed as a notice.

### Records and events

A standing record makes `status` exit 1; an event is listed by `status`
for seven days and changes nothing.

| Name | Kind | Written when | Withholds VMs | Cleared by |
| --- | --- | --- | --- | --- |
| `preflight` | standing | a preflight check fails under `run` | yes | the next passing preflight |
| `teardown-failure` | standing | a stop or delete fails (REQ-VMR-019) | yes | `cleanup`, once the VM is gone |
| `provisioning-failure` | standing | three attempts fail (REQ-VMR-004) | yes | the next passing preflight |
| `github-unreachable` | standing | REQ-VMR-006 | new VMs | the first successful poll |
| `refusal-limit` | standing | `limits.refusals` hook refusals in 60 minutes (REQ-VMR-021) | yes | `cleanup` |
| `job-refused` | standing | the hook refuses a job; fields from GitHub's API | no | `cleanup` |
| `rebuild-due` | standing | 14 days before the rebuild-by date (REQ-VMR-013) | no | a pinned image with a newer runner release |
| `job-limit`, `assignment-timeout`, `log-capture` | event | REQ-VMR-007, 004, 016; the session commander follows a `job-limit` up on its run | no | age |

### VM workflow

`macos-vm.yml`; REQ-VMR-009 to 012. The VM jobs live in their own workflow
so that a VM job waiting for a runner holds back only later runs of that
workflow (`platforms.yml` runs in one concurrency group per ref, S16),
and so that `platforms.yml` keeps its job rules as #473 sets them. A VM
job stays best effort in v0.0: its failure opens no issue and gates
nothing, like the GitHub-hosted macOS jobs (#473), which keep running
with the local macOS check until a later decision makes VM jobs required
("Unresolved questions").

| Job | Runner | Starts when | Permissions |
| --- | --- | --- | --- |
| `route` | GitHub-hosted Linux | always | `contents: read`, `actions: read` |
| `test-macos-vm`, `bootstrap-macos-vm` | the VM runner label set, literal | `route` outputs `true` for the job; `timeout-minutes: 20` | `contents: read` |
| `vm-probe` | the VM runner label set, literal | a `workflow_dispatch` run of `main` with input `vm_probe` of `pass`, `fail`, `hang` or `suite`, read through `env:` (REQ-BLD-053); `timeout-minutes: 30` | `contents: read` |
| `watch` | GitHub-hosted Linux | any VM job is routed | `contents: read`, `actions: write`, the repository's only job with it (REQ-VMR-022) |

The watch's clock is the continuous time a routed job is queued while no
VM job of the run is in progress; it restarts whenever a VM job runs, so a
second job waiting behind the single VM is not counted while the first
runs. A job-side result (a failed test) is the VM job's own result and
leads to no cancel and no pause; only `stalled` cancels the run and counts
toward the pause of REQ-VMR-012, and `workflow_dispatch` runs, the
qualification trials among them, never count toward it. `route` reads the
earlier runs' watch outcomes from GitHub's API (S19). A fork has neither
the variable nor a runner, and `route` outputs `false` off `main`, so no
such run waits on a VM. If zizmor's pedantic persona reports the
self-hosted jobs, their `runs-on` lines carry a narrow ignore with its
reason, as the setup-action lines of `platforms.yml` do (S16).

### Image, deployment and qualification

The image stays in the runner host's local store; REQ-VMR-013 pins its
inputs and contents and REQ-VMR-003 re-hashes it before every clone. The
toolchain inside a job comes from the workflow's own setup steps
(REQ-BLD-010). The runner release is pinned in the runner configuration,
outside the automated pin updates of RFC-0008's "Toolchain pins", so it
moves only with a rebuilt image; its tool evaluation record arrives with
the first image. The runner account's checkout follows `origin/main` only
through `update` (REQ-VMR-017), which runs merged code on the host
outside any VM; the controller needs no `npm ci` there.

`qualify` (REQ-VMR-015) is the maintenance procedure: the maintainer sets
`MACOS_VM_RUNNERS_ENABLED` to `false`, so no `main` run waits on the
stopped controller, stops `run`, runs `update`, `self-test` and `qualify`,
dispatches each `vm-probe` trial when `qualify` asks for it, starts `run`
again and restores the variable. It is due after every change of image,
hypervisor release or macOS major version, which preflight checks 1, 2
and 5 enforce, so at least once per runner-image rebuild. He deletes a
superseded image once its successor has qualified; preflight check 10
guards the free space before each clone.

### Tests

Unit tests of the controller run on all three OSes against recorded
hypervisor and GitHub responses, with file-mode and account assertions
skipped on Windows through the platform-skip helper (REQ-BLD-080).
Environment tests live in the workspace's `test/e2e/` and run only
through `npm run test:vm-runner-host`, in the runner account on the
runner host, outside `npm test` and `npm run check`; their feature stays
`failing` until they run there
([principle P8](../docs/design-principles.md#evidence)).

### Changes other documents need

When the workflow and its scripts land, after #473, one amendment of
[RFC-0008](0008-repository-build-release.md) adds a `macos-vm.yml` row to
its "CI workflows" table (REQ-BLD-050) and rows for `vm-runner`,
`test:vm-runner-host`, `ci:vm-runner-route` and `ci:vm-runner-watch` to
its "Script contract" (REQ-BLD-030); neither changes a requirement. The
workflow, `runs-on` and runner-configuration checks join
`tools/repo-check`'s unit tests, inside `test:unit` and so `npm run check`.
`docs/features.json` groups these rows by delivery step: the controller
(REQ-VMR-001 to 008, 016), the workflow (REQ-VMR-009 to 012, 022), and
the host (REQ-VMR-013 to 015, 017 to 021, 023 to 025).

## Alternatives

Each option is weighed against the throwaway VM runners chosen.

- Do Nothing: the GitHub-hosted macOS jobs, best effort, and the local
  macOS check on the maintainer's Mac (#473). They cost nothing more and
  stay in place. VM runners add an Actions result per commit and jobs
  that run in a VM under an account that cannot read the maintainer's
  files.
- A persistent self-hosted runner on the maintainer's Mac: rejected
  (D717a-017, RFC-0004 T26); jobs would run as a user of the machine that
  holds the signing credentials and the corpus.
- A dedicated Mac with none of the maintainer's data: it would remove
  the main residual risk of RFC-0004 T28, a guest escape beside his
  data. Not chosen: the commander ruled that his Mac hosts the VMs and
  that the work spends no money (D2f16-009, D2f16-006). The session
  commander raises it again if REQ-VMR-023's account boundary
  fails qualification.
- An existing orchestrator in place of the controller: rejected; the
  candidates are a desktop application that registers runners for a
  whole organization, cluster software for several Macs, and a paid
  product (their records under
  [tool evaluations](../docs/engineering/tool-evaluations/README.md)).
- A registration token with an ephemeral flag set inside the guest
  (issue #474's wording, `--ephemeral`): replaced by a just-in-time
  configuration, which meets the same one-job intent, sets the limit on
  GitHub's side and puts no registration token in the guest (S5, S7).
- Widening `viewsesh-bot`, or organization-level runners: rejected
  (Design, "Registration identity"); the organization's default runner
  group admits only private repositories by default (S18), and repository
  runners serve one repository (S20).
- VM jobs inside `platforms.yml`, reporting through its failure issue:
  rejected for v0.0; a queued VM job would hold that workflow's later
  runs, and its macOS jobs are best effort by the commander's ruling
  (#473).
- Webhook-driven discovery: rejected; it needs an inbound endpoint
  (D2f16-009).
- An image in a package registry: rejected; it adds a published package
  and a push credential, and one host needs neither.
- An egress allow-list for guests: not adopted in v0.0; jobs reach the
  npm registry and GitHub's changing download hosts, and RFC-0004 T28
  records the open egress as a residual risk with its trigger.
- Drawbacks of the choice: a hypervisor and a repository-administration
  credential on the daily Mac, a second App, a runner application to
  pin, one job at a time, a Mac that must be awake with the runner
  account logged in, and VM failures that open no issue. Reversal:
  REQ-VMR-012.

## Security and privacy

[RFC-0004](0004-threat-model.md) threat T28 is the security analysis, with
REQ-VMR-018 to 025 as its rules and each residual risk's owner and revisit
trigger. In short:

- Untrusted input: the code a VM job runs, everything a guest prints, and
  GitHub API responses. A job of `main` runs in a VM that exists for that
  job alone; the host takes from a guest only exit statuses and one capped
  byte stream, on which it bases no decision (REQ-VMR-016), and record
  fields come from GitHub's API after a character check (REQ-VMR-021).
- The guest gets no host directory, device, keychain item, credential,
  transcript or corpus file and no route to the host's other ports or the
  local network (REQ-VMR-023, 024). No real transcript reaches a
  VM job: the corpus tier stays out of CI (REQ-BLD-033, 035).
- The controller runs under the standard account `viewsesh-vmhost`, which
  cannot read the maintainer's home and is separate from the account of
  the local macOS check of #473 (D2f16-007).
- VM jobs hold `contents: read` and no secret, and no pull-request or fork
  event reaches a VM runner (REQ-VMR-021, 022, 025; D2f16-008).
- Stored data: the `viewsesh-runner` App's key, in the runner account
  only and never a GitHub secret (D2f16-015, REQ-VMR-020); the
  state file, records and captured output, owner-only, the output kept 30
  days (REQ-VMR-016). Logs and records hold IDs, names, hashes and times,
  no token and no job output (REQ-VMR-003).
- Network: the controller makes outbound HTTPS calls to GitHub and opens
  no port (REQ-VMR-006); guests reach public addresses only.
- The VM workflow's `watch` job is the repository's only job with
  `actions: write`, used to cancel its own run (REQ-VMR-011); no job of
  that workflow holds `issues: write`.
- Code reaches the host outside a VM only through `update`, which the
  maintainer confirms (REQ-VMR-017).

## Test plan

Verification cases for `REQ-VMR-001` to `025` live in
[TC-0043-01](../docs/engineering/rfcs/0043-ephemeral-macos-vm-runners-test-plan.md#tc-0043-01)
(`D8326-010`). Every failure clause has a negative
control there (`REQ-GOV-029`). The rows stay `failing` in
`docs/features.json` until their environment tests run on the runner host
(#474).

## Unresolved questions

- When do VM jobs become required and report failures (#474)? Today they
  open no issue (REQ-VMR-009). Owner: commander, since it changes the
  macOS ruling of #473. Suggested answer: after 14 days of `main` runs in
  which every routed VM job ended `served`, the session commander proposes
  an amendment that reports VM job failures and retires the GitHub-hosted
  macOS jobs and the local check.
- What starts the controller at login (#474)? A restart, a logout or
  sleep stops service until the maintainer starts `run` again; the signal
  is a `stalled` run and then the pause of REQ-VMR-012. Owner: commander
  (a persistent agent on his Mac). Suggested answer: a per-user
  LaunchAgent for `viewsesh-vmhost`, printed by the controller and loaded
  by the maintainer after the first qualification; until then he starts
  `run` by hand.
- Two facts no page read states, each measured at the first qualification
  by the maintainer: how long an unused just-in-time configuration stays
  valid (if shorter than `limits.assignmentSeconds`, that default drops
  below it), and whether a just-in-time runner updates itself at job start
  (if it does, the 63-day date of REQ-VMR-013 becomes a notice only).
- Which runner group does the repository just-in-time call take? No page
  read states the value for a repository-level runner (S7). Owner:
  implementer. Suggested answer: try the default group's ID at the first
  qualification, read it back from the response and add it to the host
  settings.
- How do the controller's environment tests stay out of `test:e2e` on
  other macOS hosts? The platform-skip helper records an OS and a reason
  (REQ-BLD-080), and these tests must also skip on a Mac without the
  runner account. Owner: implementer; revisit at the first environment
  test commit. Suggested answer: `npm run test:vm-runner-host` sets an
  opt-in variable the tests require, and if the helper cannot record a
  host-level skip, a new requirement extends it first.
- Who is alerted when the image's rebuild-by date nears or routing pauses?
  `status` and the run page hold both, and nothing pushes them. Owner:
  session commander; revisit with the status reader of #478. Suggested
  answer: that reader also reports the VM workflow's latest watch outcome
  and, from a non-secret summary the controller may publish later, the
  `rebuild-due` record.

## Supplements

- [Test plan](../docs/engineering/rfcs/0043-ephemeral-macos-vm-runners-test-plan.md):
  `TC-0043-01` (verification cases for `REQ-VMR-001` to `025`).

## Sources

- S1: Software License Agreement for macOS (macOS 27), section 2B(iii);
  Apple; <https://www.apple.com/legal/sla/docs/macOS27.pdf>; undated; read
  2026-12-31 in a real browser (Chrome DevTools MCP); archive: none (v0.1
  archive work in #225).
- S2: Compatibility considerations for Arm guest operating systems in
  Fusion VMs on Apple silicon, section 9; Broadcom community;
  <https://community.broadcom.com/vmware-cloud-foundation/blogs/jahnin-rajamoni/2026/12/02/compatibility-considerations-for-arm-guest-operating-systems-in-fusion-vms-on-apple-silicon>;
  2026-12-02; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S3: Tart FAQ (login keychain requirement, Softnet isolation from the
  host); OpenAI; <https://tart.run/faq/>; undated; read 2026-12-31 in a
  real browser (Chrome DevTools MCP); archive: none (#225).
- S4: `Sources/tart/Commands/Run.swift` at `666e1bdd` and
  `Sources/tart/OCI/RemoteName.swift` at `50793e05`, the commits that last
  changed each file before the read; openai/tart on GitHub;
  <https://github.com/openai/tart>; read 2026-12-31 in a real browser
  (Chrome DevTools MCP); archive: none (#225).
- S5: Secure use reference (self-hosted runners, just-in-time runners);
  GitHub Docs;
  <https://docs.github.com/en/actions/reference/security/secure-use>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S6: Self-hosted runners reference (queue limit, supported
  architectures, runner updates); GitHub Docs;
  <https://docs.github.com/en/actions/reference/runners/self-hosted-runners>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S7: REST API endpoints for self-hosted runners (just-in-time
  configuration and runner removal for a repository); GitHub Docs;
  <https://docs.github.com/en/rest/actions/self-hosted-runners?apiVersion=2022-11-28>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S8: Running scripts before or after a job; GitHub Docs;
  <https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/run-scripts>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S9: REST API endpoints for workflow runs (list runs: Actions read;
  cancel a run and create a dispatch event: Actions write); GitHub Docs;
  <https://docs.github.com/en/rest/actions/workflow-runs?apiVersion=2022-11-28>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S10: Generating an installation access token for a GitHub App; GitHub
  Docs;
  <https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S11: Removing self-hosted runners; GitHub Docs;
  <https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/remove-runners>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S12: ci: automate ephemeral throwaway macOS VM runners on Apple-silicon
  hardware (issue #474); nobul-tech/viewsesh on GitHub;
  <https://github.com/nobul-tech/viewsesh/issues/474>; 2026-12-30; read
  with `gh issue view` on 2026-12-31; archive: none (#225).
- S13: Actions limits (macOS start delays, queue and execution limits);
  GitHub Docs; <https://docs.github.com/en/actions/reference/limits>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S14: Workflow syntax for GitHub Actions (`runs-on`, `timeout-minutes`);
  GitHub Docs;
  <https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S15: Using self-hosted runners in a workflow (default labels); GitHub
  Docs;
  <https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/use-in-a-workflow>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S16: `.github/workflows/platforms.yml` at `c5e9107b` (triggers,
  `concurrency`, the `test` and `bootstrap` jobs and their zizmor ignores).
- S17: Managing GitHub Actions settings for a repository (approval for
  workflows from forks); GitHub Docs;
  <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S18: Managing access to self-hosted runners using groups; GitHub Docs;
  <https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S19: REST API endpoints for workflow jobs (list jobs for a workflow
  run: Actions read; job steps and runner names); GitHub Docs;
  <https://docs.github.com/en/rest/actions/workflow-jobs?apiVersion=2022-11-28>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S20: Self-hosted runners (repository-level runners serve one
  repository); GitHub Docs;
  <https://docs.github.com/en/actions/concepts/runners/self-hosted-runners>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S21: Variables reference (default `GITHUB_*` and `RUNNER_*` variables
  cannot be overwritten); GitHub Docs;
  <https://docs.github.com/en/actions/reference/workflows-and-actions/variables>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S22: REST API endpoints for deploy keys (creating a deploy key with
  write access needs repository Administration write); GitHub Docs;
  <https://docs.github.com/en/rest/deploy-keys/deploy-keys?apiVersion=2022-11-28>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S23: `.github/workflows/merge.yml`, `pins.yml` and `progress-rotate.yml`
  at `b74daf71` (the `viewsesh-bot` App's ID and key as Actions secrets,
  and the token request each workflow signs).
- S24: `docs/decisions.md` at `142f25e5` (`D2f16-005` to `D2f16-009`,
  `D2f16-015` and `D2f16-016`).
