// `attest` command line (RFC-0007, "Squash merges"; RFC-0008 "Script
// contract", `npm run attest`):
//
//   squash-body <pr> --body-file <file> [--agent-email <a>]
//               [--pr-json <file>] [--bots <file>]
//   check-commit <rev> [--agent-email <a>] [--bots <file>]
//   --help
//
// Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error (a `gh`
// or `git` failure), as the corpus guard uses them.
//
// Stub committed with its failing tests (AGENTS.md "Process for every
// task", step 2): it holds no logic and reports an internal error, so the
// tests fail by assertion (RFC-0008 REQ-BLD-043). The implementation
// replaces it.

process.stderr.write('attest: not implemented\n');
process.exitCode = 3;
