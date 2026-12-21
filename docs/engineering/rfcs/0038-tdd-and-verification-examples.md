# RFC-0038 Examples: Test-driven development and verification architecture

- Supplement to: [RFC-0038](../../../rfcs/0038-tdd-and-verification.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0038)

Worked JSON envelopes, Stage 2 adversarial review verdicts and test metadata
examples separated from `RFC-0038` (`EX-0038-01` through `EX-0038-03`).

## EX-0038-01

Deterministic `npm run trace -- --json` schema version 1 output (`REQ-TDD-017`)
showing both forward (`requirements`) and reverse (`tests`) provenance edges.

```json
{
  "schemaVersion": 1,
  "requirements": {
    "REQ-TDD-016": {
      "rfc": "0038",
      "file": "rfcs/0038-tdd-and-verification.md",
      "status": "Proposed",
      "superseded": false,
      "proofTags": ["property"],
      "tcIds": ["TC-0038-08"],
      "features": ["F-TDD-003"],
      "tests": [
        "tools/trace/test/trace-bidirectional.test.ts#REQ-TDD-016 property: rejects undefined or incomplete reverse provenance"
      ]
    }
  },
  "tests": {
    "tools/trace/test/trace-bidirectional.test.ts#REQ-TDD-016 property: rejects undefined or incomplete reverse provenance": {
      "file": "tools/trace/test/trace-bidirectional.test.ts",
      "line": 42,
      "requirements": ["REQ-TDD-016"],
      "tcIds": ["TC-0038-08"],
      "area": "build",
      "tier": "unit",
      "proofKind": "property",
      "oracleType": "property-generator"
    }
  }
}
```

## EX-0038-02

Worked Stage 2 pre-implementation adversarial test review verdict block
(`REQ-TDD-010`) emitted before Stage 3 implementation starts.

```text
STAGE: 2 (pre-implementation adversarial test review)
VERDICT: fail
TARGET: docs/engineering/rfcs/0038-tdd-and-verification-test-plan.md + commit 9a1b2c3d
TESTS REVIEWED: 4 of 4
BLOCKING:
- tools/trace/test/trace-bidirectional.test.ts:42, REQ-TDD-016, test uses 3 fixed inputs instead of a seeded generator (violates REQ-TDD-026); replace with a seeded generator >= 100 iterations printing the seed on failure.
- tools/agent-hooks/test/test-first.test.ts:88, REQ-TDD-029, test stubs gitCommonDir instead of running git in a disposable foreign repo (stand-in on [environment], REQ-HRN-070); exercise real git common-dir resolution in two isolated temp repos.
NON-BLOCKING:
- TC-0038-08: add explicit malformed-UTF8 boundary input to negative control.
EVIDENCE:
- git show 9a1b2c3d -- '*.test.ts' (confirmed RED assertion failures on base)
- node --import ./tools/repo-check/src/test-isolation.ts --test tools/trace/test/trace-bidirectional.test.ts (exit 1, assertion failure)
```

## EX-0038-03

Worked reverse-provenance annotation pragma (`REQ-TDD-016`) paired with leading
`REQ-*` IDs and proof-kind prefixes (`REQ-BLD-137`, `REQ-BLD-200`).

```ts
// @tdd area=build tier=unit oracle=property-generator tc=TC-0038-08
test('REQ-TDD-016 property: rejects undefined or incomplete reverse provenance', () => {
  const seed = Number(process.env.TDD_SEED ?? 20261221);
  // Deterministic PRNG over >= 100 generated test-file mutations;
  // print seed in assertion message on failure (REQ-TDD-026).
  assert.ok(seed > 0);
});

// @tdd area=harness tier=integration oracle=native-env tc=TC-0038-14
test('REQ-TDD-029 environment: foreign git repo emits sanitized warning without writing foreign .git', () => {
  // Creates two isolated temp git repos; invokes real test-first binary
  // with cleanGitEnv and asserts warning + untouched foreign .git dir.
});
```
