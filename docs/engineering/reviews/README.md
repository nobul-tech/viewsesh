# Engineering review records

Unified durable storage for repository review records (`D8efc-002`, `P17`,
[RFC-0000](../../../rfcs/0000-rfc-process.md) `REQ-GOV-030` to `033`). Shared
single-source review templates live directly in this directory so every
specification, prompt, skill, hook and linter references one canonical schema
without duplicating format definitions.

## Layout

| Path | Contents |
| --- | --- |
| `RRR-TEMPLATE.md` | Canonical single-source schema and template for persisted `rfc-reviewer` reports (`REQ-GOV-031`) |
| `rfcs/` | Persisted `rfc-reviewer` run reports (`<NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md`, UTC `HH-MM`, `REV-<NNNN>-<NN>` H2 IDs) |
| `rfcs/.gitkeep` | Keeps the directory tracked |
| `compliance/` | `.gitkeep` only until `#476` lands the `compliance-verifier` record template |
| `code/` | `.gitkeep` only until `#476` lands the `code-reviewer` record template |
| `docs/` | `.gitkeep` only until `#476` lands the `doc-reviewer` record template |

This layout is closed: `npm run audit:reviews` fails on any top-level entry
other than these, `README.md` and a `*-TEMPLATE.md` file, on a file under
`rfcs/` that is neither a report nor `.gitkeep`, and on any file beside
`.gitkeep` in the other three directories (`REQ-GOV-030`).

## Interim rule for compliance, code and doc reviews

Until issue [#476](https://github.com/nobul-tech/viewsesh/issues/476) lands
templates, filename grammars and checks for `compliance/`, `code/` and
`docs/`, `compliance-verifier`, `code-reviewer` and `doc-reviewer` return
their verdicts in the hand-back and the pull request body, and the calling
session keeps full findings in its scratch directory. Issue `#476` owns the
change, and its templates landing is the trigger that replaces this rule.

## Ownership and checks

- **Direct writes and commit ownership (`D8efc-002`, `RFC-0005`
  `REQ-HRN-183`):** Generated review agents hold file-write permission on
  the harnesses `REQ-HRN-183` names so `rfc-reviewer` saves its report
  directly under `docs/engineering/reviews/rfcs/`, while leaving target RFC,
  code and tracked repository edits to authors and leaving `git add`,
  `git commit` and `git push` to the calling session or mission. Step 2 of
  the [workflow](RRR-TEMPLATE.md#persistence-and-validation-workflow) holds
  the fallback for a reviewer without a working file-write tool.
- **Immutability (`REQ-GOV-030`):** A report path is written once; committed
  and earlier-round reports stay as committed. See
  [RRR-TEMPLATE.md](RRR-TEMPLATE.md#filename-and-location).
- **Write-scope check (`RFC-0005` `REQ-HRN-183`):** The calling session
  dispatches a round from a clean tree (`git status --porcelain` prints
  nothing) or records that output at dispatch, with the object hash of each
  dirty file, and compares against it. Before staging a round's reports, it
  runs `git status --porcelain` and `git diff --stat` over the whole tree,
  reverts any change (a difference from that dispatch record) other than the
  assigned report paths, counts that run as failed, lists the reverted paths
  in its hand-back, removes that run's report and reruns it once at a
  later-minute path, following step 3 of the
  [workflow](RRR-TEMPLATE.md#persistence-and-validation-workflow).
- **Validation (`D1062-001`, `REQ-GOV-032`):** Run
  `npm run check:review -- <path>` on each persisted RFC review record and
  `npm run audit:reviews` (wired into `npm run check`) for repo-wide
  validation. Both commands load the required section schema directly from
  [RRR-TEMPLATE.md](RRR-TEMPLATE.md). Exit `1` names a report or layout
  defect, exit `2` a template or usage defect and exit `3` an internal
  error. Linux pull request CI runs `audit:reviews` once the `check` job of
  `#244` lands.
- **Doc review (`RFC-0005` `REQ-HRN-185`):** Persisted records are exempt
  from the per-file `## Doc review` listing; this file and
  `RRR-TEMPLATE.md` stay listed.
- **Duplicate-sentence exemption (`D8efc-002`, `RFC-0005` `REQ-HRN-184`):**
  `npm run lint:dupes` exempts `docs/engineering/reviews/**`.
- **RFC reader boundary (`D8efc-002`):** `tools/governance/src/rfc-reader.ts`
  (`npm run rfc`) remains unchanged because per-run review records are
  unbounded audit archives linked by exact path from pull requests rather than
  bounded active spec supplements.
