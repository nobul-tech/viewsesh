# RFC-0016 Examples: Change delivery lifecycle

- Supplement to: [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0016)

## EX-0016-01

Synthetic pull request body showing the six standard RFC-0016 sections outside
the environment paths.

```markdown
## Summary

Adds the near-match message to the PR-body parser.

Depends on: none
Agent-Session: 00000000-0000-4000-8000-000000000000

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
```
