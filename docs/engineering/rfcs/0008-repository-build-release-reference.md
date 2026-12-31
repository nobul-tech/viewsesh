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
[RFC-0008, "Local macOS check"](../../../rfcs/0008-repository-build-release.md#scheduled-job-and-its-account);
REQ-BLD-240, 241; D2f16-013). The commander runs it once on the
maintainer's Mac. Every row marked `sudo` needs his authentication, and
agents document these commands and run none of them. The names are the
defaults: account and group `viewsesh-check`, home `/Users/viewsesh-check`,
runner checkout `/Users/viewsesh-check/viewsesh`. Manual-page sources are
RFC-0008's S25.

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
| 12 | `sudo -u viewsesh-check -H env PATH=/Users/viewsesh-check/.local/node/bin:/usr/bin:/bin npm --prefix /Users/viewsesh-check/viewsesh run --silent ci:local-mac-check -- --print-launchd > <file>` | Prints the property list as the account, with its own Node first on `PATH`, so `ProgramArguments` and the plist's `PATH` name that Node; the redirect writes `<file>` as the commander, and the install, load and unload commands show on the terminal. The command itself writes nothing | `plutil -lint <file>` reports OK. Read the file before installing it: `UserName` and `GroupName` are `viewsesh-check`, and `ProgramArguments` starts with `/Users/viewsesh-check/.local/node/bin/node` |
| 13 | `sudo install -m 644 -o root -g wheel <file> /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist` | Copies the plist into place, owned by `root:wheel` and writable by root alone, so no other account can change what the job runs | `ls -l` on the installed file shows `-rw-r--r-- root wheel` |
| 14 | `sudo launchctl bootstrap system /Library/LaunchDaemons/tech.nobul.viewsesh.local-mac-check.plist` | Loads the job into the system domain, after which it runs daily at the set time | `sudo launchctl print system/tech.nobul.viewsesh.local-mac-check` prints the job |
| 15 | `sudo launchctl kickstart system/tech.nobul.viewsesh.local-mac-check` | Starts one run at once, the first proof after installing | when the run ends, the first line of `check.log` names user and group `viewsesh-check` and `status.json` reads `ok: true` (read both as in the next table). If no `check.log` appears, use the "Diagnose" row |

Afterwards:

| Task | Command | Notes |
| --- | --- | --- |
| Read the status or the log | `sudo -u viewsesh-check cat -v /Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check/status.json`, and the same for `check.log` | The account's home is closed to other accounts. Treat both files as data from an untrusted source; `cat -v` shows control characters as text instead of sending them to the terminal |
| Diagnose a run that leaves no `check.log` or a stale status | `sudo launchctl print system/tech.nobul.viewsesh.local-mac-check` shows the job's state and last exit status; `sudo launchctl kickstart -k system/tech.nobul.viewsesh.local-mac-check` stops a hung run and starts a new one; `sudo -u viewsesh-check -H env -i HOME=/Users/viewsesh-check PATH=<the PATH of the installed plist> /Users/viewsesh-check/.local/node/bin/npm --prefix /Users/viewsesh-check/viewsesh run ci:local-mac-check -- --state-dir /Users/viewsesh-check/viewsesh/.git/viewsesh/local-mac-check` runs the job's command in the terminal | Under launchd, output printed before `check.log` exists is discarded, so an early failure (a refused option, an unwritable state directory, npm or Node missing) shows only as an exit status; the terminal run prints the error |
| Run `npm run check` before a release (REQ-BLD-243) | bring the runner checkout to the release's commit (`sudo -u viewsesh-check -H git -C /Users/viewsesh-check/viewsesh fetch origin`, then `... reset --hard <commit>`, then step 10), then `sudo -u viewsesh-check -H env -i HOME=/Users/viewsesh-check PATH=<the PATH of the installed plist> /Users/viewsesh-check/.local/node/bin/npm --prefix /Users/viewsesh-check/viewsesh run check` | Runs as the account, so `main`'s code stays away from the maintainer's files. Record the commit and the exit status in the release's validation report; if it fails, the release waits for a fix and a repeat run. Afterwards update the runner checkout |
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
