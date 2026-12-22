# RFC-0010 Diagrams: Updates

- Supplement to: [RFC-0010](../../../rfcs/0010-updates.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0010)

## FIG-0010-01

Main-process and update-process component layout.

```text
main process
  scheduler        mode, timer, off switches, first-run gate
                   (REQ-UPD-002 to 005)
  install module   the only importer of autoUpdater (REQ-SEC-309)
update process     Electron utilityProcess, started per check, then ended
  network module   the only importer of an HTTP client; hosts, redirects,
                   headers, timeouts (REQ-SEC-301, 302, 313, 314)
  verifier         signatures, manifest rules, size and SHA-256
                   (REQ-SEC-304 to 306)
```
