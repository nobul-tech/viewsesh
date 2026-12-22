# RFC-0012 Reference: Search

- Supplement to: [RFC-0012](../../../rfcs/0012-search.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0012)

Non-normative spike catalogue, empirical scale benchmarks and archived
resolved questions separated from [RFC-0012](../../../rfcs/0012-search.md)
(`REF-0012-01` to `REF-0012-03`).

## REF-0012-01

Completed spikes and closed rulings separated from RFC-0012 Design, "Spikes".

Spikes S1 to S6 are research 7141-61 section 14's, run by mission
7141-67, which added S8 and the scale projection. D7141-108 puts semantic
search in v0.1 whatever they find; each outcome sets a target or picks an
option this design allows, and one that would change a requirement's text
goes through RFC-0000. v1.17 applies S2 to S5, S8, the scale projection
and mission 7141-79's run on the reference machine (D7141-149, 150).

| Spike | Sets |
| ------- | ------ |
| S1 runtime (passed; [research 7141-67 S1][s1]) | the design runs on every target S1 ran, under `node --permission` on Node 24 and 26 and in Electron's utility process, with bit-identical embeddings at one thread; its conditions: Electron's macOS JIT entitlement (RFC-0008 change; REQ-SRC-118, 173, 174), no permission model in the app's utility processes and none for network connects on Node 24 ("Security and privacy"), the 14.8 MB `.wasm`, and a yellow flag in `onnxruntime-web`'s record; REQ-SRC-027, 168 and 169 stay the fallback |
| S2 throughput and memory (done, v1.17; [research 7141-67 S2][s2]) | one input per inference costs nothing on S6's length mix, except on `xcode-27` at four threads (REQ-SRC-320); the number of index workers (REQ-SRC-301), from runtime-thread scaling; build times as data (Design, "Scale"); granite-97m stays, no fallback (D7141-109); its peak memory at one input per inference, 0.98 to 0.99 GiB on the M5 Max, under REQ-SEC-466's 1 GiB target with little room, while S8's embedding process on the runner, in inference groups of 8 texts, reached 1,079 MB, above it, so none is left for a second index worker (Unresolved question 8); the batch size is S8's |
| S3 query path and scale (done, v1.17; [research 7141-67 S3][s3]) | the semantic path REQ-SRC-082 bounds, whose value mission 7141-79's run sets; REQ-SRC-235's cap, kept; the code blocks loaded in the background (Design, "Semantic leg"); sizes and query times (Design, "Scale"). It timed the semantic path only: REQ-SRC-032's target, how far back REQ-SRC-104's first step reads, REQ-SRC-294's page count and Rebuild Keyword Index's time and WAL growth stay open |
| S4 retrieval quality (done, v1.17; [research 7141-67 S4][s4]) | one input per inference, with S2 and S5 (REQ-SRC-320); the candidate count (REQ-SRC-155), int8 scoring and ranges (REQ-SRC-156, 324), the approximate label (REQ-SRC-323); lower-cased all-capitals queries (REQ-SRC-321) and T2's correction in the semantic query (REQ-SRC-322), inferred from its measurements, not run as rules; no floor and no window overlap tested |
| S5 bit-identity across platforms, threads and batches (done, v1.17; [research 7141-67 S5][s5]) | one input per inference (REQ-SRC-320); identity at 1, 2 and 4 threads under Node 26.13.1 and at 1 and 4 in Electron's utility process (3 of 8 machines), so REQ-SRC-065 embeds at one thread and at the largest count viewsesh uses, under each runtime; REQ-SRC-224's tolerance stays a target, since S5 ran one runtime version |
| S8 queries while embedding (done, v1.17; [research 7141-67 S8][s8]) | the index process's own priority (REQ-SRC-197), batches of at most 32 vectors (REQ-SRC-046), a yield between inferences (REQ-SRC-326), the keyword-index merge's need (Design, "Keyword index maintenance"), and RFC-0002's BigInt reads |
| S6 text shares and vocabulary (done, v1.3; [research 7141-67 S6][s6]) | chunking, input, sizing |
| Scale projection (7141-67's added run, in S3) | the approximate index's takeover point: above about 2 million vectors and by 5 million, in v0.2 (Design, "Scale") |
| Reference-machine run (mission 7141-79, [research 7141-79][m79]) | REQ-SRC-082's 150 ms and REQ-SRC-083 and 230's 300,000 matches, set on the commander's Mac (D7141-149); REQ-SRC-355, a prefix's estimate; the query, keyword and build times and the cap of REQ-SRC-155 kept (Design, "Scale"); blink-8M's speed and quality (Unresolved question 7, D7141-150); a prefix's first page in most-recently-added order left open (Unresolved question 9) |

The commander's rulings on RFIs 44f6-1 and 44f6-2 (yes to both) are
carried by REQ-SRC-118, 173 and 174, the embed smoke on the signed and
notarized macOS artifact on RFC-0008's macOS smoke runner, `xcode-27`,
and by REQ-SEC-464's test row, which runs the CLI under the Node 24
floor.

## REF-0012-02

Scale sizing, M5 Max and runner query latency, keyword ranking and build-time
benchmarks separated from RFC-0012 Design, "Scale".

The reference machine is the commander's Mac, an Apple M5 Max with 128 GB
(D7141-149; "Terms"). Mission 7141-79 timed the query path and embedding
there ([research 7141-79][m79]); its figures below are labelled
"measured on the reference machine" and share its conditions: Node
26.13.1, `onnxruntime-web` 1.31.1 and SQLite 3.54.1, a warm page cache (a
cold one not measured), synthetic data, each timed cell started at a
one-minute load average of at most 4.0, and the median of 3 repeats
unless a figure says otherwise; arithmetic on them is labelled estimate.
Runner figures are data, not targets; the other figures are the spikes'
measurements and estimates from them.

Spike S6 measured natural-language text at 2.8% of line bytes, giving
75,000 to 84,000 vectors for the 2.16 GB corpus (S6 section 1). Linear in
bytes (estimate):

| Content | Vectors | Binary codes in memory | Search index on disk | Keyword index |
| --------- | --------: | -----------------------: | ---------------------: | --------------: |
| 2.16 GB (the corpus) | 75,000 to 84,000 | 4 MB | 45 MB | 0.52 to 0.56 GB |
| 10 GB | 350,000 to 390,000 | 19 MB | 0.2 GB | 2.4 to 2.6 GB |
| 50 GB (REQ-SRC-080) | 1.7 to 1.9 million | 90 MB | 1 GB | 12 to 13 GB |
| 500 GB | 17 to 19 million | 0.9 GB | 10 GB | 120 to 130 GB |

The search index takes about 530 bytes per vector (int8, code, keys and
map rows; estimate). Spike S3's store, a packed binary code and an int8
row per vector with no keys or map rows, took 459 bytes per vector on
disk and the codes 48 bytes per vector in memory (measured, [S3][s3]
section 1), about 16 to 18 MB per GB of transcript at S6's vector
density (estimate). The keyword index takes S6's 262 to 294 MB for the
corpus's message and tool text (S6 section 6), plus harness text, 28.2%
of line bytes, at S6's 0.43 to 0.44 index bytes per text byte: the
`harness` column about doubles it (Unresolved questions).

**Query time.** Mission 7141-79 timed the semantic path: a 6- to 32-token
query embedded at one thread, a binary scan and int8 rescoring of k =
1,000 candidates, REQ-SRC-155's k at every size below, over spike S3's
random-vector stores. Each cell ran three processes of 14 warm queries;
the table gives the median over them of each process's p50 / p95, in ms
(measured on the reference machine):

| Content | Vectors | One thread, codes read per query | One thread, codes in memory | Four workers, codes read per query | Four workers, codes in memory |
| --------- | --------: | ---------------------------------: | ----------------------------: | -----------------------------------: | ------------------------------: |
| the corpus (2.16 GB) | 84,000 | 24.0 / 44.6 | 23.1 / 44.9 | 22.7 / 41.3 | 22.4 / 40.6 |
| 10 GB | 370,000 | 33.4 / 49.0 | 28.1 / 47.5 | 27.2 / 46.4 | 24.1 / 45.7 |
| 50 GB | 1,900,000 | 72.4 / 109 | 52.5 / 73.9 | 40.8 / 60.4 | 34.5 / 51.7 |
| 128 to 143 GB | 5,000,000 | 161 / 181 | 106 / 125 | 70.1 / 96.5 | 46.9 / 69.0 |

The worst p95 at any size is 181 ms. At 5,000,000 vectors on one thread
reading codes, the query's embedding took 21.0 / 40.4 ms, the scan 129 /
144 and rescoring 4.36 / 13.9; query embedding took 10.8 ms at p50 for 6
to 8 tokens, 19.8 for 12 to 16 and 36.7 for 24 to 32. At k = 400 the
totals are 0.6 to 7 ms below k = 1,000 at p50 at every size (5,000,000
vectors: 154 / 179 on one thread reading codes, 44.9 / 64.1 with four
workers and codes in memory). S4's uncapped depth, max(400, 400 × (N /
20,000)^(2/3)) with no cap, 15,874 at 5,000,000 vectors, cost 206 / 233 ms
on one thread reading codes and 104 / 121 with four workers and codes in
memory (all measured on the reference machine). REQ-SRC-155 keeps the cap
of 1,000 for v0.1, which answers RFI ddbc-3-1 of mission 7141-79 from
these figures.

The query worker reads codes per query only until their background load
ends (Design, "Semantic leg"), so one thread reading codes is the slowest
path the design runs: 109 ms at p95 at 1,900,000 vectors (96 to 122 ms
over the three processes). REQ-SRC-082's 150 ms, about 1.4 times that,
leaves room for the index process embedding beside the queries. Mission
7141-79 did not run that; in spike S8 on the M5 Max, the index process, a
separate process at priority 19, left semantic latency at its idle level
([S8][s8] section 1).

Spike S3 timed the same path at k = 400 on two `ubuntu-24.04` runner VMs,
run 48404154915 (S3 sections 1 and 2); like every runner figure here,
these are data, not targets (D7141-149). Warm p95 over both VMs:

| Content | Vectors | One thread, codes read from `node:sqlite` per query | Four worker threads, codes in memory |
| --------- | --------: | ----------------------------------------------------: | -------------------------------------: |
| the corpus (2.16 GB) | 84,000 | 78 to 82 ms | 84 to 89 ms |
| 10 GB | 370,000 | 108 to 113 ms | 95 to 97 ms |
| 50 GB | 1,900,000 | 179 to 210 ms | 126 to 166 ms |
| 128 to 143 GB | 5,000,000 | 331 to 383 ms | 187 to 208 ms |
| 308 to 343 GB | 12,000,000 | 699 to 764 ms | 312 to 329 ms |

The slowest warm query took 852 ms (12,000,000 vectors, one thread, k of
1,000), within RFC-0002 REQ-SEC-096's 2 s. At REQ-SRC-155's k of 1,000,
run 48404154915's VMs took 237 to 243 ms at p95 at 1,900,000 vectors on
the one-thread path (measured), and two earlier runs on other VMs about
244 to 262 ms at k = 400 (inferred by S3's evidence review; S3 section 3).
That path crosses 500 ms at p95 at about 4.9 to 8.2 million vectors, about
125 to 233 GB of transcript, depending on the runner VM (7.2 and 8.2
million by a fit to run 48404154915's VMs; about 4.9 and 5.0 million
inferred for the earlier runs' VMs; S3 section 5). From a cold page cache,
which 7141-79 did not measure, the runners' first one-thread query read
every code from disk: 1.09 to 1.41 s at 5,000,000 vectors and 2.37 to 3.24
s at 12,000,000 (measured), which loading the codes in the background
avoids (inferred; Design, "Semantic leg"). Neither S3 nor 7141-79 timed
these legs with painting, IPC or Electron's utility process, which share
RFC-0001 REQ-UI-032's 500 ms (S3 section 8); 7141-79 painted a first page
of 50 results in 4.6 to 16.9 ms in spike 7141-65's rendering harness over
one 100,000-record session, outside the search process (measured on the
reference machine). Every query process of both missions returned the same
top 50 for each query and depth (S3 section 1; 7141-79's 72 processes).

**Approximate index.** Exact scan serves v0.1's tens of GB. Above about
2 million vectors, and by 5 million (about 51 to 143 GB), IVF over the
binary codes in TypeScript replaces it behind REQ-SRC-071's interface,
keeping the stored vectors, its results labelled approximate with the
lists probed: a v0.2 change to this RFC, from S3's sketch (S3 section 6;
no index was built). On the reference machine the exact scan stayed
within 181 ms at p95 at 5,000,000 vectors (above), so that change sets
its takeover point from measurements there (D7141-149).

**Keyword ranking.** Mission 7141-79 timed the first page (`LIMIT 50`) of
spike S8's keyword queries over RFC-0002's `record_fts`, after
`optimize`, on synthetic libraries of S8's records, as many records as
S3's stores have vectors, so their record counts are not those of a real
library of the sizes above. Each cell ran three processes of 15 rounds;
the table gives the median over them of each process's p50 / p95, in ms
(measured on the reference machine):

| Records | Rare token | Common token, ranked | Common token, most recently added first | Prefix, ranked |
| --------: | -----------: | ---------------------: | ----------------------------------------: | ---------------: |
| 84,000 | 0.08 / 0.10 | 26.8 / 29.5 | 0.05 / 0.07 | 41.4 / 44.2 |
| 370,000 | 0.10 / 0.33 | 125 / 129 | 0.07 / 0.08 | 189 / 196 |
| 1,900,000 | 0.11 / 0.36 | 652 / 670 | 0.08 / 0.12 | 971 / 1,000 |
| 5,000,000 | 0.11 / 0.34 | 1,708 / 1,732 | 0.08 / 0.10 | 2,554 / 2,623 |

The common token matched 64,808, 285,458, 1,467,175 and 3,858,723 records,
and the prefix 68,890, 303,271, 1,559,468 and 4,103,741. A ranked query
costs about 0.44 µs and a prefix query about 0.62 µs per matching record
(estimate, 7141-79's linear fit), so library-wide a ranked common token
passes 500 ms near 1.45 million records and a prefix near 1.0 million
(estimate). Research 7141-61 section 8 found the same kind of growth on
synthetic text of 80,000 documents: ranking a word found in nearly every
record costs about 370 ms per GB of indexed text (measured, extrapolated),
10 to 11 s over 50 GB with harness text, which is 56 to 59% of content
bytes (estimate). So above a threshold of estimated matches, REQ-SRC-083
and 230 to 232 show the 50 matches most recently added first, which took
at most 0.12 ms at p95 at every size for the common token, and rank in
chunks, each continuation its own step under RFC-0002 REQ-SEC-096's 2 s.

The threshold is 300,000 matches (REQ-SRC-083, 230), so that a ranked
first page stays within RFC-0001 REQ-UI-032's 500 ms on the reference
machine. A prefix query, the costlier kind, ranks 300,000 matches in about
0.62 µs × 300,000 = 186 ms (196 ms measured at p95 for 303,271), and a
ranked token in about 0.44 µs × 300,000 = 132 ms (129 ms at p95 for
285,458). Spike S8's factors on the M5 Max, keyword p99 up to 1.2 times
higher while the index process embeds and prefix queries 63% slower
(ranked 48%) before an `optimize` ([S8][s8] section 1), bring the prefix
to about 196 × 1.2 × 1.63 = 383 ms (estimate), leaving about 117 ms for
the mapper, the other tiers, IPC and painting, which no run timed with
these legs. A `word*` prefix counts as the sum of the document counts of
its terms (REQ-SRC-355), an upper bound on its matches; in every library
above, the prefix matched more records than the common token. Mission
7141-79 timed the most-recently-added order for the common token only, so
a prefix's first page in that order above the threshold is Unresolved
question 9.

**Build time.** Spike S2 timed granite-97m at one input per inference on
S6's length mix, in one process with one or four runtime threads (run
48388602661 and three M5 Max repeats; [S2][s2] sections 2 and 3).
Vectors per second:

| Machine | 1 thread | 4 threads |
| --------- | ---------: | ----------: |
| `ubuntu-24.04` (median of 3 jobs, range) | 4.76 (4.10 to 4.77) | 8.85 (7.65 to 9.04) |
| `windows-2025` (Windows Server 2025) | 3.74 | 7.07 |
| `ubuntu-24.04-arm`, `windows-11-arm` | 1.64, 1.62 | 6.00, 5.87 |
| `xcode-27` (a 3-vCPU M1 VM, standing in for an 8 or 16 GB Mac) | 2.40 | 2.65 |
| M5 Max, 18 cores, the reference machine (median of 3 repeats) | 4.78 | 14.7 |
| M5 Max, mission 7141-79 (measured on the reference machine) | 4.80 (4.80 to 4.83) | 15.2 (15.0 to 15.5) |

From S6's vector counts, a first build of natural-language text on
`ubuntu-24.04` takes, at one / four threads: the corpus 4.4 to 4.9 h / 2.4
to 2.6 h; 10 GB 20 to 23 h / 11 to 12 h; 50 GB 4.3 to 4.7 days / 2.3 to
2.5 days; 300 GB 25 to 28 days / 14 to 15 days; the M5 Max builds 10 GB at
four threads in 6.6 to 7.3 h (estimate, S2 section 5). The runner figures
are data, not targets (D7141-149). The four-thread figures are four
runtime threads in one session, which REQ-SRC-300 does not run: on four
logical CPUs viewsesh runs one index worker (REQ-SRC-301), so the
one-thread column is its build time there. On the reference machine, where
REQ-SRC-301 gives four, mission 7141-79 timed four index workers of one
runtime thread each at 15.9 vectors per second (15.5 to 16.5) and eight at
29.0 (27.9 to 30.0, under other missions' load), and four runtime threads
in one session at 15.6 in a second cell (batch 1, S6's length mix;
measured on the reference machine). At that 15.6, a first build takes 6.2
to 6.9 h for 10 GB, 31 to 35 h for 50 GB and 7.8 to 8.6 days for 300 GB
(estimate, from S6's vector counts). Four index workers held 3.2 GB
resident after loading, their peak not recorded (measured on the reference
machine; Unresolved question 8). Embedding tool output and tool-call
arguments too would make each build about 10 to 11.2 times longer
(estimate, from bytes), which REQ-SRC-023 avoids. Searches answer
throughout (REQ-SRC-047, 205, 206), and a first build runs whatever
`search.semantic` says (REQ-SRC-158).

**The model stays.** granite-embedding-small-english-r2 is no faster
(within 5%, 11% slower on `xcode-27` at four threads), needs about 6% more
vectors, and has a file about half the size (52.5 against 97.9 MB) and
about 40% less memory at one input per inference (0.58 against 0.98 GiB
peak on the M5 Max; S2 sections 1, 5 and 7); of the two, only granite-97m
found relevant texts from S4's German and Japanese queries ([S4][s4]
sections 1 and 7). So granite-97m stays the model, with no fallback
shipped (D7141-109). No operating system is the slow one: per thread,
Linux x64 matches the M5 Max (4.76 against 4.78 vectors per second),
Windows x64 is about a fifth slower (3.74), and the arm64 runners of both
run at about a third of its rate (1.6), so at REQ-SRC-301's one index
worker the four-CPU arm64 runners build 10 GB in 59 to 66 h (estimate;
runner data, not targets, D7141-149). Granite at hundreds of GB is slow on
every CPU, so a macOS-only accelerator (spike S7) does not arise for v0.1
(S2 sections 1, 5 and 7, inferred). Whether a faster model builds a first
index is Unresolved question 7.

## REF-0012-03

Resolved questions archived from RFC-0012, "Unresolved questions".

Closed: the model pin stays out of D7141-094's automated moves (v1.1;
the commander answered "97) yes" to RFI 7141-97, recorded as D7141-117);
what to do if the runtime fails on a platform (v1.3; spike S1 passed on
every target it ran, and REQ-SRC-027, 168 and 169 stay the fallback); and
whether Pause stays, given that embedding always runs (v1.12; the
commander answered RFI 7141-114 with "114) pause/resume/reindex should
all be supported actions on embeddings", and Pause lasts until Resume,
D7141-126; REQ-SRC-207 to 209 and 263 to 285). Closed in v1.13 by
decisions D7141-129, 131 and 133: which markers keep backups and content
indexers out of `index/` (derived data, `index/` and `work/` included, is
excluded from backups and OS indexers with uniform names, and the library
is marked for indexers to skip, D7141-133; the markers follow RFC-0013
REQ-SEC-518 to 523); and whether the search and index processes write
their own product logs or relay them to the main process (logs with no
library go to the `state` location, D7141-131; logs are capped, with
30-day retention, D7141-129; both processes relay, RFC-0013 REQ-LOG-011,
which REQ-SRC-182's test row checks for the search process). Closed in
v1.17 by D7141-147: the toggle default (`search.semantic` is on by
default in v0.1, labelled alpha; the commander answered RFI 7141-124
with "124) yes, labled alpha"). The default decides only whether
queries use the semantic leg; indexing runs whatever the setting says
(REQ-SRC-158, 159; D7141-123). No first-run line offers semantic search
(the RFC-0011 item of "Changes other documents need").

[s1]: ../../research/7141-67-s1-wasm-runtime.md
[s2]: ../../research/7141-67-s2-throughput.md
[s3]: ../../research/7141-67-s3-query-path.md
[s4]: ../../research/7141-67-s4-code-quality.md
[s5]: ../../research/7141-67-s5-bit-identity.md
[s6]: ../../research/7141-67-s6-corpus-counts.md
[s8]: ../../research/7141-67-s8-background-indexing.md
[m79]: ../../research/7141-79-mac-perf.md
