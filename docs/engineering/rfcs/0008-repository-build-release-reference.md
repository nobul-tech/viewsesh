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
