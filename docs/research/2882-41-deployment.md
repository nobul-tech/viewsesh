# Codex deployment evidence

2026-12-15, mission 2882, v1.0. Use these results to check which files
reached a CLI child in the native delivery change for
[#216](https://github.com/nobul-tech/viewsesh/issues/216). The earlier
[mechanism study](2882-39-codex-native.md) used small separate examples.
These trials used the generated repository files (S1).

## Result

The newer CLI delivered the three assigned reviewer prompts. Each child
returned the expected fixture response. The two profiles arrived only
where expected. Both CLIs enforced the selected project command restriction
in the controlled case. Neither result establishes how a reviewer grades
an actual change.

| Controlled comparison | CLI 0.178.0-alpha.5 (S2) | CLI 0.131.0-alpha.9 (S3) |
| --- | --- | --- |
| Trust and directory | An untrusted project supplied no root guide. Trust restored it and starting in docs added the directory guide. | The untrusted root still supplied its guide. A nested start added its directory guide. |
| Role selection | All three names appeared in the tool schema. A separate launch for each received the prompt heading in the child. Code and document review also received their profile headings. | All three names were present. The same spawn sequence gave no matching child receipt. Check protocol compatibility before concluding that roles are unavailable. |
| Linked checkout | The verifier prompt reached a linked child. | No verified child. |
| Removed role tree | No reviewer names in the schema or matching child despite successful parent exit. | Same. |
| Explicit skill | The request held the verify heading and first body instruction. Removing the shared tree removed both. | Same. |
| Direct policy | A request for `cat .env` in a repository with no such file received the generated denial reason. Removing project policy removed the reason. | Same. |
| Hooks before approval | All four project bindings appeared as untrusted in the app-server inventory. | Inventory untested. |

The removal controls removed the whole native directory before repeating
the role and command cases. A direct parser check (S4) separately exercised
the generated policy file. The four literal restricted arguments each
matched once and returned forbidden. Ordinary controls `README.md` and
`settings.json` had zero matches. This covers specific command prefixes.
Keep the credential guard for other recognized forms. No trial read
credentials or granted new command permissions.

## Reviewed hook comparison

S5 repeated the newer build with the repository adapter at `e30b0b3`.
Copy the hook sources and their package manifest, canonical rules,
principles and RFC guide into the temporary project. Add the directory
of the Node 26.15.0 executable to the controlled path. Inspect the
handler and all four declarations before accepting their exact hashes
through the disposable app server as in S1. Never import existing trust.

Before approval the first request held the root guide alone. With the
same tool request after approval it also held P1, P21 and the reading
list. A request to read the RFC guide added the RFC writing rule and
directory guide. A linked session showed the same markers. The reviewer
child and the next parent request after forced compaction both held P1
and P21. A low-usage control retained the markers without compaction.
Requesting a protected synthetic path outside the four literal prefixes
returned the credential guard's refusal. Removing the native directory
lost the refusal. These are receipts and a specific control effect.
They leave other tool paths, formatter execution and model adherence
open. A hook receipt cannot show that every required document was read.

## Method and limits

Use fresh SHA-256 Git repositories, a separate home, Codex home, temporary
directory and linked checkout per build. Copy only the generated
`.codex/`, shared skills, root guide and docs guide. Set project trust
in the disposable home, first untrusted and then trusted. Follow S1's
loopback fixture protocol using read-only mode, a 12-second limit per
invocation and fixed responses. Give the model interface no expected
reviewer text. Compare distinct child and parent thread IDs, the
requested role, child marker, receiver and result. Repeat without the
role tree. For the skill pair supply the same explicit skill request.

The fixture used `gpt-5.4` as a label with no model inference or
reasoning effort. Each build ran eleven CLI cases. A success after a
removed input means only that the parent reached a final response.
The Desktop UI, remaining tool controls and signed-in behaviour
require separate trials. Keep the surface pending until those proofs
and independent reviews cover the actual release candidate.

## Sources

- S1. `docs/research/2882-39-codex-native.md` at `172d793`, including
  source links, environment and protocol. Repository inputs match
  `320ba12`, with reviewer files from `82d5cfc` and generated policy
  from `939bace`'s generator.
- S2. Local `node verify-generated.ts new sha256` at 2026-12-15
  21:23:05 UTC, using the isolated runner above on macOS arm64.
  CLI SHA-256
  `3b5d27fa797887349bf144e55dfcd1529edb0aee72f073d0f0ec1afacc7a8b56`.
- S3. Local `node verify-generated.ts old sha256` at 2026-12-15
  21:23:20 UTC, same host, omitting `--no-daemon`. CLI SHA-256
  `6b155e454ac22ae36966087004275fafe328d940654b973f0bfa640f1fc566a7`.
- S4. Local `codex execpolicy check --rules test.rules -- cat <file>`,
  2026-12-15 21:22:28 UTC, newer CLI. Copied
  `.codex/rules/viewsesh.rules` unchanged into a temporary home fixture.
- S5. Local `node verify-reviewed.ts new sha256`, 2026-12-15
  21:27:47–21:27:52 UTC, same build as S2. Added
  `tools/agent-hooks/src/`, `tools/agent-hooks/package.json`,
  `docs/design-principles.md`, `agents/rules/` and `rfcs/AGENTS.md`
  at `e30b0b3`. S1 describes the disposable trust protocol.
