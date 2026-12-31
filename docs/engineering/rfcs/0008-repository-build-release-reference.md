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
