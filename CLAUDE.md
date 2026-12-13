@AGENTS.md
@docs/design-principles.md

## Claude Code

- Hooks in `.claude/settings.json` run `tools/agent-hooks`
  ([RFC-0005](rfcs/0005-agent-harness.md)): corpus guard, test-first, format on
  edit, session context and subagent context. Keep them in force and work
  within them.
- Start sessions at the repository root, where the project hooks and the
  root `@` imports load.
- Doc review: run the `doc-reviewer` subagent (generated from
  `agents/prompts/doc-reviewer.md`) on one file, or the saved workflow
  `.claude/workflows/doc-review.js` on many.
