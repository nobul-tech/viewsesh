---
description: Agent harness rules, hooks, subagents, attestation, and evaluations.
paths:
  - "agents/**"
  - ".claude/**"
  - ".cursor/**"
  - ".grok/**"
  - ".agents/**"
  - ".codex/**"
  - ".opencode/**"
  - "opencode.jsonc"
  - "tools/agent-hooks/**"
  - "tools/agent-sync/**"
  - "tools/agent-gates/**"
  - "tools/md-lint/**"
  - "tools/harness-eval/**"
rfcs:
  - "rfcs/0005-agent-harness.md"
  - "rfcs/0007-agent-attestation.md#Requirements"
  - "rfcs/0014-harness-evaluation.md#Requirements"
  - "rfcs/0015-agentic-development.md#Requirements"
  - "rfcs/0016-change-delivery-lifecycle.md#Requirements"
  - "rfcs/0017-harness-engineering.md"
  - "rfcs/0023-harness-codex.md#Requirements"
  - "rfcs/0042-hook-issue-preflight.md#Requirements"
decisions: ["D7141-016", "D7141-019", "D7141-020", "D7141-021", "D7141-023", "D7141-048", "D7141-064", "D7141-065", "D7141-125", "D7141-138", "D7141-152", "D7141-157", "D40ff-001", "D40ff-003", "D40ff-005", "D40ff-008", "D40ff-010", "D717a-002", "D717a-003", "D717a-005", "D717a-006", "D717a-018", "D717a-019", "D65ce-007", "D65ce-008", "D65ce-021", "D2882-001", "D2882-024", "D2882-025", "D2882-028", "D2882-029", "D2432-003", "D2432-004", "D2432-005", "D2432-006", "D2432-007", "D2432-008", "D2432-009", "D2432-010", "Df9cf-038", "Df9cf-041", "Df9cf-043", "Df9cf-051", "Df9cf-058", "Df9cf-059", "Df9cf-062", "D8326-003", "D8326-004", "D8326-008", "D8326-024", "D8efc-003", "D8efc-004", "D2ffd-002", "D2ffd-006", "D1062-001", "D1062-004", "D1062-005", "D2f16-048"]
principles: ["P14", "P16", "P17", "P18", "P19", "P20", "P21", "P22", "P23", "P24", "P25"]
read-first: []
invariants:
  - id: HRN-1
    rule: "Edit generated Claude Code, Cursor, Antigravity, Codex, and OpenCode artifacts through agents/ and regenerate with npm run agents:sync."
    check: REQ-HRN-006
  - id: HRN-2
    rule: "Keep raw hook input, email addresses, and home paths out of every hook log and attestation output."
    check: REQ-HRN-044
  - id: HRN-3
    rule: "Fail closed on internal errors in corpus-guard and Antigravity credential-guard, returning exit-0 JSON deny under --via agy."
    check: REQ-HRN-274
  - id: HRN-4
    rule: "Maintain first-class parity across Claude Code, Cursor, Antigravity, Codex, and OpenCode for rules, hooks, subagents, credential denies, and allow intent."
    check: REQ-HRN-080
  - id: HRN-5
    rule: "Write every agent-facing instruction in plain, positive prose without uppercase booster words or negated openings."
    check: REQ-HRN-067
---

# Agent harness

Read `rfcs/0005-agent-harness.md`,
`rfcs/0007-agent-attestation.md#Requirements`,
`rfcs/0014-harness-evaluation.md#Requirements`,
`rfcs/0015-agentic-development.md#Requirements`,
`rfcs/0016-change-delivery-lifecycle.md#Requirements`, and
`rfcs/0042-hook-issue-preflight.md#Requirements` (`D1062-004`) before editing
harness sources or tools. Check principles `P14` and `P16` to `P25` plus
decisions `D40ff-001`, `005`, `008`, `010`, `D717a-002`, `003`, `005`, `006`,
`018`, `019`, `D65ce-007`, `008`, `021`, `D2882-001`, `D2432-003` to
`010`, `Df9cf-038`, `041`, `043`, `051`, `058`, `059`, `062`, `D8326-003`,
`004`, `008`, `024`, `D8efc-003`, `004`, `D2ffd-002`, `006`, `D1062-001`,
`004`, `005`, and `D2f16-048`.

For Codex changes, read `Proposed` `rfcs/0017-harness-engineering.md` and
`rfcs/0023-harness-codex.md`. Keep CLI fixture observations, hosted trials, and
Desktop evidence separate in the harness matrix.

At every level, start each new delegate's assignment and sidebar title with the
mission number and descriptive name from its brief (`D2882-028`). For example,
use `2882-93 — Desktop evidence and mission titles`. Where `task_name` accepts
only a restricted identifier, join the session prefix, mission number, and
descriptive words with underscores, as in
`2882_93_desktop_evidence_and_mission_titles`. Keep the role separate. Check
the displayed title where possible and correct a mismatch using the harness
title control. If that control or the display is unavailable, report the name
supplied and what remains unverified. Keep the original mission identity when
resuming work. Pass this rule to each delegate.

Prioritize compaction hooks that preserve context fidelity across all supported
harnesses (`D2882-029`). Check for missing instructions after compaction and
reopen the required sources before resuming work. Keep legacy static
`agents/rules/` routes active until every consumer migrates to `area-context`
(`Proposed` `RFC-0025`) and surface qualification passes (`D2432-008`,
`Df9cf-041`, `Df9cf-059`). Generate native `hook-writer` definitions across
Claude Code, Cursor, Antigravity, and Codex (`REQ-HRN-174`, `Df9cf-038`,
`Df9cf-062`). Sync `issue-writer` (`REQ-ISS-018`, including the
`opencode.jsonc` instructions baseline) and wire `issue-preflight`
(`REQ-HOK-600` to `610`) directly in `enforce` mode on verified surfaces
(`D8efc-003`, `D2ffd-006`, `D1062-004`). Record multi-session progress and
handoffs in `docs/progress.md` Entry 0, GitHub issues, and `docs/plans/` rather
than retired `.aitools/channel/handoffs/` (`D8326-008`).

- `HRN-1` (`REQ-HRN-006`): Author rules, profiles, skills, and prompts once in
  `agents/`, sync `.claude/`, `.cursor/`, `.grok/`, `.agents/`, `.codex/`, and
  `.opencode/` with `npm run agents:sync`, compile governance indexes with
  `npm run governance:sync`, and verify references with `npm run check:refs`
  and `npm run audit:refs`.
- `HRN-2` (`REQ-HRN-044`): Strip raw payloads, emails, and home paths from hook
  logs and `REQ-HRN-024` attestations across all supported harnesses.
- `HRN-3` (`REQ-HRN-274`): Fail closed on internal errors in `corpus-guard`
  (`REQ-HRN-012`) and Antigravity `credential-guard`, printing an exit-0 JSON
  deny under `--via agy`.
- `HRN-4` (`REQ-HRN-080`): Preserve credential-read denies (`REQ-SEC-155`,
  `164`) and uniform allow intent across Claude Code, Cursor, Antigravity,
  Codex, and OpenCode (`opencode.jsonc` baseline in `#425`, plugin in `#431`),
  keeping GitHub MCP pull-request (`REQ-DLV-022`) and
  `create_issue`/`update_issue` denies (`REQ-HOK-606`).
- `HRN-5` (`REQ-HRN-067`): Run `npm run lint:instructions` and keep
  always-loaded context within the 36,000-character budget (`REQ-HRN-289`).
