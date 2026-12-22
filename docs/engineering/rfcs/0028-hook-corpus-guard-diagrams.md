# RFC-0028 diagrams

- Status: Informative diagrams for
  [RFC-0028](../../../rfcs/0028-hook-corpus-guard.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-003-corpus-tdd-hooks for M8326-005-hook-specifications
  (Antigravity), adopting `D8326-004`

ASCII execution and defense-in-depth figures separated from `RFC-0028`
(`FIG-0028-01` and `FIG-0028-02`).

## FIG-0028-01

Pre-write hook scanning, alias validation, hidden Unicode checks, pre-emission
validation and fail-closed decision flow for `corpus-guard`
(`REQ-HOK-200`–`208`).

```text
  Pre-write tool event (Write / Edit / MultiEdit / write_file / patch)
                                  |
                                  v
        +----------------+--------+--------+----------------+
        |                |                 |                |
 corpus-guard-cc  corpus-guard-ag   corpus-guard-cu  corpus-guard-cd
        |                |                 |                |
        +----------------+--------+--------+----------------+
                                  | --harness <id> + raw stdin JSON
                                  v
                     Shared corpus-guard command
                                  |
                      [ -cc & cursor_version? ] --yes--> exit 0 (empty stdout)
                                  | no
                                  v
          Parse JSON & check path aliases (Path / filePath /
          file_path / path) + patch headers (#355)
                                  |
            [ invalid JSON / missing or conflicting path /
              malformed patch header / internal error? ]
                                  |
                                  +--yes--> Fail closed deny
                                  |         (-ag/-cd: exit 0 JSON;
                                  |          -cc/-cu: exit 2 JSON)
                                  | no
                                  v
       Resolve each target against repo root & linked worktrees
                                  |
            [ all targets outside repo & linked worktrees,
              with no explicit opt-in policy (D8326-015)? ]
                                  |
                                  +--yes (#355)--> allow (exit 0)
                                  | no
                                  v
           Run hook scanners (read-only on incoming content):
             1. G1: real-data dir / banned transcript or DB ext
             2. G3/G4: unmarked harness record shape (line & block)
             3. G2/G3: fixtures/synthetic/**/*.jsonl marker & MANIFEST.json
             4. #213: hidden bidi / directional / zero-width chars
                (outside generated fixtures in MANIFEST.json)
                                  |
            +---------------------+---------------------+
            | clean (0 findings)                        | >= 1 finding
            v                                           v
     Pre-emission check                        Sanitize finding:
     (empty; -cd: {})                          file:line, rule, sha256:12,
            |                                  byte offset (zero matched text)
            v                                           |
     Emit compliance log                                v
     Exit 0 (allow)                            Pre-emission validation
                                               (RFC-0017 FIG-0017-11)
                                                        |
                                                        v
                                               Emit compliance log
                                                        |
                                             +----------+----------+
                                             | -ag / -cd           | -cc / -cu
                                             v                     v
                                       Exit 0 + native       Exit 2 + native
                                       deny JSON             deny JSON & stderr
                                       (-ag: empty stderr)
```

## FIG-0028-02

Layered corpus protection combining agent pre-write hooks with independent Git
and pull-request CI enforcement (`REQ-HOK-209`, `REQ-HOK-211`).

```text
  Layer 1: Agent pre-write hook (fast feedback before disk write)
    corpus-guard-{cc,ag,cu,cd} -> corpus-guard --harness <id>
    Checks: G1, G2/G3 (MANIFEST.json & marker), G4, #213 hidden Unicode
    Failure mode: fail closed (deny write)
                       |
                       v
  Layer 2: Git pre-commit hook (lefthook)
    corpus-guard --staged
    Checks: G1-G9, .guard-allow, MANIFEST.json, #213 hidden Unicode
    Failure mode: exit 1 (findings) / exit 3 (internal error)
                       |
                       v
  Layer 3: Git pre-push hook (lefthook)
    corpus-guard --pre-push [remote]
    Checks: every outgoing commit blob across G1-G9 & #213
    Failure mode: blocks push on findings or internal error
                       |
                       v
  Layer 4: Pull-request & main CI (independent of local hooks)
    corpus-guard --range <base>..<head>  /  --tree [--ref <rev>]
    Checks: every PR commit or revision tree across G1-G9 & #213
    Failure mode: fails required CI status check
```
