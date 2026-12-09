# Working in fixtures/

Test fixtures live in `synthetic/`. Its [README](synthetic/README.md)
holds the rules every fixture follows; read it before adding or changing
one. This guide says how.

## Adding a fixture

1. Find the requirement the case serves (an RFC test-plan row). Write a
   failing test in `synthetic/generators/test/<harness>.test.ts` and
   commit it.
2. Add the case to its harness's generator in `synthetic/generators/`:
   `<harness>.ts` or a module under `<harness>/` (router cases are in
   `claude-code/router.ts` and `codex/claim-patterns.ts`). A new harness
   joins `ALL_CASES` in `generate.ts`. Every byte comes from that seeded
   generator: reserved values (README rule 4) from `lib/values.ts`,
   randomness only from `Rng` in `lib/rng.ts`, never a clock, a locale or
   file-system order.
3. Put the input under the case's `input/` and say in `expected` what the
   adapter's records will hold. Databases, protobuf and compressed files
   are never committed: write a `.sql` source or a `builtAtTest` entry.
4. Give each record the corpus guard reads as a transcript record its own
   synthetic marker (README rule 4), and name the field that holds it in
   the case's `notes`.
5. Regenerate with the commands in the README's
   [Generating](synthetic/README.md#generating) section.
   `synthetic/MANIFEST.json` then lists every file with its SHA-256;
   commit it with the case.
6. Run `npm test` and `npm run guard -- --staged` before each commit; both
   must pass.

## Never

- Copy any value from a real session (README rule 3, D7141-029).
- Edit a fixture or `MANIFEST.json` by hand: change the generator.
