# RFC-0013 Reference: Application files and logging

- Supplement to: [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0013)

## REF-0013-02

Resolved RFC-0013 questions (closed in v1.6).

Version 1.5 answered these questions. Version 1.6 closed them.

- **Question 3, first part: does a mapped network drive resolve to a
  `\\` path?** Yes: with `fs.realpathSync.native`, a loopback share
  mapped as a drive letter by an elevated administrator gave its UNC
  path on Windows Server 2025 and Windows 11 25H2 (spike S7).
- **Question 13, macOS indexing.** D7141-133 asks for a marker with the
  same name on every OS, and none keeps Spotlight out of the library
  ([RFC-0013, "Backups and
  indexers"](../../../rfcs/0013-application-files-and-logging.md#backups-and-indexers)).
  D7141-146 (RFI 7141-123): no macOS-only marker, and the first-run notice
  says that Spotlight may index the library's file names and sizes in
  Application Support and extracts no text (RFC-0001 REQ-UI-115).
