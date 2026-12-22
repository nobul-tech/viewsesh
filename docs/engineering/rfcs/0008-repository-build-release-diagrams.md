# RFC-0008 Diagrams: Repository, build and release

- Supplement to: [RFC-0008](../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0008)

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
