---
description: Synthetic fixtures, corpus-guard markers, TDD gates, and test oracles.
paths:
  - "fixtures/**"
  - "**/test/**"
rfcs:
  - "rfcs/0005-agent-harness.md#Corpus guard"
  - "rfcs/0008-repository-build-release.md#Test-first gates"
  - "rfcs/0008-repository-build-release.md#Test isolation"
  - "rfcs/0015-agentic-development.md#Verification"
decisions: ["D7141-003", "D7141-010", "D7141-014", "D7141-058", "D7141-088", "D65ce-043", "D2882-007", "D1062-006"]
principles: ["P8", "P12", "P14", "P15"]
read-first:
  - "fixtures/AGENTS.md"
invariants:
  - id: TST-1
    rule: "Generate every committed fixture from fixtures/synthetic/generators/ and keep MANIFEST.json SHA-256 entries current."
    check: REQ-HRN-030
  - id: TST-2
    rule: "Embed the designated synthetic marker inside every committed transcript record under fixtures/synthetic/."
    check: REQ-HRN-031
  - id: TST-3
    rule: "Name every requirement test with its REQ-* ID, commit failing tests before code (seeded >= 100-input or exhaustive [property] tests per REQ-BLD-236), and run pre-implementation review on tier3 or >= 2-REQ executable changes (REQ-PRC-134)."
    check: REQ-BLD-043
  - id: TST-4
    rule: "Preserve existing passing tests and assertion counts, documenting any required test edit under Test changes in the PR body."
    check: REQ-BLD-045
  - id: TST-5
    rule: "Restrict Python test oracles to Python 3 standard-library modules and local test/oracles/ helpers run in isolated mode."
    check: REQ-BLD-077
  - id: TST-6
    rule: "Run tests through the test scripts, which load tools/repo-check/src/test-isolation.ts, and report a suite that needs the real HOME as a finding with a suggested exemption."
    check: REQ-BLD-210
  - id: TST-7
    rule: "Exercise Git writes in disposable copies and record the limits of the explicit macOS trials."
    check: review
---

# Fixtures and tests

Read `fixtures/AGENTS.md`, `rfcs/0005-agent-harness.md#Corpus guard`,
`rfcs/0008-repository-build-release.md#Test-first gates`,
`rfcs/0008-repository-build-release.md#Test isolation`, and
`rfcs/0015-agentic-development.md#Verification` before editing fixtures or
tests. Check `D7141-003`, `010`, `014`, `058`, `088`, `D65ce-043`, `D2882-007`,
and `D1062-006` (`P8`, `P12`, `P14`, `P15`).

- `TST-1` (`REQ-HRN-030`): Build every committed fixture data file under
  `fixtures/synthetic/` from its deterministic generator and regenerate
  `MANIFEST.json` before running `npm run guard -- --staged`.
- `TST-2` (`REQ-HRN-031`): Keep real transcripts in local corpus storage only;
  every committed transcript record carries its designated synthetic marker.
- `TST-3` (`REQ-BLD-043`, `REQ-BLD-236`, `REQ-PRC-134`): Commit a failing
  requirement-named test first so CI `red-first` confirms an assertion failure
  before implementation lands. Use a deterministic replay seed (`>= 100` inputs
  or `REQ-BLD-110` inner-record floor, printing failing seeds) or exhaustive
  finite-domain proof for new or modified `[property]` tests (`REQ-BLD-236`),
  and run independent pre-implementation review (`code-reviewer.md`,
  `PRE-IMPL-VERDICT` in PR `## Evidence`) on executable changes touching a
  `<base>` `tier3` path in `agents/risk-tiers.json` or claiming `>= 2` distinct
  `REQ-*` IDs (`REQ-PRC-134`).
- `TST-4` (`REQ-BLD-045`): Keep passing tests and assertion counts intact
  (`REQ-BLD-046`, `047`), using the platform-skip helper (`REQ-BLD-080`) for
  OS-specific skips.
- `TST-5` (`REQ-BLD-077`): Write independent oracles in stdlib-only Python 3
  invoked with `-I` (`REQ-BLD-078`) and assert against requirement obligations
  rather than production helpers (`REQ-BLD-098`).
- `TST-6` (`REQ-BLD-210`): Run tests through the `npm` test scripts, which
  load `tools/repo-check/src/test-isolation.ts` (a temporary `HOME`, no
  `GIT_*` variables); set git's identity in a test's own temporary
  repository, and report a suite that needs the real `HOME` as a finding
  with a suggested exemption.
- `TST-7` (`review`): Exercise Git writes only in disposable copies.
  Follow [Git protection](../../rfcs/0008-repository-build-release.md#protecting-git-state)
  for explicit macOS trials (REQ-BLD-219). Report affected paths and
  isolate the writer before retrying. Record unsupported platforms as
  unverified.
