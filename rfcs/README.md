# RFCs

Index of viewsesh design proposals. Process: [RFC-0000](0000-rfc-process.md).
Template: [TEMPLATE.md](TEMPLATE.md).

Run `npm run --silent rfc -- 8` to read RFC-0008 with a short header
and the full text from Summary onward. Append `--header` for only the
original header and change log. Use `--full` for the complete file
whenever a full read is required.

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
| [0016](0016-change-delivery-lifecycle.md) | Change delivery lifecycle | Proposed |
| [0017](0017-harness-engineering.md) | Harness engineering template and boundary | Proposed |
| [0021](0021-developer-experience-and-releases.md) | Developer experience, development builds and releases | Accepted |
| [0023](0023-harness-codex.md) | Codex harness | Proposed |
| [0036](0036-rfc-reader.md) | Reading RFCs without the change log | Proposed |

## Requirement ID ranges

Reserved so that RFCs and missions written in parallel never collide; a row
that repeats part of a wider row for the same RFC sets that part aside for
the mission it names:

| Range | RFC |
| ----- | --- |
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
| `REQ-UPD-001` and up | 0010 (updates; the area is declared there) |
| `REQ-UPD-020` to `029` | 0010 (release-channel amendments from RFC-0021, mission 65ce-14) |
| `REQ-SRC-001` and up | 0012 (search; the area is declared there) |
| `REQ-PTH-001` and up, `REQ-LOG-001` and up | 0013 (application files and logging; the areas are declared there) |
| `REQ-UI-001` to `199` | 0001 |
| `REQ-UI-200` to `299` | 0011 |
| `REQ-UI-243` to `259` | 0011 (Wave 5F-5a, mission 65ce-24) |
| `REQ-CLI-001` to `099` | 0001 |
| `REQ-CLI-100` to `149` | 0013 (command-line output) |
| `REQ-PRV`, `REQ-DED` | 0002 |
| `REQ-ING` | 0003 |
| `REQ-ING-039` to `049` | 0003 (ingest conformance and skipping OS metadata files, mission 65ce-25) |
| `REQ-DOC-001` to `049` | 0021 (sources: how they are stored, indexed and cited; mission 65ce-14) |
| `REQ-HRN-001` to `017`, `025` to `099`, `170` to `199`, `250` to `309` | 0005 |
| `REQ-HRN-070` to `079` | 0005 (reviewer rules, mission 65ce-30) |
| `REQ-HRN-080` to `099` | 0005 (PR hooks and `pr-ship`, mission 65ce-12) |
| `REQ-HRN-170` to `199`, `293` to `299` | 0005 (harness amendments, mission 65ce-13) |
| `REQ-HRN-300` to `309` | 0005 (attestation leaks, mission 65ce-22) |
| `REQ-HRN-306` to `307` | 0005 (the attestation directory check, mission 65ce-31) |
| `REQ-HRN-018` to `024`, `100` to `149` | 0007 |
| `REQ-HRN-150` to `169`, `200` to `249` | 0014 (harness evaluation; carved from 0005's range; `200` to `249` full) |
| `REQ-HRN-153` to `169` | 0014 (harness amendments, mission 65ce-13) |
| `REQ-HRN-310` to `310` | 0014 (empty evaluation results) |
| `REQ-BLD-001` and up | 0008 (repository, build, CI and release; the area is declared there) |
| `REQ-BLD-137` to `139` | 0008 (feature proof check, mission 65ce-18) |
| `REQ-BLD-140` to `159` | 0008 (development builds and releases, mission 65ce-14) |
| `REQ-BLD-160` to `179` | 0008 (change delivery, mission 65ce-12) |
| `REQ-BLD-180` to `189` | 0008 (macOS metadata files ignored, mission 65ce-23) |
| `REQ-BLD-190` to `199` | 0008 (Electron Forge, Wave 5F-6, mission 65ce-27) |
| `REQ-BLD-200` to `209` | 0008 (the `[environment]` proof tag, mission 65ce-29) |
| `REQ-BLD-210` to `219` | 0008 (test isolation and the leak check, mission 65ce-31) |
| `REQ-PRC-001` and up | 0015 (agentic development process; the area is declared there) |
| `REQ-PRC-028` to `079` | 0015 (change delivery and M1, mission 65ce-12) |
| `REQ-PRC-080` to `089` | 0015 (gate enforcement and the progress-format check, mission 65ce-17) |
| `REQ-PRC-090` to `094` | 0015 (attestation leaks, mission 65ce-22) |
| `REQ-PRC-095` to `119` | 0015 (the issue queue and the progress log's form, mission 65ce-28) |
| `REQ-PRC-120` to `120` | 0015 (native harness change review) |
| `REQ-DLV-001` and up | 0016 (change-delivery lifecycle; the area is declared there) |
| `REQ-HEN-001` and up | 0017 (harness engineering template; the area is declared there) |
| `REQ-HCC-001` and up | 0018 (Claude Code harness; the area is declared there) |
| `REQ-HCU-001` and up | 0019 (Cursor agent CLI 2.x harness; the area is declared there) |
| `REQ-HAG-001` and up | 0020 (Antigravity harness; the area is declared there) |
| `REQ-DEV-001` and up | 0021 (developer experience, development builds and releases; the area is declared there) |
| `REQ-HCD-001` and up | 0023 (Codex development harness, D2882-001) |
| `REQ-RDR-001` and up | 0036 (local RFC reader) |
