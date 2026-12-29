---
description: Repository toolchain, package configs, CI workflows, dependency pins, and release rules.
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
rfcs:
  - "rfcs/0021-developer-experience-and-releases.md#Requirements"
  - "rfcs/0008-repository-build-release.md#Requirements"
  - "rfcs/0008-repository-build-release.md#Design"
  - "rfcs/0008-repository-build-release.md#Security and privacy"
  - "rfcs/0040-governance-lifecycle.md#Requirements"
  - "rfcs/0041-github-issue-governance.md#Requirements"
decisions: ["D7141-035", "D7141-057", "D7141-058", "D7141-063", "D7141-070", "D7141-083", "D7141-093", "D7141-094", "D7141-095", "D7141-103", "D7141-104", "D7141-112", "D7141-113", "D7141-153", "D7141-156", "D40ff-004", "D40ff-009", "D717a-002", "D717a-004", "D717a-012", "D717a-013", "D717a-014", "D717a-015", "D717a-016", "D65ce-018", "D65ce-056", "D65ce-057", "D65ce-058", "D65ce-059", "D2432-009", "Df9cf-044", "Df9cf-045", "D2ffd-001", "D2ffd-004", "D2ffd-005", "D2ffd-006", "D1062-001", "D1062-002", "D1062-003"]
principles: ["P13", "P14", "P18"]
read-first: []
invariants:
  - id: BLD-1
    rule: "Keep every package, toolchain, and GitHub Action pin exact and at least 30 days old unless citing a security advisory or listed by exact version in a version-scoped approvedPackages entry under a commander decision."
    check: REQ-SEC-199
  - id: BLD-2
    rule: "Write repository and product code in TypeScript run by Node, restricting other languages to RFC-0008 exceptions."
    check: REQ-BLD-076
  - id: BLD-3
    rule: "Squash-merge every pull request with valid RFC-0007 attestation trailers verified by attest check-commit on main."
    check: REQ-HRN-102
  - id: BLD-4
    rule: "Enforce release, branch, and environment restrictions through server-side rulesets and token RBAC rather than harness denies."
    check: REQ-BLD-116
  - id: BLD-5
    rule: "Invoke every CI repository check through an RFC-0008 npm script tested across macOS, Windows, and Linux."
    check: REQ-BLD-030
---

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
