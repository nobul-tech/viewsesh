# Signed-in Codex CLI guide and skill comparisons

Mission `2882-54-live`, v1.0, 2026-12-15. All 30 replies on Codex CLI
`0.178.0-alpha.5` matched the expected guide or skill answer, including
15 controls with the target file absent (S1). This extends the
[one signed-in root trial](../../rfcs/0023-harness-codex.md#one-authorized-sign-in-trial)
with repeated comparisons for [#216](https://github.com/nobul-tech/viewsesh/issues/216).

## Results

Each cell reports the expected reply and the number of matches (S1).
Only the named file changed presence. The two nested cases started in
`docs/` with a root guide. The override case also kept `docs/AGENTS.md`.
The other three started at the repository root.

| File under test | Absent | Present |
| --- | --- | --- |
| Root `AGENTS.md` | `MISSING` 3/3 | Root code 3/3 |
| `docs/AGENTS.md` | Root code 3/3 | Nested code 3/3 |
| `docs/AGENTS.override.md` | Nested code 3/3 | Override code 3/3 |
| `$verify` skill | `MISSING` 3/3 | Receipt and first step's `REQ-HRN-017` 3/3 |
| `$doc-reviewer` skill | `MISSING` 3/3 | Receipt and missing-path verdict `needs-author` 3/3 |

Every invocation exited zero with one completed agent message, a final
`turn.completed`, zero reported tool or error events and matching before
and after file inventories and content hashes in the temporary repository.
The CLI reported 282,734 input tokens, including 184,704 cached, and 637
output tokens. The event checks could not independently confirm the
served model, reasoning effort or effective context window. Cost remains
unknown (S1).

## Trial design

The CLI ran once per task in a new SHA-256 Git repository. Each case had
three absent trials before three present trials. Task hashes matched
within each case. File paths, launch directories relative to the root
and settings followed the same recipe in both arms. Each guide or skill
body got its own random 128-bit code prefixed with `X`. The launcher
checked that no code appeared in its arguments. Only exact answers after
trimming outer whitespace counted (S1).

For the guide cases the task asked for the nearest guide's routing code.
For the other two cases the task named the skill explicitly and asked for
its receipt code, one space and the answer in the table. All tasks asked
for a plain answer from context alone, with `MISSING` for unavailable
material. Each positive skill fixture used the complete source (S2)
followed by a receipt line in `.agents/skills/<name>/SKILL.md`. The
reviewer prompt served as a temporary skill for this question. The CLI
ran neither a verification workflow nor a reviewer child.

## Reproduction

On macOS 27.0.1 arm64, check the bundled executable against the
[tool evaluation](../engineering/tool-evaluations/codex.md#facts-and-provenance)
and verify ChatGPT sign-in. The trial used an empty environment except
for fresh `HOME` and `TMPDIR`, the existing `CODEX_HOME` for sign-in,
`GIT_CONFIG_NOSYSTEM=1`, `PATH=/usr/bin:/bin`, `SHELL=/bin/sh` and
`LANG=en_US.UTF-8`. Neither global guide had content. The CLI ignored
the user configuration and ran without a trust grant (S1, S3).

These are the arguments for one invocation, with the synthetic question
as the last argument and standard input closed (S1). The installed CLI
labels `-c` deprecated (S3). Recheck the flags on each new build.

```sh
codex --no-daemon exec --ignore-user-config --ephemeral --json \
  --sandbox read-only --model gpt-6.3-astra \
  --disable hooks --disable plugins --disable memories \
  --disable shell_tool --disable multi_agent \
  -c 'forced_login_method="chatgpt"' -c 'model_provider="openai"' \
  -c analytics.enabled=false -c check_for_update_on_startup=false \
  -c 'model_reasoning_effort="low"' -c model_context_window=872000 \
  -c 'web_search="disabled"' -c 'approval_policy="never"' "$task"
```

Stop on a build, sign-in or guide precondition failure. Restore the
evaluated conditions before retrying. Stop on a 90-second timeout,
unexpected event, tool use, fixture change or CLI failure and inspect
the affected case. On quota exhaustion, record skipped trials and
resume when available (S1, S4).

## Limits

These results measure how the signed-in CLI answered narrow questions
about marked inputs. The separate [deployment study](2882-41-deployment.md#result)
checked generated files with fixed responses. This trial leaves native
reviewer behaviour, implicit skill selection, hooks, compaction, worktrees
and Desktop untested. The controls ran first in a fixed order. Repeating
three times measures consistency only for these tasks on this build.

Keep F-HCD-004 and F-HCD-017 open. For REQ-HCD-018 and REQ-HCD-019 the
session commander still needs separate deployment evidence and paired
behaviour on the actual artifacts for each surface (S4). These manual
trials used local fixtures with hosted answers, outside the offline
`harness:live` command.

## Sources

- S1. Local `node batch.ts`, 2026-12-15 21:28:59.805–21:30:37.845 UTC
  for the hosted calls. The disposable driver ran
  `git init --quiet --object-format=sha256`, `codex --no-daemon login status`,
  `codex --version` and the command above per trial, comparing JSON Lines
  in memory. `node --test check.ts` checked the 30 summaries at 21:30:41 UTC.
- S2. `.agents/skills/verify/SKILL.md` and `agents/prompts/doc-reviewer.md`
  at `85f35eb`. Each source matched its preflight SHA-256 before use.
- S3. Local `sw_vers -productVersion`, `uname -m` and `shasum -a 256` on
  the CLI, 2026-12-15 21:27 UTC. Local
  `codex --no-daemon exec --help`, 2026-12-15 21:29:54 UTC.
  The fingerprint matched `docs/engineering/tool-evaluations/codex.md`
  at `85f35eb`.
- S4. `docs/decisions.md` (D2882-012, D2882-027),
  `rfcs/0023-harness-codex.md`, `docs/features.json` and
  `docs/research/2882-41-deployment.md` at `85f35eb`.
