---
name: pr-ship
target-version: v0.0
description: "Use when preparing, reviewing, opening, or squash-merging a pull request in viewsesh, including required PR body metadata, independent review verdicts, and post-merge attestation checks."
---

# Pull request shipping

Prepare, review, open and squash-merge a viewsesh pull request with full
provenance and independent review verdicts
([AGENTS.md](../../../AGENTS.md#process-for-every-task), `REQ-HRN-284`,
`D717a-005`, `D717a-006`).

## Steps

1. **Pre-push verification:** Run `npm run check`, `npm run lint:md`,
   `npm run lint:instructions` and `npm run guard -- --range origin/main..HEAD`
   so every commit in the branch passes before pushing.
2. **Independent reviews:** Link and run each applicable saved prompt without
   copying its checklist (`P17`):
   [doc-reviewer.md](../../../agents/prompts/doc-reviewer.md) per changed
   non-generated `.md` file (`REQ-HRN-016`),
   [compliance-verifier.md](../../../agents/prompts/compliance-verifier.md) on
   governance, harness or RFC-implementing code changes (`REQ-HRN-278`,
   `REQ-PRC-009`), and
   [code-reviewer.md](../../../agents/prompts/code-reviewer.md) on code or
   `agents/` changes (`D7141-016`). Use base-commit copies when editing
   `code-reviewer.md`, `compliance-verifier.md` or
   `agents/profiles/code-reviewer.md`.
3. **Pull request body:** Update `docs/features.json` and `docs/progress.md`
   where applicable (`AGENTS.md` step 5), then open the pull request against
   `main` with test evidence, `Depends on:` (`#<n>` or `none`),
   `Agent-Session:` (full session ID, `D40ff-003`), "Test changes",
   "Review after" (`old -> new`), doc-review verdicts and
   `compliance-verifier.md` `VERDICT: pass` where required.
4. **CI and squash merge:** Watch required Linux checks until green and post
   the independent code-review verdict comment when applicable. Squash-merge
   only (`D7141-103`) via `.github/workflows/merge.yml` (`/merge` comment,
   `D40ff-009`, `D717a-012`), CLI `npm run attest -- squash-body` with
   `--author jose@nobul.tech` and `gh pr merge --squash --author-email`, or
   GitHub web `COMMIT_MESSAGES`.
5. **Post-merge check:** Verify the squash commit on `main` with
   `npm run attest -- check-commit <sha> --author-login <login>`
   ([RFC-0007](../../../rfcs/0007-agent-attestation.md#squash-merges)).

## Completion criteria

- Required Linux checks pass, applicable review verdicts are recorded and
  `npm run attest -- check-commit` exits 0 on the squashed `main` commit.
