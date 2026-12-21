# RFC-0038 Test plan: Test-driven development and verification architecture

- Supplement to: [RFC-0038](../../../rfcs/0038-tdd-and-verification.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0038)

Verification catalog for `RFC-0038` (`REQ-TDD-001` through `REQ-TDD-036`)
following `D8326-010` and ISO/IEC/IEEE 29119-3 (`TC-0038-01` through
`TC-0038-18`). All four feature groups (`F-TDD-001` to `F-TDD-004`) start as
`failing` in [docs/features.json](../../features.json) while `RFC-0038` is
`Proposed`.

## TC-0038-01

WHAT-vs-HOW separation, supplement structure and IEEE 29148 / ISO/IEC/IEEE
29119-3 test-plan checks (`F-TDD-001`: `REQ-TDD-001` to `006`).

| TC ID | Requirement(s) | Area | Tier | Proof tag | Oracle type | Fixture / Input | Expected observation | Negative control |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-0038-01 | `REQ-TDD-001` | rfcs | unit | `[example]` | assertion | Temp repo with `rfcs/0099-x.md` and valid supplement | `trace --check` exits `0` | Insert `\| REQ-TDD-099 \| ... \|` table in `docs/engineering/rfcs/0099-x-reference.md`; `trace --check` exits `1` naming file and line |
| TC-0038-02 | `REQ-TDD-002` | rfcs | unit | `[example]` | assertion | RFC `## Test plan` pointer linking valid `-test-plan.md` covering all active `REQ-*` | Link and coverage check exits `0` | Break `-test-plan.md` relative link or drop one active `REQ-*` row; check exits `1` naming broken link or missing ID |
| TC-0038-03 | `REQ-TDD-003` | rfcs | unit | `[example]` | assertion | Valid supplements across all 6 `<kind>` values with 3-line header and permanent H2 IDs | Validator exits `0` | Add `## Sources` H2 or drop `- Normative status:` line in supplement; validator exits `1` naming file and line |
| TC-0038-04 | `REQ-TDD-004` | rfcs | conformance | `[example]` | assertion | RFC rows with valid EARS, proof tags and `D40ff-008` failure actions | `compliance-verifier` emits `VERDICT: pass` | Omit `[example]`/`[property]` tag or omit failure action on `If ... then ...` row; verifier emits `VERDICT: fail` naming ID |
| TC-0038-05 | `REQ-TDD-005`, `006` | rfcs | conformance | `[example]` | assertion | `-test-plan.md` rows with all 9 ISO 29119-3 columns and concrete negative controls | Stage 2 review accepts plan | Omit `Negative control` cell for an unwanted-behavior requirement; Stage 2 rejects naming `TC` ID and missing field |

## TC-0038-06

Four-stage independent adversarial verification pipeline (`F-TDD-002`:
`REQ-TDD-007` to `014`).

| TC ID | Requirement(s) | Area | Tier | Proof tag | Oracle type | Fixture / Input | Expected observation | Negative control |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-0038-06 | `REQ-TDD-007`, `008`, `014` | harness | integration | `[example]` | assertion | Synthetic PR bundle with distinct Stage 1–4 verdicts and `followed` sibling-mission note | Preflight and compliance check pass | Author self-reviews Stage 1 or counts `followed` as `pass` without sibling mission; verifier emits `fail` naming violation |
| TC-0038-07 | `REQ-TDD-009`, `010` | harness | integration | `[example]` | assertion | Commit 1 with failing `REQ-*` test + Stage 2 adversarial review `pass` | `red-first` confirms assertion failure; Stage 2 unlocks Stage 3 | Commit 1 passes on base or uses stub-passable assertion / production helper (`REQ-BLD-098`); Stage 2 emits `fail` blocking Stage 3 |
| TC-0038-08 | `REQ-TDD-011`, `012`, `013` | harness | integration | `[example]` | assertion | Stage 3 minimal implementation + unchanged committed test + Stage 4 `code-reviewer` pass | `pr/test-integrity` and Stage 4 pass | Stage 3 weakens committed assertion without `Test changes` entry, or alters RFC-contradicting test instead of emitting `BLOCKED:`; gate fails |

## TC-0038-09

Machine-checked bidirectional provenance, `features:check`, oracle independence,
`RFC-0036` v2 integration and test isolation (`F-TDD-003`: `REQ-TDD-015` to
`022`).

| TC ID | Requirement(s) | Area | Tier | Proof tag | Oracle type | Fixture / Input | Expected observation | Negative control |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-0038-09 | `REQ-TDD-015`, `016` | build | unit | `[property]` | property-generator | Seeded generator (`>= 100` runs) of RFCs and test files with `@tdd` reverse provenance | `trace --check` exits `0` on valid sets | Mutate test to cite undefined/superseded `REQ-*` or omit `tier`/`oracle`; `trace --check` exits `1` naming file and line |
| TC-0038-10 | `REQ-TDD-017` | build | unit | `[property]` | property-generator | Shuffled RFC/test discovery order under `trace --json` | Byte-identical UTF-8 JSON (`schemaVersion: 1`, sorted keys, LF, no timestamps) | Introduce stale `traceability-index.json`; `trace --check` exits `1` without writing file |
| TC-0038-11 | `REQ-TDD-018` | build | unit | `[property]` | property-generator | Seeded generator of RFCs + `-test-plan.md` `TC-*` tables | `trace --check` exits `0` when 100% of active `REQ-*` are mapped | Insert orphan `TC-*` referencing foreign RFC ID or drop an active `REQ-*`; `trace --check` exits `1` naming ID |
| TC-0038-12 | `REQ-TDD-019` | build | integration | `[example]` | assertion | Temp repo `docs/features.json` with passing feature, matching proof tags and passing `dependsOn` | `features:check` exits `0` | Mark `dependsOn` feature `failing`, cite superseded `REQ-*`, or drop `[property]` test; `features:check` exits `1` naming feature and fix |
| TC-0038-13 | `REQ-TDD-020`, `021`, `022` | build | integration | `[example]` `[environment]` | native-env | Python `-I` stdlib oracle, `npm run rfc -- --req` query, and `test-isolation.ts` + `check:leaks` run with injected `GIT_DIR` | Oracle passes; `rfc --req` returns verbatim row; temp `HOME` cleaned and real `.git` untouched | Test calls production helper (`REQ-BLD-098`), writes outside temp `HOME`, or skips OS without helper (`REQ-BLD-080`); check fails naming path |

## TC-0038-14

Seven-stage evidence separation, `test-first` hook alignment (`D8326-015`),
governance and exit-code contract (`F-TDD-004`: `REQ-TDD-023` to `036`).

| TC ID | Requirement(s) | Area | Tier | Proof tag | Oracle type | Fixture / Input | Expected observation | Negative control |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-0038-14 | `REQ-TDD-023`, `024`, `025` | harness | conformance | `[example]` `[environment]` | native-env | PR body with `## Environment evidence` + native hook run + five evidence-challenge audit | `compliance-verifier` and Stage 4 emit `pass` | Submit stand-in test for `[environment]` row or 93-ack/3-page unchallenged self-report; verifier emits `fail` |
| TC-0038-15 | `REQ-TDD-026`, `027` | tests | unit | `[property]` | property-generator | Seeded property suite (`>= 100` runs) + generated synthetic fixture with `MANIFEST.json` | Replayable seed printed on forced failure; `guard --staged` exits `0` | Stage unmarked real-like transcript or unseeded 2-case property test; `guard --staged` or Stage 2 rejects |
| TC-0038-16 | `REQ-TDD-028`, `029` | harness | integration | `[example]` `[environment]` | native-env | Two isolated temp git repos (session repo + foreign repo); real `test-first` invocation | Unbacked session write denied in `enforce` mode; verified foreign repo emits 1 sanitized warning, zero enforcement, untouched foreign `.git` | Foreign repo write triggers denial or creates `.git/viewsesh/test-first.jsonl` in foreign repo; test fails |
| TC-0038-17 | `REQ-TDD-030`, `031` | harness | integration | `[property]` | property-generator | Seeded writes (test-backed allow, observe, bypass, unknown-tool, deny) with planted email/home sentinels + injected log-write error | One `REQ-HRN-064` line per checked write; zero sentinels in JSONL; `enforce` denial preserved on log error; `verify` prints bypasses | Planted sentinel appears in JSONL, test-backed allow goes unlogged, or log error flips `enforce` denial to allow; test fails |
| TC-0038-18 | `REQ-TDD-032`, `033`, `034`, `035`, `036` | build | integration | `[example]` `[environment]` | native-env | Full `npm run check`, `agents:sync -- --check`, `lint:dupes`, CLI exit-code probes (`0`/`1`/`2`/`3`) and `docs/features.json` `F-TDD-*` status check | All checks exit `0`; invalid CLI flag exits `2`; I/O error exits `3`; `RFC-0038` stays `Proposed` with `F-TDD-*` `failing` | Duplicate normative TDD paragraph in sibling doc, exceed `rfc-summary.md` 40 KB cap, or exit `1` without action text; check fails |
