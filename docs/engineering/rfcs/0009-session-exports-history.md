# RFC-0009 Version history: Session exports

- Supplement to: [RFC-0009](../../../rfcs/0009-session-exports.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0009)

## Versions

- v1.10 (2026-12-13, mission 717a-30-merge-only-and-features-sync), by pull
  request (D7141-056); no requirement changed: updates the unresolved-question
  citation from superseded REQ-SEC-151 to REQ-SEC-166 per RFC-0004 v1.24 and
  fixes MD060 table-separator spacing (D7141-049). Doc review
  57de-8-docrev-rfc-0009: replaces the duplicated turn-45 D7141-068 quote in
  "Motivation" with a link to `docs/decisions.md` (REQ-HRN-014), names
  RFC-0004 beside REQ-SEC-166 in "Unresolved questions", and reflows a
  ragged line break in "Security and privacy".
- v1.9 (2026-12-10, mission 7141-83-accept), by pull request (D7141-056);
  no requirement changed. The E2E row for a large export samples and
  reports main-process lag, and holds it to RFC-0001 REQ-STO-002 only in
  the performance run on the reference machine (RFC-0001 v1.18, session
  commander ruling 745c-2, D7141-149). "Relation to other RFCs" and
  "Message content" cite RFC-0001's new REQ-UI-119, the code block's edge
  marker split from REQ-UI-097.
- v1.8 (2026-12-09, mission 7141-76-oidc-docs), by pull request
  (D7141-056): new REQ-SEC-265 supersedes REQ-SEC-257 (D7141-041). Since
  RFC-0002 split its permissions requirement, REQ-SEC-061 covers macOS
  and Linux and REQ-SEC-094 Windows' inherited ACL, so an export on
  Windows keeps the ACL it inherits from the destination, as the library
  does (D7141-135; the session commander's ruling on RFI 2cd1-77-1,
  review after). The rest of REQ-SEC-257 is unchanged, its test row
  proves REQ-SEC-265, and "Custody" and "Security and privacy" cite
  REQ-SEC-265. RFC-0002's `export` entry row cites it too. Doc review
  a464-6: the threat paragraph of "Security and privacy" cites
  REQ-SEC-265 in place of 257; "Relation to other RFCs" names RFC-0002
  v1.14 for REQ-SEC-094; "Flow" says the export folder is owner-only on
  macOS and Linux and keeps its inherited ACL on Windows, and the
  owner-only question names macOS and Linux.
- v1.7 (2026-12-09, mission 7141-72-docs-followups), by pull request
  (D7141-056), no requirement ID or obligation changed: the build-hash
  placeholders in "Markdown file" and "JSON data file" are 64 hex, as
  RFC-0008's "Build identity" has them (SHA-256 object names); the
  REQ-EXP-200 to 202 test row runs RFC-0011 REQ-UI-236's automated
  accessibility check; each citation of a requirement that RFC-0001 v1.12
  or RFC-0002 v1.11 split now names the parts it means: in Motivation,
  REQ-EXP-205, 206, 214, 216, 219, 222, REQ-SEC-250, 255, 257, 258, 262
  and 263, "Relation to other RFCs", "Transcript order", "Message content"
  and "Alternatives".
- v1.6 (2026-12-09, mission 7141-59-accepted-fixes), by pull request
  (D7141-056), no requirement changed: the v1.5 line names session
  commander 7141, and the linkify-it question points to the test-only
  dependency question above it.
- v1.5 (2026-12-09, session commander 7141): the linkify-it question joins
  "Unresolved questions" (RFI 7141-51-5); accepted (D7141-099).
- v1.4 (2026-12-09, mission 7141-51-accept-fixes): requirement fixes from
  acceptance review 7141-50 (RFI 7141-50-4). `viewsesh export` exits in
  RFC-0001 REQ-CLI-004's order, so a busy writer lock gives 4, not 1
  (REQ-EXP-222); only Markdown and HTML session files label the anchor
  (REQ-EXP-226); "Transcript order" breaks every tie, cycles included,
  and puts a transcript with several parents under one that holds its
  spawning record; `--version` is `--shown-version`, clear of
  `viewsesh --version` (REQ-EXP-221); REQ-EXP-220 is an EARS sentence
  over the same library rows and custody head; a zipped folder that
  cannot be removed is reported (REQ-SEC-258). Design: lists and task
  items keep their numbers and boxes as escaped text; a heading level
  past 6 becomes 6; how the writer detects linkable text; one session's
  folder moves from the questions to "Layout" (D7141-068); the CLI's Node
  floor is cited, not copied (RFI 7141-49-2); the closed language list
  cites D7141-091. Design reviews 6868-1 and 6868-3. Doc review 6868-5
  made wording fixes to the list and heading rows of "Message content",
  the zip writer's Node floor and a CLI test row.
- v1.3 (2026-12-09, mission 7141-50-accept-review): wording fixes from
  acceptance review 806b-2, no requirement changed. The Summary and
  "Security and privacy" claim inert Markdown only in the viewers the
  tests cover (P8); the EXP range is 200 to 299; the references to
  RFC-0001, RFC-0002 and RFC-0004 name the first version of each that
  holds what this RFC uses (v1.8, v1.7 and v1.6), and `viewsesh export`
  takes REQ-CLI-001's `--wait` and `--migrate`; zip bytes match only for
  the same zlib build and runtime, since each sidecar holds its `runtime`.
  Doc review 806b-8 made the wording fixes: the Summary says the CLI
  matches the app in session, data and index files (REQ-EXP-220), and the
  stored-entries alternative no longer promises identical zips.
- v1.2 (2026-12-09, mission 7141-48-cross-sync): agrees with RFC-0001
  v1.8 and RFC-0002 v1.9, which closes three open questions:
  - RFC-0001 and RFC-0002 changes: RFC-0002 has the set anchor and
    `export-batch`, and RFC-0001 lets the CLI write HTML and Markdown,
    grants `--out`, and keeps the sidecar in `data/`.
  - the renderer gate: "message renderer" is now RFC-0001's "content
    renderer", and the "Message content" table is checked against its
    allow-list: inline HTML becomes a code span, as the renderer shows it.
    REQ-SEC-254 follows RFC-0001, which never decodes character
    references.
  - the language list: the closed list is the methodology's (v0.1 has no
    syntax highlighter).
  - also: `--session` takes RFC-0002's selector, and a reparse's effect on
    selectors and stems is stated (REQ-EXP-208, 221); exit codes follow
    RFC-0001 REQ-CLI-004 (REQ-EXP-222); RFC-0004 v1.6 maps this RFC's
    threats.
- v1.1 (2026-12-09): message content in Markdown and HTML exports is
  formatted by the app's renderer (D7141-072); Markdown carries it as
  neutralized Markdown inside a block quote. Design review 19b3-2 fixes:
  - round 1: padded code spans, front matter of computed values only, the
    set's chain in each custody sidecar, tzdata and ICU recorded, secret
    counts over the exported records, verify's index and completeness
    checks, `--version` in the CLI.
  - round 2: the Markdown writer's element table, a closed list of fence
    languages, linkify-it coverage, markers after every decoding step, the
    hidden-size count for formatted content, tabs in quoted fences, and
    acceptance gated on RFC-0001's renderer.
  - round 3: markers for character references that CommonMark maps to
    U+FFFD, a renderer version that covers the top-level-domain and
    language lists, and the renderer gate's owner.
- v1.0 (2026-12-09): first version, for v0.1.
