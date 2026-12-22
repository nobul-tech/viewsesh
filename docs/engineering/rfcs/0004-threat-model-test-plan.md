# RFC-0004 Test plan: Threat model

- Supplement to: [RFC-0004](../../../rfcs/0004-threat-model.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0004)

## TC-0004-01

Verification matrix for `RFC-0004` (`D8326-010`).

| Layer | Proves |
| ------- | -------- |
| A script over `rfcs/`: every `REQ-SEC` ID defined in any RFC and not marked superseded is in the threat table; a fixture `REQ-SEC` requirement marked superseded passes unmapped | REQ-SEC-150 |
| Unit and CI over recorded full packuments, advisories and lockfile diffs: unknown, unpinned, `<30d` (direct or unapproved transitive, D717a-014) or unlisted in `.github/tool-pins.json` `approvedPackages` each exits 1 with eligibility UTC and remedy; a `<30d` patch/minor of an approved package in the same major line passes only with SLSA/OIDC `trustedPublisher` or prior `maintainers` overlap and non-withdrawn GHSA, repo-GHSA, OSV or cited release notes, while withdrawn advisory, major bump, unverified publisher change or unapproved transitive fails; API error retries 3x then exits 2 fail closed; after installing via `--min-release-age-exclude=<pkg>`, `npm ci` installs the locked version; a version that a version-scoped `approvedPackages` entry lists under a commander decision passes (RFC-0008 REQ-BLD-190) | REQ-SEC-199 |
| Workflow lint over `.github/workflows/`: an unpinned Action fails | REQ-SEC-152 |
| A release dry run: the checksums verify, `gh attestation verify` passes, and the SBOM lists every npm dependency, Electron included | REQ-SEC-153 |
| A commit with a planted fake token fails pre-commit and CI; an allow-listed synthetic token passes | REQ-SEC-154 |
| The settings files hold the required deny patterns; a scripted agent read of a planted credential fixture is denied in Claude Code and Cursor | REQ-SEC-155 |
| The corpus tier over a synthetic corpus with a sentinel string in every field: no sentinel appears in its output, logs or files | REQ-SEC-156 |
| `SECURITY.md` names both reporting channels | REQ-SEC-158 |
| The threat-table script over `rfcs/`: every threat row names a requirement or a residual risk, and a fixture threat row with neither fails | REQ-SEC-159 |
| Workflow lint over `.github/workflows/`: a write token or a secret in a job that runs for a fork's pull request fails | REQ-SEC-160 |
| Workflow lint over `.github/workflows/`: a `pull_request_target` workflow that checks out the pull request's head fails | REQ-SEC-161 |
| A release dry run and workflow check of `release.yml`: Stage 1 builds every binary, bundle and non-macOS artifact from the release tag and emits Stage 1 attestations (including Stage 1's macOS build-record workflow artifact, kept off the draft release); Stage 2 enforces `--ref <tag>`, verifies non-macOS draft assets (plus the unsigned macOS draft asset when `macosSigned: false`, and Stage 1's macOS build-record workflow artifact when `macosSigned: true`) via `gh attestation verify` against Stage 1, and verifies the locally signed macOS bundle's `Resources/app.asar` SHA-256 and build identity match Stage 1's attested build record; an injected wrong ref, unattested Stage 1 asset or build record, `app.asar` or build-identity mismatch fails before `publish` naming the failing artifact, check and remediation | REQ-SEC-165 |
| `SECURITY.md` asks for a synthetic reproduction, never a real transcript | REQ-SEC-163 |
| Unit and integration over `.agents/hooks.json` and `credential-guard --via agy`: `read_file` paths, `run_command` lines and string values recursively scanned in `call_mcp_tool\|mcp_.*` `toolCall.args` / `Arguments` targeting planted credential fixtures (mixed case included) exit 0 with `{"decision":"deny","reason":"..."}`, while benign calls pass (internal error handling is proved by RFC-0005 REQ-HRN-274) | REQ-SEC-164 |
