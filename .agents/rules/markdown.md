---
trigger: model_decision
description: "Markdown style, deduplication, plain-positive prose, and doc-review rules. (paths: **/*.md)"
---

<!-- Generated from agents/rules/markdown.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

# Markdown standards

Follow `.markdownlint-cli2.jsonc`, `P17`, and `P21` whenever creating or
editing a Markdown file.

- Wrap prose at 80 characters (tables and fenced code blocks are exempt), start
  with a single H1 heading outside `**/CLAUDE.md`, and end every file with one
  newline (`REQ-HRN-013`).
- Keep canonical text in one document and link to it elsewhere so
  `npm run lint:dupes` finds zero repeated 12-word sentences across non-exempt
  files (`REQ-HRN-014`).
- Run `npm run lint:md -- <file>` on every changed Markdown file and
  `npm run lint:instructions` on every agent-facing file to enforce plain,
  positive wording free of uppercase booster words or negated openings
  (`D7141-125`, `REQ-HRN-067`).
- Fix cosmetic wording and formatting issues immediately (`D7141-049`), run an
  independent review with `agents/prompts/doc-reviewer.md` on every changed
  non-generated `.md` file (`D7141-021`), and record each verdict in the PR
  body (`REQ-HRN-016`).
