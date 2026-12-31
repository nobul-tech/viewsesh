# RFC-0021 Test plan: Developer experience, development builds and releases

- Supplement to:
  [RFC-0021](../../../rfcs/0021-developer-experience-and-releases.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0021)

Verification and environment cases for `RFC-0021` (`REQ-DEV-001` to `007`,
`REQ-DEV-020` to `024` and `REQ-DOC-001` to `012`; `D8326-010`).

## TC-0021-01

Pull requests wait on the Linux checks; the macOS and Windows rows run after
a merge or nightly. A failed Windows row opens an issue (RFC-0008
REQ-BLD-239); the GitHub-hosted macOS rows are best effort and open none
(RFC-0008 REQ-BLD-237; D1062-009).

| Test | Layer | Requirements |
| --- | --- | --- |
| `npm run dev` with the `--smoke` launch mode: three bundles appear in `apps/desktop/.vite/`, Electron starts with flavour `dev`, exit zero | integration (Linux per PR; macOS and Windows in `platforms.yml`) | REQ-DEV-001, 005 |
| The development window's request log holds only `app:`, `data:` and `blob:` requests, and no process of the script listens on a port | E2E | REQ-DEV-002 |
| Injected watcher events and a fake Electron launcher: a renderer rebuild restarts nothing; a main or preload rebuild restarts once | unit | REQ-DEV-003 |
| Injected failing builds and Electron exit codes: last build kept, bundle named, exit codes as required | unit | REQ-DEV-004 |
| `--help` output and exit code; the workspace adds no dependency | unit; `ci:dependency-gate` | REQ-DEV-005 |
| `--timings` with an injected clock | unit | REQ-DEV-006 |
| Repository check over fixture workflows: a release or feed upload outside `release.yml` fails, naming file and step | unit | REQ-DEV-007 |
| Flag computation for candidates, current general releases and backports; a mismatch fails before publishing | unit | REQ-DEV-020 |
| Repository check over fixture release-please configurations | unit | REQ-DEV-021 |
| Generated SemVer pairs cover stable, lower and equal precedence | property | REQ-DEV-022 |
| Installed release candidate on each OS, following [RFC-0010's update test](../../../rfcs/0010-updates.md#test-plan) for acceptance, rejection, reporting and retry | environment | REQ-DEV-022 |
| Tag validation over allowed and refused pre-release forms | unit | REQ-DEV-023 |
| Packaging test of a beta build's name, application ID and paths | packaging (v0.2) | REQ-DEV-024 |
| Docs check over fixture Markdown, each rule passing and failing once, then over the tree | unit; `npm run check` | REQ-DOC-001 to 007, 009, 011 |
| "Cited by" check over fixture notes and linking files | unit | REQ-DOC-008 |
| Link job with injected HTTP responses and a fake issue client; no file written | unit | REQ-DOC-010 |
| `CITATION.cff` check over fixture files | unit | REQ-DOC-012 |

For each `[environment]` row, use the
[RFC-0000 proof names](../../../rfcs/0000-rfc-process.md#proof-tags). The
following checks exercise the actual commands and jobs alongside the unit
cases.

| Environment | Evidence | Requirements |
| --- | --- | --- |
| Pinned Vite and Electron on each OS | Launch, reload, restart, break and repair builds, inspect origins and ports, check exits, help and timings | REQ-DEV-001 to 006 |
| Platform and release workflows in an isolated test repository | Inspect artifact identity and publication flags, exercise the CLI on valid and invalid tags and verify failed runs leave releases unpublished | REQ-DEV-007, 020, 023 |
| Beta and stable installed together | Check names, application IDs and data paths and verify the stable library stays untouched | REQ-DEV-024 |
| Offline `npm run check` | Run with valid and broken relative links and anchors and confirm the file and line in each failure | REQ-DOC-009 |
| Scheduled workflow in a test repository | Use controlled public test pages, check issue creation and update, and verify the tree stays unchanged | REQ-DOC-010 |
