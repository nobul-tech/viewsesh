<!-- Start your PR body file from a copy of this file and keep every level-2
heading exactly as written. The rules for each section, the field lines and
the verdict grammar are in RFC-0016, "Pull request contract":
https://github.com/nobul-tech/viewsesh/blob/main/rfcs/0016-change-delivery-lifecycle.md#pull-request-contract
Run npm run pr:preflight -- --body-file <file> --title "<title>" until it
passes, then gh pr create --body-file <file> (pr-ship skill). -->

## Summary

<!-- What changes and why. Keep real transcript content out of PR text. -->

Depends on: <!-- none, or #N (merged|open|draft) (D40ff-003). -->
Agent-Session: <!-- Full session ID matching commit trailers (D40ff-003). -->

## Requirements

<!-- The REQ-<AREA>-<NNN> IDs this proves, and the RFC or issue. For docs-only
or chore PRs, cite the governing issue, decision or scope. -->

## Tests

<!-- The commit with the failing test, then the commit that makes it pass.
For docs-only or chore PRs, cite the verification commands run (for example
npm run check and npm run lint:md). When an existing test contradicts its RFC,
leave it unchanged, write BLOCKED: <test> contradicts <REQ id>, and stop. -->

## Test changes

<!-- Each test file edited after its first passing commit, each assertion
removed or weakened, each .only, .skip or todo added, and each
docs/features.json feature removed or with changed requirement IDs or test
paths (REQ-BLD-048): one line per item with a reason. Or "None". -->

## Review after

<!-- Each change to a decision, rule, guide or other governed text:
old -> new. Or "None". -->

## Evidence

<!-- Local results and a link to the CI run. For UI changes, screenshots
of synthetic fixtures. -->

## Environment evidence

<!-- Required for changes under tools/harness-eval/, tools/agent-hooks/,
.github/workflows/, agents/, generated harness trees, or lefthook.yml
(RFC-0016 REQ-DLV-081, D65ce-038): command, revision, surface, exit status
and a safe log line, or a named follow-up issue, owner and retest. Or
"N/A". -->

## Doc review

<!-- One line per changed non-generated .md file, "- <path>: pass" or
"- <path>: fixed", from an independent review with
agents/prompts/doc-reviewer.md, recorded before the PR opens. -->

## Compliance review

<!-- When a governed path changes (RFC-0016, "Pull request contract",
"Governed paths"), the full passing block from an independent
agents/prompts/compliance-verifier.md run: VERDICT: pass alone on its line,
with its TARGET: and AUTHORITIES: lines and no blank line inside, recorded
before the PR opens (D40ff-010). Or "N/A". -->

## RFC review

<!-- When a non-bot PR adds, deletes, promotes - Status: on, or substantively
amends rfcs/NNNN-*.md (RFC-0000 REQ-GOV-025, REQ-GOV-033, RFC-0005 REQ-HRN-180),
record exactly one passing 14-field verdict block, the "Pull request block"
of docs/engineering/reviews/RRR-TEMPLATE.md: one combined block for every
RFC this PR changes, from independent agents/prompts/rfc-reviewer.md runs of
one round, whose REPORT: names one committed report per changed RFC.
Purely mechanical edits to an existing RFC (zero - Status: or | REQ-* | row
edits) may record "EXEMPT: mechanical — <reason>" (at least 5 non-placeholder
characters). Or "N/A". A PR that amends an RFC, mechanical or not, applies
and moves every pending held row of that RFC (RFC-0000 REQ-GOV-035); one
that adds held rows names them after a blank line, one line per RFC:
"Held added: RFC-<NNNN>: <key>; <key>". -->

## AI assistance

<!-- Required on non-bot PRs (RFC-0016 REQ-DLV-008, REQ-DLV-009). On PRs with
any Agent-Attestation commit trailer, provide structured Harness, Model and
Scope lines matching the commit trailers ("None" is rejected):
- Harness: <harness-name[/version]>
- Model: <model-id>
- Scope: <what the agent wrote and verified>
Human PRs with zero Agent-Attestation commit trailers may write "None". An
outside contributor's AI-assisted PR also links the issue a maintainer
accepted. -->

## Checklist

- [ ] Synthetic data only: no real transcript content, personal paths,
      names or secrets appear in this PR or its screenshots.
- [ ] Commits by people are signed off (`git commit -s`); agent commits
      carry the RFC-0007 trailers and omit `Signed-off-by`.
- [ ] The base is `main`, and changed lines (excluding `package-lock.json`,
      generated files and `fixtures/synthetic/**`) stay within the soft
      thresholds of 1,500 general and 800 Tier-3 lines, or include a
      single-concern justification above (D40ff-011).
- [ ] Each new dependency has a tool evaluation in this PR.
- [ ] `npm run check` passes.
- [ ] `docs/features.json` and `docs/progress.md` are updated.
