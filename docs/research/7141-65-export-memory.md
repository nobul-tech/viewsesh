# PDF export memory per chunk on the reference machine

**Intent**: **Purpose**: Answer, by experiment on the reference machine,
RFC-0001's unresolved question on the chunk size and memory bound of PDF
exports (REQ-EXP-002, REQ-SEC-018), for benign and hostile synthetic
content, and propose the RFC text. **Scope**: A throwaway hidden,
sandboxed Electron 45.6.2 export window that builds each chunk as DOM,
prints it with `printToPDF` and empties it; chunk sizes 1 to 32 Mi
rendered code units; GitHub-hosted `ubuntu-24.04` runners, with macOS as
a non-reference comparison. NOT the two-pass pagination with footers
(approximated, section 3). NOT PDF text extraction (RFC-0006). NOT RFC
edits (proposed in section 6 for mission 7141-63). **Audience**: Mission
7141-65-spikes, then mission 7141-63, which owns RFC-0001.

v1.3 (2026-12-10): Verification "v1.3: the whole 1 GiB invalid-byte line"
adds job 148598447763's result (mission 7141-75-spike-amendments,
delegate 8070-15-export-v13, checked by evidence reviewer
8070-15-1-evidence); `Since` markers in findings 5 and 7 and sections 2
and 5 (the largest peak), and in sections 6 and 8 and the Verification's
unverifiable items (the line's run time); doc review 8070-15-3-docrev-note:
wrapping in section 2, and the evidence review's fixes named as v1.3's (no
finding changed). v1.2 (2026-12-09): doc review 4647-17-dr-pdf: wording,
wrapping and link style (no finding changed). v1.1: the independent
evidence review 4647-11-rv-pdf corrected the claims the run logs refute,
brought section 6 to RFC-0001 v1.14 on `main` and added the Verification
section. v1.0 (2026-12-09), spike 4647-5-pdf of mission 7141-65-spikes.

Conventions:

- **Reference machine**: RFC-0001's, a GitHub-hosted `ubuntu-24.04`
  standard runner: Ubuntu 24.04.5 LTS, image `ubuntu24` 20261129.29.1,
  x86_64, 4 CPUs, 3 GiB swap, on two kinds of host: kernel
  7.0.0-1020-azure with `MemTotal` 16,366,488 to 16,367,500 kB (10 of
  the 21 jobs) or 7.0.0-1018-aws with 16,078,396 to 16,078,400 kB (11
  jobs), no GPU (software rendering), under `xvfb-run -a`, with
  `chrome-sandbox` made root-owned and setuid as spike 4647-2-drop found
  it needs. Node v26.13.1 and npm 11.20.0 run the driver; Electron
  45.6.2 (Node 24.23.0, Chromium 156.0.8078.129) runs the export.
  `fc-match monospace` gives DejaVu Sans Mono.
- **Comparison machine** (not the reference): one Mac, macOS on Apple
  silicon (Darwin 27.0.0, arm64), 18 CPUs, 128 GiB, the same Electron
  from the installed spike kit, shared with other delegates' runs.
- **Units**: Mi is 2^20 code units; MiB and GiB are 2^20 and 2^30 bytes.
  Memory is `app.getAppMetrics()` `memory.workingSetSize` (resident set
  on Linux), sampled every 50 ms; "export" is the export window's
  renderer process, "compositor" Chromium's Print Compositor utility
  process. Each cell is the median of the runs, with the range in
  brackets.
- **Paths and logs**: paths are relative to the repository root on the
  spike branch; every number comes from the GitHub Actions job logs, or
  the local logs of the macOS comparison, named in section 3.
- **Confidence labels**: **verified** (measured here), **documented**
  (source read in a browser), **inferred**, **unknown**.

## 1. Summary

| # | Finding | Confidence |
| --- | --------- | ------------ |
| 1 | RFC-0001's suggested 32 Mi chunk fails on the reference machine: the export window crashed (`render-process-gone`, reason `crashed`) in 5 of 5 runs for each content with markers at 32 Mi (one marker per 4, 8 or 64 code units), at 16 Mi for markers every 4 or 8 units, and at 4 and 8 Mi for markers every 4 units. Only benign text completed at 32 Mi, at 6.1 GiB. | verified |
| 2 | The sampled peaks before the crashes of single chunks (8 to 32 Mi) were 7,257 to 7,667 MiB (7.1 to 7.5 GiB); crashes in a later chunk at 4 Mi showed 6,641 to 6,930 MiB, the 50 ms sampling missing the last growth (inferred). Chromium limits a sandboxed renderer's data segment on Linux to 8 GiB when the host has 16 GiB or less of physical memory (the runners have 15.3 or 15.6 GiB), and to 16 or 32 GiB on larger hosts. | verified (crash level), documented (limit) |
| 3 | Memory grows with DOM elements, not only code units: at 4 Mi, a chunk of benign text (57,589 elements) peaked at 0.87 GiB and one of literal U+202E and U+2066 (605,357 elements) at 2.1 GiB. The print phase set the peak in all 4,132 full chunks of the new-window runs checked, and in 2,124 of 2,137 of the one-window runs. | verified |
| 4 | In one export window, emptying a chunk's DOM gives back only part of the memory the chunk used (0.5 s later the working set was a median 4 to 31% below the chunk's peak, 73% for 32 Mi `benign` chunks), so peaks rise over the export (Review 4647-11: v1.0 said none is given back): 4 Mi chunks of literal U+202E and U+2066 started at 2.1 GiB and reached 4.5 to 5.5 GiB within 17 chunks. A new export window per chunk keeps every chunk at its own level. | verified |
| 5 | Proposed configuration: chunks of at most 4 Mi rendered code units, every marker counted as at least 16 code units, and a new export window per chunk. Its largest export peak over every run was 1,564 MiB (1.53 GiB), p99 1,302 MiB per chunk, for every content kind. (Since 2026-12-10: job 148598447763, the whole 1 GiB `bad-alt` line, peaked at 1,691.9 MiB in its chunk 2; Verification, v1.3.) | verified |
| 6 | Under it, every test-row range completed end to end: the 100,000-record REQ-UI-009 profile (5/5, 17 min, 146 chunks), 1 GiB of 0xFF and of U+200B (run 1, one window without the marker rule: 15/15 each over three chunk sizes, 30 to 122 s, one chunk of under 0.1 Mi, which the proposed rules leave unchanged, inferred; Review 4647-11: not run under the proposed configuration), and 1 GiB of alternating U+202E and U+2066, escaped (5/5, 57 min to 1 h 23 min) and literal (5/5, 1 h 51 min to 2 h 44 min). | verified |
| 7 | Proposed bound: 3 GiB for the export window's process, 1.96 times the largest peak measured under it on the reference machine (finding 5) and 1.46 times the largest on the macOS comparison (2,097 MiB), and under the 8 GiB renderer limit of finding 2. (Since 2026-12-10: 1.82 times job 148598447763's 1,691.9 MiB; Verification, v1.3.) | verified (measurements), inferred (margin choice) |
| 8 | Printing time grows faster than the chunk: one-window benign chunks of 4, 8, 16 and 32 Mi printed in 5.8, 18.7, 65.5 and 238.5 s. A new window per chunk changed the time per chunk by -0.1 to +0.35 s, compared across runners: `benign` 4 Mi +0.35 s and `bidi-lit` 4 Mi -0.1 s (run 1), the literal 1 GiB line +0.1 s against its fastest new-window run, run 2 (Review 4647-11: v1.0 said about 0.3 s). | verified |
| 9 | One print call is one file (RFC-0001, "Exports"), so 4 Mi chunks write 146 PDF files for the 100,000-record profile, 687 (escaped) and 1,373 (literal) for the 1 GiB U+202E and U+2066 lines, and one each for the 1 GiB 0xFF and U+200B lines. | verified |

## 2. Answer: 32 Mi fails; 4 Mi with two more rules passes

The question (RFC-0001, "Unresolved questions") asks what chunk size and
memory bound PDF exports use, starting at 32 Mi rendered code units and
measuring the hostile cases. **32 Mi fails**: hostile markers crash the
export window at Chromium's 8 GiB renderer limit (findings 1 and 2), and
even benign text needs 6.1 GiB plus 1.5 GiB in the compositor. Chunk
size in code units alone cannot bound memory, because memory follows DOM
elements (finding 3), and one export window keeps much of what earlier
chunks used (finding 4). **4 Mi passes** with two more rules: every marker
counts at least 16 code units, which caps a chunk's marker elements at
262,144, and each chunk renders in a new export window. Then the export
window stayed under 1.6 GiB in every chunk of every run, and every
range of the test row completed (findings 5 and 6). (Since 2026-12-10: job
148598447763 reached 1,691.9 MiB, 1.65 GiB, in its chunk 2;
Verification, v1.3.) The proposed bound is 3 GiB (finding 7); section 6
gives the RFC text.

## 3. Method

1. Code: `spikes/pdf/` and `.github/workflows/spike-pdf.yml` on the
   spike branch `docs/7141-65-spike-runs`, commits
   `a437da9cf7ea8947a4d7909eb366dee1d738d51318ce72186d92eef10fb54af6`
   (run 1) and
   `e36398b1a66962ba23f10725c0c196ea9d794c65adef0b95ef80d489c609dd77`
   (run 2); commit
   `cba232b1bc34731dfaa5e323858e731a2a319246ca18e69ea72706e4d1c70c21`
   only turns three literal hidden characters in `gen.mjs` into `\u`
   escapes, with the same strings, and started no run. The spike
   directory holds a copy of the kit's `package.json`,
   `package-lock.json` and `.npmrc`; nothing else is installed.
2. `gen.mjs` generates content in the main process from a seeded
   generator (seed 4647) and applies an approximation of the text
   renderer: UTF-8 decoding with each invalid byte a hex marker
   (REQ-UI-027), JSON unescaping, REQ-UI-026 code-point markers, a run
   of identical marked code points or bytes as one marker with its count
   and byte range (REQ-UI-051), and 1 MiB byte windows, ending on a code
   point and never inside an escape, for a record whose bytes exceed the
   chunk size. Lines print at 100 monospace columns; a longer line
   continues after a one-column continuation mark (REQ-UI-058). Labels:
   a code point `⟦U+202E⟧` (8 code units), an invalid byte `⟦FE⟧` (4), a
   run `⟦U+200B ×349525 b0-1048574⟧`. Content kinds:

   | Kind | Content | Markers |
   | ------ | --------- | --------- |
   | `benign` | REQ-UI-009 profile: 100,000 JSON lines, sizes log-normal with median 1,700 bytes and p99 70,000 bytes, clamped to 200 to 1,500,000, and ten lines of 2,000,000 bytes (625,337,131 bytes; p50 1,717, p99 69,981); ASCII words with a JSON `\n` escape every 60 to 100 characters | none |
   | `ff` | one 1 GiB line of 0xFF bytes | one run marker per 1 MiB window |
   | `zwsp` | one 1 GiB line of literal U+200B | one run marker per window |
   | `bidi-lit` | one 1 GiB line alternating literal U+202E and U+2066 | one per code point, 8 units each |
   | `bidi-esc` | one 1 GiB line alternating the JSON escapes `\u202E` and `\u2066` | one per escape, 8 units each |
   | `bad-alt` | one 1 GiB line alternating invalid bytes 0xFE and 0xFF (added: the densest markers these labels allow) | one per byte, 4 units each |
   | `mix` | 56 ASCII letters then one literal U+202E, repeated | one per 64 units |

   The `benign` generator is this spike's own. It matches 4647-4-rows'
   generator (`spikes/rows/gen/gen.mjs`) in its targets (100,000
   records, p50 1,700, p99 70,000, ten 2,000,000-byte lines) but not in
   its bytes: that one draws stratified quantiles, caps lines at
   1,000,000 bytes and writes 629,241,459 bytes of Zipf-distributed
   words. That generator was pushed while this one was being written.
3. `main.mjs` opens one hidden window (`show: false`, 900 by 1200,
   `sandbox`, `contextIsolation`, no Node integration, no spellcheck,
   `backgroundThrottling: false`) with a sandboxed preload. For each
   chunk the window pulls pages of at most 1 Mi code units of encoded
   lines over IPC and builds the DOM with `createElement` and text
   nodes: one `div` per printed line, one `span` per marker. It then
   forces layout, awaits `document.fonts.ready` and reports; the main
   process calls `printToPDF` (A4, margins 0.4 in, bottom 0.8 in to
   reserve a footer region, no header or footer templates), counts
   `/Type /Page` objects, writes the PDF to the runner's temporary
   directory and deletes it after measuring, and the window empties its
   DOM (`replaceChildren`) and reports its element count. With
   `SPIKE_FRESH=1` the main process closes the window after each chunk
   and opens a new one; with `SPIKE_MARKER_MIN=16` every marker counts
   at least 16 code units toward the chunk.
4. Pagination is approximated by Chromium's own: one layout and one
   print per chunk, with no page containers, page-break locators,
   second layout pass or footer text. The two-pass design adds a second
   layout of the same chunk; with a new window per chunk the
   build-and-layout phase peaked below the print phase in every chunk
   checked (4,132 full chunks of jobs 148561227138, 148598447118,
   148598447704, 148598447909, 148598447996 and 148598447675), so a
   second layout is unlikely to raise the peak (inferred). The fonts are
   the runner's, not bundled ones, and content renders in the raw form
   of REQ-UI-060 (one code block per record), not as formatted Markdown.
5. `run-matrix.mjs` starts one Electron process per case, under one
   `xvfb-run -a`, and prints every `SPIKE` line. A case stops at a range
   of rendered code units (64 Mi for the chunk tables) or at the end of
   the content. A memory guard ends a case if `MemAvailable` falls under
   1 GiB; it never fired.
6. Runs, all on `ubuntu-24.04`, triggered by pushes:
   - Run 1, [48376130709][run1], 2026-12-09T18:37Z to 20:33Z, commit
     `a437da9`: chunks of 1, 4, 8, 16 and 32 Mi in one window, 5 runs
     each, per kind (jobs 148561227117 `benign`, 148561227305 `mix`,
     148561227134 `bidi-lit`, 148561226435 `bidi-esc`, 148561227023
     `bad-alt`); `ff` and `zwsp` whole at 1, 8 and 32 Mi, 5 runs each
     (job 148561227162); a new window per chunk for `bidi-lit` and
     `benign` at 4 and 8 Mi, 3 runs each (job 148561227138).
   - Run 2, [48386528778][run2], from 2026-12-09T19:29Z, commit
     `e36398b`: the proposed configuration (new window per chunk,
     markers at least 16) at 2 and 4 Mi for every kind, 5 runs each
     (jobs 148598447118 and 148598447704); whole ranges at 4 Mi:
     `benign`, 5 runs (job 148598447909); `bidi-esc`, one run per job
     (148598447996, 148598447649, 148598447807, 148598448092,
     148598447974); `bidi-lit`, one run per job (148598447675,
     148598447715, 148598448013, 148598448154, 148598447630);
     `bidi-lit` in one window (148598447883); and `bad-alt`, limited to
     19,000 s (148598447763).
   - macOS comparison, local: 2026-12-09T18:34Z to 18:54Z, `bidi-lit`
     and `benign` at 8 and 32 Mi in one window, 1 run each (the 32 Mi
     `bidi-lit` case stopped by hand after its first chunk); 19:50Z to
     20:09Z, the proposed configuration at 4 Mi for every kind, 3 runs
     each.

## 4. Results

### 4.1 One export window, chunks of 1 to 32 Mi (run 1)

Per chunk size, 5 runs over 64 Mi rendered code units. "Chunk 1" is the
export window's peak in the first chunk; "Export" is its peak over the
case; "Print" is the median print time of a chunk.

| Kind | Chunk Mi | Elements per chunk | Chunk 1 MiB | Export MiB | Compositor MiB | Print s | Pages per chunk | Outcome |
| ------ | ---------- | -------------------- | ------------- | ------------ | ---------------- | --------- | ----------------- | --------- |
| benign | 1 | 14,392 | 321 [301-335] | 663 [627-727] | 115 | 0.8 | 181 | 5/5 |
| benign | 4 | 57,589 | 893 [869-904] | 1,801 [1,772-2,560] | 251 | 5.8 | 724 | 5/5 |
| benign | 8 | 115,089 | 1,581 [1,558-1,604] | 2,364 [1,640-2,376] | 432 | 18.7 | 1,447 | 5/5 |
| benign | 16 | 229,992 | 3,174 [3,166-3,217] | 3,216 [3,170-3,223] | 794 | 65.5 | 2,892 | 5/5 |
| benign | 32 | 460,042 | 6,275 [6,253-6,308] | 6,275 [6,253-6,308] | 1,521 | 238.5 | 5,783 | 5/5 |
| mix | 1 | 37,842 | 359 [352-364] | 1,316 [1,312-1,511] | 136 | 1.3 | 137 | 5/5 |
| mix | 4 | 151,344 | 1,133 [1,072-1,158] | 3,216 [2,770-3,243] | 340 | 7.9 | 548 | 5/5 |
| mix | 8 | 302,683 | 2,170 [2,124-2,208] | 2,295 [2,256-2,509] | 611 | 29.3 | 1,095 | 5/5 |
| mix | 16 | 605,358 | 4,188 [4,102-4,412] | 4,317 [4,221-4,493] | 1,155 | 105.9 | 2,190 | 5/5 |
| mix | 32 | | | 7,433-7,445 at the crash | | | | 0/5, crashed after 382-395 s |
| bidi-lit | 1 | 151,348 | 713 [710-719] | 2,919 [2,525-3,027] | 201 | 1.5 | 137 | 5/5 |
| bidi-lit | 4 | 605,357 | 2,167 [2,165-2,181] | 5,124 [4,582-5,595] | 601 | 7.6 | 548 | 5/5 |
| bidi-lit | 8 | 1,210,709 | 4,752 [4,571-4,757] | 6,461 [6,383-6,944] | 1,135 | 19.1 | 1,095 | 5/5 |
| bidi-lit | 16 | | | 7,637-7,657 at the crash | | | | 0/5, crashed |
| bidi-lit | 32 | | | 7,532-7,645 at the crash | | | | 0/5, crashed |
| bidi-esc | 1 | 151,328 | 707 [703-720] | 2,572 [2,384-3,445] | 201 | 1.5 | 137 | 5/5 |
| bidi-esc | 4 | 605,336 | 2,173 [2,167-2,182] | 4,721 [4,502-6,667] | 601 | 7.6 | 548 | 5/5 |
| bidi-esc | 8 | 1,210,678 | 4,742 [4,559-4,757] | 6,455 [6,277-7,154] | 1,135 | 19.1 | 1,095 | 5/5 |
| bidi-esc | 16 | | | 7,321-7,667 at the crash | | | | 0/5, crashed |
| bidi-esc | 32 | | | 7,643-7,658 at the crash | | | | 0/5, crashed |
| bad-alt | 1 | 281,068 | 1,666 [1,105-1,679] | 4,385 [3,899-4,664] | 296 | 2.5 | 137 | 5/5 |
| bad-alt | 4 | 1,124,223 | 5,157 [4,937-5,323] | 6,641-6,930 at the crash | | 12.1 | 548 | 0/5, crashed in chunk 2 or 3 |
| bad-alt | 8 | | | 7,257-7,431 at the crash | | | | 0/5, crashed |
| bad-alt | 16 | | | 7,482-7,604 at the crash | | | | 0/5, crashed |
| bad-alt | 32 | | | 7,582-7,602 at the crash | | | | 0/5, crashed |

Each crash was logged as
`{"event":"render-process-gone","reason":"crashed",...}`. Peaks of the
export window per chunk, in one window, `bad-alt` at 1 Mi, run 1
(chunk:peak MiB): `1:1105 5:2451 9:4657 13:4664 17:4490 33:4632
49:4345 65:4073`.

`ff` and `zwsp`, 1 GiB each, at 1, 8 and 32 Mi (job 148561227162): each
1 MiB window renders as one run marker, so the whole line is one chunk
of 97,047 (`ff`) or 100,223 (`zwsp`) code units, 3,080 or 3,084
elements and 27 pages. All 30 cases completed; the export window peaked
at 142 to 148 MiB, the compositor at 65 to 71 MiB, and a case took
50 to 54 s (`ff`, one run 122 s) or 30 s (`zwsp`, one run 53 s).
`/proc/<pid>/status` `VmHWM` at the end of each case agreed with the
sampled peaks within 1 MiB for the export window.

A new window per chunk (job 148561227138, 3 runs over 64 Mi, no marker
weight): `bidi-lit` 4 Mi peaked at 2,165 MiB [2,164-2,263] in its first
chunk and 2,181 [2,180-2,263] over the case; at 8 Mi 4,560 and 4,756.
`benign` 4 Mi peaked at 855 and 913 MiB, 8 Mi at 1,539 and 1,597.

### 4.2 Proposed configuration at 2 and 4 Mi (run 2)

A new export window per chunk, every marker counted as at least 16 code
units; 5 runs over 64 Mi counted code units each. "Build and layout" is
the median `buildWallMs` of the full chunks; "Wall" is the median wall
time of a case.

| Kind | Chunk Mi | Rendered per chunk | Elements per chunk | Export MiB | Compositor MiB | Build and layout s | Print s | Pages per chunk | Wall s |
| ------ | ---------- | -------------------- | -------------------- | ------------ | ---------------- | -------------------- | --------- | ----------------- | -------- |
| benign | 2 | 2,097,129 | 28,813 | 498 [496-502] | 159 | 0.4 | 2.8 | 362 | 122 |
| mix | 2 | 1,866,266 | 67,346 | 578 [575-579] | 190 | 0.5 | 2.2 | 244 | 108 |
| bidi-lit | 2 | 1,054,002 | 152,132 | 684 [683-686] | 202 | 0.7 | 2.0 | 138 | 107 |
| bidi-esc | 2 | 1,054,008 | 152,126 | 684 [683-686] | 203 | 0.8 | 2.0 | 138 | 108 |
| bad-alt | 2 | 528,359 | 141,630 | 625 [624-626] | 183 | 0.6 | 1.6 | 69 | 93 |
| benign | 4 | 4,194,280 | 57,589 | 908 [899-917] | 251 | 0.6 | 6.0 | 724 | 115 |
| mix | 4 | 3,732,539 | 134,685 | 1,070 [1,066-1,074] | 310 | 0.8 | 4.3 | 488 | 92 |
| bidi-lit | 4 | 2,107,970 | 304,245 | 1,300 [1,298-1,302] | 336 | 1.0 | 3.3 | 276 | 81 |
| bidi-esc | 4 | 2,108,016 | 304,250 | 1,298 [1,297-1,304] | 336 | 1.0 | 3.3 | 276 | 81 |
| bad-alt | 4 | 1,056,718 | 283,252 | 1,220 [1,214-1,234] | 298 | 0.9 | 2.7 | 138 | 68 |

"Rendered per chunk" is the median `rendered` field of the full chunks
(the last chunk of a case is a short remainder). After every clear
the window held 8 elements, its page skeleton (1,842 of 1,842 chunks of
jobs 148598447704, 148598447909 and 148598447996), so the DOM held at
most one chunk.

macOS comparison, same configuration at 4 Mi, 3 runs: export peaks
`benign` 943 MiB [910-952], `mix` 1,429 [1,425-1,520], `bidi-lit` 2,044
[1,967-2,056], `bidi-esc` 2,012 [2,007-2,066], `bad-alt` 2,065
[2,053-2,097]; print 2.7 to 4.0 s per chunk.

macOS comparison, one window, 1 run each: `bidi-lit` 8 Mi peaked at
7,141 MiB in chunk 1 and 10,051 over 9 chunks; `bidi-lit` 32 Mi at
21,167 MiB in the export window and 26,517 MiB over all processes in
its first chunk, printing 4,380 pages in 425 s; `benign` 8 Mi at 1,699
and 3,050 MiB; `benign` 32 Mi at 6,822 MiB, printing in 123 s.

### 4.3 Whole ranges end to end (run 2)

4 Mi chunks, new export window per chunk, markers at least 16; the
0xFF and U+200B rows are run 1's, at any chunk size.

| Range | Runs completed | Chunks (files) | Rendered code units | Pages | PDF MiB | Time | Export peak MiB | Export per chunk p50 / p99 MiB |
| ------- | ---------------- | ---------------- | --------------------- | ------- | --------- | ------ | ----------------- | ------------------------------- |
| 100,000-record profile | 5/5 | 146 | 611,848,607 | 105,502 | 762.7 | 1,026 to 1,028 s | 918 [912-925] | 864 / 915 |
| 1 GiB 0xFF (run 1, any chunk size) | 15/15 | 1 | 97,047 | 27 | 0.1 | 50 to 122 s | 147 [142-148] | |
| 1 GiB U+200B (run 1, any chunk size) | 15/15 | 1 | 100,223 | 27 | 0.1 | 30 to 53 s | 148 [147-148] | |
| 1 GiB `\u202E\u2066` escaped | 5/5 | 687 | 1,446,630,702 | 189,405 | 886.4 | 3,405 to 4,960 s | 1,554 [1,302-1,561] | 1,291 / 1,302 |
| 1 GiB U+202E U+2066 literal | 5/5 | 1,373 | 2,893,199,978 | 378,809 | 1,770.8 | 6,681 to 9,818 s | 1,557 [1,299-1,564] | 1,290 / 1,302 |
| 1 GiB U+202E U+2066 literal, one window | 1/1 | 1,373 | 2,893,199,978 | 378,809 | 1,770.8 | 6,551 s | 6,025 | |

The export peaks above 1,400 MiB all fell in chunk 1 or 2 of a run (11
of 10,300 chunks of the escaped and literal runs); every later chunk
peaked at 1,304 MiB or less. The cause is unknown. Run times differ by
runner: the same literal range took 6,681 s on one runner and 9,818 s
on another, with the same chunk count and pages. In one window, the
literal range's peaks climbed from 1,547 MiB in chunk 1 to 4,875 MiB by
chunk 101, and stayed between 4,886 and 6,025 MiB from chunk 201 to its
last, chunk 1,373.

## 5. What the numbers show

- **Elements set the memory.** At 4 Mi in one window, chunk 1 cost
  893 MiB for 57,589 elements (`benign`) and 2,167 MiB for 605,357
  (`bidi-lit`): about 2.4 KiB per added element (inferred from the two
  points). Labels of 4 code units (`bad-alt`) double the elements a
  chunk of code units holds, so a rule in code units alone lets the
  shortest marker set the memory. Counting every marker as at least 16
  units caps a 4 Mi chunk at 262,144 markers, and the `bad-alt`,
  `bidi-lit` and `bidi-esc` chunks then peaked within 7% of each other.
- **A window keeps much of what it used.** Emptying the DOM lowered the
  export window's working set only partly (finding 4); later chunks
  reuse what stays and add to it, and the result varies from run to run
  (benign 4 Mi: 1,772 to 2,560 MiB). A new window per chunk frees it
  with the process (Review 4647-11: v1.0 said emptying did not lower
  the working set).
- **The ceiling is Chromium's.** Crashes with 7.1 to 7.5 GiB resident
  fit the 8 GiB data-segment limit of a sandboxed renderer on a host
  with 16 GiB or less (section 9), since the data segment also counts
  memory not resident (inferred). A bound has to stay well under it.
- **Small chunks are cheap.** Per 64 Mi, 4 Mi chunks took 68 to 115 s
  and 2 Mi chunks 93 to 122 s; one-window 32 Mi benign chunks took
  475 to 496 s for the same range.
- **Choice of 4 Mi and 3 GiB.** Of the two sizes measured with the
  marker rule, 4 Mi has its worst chunk (1,564 MiB) well under a bound
  of less than half Chromium's limit; 2 Mi halves the peak but writes
  twice the files and is slower. The bound of 3 GiB gives 1.96 times
  the reference machine's largest peak under these rules, which covers
  the first-chunk excess and the run-to-run spread, and holds on the
  macOS comparison (2,097 MiB). (Since 2026-12-10: job 148598447763's worst
  chunk peaked at 1,691.9 MiB, which 3 GiB covers 1.82 times;
  Verification, v1.3.)

## 6. Proposed RFC text (RFC-0001; mission 7141-63 owns it)

The current text below is RFC-0001 v1.14 on `main` (a6cf8b4). RFC-0001
v1.12 split REQ-EXP-002 into REQ-EXP-002, 015 and 016, and REQ-SEC-018
into REQ-SEC-018 and 047, one obligation each, so the proposals follow
the split; REQ-EXP-016, the HTML export, needs no change (Review 4647-11:
v1.0 quoted v1.11's REQ-EXP-002 and REQ-SEC-018).

**Requirements, Exports, REQ-EXP-002.** Current:

> When a user exports a range as PDF, the app shall render it in a hidden
> export window without virtualization, at a fixed width and scale.
> [example]

Proposed:

> When a user exports a range as PDF, the app shall render each chunk
> (REQ-EXP-015) in a new hidden export window that is closed after its
> print, without virtualization, at a fixed width and scale. [example]

**Requirements, Exports, REQ-EXP-015.** Current:

> When a user exports a range as PDF, the app shall lay it out and print
> it in chunks of at most 32 Mi rendered code units (a marker counts its
> rendered length). [example]

Proposed:

> When a user exports a range as PDF, the app shall lay it out and print
> it in chunks of at most 4 Mi rendered code units (a marker counts its
> rendered length, and at least 16). [example]

**Requirements, Security, REQ-SEC-018.** Current:

> While a PDF export renders, the export window shall hold at most one
> chunk (REQ-EXP-015) in its DOM, whatever the size or content of the
> range or of any one record. [example]

Proposed:

> While a PDF export renders, each export window shall hold at most one
> chunk (REQ-EXP-015) in its DOM, whatever the size or content of the
> range or of any one record. [example]

**Requirements, Security, REQ-SEC-047.** Current:

> While a PDF export renders, the export window's process shall stay
> under the memory bound the export spike records here, whatever the size
> or content of the range or of any one record. [example]

Proposed:

> While a PDF export renders, each export window's process shall keep its
> working set under 3 GiB, whatever the size or content of the range or
> of any one record. [example]

**Design, "Exports", first paragraph.** Current:

> A PDF export renders in the hidden export window of REQ-EXP-002, with the
> export token set and the session view's text and content renderers
> (REQ-EXP-014). Chunks are measured in rendered code units, markers at their
> rendered length, so hostile bytes cannot inflate a chunk (REQ-EXP-015,
> REQ-SEC-018).

Proposed:

> A PDF export renders each chunk in a new hidden export window of
> REQ-EXP-002, with the export token set and the session view's text and
> content renderers (REQ-EXP-014). Chunks are measured in rendered code
> units, each marker at its rendered length and at least 16, so hostile
> bytes cannot inflate a chunk or fill it with elements; memory follows a
> chunk's DOM elements, and Chromium gives back only part of what a chunk
> used when its DOM is emptied, so a window prints one chunk and closes
> (REQ-EXP-002, REQ-EXP-015, REQ-SEC-018, REQ-SEC-047;
> [spike 7141-65](7141-65-export-memory.md)).

(Review 4647-11: v1.0 said Chromium does not return what a chunk used;
finding 4.)

**Test plan, the export spike row.** Current:

> Export spike on the reference machine records the memory bound; then
> export ranges holding a generated 1 GiB line of 0xFF bytes, of U+200B,
> and of alternating U+202E and U+2066 (escaped and literal), and
> separately the 100,000-record REQ-UI-009 profile, sampling the export
> process with `app.getAppMetrics`: the DOM holds at most one chunk, node
> count and memory stay under the bound, and the export completes

Proposed:

> Export ranges holding a generated 1 GiB line of 0xFF bytes, of U+200B,
> and of alternating U+202E and U+2066 (escaped and literal), a 64 MiB
> line of alternating invalid bytes 0xFE and 0xFF, and separately the
> 100,000-record REQ-UI-009 profile, sampling every export window's
> process with `app.getAppMetrics` at least every 100 ms: each window
> holds at most one chunk and is closed before the next opens, memory
> stays under 3 GiB, and the export completes (on the reference machine
> the literal 1 GiB line takes 2 to 3 hours, so it runs in a dedicated
> job)

(Requirement column unchanged from `main`: REQ-EXP-002, 015,
REQ-SEC-018, 047, REQ-UI-051.)

The invalid-byte line is added because its 4-unit markers are the
densest this spike found; at 64 MiB it fills a little over 1 Gi counted
code units, about 257 chunks, where 1 GiB would need about 4,100 chunks
and more than a 6-hour job. (Since 2026-12-10: job 148598447763 ran the
1 GiB line in 4,107 chunks and 17,010.1 s, 4 h 44 min, on its runner;
if that runner was as fast as section 4.3's fastest, one as slow as its
slowest would take about 25,000 s (inferred); Verification, v1.3.)

**Unresolved questions.** Current:

> - What chunk size and memory bound for PDF exports? Suggested answer: start
>   at 32 Mi rendered code units; the export spike measures memory on the
>   reference machine, including the hostile-content cases, and records both
>   numbers here before acceptance.

Proposed: remove the item, and add to the version list:

> PDF chunks of 4 Mi rendered code units, markers counted as at least 16,
> one export window per chunk, and a 3 GiB bound on its process
> (REQ-EXP-002, 015, REQ-SEC-018, 047, Design "Exports", the export test
> row), from [spike 7141-65](7141-65-export-memory.md):
> 32 Mi crashed the export window on the reference machine.

**Open for 7141-63 (not proposed text).** One print call is one file,
so the 100,000-record profile becomes 146 PDF files. Whether that is
acceptable, or a later step should join the files, is a product
decision this spike does not make.

## 7. Downloads

None beyond the spike kit: the runners installed the kit's lockfile
(`npm ci`, 58 packages) and the Electron zip through
`node node_modules/electron/install.js`, whose versions and SHA-256
values are in the kit file (`7141-65-spikes-kit.md`, "Versions", in
mission 7141-65's scratch; not committed). The macOS comparison ran the
Electron binary already installed in the kit directory; nothing was
downloaded for it.

## 8. Not run

- The two-pass pagination with page containers, footers and
  `break-before` (approximated, section 3, step 4), and REQ-EXP-013's
  page-count check.
- Formatted Markdown rendering (REQ-UI-057); every record rendered as
  one code block in the raw form. Formatted content adds elements per
  paragraph, which the element rule of section 6 covers but this spike
  did not measure.
- Bundled fonts (REQ-UI-033); the runner's DejaVu Sans Mono was used.
- Windows, `ubuntu-26.04` and arm64 runners; GPU rendering.
- The 1 GiB `bad-alt` line end to end: at 4 Mi with markers counted as
  at least 16 it needs about 4,100 chunks, more than one job's 6 hours;
  run 2 job 148598447763 runs it with a 19,000 s limit. It was still
  running at review 4647-11 (2026-12-09T22:31Z), so its result is not
  in this note. (Since 2026-12-10: the job completed the line in
  17,010.1 s, under 6 hours on its runner; Verification, v1.3.)
- 4647-4-rows' generator; this spike used its own (section 3, step 2).
- Chunk sizes between 4 and 8 Mi, and marker weights other than 16.

## 9. Sources

- Electron, [`webContents.printToPDF`][e-pdf],
  [ProcessMetric][e-metric] and [MemoryInfo][e-mem], read in a browser
  on 2026-12-09 (the site offers no 45.x pages, so these are the newest
  line's). MemoryInfo: "Note that all statistics are reported in
  Kilobytes."
- Chromium 156.0.8078.129, [`sandbox/policy/linux/sandbox_linux.cc`][c-sbx],
  `GetProcessDataSizeLimit`, read in a browser on 2026-12-09: for a
  renderer, 32 GB above 32 GB of physical memory, 16 GB above 16 GB,
  else 8 GB, doubled when `kHigherRendererMemoryLimit` is on (the
  source's `GB` is `1024 * 1024 * 1024`); and
  [`sandbox/policy/features.cc`][c-feat]: `kHigherRendererMemoryLimit`
  is `FEATURE_DISABLED_BY_DEFAULT`.
- Runs [48376130709][run1] and [48386528778][run2] of `spike-pdf.yml`
  (section 3, step 6), their job logs, and the spike kit's runner check,
  run 48372476995.

## Verification

Reviewer: 4647-11-rv-pdf, of mission 7141-65-spikes, independent of the
author: it read none of the author's working notes or report. Date:
2026-12-09.

Method: the `SPIKE` lines of the 21 completed job logs of runs
48376130709 and 48386528778 (fetched per job with `gh api`) and of the
two macOS logs the author kept were parsed with standard-library Python,
and each number was recomputed from the `chunk`, `summary` and
`render-process-gone` events. The spike code was read at `cba232b` on
the spike branch, and the `benign` totals recomputed with its
`benignTotals`. The two Chromium 156.0.8078.129 files and Electron's
MemoryInfo page were read in a browser on 2026-12-09, and section 6's
current text compared word for word with RFC-0001 v1.14 on `main`
(a6cf8b4). Each table row counts as one claim.

Counts: 91 confirmed, 16 refuted, 5 unverifiable.

Refuted, and fixed in place:

- Conventions, kernel and `MemTotal` (two claims): the 21 jobs ran on
  two kinds of host, 7.0.0-1020-azure with 16,366,488 to 16,367,500 kB
  (10 jobs) and 7.0.0-1018-aws with 16,078,396 to 16,078,400 kB (11).
- Finding 2, "the runner has 15.6 GiB": the AWS hosts have 15.3 GiB.
  Both are at most 16 GiB, so the 8 GiB limit applies to every job.
- Finding 2, "the last samples before the crashes": the logged values
  are each case's sampled peak (`overallPeakMiB.export`); the last
  sample was 0 in most crashes, the process being gone. The range,
  7,256.8 to 7,666.9 MiB (7.1 to 7.5 GiB), stands; an earlier 7.3 to
  7.7 GiB is these MiB figures divided by 1,000.
- Finding 4 and section 5, "not given back": 0.5 s after the DOM was
  emptied, the export window's working set was below the chunk's peak
  by a median 4 to 31% per one-window case group, and 73% for 32 Mi
  `benign` chunks (job 148561227117). Peaks still rose over one-window
  runs, so the conclusion, a new window per chunk, stands.
- Finding 6, 0xFF and U+200B "under it": these ran only in run 1, in one
  window without the marker rule (job 148561227162), and took 30 to
  122 s, not "about 1 min or less".
- Finding 7 and section 5, "the largest peak measured on the reference
  machine": 1,564 MiB is the largest under the proposed configuration;
  one-window runs reached 7,667 MiB.
- Finding 8, "about 0.3 s per chunk": +0.35 s for `benign` 4 Mi (115.3
  against 109.3 s per 64 Mi, jobs 148561227138 and 148561227117),
  -0.1 s for `bidi-lit` 4 Mi (161.6 against 163.3 s, jobs 148561227138
  and 148561227134), +0.1 s for the literal 1 GiB line (6,681.4 against
  6,550.5 s over 1,373 chunks); each pair ran on different runners.
- Finding 9, "687 to 1,373 for the 1 GiB hostile lines": those counts
  are the U+202E and U+2066 lines; 0xFF and U+200B make one file each.
- Table 4.1, `bidi-esc` at 32 Mi: the lowest crash peak is 7,642.8 MiB,
  7,643 rounded.
- Table 4.2, the five 4 Mi rows, "Build and layout s": the median
  `buildWallMs` of job 148598447704's full chunks is 0.556, 0.825,
  1.016, 1.023 and 0.859 s, not 0.7, 1.0, 1.2, 1.2 and 1.0; the 2 Mi
  rows match.
- Section 6, the 64 MiB invalid-byte line "fills 1 Gi counted code
  units, 256 chunks": the 4 Mi `bad-alt` chunks of run 2 held about
  261,500 bytes each (1,056,718 rendered units, 4 per marker plus a
  continuation mark per line), so 64 MiB takes about 257 chunks; 1 GiB
  takes about 4,100, as the note says.

Unverifiable:

- The Mac was shared with other delegates' runs: the local logs do not
  show it.
- The 32 Mi `bidi-lit` macOS case was "stopped by hand": its log ends
  with `Printing failed` in chunk 2 after 657 s and exit code 2, which
  does not say how it stopped.
- The 1 GiB `bad-alt` line needs "more than one job's 6 hours": about
  4,100 chunks at 4 Mi, computed from the run 2 chunks, is confirmed;
  the time is not, as job 148598447763 was still running at
  2026-12-09T22:31Z. Its result is not added. (Since 2026-12-10: the job
  ended; its time is in Verification, v1.3.)
- The macOS comparison downloaded nothing: the logs hold no record of
  the local install.
- The Electron site offers no 45.x pages: not checked.

Conventions the author used, checked and kept: "Print s" in table 4.1
is the median over runs of each run's median; a median of an even count
is the upper middle value ("Rendered per chunk" of `benign` 2 Mi and
`bidi-esc` 4 Mi); the 4,132 full chunks include the five final chunks
of the `benign` profile, each 88% of a chunk.

RFC-0001: REQ-EXP-002, REQ-SEC-018 and the Design "Exports" paragraph
changed on `main` (v1.12 split the two requirements, and the paragraph
now cites REQ-EXP-015), and the test row's requirement column now lists
REQ-EXP-015 and REQ-SEC-047. Section 6 now quotes v1.14 and proposes
against it. The test row's text and the unresolved question match
`main` word for word. RFC-0009 and RFC-0011 mention the export window
(REQ-EXP-002) in ways a window per chunk keeps true.

### v1.3: the whole 1 GiB invalid-byte line

Added 2026-12-10 by 8070-15-export-v13, a delegate of mission
7141-75-spike-amendments, from the log of job 148598447763 and its job
record (both fetched with `gh api`; the record gives the conclusion and
the start and end times), the log's `SPIKE`, `CASE` and `TABLE` lines
parsed with standard-library Python. Evidence reviewer
8070-15-1-evidence, independent of the author, checked it against the
same log and the section 4.3 job logs: 105 claims confirmed, 4 refuted
(sourcing and wording, corrected in v1.3), 0 unverifiable. Every figure
is verified unless marked inferred.

The job, `pdf (whole bad-alt 1 GiB time-limited)` of run 2
([48386528778][run2], commit `e36398b`), ran `run-matrix.mjs` with
`--kinds bad-alt --chunks 4 --runs 1 --range-mi 0 --fresh --marker-min 16
--max-s 19000 --case-timeout-s 20400 --tag r1`: the proposed
configuration, 4 Mi chunks, the whole line, no new chunk started after
19,000 s. Its runner: `ubuntu-24.04`, image 20261129.29.1, kernel
7.0.0-1018-aws, 4 CPUs, `MemTotal` 16,078,396 kB, so finding 2's 8 GiB
renderer limit applies. The job's conclusion was `success`, from
2026-12-09T19:29:42Z to 2026-12-10T00:13:37Z.

| Measure | Result |
| --------- | -------- |
| Outcome | Completed: `stopReason` `source-end`, chunks 1 to 4,107 with none missing, case exit code 0, no failed case; no `render-process-gone`, `memory-guard` or `Printing failed` line |
| Time | 17,010.1 s (`elapsedS`, as section 4.3 counts; 4 h 44 min), 17,012.892 s case wall time, under the 19,000 s limit; 4.14 s per chunk (inferred, 17,010.1 s over 4,107 chunks) |
| Code units | 17,224,670,050 counted, 4,339,768,162 rendered; 1,056,718 rendered per full chunk |
| Output | 4,107 PDF files, 566,740 pages, 4,787,965,335 bytes (4,566.2 MiB) |
| Export window peak | 1,691.9 MiB in chunk 2, print phase; 1,662 MiB in chunk 1 |
| Export per chunk p50 / p99 | 1,208.5 / 1,233.2 MiB; lowest 918.8 MiB |
| Export per 64 Mi (16 chunks) | median 1,220.5 MiB over the 256 full windows, the upper middle value |
| Chunks after chunk 2 above 1,304 MiB | 8 of 4,105, the highest 1,458 MiB (chunk 2,108); five of them, at 1,450.4 to 1,458 MiB, above 1,400 MiB |
| Print Compositor peak | 300.7 MiB |
| All processes peak | 2,295.2 MiB, in chunk 2 |
| Per full chunk | 283,252 elements and 138 pages (medians); 8 elements after every clear; print 2.658 s and build and layout 0.848 s (medians) |

Against the bound and the note:

- **3 GiB (REQ-SEC-047): holds.** The peak, 1,691.9 MiB, is 55% of
  3,072 MiB; 3 GiB is 1.82 times it (inferred: computed).
- **Finding 5: exceeded.** The peak is 127.9 MiB (8.2%) above the
  1,564 MiB of the runs logged before, so the largest export peak under
  the proposed configuration is now 1,691.9 MiB (1.65 GiB), finding 7's
  margin 1.82 times in place of 1.96, and section 2's "under 1.6 GiB"
  no longer holds for every run.
- **Section 4.3: partly matched.** This job's two highest peaks fell in
  chunks 1 and 2, and in the escaped and literal runs every peak above
  1,400 MiB fell in chunk 1 or 2; unlike them, eight later chunks here
  peaked above 1,304 MiB, five of them above 1,400 MiB. The cause is
  unknown.
- **Section 4.2: matched.** Its `bad-alt` 4 Mi row has 1,056,718
  rendered units, 283,252 elements and 138 pages per chunk, print 2.7 s,
  compositor 298 MiB and export 1,220 MiB [1,214-1,234] per 64 Mi; this
  job gives 1,220.5 MiB per 64 Mi.
- **Sections 6 and 8: chunk count confirmed, time overtaken.** "About
  4,100 chunks" matches the 4,107 it ran. "More than a 6-hour job" holds
  only for a slower runner: this one took 4 h 44 min. Section 4.3's runs
  of one range took 6,681 to 9,818 s, 1.47 times apart. If this runner
  was as fast as their fastest, a runner as slow as their slowest would
  take this line about 25,000 s, over 6 hours (inferred).

RFC-0001 on `main` is now v1.17. Its 3 GiB bound (REQ-SEC-047) holds
for this job. Its export test row keeps the 64 MiB invalid-byte line and
no longer gives the 6-hour reason, so this result contradicts none of its
text. Whether the row should run the whole 1 GiB line, in a dedicated job
as it does the literal U+202E and U+2066 line, is a question for
RFC-0001's owner. RFC-0001 v1.17 makes the commander's Mac the reference
machine (D7141-149); this job, like every run of this note except the
macOS comparison, ran on a GitHub runner, the reference machine until
v1.16.

[e-pdf]: https://www.electronjs.org/docs/latest/api/web-contents
[e-metric]: https://www.electronjs.org/docs/latest/api/structures/process-metric
[e-mem]: https://www.electronjs.org/docs/latest/api/structures/memory-info
[c-sbx]: https://chromium.googlesource.com/chromium/src/+/refs/tags/156.0.8078.129/sandbox/policy/linux/sandbox_linux.cc
[c-feat]: https://chromium.googlesource.com/chromium/src/+/refs/tags/156.0.8078.129/sandbox/policy/features.cc
[run1]: https://github.com/nobul-tech/viewsesh/actions/runs/48376130709
[run2]: https://github.com/nobul-tech/viewsesh/actions/runs/48386528778
