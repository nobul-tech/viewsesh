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
  - "mission M469f-009-rfc-round2-revision"
requires:
  - "0000"
  - "0004"
  - "0008"
supersedes: []
superseded_by: []
---

# RFC-0043: Ephemeral macOS VM runners

Versions:

- v1.0 (2026-12-31, missions M469f-004-rfc-amendments,
  M469f-008-rfc-sec-move and M469f-009-rfc-round2-revision, `#474`;
  `D2f16-005` to `009`, `D2f16-015`, `D2f16-018`) states the first
  proposal, target v0.0: 21 requirements between `REQ-VMR-001` and `025`
  (the security rules are `REQ-VMR-019` to `025`), the Design with one
  command table, one preflight table, one records table and one bring-up
  list, `TC-0043-01` with paired negative controls (`REQ-GOV-029`) and
  sources `S1` to `S27`; RFC-0004 `T28` is the threat mapping.
  Just-in-time runner configurations meet the one-job intent of #474's
  `--ephemeral` wording.

## Summary

A controller on the maintainer's Mac serves each macOS job of a separate
GitHub Actions workflow from a throwaway virtual machine: it clones a VM
from a pinned image, registers it with GitHub for one job, and destroys
it when the job ends. This RFC specifies the controller, the dedicated
account it runs in, the registration identity, the VM workflow with its
routing and queue watch, the image, and the bring-up and qualification on
the Mac. REQ-VMR-019 to 025 hold the security rules, which
[RFC-0004](0004-threat-model.md) threat T28 maps. VM jobs are best effort
in v0.0: they gate nothing and open no issue.

In scope: the macOS test and bootstrap jobs of `main`, one VM at a time,
on one host. Outside it: release builds, signing and notarization, the
GitHub-hosted jobs and the local macOS check (#473), harness evaluation
(RFC-0004 T26), pull requests, other repositories and a second host.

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
(D2f16-015), and this RFC as the design's home, which holds the security
requirements too until he accepts it (D2f16-018); S24 names the rows.

The users are the maintainer, who operates the host, and the session
commander and agents, who read the VM workflow's results. D717a-017 kept
self-hosted runners away from this public repository; the later order
departs from that reasoning for the VM workflow's macOS jobs only, and
harness evaluation stays as D717a-017 sets it (RFC-0004 T26). The
GitHub-hosted macOS jobs and the local macOS check of #473 stay in place
beside the VM workflow. Building and installing wait for the gated steps
of Design, "Bring-up and requalification" and for "Unresolved questions".

## Requirements

IDs lie in REQ-VMR-001 to 099
([reserved ranges](README.md#requirement-id-ranges)); 005, 007, 012 and
018 are unused. The Design holds the tables these rows cite, and each
table is the one place its values live: a row that names a check, a
record, a limit or an exit status means the entry of that table.
REQ-VMR-001 to 017 hold the controller, the VM workflow, the image and
the qualification; REQ-VMR-019 to 025 hold the security rules of
[RFC-0004](0004-threat-model.md) threat T28. Terms:

- **Runner host**: the maintainer's Mac, which hosts the VMs (D2f16-009).
- **Runner account**: the dedicated standard macOS account
  `viewsesh-vmhost` in whose logged-in session the controller runs
  (D2f16-007).
- **VM runner**: a GitHub Actions runner application inside a throwaway
  macOS VM on the runner host, for one job.
- **Runner controller**: the repository's tool that provisions, registers,
  watches and destroys VM runners (`npm run vm-runner`).
- **Runner configuration**: the controller workspace's one committed JSON
  file; **host settings**: an untracked JSON file in the controller's
  state directory.
- **Runner image**: the local VM image whose digest the runner
  configuration pins; the digest is the SHA-256 over the names and
  contents of every file of the image's directory, in name order.
- **VM workflow**: `.github/workflows/macos-vm.yml`; a **VM job** is a job
  of it whose `runs-on` is the **VM runner label set** (`self-hosted`,
  `macOS`, `ARM64`, `viewsesh-macos-vm`).
- **Matching job**: a VM job of a VM-workflow run in
  `nobul-tech/viewsesh` whose event is `push`, `schedule` or
  `workflow_dispatch` and whose ref is `refs/heads/main`; the controller
  serves the queued ones.
- **Destroy**: stop a VM and delete it with its disk; a VM or registration
  that is already gone counts as removed.
- **Sweep**: destroy every VM and remove every runner registration that
  carries the controller's name prefix. A sweep runs only while the lock
  holder serves no job, so everything it finds is a leftover.
- **Refuse**: start no VM and name the failed preflight check, its finding
  and its repair: exit 4 at a command's start, and under a serving `run` a
  `preflight` record, no VM and a recheck every ten minutes.
- **Host receipt**: the file `qualify` writes in the state directory when
  it passes.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-VMR-001 | The runner controller shall be one TypeScript npm workspace under `tools/` that imports the Node standard library only, run as `npm run vm-runner -- <command>`; every command except `update` and `status` shall validate the runner configuration and the host settings against the key tables and rules of Design, "Configuration" before it contacts GitHub or the hypervisor, and the configuration check of `tools/repo-check`, inside `npm run check`, shall apply the same tables and rules to the committed runner configuration whenever that file exists; if a file is missing or malformed, holds a key outside its table or a value outside its key's form, or breaks a rule, then the command shall exit 2, and the check shall fail, naming the file, the JSON pointer and the expected form, and the author shall repair the committed file and rerun `npm run check`, or the maintainer the host settings and rerun `npm run vm-runner -- self-test` (D7141-035, D2f16-006, D40ff-008). [property] | v0.0 |
| REQ-VMR-002 | Each controller command shall run the steps of its row of the command table (Design, "Commands") in that row's order and end with that row's exit status; `run`, `qualify`, `cleanup` and `update` shall hold the host's single lock, whose holder is live while a process with the recorded process ID and start time exists, a lock-taking command shall take over the lock of a holder that is no longer live, and the controller shall replace its state file atomically, treat every VM of a holder that is no longer live as a leftover and treat an unreadable state file as empty, logging a `state-reset` event when it replaces one; if a lock-taking command starts while the holder is live, then it shall exit 3 naming the holder's process ID, command and start time and change nothing, and the maintainer shall stop that process with a termination signal and start the command again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-003 | When `run` or `qualify` serves a matching job, the controller shall, in this order, sweep and pass preflight (REQ-VMR-008, 014), clone a VM named with its prefix, the UTC time and an attempt number, set the VM's CPU, memory and disk sizes from the configuration, boot it with the start options of Design, "Lifecycle", wait for the guest to answer, mint the just-in-time configuration, start the runner application in the guest, wait for that command to exit and destroy the VM, serving one VM at a time (D2f16-006) and recording per step in its log the VM name, step, outcome and duration and, once GitHub's API shows which job the runner took, that job's run and job IDs, and no token, configuration or guest output (#474). [example] [environment] | v0.0 |
| REQ-VMR-004 | The controller shall hold every lifecycle within the limits of Design, "Lifecycle", each counted on the host's wall clock with time asleep included; if a step from the clone to the runner's start fails or passes its limit, then the controller shall destroy the VM, remove the registration it created and try again with a new VM, three attempts in all, after which it shall write a `provisioning-failure` record naming the step and the last error and start no VM until its next ten-minute recheck; if GitHub's API shows, once the assignment limit has passed, that the runner has taken no job, then the controller shall destroy the VM, remove the registration and log an `assignment-timeout` event, keeping the VM and asking again at each poll while the API cannot be read; if the job limit passes from the runner's start, whatever the API shows or fails to show, then the controller shall destroy the VM, remove the registration and log a `job-limit` event with the run and job IDs it knows; the maintainer, who reads the record and the events in `status`, shall repair the named step and confirm with `self-test`, and shall tell the session commander of a `job-limit` event so that he reads its run (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-006 | `run` shall find matching jobs by listing the queued and in-progress runs of the VM workflow on `main` and their queued jobs through GitHub's REST API over outbound HTTPS at the configured interval, and shall open no listening port on the runner host (D2f16-009); after a response that names a retry time it shall wait that long, and after any other error it shall double its wait from the poll interval up to five minutes; if no poll succeeds for the configured outage limit, then it shall write a `github-unreachable` record with the last status, leave a started VM to REQ-VMR-004's limits, start no VM until a poll succeeds and clear the record then, and the maintainer, who reads the record in `status`, shall restore the network or the App's access and confirm in `status` that the record has cleared (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-008 | At the start of `run`, `qualify` and `cleanup` and before every clone, the controller shall sweep, printing each VM and registration it removes, and `cleanup` shall also clear the `job-refused` and `refusal-limit` records, as the maintainer's acknowledgement; if a removal fails or passes the destroy limit, then the controller shall write a `teardown-failure` record naming the item and the error and start no VM while it stands, `qualify` and `cleanup` exiting 1, and `run` exiting 1 when the sweep ran at its start and otherwise polling on and sweeping again at each ten-minute recheck, and the maintainer shall remove the item with the hypervisor's own command or GitHub's runner settings, after which the next sweep clears the record (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-009 | The VM workflow shall run on `push` to `main`, a nightly schedule and `workflow_dispatch` only, with one concurrency group for its `push` and `schedule` runs and one for each `workflow_dispatch` run, cancelling no run in progress, and shall hold only the jobs of the job table (Design, "VM workflow") with that table's runners, conditions, permissions and timeouts, the steps of `test-macos-vm` and `bootstrap-macos-vm` equal to those of their twins in `platforms.yml` under that section's comparison rule; a VM job's result shall fail no job of another workflow and open no issue, and the GitHub-hosted macOS jobs and the local macOS check (#473) shall keep running beside the VM workflow; if the workflow check (`tools/repo-check`, in `npm run check`) finds another trigger, job, permission or concurrency setting, a timeout outside the table's rule, or a VM job whose steps differ from its twin's, then it shall fail naming the job and the difference, and the author shall align the workflow and rerun `npm run check` (D2f16-008, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-010 | The `route` job (`npm run ci:vm-runner-route`; `contents: read` only) shall output `true` for `test-macos-vm` or `bootstrap-macos-vm` only when the repository is `nobul-tech/viewsesh`, the ref is `refs/heads/main`, the run carries no `vm_probe` input, repository variable `MACOS_VM_RUNNERS_ENABLED` is `true` and the runner configuration lists the job as qualified for the pinned image, shall output `true` for `vm-probe` only on a `workflow_dispatch` run of `main` in that repository whose `vm_probe` input is one of the job table's values and whose `trial_id` input is eight hexadecimal digits, whatever the variable holds, and shall output `false` otherwise, reading no configuration while the variable is not `true`; a VM job shall start only on `true`; if the variable is `true` and a VM job is not qualified, or the configuration is missing or invalid, then `route` shall output `false` for the job, name it in a warning in the job summary and exit 0, and the session commander shall have the job qualified (REQ-VMR-015) or leave it off (D40ff-008). [property] [environment] | v0.0 |
| REQ-VMR-011 | While a run of the VM workflow has a routed VM job, its `watch` job (`npm run ci:vm-runner-watch`; `contents: read` and `actions: write`; checkout and Node setup with no dependency install) shall poll the run's jobs every 30 seconds with the backoff of REQ-VMR-006, write its outcome to the job summary and end `served`, exit 0, once every routed VM job has been taken by a runner or has concluded, whatever the jobs' results; if a routed VM job stays queued for a continuous time above the configured queue cap during which no VM job of the run is in progress, then the watch shall record `stalled` with the job and the minutes, request cancellation of its own run and of no other, and exit 1; if GitHub's API fails for ten minutes, then it shall record `watch-error` and exit 1 without cancelling; after either, and after a watch that GitHub ends at its own timeout, the session commander shall read the run, cancelling it by hand unless the watch did, and the maintainer shall run `npm run vm-runner -- status` in the runner account and apply the repair it names, the next run's `served` outcome being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-013 | The runner image shall be built on the runner host by a committed procedure from the Apple restore image and the runner application release that the runner configuration pins by version and SHA-256, shall hold the job-started hook of REQ-VMR-021 and no token, key, repository checkout, transcript or account or password of an upstream template, and shall enter use only through a pull request that records its digest, build date, runner release and hook SHA-256 in the runner configuration, the runner release published at least 30 days before the build date; if the configuration check (REQ-VMR-001) finds a younger release, then it shall fail naming the release and its eligible date, and the author shall pin an eligible release and rerun `npm run check`; once a day `run` shall read the runner application's public release list and, while a release newer than the image's has been public for 49 days or more, hold a `rebuild-due` record naming the rebuild-by date, 63 days after that release's publication, on which the maintainer, who reads it in `status`, shall rebuild the image and have it qualified (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-014 | `npm run vm-runner -- self-test` shall run every preflight check of Design, "Preflight checks" that applies to it without changing state, print one line per check and exit 0 when all pass, and `run` and `qualify` shall run their checks at their start and before every clone; if a check fails, then the command shall refuse, naming the check, the finding and the repair of that table, and the maintainer shall apply the repair and rerun `self-test`; `npm run vm-runner -- status` shall change no state and print the lock holder or that no `run` is live, the live holder's VM, every leftover, each standing record with its age and repair, the events of the last seven days and the state directory's free space against the log cap, exiting 0 when a live `run` holds the lock, no record stands, no leftover or unreadable state file is found and both files of REQ-VMR-001 are valid, 4 when the host check fails, and 1 otherwise (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-015 | Before a pull request lists a VM job as qualified, `npm run vm-runner -- qualify` shall pass on the runner host for the pinned image, hypervisor and isolation helper, and that pull request shall record its summary under `## Environment evidence` (D65ce-038); `qualify` shall hold the lock, serve only the trials that carry its trial ID, run the checks and trials of Design, "Qualification" in VMs cloned from the pinned image, and on success write the host receipt naming the image digest, the hook SHA-256, the hypervisor release, the helper SHA-256 and the host's macOS major version; if a check or a trial fails, or a trial's job is not taken by the runner started for it within the trial wait, then `qualify` shall exit 1 naming it and delete the host receipt, so that `run` refuses until a later `qualify` passes, and the maintainer shall repair the cause, rebuild the image when its contents failed, and rerun `qualify` (D2f16-009, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-016 | The controller shall take from a guest only the exit statuses of the commands it starts there and one byte stream of the runner application's output, shall base no decision on that stream, and shall write it, as bytes it neither runs nor posts to GitHub (D7141-029), to a file it names itself in a per-job directory under its state directory, created owner-only and opened for exclusive creation without following links, cutting it at the configured per-job cap; at its start and once a day `run` shall delete captured files and controller log files whose modification time is more than 30 days old, naming each in its log; if the stream passes the cap or the file cannot be created or written, a destination that already exists or is a link included, then the controller shall stop writing, log a `log-capture` event with the VM name and reason and let the job run to its own end, and the maintainer, who sees free space against the cap in `status`, shall free space or raise the cap by pull request and confirm the free space in `status` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-017 | The runner account shall hold its own clone of the public repository, fetched anonymously, and `npm run vm-runner -- update` shall be the one way the files the controller starts from change there: holding the lock, it shall fetch `origin/main`, print the commits since the checked-out commit and every changed path of the start set (Design, "Deployment"), and move the checkout to `origin/main` only after the maintainer confirms and only when that commit's runner configuration is valid; if the fetch fails, the maintainer declines or the target configuration is invalid, then `update` shall exit 1 naming the cause and leave the checkout unchanged, and the maintainer shall read the printed changes, have an invalid configuration corrected by pull request, and run `update` again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-019 | While this repository uses self-hosted macOS runners, each runner application shall run only inside a VM that the runner controller cloned for one job from the runner image, and no runner application shall be registered from or run on the runner host itself (D2f16-009); when a VM runner's command exits, whatever its job's result, or its lifecycle ends under REQ-VMR-004, the controller shall destroy that VM and remove its registration before it clones another, so no VM, disk or runner registration serves a second job; if the stop or the delete fails or passes the destroy limit, then REQ-VMR-008's `teardown-failure` rule shall apply, with its owner, action and retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-020 | The runner controller shall register each VM runner with a repository just-in-time runner configuration minted for that one VM and at most one job, through installation tokens of the `viewsesh-runner` App that it mints on the runner host for this repository alone, one limited to `actions: read` for polling and one limited to `administration: write` for the configuration, runner-list, removal and settings-read calls, each checked in preflight to carry nothing beyond the asked permission and read-only metadata (D2f16-015); the App's private key shall exist only in the runner account and never as a GitHub secret, the key and every installation token shall stay outside every VM, runner image, log and tracked file, and a just-in-time configuration, the one credential a VM receives, shall reach only the VM it was minted for, through the controller's command to that guest and through no host file or process argument; if a controller test, preflight or `qualify` finds the key, a token or another VM's configuration in a guest, an image or a log, then it shall fail naming the location without the value, and the maintainer shall revoke and replace the App's key, rebuild the image when it held the value, and rerun `qualify` before `run` starts again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-021 | The runner controller shall mint a just-in-time configuration only for a matching job, and the runner image's job-started hook shall exit non-zero, before any step of the job runs, for every job whose repository is not `nobul-tech/viewsesh`, whose event is not `push`, `schedule` or `workflow_dispatch`, whose ref is not `refs/heads/main` or whose workflow is not `macos-vm.yml` of `main`, so no pull-request or fork event runs on a VM runner (D2f16-008; RFC-0004 REQ-SEC-160, 161); if GitHub's API shows that a VM runner took a job that is not a matching job, then the controller shall destroy the VM at once, write a `job-refused` record whose run ID, event and ref come from that API and pass a character check, and keep serving, and after the configured number of such records within 60 minutes it shall write a `refusal-limit` record and start no VM; the maintainer, to whom `status` then exits 1, shall tell the session commander, who within seven days of the record's time shall, for a run from a pull request or fork, cancel its queued jobs and review its author and workflow change, and for a route found on `main`, remove it by a fix-forward pull request that passes REQ-VMR-022's check, after which the maintainer stops `run`, clears the records with `cleanup` and starts `run` again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-022 | Across `.github/workflows/`, a job shall request a self-hosted runner only as a VM job of `macos-vm.yml`, whose `runs-on` is the literal VM runner label set, in a workflow whose triggers are exactly `push` to `main`, `schedule` and `workflow_dispatch`, holding `contents: read` only, no `id-token: write` and no secret (no `secrets.` reference in the job or in workflow-level `env:`, and no `secrets: inherit`); every `runs-on` shall be a literal, a `labels:` list of literals or a `matrix` key that resolves to literals, with no `group:`, and `actions: write` shall appear only on that workflow's `watch` job; if the workflow check (`tools/repo-check`, in `npm run check`) finds the label `self-hosted` or `viewsesh-macos-vm` anywhere else, a VM job with another label set, a `runs-on` it cannot resolve to literals or one that names a `group:`, another trigger (`pull_request`, `pull_request_target`, `workflow_run` and `issue_comment` included), a secret, a wider permission or a second `actions: write`, then it shall fail naming the file, job and field, and the author shall remove it and rerun `npm run check` (RFC-0004 REQ-SEC-160, 161; D2f16-008, D40ff-008). [example] | v0.0 |
| REQ-VMR-023 | The runner controller shall run only as the runner account, a standard account outside the administrator group that can read neither the maintainer's home directory nor the transcript and corpus roots its host settings list, holds no code-signing identity, and is separate from the maintainer's account and from the account of the local macOS check (#473), neither of which shall be able to read its keychain or state directory (D2f16-007); it shall start each VM with the start options of Design, "Lifecycle", which share or mount no host directory and pass through no clipboard, sound, USB or other host device, shall copy or forward into a guest no host keychain item, SSH agent, signing or notarization credential (D7141-153, D7141-156), update-manifest key, transcript or corpus file and no GitHub credential other than that VM's just-in-time configuration, and shall reach a guest only through commands it starts there from the host; if preflight, run as the runner account, finds another current user, membership of the administrator group, a protected path that is readable or does not exist, a code-signing identity or a state directory another account can read, then the controller shall refuse, and the maintainer shall correct the account, path or permission and rerun `npm run vm-runner -- self-test` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-024 | The runner controller shall start each VM only behind the isolation helper of Design, "Network", so that a guest reaches public internet addresses and the virtual network's gateway address and no other address in `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10`, `fc00::/7` or `fe80::/10`; if preflight finds the helper missing from its root-owned path, writable by the runner account or different from its pinned SHA-256, then the controller shall refuse; if `qualify`'s probe from inside a guest connects to an address in those ranges other than the gateway, then `qualify` shall fail under REQ-VMR-015 naming the target; in both cases the maintainer shall have the pinned helper installed again in its root-owned path, a step he authenticates, and rerun `qualify` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-025 | Before the first VM job runs, the repository's setting for pull-request workflows from forks shall require approval for all outside contributors, held there by the repository settings tool (#486, D2f16-008), and the controller shall read the setting with its administration token in preflight (check 9), so at the start of `run`, `qualify` and `self-test` and before every clone; if the setting is lower or cannot be read, then the controller shall refuse, naming the setting and the value found, and the maintainer shall tell the session commander, who restores the setting with `npm run repo:settings` before the maintainer reruns `npm run vm-runner -- self-test` (D40ff-008). [example] [environment] | v0.0 |

## Design

The requirements name behaviour and no tool. Tart is the hypervisor
(D2f16-005); its
[tool evaluation record](../docs/engineering/tool-evaluations/tart.md)
holds the licence, publisher and security findings, and the records for
Anka, VMware Fusion, UTM and Tartelet sit beside it. Softnet, Tart's
companion packet filter, is the isolation helper (Design, "Network"); it
is evaluated and pinned with Tart in Tart's trial under the
tool-evaluation process. Anka enters use only if Tart hits a roadblock,
and then only after the work owner raises an RFI, the commander rules
(D2f16-005), its use stays within the no-spend limit of D2f16-006 (its
free edition runs "only on laptops", per its record) and it passes the
network probe of REQ-VMR-024 in `qualify`.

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
  guest, and stops and deletes the VM from the command line (S3, S4). Its
  `run` command leaves sound, clipboard sharing and USB accessories on
  unless the options it declares as `noAudio`, `noClipboard` and
  `noUSBAccessories` are given (S4).
- With Softnet a VM can, in Tart's words, "send traffic to globally
  routable IPv4 addresses" and "send traffic to gateway IP of the vmnet
  bridge", and nothing else outbound (S4). Softnet needs "a SUID-bit to be
  set on the binary or a passwordless sudo to be configured, which
  effectively gives the binary root privileges", and must be on the `PATH`
  for Tart to find it (S26).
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
- In one concurrency group one run is in progress and, by default, one is
  pending: "any existing pending job or workflow in the same concurrency
  group will be canceled and the new queued job or workflow will take its
  place" (S14). VM runs of `push` and `schedule` therefore sample commits
  when pushes arrive faster than the VM serves them.
- A writer can re-run a run or its jobs "up to 30 days after its initial
  run", with the original commit and ref, and cannot while the workflow
  is disabled (S27).
- The repository just-in-time call and runner removal need repository
  "Administration" write (S7); reading the fork-approval setting needs
  repository "Administration" read, and its strictest value is
  `all_external_contributors` (S25); listing runs and their jobs, with
  the name of the runner that took each job, needs Actions read (S9,
  S19); cancelling a run and creating a dispatch event need Actions write
  (S9). Installation tokens expire after one hour and can be narrowed to
  named repositories and permissions (S10). GitHub removes a just-in-time
  runner after its job, and one that never ran a job (S11).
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
| Runner controller, `npm run vm-runner` (a workspace under `tools/`, D7141-035) | The runner host, in the `viewsesh-vmhost` session | The `viewsesh-runner` App's key, short-lived tokens, the lock, the state file, the host receipt, its log and captured output |
| Runner configuration | The repository, and the runner account's checkout | The keys of "Configuration" |
| Host settings | The state directory | The keys of "Configuration"; host paths stay out of the repository |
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
maintainer's home or the check account's files (REQ-VMR-023). No
credential of the maintainer enters the runner account: the controller
reads GitHub only through the App's tokens, and the maintainer dispatches
qualification trials from his own session.

The state directory is
`~/Library/Application Support/viewsesh-vm-runner` in the runner
account, owner-only, outside every synced folder. It holds the lock, the
state file (the live holder's VM and the standing records), the host
settings, the host receipt, the controller's log (one file per day) and
the captured output. Captured output is untrusted bytes: read it with a
viewer that shows control characters instead of sending them to the
terminal.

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
configuration, runner-list, removal and settings-read calls, and passes
neither into a VM (REQ-VMR-020). "A token entering a VM" in D2f16-015's
failure clause means an installation token; the just-in-time
configuration is the one credential a VM is meant to receive. A token
response may list the read-only metadata permission every App carries
beside the one asked; anything more fails preflight. The maintainer's own
`gh` dispatches and cancels the qualification trials, so the App needs no
Actions write (S9).

### Configuration

Every "configured" value in a row is a key of the first table. A key
outside its table is invalid, and a key whose default is "none", like
every host-settings key, is required (REQ-VMR-001).

Runner configuration (committed; it first enters the repository with the
pin pull request of "Bring-up and requalification"):

| Key | Form | Default |
| --- | --- | --- |
| `image.name`, `image.sha256`, `image.hookSha256`, `image.builtOn` | local image name; image digest; SHA-256 of the hook; build date | none |
| `image.restoreBuild`, `image.restoreSha256` | Apple restore image build and SHA-256 | none |
| `image.runnerRelease`, `image.runnerSha256`, `image.runnerPublished` | runner application version, archive SHA-256, publication date | none |
| `hypervisor.release` | the hypervisor's version | none |
| `isolation.release`, `isolation.sha256` | the isolation helper's version and the SHA-256 of its binary | none |
| `labels` | the VM runner label set | fixed |
| `vmNamePrefix` | lowercase letters, digits and `-` | `viewsesh-vm-` |
| `vm.cpu`, `vm.memoryMb`, `vm.diskGb` | integers | 4, 8192, 80 |
| `limits.preflightSeconds`, `cloneSeconds`, `bootSeconds`, `guestAnswerSeconds`, `registerSeconds`, `runnerStartSeconds`, `destroySeconds` | integers; the per-attempt limits | 120, 120, 120, 60, 30, 30, 60 |
| `limits.assignmentSeconds`, `pollSeconds` | integers | 120, 15 |
| `limits.jobLimitMinutes`, `outageMinutes`, `queueCapMinutes` | integers | 45, 15, 40 |
| `limits.refusals` | `job-refused` records within 60 minutes before minting stops | 3 |
| `limits.logCapMb`, `minFreeGb` | per-job output cap; free space needed before a clone | 50, 100 |
| `qualified.imageSha256`, `qualified.jobs` | image digest; VM job names | none; no jobs |

Host settings (untracked, written by the maintainer):

| Key | Form |
| --- | --- |
| `appId`, `installationId` | integers |
| `keychainItem` | name of the keychain item that holds the App's key |
| `isolationPath` | absolute path of the isolation helper's binary |
| `protected.maintainerHome` | absolute path |
| `protected.transcriptRoots`, `protected.corpusRoots` | lists of absolute paths, at least one each |

Rules, checked with the forms:

1. Timing: `pollSeconds` + 3 × (the seven per-attempt limits) +
   `assignmentSeconds` + 300 stays below `queueCapMinutes` × 60 (15 +
   3 × 540 + 120 + 300 = 2,055 against 2,400 seconds with the defaults),
   so a controller that serves one run's jobs and is still retrying within
   its limits, the five-minute poll backoff included, is not reported
   `stalled`.
2. Job limit: `jobLimitMinutes` × 60 exceeds 1,800 + `assignmentSeconds`,
   so GitHub's own timeout (30 minutes at most, "VM workflow") ends a job
   before the controller's limit does.
3. Space: `minFreeGb` is at least `vm.diskGb` plus `logCapMb` rounded up
   to a whole gigabyte.
4. Qualification: `qualified.jobs` is empty unless `qualified.imageSha256`
   equals `image.sha256`.
5. Runner age: `image.runnerPublished` lies at least 30 days before
   `image.builtOn` (REQ-VMR-013). This takes the 30-day age of RFC-0004
   REQ-SEC-199 and declines its security-fix exception: when a runner
   release must be replaced sooner, routing stays off until its successor
   is eligible.

The defaults are starting values. The 45-minute job limit follows from
rule 2 and the 40-minute queue cap from rule 1; the 49-day notice is the
63-day rule less two weeks; the step limits, the ten-minute recheck, the
60-minute refusal window and the seven-day follow-up are round figures.
The first qualification measures them ("Unresolved questions").

### Commands

REQ-VMR-002. This table is the one source of what each command does, in
what order, and how it ends; the rows above and the test plan cite it.

Exit statuses, the same for every command:

| Exit | Meaning |
| --- | --- |
| 0 | The command did its work |
| 1 | The command's own work failed; the output names what |
| 2 | The runner configuration or the host settings are invalid (REQ-VMR-001) |
| 3 | A live process holds the lock (REQ-VMR-002) |
| 4 | Refused: a preflight check failed (REQ-VMR-014), the host check included |

| Command | Lock | Steps, in order | Exit 0 | Exit 1 |
| --- | --- | --- | --- | --- |
| `run` | holds | Host check (4); both files valid (2); lock (3); sweep (1); preflight (4); then serve until a termination signal: poll, and for each matching job sweep, preflight and the lifecycle | After a signal, once it has taken no new job, destroyed its VM and removed its registration | The sweep at its start failed, or the teardown after a signal failed. While serving, every other failure writes its record or event ("Records and events") and `run` polls on |
| `qualify` | holds | Host check (4); both files valid (2); lock (3); sweep (1); preflight without the receipt check (4); then "Qualification", with sweep and preflight before every clone | Every check and trial passed; receipt written | The sweep, a check or a trial failed, a trial's VM could not be provisioned in three attempts, or a trial was not taken within the trial wait; receipt deleted |
| `cleanup` | holds | Host check (4); both files valid (2); lock (3); sweep; clear `job-refused` and `refusal-limit` | Nothing is left | A removal failed (`teardown-failure`) |
| `update` | holds | Host check (4); lock (3); fetch; print; confirm; validate the target's configuration; move | Moved, or already current | The fetch failed, the maintainer declined, or the target's configuration is invalid |
| `status` | none | Host check (4); read and print | A live `run` holds the lock, no record stands, both files valid | Otherwise |
| `self-test` | none | Host check (4); both files valid (2); the preflight checks that apply to it | All pass | Never; a failed check is exit 4 |

- The host check is preflight check 1. Every command runs it first and,
  when it fails, exits 4 naming the check, the finding and the repair,
  and does nothing else.
- A failed preflight check at any point of `qualify` is exit 4; the
  receipt stays as it was. `qualify` writes the same records and events
  as `run`.
- A lock whose holder is no longer live is taken over by any lock-taking
  command. `run`, `qualify` and `cleanup` then sweep what the dead holder
  left; `update` leaves it to the next of them. A lock-taking command
  that finds a state file it cannot read replaces it with an empty one
  and logs a `state-reset` event; standing records are lost with it,
  which the event names. `status` and `self-test` report such a file as
  a leftover and leave it.
- `status` and `self-test` hold no lock and change nothing. They judge a
  prefixed VM or registration against the state file of a live holder:
  the live holder's VM is no finding; anything else is a leftover. When
  no live `run` holds the lock, `status` says so and prints the command
  that starts it.
- Repairs under a serving `run`: a repair that names `cleanup`, `update`
  or `qualify` means stop `run` with a termination signal, run the
  command, and start `run` again. A repair that names no command
  (removing a VM with the hypervisor's own command, restoring a setting)
  needs no stop: `run` picks it up at its next ten-minute recheck.

### Lifecycle

REQ-VMR-003, 004, 019. One VM at a time; every limit is host wall-clock
time with sleep included.

| Step | Limit | On failure or limit |
| --- | --- | --- |
| Sweep and preflight | each removal `destroySeconds`; the checks together `preflightSeconds` (check 13) | A failed removal: `teardown-failure`. A failed check: refuse |
| Clone, set sizes | `cloneSeconds` | Destroy, new attempt |
| Boot | `bootSeconds` | Destroy, new attempt |
| Guest answers | `guestAnswerSeconds` | Destroy, new attempt |
| Mint the just-in-time configuration | `registerSeconds` | Destroy, remove any registration, new attempt |
| Start the runner application | `runnerStartSeconds` | Destroy, remove registration, new attempt |
| Wait for a job | `assignmentSeconds` from the runner's start | API shows no job taken: destroy, remove registration, `assignment-timeout`. API unreadable: keep the VM, ask again at each poll |
| Wait for the runner command to exit | `jobLimitMinutes` from the runner's start, with or without the API | Destroy, remove registration, `job-limit` |
| Destroy, remove registration | `destroySeconds` | `teardown-failure` |

- After three failed attempts: `provisioning-failure`, then a new cycle of
  three at each ten-minute recheck; the record counts the cycles.
- The image digest is checked in preflight before every clone (check 5),
  so a changed image is a refusal and never a failed attempt.
- A just-in-time runner exits when its one job ends, so the end of the
  runner command, an exit status of a command the controller started, is
  the signal that the job is over; the controller needs no API answer to
  end a lifecycle.
- If the API shows that the runner took a job that is not a matching job,
  the controller destroys the VM at once and writes `job-refused`
  (REQ-VMR-021). The API fields decide; nothing a job prints or does in
  its guest can create or prevent the record. A field that fails the
  character check is recorded as the word `invalid`.
- Start options: the controller builds every start from one fixed list,
  which a configuration key cannot extend: no window, Softnet networking
  with no allow or expose rule, sound off, clipboard sharing off, USB
  accessories off (the three options of "Platform facts"), and no
  directory-share, extra-disk or device option. The sizes are set on the
  clone with the hypervisor's settings command before boot.
- VM names: `vmNamePrefix`, the UTC time of the clone to the second, and
  the attempt number, so a name never repeats even when the state file is
  lost.

### Preflight checks

REQ-VMR-014. One table; "Repair" is what the refusal prints.

| # | Check passes when | Repair | Not run by |
| --- | --- | --- | --- |
| 1 | The host is macOS on Apple silicon and the current user is `viewsesh-vmhost`, outside the administrator group | Run in the runner account on the runner host; take that account out of the administrator group | none |
| 2 | The running Node release equals `.node-version` | Install the pinned Node in the runner account | none |
| 3 | `protected.maintainerHome` and every transcript and corpus root exist and are unreadable; the keychain search list holds no code-signing identity; the state directory is owner-only | Correct the account, path or permission | none |
| 4 | The hypervisor's release equals `hypervisor.release`; the binary at `isolationPath` is root-owned, it and its directory are unwritable by the runner account, and its SHA-256 equals `isolation.sha256` | Install the pinned release; for the helper, the root-owned install the maintainer authenticates | none |
| 5 | The image's digest equals `image.sha256` | Restore or rebuild the pinned image, then `qualify` | none |
| 6 | The host receipt names the pinned image digest, hook SHA-256, hypervisor release and helper SHA-256 and the host's macOS major version | `qualify` | `qualify` |
| 7 | The checkout's runner configuration equals the one at the head of `main`, read from the public repository over HTTPS without a credential and without fetching into the checkout | `update`; a failed read is repaired by restoring the network | none |
| 8 | The App mints a read token and an administration token for this repository only, each with the asked permission and read-only metadata at most | Correct the App's permissions, installation or key in GitHub's settings | none |
| 9 | The fork-approval setting, read with the administration token, is `all_external_contributors` | REQ-VMR-025 | none |
| 10 | The repository lists no self-hosted runner whose name lacks `vmNamePrefix` | Remove that runner in GitHub's runner settings | none |
| 11 | The state file is readable and no prefixed VM or registration exists outside the live holder's state file | `cleanup` | `run`, `qualify`, which sweep instead |
| 12 | Free space is at least `minFreeGb` | Free space; delete a superseded image | none |
| 13 | The checks above together finished within `preflightSeconds` | Repair the slow check it names | `self-test` |

A host setting that lets the Mac sleep is printed as a notice. Changing
the image, the hypervisor, the helper or the macOS major version fails
check 4, 5 or 6 until `qualify` passes again, so requalification cannot
be skipped.

### Records and events

A standing record lives in the state file and makes `status` exit 1; an
event is a log line that `status` lists for seven days and that changes
nothing. `status` prints each record's repair.

| Name | Kind | Written when | Withholds VMs | Cleared by |
| --- | --- | --- | --- | --- |
| `preflight` | standing | A preflight check fails under a serving `run` | yes | `run`'s next passing preflight (recheck every ten minutes) |
| `teardown-failure` | standing | A removal fails or passes `destroySeconds` (REQ-VMR-008, 019) | yes | The next sweep that leaves nothing |
| `provisioning-failure` | standing | Three attempts fail (REQ-VMR-004); counts cycles | until the next recheck | The next VM whose runner starts |
| `github-unreachable` | standing | No poll succeeds for `outageMinutes` (REQ-VMR-006) | yes | The first successful poll |
| `refusal-limit` | standing | `limits.refusals` `job-refused` records in 60 minutes (REQ-VMR-021) | yes | `cleanup` |
| `job-refused` | standing | The API shows a VM runner took a job that is not a matching job | no | `cleanup` |
| `rebuild-due` | standing | `run`'s daily read finds a newer runner release public for 49 days (REQ-VMR-013) | no | A pinned image with that release or a newer one |
| `job-limit`, `assignment-timeout`, `log-capture`, `state-reset` | event | REQ-VMR-004, 016, 002 | no | age |

`run` reads the runner application's release list from its public
repository over HTTPS without a credential; a failed read is logged and
tried again the next day. Past the rebuild-by date the record stays and
VMs are still served; whether GitHub then turns an outdated runner away
is measured at the first qualification ("Unresolved questions"). The
maintainer reads `status`; he passes a `job-limit` event and a
`job-refused` record to the session commander, who follows up on the
run.

### VM workflow

`macos-vm.yml`; REQ-VMR-009 to 011. The VM jobs live in their own workflow
so that a VM job waiting for a runner holds back only later runs of that
workflow (`platforms.yml` runs in one concurrency group per ref, S16),
and so that `platforms.yml` keeps its job rules as #473 sets them. A VM
job stays best effort in v0.0: its failure opens no issue and gates
nothing, like the GitHub-hosted macOS jobs (#473), which keep running
with the local macOS check until a later decision makes VM jobs required
("Unresolved questions").

| Job | Runner | Starts when | Permissions | `timeout-minutes` |
| --- | --- | --- | --- | --- |
| `route` | GitHub-hosted Linux | always | `contents: read` | 5 |
| `test-macos-vm`, `bootstrap-macos-vm` | the VM runner label set, literal | `route` outputs `true` for the job | `contents: read` | a literal of 30 or less (20) |
| `vm-probe` | the VM runner label set, literal | `route` outputs `true` for it: a `workflow_dispatch` run of `main` with inputs `vm_probe` (`pass`, `fail`, `hang`, `suite` or `override`) and `trial_id`, read through `env:` (REQ-BLD-053) | `contents: read` | a literal of 30 or less (30) |
| `watch` | GitHub-hosted Linux | any VM job is routed | `contents: read`, `actions: write`, the repository's only job with it (REQ-VMR-022) | at least 2 × (`queueCapMinutes` + `jobLimitMinutes`) + 10, from the committed runner configuration or its defaults while that file is absent (180) |

- Twins and comparison: `test-macos-vm` mirrors `test-macos` and
  `bootstrap-macos-vm` mirrors `bootstrap-macos` of `platforms.yml`
  (#473). The check parses both files and compares the two `steps` lists
  in order, each step's `uses`, `with`, `run`, `shell`, `env`, `if` and
  `working-directory`; a step on either side that holds a `matrix`
  expression fails the check.
- Concurrency: `push` and `schedule` runs share one group, so one run
  waits behind the run in progress and a newer one replaces it (S14);
  each `workflow_dispatch` run has a group of its own, so a push never
  cancels a waiting trial.
- The watch's clock is the continuous time a routed job is queued while no
  VM job of the run is in progress; it restarts whenever a VM job runs, so
  a second job waiting behind the single VM is not counted while the first
  runs. The watch's timeout covers the two VM jobs a run can route, each
  waiting the cap and running to the job limit. A job-side result (a
  failed test) is the VM job's own result and leads to no cancel.
- The outcome (`served`, `stalled` or `watch-error`) is a line in the
  watch's job summary for the reader of the run; no job or tool reads it
  back. A `stalled` watch cancels its own run and so ends `cancelled`.
  After a `watch-error`, or a watch that reaches its own timeout, nothing
  cancels the run: a routed job without a runner then waits up to
  GitHub's 24 hours (S6) and holds the group until the session commander
  cancels the run by hand (RFC-0004 T28 records this).
- `MACOS_VM_RUNNERS_ENABLED` is an operational switch: it keeps `main`
  runs from waiting on a controller that is down. It does not stop
  `vm-probe`, which any writer can dispatch on `main`; a `vm-probe` job is
  a matching job of `main` like any other. Stopping `run` is the security
  stop ("Switching off and removal").
- A re-run of an earlier `main` run (S27) is a matching job again, and
  "re-run failed jobs" keeps `route`'s earlier output. RFC-0004 T28
  records the replay; deleting a run, or disabling the workflow, ends it.
- A fork has neither the variable nor a runner, and `route` outputs
  `false` off `main`, so no such run waits on a VM. If zizmor's pedantic
  persona reports the self-hosted jobs, their `runs-on` lines carry a
  narrow ignore with its reason, as the setup-action lines of
  `platforms.yml` do (S16).

### Network

REQ-VMR-024. Softnet is the isolation helper: Tart starts it for each VM
and it filters the guest's packets (S4). What it enforces is what the
requirement states: public addresses and the gateway address, and no
other private, link-local or carrier-grade address. The gateway address
is the host's end of the virtual network, so a host service that listens
on every interface can be reached there, address assignment and name
resolution among them; `qualify` lists the gateway ports that answer in
its summary, and RFC-0004 T28 records this reach.

Softnet runs with root privileges, through a set-user-ID bit or
passwordless sudo (S26). The design takes the set-user-ID form: the
pinned binary is installed root-owned at `isolationPath`, in a directory
only root can write, and preflight check 4 verifies owner, permissions
and SHA-256 before every clone. The controller starts Tart with a
`PATH` in which that directory is the only one holding the helper. The
install is a privileged step the maintainer authenticates, repeated
after each helper or hypervisor update. A set-user-ID binary can be
started by every local account, which RFC-0004 T28 records. The install
and the gateway reach are pending the commander's ruling ("Unresolved
questions"); no helper is installed before it.

### Deployment

The image stays in the runner host's local store; REQ-VMR-013 pins its
inputs and contents and preflight check 5 compares its digest before
every clone. The toolchain inside a job comes from the workflow's own
setup steps (REQ-BLD-010). The runner release is pinned in the runner
configuration, outside the automated pin updates of RFC-0008's
"Toolchain pins", so it moves only with a rebuilt image; its tool
evaluation record arrives with the first image.

The start set is every file the controller's start loads from the
checkout: the root `package.json`, `.npmrc` and `.node-version`, and the
controller workspace. The controller imports the standard library only
and needs no `npm ci` on the host. `update` (REQ-VMR-017) prints every
changed path of the start set, a new `prevm-runner` script or an `.npmrc`
change included, and moves the checkout only on the maintainer's
confirmation; it runs without the exit-2 gate, so an invalid
configuration on the host can still be replaced, and it never moves to a
commit whose configuration is invalid.

### Qualification

REQ-VMR-015. `qualify` prints a trial ID (eight hexadecimal digits) at
its start. For each trial it prints the dispatch command; the maintainer
runs it with his own `gh` in his own session, passing the trial and the
ID as inputs, and the workflow's `run-name` carries both. `qualify`
serves only `vm-probe` jobs of runs whose title carries its ID, and
waits at most 15 minutes for each trial's job to be taken (the trial
wait).

| Check or trial | Passes when |
| --- | --- |
| Image contents | The hook's SHA-256 equals `image.hookSha256`; the guest holds none of the contents REQ-VMR-013 forbids; a scan of the guest and of the controller's log finds no App key, installation token or other VM's configuration (REQ-VMR-020) |
| Hook | Run in the guest with each differing value in its environment (a pull-request event, another ref, another repository, another workflow file), the hook exits non-zero; with a matching job's values it exits 0 |
| Host files | The guest has no host mount and no shared clipboard, and sentinel files in the maintainer's and the runner account's homes are unreachable from it (REQ-VMR-023) |
| Network | From the guest a public address answers; one address in each range of REQ-VMR-024 and the host's own addresses other than the gateway do not, tried against a sentinel listener that `qualify` opens on the host for this probe and closes before any trial; the gateway ports that answer are listed in the summary |
| `pass`, `fail` | The job ends with that result; afterwards the VM and its registration are gone |
| `cancel` | A `hang` job the maintainer cancels; afterwards the VM and its registration are gone |
| `timeout` | A `hang` job GitHub ends at its `timeout-minutes`; afterwards the VM and its registration are gone |
| `limit` | A `hang` job the controller ends under a five-minute job limit that `qualify` applies to this trial alone; a `job-limit` event; the VM and its registration are gone |
| `suite` | `npm test`, `npm run test:git-preservation` and `scripts/bootstrap.sh` pass on a VM runner |
| `override` | A job whose workflow sets `GITHUB_EVENT_NAME`, `GITHUB_REF`, `GITHUB_WORKFLOW_REF` and the hook's own setting in `env:` is accepted by the hook, which reads the real values (S21), and its step finds the real values in its environment |

A trial that is dispatched late or cancelled before a runner takes it,
and a trial whose runner the API shows took another job, matching or not
(`job-refused` when not), fails `qualify` with the trial's name; the
maintainer reruns `qualify`. A full pass takes about 90 minutes, the
`timeout` trial alone 30; the figure is provisional until the first
qualification measures it.

### Bring-up and requalification

One ordered list. Each step names its owner and the gate that must hold
before the next step; steps marked (commander) wait for his word.

| # | Step | Owner | Gate |
| --- | --- | --- | --- |
| 1 | #473 and #486 are merged; `npm run repo:settings` has applied approval for all outside contributors | session commander | `npm run repo:settings -- --check` exits 0 |
| 2 | Tart's trial under the tool-evaluation process, with Softnet and the guest command channel; their records and version pins | work owner | the commander's approval of the trial (D2f16-005) (commander) |
| 3 | Create the standard account `viewsesh-vmhost` | maintainer, who authenticates | D2f16-007; the account is outside the administrator group |
| 4 | Install the pinned Tart, and Softnet root-owned at `isolationPath` | maintainer, who authenticates | the ruling on the root-owned install ("Unresolved questions") (commander) |
| 5 | In the runner account: install the pinned Node, clone the public repository anonymously | maintainer | check 2 passes |
| 6 | Create the `viewsesh-runner` App, install it on this repository, store its key in the runner account's keychain | maintainer | D2f16-015; the ruling on the key's residual risk ("Unresolved questions") (commander) |
| 7 | Write the host settings; from his own account and the check account, confirm that the state directory and the keychain item cannot be read | maintainer | both reads fail |
| 8 | The controller, the workflow and the checks land by pull request, the variable unset | authors | `npm run check`, review |
| 9 | Build the image by the committed procedure | maintainer, in the runner account | the build's digest is printed |
| 10 | Pin pull request: the `image`, `hypervisor` and `isolation` keys, `qualified.jobs` empty | author | `npm run check`, review |
| 11 | `update`, then `qualify`, dispatching each trial from his own session | maintainer | `qualify` exits 0; receipt written |
| 12 | `self-test` | maintainer | exits 0 |
| 13 | Evidence pull request: `qualified.imageSha256` and `qualified.jobs`, the `qualify` summary under `## Environment evidence` | author | `npm run check`, review |
| 14 | `update`, start `run`, set `MACOS_VM_RUNNERS_ENABLED` to `true` | maintainer | `status` exits 0 |

Requalification is due whenever the image, the hypervisor, the helper or
the host's macOS major version changes (checks 4 to 6 refuse until it is
done), so at least once per image rebuild. The maintainer sets the
variable to `false`, stops `run`, and repeats steps 9 and 10 when a pin
changes, then 11 and 12, step 13 when the image digest changed, and 14.
VM jobs are unrouted from the variable's change to step 14: about two
hours when no pull request is needed, and until the pin and evidence
pull requests merge when one is (provisional, measured at the first
qualification). He deletes a superseded image once its successor has
qualified.

### Switching off and removal

The one reversal procedure; RFC-0004 T28's triggers point here.

- Switch off (maintainer): stop `run` with a termination signal, which is
  the security stop, then set `MACOS_VM_RUNNERS_ENABLED` to `false` so no
  `main` run waits. Triggers: a guest-to-host advisory for the hypervisor,
  the helper or macOS with no fixed release installed; an abuse report for
  the host's address; a `qualify` that exits 1, which also deletes the
  receipt. When he has reason to think code left a VM, he
  also revokes the App's key. Switching on again is requalification.
- Remove (when the commander ends the VM runners): the session commander
  disables the VM workflow, which also ends re-runs (S27), and lands a
  pull request removing the workflow, the configuration and the
  controller; the maintainer runs `cleanup`, deletes the App and its key,
  the images and the state directory, removes the helper and the
  hypervisor (a step he authenticates) and deletes the runner account.
  The fork-approval setting stays as #486 set it.

### Tests

Unit tests of the controller run on all three OSes against recorded
hypervisor and GitHub responses, with file-mode and account assertions
skipped on Windows through the platform-skip helper (REQ-BLD-080).
REQ-VMR-001 and 010 are `[property]`: the first over seeded generated
configurations, at least 100, and the second over the whole finite
domain of `route`'s inputs (REQ-BLD-236).

Environment tests live in the workspace's `test/e2e/` and run only
through `npm run test:vm-runner-host`, which the maintainer starts in the
runner account on the runner host, outside `npm test` and
`npm run check`. They need that account's real home (its keychain, state
directory and image store), so RFC-0008's temporary `HOME` does not apply
to them; they run only while the variable is `false` and `run` is
stopped, so no real job is served; and cases that need a workflow run
use `vm-probe` dispatches the maintainer makes from his own session.
Their feature stays `failing` until they run there
([principle P8](../docs/design-principles.md#evidence)).

### Changes other documents need

- When the workflow and its scripts land, after #473, one amendment of
  [RFC-0008](0008-repository-build-release.md) adds the pointer to this
  RFC that D2f16-018 defers, a `macos-vm.yml` row to its "CI workflows"
  table (REQ-BLD-050) and rows for `vm-runner`, `test:vm-runner-host`,
  `ci:vm-runner-route` and `ci:vm-runner-watch` to its "Script contract"
  (REQ-BLD-030); none changes a requirement. The source entry S16 moves
  to #473's merged commit in the same change.
- #486 changes `.github/settings.json`, the `tools/repo-settings` schema
  and writer and RFC-0008's settings text so that the repository settings
  tool holds fork approval at all outside contributors. It is a
  prerequisite of the first VM job (step 1).
- An amendment of [RFC-0016](0016-change-delivery-lifecycle.md) lists the
  controller workspace among the paths whose pull requests fill
  `## Environment evidence`. Until then the enforcing controls are the
  host receipt (check 6), without which `run` serves nothing, and review
  of the evidence pull request.
- The workflow, `runs-on` and runner-configuration checks join
  `tools/repo-check`'s unit tests, inside `test:unit` and so
  `npm run check`.
- `docs/features.json` groups these rows by delivery step: the controller
  (REQ-VMR-001 to 004, 006, 008, 016), the workflow (REQ-VMR-009 to 011,
  022), and the host (REQ-VMR-013 to 015, 017, 019 to 021, 023 to 025).
  The steps land in that order, the variable unset throughout. Every
  feature holds `[environment]` rows that need the other two steps on the
  runner host, so all three stay `failing` until the first qualification
  and pass together.

## Alternatives

Each option is weighed against the throwaway VM runners chosen.

- Do Nothing: the GitHub-hosted macOS jobs, best effort, and the local
  macOS check on the maintainer's Mac (#473). They cost nothing more and
  stay in place. VM runners add an Actions result per commit and jobs
  that run in a VM under an account that cannot read the maintainer's
  files.
- The local macOS check of #473 run inside a throwaway VM, with no GitHub
  registration: it would give the VM's isolation without the
  administration key. Not chosen: the commander ordered runners that
  GitHub dispatches to (#474, D2f16-009), which give a result on each
  commit's run page. The session commander raises it again if the
  registration key's residual risk is not accepted ("Unresolved
  questions").
- A persistent self-hosted runner on the maintainer's Mac: rejected
  (D717a-017, RFC-0004 T26); jobs would run as a user of the machine that
  holds the signing credentials and the corpus.
- A dedicated Mac with none of the maintainer's data: it would remove
  the main residual risk of RFC-0004 T28, a guest escape beside his
  data. Not chosen: the commander ruled that his Mac hosts the VMs and
  that the work spends no money (D2f16-009, D2f16-006). The session
  commander raises it again if REQ-VMR-023's account boundary
  fails qualification.
- An existing orchestrator in place of the controller: rejected. Tartelet
  registers runners for an organization or one repository and keeps the
  App's key in the host keychain, as this design does, yet it is a
  desktop application: the host preflight, the matching-job rule, the
  records and the qualification specified here would still be built
  around it, and it would add a second tool to trial and pin for
  lifecycle steps Tart's own commands already give. The other candidates
  are cluster software for several Macs and a paid product (D2f16-006);
  their records are under
  [tool evaluations](../docs/engineering/tool-evaluations/README.md).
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
- An automatic routing pause after repeated `stalled` runs: dropped. It
  needed `route` to read earlier runs' watch outcomes, for which no
  API-readable carrier was found, and the variable already keeps `main`
  runs from waiting once the maintainer sets it.
- Webhook-driven discovery: rejected; it needs an inbound endpoint
  (D2f16-009).
- An image in a package registry: rejected; it adds a published package
  and a push credential, and one host needs neither.
- An egress allow-list for guests: not adopted in v0.0; jobs reach the
  npm registry and GitHub's changing download hosts, and RFC-0004 T28
  records the open egress as a residual risk with its trigger.
- Drawbacks of the choice: a hypervisor, a root-privileged network helper
  and a repository-administration credential on the daily Mac, a second
  App, a runner application to pin, one job at a time, and VM failures
  that open no issue. Service also stops whenever the Mac is off, asleep
  or restarted, or the runner account is logged out, until the maintainer
  starts `run` again (owner: maintainer; revisit trigger: the first
  qualification, with the start-at-login question below). Reversal:
  Design, "Switching off and removal".

## Security and privacy

[RFC-0004](0004-threat-model.md) threat T28 is the security analysis, with
REQ-VMR-019 to 025 as its rules and each residual risk's owner and revisit
trigger. In short:

- Untrusted input: the code a VM job runs, everything a guest prints, and
  GitHub API responses. A job of `main` runs in a VM that exists for that
  job alone; the host takes from a guest only exit statuses and one capped
  byte stream, on which it bases no decision (REQ-VMR-016), and record
  fields come from GitHub's API after a character check (REQ-VMR-021).
- The guest gets no host directory, device, keychain item, credential,
  transcript or corpus file and no route to the local network
  (REQ-VMR-023, 024); it can reach the host at the gateway address. No
  real transcript reaches a VM job: the corpus tier stays out of CI
  (REQ-BLD-033, 035).
- The controller runs under the standard account `viewsesh-vmhost`, which
  cannot read the maintainer's home and is separate from the account of
  the local macOS check of #473 (D2f16-007).
- VM jobs hold `contents: read` and no secret, and no pull-request or fork
  event reaches a VM runner (REQ-VMR-021, 022, 025; D2f16-008).
- Stored data: the `viewsesh-runner` App's key, in the runner account
  only and never a GitHub secret (D2f16-015, REQ-VMR-020); the
  state file, receipt, log and captured output, owner-only, the log and
  output kept 30 days (REQ-VMR-016). Logs and records hold IDs, names,
  hashes and times, no token and no job output (REQ-VMR-003).
- Network: `run` makes outbound HTTPS calls to GitHub and opens no port
  (REQ-VMR-006); `qualify` opens one sentinel listener for its network
  probe and closes it.
- The VM workflow's `watch` job is the repository's only job with
  `actions: write`, used to cancel its own run (REQ-VMR-011); no job of
  that workflow holds `issues: write`.
- Code reaches the host outside a VM only through `update`, which the
  maintainer confirms after reading every changed file of the start set
  (REQ-VMR-017).

## Test plan

Verification cases for the 21 requirements live in
[TC-0043-01](../docs/engineering/rfcs/0043-ephemeral-macos-vm-runners-test-plan.md#tc-0043-01)
(`D8326-010`). Every failure clause has a negative
control there (`REQ-GOV-029`). The rows stay `failing` in
`docs/features.json` until their environment tests run on the runner host
(#474).

## Unresolved questions

- When do VM jobs become required and report failures (#474)? Today they
  open no issue (REQ-VMR-009), and a VM job's failure after a runner took
  it is seen only on the run page. Owner: commander, since it changes the
  macOS ruling of #473. Suggested answer: after 14 days of `main` runs in
  which every routed VM job ended with the same result as its
  GitHub-hosted twin on the same commit, the session commander proposes
  an amendment that reports VM job failures and retires the GitHub-hosted
  macOS jobs and the local check.
- What starts the controller at login (#474)? A restart, a logout or
  sleep stops service until the maintainer logs the runner account in
  and starts `run` again; the signal is a `stalled` run. Owner: commander
  (a persistent agent on his Mac). Suggested answer: the maintainer logs
  the account in by hand after a restart, and a per-user LaunchAgent for
  `viewsesh-vmhost` starts `run`; as RFC-0014 does for its scheduled
  evaluation, the controller prints the property list and the load
  command, and the maintainer loads it after the first qualification.
- Does the commander accept the registration key's residual risk? The
  `viewsesh-runner` App's key sits in the account a guest escape lands
  in, and its permission also creates deploy keys (RFC-0004 T28;
  D2f16-015 sets the App and the key's place). Owner: commander, at the
  App's creation (bring-up step 6). Suggested answer: accept it for v0.0
  with T28's triggers; the fallback is the VM-wrapped local check of
  "Alternatives", which needs no key.
- Does the commander approve Softnet's root-owned install and the
  gateway reach (Design, "Network")? Owner: commander, before bring-up
  step 4. Suggested answer: approve the set-user-ID install under check
  4, and have the maintainer close or bind to loopback any host service
  that `qualify` lists at the gateway.
- Which component carries the controller's commands into a guest, and
  what becomes of the guest account's password? Tart's guest-command
  feature may need an agent inside the image; none is pinned or
  evaluated yet, and whether it forwards standard input is unmeasured.
  Owner: implementer, at Tart's trial (bring-up step 2). Suggested
  answer: Tart's guest agent, pinned by version and SHA-256 in the
  runner configuration by an amendment of this RFC, with the guest
  password generated at build time and stored nowhere; if the agent
  cannot carry the configuration on standard input, the amendment names
  the replacement and adds its scan to `qualify`.
- Which values hold on the real host? The defaults of "Configuration",
  the 90-minute and two-hour figures, how long an unused just-in-time
  configuration stays valid (if shorter than `limits.assignmentSeconds`,
  that default drops below it), and whether a just-in-time runner
  updates itself at job start (if it does, the rebuild-by date of
  REQ-VMR-013 becomes a notice only). Owner: maintainer, at the first
  qualification. Suggested answer: keep the defaults until then, and
  have the session commander amend them from the measurements.
- Which runner group does the repository just-in-time call take? No page
  read states the value for a repository-level runner (S7). Owner:
  implementer. Suggested answer: try the default group's ID at the first
  qualification, read it back from the response and add it to the host
  settings by an amendment of their key table.
- How do the controller's environment tests stay out of `test:e2e` on
  other macOS hosts? The platform-skip helper records an OS and a reason
  (REQ-BLD-080), and these tests must also skip on a Mac without the
  runner account. Owner: implementer; revisit at the first environment
  test commit. Suggested answer: `npm run test:vm-runner-host` sets an
  opt-in variable the tests require, and if the helper cannot record a
  host-level skip, a new requirement extends it first.
- Who is alerted when the image's rebuild-by date nears or a run stalls?
  `status` and the run page hold both, and nothing pushes them. Owner:
  session commander; revisit with the status reader of #478. Suggested
  answer: that reader also reports the VM workflow's latest watch outcome
  and, from a non-secret summary the controller may publish later, the
  `rebuild-due` record.
- At acceptance, how are the security rows checked against T28?
  REQ-SEC-150's threat-table check reads `REQ-SEC` IDs only, so a lost
  T28 mapping of a `REQ-VMR` row fails no check. Owner: session
  commander, in the acceptance amendment. Suggested answer: a new
  `REQ-SEC` requirement extends the check to the `REQ-VMR` IDs T28 names.

## Supplements

- [Test plan](../docs/engineering/rfcs/0043-ephemeral-macos-vm-runners-test-plan.md):
  `TC-0043-01` (verification cases for the 21 requirements).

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
- S14: Workflow syntax for GitHub Actions (`runs-on`, `timeout-minutes`,
  `concurrency`, `run-name`);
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
  `concurrency`, the `test` and `bootstrap` jobs and their zizmor
  ignores); the twin jobs `test-macos` and `bootstrap-macos` arrive with
  #473.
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
  at `c5e9107b` (the `viewsesh-bot` App's ID and key as Actions secrets,
  and the token request each workflow signs).
- S24: `docs/decisions.md`, rows `D2f16-005` to `D2f16-009`, `D2f16-015`
  and `D2f16-018`.
- S25: REST API endpoints for GitHub Actions permissions (get fork PR
  contributor approval permissions for a repository: "Administration"
  repository permissions (read); values up to
  `all_external_contributors`); GitHub Docs;
  <https://docs.github.com/en/rest/actions/permissions?apiVersion=2022-11-28>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S26: Softnet README (what a VM may send, the set-user-ID or
  passwordless-sudo requirement, the `PATH` lookup); openai/softnet on
  GitHub, where `github.com/cirruslabs/softnet` redirects;
  <https://github.com/openai/softnet>; undated; read 2026-12-31 in a real
  browser (Chrome DevTools MCP); archive: none (#225).
- S27: Re-running workflows and jobs (30-day window, original commit and
  ref, no re-run while the workflow is disabled); GitHub Docs;
  <https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
