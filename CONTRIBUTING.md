# Contributing to viewsesh

Thank you for helping. viewsesh is pre-release: the design is written as
[RFCs](rfcs/README.md), and the code, scripts and checks arrive with the
scaffolding ([docs/features.json](docs/features.json) lists what is
built). Until then, the most useful contributions are reviews of the RFCs
and well-described issues.

## Before you start

- Read [AGENTS.md](AGENTS.md). Its process, commands and hard rules apply
  to people and coding agents alike.
- Follow the [Code of Conduct](CODE_OF_CONDUCT.md).
- Report vulnerabilities privately, as [SECURITY.md](SECURITY.md)
  describes.
- Ask questions at <info@nobul.tech>, the project's one contact address.

## Never share a real transcript

This repository is public, and real transcripts hold secrets and personal
data. Never commit, attach, paste or screenshot real transcript content
anywhere here: code, fixtures, documents, issues, pull requests, comments
or logs. Use synthetic data made by the
[fixture rules](fixtures/synthetic/README.md).

## Proposing a change

- **Bug:** open an issue with the bug report form and a synthetic
  reproduction.
- **Feature, new harness, or a change to the data model, hashing or
  exports:** open an issue first, with the feature request or harness
  support form; most need an RFC ([RFC-0000](rfcs/0000-rfc-process.md)
  says when).
- **Documentation fix:** a pull request is enough.

## Making a change

Follow [AGENTS.md, "Process for every task"](AGENTS.md#process-for-every-task),
which also says which CI checks a pull request waits on. Keep pull
requests small: the
[soft size threshold](rfcs/0015-agentic-development.md#risk-tiers-and-pull-request-size)
depends on the risk tier of the paths changed. The
[pull request template](.github/PULL_REQUEST_TEMPLATE.md) lists what the
description holds.

## Dependencies

Every dependency, toolchain release and GitHub Action is pinned exactly
(an Action by its commit SHA) to a release that has a tool-evaluation
record ([records](docs/engineering/tool-evaluations/README.md)) and is 30
days old, or younger when [REQ-SEC-151](rfcs/0004-threat-model.md) allows
it for a security release. An automated pull request moves each pin to the
newest release on the day it qualifies, or at once for a security release.
A pull request that changes a pin by hand names the pin's tool-evaluation
record.

## Commits

- Use [Conventional Commits](https://www.conventionalcommits.org/): for
  example, `fix: keep the byte offset of a line after a BOM`.
- **People commit under their own address and sign off.** Commit with
  your own name and email, and add a `Signed-off-by` line with that address
  (`git commit -s`), certifying the
  [Developer Certificate of Origin 1.1](https://developercertificate.org/).
  Your address appears only in your commits: never write it into a file
  here.
- **Agents commit as the project.** Coding agents commit as
  `info@nobul.tech` with the attestation trailers of
  [RFC-0007](rfcs/0007-agent-attestation.md), and never sign off. Do not
  commit under `info@nobul.tech` yourself: CI will reject a commit by that
  address that has no attestation.
- **Bots need neither.** Commits by the bots on the allow-list,
  [.github/bot-authors.json](.github/bot-authors.json), carry no sign-off
  and no attestation.
- On a pull request, CI will check only the commits it adds. It will
  reject a commit that carries both a sign-off and an attestation, one
  that carries neither unless a listed bot wrote it, and one whose author
  address is not `info@nobul.tech`, a listed bot's or the address of its
  own `Signed-off-by` (REQ-HRN-020 to 022, REQ-BLD-055, 111 and 112).
- **A pull request lands on `main` as one squash commit.** If you wrote
  every commit in it and signed them off, the squash commit keeps you as
  its author, with your `Signed-off-by`. If an agent wrote any of them, the
  squash commit is authored by the merging maintainer account (or the pull
  request author when merged by `merge.yml`); it carries the agents'
  attestations and keeps each person's sign-off. A pull request whose
  commits are by several people, none of them an agent, cannot merge
  ([RFC-0007, "Squash merges"](rfcs/0007-agent-attestation.md#squash-merges)).
- To update your branch, run `git fetch`, then
  `git merge --signoff origin/main`. Do not use GitHub's "Update branch"
  button: its merge commit carries no sign-off.

## AI-assisted contributions

You may use AI tools. If you do:

- say which tool you used and how much of the change it wrote, in the
  pull request description;
- stay responsible for every line: the change meets the same review bar;
- send AI-assisted pull requests only for issues a maintainer has accepted.

## License

By contributing, you agree that your contribution is licensed under the
[MIT License](LICENSE) of this repository.
