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
- **Features and decisions:** `F-ISS-002`, `F-ISS-003`, `D2ffd-006`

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

- **RFCs and requirements:** `RFC-0000` (`REQ-GOV-001` to `003`, `005`, `026`), `RFC-0040` (`Accepted`, `D1062-002`), `RFC-0036` (`Proposed — audit before use`)
- **Features and decisions:** `F-GOV-001`, `D8326-023`, `D2ffd-001`
- **Plan and coordination:** `docs/plans/357-rfc-consolidation.md`

## Definition of done

- [ ] `#424` completes lossless migration, deletes all six `357-*.csv` files and archives `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`.

Agent-Session: ses_example0000000000000003
```

## EX-0041-03

Negative anti-pattern examples rejected by `npm run check:issue` and
`issue-preflight` (`REQ-ISS-004`, `006`, `007`, `009`, `017`). Failing fixture
strings stay inside the fenced block below so active prose obeys `D8326-024`.

```text
# 1. Over-signaling compliance -> ISS-ANTI-001 / ISS-SEC-001
No due date (D65ce-048).
## Governance gate

# 2. Prescribing plans -> ISS-SEC-001
## Implementation plan
## 1. Edit files

# 3. Session-relative shorthand -> ISS-ANTI-003
Follow up from M0000-001 and session-local question ID

# 4. Uncaveated Proposed RFC -> ISS-ANTI-004
Copy pattern from RFC-0035 directly.

# 5. Standalone questions / rfi -> ISS-META-003 / ISS-SEC-001
gh issue create --label rfi ...
## Open questions

# 6. Inline --body CLI bypass -> ISS-CLI-001 (exit 2)
gh issue create --title "docs: x" --body "inline text"

# 7. Prose blockers / chronological updates -> ISS-DEP-001 / ISS-UPD-001
Blocked by: #424
## Session 0000 update

# 8. Public-safety leak (P11, Step 1 raw scan) -> ISS-P11-001 (unwaivable)
/Users/<real-user>/... or <person>@<non-reserved-domain> (even inside fences)
```

| Defect class | Expected rule ID | Required repair |
| --- | --- | --- |
| Over-signaling compliance (#1) | `ISS-ANTI-001`, `ISS-SEC-001` | Remove disclaimer footer and banned heading; use `--label rfc` and concrete criteria in `## Definition of done`. |
| Prescribing plans (#2) | `ISS-SEC-001` | Move execution sequences to `docs/plans/<issue>-<slug>.md` and keep observable outcomes in `## Definition of done`. |
| Session-relative shorthand (#3) | `ISS-ANTI-003` | Replace session-relative labels with permanent IDs (`#425`, `D2ffd-006`) after filing issues or logging decisions. |
| Uncaveated Proposed RFC (#4) | `ISS-ANTI-004` | Add `(Proposed — audit before use)` within 80 chars on the same line or cite an Accepted RFC. |
| Standalone questions / `rfi` (#5) | `ISS-META-003`, `ISS-SEC-001` | Resolve open questions in session before filing the `Task` (`D2ffd-006`). |
| Inline `--body` CLI bypass (#6) | `ISS-CLI-001` (exit 2) | Write the body to session scratch and pass `--body-file <file>`. |
| Prose blockers / body updates (#7) | `ISS-DEP-001`, `ISS-UPD-001` | Pass native `--blocked-by 424`; edit the body in place and log routine progress in comments. |
| Public-safety leak (`P11`, #8) | `ISS-P11-001` (unwaivable) | Remove private path, email, secret, unmarked transcript envelope or bidi/control char and use allowed synthetic placeholders (`REQ-HRN-033`). |
