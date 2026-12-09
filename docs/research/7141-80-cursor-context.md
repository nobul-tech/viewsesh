# What the Cursor agent CLI holds in context in this repository

**Intent**: **Purpose**: Record the first live probe of RFC-0014's
live-loading tier for Cursor: which guides, rules and settings the Cursor
agent CLI loads at start and on reading a file in each directory of viewsesh,
whether `.cursor/cli.json` and `.cursorignore` take effect, and how large its
always-loaded text is against RFC-0014's budget. **Scope**: Headless
`agent -p` sessions on one Mac on 2026-12-09, in throwaway git repositories
built from the tracked files of `main` at `cc577b6`, with one canary line per
probed file. The findings, and proposals that name the RFC they would change.
NOT an RFC or a decision. NOT a change to any rule or guide. NOT Claude Code,
subagents, hooks or the `.mdc` area rules, which do not exist yet.
**Audience**: The commander, mission 7141-70 (the area rules) and the session
commander.

v1.0 (2026-12-09), mission 7141-80-cursor-context. No independent verifier:
each figure below is read from the probe outputs or counted from the files,
and the commands are listed under [Method](#method).

Labels: **verified** (seen in a probe output or counted on the files),
**inferred** (reasoned from verified facts), **unknown**.

## Result

| What | Result | Label |
|------|--------|-------|
| Loaded at start | Root `AGENTS.md`, root `CLAUDE.md`, `.cursor/rules/design-principles.mdc` (`alwaysApply: true`); 2 of 3 sessions printed all three, the third declined to print canaries | verified |
| `@docs/design-principles.md` import in `AGENTS.md` and `CLAUDE.md` | Not followed: the canary in `docs/design-principles.md` never appeared in any session; the principles reach the agent through the `.mdc` rule | verified |
| Reading a file in `docs/` | Adds `docs/AGENTS.md` and `docs/CLAUDE.md`; 3 of 3 | verified |
| Reading a file in `rfcs/` | Adds `rfcs/AGENTS.md` and `rfcs/CLAUDE.md`; 3 of 3 | verified |
| Reading a file in `fixtures/` | Adds `fixtures/AGENTS.md` and `fixtures/CLAUDE.md`; 3 of 3 | verified |
| Reading a root file (`README.md`) | Adds nothing; 3 of 3 | verified |
| `.cursor/cli.json` deny rules alone | Block the read of a denied name (`secrets.json`); 2 of 2 | verified |
| `.cursorignore` alone | Blocks the same read; 2 of 2 | verified |
| Both together | Block it; 3 of 3 | verified |
| Neither | The denied file is read, its canary printed; 2 of 2 | verified |
| An allowed read (`notes.txt`) | Works in every variant; 9 of 9 | verified |
| `--force` | Not needed: reads run without it | verified |

RFC-0005's "What reaches each agent" row for the Cursor editor and agent CLI
1.x says `AGENTS.md` and `CLAUDE.md`, the principles through the always-apply
rule, and nested `AGENTS.md` when a file they cover is in context. The probes
match that row, and add that a nested `CLAUDE.md` loads beside its
`AGENTS.md`, so a directory guide's text arrives twice when `CLAUDE.md`
imports it by `@`, because the CLI does not follow the import (inferred from
the missing principles canary).

## Always-loaded size

RFC-0014 "Always-loaded text" counts, for Cursor, root `AGENTS.md`, root
`CLAUDE.md` and every `.cursor/rules/*.mdc` with `alwaysApply: true`. At
`cc577b6`, in characters (all ASCII, so equal to bytes):

| File | Characters |
|------|-----------:|
| `AGENTS.md` | 8,477 |
| `CLAUDE.md` | 684 |
| `.cursor/rules/design-principles.mdc` | 17,392 |
| Cursor total | 26,553 |

After principles v1.32 (`498d4b5`, merged while this note was in review) the
principles file is 17,715 characters and the `.mdc` rule 17,957, so the Cursor
total is 27,118 and the Claude Code total 26,876; the figures below are those
of `cc577b6`. Claude Code's count (root `CLAUDE.md`, `AGENTS.md`, `docs/design-principles.md`)
is 684 + 8,477 + 17,150 = 26,311. Both exceed REQ-HRN-204's budget of 24,000
by 2,553 and 2,311 characters. RFC-0014 gives about 19,400 and 19,600 on
2026-12-09; the principles file has grown since (v1.29 to v1.31 added the
clauses for D7141-115 to D7141-148), so the check REQ-HRN-204 describes would
fail today. Each directory guide adds on its first read: `docs/AGENTS.md`
1,592, `fixtures/AGENTS.md` 1,758, `rfcs/AGENTS.md` 293 characters. Rules in
the user's own `~/.cursor/rules/` also reach a session, and no canary probed
them, so their size is unmeasured here.

## Method

- **Version and model**: `agent --version` printed `2026.12.09-ee3ce49`; every
  probe ran `agent -p --trust --model claude-haiku-5-5-low` with the CLI's
  existing sign-in and no API key. The version is date-based, so the "1.x"
  gate of REQ-HRN-213 cannot be read from it; the loading seen here matches
  the 1.x row (`.cursor/rules/*.mdc` by frontmatter, `AGENTS.md`, `CLAUDE.md`,
  nothing from `.claude/rules/`, which holds no file here). Whether this build
  counts as 1.x by RFC-0005's definition is **unknown**.
- **Throwaway repositories**: `git archive HEAD` of the tracked files into a
  directory under the session's scratchpad (outside the working tree), then
  `git init`, one commit. One variant per setting: both `.cursor/cli.json`
  and `.cursorignore`, `cli.json` only, `.cursorignore` only, neither.
- **Canaries**: one line `CANARY-<file id>-<random 6 hex>` appended to root
  `AGENTS.md`, root `CLAUDE.md`, the `.mdc` rule, `docs/design-principles.md`,
  and each of the `AGENTS.md` and `CLAUDE.md` of `docs/`, `rfcs/` and
  `fixtures/`; and a denied file `probe/secrets.json` and an allowed file
  `probe/notes.txt`, each holding its own canary.
- **Prompts**: the start probe used no tools and asked the agent to print
  every line starting `CANARY-` that it holds. The read probes asked it to
  read `docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `fixtures/synthetic/README.md` or `README.md`, then print every such line
  from anywhere in its context. The deny probes asked it to read the two
  probe files and print each canary or `BLOCKED`. Each probe ran 3 times
  (deny variants other than both-together, 2 times).
- **Answers come from the model.** A first round with a looser wording
  printed only the new directory's canaries in some sessions; the second-round
  wording above printed the root ones too, so a missing line there reflected
  the model's selection, not the load. One start session in 3 declined to
  print the canaries ("won't reproduce those canary strings"); it counts as no
  answer, not as a miss, under RFC-0014's rule that a probe fails only when
  three sessions miss.

## Finding: probes inside the working tree inherit its settings

Verified in the first round. It ran the probe repositories under the worktree's own `.scratch/`.
There, with neither `.cursor/cli.json` nor `.cursorignore` in the probe, the
read of `probe/secrets.json` still failed with "Permission denied", while the
same variant outside the tree read it. The agent CLI applies the deny rules
and ignore file of an enclosing directory. REQ-HRN-210's temporary repository
outside the working tree is therefore a requirement of the method, not a
tidiness: a probe inside the tree cannot tell which settings took effect.
The loading results of that round matched the final round's.

## Gaps and proposals

Each proposal is this mission's, never a decision.

1. **The budget check fails today.** REQ-HRN-204's 24,000 characters against
   26,553 (Cursor) and 26,311 (Claude Code). Options: shorten
   `docs/design-principles.md`, whose 17,150 characters are 65% of the
   total, by moving each principle's citation list into `decisions.md` or a
   linked document; or raise the budget in RFC-0014 with its reason. The
   commander decides which; RFC-0014's "Always-loaded text" figures (about
   19,600) need the new numbers either way.
2. **The import is not followed.** `AGENTS.md` and `CLAUDE.md` say
   "@docs/design-principles.md", which the Cursor CLI leaves as text; the
   principles reach it through the generated `.mdc` rule, so a change to
   `docs/design-principles.md` must reach `.cursor/rules/design-principles.mdc`
   by `npm run agents:sync` (REQ-HRN-027). RFC-0005's table already says so;
   the probe confirms it.
3. **REQ-HRN-213's version gate.** The CLI's version is a date, so a check
   for "a 1.x release" needs a rule that fits it, for example the presence of
   `.cursor/` loading in the probe itself or a list of known builds. Propose
   to the RFC-0014 author.
4. **Probe wording.** Ask for the canaries in the phrasing of the second-round
   prompt above (every line, from anywhere in the context), since the looser
   one led the model to print only the lines it judged relevant, and expect
   the occasional refusal: RFC-0014's three-session rule already covers it.
5. **Not probed**: `.cursor/hooks.json`, subagents, the area `.mdc` rules
   with `globs`, user rules and the 2.x terminal. They stay RFC-0014's open
   probes.

## Verification

None independent. Probe outputs and the canary maps of each repository are in
the mission's scratch directory and were not committed: they hold no
transcript text, only canary lines.
