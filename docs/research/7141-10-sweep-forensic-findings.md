# Forensic and legal fitness sweep for viewsesh

**Intent**: **Purpose**: List what standards bodies, rules of evidence and
procedure, courts and e-discovery practice expect of a tool whose output is
used in legal matters, compare it with the viewsesh plan, and mark each
finding adopt now / plan / reject with a reason. **Scope**: The forensic and
legal angle only (US Federal Rules of Evidence 901, 902(13), 902(14), 702,
1001 and proposed 707 and 901(c); Federal Rules of Civil Procedure 34 and
37(e); Daubert; NIST CFTT; SWGDE; ISO/IEC 27037, 27041, 27042, 27050; chain
of custody; Bates numbering; e-discovery load and chat formats; hashing;
time zones; preservation and production of AI chat logs). NOT vendor,
academic or practitioner agentic-development techniques (sweeps 7141-7 to
7141-9). NOT harness file formats (missions 7141-1 to 7141-3). **Audience**:
Session commander 7141, who folds the findings into
[methodology.md](../methodology.md) v1.0 (its "Applicable standards" row
names this mission), the RFCs and
[agentic-development.md](../engineering/agentic-development.md) v1.2.

v1.0 (2026-12-08), mission 7141-10-sweep-forensic.

**Not legal advice.** This note reports what rules, standards, courts and
practitioners say, with citations, and what that implies for the software.
Whether any output is admissible in a given matter is for counsel and the
court.

**How sources were read.** Every cited source was read in the
chrome-devtools browser on 2026-12-08 unless the Sources list says
otherwise; quotes are copied from the page text. WebSearch only found pages.
No WebFetch was used. Sources dated before 2025-07 are marked "older"; the
standards and rule texts are old by nature and are still the current
versions unless noted.

**Coverage key** (column "Already covered?"): AD = agentic-development.md
v1.1 section letter; M = [methodology.md](../methodology.md) v0.1; D7141-NNN =
[decisions.md](../decisions.md);
[7141-1](7141-1-cc-format-claude-code-format.md),
[7141-2](7141-2-cursor-db-cursor-agent-store.md) = the format research
notes in this directory. Cost: S (under a day of agent work), M (days),
L (weeks).

## Findings

| # | Technique or gap | What it is | Evidence (quote, URL, date) | How viewsesh applies it | Cost | Already covered? | Decision |
|---|------------------|-----------|------------------------------|-------------------------|------|------------------|----------|
| F1 | Validation package per release (CFTT-style tool specification plus a published test report) | Forensic tools are trusted because their functions are specified as requirements, assertions and test cases, tested, and the report published. Daubert asks whether a technique has been tested, its error rate, and its standards and controls | NIST CFTT: "NIST and law enforcement staff develops a requirements, assertions and test cases document (called the tool category specification)"; the test process ends with "NIST produces test report" (<https://www.nist.gov/itl/csd/secure-systems-and-applications/computer-forensics-tool-testing-program-cftt/cftt-general-0>, updated 2026-05-01). ISO/IEC 27041:2015: "providing evidence that implementations of methods can be shown to satisfy requirements" (<https://www.iso.org/standard/44405.html>, older). FRE 702 committee note on Daubert: "(3) the known or potential rate of error of the technique or theory when applied; (4) the existence and maintenance of standards and controls" (<https://www.law.cornell.edu/rules/fre/rule_702>) | A "viewsesh tool specification" in CFTT shape: functions (acquire, parse, dedup, store, render, export, verify), each with EARS requirements, assertions and test IDs. Each release publishes a validation report: results per requirement, a synthetic reference dataset with known answers (in the manner of NIST CFReDS), corpus-tier aggregates stated as measured error rates (parse failures, uninterpreted record types), and known limitations. The corpus itself stays private | M | Partly: M principle 5 ("Each release publishes the results of its test suite"); AD A (EARS, traceability) and D (corpus tier "doubles as the tool-validation report"). Missing: the specification document, reference dataset with ground truth, error rates named as such, limitations | **adopt now**: the parts exist; fixing the report's shape now turns every test into validation evidence from v0.1 |
| F2 | Prove the source is never modified (the write-blocker principle) | A forensic tool must not change the evidence it reads; write protection is a core CFTT test category | CFTT: investigations "are separated into discrete functions or categories, such as hard disk write protection, disk imaging, string searching" (CFTT URL above). ISO/IEC 27037:2012 covers "identification, collection, acquisition and preservation of potential digital evidence" (<https://www.iso.org/standard/44381.html>, older) | A CI test hashes every file and records size and mtime of a synthetic source tree before and after ingest, and fails on any difference, including new files such as `-wal`/`-shm`. Ingest re-hashes each source after copying and records a warning if it changed during acquisition (a live Claude Code session file can grow while being read) | S | Principle stated: M principle 2 ("Sources are read, never written"). Not tested: AD D "Lossless round trip" proves the copy, not the untouched source | **adopt now**: cheap, and a tool that alters its evidence fails the first question an opposing expert asks |
| F3 | Acquire SQLite sources as a file set; never open the original | Opening a WAL-mode database can create `-wal`/`-shm` files beside it; closing the last connection checkpoints and deletes the WAL | SQLite: a read-only WAL database can be read if "There is write permission on the directory containing the database so that the -shm and -wal files can be created"; "When the last connection to a database closes, that connection does one last checkpoint and then deletes the WAL and its associated shared-memory file" (<https://www.sqlite.org/wal.html>). `immutable=1`: "SQLite always opens immutable database files read-only and it skips all file locking and change detection" (<https://www.sqlite.org/uri.html>) | Confirms the existing design: copy `store.db` with `-wal`, `-shm` and journal byte for byte, hash each, open only the copy. Add: the copied WAL is preserved as evidence, and the adapter conformance suite asserts that nothing appears or changes in the source directory (F2) | S | Yes: M principle 2; 7141-2 ("Never open evidence in place"). Missing: the conformance assertion | **adopt now** (the test only) |
| F4 | Acquisition record: who, what, when, where, with which tool | Each acquired source carries the facts an examiner records at collection, so the process can be scrutinised | ISO/IEC 27042:2015: "recording sufficient information to allow such processes to be subjected to independent scrutiny when required" (<https://www.iso.org/standard/44406.html>, older, under review). CASE: "keeping track of when, where and who used which tools to perform investigative actions on data sources" (<https://caseontology.org/>) | Add to the record M already lists: the custodian (whose account and machine the data came from, which may differ from the user running ingest), the acquiring machine's IANA time zone, acquisition start and end, viewsesh build hash and adapter version, and the source re-hash result (F2) | S | Mostly: M "Acquisition record" (path, size, file times, SHA-256, UTC time, host, OS, version, user). Missing: custodian, time zone, build and adapter identity, end-of-acquisition re-hash | **adopt now**: schema fields for RFC-0002; they cannot be recovered later |
| F5 | Deduplication keeps every source location | E-discovery deduplicates bytes but records every custodian and path that held a copy, and the dedup method used | Relativity field reference: "All Custodians ... All custodians, deduped and master, associated with a file"; "All Paths/Locations ... This is the same as DeDuped Paths except that the virtual path of the current document is appended to the end of the list" (<https://help.relativity.com/Server2024/Content/Relativity/Processing/Mapping_processing_fields.htm>). "When you select Custodial as the deduplication method ... documents that are duplicates of documents owned by the custodian specified on the data source aren't published" (<https://help.relativity.com/RelativityOne/Content/Relativity/Processing/Deduplication_considerations.htm>) | Dedup is storage-level only: one copy of the bytes, plus an occurrence row for every (source path, custodian, acquisition) that held them, each with its own file times. UI and exports list all locations. Divergent copies stay separate versions | S | Partly: D7141-007, D7141-008; AD D ("dedup never drops a distinct record"); 7141-1 (transcript versions, "keep divergent copies as versions"). Missing: occurrences and custodians as first-class provenance | **adopt now**: losing where a duplicate came from loses custody facts; a schema decision for RFC-0002 |
| F6 | Time: keep the original, normalise, label the zone | The time zone chosen changes which records fall in a date range and whether copies deduplicate; productions record the zone used | eDiscovery Daily (2015-03-26, older): if the time zone "is not standardized across the entire collection ... two copies of the same email ... would fail to be de-duplicated" (<https://cloudnine.com/ediscoverydaily/electronic-discovery/what-time-is-it-that-is-an-important-question-when-it-comes-to-your-document-collection-ediscovery-best-practices/>). Relativity: "Time Zone Offset ... populated with the UTC offset value of the time zone chosen in the processing profile" (Relativity field reference above). RFC 9557 extends RFC 3339 "for representing additional information, including a time zone" (<https://www.rfc-editor.org/rfc/rfc9557.html>, April 2024, older) | Store each timestamp exactly as written plus a parsed UTC instant; never hash or dedup on a converted value. Display and exports name the zone (IANA name, not only an offset), with a per-matter display zone. State that transcript timestamps come from the client machine's clock and are not independently verified | S | Planned: M "Planned" (time zones and clock sources in RFC-0002); 7141-1 (timestamps are UTC with `Z`; "show timestamps verbatim") | **adopt now** in RFC-0002: the parser is being written; retrofitting changes stored data |
| F7 | Rendering fidelity, and provenance inside every screenshot | For ESI, visual output counts as an "original" only if it accurately reflects the data; screenshots are a founding use case | FRE 1001(d): "For electronically stored information, 'original' means any printout — or other output readable by sight — if it accurately reflects the information"; 1001(e): a "duplicate" is a counterpart "that accurately reproduces the original" (<https://www.law.cornell.edu/rules/fre/rule_1001>) | No silent hiding: truncated, collapsed or lazy-loaded content shows a visible marker and a count. Every screenshot and PDF page carries a footer: session ID, record range, SHA-256 of the records shown, viewsesh version, render time, so a screenshot found alone can be traced and re-verified. The methods doc lists every transformation the viewer applies (escaping, wrapping, highlighting, collapsing) | M | Partly: M principle 3 (each line traces to file, line, offset, hash); M manifest in export footers (D7141-011); AD I (Trojan Source shown), AD D (visual regression). Missing: provenance inside screenshots, truncation markers, transformation list | **adopt now**: a screenshot without provenance is the weakest exhibit |
| F8 | Production numbering and production packages | Produced items get unique sequential identifiers (Bates numbers) with a matter prefix; ESI is produced as ordinarily kept or in a reasonably usable form | Magnet Forensics (2026-07-20): "Bates numbering is the process of assigning a unique, sequential identifier to every page in a document set", with "Custom prefixes and suffixes, such as case numbers, matter identifiers" (<https://www.magnetforensics.com/blog/why-bates-numbering-still-matters-in-modern-investigations-and-ediscovery/>). FRCP 34(b)(2)(E)(ii): "a form or forms in which it is ordinarily maintained or in a reasonably usable form or forms" (<https://www.law.cornell.edu/rules/frcp/rule_34>) | Export package: PDF with a configurable prefix and zero-padded number stamped on each page; native files (JSONL, SQLite file set) named by number; a metadata file (CSV, and a Concordance-style DAT on request) with number, custodian, all locations, hashes, times and zone. Numbers are recorded in the custody log (F19) | M | Planned: M "Planned" (Bates numbering, RFC-0002 and RFC-0003) | **plan** (v0.2 export RFC): needs F4 to F7 first |
| F9 | Chat-native production format (RSMF) | Review platforms ingest chats as RSMF, a normalised container for "short message" data | Relativity: "A RSMF file is an RFC 5322 (Internet Message Format) standards compliant file that encapsulates normalized short message data ... Almost any data that resembles a chat or conversation can be converted into an RSMF" (<https://help.relativity.com/RelativityOne/Content/System_Guides/Relativity_Short_Message_Format/Relativity_short_message_format.htm>) | An RSMF 2.0 exporter: one conversation per session; participants user, assistant and each tool; tool calls and results as messages or attachments; viewsesh hashes in custom fields | M | No | **plan**: high value to e-discovery users; the specification's licence and manifest schema are unknown and must be checked first |
| F10 | Certification-ready hash verification report (FRE 902(14), 902(13)) | Copied data can be self-authenticated by a qualified person's certification that it was verified by "a process of digital identification", typically hash comparison | FRE 902(14): "Data copied from an electronic device, storage medium, or file, if authenticated by a process of digital identification, as shown by a certification of a qualified person"; 2017 committee note: "identical hash values for the original and copy reliably attest to the fact that they are exact duplicates" (<https://www.law.cornell.edu/rules/fre/rule_902>) | `viewsesh verify --report` writes a plain-language report: each source and stored copy, algorithm, both values, match or mismatch, when and where the check ran, tool version, manifest root hash. It is the factual input a qualified person reviews before signing; viewsesh does not write the certification. Until RFC 3161 timestamps (v0.2, D7141-011), the report tells the user to record the manifest root hash outside the machine (for example, sent to counsel) | S | Partly: D7141-011, M "Integrity manifest" (`viewsesh verify` reports mismatches). Missing: the human-readable report | **adopt now**: a small step on D7141-011 that makes it usable by whoever certifies |
| F11 | Process description that supports FRE 901(b)(9) and 902(13) | Output of a process can be authenticated by "evidence describing a process or system and showing that it produces an accurate result"; 902(13) lets that foundation come by certification | FRE 901(b)(9): "Evidence describing a process or system and showing that it produces an accurate result" (<https://www.law.cornell.edu/rules/fre/rule_901>). 902(13) committee note: "The Rule specifically allows the authenticity foundation that satisfies Rule 901(b)(9) to be established by a certification" and "A challenge to the authenticity of electronic evidence may require technical information about the system or process at issue" (FRE 902 URL above) | In methodology v1.0: for each step, what it does, what it cannot show, and the test IDs that show it "produces an accurate result" (F1); a limitations section; the transformation list (F7); the scope statement (F13) | S | Yes in form: M exists (D7141-018, "written so an examiner or expert can describe and reproduce it"). Missing: claim-to-test links, limitations, the standards map below | **adopt now** (methodology v1.0) |
| F12 | Version-aware interpretation of artifacts | The meaning of an artifact can change when the software that wrote it changes | NIST IR 8354 (2022, older): "examiners need to understand that as software (operating systems and applications) are revised the meaning and significance of digital artifacts created by the software can change over time" (<https://www.nist.gov/publications/digital-investigation-techniques-nist-scientific-foundation-review>) | Each record keeps the harness version that wrote it and the adapter version that parsed it. A per-harness field-semantics document says what each field means and in which version range; unknown fields and types are kept verbatim and shown as "uninterpreted" | S | Partly: 7141-1 (62 Claude Code versions; "keep unknown types and fields; schema is open; tests per version era"); AD D (adapter conformance) | **adopt now**: an interpretation without a version is open to challenge |
| F13 | State the scope of attestation; report inconsistencies as observations | Authentication shows where an item came from, not that its content is reliable. Transcripts are plain files a user can edit before ingest. Courts are preparing rules for fabricated or altered electronic evidence | 902(13) committee note: "a certification authenticating a computer output, such as a spreadsheet, does not preclude an objection that the information produced is unreliable—the authentication establishes only that the output came from the computer" (FRE 902 URL above). Proposed FRE 901(c) "would govern 'potentially fabricated or altered electronic evidence'" (<https://library.law.uic.edu/news-stories/a-deepfake-evidentiary-rule-just-in-case/>, 2025-07-03) | Every export and the methods doc state: viewsesh attests the bytes are unchanged since ingest; it does not attest to anything before ingest. Consistency checks report observations, never conclusions: broken parent links, one record ID with different content in two files, malformed lines. Each check is calibrated against the corpus baseline first: 7141-1 found file order differs from timestamp order in 1,783 of 2,175 files, so timestamp inversions are normal and must not be flagged as anomalies. Add synthetic tampered fixtures | M | Partly: 7141-1 ("flag inversions, never reorder silently"). Missing: the scope statement, tampered fixtures, baseline-calibrated checks | **adopt now** for the scope statement (S); **plan** for the checks (M, after RFC-0002) |
| F14 | Surface identifiers that let others corroborate | Courts have let parties subpoena AI providers for a user's AI communications; provider-side identifiers let counsel ask for matching server records | Clifford Chance (2026-12-04): "the US court allowed the plaintiff to serve subpoenas on four AI providers seeking the defendant's AI communications within the categories found to be relevant, including any that had since been deleted" (<https://www.cliffordchance.com/insights/resources/blogs/talking-tech/en/articles/2026/12/ai-communications-in-litigation-is-your-document-hold-ready.html>) | Index and show, per record, the identifiers a provider also holds (Claude Code: `requestId`, `message.id`, model, per 7141-1), and link sessions to git commits that cite them (the `Agent-Session` trailer, AD J). A "corroboration" export lists them per session | S | Partly: 7141-1 lists the fields for display. Missing: their purpose as corroboration and the export | **plan**: cheap once the parsers exist |
| F15 | Preservation warning: transcripts are deleted by default | Claude Code deletes local transcripts after 30 days unless configured; a party that fails to take reasonable steps to preserve ESI faces Rule 37(e) measures; firms now advise holds that name AI tools | Claude Code docs: "Claude Code clients store session transcripts locally in plaintext under `~/.claude/projects/` for 30 days by default to enable session resumption. Adjust the period with `cleanupPeriodDays`" (<https://code.claude.com/docs/en/data-usage.md>). FRCP 37(e): "If electronically stored information that should have been preserved in the anticipation or conduct of litigation is lost because a party failed to take reasonable steps to preserve it" (<https://www.law.cornell.edu/rules/frcp/rule_37>). Clifford Chance (2026-12-04): "Where AI interactions are subject to short retention periods, organisations will need to act promptly to protect records before they are deleted" | On first run and each ingest, read the harness retention setting where one exists (Claude Code `cleanupPeriodDays`), show how many days the oldest un-ingested transcript has left, and offer "preserve now". A user doc, "Preserving agent sessions", says per harness where sessions live and how retention works, marking unknowns. viewsesh never changes harness settings | S | No | **adopt now**: the likeliest real loss of evidence is deletion before ingest |
| F16 | Matter, custodian and legal-hold model | E-discovery organises ESI by matter and custodian across its whole lifecycle | ISO/IEC 27050-3:2020: "identification, preservation, collection, processing, review, analysis and production of electronically stored information (ESI) ... from its initial creation through to final disposition" (<https://www.iso.org/standard/78648.html>, older, under review) | Acquisitions belong to a matter and a custodian (F4). A matter on hold cannot have records deleted; every deletion outside a hold is logged with its reason. Exports are per matter | M | No | **plan**: custodian field now (F4); matter and hold in a v0.2 RFC |
| F17 | Confidentiality and privilege designations; privilege log | AI chats are compelled in discovery under protective orders; whether a client's AI chats are privileged is contested | ABA Journal (2026-01-08): OpenAI must produce 20 million ChatGPT logs; the court relied on "limiting the plaintiffs' discovery request to 20 million chat logs, OpenAI's 'de-identification' of the chat log sample, and an existing protective order" (<https://www.abajournal.com/news/article/chatgpt-creator-must-turn-over-20m-chat-logs-in-copyright-litigation-federal-judge-says>). Lawfare (2026-03-30) on United States v. Heppner: the ruling "found that documents created by a criminal defendant using Claude are not protected by attorney-client privilege or the work product doctrine", while "a magistrate judge in the Eastern District of Michigan ... held that a self-represented litigant's exchanges with ChatGPT were protected by this doctrine" (<https://www.lawfaremedia.org/article/ai-and-privilege-after-united-states-v.-heppner>) | Exports carry a per-matter confidentiality legend; records can be tagged privileged or withheld; an export can omit them with a slip sheet and emit a privilege log (number range, date, participants, a basis field left for counsel). Builds on the v0.2 redaction overlays | M | No (D7141-013 covers redaction only) | **plan** (with D7141-013 in v0.2): needs the export RFC (F8) |
| F18 | Keep output non-inferential (proposed FRE 707) | Proposed Rule 707 would make machine output offered without an expert meet Rule 702; outputs of basic instruments are excluded. Sent back for revision in June 2026; not adopted | Proposed text: "Where machine-generated evidence is offered without an expert witness and would be subject to Rule 702 if testified to by a witness, the court must find that the evidence satisfies the requirements of Rule 702(a)-(d). This rule does not apply to the output of basic scientific instruments" (<https://library.law.uic.edu/news-stories/proposed-new-fre-707>, 2025-07-03). Status: "June 3-4 2026: The Standing Committee decided not to recommend action on Rule 707 at this time, sending it back for revision" (<https://www.proskauer.com/blog/machine-generated-evidence-challenges-the-federal-rules-inside-the-contested-proposed-federal-rule-of-evidence-707>, 2026-07-29) | Output stays a faithful display of recorded data. Derived values (counts, durations, token or cost totals, files-touched lists) are labelled "derived", with method in the methods doc and a test. No summaries, classifications or conclusions about what an agent "did" | S | Mostly: AD "No LLM calls inside the product". Missing: labelling of derived values | **adopt now**: keeps viewsesh on the "instrument" side of the line |
| F19 | Custody log covers exports and verifications, not only ingest | Chain of custody records every handling of the evidence: who did what, when, with which tool | CASE: results "can be traced back to their source(s), keeping track of when, where and who used which tools to perform investigative actions on data sources" (<https://caseontology.org/>) | Extend the hash-chained ingest log to every action that changes or releases data: ingest, re-verify, export (with the export's hash and number range), redaction (v0.2), hold changes, deletion. Each entry: OS user, machine, tool version, UTC time, inputs and outputs by hash | S | Partly: D7141-011, M "Acquisition record" (hash-chained ingest log) | **adopt now**: same log, more event types |
| F20 | Legacy hash fields for e-discovery interoperability | Review platforms carry MD5, SHA-1 and SHA-256 per native file; NIST says SHA-1 should be phased out for security uses by 2030 | Relativity: "MD5/SHA1/SHA256 hashes—provide a checksum of the physical native file" (Relativity dedup URL above). NIST (2022-12-15, older): "SHA-1 should be phased out by Dec. 31, 2030, in favor of the more secure SHA-2 and SHA-3 groups of algorithms" (<https://www.nist.gov/news-events/news/2022/12/nist-retires-sha-1-cryptographic-algorithm>) | SHA-256 stays the integrity hash. Exports add MD5 and SHA-1 per native file as matching fields only, labelled so. They can be computed at export time from the lossless copy, so waiting loses nothing | S | Partly: D7141-011 (SHA-256) | **plan** (with F8): not needed until load files exist |
| F21 | Standard provenance export (CASE/UCO) | CASE is a Linux Foundation community ontology for exchanging digital-investigation results between tools | CASE: "a community-developed evolving standard that provides a structured (ontology-based) specification for representing information commonly analyzed and exchanged by people and systems during investigations involving digital evidence" (<https://caseontology.org/>); latest release 1.5.0 (<https://github.com/casework/CASE/releases>; release date not confirmed) | Optional JSON-LD export of the manifest and custody log as CASE investigative actions, so forensic suites can import viewsesh provenance | M | No | **plan** (low priority): useful to forensic labs; no user has asked yet |
| F22 | Claims discipline: no "court-admissible" or "forensically sound" claims | A certification or a tool's process supports authenticity only; the opponent can still object on other grounds | 902(13) committee note: "A certification under this Rule can establish only that the proffered item has satisfied the admissibility requirements for authenticity. The opponent remains free to object to admissibility of the proffered item on other grounds" (FRE 902 URL above) | README, site and UI describe what viewsesh does and how it is tested, never that output "is admissible". Every export carries the not-legal-advice line and the scope statement (F13) | S | Partly: M says "Not legal advice". Missing: a rule for README, UI and exports | **adopt now**: an overclaim in the README is the first thing opposing counsel quotes |
| F23 | Full review platform features (coding, technology-assisted review) | Review platforms already do this, including chats | Relativity: users can "apply coding decisions at the message-level" on RSMF data (RSMF URL above) | Hand off through RSMF (F9) and load files (F8) | L | No | **reject**: out of scope for an MIT viewer; exports reach the platforms that already do it |
| F24 | AI summaries or classification of sessions inside the product | Would make viewsesh output expert-like machine output under the logic of proposed 707 and break reproducibility | Proposed 707 text and status (F18 sources) | None | M | AD already rejects it ("No LLM calls inside the product") | **reject**: keep the existing rule |

## Applicable standards and how viewsesh meets them

Input for the "Applicable standards" row of [methodology.md](../methodology.md)
"Planned". Each line: the standard, what it asks (from the sources above),
and the findings that answer it.

| Standard or rule | What it asks of the tool | Findings |
|------------------|--------------------------|----------|
| FRE 901(b)(9) | A described process shown to produce an accurate result | F1, F11 |
| FRE 902(13), 902(14) | Facts a qualified person can certify: process, hash match | F10, F11, F13 |
| FRE 702 and Daubert factors | Tested method, known error rate, standards and controls | F1 |
| FRE 1001(d), (e) | Visual output that accurately reflects the data | F7 |
| Proposed FRE 707 (not adopted) | Machine output without an expert meets Rule 702 | F18, F24 |
| Proposed FRE 901(c) (not adopted) | Handling claims of fabricated or altered evidence | F13, F14 |
| FRCP 34(b)(2)(E) | Production in a usable form | F8, F9 |
| FRCP 37(e) | Reasonable steps to preserve ESI | F15, F16 |
| NIST CFTT | Function specification, write protection, published test reports | F1, F2 |
| NIST IR 8354 | Interpretation tied to software versions | F12 |
| ISO/IEC 27037 | Identification, collection, acquisition, preservation | F2, F3, F4 |
| ISO/IEC 27041 | Methods shown fit for purpose by validation | F1 |
| ISO/IEC 27042 | Records sufficient for independent scrutiny | F4, F11, F19 |
| ISO/IEC 27050-3 | E-discovery lifecycle from preservation to production | F5, F8, F16 |
| SWGDE 18-Q-001 v2.1 | Baseline tool testing (content not read, see Sources) | F1 |
| CASE/UCO | Provenance of who used which tool on which data | F4, F19, F21 |

## What viewsesh is missing

The plan already has strong foundations: lossless copy, SHA-256 manifest,
hash-chained ingest log, read-only acquisition with SQLite file sets,
an acquisition record, an expert-facing methodology (D7141-018), and a
deterministic offline product. From this angle it lacks:

1. **Tests for the forensic principles.** M states "Sources are read,
   never written"; nothing tests it. Suggest: add "Source unchanged" to
   AD D (F2, F3) and to every adapter's definition of done.
2. **Custodian, occurrences and time zone in the data model.** Suggest:
   RFC-0002 adds custodian, all-locations occurrences, verbatim timestamps
   with a named display zone, and build and adapter identity (F4 to F6,
   F12).
3. **A validation report format and reference dataset.** M promises
   published results; the shape is undefined. Suggest: CFTT-style tool
   specification, synthetic reference dataset with known answers, error
   rates and limitations per release (F1).
4. **User preservation guidance.** Nothing tells users that Claude Code
   deletes transcripts after 30 days by default. Suggest: the retention
   warning and a "Preserving agent sessions" page in v0.1 (F15).
5. **Screenshot provenance.** Suggest: footer and truncation markers as
   v0.1 requirements, covered by visual-regression tests (F7).
6. **Scope of attestation and claims policy.** Suggest: one scope sentence
   in M, every export and the README; a hard rule in AGENTS.md against
   admissibility claims (F13, F22).
7. **A production and export RFC.** Production numbering, load files, RSMF,
   legacy hashes, confidentiality legends and privilege logs (F8, F9, F17,
   F20). M "Planned" puts Bates numbering in "RFC-0002, RFC-0003", but
   [rfcs/README.md](../../rfcs/README.md) reserves RFC-0003 for ingest
   adapters. Suggest: a separate export RFC for v0.2, beside the redaction
   RFC (D7141-013).
8. **Tampered fixtures.** AD D fuzzes for crashes, not for edited or
   inconsistent transcripts. Suggest: synthetic tampered fixtures and
   baseline-calibrated consistency checks (F13).
9. **Domain review.** AD H reviewers are agents; nobody with e-discovery or
   forensic practice reviews the evidence design. Suggest: before v1.0, one
   practitioner reviews RFC-0002, methodology v1.0 and a sample export;
   their findings go in an issue (F1, F11).

Suggested additions to agentic-development.md v1.2 (the commander
decides): AD D rows "Source unchanged" (F2, F3) and "Tampered fixtures"
(F13); AD H a forensic review checklist for PRs touching acquisition,
hashing, time, dedup or export (F2 to F7, F10); "What we deliberately do
not do": "No claims that output is admissible" (F22).

## Sources

Rules of evidence and procedure (current text unless marked proposed):

- FRE 901, <https://www.law.cornell.edu/rules/fre/rule_901>
- FRE 902, including 902(13), 902(14) and the 2017 committee notes,
  <https://www.law.cornell.edu/rules/fre/rule_902>
- FRE 702 and committee notes (Daubert factors; 2023 amendment),
  <https://www.law.cornell.edu/rules/fre/rule_702>
- FRE 1001, <https://www.law.cornell.edu/rules/fre/rule_1001>
- FRE 1006 (amended effective 2024-12-01; 1006(c) sends illustrative aids
  to Rule 107), <https://www.law.cornell.edu/rules/fre/rule_1006>. Not used
  in a finding; relevant if viewsesh views are offered as summaries or
  illustrative aids
- FRCP 34, <https://www.law.cornell.edu/rules/frcp/rule_34>
- FRCP 37, <https://www.law.cornell.edu/rules/frcp/rule_37>
- Proposed FRE 707 text: UIC Law Library, "Proposed New FRE 707",
  2025-07-03, <https://library.law.uic.edu/news-stories/proposed-new-fre-707>
- Proposed FRE 707 status: Proskauer, "Machine-Generated Evidence
  Challenges the Federal Rules", 2026-07-29,
  <https://www.proskauer.com/blog/machine-generated-evidence-challenges-the-federal-rules-inside-the-contested-proposed-federal-rule-of-evidence-707>
- Proposed FRE 901(c): UIC Law Library, "A Deepfake Evidentiary Rule (Just
  in Case)", 2025-07-03,
  <https://library.law.uic.edu/news-stories/a-deepfake-evidentiary-rule-just-in-case/>.
  Current draft text not read: WebSearch reports that the October 2026
  Advisory Committee agenda book (a PDF) describes a drafted, unapproved
  901(c); unverified here

Cases and commentary on AI chat logs:

- ABA Journal, "ChatGPT creator must turn over 20M chat logs", 2026-01-08,
  <https://www.abajournal.com/news/article/chatgpt-creator-must-turn-over-20m-chat-logs-in-copyright-litigation-federal-judge-says>
- Lawfare, "AI and Privilege After United States v. Heppner", 2026-03-30,
  <https://www.lawfaremedia.org/article/ai-and-privilege-after-united-states-v.-heppner>
- Clifford Chance, "AI Communications in Litigation: Is Your Document Hold
  Ready?", 2026-12-04,
  <https://www.cliffordchance.com/insights/resources/blogs/talking-tech/en/articles/2026/12/ai-communications-in-litigation-is-your-document-hold-ready.html>

Standards and forensic practice:

- NIST CFTT, Methodology Overview, updated 2026-05-01,
  <https://www.nist.gov/itl/csd/secure-systems-and-applications/computer-forensics-tool-testing-program-cftt/cftt-general-0>
- NIST IR 8354, Digital Investigation Techniques: A NIST Scientific
  Foundation Review, 2022 (older; page updated 2026-11-05),
  <https://www.nist.gov/publications/digital-investigation-techniques-nist-scientific-foundation-review>
- NIST, "NIST Retires SHA-1 Cryptographic Algorithm", 2022-12-15 (older),
  <https://www.nist.gov/news-events/news/2022/12/nist-retires-sha-1-cryptographic-algorithm>
- ISO/IEC 27037:2012 (older), <https://www.iso.org/standard/44381.html>
- ISO/IEC 27041:2015 (older, under review),
  <https://www.iso.org/standard/44405.html>
- ISO/IEC 27042:2015 (older, under review),
  <https://www.iso.org/standard/44406.html>
- ISO/IEC 27050-3:2020 (older, under review),
  <https://www.iso.org/standard/78648.html>
- SWGDE 18-Q-001 v2.1, Minimum Requirements for Testing Tools Used in
  Digital and Multimedia Forensics, 2024-03-07 (older),
  <https://www.swgde.org/documents/published-complete-listing/18-q-001-minimum-requirements-for-testing-tools-used-in-digital-and-multimedia-forensics/>.
  Only the landing page was read; the PDF text could not be extracted in the
  browser, so no finding quotes it. The landing page asks users to notify
  SWGDE when a SWGDE document is offered as an exhibit
- CASE, <https://caseontology.org/>; releases,
  <https://github.com/casework/CASE/releases>
- RFC 9557, April 2024 (older), <https://www.rfc-editor.org/rfc/rfc9557.html>
- SQLite, Write-Ahead Logging, <https://www.sqlite.org/wal.html>
- SQLite, Uniform Resource Identifiers, <https://www.sqlite.org/uri.html>

E-discovery practice:

- Relativity, The Relativity Short Message Format (RSMF),
  <https://help.relativity.com/RelativityOne/Content/System_Guides/Relativity_Short_Message_Format/Relativity_short_message_format.htm>
  (served as the RelativityaiR edition)
- Relativity, Deduplication considerations,
  <https://help.relativity.com/RelativityOne/Content/Relativity/Processing/Deduplication_considerations.htm>
  (served as the RelativityaiR edition)
- Relativity Server 2024, Mapping processing fields,
  <https://help.relativity.com/Server2024/Content/Relativity/Processing/Mapping_processing_fields.htm>
- eDiscovery Daily (CloudNine), "What Time Is It?", 2015-03-26 (older),
  <https://cloudnine.com/ediscoverydaily/electronic-discovery/what-time-is-it-that-is-an-important-question-when-it-comes-to-your-document-collection-ediscovery-best-practices/>
- Magnet Forensics, "Why Bates numbering still matters in modern
  investigations and eDiscovery", 2026-07-20,
  <https://www.magnetforensics.com/blog/why-bates-numbering-still-matters-in-modern-investigations-and-ediscovery/>

Harness documentation:

- Claude Code, Data usage, <https://code.claude.com/docs/en/data-usage.md>

## Verification (7141-11-verify-10, v1.0)

v1.0 (2026-12-08), mission 7141-11-verify-10: independent check of the
findings above against their primary sources. The author's notes were not
read.

**Method.** Each source was opened in the chrome-devtools browser on
2026-12-08 and its rendered text searched for the exact string the finding
quotes; the "Source text" column is copied from the page. No WebFetch was
used. Verdicts: confirmed (the source exists, says what is quoted, and
carries the date claimed), refuted, unverifiable (the source could not be
opened).

**Result.** 31 claims checked: 31 confirmed, 0 refuted, 0 unverifiable.
Nine carry a caveat that changes how a finding should be read (V6, V13, V14,
V15, V17, V20, V21, V28, V29). Not checked: FRE 901, FRCP 34, ISO/IEC 27037,
27041 and 27050-3, RFC 9557; SWGDE 18-Q-001 was not quoted by the finding.

### Claims checked

| # | Finding | Claim | Verdict | Source text (as served 2026-12-08) | Caveat |
|---|---------|-------|---------|------------------------------------|--------|
| V1 | F1 | CFTT tool category specification and test report; page updated 2026-05-01 | confirmed | "NIST and law enforcement staff develops a requirements, assertions and test cases document (called the tool category specification)"; "NIST produces test report"; "Created May 8, 2017, Updated May 1, 2026" | none |
| V2 | F2 | CFTT treats write protection as a test category | confirmed | "separated into discrete functions or categories, such as hard disk write protection, disk imaging, string searching, etc." | none |
| V3 | F1 | FRE 702 committee note lists Daubert error rate and standards factors | confirmed | "(3) the known or potential rate of error of the technique or theory when applied; (4) the existence and maintenance of standards and controls" | none |
| V4 | F3 | A read-only WAL database can be read if the directory is writable so `-shm`/`-wal` can be created | confirmed | "There is write permission on the directory containing the database so that the -shm and -wal files can be created." | none |
| V5 | F3 | Closing the last connection checkpoints and deletes the WAL | confirmed | "When the last connection to a database closes, that connection does one last checkpoint and then deletes the WAL and its associated shared-memory file" | none |
| V6 | F3 | `immutable=1` opens read-only and skips locking | confirmed | "SQLite always opens immutable database files read-only and it skips all file locking and change detection on immutable database files." | Same paragraph: if the file "changes anyhow, then SQLite might return incorrect query results and/or SQLITE_CORRUPT errors". Never use `immutable=1` on a live original (Cursor running) as a shortcut; copy first, as F3 says |
| V7 | F10 | FRE 902(14) text | confirmed | "Data copied from an electronic device, storage medium, or file, if authenticated by a process of digital identification, as shown by a certification of a qualified person" | none |
| V8 | F10 | 2017 note: identical hashes attest exact duplicates | confirmed | "identical hash values for the original and copy reliably attest to the fact that they are exact duplicates" | none |
| V9 | F11 | 902(13) note: 901(b)(9) foundation by certification; challenges may need technical information | confirmed | "The Rule specifically allows the authenticity foundation that satisfies Rule 901(b)(9) to be established by a certification rather than the testimony of a live witness"; "A challenge to the authenticity of electronic evidence may require technical information about the system or process at issue" | none |
| V10 | F13 | 902(13) note: authentication does not preclude a reliability objection | confirmed | "does not preclude an objection that the information produced is unreliable—the authentication establishes only that the output came from the computer" | none |
| V11 | F22 | 902(13) note: certification establishes authenticity only | confirmed | "A certification under this Rule can establish only that the proffered item has satisfied the admissibility requirements for authenticity. The opponent remains free to object to admissibility of the proffered item on other grounds" | none |
| V12 | F7 | FRE 1001(d) ESI original; 1001(e) duplicate | confirmed | "For electronically stored information, “original” means any printout — or other output readable by sight — if it accurately reflects the information."; "that accurately reproduces the original" | none |
| V13 | F15 | Claude Code keeps transcripts 30 days by default; `cleanupPeriodDays` | confirmed | "store session transcripts locally in plaintext under `~/.claude/projects/` for 30 days by default to enable session resumption. Adjust the period with `cleanupPeriodDays`." | The next sentence, not quoted by F15: "Transcripts of sessions started or most recently continued in Claude Desktop or Cowork are exempt from that limit by default" (link text in the source). Retention differs per session, so a single countdown is wrong for some files (see D4) |
| V14 | F15 | FRCP 37(e) trigger | confirmed | "If electronically stored information that should have been preserved in the anticipation or conduct of litigation is lost because a party failed to take reasonable steps to preserve it" | The quote stops before "and it cannot be restored or replaced through additional discovery"; provider-side records (F14) bear on that condition |
| V15 | F14, F15 | Clifford Chance (2026-12-04): subpoenas on four AI providers; act promptly on short retention | confirmed | "In Fontainebleau Florida Hotel, the US court allowed the plaintiff to serve subpoenas on four AI providers ..."; "Where AI interactions are subject to short retention periods, organisations will need to act promptly to protect records before they are deleted."; dated "4 DECEMBER 2026" | F14 says "Courts have let parties"; the source reports one case (Fontainebleau Florida Hotel). Read F14's evidence as one reported case |
| V16 | F18 | Proposed FRE 707 text (UIC, 2025-07-03) | confirmed | "Where machine-generated evidence is offered without an expert witness and would be subject to Rule 702 if testified to by a witness, the court must find that the evidence satisfies the requirements of Rule 702(a)-(d). This rule does not apply to the output of basic scientific instruments."; "Posted on July 03, 2025" | none |
| V17 | F18 | 707 sent back June 2026 (Proskauer, 2026-07-29) | confirmed | "June 3-4 2026: The Standing Committee decided not to recommend action on Rule 707 at this time, sending it back for revision and further study alongside the separate deepfakes issue."; "July 29, 2026" | F18 trims the sentence after "revision"; the omitted words tie 707 to the deepfake rule (F13), so the two may return together |
| V18 | F17 | ABA Journal (2026-01-08): 20 million logs, de-identification, protective order | confirmed | "users’ privacy interests were protected by limiting the plaintiffs’ discovery request to 20 million chat logs, OpenAI’s “de-identification” of the chat log sample, and an existing protective order in the case"; "JANUARY 8, 2026" | none |
| V19 | F17 | Lawfare (2026-03-30) on Heppner and the E.D. Mich. ruling | confirmed | "This first-of-its-kind ruling found that documents created by a criminal defendant using Claude are not protected by attorney-client privilege or the work product doctrine."; "a magistrate judge in the Eastern District of Michigan—on the same day that U.S. v. Heppner was decided—held that a self-represented litigant’s exchanges with ChatGPT were protected by this doctrine"; "Monday, March 30, 2026" | none |
| V20 | F5 | Relativity All Custodians and All Paths/Locations fields | confirmed | "All custodians, deduped and master, associated with a file."; "This is the same as DeDuped Paths except that the virtual path of the current document is appended to the end of the list." | Both fields are populated "only when Global or Custodial deduplication is enabled"; this supports F5's design but describes one vendor, not a standard |
| V21 | F6 | Relativity records the processing time zone offset | confirmed | "This field will be populated with the UTC offset value of the time zone chosen in the processing profile." | The field is "Relativity Native Time Zone Offset" and applies to "header dates and times ... for processed emails"; it records an offset, which supports F6's call for an IANA name over an offset |
| V22 | F5, F20 | Relativity custodial dedup; MD5/SHA1/SHA256 per native file | confirmed | "When you select Custodial as the deduplication method on the profile, documents that are duplicates of documents owned by the custodian specified on the data source aren't published to the workspace."; "MD5/SHA1/SHA256 hashes—provide a checksum of the physical native file." | Page now served as the RelativityaiR edition, as the Sources list says |
| V23 | F9, F23 | RSMF is RFC 5322 based; message-level coding | confirmed | "A RSMF file is an RFC 5322 (Internet Message Format) standards compliant file that encapsulates normalized short message data."; "Almost any data that resembles a chat or conversation can be converted into an RSMF."; "apply coding decisions at the message-level"; heading "RSMF 2.0 functionality" | The page states no licence, consistent with F9's "licence unknown" |
| V24 | F12 | NIST IR 8354 on artifact meaning changing with software versions | confirmed | "examiners need to understand that as software (operating systems and applications) are revised the meaning and significance of digital artifacts created by the software can change over time"; "Published November 21, 2022"; "Updated November 5, 2026" | none |
| V25 | F20 | NIST: phase out SHA-1 by 2030-12-31 | confirmed | "SHA-1 should be phased out by Dec. 31, 2030, in favor of the more secure SHA-2 and SHA-3 groups of algorithms"; "December 15, 2022" | none |
| V26 | F8 | Magnet Forensics (2026-07-20) on Bates numbering | confirmed | "Bates numbering is the process of assigning a unique, sequential identifier to every page in a document set."; "Custom prefixes and suffixes, such as case numbers, matter identifiers, or organization names."; "July 20, 2026" | none |
| V27 | F4 | ISO/IEC 27042:2015 abstract; under review | confirmed | "recording sufficient information to allow such processes to be subjected to independent scrutiny when required"; "Stage: 90.60 (Under review)" | none |
| V28 | F4, F19, F21 | CASE purpose and governance | confirmed | "keeping track of when, where and who used which tools to perform investigative actions on data sources"; "a community-developed evolving standard that provides a structured (ontology-based) specification"; footer "Cyber Domain Ontology Project a Series of LF Projects, LLC" | F21's "Linux Foundation" is supported only by the LF Projects footer, which F21 does not cite |
| V29 | F21 | CASE latest release 1.5.0 | confirmed | Releases page: "1.5.0 Latest" | F21 says the release date was not confirmed; the page's timestamp for 1.5.0 is 2026-07-24 (`datetime="2026-07-24T17:30:15Z"`) |
| V30 | F13 | Proposed FRE 901(c) (UIC, 2025-07-03) | confirmed | "The rule would govern “potentially fabricated or altered electronic evidence.”"; "Posted on July 03, 2025" | The article dates the committee's consideration to "November 8, 2024" |
| V31 | F6 | Unstandardised time zones break email dedup (2015) | confirmed | "two copies of the same email (one in the New York custodian’s email collection and one in the Los Angeles custodian’s email collection), would fail to be de-duplicated"; "March 26, 2015" | The source is about email metadata hashes; viewsesh dedups on bytes, so the risk arises only if a converted time enters a hash, which F6 already forbids |

### Adopt-now recommendations: the case against

For each "adopt now", the strongest case against adopting it in a small MIT
TypeScript/Electron project with one maintainer supervising agents. Where
the case wins, the recommendation is downgraded; a split keeps the cheap,
unrecoverable part at adopt now.

| # | Finding | Strongest case against | Verdict |
|---|---------|------------------------|---------|
| D1 | F1 Validation package | No product code exists yet. EARS requirements, `docs/traceability.md` and the corpus-tier report (AD A, AD D) already carry the evidence; a separate CFTT-style specification would restate the RFC requirements (D7141-021 forbids duplicated content), and a reference dataset with ground truth plus per-release error rates is M-cost work with nothing to measure until parsers exist. Error rates from a private corpus cannot be reproduced by an opposing expert, which limits their Daubert weight | **Downgraded to plan** (release gate for the first tagged release): the specification, reference dataset and validation report. The "known limitations" section moves with F11, which stays adopt now |
| D2 | F2 Source unchanged | mtime checks can be flaky across operating systems, and a live session file growing during ingest makes the re-hash warning noisy | Case loses: S cost, and it tests a principle M already states. **Stays adopt now**; compare size, mtime and hash, never atime |
| D3 | F3 SQLite conformance assertion | Duplicates F2 | Case loses: fold it into the F2 test. **Stays adopt now**. Per V6, never open an original with `immutable=1` |
| D4 | F15 Preservation warning | V13 shows retention is per session (Desktop and Cowork sessions are exempt by default), so a "days left" countdown read from `cleanupPeriodDays` would be wrong for some files; a wrong deadline in a legal tool is worse than none. Reading another tool's settings means per-harness upkeep, and "preserve now" conflicts with the drag-and-drop ingest model (D7141-005) | **Downgraded to plan** for the settings read, per-file countdown and "preserve now", until each harness's cleanup rule is verified. **Stays adopt now**: the "Preserving agent sessions" user doc and a static first-run notice of the documented defaults, Desktop and Cowork exemption included |
| D5 | F7 Rendering fidelity and screenshot provenance | Users take screenshots with OS tools, which viewsesh cannot stamp; a permanent on-screen footer costs viewport, and a hash of "the records shown" changes on every scroll, a performance and design problem with no RFC yet. PDF exports already carry the manifest footer (D7141-011) | **Downgraded to plan** (export RFC, F8) for the per-screenshot and per-page provenance footer. **Stays adopt now**: visible truncation markers with counts, and the transformation list in methodology |
| D6 | F12 Version-aware interpretation | A per-harness field-semantics document by version range is a growing, M-to-L documentation task (7141-1 counted 62 Claude Code versions), not S as costed | **Downgraded to plan** for the field-semantics document, written per adapter as it lands. **Stays adopt now**: store harness and adapter version per record and show unknown fields as "uninterpreted" (unrecoverable later) |
| D7 | F4 Acquisition record fields | A custodian prompt adds friction to drag and drop, and a build hash means little for unsigned builds (D7141-012) | Case loses: the fields cannot be recovered after ingest. **Stays adopt now**; custodian optional, defaulting to "unspecified" so ingest is never blocked |
| D8 | F5 Occurrences | More schema and UI than plain dedup | Case loses: without occurrences, dedup (D7141-007) discards custody facts that D7141-006 requires. **Stays adopt now** |
| D9 | F6 Time | Transcripts already use UTC with `Z` (7141-1), and the acquiring machine's zone is not the writing machine's | Case loses for storage: verbatim plus parsed instant is S and unrecoverable later. **Stays adopt now** for storage; the per-matter display zone depends on the matter model, which F16 puts at plan |
| D10 | F10 Verification report | "Certification-ready" invites the overclaim F22 forbids | Case loses on substance: S cost on D7141-011. **Stays adopt now**, named a verification report, not certification-ready |
| D11 | F11 Methodology v1.0 | Test IDs cited before the tests exist leave dangling links | Case loses: link claims to tests as they land, in the same PR (docs/AGENTS.md). **Stays adopt now** |
| D12 | F13 Scope statement | None of weight: one sentence | **Stays adopt now** (the checks are already plan) |
| D13 | F18 Label derived values | v0.1 may show no derived values | Case loses: the rule costs nothing until one appears. **Stays adopt now** |
| D14 | F19 Custody log events | Logging each verify makes a read-only command write to the store | Case loses: the log is append-only and hash-chained by design (D7141-011). **Stays adopt now** for ingest, verify and export; other events as their features land |
| D15 | F22 Claims discipline | None of weight; AGENTS.md has a 150-line cap (REQ-HRN-001), and one line fits | **Stays adopt now** |

Downgraded: 4 (D1 in full; D4, D5 and D6 in part). The suggested
agentic-development.md additions above are unaffected, except that "Source
unchanged" should cover F2 and F3 as one test.
