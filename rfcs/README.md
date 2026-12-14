# RFCs

Index of viewsesh design proposals. Process: [RFC-0000](0000-rfc-process.md).
Template: [TEMPLATE.md](TEMPLATE.md).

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
| [0021](0021-developer-experience-and-releases.md) | Developer experience, development builds and releases | Proposed |

## Requirement ID ranges

Reserved so that RFCs written in parallel never collide:

| Range | RFC |
|-------|-----|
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
| `REQ-SRC-001` and up | 0012 (search; the area is declared there) |
| `REQ-PTH-001` and up, `REQ-LOG-001` and up | 0013 (application files and logging; the areas are declared there) |
| `REQ-UI-001` to `199` | 0001 |
| `REQ-UI-200` to `299` | 0011 |
| `REQ-CLI-001` to `099` | 0001 |
| `REQ-CLI-100` to `149` | 0013 (command-line output) |
| `REQ-PRV`, `REQ-DED` | 0002 |
| `REQ-ING` | 0003 |
| `REQ-DOC` | none yet: reserve with the first DOC requirement |
| `REQ-HRN-001` to `017`, `025` to `099`, `170` to `199`, `250` to `299` | 0005 |
| `REQ-HRN-018` to `024`, `100` to `149` | 0007 |
| `REQ-HRN-150` to `169`, `200` to `249` | 0014 (harness evaluation; carved from 0005's range; `200` to `249` full) |
| `REQ-BLD-001` and up | 0008 (repository, build, CI and release; the area is declared there) |
| `REQ-PRC-001` and up | 0015 (agentic development process; the area is declared there) |
