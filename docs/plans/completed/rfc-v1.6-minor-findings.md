# Plan: minor design-review findings for RFC-0001 and RFC-0002 v1.6

**Intent**: **Purpose**: Record what became of the 36 minor findings of
design review round 2 (mission 7141-19), so the next revision of RFC-0001
and RFC-0002 acts on the open ones and nothing is lost. **Scope**: Each
finding's state and what the next revision does with it. NOT the findings'
full text (the review output in the session scratch). NOT new design reviews:
they stopped on the commander's word ("2 rounds of reviews is fine so stop
soon"). **Audience**: Whoever writes RFC-0001 and RFC-0002 v1.6.

v1.6 (2026-12-09): m19 and m30 done by RFC-0001 v1.12 and RFC-0002 v1.11
(mission 7141-63-req-splits); the States paragraph notes their ID splits.
v1.5 (2026-12-08): m17, m25, m26, m32, m33, m34 and m36 done; m23's
`record.meta` bound made; m12's question and risk statement added. v1.4: m2,
m3, m6, m7, m11, m14 and m15 done. v1.3: m24, m35 and m28 done. v1.2: m21,
m22 and m31 done; m8 and m13 completed after review. v1.1: the first RFC-0001
v1.6 batch marked done. v1.0 (2026-12-08), session commander 7141. An issue
replaces this file once the repository is pushed (D7141-010).

States: **fixed** (v1.5 already meets the finding), **done** (a later
revision made the change), **next** (v1.6 makes the change), **question**
(v1.6 adds an unresolved question with a suggested answer). "High" marks
findings about facts that cannot be recovered later, security, or a missing
test oracle. Requirement IDs are those of the revision that made the change:
RFC-0001 v1.12 and RFC-0002 v1.11 split many of them, and their version
entries map each split.

## RFC-0001

| # | Finding | State | v1.6 change |
| --- | --------- | ------- | ------------- |
| m1 | The band has no range when one record is taller than the screen | fixed | REQ-UI-044: the locator of the record covering the viewport and the visible byte range |
| m2 | No default version when versions extend or diverge | done | REQ-UI-052: open the longest version of an extends chain, else the one with the earliest first acquisition; show "version k of n"; never merge |
| m3 | The raw panel calls a `sqlite-row` record's canonical JSON its bytes | done | REQ-UI-025: a `sqlite-row` record is labelled as viewsesh's canonical form, with table, rowid and file hash |
| m4, m18 | REQ-UI-021's "previous record" is undefined; mixed precisions misfire; REQ-UI-026 misses some invisible code points (high) | done | REQ-UI-021: compare with the nearest earlier record in the same file that has a parsed time, at the coarser precision; never mark records without one. REQ-UI-026 adds U+2028, U+2029, the variation selectors and the Hangul fillers |
| m5 | What the CLI `export` produces | fixed | REQ-CLI-001: JSON only; rendered formats stay in the app |
| m6 | Writer-asserted gutter values and the render time read as fact | done | REQ-UI-053: class marks on writer-asserted gutter values; the band's render time is labelled as the local clock, unverified |
| m7 | Confusable characters from mixed scripts are not marked | done | Methodology v0.6, "Known limitations" |
| m8 | `GrantFileProtocolExtraPrivileges` fuse on; debugging switches allowed (high) | done | REQ-SEC-014 turns the fuse off; REQ-SEC-019: a release build exits on `--remote-debugging-port`, `--remote-debugging-pipe`, `--inspect`, `--inspect-brk` or `--js-flags`; "Security and privacy" states ASAR integrity's limits on Linux and for unsigned builds |
| m9 | CLI JSON output passes C1 controls and bidi code points to a terminal (high) | done | REQ-CLI-005: escape every REQ-UI-026 code point as `\uXXXX` in JSON output; `--raw` to a terminal exits 2 |
| m10 | REQ-EXP-006 writes U+2028 and U+2029 as `\u00XX`, which cannot be done (high) | done | REQ-EXP-006 names each escape: `\u003c`, `\u003e`, `\u0026`, `\u2028`, `\u2029` |
| m11 | An environment-variable library path and the Electron patch cadence live only in prose | done | REQ-UI-054: the status bar names the variable that set the library path. The patch cadence stays in RFC-0001 "Versions and patches" until a release checklist exists. No custody entry for the path's source: it is not a location change |
| m12 | The utility process parses hostile input with full Node privileges | question | Spike Node's permission model for the utility process and the CLI; adopt it if `utilityProcess` supports it |
| m13 | Product logs: no place, mode or content rule (high) | done | REQ-SEC-020: logs inside the library, owner-only, no record content, sources by hash and locator; REQ-SEC-003 and 007 log hosts, URLs and rejected paths only as hashes |
| m14 | Content can imitate the band in a cropped screenshot | done | REQ-UI-055: band and gutter outside the content column, in tokens content never uses; the methodology says a band is verified against the store, never read off the image |
| m15 | How bundled documents are shown under REQ-SEC-005 and 011 | done | REQ-UI-056: build-time HTML in an in-app view; REQ-SEC-011 allows one listed module |
| m16 | Custody events missing from REQ-PRV-020 | fixed | REQ-PRV-020 and the `location-change` and `process-exit` events |
| m17 | Test gaps: bundle scan fails on React; the CSP test is vacuous; no settings spy; no pseudo-terminal | done | Lint over first-party source; CSP tested through a test-only hook; a spy on harness settings paths (the REQ-UI-010 test row). Release-artifact packaging test: fixed; CLI tests on a pseudo-terminal: done |
| m19 | Compound requirements, wrong tags, ID ranges | done | RFC-0001 v1.12 and RFC-0002 v1.11 split them, one obligation per ID (D7141-041; mission 7141-63-req-splits), and retag. ID ranges: fixed, `rfcs/README.md` reserves every area |
| m20 | The HTML export CSP blocks its fonts | done | REQ-EXP-007 adds `font-src data:`; the style hash is fixed |

## RFC-0002

| # | Finding | State | v1.6 change |
| --- | --------- | ------- | ------------- |
| m21 | Owner, mode, inode, volume and extended attributes are not recorded (high: lost after ingest) | done | The `occurrence` form adds `owner`, `mode`, `os_file_id`, `os_volume_id` and `xattrs` (names and value hashes), null where the OS has none |
| m22 | The methodology does not say the acquiring clock is unverified or that builds are not reproducible | done | Methodology v0.5 states both |
| m23, m29 | Long tokens in the search index and long uninterpreted paths break REQ-STO-014 | fixed | The shadow-table exception and `[offset, length]` references (fixed); v1.6 also stores `record.meta` values of 64 bytes or more as hashes |
| m24, m35 | Assumed zones; classes for every column (high: no oracle) | done | No zone is assumed (fixed); Design, "Field classes" gives every row-form key one class, and REQ-PRV-018's test iterates it |
| m25 | The `same-id` observation is not calibrated on the corpus | done | The corpus tier reports the count of `same-id` observations; RFC-0003's natural keys avoid the benign repeats found so far |
| m26 | Credential-list names and how they match | done | The list adds `secrets.json` and `.gemini/config/config.json`; a name matches the file name case-insensitively, a path the path under the root. RFC-0003 adds a name and the leading-dot rule; reading named keys of `state.vscdb` waits for v0.2 |
| m27 | SQLite limits and statement time bound unnamed | fixed | "SQLite limits", REQ-SEC-060 parse process and watchdog |
| m28 | A library in an existing folder: recursive permission changes, leftover working copies (high) | done | REQ-SEC-067: a non-empty folder that holds no library is refused; REQ-SEC-068: permissions are checked, never changed recursively, and leftover working copies are deleted and logged |
| m30 | Compound requirements and EARS form | done | As m19 |
| m31 | Line edge cases without an oracle (high) | done | Final LF: fixed. REQ-PRV-014: an empty line is `unparsed` and marks its file damaged; a line left `unparsed` only by a parse limit does not. REQ-PRV-008: a failed rebuild rolls back the file, or the whole set that holds it. Test rows name the fixtures |
| m32 | REQ-PRV-012 counts what, and where | done | REQ-PRV-012: occurrences in newly stored lines, per pattern ID and list version, in the ingest report and the outcome custody entry |
| m33 | Consistency checks for tampered transcripts | done | Dangling references are derived values (RFC-0003 REQ-ING-014); a tampered-fixture test row maps REQ-DED-005 |
| m34 | "One copy per file: 6.04 GB" misstates the research | done | Restated: lines keep every distinct copy rebuildable in 2.16 GB; whole-file storage was not measured |
| m36 | ID ranges; the custody `utc` format | done | Ranges: fixed (m19); custody `utc` is RFC 3339 with milliseconds and `Z` |
