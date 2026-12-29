---
description: Desktop auto-update process, signed manifests, and release feed rules.
paths:
  - "apps/desktop/src/updates/**"
  - "apps/desktop/src/main/update-*.ts"
  - "apps/desktop/src/main/update-keys.json"
  - ".github/workflows/release.yml"
rfcs:
  - "rfcs/0010-updates.md"
decisions: ["D7141-024", "D7141-061", "D7141-090", "D7141-100"]
principles: ["P4", "P13"]
read-first: []
invariants:
  - id: UPD-1
    rule: "Isolate all network access inside the update process with zero library handles and HTTPS port 443 to GitHub release hosts only."
    check: REQ-SEC-300
  - id: UPD-2
    rule: "Verify an Ed25519 signature over every update manifest against the build's embedded public key before parsing."
    check: REQ-SEC-304
  - id: UPD-3
    rule: "Accept a downloaded update artifact only when its byte size and SHA-256 match the signed manifest entry."
    check: REQ-SEC-306
  - id: UPD-4
    rule: "Keep update manifest and macOS signing keys on the maintainer's machine, outside agent access and CI secrets."
    check: REQ-SEC-155
---

# Updates

Read `rfcs/0010-updates.md` (`REQ-UPD-001` to `020`, `REQ-SEC-300` to `306`,
`REQ-SEC-308` to `316`) before editing update code or the release workflow.
Check decisions `D7141-024`, `D7141-061`, `D7141-090`, and `D7141-100`
(principles `P4`, `P13`). Keep `viewsesh-update.json` aligned with the
canonical `files`-array schema (`REQ-UPD-017`, `REQ-SEC-312`, `315`,
`RFC-0008 REQ-BLD-230`) and route release candidates through the shared
latest-release feed (`REQ-UPD-020`).

- `UPD-1` (`REQ-SEC-300`): Route every network check through the isolated
  update process on HTTPS port 443 to `github.com` and
  `release-assets.githubusercontent.com` (`REQ-SEC-301`), keeping
  `REQ-SEC-003`, `009`, and `010` intact.
- `UPD-2` (`REQ-SEC-304`): Verify Ed25519 manifest signatures against the
  single build-embedded key before parsing, rejecting mismatched tags or
  downgrades (`REQ-SEC-305`, `REQ-SEC-312`).
- `UPD-3` (`REQ-SEC-306`): Confirm downloaded byte length and SHA-256 against
  the signed manifest entry before staging or applying any installer.
- `UPD-4` (`REQ-SEC-155`): Sign manifests (`REQ-SEC-311`) and macOS binaries
  offline on the maintainer's machine so signing credentials stay out of CI
  secrets and agent contexts (`REQ-SEC-164`).
