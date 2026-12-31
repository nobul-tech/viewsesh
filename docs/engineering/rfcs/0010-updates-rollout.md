# RFC-0010 Rollout: Updates

- Supplement to: [RFC-0010](../../../rfcs/0010-updates.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0010)

## REF-0010-03

Completed companion document changes through 2026-12-21, each at its source:

- [rfcs/README.md](../../../rfcs/README.md): this RFC's index row, its ID ranges
  and the `UPD` area it declares (Summary).
- [RFC-0001](../../../rfcs/0001-architecture.md) v1.7: REQ-SEC-003, 009, 010 and
  013, "Components", the OS-level network test row and "Security and privacy";
  v1.10, after D7141-085: REQ-STO-005's platform list.
- [RFC-0004](../../../rfcs/0004-threat-model.md) v1.6: REQ-SEC-150's scope,
  trust boundary 4, T3 and the threats T21 to T23; v1.9: T21 and T23 follow this
  RFC's v1.3, and T21 maps REQ-SEC-315; v1.10, after D7141-090: T13's residual
  risk names Developer ID signed artifacts published with a stolen token; v1.18:
  T21 maps REQ-SEC-316; v1.23 (with v1.9): REQ-SEC-165 supersedes REQ-SEC-162,
  T13 and T21 map RFC-0008 REQ-BLD-117 to 127, T16 maps REQ-BLD-119, 123 and
  126, and all three restate residual risks for local Mac signing (D7141-153,
  D7141-156).
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.1: "Release
  artifacts", the release workflow (`make_latest`, the maintainer's signature
  file, REQ-UPD-017) and the release smoke's network run (REQ-BLD-062). Its v1.4
  (mission 7141-51), after D7141-085 and D7141-090: "Supported platforms", CI
  runners and "Release artifacts" (Ubuntu 26.04 and 24.04, no 22.04); macOS
  signing under since-superseded REQ-BLD-065 with the commander's credentials,
  with notarization and stapling; and since-superseded REQ-BLD-096, the
  build-time constant of "Install routes". Its v1.21 (mission
  717a-8-macos-signing, with v1.9): REQ-BLD-117 keeps Windows signing and
  REQ-BLD-118 to 127 cover local macOS signing, notarization, stapling and
  manifest signing with `npm run release:sign -- <tag>` and Stage 2 CI
  verification; REQ-BLD-117, 118, 124 and 125 supersede REQ-BLD-065, and
  REQ-BLD-120, 121 and 127 supersede REQ-BLD-096 (D7141-153, D7141-156). Its
  v1.35 (`#386`): REQ-BLD-230 aligns `tools/ci/src/release.ts`
  and `npm run release:sign` with this RFC's `files`-array schema and publishes
  synthetic Ed25519 test vector
  [EX-0008-01](0008-repository-build-release-examples.md#ex-0008-01).
- The [methodology](../../methodology.md) v0.8: a tool version can
  change between acquisitions.
- [PRIVACY.md](../../../PRIVACY.md) and [README.md](../../../README.md)
  (missions 7141-45 and 7141-53, on `main` since root commit `d505f5d`): the
  update check, what GitHub sees and how to turn it off, and that macOS can
  update itself from the first signed build.

Nothing is left to land.
