// `npm run ci:secret-scan -- <range>` and `npm run secret-scan` (`--staged`):
// gitleaks over a commit range and its tree, or over the staged changes
// (RFC-0008 REQ-BLD-090, REQ-BLD-092; RFC-0004 REQ-SEC-154).
//
// CLI: node tools/ci/src/secret-scan.ts --staged [--repo <dir>]
//      node tools/ci/src/secret-scan.ts <a>..<b> | <revision> [--repo <dir>]
// Exit codes: 0 no secrets found, 1 findings, 2 a usage error or a missing
// .gitleaks.toml, 3 gitleaks missing or failing.
//
// This is the stub the red tests run against: it holds no logic, prints
// nothing and exits 0. The code that follows the contract replaces it.

process.exitCode = 0;
