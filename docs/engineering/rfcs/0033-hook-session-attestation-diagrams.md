# RFC-0033 diagrams

- Status: Informative diagrams for
  [RFC-0033](../../../rfcs/0033-hook-session-attestation.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-005-decision-attest-hooks for
  M8326-005-hook-specifications (Antigravity), adopting `D8326-004`

ASCII execution, probe-boundary and identity-isolation figures separated from
RFC-0033 (`FIG-0033-01` and `FIG-0033-02`).

## FIG-0033-01

Session attestation capture and write-free `--probe` boundary flow
(`REQ-HOK-450`–`457`), showing strict lowercase RFC 9562 UUID validation
(`#177`, `D65ce-051`), stripped `GIT_*` resolution and explicit sanitized
diagnostics on failed writes.

```text
  Native SessionStart event (Claude / Antigravity / Cursor / Codex)
        |
        v
  Shim: session-attestation-{cc,ag,cu,cd}.ts (--harness <id> [--probe])
        |
        v
  Parse stdin JSON & check duplicate suppression (REQ-HRN-025)
        |-- malformed JSON --> exit 0, empty stdout, sanitized stderr
        |-- suppressed ------> exit 0, empty stdout
        v
  Extract & sanitize fields (strip emails, home paths, internal IDs;
  drop "auto" model; extract effort suffix while keeping full slug)
        |
        v
  Validate session_id: lowercase RFC 9562 UUID & first group != 00000000
        |-- rejected --------> if --probe: stdout probe rejection JSON
        |                      if live:    exit 0, sanitized stderr (--probe)
        |                      (ZERO files written)
        v
  Branch on invocation mode
        |
        +-- [--probe] -------> Pre-emission validate (FIG-0017-11)
        |                      --> stdout probe JSON (exit 0, ZERO writes)
        |
        +-- [live] ----------> git rev-parse --git-common-dir (GIT_* stripped)
                                     |
                                     v
                               Atomic write:
                               <git-common-dir>/agent-attestation/<UUID>.json
                                     |-- write error --> exit 0, sanitized
                                     |                   stderr + recovery
                                     v
                               exit 0, empty stdout + compliance log
```

## FIG-0033-02

Parent versus child session identity isolation (`REQ-HOK-454`) and clean
handoff boundary between `RFC-0033` session capture, `REQ-HRN-306`/`307` leak
checks and `#161` `commit-msg` trailer assembly (`REQ-HOK-458`).

```text
  Parent session starts                Child subagent starts
  (id = P-UUID, root = "")             (id = C-UUID, root = P-UUID)
         |                                      |
         v                                      v
  RFC-0033 session-attestation         RFC-0033 session-attestation
         |                                      |
         v                                      v
  <git-common-dir>/agent-attestation/  <git-common-dir>/agent-attestation/
    <P-UUID>.json                        <C-UUID>.json
    {                                    {
      "session_id": "<P-UUID>",            "session_id": "<C-UUID>",
      "role": "session",                   "root_session_id": "<P-UUID>",
      "model": "..."                       "role": "subagent",
    }                                      "model": "..."
         |                               }
         | (parent file untouched by child)     |
         +------------------+-------------------+
                            |
         +------------------+------------------+
         |                                     |
         v                                     v
  npm run check:leaks -- --after       Git commit-msg hook (#161, RFC-0007)
  (REQ-HRN-306 / REQ-HRN-307)          (separate responsibility, REQ-HOK-458)
    - Enforces lowercase <UUID>.json     - Reads committing actor's own file
    - Rejects 00000000-... & non-UUID    - Merges VIEWSESH_AGENT_* under self
    - Reports >30d files as info only    - Writes Assisted-by / Agent-Session /
                                           Agent-Attestation trailers
```
