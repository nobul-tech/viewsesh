---
paths:
  - "package.json"
  - "packages/*/package.json"
  - "packages/*/tsconfig.json"
  - "packages/*/AGENTS.md"
  - "packages/*/CLAUDE.md"
  - "packages/core/src/index.ts"
  - "apps/*/package.json"
  - "apps/*/tsconfig.json"
  - "apps/*/AGENTS.md"
  - "apps/*/CLAUDE.md"
  - "apps/*/vite.*.config.mts"
  - "apps/*/forge.config.ts"
  - "apps/desktop/index.html"
  - "biome.jsonc"
  - "lefthook.yml"
  - "tsconfig.base.json"
  - "scripts/**"
  - ".github/**"
  - "tools/AGENTS.md"
  - "tools/CLAUDE.md"
  - "tools/build-info/**"
  - "tools/ci/**"
  - "tools/repo-check/**"
  - "tools/repo-settings/**"
  - "tools/governance/**"
  - "tools/features/**"
---

<!-- Generated from agents/rules/build.md (REQ-HRN-005);
     edit the source and run npm run agents:sync. -->

# Build, release, and CI

Read `rfcs/0008-repository-build-release.md` before editing repository
configuration, workflows or build tools. For development builds and
release channels, also read `rfcs/0021-developer-experience-and-releases.md`
(`REQ-DEV-001` to `007` and `020` to `024`, `D65ce-056` to `059`). For
governance tooling and GitHub issue tooling, also read
`rfcs/0040-governance-lifecycle.md#Requirements` (`D1062-002`; run
`npm run governance:sync`, `npm run check:refs` and `npm run audit:refs`) and
`rfcs/0041-github-issue-governance.md#Requirements` (`D1062-003`). Check
principles `P13`, `P14`, and `P18` plus decisions `D7141-058`, `070`, `094`,
`095`, `103`, `156`, `D40ff-009`, `D717a-002`, `004`,
`012` to `016`, `D2ffd-001`, `004` to `006`, and `D1062-001` to `003`.

- `BLD-1` (`REQ-SEC-199`): Pin dependencies, tool binaries, and Actions by
  exact version or full commit SHA (`REQ-SEC-152`, `REQ-BLD-131`, `231` to
  `233`), mapping every approved package and pin to its tool-evaluation record
  in `.github/tool-pins.json` (`REQ-BLD-132`, `D65ce-018`).
- `BLD-2` (`REQ-BLD-076`): Keep scripts in TypeScript executed by Node, using
  `.sh`/`.ps1` twins strictly for bootstrap (`D7141-035`, `D7141-083`).
- `BLD-3` (`REQ-HRN-102`): Land every PR as one attested squash commit via
  `attest squash-body`, web `COMMIT_MESSAGES`, or `.github/workflows/merge.yml`.
- `BLD-4` (`REQ-BLD-116`): Keep repository rulesets, the protected `release`
  environment, and token RBAC authoritative via `npm run repo:settings`.
- `BLD-5` (`REQ-BLD-030`): Run CI checks through `package.json` scripts so
  local `npm run check` matches Linux PR jobs and post-merge platform runs,
  keep repository naming and inventory aligned with `REQ-BLD-220` to `225`,
  `227` to `229`, and `234` (`D2432-009`, `Df9cf-044`, `Df9cf-045`), and
  verify `viewsesh-update.json` in the canonical `files`-array schema
  (`REQ-BLD-230`).
