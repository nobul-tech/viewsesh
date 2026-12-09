// `attest` command line (RFC-0007, "Squash merges"; RFC-0008 "Script
// contract", `npm run attest`):
//
//   squash-body <pr> --body-file <file> [--author <a>] [--agent-email <a>]
//               [--pr-json <file>] [--bots <file>]
//   check-commit <rev> [--author <a>] [--agent-email <a>] [--bots <file>]
//   --help
//
// Without `--pr-json`, squash-body reads the pull request with `gh pr view`
// and compares the commits it lists with `gh api` (checkCommitCount).
// Exit codes: 0 clean, 1 findings, 2 usage error (also: a pull request with
// an agent commit and no `--author`), 3 internal error (a `gh` or `git`
// failure, or a commit count mismatch), as the corpus guard uses them.
//
// Stub committed with its failing tests (AGENTS.md "Process for every
// task", step 2): it holds no logic and reports an internal error, so the
// tests fail by assertion (RFC-0008 REQ-BLD-043). The implementation
// replaces it.

process.stderr.write('attest: not implemented\n');
process.exitCode = 3;
