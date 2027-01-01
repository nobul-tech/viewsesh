# RFC-0008 Reference: Repository, build and release

- Supplement to: [RFC-0008](../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0008)

## REF-0008-03

Archived 2026-12-09 MCP deny probe (referenced from
[RFC-0008, "Branches and merging"](../../../rfcs/0008-repository-build-release.md#branches-and-merging)):

Historical MCP deny probe (2026-12-09, before D717a-002 superseded
REQ-BLD-073): mission 7141-54-followups probed MCP deny rules with a
throwaway stdio server named `github` offering `get_me` and
`merge_pull_request`, run twice with and without the deny rule:

- Claude Code 2.1.339 (`claude -p`, `--settings`, both tools in
  `--allowedTools`): `mcp__github__merge_pull_request` in
  `permissions.deny` removed the tool while `get_me` ran; deny won
  over allow.
- Cursor agent CLI 1.x 2026.12.09-ee3ce49
  (`agent -p --trust --force --approve-mcps`):
  `Mcp(github:merge_pull_request)` in `.cursor/cli.json` refused the
  call while `get_me` ran; `.cursor/mcp.json` loaded only when the
  probe directory was its own git repository.

Left unprobed in that 2026-12-09 check: the Cursor editor, Cursor agent
CLI 2.x, Antigravity (added by D40ff-001), the live GitHub MCP server
or connector, and server-glob rules.

## REF-0008-04

Candidate-tool research notes for StrykerJS 10.1.1 (referenced from
[RFC-0008, "CI workflows"](../../../rfcs/0008-repository-build-release.md#ci-workflows)):

The mutation jobs report surviving mutants of the lines a branch changes.
The candidate tool, StrykerJS, shapes them as follows. Its tool evaluation
is still to do (RFC-0008, "Unresolved questions"); these notes on StrykerJS
10.1.1 were read 2026-12-09 by delegate e44a-1-stryker-notes of mission
7141-73 from its
[configuration](https://stryker-mutator.io/docs/stryker-js/configuration/),
[incremental](https://stryker-mutator.io/docs/stryker-js/incremental/) and
[Vitest runner](https://stryker-mutator.io/docs/stryker-js/vitest-runner/)
pages:

- StrykerJS mutates given line ranges (`--mutate <file>:<start>-<end>`)
  but has no option for "changed since a git base", so `npm run mutation`
  computes the ranges from `git diff`.
- StrykerJS fails a run below `thresholds.break` only when that is set
  (default `null`), so REQ-BLD-101 counts survivors on changed lines
  instead of a score.
- Its Vitest runner always measures coverage per test, which gives each
  mutant its tests' requirement IDs.
- Its incremental baseline stays out of git while its Vitest test IDs
  change between runs (StrykerJS issue #6004).

## REF-0008-05

Resolved questions from v1.1 through v1.22 (referenced from
[RFC-0008, "Unresolved questions"](../../../rfcs/0008-repository-build-release.md#unresolved-questions)):

v1.1 closes these v1.0 questions. The commander's turn-45 answers
settled the repository model (D7141-057), the OS versions (the
since-superseded D7141-059; D7141-085 below), update checks (D7141-061;
RFC-0010), npm publishing (D7141-057: the CLI, as `viewsesh`), required
approvals, the badge and Discussions (D7141-062) and the security
settings (D7141-075); his turn-46 answers settled the linter, the test
runner and the packager (D7141-069: Biome, Vitest, Electron Forge), the
security-release exception to the age rule (D7141-070, "Toolchain") and
[RFC acceptance](../../../rfcs/0000-rfc-process.md#lifecycle) (D7141-071).
The changes made with v1.1 settled RFC-0007's bot exemptions (RFC-0007 v1.2)
and the methodology's build-hash sentence (v0.7), and GitHub's runner list
settled the hosted runners: `xcode-27` runs macOS 27, `windows-11-arm`
exists, and macOS x64 left the platforms.

v1.2 closes three more. RFC-0005 v1.2 adopted the bot exemption for
REQ-HRN-016 ("Bot pull requests"). RFC-0002 v1.7 replaced the Perl
line-hash recipe with standard-library Python (D7141-058). Bootstrap
installs no toolchain: it checks the Node release (REQ-BLD-071) and
installs dependencies, as AGENTS.md's row says from mission 7141-45's
change on; Python needs no bootstrap check, since the oracle runner fails
naming the `.python-version` release when it finds none ("Toolchain"),
and cloud agent environments set Node and Python in their own setup.

v1.4 closes six more, five from the commander's turn-48 answers. D7141-083
settles two ("Languages"): it allows the bootstrap twins and the JavaScript
files a tool requires, and the packaged app's one-line launchers. D7141-085
settles two platform questions ("Supported platforms"): the latest macOS, on
Apple silicon only; and Ubuntu 26.04 and 24.04, with 22.04 dropped. The session
commander closed the third, reading "Windows 11" as every feature update
Microsoft services (review after); in v1.5 the commander's D7141-101 replaced
that reading with the two newest feature updates. D7141-084 keeps agents on the
commander's authenticated GitHub access for now; only their GitHub sign-in
changes when they move to an agent token ("Branches and merging").

v1.8 closes one more. The commander's D7141-103 settled "Squash merges
or merge commits?": squash only, each squash commit built by RFC-0007's
`attest squash-body` and checked on `main` by `attest check-commit`
("Branches and merging", "Rulesets"), as the question's suggested answer
proposed (7141-5 section 3, agentic development section D). Pull
requests #1 to #4 merged by rebase before it.

v1.15 closes one more. The npm name `viewsesh`, under which D7141-057
publishes the CLI, was unregistered on 2026-12-09; the commander reserved
it on 2026-12-10, and REQ-BLD-083 applies from the first release that
publishes it.

v1.16 closes one more. RFC-0005 v1.7's "Gate decisions" and "Mutation
gate decision" in RFC-0008 answer "When does the mutation gate move to
`enforce`?": `gates:review` makes the decision due after fourteen
`mutation-full` runs on `main`, the session commander's reading of
D7141-139's "nightly baseline" (review after), and its issue names the
evidence, the default, the action, the owner and the due date.

v1.17 closes one more. The commander's D7141-122 settled "Which release
tool?": the release-please CLI, not its Action, run by `ci:release`
("Versions and changelog", "Script contract").

v1.20 closes one more. The commander's D717a-001, superseding D7141-017,
settled "How does the CI review action get Anthropic access?": CI keeps
only the single `main`-scoped Anthropic OIDC federation rule, and pull
request reviews stay session-driven with no CI review action and no second
federation rule ("CI workflows"; narrowing D7141-142). v1.26: D65ce-024
partly reverses that answer with one advisory API review under the same
rule ("CI workflows", RFC-0016 REQ-DLV-070 to 075).

v1.22 closes one more: D717a-014 bars unapproved `<30d` transitives in v0.0.

## REF-0008-06

Runbook for the local macOS check's dedicated account and scheduled job
(referenced from
[RFC-0008, "Local macOS check"](../../../rfcs/0008-repository-build-release.md)
and [REF-0008-08](#ref-0008-08); REQ-BLD-240, 241; D2f16-013). The
commander runs it once on the maintainer's Mac. Every row marked `sudo`
needs his authentication, and agents document these commands and run none
of them. The names are the defaults: account and group `viewsesh-check`,
home `/Users/viewsesh-check`, runner checkout
`/Users/viewsesh-check/viewsesh`. Manual-page sources are RFC-0008's S25.

Steps 1 to 15 below specify the setup. #483 delivers them as one setup
command, which the commander starts and authenticates once, plus an
easy-to-follow, step-by-step HTML guide for any step the command cannot
run. The command runs each of those steps with its verify check and stops
at the first failure. Until it exists, the commander runs the steps by
hand. Either way the limits of D2f16-013 hold: the account gets no
credential and stays separate from the #474 runner host's account.

Before starting:

- Run the steps in a terminal of the commander's own, and close it when
  done: `sudo` keeps a short-lived authentication in that terminal.
- Install the Python of `.python-version` where every account can read
  it, such as under `/opt/homebrew` or `/usr/local`; an installation under
  the maintainer's home directory is closed to the account. The Node of
  `.node-version` is installed for the account by steps 8 and 9, because
  the `bootstrap` stage refuses any other release, a newer patch release
  of the Mac's own Node included.
- Leave Remote Login and File Sharing as they are; the account is given no
  access to either, and its shell refuses sign-in.

Create the group and the account:

| Step | Command | What it does | Verify |
| --- | --- | --- | --- |
| 1 | `sudo dseditgroup -o create -r "viewsesh local check" viewsesh-check` | Creates the group `viewsesh-check`; the group ID is assigned automatically | `dseditgroup -o read viewsesh-check` prints the record; note its `PrimaryGroupID` as `<gid>` |
| 2 | `sudo sysadminctl -addUser viewsesh-check -fullName "viewsesh local check" -shell /usr/bin/false -home /Users/viewsesh-check -password -` | Creates the account as a standard user (no `-admin`) with that home path and a login shell that refuses sign-in. `-password -` asks for the password at a prompt, so it reaches no command line or file; enter a long random one and discard it, since nothing signs in as this account | `id viewsesh-check` prints the account |
| 3 | `sudo dscl . -create /Users/viewsesh-check PrimaryGroupID <gid>` | Makes `viewsesh-check` the account's primary group in place of `staff` | `id viewsesh-check` shows `gid=<gid>(viewsesh-check)` and lists neither `staff` nor `admin` among its groups |
| 4 | `sudo dscl . -create /Users/viewsesh-check IsHidden 1` | Sets the account record's `IsHidden` property, which keeps the account off the login window | `dscl . -read /Users/viewsesh-check IsHidden` prints `1` |
| 5 | `sudo createhomedir -c -u viewsesh-check` | Creates and fills the home directory | `ls -ld /Users/viewsesh-check` shows mode `drwxr-x---`, owner `viewsesh-check` and group `viewsesh-check`, so the home is closed to other accounts; if the group or the mode differs, `sudo chown -R viewsesh-check:viewsesh-check /Users/viewsesh-check`, then `sudo chmod 750 /Users/viewsesh-check` |
| 6 | `sudo sysadminctl -secureTokenStatus viewsesh-check` | Reads whether the account holds a secure token; it needs none, as it never unlocks the disk | the output says the token is disabled |

Give the account its checkout and tools. `<release>` is the Node release
`.node-version` names, and the Node of these steps lives under the
account's home, so the job runs the pinned Node whatever the Mac's own
Node is:

| Step | Command | What it does | Verify |
| --- | --- | --- | --- |
| 7 | `sudo -u viewsesh-check -H git clone https://github.com/nobul-tech/viewsesh.git /Users/viewsesh-check/viewsesh` | As the account, with `HOME` set to its home, clones the public repository anonymously into the runner checkout | `sudo -u viewsesh-check git -C /Users/viewsesh-check/viewsesh rev-parse HEAD` prints a commit |
| 8 | `sudo -u viewsesh-check -H mkdir -p /Users/viewsesh-check/.local/node`, then `sudo -u viewsesh-check -H curl -fsSL -o /Users/viewsesh-check/.local/node.tar.xz https://nodejs.org/dist/v<release>/node-v<release>-darwin-arm64.tar.xz` | Downloads the official Node archive of the pinned release, the file `.github/actions/setup-node` fetches in CI | `sudo -u viewsesh-check shasum -a 256 /Users/viewsesh-check/.local/node.tar.xz` prints the SHA-256 that `.github/tool-pins.json` records under `node.releases["<release>"].archives["darwin-arm64"].sha256`, read in the commander's own checkout. If it differs, delete the file and stop |
| 9 | `sudo -u viewsesh-check -H tar -xJf /Users/viewsesh-check/.local/node.tar.xz -C /Users/viewsesh-check/.local/node --strip-components 1` | Unpacks the verified archive, so `node` and `npm` are in `/Users/viewsesh-check/.local/node/bin` | `sudo -u viewsesh-check /Users/viewsesh-check/.local/node/bin/node --version` prints `v<release>` |
| 10 | `sudo -u viewsesh-check -H env PATH=/Users/viewsesh-check/.local/node/bin:/usr/bin:/bin npm --prefix /Users/viewsesh-check/viewsesh ci` | As the account and with its own Node, installs the checkout's pinned dependencies, which the checker needs to start | the command exits 0 |
| 11 | `sudo -u viewsesh-check -H mkdir -p /Users/viewsesh-check/.local/bin`, then `sudo -u viewsesh-check -H ln -s <absolute path of the pinned python3> /Users/viewsesh-check/.local/bin/python3` | Gives the account a `python3` of the pinned release in a directory it owns | `sudo -u viewsesh-check /Users/viewsesh-check/.local/bin/python3 --version` prints the `.python-version` minor release |

Install and load the job:

| Step | Command | What it does | Verify |
| --- | --- | --- | --- |
| 12 | `sudo -u viewsesh-check -H env PATH=/Users/viewsesh-check/.local/node/bin:/usr/bin:/bin npm --prefix /Users/viewsesh-check/viewsesh run --silent ci:local-mac-check -- --print-launchd > <file>` | Prints the property list as the account, with its own Node first on `PATH`, so `ProgramArguments` and the plist's `PATH` name that Node; the redirect writes `<file>` as the commander, and the install, load and unload commands show on the terminal. The command itself writes nothing | `plutil -lint <file>` reports OK. Before installing it as root, read what `plutil -p <file>` prints, which is the parsed property list and not the XML text, and compare its key set with the plist table of REF-0008-08: exactly `Label`, `UserName`, `GroupName`, `ProgramArguments`, `WorkingDirectory`, `EnvironmentVariables` (`PATH` and `HOME` only) and `StartCalendarInterval`, with `UserName` and `GroupName` `viewsesh-check` and `ProgramArguments` starting with `/Users/viewsesh-check/.local/node/bin/node`. Any other key, or a different value, stops the install |
| 13 | `sudo install -m 644 -o root -g wheel <file> /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist` | Copies the plist into place, owned by `root:wheel` and writable by root alone, so no other account can change what the job runs | `ls -l` on the installed file shows `-rw-r--r-- root wheel` |
| 14 | `sudo launchctl bootstrap system /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist` | Loads the job into the system domain, after which it runs daily at the set time | `sudo launchctl print system/tech.nobul.viewsesh.local-mac-check` prints the job |
| 15 | `sudo launchctl kickstart system/tech.nobul.viewsesh.local-mac-check` | Starts one run at once, the first proof after installing | when the run ends, the first line of `check.log` names user and group `viewsesh-check` and `status.json` reads `ok: true` (read both as in the next table). If no `check.log` appears, use the "Diagnose" row |

Afterwards:

| Task | Command | Notes |
| --- | --- | --- |
| Read the status or the log | `sudo -u viewsesh-check cat -v /Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check/status.json`, and the same for `check.log` | The account's home is closed to other accounts. Treat both files as data from an untrusted source; `cat -v` shows control characters as text instead of sending them to the terminal |
| Diagnose a run that leaves no `check.log` or a stale status | `sudo launchctl print system/tech.nobul.viewsesh.local-mac-check` shows the job's state and last exit status; `sudo launchctl kickstart -k system/tech.nobul.viewsesh.local-mac-check` stops a hung run and starts a new one; `sudo -u viewsesh-check -H env -i HOME=/Users/viewsesh-check PATH=<the PATH of the installed plist> /Users/viewsesh-check/.local/node/bin/npm --prefix /Users/viewsesh-check/viewsesh run ci:local-mac-check -- --state-dir /Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check` runs the job's command in the terminal | Under launchd, output printed before `check.log` exists is discarded, so an early failure (a refused option, an unwritable state directory, npm or Node missing) shows only as an exit status; the terminal run prints the error |
| Run `npm run check` before a release (REQ-BLD-243) | bring the runner checkout to the release's commit (`sudo -u viewsesh-check -H git -C /Users/viewsesh-check/viewsesh fetch origin`, then `... reset --hard <commit>`, then step 10), then `sudo -u viewsesh-check -H env -i HOME=/Users/viewsesh-check PATH=<the PATH of the installed plist> /Users/viewsesh-check/.local/node/bin/npm --prefix /Users/viewsesh-check/viewsesh run check` | Runs as the account, so `main`'s code stays away from the maintainer's files. Record the commit, the account and the exit status in the release's validation report; if it fails, the release waits for a fix and a repeat run. Afterwards update the runner checkout |
| Run the check by hand | step 15 | Runs as the account with the plist's environment and writes the same state directory as the scheduled runs |
| Update the runner checkout | `sudo -u viewsesh-check -H git -C /Users/viewsesh-check/viewsesh fetch origin`, then `... reset --hard origin/main`, then `... clean -ffdx`, then step 10 | Moves the checker to the head of `main` and discards every local change in the working tree, `node_modules` included; the state directory under `.git/` stays. Take it when the first line of `check.log` shows a checker revision behind `main`. It runs git and npm as the account and trusts the account's `.git/` and configuration files, so after an unexplained failure or any sign of tampering use "Remove the account" and set up afresh |
| Renew after `.node-version` or `.python-version` changes | for Node, remove `/Users/viewsesh-check/.local/node` as the account and repeat steps 8 and 9 with the new release; for Python, install the new release where the account can read it and repoint the link of step 11; then update the runner checkout, and when the Node moved, "Remove the job" and steps 12 to 14 | The plist names the Node binary that printed it. The account's own Node sits at a fixed path, so a new release unpacked there keeps the plist valid, and reprinting it is the safe habit; an upgrade of the Mac's own Node (`brew upgrade node`) leaves the job untouched. Until the renewal the `bootstrap` or `versions` stage fails with the mismatch it names |
| Unload the job | `sudo launchctl bootout system/tech.nobul.viewsesh.local-mac-check` | Stops the schedule until the next restart only: the plist stays in `/Library/LaunchDaemons`, from which launchd loads it again at boot. To stop the job for good, remove it |
| Remove the job | unload it, then `sudo rm /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist` | |
| Remove the account | remove the job, then `sudo sysadminctl -deleteUser viewsesh-check -secure`, then `sudo dseditgroup -o delete viewsesh-check` | Deletes the account with its home, checkout, Node and state directory, then its group |

Limit: step 8's comparison of the archive's SHA-256 with
`.github/tool-pins.json` is made by eye. No script does for the account
what `.github/actions/setup-node` does in CI; owner: the session
commander, revisited with #483.

The account's own npm cache and logs (`/Users/viewsesh-check/.npm`) grow
slowly and are never pruned; removing that directory as the account is
safe at any time.

## REF-0008-07

CI workflows of `platforms.yml`: the workflow check's defect table, the
evidence behind the job split and the `report-failure` cases (referenced
from
[RFC-0008, "CI workflows"](../../../rfcs/0008-repository-build-release.md#ci-workflows);
REQ-BLD-237 to 239 and 244; D1062-009). RFC-0008's Design cites this
section as its defect table. Sources named S23 to S26 are RFC-0008's.

The workflow check resolves each job's `runs-on` through its matrix keys,
`matrix.include` entries included, and reports each defect under one
requirement, so one case never reports twice. Two rules settle the cases
that could fall under two rows. A job on a macOS runner is judged under
REQ-BLD-237 alone: a permission on it, `issues: write` and `write-all`
included, and a job of `needs` such as `test` that gains a macOS runner
are REQ-BLD-237 findings, and a job with a REQ-BLD-237 finding is left
out of the REQ-BLD-239 comparison of `needs` and the condition. A fault
in `report-failure`'s own `needs` or condition is REQ-BLD-239's,
whichever job it names. The condition is compared whole: the check
builds the expected condition from the required job IDs and compares it
with the workflow's `if:` after normalizing whitespace and allowing the
`!= 'success'` comparisons in any order, so any other difference is a
finding:

| Defect the workflow check finds | Reports under | Repair, followed by `npm run check` |
| --- | --- | --- |
| A job on a macOS runner without `continue-on-error: true`, with a `timeout-minutes` other than 20, with any permission beyond `contents: read` (`issues: write` and `write-all` included), or missing a step of its required twin | REQ-BLD-237 | set the key, remove the permission, or add the step |
| A matrix that mixes a macOS runner with another OS, directly or through `matrix.include` | REQ-BLD-237 | move the macOS runner into a best-effort twin |
| A job with `continue-on-error: true` that runs on a Windows or Linux runner | REQ-BLD-237 | remove the key |
| A required job that lists a best-effort job under its own `needs:`, so that a macOS job no runner acquired would skip the required job and make `report-failure` report macOS noise | REQ-BLD-237 | remove it from `needs` |
| The `bootstrap` job with a `timeout-minutes` other than 20, or none | REQ-BLD-238 | set it to 20 |
| `platforms.yml` missing, or without a `report-failure` job | REQ-BLD-239 | restore the workflow, or the job, as this section describes it |
| `report-failure` without `issues: write`, which opening the issue needs | REQ-BLD-239 | add the permission to that job |
| A required job missing from `report-failure`'s `needs`, or from its condition | REQ-BLD-239 | add the job to both |
| A job in `report-failure`'s `needs`, or a result in its condition, that is not a required job's (a best-effort job such as `test-macos`, or `report-failure` itself) | REQ-BLD-239 | remove it |
| A condition that differs from the one the check builds (a dropped `!cancelled()`, a dropped `github.ref` or `github.repository` guard, values named by `==`, `&&` in place of `\|\|` between the result comparisons, an appended `\|\| true`) | REQ-BLD-239 | restore the condition |
| An `if:` on a required job, which would let it end as skipped | REQ-BLD-239 | remove the `if:`, or split the work into another job |
| `issues: write` on a required job of `platforms.yml` | REQ-BLD-239 | remove the permission |
| A `runs-on` the check cannot resolve, such as `${{ matrix.missing }}` (a matrix key the job does not define) or `${{ fromJSON(vars.RUNNERS) }}` (a value computed outside the file), or a label of no known OS | REQ-BLD-239 | name the runner by a literal label or a matrix key of the job |
| `issues: write` on a job of another workflow that the issue-writer list of RFC-0008's Design, "CI workflows", does not name, or at the workflow level of any workflow, `platforms.yml` included | REQ-BLD-244 | remove the permission |
| `permissions: write-all` at the workflow level of any workflow, `platforms.yml` included, or on a job that is no macOS job of `platforms.yml` | REQ-BLD-244 | name the permissions the job needs |

`bootstrap` sets `timeout-minutes: 20` (REQ-BLD-238), and so does
`bootstrap-macos`, as every best-effort job does (REQ-BLD-237). The limit
was 15, which the Windows `bootstrap` leg of run 52800610785 exceeded
(S23), and 20 is the limit the `test` job of `platforms.yml` already set
at `c5e9107b`. In the runs read, the limit did not cover queue time: each
job no runner acquired ended about 15 minutes after its creation, under a
limit of 15 and of 20 alike (S23); GitHub's documentation does not say so,
so this is an observation of those runs.

The macOS work leaves the required matrices because one matrix job has one
result. In runs 52800610785 and 52632566577 a matrix with a failed Windows
leg and a macOS leg no runner acquired gave `needs.test.result` the value
`abandoned`, so while `xcode-27` shared the `test` and `bootstrap`
matrices a macOS leg without a runner hid Windows failures on `main` from
`report-failure` (S23); that `abandoned` wins over `failure` in every
matrix is inferred from those runs and from the runner's result-merging
code (S26). `continue-on-error` keeps a failed macOS job from failing the
run (S24). Its effect on a job that times out or gets no runner is
unproven, so a run may still show as failed or cancelled after a macOS
outage; the failure issue, and not the run's mark, is the signal. The
report does not depend on `continue-on-error`, because no best-effort job
is among the jobs `report-failure` needs.

A run on `main` whose required job fails, times out or never gets a runner
opens one issue, or comments on it while it stays open, from a
`report-failure` job that alone in `platforms.yml` holds `issues: write`
(REQ-BLD-239, 244). Its body also names the predetermined action, a
fix-forward pull request; the owner, the session commander, who owns the
issue and its due date while the maintainer repairs a fault of the Mac
(D1062-009); and the due date, seven days after the issue opened
([RFC-0014](../../../rfcs/0014-harness-evaluation.md), "Actions"; D7141-152), so
RFC-0014's `status.json` and `session-context` report it like any other
open action (REQ-HRN-243, 244). The body names the run, its event and the
commit and not the job results, so telling a runner outage (`abandoned`)
from a code fault means opening the run; adding the needed results to the
body through `env:` (REQ-BLD-053) belongs with follow-up F1 of the rollout
supplement. The fixed title, `platforms: macOS or Windows tests fail on
main`, stays in this version although a macOS failure never opens it and
an Ubuntu `bootstrap` failure does: `harness:status` and the tests match
the exact title, and renaming it means migrating the open issue, which a
follow-up carries.

`report-failure` lists under `needs:` the required jobs alone, and its
condition is the one RFC-0008 gives in Design, "CI workflows".

Each part answers one case of REQ-BLD-239 (S23, S24):

| Case | What the condition sees | Outcome |
| --- | --- | --- |
| A required job fails | `needs.<job>.result` is `failure` | reports |
| A required job reaches `timeout-minutes` | the result is `cancelled`, and `cancelled()` stays false | reports |
| No runner acquires a required job | the result is `abandoned`, a value GitHub's documentation does not list, though the API and the web page show the job as cancelled; `cancelled()` stays false | reports |
| A required job is skipped, or ends with a value outside the documented ones | the result is `skipped` or that value, which differs from `success` | reports |
| Every required job passes | both results are `success` | silent |
| The run is cancelled as a whole | `cancelled()` is true by GitHub's documentation (S24); no run of this workflow has shown it for a job not yet started | silent |
| A run on another branch or in a fork | the `github.ref` or `github.repository` comparison is false | silent |
| Only `test-macos` or `bootstrap-macos` fails, times out or gets no runner (`abandoned`) | neither job is in `needs`, so both results read are `success` | silent |
| A manual run (`workflow_dispatch`) on `main` | the same condition; the body names the event | reports like a push |
| A rerun of a failed run | the condition is read again for the new attempt | comments again with the same run URL; the body names no attempt, and the repeat is accepted |
| `report-failure` itself fails | nothing reads its result | the report is lost and nothing signals it but the failed job on the run's page; a recorded limit, owned by the session commander, who opens the issue by hand and reruns the job on seeing one, and revisited with follow-up F1 of the rollout supplement |

The result domain is `success`, `failure`, `cancelled`, `skipped`,
`abandoned` and any value GitHub adds. The condition compares each result
with `success` instead of naming the failing values, so every value but
`success` reports, a value GitHub leaves undocumented, as it did
`abandoned`, included. Naming a status function also replaces the default
`success()` check, which would skip the job after any needed job that did
not pass (S24). The same documentation says `failure()` returns true if
an ancestor job fails (S24); that a condition built on it would miss the
cancelled and abandoned results is inferred from that sentence, since no
run in S23 used `failure()`. `test` and `bootstrap` carry no `if:`, and the
workflow check keeps it so (TC-0008-51). On macOS, the local macOS check
on the maintainer's Mac runs the tests once it is installed
(REQ-BLD-240; [REF-0008-08](#ref-0008-08)), and Windows and Linux stay
tested after each merge.

## REF-0008-08

Local macOS check: coverage, stages, options, child environment, files,
the scheduled job's account, printer and plist, and the limits of this
version (referenced from
[RFC-0008, "Local macOS check"](../../../rfcs/0008-repository-build-release.md);
REQ-BLD-240, 241, 243; D1062-009, D2f16-013). RFC-0008's Design cites
this section for the details its requirements name. Section names in
quotation marks are RFC-0008's, except "Scheduled job and its account",
which is the part of this section under that bold title; sources named
S25 are RFC-0008's.

What the check covers, and what it leaves out (P8):

- It runs the six stages below on the head of `main` at the time of the
  run. A revision that another merge replaces before the next run is
  tested only as part of that later head.
- It runs `npm test` and the Git-preservation check. It does not run
  `npm run check` (so macOS inventory parity is unproven, REQ-BLD-243),
  the end-to-end, packaging or file-tree jobs, or a release's smoke run.
  A macOS `[environment]` tag is met only by a test named
  `<ID> environment:` that runs on macOS (REQ-BLD-201); the best-effort
  macOS jobs run such tests when they get a runner, and a run recorded in
  a pull request is rollout evidence that changes no feature's status.
- Before the commander's setup ("Scheduled job and its account") nothing
  carries local macOS proof: the account does not exist yet, and a run
  under the maintainer's own user does not count, because it runs `main`'s
  code where his keychain and files are in reach (D2f16-013). The
  best-effort hosted jobs are the only macOS signal in that interval.
  Owner of this gap: the session commander; it ends when the setup is
  done (#483), a rollout step of
  [REF-0008-01](0008-repository-build-release-rollout.md#ref-0008-01).
- After setup the job runs daily. Nothing reads its `status.json` by
  itself yet; #478 adds that reader ("Unresolved questions"). Until then
  the session commander asks the maintainer for the status, which he reads
  with the command of "Scheduled job and its account", before a release
  and when a pull request changes macOS-only code: a `*.darwin.ts` file,
  `scripts/bootstrap.sh`, or the packaging and signing paths of "macOS
  signing". A status that is missing, has `ok: false`, or whose
  `finishedAt` is more than two days old has the check rerun in the form
  that section gives, until it reads `ok: true`. The merge does not wait
  for the answer; the duty is the session commander's and ends when #478
  ships. No merge check or skill carries it, a limit recorded below.
- Rollback: the commander stops and removes the scheduled job, by the
  runbook's "Remove the job" row (REF-0008-06), since an unloaded job
  whose plist stays in place loads again at the next restart; the
  best-effort jobs keep running, and returning macOS to the required jobs
  takes a decision that replaces D1062-009.

`npm run ci:local-mac-check` (`tools/ci/src/local-mac-check.ts`,
REQ-BLD-240) runs these stages in order, as the `test` job of
`platforms.yml` runs its steps, and stops at the first failure:

1. `clone`: create a new temporary directory under the OS temporary
   directory, then `git clone --branch <ref> --single-branch -- <repo>`
   into it, with an empty `credential.helper` and the child environment
   below, and record the cloned revision (`git rev-parse HEAD`). The
   defaults are `main` and `https://github.com/nobul-tech/viewsesh.git`,
   over anonymous HTTPS.
2. `bootstrap`: `bash scripts/bootstrap.sh` in the clone (REQ-BLD-071,
   072).
3. `fetch-gitleaks`: `npm run ci:fetch-tool -- gitleaks`, which the
   secret-scan tests need (REQ-BLD-090 to 092).
4. `versions`: `npm run ci:versions`, which fails when the Node, SQLite
   or `python3` on `PATH` differs from the pins (REQ-BLD-104), so a Mac
   without the `.python-version` Python stops here and not inside a test.
5. `test`: `npm test` in the clone.
6. `git-preservation`: `npm run test:git-preservation` in the clone
   (REQ-BLD-219).

The check sets `GITHUB_PATH` to a file inside the temporary directory, as
a GitHub runner does. After each stage, the directories that stage wrote
there, one a line, are prepended to `PATH` for the later stages, the
newest first as GitHub Actions does, each directory once, so the gitleaks
that `ci:fetch-tool` installs under the clone's `.tools/` is found by the
tests (REQ-BLD-091). On Windows the variable is the child's `Path` and
the separator `;`. `python3` comes from the caller's `PATH`; the Python
oracles need the `.python-version` minor release (REQ-BLD-078).

A run takes three options, each at most once, and no others:

| Option | Accepts | Otherwise |
| --- | --- | --- |
| `--repo <url-or-path>` | a value that starts with `https://`, or a local path that is absolute on the host OS; for tests | any other value (`http://`, `file://`, `git://`, `ssh://`, `git@host:path`, `ext::`, a relative path, a value that starts with `-`) exits 2 |
| `--ref <name>` | a branch or tag name of letters, digits, `.`, `_`, `/` and `-` that starts with a letter or digit; for tests | any other value exits 2; a commit ID passes this form and then fails in the `clone` stage, since it is no branch or tag |
| `--state-dir <dir>` | a path that is absolute on the host OS | a relative path exits 2 |

An unknown option, a repeated option, an option without its value and a
print-only option (`--at`, `--user`, `--group`, `--repo-root`,
`--python-dir`) without `--print-launchd` are refused the same way: before
any stage runs and before anything is written, the command prints an
error naming the option and exits 2, so a mistyped `--state-dir` cannot
fall back to the default (RFC-0005 REQ-HRN-071). A local `--repo` path
that does not exist is no option error: the `clone` stage fails on it.
The command also refuses to run as root (uid 0), with status 2 and before
any stage, since no stage needs root and `main`'s code must not have it.
A full run targets macOS; on Windows and Linux the unit tests run the
command with injected stages.

The child environment is built from an allow-list, so no credential
variable of the caller reaches a stage. `PATH` and the locale variables
pass through: `LANG`, `LANGUAGE`, `LC_ALL`, `LC_COLLATE`, `LC_CTYPE`,
`LC_MESSAGES`, `LC_MONETARY`, `LC_NUMERIC` and `LC_TIME`, and no other
name that starts with `LC_`. The command sets `HOME` and `TMPDIR` (and on
Windows also `USERPROFILE`, `TEMP` and `TMP`) to directories inside the
temporary directory, `GITHUB_PATH` as above, `GIT_CONFIG_NOSYSTEM=1` and
`GIT_TERMINAL_PROMPT=0`. Every other variable of the caller, tokens and
agent sockets included (`GH_TOKEN`, `GITHUB_TOKEN`, `NPM_TOKEN`,
`SSH_AUTH_SOCK`, `LC_SECRET_TOKEN` and the like), is dropped. The
operating system adds a few variables of its own to every child process,
which the command cannot remove; the test lists them per OS
(`OS_ADDED_KEYS` in `tools/ci/test/local-mac-check.test.ts`) and fails on
any name outside the allow-list and that list. The log holds one line
listing the caller's variables the allow-list dropped, by name only and
never with a value, so the drop is recorded (RFC-0005 REQ-HRN-071). The
clone, the temporary `HOME`, the npm cache of the stages and every file a
stage writes stay inside the temporary directory, which the command
removes before it exits, on success and on failure.

The state directory is `viewsesh/local-mac-check/` in the common git
directory of the checkout the command runs from, which git never tracks;
`--state-dir` names another, and the command creates the directory when
it is missing. Its write check before the first stage opens
`status.json` for appending and then writes the first line of
`check.log`. A start it refuses there therefore leaves an earlier run's
`status.json` as it was, and on a first run whose `check.log` cannot be
written it leaves an empty `status.json` behind, the one file a refused
start can write (TC-0008-103); a reader, #478's included, treats a
`status.json` it cannot parse as a failing status. Each run replaces two
files there and writes nothing else outside the temporary directory:

| File | Content |
| --- | --- |
| `status.json` | One JSON object: `schema` (`1`), `ok`, `repo`, `ref`, `revision` (the full commit ID, or `null` when the clone failed), `startedAt` and `finishedAt` (UTC, ISO 8601 with `Z`), `steps` (each stage run, in order, with `name`, `exitCode` and `durationMs`; `clone` is the first entry, with exit code 0 on success or git's exit status when the clone fails, and the later stages follow), `failedStep` (the stage name, or `null`) and `rerun` (`npm run ci:local-mac-check`, the command to run again; "Scheduled job and its account" says how it is started as the account) |
| `check.log` | A first line naming the checker's own revision, which is the commit of the checkout that holds the running `tools/ci/src/local-mac-check.ts`, and the user and group the check runs as: the names of the process's user ID and primary group ID, as `id -un` and `id -gn` print them, whatever `USER` or `LOGNAME` say, and on Windows, which has no such group, the literal `none` for the group. A runner checkout that lags `main` and a run under the wrong user or group both show there. Then the stages' combined standard output and error, each stage under a line naming it, one line naming the dropped variables, and a last non-empty line that states the result; after a failure that line names the failed stage, the revision (the word `none` when the clone failed), the exit status and the rerun command |

When every stage passes, the command writes both files with `ok: true` and
`failedStep: null`, prints the result line to standard output and exits 0.
When a stage fails, it runs no later stage, writes both files with
`ok: false`, prints the failure line to standard error, where it is also
the last non-empty line of `check.log`, and exits with status 1 exactly.
Status 2 is kept for a refused option, a run as root and an error of the
command itself, such as a state directory it cannot create or write, each
reported on standard error with its cause (REQ-BLD-240). The maintainer
reads the log and repairs the cause: a fault in the code by a fix-forward
pull request, a fault of the Mac itself (no network, a Node or Python
release other than the pinned one) on the Mac. Either way the check is
rerun as the account until `status.json` reads `ok: true` (D1062-009,
D40ff-008). A local failure opens no issue, so it has no row in RFC-0014's
"Actions"; #478 decides whether the status reader opens one. The status
and log hold stage names, exit statuses, times, the revision, a user
name, a group name and test output only, and only the failure line and
the status fields are quoted into an issue or pull request (D7141-029).

**Scheduled job and its account.**

The scheduled check runs under a dedicated standard macOS account, not
under the maintainer's own user (D2f16-013). The stages run code from
`main`, `npm ci` lifecycle scripts included, as whatever user starts them;
under the maintainer's user that code could reach his login keychain, SSH
keys and home directory by path, however clean its environment. The
account, `viewsesh-check` by default, is a standard (non-admin), hidden
account with home `/Users/viewsesh-check`, login shell `/usr/bin/false`
and a primary group of its own, also `viewsesh-check`. The group matters:
a standard account's default primary group is `staff`, and a home
directory that grants its group read access, as the maintainer's does,
would then be listable by the account. With its own group the account is
no member of `staff`, and the maintainer's home is closed to it apart
from what he makes world-readable. The account holds no credential: no
keychain item, SSH key, `gh` sign-in or token. It is a different account
from the one that will host the throwaway runner virtual machines of
issue #474 (D1062-010): that account will hold runner registration credentials,
which code under test must never reach, so two accounts keep them apart
where one would put them in the check's own home.

The job is a LaunchDaemon in the system domain,
`/Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`, with
`UserName` and `GroupName` set to the account and its group. A LaunchAgent
loads into a logged-in user's session, and this account never logs in;
both keys apply only to services loaded into the system domain (S25). The
command keeps its option name, `--print-launchd`.

`npm run --silent ci:local-mac-check -- --print-launchd` with the options
below prints the job definition and stays read-only: it writes no file,
installs nothing and starts no process (REQ-BLD-241). The property list
goes to standard output and nothing else does, so redirecting standard
output gives the file to install; without `--silent`, npm puts its own
script banner on standard output first. The printer runs through npm
only: the plist names npm's CLI script, which npm passes to the command
as `npm_execpath`, so a start without npm, as by `node` directly, is
refused with status 2 and an error naming that cause. Three command
lines go to standard error, each on its own line: the install command
(`sudo install -m 644 -o root -g wheel <file>
/Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`), the
load command (`sudo launchctl bootstrap system
/Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist`) and the
unload command (`sudo launchctl bootout
system/tech.nobul.viewsesh.local-mac-check`). A successful print exits 0.
Printing is allowed under any user, root included: it runs no stage and
writes nothing, and the refusal of uid 0 belongs to a run alone. The
output holds no user ID. Every path the options give or default to is a
POSIX path joined with `/` on every OS, so that part of the output is the
same on macOS, Windows and Linux for the same options and its test runs
on all three; the Node, npm and `git` paths are read from the host and
differ by machine. Only macOS checks the plist with `plutil`.

| Option | Default | Meaning |
| --- | --- | --- |
| `--at <HH:MM>` | `11:17`, an hour after RFC-0014's scheduled run | the daily local start time, 24-hour |
| `--user <name>` | `viewsesh-check` | the account the job runs as |
| `--group <name>` | the value of `--user` | the account's primary group |
| `--repo-root <dir>` | `/Users/<user>/viewsesh` | the account's own checkout, which holds the checker the job runs |
| `--state-dir <dir>` | `<repo-root>/.git/viewsesh/local-mac-check` | where `status.json` and `check.log` go |
| `--python-dir <dir>` | `/Users/<user>/.local/bin` | the directory that holds the account's `python3` |

Each option is given at most once. The command refuses, with an error
that names the option and the expected form, no other output and exit
status 2: an `--at` value that is not a 24-hour `HH:MM` time; a `--user`
or `--group` that is not a plain short name (`^[a-z][a-z0-9_-]{0,31}$`,
which leaves out `root` by an explicit rule and every name that starts
with `_`, as most of macOS's service accounts do); a `--group` of
`staff`, `admin`, `wheel` or `everyone`, since launchd runs the job with
the named group whether or not the account belongs to it, and those
groups would reopen the maintainer's home or grant administrators'
rights; an option without its value; a directory option that is not an
absolute POSIX path of letters, digits, `.`, `_`, `-` and `/`, which
leaves out relative paths, a `:` that would add a `PATH` entry, and the
characters XML treats specially; and `--print-launchd` beside `--repo`,
`--ref` or an unknown option, since a scheduled run always tests `main`
of the public repository. The Node, npm and `git` paths the command reads
from the host are XML-escaped when written. The command does not refuse
the name of the user who runs it; a job printed for the wrong account
shows in the first line of `check.log`.

| Key | Value |
| --- | --- |
| `Label` | `tech.nobul.viewsesh.local-mac-check`, after the app ID of "Naming conventions" |
| `UserName` | the account, `--user` |
| `GroupName` | the account's group, `--group` |
| `ProgramArguments` | the absolute paths of the Node binary and of npm's CLI script that ran the command, then `run`, `ci:local-mac-check`, `--`, `--state-dir` and the state directory; no shell. The state directory always travels in the arguments |
| `WorkingDirectory` | the repository root, `--repo-root` |
| `EnvironmentVariables` | exactly two: `PATH`, holding the Node directory, the `git` directory (both resolved from the `PATH` of the shell that ran the command) and the Python directory, in that order, then `/usr/bin`, `/bin`, `/usr/sbin` and `/sbin`, each directory once. A directory that is one of those four system directories appears only in that system part, so when `git` is in `/usr/bin` the Python directory still comes before `/usr/bin` and Apple's `python3` cannot precede the pinned one (TC-0008-104); and `HOME`, `/Users/<user>` |
| `StartCalendarInterval` | `Hour` and `Minute` of `--at`, in local time |

The plist sets neither `StandardOutPath` nor `StandardErrorPath`. launchd
opens those paths itself, and a path inside a directory the account can
write would let code under test choose what launchd opens. `check.log`
holds what the stages print once a run has started. What fails earlier
leaves no trace there: launchd sends the job's output nowhere, so a
status-2 error (a refused option, a state directory that cannot be
written), an npm that fails before the checker starts and a job launchd
cannot start at all show only as launchd's last exit status and a
`status.json` that is missing or stops changing. The runbook's diagnostic
row reads that exit status and starts a run in a terminal, where the
error is visible.

The plist names the Node that ran the printer, and the `bootstrap` stage
refuses any Node release but the one `.node-version` names, a newer patch
release included. The setup therefore gives the account its own copy of
that release, the official archive checked against the SHA-256 in
`.github/tool-pins.json` as `.github/actions/setup-node` does in CI and
unpacked under the account's home (`/Users/viewsesh-check/.local/node`),
and prints the plist as the account with that Node first on `PATH`, so
`ProgramArguments` and the plist's `PATH` name it and the Mac's own Node
can change without touching the job. The Python its `PATH` leads to must
be readable by the account: an installation under `/opt/homebrew` or
`/usr/local` is, and one under the maintainer's home directory is not,
since the account is outside his group. When a path is unreadable or
stale the job fails to start and `status.json` stops changing (#478).

Setup is a gated sequence that the commander runs once on the Mac: it
creates the group and the account, gives the account its checkout, the
pinned Node, dependencies and `python3`, prints the plist as the account,
installs it as root and loads it. Every step that changes the system
needs his authentication (`sudo`); agents document the commands and run
none of them (D2f16-013). [REF-0008-06](#ref-0008-06) is the runbook:
each command, what it does, how to verify it, and the rows for starting
a run, reading the status, diagnosing a run that leaves no log, updating
the runner checkout, renewing the tools after `.node-version` or
`.python-version` changes, and removing the job, the account and its
home.

A run by hand is the installed job started once
(`sudo launchctl kickstart system/tech.nobul.viewsesh.local-mac-check`),
so it runs as the account, with the plist's environment, and writes the
same state directory as the scheduled runs. That directory, with the
default names, is
`/Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check`, and its
`status.json` is the one status file that counts as local macOS proof.
The account's home is closed to other accounts, so the maintainer reads
the files as the account (`sudo -u viewsesh-check cat -v <path>`,
REF-0008-06); how the reader of issue #478 gets access is that issue's to
decide. The command run from the maintainer's own checkout writes that
checkout's state directory instead and is for the unit tests with
injected stages, not for running `main`'s code and not as proof.

The account owns its checkout, `node_modules`, `python3` link and state
directory, and the stages run code from `main` as that account. A hostile
change on `main` could therefore alter the checker or write a passing
`status.json`. Three things bound this. The runbook's update step
restores the working tree to `origin/main` and reinstalls its
dependencies, discarding local changes there; it runs git and npm as the
account, though, and so trusts the account's own `.git/` directory and
configuration files, which that code could also have changed. After a
failed check that is not explained, or any sign of tampering, the remedy
is therefore the runbook's "Remove the account" row and a fresh setup.
The plist is printed as the account from its checkout while that
checkout is fresh, right after it is cloned or restored, and the
commander reads the parsed plist (`plutil -p`, step 12 of REF-0008-06)
before he installs it as root; a plist reprinted after a restore is
trusted only as far as that reading goes. And whoever reads the
account's files, the reader of #478 included, treats them as data from
an untrusted source: a status is evidence that the tests ran, and no
proof against code written to deceive the check.

Every stage runs the clone's code, while the checker itself runs at
whatever commit the runner checkout holds, which is why `check.log` names
that commit. The stages' npm cache lives in the temporary directory and
goes with it; the checker's own start through npm writes to the account's
`~/.npm` (cache and logs), which nothing prunes and which grows slowly.
A Mac asleep at the scheduled time runs the job when it wakes, and a run
without network fails in the `clone` stage (RFC-0014, "Local scheduled
run").

If a run is found under the wrong user or group (the first line of
`check.log` names the maintainer, an administrator or a group other than
the account's own) or the account is found holding a credential, the
session commander asks the commander to stop and remove the job (the
runbook's "Remove the job" row: `sudo launchctl bootout
system/tech.nobul.viewsesh.local-mac-check`, then removal of the plist
from `/Library/LaunchDaemons`, since an unloaded job whose plist stays
loads again at the next restart; no agent runs either), records it in an
issue, and the commander recreates the account or the job from the
runbook before the check counts as macOS proof again (D2f16-013,
D40ff-008).

Limits of this version, with their owner (the session commander) and the
point at which each is revisited:

- The account shares the Mac with the maintainer. Code a stage runs can
  read what any account outside his group can read, world-readable files
  and the network among them, and nothing of his keychain, SSH keys or
  private home files. The throwaway virtual machines of #474 remove the
  shared machine (D1062-010).
- A passing status is no proof against hostile code from `main`, which
  runs as the owner of the checker, the status file and the account's git
  and npm configuration (above); the update step restores the working
  tree only. Revisit with #474, whose machines start clean.
- Nothing detects an account that was added to the admin group after
  setup; the runbook's verification step checks it once. Revisit with
  #478.
- No merge check or skill carries the session commander's duty to ask for
  the status, so it can be missed. Revisit when #478 ships, which ends
  the duty.
- No stage has a time limit, so a stage that hangs under launchd holds
  back later daily runs while the last status stays as it was. Revisit
  with #478, whose two-day staleness report surfaces it, or at the first
  hung run.
- A run by hand and a scheduled run take no lock, `status.json` is written
  at the end of a run and not replaced atomically, and a signal or power
  loss can leave the temporary directory, a full clone with its
  dependencies, behind. Revisit with #478 or when #474 replaces the check.

## REF-0008-09

CodeQL Action pin ownership, delivered pin updates and approval records,
moved from the RFC for length in v1.43 (referenced from
[RFC-0008, "Toolchain pins"](../../../rfcs/0008-repository-build-release.md#toolchain-pins)).
Quoted section names are RFC-0008's, and S-numbers cite its `## Sources`.

`pin-bump` alone moves the CodeQL Action (REQ-BLD-273, D2f16-011).
Dependabot rewrites a workflow's commit SHA and leaves
`.github/tool-pins.json` as it was, so its CodeQL pull request (#394)
failed REQ-BLD-132's consistency check. Dependabot therefore excludes
`github/codeql-action*` as it excludes `zizmor-action` (REQ-BLD-272); the
wildcard covers the sub-path names Dependabot gives the Action's parts,
such as `github/codeql-action/init` (#394, S28). One `pin-bump` pull
request moves every `uses:` reference to the Action, in workflows and
composite actions alike, together with `actions.codeql` in
`tool-pins.json`. The rewrite touches a reference's SHA and its trailing
`# v<X.Y.Z>` comment only, so prose comments that name the Action carry
no version ([rollout](0008-repository-build-release-rollout.md#ref-0008-01)
lists the `codeql.yml` header edit and the delivery order). Upstream
writes `bundleVersion` in `src/defaults.json` with its tag prefix, as
`codeql-bundle-v<X.Y.Z>`, and names the bundle's release tag the same way
(S27). The gate and `pin-bump` strip that prefix once, accept only three
dot-separated digit groups without leading zeros, request the single tag
`codeql-bundle-v<X.Y.Z>` and keep the bare `X.Y.Z` in `tool-pins.json`,
which the gate compares with the upstream value whenever a pull request
changes `actions.codeql` or a CodeQL reference (REQ-BLD-270, D2f16-010).
`pin-bump`'s candidates are the Releases tagged `v<X.Y.Z>` whose major
version equals the pinned tag's (the pinned major line), pre-releases and
`codeql-bundle-v*` tags left out, read across every page, higher than the
pin and taken highest version first; each candidate's commit comes from
its tag's ref, peeled because upstream's tags are annotated (S27). A
candidate 30 days old by the later of its Action and bundle Releases
moves. A younger one moves at once when a published advisory of the
Action's repository that is not withdrawn carries a `github/codeql-action`
entry whose `patched_versions` is one version above the pin and at or
below the candidate (S27), the fast track `pin-bump` applies to its other
pins (REQ-BLD-133, D7141-070); otherwise it stays in the job summary as
`waiting`. Severity and advisory-range rules belong to #502. A request that
fails with a network error or an HTTP status other than 404 is tried up to four
times. A CodeQL release that stays unresolvable, a Releases page that cannot be
read, a failed advisories read, an advisory that would admit a candidate but
whose identifier fails the pattern, a current pin whose tag, version and SHA
disagree or whose tag cannot be looked up and a reference the rewrite cannot
move each get a job-summary line and a failing run, also while the App's secrets
are unset; the other pins still get their pull requests, or their pending
entries while the secrets are unset. The maintainer corrects the cause or waits
for the upstream release and reruns `pins.yml` (REQ-BLD-271, 273).

The search model's manifest is not a pin the `pin-bump` job moves; a
model change is a release decision made by pull request, with
[RFC-0012](../../../rfcs/0012-search.md)'s transition (D7141-117, #379).
Delivered pin updates verified at `29400c66` include Vite `8.3.8` (#320),
Biome `2.6.8` (#351), Playwright `1.65.1` and axe-core `4.14.1` (#352), GitHub
CLI `2.108.0` (#353) and npm `12.2.3` (#359) (S19). Hardening of version-scoped
approvals against merge-base commander decisions, malformed `versions`
arrays and same-major downgrade diagnostics is specified in REQ-BLD-233,
275 and 276 (#186, #291, #292), while #376 tracks default-client and
controlled-environment gate evidence.

Records: Node 26 and Python 3.15 are approved at the pins their records
give, with an explicit exception for the advisories the records list,
and their later security patch releases fall under D7141-070
(D7141-082). The first-party Actions (`actions/checkout`,
`actions/setup-node`, `actions/setup-python`) are approved by explicit
exception for the advisories in the npm packages they bundle, and are
re-pinned when fixed releases ship; in pull request #47, `setup-node`
gave way to `.github/actions/setup-node`, the checksum-verified Node
download of REQ-BLD-010 (D7141-093,
[github-actions.md](../tool-evaluations/github-actions.md)).
The CodeQL and attestation Actions are approved the same way (D7141-119),
and `gh` (D7141-113), zizmor, gitleaks, actionlint and npm sbom have
their records too.

## REF-0008-10

Residual risks of the v1.43 CodeQL rules, moved from the RFC for length in
v1.43 (referenced from
[RFC-0008, "Security and privacy"](../../../rfcs/0008-repository-build-release.md#security-and-privacy)).
Quoted section names are RFC-0008's, and S-numbers cite its `## Sources`.

Residual risks of the v1.43 CodeQL rules (RFC-0004 T13), each owned by
the maintainer. (1) Dependabot proposes neither version nor security
updates for `github/codeql-action` (S28), so its security releases reach
a pull request inside 30 days only through `pin-bump`'s fast track, which
reads the advisories the Action's own repository publishes (REQ-BLD-273).
Three windows leave such a release unproposed behind a green run: an
advisory published elsewhere, or one whose `patched_versions` is not a
single version, goes unread; while App secrets are unset the move stays
in the pending list; and a fix that ships only on a new major line is
outside the candidates. A failed advisories read fails the run instead.
Revisit at the first CodeQL security release with no `pin-bump` pull
request after two scheduled runs, when `pins.yml` lists a pending CodeQL
move on two consecutive runs, or when upstream publishes a new major
line. (2) Whoever can publish a release and an advisory in that
repository can have `pin-bump`, which holds `workflows: write`, propose
that release inside 30 days. `pins.yml` parses the release, tag, advisory
and `src/defaults.json` data only as data (REQ-BLD-270, 271), but the
dependency gate admits the young release on the pull request body's own
citation of a security fix or, failing that, on the same advisory source,
and is no independent check; `main` requires zero approvals, agents merge pin
pull requests once checks pass (D7141-094), and opening the pull request
already runs the new Action in `codeql.yml`. A fast-tracked CodeQL pull
request can therefore run and merge with no person in the loop. Accepted;
revisit at the first fast-tracked CodeQL Action pull request. (3) A tag
moved after its release keeps the Release's `published_at`, so both tools
date the new commit by the old Release (REQ-BLD-131). `pin-bump` fails
when the pinned tag no longer peels to the pinned SHA (REQ-BLD-273); a
moved candidate tag goes unnoticed. Revisit when a `pins.yml` run reports
the pinned tag at another commit. (4) Each read of the Releases and advisories
lists stops after 100 pages and a longer list fails the run, and a request has
no time bound of its own, so stalled requests can outlast `pins.yml`'s 15-minute
job timeout before the summary is written, and a response has no size bound; a
tag's lookup ends after one ref read and five peels (24 requests with retries)
and every `Link` is checked for the `https://api.github.com/` prefix only, so
one into another repository's list passes (REQ-BLD-271, 273). Revisit when a
`pins.yml` run is cancelled at its timeout or either list passes ten pages
(Releases: six on 2026-12-31). (5) While `pins.yml` fails, the red run shows
only in the Actions tab and its job summary; the one automated observer is
RFC-0014 REQ-HRN-151's overdue flag, whose remedy text is for a disabled
schedule (REQ-BLD-271); #508 tracks a status line that tells the two apart.
Revisit when `pins.yml` is red on two consecutive scheduled runs ("Unresolved
questions"). (6) REQ-BLD-270 to 273 are tagged `[example]` and proved on
recorded responses. The observation of REQ-BLD-270, 272 and 273 in the real
environment is recorded on #394 under the closing condition and failure actions
of [REF-0008-01](0008-repository-build-release-rollout.md#ref-0008-01). That
`github/codeql-action*` matches the sub-path names stays unproved until a
Dependabot `github-actions` run after a CodeQL release above the pin has passed
its 30-day cooldown opens no CodeQL pull request; the condition's third
observation is a regression check only. Revisit at that run and when
REQ-BLD-202's v0.1 retagging of external rows runs. (7) An advisory that would
admit a candidate but carries an absent or malformed `ghsa_id` keeps `pins.yml`
red until upstream corrects it or the pin reaches the fixed release, by age or
by hand, after which the advisory names no version above the pin
(REQ-BLD-273). #511 owns the hardening this revision leaves out: lookalike-host
and `/repositories/<id>/` `Link` controls, a missing or unparsable `Link` header
(a response without `rel="next"` ends its list), response size, a `Link` into
another repository's list, parse-error text, a JSON `null` in the rejected-value
form and summary values outside a code span. Revisit when that red run holds on
two consecutive scheduled runs.

## REF-0008-11

CI workflow notes: planned jobs, the Anthropic OIDC rule, the planned
advisory API review and the three harness evaluation workflows, moved
from the RFC for length in v1.43 (referenced from
[RFC-0008, "CI workflows"](../../../rfcs/0008-repository-build-release.md#ci-workflows)).
Quoted section names are RFC-0008's, and S-numbers cite its `## Sources`.

`pr.yml` holds the jobs that read the pull request body, so editing the
body re-runs only them. Planned in their target versions (D717a-005), each
after its tool evaluation or spike: RFC-0001's OS-level network test
(REQ-SEC-010, v0.1), dependency review with a licence allowlist (7141-5
section 9.1, v0.1), OpenSSF Scorecard (v0.1), coverage thresholds (v0.1),
the mutation jobs (REQ-BLD-099 to 102, v0.1) and the docs site (v0.2). CI
keeps only the single `main`-scoped Anthropic OIDC federation rule, whose
jobs present GitHub's immutable subject,
`repo:nobul-tech@<owner ID>/viewsesh@<repository ID>:ref:refs/heads/main`,
saved by the commander on 2026-12-10 and untested on `main` until the first
`harness-eval.yml` or `pr-api-review.yml` run
([RFC-0014](../../../rfcs/0014-harness-evaluation.md), "Where the tiers run");
setting repository variable `HARNESS_EVAL_CI_ENABLED=false` skips the OIDC
`harness-eval` job while keeping `harness-status` and local
`harness:scheduled` active (Plan B contingency, D717a-017, REQ-HRN-150).
Pull request reviews run in sessions (D717a-001, superseding D7141-017
and narrowing D7141-142). D65ce-024 adds a planned advisory review
through the Anthropic API. Keep it off until provider and per-operation
controls are verified and the commander approves activation and sets
`PR_API_REVIEW_ENABLED=true` (Df9cf-028, Df9cf-030). If pricing is
missing, skip the call and report why (S6).

[RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md#automated-api-review)
describes `pr-api-review.yml` for this repository's own PRs after trusted
checks or an authorized `/api-review`. Use the existing `main`-scoped
federation rule. Exclude forks, PR code and stored API keys. Limit input
to PR text, comments, changed-file names and rules. If the exchange
fails, the job summary reports the cause and the review stays off.
The session commander asks the commander to rule on a separate Anthropic
Console rule for the `pr-api-review` GitHub environment (Df9cf-021,
REQ-DLV-074, RFC-0004 T27).

Three workflows act on the evaluations of the agent harness, so each
result reaches an issue with a predetermined action, an owner and a due
date (D7141-152):

- **`gates.yml`** makes RFC-0005's gate decisions due (D7141-139). Its
  `gate-review` job runs weekly at 06:17 UTC on Mondays, off the hour as
  RFC-0014's schedule is, and on demand. It checks out with full history,
  since the `feature-prs` trigger counts first-parent commits on `main`
  after each gate's `since`, and persists no token; `gh` takes the
  workflow token from the step's `env:` (REQ-BLD-053). It holds
  `contents: read`; `actions: read`, to list the `mutation-full` runs the
  `nightly-runs` trigger counts, download the mutant lists the `mutation`
  and `mutation-full` jobs upload, and read each job's run time from the
  jobs API (`started_at`, `completed_at`); and `issues: write`, to open or
  comment on `Gate decision due: <gate>` (RFC-0005 REQ-HRN-263, 081). The
  issue's action, owner and due date are RFC-0005's
  ([Gate decisions](../../../rfcs/0005-agent-harness.md#gate-decisions)): one
  pull request records the decision and sets the gate, the session commander
  owns it, and it is due seven days after the issue opened. "Mutation
  gate decision" gives the mutation gate's evidence and default.
- **`harness-eval.yml`** runs RFC-0014's Claude Code tiers in two jobs, so
  the token an unsandboxed agent under test can reach writes nothing
  (D7141-052; RFC-0014, "Where the tiers run"). `harness-eval` restores
  the last run's results from an Actions cache keyed by harness and model,
  runs the tiers, writes figures and each harness and model's cost to its
  job summary, and uploads its results, figures only, as an artifact kept
  7 days. `harness-status` runs after it under `!cancelled()`, so a failed
  probe or a regression, which fails `harness-eval` (REQ-HRN-235), still
  reaches its outcome issue. It reads the artifact when the run has one,
  writes each outcome issue with the action, owner and deadline that
  RFC-0014's "Actions" gives that outcome, rewrites its comment on the
  status issue, opens the harness review when it is due, and on the weekly
  run checks for overdue harnesses (REQ-HRN-238, 241, 242, 249). It finds
  a push's change to a model in `tools/harness-eval/models.json` through
  the compare API between the push's `before` and `after` commits, under
  `contents: read`. It needs no Anthropic access, so it lands with
  `harness:scheduled`, before the `harness-eval` job; until then the
  maintainer's Mac runs Claude Code's tiers too (RFC-0014, "Schedules").
- **`release.yml`**'s `harness-review` job, on the release pull request's
  merge, opens `Harness review due: <UTC date>` for the release, or
  comments on the open one, naming the release (RFC-0014 REQ-HRN-208). It
  runs beside `package`, and no release job lists it under `needs:`, so a
  failed issue write holds back no release; its failure shows on the
  release run, which the maintainer reads before he approves `publish`.
  The review then writes the release's harness figures into its validation
  report while `publish` waits for the maintainer (RFC-0014, "Results and
  release review"); the session commander owns it, due seven days after
  the issue opened (RFC-0014, "Actions").

## REF-0008-12

The local macOS signing pipeline of `npm run release:sign -- <tag>` and
Stage 2's verification boundary, moved from the RFC for length in v1.43
and part of its design (referenced from
[RFC-0008, "macOS signing"](../../../rfcs/0008-repository-build-release.md#macos-signing)).
Quoted section names are RFC-0008's, and S-numbers cite its `## Sources`.

- **One-time commander setup.** On a Mac with a valid Developer ID
  Application identity (Apple Developer ID G2 intermediate installed) and
  the `viewsesh-notary` keychain profile, the first `codesign` invocation
  may display a macOS Keychain Access prompt. Clicking "Always Allow"
  once lets subsequent release runs sign without interactive prompts
  (residual risk of "Always Allow" with unsandboxed local processes is
  recorded in [RFC-0004](../../../rfcs/0004-threat-model.md) T13, T16 and T21; a
  maintainer who prefers per-release prompts may click "Allow" instead or
  use a separate keychain unlocked only for releases).
- **Automated local pipeline (REQ-BLD-118, 122, 124 to 126).** Verified
  against Apple's "Customizing the notarization workflow" documentation
  (read 2026-12-10) and macOS 27.0 `codesign(1)`, `notarytool(1)`,
  `stapler(1)`, `spctl(8)`, `ditto(1)` and `hdiutil(1)` manual pages:
  1. **Preflight (REQ-BLD-126).** Before touching any draft asset or
     contacting Apple's notary service, refuse if `CI` is set,
     `process.platform !== 'darwin'`, `<tag>` is not an unpublished draft
     release, required tools (`codesign`, `xcrun`, `ditto`, `spctl`, `gh`)
     are missing, the login keychain is locked or lacks the identity or
     `viewsesh-notary` profile (checked only via non-secret probes:
     `security show-keychain-info`, `security find-identity -v -p
     codesigning` and `xcrun notarytool history --keychain-profile
     viewsesh-notary`), or any Ed25519 private key file required by
     RFC-0010 REQ-SEC-312 is missing or unreadable.
  2. **Fetch and verify draft inputs (REQ-BLD-118).** Download
     `SHA256SUMS`, `viewsesh-update.json` and the unsigned macOS arm64
     `.zip` from the draft release into an owner-only temporary directory
     (`0700`), verifying the unsigned macOS `.zip`'s SHA-256 against the
     draft's `SHA256SUMS` and cross-checking `viewsesh-update.json`'s
     macOS entry against `SHA256SUMS`.
  3. **Sign inside-out (REQ-BLD-124).** Extract `viewsesh.app` with
     `/usr/bin/ditto -x -k` (preserving Electron framework symlinks and
     avoiding quarantine xattrs). Spawn `codesign --force --options
     runtime --timestamp` directly — adding no new npm dependency (if a
     future Electron layout requires `@electron/osx-sign`, adopt it only
     after its tool evaluation) — inside-out in order: nested libraries
     (`Libraries/*.dylib`), `chrome_crashpad_handler`,
     `Squirrel.framework/Versions/A/Resources/ShipIt`, embedded
     frameworks, helper `.app` bundles with their "Build identity"
     entitlements, the `bin/viewsesh` launcher if Mach-O, and
     `viewsesh.app` last. Never use `codesign --deep` for signing
     (deprecated as of macOS 13.0, `codesign(1)`).
  4. **Notarize (REQ-BLD-125).** Archive the signed bundle with
     `/usr/bin/ditto -c -k --keepParent viewsesh.app <submit.zip>` and
     submit via `xcrun notarytool submit <submit.zip> --keychain-profile
     viewsesh-notary --wait --output-format json --timeout 30m`
     (`notarytool(1)`). Parse the JSON response and require
     `status === "Accepted"` (do not rely on exit code alone).
  5. **Staple and re-archive (REQ-BLD-125).** Run `xcrun stapler staple
     viewsesh.app` (`stapler(1)`). Because ZIP archives cannot be stapled
     directly (Apple, "Customizing the notarization workflow"), re-create
     the release `.zip` from the stapled `viewsesh.app` with
     `/usr/bin/ditto -c -k --keepParent`. Once the `.dmg` maker ships,
     Stage 1 still hands off only the unsigned `.zip` when `macosSigned`
     is true; `release:sign` creates the UDIF `.dmg` from the stapled
     `viewsesh.app` (using `diskutil image` on macOS 27, as `hdiutil(1)`
     deprecates `create`/`convert`), signs the `.dmg` with `codesign
     --force --timestamp`, notarizes it via `xcrun notarytool submit
     --keychain-profile viewsesh-notary --wait --output-format json
     --timeout 30m` (`status === "Accepted"`), and runs `xcrun stapler
     staple` on the `.dmg`.
  6. **Verify locally (REQ-BLD-125).** Run `codesign --verify --deep
     --strict --verbose=2 viewsesh.app`, `codesign --display --verbose=2
     viewsesh.app` (confirming `Authority=Developer ID Application: ...`,
     `TeamIdentifier=<macosTeamId>`, `Identifier=tech.nobul.viewsesh`,
     `runtime` flag and `Timestamp=`), `xcrun stapler validate
     viewsesh.app` and `spctl --assess --type execute --verbose=2
     viewsesh.app` (`codesign(1)`, `stapler(1)`, `spctl(8)`). When a
     `.dmg` is built, also run `codesign --verify --strict`, `xcrun
     stapler validate`, `spctl --assess --type open --verbose=2` on the
     `.dmg`, and mount it to run the `.app` checks inside.
  7. **Prepare and sign metadata locally, then upload and dispatch Stage
     2 (REQ-BLD-122).** Before any `gh release upload --clobber` call,
     update only the affected macOS `size` and `sha256` entries in
     `SHA256SUMS` and `viewsesh-update.json` (asserting non-macOS entries
     remain byte-for-byte unchanged), sign `viewsesh-update.json` locally
     with every Ed25519 key required by RFC-0010 REQ-SEC-311 and
     REQ-SEC-312, and verify `viewsesh-update.json.sig` locally against
     `apps/desktop/src/main/update-keys.json`. Only after every local
     check passes, upload the signed macOS artifact(s), `SHA256SUMS`,
     `viewsesh-update.json` and `viewsesh-update.json.sig` to the draft
     release (`gh release upload --clobber`) and dispatch `release.yml`
     Stage 2 with `gh workflow run release.yml --ref <tag> -f tag=<tag>`
     (unless `--no-dispatch` is passed). If a network error interrupts
     upload mid-batch, keep the verified local output directory on disk
     so the maintainer can finish the upload with
     `npm run release:sign -- <tag> --upload-from <dir>` (or rerun
     Stage 1) without deadlocking on a partially overwritten draft.
- **CI Stage 2 verification and provenance boundary (REQ-BLD-121, 127;
  RFC-0004 REQ-SEC-153, 165).** Stage 1 builds all binaries, bundles and
  non-macOS artifacts from the release tag in CI (RFC-0004 REQ-SEC-165),
  runs Windows and Linux smoke/network suites, and only after those pass
  emits Stage 1 `actions/attest` SLSA attestations (REQ-SEC-153) for all
  Stage 1 release artifacts and for a Stage 1 macOS build record holding
  the unsigned macOS bundle's `Resources/app.asar` SHA-256 and build
  identity; Stage 1 uploads only the "Naming conventions" assets to the
  draft release (preserving REQ-BLD-084) and uploads the attested macOS
  build record as a Stage 1 GitHub Actions workflow artifact (off the
  draft release). Stage 2 runs via `workflow_dispatch` pinned to
  `--ref <tag>` (failing closed on ref mismatch or non-draft tag).
  Because GitHub's REST API hides draft releases from tokens with only
  `contents: read`, Stage 2's draft-reading jobs hold `contents: write`
  (or use the scoped release App token) plus `actions: read` (to download
  Stage 1's build-record workflow artifact), with
  `persist-credentials: false` and strict `env:` validation
  (REQ-BLD-053). Stage 2 verifies every non-macOS draft asset (plus the
  unsigned macOS draft asset when `macosSigned: false`, and Stage 1's
  macOS build-record workflow artifact when `macosSigned: true`) with
  `gh attestation verify` against Stage 1's immutable attestation at
  `refs/tags/<tag>` (never re-attesting Stage 1 assets), verifies on
  `xcode-27` (which has network access for `stapler validate`,
  `stapler(1)`) that each signed macOS artifact passes `codesign`,
  pinned `macosTeamId`, `Identifier=tech.nobul.viewsesh`, `runtime`,
  `Timestamp`, `stapler validate`, `spctl --assess` and Stage 1's
  attested `Resources/app.asar` SHA-256 and build-identity match
  (REQ-BLD-121), runs the macOS packaging test (checking `signedBuild`
  against `.github/release-config.json` and fuses), smoke suite
  (REQ-BLD-062, RFC-0012 REQ-SRC-118) and RFC-0010 network run on that
  verified artifact, updates and verifies release notes (REQ-BLD-066,
  085, RFC-0010 REQ-UPD-018), verifies REQ-UPD-017, REQ-SEC-315 and
  REQ-BLD-084, attaches GitHub artifact attestations for the verified
  signed macOS asset(s) only (documenting the local signing boundary),
  and enters `publish` in the `release` environment (`contents: write`,
  `id-token: write`, REQ-BLD-064, 083).

## REF-0008-13

Moved from RFC-0008 `## Motivation` in v1.44.
The commander's answers of 2026-12-09 to 2026-12-30, the list of
decisions the RFC builds on and its evidence list.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`. The platform facts the evidence list cites at Design,
"Supported platforms", are now [REF-0008-19](#ref-0008-19).

He answered v1.0's open questions on 2026-12-09: "i defer to you on repo
management.  define the naming conventions in the RFCs" and "idk if i want
to be locked into npm.  what about bazel? ... all code should be
cross-platform ready for windows mac linux" (D7141-057). The
[decision log](../../decisions.md) records his cross-platform script and
test requirements (D7141-058) and supported OS list (D7141-085, superseding
D7141-059). He also specified zero required approvals (D7141-062) and asked
to commit under his own address "without issues" (D7141-065, D7141-077). He
then approved the app stack ("59) all ten approved", D7141-069) and an
exception to the dependency age rule for security fixes ("60) approved",
D7141-070) and delegated RFC acceptance under D7141-071. Next he approved
Node 26 and Python 3.15 ("49-1) approved.", D7141-082) and D7141-058's
exceptions ("73) approved", D7141-083), kept agents on his own GitHub access
for now ("75) for now just use the authenticated gh cli or github
connector/mcp.  make it easy to move to an agent token later.", D7141-084),
narrowed the platforms ("76) 26 and 24 only, forget 22 77) yes", D7141-085)
and allowed merges whenever they make sense ("71) merges always allowed when
they make sense, yes now and yes later", D7141-087). He also approved the
Actions by exception ("79) approved as suggested", D7141-093), pins moved by
automated pull requests ("80) approved.", D7141-094) and pull requests gated
only by fast Linux checks ("81) ok lets go with all your suggestions here",
superseded D7141-095, now D1062-009). Under D7141-103, he settled the
merge method: "lets use squash, thats decided." Under D7141-104, he chose
the account that merges to author each squash commit of an agent pull
request and, after GitHub refused that account's noreply address, chose the
address it authors under "for now", designated as `jose@nobul.tech` in
D40ff-004. In session 40ff, he decided that GitHub web and app merges pass
post-merge attestation without requiring CLI `attest squash-body`, adopting
multi-paragraph trailer checking on `COMMIT_MESSAGES` plus a curated
`.github/workflows/merge.yml` workflow (`ready-to-merge` label or `/merge`
comment, using the GitHub App token of D7141-122) while continuing to fail
loudly on blank or title-only squash bodies such as PR #52 `7a412a4` (D40ff-009,
superseding D40ff-002), and requiring every failure condition to specify the
action to take when triggered (D40ff-008). In session 717a, he kept CI on the
single `main`-scoped Anthropic OIDC federation rule with pull request reviews
staying session-driven (D717a-001), replaced checked-in release-action deny
rules with server-side enforcement, least-privilege identity/token RBAC and
explicit per-harness allow rules where needed (D717a-002, superseding
D7141-102), required first-class Antigravity parity with generic harness
naming across RFCs (D717a-003), authorized agents to run
`npm run repo:settings` (D717a-004), and required an explicit target version
on every planned item (D717a-005). On 2026-12-10, he stored an App Store
Connect team API key in his login keychain as `viewsesh-notary` (D7141-153)
and directed "133) sign and notorize wherever it is easiest.  i like
automating it as much as possible" (read as D7141-156, review after: local
macOS signing, notarization, stapling and manifest signing in one command on
his Mac, keeping Apple credentials out of GitHub secrets). On 2026-12-30,
after GitHub's hosted macOS runners repeatedly failed to start on `main`
and a macOS job without a runner kept three Windows failures out of the
failure issue (#473, #374; S23), he ruled that those runners block
nothing and are optional and best effort, and approved a pull-based local
check on his Mac with no self-hosted runner (D1062-009, which supersedes
D7141-095 and carries its other clauses forward). Throwaway macOS runners
follow under D1062-010 (#474). Asked whether that check should run as his
own user, he chose best practice and offered to authenticate where root
is needed, read as a dedicated standard account whose creation and job
installation stay his own gated steps (D2f16-013, review after).

Decisions this builds on ([decision log](../../decisions.md)): D7141-001
(the repository), D7141-002 (MIT), D7141-004 (three OSes), D7141-009 (free
and open-source tools), D7141-010 (public, guarded before the first push),
D7141-012 (unsigned builds, CI ready for signing), D7141-016 (agents merge
after CI and a review), D7141-020 and D7141-035 (tooling is product-grade
TypeScript run by Node), D7141-022 and D7141-031 (the project identity and
attested agent commits), D7141-040 (the CLI ships inside the app), D7141-041
(IDs frozen at acceptance), D7141-045 (organized as a top-tier open-source
project), D7141-046 (Electron), D7141-056 (the commander accepts an RFC by
his word), D7141-057 to D7141-066 (monorepo, tooling and identity
decisions), D7141-069 to D7141-071 (approved app stack, security-fix age
exception and delegated RFC acceptance), D7141-075 to D7141-077 (the
decision audit), D7141-080 (the age rule covers runtimes and Actions),
D7141-082 to D7141-087 and D7141-090 (Node 26, Python 3.15, platform list
and merge policy; D7141-090: macOS builds can be Developer ID signed and
notarized), D7141-093 and D7141-094 (Actions and automated pin bumps),
D7141-101 ("Windows 11" means its two newest feature updates), D7141-103 (pull
requests merge by squash only), D7141-104 (squash commits are authored by the
merging account), D7141-153 (notarization team API key in login keychain profile
`viewsesh-notary`), D7141-156 (local macOS signing, notarization, stapling and
manifest signing on the commander's Mac with no Apple secrets in GitHub),
D40ff-004 (`jose@nobul.tech` is the merging and commander email and may be
logged), D40ff-008 (every failure condition specifies the action to take when
triggered), D40ff-009 (multi-paragraph trailer checking plus curated `merge.yml`
workflow so GitHub web and app merges pass post-merge attestation, superseding
D40ff-002), D717a-001 (single `main`-scoped OIDC rule and session-driven
reviews, superseding D7141-017; partly reversed by D65ce-024 with one
advisory API review), D717a-002 (server-side enforcement, least-privilege
RBAC and explicit harness allow rules, superseding D7141-102), D717a-003
(first-class Antigravity parity and generic harness naming), D717a-004
(agents may run `npm run repo:settings`), D717a-005 (explicit target version
on every planned item), D717a-012 (`/merge`-only `merge.yml`), D717a-013
(30-day age-gated Dependabot, `ci:pin-bump`, fail-closed
`ci:dependency-gate` and single-source `.github/tool-pins.json`), D717a-014
(strict v0.0 approval for `<30d` unapproved transitive security updates),
D717a-015 (`viewsesh-bot` per-workflow token down-scoping for `pins.yml`),
D717a-016 (`red-first` conditional PR comment), D717a-017 (trial CI
Anthropic OIDC with `HARNESS_EVAL_CI_ENABLED=false` Plan B contingency),
D1062-009 (fast Linux PR checks, required Windows and Ubuntu jobs after a
merge, best-effort GitHub-hosted macOS jobs and the local macOS check,
superseding D7141-095), D1062-010 (throwaway macOS runners, #474; the
local check tests `main` on macOS until they ship) and D2f16-013 (the
scheduled local check runs under a dedicated standard account, set up by
the commander).

Evidence: research [7141-5](../../research/7141-5-oss-devops-plan.md)
sections 3, 5, 9 and 10;
[7141-4](../../research/7141-4-stack-app-stack.md) sections 6 and 7;
[7141-32](../../research/7141-32-node-perm-spike.md) section 5;
[717a-5](../../research/717a-5-age-gated-dep-updates.md); the
[tool evaluations](../tool-evaluations/README.md) of
missions 7141-29 and 7141-31; the platform facts that mission be58-1 read
on 2026-12-09 (Design, "Supported platforms"); Apple's "Customizing the
notarization workflow" documentation (read 2026-12-10) and macOS 27.0
`codesign(1)`, `notarytool(1)`, `stapler(1)`, `spctl(8)`, `ditto(1)` and
`hdiutil(1)` manual pages (Design, "macOS signing").

## REF-0008-14

Moved from RFC-0008 `### Test-first gates` in v1.44.
The overview of test-first layers that preceded the requirement table.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`.

From section D, "Test strategy", of
[agentic development](../agentic-development.md). The
pull request gates below are the guarantee; RFC-0005's hook and skills,
which run earlier, make test-first work the easy path for an agent
(research [7141-71](../../research/7141-71-agent-harness.md), section
2.5):

| Layer | Runs | Catches | Requirements |
| --- | --- | --- | --- |
| `test-first` hook | at an agent's write | source written before any requirement test on the branch (observe mode first) | RFC-0005 REQ-HRN-061 to 065 |
| `verify` skill and script | before a commit or push | failing checks and requirement tests | RFC-0005 REQ-HRN-058 to 060 |
| `tdd` skill | when an agent chooses it | tests shaped by the code the agent plans | RFC-0005 REQ-HRN-059 |
| `red-first` | each pull request | a requirement test that never failed by an assertion | REQ-BLD-043, 128 |
| `test-integrity`, `features-diff`, `features:check` | each pull request | an undeclared change to a passing test, fewer assertions, added skips; feature edits; a `passing` feature whose requirement has no test of the kind its tag names, an environment test for `[environment]` included | REQ-BLD-045 to 049, 137 to 139, 200, 201 |
| Code reviewer | each pull request | a declared change that weakens a failing test; a test that checks the code against itself; non-compliant `[property]` tests | REQ-BLD-097, 098, 236 |
| `mutation` | each pull request, once its tool is approved | tests that pass whatever the changed code does | REQ-BLD-099 to 102 |
| Behavioural evals | on a rule, model or harness change | how often agents actually work test-first | [RFC-0014](../../../rfcs/0014-harness-evaluation.md) |

## REF-0008-15

Moved from RFC-0008 `### Repository inventory and audit records` in v1.44.
The table of files, kinds and responsibilities.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`.

| File | Kind | Responsibility |
| --- | --- | --- |
| `tools/repo-check/naming.json` | Authored | Path patterns and exact exceptions with `overrides`, `placement`, `migrationStatus`, `owner`, `consumers`, `authority`, `requirements`, `historyRefs` and optional `generated` metadata |
| `tools/repo-check/naming.schema.json` | Authored | JSON Schema (Draft 2020-12) validating `naming.json` structure |
| `tools/repo-check/src/inventory.ts` | Implementation | Generator, `--check` verifier and `--audit` envelope emitter |
| `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` | Authored (D8326-004, D8326-010) | Supplemental non-normative RFC material (`<kind>` in `diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`), cited by permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, or `## Versions` for `history`) and registered as a naming family in `tools/repo-check/naming.json` |
| `docs/engineering/repo-inventory.json` | Generated | Deterministic bytewise-ordered inventory of every tracked file and derived non-root directory; sole owner of path-level facts |
| Audit envelope (`--audit [--out <path>]`) | Ephemeral | Separate tree-comparison record holding Git `revision`, per-entry `objectId`, `lastEdit`, `codeownersLine`, `rawMatches` and diagnostics; kept outside tracked `docs/engineering/repo-inventory.json` |
| `agents/harness-artifacts.json` | Authored (RFC-0017) | Maps stable `art:<category>:<slug>` IDs, ten artifact categories, `data` and `tools` subtypes and `inventoryRefs[]` to `repo-inventory.json` paths and structured member selectors |
| `agents/harnesses/<harness>.json` | Authored (RFC-0017 / native RFCs) | Records per-harness, surface, build, OS and architecture qualification evidence keyed by `artifactId` |

## REF-0008-16

Moved from RFC-0008 `## Design`, `### Toolchain` in v1.44.
Its "Floor job" and "The packager pull request" bullets.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`.

- **Floor job.** `npm ci` runs under the `.node-version` Node, because
  `engine-strict` makes npm refuse the root and `tools/` workspaces under
  the floor release (design review 7b46-1 read this in npm 11.16's
  source; npm 12 is unverified, and this order works either way); the job
  then switches to the floor release for the core and CLI tests only.

- **The packager pull request** landed under D65ce-018 instead of waiting
  for 2027-01-07, the day the first advisory-free `glob` and `minimatch`
  of 2026-12-09's resolution would have turned 30 days old. The commander
  approved every package of the tree that Electron Forge 8.0.1 resolves
  at install, at the exact versions the lockfile pins (D65ce-018, amending
  D717a-014 for this tree only). The install keeps `min-release-age=30`
  and lifts it, through `--min-release-age-exclude`, only for `tar`, whose
  override (Forge's, 8.0.2) it could not otherwise resolve, and for
  `cross-spawn` and `minimatch`, whose versions 30 days old or older carry
  advisories. Each package the install added that was not already approved
  by name (97 of 103) has a version-scoped `approvedPackages` entry naming
  its record and D65ce-018 (REQ-BLD-276), and `ci:dependency-gate` accepts
  those versions and no other version of those packages younger than 30
  days (REQ-BLD-233, 275). A later version of one of them passes once it is 30
  days old, as an unapproved transitive does (D717a-014), or sooner when a
  commander decision adds it to the entry's `versions` or, since v1.45, when
  it fixes a high or critical advisory (REQ-BLD-275, D2f16-014);
  known-advisory hard
  blocks still apply (D65ce-018;
  [Forge record](../tool-evaluations/electron-forge.md),
  "D65ce-018 install").

## REF-0008-17

Moved from RFC-0008 `### Toolchain pins` in v1.44.
The paragraph on why two pins take the later of two dates.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`.

Each age runs from publication (REQ-BLD-131). Because Node's `index.json`
date and GitHub release `published_at` can skew by up to two days
([717a-5](../../research/717a-5-age-gated-dep-updates.md)), Node's age
runs from `max(index.json date 23:59:59Z, published_at)`; python.org's
`release_date` falls before or after the tag's tagger date, so Python's
runs from the later of the two
([Node record](../tool-evaluations/node.md),
[Python record](../tool-evaluations/python.md)).

## REF-0008-18

Moved from RFC-0008 `### Test isolation and the leak check` in v1.44.
Its opening paragraph on the two leaks the module answers.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`.

Git sets `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE` and other `GIT_*`
variables for the hooks it runs, and lefthook's `pre-push` runs
`npm run check` under them. A test that inherits them and runs git in its
own temporary repository reads and writes the hook's repository instead
(defect 2 of note
[65ce-16](../../research/65ce-16-shipped-broken-harness.md)). A test that
derives a path from `HOME` writes into the developer's home. Linked
worktrees share the main checkout's common git directory, so a worktree
isolates neither (note
[65ce-22](../../research/65ce-22-attestation-leaks.md), section 4.1).

## REF-0008-19

Moved from RFC-0008 `### Supported platforms` in v1.44.
The facts read on 2026-12-09 and the paragraph on how the readings
were settled.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`. "The table" and its rows are the table in RFC-0008
[Supported platforms](../../../rfcs/0008-repository-build-release.md#supported-platforms).

Facts behind the table, read on 2026-12-09 by mission be58-1:

- Apple calls macOS 27 Golden Gate "the latest major version of the Mac
  operating system" and says: "If you have a Mac with Apple silicon, you
  can upgrade to macOS 27" (support.apple.com, article 127255). macOS 26
  was the last release for Intel Macs, so macOS is arm64 only.
- Microsoft lists Windows 11 26H2 (2026-09-29) as the current feature
  update, serviced to 2028-10-10 for Home and Pro, and 25H2 as serviced to
  2027-10-12 (Windows 11 release information). Windows 11 runs on x64 and
  Arm.
- Canonical's release-cycle page (ubuntu.com/about/release-cycle) ends
  standard support for 24.04 LTS in May 2029; the Ubuntu wiki's Releases
  page says June 2029. 26.04 LTS (April 2026) is the newest LTS. 22.04
  LTS, whose standard support ends in May 2027 (June 2027 on the wiki),
  left the platforms with D7141-085.
- Electron 45 supports macOS 13 and later and Windows 10 and later, x64
  and arm64, and Linux distributions "in versions that are still supported
  by both Chromium and the distro maker" (its README at v45.6.2), so every
  row is within Electron's support.
- GitHub's standard runners, free on public repositories, include
  `xcode-27`, `windows-11-arm` and `ubuntu-24.04-arm`; none runs Windows
  11 on x64 (GitHub-hosted runners reference). The runner images' own
  readmes give `xcode-27` as "macOS 27.0.1" and `windows-11-arm` as build
  26200, which is 25H2 (design review be58-5, re-read 2026-12-09).
- The runner-images README's "Available Images" table lists Ubuntu 26.04
  as `ubuntu-latest` or `ubuntu-26.04` (x64) and `ubuntu-26.04-arm`
  (arm64), and the `-latest` label marks a GA image (read by mission
  7141-51 on 2026-12-09, github.com/actions/runner-images).

D7141-085 settles two of the readings v1.1 flagged: the latest macOS is
macOS 27, on Apple silicon only, so macOS 26 and Intel Macs are
unsupported; and Ubuntu is 26.04 and 24.04, with 22.04 dropped. D7141-101
settles the third: "Windows 11" means the two newest Windows 11 feature
updates, x64 and arm64, so when Microsoft ships a new feature update, the
older of the two leaves the platforms. It replaces v1.4's reading, every
feature update Microsoft services.

## REF-0008-20

Moved from RFC-0008 `## Alternatives` in v1.44.
The whole list.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`.

- A repository per component or per OS (`viewsesh-core`, `viewsesh-cli`,
  `viewsesh-osxapp`, `viewsesh-winapp`): rejected (D7141-057); one change
  often spans core and app, RFC-0005's tooling is tested with the product,
  versions would need cross-repository pins, and Electron builds every OS
  from one codebase, so per-OS repositories would hold copies of one app.
- Bazel: rejected (D7141-057). It adds a second build language (Starlark)
  and a toolchain of its own on three OSes, while npm comes with Node, Node
  runs the TypeScript tools directly (D7141-035), and three product
  workspaces need no build graph or remote cache. The npm lock-in is
  small: workspaces and the lockfile are standard, and each contract
  script names a behaviour, not a tool, so another package manager or
  build tool replaces the runner, not the contract.
- Turborepo or Nx: rejected for now, like Bazel; a build tool beyond npm
  is adopted only when build times show the need (D7141-057). Revisit if
  CI takes more than 10 minutes.
- pnpm workspaces: rejected; GitHub's dependency graph does not read the
  default pnpm 12 lockfile of projects that pin a pnpm version, so
  Dependabot alerts stop (7141-5 C7).
- Go, Rust or Python for the CLI or the tools: rejected (D7141-058); a
  second language for the same code, while Node runs TypeScript on all
  three OSes.
- Python packages for the test oracles: rejected (D7141-058); the standard
  library runs on every OS with nothing to install or evaluate.
- macOS x64 artifacts: dropped under D7141-085's platform list; macOS 27
  runs only on Apple silicon.
- A version per workspace (Changesets): rejected; one product, one version
  on the band and in the custody log.
- `.node-version` naming only a major: rejected; two runs of one commit
  could use different bundled SQLite releases.
- Build date from the wall clock: rejected; two builds of one commit would
  differ.
- Committed must-fail fixtures: rejected; they would fail the checks they
  exist to test.
- Check logic written into workflows: rejected; local runs, agent hooks
  and CI must run the same checks (section E of
  [agentic development](../agentic-development.md)).
- Repository settings changed by hand in the web UI: rejected after
  bring-up; they could not be reviewed or reproduced.
- macOS Developer ID signing and notarization in GitHub Actions with
  exported certificates and API keys as `release` secrets: rejected
  (D7141-153, D7141-156); both credentials already live in the commander's
  login keychain and every release already runs a local step to sign the
  update manifest (RFC-0010 REQ-SEC-311), so combining both in one local
  command (`npm run release:sign`) keeps Apple credentials off GitHub
  without adding a manual step.
- A recorded evidence file as proof of an `[environment]` requirement
  ([note 65ce-16](../../research/65ce-16-shipped-broken-harness.md),
  E2): rejected for `features:check`; a file shows one run, while a test
  runs again after each change. A pull request records its run in the
  code's real environment in its body instead (D65ce-038).
- A new `test/environment/` tier (note 65ce-16, E2): rejected for now; the
  `e2e/` tier and the platform-skip helper already place each environment
  test where its environment is (REQ-BLD-031, 080), and the name marks its
  kind.
- `REQ-BLD-236` seeded/exhaustive `[property]` floor (`D1062-006`) vs. Do
  Nothing (`REQ-BLD-138` prefix-only), strict seeded-only (breaks finite
  proofs) or unevaluated library: drawback: review/seed plumbing; revisit if
  runs breach `REQ-BLD-110` 60 s or a library passes Phase 2 evaluation.
- v1.42, macOS in `platforms.yml` (#473, D1062-009). Chosen: separate
  best-effort macOS jobs, a `report-failure` condition that reads each
  required job's result as other than `success`, and a pull-based check
  run by its own scheduled job under a dedicated standard account
  (D2f16-013). Rejected:
  - Do Nothing: macOS legs without a runner kept failing runs on `main`
    and hid three Windows failures from the report (S23).
  - Keep the matrices and add `== 'abandoned'`: also reports every macOS
    runner outage, against D1062-009.
  - `continue-on-error` on the macOS leg of a shared matrix: its effect
    on a job no runner acquires is undocumented, and the leg's result
    would still become the matrix job's (S23).
  - Keep the matrices and decide in a step from the jobs API: runs a job
    on every push, adds `actions: read` and puts parsing logic in the
    workflow, against REQ-BLD-030.
  - A persistent self-hosted macOS runner: lets a public repository's
    workflows start work on the Mac (RFC-0004 T26, D717a-017).
  - RFC-0014's `harness:scheduled` LaunchAgent for the stages too: one
    schedule, lock and status file for two kinds of failure.
  - A LaunchAgent under the maintainer's own user: code from `main`
    could reach his keychain, SSH keys and files (D2f16-013).
  - One account for the check and the #474 runner host: that host
    account will hold runner registration credentials.

  Drawbacks of the choice: macOS failures open no issue and wait for a
  reader (#478); the check needs an account, a second checkout and a
  system job only the commander can set up; the split renames the macOS
  checks; each new platform job needs a macOS twin; and the limits of
  REF-0008-08 remain. Reversal: the session commander proposes returning
  macOS to the required jobs, or retiring the local check, when the
  throwaway runners of #474 ship and pass review (D1062-010).
- CodeQL Action ownership and bundle lookup (v1.43, `D2f16-010`,
  `D2f16-011`). Doing nothing, with hand moves while the lookup stays
  broken: rejected; every CodeQL move fails the gate. Keeping Dependabot
  for `github/codeql-action` with a follow-up commit that fixes
  `tool-pins.json`: rejected; every such pull request starts red and needs
  a second writer. Keeping a `v<value>` fallback request beside the bundle
  tag: rejected; a second request hid the doubled prefix behind its own
  HTTP 404. Skipping an unresolvable release without a word, or reporting
  it as a warning with exit 0: rejected; a green run left the 4.39.7
  security release unproposed, and `D2f16-010` asks for a loud failure.
  Drawback of sole `pin-bump` ownership: while `pins.yml` fails or the
  App's secrets are unset, a person or agent moves the Action by hand; the
  maintainer revisits it when a failure of REQ-BLD-271 or 273 turns
  `pins.yml` red on two consecutive scheduled runs.
- Re-pins, the high-severity fast track and the advisory block (v1.45,
  `D2f16-012`, `D2f16-014`, `D2f16-043`). Doing nothing: rejected; each re-pin
  of an Action approved by exception waited on a new decision, and an
  exact-version approval held a high-severity `ws` fix for 30 days. Reading an
  open advisory range literally: rejected; `>= v2.10.0` would block every
  later `gh` release (S29). A fast track with no check of other advisories:
  rejected; `ws` 8.23.2 would pass inside GHSA-8862-65x6-997w (S29). A merge
  hold on fast-tracked CodeQL Action pull requests: rejected (`D2f16-043`).
  Drawbacks and revisit triggers: [REF-0008-30](#ref-0008-30).

## REF-0008-21

Moved from RFC-0008 `## Security and privacy` in v1.44.
The restatement of the issue-writing jobs (the opening of one bullet)
and the bullet that maps the security requirements to RFC-0004's
threat table.
Quoted section names are RFC-0008's, and S-numbers cite its
`## Sources`. The job list is the v1.43 wording; the live list is RFC-0008
[CI workflows](../../../rfcs/0008-repository-build-release.md#ci-workflows).
"The security requirements here" are RFC-0008's.

- Six live jobs across six workflows (one per workflow) write issues under
  `tools/repo-check/src/workflows.ts` `allowIssues`: `report-failure`
  (`platforms.yml`), `gate-review` (`gates.yml`, single-job `checkGatesJob`
  contract, `RFC-0005` `REQ-HRN-081`), `harness-status` (`harness-eval.yml`),
  `harness-review` (`release.yml`), `issue-comment` (`issues.yml`,
  `RFC-0041` `REQ-ISS-012`) and `issue-maintenance` (`issue-maintenance.yml`,
  `RFC-0041` `REQ-ISS-014`). Each runs without an AI harness; planned `#202`
  branch, PR and schedule maintenance (`RFC-0016` `REQ-DLV-050`) stays outside
  `allowIssues` today, and the
  [CI workflow rules](../../../rfcs/0008-repository-build-release.md#ci-workflows)
  restrict
  evidence in each body with actions, owners and applicable deadlines
  (D7141-029, D65ce-048, D65ce-055).

- The security requirements here (REQ-BLD-010, 015, 025, 033, 035, 053,
  055, 056, 062, 064, 066, 077, 083, 089 to 092, 103, 111, 112, 116 to
  127, 131 to 136, 140, 141, 230, 233, 239 to 241, 244 and 270 to 278;
  superseded IDs replaced) are outside RFC-0004 REQ-SEC-150's cross-check,
  which covers `REQ-SEC` IDs; RFC-0004's threat table maps them across T2,
  T3, T12 to T16, T21, T24 and T27 (087 to 093 since v1.8, 010 and 094
  since v1.11, 068 since v1.12, 025 and 062 since v1.14, 103 in T13, 111 to
  116 in T13, T14, T16 and T24 since v1.22, 117 to 127 in v1.23, 129 to 136
  in T13 and T14 since v1.24, 140 and 141 in T13 since v1.27, 230 and 233 in
  T13 (230 also in T21) since v1.28, 239 in T14 since v1.33, 270 to 273
  in T13 since v1.35, and 274 to 278 in T13 since v1.36), except 240, 241
  and 244: the local check's two rows
  join the threat table in a follow-up amendment of RFC-0004 now that
  D2f16-013 settles the account, and 244 is the repository-wide form of the
  one-job limit T14 already describes under 239.

## REF-0008-22

Moved from RFC-0008 ``### Curated web and mobile merge (`merge.yml`)`` in v1.44.
Its first two bullets: triggers, concurrency and `zizmor`, and job
isolation with the three jobs. The exit-code bullet and the
failure-action table stay in RFC-0008.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.

- **Triggers, concurrency and `zizmor`.** `issue_comment` (`created`) only
  (D717a-012), group `merge-${{ github.event.issue.number }}`, top-level
  `permissions: {}`. Because `workflow-lint` runs
  `zizmor --persona pedantic` (which flags
  `issue_comment` under `dangerous-triggers`), `merge.yml` carries narrow
  `# zizmor: ignore[dangerous-triggers]` annotations with rationale pointing
  to `ref: main`-only checkout (REQ-SEC-161) and the secret-free `authorize`
  gate below.
- **Job isolation (`authorize` -> `report-block` / `merge`).** Three jobs
  keep the GitHub App private key off any runner triggered by an unauthorized
  actor and preserve RFC-0004 REQ-SEC-160 on untrusted triggers:
  1. **`authorize`** (no secrets; read-only `contents: read`,
     `pull-requests: read`, `checks: read`, `statuses: read`): gated by a
     job-level `if:` (`github.event.issue.pull_request != null`). Checks out
     `main` only (`ref: main`,
     `persist-credentials: false`, REQ-SEC-161), sets up Node via
     `.github/actions/setup-node`, fetches pinned `gh` (`ci:fetch-tool gh`,
     D7141-113), and runs `npm run ci:merge -- --authorize` (REQ-BLD-030),
     reading every untrusted field only from `$GITHUB_EVENT_PATH` or `env:`
     (REQ-BLD-053). In order:
     - **Filter.** Exit 0 silently if an `issue_comment`'s trimmed body is
       not `/merge`.
     - **Authorize actor.** Verify `github.actor` holds `admin` or `maintain`
       permission via
       `GET /repos/{owner}/{repo}/collaborators/{actor}/permission` (the
       live probe that
       [REF-0008-01](0008-repository-build-release-rollout.md#ref-0008-01)
       lists verifies read-only `GITHUB_TOKEN` access on `nobul-tech/viewsesh`;
       if GitHub returns 403, pre-filter `author_association` to `OWNER` or
       `MEMBER` and verify permission with a `metadata: read`-only token,
       never granting write permissions before authorization). If an
       unauthorized actor posts `/merge`,
       exit 0 silently without commenting (preventing public-repo comment
       spam).
     - **Verify PR state and live required checks.** Require the pull request
       to be open, non-draft, targeting `main`, and read the live required
       check contexts from `GET /repos/{owner}/{repo}/rules/branches/main`
       (`required_status_checks` rule, failing closed if empty). Verify every
       listed context has `conclusion === "success"` in paginated
       `/commits/<head.sha>/check-runs` or `state === "success"` in
       `/commits/<head.sha>/status` on `head.sha`. Output `authorized=true`,
       `pr_number` and `head_sha` when all pass, or `cleanup=true` with
       `reason` and `remediation` when any check fails.
     - **Dependencies.** The merging agent verifies that every prerequisite
       in `Depends on:` has merged (REQ-PRC-013). Df9cf-019 also requires
       `/merge` to stop and list every unmet dependency (S6). The author
       resolves or drops each one before retrying.
       [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md#merging)
       describes the
       automated check in REQ-DLV-030 (mission 65ce-12-3). The check is
       absent at `c53166dc` (S16). Issue #200 tracks implementation and proof.
  2. **`report-block`** (no secrets; `contents: read`,
     `pull-requests: write`, never `issues: write`, preserving "CI
     workflows"'s six live issue-writing jobs; `needs: [authorize]`,
     `if: needs.authorize.outputs.cleanup == 'true'`): checks out `main`
     only and runs `npm run ci:merge -- --report-block` to post the comment.
  3. **`merge`** (`needs: [authorize]`,
     `if: needs.authorize.outputs.authorized == 'true'`; `contents: read`,
     `pull-requests: write`, never `issues: write`): checks out `main` only
     (`ref: main`, `persist-credentials: false`), fetches pinned `gh`, and
     runs `npm run ci:merge -- --execute`. If the GitHub App credentials
     (D7141-122) are unset, it posts a comment
     stating the App is inactive and to merge via GitHub web
     (`COMMIT_MESSAGES`) or CLI `attest squash-body`, and exits 0. Otherwise
     it runs `npm run attest -- squash-body <pr> --body-file <tmp>` with
     `--author jose@nobul.tech` (D40ff-004), verifies that `squash-body`'s
     `head:` output equals `authorize`'s `head_sha` (preventing TOCTOU
     head-swap drift), mints a short-lived GitHub App installation token
     scoped to `nobul-tech/viewsesh` (`contents: write`,
     `pull-requests: write`, never `workflows: write`, D717a-015) via
     `node:crypto`, and calls
     `PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge` with
     `merge_method: "squash"`, `sha: <head_sha>`, `commit_title` and
     `commit_message`. Omitting `author_email` lets GitHub default the
     squash commit's author to the pull request author, and authenticating
     with the GitHub App token ensures GitHub fires post-merge `on: push` CI
     and platform workflows (which `GITHUB_TOKEN` suppresses). The resulting
     `trailers` push run passes via RFC-0007 REQ-HRN-102's `"merge_app": true`
     PR-author check. Note: a human-only pull request (no `Agent-Attestation`)
     merged via `merge.yml` needs its `Signed-off-by` address to match the
     pull request author's primary GitHub email; otherwise use CLI or web
     merge.

## REF-0008-23

Moved from RFC-0008 `#### Pattern grammar and resolution rules` in v1.44.
The six numbered rules.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.

1. **Anchored POSIX paths.** Every `pattern` and exception `path` is one
   anchored, case-sensitive, repository-relative POSIX path. Files and derived
   directories match independently according to `kind`.
2. **Capture tokens.** Literal segments match byte for byte. Pattern captures
   `<name>`, `<workspace>`, `<skill>` and `<area>` match one lowercase kebab
   token (`[a-z0-9]+(?:-[a-z0-9]+)*`), allowing at most one capture per segment
   with optional fixed literal prefix or suffix. Repeated captures in one
   pattern require identical values. `<workspace>` captures cross-check against
   tracked workspace manifests and approved root globs. Arbitrary regular
   expressions and recursive globs stay out of declarations.
3. **Order-independent resolution.** Every tracked file and derived non-root
   directory resolves to one declaration. An exception with `"overrides": null`
   requires zero raw pattern matches. An exception with
   `"overrides": "<family-id>"` requires precisely that one raw pattern match.
   Multiple unresolved matches, zero matches, duplicate IDs or paths, stale
   exceptions, unknown override targets and case-fold or Unicode normalization
   collisions fail closed.
4. **Safe Git enumeration.** Enumeration reads NUL-delimited tracked paths from
   Git at the requested revision or staged index snapshot. The shared macOS
   metadata predicate excludes `.DS_Store` and `._*` before parent derivation
   while REQ-BLD-181 rejects tracked metadata independently. Non-root parent
   directories derive once. Unresolved index stages, invalid UTF-8, traversal,
   absolute paths, ambiguous separators and unsupported symlinks or gitlinks
   fail closed without being followed.
5. **Deterministic output vs audit separation.**
   `docs/engineering/repo-inventory.json` sorts entries in bytewise POSIX path
   order and omits local paths, wall-clock timestamps, branch names, commit
   revisions, `objectId` and `lastEdit`. It lists itself as an expected
   generated output with no self-hash. The `--audit` command emits the Git
   `revision`, `objectId`, `lastEdit`, `codeownersLine` and raw match
   diagnostics in a separate envelope so committed inventory bytes remain
   reproducible across commits.
6. **Placement, migration and missing-owner stop.** Each entry records
   `placement` (`canonical`, `generated`, `native`, `legacy`, `test`, `fixture`,
   `doc`, `config`) and `migrationStatus` (`active`, `migrating`, `deprecated`,
   `retired`, `planned`), plus `historyRefs` linking to canonical inline
   supersession records (`docs/decisions.md` `superseded_by`, `rfcs/*.md`
   `Superseded by`) or `docs/engineering/governance-index.json` (`D2ffd-001`;
   see Accepted
   [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)).
   Retiring or removing
   a path while active unmigrated consumers remain fails `--check`
   (`REQ-BLD-234`). When any declaration, inventory entry or tracked path lacks
   a valid owner handle or `.github/CODEOWNERS` resolution, `npm run inventory`
   and `--check` leave the committed inventory untouched, exit 1 and route the
   diagnostic (with a quoted ASCII-escaped path identifier, declaration or
   artifact ID, reason, repair steps and retest command) to the repository
   maintainer fallback (`REQ-BLD-227`).

## REF-0008-24

Moved from RFC-0008 `### Mutation gate decision` in v1.44.
The whole section body.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.

The `mutation` key of `agents/gate-modes.json` starts at `observe`
(D7141-139) with the `nightly-runs` trigger of
[RFC-0005, "Gate decisions"](../../../rfcs/0005-agent-harness.md#gate-decisions):
fourteen completed runs of the `mutation-full` job on `main` after the
gate's `since`, the session commander's reading of D7141-139's "nightly
baseline" (review after). Runs count only once the mutation tool is
approved, since the job arrives with it (REQ-BLD-099 to 102). At
fourteen, `gate-review` opens `Gate decision due: mutation` with
RFC-0005's action (record the decision in `docs/decisions.md` and set
the gate), owner and seven-day due date ("CI workflows").

GitHub's REST API reads no job summary (its workflow-jobs endpoints
return a job, its steps and its log; design review ba50-9, read
2026-12-10), so the `mutation` and `mutation-full` jobs also upload
their mutant list as an artifact, kept 90 days, past the fourteen
nightly runs of a window: each mutant's file, line, mutator and
requirement IDs, and no record text (D7141-029). `gate-review` downloads
those artifacts with `actions: read` and takes each job's run time from
the jobs API's `started_at` and `completed_at`. A run or pull request
whose artifact has expired counts as no evidence, never as clean.

The issue lists the evidence, per counted run and pull request:

- each counted `mutation-full` run's mutants that survive or that no test
  covers on tier-3 lines (`agents/risk-tiers.json`), grouped by
  requirement ID (REQ-BLD-102), so the counts show how the baseline moves;
- each counted pull request, one merged after `since` whose `mutation`
  job mutated at least one changed line, with the mutants it reported on
  changed tier-3 lines (REQ-BLD-100);
- the `mutation` job's run time on those pull requests beside the slowest
  other job of `ci.yml` in the same runs, since pull requests keep to
  fast checks (D1062-009).

The owner's default, the session commander's reading (review after):

- `enforce` when all three hold: no reported mutant shows the job
  misjudging (a mutant on a line the pull request left unchanged, or
  requirement IDs other than those of the tests covering it); at least
  ten counted pull requests carry the `mutation` job's artifact, the same
  ten as the `test-first` gate's; and the job's median run time on them
  stays within the slowest other `ci.yml` job's in the same runs;
- otherwise `observe` with a new `since` and `decide-after`: after a fix
  to the job when a mutant shows it misjudging, or to its speed when its
  run time is over that limit, and with fourteen more nightly runs when
  fewer than ten counted pull requests carry the artifact;
- an RFI to the commander when the evidence leaves the choice open, as
  RFC-0005's action says.

## REF-0008-25

Moved from RFC-0008 `### Commit identities` in v1.44.
The whole section body, with its table.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.

D7141-065, amended for squash commits by D7141-104, D40ff-004 and D40ff-009,
with RFC-0007 v1.4:

| Author | Commits as | Trailers |
| --- | --- | --- |
| Agent | `info@nobul.tech`, the repository's local identity (D7141-022) | The RFC-0007 attestation; never `Signed-off-by` |
| Person, the maintainer included | Their own address | `Signed-off-by` with that address (`git commit -s`) |
| Bot on `.github/bot-authors.json` | Its own author identity | Neither |
| Squash commit of a pull request with any agent commit | `jose@nobul.tech` under CLI or web merges (D7141-104, D40ff-004), or the pull request author under `.github/workflows/merge.yml` (D40ff-009) | Every attestation of the pull request's commits, which record the agents, and the `Signed-off-by` lines of the people whose commits it squashed |

D7141-077, amended by D40ff-004, keeps every personal address other than
`jose@nobul.tech` out of tracked files: agent commits keep `info@nobul.tech`,
while `jose@nobul.tech` is the commander's viewsesh and merging address and
may be logged. On a pull request, the `trailers` job checks only the commits
the pull request adds (REQ-BLD-112), so earlier history, the squashed root
commit of D7141-066 included, is never checked again, and a pull request's
own commits are checked only as part of it. Each commit pushed to `main`, the
squash commit of a merge included, is checked by the job's push run with
multi-paragraph parsing (RFC-0007 REQ-HRN-102; REQ-BLD-111, 112;
D40ff-009). A squash commit's author follows RFC-0007, "Squash
merges", and the table's last row. The push run passes the pushing account's
login to `check-commit --author-login`, so REQ-BLD-111 accepts a commit
carrying `Agent-Attestation` in any valid trailer-block paragraph after the
subject when GitHub resolves its author to that account or, when that account
matches a `"merge_app": true` entry in `.github/bot-authors.json` (the
`merge.yml` path, D7141-122, D40ff-009), to the author of the merged pull
request (`merged_at` non-null) whose `merge_commit_sha` equals the commit.
Blank or title-only squash bodies fail loudly for every non-bot commit and
print RFC-0007's recovery action (D40ff-008). Such a squash commit may
carry, beside its attestations, the `Signed-off-by` lines of the people
whose commits it squashed: the one exception to REQ-HRN-020, which applies
only to the check of commits on `main`. In a checkout whose local identity
is `info@nobul.tech`, the maintainer commits under his own address per
commit, with `git -c user.email=<address> commit -s` or a git alias in his
own user configuration, never with `git config --worktree` (Unresolved
questions). GitHub's "Update branch" button adds a merge commit under the
clicking account with no trailer, which REQ-BLD-111 fails; agents update a
branch with `git merge` under the agent identity instead.

## REF-0008-26

Moved from RFC-0008 `### Test isolation and the leak check` in v1.44.
Three paragraphs: why the two named exclusions are temporary, the
reported session file, and the check's limits.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.
"Both entries" are `LEAK-X1` and `LEAK-X2` in the named-exclusion
table, and "the table" is the watched-places table; both stay in RFC-0008
[Test isolation and the leak check](../../../rfcs/0008-repository-build-release.md#test-isolation-and-the-leak-check).
"This RFC" means RFC-0008.

Both entries exempt the leak class this check exists for, so a run
whose own isolation broke would pass unseen while they stand. They stay
only until every active branch has merged the test-isolation module, or
until the check can attribute each file to the run: a file's writer would
be excluded only when it is no descendant of the checked run. Attribution
is out of reach here, since `check:leaks` sees finished files from two
separate processes, and neither a log name's pid nor a work directory
records its ancestry; issue #253 names what it needs. The list holds
nothing else; a new entry needs a change to this RFC and its reason (the
Session Commander's rulings on mission 65ce-31's blocker, 2026-12-14,
review after, which withdrew an earlier split by `CI` and made both entries
temporary).

Harness sessions start in this repository often enough that a new session
file in `agent-attestation/` is reported without failing: in the
baseline run of mission 65ce-31 on 2026-12-14, a Claude Code session
started during `npm run check` and its `<UUID>.json` appeared. A file there
under a test-pattern UUID (`00000000-...`), or under any other name, fails,
here and through RFC-0005 REQ-HRN-306. Apart from its own state file, the
check deletes nothing.

The check compares lists of paths, so it sees added files only. A file the
run changed, a file added below the real `HOME`'s top level outside
viewsesh's directories, and the names git writes in the common git
directory (`config`, `index`, `HEAD`, `refs/`, `objects/` and the rest of
the table's "Left out" list) stay outside it: a test that commits or sets
git's configuration in the real repository passes the check. Clearing
inherited variables still leaves the working directory and absolute
paths available. Issue #329 tracks protection of the real repository's
Git state in v0.0 (D2882-007).

## REF-0008-27

Moved from RFC-0008 `## Design`, `### Builds` in v1.44.
Its Linux sandbox bullet: the evidence, what the jobs and the `.deb`
do, and the `.zip` limit.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.

- On Linux, Chromium's sandbox needs `chrome-sandbox` owned by root with
  mode 4755: without it a window with the sandbox on (RFC-0001
  REQ-SEC-001) aborted at launch on GitHub's Ubuntu 24.04 and 26.04
  images, x64 and arm64 (`kernel.apparmor_restrict_unprivileged_userns`
  read 1 on the x64 images;
  [research 7141-65](../../research/7141-65-drop-path.md),
  finding 8; search spike S1 of mission 7141-67, section 7). The `e2e`
  and `file-tree` jobs set that owner and mode before Electron starts, and
  the `.deb` installs the file with them; a test run with the sandbox off
  would test a configuration users never get. Extracting a `.zip` as a
  user leaves `chrome-sandbox` owned by that user, and `unzip` clears the
  setuid bit unless given `-K`, so the zip alone cannot give the file its
  owner and mode (no spike tested the `.zip`; Unresolved questions).

## REF-0008-28

Moved from RFC-0008 `## Security and privacy` in v1.44.
Its commit-identity bullet.
RFC-0008 cites this section as part of its design. Quoted section
names are RFC-0008's, and S-numbers cite its `## Sources`.

- Agent commits keep `info@nobul.tech`; `jose@nobul.tech` is the
  commander's viewsesh and merging address and may be logged; a person's
  own signed-off commits carry that person's address, a bot's commits its
  own identity, and every personal address other than `jose@nobul.tech`
  stays out of tracked files (REQ-BLD-055, 111, 112; D7141-022, D7141-065,
  D7141-077, D40ff-004). The squash commit of an agent pull request is
  authored under `jose@nobul.tech` for direct CLI or web merges
  (D7141-104, D40ff-004) or defaults to the pull request author under
  `.github/workflows/merge.yml` (D40ff-009); after the merge, the
  `trailers` push run (with read-only `contents: read` and
  `pull-requests: read`) verifies multi-paragraph trailer blocks and checks
  that GitHub resolves the commit's author to the pushing account or,
  under a `"merge_app": true` GitHub App login, to the merged pull
  request's author (RFC-0007 REQ-HRN-102; D7141-103, D7141-104, D40ff-009).

## REF-0008-29

Text of superseded requirement rows, moved word for word from RFC-0008
`## Requirements`, "Toolchain", in v1.45 for length (`D8326-004`). In
RFC-0008 each row keeps its ID, its `Superseded by` prefix and a pointer
here. The fenced lines are the rows as they stood at v1.44; they bind
nothing, and their active successors are REQ-BLD-233, 275 and 276.
`D2f16-042` records that this word-for-word copy keeps the text that
RFC-0000, "Amendments" asks to preserve (session commander, review after;
the commander's confirmation is pending); whether RFC-0000 states this is a
point for #517.

```text
| REQ-BLD-087 | Superseded by REQ-BLD-130 (v1.22). If a pull request adds or changes a `package-lock.json` entry, direct or transitive, whose version was published less than RFC-0004 REQ-SEC-151's age before the job runs, then the `dependency-gate` job shall fail unless that version falls under REQ-SEC-151's security-fix exception (D7141-070) and the pull request body cites the advisory or release notes that name its security fix, and shall name each such version. [example] |
| REQ-BLD-130 | Superseded by REQ-BLD-194 (v1.27). If a pull request adds or changes a `package-lock.json` entry (direct or transitive), then `ci:dependency-gate` shall fail closed unless the package exists on npm, its full packument `time[<version>]` is at least 30 days old, and its key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, or it qualifies under D7141-070 (already approved in `approvedPackages`, same major line, publisher verified via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap, and non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes naming a security fix; unapproved `<30d` transitives fail in v0.0, D717a-014); on failure it shall exit 1 naming package, version, published and eligibility UTC timestamps, failed criterion and remedy (wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, override transitive, add `/tool-eval` + `approvedPackages` or open commander approval RFI), and on upstream API error it shall retry three times with backoff then exit 2 fail closed naming endpoint and HTTP status to re-run `pr.yml` once recovered (D717a-013, D717a-014, D40ff-008). [example] |
| REQ-BLD-194 | Superseded by REQ-BLD-233 (v1.35). If a pull request adds or changes a `package-lock.json` entry (direct or transitive), then `ci:dependency-gate` shall fail closed unless the package exists on npm, its full packument `time[<version>]` is at least 30 days old, and its key appears in `.github/tool-pins.json` `approvedPackages` pointing to its tool-evaluation record, or it qualifies under D7141-070 (already approved in `approvedPackages`, same major line, publisher verified via SLSA provenance / OIDC `trustedPublisher` or prior-version `maintainers` overlap, and non-withdrawn GHSA, repository-level GHSA, OSV advisory or cited release notes naming a security fix; unapproved `<30d` transitives fail in v0.0, D717a-014), or a version-scoped `approvedPackages` entry lists its exact version (REQ-BLD-190, D65ce-018); on failure it shall exit 1 naming package, version, published and eligibility UTC timestamps, failed criterion and remedy (wait, run `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>`, override transitive, add `/tool-eval` + `approvedPackages` or open commander approval RFI), and on upstream API error it shall retry three times with backoff then exit 2 fail closed naming endpoint and HTTP status to re-run `pr.yml` once recovered (D717a-013, D717a-014, D65ce-018, D40ff-008). [example] |
| REQ-BLD-190 | Superseded by REQ-BLD-231 (v1.35). If a pull request adds or changes a `package-lock.json` entry published less than 30 days before the job runs, and `.github/tool-pins.json` `approvedPackages` holds a version-scoped entry for its package (REQ-BLD-191), then `ci:dependency-gate` shall pass that entry when the entry's `versions` lists its exact version, and otherwise shall exit 1 naming the package, the version, its published and eligibility UTC timestamps, the versions the entry approves and the remedy (wait until the version is eligible, pin a listed version, or list the version in the entry under a commander decision ID); a version-scoped entry approves no other version, under D7141-070 included (D65ce-018, D40ff-008). [example] |
| REQ-BLD-231 | If a pull request adds or changes a `package-lock.json` entry published less than 30 days before the job runs, and `.github/tool-pins.json` `approvedPackages` holds a version-scoped entry for its package (REQ-BLD-232), then `ci:dependency-gate` shall validate that `versions` is a non-empty array of exact SemVer strings (exiting 1 naming the package key, field, each invalid item and repair to fix `.github/tool-pins.json` and rerun when malformed) and that `reason` matches a row in `docs/decisions.md` at the pull request's merge base whose `By` column is `commander` (exiting 1 naming the package, `reason`, merge-base mismatch and repair to land a commander decision in `docs/decisions.md` on `main` or remove the version-scoped approval and rerun when absent or not commander-approved), and shall pass the entry only when `versions` lists its exact version; otherwise it shall exit 1 naming the package, version, published and eligibility UTC timestamps, approved versions and narrower remedy (wait until eligibility UTC, pin a listed version or obtain a merge-base commander decision ID); a version-scoped entry approves no other version, under D7141-070 included (D65ce-018, D40ff-008, issues #186, #292, v0.1). [example] |
| REQ-BLD-191 | Superseded by REQ-BLD-232 (v1.35). Each value of `.github/tool-pins.json` `approvedPackages` shall be either a tool-evaluation record path or a version-scoped object holding exactly `record` (a tool-evaluation record path), `versions` (a non-empty list of exact SemVer versions) and `reason` (the ID, `D<sid4>-<nnn>`, of the commander decision that approves those versions); if a value has another shape, then `npm run check:pins` shall exit non-zero naming the key and the field (D65ce-018, D40ff-008). [example] |
| REQ-BLD-232 | Each value of `.github/tool-pins.json` `approvedPackages` shall be either a tool-evaluation record path or a version-scoped object holding exactly `record` (a tool-evaluation record path), `versions` (a non-empty list of exact SemVer versions, each present in `package-lock.json`) and `reason` (the ID, `D<sid4>-<nnn>`, of a commander decision in `docs/decisions.md`); if a value has another shape, omits a required field, contains a non-string or non-exact version, cites a missing or non-commander decision or lists a version absent from `package-lock.json`, then `npm run check:pins` shall exit non-zero naming the key, field, offending value and repair (update `.github/tool-pins.json`, cite a commander decision in `docs/decisions.md` or reconcile `package-lock.json` and rerun `npm run check:pins`) (D65ce-018, D40ff-008, issues #186, #292, v0.1). [example] |
```

## REF-0008-30

Rationale and residual risks of the v1.45 supply-chain rows (REQ-BLD-274
to 278; `D2f16-012`, `D2f16-014`, `D2f16-043`, #502), referenced from
[RFC-0008, "Security and privacy"](../../../rfcs/0008-repository-build-release.md#security-and-privacy).
S-numbers cite RFC-0008's `## Sources`.

Rationale:

- Re-pins (REQ-BLD-274). `D7141-093` and `D7141-119` each named the
  releases current when they were made, so read literally every later
  re-pin, the CodeQL Action security release included, waited on a new
  decision. `D2f16-012` carries the exception to later releases and later
  major lines. The commander limited that to approvals by exception
  (#502): a new major line of an Action or tool approved without one
  still gets its own evaluation and approval.
- Fast track (REQ-BLD-275). The Electron Forge tree's packages are approved
  at exact versions (`D65ce-018`), which held a high-severity `ws` fix for
  30 days (Dependabot pull request #487, `ws` 8.23.4). `D2f16-014` lets a
  fix for a high or critical advisory through. `D2f16-043` adds the
  condition that no other advisory of that rating still covers the new
  version (session commander, review after): `ws` 8.23.2 fixes
  GHSA-w7p6-25gg-jppr and still lies inside GHSA-8862-65x6-997w, so only
  8.23.4 passes (S29). The OSV rating field was read on 2026-12-31 from
  `https://api.osv.dev/v1/vulns/GHSA-rx28-c24h-x234`, whose
  `database_specific.severity` is `HIGH`. Three reviewed entries for
  `@xmldom/xmldom` carry pre-release bounds (read on 2026-12-31 from
  `/advisories?type=reviewed&ecosystem=npm&affects=@xmldom/xmldom`:
  GHSA-6mj3-qw4j-hgrw, `high`, `>= 0.9.0-beta.1, <= 0.9.11`;
  GHSA-g53g-w8rj-fmg7, `high`, `>= 0.9.0-beta.9, <= 0.9.10`;
  GHSA-crh6-fp67-6883, `critical`, `>= 0.9.0-beta.1, < 0.9.0-beta.4`), so
  the reader takes SemVer pre-release bounds.
- Stale versions (REQ-BLD-276). `D2f16-014` keeps a listed version that
  leaves the lockfile through such a fix as a reported, non-failing entry.
  `npm run check:pins` reads committed files only and cannot tell why a
  version left, so the row treats a listed version as stale whenever the
  lockfile holds a higher version of that package in the same major line.
- Advisory block (REQ-BLD-277). Repository advisories carry a
  `patched_versions` text and the reviewed global copies a
  `first_patched_version` (S27, S29). Repository records often leave a
  range open, as `>= v2.10.0` with `patched_versions` `v2.106.0` does for
  `gh`; read literally that range would block every later `gh` release, and
  GitHub's reviewed copies of the same advisories end such ranges at the
  patched version, so the gate does too (`D2f16-043`). Entries
  are matched by package name because a repository also publishes
  advisories for other products (`CodeQL CLI` and `CodeQL runner` in
  `github/codeql-action`, S27). The block applies to every pin change at
  any age and any severity, so a fast-tracked pin that another advisory
  still covers fails without a separate rule.
- `pin-bump` (REQ-BLD-278). REQ-BLD-273 reads the Action's advisories only
  in a run with a candidate younger than 30 days, so the block applies in
  `pin-bump` to fast-tracked candidates and the gate applies it to the
  rest.

Advisory sources per pin (REQ-BLD-277), by pin kind of RFC-0008, Design,
"Toolchain pins":

| Pin | Repository read | Global request (`ecosystem`, `affects`) | Names that count | Version compared |
| --- | --- | --- | --- | --- |
| Node (`.node-version`, `node.floor`) | `nodejs/node` | none | `nodejs/node`, `node` | the pinned Node version |
| Python (`.python-version`) | `python/cpython` | none | `python/cpython`, `python` | the pinned Python version |
| npm (`packageManager`) | `npm/cli` | `npm`, `npm` | `npm/cli`, `npm` | the pinned npm version |
| A `tools` pin (`tools.<name>`) | its `repo` | `go`, `github.com/<owner>/<repo>` and that path with `/v<major>` of the new version | `<owner>/<repo>`, both `affects` values, `<name>` | its `version` |
| An Action (a `uses:` reference) | the `<owner>/<repo>` of its `uses:` path | `actions`, `<owner>/<repo>` | `<owner>/<repo>`, which is also its `approvedPackages` key | its release tag's version |
| The zizmor CLI (`actions.zizmor.version`) | `zizmorcore/zizmor` | `pip`, `zizmor` | `zizmorcore/zizmor`, `zizmor` | that `version` |

An `actions.<key>` name such as `codeql` is no key of the Action's tag:
the Action counts under its `<owner>/<repo>`, and `zizmor` counts for the
CLI version alone. REQ-BLD-277 cites this table, so it changes only by an
amendment of RFC-0008 that `rfc-reviewer` reviews, as RFC-0008 says of
REF-0008-07; that sentence does not name this table yet, and #517 holds the
rule for supplement text a row relies on. Revisit at the first edit of this
table outside an RFC-0008 amendment. Owner: the maintainer.

Residual risks (RFC-0004 T13), each owned by the maintainer:

1. A patch outside the tested major line. An open range ends at the
   entry's lowest patched version above its lower bound, whatever that
   version's major line: an entry `>= 3.0.0` patched only at `3.39.7` lets
   a `v4` release pass. Accepted (`D2f16-043`). Revisit
   when an advisory for a pinned Action or tool carries an open range whose
   patched versions all lie on another major line than the pin.
2. Node and Python. `nodejs/node` and `python/cpython` publish no GitHub
   repository advisories and the gate sends no global request for them, so
   the block reads an empty list for both pins. Accepted for v0.0
   (`D2f16-043`); #503 reads their own advisory databases in
   v0.1. Revisit when #503 lands.
3. No merge hold. A fast-tracked CodeQL Action pull request merges once
   its checks pass, with no person in the loop (`D2f16-043`;
   risk (2) of [REF-0008-10](#ref-0008-10)). Revisit at the first
   fast-tracked CodeQL Action pull request.
4. Blocked proposals. `pin-bump` proposes a candidate eligible by age
   without reading its advisories, so it can open a pull request that the
   gate then fails under REQ-BLD-277. Revisit when `pins.yml` opens such a
   pull request on two consecutive scheduled runs.
5. Module paths. The global request for a `tools` pin derives the Go module
   path from the repository path, and the gitleaks module is
   `github.com/zricethezav/gitleaks/v8` (S29), so a reviewed advisory filed
   under that path is missed; the repository's own list is still read.
   Revisit when gitleaks publishes an advisory. Matching by name misses
   three more cases. The CodeQL bundle (`actions.codeql.bundleVersion`, a
   CodeQL CLI version) goes unchecked, its advisories being filed in
   `github/codeql-action` under the name `CodeQL CLI` (S27); revisit at
   the first `CodeQL CLI` advisory whose range covers a pinned or
   candidate `bundleVersion`. An advisory filed under an Action sub-path
   name such as `github/codeql-action/init`, and one filed under a
   repository's earlier name, would count for nothing; both are inferred
   from the rule and seen in no recorded response. Revisit at the first
   such advisory for a pinned Action or tool.
6. Unreadable entries. A counted entry the gate cannot read fails every change
   of that pin until the maintainer corrects the reader and keeps `pins.yml`
   red (REQ-BLD-278) on each run in which that pin has a candidate younger
   than 30 days; #508 tracks who hears of a red `pins.yml`. A pin whose
   repository answers HTTP 404 on every request (deleted or made private) has
   the same two effects (exit 2 in the gate under REQ-BLD-277), and no rerun
   clears it; the maintainer corrects the repository named for that pin, or
   replaces the tool, in a pull request and reruns `pr.yml` and `pins.yml`.
   Revisit at the first such failure.
7. Stuck pins. A pull request that reverts a pin to a covered version fails
   REQ-BLD-277, and an entry with no patched version covers every later
   release, so no release satisfies the remedy until upstream publishes a fix
   or corrects the entry; the maintainer stays on the current pin and brings
   the case to the commander for a decision. Revisit at the first such
   failure.
8. The general fast track. The condition that no other high or critical
   advisory covers a fast-tracked version binds version-scoped packages
   (REQ-BLD-275) and toolchain pins (REQ-BLD-277, 278). REQ-BLD-233's fast
   track for a package approved by record path carries no such check, so `ws`
   8.23.2 would pass there inside GHSA-8862-65x6-997w; #541 tracks the check.
   Revisit at the first record-path package whose fast-tracked release another
   high or critical advisory still covers.
9. Publisher-set ratings. A repository-level advisory's rating is set by the
   package's publisher, and so is the packument `repository` field that names
   the repository to read, so for that source the fast track of REQ-BLD-275
   adds no check independent of the publisher match. `D2f16-014` accepts the
   advisory's own rating. The cover check of REQ-BLD-275 reads GitHub's
   reviewed global advisories alone, so a high or critical advisory that
   covers the new version and stands only in the package's repository list or
   in OSV, or that GitHub has not yet reviewed, does not stop the fast track;
   for a toolchain pin REQ-BLD-277 reads both sources. Revisit at the first
   version-scoped package fast-tracked on an advisory that GitHub's reviewed
   database does not carry, or to a version that such an advisory covers.
10. Approval kind and record coverage. Nothing the gate reads tells an
    approval by exception from a normal one, and the gate checks that a pin's
    key maps to a record, not that the record covers the new major line. The
    author updates the record in the re-pin's pull request, and review of
    `.github/**` and of the record is the guard. Revisit at the first pull
    request that moves any Action or tool to a later major line.
11. Read bounds. REQ-BLD-277 and 278 state no page bound, no rule for a `Link`
    next URL and no once-per-run bound for their advisory reads. Of risk (4)
    of [REF-0008-10](#ref-0008-10), the missing time bound and size bound
    apply to these reads too; its 100-page stop and its `Link` prefix check
    are stated for the v1.43 reads only (REQ-BLD-271, 273), so for these reads
    a token sent only to GitHub API URLs rests on the code. Revisit when a
    pinned repository's advisory list passes one page at the page size the
    gate requests (the rows name none; `cli/cli` held 26 entries on
    2027-01-01).
12. A lowered pull request. A failure that is REQ-BLD-278's alone (the global
    advisories request failing, or an unreadable counted entry) lies outside
    REQ-BLD-273's exception for an open CodeQL pull request, so that run moves
    an open fast-tracked pull request down to its first candidate eligible by
    age, which the gate then fails when an advisory covers it, until the next
    clean run (TC-0008-118). Revisit at the first run that lowers an open
    CodeQL pull request after a REQ-BLD-278 failure.
