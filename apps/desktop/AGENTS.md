# Working in apps/desktop/

Rules for `@viewsesh/desktop`, extending the root [AGENTS.md](../../AGENTS.md),
[design principles](../../docs/design-principles.md), and the desktop area rules
in `agents/rules/` (`app-security.md`, `ui.md`, `updates.md`, `exports.md`).

## Process boundaries

- Keep Electron imports confined to `apps/desktop/`; core logic lives in
  `@viewsesh/core` (P5, [RFC-0001](../../rfcs/0001-architecture.md)).
- Import store-free `@viewsesh/core` subpaths (`@viewsesh/core/paths`,
  `@viewsesh/core/logging` in `src/main/`; browser-safe `@viewsesh/core/render`,
  `@viewsesh/core/search-query` where needed) instead of the `@viewsesh/core`
  barrel so `node:sqlite` and direct `node:crypto` imports stay out of
  `src/main/`, `src/preload/`, and `src/renderer/` (`REQ-STO-006`,
  `REQ-STO-056`, `PRV-4`).
- Treat `src/main/` and `src/preload/` as tier-3 security boundaries: enforce
  context isolation, sandbox mode, strict `app://` CSP, sender and schema
  checks, single-use path tokens, and `File`-only preload drop resolution
  (`REQ-SEC-001` to `008`, `012`, `015`, `022` to `028`, `030` to `033`, `401`).
- Keep application menus hardened, OS chrome free of transcript-derived values,
  settings IPC schema-checked, and Electron's crash reporter unstarted in
  release builds ([RFC-0011](../../rfcs/0011-user-interface.md) `REQ-SEC-350`
  to `353`, P11, `D7141-130`).

## UI, exports, and testing

- Read [docs/methodology.md](../../docs/methodology.md) before changing export
  code (`D7141-018`, `REQ-HRN-004`).
- Render transcript content strictly through the allow-listed React element
  builder with zero HTML sinks (`REQ-UI-007`, `REQ-SEC-011`, P10, `D7141-072`),
  and design and test every view against WCAG 2.2 AA (`axe-core` and
  [RFC-0011](../../rfcs/0011-user-interface.md) checks; `REQ-UI-200` to `242`,
  `D7141-060`).
- Write desktop code and build configs in TypeScript (`.ts`/`.mts`;
  `REQ-BLD-076`, `D7141-058`).
- Commit failing `REQ-*` tests first (`REQ-BLD-043`, P12), and inject Electron
  primitives so unit suites run under `node --test` on macOS, Windows, and
  Linux (`D7141-058`, P8).
