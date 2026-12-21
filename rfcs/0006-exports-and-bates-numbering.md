# RFC-0006: Exports and Bates numbering

- Status: Proposed
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.3 (2026-12-21, mission Mb3e6-003-consolidate-rfc0006-0009-0010): narrows
  the EXP range wording to `REQ-EXP-100` to `199` (preserving RFC-0009's `200`
  to `299`), reconciles v0.2 redaction overlays (`#363`, D7141-013) and
  offline-first trusted timestamp sidecars (`#362`, RFC-0002 v1.18), and adds
  a production user path and tampered-PDF recovery case while keeping
  `Status: Proposed` (`#361`).
- v1.2 (2026-12-09): the extractor question names pdf.js 6.5.438 from its
  tool evaluation (mission 7141-29).
- v1.1 (2026-12-08): doc-review answers: a SQLite set is one native with
  one number; extraction failures report "not checked"; HTML exports are
  checked by their data blocks; RFC-0002's export manifest gains page
  hashes; file names may also use fixed names and role extensions.
- v1.0 (2026-12-08): first version, for v0.2.

## Summary

viewsesh v0.2 adds productions: a numbered package of PDFs and native
files with a load file, in the form e-discovery platforms take in. Every
page carries a Bates number, every native file gets a number and a slip
sheet, and the custody log records the numbers used. Exports also gain
page-level checks: each page's canonical text is hashed into the export's
content root, and `viewsesh verify` reports a page that was edited, dropped,
repeated or reordered.

## Motivation

The v0.1 exports of [RFC-0001](0001-architecture.md) tie each page to the
export data by its footer, but nothing checks that a rendered page matches
that data ([RFC-0002](0002-data-model-provenance-dedup.md) REQ-PRV-027).
Design review rounds 3 and 4 showed the gap: a page with edited text, or a
removed page with the rest renumbered, passes `verify`. The check needed a
defined page-text method and a parser for hostile PDFs, so it moved here.

Productions are how electronically stored information reaches the other
side and the court. The forensic research
([7141-10](../docs/research/7141-10-sweep-forensic-findings.md)) plans them
for v0.2: Bates numbers with a matter prefix and natives named by number
(F8), legacy hashes as matching fields only (F20), confidentiality legends
and privilege logs (F17), and identifiers a provider also holds (F14). The
claims rule still holds: viewsesh says what it did and how it is tested,
never that a production is admissible ([D7141-038](../docs/decisions.md)).

## Requirements

### Productions

IDs REQ-EXP-100 to 199 ([ranges](README.md#requirement-id-ranges)), keeping
`REQ-EXP-200` to `299` reserved for
[RFC-0009](0009-session-exports.md).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-100 | When a user produces sessions or a range, viewsesh shall number every page of every PDF in the production with one prefix and a zero-padded sequence (Bates number), with no gap or repeat across the production, and print the number on its page. [property] |
| REQ-EXP-101 | A production shall include the native source files of every produced record: each file version as one native, and each source set as one native whose members share its number and keep their role suffixes, each native with a slip-sheet page that prints its number and the SHA-256 and role of every file in it. [example] |
| REQ-EXP-102 | A production shall include a load file in CSV, and in Concordance DAT on request, with one row per document: first and last number, custodian, every occurrence path, SHA-256, MD5 and SHA-1 (labelled as matching fields only), the first and last primary timestamps as written with their zone source, and the session content root. [example] |
| REQ-EXP-103 | The `export` custody entry of a production shall record its prefix and its first and last number; a later production with the same prefix shall start after the highest number the custody log records for it. [property] |
| REQ-EXP-104 | Where the user sets a confidentiality legend for a production, every page of it shall print the legend. [example] |
| REQ-EXP-105 | Where records carry a privileged or withheld tag (built on the v0.2 overlay mechanism of D7141-013), a production shall replace each with a slip sheet carrying its number and the record hash, and shall include a privilege log with the number range, date and participants of each, and an empty basis column for counsel. [example] |
| REQ-EXP-106 | A corroboration export shall list, per session, the identifiers its provider also holds (from each adapter's catalog, such as Claude Code `requestId`, `message.id` and model) with the locators of their records. [example] |

### Page checks

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-107 | The export renderer shall compute each page's canonical text by the `page-text-v1` method of `docs/methodology.md` (the rendered transformation of the record byte ranges on that page, then its footer fields as canonical JSON) and list each page's SHA-256, in page order, in the export manifest's content. [property] |
| REQ-EXP-108 | `viewsesh verify` on a PDF export shall recompute each page's canonical text from the export data and compare its hash with the manifest, extract each page's text, apply `page-text-v1`, and report by page number every page that differs, is missing, is repeated or is out of order. [property] |

### Security

IDs REQ-SEC-200 to 249 ([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-200 | `viewsesh verify` shall treat a PDF or HTML export as hostile: it shall read it in a separate process that holds no library handle, with memory under 512 MiB, at most 100,000 pages and at most 64 MiB decompressed per stream by default, evaluating no code and loading no embedded font; if a limit is reached or the process fails, then it shall report "not checked: `<limit>`" for the pages concerned and exit 3. [example] |
| REQ-SEC-201 | Every file and directory name in a production shall be built only from the prefix, numbers, the fixed names of Design, "Production layout" and an extension set by the file's role, never from a stored path or a record value. [property] |

## Design

### Production layout

```text
<prefix>-production/
  pages/<prefix><first>-<prefix><last>.pdf   one file per print call
  natives/<prefix><n>.<ext>                  one per file version
  natives/<prefix><n>/<prefix><n>.db         one folder per source set, with
                                             -wal, -shm, -journal members
  loadfile.csv                               and loadfile.dat on request
  privilege-log.csv                          when records are withheld
  manifest.json                              the export manifest
  rows/, records/                            the rows and record bytes of
                                             RFC-0002 REQ-PRV-030
  <name>.custody.json                        beside each file (REQ-EXP-004)
```

- Numbers are zero-padded to 7 digits and the prefix matches
  `[A-Z0-9_-]{1,20}` (a matter ID, for example); both are settable per
  production.
- A session's pages are one document, even when it spans several PDF files
  ("file k of K", RFC-0001); each file is named by its first and last
  number. Each native is one document with a slip sheet.
- Natives are the stored bytes rebuilt byte for byte (RFC-0002
  REQ-STO-011). A set keeps its members together under one number, so it
  opens as it was kept. Extensions come from the file's role: `.jsonl` for
  line sources, `.db` and its role suffixes for sets, `.bin` otherwise.
- MD5 and SHA-1 are computed at export time from the rebuilt bytes and
  never used for integrity (7141-10 F20).

### Integration with v0.2 overlays and timestamps

Productions sit on top of v0.1 session exports
([RFC-0009](0009-session-exports.md)) and range exports
([RFC-0001](0001-architecture.md#exports)), keeping stored evidence append-only
while adding two v0.2 legal-delivery interfaces:

- **Redaction and privilege overlays (`#363`, D7141-013, REQ-EXP-105).**
  Non-destructive overlays preserve stored bytes in `viewsesh.db` (RFC-0002
  REQ-STO-016), remaining separate from v0.2 content deletion (`#367`,
  D7141-114). A redacted record renders through its overlay marked `REDACTED`
  beside the unredacted record's SHA-256; a privileged or withheld record
  renders as a numbered slip sheet carrying its Bates number and record hash,
  paired with `privilege-log.csv` (number range, date, participants and an
  empty basis column for counsel).
- **Offline-first trusted timestamp sidecars (`#362`, D7141-011).** Following
  [RFC-0002, "Trusted timestamp interface (v0.2)"](0002-data-model-provenance-dedup.md#trusted-timestamp-interface-v02),
  a production or export may include an offline RFC 3161 `.tsr` response and
  certificate chain beside `manifest.json` or `<name>.custody.json`, covering
  the SHA-256 digest of the export content root paired with its custody anchor
  (`<seq>:<entry_hash>`). `viewsesh verify` checks the token signature, message
  imprint and certificate chain offline against a user-supplied trust anchor
  and fails closed with an explicit reason on any missing, malformed, expired
  or mismatched token. Existing v0.1 manifests remain verifiable offline without
  change; contacting a network Time Stamping Authority lies outside viewsesh's
  offline boundary and waits on a separate commander decision before any
  network permission is added (D7141-024, D7141-061).

### User path and recovery case

- **User path — Production export with Bates numbering, slip sheets, load file
  and page verification.**
  - *Platform and version:* macOS (Apple silicon), Windows 11 and Ubuntu 26.04
    and 24.04 LTS; target v0.2 (`Status: Proposed`, `#361`).
  - *Flow:* The user selects sessions or a range, enters a matter prefix
    matching `[A-Z0-9_-]{1,20}`, an optional confidentiality legend and a
    destination folder. viewsesh reads the highest prior number for that prefix
    from the custody log (REQ-EXP-103), numbers every PDF page without gaps or
    repeats (REQ-EXP-100), prints the legend on every page (REQ-EXP-104),
    replaces privileged or withheld records with slip sheets and
    `privilege-log.csv` (REQ-EXP-105), exports rebuilt natives with slip sheets
    (REQ-EXP-101), writes `loadfile.csv` (and `loadfile.dat` on request,
    REQ-EXP-102) using only fixed safe names (REQ-SEC-201), hashes each page
    with `page-text-v1` into the manifest (REQ-EXP-107) and records the prefix
    and number range in the `export` custody entry (REQ-EXP-103).
  - *Requirement IDs and test layer:* REQ-EXP-100 to 105, 107 and REQ-SEC-201;
    golden production integration tests, property tests for numbering, naming
    and `page-text-v1`, and cross-OS E2E (`Test plan`).
  - *Remaining owner:* `#361` (paired with `#363` for overlays and `#362` for
    optional `.tsr` sidecars).
- **Recovery case — Tampered PDF or extractor limit failure in
  `viewsesh verify`.**
  - *Platform and version:* macOS (Apple silicon), Windows 11 and Ubuntu 26.04
    and 24.04 LTS; target v0.2 (`Status: Proposed`, `#361`).
  - *Flow and recovery:* `viewsesh verify` extracts PDF page text inside an
    isolated process holding no library handle (REQ-SEC-200). When a page is
    edited, dropped, duplicated or reordered, `viewsesh verify` reports every
    affected page number against its manifest `page-text-v1` hash
    (REQ-EXP-108). When a hostile PDF hits the 512 MiB memory cap, 100,000-page
    cap or 64 MiB decompressed-stream cap, or crashes the extractor,
    `viewsesh verify` reports `not checked: <limit>` for the affected pages and
    exits `3` (REQ-SEC-200). To recover, verify the export's `manifest.json`,
    `rows/` and `records/` data layer without PDF parsing and request a fresh
    production from the source library, leaving unchecked or mismatched PDFs
    unverified (D7141-038).
  - *Requirement IDs and test layer:* REQ-EXP-108 and REQ-SEC-200; tampered-PDF
    and hostile-PDF fault-injection suites across macOS, Windows and Linux
    (`Test plan`).
  - *Remaining owner:* `#361` (gated on the `pdfjs-dist` 6.5.438 extraction
    spike before acceptance).

### Page text and page hashes

`page-text-v1`, to be documented with its tests in the
[methodology](../docs/methodology.md) before this RFC is accepted (D7141-018),
takes the page's record byte ranges through the REQ-UI-028 transformation
registry, joins lines by LF, keeps whitespace runs inside a line, then
appends the footer fields as canonical JSON. The renderer knows each page's
byte ranges from its layout pass
([RFC-0001, "Exports"](0001-architecture.md#exports)), so the page hashes
are computed from data, not from the PDF.

`verify` checks two things:

1. **Data to manifest.** The canonical page texts recomputed from the export
   data match the manifest's page hashes, which the export content root
   covers. No PDF parsing is needed.
2. **PDF to data.** Each extracted page, normalized by `page-text-v1`,
   equals its canonical text. Extraction runs in the sandboxed process of
   REQ-SEC-200 with an extractor pinned by version and named in the
   manifest.

An HTML export has no pages (RFC-0001): `verify` reads its data blocks in
the process of REQ-SEC-200 and checks them against the manifest.

When page checks ship, two RFC-0002 changes come in the same release: the
export manifest's `content` and the export scope gain a `pages` list of page
hashes, and REQ-PRV-027's last clause ("does not check that a rendered page
matches its data") changes for exports that carry them.

### Not in this RFC

- RSMF 2.0 output (7141-10 F9): a separate RFC, once its licence and
  manifest schema are checked.
- Matters and legal holds (7141-10 F16): a separate v0.2 RFC; a production
  prefix needs no matter model.
- CASE/UCO export (7141-10 F21): no user has asked for it.

## Alternatives

- Page hashes computed from the PDF after printing: rejected; the hash then
  depends on the extractor, and a clean export can fail (design review
  round 4).
- Page hashes in a list outside the content root: rejected; nothing
  protects the list (design review round 4).
- Numbering records instead of pages: rejected; e-discovery practice
  numbers pages (7141-10 F8).
- Productions in v0.1: rejected; they need the v0.2 overlays for withheld
  records (D7141-013).

## Security and privacy

`verify` now parses PDFs and HTML that may come from the other side, so
REQ-SEC-200 confines the extractor. Production file names never come from
stored values (REQ-SEC-201, as RFC-0002 REQ-SEC-093). A production carries
only the produced records and their custody data; withheld records leave
only their hashes. Legacy hashes are matching fields, never integrity
claims.

## Test plan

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

## Unresolved questions

- Which PDF text extractor? Suggested answer: `pdfjs-dist`, pinned at
  6.5.438 and never below 6.2.108 (GHSA-hq66-cqwq-w95j affects 5.6.83 to
  6.2.107), per its
  [evaluation](../docs/engineering/tool-evaluations/pdfjs-dist.md):
  font faces off, every `getDocument` option set explicitly, never its
  viewer or scripting sandbox (pdf.js has no `eval` path since 5.7). The
  limits of REQ-SEC-200 are enforced by viewsesh's process, not by pdf.js
  options. The extractor version goes in the manifest.
- Does Chromium's `printToPDF` output extract back to the canonical page
  text on every OS? Suggested answer: a spike over the hostile fixtures
  before acceptance; if ligatures, line breaks, whitespace runs or
  right-to-left order differ, `page-text-v1` normalizes them and says so.
