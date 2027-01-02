---
description: Repository toolchain, package configs, CI workflows, dependency pins, GitHub issue governance, and release rules.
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
decisions: ["D7141-035", "D7141-057", "D7141-058", "D7141-063", "D7141-070", "D7141-083", "D7141-093", "D7141-094", "D7141-103", "D7141-104", "D7141-112", "D7141-113", "D7141-153", "D7141-156", "D40ff-004", "D40ff-009", "D717a-002", "D717a-004", "D717a-012", "D717a-013", "D717a-014", "D717a-015", "D717a-016", "D65ce-018", "D65ce-056", "D65ce-057", "D65ce-058", "D65ce-059", "D2432-009", "Df9cf-044", "Df9cf-045", "D8326-023", "D8326-024", "D8efc-003", "D8efc-004", "D2ffd-001", "D2ffd-004", "D2ffd-005", "D2ffd-006", "D1062-001", "D1062-002", "D1062-003", "D1062-005", "D1062-009"]
principles: ["P11", "P13", "P14", "P16", "P17", "P18", "P25"]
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
  - id: ISS-1
    rule: "Set valid type, milestone, scoped title, and managed labels on internal issues while keeping retired rfi labels and boilerplate footers out."
    check: REQ-ISS-004
  - id: ISS-2
    rule: "Structure internal Task bodies with line-1 Condensed:, the closed ordered H2 allow-list, concrete Definition of done criteria, and trailing Agent-Session: on agent issues, placing execution plans in docs/plans/."
    check: REQ-ISS-006
  - id: ISS-3
    rule: "Keep raw GitHub issue titles and bodies free of P11 leaks, session-relative shorthand, and uncaveated Proposed, Superseded, or Rejected RFC or quarantined 357-*.csv citations."
    check: REQ-ISS-007
  - id: ISS-4
    rule: "Express issue dependencies solely through native GitHub --blocked-by, --blocking, and --parent links plus hold blockquotes on quarantined or superseded items."
    check: REQ-ISS-009
  - id: ISS-5
    rule: "Validate local issue bodies via npm run check:issue, audit repository issues via npm run audit:issues, and keep public .github/ISSUE_TEMPLATE/*.yml forms synced from REF-0041-02 via npm run issues:sync."
    check: REQ-ISS-011
---

# Build, release, and CI

Read `rfcs/0008-repository-build-release.md` before editing repository
configuration, workflows, build tools, or GitHub issue templates and tooling.
For development builds and release channels, also read
`rfcs/0021-developer-experience-and-releases.md` (`REQ-DEV-001` to `007` and
`020` to `024`, `D65ce-056` to `059`). For governance and GitHub issue
tooling, also read `rfcs/0040-governance-lifecycle.md#Requirements`
(`D1062-002`; run `npm run governance:sync`, `npm run check:refs`, and
`npm run audit:refs`) and `rfcs/0041-github-issue-governance.md#Requirements`
(`D1062-003`). Check principles `P11`, `P13`, `P14`, `P16` to `P18`, and
`P25` plus decisions `D7141-058`, `070`, `094`, `103`, `156`,
`D40ff-009`, `D717a-002`, `004`, `012` to `016`, `D8efc-003`, `004`,
`D2ffd-001`, `004` to `006`, `D1062-001` to `003`, `D1062-005`, and
`D1062-009`.

- `BLD-1` (`REQ-SEC-199`): Pin dependencies, tool binaries, and Actions by
  exact version or full commit SHA (`REQ-SEC-152`, `REQ-BLD-131`, `233`,
  `274` to `278`), mapping every approved package and pin to its
  tool-evaluation record in `.github/tool-pins.json` (`REQ-BLD-132`,
  `D65ce-018`).
- `BLD-2` (`REQ-BLD-076`): Keep scripts in TypeScript executed by Node, using
  `.sh`/`.ps1` twins strictly for bootstrap (`D7141-035`, `D7141-083`).
- `BLD-3` (`REQ-HRN-102`): Land every PR as one attested squash commit via
  `attest squash-body`, web `COMMIT_MESSAGES`, or `.github/workflows/merge.yml`.
- `BLD-4` (`REQ-BLD-116`): Keep repository rulesets, the protected `release`
  environment, and token RBAC authoritative via `npm run repo:settings`.
- `BLD-5` (`REQ-BLD-030`): Run CI checks through `package.json` scripts so
  local `npm run check` matches Linux PR jobs and post-merge platform runs,
  keep repository naming and inventory aligned with `REQ-BLD-220` to `225`,
  `227`, `229`, `234`, and `243` (`D2432-009`, `Df9cf-044`, `Df9cf-045`), and
  verify `viewsesh-update.json` in the canonical `files`-array schema
  (`REQ-BLD-230`).
- `ISS-1` (`REQ-ISS-004`): Set `--type`, `--milestone`, a scoped title, and
  managed labels on internal issues, keeping `--label rfi`, `"No due date"`
  disclaimers, and mission footers out (`D2ffd-006`).
- `ISS-2` (`REQ-ISS-006`): Open internal `Task` bodies with line-1
  `Condensed:` (`REQ-ISS-005`), follow the closed H2 layout (`## Problem`,
  conditional `## Scope`, `## Specifications and features`,
  `## Definition of done`), close agent issues with `Agent-Session:`, and move
  execution plans into `docs/plans/`.
- `ISS-3` (`REQ-ISS-007`): Keep raw issue titles and bodies free of `P11`
  leaks, session-relative shorthand (`D8326-024`), and uncaveated `Proposed`,
  `Superseded`, or `Rejected` RFC or quarantined `357-*.csv` (`D8326-023`)
  citations.
- `ISS-4` (`REQ-ISS-009`): Express dependencies solely via native
  `--blocked-by`, `--blocking`, and `--parent` flags, pairing `quarantined` or
  `superseded` labels with a hold blockquote and native blocker.
- `ISS-5` (`REQ-ISS-011`): Validate issue bodies offline via
  `npm run check:issue`, audit repository issues via `npm run audit:issues`
  (`REQ-ISS-014`), keep `.github/ISSUE_TEMPLATE/*.yml` synced from
  `docs/engineering/rfcs/0041-github-issue-governance-reference.md`
  (`REF-0041-02`, `REQ-ISS-001`, `002`) via `npm run issues:sync`, and inspect
  live issues with `npm run issue:view` (`REQ-ISS-015`).
