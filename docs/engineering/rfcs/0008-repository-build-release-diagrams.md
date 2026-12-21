# RFC-0008 diagrams

Non-normative diagrams for
[RFC-0008](../../../rfcs/0008-repository-build-release.md) under the
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` supplemental convention
(REQ-HRN-254, D8326-004). Every normative requirement (`REQ-BLD-*`)
remains in RFC-0008.

## FIG-0008-01

Git-state isolation boundary for test execution and observation
(referenced from
[RFC-0008, "Protecting Git state"](../../../rfcs/0008-repository-build-release.md#protecting-git-state),
preserved from the `2432` consolidation handoff):

```text
Test execution
      │
      ▼
Isolated environment
      │
      ├── Temporary HOME and platform directories
      ├── Independent temporary Git repository
      ├── Controlled inherited environment
      └── Explicit test-owned writable directories

Real repository
      │
      ├── Git state observations
      ├── Directory-entry observations
      ├── Filesystem change observations
      └── Targeted content verification
```
