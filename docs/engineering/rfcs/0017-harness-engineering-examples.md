# RFC-0017 Examples: Harness and hook engineering standards

- Supplement to: [RFC-0017](../../../rfcs/0017-harness-engineering.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0017)

Worked JSON fixtures separated from RFC-0017 (`EX-0017-01` through `EX-0017-03`).

## EX-0017-01

Schema version 1 shape for `agents/harnesses/<harness>.json` with placeholder
values.

```json
{
  "schemaVersion": 1,
  "harness": "<models.json key>",
  "name": "<product and command name, D7141-036>",
  "rfc": "rfcs/<NNNN>-harness-<slug>.md",
  "versionLine": "<supported line, such as 2.x>",
  "verifiedVersion": "<version the cells were verified on>",
  "artifacts": {
    "instructions": {
      "delivery": "<how the harness loads the files>",
      "enforcement": "advises",
      "verifiedVersion": "<version>",
      "probe": "<REQ ID of the live probe>",
      "source": "AGENTS.md",
      "artifact": "AGENTS.md",
      "requirement": "REQ-HRN-001",
      "test": "tools/agent-sync/test/sync.test.ts",
      "failure": "<recovery action on failure>"
    },
    "hooks": {
      "delivery": "<what the harness wires, if anything>",
      "enforcement": "absent",
      "gap": "<what the harness misses>",
      "compensatingControl": "<what covers it, with its REQ IDs>",
      "target": "v0.1",
      "retest": "<condition that triggers retest>"
    }
  },
  "qualification": {
    "<surface>": {
      "build": "<verified build string>",
      "os": "<darwin|linux|win32>",
      "arch": "<arm64|x64>",
      "status": "pending",
      "owner": "<owner role>",
      "evidence": "docs/research/<evidence-file>.md",
      "results": {
        "art:<category>:<slug>": {
          "state": "pending",
          "requirement": "REQ-<AREA>-<NNN>",
          "stages": []
        }
      }
    }
  },
  "evaluationLaunch": {
    "when": ["<trigger or schedule>"],
    "where": "<CI job, or the maintainer's Mac under harness:scheduled>",
    "command": "<executable>",
    "args": ["-p", "<prompt>", "--model", "<model>"],
    "environment": {
      "set": {},
      "unset": [],
      "launchAgent": "<the LaunchAgent environment it runs under>"
    },
    "signIn": "<sign-in kind and its guard>",
    "model": "<the models.json model>",
    "allowList": "<how the per-probe allow list is passed>",
    "allowListOnCommandLine": false,
    "timeouts": "<per-session and per-run limits, and the action on expiry>",
    "outputFormat": "<the stream the runner parses>",
    "workingDirectory": "<the temporary repository and its object format>",
    "isolationGap": "<optional: user-scope state a run cannot keep out yet, controls and retest>"
  }
}
```

## EX-0017-02

Worked `agents/harness-artifacts.json` example showing `camelCase` keys,
`art:<category>:<slug>` IDs and `inventoryRefs` joining to
`docs/engineering/repo-inventory.json`.

```json
{
  "schemaVersion": 1,
  "artifacts": [
    {
      "id": "art:hooks:required-context",
      "category": "hooks",
      "rfc": "rfcs/0024-hook-required-context.md",
      "requirements": ["REQ-HOK-001"],
      "inventoryRefs": [
        { "path": "tools/agent-hooks/src/required-context/index.ts", "role": "canonical-source" },
        { "path": "tools/agent-hooks/src/required-context/hook.json", "role": "config" },
        { "path": "tools/agent-hooks/src/required-context/instructions.md", "role": "instructions" },
        { "path": "tools/agent-hooks/src/required-context/context/repository.json", "role": "data" },
        { "path": "tools/agent-hooks/src/shims/required-context-cc.ts", "role": "shim" },
        {
          "path": ".claude/settings.json",
          "role": "registration",
          "member": { "kind": "hook-binding", "event": "SessionStart", "matcher": "*" }
        }
      ]
    }
  ]
}
```

## EX-0017-03

Worked `agents/requirement-checks.json` example separating fallback `checks`
from supplementary `obligations`.

```json
{
  "schemaVersion": 1,
  "scope": ["0005", "0007", "0014", "0015", "0017", "0018", "0019", "0020", "0023"],
  "checks": [
    {
      "id": "REQ-<AREA>-<NNN>",
      "kind": "ci",
      "ref": ".github/workflows/<workflow>.yml#<job>",
      "reason": "<why a test named with the ID cannot prove it yet>"
    }
  ],
  "obligations": [
    {
      "id": "REQ-HEN-010",
      "kind": "release-gate",
      "ref": "RFC-0014 REQ-HRN-208",
      "reason": "Release review verifies scope holds every Accepted RFC before v0.1."
    }
  ]
}
```
