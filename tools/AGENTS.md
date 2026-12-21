# Working in tools/

Rules for repository tooling workspaces, extending the root
[AGENTS.md](../AGENTS.md) and the matching area rules in
[agents/rules/harness.md](../agents/rules/harness.md),
[agents/rules/build.md](../agents/rules/build.md), and
[agents/rules/tests.md](../agents/rules/tests.md).

Until native delivery and receipt of `tools/AGENTS.md` and `tools/CLAUDE.md`
are verified on every supported harness (`#356`, `REQ-HRN-176`, `D2432-010`),
apply the root guide and those area rules explicitly and keep missing receipt
proof visible.

## Structure and boundaries

- Keep each directory under `tools/` as a plain Node TypeScript npm workspace
  free of Electron imports, using Node built-ins first and adding packages only
  with a tool evaluation (P13, `REQ-BLD-076`, `D7141-058`).
- Write hooks, checks, and scripts to run identically on macOS, Windows, and
  Linux (`D7141-035`).
- Strip `GIT_*` variables and supply temporary `HOME` directories in every test
  process so runs leave the working tree, viewsesh app directories, real
  `HOME`, and real `.git` untouched (P14,
  [RFC-0008](../rfcs/0008-repository-build-release.md)).

## Verification and delivery

- Commit failing requirement-named tests ahead of implementation (`REQ-BLD-043`,
  P12) and tag each test only with `REQ-*` IDs its assertions prove (P8).
- Record `## Environment evidence` in the pull request body for changes under
  `tools/agent-hooks/` or `tools/harness-eval/`, showing verified execution on
  the target surface or naming the follow-up issue (`REQ-DLV-081`, `D65ce-038`).
- Run `npm run check` locally before every push so formatting, linting,
  typechecking, unit tests, and leak checks pass.
