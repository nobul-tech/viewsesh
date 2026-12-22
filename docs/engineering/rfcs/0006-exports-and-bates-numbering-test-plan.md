# RFC-0006 Test plan: Exports and Bates numbering

- Supplement to: [RFC-0006](../../../rfcs/0006-exports-and-bates-numbering.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0006)

## TC-0006-01

Verification matrix for `RFC-0006` (`REQ-EXP-100` to `108` and `REQ-SEC-200`,
`201`).

| Layer | Proves |
| ------- | -------- |
| Golden production of three synthetic sessions, two natives and a SQLite set: page numbers run from the first to the last with no gap or repeat; slip sheets print each native's number, hash and role; the load file matches golden rows | REQ-EXP-100, 101, 102 |
| Two productions with one prefix: the second starts after the first's last number, read from the custody log; the custody entries hold both ranges | REQ-EXP-103 |
| A legend and two withheld records: every page prints the legend; slip sheets and the privilege log carry the numbers and hashes | REQ-EXP-104, 105 |
| A corroboration export over Claude Code fixtures with known `requestId` and `message.id` values | REQ-EXP-106 |
| Property over generated records with the REQ-UI-026 code points, invalid UTF-8 and long lines: the recomputed canonical page texts equal the renderer's; the manifest lists every page | REQ-EXP-107 |
| Tampered PDFs (an edited word, a removed page with the rest renumbered, a repeated page, two pages swapped) are each reported by page number; the clean export passes on three OSes | REQ-EXP-108 |
| Hostile PDFs (a page bomb, a decompression bomb, embedded JavaScript, an embedded font) and a hostile HTML export stay within the limits, run no code, and never open the library; a reached limit and a killed process each give "not checked" and exit 3 | REQ-SEC-200 |
| Generated prefixes and stored paths with separators, `..` and reserved names: every production file name matches the fixed pattern | REQ-SEC-201 |
