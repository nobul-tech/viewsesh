# RFC-0032 diagrams

- Status: Informative diagrams for
  [RFC-0032](../../../rfcs/0032-hook-decision-consistency.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-005-decision-attest-hooks for
  M8326-005-hook-specifications (Antigravity), adopting `D8326-004`

ASCII execution and decision figures separated from RFC-0032 (`FIG-0032-01`).

## FIG-0032-01

Bidirectional `docs/decisions.md` and `docs/design-principles.md` reminder flow
(`REQ-HOK-400`–`406`), showing alias normalization (`#355`), failed-write
filtering, pre-emission validation (`RFC-0017 REQ-HEN-018`) and concurrent
independence from `format-on-edit` (`RFC-0030`) and `lint-on-edit`
(`RFC-0031`).

```text
  Native post-edit event (Claude / Antigravity / Cursor / Codex)
        |                                  |
        | (concurrent, order-independent)  +--> RFC-0030 format-on-edit
        |                                  +--> RFC-0031 lint-on-edit
        v
  Shim: decision-consistency-{cc,ag,cu,cd}.ts (--harness <id>)
        |
        v
  Parse stdin JSON & check duplicate suppression (REQ-HRN-025)
        |-- malformed JSON --> exit 0, empty stdout, sanitized stderr
        |-- suppressed ------> exit 0, empty stdout
        v
  Check write success & extract path alias (#355)
  (filePath | file_path | path | Path)
        |-- failed write or empty path --> exit 0, empty stdout
        v
  Resolve worktree/repo root & normalize to POSIX relPath
        |-- outside repo or other file --> exit 0, empty stdout
        |
        +-- relPath == "docs/decisions.md"
        |       --> reminder: check docs/design-principles.md (P20)
        |
        +-- relPath == "docs/design-principles.md"
                --> reminder: check docs/decisions.md (P20)
        |
        v
  Pre-emission validation (RFC-0017 FIG-0017-11)
        |-- invalid/truncated --> withhold stdout, log failure
        v
  Emit native advisory JSON (exit 0) + sanitized compliance log
    Claude Code : hookSpecificOutput.additionalContext
    Cursor      : additional_context
    Antigravity : overwriteResult (original result + reminder)
    Codex       : native advisory or declared gap (RFC-0023)
```
