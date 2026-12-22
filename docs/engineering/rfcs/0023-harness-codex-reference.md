# RFC-0023 Reference: Codex harness

- Supplement to: [RFC-0023](../../../rfcs/0023-harness-codex.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0023)

Explanatory tables, staging examples and the authorized sign-in trial record
supporting RFC-0023 (`REF-0023-01` through `REF-0023-04`).

## REF-0023-01

Phase 8 hook mapping for Codex CLI and Codex Desktop across all twelve
allocated hook RFCs (`RFC-0024` through `RFC-0035`; `REQ-HEN-016`, `017`,
`021`, `022`). Each thin generated shim (`<hook>-cd`) lives in
`tools/agent-hooks/src/shims/`, invokes the shared hook command with
`--harness codex` and raw stdin JSON, writes pseudonymous compliance logs
under 30-day local rotation (`RFC-0013`, `REQ-HRN-044`), and runs the
five-step pre-emission validation pipeline (`REQ-HEN-018`).

| RFC | Hook and `-cd` shim | Target | Codex native events | Output channel and effect | CLI vs Desktop status |
| --- | --- | --- | --- | --- | --- |
| `0024` | `required-context` (`required-context-cd`) | v0.0 | `SessionStart`, `SubagentStart`, `PreCompact`, `PostCompact` | Emits short fresh-retrieval directions on Codex `additionalContext` (distinct from warnings); retires ordinary-tool-call reading gate (`D2432-004`) after `REQ-HEN-021` migration | CLI: transitional local adapter (`F-HCD-020`); Desktop: `pending` (hook approval gap `#216`) |
| `0025` | `area-context` (`area-context-cd`) | v0.0 | `PreToolUse` (matched paths, patches, moves, copies, searches, shell operands) | Emits area guidance on Codex `additionalContext` (distinct from warnings); lets existing protections continue without denying solely for late guidance (`D2432-005`) | CLI: transitional `codex.ts` path match (`F-HCD-012`); Desktop: `pending` (`#216`) |
| `0026` | `dependency-check` (`dependency-check-cd`) | v0.1 | `SessionStart` | Reports missing or stale `node_modules`, pin drift and stdlib oracle gaps as advisory warnings separate from `additionalContext` | CLI: `pending`; Desktop: `pending` (`#191`, `#354`) |
| `0027` | `credential-guard` (`credential-guard-cd`) | v0.1 | `PreToolUse` | Returns Codex JSON denial on protected credential targets without echoing sensitive content; `.codex/rules/viewsesh.rules` stays unchanged until verified on CLI and Desktop including unapproved-hooks fallback (`D2882-032`) | CLI: local adapter (`REQ-HCD-015`) + `.rules` prefix deny; Desktop: `pending` (`#216`, `#308`) |
| `0028` | `corpus-guard` (`corpus-guard-cd`) | v0.1 | `PreToolUse` | Returns Codex JSON denial on blocking corpus findings in patch writes and shell requests; fails closed on internal error | CLI: local adapter (`REQ-HCD-014`); Desktop: `pending` (`#216`, `#355`) |
| `0029` | `test-first` (`test-first-cd`) | v0.1 | `PreToolUse` | Applies shared test-first mode (`enforce`/`observe`) and documented exceptions to recognized source writes | CLI: local adapter (`REQ-HCD-013`); Desktop: `pending` (`#216`, `#355`) |
| `0030` | `format-on-edit` (`format-on-edit-cd`) | v0.1 | `PostToolUse` (`^apply_patch$`) | Routes eligible changed files to shared formatter, preserving exclusions and reporting failures with recovery instructions | CLI: local adapter (`REQ-HCD-016`); Desktop: `pending` (`#216`, `#355`) |
| `0031` | `lint-on-edit` (`lint-on-edit-cd`) | v0.1 | `PostToolUse` (`^apply_patch$`) | Checks intended file revision and preserves native tool results | CLI: `pending`; Desktop: `pending` (`#355`) |
| `0032` | `decision-consistency` (`decision-consistency-cd`) | v0.1 | `PostToolUse` | Emits bidirectional decision/principle reminders independently of format and lint | CLI: `pending`; Desktop: `pending` (`#354`, `#355`) |
| `0033` | `session-attestation` (`session-attestation-cd`) | v0.0 / v0.1 | `SessionStart`, `SubagentStart` | Preserves v0.0 `#177` parent/child identity, write-free probes, UUIDs and failed-write handling alongside `npm run attest -- codex-trailers` | CLI: isolated trailer command (`REQ-HCD-007`, `017`); Desktop: `pending` (`#177`, `#216`) |
| `0034` | `engineering-status` (`engineering-status-cd`) | v0.0 / v0.1 | `SessionStart` | Preserves v0.0 `#202` offline issue snapshot and `REQ-PRC-123` milestone line on `additionalContext` | CLI: `pending`; Desktop: `pending` (`#202`, `#216`) |
| `0035` | `pr-preflight` (`pr-preflight-cd`) | v0.0 / v0.1 | `PreToolUse` | Enforces RFC-0016 PR create/edit title contract (`D2882-044`, `#314`) on recognized PR commands | CLI: `pending` (`#314`); Desktop: `pending` (`#216`, `#314`) |

## REF-0023-02

Member-level qualification summary separating Codex CLI (`0.178.0-alpha.5`,
macOS arm64) from Codex Desktop (`26.1212.32238 (41890)`, macOS arm64) across
the ten RFC-0017 v1.6 artifact categories, provisional lifecycle states
(`pending`, `implemented`, `verified`, `operational`, `limited`, `failed`,
`retired`) and planned `agents/harness-artifacts.json` `artifactId` join keys
(`REQ-HEN-012`, `015`, `020`). A CLI success with a Desktop-only gap leaves
Desktop `pending` or `limited` and carries zero credit onto Desktop.

| Category | Planned `artifactId` join key | CLI state and verified stages | Desktop state and verified stages | Open gap and target |
| --- | --- | --- | --- | --- |
| `instructions` (legacy `guides`) | `art:instructions:root-agents` | `pending` (`discovery`, `loading`, `receipt`, `negative`) | `pending` (`discovery`, `loading`, `receipt` only) | Desktop trials used two revisions without a context window selector; nested guides and truncated tails need proof (`#216`) |
| `principles` | `art:principles:design-principles` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `transitions`, `negative`) | `pending` (`none`) | Literal `@` import leaves principles unread; requires reviewed start/compact hook proof on both surfaces (`#216`, `#334`) |
| `hooks` | `art:hooks:codex-hooks` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `transitions`, `negative`) | `pending` (`none`) | Desktop hook approval gap (`#216`); CLI patch effects, formatter runs and Phase 8 `-cd` shims need deployment proof (`#216`, `#354`) |
| `subagents` | `art:subagents:codex-reviewers` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `negative`) | `pending` (`none`) | Signed-in role launch lacked verified child verdict; `hook-writer` role (`REQ-HRN-174`) requires separate launch proof (`#216`) |
| `skills` | `art:skills:shared-skills` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `negative`) | `limited` (`discovery` only) | Desktop listed sample skill with zero body receipts by typed name; compaction and delegation body survival need proof (`#216`, `#334`) |
| `saved-prompts` | `art:saved-prompts:codex-agents` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `negative`) | `pending` (`none`) | Role description can appear without completed base-revision verdict; `hook-writer` prompt needs separate proof (`#216`) |
| `context-profiles` | `art:context-profiles:codex-profiles` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `negative`) | `pending` (`none`) | Profile arrival leaves required source bodies unproved without separate read reconciliation (`#216`) |
| `permissions` | `art:permissions:codex-rules` | `pending` (`generation`, `discovery`, `loading`, `receipt`, `negative`) | `pending` (`none`) | Retain `.codex/rules/viewsesh.rules` unchanged (`D2882-032`) until hook denials pass on CLI and Desktop including unapproved-hooks fallback (`#216`) |
| `data` (absorbs `area-rules` on migration) | `art:data:codex-reading-and-config` | `implemented` (`discovery`, `loading`, `receipt`, `negative` on transitional `area-rules`) | `pending` (`none`) | Migrate `area-rules` to `area-context` (`RFC-0025`) and `agents/codex-reading.json` to `required-context` (`RFC-0024`) under `REQ-HEN-021` (`#354`) |
| `tools` | `art:tools:codex-hooks-and-attest` | `implemented` (local adapter, reader, `attest codex-trailers`, offline probe) | `pending` (`none`) | Consolidate `tools/agent-hooks/src/codex.ts` into shared hook commands + `-cd` shims and pre-emission validator (`REQ-HEN-016`, `018`, `#354`) |

## REF-0023-03

Transitional v0.0 local reading-list staging procedure and synthetic example
for `REQ-HCD-020` through `REQ-HCD-026` (`F-HCD-020`). This procedure remains
active until `required-context` (`RFC-0024`) and `area-context` (`RFC-0025`)
complete verified migration on Codex CLI and Desktop (`D2432-004`,
`REQ-HEN-021`).

Before launch, an authorized operator prepares `.scratch/session-<id>/reading.json`
in the active checkout. For an ID first known at startup, add the list before
beginning reading. Check that the directory is ignored and accessible only to
the intended user, keeping the active sandbox and trust settings intact.

1. Enumerate the assigned files, including nested and hidden text files.
   Compare counts, byte lengths and digests against the approved list, keeping
   every original item and adding new items when a folder grows. Verify both
   original and active checkout copies when revisions differ.
2. Copy each approved snapshot as UTF-8 text under
   `.scratch/session-<id>/sources/` using simple numbered filenames such as
   `001.txt`. Compute the lowercase SHA-256 hex digest of each copy's exact
   bytes and compare it with the approved source. Keep credentials, raw
   databases, session logs and links outside this tree.
3. Write `reading.json` atomically with checkout-relative paths, selectors and
   matching digests. To refresh a snapshot, keep its ID, kind, path and
   selector and update its pin. To require more material, append an item with
   a fresh ID. Stage a tagged excerpt or selected record as a pinned file when
   no native selector represents it, and ask the owner to resolve missing or
   conflicting records before proceeding.

The synthetic list below selects one RFC process section and a pinned prompt
containing exactly `abc` with no trailing newline. Replace `demo` with the
actual session ID.

```json
{
  "version": 1,
  "items": [
    {
      "id": "proof",
      "kind": "file",
      "path": "rfcs/0000-rfc-process.md",
      "scope": { "section": "Proof tags" }
    },
    {
      "id": "turn",
      "kind": "prompt",
      "path": ".scratch/session-demo/sources/001.txt",
      "scope": "full",
      "sha256": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    }
  ]
}
```

## REF-0023-04

Separately authorized Codex CLI sign-in trial observation (see `S2` in
[RFC-0023](../../../rfcs/0023-harness-codex.md#sources); routine probe in
[Evaluation launch](../../../rfcs/0023-harness-codex.md#evaluation-launch)):

On 2026-12-15 at 20:06 UTC, the evaluated Mac CLI used an existing
ChatGPT sign-in and a new SHA-256 repository. Only its root guide
contained a random marker. One read-only ephemeral request asked the
model to return that marker without calling tools. The final reply
matched exactly. The CLI reported zero tool events, zero error events,
`turn.completed` and exit 0. No account settings changed.

This was a separately authorized observation. The routine probe in
RFC-0023 uses only the local fixture. The trial requested `gpt-6.3-astra`,
medium reasoning effort and the 872,000-token maximum listed by the
installed CLI. Its catalog listed 95 percent effective context. Neither
the actual capacity nor the served model and effort were independently
confirmed by the event stream. This trial checked guide delivery only.
