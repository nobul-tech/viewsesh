# Synthetic fixtures

These are the rules for every test fixture. The repository is public, so
this directory holds the only transcripts it may contain, and every one of
them is synthetic (D7141-010, D7141-014).

## Rules

1. **Generated.** Each fixture comes from a checked-in, seeded,
   deterministic generator in `generators/`, malformed input included;
   `generate.ts --check` reports any file no generator makes.
2. **Listed.** Each fixture has an entry in `MANIFEST.json` with its path,
   SHA-256, generator and `synthetic: true`.
3. **Structure, never content.** A fixture follows the structure of a real
   format, taken from the field catalogs in the
   [research notes](../../docs/research/), and copies no value from a real
   session: no text, name, path, ID, hash or timestamp. Reading a real
   corpus locally to learn a structure is allowed; copying from it is not
   (D7141-029).
4. **Reserved values only:**
   - user name `fixture-user`, email addresses at `example.com`
   - paths under `/synthetic/viewsesh-fixture/`
   - UUIDs derived from a fixed namespace and the seed
   - timestamps counted from a fixed epoch
   - prompts and model output from a small lorem-style vocabulary
   - the synthetic marker in each record the corpus guard reads as a
     transcript record: a Claude Code record's own `cwd` under
     `/synthetic/viewsesh-fixture/`; in other formats, the key
     `viewsesh_fixture` with the value `viewsesh-synthetic-fixture` at the
     top level (inside `message` for an agent CLI `role` and `message`
     line), or a path under `/synthetic/viewsesh-fixture/` as a value of
     the record or of an object directly in it, such as a Codex
     `payload.cwd` ([RFC-0005](../../rfcs/0005-agent-harness.md#corpus-guard))
5. **Binary formats as text.** SQLite and protobuf fixtures are committed
   as text sources (`.sql`, JSON or textproto) and built into a temporary
   directory at test time. Compressed files (such as `.jsonl.zst`) and
   random-byte inputs are also built at test time, from a text source or a
   seed.
6. **Vendor sources.** Where no real output of a harness has been seen,
   fixtures follow the vendor's open-source code; field maps name its
   fields as facts and copy none of its text (D7141-053).
7. **Review.** A maintainer reviews every new or changed fixture.

## Layout

| Path | Holds |
|------|-------|
| `generators/` | `generate.ts`, a module and a directory per harness, the shared `lib/` and the tests |
| `MANIFEST.json` | One entry per committed fixture; `builtAtTest` lists the inputs built only at test time |
| `<harness>/<case>/input/` | The input of one adapter conformance case: the root an adapter is given |
| `<harness>/<case>/case.json` | What the case proves, and a placeholder for its expected records and manifest |
| `router/<case>/` | Cases of the JSON Lines router and the claim rules |

The expected records (JSON Lines) and expected manifest of each case join
it once its adapter exists, replacing the placeholder in `case.json`.

## Generating

Run from the repository root with Node 26:

- `node fixtures/synthetic/generators/generate.ts` writes every fixture
  and `MANIFEST.json`.
- `node fixtures/synthetic/generators/generate.ts --check` compares them
  byte for byte and lists stale files; `npm test` runs the same check.
- In a test, `materializeCase` in `generators/lib/build.ts` copies a
  case's `input/` to a temporary directory, builds each `.sql` source into
  a SQLite database and writes the `builtAtTest` inputs.

## Checks

The corpus guard will reject transcript-shaped files outside this
directory, in agent hooks, git hooks and CI
([RFC-0005](../../rfcs/0005-agent-harness.md) REQ-HRN-007 and 017;
[features.json](../../docs/features.json) F-HRN-003 and F-HRN-006 show its
status). Section D of
[agentic development](../../docs/engineering/agentic-development.md#d-test-strategy-tests-are-the-oracle)
describes the tests that use these fixtures.
