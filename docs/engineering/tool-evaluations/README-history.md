# Tool evaluations: version history

This archive preserves earlier version entries from the
[tool evaluations index](README.md) under D8326-007. The index keeps the
latest three entries inline. Entries appear newest first, verbatim as
written.

v1.23 (2026-12-12), independent doc review 39bc-5-docrev-toolevals: the
GitHub Actions row records `setup-node` giving way in pull request #47
(`23d9bdb`); the Node.js row scopes 24.22.3 to RFC-0008 v1.4 and cites
`23d9bdb`; the yaml row records its pull request #47 pin in `tools/repo-check`;
the Attestation Action row cites D7141-120; this paragraph refilled.

v1.22 (2026-12-12), mission 717a-17-accept-rfcs: updates the Node.js row to
record that pull request #47 (`23d9bdb`) merged the SHA-256 and SQLite checks.
v1.21 (2026-12-11), independent doc review 9e2d-6-docrev-tool-evals: the
`@types/node` row scopes the four type-checked projects to pull request #25
(five now exist) and matches the file's `<date> on <platform>` order; code
names and RFC section titles formatted consistently; this paragraph refilled.
v1.20 (2026-12-11), mission 40ff-18-progress-followups: the CodeQL Action row
records `codeql.yml` landing in pull request #51 (`2525ff3`) with the generator
findings triaged, and the `@types/node` row records 26.6.6 landing in pull
request #25 (`589619f`). v1.19 (2026-12-10), independent doc review
305f-7-docrev3-ci: the Node.js row says which checks CI left out, as `node.md`'s
Status does; the Python row names each CI platform with its architecture; the
CodeQL Action, Attestation Action, yaml, release-please, axe-core and
`@types/node` rows cite their decision rows (D7141-115, 119, 121, 122, 136,
144); the yaml and `@types/node` rows say they are approved; v1.17 and v1.18
refilled. v1.18, mission 305f-7-records-v2: the Node.js and Python rows count
the CI runs of 2026-12-09, Python's as Phase 2 evidence on Linux and Windows,
Node's in part. v1.17, mission 305f-12-types-node: the `@types/node` row, in
"Application stack" after TypeScript, which it serves; it awaits the commander
(RFI 305f-10). v1.16, independent doc review 305f-7-docrev-index: the CodeQL
Action row says `codeql.yml` is not yet written and RFI 305f-5 is the session
commander's decision, without repeating `tools: linked`; the Attestation Action
row says verification is what has not run on Windows; the release-please row's
status no longer repeats its integration date; the v1.15 entry names RFI 305f-5;
this paragraph refilled. v1.15, mission 305f-7-records-v2: the commander's
answers to RFIs 7141-98 to 101 (the CodeQL Action and Attestation Action rows
approved by explicit exception, the latter's Phase 2 passed; release-please
chosen; yaml tentatively approved) and the session commander's RFI 305f-5 (the
CodeQL Action row: upload to code scanning, its findings triaged first). v1.14,
independent doc review 305f-7-docrev-a154 of commit `a154a15`: the GitHub
Actions row records Phase 2 with 26.15.0 and 3.15.3 on all four runners (pull
request #9 and the runs after its merge); the GitHub CLI row records the pinned
step's first run in CI; this paragraph refilled. v1.13, mission 305f-5-axe-core:
the axe-core row, in "Application stack" after Vitest and Playwright, the test
tools it works with (approved, RFI 7141-96); the CodeQL Action and yaml rows in
"Leak guards and first CI" and the Attestation Action and release-please rows in
"Releases and exports", for the records that pull requests #14 and #15 merged,
their statuses naming the RFIs that await the commander; doc review
305f-5-docrev-index: this entry's wording, this paragraph refilled. v1.12,
mission 7141-64-pins-records: the GitHub Actions row records Phase 2 with
26.15.0 and 3.15.3 on Linux (pull request #9). v1.11, mission 6126-11-approvals:
the Node.js row's floor is 24.24.0, approved (D7141-112), its Phase 2 test not
run; the GitHub CLI row approved at 2.106.0 (D7141-113) and pinned in `ci.yml`
(pull request #9). v1.10: doc review 6126-9-docrev-index: the GitHub Actions row
says what setup-node v7.2.0 fixes; the GitHub CLI row names 2.103.3, the release
the age rule allows, as the one the seven advisories affect, and the OSes its
Phase 2 test has not run on; the Node.js and Python rows date their Phase 2
runs; this paragraph refilled. v1.9, mission 7141-64-pins-records: the GitHub
CLI row (6126-2-gh-actions); the GitHub Actions row's status after the afternoon
re-check and the first CI runs; the Node.js and Python rows after the re-pins to
26.15.0 and 3.15.3 (6126-1-node-python). v1.8: doc review 6868-2: the Python row
cites REQ-BLD-076, as its record does; records hold at least the listed content;
re-review 6868-8 of the Node.js, Python and GitHub Actions statuses (wording,
wrapping). v1.7: the Node.js and Python rows (mission 7141-49, D7141-080), added
by mission 7141-51, both approved (D7141-082), with the 24.22.3 floor; the three
GitHub Actions approved by explicit exception (D7141-093). v1.6: doc review
806b-4: statuses name what each Phase 2 run left out, with the mission that ran
it; approval is at the Phase 2 gate. v1.5: every record has a Platforms section
(REQ-BLD-081, mission 7141-46). v1.4: statuses after the record fixes (7141-42).
v1.3: Phase 2 results from mission 7141-40. v1.2: the ten app-stack tools
approved (D7141-069); Electron at 45.6.2 (D7141-070). v1.1: the app-stack rows
(7141-31); the leak-guard, release and export tools approved by the commander
(D7141-063). v1.0 (2026-12-09), mission 7141-29-leak-tools-eval.
