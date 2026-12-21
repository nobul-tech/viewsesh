# RFC-0008 examples

Non-normative synthetic test vectors and worked trace cases for
[RFC-0008](../../../rfcs/0008-repository-build-release.md) under the
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` supplemental convention
(REQ-HRN-254, D8326-004). Every normative requirement (`REQ-BLD-*`)
remains in RFC-0008.

## EX-0008-01

Public synthetic Ed25519 update manifest test vector for #386
(referenced from
[RFC-0008, "Canonical update manifest contract (#386)"](../../../rfcs/0008-repository-build-release.md#canonical-update-manifest-contract-386),
REQ-BLD-230, P11):

- **Public synthetic test vector (P11).** Generated deterministically from
  synthetic 32-byte Ed25519 seed `Buffer.alloc(32, 0x07)` (public key base64
  `6kpsY+KcUgq+9VB7Ey7F+ZVHdq6+vnuSQh7qaRRG0iw=`, `key` ID `fe812c12f3ab4ce6`).
  Canonical `viewsesh-update.json` (1,172 bytes UTF-8 with trailing LF,
  SHA-256 `64b5e981e0702ba80e1362ea1b3d5960f32318c8b7813ff0947dcccd9eb26cbc`):

```json
{
  "v": 1,
  "repository": "nobul-tech/viewsesh",
  "version": "0.1.1",
  "tag": "v0.1.1",
  "build_hash": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "key": "fe812c12f3ab4ce6",
  "files": [
    {
      "platform": "darwin",
      "arch": "arm64",
      "route": "squirrel-mac",
      "role": "package",
      "asset": "viewsesh-0.1.1-darwin-arm64.zip",
      "local_name": "viewsesh-0.1.1-darwin-arm64.zip",
      "size": "35",
      "sha256": "ef0bf30ae5ae4c61d00ff15b8d319a2f41c8d42601104aa1510454400d54eb59"
    },
    {
      "platform": "win32",
      "arch": "x64",
      "route": "squirrel-windows",
      "role": "package",
      "asset": "viewsesh-0.1.1-win32-x64-full.nupkg",
      "local_name": "viewsesh-0.1.1-full.nupkg",
      "size": "34",
      "sha256": "61ed4e925e473921bf60073b56896762c31cd001d74f18553669b6c07d740236"
    },
    {
      "platform": "win32",
      "arch": "x64",
      "route": "squirrel-windows",
      "role": "releases",
      "asset": "RELEASES-win32-x64",
      "local_name": "RELEASES",
      "size": "70",
      "sha256": "e7685033b21a6b023e4f2cb9634354fe232f7ba7a7bdd9650a1cfa3a8f9f60a2"
    }
  ]
}
```

Matching `viewsesh-update.json.sig`:

```text
ed25519 fe812c12f3ab4ce6 IjXIZfBgH+nub5PRGtpX62c7lqTfLuMI/ht7T+KJIO8FcSR9r84MLE66U1q2H+/hehD9alO9F8qZGdGF5nEfBw==
```

## EX-0008-02

Six canonical repository inventory and join-key trace cases (referenced
from
[RFC-0008, "Repository inventory and audit records"](../../../rfcs/0008-repository-build-release.md#repository-inventory-and-audit-records),
REQ-BLD-220 to 229, #354):

- **(a) Exception overriding one family.** `agents/rules/markdown.md` matches
  both pattern `area-source` (`agents/rules/<area>.md`) and exact exception
  `markdown-rule` (`"overrides": "area-source"`). The inventory records
  `declaration: "markdown-rule"`, `exceptionId: "markdown-rule"` and
  `rawMatches: ["area-source", "markdown-rule"]`. Setting `overrides` to `null`
  or naming an unrelated family fails resolution.
- **(b) Unclassified directory.** Adding `tools/example-new/index.ts` derives
  parent directory `tools/example-new`. When no pattern or exception classifies
  that directory or its files, `npm run inventory -- --check` exits non-zero,
  reports the safe path, kind `directory`, empty `rawMatches`, reason
  `unclassified`, owner (resolved from `.github/CODEOWNERS` or repository
  maintainer fallback) and directs the author to add an approved pattern or
  reasoned exception and regenerate.
- **(c) Rename.** Renaming `agents/rules/example.md` to
  `agents/context/example.md` removes the old `(path, kind)` key from
  `docs/engineering/repo-inventory.json` and adds the new key with `historyRefs`
  citing the migration relationship. In `agents/harness-artifacts.json`, the
  artifact retains its stable `id` (`art:data:area-example`), updates
  `inventoryRefs[].path` and marks prior surface evidence stale until
  re-verified at the new path.
- **(d) One file with multiple bindings.** `.codex/hooks.json` has one path row
  in `docs/engineering/repo-inventory.json` (`declaration: "codex-hooks"`,
  `placement: "native"`, `generated` pointing to `npm run agents:sync`).
  `agents/harness-artifacts.json` declares separate stable artifacts (such as
  `art:hooks:codex-session-start` and `art:hooks:codex-child-start`), each
  referencing `.codex/hooks.json` with a structured `member` selector (`event`
  and `matcher`). Validation parses `.codex/hooks.json` to confirm each
  selector still resolves to one binding after rearrangement (REQ-BLD-225).
- **(e) An artifact spanning multiple files.** A multi-file hook such as
  `art:hooks:required-context` references its `index.ts` (`canonical-source`),
  `hook.json` (`config`), `instructions.md` (`instructions`),
  `context/repository.json` (`data`) and four harness shims (`shim`) via
  `inventoryRefs[]`. Each file has its own single row in
  `docs/engineering/repo-inventory.json`. Removing or misclassifying any
  constituent file fails join validation naming both `art:hooks:required-context`
  and the broken path (REQ-BLD-225). [RFC-0017](../../../rfcs/0017-harness-engineering.md)
  owns the ten artifact categories, the `data` (`reading-list`,
  `hook-instructions`, `area-guidance`, `hook-configuration`, `schema`,
  `registry`) and `tools` (`command`, `shared-library`, `transcript-reader`,
  `validator`, `generator`) subtypes and the joined harness matrix.
- **(f) Migration, drift and rollback.** While migrating a legacy rule to a
  hook, the legacy path carries `migrationStatus: "migrating"` and the
  replacement carries `migrationStatus: "active"`. Editing a generated file or
  `naming.json` without regenerating `docs/engineering/repo-inventory.json`
  fails `--check` with drift diagnostics. Removing the legacy file before every
  listed consumer migrates fails REQ-BLD-226. Rolling back restores the prior
  `naming.json` and `repo-inventory.json` pair, verified byte-identical by
  `npm run inventory -- --check`, while preserving `historyRefs` and keeping
  active guards intact.
