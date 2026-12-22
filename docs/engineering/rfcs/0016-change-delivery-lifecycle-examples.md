# RFC-0016 Examples: Change delivery lifecycle

- Supplement to: [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0016)

## EX-0016-01

Synthetic pull request body showing the required RFC-0016 sections outside
the environment paths.

```markdown
## Summary

Adds the near-match message to the PR-body parser.

Depends on: none
Agent-Session: 00000000-0000-4000-8000-000000000000

## Requirements

- RFC-0016 `REQ-DLV-011` (near-match heading diagnostics)

## Tests

- Red: `a1b2c3d` (`REQ-DLV-011` failing test in `tools/ci/test/pr-body.test.ts`)
- Green: `e4f5a6b` (implements near-match diagnostics; `npm run check` passes)

## Test changes

- F-DLV-010: requirements list gains REQ-DLV-011 for the new message

## Review after

None

## Evidence

- `npm run check`: pass locally; CI run linked after opening

## Doc review

- rfcs/0016-change-delivery-lifecycle.md: pass

## Compliance review

VERDICT: pass
TARGET: this pull request at its head commit
AUTHORITIES: RFC-0016, RFC-0015 REQ-PRC-026

## AI assistance

- Harness: claude-code/2.1.339
- Model: claude-opus-5-5
- Scope: Implemented `REQ-DLV-011` near-match diagnostics and unit tests
```
