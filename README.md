# viewsesh

A desktop app and command-line tool for reading the transcripts that AI
coding agents write, showing where every line came from.

**Status: pre-release.** There is no product code and no release yet. The
design is in the [RFCs](rfcs/README.md), whose index gives each one's
status, and [docs/features.json](docs/features.json) lists what is built.
This page describes the planned v0.1.

## What it will do

- **Ingest a folder.** Drop a folder of agent sessions on the window, or
  pass it to `viewsesh ingest`.
- **Keep its own copy.** One SQLite library holds each distinct line once.
  Every source file can be rebuilt byte for byte, and ingest never changes
  the source folder ([RFC-0002](rfcs/0002-data-model-provenance-dedup.md)).
- **Show provenance per line.** Each row shows its source file, line or
  native locator, record hash and time as written
  ([RFC-0001](rfcs/0001-architecture.md)).
- **Make screenshots that carry their source.** An on-screen provenance
  band names the session, file, hashes and visible range; it can be turned
  off and configured.
- **Check integrity offline.** A hash manifest per record, file and session,
  re-checked with `viewsesh verify`, with no network.
- **Export sessions.** File > Export writes one or many whole sessions as
  HTML, Markdown or JSON: one file per session in one folder, and several
  sessions as one zip file; `viewsesh export` writes the same files
  ([RFC-0009](rfcs/0009-session-exports.md)). The session view also
  exports the visible area as PNG and a range as PDF or HTML, and the CLI
  exports a range as JSON. Every export carries its manifest. Numbered
  productions for e-discovery come in v0.2
  ([RFC-0006](rfcs/0006-exports-and-bates-numbering.md)).
- **Stay up to date.** The desktop app checks the project's GitHub Releases
  for a new version and accepts only files named in an update manifest
  signed with the project's one key, which stays on the maintainer's
  machine. With updates set to automatic, two install routes download the
  update in the background and install it when you restart or quit the
  app: macOS, from the first Developer ID signed and notarized build, and
  the Windows installer, if tests show that Windows installs and starts an
  unsigned update. On other routes, and in notify only mode, the app shows
  the new version with a link to its release page; from v0.2, Linux
  updates come through a signed apt repository with your system's own
  updates. Updates can be turned off, and the CLI never checks
  ([RFC-0010](rfcs/0010-updates.md)).

## Harnesses

| Harness | Planned for v0.1 |
| ------- | ---------------- |
| Claude Code | Transcript files, subagents included |
| Cursor agent CLI 1.x and 2.x | SQLite stores and plain transcripts |
| Antigravity | SQLite conversation stores and plain transcripts; encrypted `.pb` files kept byte for byte, not decrypted |
| Codex CLI | Uncompressed rollouts; compressed rollouts kept, not decompressed |

Gemini CLI, Qwen Code, OpenCode and Cline are planned for v0.2
([RFC-0003](rfcs/0003-ingest-adapters.md)). To ask for another harness,
open a [harness support issue](https://github.com/nobul-tech/viewsesh/issues/new?template=harness_support.yml).

## Supported platforms

viewsesh will support the latest macOS on Apple silicon, the two newest
Windows 11 feature updates, and Ubuntu 26.04 LTS and 24.04 LTS, on x64 and
arm64 where the OS runs on both
([RFC-0008](rfcs/0008-repository-build-release.md), "Supported
platforms"). No build of the app exists yet, so CI-tested means that CI
runs the repository's own tests there: on Linux for every pull request, on
Windows and Linux after each merge and nightly, and on macOS in best-effort
jobs at the same times when GitHub provides a runner. A scheduled check on the
maintainer's Mac carries macOS proof once it is set up (#483, D1062-009).
The app's smoke tests join those runners when the app exists.

| OS | Version | Architecture | Status | Notes |
| -- | ------- | ------------ | ------ | ----- |
| macOS | 27, the current release | arm64 | CI-tested | `xcode-27` runner, after each merge and nightly, best effort; local check on the maintainer's Mac (#483) |
| Windows | 11, the two newest feature updates (25H2 and 26H2 on 2026-12-09) | x64 | untested | No standard GitHub runner runs Windows 11 on x64; a recorded manual run per release on the newest feature update is planned; the older one (25H2 on 2026-12-09) stays untested |
| Windows | 11, as above | arm64 | untested | CI on `windows-11-arm` (25H2) and a recorded manual run per release (26H2) are planned |
| Ubuntu | 26.04 LTS | x64 | CI-tested | `ubuntu-26.04` runner |
| Ubuntu | 26.04 LTS | arm64 | untested | CI on `ubuntu-26.04-arm` is planned |
| Ubuntu | 24.04 LTS | x64 | CI-tested | `ubuntu-24.04` runner |
| Ubuntu | 24.04 LTS | arm64 | untested | CI on `ubuntu-24.04-arm` is planned |

CI's Windows x64 runner, `windows-2025`, runs Windows Server 2025, not
Windows 11, so it counts for neither Windows row.

## What it attests

viewsesh attests only to bytes since ingest. It reports whether stored
bytes and exports still match the hashes it recorded then, and a match
rules out a change only when checked against a copy of those hashes you
keep outside the library. It says nothing about what a harness wrote before
ingest. Whether its output suits a legal matter is for a practitioner to
judge; an outside forensic or e-discovery practitioner will review the
method and a sample export before viewsesh is offered for legal use
([methodology](docs/methodology.md), [decisions](docs/decisions.md)
D7141-030 and D7141-038).

## How it is tested

- Every requirement has an ID, and a failing test named with that ID is
  committed before the code ([RFC-0000](rfcs/0000-rfc-process.md)).
- Tests use synthetic fixtures only
  ([fixture rules](fixtures/synthetic/README.md)).
- Round-trip tests rebuild every fixture and compare SHA-256 hashes.
- `npm run check` runs locally before every push. CI runs the suite on
  Linux for every pull request, and on Windows and Linux after each merge
  and nightly, where a failure opens an issue. macOS jobs run at the same
  times as best effort and open no issue.
- Every pull request also runs the corpus guard and a gitleaks secret
  scan, which reject transcript-shaped files and secrets in its commits.
- An opt-in tier runs on a developer's real local transcripts, outside
  public CI, and reports only aggregate figures, file hashes and byte
  offsets.
- Each tagged release will publish its test results per requirement.

## Privacy

viewsesh reads only the folders you give it, keeps its library on your
machine without encryption and sends no telemetry. Its one network access
is the desktop app fetching its updates from this project's GitHub
Releases, which you can turn off; the CLI connects to nothing. Details:
[PRIVACY.md](PRIVACY.md).

## Install

No release yet. Windows and Linux builds will ship unsigned at first, and
macOS builds until their Developer ID signing is in place, so the first
release will include the steps to open each unsigned build.

## Documentation

- [RFCs](rfcs/README.md): requirements and design
- [Decisions](docs/decisions.md): settled choices, with their sources
- [Methodology](docs/methodology.md): how sessions are acquired, preserved
  and checked
- [Agentic development](docs/engineering/agentic-development.md): how the
  project is built
- [Progress](docs/progress.md): where work stands

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md); coding agents start at
[AGENTS.md](AGENTS.md). Report vulnerabilities as [SECURITY.md](SECURITY.md)
describes. Everyone follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Contact

<info@nobul.tech>, for questions, conduct reports and security reports
alike. Never send real transcript content.

## License

[MIT](LICENSE).
