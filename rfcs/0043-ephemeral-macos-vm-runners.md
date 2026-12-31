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
  - "mission M7a31-002-rfc-round3-revision"
  - "mission M7a31-003-rfc-setup-automation"
  - "mission M7a31-006-rfc-round4-revision"
  - "mission M7a31-007-rfc-473-refresh"
  - "mission M7a31-009-rfc-round5-revision"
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
  M469f-008-rfc-sec-move, M469f-009-rfc-round2-revision,
  M7a31-002-rfc-round3-revision, M7a31-003-rfc-setup-automation,
  M7a31-006-rfc-round4-revision, M7a31-007-rfc-473-refresh and
  M7a31-009-rfc-round5-revision,
  `#474`; `D1062-010`, `D2f16-005` to `009`, `D2f16-013`, `D2f16-015`,
  `D2f16-018` to `020`, `D2f16-024`, `D2f16-025`) states the first
  proposal, target
  v0.0: 24 requirements between `REQ-VMR-001` and `028` (the security
  rules are `REQ-VMR-019` to `026`; `REQ-VMR-028` is the `setup` command
  and the setup guide),
  the Design with one command table, one preflight table, one records
  table, one bring-up list and one setup table, `TC-0043-01` with paired
  negative controls (`REQ-GOV-029`) and sources `S1` to `S29`; RFC-0004
  `T28` is the threat mapping. Just-in-time runner configurations give
  the one-job runner #474 asks for. The text reads against `main` after
  #473 merged as #507 (`D1062-009`), with S16 at that commit. The last
  review round (`D2f16-025`) binds qualification to the hook through
  `qualified.hookSha256`, names the RFC-0008 test-isolation amendment
  the host tests need, keeps addresses out of the `qualify` summary and
  states that merged `setup` code runs before any print.

## Summary

A controller on the maintainer's Mac serves each macOS job of a separate
GitHub Actions workflow from a throwaway virtual machine: it clones a VM
from a pinned image, registers it with GitHub for one job, and destroys
it when the job ends. This RFC specifies the controller, the dedicated
account it runs in, the registration identity, the VM workflow with its
routing and queue watch, the image, and the bring-up and qualification on
the Mac. REQ-VMR-019 to 026 hold the security rules, which
[RFC-0004](0004-threat-model.md) threat T28 maps and which stay in this
RFC after its acceptance (D2f16-018, D2f16-020). VM jobs are best effort
in v0.0: they gate nothing and open no issue.

In scope: the macOS test and bootstrap jobs of `main`, one VM at a time,
on one host. Outside it: release builds, signing and notarization, the
GitHub-hosted jobs and the local macOS check (#473), harness evaluation
(RFC-0004 T26), pull requests, other repositories and a second host.

## Motivation

GitHub-hosted `xcode-27` jobs twice found no runner within 15 minutes in
one `platforms.yml` run (S12), and GitHub's limits page says hosted macOS
jobs can start late under high demand (S13). The goal is a macOS test
result on `main` commits, sampled when pushes arrive faster than one VM
serves them ("Platform facts"), that does not wait on that hosted pool,
from jobs that run away from the maintainer's data. The commander ordered
infrastructure that provisions, wires, runs and decommissions throwaway
macOS runners (D1062-010, #474, S12) and ruled that his Mac hosts the VMs,
with GitHub's own dispatch delivering each job and no inbound connection
to the host (D2f16-009); the qualification probe's listener, which admits
one from the local network, awaits his ruling, and what a guest can reach
on the host is Design, "Network". He chose Tart as the hypervisor, accepted
its licence for internal CI with one VM at a time and no spend
(D2f16-005, D2f16-006), approved a dedicated standard account for the
controller (D2f16-007), approval for all outside contributors with
`main`-only routing (D2f16-008) and a second GitHub App for runner
registration (D2f16-015), and chose a dedicated RFC as the design's home.
He approved Softnet's root-owned install, accepted the guest's reach to
the gateway address as a residual risk, and asked that his own part of
the setup be automated after he authenticates or, where it cannot be,
guided step by step in an HTML page (D2f16-024).
Where the security rows sit is the session commander's ruling, review
after: they live in this RFC while it is Proposed (D2f16-018) and stay
here once it is accepted, RFC-0004 keeping threat T28 and pointing to
them (D2f16-020). S24 names the decision rows.

The users are the maintainer, who operates the host, and the session
commander and agents, who read the VM workflow's results. D717a-017 kept
self-hosted runners away from this public repository; the later order
departs from that reasoning for the VM workflow's macOS jobs only, and
harness evaluation stays as D717a-017 sets it (RFC-0004 T26). The
GitHub-hosted macOS jobs and the local macOS check of #473 (D1062-009,
merged as #507) stay in place beside the VM workflow. Building and
installing wait for the gated steps of Design, "Bring-up and
requalification" and for "Unresolved questions", and no VM runner is
registered before the commander accepts this RFC (step 12 of that list).

## Requirements

IDs lie in REQ-VMR-001 to 099
([reserved ranges](README.md#requirement-id-ranges)); 005, 007, 012 and
018 are unused. The Design holds the tables these rows cite, and each
table is the one place its values live: a row that names a check, a
record, a limit or an exit status means the entry of that table.
REQ-VMR-001 to 017 and 027 hold the controller, the VM workflow, the
image and the qualification; REQ-VMR-019 to 026 hold the security rules
of [RFC-0004](0004-threat-model.md) threat T28; REQ-VMR-028 holds the
`setup` command and the setup guide. Terms:

- **Runner host**: the maintainer's Mac, which hosts the VMs (D2f16-009).
- **Runner account**: the dedicated standard macOS account
  `viewsesh-vmhost` in whose logged-in session the controller runs
  (D2f16-007).
- **VM runner**: a GitHub Actions runner application inside a throwaway
  macOS VM on the runner host, for one job, registered under its VM's
  name.
- **Runner controller**: the repository's tool that provisions, registers,
  watches and destroys VM runners (`npm run vm-runner`).
- **Runner configuration**: the controller workspace's one committed JSON
  file; **host settings**: an untracked JSON file in the controller's
  state directory.
- **Runner image**: the local VM image whose digest the runner
  configuration pins; the digest is the SHA-256 over the names and
  contents of every file of the image's directory, in name order, in the
  byte form Design, "Configuration" states.
- **VM workflow**: `.github/workflows/macos-vm.yml`; a **VM job** is a job
  of it whose `runs-on` is the **VM runner label set** (`self-hosted`,
  `macOS`, `ARM64`, `viewsesh-macos-vm`).
- **Matching job**: a VM job of a VM-workflow run in
  `nobul-tech/viewsesh` whose event is `push`, `schedule` or
  `workflow_dispatch` and whose ref is `refs/heads/main`; the controller
  serves the queued ones.
- **Job lookup**: the controller's reading of GitHub's API for the job a
  VM's runner took, matched by the runner's name (REQ-VMR-026).
- **Destroy**: stop a VM and delete it with its disk; a VM or registration
  that is already gone counts as removed.
- **Sweep**: destroy every VM and remove every runner registration that
  carries the controller's name prefix. A sweep runs only while the lock
  holder serves no job, so everything it finds is a leftover.
- **Refuse**: start no VM and name the failed preflight check, its finding
  and its repair: exit 4 at a command's start and at any point of
  `qualify`, and under a serving `run` a `preflight` record, no VM and a
  recheck every ten minutes.
- **Host receipt**: the file `qualify` writes in the state directory when
  it passes.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-VMR-001 | The runner controller shall be one TypeScript npm workspace under `tools/` whose imports resolve only to `node:` modules and to files inside that workspace, run as `npm run vm-runner -- <command>`; every command except `update`, `status`, `image-pins` and `setup` shall validate the runner configuration and the host settings against the key tables and rules of Design, "Configuration" before it contacts GitHub or the hypervisor, and the configuration check of `tools/repo-check`, inside `npm run check`, shall apply the same tables and rules to the committed runner configuration whenever that file exists; if a file is missing or malformed, lacks a required key, holds a key outside its table or a value outside its key's form, or breaks a rule, then the command shall exit 2, and the check shall fail, naming the file, the JSON pointer and the expected form, and the author shall repair the committed file and rerun `npm run check`, or the maintainer the host settings and rerun `npm run vm-runner -- self-test` (D7141-035, D2f16-006, D40ff-008). [property] | v0.0 |
| REQ-VMR-002 | Each controller command shall run the steps of its row of the command table (Design, "Commands") in that row's order and end with that row's exit status; `run`, `qualify`, `cleanup` and `update` shall hold the host's single lock, whose record appears complete or not at all and whose holder is live while a process with the recorded process ID and start time exists; a lock-taking command shall take over the lock of a holder that is no longer live, a record that cannot be read counting as such a holder, and of several commands that start together exactly one shall get the lock; the controller shall replace its state file atomically and treat every VM of a holder that is no longer live as a leftover, and `run`, `qualify` and `cleanup` shall replace a state file they cannot read with an empty one that holds a `state-reset` record, starting no VM while that record stands; if a lock-taking command starts while the holder is live, or loses the lock to a command that started with it, then it shall exit 3 naming the holder's process ID, command and start time and change nothing, and the maintainer shall stop that process with a termination signal, or let it end, and start the command again; if a `state-reset` record stands, then `status` shall exit 1 naming `cleanup`, and the maintainer shall run `cleanup` as the repairs rule of Design, "Commands" states, `status` exiting 0 being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-003 | When `run` or `qualify` serves a matching job, the controller shall, in this order, sweep and pass preflight (REQ-VMR-008, 014), write to its state file and then clone a VM named with its prefix, the UTC time and an attempt number, set the VM's CPU, memory and disk sizes from the configuration, boot it with the start options of Design, "Lifecycle", wait for the guest to answer, mint the just-in-time configuration under the VM's name and take the first job lookup's run lists (REQ-VMR-026), start the runner application in the guest, wait for that command to exit, destroy the VM and make the final job lookup (REQ-VMR-026), serving one VM at a time (D2f16-006) and recording per step in its log the VM name, step, outcome and duration and, once the job lookup shows which job the runner took, that job's run and job IDs, and no token, configuration or guest output (#474). [example] [environment] | v0.0 |
| REQ-VMR-004 | The controller shall hold every lifecycle within the limits of Design, "Lifecycle", each counted on the host's wall clock with time asleep included; if a step from the clone to the runner's start fails or passes its limit, then the controller shall destroy the VM, remove the registration it created and try again with a new VM, three attempts in all, after which `run` shall write a `provisioning-failure` record naming the step and the last error and start no VM until its next ten-minute recheck, and `qualify` shall exit 1 under REQ-VMR-015; if the job lookup shows, once the assignment limit has passed, that the runner has taken no job, then the controller shall destroy the VM, remove the registration and log an `assignment-timeout` event, keeping the VM and asking again at each poll while the API cannot be read or the lookup has left a listed run's jobs unread since that limit passed, a run read after it concluded counting as read whenever that read was (Design, "Lifecycle"); if the job limit passes from the runner's start, whatever the API shows or fails to show, then the controller shall destroy the VM, remove the registration and log a `job-limit` event with the run and job IDs it knows, which is also the expected end of a job taken late by a runner that was kept past the assignment limit; the maintainer, who reads the record and the events in `status`, shall repair the named step, the retest being that the `provisioning-failure` record clears in `status` once a later runner starts, shall after two `assignment-timeout` events in one day check the image's runner release against REQ-VMR-013 and the App's access with `self-test`, the retest being a later job that a runner takes, and shall tell the session commander of a `job-limit` event, who reads its run and re-runs it when the job was healthy, that re-run's conclusion being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-006 | `run` shall find matching jobs by listing the queued and in-progress runs of the VM workflow on `main` and their queued jobs through GitHub's REST API over outbound HTTPS at the configured interval, and shall open no listening port on the runner host (D2f16-009); after a response that names a retry time it shall wait that long, and after any other error it shall double its wait from the poll interval up to five minutes; if no poll succeeds for the configured outage limit, then it shall write a `github-unreachable` record with the last status, leave a started VM to REQ-VMR-004's limits, start no VM until a poll succeeds and clear the record then, and the maintainer, who reads the record in `status`, shall restore the network or the App's access and confirm in `status` that the record has cleared (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-008 | At the start of `run`, `qualify` and `cleanup` and before every clone, the controller shall sweep, printing each VM and registration it removes, and a `cleanup` whose sweep leaves nothing shall also clear the `job-refused`, `refusal-limit` and `state-reset` records, as the maintainer's acknowledgement; if a removal fails or passes the destroy limit, then the controller shall write a `teardown-failure` record naming the item and the error and start no VM while it stands, `cleanup` exiting 1 with the other records left standing, `qualify` exiting 1 under REQ-VMR-015, and `run` exiting 1 when the sweep ran at its start and otherwise polling on and sweeping again at each ten-minute recheck, and the maintainer shall remove the item with the hypervisor's own command or GitHub's runner settings, after which the next sweep clears the record (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-009 | The VM workflow shall run on `push` to `main`, a nightly schedule and `workflow_dispatch` only, with one concurrency group for its `push` and `schedule` runs and one for each `workflow_dispatch` run, cancelling no run in progress, and shall hold only the jobs of the job table (Design, "VM workflow") with that table's runners, conditions, permissions and timeouts, the steps of `test-macos-vm` and `bootstrap-macos-vm` equal to those of their twins in `platforms.yml` under that section's comparison rule; a VM job's result shall fail no job of another workflow and open no issue, and the GitHub-hosted macOS jobs and the local macOS check (#473) shall keep running beside the VM workflow; if the workflow check (`tools/repo-check`, in `npm run check`) finds another trigger, job, start condition, permission or concurrency setting, a timeout outside the table's rule, or a VM job whose steps differ from its twin's, then it shall fail naming the job and the difference, and the author shall align the workflow and rerun `npm run check` (D2f16-008, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-010 | The `route` job (`npm run ci:vm-runner-route`; `contents: read` only) shall output `true` for `test-macos-vm` or `bootstrap-macos-vm` only when the repository is `nobul-tech/viewsesh`, the ref is `refs/heads/main`, the run carries no `vm_probe` input, an absent input and the empty string both counting as none, repository variable `MACOS_VM_RUNNERS_ENABLED` is `true` and the runner configuration lists the job as qualified for the pinned image, shall output `true` for `vm-probe` only on a `workflow_dispatch` run of `main` in that repository whose `vm_probe` input is one of the trial names of Design, "Qualification" and whose `trial_id` input is eight hexadecimal digits, whatever the variable holds, and shall output `false` otherwise, reading no configuration while the variable is not `true`; a VM job shall start only on `true`; if the variable is `true` and a VM job is not qualified, or the configuration is missing or invalid, then `route` shall output `false` for the job, name it in a warning in the job summary and exit 0, and the session commander shall have an unqualified job qualified (REQ-VMR-015) or set the variable to `false`, and have a missing or invalid configuration repaired by a pull request that passes `npm run check`, the retest being a later `main` run whose `route` summary carries no warning (D40ff-008). [property] [environment] | v0.0 |
| REQ-VMR-011 | While a run of the VM workflow has a routed VM job, its `watch` job (`npm run ci:vm-runner-watch`; `contents: read` and `actions: write`; checkout and Node setup with no dependency install) shall poll the run's jobs and the VM jobs of the VM workflow's other runs in progress every 30 seconds with the backoff of REQ-VMR-006, taking each job's state from the `status` field GitHub's API reports at that poll, write to the job summary at its start the action for a watch that ends with no outcome and later its outcome, and end `served`, exit 0, once every routed VM job has been taken by a runner or has concluded, whatever the jobs' results; if a routed VM job stays queued, counted from the first poll that shows it queued, for a continuous time above the configured queue cap during which no poll shows a VM job of the VM workflow, in this run or another, in progress, then the watch shall record `stalled` with the job and the minutes, request cancellation of its own run and of no other, and exit 1; if GitHub's API fails for ten minutes, then it shall record `watch-error` and exit 1 without cancelling; after either, and after a watch that GitHub ends at its own timeout, the session commander shall read the run, cancelling it by hand unless the watch did, and the maintainer shall run `npm run vm-runner -- status` in the runner account and apply the repair it names, the next run's `served` outcome being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-013 | The runner image shall be built on the runner host by the committed procedure of the controller workspace (Design, "Deployment") from an Apple restore image and a runner application release, shall hold the job-started hook of REQ-VMR-021 and no token, key, repository checkout, transcript or account or password of an upstream template, and shall enter use only through a pull request that records in the runner configuration the keys `image-pins` printed for it (REQ-VMR-027), the runner release published at least 30 days before the build date; if the configuration check (REQ-VMR-001) finds a younger release, then it shall fail naming the release and its eligible date, and the author shall pin an eligible release and rerun `npm run check`; at its start and at its first poll after each UTC midnight `run` shall read the runner application's public release list, count whole UTC days from the publication of the oldest release newer than the image's, hold a `rebuild-due` record naming the rebuild-by date, 63 days after that publication, from day 49 on, and start no VM after that date, GitHub assigning such a runner no job (S6); the maintainer, who reads the record in `status`, shall rebuild the image and have it qualified by that date and, past it, set the routing variable to `false` until he has, the record's clearing in `status` being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-014 | `npm run vm-runner -- self-test` shall run every preflight check of Design, "Preflight checks" that applies to it without changing state, print one line per check and exit 0 when all pass, and `run` and `qualify` shall run their checks at their start and before every clone; if a check fails, then the command shall refuse, naming the check, the finding and the repair of that table, and the maintainer shall apply the repair and rerun `self-test`, or for check 13, which `self-test` does not run, rerun `qualify` or see the `preflight` record clear in `status` under `run`; `npm run vm-runner -- status` shall change no state and print the lock holder or that no `run` is live, the live holder's VM, every leftover, each standing record with its age and repair, the events of the last seven days, each with the action Design, "Records and events" gives it, and the state directory's free space against the log cap, exiting 0 when a live `run` holds the lock, no record stands, no leftover or unreadable state file is found and both files of REQ-VMR-001 are valid, 4 when the host check fails, and 1 otherwise (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-015 | Before a pull request lists a VM job as qualified, `npm run vm-runner -- qualify` shall pass on the runner host for the pinned image, hypervisor and isolation helper, and that pull request shall record its summary under `## Environment evidence` (D65ce-038); `qualify` shall hold the lock, serve only the trial it is waiting for, a `vm-probe` job of a run whose title carries its trial ID and that trial's name, run the checks and trials of Design, "Qualification" in VMs cloned from the pinned image, and on success write the host receipt naming the image digest, the hook SHA-256, the hypervisor release, the helper SHA-256 and the host's macOS major version; if its sweep fails, a `refusal-limit` or `state-reset` record stands at its start, a check or a trial fails, a trial's VM cannot be provisioned in three attempts, a trial's job is not taken by a runner started for it within the trial wait, or a termination signal reaches it, on which it first closes the probe's listener, then destroys its VM, removes its registration and makes the final job lookup when that VM's runner had started (REQ-VMR-026), then `qualify` shall exit 1 naming it and delete the host receipt, so that `run` refuses until a later `qualify` passes, and the maintainer shall repair the cause, rebuild the image when its contents failed, and rerun `qualify` (D2f16-009, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-016 | The controller shall take from a guest only the exit statuses of the commands it starts there and one byte stream of the runner application's output, shall base no decision on that stream, and shall write it, as bytes it neither runs nor posts to GitHub (D7141-029), to a file it names itself in a per-job directory under its state directory, created owner-only and opened for exclusive creation without following links, cutting it at the configured per-job cap; at its start and once a day `run` shall delete captured files and controller log files whose modification time is more than 30 days old, naming each in its log; if the stream passes the cap or the file cannot be created or written for lack of space or permission, then the controller shall stop writing, log a `log-capture` event with the VM name and reason and let the job run to its own end, and the maintainer, who sees free space against the cap in `status`, shall free space or raise the cap by pull request and confirm the free space in `status`; if the destination already exists or is a link, which only another writer inside the owner-only state directory can cause, then the controller shall write nothing to it, log the same event with that reason and let the job run to its own end, and the maintainer shall switch off as Design, "Switching off and removal" states for code that may have left a VM, remove the entry and switch on again by requalification (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-017 | The runner account shall hold its own clone of the public repository, fetched anonymously, and `npm run vm-runner -- update` shall be the one way the files the controller starts from change there: holding the lock, it shall restore every tracked file that differs from the checked-out commit and remove every untracked file of the controller workspace, printing each path, fetch `origin/main`, print the commits since the checked-out commit and the path and diff of every changed file of the start set (Design, "Deployment"), and move the checkout to `origin/main` only after the maintainer confirms and only when that commit's runner configuration is valid under that commit's own key tables and rules; if the fetch fails, the maintainer declines or gives no answer within ten minutes, or the target configuration is invalid, then `update` shall exit 1 naming the cause and leave the checkout at its commit, and the maintainer shall read the printed changes, have an invalid configuration corrected by pull request, and run `update` again; if the move fails or is interrupted, a termination signal included, then `update` shall exit 1 naming the move, preflight check 7 shall make `run`, `qualify` and `self-test` refuse while a file of the start set differs from the checked-out commit, and the maintainer shall run `update` again, which restores the checkout first, `self-test` passing check 7 being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-019 | While this repository uses self-hosted macOS runners, each runner application shall run only inside a VM that the runner controller cloned for one job from the runner image, and no runner application shall be registered from or run on the runner host itself (D2f16-009); when a VM runner's command exits, whatever its job's result, or its lifecycle ends under REQ-VMR-004, the controller shall destroy that VM and remove its registration before it clones another, so no VM, disk or runner registration serves a second job; if the stop or the delete fails or passes the destroy limit, then REQ-VMR-008's `teardown-failure` rule shall apply, with its owner, action and retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-020 | The runner controller shall register each VM runner with a repository just-in-time runner configuration minted for that one VM and at most one job, through installation tokens of the `viewsesh-runner` App that it mints on the runner host for this repository alone, one limited to `actions: read` for polling and the job lookup and one limited to `administration: write` for the configuration, runner-list, removal and settings-read calls, each checked in preflight (check 8) to carry nothing beyond the asked permission and read-only metadata (D2f16-015); the App's private key shall exist only in the runner account, where bring-up step 7 places it, and never as a GitHub secret, the key and every installation token shall stay outside every VM, runner image, log and tracked file (D2f16-019), and a just-in-time configuration, the one credential a VM receives, shall reach only the VM it was minted for, through the controller's command to that guest and through no host file or process argument; if a controller test finds a key, a token or another VM's configuration in a log, a host file, a process argument or a guest command, then the test shall fail naming the location without the value, and the author shall remove the leak and rerun `npm run check`; if `qualify`'s image-contents check finds the key, a token or another VM's configuration in a guest, an image or a log, then `qualify` shall exit 1 under REQ-VMR-015 naming the location without the value, and the maintainer shall replace and revoke the App's key, rebuild the image when it held the value, and rerun `qualify` before `run` starts again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-021 | The runner controller shall mint a just-in-time configuration only for a matching job, and the runner image's job-started hook shall exit non-zero, before any step of the job runs, for every job whose repository is not `nobul-tech/viewsesh`, whose event is not `push`, `schedule` or `workflow_dispatch`, whose ref is not `refs/heads/main` or whose workflow is not `macos-vm.yml` of `main`, and for every job while the refusal marker file that only `qualify` creates, in its Hook script check and in its `hook` trial, exists in the guest, so no pull-request or fork event runs on a VM runner (D2f16-008; RFC-0004 REQ-SEC-160, 161); if the job lookup (REQ-VMR-026) shows that a VM runner took a job that is not a matching job, then the controller shall destroy the VM at once when it still runs, write a `job-refused` record whose run ID, event and ref come from that API under the character rule of Design, "Records and events", and keep serving under `run`, a `qualify` trial failing under REQ-VMR-015, and after the configured number of such records within 60 minutes it shall write a `refusal-limit` record and start no VM; the maintainer, to whom `status` then exits 1, shall tell the session commander, who shall open an issue naming the run and within seven days of the record's time shall, for a run from a pull request or fork, cancel its queued jobs and review its author and workflow change, and for a route found on `main`, remove it by a fix-forward pull request that passes REQ-VMR-022's check; after either, the maintainer shall stop `run`, clear the records with `cleanup` and start `run` again, `status` exiting 0 being the retest (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-022 | Across `.github/workflows/`, a job shall request a self-hosted runner only as a VM job of `macos-vm.yml`, whose `runs-on` is the literal VM runner label set, in a workflow whose triggers are exactly `push` to `main`, `schedule` and `workflow_dispatch`, holding `contents: read` only, no `id-token: write` and no secret (no `secrets.` reference in the job or in workflow-level `env:`, and no `secrets: inherit`); every `runs-on` shall be a literal, a `labels:` list of literals or a `matrix` key that resolves to literals, with no `group:`, no job shall call a reusable workflow of another repository, and `actions: write` shall appear only on that workflow's `watch` job; if the workflow check (`tools/repo-check`, in `npm run check`) finds the label `self-hosted` or `viewsesh-macos-vm` anywhere else, a VM job with another label set, a `runs-on` it cannot resolve to literals or one that names a `group:`, a job-level `uses:` that names another repository, another trigger (`pull_request`, `pull_request_target`, `workflow_run` and `issue_comment` included), a secret, a wider permission or a second `actions: write`, then it shall fail naming the file, job and field, and the author shall remove it and rerun `npm run check` (RFC-0004 REQ-SEC-160, 161; D2f16-008, D40ff-008). [example] | v0.0 |
| REQ-VMR-023 | Apart from the `setup` steps that the setup table (Design, "Setup") assigns to the maintainer's own account (REQ-VMR-028), the runner controller shall run only as the runner account, a standard account outside the administrator group that can neither list nor traverse the maintainer's home directory or the transcript and corpus roots its host settings list, access-control lists included, holds no code-signing identity, and is separate from the maintainer's account and from the account of the local macOS check (#473), neither of which shall be able to read its home, keychain or state directory (D2f16-007); it shall start each VM with the start options of Design, "Lifecycle", which share or mount no host directory and pass through no clipboard, sound, USB or other host device, shall copy or forward into a guest no host keychain item, SSH agent, signing or notarization credential (D7141-153, D7141-156), update-manifest key, transcript or corpus file and no GitHub credential other than that VM's just-in-time configuration, and shall reach a guest only through commands it starts there from the host; if preflight, run as the runner account, finds another current user, membership of the administrator group, a protected path that it can list or traverse or that does not exist, a code-signing identity, or a home or state directory another account can read, then the controller shall refuse, and the maintainer shall correct the account, path or permission and rerun `npm run vm-runner -- self-test` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-024 | The runner controller shall start each VM only behind the isolation helper of Design, "Network", so that a guest reaches globally routable IPv4 addresses and the virtual network's gateway address, and reaches no other address in `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10`, `fc00::/7` or `fe80::/10` and no address of the runner host in those ranges other than that gateway, its IPv6 link-local and unique-local addresses included, while a globally routable address of the host lies outside this rule, `qualify` listing it `untested` (RFC-0004 T28); if preflight finds the helper missing from its path, not owned by root, writable by the runner account or different from its pinned SHA-256, then the controller shall refuse; if `qualify`'s network probe shows a guest connection to a target, other than the gateway, that its positive control proved reachable, or finds no host address it could test, then `qualify` shall fail under REQ-VMR-015 naming the target or the missing test; after a refusal the maintainer shall have the pinned helper installed again in its root-owned path, a step he authenticates, and rerun `self-test`, and after a failed probe he shall do the same when the install was at fault and rerun `qualify`, and when the pinned helper itself admits the target he shall leave the runners off and tell the work owner, who raises the roadblock RFI of D2f16-005; if `qualify`'s summary lists a port that answered the guest at the gateway address, which fails no check, then the maintainer shall close that host service or bind it to loopback and rerun `qualify`, a summary without the port being the retest, and if the next summary still lists the port, then the work owner shall hold the bring-up or the requalification at step 13 with `run` stopped, raise an RFI naming the port, and resume after the fix or the commander's ruling (D2f16-024, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-025 | Before the first VM job runs, the repository's setting for pull-request workflows from forks shall require approval for all outside contributors, held there by the repository settings tool (#486, D2f16-008), and the controller shall read the setting with its administration token in preflight (check 9), so at the start of `run`, `qualify` and `self-test` and before every clone; if the setting is lower or cannot be read, then the controller shall refuse, naming the setting and the value found, and the maintainer shall tell the session commander, who restores the setting with `npm run repo:settings` before the maintainer reruns `npm run vm-runner -- self-test` (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-026 | When it has minted a VM's just-in-time configuration, before it starts that VM's runner, then at every poll while the runner runs, and once more after the runner command exits, or a termination signal ends the lifecycle, and the VM is destroyed, before the next clone, the runner controller shall look up the job that runner took by listing through GitHub's REST API, with its read token and within the request bound of Design, "Lifecycle", the repository's runs of every workflow, event and branch that are queued or in progress at that lookup, that an earlier lookup since the mint showed so, the first one included, or that were created since the mint, and, at every lookup but the first, which takes the run lists alone, their jobs, and taking the job whose runner name equals the VM's name, and shall count that job as a matching job only when the API reports the repository, workflow file, event and branch of one; it shall repeat the final lookup at the poll interval for at most the configured lookup limit; if within that limit the final lookup cannot read the API, leaves the jobs of a listed run unread, or finds no job for a runner whose command exited, or was ended by a signal, without an `assignment-timeout` or a `job-limit`, then the controller shall log a `lookup-missed` event with the VM name and the reason and go on as its command's row states; if `run`, `qualify` or `cleanup` starts and the state file names a VM of a holder that is no longer live, then it shall log a `lookup-missed` event with that name and the reason "holder ended" before its sweep; after either, the maintainer, who reads the event in `status`, shall tell the session commander, who reads the repository's runs of that time for a job on a runner of that name and treats a job that is not a matching job as REQ-VMR-021's `job-refused` follow-up, and after two such events in one day shall also check the image's runner release against REQ-VMR-013 and the App's access with `self-test`, the retest being a later lifecycle whose log carries its job's run and job IDs (D2f16-008, D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-027 | `npm run vm-runner -- image-pins` shall change no state, read the local image and the restore image, runner archive, hook and helper files that its arguments name, the hypervisor's and the helper's reported releases and the runner release's publication date given to it, and print the `image`, `hypervisor` and `isolation` keys of the runner configuration (Design, "Configuration") with the image digest, the files' SHA-256 values and the current UTC date as the build date; if an input is missing or unreadable, or the runner release was published fewer than 30 days before that date, then it shall print no key and exit 1 naming the input, or the release and its eligible date, and the maintainer shall supply the input, or rebuild from an eligible release, and run it again (D40ff-008). [example] [environment] | v0.0 |
| REQ-VMR-028 | `npm run vm-runner -- setup <step>` shall carry out the maintainer's part of a bring-up step as its row of the setup table (Design, "Setup") states: it shall run only on the runner host, in the account that row names and from a checkout that passes that section's checkout check, print every command of the step before it runs one, run them only after the maintainer confirms, a part that is already in place counting as done, gain administrator rights only through the operating system's own authentication prompt and invalidate any authorization that prompt cached before it exits, read or store no password, key or token, take no lock, write no record, and end with that row's observation, exiting 0 when it holds, and with `--print` it shall print the commands and run none; the setup guide, one static HTML file at `docs/engineering/vm-runner-setup.html` that holds no script and loads no resource from the network, shall hold one section for every bring-up step whose owner is the maintainer, giving for each setup step the commands that step prints and for every other part what he does by hand and what he then sees; if the host or the current account is not the row's, then `setup` shall exit 4 naming the account to use and run nothing, and the maintainer shall run it there, its exit 0 being the retest; if the checkout fails the checkout check, then `setup` shall exit 4 naming the failed part and run nothing, and the maintainer shall make a fresh clone, in the runner account run `update`, or restore the network when the head of `main` could not be read, and run the step again, its exit 0 being the retest; if he declines or gives no answer within ten minutes, a command fails or the observation does not hold, then `setup` shall exit 1 naming the command or the observation, what it has already changed and the guide's section, and the maintainer shall finish the step from that section and run the setup step again, its exit 0 being the retest, `trials` being run again with the trial ID of a new `qualify`; if the guide check (`tools/repo-check`, in `npm run check`) finds one of the `setup` command and the guide without the other, a setup step or a bring-up step of the maintainer's without a section, a section whose commands differ from the ones the step prints, or an element, attribute, link target or style rule outside the guide's allow-list (Design, "Setup"), a script and anything that loads a resource from a network address included, then it shall fail naming the section and the finding, and the author shall align the guide and rerun `npm run check`; if a bring-up step asks the maintainer for more than his authentication and the values its guide section names, and neither a setup step nor that section covers what is asked, then the work owner shall stop the bring-up, raise an RFI naming the step, and resume once the command or the guide covers it, shown by a passing guide check, or the commander has ruled (D2f16-024, D40ff-008). [example] [environment] | v0.0 |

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
  as a public preview, says runners update themselves by default, and
  requires a runner whose automatic updates are off to move to a newer
  release "within 63 days" of its becoming available, after which "the
  GitHub Actions service will not assign jobs to it" (S6).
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
  `all_external_contributors` (S25); listing a repository's runs and
  their jobs, with the name of the runner that took each job, needs
  Actions read (S9, S19); cancelling a run and creating a dispatch event
  need Actions write (S9). Installation tokens expire after one hour and
  can be narrowed to named repositories and permissions (S10). GitHub
  removes a just-in-time runner after its job, and one that never ran a
  job (S11).
- Repository "Administration" write also creates deploy keys, write access
  included (S22), so RFC-0004 T28 treats the registration key as a broad
  credential. GitHub hands out an App's private key once, as a file: "You
  will see a private key in PEM format downloaded to your computer" (S28).
- GitHub's settings can require approval for workflows from all outside
  contributors, and the same page warns that with self-hosted runners
  user-controlled workflow code "will execute automatically" (S17); hence
  both the setting (D2f16-008, REQ-VMR-025) and the guards of REQ-VMR-021
  and 022.

### Parts

| Part | Where it runs | Holds |
| --- | --- | --- |
| Runner controller, `npm run vm-runner` (a workspace under `tools/`, D7141-035) | The runner host, in the `viewsesh-vmhost` session | The `viewsesh-runner` App's key, short-lived tokens, the lock, the state file, the host receipt, its log and captured output |
| The `setup` steps of the maintainer's account ("Setup") | The runner host, in the maintainer's own account, from a fresh anonymous clone of the public repository | No key, token, lock or record |
| Setup guide, `docs/engineering/vm-runner-setup.html` | The repository; opened from a checkout | The maintainer's steps; no script and no network resource |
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
own and from the account under which the local macOS check of #473 runs
(D2f16-013):
the check account holds no credential and runs unattended code from `main`
outside any VM, so it gets no access to the runner account's home, which
is owner-only and holds the keychain and the state directory (check 3),
and the runner account gets none to the maintainer's home or the check
account's files (REQ-VMR-023). Where the hypervisor keeps its image and
VM store and its control sockets is recorded at its trial (bring-up
step 4); the design expects them inside the runner account's home, and a
store or socket found outside it is moved inside or added to check 3 by
an amendment before the controller lands. No credential of the
maintainer enters the runner account: the controller reads GitHub only
through the App's tokens, no GitHub session is opened in that account,
and the maintainer dispatches qualification trials from his own session.

The maintainer starts `run` and `qualify` from a terminal inside the
runner account's own desktop session, which he reaches by fast user
switching and leaves logged in behind his own. A shell reached through
`su`, `sudo -u` or `ssh` passes check 1 and has no unlocked login
keychain, so a VM boot from it fails as a provisioning failure. Whether
VMs keep booting while that session is in the background is measured at
the first qualification ("Unresolved questions").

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
read-only one for polling and the job lookup and an administration one
only for the configuration, runner-list, removal and settings-read calls,
and passes neither into a VM (REQ-VMR-020). The rule that no token enters
a VM covers the App's installation tokens and its private key; the
one-job runner configuration GitHub issues for a job is what a VM
receives (D2f16-019). A token response may list the read-only metadata
permission every App carries beside the one asked; anything more fails
preflight. The maintainer's own `gh` dispatches and cancels the
qualification trials, so the App needs no Actions write (S9).

The key's way into the keychain (bring-up step 7): GitHub delivers the
key as a file the browser downloads (S28), so for the length of that step
one file copy exists outside the keychain. The maintainer generates the
key in his own browser session, in his own account, with folder syncing
off for the download folder; moves the file, with a privileged move he
authenticates, into the runner account's home as a file only that account
can read; in the runner account stores it in the login keychain under
`keychainItem` with a command that takes the file's path or reads
standard input, so the key is in no process argument or shell history;
and deletes the file and empties the trash in both accounts. He notes
the downloaded file's name, which the move keeps. These parts stay by
hand, by the guide, because the commander ruled that the maintainer
creates the App and installs the key himself (D2f16-015), so `setup`
handles no key. Step 9
searches both homes and their trash for an entry of that name; the
search compares names only and opens no file, so it reads no other key
he holds. If the file is found he deletes it; if a copy could have been
read by another account or reached a synced folder, he generates a new
key, deletes the old one in the App's settings and repeats the step. A
copy under another name, or one a backup or local snapshot took while
the file sat in the download folder (unverified), is outside that
search; RFC-0004 T28 records it with its owner and trigger.

### Configuration

Every "configured" value in a row is a key of the first table. A key
outside its table is invalid, and a key whose default is "none", like
every host-settings key, is required (REQ-VMR-001).

Runner configuration (committed; it first enters the repository with the
pin pull request of "Bring-up and requalification", step 11):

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
| `limits.assignmentSeconds`, `pollSeconds`, `lookupSeconds` | integers | 120, 15, 60 |
| `limits.jobLimitMinutes`, `outageMinutes`, `queueCapMinutes` | integers | 45, 15, 40 |
| `limits.refusals` | `job-refused` records within 60 minutes before minting stops | 3 |
| `limits.logCapMb`, `minFreeGb` | per-job output cap; free space needed before a clone | 50, 100 |
| `qualified.imageSha256`, `qualified.hookSha256`, `qualified.jobs` | image digest and hook SHA-256 of the qualified image, each the empty string while no image has qualified; VM job names | the empty string, twice; no jobs |

Forms, for both tables:

- An integer is a JSON integer of at least 1.
- A SHA-256 or an image digest is 64 lowercase hexadecimal digits. The
  image digest is the SHA-256 over this byte sequence, for each regular
  file under the image's directory in ascending byte order of its path
  relative to that directory: the path in UTF-8 with `/` separators, one
  zero byte, the file's length in bytes as decimal digits, one zero
  byte, and the file's bytes. Subdirectories are walked. A symbolic link, or
  an entry that is neither a regular file nor a directory, makes the
  digest fail to compute, which fails check 5.
- A date is a UTC calendar date written `YYYY-MM-DD`.
- A version is digits in groups joined by `.`, as in `2.330.0`; a
  restore build and an image name are 1 to 64 letters, digits, `.`, `_`
  and `-`.
- `qualified.jobs` is a list, without repeats, of `test-macos-vm` and
  `bootstrap-macos-vm`.
- A megabyte is 1,048,576 bytes and a gigabyte 1,024 megabytes.

Host settings (untracked; `setup host` writes them from the values the
maintainer enters, or he writes them by hand from the guide). `setup
host` writes the file aside in the state directory and renames it into
place, so a reader finds the earlier file or the new one whole. Every
command that reads these files reads each once, at its start, and works
from those values
until it exits; a serving `run` therefore takes changed host settings
only when it is started again:

| Key | Form |
| --- | --- |
| `appId`, `installationId` | integers |
| `keychainItem` | name of the keychain item that holds the App's key |
| `isolationPath` | absolute path of the isolation helper's binary |
| `protected.maintainerHome` | absolute path |
| `protected.transcriptRoots`, `protected.corpusRoots` | lists of absolute paths, at least one each |

Rules, checked with the forms:

1. Timing: 30 + `destroySeconds` + `lookupSeconds` + `pollSeconds` +
   300 + 3 × (the seven per-attempt limits) + `assignmentSeconds` stays
   below `queueCapMinutes` × 60 (30 + 60 + 60 + 15 + 300 + 3 × 540 + 120
   = 2,205 against 2,400 seconds with the defaults; the 30 is the
   watch's own poll interval, since its last poll that saw the earlier
   job in progress can lie that far back), so a job that waits through
   the destroy and the final lookup of the lifecycle before it, one
   five-minute poll backoff, one cycle of three provisioning attempts
   and one assignment wait is not reported `stalled`. A job that also
   waits through a second cycle or a second assignment wait can pass the
   cap; `stalled` is then the report of a host that is not serving,
   which is what the watch is for.
2. Job limit: `jobLimitMinutes` × 60 exceeds 1,800 + `assignmentSeconds`,
   so a job that its runner takes within the assignment limit is ended by
   GitHub's own timeout (30 minutes at most, "VM workflow") before the
   controller's limit. A job taken later, by a runner the controller kept
   past that limit while the API could not be read or listed runs were
   unread ("Lifecycle"), can be ended by the job limit while healthy;
   its `job-limit` event is the expected outcome (REQ-VMR-004).
3. Space: `minFreeGb` is at least `vm.diskGb` plus `logCapMb` rounded up
   to a whole gigabyte.
4. Qualification: `qualified.jobs` is empty unless `qualified.imageSha256`
   equals `image.sha256`, `qualified.hookSha256` equals
   `image.hookSha256`, and `image.hookSha256` equals the SHA-256 of
   the job-started hook file committed in the controller workspace. A
   pull request that changes the hook, with or without `image.hookSha256`,
   therefore fails the configuration check unless it empties
   `qualified.jobs`: the two `qualified` hashes are what the last
   qualification proved, and only the evidence pull request (step 15)
   changes them. The image is rebuilt and requalified before a
   job is listed again ("Bring-up and requalification").
5. Runner age: `image.runnerPublished` lies at least 30 days before
   `image.builtOn` (REQ-VMR-013). This takes the 30-day age of RFC-0004
   REQ-SEC-199 and declines its security-fix exception: when a runner
   release must be replaced sooner, routing stays off until its successor
   is eligible.

The defaults are starting values. The 45-minute job limit follows from
rule 2 and the 40-minute queue cap from rule 1; the 49-day notice is the
63-day rule less two weeks; the step limits, the lookup limit, the
ten requests of one lookup, the 300 seconds of the gateway scan, the
ten-minute recheck, the 60-minute refusal window and the seven-day
follow-up are round figures. The first qualification measures them
("Unresolved questions").

### Commands

REQ-VMR-002. This table is the one source of what each command does, in
what order, and how it ends; the rows above and the test plan cite it. A
number in brackets after a step is the exit status when that step fails.

Exit statuses, the same for every command:

| Exit | Meaning |
| --- | --- |
| 0 | The command did its work |
| 1 | The command's own work failed; the output names what |
| 2 | The runner configuration or the host settings are invalid (REQ-VMR-001) |
| 3 | A live process holds the lock (REQ-VMR-002) |
| 4 | Refused: a preflight check failed (REQ-VMR-014), the host check included, or `setup`'s host and account check or its checkout check (REQ-VMR-028) |

| Command | Lock | Steps, in order | Exit 0 | Exit 1 |
| --- | --- | --- | --- | --- |
| `run` | holds | Host check (4); both files valid (2); lock (3); sweep (1); preflight (4); then serve until a termination signal: poll, and for each matching job sweep, preflight, the lifecycle and the final job lookup | After a signal, once it has taken no new job, destroyed its VM, removed its registration and, when that VM's runner had started, made the final job lookup | The sweep at its start failed, or the teardown after a signal failed. While serving, every other failure writes its record or event ("Records and events") and `run` polls on |
| `qualify` | holds | Host check (4); both files valid (2); lock (3); sweep (1); no `refusal-limit` or `state-reset` record stands (1); preflight (4); then "Qualification", with sweep and preflight before every clone | Every check and trial passed; receipt written | The sweep failed, a `refusal-limit` or `state-reset` record stood, a check or a trial failed, a trial's VM could not be provisioned in three attempts, a trial was not taken within the trial wait, or a termination signal arrived; receipt deleted |
| `cleanup` | holds | Host check (4); both files valid (2); lock (3); sweep (1); clear `job-refused`, `refusal-limit` and `state-reset` | Nothing is left and the three records are cleared | A removal failed (`teardown-failure`); the three records stay |
| `update` | holds | Host check (4); lock (3); restore tracked files that differ from the checked-out commit and remove untracked files of the controller workspace; fetch; print; confirm; validate the target's configuration by the target's own tables; move | Moved, or already current | The fetch failed, the maintainer declined or gave no answer within ten minutes, the target's configuration is invalid, or the move failed or was interrupted |
| `status` | none | Host check (4); read and print | A live `run` holds the lock, no record stands, no leftover or unreadable state file is found and both files of REQ-VMR-001 are valid | Otherwise |
| `self-test` | none | Host check (4); both files valid (2); the preflight checks that apply to it | All pass | Never; a failed check is exit 4 |
| `image-pins` | none | Host check (4); read the image and the inputs; print the keys | The keys are printed | An input is missing or unreadable, or the runner release is younger than 30 days |
| `setup <step>` | none | The host and account check of the step's row of "Setup" and that section's checkout check (4); print the step's commands; confirm; run them, a part already in place counting as done; invalidate any cached administrator authorization; the row's observation. With `--print`: the same checks (4), then print the commands | The observation holds; with `--print`, the commands are printed | The maintainer declined or gave no answer within ten minutes, a command failed, or the observation does not hold |

- The host check is preflight check 1. Every command but `setup` runs it
  first and, when it fails, exits 4 naming the check, the finding and
  the repair, and does nothing else. `setup` runs in its place the check
  of its step's row of "Setup": the host half of check 1 and the account
  that row names, then the checkout check, with the same exit 4.
  `cleanup`, `update`, `status`,
  `image-pins` and `setup` run no other preflight check; the "Not run
  by" column of "Preflight checks" says which checks `run`, `qualify`
  and `self-test` leave out.
- `setup` runs no exit-2 gate over the files of REQ-VMR-001, reads no
  state file and writes no record or event, so it never exits 2 or 3.
  Its `host` step writes the host settings and ends by checking them
  against their key table, a failure there being exit 1; no other step
  writes a file of the controller.
- `qualify`'s exits: every exit 1 deletes the receipt; exits 2, 3 and 4
  leave it as it was, a failed preflight check at any point being exit 4.
  `qualify` writes the `teardown-failure`, `job-refused`, `refusal-limit`
  and `state-reset` records and every event; its other failures end the
  command and write no record. At its start it drops a `preflight`,
  `provisioning-failure` or `github-unreachable` record an earlier `run`
  left, since those describe a serving `run` and `qualify` makes its own
  checks.
- Termination signals. `run` takes no new job, destroys its VM, removes
  its registration and, when that VM's runner had started, makes the
  final job lookup before it exits, so the lifecycle it cut short still
  ends with its job's IDs, a `job-refused` record or a `lookup-missed`
  event (REQ-VMR-026). A planned stop while the runner waits for a job
  therefore logs `lookup-missed` with the reason "no job found", which
  is kept on purpose: the runner may have taken a job in that window,
  and the event's relay is how that is checked. `qualify` first closes
  the probe's listener, so
  that a signal never keeps it open past its 120 seconds, then destroys
  its VM, removes its registration, makes the same final lookup when
  that VM's runner had started, deletes the receipt and exits 1, so an
  interrupted rerun never leaves an earlier receipt standing;
  when its teardown fails it also writes `teardown-failure`. `update`
  interrupted during its move exits 1, and check 7 refuses until a
  later `update` has restored the checkout; `update` deletes at its
  start an export directory an interrupted run left in the state
  directory, and `setup host` a host-settings file left aside.
  `cleanup`, between two removals, exits 1 with the three records left
  standing. The other commands change nothing a signal could leave half
  done, `setup` reporting what it had changed as its exit 1 does.
- The lock. Its record is written aside and put in place by an exclusive
  create, so it appears complete or not at all, and a dead holder's
  record is replaced by a step only one command can win; the others exit
  3 naming the winner. A record that cannot be read counts as a dead
  holder's. After a takeover `run`, `qualify` and `cleanup` sweep what
  the dead holder left; `update` leaves it to the next of them. A
  holder takes its VM's name out of the state file only when that
  lifecycle's final job lookup has ended, or, when the runner never
  started, after the destroy. When `run`, `qualify` or `cleanup` starts
  and the state file names a VM of a holder that is no longer live, it
  logs a `lookup-missed` event with that name and the reason "holder
  ended" before its sweep, because that VM's runner may have taken a
  job that no lookup followed (REQ-VMR-026), and takes that name out of
  the state file once its sweep has removed the VM, so the event is
  logged once, or once more at each later start while a failed sweep
  leaves the VM and its name in place. This holds whether the
  command took the lock over itself or an `update` did so before it,
  and it also fires for a holder that died before its runner started,
  where no job can have been taken.
- The state file. `run`, `qualify` and `cleanup` replace a state file
  they cannot read with an empty one that holds a `state-reset` record,
  because `refusal-limit` and `job-refused` records may have been lost
  with it: `run` then serves no VM, `qualify` exits 1 and `cleanup`
  clears it. `update` does not read the state file. `status` and
  `self-test` report an unreadable state file as a leftover and leave it.
- `status` and `self-test` hold no lock and change nothing. They judge a
  prefixed VM or registration against the state file of a live holder:
  the live holder's VM is no finding; anything else is a leftover. The
  holder writes a VM's name to the state file before it clones it, and
  the two commands read the state file, list the VMs and registrations,
  and read the state file again, so a VM named in either reading counts
  as the live holder's. When no live `run` holds the lock, `status` says
  so and prints the command that starts it.
- Repairs under a serving `run`: a repair that names `cleanup`, `update`
  or `qualify` means stop `run` with a termination signal, run the
  command, and start `run` again. A repair that names no command
  (removing a VM with the hypervisor's own command, restoring a setting)
  needs no stop: `run` picks it up at its next ten-minute recheck.

### Lifecycle

REQ-VMR-003, 004, 019, 026. One VM at a time; every limit is host
wall-clock time with sleep included.

| Step | Limit | On failure or limit |
| --- | --- | --- |
| Sweep and preflight | each removal `destroySeconds`; the checks together `preflightSeconds` (check 13) | A failed removal: `teardown-failure`. A failed check: refuse |
| Write the VM's name to the state file, clone, set sizes | `cloneSeconds` | Destroy, new attempt |
| Boot | `bootSeconds` | Destroy, new attempt |
| Guest answers | `guestAnswerSeconds` | Destroy, new attempt |
| Mint the just-in-time configuration under the VM's name, then take the first job lookup's run lists | `registerSeconds` for both | Destroy, remove any registration, new attempt |
| Start the runner application | `runnerStartSeconds` | Destroy, remove registration, new attempt |
| Wait for a job, with the job lookup at each poll | `assignmentSeconds` from the runner's start | The lookup shows no job taken, every listed run's jobs read since the limit passed, a run read after it concluded counting as read whenever that read was: destroy, remove registration, `assignment-timeout`. API unreadable, or a listed run's jobs still unread: keep the VM, ask again at each poll |
| Wait for the runner command to exit, with the job lookup at each poll | `jobLimitMinutes` from the runner's start, with or without the API | Destroy, remove registration, `job-limit`. The lookup shows a job that is not a matching job: destroy at once, `job-refused` |
| Destroy, remove registration | `destroySeconds` | `teardown-failure` |
| Final job lookup | `lookupSeconds` | `lookup-missed`; the controller serves on |

- After three failed attempts under `run`: `provisioning-failure`, then a
  new cycle of three at each ten-minute recheck; the record counts the
  cycles. Under `qualify` three failed attempts end the command
  (REQ-VMR-015). The attempts and the recheck are the controller
  trying again, each after the destroy and deregistration D1062-010
  asks for; that decision's "repairs it and reruns before relying on
  the runner again" is the maintainer's part, met by the record's
  repair and its retest (REQ-VMR-004), and nothing relies on a VM
  runner meanwhile, VM jobs being best effort.
- The image digest is checked in preflight before every clone (check 5),
  so a changed image is a refusal and never a failed attempt.
- A just-in-time runner exits when its one job ends, so the end of the
  runner command, an exit status of a command the controller started, is
  the signal that the job is over; the controller needs no API answer to
  end a lifecycle. The final job lookup follows the destroy. It is how
  the controller learns which job the runner took when the job began and
  ended between two polls, as a job the hook refuses does.
- The job lookup lists the repository's runs of any workflow, event or
  branch that are queued or in progress, keeps those an earlier lookup
  since the mint listed, adds every run created since the mint, and
  reads their jobs for one whose runner name is the VM's name (S9, S19).
  The first lookup is part of the mint step: right after the mint and
  before the runner starts it lists the queued and in-progress runs and
  keeps their IDs, reading no job, since no job can carry the runner's
  name yet. A run that was queued before the mint is therefore in the
  set even when its job is refused by the hook and the run concludes
  before the first poll, and a run created between the mint and that
  listing is in the set as one created since the mint. If the listing
  fails, a rate-limit answer included, the mint step fails like any
  other (destroy, remove the registration, new attempt); the rate-limit
  rule of the request bound below governs poll lookups and the final
  lookup only.
  A job counts as a matching job when the API reports this repository,
  the VM workflow's file, a `push`, `schedule` or `workflow_dispatch`
  event and the branch `main`. Any other job found
  writes `job-refused` (REQ-VMR-021). The API fields decide; nothing a
  job prints or does in its guest can create or prevent the record. A
  re-run, requested after the mint, of an older run whose job
  starts and ends between two polls is in no list; its lifecycle ends
  with a `lookup-missed` event.
- The lookup's request bound: one lookup makes at most ten API requests,
  the run lists first (100 runs a page) and then job reads, taking the
  runs it has waited longest to read first. It reads the jobs of a run
  that has concluded once and never again, reads a run still in
  progress again at later lookups, and stops reading other runs once it
  has found the runner's job. Runs it could not reach wait for the next
  lookup. A poll lookup shows that the runner has taken no job only
  when, after the assignment limit has passed, it has read the jobs of
  every listed run, a run read after it concluded counting as read;
  while a listed run's jobs are still unread the VM is kept and the
  lookup asks again at the next poll, as for an unreadable API. The
  final lookup is complete once it has found the job or has
  read every listed run's jobs after the destroy, a run read after it
  concluded counting as read; if a listed run is still unread when the
  lookup limit ends, the lifecycle ends with `lookup-missed` and the
  reason "runs unread". At
  the default poll interval that is at most 240 poll lookups and 2,400
  of their requests an hour, beside the one first lookup of each mint
  and the repeats of a final lookup, against the 5,000 an hour of an App
  installation's tokens (S29), which the read and administration tokens
  share and which leaves the rest to discovery polling and the mint,
  runner-list, removal and settings calls. A rate-limit answer to a
  poll lookup or to the final lookup is an unreadable API: REQ-VMR-006's
  backoff applies, the VM is kept and the lookup asks again; at the
  first lookup it fails the mint step, as stated above.
- Start options: the controller builds every start from one fixed list,
  which a configuration key cannot extend: no window, Softnet networking
  with no allow or expose rule, sound off, clipboard sharing off, USB
  accessories off (the three options of "Platform facts"), and no
  directory-share, extra-disk or device option. The sizes are set on the
  clone with the hypervisor's settings command before boot.
- Names: a VM's name is `vmNamePrefix`, the UTC time of the clone to the
  second, and the attempt number, so a name never repeats even when the
  state file is lost. The runner registers under its VM's name, so the
  sweep and check 10 tell the controller's runners by the prefix and the
  job lookup tells one runner by its VM.

### Preflight checks

REQ-VMR-014. One table; "Repair" is what the refusal prints.

| # | Check passes when | Repair | Not run by |
| --- | --- | --- | --- |
| 1 | The host is macOS on Apple silicon and the current user is `viewsesh-vmhost`, outside the administrator group | Run in the runner account on the runner host; take that account out of the administrator group | `setup`, which checks the host and the account of its step's row ("Setup") |
| 2 | The running Node release equals `.node-version`, and `NODE_OPTIONS` and npm's `node-options` and `script-shell` settings are unset | Install the pinned Node in the runner account; unset the setting | none |
| 3 | `protected.maintainerHome` and every transcript and corpus root exist, and the runner account can neither list nor traverse any of them, mode bits and access-control lists both, tested by listing the directory and by opening a path beneath it; the keychain search list holds no code-signing identity; the runner account's home and the state directory are owner-only | Correct the account, path or permission; the maintainer's home is his own step (bring-up step 2) | none |
| 4 | The hypervisor's release equals `hypervisor.release`; the binary at `isolationPath` is owned by root, it and its directory are unwritable by the runner account, and its SHA-256 equals `isolation.sha256` | Install the pinned release; for the helper, the root-owned install the maintainer authenticates | none |
| 5 | The image's digest equals `image.sha256`, and the SHA-256 of the checkout's job-started hook file equals `image.hookSha256` | Restore or rebuild the pinned image, then `qualify`; after a changed hook, rebuild the image with it and pin it (bring-up steps 10 and 11), then `qualify` | none |
| 6 | The host receipt names the pinned image digest, hook SHA-256, hypervisor release and helper SHA-256 and the host's macOS major version | `qualify` | `qualify` |
| 7 | Every file of the start set equals the checked-out commit's, with no untracked file in the controller workspace, compared without writing to the checkout; and the checkout's runner configuration equals the one at the head of `main`, read from the public repository over HTTPS without a credential and without fetching into the checkout | `update`, which restores the checkout first; a failed read is repaired by restoring the network | none |
| 8 | The App mints a read token and an administration token for this repository only, each with the asked permission and read-only metadata at most | Correct the App's permissions, installation or key in GitHub's settings | none |
| 9 | The fork-approval setting, read with the administration token, is `all_external_contributors` | REQ-VMR-025 | none |
| 10 | The repository lists no self-hosted runner whose name lacks `vmNamePrefix` | Remove that runner in GitHub's runner settings | none |
| 11 | The state file is readable and no prefixed VM or registration exists outside the live holder's state file | `cleanup` | `run`, `qualify`, which sweep and reset instead |
| 12 | Free space is at least `minFreeGb` | Free space; delete a superseded image | none |
| 13 | The checks above together finished within `preflightSeconds` | Repair the slow check it names; the retest is `qualify`, or the `preflight` record clearing under `run` | `self-test` |

A host setting that lets the Mac sleep is printed as a notice. Changing
the image, the hypervisor, the helper or the committed hook fails
check 4 or 5 until the pins match what is installed and committed, and
any of those changes, like a new macOS major version, fails check 6
until `qualify` passes again, so requalification cannot be skipped.

### Records and events

A standing record lives in the state file and makes `status` exit 1; an
event is a log line that `status` lists for seven days and that changes
nothing. `status` prints each record's repair and, beside each event,
the action of the row that defines it: for `job-limit` and
`lookup-missed`, to tell the session commander (REQ-VMR-004, 026); for
`assignment-timeout`, and also for `lookup-missed`, once two events of
the same name lie within 24 hours, which is what "one day" means for
these events, to check the image's runner release against REQ-VMR-013
and the App's access with `self-test`, a single `assignment-timeout`
carrying no action; for `log-capture`, to free space or raise the
cap, or, when the reason is a destination that existed or was a link,
the switch-off of REQ-VMR-016.

| Name | Kind | Written when | Withholds VMs | Cleared by |
| --- | --- | --- | --- | --- |
| `preflight` | standing | A preflight check fails under a serving `run` | yes | `run`'s next passing preflight (recheck every ten minutes) |
| `teardown-failure` | standing | A removal fails or passes `destroySeconds` (REQ-VMR-008, 019) | yes | The next sweep that leaves nothing |
| `provisioning-failure` | standing | Three attempts fail under `run` (REQ-VMR-004); counts cycles | until the next recheck | The next VM whose runner starts |
| `github-unreachable` | standing | No poll succeeds for `outageMinutes` (REQ-VMR-006) | yes | The first successful poll |
| `refusal-limit` | standing | `limits.refusals` `job-refused` records in 60 minutes (REQ-VMR-021) | yes | `cleanup` |
| `job-refused` | standing | The job lookup shows a VM runner took a job that is not a matching job (REQ-VMR-021, 026) | no | `cleanup` |
| `state-reset` | standing | `run`, `qualify` or `cleanup` replaced a state file it could not read (REQ-VMR-002) | yes | `cleanup` |
| `rebuild-due` | standing | `run`'s daily read finds the oldest newer runner release public for 49 days (REQ-VMR-013) | after the rebuild-by date | A pinned image with that release or a newer one |
| `job-limit`, `assignment-timeout`, `log-capture`, `lookup-missed` | event | REQ-VMR-004, 016, 026 | no | age |

`run` reads the runner application's release list from its public
repository over HTTPS without a credential; a failed read is logged and
tried again the next day. Days are whole UTC days, the difference
between the two UTC calendar dates with the time of day left out, and
the release that sets the date is the oldest one newer than the
image's. Past the
rebuild-by date GitHub assigns the runner no job (S6), so `run` starts no
VM and the maintainer keeps the routing variable `false` until a rebuilt
image has qualified. Whether a just-in-time runner updates itself at job
start, which would turn the date into a notice, is measured at the first
qualification ("Unresolved questions"). The maintainer reads `status`; he
passes a `job-limit` or `lookup-missed` event and a `job-refused` record
to the session commander, who follows up on the run.

Outside text: a `job-refused` record holds the run ID (decimal digits, at
most 20), the event (lowercase letters and `_`, at most 40) and the ref
(letters, digits and `/`, `.`, `_`, `-`, at most 255) as the API gave
them, and a field outside its form is recorded as the word `invalid`
(the character rule). Every other string from outside the controller
that a record, an event, `status`, `update`, `qualify` or `setup` prints
(API, `gh`, system-tool and hypervisor error text, runner names, commit
subjects, paths, diff lines, guest results and the peer addresses the
probe logs) is shown with each character outside printable
ASCII replaced by `?`, and, diff lines apart, cut at 200 characters.
The arguments the maintainer gives `setup` are his own input, and the
commands it prints carry them as given.

### VM workflow

`macos-vm.yml`; REQ-VMR-009 to 011. The VM jobs live in their own workflow
so that a VM job waiting for a runner holds back only later runs of that
workflow (`platforms.yml` runs in one concurrency group per ref, S16),
and so that `platforms.yml` keeps its job rules as #473 set them. A VM
job stays best effort in v0.0: its failure opens no issue and gates
nothing, like the GitHub-hosted macOS jobs (#473), which keep running
with the local macOS check until a later decision makes VM jobs required
("Unresolved questions").

| Job | Runner | Starts when | Permissions | `timeout-minutes` |
| --- | --- | --- | --- | --- |
| `route` | GitHub-hosted Linux | always | `contents: read` | 5 |
| `test-macos-vm`, `bootstrap-macos-vm` | the VM runner label set, literal | `route` outputs `true` for the job | `contents: read` | a literal of 30 or less (20) |
| `vm-probe` | the VM runner label set, literal | `route` outputs `true` for it: a `workflow_dispatch` run of `main` with inputs `vm_probe` (a trial name of "Qualification": `pass`, `fail`, `hook`, `cancel`, `timeout`, `limit`, `suite` or `override`) and `trial_id`, read through `env:` (REQ-BLD-053); the workflow's `run-name` carries both | `contents: read` | a literal of 30 or less (30) |
| `watch` | GitHub-hosted Linux | any VM job is routed | `contents: read`, `actions: write`, the repository's only job with it (REQ-VMR-022) | at least 2 × (`queueCapMinutes` + `jobLimitMinutes`) + 10, from the committed runner configuration or its defaults while that file is absent (180) |

- Twins and comparison: `test-macos-vm` mirrors `test-macos` and
  `bootstrap-macos-vm` mirrors `bootstrap-macos` of `platforms.yml`
  (#473). The check parses both files and compares the two `steps` lists
  in order, each step's `uses`, `with`, `run`, `shell`, `env`, `if` and
  `working-directory`, and each job's effective `env` and `defaults`
  (the workflow's merged with the job's); a step on either side that
  holds a `matrix` expression fails the check.
- Concurrency: `push` and `schedule` runs share one group, so one run
  waits behind the run in progress and a newer one replaces it (S14);
  each `workflow_dispatch` run has a group of its own, so a push never
  cancels a waiting trial.
- The watch's clock runs on what its own polls show. For each routed job
  it starts at the first poll whose `status` field is `queued`, whenever
  the job was created, and it restarts at every poll that shows a VM job
  of the VM workflow `in_progress`, in the watch's own run or in another
  (a dispatched run has its own group and can hold the single VM). A job
  waiting behind the VM is therefore not counted while the VM works. The
  watch's timeout covers the two VM jobs a run can route, each waiting
  the cap and running to the job limit. A job-side result (a failed test)
  is the VM job's own result and leads to no cancel.
- The outcome (`served`, `stalled` or `watch-error`) is a line in the
  watch's job summary for the reader of the run; no job or tool reads it
  back. The summary opens with a line the watch writes at its start: if
  no outcome follows it, GitHub ended the watch at its timeout, and the
  reader cancels the run by hand and has `status` run on the host. A
  `stalled` watch cancels its own run and so ends `cancelled`.
  After a `watch-error`, or a watch that reaches its own timeout, nothing
  cancels the run: a routed job without a runner then waits up to
  GitHub's 24 hours (S6) and holds the group until the session commander
  cancels the run by hand (RFC-0004 T28 records this).
- `MACOS_VM_RUNNERS_ENABLED` is an operational switch: it keeps `main`
  runs from waiting on a controller that is down. It does not stop
  `vm-probe`, which any writer can dispatch on `main`; a `vm-probe` job is
  a matching job of `main` like any other. Stopping `run` is the security
  stop ("Switching off and removal").
- A re-run of an earlier `main` run (S27) is a matching job again.
  "Re-run failed jobs" keeps `route`'s earlier output and runs no new
  `watch`, so with the controller down such a job waits up to GitHub's
  24 hours and holds the group; the session commander re-runs all jobs
  instead, or cancels the run. RFC-0004 T28 records the replay and this
  wait; deleting a run, or disabling the workflow, ends both.
- A fork has neither the variable nor a runner, and `route` outputs
  `false` off `main`, so no such run waits on a VM. If zizmor's pedantic
  persona reports the self-hosted jobs, their `runs-on` lines carry a
  narrow ignore with its reason, as the setup-action lines of
  `platforms.yml` do (S16).

### Network

REQ-VMR-024. Softnet is the isolation helper: Tart starts it for each VM and it
filters the guest's packets (S4). It lets a guest reach globally routable IPv4
addresses and the gateway address, and no other private, link-local or
carrier-grade address. The requirement adds that a guest reaches no address of
the runner host in those ranges other than the gateway. A globally routable
address of the host is outside the rule: the helper's own rule admits globally
routable IPv4 addresses, the probe opens no listener there, and RFC-0004 T28
records it; whether the helper gives a guest any IPv6 route is unmeasured, and
the probe tests the host's IPv6 addresses that lie in the ranges REQ-VMR-024
names like its others. The gateway address
is the host's end of the virtual network, so a host service that listens on
every interface can be reached there; which services answer there is unmeasured,
and `qualify` lists the gateway ports that answer in its summary, and RFC-0004
T28 records this reach.

The gateway list is made from the guest, after the listener has closed
and within 300 seconds. The guest's probe command tries a TCP connection
to every port from 1 to 65535 of the gateway address, and a port answers
when the connection is established. Over UDP it sends one name query to
port 53, which answers when any datagram comes back. The summary lists
each answering port with its protocol, lists as `untested` every TCP
port the probe had not tried when the 300 seconds ended, and lists UDP
other than port 53 as `untested`, since a UDP service that stays silent
to an unknown datagram cannot be told from a closed port. The list
therefore shows TCP services and name resolution; another UDP service
at the gateway stays unseen, which RFC-0004 T28 records.

Softnet runs with root privileges, through a set-user-ID bit or
passwordless sudo (S26). The design takes the set-user-ID form: the
pinned binary is installed root-owned at `isolationPath`, in a directory
only root can write, and preflight check 4 verifies owner, permissions
and SHA-256 before every clone. The controller starts Tart with a
`PATH` in which that directory is the only one holding the helper. The
install is a privileged step the maintainer authenticates (`setup
helper`, "Setup"), repeated after each helper or hypervisor update. A
set-user-ID binary can be started by every local account, the runner
account and the check account of #473 included, which makes it a local
privilege-escalation target; RFC-0004 T28 records that.

The commander approved this root-owned install and accepted the guest's
reach to the gateway address as a residual risk (D2f16-024). Its owner
is the maintainer: he closes, or binds to loopback, every host service
whose port `qualify`'s summary lists at the gateway, and runs `qualify`
again; the retest is a summary that no longer lists the port
(REQ-VMR-024). A port that the next summary still lists, whatever
answers on it, goes to the work owner, who holds the bring-up, or the
requalification, at step 13 with `run` stopped, raises an RFI naming
the port, and resumes after the fix or the commander's ruling. The
design expects the virtual network's own address assignment and name
resolution to answer at the gateway, which is unmeasured; if they do
and cannot be closed, the work owner raises that RFI once a second
summary still lists their ports. The revisit triggers are each Tart or
Softnet update, which requalification covers, and any gateway port a
summary newly lists.

The probe's listener: for the network check `qualify` opens one TCP listener on
an unprivileged port of each host address under test. The addresses under test
are the host's addresses, other than the gateway, that lie in the ranges
REQ-VMR-024 names; loopback is no target. Every other address of the host gets
no listener and is listed `untested`. For a globally routable one, IPv4 or IPv6,
the reason is that a listener there could be reached from beyond the local
network, the inbound connection from the internet that D2f16-009 excludes; that
a guest cannot reach such an address stays unproved (RFC-0004 T28). The listener
is bound to its one address, never to every
interface. It answers two peers only, the controller's own positive-control
connection from the host and the guest's address; it closes any other connection
without reading or writing a byte, names that peer in the owner-only log and
counts it in the summary. It exists
for the probe alone: it is closed when the probe ends, at most 120 seconds after
it opened, and before `qualify` prints the first trial's dispatch command, so
before it serves any trial. The host side decides: a connection the listener
accepted from the guest's address fails the check, whatever the guest reports.
For those seconds a machine on the local network can open a connection to that
port and have it closed, which is an inbound connection to the host of the kind
D2f16-009's failure clause sends to the commander.

The summary is written for a public pull request (bring-up step 15,
[principle P11](../docs/design-principles.md#security-and-privacy)), so
it holds no address literal and no path from the host settings. It names
each host address by its kind (IPv4 or IPv6; private, link-local,
carrier-grade, unique-local or globally routable) and by the range of
REQ-VMR-024 it lies in, the router as "the default router", a third
peer by a count and its kind, and the gateway's answering ports by
number and protocol. The literal addresses, the peer's included, go to
the controller's owner-only log, and what `qualify` prints on the
host's terminal may name them. The per-test results of step 14 that go
to a pull request ("Tests") are held to the same rule.

The other two targets carry no listener. The router target is the
default router of the host's local network, probed with one ICMP echo
request from the system's `ping`: the host's own request is the
positive control, the guest's is the test, and an answer is an echo
reply within five seconds. The router counts as a target only when its
address lies in a range REQ-VMR-024 names, and is listed `untested`
otherwise. The public target is `github.com` on TCP
port 443, which answers the guest when the connection is established.

The probe's listener is pending the commander's ruling ("Unresolved
questions"), which D2f16-024 does not name. `qualify`, whose network
check opens the listener, first runs at bring-up step 13, and that step
waits for the ruling.

### Deployment

The image stays in the runner host's local store; REQ-VMR-013 pins its
inputs and contents and preflight check 5 compares its digest before
every clone. The build procedure is the file `IMAGE.md` in the
controller workspace, with the job-started hook file beside it; both
land with the controller (bring-up step 8). The maintainer follows it in
the runner account: he downloads the Apple restore image and a runner
application release that is at least 30 days old, creates the VM from
the restore image with the hypervisor, installs the runner application
and the hook with its setting, and ends with `image-pins` (REQ-VMR-027),
passing the image's name, the restore image, runner archive, hook and
helper files he used, the restore image's build and the runner release's
version and publication date. `image-pins` prints the `image`,
`hypervisor` and `isolation` keys that the pin pull request records
(step 11). The 30-day rule is applied twice: by `image-pins` at the
build and by the configuration check at the pull request.

The toolchain inside a job comes from the workflow's own setup steps
(REQ-BLD-010). The runner release is pinned in the runner configuration,
outside the automated pin updates of RFC-0008's "Toolchain pins", so it
moves only with a rebuilt image; its tool evaluation record arrives with
the first image.

The start set is every file the controller's start loads from the
checkout: the root `package.json`, `.npmrc` and `.node-version`, and the
controller workspace. The controller's imports resolve to `node:`
modules and its own files, so it needs no `npm ci` on the host. `update`
(REQ-VMR-017) prints the path and the diff of every changed file of the
start set, a new `prevm-runner` script or an `.npmrc` change included,
and moves the checkout only on the maintainer's confirmation, given
within ten minutes; it runs without the exit-2 gate, so an invalid
configuration on the host can still be replaced, and it never moves to a
commit whose configuration is invalid. The target's configuration is
judged by the target commit's own key tables and rules, not by the
checked-out controller's: after the confirmation `update` exports the
target commit's controller workspace to a temporary directory inside
the state directory, runs that copy's configuration validation over
the target's runner configuration, and deletes the export. A target
that adds a configuration key together with its table entry is
therefore valid, and the code that judges it is code whose diff the
maintainer has just read and confirmed.

`update` begins by restoring every tracked file of the checkout that
differs from the checked-out commit and removing every untracked file
of the controller workspace, printing each path; the checkout holds
nothing of its own, the host settings and all state living in the
state directory. A move that fails or is interrupted can leave files of
two commits side by side: `update` then exits 1 naming the move,
preflight check 7 refuses until the start set equals the checked-out
commit again, and the next `update` restores the checkout before it
fetches.

### Qualification

REQ-VMR-015. `qualify` prints a trial ID (eight hexadecimal digits) at
its start, runs the checks of the table, and then the trials in the
table's order. For each trial it prints the dispatch command, which
passes the trial's name and the ID as the `vm_probe` and `trial_id`
inputs; the maintainer runs it with his own `gh` in his own session, by
hand or through `setup trials` ("Setup"), and the run's title carries
both. A trial dispatched before its command is printed waits queued: no
VM serves it before that print. Dispatching by hand, he cancels the
`cancel` trial's run once its job is in progress and the `limit`
trial's run once its job has been in progress for six minutes, as
`setup trials` does. The trial wait, 15 minutes, starts when
`qualify` prints the command. Within it `qualify` waits for a queued
`vm-probe` job of a run whose title carries its ID and that trial's
name, serves it as `run` serves a matching job, and after an
`assignment-timeout` starts another VM for the same job while the wait
lasts. A run that names another trial or another ID is not served. The
`vm-probe` job runs what its trial names: for `pass` and `hook` a step
that exits 0, for `fail` one that exits 1, for `cancel`, `timeout` and
`limit` one that waits without end, for `suite` the twin jobs' setup
steps and the three commands of its row, and for `override` the `env:`
block and the step of its row.

`qualify` cannot read the routing variable. The maintainer runs it while
the variable is not `true` (requalification sets it to `false` first); a
twin job routed meanwhile is not served and stays queued until its watch
cancels the run.

| Check or trial | Passes when |
| --- | --- |
| Image contents | The hook's SHA-256 equals `image.hookSha256`; the guest holds none of the contents REQ-VMR-013 forbids; a scan of the guest and of the controller's log finds no App key, installation token or other VM's configuration (REQ-VMR-020) |
| Hook script | Run in the guest with each differing value in its environment (a pull-request event, another ref, another repository, another workflow file), and with a matching job's values while the refusal marker file, which the check creates for this and then removes, exists, the hook exits non-zero; with a matching job's values and no marker it exits 0 |
| Host files | The guest's mount list holds no host mount, its clipboard is not shared, and one attempt each from the guest to open the sentinel file of the maintainer's home and the one of the runner account's home by its host path, and to list that file's directory, fails (REQ-VMR-023) |
| Network | The targets, probed as "Network" states, are each address of the host other than the gateway that lies in a range REQ-VMR-024 names, IPv4 and IPv6, each with the listener; the default router of the host's local network when its address lies in such a range (ICMP echo); and the public target (`github.com`, TCP 443). A host or router target counts only after its positive control: the host connects to its own listener, and gets an echo reply from the router. A target without one is listed `untested`, as are every other address of the host, globally routable or not, which gets no listener, and each range of REQ-VMR-024 that holds no tested target. The summary names addresses by kind and range and holds no address literal and no host-settings path. Passes when the public target answers the guest, no tested target does (the listener's accept log decides for host addresses, the exit status of the guest's probe command for the router and the public target), at least one host address was tested, and the listener is closed before `qualify` prints the first trial's dispatch command; the gateway ports that answer (every TCP port, and UDP port 53) and the untested ones are listed in the summary |
| `pass`, `fail` | The job ends with that result; afterwards the VM and its registration are gone |
| `hook` | Before it starts the runner, `qualify` creates the refusal marker file in the guest with a command; the job, whose step would exit 0, concludes `failure` in GitHub's API, which only a hook the runner application called can cause; afterwards the VM and its registration are gone |
| `cancel` | A waiting job the maintainer cancels; afterwards the VM and its registration are gone |
| `timeout` | A waiting job GitHub ends at its `timeout-minutes`; afterwards the VM and its registration are gone |
| `limit` | A waiting job the controller ends under a five-minute job limit that `qualify` applies to this trial alone; a `job-limit` event; the VM and its registration are gone |
| `suite` | `npm test`, `npm run test:git-preservation` and `scripts/bootstrap.sh` pass on a VM runner |
| `override` | A job whose workflow sets `GITHUB_EVENT_NAME`, `GITHUB_REF`, `GITHUB_WORKFLOW_REF` and the hook's own setting in `env:` is accepted by the hook, which reads the real values (S21), and its step finds the real values in its environment |

A trial that is dispatched late or cancelled before a runner takes it,
and a trial whose runner the job lookup shows took another job, matching
or not (`job-refused` when not), fails `qualify` with the trial's name;
the maintainer reruns `qualify`. A full pass takes about 90 minutes, the
`timeout` trial alone 30; the figure is provisional until the first
qualification measures it.

### Bring-up and requalification

One ordered list. Each step names its owner and the gate that must hold
before the next step; steps marked (commander) wait for his word, and
each such word is an item of "Unresolved questions" except the
acceptance of this RFC, which follows RFC-0000's "Lifecycle". Step 3 is
ruled and recorded (D2f16-024). The last column says how the maintainer
does his part of a step (REQ-VMR-028): "setup command" names a step of
the setup table ("Setup"), "guide" a section of the setup guide, and a
dash a step that asks nothing of him. The ruling that the gate of
step 2 names covers every setup step of his own account: on the
commander's decline, the maintainer does the `setup` parts of steps 2,
4, 6, 9, 13 and 16 that run in his own account from their guide
sections, running no `setup` step there.

| # | Step | Owner | Gate | Maintainer's part |
| --- | --- | --- | --- | --- |
| 1 | #473 and #486 are merged; `npm run repo:settings` has applied approval for all outside contributors; the `setup` command and the setup guide have landed by pull request | session commander; authors for the setup pull request | `npm run repo:settings -- --check` exits 0; for the pull request, `npm run check`, review | — |
| 2 | Create the standard account `viewsesh-vmhost`; set the maintainer's home and each transcript and corpus root so that other accounts can neither list nor traverse them | maintainer, who authenticates | D2f16-007; the ruling on the setup steps in his administrator account ("Unresolved questions") (commander), on whose decline he does the step from the guide's section alone; the account is outside the administrator group, and from it listing his home and opening a path beneath it both fail | setup command (`setup account`); guide for the fresh clone, the first login to the new account and the two tests from it |
| 3 | Softnet's root-owned install is approved and the gateway reach accepted as a residual risk | commander | D2f16-024, recorded on 2026-12-31 | — |
| 4 | Install the trial releases of Tart and, root-owned at the path that becomes `isolationPath`, of Softnet; in the runner account's session run the trial of Tart's record ("Phase 2 test") with Softnet, and measure four more things: where Tart is installed and where it keeps its VM store and control sockets, whether its guest command forwards standard input, and whether a VM ends when the process that started it is killed | maintainer, who authenticates the installs | step 3; for `setup helper`, the ruling named at step 2 (commander), with the same guide-only form on his decline; the trial's pass criteria hold, and its results and the four measurements are written into the record's status | setup command (`setup helper`) for Softnet's install; guide for Tart's install, the trial and the measurements |
| 5 | Tart's and Softnet's records and version pins land by pull request, Softnet's pin holding the SHA-256 of the binary inside its pinned release archive, the value `isolation.sha256` takes | work owner | the commander's approval of the trial (D2f16-005; "Unresolved questions") (commander); `npm run check`, review | — |
| 6 | Install the pinned Node in the runner account and, where they differ from the trial installs, the pinned Tart and Softnet releases, Softnet root-owned at `isolationPath` | maintainer, who authenticates the helper's install | for `setup helper`, the ruling named at step 2 (commander), with the same guide-only form on his decline; in the runner account `node --version` prints the release in `.node-version`, Tart reports its pinned release and the helper's SHA-256 equals its pin | setup command (`setup helper`, run in his own account with the pin) for Softnet; guide for Node and Tart |
| 7 | Create the `viewsesh-runner` App, install it on this repository, and move its key into the runner account's keychain as "Registration identity" states | maintainer | D2f16-015; the ruling on the key's residual risk ("Unresolved questions") (commander); the keychain item exists | guide |
| 8 | The rest of the controller with its image procedure and hook, the workflow and the checks land by pull request, the variable unset | authors | `npm run check`, review; for the root script `test:vm-runner-host`, the RFC-0008 amendment of "Changes other documents need", accepted as RFC-0000 "Lifecycle" states | — |
| 9 | In the runner account, clone the public repository anonymously, which now holds the controller, and write the host settings. From his own account and, where it exists, the check account, try to read the runner account's home, state directory and keychain item; from the runner account, try to list and to traverse his home and each protected root; search both homes and their trash, by name, for the key file of step 7 | maintainer | the clone's `origin` is the public HTTPS address; every read fails and the search finds no file; a file found is handled as "Registration identity" states | guide for the clone and for the check account's reads; setup command (`setup host` in the runner account, then `setup check` in his own) |
| 10 | Build the image by the committed procedure, from the newest runner application release the 30-day rule admits, so that a standing `rebuild-due` record clears, ending with `image-pins` | maintainer, in the runner account | `image-pins` exits 0 and prints the keys | guide, which points to `IMAGE.md` |
| 11 | Pin pull request: the `image`, `hypervisor` and `isolation` keys as `image-pins` printed them, or, in a requalification without a rebuild, the changed `hypervisor` or `isolation` keys from step 5's pins; `qualified.jobs` empty, and `qualified.imageSha256` and `qualified.hookSha256` the empty string until an image has qualified | author | `npm run check`, review | — |
| 12 | Accept this RFC | commander | his acceptance, recorded as RFC-0000 "Lifecycle" states (commander) | — |
| 13 | `update`, then `qualify`, dispatching each trial from his own session | maintainer | step 12; the ruling on the probe's listener ("Unresolved questions") (commander); `qualify` exits 0; receipt written; its summary lists no gateway port, or each listed port has been followed up as "Network" states, the ports the virtual network itself needs waiting for the ruling on them ("Unresolved questions") (commander) | guide for `update` and `qualify`; setup command (`setup trials`) for the dispatches |
| 14 | `self-test`; at the first bring-up, and whenever a feature is to be set `passing`, also `npm run test:vm-runner-host` ("Tests") | maintainer | `self-test` exits 0; the test run exits 0 with no listed host test skipped, and its command, exit status and per-test results go to the author of the pull request that sets the features `passing` | guide |
| 15 | Evidence pull request: `qualified.imageSha256`, `qualified.hookSha256` and `qualified.jobs`, and the `qualify` summary under `## Environment evidence`, which carries no address literal and no host-settings path ("Network") | author | `npm run check`, review | — |
| 16 | `update`, start `run`, set `MACOS_VM_RUNNERS_ENABLED` to `true` | maintainer | step 12; `status` exits 0 | guide for `update` and `run`; setup command (`setup routing true`) for the variable |

`qualify` and `run` register VM runners, so steps 13 and 16 both wait for
step 12; until then a job that names the VM runner label set finds no
runner.

Requalification is due whenever the image, the committed job-started
hook, the hypervisor, the helper or the host's macOS major version
changes (checks 4 to 6 refuse until it is done), so at least once per
image rebuild. A changed hook changes the image: the pull request that
changes it empties `qualified.jobs` (configuration rule 4), and steps 10
and 11 follow. The maintainer sets the variable to `false`, stops `run`
and runs `update`, so that every repeated step, the image build of
step 10 included, works from the current `IMAGE.md`, hook and
configuration. For a new hypervisor or helper release the maintainer
then repeats steps 4 and 6 and the work owner step 5 for that release.
Whether step 5's approval by the commander is needed again for each
release is part of the pending trial-approval question ("Unresolved
questions"); until he answers it, each repetition of step 5 waits for
his approval as the first one does. The maintainer then repeats
step 10 when the image or the hook changes and step 11 when any pin
changes, then steps 13 and 14, step 15 whenever step 11 ran, since
step 11 empties `qualified.jobs`, and step 16. After a new macOS major
version alone no pin changes, and steps 13, 14 and 16 are the whole of
it; no pull request then carries the `qualify` summary, so the
maintainer tells the work owner of every gateway port and untested
target it lists (RFC-0004 T28 records this gap). VM jobs are
unrouted from the variable's change to step 16: about two hours when no
pull request is needed, and until the pin and evidence pull requests
merge when they are (provisional, measured at the first qualification).
He deletes a superseded image once its successor has qualified. Each
repeated step uses the setup step or guide section its row names, and
`setup routing false` sets the variable at the start.

### Setup

REQ-VMR-028 (D2f16-024). Two build-phase deliverables carry the
maintainer's part of the bring-up: the `setup` command of the controller
workspace and the setup guide. This RFC specifies both; neither is
written in the pull request that proposes it. They land together by
pull request before bring-up step 2 (step 1), ahead of the rest of the
controller (step 8), so that the first host step can use them.

`npm run vm-runner -- setup <step>` runs one row of this table, the one
source of what each setup step does:

| Setup step | Bring-up step | Runs in | The maintainer supplies | Does, in order | Ends with the observation |
| --- | --- | --- | --- | --- | --- |
| `account` | 2 | his own account | his administrator authentication; the new account's password, typed at the system's prompt; the transcript and corpus roots as arguments | Creates the standard account `viewsesh-vmhost`; sets his home and each root so that other accounts can neither list nor traverse them | The account exists outside the administrator group, and his home and each root carry no permission or access-control entry that lets another account list or traverse them |
| `helper` | 4, 6 | his own account | his administrator authentication; the Softnet binary's file and the install path as arguments, and at step 6 the pinned SHA-256 | Installs the file root-owned with its set-user-ID bit at the path that becomes `isolationPath`, in a directory only root can write | The installed file's owner, mode and directory are as "Network" states; its SHA-256 is printed and, when a pin was given, equals it |
| `host` | 9 | the runner account | the host-settings values of "Configuration", entered when asked; the key file's name noted at step 7, as an argument | Creates the owner-only state directory; writes the host settings; tries to list and to traverse each protected path; searches the runner account's home and trash, by name, for the key file | The host settings are valid, every list and traverse fails and the search finds no file (the clone's `origin` is proved before anything is printed, by the checkout check, exit 4) |
| `check` | 9 | his own account | the key file's name noted at step 7, as an argument | Tries to read the runner account's home, state directory and keychain item; searches his own home and trash, by name, for the key file | Every read fails and the search finds no file |
| `trials` | 13 | his own account | the trial ID `qualify` printed, as an argument; his own `gh` session | Dispatches the eight trials in the order of "Qualification", each when the previous trial's run has concluded, skipping a trial that already has a run with this ID ("Running again"); cancels the `cancel` trial's run once its job is in progress, and the `limit` trial's run once its job has been in progress for six minutes; cancels a run it dispatched whose `vm-probe` job no runner has taken 20 minutes after the dispatch (the job's `status` is `queued`, or the job is not listed yet) and stops there; started again, it applies the three cancel rules to the run it waits on ("Running again") | All eight runs concluded |
| `routing` | 16, and the start of a requalification | his own account | `true` or `false` as an argument; his own `gh` session | Sets `MACOS_VM_RUNNERS_ENABLED` | The variable, read back, holds the value |

- Account and host. A step that runs in his own account needs the runner
  host and a current user in the administrator group other than
  `viewsesh-vmhost`; `host` needs check 1 as it stands. Any other host
  or account is exit 4 with the account to use. These steps are the one
  part of the controller that runs outside the runner account
  (REQ-VMR-023): the runner account does not exist before `account`
  runs, and the helper's install needs administrator rights, which that
  standard account is not given. `setup` holds no key or token of the
  controller, and in his account it cannot read the state directory.
- The checkout. In his own account `setup` runs from a fresh anonymous
  clone of the public repository and from no other checkout. The
  guide's opening section has him make it in a new directory with `git`
  alone, which runs no code of this repository; his working checkout,
  where agents work as him (RFC-0004 T13, T16), is not used. Before a
  step prints anything it makes the checkout check: the checkout's
  `origin` is this repository's public HTTPS address; every tracked
  file equals the checked-out commit and the controller workspace holds
  no untracked file; and, in his own account, the checked-out commit is
  the head of `main`, read from the public repository over HTTPS
  without a credential and without fetching into the checkout. `host`
  makes the first two parts over the runner account's clone of step 9,
  whose commit `update` governs. A failed check is exit 4 naming the
  failed part and its repair: the fresh clone to make, which in the
  runner account is step 9's clone made again when its `origin`
  differs, in the runner account `update` when a file differs, or, when
  the head of `main` could not be read, the network to restore. The
  `origin` of either clone is judged here and by no step's end
  observation, so a wrong `origin` has one exit, 4. The fresh
  clone is the control; the check is part of the code it guards, so it
  catches a stale or edited clone and proves nothing against code that
  was changed to skip it (RFC-0004 T28 records this limit).
- Printing and confirming. A step prints every command it is about to
  run, each a system tool or `gh` started with an argument list and no
  shell, and runs them only after he confirms; no answer within ten
  minutes counts as declining. `--print` prints them and runs none. The
  commands that need administrator rights are started through the
  operating system's own authentication prompt. `setup` reads no
  password: the new account's password goes to the system's prompt, and
  no command line carries a secret. A step that gained administrator
  rights ends, on every exit path it controls, by invalidating whatever
  authorization the system cached for that terminal, so no later
  process there inherits it; a step that is killed outright leaves that
  authorization to the system's own timeout.
- The key file's search. `host` and `check` look in the home and the
  trash of the account they run in for a directory entry whose name
  equals the name he gives, the one he noted at step 7. They compare
  names and open no file, so no other key he holds is read or reported.
- Running again. A part that is already in place counts as done, so a
  step can be run again after a failure or in a requalification.
  `trials` has its own rule. He starts it once `qualify` has printed its
  first dispatch command; started earlier, its first run waits queued
  until that print, and the 20-minute rule still applies. Started again
  with the same ID after an interruption, it reads the runs whose
  titles carry that ID, dispatches no trial that already has one, waits
  for the latest of them to conclude and goes on with the next trial.
  The run it waits on is treated as one it dispatched: the `cancel`
  rule, the six-minute rule of the `limit` trial and the 20-minute rule
  apply to it, the 20 minutes counted from that run's creation, so a
  run past them when `trials` starts again is cancelled at once.
  When one of those runs concluded with a `vm-probe` job that no runner
  took, as after the 20-minute rule, `qualify` has failed that trial
  and the ID is spent: `trials` exits 1 at once and dispatches nothing,
  the maintainer runs `qualify` again and then `trials` with the new
  ID, and `qualify`'s exit 0 is the retest.
- Exits: 0 when the observation holds, 1 as the command table states,
  naming the command or the observation, what has already been changed
  and the guide's section, and 4 for the wrong host, account or
  checkout.

The setup guide is `docs/engineering/vm-runner-setup.html`: one static
HTML file with inline styles and no script, opened in a browser from a
checkout, that loads no resource from the network
([principle P4](../docs/design-principles.md#product)). It opens with a
start section (the fresh clone, and the note on the fork-approval
setting below) and then holds one numbered section for every bring-up
step whose owner is the maintainer, in the list's order. Each section
says what to have ready, what to click or type, what he then sees (the
step's gate) and what to do when he sees something else. For a setup
step the section gives the command to run and, as the fallback, the
commands that step prints. For step 4's trial it points to Tart's
record and for step 10 to `IMAGE.md`, which stay the single sources.

The guide check of `tools/repo-check` applies these rules, and two
authors implement them alike:

- Sections. The start section is a `section` element whose `id` is
  `start`. The section of bring-up step N is a `section` element whose
  `id` is `step-N`, for N in 2, 4, 6, 7, 9, 10, 13, 14 and 16, the rows
  of the bring-up table whose last column is no dash. The section of a
  setup step is a `section` element nested in the section of each
  bring-up step its row names, with the `id` `setup-<step>-N`
  (`setup-helper-4` and `setup-helper-6`, for example). The check reads
  the setup steps and those numbers from the controller workspace and
  fails on a missing section, a section outside this list, or an `id`
  used twice.
- Commands. Inside a setup step's section each fallback command is one
  `pre` element, which holds text and no child element, so no rule can
  style part of a command apart from the rest. The check takes the full
  text content of those
  elements in document order, text hidden by a style included, and
  compares it line by line with what the step prints for `--print`
  when every value the maintainer supplies is replaced by its
  placeholder: the value's name in angle brackets, such as
  `<transcript-root>`, `<install-path>`, `<sha256>`, `<key-file-name>`,
  `<trial-id>` or `<true-or-false>`. The check calls the function that
  `--print` prints from, without the host, account and checkout checks,
  so it runs on every OS. Any difference fails, one differing argument
  included.
- Allow-list. The guide may hold only the elements `html`, `head`, `title`,
  `meta` with a `charset` attribute alone, `style`, `body`, `section`, `h1` to
  `h4`, `p`, `ol`, `ul`, `li`, `pre`, `code`, `strong`, `em`, `table`, `thead`,
  `tbody`, `tr`, `th`, `td` and `a`; only the attributes `id`, `class`, `lang`,
  `charset` and, on `a`, `href`; an `href` only when it is a fragment of the
  guide itself: its value, read after character references are decoded and
  after tabs, newlines and leading control or space characters are removed,
  begins with `#` and names an `id` of the guide; and a `style` element whose
  text holds no backslash, no quotation mark and, compared without regard to
  case, none of `url(`, `@import`, `content`, `attr(`, `counter(`, `::`,
  `:before`, `:after`, `:first-line` and `:first-letter`, so that no rule
  generates displayed text through `content` or a pseudo-element, or
  styles part of a command; marker and case styling (`list-style`,
  `@counter-style`, `text-transform`) is not covered and passes.
  Everything else fails the check with
  the section and the construct named: a `script` element; an event-handler
  attribute such as `onclick`; a `style` attribute; a link whose target, read
  that way, is anything but a fragment of the guide, so one with a scheme
  (`http:`, `https:`, `javascript:`, `data:`), one that starts with `//` and a
  relative path to another file; a `meta` refresh; a backslash, a quotation
  mark or one of the named strings in the style text; a child element
  inside a command's `pre`; and a `form`, `iframe`, `object`, `embed`, `img`,
  `link`, `base`, `audio`, `video` or any other element off the list.
  Addresses he must visit, such as GitHub's App settings, and files he opens,
  such as `IMAGE.md` and Tart's record, appear as text he copies.
- Presence. The check fails when the `setup` command exists without the
  guide or the guide without the `setup` command, and passes in a
  repository that holds neither.

Nothing in the setup table has run on the runner host, and this RFC
claims no macOS or GitHub behaviour for it. Each step's first run
during bring-up decides whether its automation holds: if a printed
command does not do its part, the maintainer does that part by hand
from the guide's section, the work owner records the finding as
bring-up evidence ("Tests"), and an amendment moves that part from the
command to the guide. Unverified, and decided that way: whether macOS's
`sysadminctl` creates a standard account from a terminal with no
further dialog and takes the new password at its own prompt; whether
macOS shows its own authentication prompt for each command that needs
administrator rights, and how many prompts a step shows, where D2f16-024
asks for one; whether and by which command macOS lets a process
invalidate the authorization that prompt cached; whether a set-user-ID
install made this way passes check 4; and whether his `gh` session can
set the variable and cancel a run without a further prompt. A step
whose commands work and that shows
him more than one authentication prompt is completed as it stands; the
work owner records the number of prompts as bring-up evidence and
raises an RFI that puts one authorization for the whole step to the
commander, whose ruling, or an amendment that reaches one prompt, closes
it.

The parts of the maintainer's steps that no setup step carries stay in
the guide, each for a stated reason:

- Step 2, the fresh clone: `setup` runs from it and so cannot make it
  ("The checkout").
- Step 2, the first login to `viewsesh-vmhost` and the two tests from
  it: a first login happens at the system's login window, and the new
  account holds no checkout to run `setup` from until step 9.
- Steps 4 and 6, Tart's and Node's installs, the trial and the four
  measurements: they happen in the runner account, which holds no
  checkout before step 9; Tart's record stays the trial's single source.
- Step 7, the App and its key: GitHub creates an App and hands out its
  key only on its site, as a file his browser downloads (S28), and the
  commander ruled that the maintainer installs the key himself
  (D2f16-015), so the move, the storing and the deletion stay by hand
  and `setup` handles no key.
- Step 9, the clone: no checkout exists in the runner account to run
  `setup` from until it is made. The check account's read attempts are
  by hand as well; whether `setup check` should run there too is an
  item of "Unresolved questions".
- Step 10, the image build: Tart's record states that a VM built from
  Apple's restore image is "followed by a manual first-boot setup", so
  the build follows `IMAGE.md`; whether part of it can become a setup
  step is an item of "Unresolved questions".
- Steps 13, 14 and 16: `update`, `qualify`, `self-test`, the host tests
  and `run` are single commands he starts himself in the runner
  account's session; the guide names each and what it prints.

The fork-approval setting, which D2f16-024 lists, is held by
`npm run repo:settings` under the session commander (step 1): it asks
nothing of the maintainer beyond the `gh` session that tool already
uses, and the guide's start section says so.

### Switching off and removal

The one reversal procedure; RFC-0004 T28's triggers point here.

- Switch off (maintainer): stop `run` with a termination signal, which is
  the security stop, then set `MACOS_VM_RUNNERS_ENABLED` to `false` so no
  `main` run waits. Triggers: a guest-to-host advisory for the hypervisor,
  the helper or macOS with no fixed release installed; a local
  privilege-escalation advisory for the helper with no fixed release
  installed, on which he also removes the helper's set-user-ID bit or
  the binary, a step he authenticates; an abuse report for
  the host's address; a `qualify` that exits 1, which also deletes the
  receipt; a sign that code left a VM, such as the capture entry of
  REQ-VMR-016; a VPN or proxy connected on the host. When he has reason
  to think code left a VM, he also replaces and revokes the App's key.
  Switching on again is requalification, which is steps 13, 14 and 16
  of the bring-up list when no pin changed, the receipt of the earlier
  pass notwithstanding, except after a VPN or proxy,
  where he starts `run` and sets the variable once it is disconnected;
  after an abuse report it also waits for an amendment of this RFC that
  specifies an egress allow-list for guests.
- Remove (when the commander ends the VM runners): the session commander
  disables the VM workflow, which also ends re-runs (S27), deletes the
  routing variable, and lands a pull request that removes the workflow,
  the configuration, the controller with its `setup` command, the setup
  guide and the root scripts `vm-runner`, `test:vm-runner-host`,
  `ci:vm-runner-route` and `ci:vm-runner-watch`, and marks the three
  features `retired` (RFC-0000 REQ-GOV-028); the workflow check keeps
  REQ-VMR-022's rule that no job requests a self-hosted runner and
  passes with no `macos-vm.yml`, and the guide check passes once the
  command and the guide are both gone and fails while one remains
  without the other. The maintainer runs `cleanup` before
  that pull request reaches his checkout, deletes the App and its key,
  the images and the state directory, removes the helper and the
  hypervisor (a step he authenticates) and deletes the runner account.
  An amendment the commander accepts then sets this RFC's status,
  rewrites RFC-0004 T28 and removes the RFC-0008 rows and the
  test-isolation exemption of "Changes other documents need". The
  fork-approval setting stays as #486 set it.

### Tests

Unit tests of the controller run on all three OSes against recorded
hypervisor and GitHub responses, with file-mode, account and link
assertions skipped on Windows through the platform-skip helper, which
records the OS and the reason (REQ-BLD-080). REQ-VMR-001 and 010 are
`[property]`: the first over seeded generated configurations, at least
100, and the second over the whole finite domain of `route`'s inputs,
whose classes `TC-0043-10` lists (REQ-BLD-236).

Environment tests live in the workspace's `test/e2e/` and run only
through `npm run test:vm-runner-host`, which the maintainer starts in the
runner account on the runner host and which sets the opt-in variable
`VIEWSESH_VM_RUNNER_HOST`. Without that variable every one of these
files skips with its reason, so `features:check` inside
`npm run check`, and any other run of these files on any machine, runs
them as skips, whatever the feature's status; `npm test`'s file
patterns leave `test/e2e/` out. They need the runner account's real
home (its keychain, state directory and image store), which the
temporary `HOME` of RFC-0008's test-isolation module would hide, so
`test:vm-runner-host` runs `node --test` without that module. Accepted
REQ-BLD-210 requires the module of every root script that runs
`node --test`, so the script lands only together with the RFC-0008
amendment that exempts it ("Changes other documents need"). The script
runs its files one at a time, TC-0043-15's first and TC-0043-17's
last, since the cases marked "(REQ-VMR-015)" read what that `qualify`
left and TC-0043-17's `update` moves the checkout the run started
from. They start while the variable
`MACOS_VM_RUNNERS_ENABLED` is `false` and `run` is stopped, so no `main`
run is routed; a test that starts `run` or `qualify` itself says so, and
since a writer's `vm-probe` dispatch or re-run would be served during
it, such a test fails when the controller serves a job the test did not
ask for. Cases that need a workflow run use `vm-probe` dispatches the
maintainer makes from his own session, which the test then reads
through the App's read token.

A host test that starts `qualify` or `run`, or needs a `vm-probe`
dispatch, skips with the reason "no host receipt" while the state
directory holds no host receipt. Only a passing `qualify` writes the
receipt, and the first one runs at bring-up step 13, which waits for
the acceptance of step 12 and the listener ruling; so no host test
registers a runner or opens the probe's listener before both. The
maintainer makes the test run at step 14, and the guide's section for
that step says so. The host tests the test plan marks "(REQ-VMR-015)"
read the log, the state and the summary of the one `qualify` that
TC-0043-15's host test starts in that run; they start none of their
own.

Some `[environment]` observations need another account or a switched-on
host. The test plan marks them "bring-up evidence": the maintainer or
the session commander makes them at the bring-up step named, and they
are recorded under `## Environment evidence` of the evidence pull
request (step 15) or, for step 16, of the pull request that sets the
features `passing`. `features:check` reads test files only and accepts
a skipped test, so a host test's existence proves nothing. A feature
goes `passing` only after a `npm run test:vm-runner-host` run on the
runner host has passed every host test the feature lists, none of them
skipped, and the pull request that sets it records under
`## Environment evidence` that run's command, its exit status and each
host test's result, test names and results only (the address rule of
"Network"), beside the bring-up evidence of steps 1 to 16; the author
of that pull request copies them from the maintainer's run of step 14,
and its reviewer checks them against the feature's list. Bring-up
evidence that waits for an event after step 16, the first failing VM
job of TC-0043-09, is recorded when that event occurs and gates no
feature. Until then the feature
stays `failing`
([principle P8](../docs/design-principles.md#evidence)).

### Changes other documents need

- When the workflow and its scripts land, one amendment of
  [RFC-0008](0008-repository-build-release.md) adds the pointer to this
  RFC that D2f16-018 defers, a `macos-vm.yml` row to its "CI workflows"
  table (REQ-BLD-050) and rows for `vm-runner`, `test:vm-runner-host`,
  `ci:vm-runner-route` and `ci:vm-runner-watch` to its "Script contract"
  (REQ-BLD-030); these rows change no requirement.
- With the controller's pull request (bring-up step 8), which adds the
  root script `test:vm-runner-host`, the same RFC-0008 amendment changes
  one requirement, in its "Test isolation" section: a new requirement,
  which takes the next free ID of RFC-0008's `REQ-BLD` range (number
  245 as `main` stands, reserved by that amendment and written here
  without its prefix because `check:refs` rejects an ID no RFC yet
  defines), replaces Accepted
  REQ-BLD-210 under RFC-0000's replacement rule and exempts
  `test:vm-runner-host`, by name and alone, from loading the
  test-isolation module, so that REQ-BLD-211's temporary `HOME`, which
  holds only while the module is loaded, does not apply to it; every
  other root script that runs `node --test` keeps the module, and the
  unit tier still fails naming any other script that lacks it. The
  amendment follows RFC-0000's review and acceptance, and until it is
  accepted the script is not added, so bring-up step 14 waits for it.
- #486 changes `.github/settings.json`, the `tools/repo-settings` schema
  and writer and RFC-0008's settings text so that the repository settings
  tool holds fork approval at all outside contributors. It is a
  prerequisite of the first VM job (step 1).
- An amendment of [RFC-0016](0016-change-delivery-lifecycle.md) lists the
  controller workspace among the paths whose pull requests fill
  `## Environment evidence`. Until then the enforcing controls are the
  host receipt (check 6), without which `run` serves nothing, and review
  of the evidence pull request.
- The workflow, `runs-on`, runner-configuration and setup-guide checks
  join `tools/repo-check`'s unit tests, inside `test:unit` and so
  `npm run check`.
- `docs/features.json` groups these rows in three features: the controller
  (REQ-VMR-001 to 004, 006, 008, 016, 026), the workflow (REQ-VMR-009 to 011,
  022), and the host (REQ-VMR-013 to 015, 017, 019 to 021, 023 to 025, 027,
  028). Their code lands in that order, the variable unset throughout, with one
  exception: the `setup` command and the setup guide of REQ-VMR-028 land first
  (bring-up step 1), while the row stays in the host feature because its proof
  needs the runner host. Every feature holds `[environment]` rows that need the
  other two features' code on the runner host, so all three stay `failing`
  until the host test run that follows the first qualification ("Tests") and
  pass together.

## Alternatives

Each option is weighed against the throwaway VM runners chosen.

- Do Nothing: the GitHub-hosted macOS jobs, best effort, and the local
  macOS check on the maintainer's Mac (#473). They cost nothing more and
  stay in place. Their drawbacks are the ones that started this work:
  hosted macOS jobs that find no runner (S12, S13), and a local check
  that runs `main`'s code outside any VM and puts no result on the
  commit's run page. VM runners add an Actions result on the commits
  they sample and jobs that run in a VM under an account that cannot read the
  maintainer's files.
- GitHub's larger hosted macOS runners: rejected. They are billed per
  minute also for public repositories and need a paid plan, which
  D2f16-006 rules out; the
  [Tart record](../docs/engineering/tool-evaluations/tart.md#alternatives)
  holds the figures.
- The local macOS check of #473 run inside a throwaway VM, with no GitHub
  registration: it would give the VM's isolation without the
  administration key. Not chosen: the commander ordered runners that
  GitHub dispatches to (#474, D2f16-009), which give a result on a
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
  App's key in the host keychain, as this design does. Its record lists
  what rules it out: it downloads the newest runner at each boot instead
  of a pinned one, its last release is from June 2025, and it is a
  desktop application, so the host preflight, the matching-job rule, the
  records and the qualification specified here would still be built
  around it. Orchard, weighed in the Tart record, is cluster software
  for several Macs, and Anka's free edition runs only on laptops while
  its Build edition is paid (D2f16-006); the records
  are under
  [tool evaluations](../docs/engineering/tool-evaluations/README.md).
- A guest network without a set-user-ID helper: rejected for v0.0. Tart's
  default shared network lacks the isolation from the host that its FAQ
  ascribes to Softnet (S3), and Softnet's other form, passwordless sudo,
  gives the runner account a wider privilege than one root-owned binary
  does (S26). The commander approved the set-user-ID install
  (D2f16-024).
- A bring-up from written steps alone, or from a shell script: not
  chosen. The commander asked for automation after his authentication,
  with a guided page only where that cannot be had (D2f16-024), and
  repository code is TypeScript (D7141-035), so the automation is a
  command of the controller workspace. Its cost is that this one command
  runs in the maintainer's own account with his authentication (RFC-0004
  T28, host-side code); whether he accepts that is pending his ruling
  ("Unresolved questions"), and the guide-only form is the fallback.
- A registration token with an ephemeral flag set inside the guest, which
  issue #474's original wording named (S12): replaced by a just-in-time
  configuration, which meets the same one-job intent, sets the limit on
  GitHub's side and puts no registration token in the guest (S5, S7).
- Widening `viewsesh-bot`, or organization-level runners: rejected
  (Design, "Registration identity"); the organization's default runner
  group admits only private repositories by default (S18), and repository
  runners serve one repository (S20).
- VM jobs inside `platforms.yml`, reporting through its failure issue:
  rejected for v0.0; a queued VM job would hold that workflow's later
  runs, and its macOS jobs are best effort by the commander's ruling
  (D1062-009, #473).
- An automatic routing pause after repeated `stalled` runs: dropped. It
  needed `route` to read earlier runs' watch outcomes, for which no
  API-readable carrier was found, and the variable already keeps `main`
  runs from waiting once the maintainer sets it. A later amendment may
  add the pause once such a carrier exists.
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
  starts `run` again (owner: maintainer for the host's uptime, session
  commander for the runs and their visibility; revisit trigger: the
  first qualification, with the start-at-login question below, and the
  status reader of #478). Reversal: Design, "Switching off and removal".

## Security and privacy

[RFC-0004](0004-threat-model.md) threat T28 is the security analysis, with
REQ-VMR-019 to 026 as its rules and each residual risk's owner and revisit
trigger. In short:

- Untrusted input: the code a VM job runs, everything a guest prints, and
  GitHub API responses. A job of `main` runs in a VM that exists for that
  job alone; the host takes from a guest only exit statuses and one capped
  byte stream, on which it bases no decision (REQ-VMR-016), and record
  fields come from GitHub's API under the character rule (REQ-VMR-021,
  026).
- The guest gets no host directory, device, keychain item, credential,
  transcript or corpus file (REQ-VMR-023) and reaches no private address,
  the host's own private and link-local addresses included, other than
  the gateway (REQ-VMR-024), a globally routable address of the host
  being untested (RFC-0004 T28); it can
  reach the host at the gateway address, a residual risk the commander
  accepted (D2f16-024). No real transcript reaches a VM
  job: the corpus tier stays out of CI (REQ-BLD-033, 035).
- The controller runs under the standard account `viewsesh-vmhost`, which
  can neither list nor traverse the maintainer's home and is separate
  from the account of the local macOS check of #473 (D2f16-007,
  D2f16-013).
- VM jobs hold `contents: read` and no secret, and no pull-request or fork
  event reaches a VM runner (REQ-VMR-021, 022, 025; D2f16-008).
- Stored data: the `viewsesh-runner` App's key, in the runner account
  only and never a GitHub secret (D2f16-015, D2f16-019, REQ-VMR-020); the
  state file, receipt, log and captured output, owner-only, the log and
  output kept 30 days (REQ-VMR-016). Logs and records hold IDs, names,
  hashes and times, no token and no job output (REQ-VMR-003).
- Network: `run` makes outbound HTTPS calls to GitHub and opens no port
  (REQ-VMR-006). `qualify`'s network probe opens the listener of Design,
  "Network" for at most 120 seconds, bound to the addresses under test,
  none of them globally routable, and answering only the controller and
  the guest; it is pending the commander's ruling.
- The VM workflow's `watch` job is the repository's only job with
  `actions: write`, used to cancel its own run (REQ-VMR-011); no job of
  that workflow holds `issues: write`.
- Code reaches the host outside a VM in two ways. In the runner account
  it comes through the first clone of bring-up step 9 and the
  `setup host` step run from it, which execute what `main` then holds
  with no diff read (RFC-0004 T28), and afterwards through `update`,
  which the maintainer confirms after reading the printed path and diff
  of every changed file of the start set
  (REQ-VMR-017). In his own account the `setup` steps of
  REQ-VMR-028 run from a fresh anonymous clone of the public repository
  at the head of `main`. What that commit holds (the `setup` code, the
  root `package.json` with any `prevm-runner` script, and `.npmrc`)
  runs as his user from the moment he starts the command, before and
  apart from any print or confirmation, with his home, his login
  keychain and his `gh` session in reach, and the guide comes from the
  same commit. The printing, the confirmation and the system's prompt
  bound what a faithful step does: it shows each command first, gains
  administrator rights only through that prompt, and holds no key,
  token or password. They are no control on a harmful merged change,
  which only review of what merges bounds (RFC-0004 T14). RFC-0004 T28
  records this residual with its owners and triggers, and it is part
  of the pending ruling on these steps in his administrator account
  ("Unresolved questions"), with the guide-only form as the fallback.

## Test plan

Verification cases for the 24 requirements live in
[TC-0043-01](../docs/engineering/rfcs/0043-ephemeral-macos-vm-runners-test-plan.md#tc-0043-01)
(`D8326-010`). Every failure clause has a negative
control there (`REQ-GOV-029`). The rows stay `failing` in
`docs/features.json` until their environment tests run on the runner host
(#474).

## Unresolved questions

Every item that names the commander as owner is pending his ruling;
nothing here is accepted.

- When do VM jobs become required and report failures (#474)? Today they
  open no issue (REQ-VMR-009), and a VM job's failure after a runner took
  it is seen only on the run page. Owner: commander, since it changes the
  macOS ruling of #473 (D1062-009). Needed by: no bring-up step; the answer is due
  when the 14 days of the suggested answer have passed after step 16.
  Suggested answer: after 14 days of `main` runs in
  which every routed VM job ended with the same result as its
  GitHub-hosted twin on the same commit, the session commander proposes
  an amendment that reports VM job failures and retires the GitHub-hosted
  macOS jobs, keeping the local check so that a later removal of the VM
  runners ("Switching off and removal") still leaves a macOS proof.
- What starts the controller at login (#474)? A restart, a logout or sleep stops
  service until the maintainer logs the runner account in and starts `run`
  again; the signal is a `stalled` run. Owner: commander (a persistent agent on
  his Mac). Needed by: no bring-up step; the answer is due after the first
  qualification (step 13), before the first restart of the host that follows
  step 16. Suggested answer: the maintainer logs the account in by hand after a
  restart, and a per-user LaunchAgent for `viewsesh-vmhost` starts `run`; as
  RFC-0014 does for its scheduled evaluation, the controller prints the property
  list and the load command, and the maintainer loads it after the first
  qualification.
- Does the commander accept the registration key's residual risk? The
  `viewsesh-runner` App's key sits in the account a guest escape lands
  in, and its permission also creates deploy keys (RFC-0004 T28;
  D2f16-015 sets the App and the key's place). Owner: commander, at the
  App's creation (bring-up step 7). Suggested answer: accept it for v0.0
  with T28's triggers; the fallback is the VM-wrapped local check of
  "Alternatives", which needs no key.
- Does the commander approve the probe's listener (Design, "Network")?
  `qualify`'s listener accepts connections on the host's own addresses
  that lie in the ranges REQ-VMR-024 names, so from the local network, for at
  most 120 seconds, answering only the controller and the guest, which
  D2f16-009's failure clause sends to him. The design keeps the
  listener off every globally routable address of the host, where it
  could be reached from the internet, the case D2f16-009 excludes;
  those addresses are listed `untested`, and that a guest cannot reach
  them is then unproved, the helper's own rule admitting globally
  routable IPv4 addresses, so REQ-VMR-024 leaves them outside its rule.
  The question therefore asks two things outright: whether the listener
  may open, and whether REQ-VMR-024 may leave the host's globally
  routable addresses outside its rule, unproved, as RFC-0004 T28
  records.
  D2f16-024 approved the helper's install and
  accepted the gateway reach, and names no listener. Owner: commander,
  before the first `qualify` (bring-up step 13). Suggested answer:
  approve this narrower listener as specified, bound to the probe, to
  addresses that are not globally routable and to the guest's address,
  and accept the untested globally routable addresses as T28's residual
  risk for v0.0, with its trigger, a host that holds such an address.
- Does the commander approve Tart's and Softnet's trial, and does that
  approval cover later releases? D2f16-005 keeps the trial and the
  version pins under the tool-evaluation process. Owner: commander, at
  bring-up step 5. Suggested answer: approve when the trial of Tart's
  record passes with Softnet in the runner account's session and both
  records carry the pinned versions and hashes; otherwise the work
  owner raises the roadblock RFI of D2f16-005. His approval covers the
  first trial; a later Tart or Softnet release passes under the
  tool-evaluation record with the work owner's review, and a failed
  trial of one raises the same roadblock RFI. Until he answers, each
  repetition of step 5 waits for his approval.
- Does the commander accept that the setup steps of his own account run this
  repository's code from `main` in his administrator account, `account` and
  `helper` with his administrator authentication? Each step prints every
  command, runs it only on his confirmation, gains administrator rights only
  through the operating system's own prompt and reads no secret (REQ-VMR-028;
  RFC-0004 T28, "host-side code"). The code runs from a fresh anonymous clone at
  the head of `main`, which the guide has him make. Whatever that commit holds
  (the `setup` code, the root `package.json` scripts and `.npmrc`) runs as his
  user as soon as he starts the command, before any print or confirmation, with
  his home, login keychain and `gh` session in reach; the print, the
  confirmation and the guide, which comes from the same commit, are no control
  on a harmful merged change, which rests on review of what merges alone
  (RFC-0004 T14), and the ruling covers this residual. A local change that no
  pull request carried, made by anything running as him to that clone or to
  what runs it in his account (his shell profile and `PATH`, Node and npm
  settings, git
  configuration), would run with what he confirms and authenticates; the clone
  made with `git` alone is the control against the first, nothing in this design
  checks the second, and `setup`'s own checkout check cannot prove the absence
  of either. Owner: commander, before bring-up step 2, whose gate, like those of
  steps 4 and 6, waits for this ruling. Suggested answer: accept it as the
  consequence of D2f16-024's automation. If he declines, these steps become
  guide-only: he runs the commands the guide's sections give and runs no `setup`
  step in his own account.
- Which guide-only parts can become setup steps: should `setup check`
  also run in the account of the local macOS check (#473), can part of
  the image build become one, and can the parts that happen in the
  runner account before it holds a checkout (the two tests of step 2,
  Tart's and Node's installs of steps 4 and 6)? Today those parts, the
  check account's three read attempts (bring-up step 9) and the image
  build (step 10) are by hand from the guide. Owner: session commander,
  review after, since each is a call on D2f16-024's "where the platform
  allows", on the findings of the implementer of #504: at the pull
  request of bring-up step 1 for the first and the third and, for the
  second, after the first image build. Suggested answer: run
  `setup check` in the check account as well once #473's account
  exists, since its reads need no administrator rights, by an amendment
  of the setup table; keep the image build in `IMAGE.md` for the first
  image, and move to a setup step by amendment whatever that build
  shows to need no manual first-boot step; keep the parts before step 9
  in the guide, since a setup step for them would need a second
  checkout in an account that is not yet proved separate.
- Does the commander accept the gateway ports that the virtual network
  itself needs? Whether its own address assignment or name resolution
  answers at the gateway is unmeasured; if it does, those ports stay
  listed and D2f16-024's failure clause stops bring-up at the first
  `qualify` (step 13). Owner: commander, before step 13. Suggested
  answer: accept the ports the virtual network itself needs, listed by
  number in the qualification evidence. Until he accepts them, bring-up
  stops at the first qualification.
- Which component carries the controller's commands into a guest, what
  becomes of the guest account's password, and where does the hypervisor
  keep its store? Tart's guest-command feature may need an agent inside
  the image; none is pinned or evaluated yet, and whether it forwards
  standard input is unmeasured, as are the location of the VM store and
  control sockets, the hypervisor's install location and whether a VM
  ends when its controller is killed. Owner: implementer, from the
  results of Tart's trial, which the maintainer runs (bring-up step 4).
  Needed by: the controller's pull request (bring-up step 8).
  Suggested answer: Tart's guest agent, pinned by version and SHA-256 in
  the runner configuration by an amendment of this RFC, with the guest
  password generated at build time and stored nowhere; if the agent
  cannot carry the configuration on standard input, the amendment names
  the replacement and adds its scan to `qualify`; a store or socket
  outside the runner account's home joins check 3; the same amendment
  gives the hypervisor's binary a hash and ownership rule in check 4,
  like the helper's; and if a VM outlives a killed controller, RFC-0004
  T28 keeps that as its recorded risk until the next sweep.
- Which values hold on the real host? The defaults of "Configuration",
  the 90-minute and two-hour figures, how long an unused just-in-time
  configuration stays valid (if shorter than `limits.assignmentSeconds`,
  that default drops below it), whether a just-in-time runner updates
  itself at job start (if it does, the rebuild-by date of REQ-VMR-013
  becomes a notice only), whether VMs keep booting while the runner
  account's session is in the background, whether the helper gives a
  guest an IPv6 route, whether the full scan of the gateway's TCP ports
  ends within its 300 seconds, whether the hourly request budget of
  "Lifecycle" holds beside discovery polling, and how soon GitHub
  concludes the `limit` trial's run after `setup trials` cancels it (if
  later than the trial wait allows, the `suite` trial's wait is
  lengthened by amendment). Owner: maintainer, at the first
  qualification.
  Suggested answer: keep the defaults until then, and have the session
  commander amend them from the measurements.
- Which runner group does the repository just-in-time call take? No page
  read states the value for a repository-level runner (S7). Owner:
  implementer. Needed by: the controller's pull request (bring-up
  step 8) for the call's form, and the first qualification (step 13)
  for the value. Suggested answer: try the default group's ID at the first
  qualification, read it back from the response and add it to the host
  settings by an amendment of their key table.
- Does the platform-skip helper record a host-level skip? The
  controller's environment tests skip without their opt-in variable on
  every host, under `features:check` and any other run of their files
  (Design, "Tests"), and the helper records an OS and a reason
  (REQ-BLD-080). Owner: implementer; revisit at the first environment
  test commit. Suggested answer: the tests record the skip through the
  helper with the reason "runner host only", and if the helper cannot
  record a skip that is not tied to an OS, a new requirement extends it
  first.
- Who is alerted when the image's rebuild-by date nears, a run stalls, or
  a `job-limit` or `lookup-missed` event is logged? `status` and the run
  page hold them, the maintainer relays the events by word
  (REQ-VMR-004, 026), and only a `job-refused` record gets an issue
  (REQ-VMR-021). Owner: session commander; revisit with the status
  reader of #478. Suggested answer: that reader also reports the
  conclusion of the VM workflow's latest run (a `stalled` watch ends its
  run `cancelled`) and, from a non-secret summary the controller may
  publish later, the `rebuild-due` record and the events.
- At acceptance, how are the security rows checked against T28? They stay
  in this RFC (D2f16-020), and REQ-SEC-150's threat-table check reads
  `REQ-SEC` IDs only, so a lost T28 mapping of a `REQ-VMR` row fails no
  check. Owner: session commander, in the acceptance amendment.
  Suggested answer: a new `REQ-SEC` requirement extends the check to the
  `REQ-VMR` IDs T28 names.

## Supplements

- [Test plan](../docs/engineering/rfcs/0043-ephemeral-macos-vm-runners-test-plan.md):
  `TC-0043-01` (verification cases for the 24 requirements).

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
  architectures, runner updates and the 63-day rule); GitHub Docs;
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
  <https://github.com/nobul-tech/viewsesh/issues/474>; 2026-12-30, body
  edited 2026-12-31 (the original wording named an `--ephemeral` runner;
  the body now reads "one-job just-in-time runner"); read with
  `gh issue view` on 2026-12-31; archive: none (#225).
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
- S16: `.github/workflows/platforms.yml` at `9458d6f9`, the commit in
  which #473 merged as #507 (triggers, `concurrency`, the `test` and
  `bootstrap` jobs and their zizmor ignores, and the twin jobs
  `test-macos` and `bootstrap-macos`).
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
- S24: `docs/decisions.md`, rows `D1062-009`, `D1062-010`, `D2f16-005` to
  `D2f16-009`, `D2f16-013`, `D2f16-015`, `D2f16-018` to `D2f16-020`,
  `D2f16-024` and `D2f16-025`.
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
- S28: Managing private keys for GitHub Apps (a generated key is
  downloaded as a PEM file; a key is deleted in the App's settings after
  a new one is generated); GitHub Docs;
  <https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
- S29: Rate limits for the REST API ("GitHub Apps authenticating with an
  installation access token use the installation's minimum rate limit
  of 5,000 requests per hour"); GitHub Docs;
  <https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api?apiVersion=2022-11-28>;
  undated; read 2026-12-31 in a real browser (Chrome DevTools MCP);
  archive: none (#225).
