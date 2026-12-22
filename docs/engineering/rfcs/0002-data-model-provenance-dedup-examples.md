# RFC-0002 Examples: Data model, provenance and dedup

- Supplement to: [RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0002)

## EX-0002-01

Standard-library Python line-hash reference recipe (`line-hash.py`).

Recipe, in Python 3 with the standard library only (D7141-058), run as
`python3 -I line-hash.py <file> 42` (Windows: `py -3 -I`); REQ-PRV-029's
oracle uses the same code. It was checked on macOS on 2026-12-09 against
ten edge-case files (BOM, CRLF, lone CR, a final CR without LF, empty
lines, invalid UTF-8); REQ-PRV-029's test runs it on all three OSes.

```python
import hashlib, sys

n = int(sys.argv[2])
with open(sys.argv[1], "rb") as f:
    for i, line in enumerate(f, 1):  # binary lines end at LF only
        if i == n:
            break
    else:
        sys.exit("no line %d" % n)
if n == 1 and line.startswith(b"\xef\xbb\xbf"):
    line = line[3:]
    if not line:
        sys.exit("no line 1")
if line.endswith(b"\n"):
    line = line[:-1]
    if line.endswith(b"\r"):
        line = line[:-1]
print(hashlib.sha256(line).hexdigest())
```

## EX-0002-02

End-to-end synthetic source trace across the seven pipeline stages.

A synthetic source moves through seven stages: acquisition (read-only walk,
start/copy/end hashing, and occurrence recording), deterministic adapter
mapping (bytes to records, locators, and observations), deduplication (line
and file content addressing plus version relations), custody (append-only
`custody_log` entry and grouped custody root), verification (offline rebuild
and root recomputation), display (newest-parse view with provenance band),
and export (self-contained bundle with custody sidecar). The eight cases
below fix the stored effect, recovery path, custody/log/user-visible
consequences, and evidence limits across that pipeline:

1. **Duplicate copy (REQ-DED-001, 006, 010):**
   - *Stored effect:* Adds zero lines, files, versions, or records; adds one
     `acquisition`, its `occurrence` rows, and custody entries while keeping
     first-acquisition attribution on existing records.
   - *Recovery path:* Re-verify against stored hashes; content roots remain
     unchanged.
   - *Custody, log, and user-visible:* Custody log appends `ingest-started`
     and `ingest-completed` with the new acquisition custody root; provenance
     band lists every occurrence; UI and CLI report zero newly stored records.
   - *Evidence limits:* Shows identical bytes at two observed paths and times;
     attests nothing about origin prior to ingest (REQ-PRV-027).
2. **Same-key different record (REQ-DED-003, 005, 012, REQ-STO-015, 018):**
   - *Stored effect:* Both distinct byte sequences become distinct stored
     files and versions, both records stay stored, a `same-id` observation
     names both places and the shared natural key, and `version_relation`
     records `divergent` at the first differing byte offset or locator.
   - *Recovery path:* Re-derive relations and observations from stored bytes
     during `verify` (REQ-PRV-035) and compare both versions side by side.
   - *Custody, log, and user-visible:* The `same-id` observation enters the
     session or library content root (REQ-PRV-075); the provenance band and
     verification report display it as a factual observation.
   - *Evidence limits:* Records byte divergence only, leaving cause and
     admissibility to human reviewers (D7141-038).
3. **Unreadable claimed data (REQ-DED-009, REQ-PRV-010, 014, 059, 060,
   REQ-SEC-057, 081):**
   - *Stored effect:* An OS-unreadable file records an `occurrence` with
     outcome `unreadable` and the OS error, storing zero bytes while ingest
     continues. A readable but undecodable claimed file (encrypted `.pb`,
     `.jsonl.zst`) stores its raw bytes under identity `preserved:<file hash>`
     with one `byte-range` record and a `preserved` observation. Corrupt lines
     in a readable JSONL file become `unparsed` records that mark that parse
     `damaged`, whereas parse-limit `unparsed` records leave `damaged` clear.
   - *Recovery path:* Re-acquire once OS permissions allow, or reparse from
     preserved bytes in a future release (such as v0.2 `.pb` decryption).
   - *Custody, log, and user-visible:* Occurrence errors and `preserved` or
     `parse-limit` observations appear in custody and manifest roots and in
     UI/CLI summaries without halting unaffected files.
   - *Evidence limits:* OS-unreadable files carry zero content hashes;
     preserved files attest only to exact acquired bytes, leaving decoded
     semantics unproved.
4. **Unopened OS metadata (`.DS_Store`, `._*`; RFC-0003 REQ-ING-039, 040;
   D65ce-036, D65ce-037):**
   - *Stored effect:* Matched ahead of the credential list and all claim
     rules; the file stays unopened, unhashed, and unstored even on credential
     opt-in, producing one `occurrence` with outcome `skipped`, reason
     `os-metadata`, and null file hash.
   - *Recovery path:* Inspect OS metadata externally if needed; directories
     named `._*` remain traversable.
   - *Custody, log, and user-visible:* Enters the acquisition's
     `{"none": true}` custody group and acquisition custody root; absent from
     content roots, session views, and exports.
   - *Evidence limits:* Records directory-entry presence only, with zero file
     content or hash evidence.
5. **Failed rebuild (REQ-PRV-007, 008, 052, 053, REQ-STO-013, 030, 031):**
   - *Stored effect:* When rebuilt bytes hash differently from bytes as read,
     ingest rolls back the file (and its entire SQLite source set when part of
     a set), leaving zero partial rows committed.
   - *Recovery path:* Diagnose the splitter, store, or storage fault and
     re-ingest from the untouched source tree.
   - *Custody, log, and user-visible:* The ingest outcome entry records the
     failure (REQ-PRV-053), the product log records the diagnostic error, and
     unaffected files or sets continue.
   - *Evidence limits:* Prevents corruptly split bytes from entering
     `viewsesh.db`, while leaving the failed source unstored until re-ingested.
6. **Foreign SQLite isolation (REQ-PRV-002, 006, 050, 051, REQ-SEC-059, 060,
   084 to 086, 095):**
   - *Stored effect:* Source `.db`, `-wal`, `-shm`, and `-journal` files are
     acquired as one source set, stored byte-for-byte, and rebuilt into a
     process-private `work/<id>/` copy; an isolated parse process holding no
     library handle runs `PRAGMA quick_check` and queries under SQLite limits.
     Failed `quick_check` keeps the set unparsed; row-budget overflow stores
     zero records (`not parsed: <limit>`); a 60 s watchdog SIGKILL rolls back
     the set and marks affected sessions `incomplete`.
   - *Recovery path:* Inspect preserved raw SQLite bytes offline; working
     copies delete after use or via stale `owner.lock` cleanup after 60 s
     (REQ-SEC-091).
   - *Custody, log, and user-visible:* A watchdog stop lists the set hash
     under `watchdog` in the ingest outcome entry (without a `process-exit`
     entry); `verify --expect-root` exits 7 on incomplete roots while other
     sets proceed.
   - *Evidence limits:* SQLite queries read live rows only; freelist pages,
     deleted rows, and superseded WAL frames remain in stored bytes without
     records.
7. **Symlink controls (REQ-SEC-050, 051, 063, 069, 070, 072, 073):**
   - *Stored effect:* Ingest opens files without following links and skips
     symlinks and out-of-root targets, recording each as an `occurrence` with
     `type: symlink`, `link_target` text, and outcome `outside root, not
     followed` where applicable; handle device/inode mismatch aborts read with
     `changed during read`.
   - *Recovery path:* Ingest the target directory explicitly as its own chosen
     root when its files belong in scope.
   - *Custody, log, and user-visible:* Symlink occurrences enter the
     acquisition custody root; zero target bytes enter the store, views, or
     exports.
   - *Evidence limits:* Records link target text as observed at acquisition
     only; target existence and bytes at that time stay unverified.
8. **Record-derived timestamps (REQ-PRV-019, 062; RFC-0003 REQ-ING-010,
   030):**
   - *Stored effect:* Primary timestamps come strictly from the record's own
     bytes, keeping `ts_raw`, `ts_precision`, `ts_zone_source`, and
     `ts_source`; timestamps without a written zone store `ts_utc` as null.
   - *Recovery path:* Display and exports show `ts_raw` with explicit
     precision, zone labels, and `tzdata` version while OS file times remain
     separate on `occurrence`.
   - *Custody, log, and user-visible:* The provenance band and exports
     distinguish `ts_raw` (asserted by writer) from `ts_utc` (computed by
     viewsesh) and OS times (observed at acquisition).
   - *Evidence limits:* Record timestamps reflect the writer's clock at write
     time rather than an independently trusted clock.
