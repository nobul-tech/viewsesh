@AGENTS.md
@docs/design-principles.md

## Claude Code

- Hooks in `.claude/settings.json` run `tools/agent-hooks`
  ([RFC-0005](rfcs/0005-agent-harness.md)): corpus guard, format on edit,
  check on stop, session context. Do not work around them. Until the
  scaffolding adds them, no hooks run: follow the process by hand.
- Start sessions at the repository root. From a subdirectory, neither the
  project hooks nor the root `@` imports load.
- Doc review: run the `doc-reviewer` subagent on one file, or the saved
  workflow `.claude/workflows/doc-review.js` on many. The subagent is
  generated from `agents/prompts/doc-reviewer.md`; until it exists, give
  that prompt to a general-purpose subagent.
