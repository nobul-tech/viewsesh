# RFC-0017 diagrams

- Status: Informative diagrams for
  [RFC-0017](../../../rfcs/0017-harness-engineering.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mae92-021-d8326-004-0017 for M8326-004-shared-harness
  (Antigravity), adopting `D8326-004`

ASCII architecture and flow figures separated from RFC-0017 (`FIG-0017-01`
through `FIG-0017-12`).

## FIG-0017-01

Eighteen-section outline of the expanded harness and hook engineering standard.
Section order stays independent of runtime hook execution order.

```text
RFC-0017
Harness and hook engineering standards

  1. Engineering boundaries
  2. Supported harness lifecycle
  3. Harness RFC template
  4. Hook lifecycle
  5. Hook RFC template
  6. Artifact categories
  7. Canonical sources and generation
  8. Hook commands and shims
  9. Input and output conventions
 10. Matching and registration
 11. Shared libraries
 12. Logging and compliance
 13. Verification and qualification
 14. Coverage matrices
 15. Installation and activation
 16. Maintenance and compatibility
 17. Migration and retirement
 18. Failure actions
```

## FIG-0017-02

Four specification layers dividing harness and hook responsibilities
(`D65ce-007`, `D2432-006`, `Df9cf-039`).

```text
RFC-0005
Shared harness requirements
    |
    +-- Agent guidance
    +-- Canonical sources
    +-- Skills
    +-- Profiles
    +-- Prompts
    +-- Agents
    +-- Shared harness responsibilities

RFC-0017
Harness engineering standards
    |
    +-- Harness engineering lifecycle
    +-- Harness RFC template
    +-- Shared hook engineering requirements
    +-- Hook engineering lifecycle
    +-- Hook RFC template
    +-- Artifact qualification
    +-- Coverage and compliance

Individual harness RFCs
    |
    +-- Claude Code
    +-- Cursor
    +-- Antigravity
    +-- Codex

Individual hook RFCs
    |
    +-- required-context
    +-- dependency-check
    +-- credential-guard
    +-- corpus-guard
    +-- test-first
    +-- format-on-edit
    +-- Others
```

## FIG-0017-03

Dedicated hook-writer role relationships (`Df9cf-038`), coordinating skill,
context profile, saved prompt and generated native agent definitions across all
four supported harnesses.

```text
  Hook-writer skill
  How to perform the work
           |
  Hook-writer profile
  What context is required
           |
  Hook-writer prompt
  What the role must accomplish
           |
           v
     npm run agents:sync
           |
     +-----+-----+-----+
     |     |     |     |
    CC    AG    CU    CD
     |     |     |     |
  Native agent definitions
           |
           v
  Mission-specific assignment
           |
           v
  Running hook-writer agent
```

## FIG-0017-04

Full hook RFC template outline (`rfcs/NNNN-hook-<name>.md`) satisfying
[RFC-0000](../../../rfcs/0000-rfc-process.md) and the eleven elements of
`Df9cf-055`.

```text
# RFC-NNNN: Hook — <name>

Status
Created
Authors
Versions
Supersedes
Superseded by

## Summary

## Motivation
    Intent
    Problem and evidence
    Use case
    Scope and exclusions

## Requirements
    Requirement IDs
    EARS statements
    Proof tags

## Design
    Hook identity and ownership
    Target version
    Architecture
    ASCII execution and decision diagrams
    Events and matching conditions
    Input and output schemas
    Command language and runtime
    State and persistence
    Acceptable behaviour
    Failure behaviour and recovery
    Performance and context budgets
    Logging and compliance

    Harness integrations
        Claude Code
        Antigravity
        Cursor
        Codex

    Platform compatibility
    Dependencies and interactions
    Deployment and activation
    Rollback and retirement

## Alternatives

## Security and privacy

## Test plan
    Deterministic tests
    Negative controls
    Property tests
    Integration tests
    Native environment tests
    Behavioural evaluations
    Performance tests
    Compliance verification
    Regression tests

## Unresolved questions

## Sources
```

## FIG-0017-05

Explicit subtypes for the `data` and `tools` artifact categories (`Df9cf-043`).

```text
data
    reading-list
    hook-instructions
    area-guidance
    hook-configuration
    schema
    registry

tools
    command
    shared-library
    transcript-reader
    validator
    generator
```

## FIG-0017-06

Illustrative layout of the consolidated `tools/agent-hooks/` workspace holding
hook commands, hook-local data, shared libraries, schemas, shims and test tiers
(`D2432-006`, `Df9cf-041`).

```text
tools/
    agent-hooks/
        package.json

        src/
            required-context/
                index.ts
                hook.json
                instructions.md
                context/
                    repository.json

            area-context/
                index.ts
                hook.json
                instructions.md
                context/
                    build.json
                    build.md
                    harness.json
                    harness.md
                    provenance.json
                    provenance.md
                    ...

            dependency-check/
                index.ts
                hook.json
                context/
                    dependencies.json

            credential-guard/
                index.ts
                hook.json

            corpus-guard/
                index.ts
                hook.json

            test-first/
                index.ts
                hook.json

            shared/
                input.ts
                output.ts
                logging.ts
                diagnostics.ts
                matching.ts
                paths.ts
                context.ts

            schemas/
                hook.schema.json
                reading-list.schema.json
                area-context.schema.json

            shims/
                required-context-cc.ts
                required-context-ag.ts
                required-context-cu.ts
                required-context-cd.ts

        test/
            required-context.test.ts
            area-context.test.ts
            dependency-check.test.ts

            integration/
            conformance/
            e2e/
```

## FIG-0017-07

Four thin generated per-harness shims (`-cc`, `-ag`, `-cu`, `-cd`) delegating
to one shared hook command (`D2432-006`, `Df9cf-056`).

```text
required-context-cc  ---+
required-context-ag  ---+
required-context-cu  ---+---> required-context
required-context-cd  ---+
```

## FIG-0017-08

Four-shim naming convention applied to `dependency-check` (`D2432-006`,
`Df9cf-042`).

```text
dependency-check-cc.ts
dependency-check-ag.ts
dependency-check-cu.ts
dependency-check-cd.ts
```

## FIG-0017-09

Runtime native shim execution flow passing `--harness <id>` and raw stdin JSON
to the shared hook command.

```text
 Harness-native event
          |
          v
  Harness-specific shim
          |
          | --harness <id>
          | stdin JSON
          v
   Shared hook command
          |
          +-- Read native input
          +-- Apply harness-specific handling
          +-- Execute shared hook logic
          +-- Construct native response
          |
          v
     stdout JSON
          |
          v
        Harness
```

## FIG-0017-10

Per-hook native input and output contract clauses owned by each hook RFC
(`D2432-006`, `Df9cf-039`, `Df9cf-056`).

```text
Input
    Native event
    Required fields
    Optional fields
    Field aliases
    Types
    Interpretation
    Missing-field behaviour
    Malformed-field behaviour
    Normalization, where applicable

Output
    Native fields
    JSON structure
    Exit status
    Empty-response semantics
    Warning and error handling
    Output completeness

Harness-specific exceptions
    Claude Code
    Cursor
    Antigravity
    Codex CLI
    Codex Desktop
```

## FIG-0017-11

Five-step pre-emission validation pipeline executed before writing stdout
(`D2432-007`, `Df9cf-057`).

```text
Construct instructions
          |
          v
Validate instructions and references
          |
          v
Serialize native response
          |
          v
Validate serialized response
          |
          v
Emit complete stdout
```

## FIG-0017-12

Original qualification hierarchy (`D2882-024`) followed by the expanded
hierarchy separating operating system from architecture (`Df9cf-043`,
[RFC-0017 S2](../../../rfcs/0017-harness-engineering.md#sources)).

```text
Harness
    |
    +-- Execution surface
            |
            +-- Harness version
                    |
                    +-- Platform and architecture
                            |
                            +-- Artifact category
                                    |
                                    +-- Individual artifact
                                            |
                                            +-- Requirement
                                                    |
                                                    +-- Evidence
```

```text
Harness
    |
    +-- Execution surface
            |
            +-- Harness version
                    |
                    +-- Operating system
                            |
                            +-- Architecture
                                    |
                                    +-- Artifact category
                                            |
                                            +-- Artifact
                                                    |
                                                    +-- Requirement
                                                            |
                                                            +-- Evidence
```
