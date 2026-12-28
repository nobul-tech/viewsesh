# RFC-0041 Examples: GitHub issue governance

- Supplement to: [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0041)

## EX-0041-01

Compliant internal `Task` examples (`REQ-ISS-004` to `009`). Native GitHub
flags (`--type Task`, `--milestone v0.0`, `--blocked-by`, `--parent`, `--label`)
carry metadata and graph edges outside the Markdown body.

### Standalone small `Task` (optional `## Scope` omitted)

```markdown
Condensed: Share one hardened `countSentences()` helper between `issue-lint` and `tools/repo-check/src/progress.ts` so `incl.`, `cf.` and version tokens count cleanly across both checks.

## Problem

`tools/repo-check/src/progress.ts` already handles `e.g.`, `i.e.`, `etc.`, `vs.`, inline code, links and ellipses for `REQ-PRC-082`, yet splits sentences on `incl.`, `cf.` and `v0.1` version tokens. Sharing one hardened helper keeps `Condensed:` (`REQ-ISS-005`) and `docs/progress.md` (`REQ-PRC-082`, planned `REQ-PRC-099`) aligned.

## Specifications and features

- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-005`, `REQ-ISS-015`), `RFC-0015` (`REQ-PRC-082`, `REQ-PRC-099`)
- **Features and decisions:** `F-ISS-003`, `D2ffd-006`

## Definition of done

- [ ] Shared `countSentences()` module handles `incl.`, `cf.`, `e.g.`, `v0.1` and closing quotes with property tests (`[property]`) across `issue-lint` and `progress.ts`.
- [ ] `tools/repo-check/src/progress.ts` imports the shared helper with zero regressions in `REQ-PRC-082` tests and `npm run check`.

Agent-Session: ses_example0000000000000001
```

### Complex `rfc` / child `Task` (conditional `## Scope` with `###` subheadings)

```markdown
Condensed: Implement `.github/ISSUE_TEMPLATE/*.yml` generation from `0041-github-issue-governance-reference.md` with drift enforcement in `npm run check` and `npm test`.

## Problem

Public issue forms in `.github/ISSUE_TEMPLATE/` are currently edited by hand, causing drift against internal governance rules and leaving the `"Does this need an RFC?"` dropdown on `feature_request.yml`.

## Scope

### Deliverables

- **In scope:** Deterministic `npm run issues:sync` generator and `--check` mode emitting `bug_report.yml`, `feature_request.yml`, `harness_support.yml` and `config.yml`, verified in `npm run check` and `tools/repo-check/test/issues-sync.test.ts`.
- **Out of scope:** Public `Task` web forms (`D2ffd-006`), `issue-preflight` hook (`RFC-0042`) and GitHub Actions `issues.yml` workflow.

### Constraints

- **Constraints:** Reuse already-pinned `yaml` in `tools/repo-check/package.json` with zero new third-party dependencies (`P13`, `D7141-121`); LF-only output identical across macOS, Windows and Linux.

## Specifications and features

- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-001`, `REQ-ISS-002`)
- **Features and decisions:** `F-ISS-001`, `D2ffd-005`, `D2ffd-006`
- **Plan and coordination:** `docs/plans/425-github-issue-governance.md`, `Coordinates with: #424 — unified governance sync scripts`

## Definition of done

- [ ] `npm run issues:sync` generates all four files byte-identically across macOS, Windows and Linux (`[environment]`).
- [ ] `npm run issues:sync -- --check` and `issues-sync.test.ts` exit non-zero on planted drift or a planted public `task.yml`.

Agent-Session: ses_example0000000000000002
```

## EX-0041-02

Compliant `quarantined` / `superseded` hold `Task` (`REQ-ISS-009`). Native
GitHub flags supply `--label quarantined` and `--blocked-by 424`.

```markdown
Condensed: Original RFC consolidation tracking issue held open in quarantine while `#424` migrates surviving records and retires all six `357-*.csv` shadow ledgers.

> **Status: Quarantined (`D8326-023`)** — Held open pending `#424`; halt before executing work here. Closes once `#424` deletes `docs/engineering/357-*.csv` and moves `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`.

## Problem

Prior `#357` shadow CSV ledgers drifted from canonical inline sources and remain quarantined pending independent audit and migration under `#424`.

## Specifications and features

- **RFCs and requirements:** `RFC-0000` (`REQ-GOV-001` to `015`), `RFC-0040` (`Proposed — audit before use`)
- **Features and decisions:** `F-GOV-001`, `D8326-023`, `D2ffd-001`
- **Plan and coordination:** `docs/plans/357-rfc-consolidation.md`

## Definition of done

- [ ] `#424` completes lossless migration, deletes all six `357-*.csv` files and archives `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`.

Agent-Session: ses_example0000000000000003
```

## EX-0041-03

Negative anti-pattern examples rejected by `npm run check:issue` and
`issue-preflight` (`REQ-ISS-004`, `006`, `007`, `009`, `017`).

| Anti-pattern / defect | Abstract failing snippet | Expected rule ID and repair |
| --- | --- | --- |
| Over-signaling compliance (#1) | `No due date (D65ce-048).` or `## Governance gate` | `ISS-ANTI-001` / `ISS-SEC-001`: remove disclaimer footer and `## Governance gate`; use `--label rfc` and concrete criteria in `## Definition of done`. |
| Prescribing plans (#2) | `## Implementation plan` or `## 1. Edit files` | `ISS-SEC-001`: move execution sequence to `docs/plans/<issue>-<slug>.md` and keep outcomes in `## Definition of done`. |
| Session shorthand (#3) | `Follow up from M<hex4>-<NNN> and session-local question ID` | `ISS-ANTI-003`: replace session-relative labels with permanent IDs (`#425`, `D2ffd-006`). |
| Uncaveated Proposed RFC (#4) | `Copy pattern from RFC-0035 directly.` | `ISS-ANTI-004`: add `(Proposed — audit before use)` within 80 chars on the same line or cite an Accepted RFC. |
| Standalone questions / `rfi` (#5) | `--label rfi` or `## Open questions` | `ISS-META-003` / `ISS-SEC-001`: resolve open questions in session before filing the `Task` (`D2ffd-006`). |
| Inline `--body` CLI bypass | `gh issue create --title "docs: x" --body "inline text"` | `ISS-CLI-001` (exit 2): write body to session scratch and pass `--body-file <file>`. |
| Prose blockers / updates | `Blocked by: #424` or `## Session <hex4> update` | `ISS-DEP-001` / `ISS-UPD-001`: pass native `--blocked-by 424`; edit body in place and log updates in comments. |
| Public-safety leak (`P11`) | Concrete `/Users/<real-user>/...` path or `<person>@<non-reserved-domain>` (even inside fences/code spans/HTML comments/titles) | `ISS-P11-001` (unwaivable, zero-echo, Phase 1 raw scan): remove private path, email, secret or unmarked transcript envelope and use allowed synthetic placeholders (`REQ-HRN-033`). |
