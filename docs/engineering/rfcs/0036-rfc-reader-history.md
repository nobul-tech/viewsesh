# RFC-0036 History: Reading RFCs without the change log

- Supplement to: [RFC-0036](../../../rfcs/0036-rfc-reader.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0036)

Archived `Versions:` entries (`v1.0` to `v1.1`, newest first) moved verbatim
from `RFC-0036` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.1 (2026-12-21, mission M8326-011-rfc0036-reader-v2) specifies `npm run rfc`
  v2 lossless addressable slicing (`--toc`, `--section`, `--req`, `--reqs` with
  `--active`, `--range`, `--lines`, `--json`, `--root`, multi-RFC queries),
  native awareness of all six D8326-004 and D8326-010 companion supplement kinds
  and permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TP-`), resilient `Versions:`
  archive-pointer parsing, and the automated zero-`REQ-*` supplement table guard
  in `tools/trace/` (`REQ-RDR-006` to `REQ-RDR-013`, D8326-003, D8326-005).
- v1.0 (2026-12-19, mission 0471-rfc-reader) specifies the local reader.
