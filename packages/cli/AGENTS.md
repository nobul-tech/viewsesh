# Working in packages/cli/

Rules for `@viewsesh/cli`, extending the root [AGENTS.md](../../AGENTS.md),
[design principles](../../docs/design-principles.md), and
[agents/rules/cli.md](../../agents/rules/cli.md) (`CLI-1` to `CLI-6`).

## Boundaries

- Run in plain Node TypeScript compatible with the floor release in
  `.github/tool-pins.json`, keeping Electron and network modules out of
  `packages/cli/` (P4, P5, [RFC-0001](../../rfcs/0001-architecture.md)
  REQ-CLI-006, REQ-SEC-009).
- Resolve platform directories through `@viewsesh/core` `resolvePaths` so CLI
  roles match the desktop app on every OS (REQ-STO-004, REQ-PTH-007).
- Keep `@viewsesh/cli` free of external runtime packages; add any new package
  through the root tool-evaluation process (P13).

## Output and security

- Return exit codes in the precedence order `0, 2, 3, 6, 5, 4, then 1 or 7`,
  exiting `0` on `--help` and `--version` (REQ-CLI-004, 011, 021).
- Reserve stdout strictly for command results and versioned JSON Lines; send
  messages, progress, warnings, and errors to stderr (REQ-CLI-003, 100, 101).
- Escape control, invisible, and bidirectional characters as `REQ-UI-026`
  markers on terminals and `\uXXXX` escapes in JSON; refuse `--raw` on a TTY
  with exit `2` and zero output (P10, REQ-CLI-005, 023 to 025).
- Reject network library locations with exit `3`, require confirmation or
  `--allow-synced` for synced or unknown locations, and keep `diagnostics`
  exiting `0` with hashed paths instead of raw paths
  ([RFC-0013](../../rfcs/0013-application-files-and-logging.md) REQ-SEC-514,
  535, REQ-CLI-111, D7141-154).

## Methodology and testing

- Read [docs/methodology.md](../../docs/methodology.md) before changing
  ingest, store, or export code (D7141-018, REQ-HRN-004).
- Commit failing `REQ-*` tests ahead of implementation and tag each test only
  with requirements its assertions prove (P8, P12, REQ-BLD-043).
