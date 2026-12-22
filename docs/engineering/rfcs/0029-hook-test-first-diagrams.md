# RFC-0029 diagrams

- Status: Informative diagrams for
  [RFC-0029](../../../rfcs/0029-hook-test-first.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-003-corpus-tdd-hooks for M8326-005-hook-specifications
  (Antigravity), adopting `D8326-004`

ASCII repository-identity and enforcement decision figures separated from
`RFC-0029` (`FIG-0029-01` and `FIG-0029-02`).

## FIG-0029-01

Repository identity resolution (`git-common-dir` canonicalization plus
`dev`/`ino` equality) and merge-base `agents/gate-modes.json` mode lookup for
`test-first` (`REQ-HOK-252`–`254`).

```text
  Pre-tool event (file / shell / unknown non-read)
                         |
                         v
    Extract target under (packages|apps|tools)/<ws>/src/
    and resolve target checkout root (worktree or main)
                         |
            [ no source target? ] --yes--> exit 0 (allow)
                         | no
                         v
    Resolve git common dir (cleanGitEnv, realpathSync.native):
      ca = gitCommonDir(sessionBase)
      cb = gitCommonDir(targetRoot)
                         |
        +----------------+----------------+
        | ca or cb null                   | both non-null
        v                                 v
  Ambiguous identity (#283)        Compare sameCommonDir(ca, cb):
  Emit sanitized diagnostic        - win32: case/slash-normalized
  Leave foreign .git untouched     - fallback: stat dev + ino (8.3)
  Exit 0 (separate from #284/#285)        |
                          +---------------+---------------+
                          | different                     | same
                          v                               v
                  Verified foreign repo           Same repository
                  (#284 / #285, D65ce-071,        (incl. linked worktrees)
                   D8326-015)                             |
                  Emit 1 sanitized stderr                 v
                  warning; skip decision        git merge-base HEAD origin/main
                  & test-first.jsonl log                  |
                          |                               v
                          v                     git show <base>:agents/gate-modes.json
                Exit 0 (empty; -cd: {})                   |
                                          +---------------+---------------+
                                          | test-first == "enforce"       | absent/other
                                          v                               v
                                    mode = enforce                  mode = observe
```

## FIG-0029-02

`test-first` enforcement, workspace `REQ-*` test detection, `.test-first-bypass`
matching, worktree-local `test-first.jsonl` logging and `npm run verify`
reporting (`REQ-HOK-251`, `REQ-HOK-255`–`260`).

```text
  In-scope source write (same repository, mode resolved)
                         |
            [ tool recognized as file or shell write? ]
                         |
            +------------+------------+
            | no (unknown non-read)   | yes
            v                         v
  Sanitize tool name           Scan <workspace>/test/*.{test,spec}.*
  Log decision: unknown-tool   (branch commits, index, working tree)
  Exit 0 (allow, #224)         for test/it/describe("REQ-...")
                                      |
                         +------------+------------+
                         | found                   | missing
                         v                         v
                 Test-backed allow         Check .test-first-bypass
                 Append 1 REQ-HRN-064      (<path-glob> -- <reason>)
                 line (D8326-015, #375)            |
                         |            +------------+------------+
                         v            | matched with reason     | no match
                      Exit 0          v                         v
                              Append bypass line       Determine decision:
                              to test-first.jsonl      observe -> allow
                              Exit 0 (allow)           enforce -> deny
                                                                |
                                                                v
                                                       Append JSONL line to
                                                       <git-dir>/viewsesh/
                                                       test-first.jsonl
                                                                |
                                       [ log write error? ] ----+
                                         | yes (in enforce)     | ok
                                         v                      v
                                  Preserve denial +      [ mode == enforce? ]
                                  sanitized stderr        | yes       | no
                                         |                v           v
                                         +-------> Pre-emission    Exit 0
                                                   validation      (allow)
                                                   (-ag/-cd: exit 0 JSON;
                                                    -cc/-cu: exit 2 JSON)

  PR preparation:
    npm run verify (planned, F-HRN-060)
      --> reads <git-dir>/viewsesh/test-first.jsonl
      --> prints current-branch unbacked observe & bypass
          entries for PR body "Test changes" (REQ-HOK-257)
```
