## Summary

<!-- What changes and why. Never include real transcript content. -->

## Requirements

<!-- The REQ-<AREA>-<NNN> IDs this proves, and the RFC or issue. -->

## Tests

<!-- The commit with the failing test, then the commit that makes it pass.
A test that contradicts its RFC is never edited: write
BLOCKED: <test> contradicts <REQ id>, and stop. -->

## Test changes

<!-- Each test file edited after its first passing commit, each assertion
removed or weakened, each .only, .skip or todo added: what and why. Or
"None". -->

## Evidence

<!-- A link to the CI run. For UI changes, screenshots of synthetic
fixtures. -->

## Review after

<!-- Each change to a decision, rule, guide or other governed text:
old -> new. Or "None". -->

## Doc review

<!-- One line per changed .md file: its path and the verdict of an
independent review with agents/prompts/doc-reviewer.md (pass, fixed or
needs-author). -->

## AI assistance

<!-- The tool and how much of the change it wrote. Or "None". An outside
contributor's AI-assisted PR also links the issue a maintainer accepted. -->

## Checklist

- [ ] Nothing here holds real transcript content, paths, names or secrets;
      screenshots show synthetic data only.
- [ ] Commits by people are signed off (`git commit -s`); agent commits
      carry the RFC-0007 trailers and no `Signed-off-by`.
- [ ] The base is `main`, and the PR is under about 400 changed lines (200
      on tier-3 paths).
- [ ] Each new dependency has a tool evaluation in this PR.
- [ ] `npm run check` passes.
- [ ] `docs/features.json` and `docs/progress.md` are updated.
