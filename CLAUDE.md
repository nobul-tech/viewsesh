@AGENTS.md
@docs/design-principles.md

## Claude Code

- Hooks in `.claude/settings.json` run `tools/agent-hooks`
  ([RFC-0005](rfcs/0005-agent-harness.md)): corpus guard, format on edit,
  check on stop, session context. Keep them in force and work within
  them. Until the scaffolding adds them, follow the process by hand.
- Start sessions at the repository root, where the project hooks and the
  root `@` imports load.
- Doc review: run the `doc-reviewer` subagent on one file, or the saved
  workflow `.claude/workflows/doc-review.js` on many. The subagent is
  generated from `agents/prompts/doc-reviewer.md`; until it exists, give
  that prompt to a general-purpose subagent.
