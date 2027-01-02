# RFCs

Use this index to find a specification and reserve requirement IDs. Follow
[the RFC process](0000-rfc-process.md) and [template](TEMPLATE.md).

Run `npm run --silent rfc -- 8` to read RFC-0008 with a short header
and the full text from Summary onward. Append `--header` for only the
original header and change log, `--toc`, `--section <query>` or
`--req <ID>` for lossless addressable slices, or `--full` for the complete
file whenever a full read is required. Pass `--list` or `--query`
(`--status`, `--req-area`, `--target`, `--decision`, `--requires`, `--json`)
to filter `docs/engineering/rfc-index.json` directly (Proposed
[RFC-0036](0036-rfc-reader.md), `RFC-0040 REQ-GOV-064`, D8326-005).

Non-normative RFC supplements live beside `rfcs/` in
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md`. Follow
[RFC-0000](0000-rfc-process.md#companion-supplements-and-version-history)
for the six supplement kinds, header and H2 ID rules, omitted `## Sources`
H2, zero normative `REQ-*` tables and latest-three inline `Versions:`
rollover (REQ-GOV-016 to 019, REQ-RDR-013, D8326-004, D8326-010, D8326-014).

| RFC | Title | Status |
| --- | ----- | ------ |
| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |
| [0001](0001-architecture.md) | Architecture | Accepted |
| [0002](0002-data-model-provenance-dedup.md) | Data model, provenance and dedup | Accepted |
| [0003](0003-ingest-adapters.md) | Ingest adapters | Accepted |
| [0004](0004-threat-model.md) | Threat model | Accepted |
| [0005](0005-agent-harness.md) | Agent harness | Accepted |
| [0006](0006-exports-and-bates-numbering.md) | Exports and Bates numbering | Proposed |
| [0007](0007-agent-attestation.md) | Agent provenance attestation | Accepted |
| [0008](0008-repository-build-release.md) | Repository, build and release | Accepted |
| [0009](0009-session-exports.md) | Session exports | Accepted |
| [0010](0010-updates.md) | Updates | Accepted |
| [0011](0011-user-interface.md) | User interface | Accepted |
| [0012](0012-search.md) | Search | Accepted |
| [0013](0013-application-files-and-logging.md) | Application files and logging | Accepted |
| [0014](0014-harness-evaluation.md) | Harness evaluation | Accepted |
| [0015](0015-agentic-development.md) | Agentic development process | Accepted |
| [0016](0016-change-delivery-lifecycle.md) | Change delivery lifecycle | Accepted |
| [0017](0017-harness-engineering.md) | Harness and hook engineering standards | Proposed |
| [0018](0018-harness-claude-code.md) | Claude Code harness engineering | Proposed |
| [0019](0019-harness-cursor-agent-cli.md) | Cursor agent CLI harness engineering | Proposed |
| [0020](0020-harness-antigravity.md) | Antigravity harness engineering | Proposed |
| [0021](0021-developer-experience-and-releases.md) | Developer experience, development builds and releases | Accepted |
| [0022](0022-api-policy-and-budgets.md) | Shared API policy and budgets | Proposed |
| [0023](0023-harness-codex.md) | Codex harness | Proposed |
| [0024](0024-hook-required-context.md) | Hook — required-context | Proposed |
| [0025](0025-hook-area-context.md) | Hook — area-context | Proposed |
| [0026](0026-hook-dependency-check.md) | Hook — dependency-check | Proposed |
| [0027](0027-hook-credential-guard.md) | Hook — credential-guard | Proposed |
| [0028](0028-hook-corpus-guard.md) | Hook — corpus-guard | Proposed |
| [0029](0029-hook-test-first.md) | Hook — test-first | Proposed |
| [0030](0030-hook-format-on-edit.md) | Hook — format-on-edit | Proposed |
| [0031](0031-hook-lint-on-edit.md) | Hook — lint-on-edit | Proposed |
| [0032](0032-hook-decision-consistency.md) | Hook — decision-consistency | Rejected |
| [0033](0033-hook-session-attestation.md) | Hook — session-attestation | Proposed |
| [0034](0034-hook-engineering-status.md) | Hook — engineering-status | Proposed |
| [0035](0035-hook-pr-preflight.md) | Hook — pr-preflight | Proposed |
| [0036](0036-rfc-reader.md) | Reading RFCs without the change log | Proposed |
| [0037](0037-mcp-server.md) | Read-only stdio MCP server | Proposed |
| [0038](0038-tdd-and-verification.md) | Test-driven development and verification architecture | Rejected |
| [0040](0040-governance-lifecycle.md) | Unified governance lifecycle | Accepted |
| [0041](0041-github-issue-governance.md) | GitHub issue governance | Accepted |
| [0042](0042-hook-issue-preflight.md) | Hook — issue-preflight | Accepted |
| [0043](0043-ephemeral-macos-vm-runners.md) | Ephemeral macOS VM runners | Proposed |
| [0044](0044-agent-types.md) | Agent types | Accepted |

## Requirement ID ranges

A narrower range within an RFC reserves those numbers for the named work.
Check definitions, including superseded rows, pending PRs and recovered
proposals under [RFC-0000](0000-rfc-process.md#requirements). Resolve
collisions with the owner before assigning an ID. Check definition,
acceptance and proof separately from reservation.

Hook-contract RFCs use `NNNN-hook-<name>.md` for the eleven active 0024–0035
contracts (0032 Rejected under D2ffd-002; original allocations in
[Df9cf-040](../docs/engineering/357-baseline.md#hook-allocations)).
RFC-0017 owns the shared hook lifecycle and template. Under D2432-008
and D8efc-004, the architecture, 0024 and 0025 target v0.0 on all five
harnesses. Other migrations target v0.1, preserving v0.0 commitments
including #177, #202 and #314. The deferred post-delivery validator has
no reservation. RFC-0036 belongs to the reader (#360, `21dbd5fc`).
RFC-0039 (`0039-harness-opencode.md`, `REQ-HOC-001` and up) is reserved
for OpenCode v0.0 development harness support (D8efc-004, #431).
Under D2ffd-004, [RFC-0040](0040-governance-lifecycle.md)
(`REQ-GOV-050`–`149`, #424) specifies governance lifecycle;
[RFC-0041](0041-github-issue-governance.md) (`REQ-ISS-001`–`099`) and
[RFC-0042](0042-hook-issue-preflight.md) (`REQ-HOK-600`–`649`) specify issue
governance and `issue-preflight` (#425, D2ffd-006).
Under D2f16-021, [RFC-0044](0044-agent-types.md) (`REQ-AGT-001`–`049`, #475)
is the master agent RFC; each new agent type gets `NNNN-agent-<name>.md`
and reserves its own `REQ-AGT` block here when written.

| Range | RFC |
| ----- | --- |
| `REQ-GOV-001` to `049` | 0000 (process, supersession, companion supplements, `rfc-reviewer`, durable review records and lifecycle rules, `001`–`035` defined, #195, #357, #424, #426, D8326-004, D8326-010, D8326-014, D8326-016, D8efc-002, D2ffd-001, D1062-001, D1062-006, v0.0) |
| `REQ-GOV-050` to `149` | 0040 (unified governance lifecycle, `050`–`053`, `055`, `060`–`065`, `070`–`076`, `080`, `085`–`096`, `100` active; `081`–`084` superseded, Accepted D1062-002, D2ffd-001/002/004/005, D1062-001, D1062-008, P25, #424, #454, v0.0/v0.1) |
| `REQ-SEC-001` to `049`, `400` to `449` | 0001 (components of the app) |
| `REQ-SEC-050` to `099` | 0002 (ingest and store) |
| `REQ-SEC-100` to `149` | 0003 |
| `REQ-SEC-150` to `199` | 0004 |
| `REQ-SEC-200` to `249` | 0006 |
| `REQ-SEC-250` to `299` | 0009 |
| `REQ-SEC-300` to `349` | 0010 |
| `REQ-SEC-350` to `399` | 0011 (user interface) |
| `REQ-SEC-450` to `499` | 0012 (search) |
| `REQ-SEC-500` to `549` | 0013 (application files and logging) |
| `REQ-STO-001` to `009`, `050` to `099` | 0001 |
| `REQ-STO-010` to `049`, `100` to `149` | 0002 |
| `REQ-EXP-001` to `099` | 0001 (v0.1 exports) |
| `REQ-EXP-100` to `199` | 0006 |
| `REQ-EXP-200` to `299` | 0009 (session exports) |
| `REQ-UPD-001` and up | 0010 (updates) |
| `REQ-SRC-001` and up | 0012 (search) |
| `REQ-PTH-001` and up, `REQ-LOG-001` and up | 0013 (application files and logging) |
| `REQ-UI-001` to `199` | 0001 |
| `REQ-UI-200` to `299` | 0011 |
| `REQ-UI-243` to `259` | 0011 (desktop work, 65ce-24, #204, v0.1) |
| `REQ-CLI-001` to `099` | 0001 |
| `REQ-CLI-100` to `149` | 0013 (command-line output) |
| `REQ-PRV`, `REQ-DED` | 0002 |
| `REQ-ING` | 0003 |
| `REQ-DOC-001` to `049` | 0021 (sources, indexing and citations) |
| `REQ-HRN-001` to `017`, `025` to `099`, `170` to `199`, `250` to `309` | 0005 (shared harness capabilities) |
| `REQ-HRN-083` to `099` | 0005 (PR hooks and `pr-ship`, 65ce-12, #200, v0.0) |
| `REQ-HRN-170` to `199`, `293` to `299` | 0005 (harness amendments, D8326-014, D8326-016, D8efc-002 and D2ffd-002: `171`–`189` and `293`–`296` defined, `170` folded into `172`; `190`–`191` reserved for #475; `192`–`199` and `297`–`299` open, #201, #424, #426) |
| `REQ-HRN-300` to `305` | 0005 (attestation probes and writes, 65ce-22, #177, v0.0) |
| `REQ-HRN-018` to `024`, `100` to `149` | 0007 |
| `REQ-HRN-150` to `169`, `200` to `249` | 0014 (harness evaluation, 200–249 full) |
| `REQ-HRN-153` to `169` | 0014 (harness amendments, Phase 7: `153` and `156`–`165` defined, `154`–`155` retired to `HCU-014`/`015`, `166`–`169` open for #176) |
| `REQ-HRN-310` to `310` | 0014 (empty evaluation results) |
| `REQ-BLD-001` and up | 0008 (repository, build, CI and release) |
| `REQ-BLD-160` to `179` | 0008 (change delivery, 65ce-12, #200, v0.0) |
| `REQ-BLD-195` to `199` | 0008 (Forge packaging, 65ce-27, #206, v0.1) |
| `REQ-PRC-001` and up | 0015 (agentic development process) |
| `REQ-PRC-028` to `079` | 0015 (change delivery and maintenance, 65ce-12, #200, v0.0) |
| `REQ-PRC-120` to `120` | 0015 (native harness change review) |
| `REQ-DLV-001` and up | 0016 (change delivery lifecycle, #200) |
| `REQ-HEN-001` and up | 0017 (shared harness and hook engineering, Phase 7: `001`–`022` defined, #201 and #354) |
| `REQ-HCC-001` and up | 0018 (Claude Code harness, Phase 9, #201, v0.1) |
| `REQ-HCU-001` and up | 0019 (Cursor agent CLI 2.x harness, Phase 9, #201, v0.1) |
| `REQ-HAG-001` and up | 0020 (Antigravity harness, Phase 9, #201, v0.1) |
| `REQ-DEV-001` and up | 0021 (developer experience, development builds and releases) |
| `REQ-API-001` to `049` | 0022 (shared provider policy and budgets, Phase 4, #343, D2882-012, v0.0) |
| `REQ-HCD-001` and up | 0023 (Codex development harness, D2882-001, Phase 9, #216, v0.0) |
| `REQ-HOK-001` to `049` | 0024 (`required-context`, #334) |
| `REQ-HOK-050` to `099` | 0025 (`area-context`, #354) |
| `REQ-HOK-100` to `149` | 0026 (`dependency-check`, #354) |
| `REQ-HOK-150` to `199` | 0027 (`credential-guard`, #216) |
| `REQ-HOK-200` to `249` | 0028 (`corpus-guard`, #355) |
| `REQ-HOK-250` to `299` | 0029 (`test-first`, #285) |
| `REQ-HOK-300` to `349` | 0030 (`format-on-edit`, #355) |
| `REQ-HOK-350` to `399` | 0031 (`lint-on-edit`, #355) |
| `REQ-HOK-400` to `449` | 0032 (`decision-consistency`, Rejected under D2ffd-002, #424; `400`–`406` retained historically) |
| `REQ-HOK-450` to `499` | 0033 (`session-attestation`, #177) |
| `REQ-HOK-500` to `549` | 0034 (`engineering-status`, #202) |
| `REQ-HOK-550` to `599` | 0035 (`pr-preflight`, #314) |
| `REQ-HOK-600` to `649` | 0042 (`issue-preflight`, `600`–`610` defined, `611`–`649` open, Accepted D1062-004, D2ffd-004/006, #425, v0.0) |
| `REQ-RDR-001` and up | 0036 (local RFC reader) |
| `REQ-MCP-001` to `049` | 0037 (read-only stdio MCP server, Phase 6, #368, D7141-118, v0.2) |
| `REQ-TDD-001` to `049` | 0038 (test-driven development and verification architecture, Rejected under D1062-006; `001`–`036` retained historically) |
| `REQ-HOC-001` and up | 0039 (OpenCode development harness, `0039-harness-opencode.md`, queued under D8efc-004, #431, v0.0) |
| `REQ-ISS-001` to `099` | 0041 (issue governance, `001`–`018` defined, `019`–`099` open, Accepted D1062-003, D2ffd-004–006, #425, v0.0) |
| `REQ-VMR-001` to `099` | 0043 (ephemeral macOS VM runners, Proposed, D2f16-018, D2f16-020, #474, v0.0) |
| `REQ-AGT-001` to `049` | 0044 (agent types: roster, generation, tools, models, self-reads and the agent RFC template, `001`–`010` defined, Accepted D2f16-049, D2f16-001 to D2f16-004, D2f16-021, D2f16-046, D2f16-047, #475, v0.0) |

## Reservation history

[Issue #220](https://github.com/nobul-tech/viewsesh/issues/220) tracks
the mission reservations from #153, #160 and #170. Completed assignments
return to their RFCs. Defined IDs stay occupied. Check proof and issue
closure separately.

| Mission | Ranges folded into the owning RFC | Evidence and remaining holds |
| --- | --- | --- |
| 65ce-12 | HRN-080–082 | #255 defined these rows. #341 and #347 leave #200’s remaining HRN, BLD and PRC reservations open. |
| 65ce-14 | UPD-020–029, BLD-140–159 | #164 and #332 resolved #173. RFC-0021 retains the DOC range. |
| 65ce-17, 18 | PRC-080–089, BLD-137–139 | #198 and #157 respectively. |
| 65ce-22, 31 | HRN-306–309, PRC-090–094, BLD-210–219 | [Note 65ce-22](../docs/research/65ce-22-attestation-leaks.md#6-prevention-proposals) proposed PRC-090/091. #177 retains HRN-300–305. #170 assigned HRN-306/307 to 65ce-31, then #333 defined them and BLD-210–218. #339 added BLD-219. |
| 65ce-23, 25 | BLD-180–189, ING-039–049 | #171 left proof open in #184. #165, #169 and #193 resolved #209. |
| 65ce-27 | BLD-190–194 | #299 defined these rows. [#206](https://github.com/nobul-tech/viewsesh/issues/206) retains BLD-195–199 pending [packaging checks](https://github.com/nobul-tech/viewsesh/issues/206#issuecomment-7755240390). |
| 65ce-28, 29, 30 | PRC-095–119, BLD-200–209, HRN-070–079 | #281, #256 and #257 respectively. |

Keep 65ce-24’s #204 reservation after #293 and #304. Keep 65ce-13’s
[#201](https://github.com/nobul-tech/viewsesh/issues/201) reservations
through the recovery below. Both #200 and #201 still block #220.
For #176, verify launch, isolation, Git object format and scheduling
individually before requesting unused HRN-153–169 numbers from #201.

Phase 6 coordinates v0.2 placement with Phase 5. Use #210’s planned changes
to 0001, 0003 and 0011 for single-file import. Check placement for #211
and #362–367 before reserving more numbers. For timestamping (#362),
preserve RFC-0002’s offline manifest verification. Any new network permission
needs its own decision (D7141-024, D7141-061).

## Harness recovery for #201

The [42 proposals](../docs/engineering/201-recovery.csv) come from
Claude Code session 65ce, with Antigravity probes and a comparison by
session b518. At `c53166dc`, none had a defining row on `main`. The
[three branch histories](../docs/plans/216-codex-bootstrap.md#recover-the-three-contributions)
supply the following evidence.

- Use `rfc_path` for the source and destination. The line columns locate
  each row by revision. The Cursor work at `52d5d790` descends from the
  matrix at `73f83565`. Their 42 rows match. Both share ancestor
  `31ac843b` with the reviewed proposal at `34f37b3e`. In that proposal
  21 rows match, 15 add only `[environment]` and six change wording.
  Test plan and review line numbers refer to `34f37b3e`.
- Keep the first review’s corrections, including the Cursor profiles
  (0005 lines 946–949), outcome deadlines (0014 lines 984–990), gap
  actions, launch placeholders and the 65ce-13-3 probe note. Reconcile
  them with current decisions, RFC-0017 and Codex. One design review
  round remains. Twenty-two rows cite decisions beyond D40ff-008,
  14 cite only that failure-action rule and six cite none directly.
  Check the authority for each technical choice separately.
- Keep the five active RFC-0014 predecessors until their replacements
  are adopted. The version and rule probes moved from HRN-154/155 at
  `cd50a050` to HCU-014/015 at `1262cd03`. Keep each topic once.
  Phase 7 defines HRN-172 (#308, #309, folding HRN-170) in RFC-0005;
  HAG-011 (isolation work in #274) remains a suggested ID without a
  defining row.
- Phase 7 owns the nine shared proposals and Phase 9 the 33 native ones.
  Enter the receiving revision after merge. A blank revision means transfer
  is pending. Phase 11 checks every retained clause, difference and test
  against that revision before crediting transfer. Preserve all three
  histories and keep unproved work visible in the issue queue.

### Historical test evidence

The CSV lists each historical feature and pairs named tests with
implementation commits. A blank pair means the review found no named
test for that ID. The following commit reports leave native proof and
current feature status open.

| Subject | Test commit → implementation | Reported result |
| --- | --- | --- |
| Matrix, then Markdown escaping | `de5e9999` → `fb35719f`, `93d65d5a` → `8ec070c2` | 35 matrix tests passed. The repository sync check failed. After escaping, 68 tests passed across matrix, coverage and Cursor suites. |
| Coverage | `40b26bc6` → `17358533` | 23 passed. The full suite failed the repository sync check. The later `148aadbb` simulation assumed Accepted RFCs. |
| HCU-008 and 016 | `929f9eac` → `6e7fa868` | 9 passed. The full suite failed HRN-006 and 066. `2f5f1e0c` adjusted the HRN-066 fixture. |
| HRN-170 | `7a3be3f8` → `4cbc7654` | 37 passed across permissions and settings. The added settings test starts with BLD-116. Two sync tests still failed on the HEN-002 declaration. |
| HCU-014 and 015 | `60eb2b26` → `3a6588e0`, `7bc5f302` → `4edb9111` | 44 live and status tests passed, then 43 live tests. The wider runs still failed HRN-006 and BLD-184 on the HEN-002 declaration. |

### Rulings awaiting review

[Issue #275](https://github.com/nobul-tech/viewsesh/issues/275) and its
[seventh item](https://github.com/nobul-tech/viewsesh/issues/275#issuecomment-7755178340)
track the 65ce rulings for review after. Verify each corresponding
merged provision before recording it. Compare the reviewed text at
`34f37b3e` (14 December 2026 UTC) with `main` at `c53166dc`.

| Item and origin | Provision or correction | Remaining check |
| --- | --- | --- |
| 1 · 65ce-13 | Cursor agent CLI 2.0.15 used Claude Code hooks with `cursor_hook_entries` off in SHA-1 repositories. It loaded no project hooks in SHA-256 repositories (0019 lines 389–399). HRN-025 handles the editor signal. | Verify each hook fires once per event, by build, Git format and shim (#219). |
| 2 · 65ce-13 | Cursor startup output did not reach the tested model (0019 lines 400 and 532). HRN-057 requires links to the files. | Verify actual receipt, recovery and action under D2432-004/005/007 (#334). |
| 3 · 65ce-13 (#275 item 3) | HRN-202 and 207 still apply. HRN-157/161/171 propose reporting only the declared unsupported deny form as information. | Correct HCU-010’s inverted allow case. Prove denial and benign access under every reader before closing #270. |
| 4 · session commander 65ce | The proposal replaced `--trust` with `GROK_FOLDER_TRUST=0` and the `ccprobe` naming convention with an empty `HOME` and resolved `GROK_HOME` (0019 lines 492–507). #180 detects Antigravity quota errors. | Check independent repositories, unchanged user state and effective isolation (#267, #274). Reconcile HRN-160 and HAG-004 on issue titles and verify rescheduling (#271). |
| 5 · session commander 65ce | The later ruling kept `auto` in `tools/harness-eval/models.json` (0014 lines 1579–1582). #269 tracks the deferred `composer-2.5` and cost-reporting changes. | Check the actual model and unavailable costs separately before changing the registration and tests. |
| 6 · 65ce-13 interpretation of D65ce-008 | #326 added the failing-feature alternative to Proposed HEN-008 and 010. It accounts for a gap. | Reconcile HEN-009 and the release check. Retain 0023 and verify coverage before v0.1 (#273). |
| 7 · session commander 65ce (#275 item 7) | HRN-080 supersedes HRN-282. T16 already cites 080. HRN-170 competes. Suggested 172 would remove the legacy file while retaining DLV-022’s PR tool exception. | Resolve #308 and #309 against the current settings and checker. Preserve D2882-026 protections and verify each surface. |
