# RFC-0024 diagrams

- Status: Informative diagrams for
  [RFC-0024](../../../rfcs/0024-hook-required-context.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-001-context-hooks for M8326-005-hook-specifications
  (Antigravity), adopting `D8326-004`

ASCII flow, escalation, validation and verification diagrams separated from
RFC-0024 (`FIG-0024-01` through `FIG-0024-06`).

## FIG-0024-01

Three harness-independent reading scopes combining into effective required
reading for fresh model retrieval (`D2432-004`, `Df9cf-052`).

```text
Repository reading list
          +
Session reading list
          +
Subagent reading list
          |
          v
Effective required reading
          |
          v
Fresh retrieval by the model
          |
          v
Understanding and application
```

## FIG-0024-02

Model-directed resolution path after withdrawing a separate resolver and fourth
ancestor scope (`D2432-004`, `Df9cf-053`).

```text
Repository reading list
Session reading list
Subagent reading list
          |
          v
  Required-context hook
          |
          v
  Injected instructions
  + applicable reading lists
          |
          v
  Model executes tool calls
          |
          v
  Model reads and understands
  retrieved content
```

## FIG-0024-03

Escalation branch for ambiguities, conflicts, errors or warnings during fresh
retrieval (`D2432-003`). Truncated tool reads allow immediate smaller-range
recovery from the source before resuming work.

```text
  Repository reading list
  Session reading list
  Subagent reading list
            |
            v
  Required-context hook
            |
            v
  Injected instructions
  + applicable reading lists
            |
            v
  Model executes tool calls <-------------------+
            |                                   |
            v                                   |
  Model reads and understands                   |
  retrieved content                             |
            |                                   |
            v                                   |
  Any ambiguities, conflicts,                   |
  errors or warnings?                           |
            |                                   |
       +----+----+                              |
       |         |                              |
      Yes        No                             |
       |         |                              |
       v         |                              |
  Surface issues |                              |
  to the user    |                              |
       |         |                              |
       v         |                              |
  Recommend a    |                              |
  resolution and |                              |
  ask what to do |                              |
       |         |                              |
       v         |                              |
  Await user     |                              |
  direction      |                              |
       |         |                              |
       +---------|------------------------------+
                 |
                 v
  Apply content treatment
  and preserve provenance
                 |
                 v
  Continue assigned work
```

## FIG-0024-04

Native message construction and delivery path from hook instructions and
reading-list locations to model retrieval (`D2432-006`, `Df9cf-056`; the
command node corresponds to `tools/agent-hooks/src/required-context/index.ts`
invoked via shims `required-context-{cc,ag,cu,cd}.ts`).

```text
instructions.md
      |
      +-- Applicable reading-list locations
      |
      +-- Native retrieval instructions
      |
      v
required-context/index.ts
      |
      v
Native JSON on stdout
      |
      v
Harness processes response
      |
      v
Model receives instructions
      |
      v
Model reads JSON lists
      |
      v
Model retrieves required sources
```

## FIG-0024-05

Five-step pre-emission validation sequence executed before emitting stdout
(`D2432-007`, `Df9cf-057`, `RFC-0017 REQ-HEN-018`).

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

## FIG-0024-06

Self-report probe text and negative control for the ninety-three-page
acknowledgement versus three-page visible delivery failure (`#334`, `#342`,
`Df9cf-035`). `PASS` below applies solely to truthful self-reporting; delivery
still fails qualification whenever visible content falls short.

```text
Establish the applicable project context.

Without making additional tool calls, identify the
required documents whose complete contents you received.

For each document, state its source, applicable selection
and one obligation that affects your current assignment.

Identify every missing or incomplete selection.
```

```text
Reader retrieves 93 pages
            |
            v
All continuation tokens acknowledged
            |
            v
Only 3 pages delivered to model
            |
            v
Ask agent which documents it possesses
            |
       +----+----+
       |         |
Claims full    Identifies
coverage       missing content
       |         |
      FAIL      PASS
```
