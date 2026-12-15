# Codex tool evaluation

This record helps contributors choose between OpenAI's desktop app and
Codex CLI for viewsesh development. It gives maintainers the evidence for
the tool evaluation in [#216](https://github.com/nobul-tech/viewsesh/issues/216).

v1.1 (2026-12-15), mission 2882, adds deployment evidence to v1.0
from 2882-7-tool-eval.

## Verdict

**Recommend with disclosure for local development.** Codex is a first-class
development harness from v0.0 ([D2882-001][decisions]). The signed Mac app
bundles a prerelease CLI. The initial signature and argument checks
cover that bundle and its CLI.
Phase 2 remains partial. This evaluation adds no dependency, toolchain pin,
installer or CI job. The v0.1 transcript adapter follows
[RFC-0003](../../../rfcs/0003-ingest-adapters.md) separately.

## Use in viewsesh

The desktop app supports parallel work on projects [S1]. Give concurrent
changes separate worktrees. The CLI offers non-interactive `codex exec`
and JSON Lines events for repeatable evaluations [S2, S3]. The
[capability probes][probes] found that a synthetic `AGENTS.override.md`
loaded, while an `@docs/design-principles.md` reference did not expand.
Read the [principles](../../design-principles.md) and relevant rules
explicitly when a context check finds missing text. The launch and
required evidence are in [RFC-0023](../../../rfcs/0023-harness-codex.md).
The [trust study](../../research/2882-39-codex-native.md) and
[deployment tests](../../research/2882-41-deployment.md) measured two
CLI builds [S20]. On the newer build, generated roles delivered their
instructions, the approved adapter supplied area context and both
the prefix policy and the adapter returned a refusal. Check the
application separately. The older CLI advertised the roles but the same
fixture failed to confirm receipt by its children.

## Facts and provenance

OpenAI publishes the Apache-2.0 CLI in `openai/codex` [S4]. The latest
stable GitHub release on the review date was 0.177.4, published December 12
[S5]. The six CLI package archive digests for arm64 and x64 matched the
release checksum list [S6]. This compares published metadata only.
The npm package points to the same repository, requires Node 16 or later
and lists six optional native packages [S7]. npm counted 32,211,609
downloads from December 8 through 14 [S8].

Both the Mac app (`com.openai.codex`, version 26.1212.21740) and its nested
`CodexCLI.app` passed strict signature verification. Both showed OpenAI
OpCo, LLC, team `2DC432GLL2`, and stapled notarization tickets [S3].
The executable on `PATH` reported `codex-cli 0.178.0-alpha.5`. Its local
SHA-256 fingerprint identifies the tested file only [S3].

```text
3b5d27fa797887349bf144e55dfcd1529edb0aee72f073d0f0ec1afacc7a8b56
```

## Hard blocks and yellow flags

- **Advisories.** OpenAI fixed GHSA-w5fx-fh39-j5rw in CLI 0.39.0 [S9].
  The GitHub advisory query for `@openai/codex@0.177.4` returned no matches
  [S10]. That check leaves desktop, prerelease and bundled components
  unassessed. Hold any affected build until a fix is verified.
- **Access.** A local agent can read files, edit them and run tools [S2].
  Under D7141-052 agents run unsandboxed. The existing
  [credential rules](../credential-deny-rules.md) provide no proof of
  Codex enforcement. Use synthetic evaluation inputs, keep credentials
  outside the test environment and inspect the diff before sharing it.
- **Silent failures.** The [local probes][probes] saw a child launch fail
  in a turn that exited 0. Check for the expected child result and mark
  the trial incomplete if that result is missing.
- **Authentication and cost.** ChatGPT sign-in uses workspace permissions
  and plan allowances. Extra usage can cost more. An API key bills the
  API account separately and changes which data controls apply [S11, S12].
  Use the existing ChatGPT sign-in for Codex model trials (D2882-027,
  D7141-124, D7141-143).
  If API funds run out, report skipped calls, continue independent work
  and resume paid checks when funded (D2882-004, D2882-005, D2882-012).

## Install methods

| Method | Platforms | Trade-off |
| ------ | --------- | --------- |
| OpenAI desktop app [S1, S13, S14] | Apple silicon download, Windows Store or MSIX, Ubuntu 24.04 and 26.04 LTS `.deb` | Interactive review. Ubuntu uses system package installation and a signed update repository. Check the CLI version separately. |
| OpenAI standalone CLI [S4, S15, S16] | Shell installer on macOS and Linux, PowerShell on Windows | User directories, release selection and SHA-256 checks. Review the installer before execution and verify which binary wins on `PATH`. |
| Release packages [S5, S6] | All three | Explicit version and digest. The operator manages extraction, `PATH` and updates. |
| Global npm package [S4, S7] | All three | Uses an existing Node installation. Updates and write access depend on the npm prefix. |
| Homebrew cask [S17] | macOS and Linux | BrewTestBot updated the Homebrew cask. It exposes the upstream binary without a rebuild. All four package hashes match [S6]. |
| DotSlash or Rust build [S18] | See the tagged build guide | Adds a launcher or build toolchain. The guide lists WSL2 for Windows, while current OpenAI docs also describe native Windows [S19]. |
| GitHub-hosted CI | No method selected | The existing federation is for Anthropic (D7141-142). Keep harness subscription tokens out of CI (D7141-143). |

## Recommended method

For interactive work use the vendor desktop distribution for the host.
For a reproducible CLI trial prefer OpenAI's standalone stable package on
each OS. It shares the upstream release and checksum process and avoids a
separate package manager. Check the resolved executable and version after
updates. If the signature, digest or version differs from the intended
build, stop the trial and verify the source before repeating it.

## Phase 2 test

These checks exercise argument handling without sending a prompt [S3].

```text
codex --version
codex exec --ephemeral --json --help
codex exec --sandbox invalid --help
```

The first two commands should exit 0 and show the expected version and
non-interactive help. The last should reject the invalid value with exit 2.
On a mismatch record the build and repeat with the intended executable.
For a functional check repeat the [synthetic probes][probes] against the
selected build and verify the loaded instructions and emitted events.
Keep missing results open for that platform.

## Platforms

| Platform | Health and evidence on 2026-12-15 (REQ-BLD-081) |
| -------- | ----------------------------------------------- |
| macOS 27.0.1 arm64 | Yellow. Signature and CLI checks passed [S3]. The [local provider probes][probes] used the bundled alpha. Stable CLI and desktop UI trials remain open. |
| Windows 11 | Yellow. Native packages exist [S5]. No local Windows trial. |
| Linux | Yellow. Ubuntu desktop packages and CLI archives exist [S14, S5]. No Ubuntu container trial. |

These checks required no installation, removal or paid API call.
Recheck yellow flags within 90 days. Before recommending a managed install,
complete the install, update, functional and removal trials on each host
under D7141-095 and obtain the commander's Phase 2 verdict.

## Alternatives

Claude Code, Cursor and Antigravity remain supported under
[P16](../../design-principles.md#agents-and-documentation). They can carry
development work while a Codex trial is pending. Evidence for a particular
harness must come from that harness (P8, D2882-013).

## Sources

Web sources read 2026-12-15. OpenAI guides were read through web page
extraction. Release metadata, packages and scripts were read directly by
HTTPS or GitHub API. No archive was submitted to an external service.

- S1 OpenAI, [ChatGPT desktop app](https://learn.chatgpt.com/docs/app).
- S2 OpenAI, [Codex CLI](https://learn.chatgpt.com/docs/codex/cli).
- S3 Local commands, 2026-12-15 17:03:04–05 UTC. Phase 2 commands above,
  `which -a codex`, `sw_vers -productVersion`, `uname -m`,
  `plutil -extract CFBundleShortVersionString raw` on the app's Info.plist,
  `codesign --display --verbose=2` and `codesign --verify --strict --verbose=1`
  on both bundles and `shasum -a 256` on the resolved CLI.
- S4 OpenAI, [Codex README at 0.177.4][upstream].
- S5 OpenAI, [CLI release 0.177.4][release], 2026-12-12.
- S6 OpenAI, [package checksums at 0.177.4][checksums].
- S7 npm, [@openai/codex 0.177.4 metadata][npm].
- S8 npm, [package download counts][counts], 2026-12-08 to 2026-12-14.
- S9 OpenAI, [GHSA-w5fx-fh39-j5rw][advisory], 2025-09-19.
- S10 GitHub, [advisory query for 0.177.4][query].
- S11 OpenAI, [Authentication](https://learn.chatgpt.com/docs/auth).
- S12 OpenAI, [Pricing](https://learn.chatgpt.com/docs/pricing).
- S13 OpenAI, [Deploy the Windows app and Codex CLI][windows].
- S14 OpenAI, [ChatGPT desktop app for Linux][linux].
- S15 OpenAI, [shell installer](https://chatgpt.com/codex/install.sh).
- S16 OpenAI, [PowerShell installer](https://chatgpt.com/codex/install.ps1).
- S17 Homebrew, [Codex cask at 0.177.4][cask].
- S18 OpenAI, [Installing and building at 0.177.4][build].
- S19 OpenAI, [Windows sandbox][native].
- S20 Repository studies `docs/research/2882-39-codex-native.md` at
  `172d793` and `docs/research/2882-41-deployment.md` at `85f35eb`.

[decisions]: ../../decisions.md
[probes]: ../../research/2882-8-codex-capabilities.md
[upstream]: https://github.com/openai/codex/blob/rust-v0.177.4/README.md
[release]: https://github.com/openai/codex/releases/tag/rust-v0.177.4
[checksums]: https://github.com/openai/codex/releases/download/rust-v0.177.4/codex-package_SHA256SUMS
[npm]: https://registry.npmjs.org/@openai%2Fcodex/0.177.4
[counts]: https://api.npmjs.org/downloads/point/2026-12-08:2026-12-14/@openai/codex
[advisory]: https://github.com/openai/codex/security/advisories/GHSA-w5fx-fh39-j5rw
[query]: https://api.github.com/advisories?ecosystem=npm&affects=%40openai%2Fcodex%400.177.4
[windows]: https://learn.chatgpt.com/docs/enterprise/windows-deployment
[linux]: https://learn.chatgpt.com/docs/linux/linux-app
[cask]: https://github.com/Homebrew/homebrew-cask/blob/140464f4b918bc3858881a812772557d7a3375a7/Casks/c/codex.rb
[build]: https://github.com/openai/codex/blob/rust-v0.177.4/docs/install.md
[native]: https://learn.chatgpt.com/docs/windows/windows-sandbox
