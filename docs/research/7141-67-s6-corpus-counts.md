# Spike S6: text share, token lengths and vocabulary of eight real sessions

**Intent**: **Purpose**: Measure how much of a real Claude Code transcript
is natural-language text worth embedding, how long those texts are in
tokens, and how large its keyword vocabulary is, so the search RFC
(RFC-0012) can size chunking, the vector index and the keyword-search
thresholds. **Scope**: spike S6 of research
[7141-61](7141-61-search-research.md) section 14, run locally on eight of
the commander's sessions (D7141-088); counts only. NOT record text, session
ids, paths or file names (D7141-029; RFC-0004 REQ-SEC-156). NOT the other
spikes. NOT the RFC itself (section 8 only proposes its text).
**Audience**: orchestrator 7141-67-search-spikes and session commander 7141.

v1.3 (2026-12-09): evidence review 9c43-1-evidence applied: the int8 and
binary size under the proposed chunking (33 to 36 MB), research 7141-61's
comparable size (228 to 647 MB), term ranges to three significant
figures, index size as a range, labels. v1.2: doc review 9c43-2-docrev
(wording and layout; no finding changed). v1.1, mission
43b2-6-s6-corpus: token counts by both granite tokenizers (sections 4, 6
and 8). v1.0: bytes / 4 estimates only.

Labels: **exact** (counted on the eight sessions under the rules of
section 2), **estimate** (bytes / 4 as tokens, or scaled to the corpus),
**inferred** (reasoned, not measured).

## 1. Answer

- **Text share.** Natural-language text (user and assistant message text,
  and thinking text) is **2.8%** of the line bytes (exact). Research
  7141-61 section 6 assumed 10 to 50%. Tool output is 24.8%, tool-call
  arguments 3.4%, base64 9.4%, harness payloads 28.2% and metadata 28.0%.
- **Chunking.** By the granite-embedding-97m-multilingual-r2 tokenizer,
  half of the 892 texts have 44 tokens or fewer; 21% are over 256 and 13%
  over 512 (exact). 256-token chunks need 2.4 per text: 2,119 for the
  sample.
- **Index size.** Scaled to the corpus (442,846 distinct lines), that is
  about **75,000 to 84,000 vectors** under the chunking of section 8
  (78,000 to 86,000 if every text is cut into 256-token chunks;
  estimate), 33 to 36 MB as int8 plus binary codes, against 527,344 to
  1,497,534 vectors and 228 to 647 MB (int8 plus binary) in research
  7141-61 section 6. The English model's tokenizer gives about 6% more.
- **Keyword thresholds.** The natural-language vocabulary is 6,331 terms;
  with tool text, 23,129 (exact). Extrapolated to the corpus: about 30,000
  to 48,000 and 130,000 to 400,000 terms (estimate, Heaps' law), the upper
  figure 73% of the 548,040-term synthetic vocabulary that research
  7141-61 section 8 timed. Over half of the tool-text terms contain a
  digit, and `remove_diacritics` changes one term in 23,129.
- **Support.** Eight sessions from one month, two repositories and a
  profile repository, and recent Claude Code versions support the shares
  and the order of magnitude, not a precise corpus figure (section 7).

## 2. Setup, units and categories

- Machine: Apple M5 Max (Mac17,7), 128 GB, macOS 27.0.1 (26A434).
- Runtime: Homebrew Node 26.3.1 with type stripping; `node:sqlite`
  (SQLite 3.53.2), FTS5 `unicode61` and `fts5vocab`, in memory.
- Tokenizers: `@huggingface/tokenizers` 0.2.0 (`dist/tokenizers.mjs`,
  SHA-256 `1c4a848f...`) and the `tokenizer.json` files of
  `onnx-community/granite-embedding-97m-multilingual-r2-ONNX` at commit
  `536a9f241cb3f02a9c5995a1e708c784bd274859` (SHA-256
  `51947676cae1f991fa51c6b9a24e14ee5460e5f0b9f692f13bb3159829d1592a`,
  equal to the Hub tree's LFS `oid`) and
  `onnx-community/granite-embedding-small-english-r2-ONNX` at commit
  `1dc7835ba0cb9c76a3618d0bf0c427c97671b3c8` (SHA-256
  `feeb83348dcb033bc6b9d2e1f7906ca9eb2d122845000c9416d894d7c2927149`; not
  an LFS file, its git blob id equals the Hub tree's `oid`), all downloaded
  by mission 43b2-1-s1-wasm and read from its copies. This mission
  downloaded nothing and made no network call.
- Sessions: eight top-level `*.jsonl` files from the live store, from two
  of the commander's repositories and his profile repository, chosen for a
  spread of sizes and not modified on the day of the run. Each was copied
  into the mission's scratch, its SHA-256 matched against the source, and
  only the copy read. The mapping to S-a to S-h stays in the scratch.
- Scripts (scratch `.scratch/session-43b2-6-s6/`, not tracked), SHA-256
  prefixes: `extract.ts` `9a271406`, `counts.ts` `66bd05f1`, `scale.ts`
  `3a2ed8f6`, `tokens.ts` `5e8f48b3`, `verify-vocab.ts` `5eaaa58b`,
  `versions.ts` `ba70a668`. Output: `43b2-6-s6-counts.json`,
  `43b2-6-s6-tokens.json`, `per-line-counts.tsv`. Section 6's rows for
  the whole-to-512 chunking and the int8 and binary sizes are arithmetic
  on `scale.ts`'s factors and `43b2-6-s6-tokens.json`, not script output.

**Units.** A line is one JSONL line without its newline. Distinct lines
(first occurrence of a line's SHA-256) are counted, as the library stores
them (D7141-047); the 3,824 repeats were session-metadata lines (`mode`,
`permission-mode`, `session-owner`, `atis-latch`, `ai-title`: 3,782) and
42 others. Each category counts the UTF-8 bytes of decoded string values;
metadata is the line's bytes minus all categories, so it holds keys,
numbers, JSON syntax and escaping.

**Categories** (field meanings from research
[7141-1](7141-1-cc-format-claude-code-format.md) section 5):

| Category | Fields |
|----------|--------|
| user typed | `user` `message.content` string or `text` blocks, not marked as injected |
| user injected | the same, when `isMeta`, `isCompactSummary` or `origin.kind` other than `human` |
| assistant text | `assistant` `text` blocks |
| thinking | non-empty `thinking` strings |
| tool call | `tool_use.input` strings |
| tool call, wire copy | `wireToolInputs` strings (a second copy of the arguments) |
| tool output | `tool_result.content` and `toolUseResult` strings |
| base64 | `signature`, `redacted_thinking` `data`, image and document `source.data`, and any string of 256 or more base64 characters in the fields of the rows above and below (metadata strings are not tested) |
| harness | payloads of `attachment`, `system`, `progress`, `api-request`, `api-request-blob`, `api-request-shape`, `queue-operation` and `last-prompt` records |
| metadata | everything else |

An embeddable **text** is one record's user, assistant or thinking text,
its blocks joined.

## 3. Sessions and byte shares

Exact. "File MB" is the file's size (all lines with newlines); shares are
of distinct-line bytes; "NL" is the four text categories.

| Session | File MB | Lines | Distinct | User + assistant records | NL % | Tool call % | Tool output % | Base64 % | Harness % | Metadata % |
|---------|---:|------:|---------:|------------:|-----:|------:|------:|-----:|-----:|-----:|
| S-a | 18.21 | 5,001 | 3,612 | 2,202 | 3.0 | 4.8 | 23.7 | 13.8 | 20.7 | 29.2 |
| S-b | 15.31 | 4,331 | 3,317 | 1,699 | 3.2 | 3.5 | 23.0 | 9.3 | 30.6 | 27.0 |
| S-c | 9.65 | 2,973 | 2,222 | 1,059 | 3.8 | 1.7 | 36.1 | 6.6 | 20.2 | 29.8 |
| S-d | 6.30 | 2,186 | 1,623 | 928 | 0.7 | 3.8 | 26.4 | 6.6 | 25.9 | 32.8 |
| S-e | 1.70 | 287 | 219 | 90 | 0.7 | 0.8 | 16.6 | 1.7 | 64.4 | 15.0 |
| S-f | 0.61 | 58 | 49 | 10 | 0.3 | 0.0 | 0.3 | 0.6 | 88.7 | 9.9 |
| S-g | 0.77 | 102 | 90 | 16 | 0.2 | 0.1 | 0.1 | 0.3 | 88.1 | 11.1 |
| S-h | 0.83 | 154 | 136 | 29 | 0.4 | 0.2 | 0.3 | 0.5 | 83.5 | 15.0 |
| **All** | 53.37 | 15,092 | 11,268 | 6,033 | 2.8 | 3.4 | 24.8 | 9.4 | 28.2 | 28.0 |

"Tool call %" excludes the wire copy, a further 3.4%. In bytes, of
52,917,135 distinct-line bytes: user typed 45,437; user injected 866,854;
assistant text 520,362; thinking 30,348; tool call 1,804,535; wire copy
1,803,725; tool output 13,143,986; base64 4,979,996; harness 14,930,308;
metadata 14,791,584. No line failed to parse. Each session was written by
one Claude Code version, from 2.1.319 to 2.1.339.

Short sessions are mostly harness: their API log repeats the system prompt
and tool definitions, so the share of text grows with session length
(inferred).

## 4. Embeddable texts and their length

Exact. Tokens are content tokens of the granite-embedding-97m-multilingual-r2
tokenizer, special tokens excluded (a model input adds two). Words follow
`unicode61`: the script's word total, 235,297, equals FTS5's token total
for the same texts.

| Kind | Texts | Bytes | Words | Tokens | p50 | p90 | p99 | Max | > 64 | > 128 | > 256 | > 512 | > 8,192 | 256-token chunks |
|------|------:|------:|------:|-------:|----:|----:|----:|----:|-----:|------:|------:|------:|--------:|------:|
| user typed | 152 | 45,437 | 7,988 | 10,763 | 34 | 152 | 641 | 714 | 37 | 16 | 9 | 4 | 0 | 165 |
| user injected | 105 | 866,854 | 134,896 | 223,334 | 366 | 7,197 | 9,488 | 12,713 | 79 | 77 | 64 | 48 | 7 | 931 |
| assistant text | 491 | 520,362 | 86,916 | 131,522 | 40 | 721 | 2,858 | 10,564 | 176 | 155 | 115 | 67 | 1 | 879 |
| thinking | 144 | 30,348 | 5,497 | 6,885 | 46 | 62 | 76 | 79 | 11 | 0 | 0 | 0 | 0 | 144 |
| **All** | 892 | 1,463,001 | 235,297 | 372,504 | 44 | 820 | 7,745 | 12,713 | 303 | 248 | 188 | 119 | 8 | 2,119 |

All texts by three counters:

| Counter | Tokens | Bytes per token | p50 | p90 | p99 | Max | > 64 | > 128 | > 256 | > 512 | > 8,192 | 256-token chunks | 512-token chunks | Whole to 512, else 256 |
|---------|-------:|----:|----:|----:|----:|----:|-----:|------:|------:|------:|--------:|------:|------:|------:|
| granite 97m multilingual r2 | 372,504 | 3.93 | 44 | 820 | 7,745 | 12,713 | 303 | 248 | 188 | 119 | 8 | 2,119 | 1,446 | 2,050 |
| granite small english r2 | 403,494 | 3.63 | 47 | 889 | 8,412 | 13,976 | 313 | 248 | 198 | 125 | 9 | 2,241 | 1,506 | 2,168 |
| bytes / 4 (estimate) | 366,080 | 4.00 | 48 | 798 | 7,234 | 11,392 | 322 | 229 | 186 | 122 | 6 | 2,091 | 1,432 | 2,027 |

- Shares of all texts over 64, 128, 256, 512 and 8,192 multilingual
  tokens: 34.0%, 27.8%, 21.1%, 13.3% and 0.9%.
- Injected user text (compaction summaries, task notifications and other
  harness prompts in user records) is 59% of the text bytes in 12% of the
  texts; typed prompts are 3%.
- Thinking text was recorded in 144 records, none over 79 tokens.
- Tokenizing the 892 texts took 246 ms (multilingual) and 384 ms
  (English) on one core, once each (not a benchmark).

## 5. Vocabulary

Exact. In-memory FTS5 tables as RFC-0002's `record_fts`
(`content=''`, `contentless_delete=1`, `detail=full`), one per tokenizer
setting, read with `fts5vocab` (`row`). Corpus A is the 892 texts; corpus B
adds the 29,612 tool-call and tool-output strings (16.4 MB in all).

| Measure | A, NL text | B, NL and tool text |
|---------|-----------:|--------------------:|
| Tokens | 235,297 | 2,532,033 |
| Terms, `remove_diacritics 0` | 6,331 | 23,129 |
| Terms, `remove_diacritics 1` | 6,331 | 23,128 |
| Terms, `remove_diacritics 2` | 6,331 | not run |
| Terms of 4 or more characters | 5,081 (80.3%) | 20,542 (88.8%) |
| 4 to 7 characters | 2,885 (45.6%) | 14,295 (61.8%) |
| 8 or more characters | 2,196 (34.7%) | 6,247 (27.0%) |
| 4 or more characters, no digit | 4,415 (69.7%) | 9,673 (41.8%) |
| Terms containing a digit | 1,523 (24.1%) | 12,532 (54.2%) |
| Terms in one document only | 2,170 (34.3%) | 1,687 (7.3%) |
| Terms over 64 characters | 0 | 1 |
| Index size, `remove_diacritics 0`, built with a commit at each Heaps point | 655,360 B | 7,208,960 B |
| Index size, `remove_diacritics 1`, built in one transaction | 606,208 B | 7,110,656 B |
| Index bytes per text byte | 0.41 to 0.45 | 0.43 to 0.44 |

A second count in plain JavaScript (lower-cased `unicode61`-like words)
gave 6,331 and 23,128 terms. The index size depends on how the table was
built (intermediate commits leave more segments), so it is a range.

**Heaps' law**, V = k n^β (n tokens, V terms), least squares on log-log
points taken as the texts were added:

| Corpus | Order | Points | k | β | R² |
|--------|-------|-------:|--:|--:|---:|
| A | S-a to S-h, FTS5 | 12 | 15.9 | 0.486 | 0.988 |
| A | S-a to S-h, JavaScript | 11 | 25.8 | 0.442 | not computed |
| A | S-h to S-a, JavaScript | 14 | 12.1 | 0.516 | not computed |
| B | S-a to S-h, FTS5 | 19 | 9.28 | 0.520 | 0.976 |
| B | S-h to S-a, JavaScript | 21 | 1.93 | 0.664 | not computed |

The fit depends on the order of the sessions, so each extrapolation in
section 6 is a range.

## 6. Scaled to the corpus

Estimate. Three bases scale the sample to research 7141-61's corpus
(442,846 distinct lines, 2.16 GB): per distinct line (x 39.3), per byte
(x 40.8), and per user and assistant record (x 36.8; the corpus's 50.1%
share of user and assistant records, research 7141-1 section 4, applied
to its distinct lines).

| Measure | Per user + assistant record | Per distinct line | Per byte |
|---------|------:|------:|------:|
| NL text | 53.8 MB | 57.5 MB | 59.7 MB |
| Texts (one vector each) | 32,821 | 35,057 | 36,410 |
| Multilingual tokens | 13.7 M | 14.6 M | 15.2 M |
| English tokens | 14.8 M | 15.9 M | 16.5 M |
| 256-token chunks, multilingual | 77,969 | 83,279 | 86,494 |
| 256-token chunks, English | 82,458 | 88,074 | 91,474 |
| Whole text to 512 tokens, else 256-token chunks, multilingual | 75,430 | 80,567 | 83,678 |
| Whole text to 512 tokens, else 256-token chunks, English | 79,772 | 85,205 | 88,495 |
| int8 (384 B) plus binary (48 B), whole to 512, else 256, multilingual | 32.6 MB | 34.8 MB | 36.1 MB |
| int8 (384 B) plus binary (48 B), 256-token chunks, multilingual | 33.7 MB | 36.0 MB | 37.4 MB |
| int8 (384 B) plus binary (48 B), 256-token chunks, English | 35.6 MB | 38.0 MB | 39.5 MB |
| A: `unicode61` tokens | 8.66 M | 9.25 M | 9.60 M |
| A: terms (three fits of section 5) | 30,300 to 45,800 | 31,200 to 47,400 | 31,700 to 48,400 |
| A: keyword index | 22.3 to 24.1 MB | 23.8 to 25.8 MB | 24.7 to 26.8 MB |
| B: text | 0.60 GB | 0.64 GB | 0.67 GB |
| B: `unicode61` tokens | 93.2 M | 99.5 M | 103.4 M |
| B: terms (two fits) | 130,000 to 375,000 | 135,000 to 391,000 | 138,000 to 401,000 |
| B: keyword index | 262 to 265 MB | 279 to 283 MB | 290 to 294 MB |

At the throughputs research 7141-61 section 6 lists (about 1.9 to 231
embeddings per second, two of its four rows at sequence length 512),
80,000 vectors take about 6 minutes to 12 hours; shorter inputs make it
faster (inferred; spike S2 measures it).

## 7. How far a handful supports this

- **Representative of recent work only.** The eight sessions were last
  written from 2026-11-11 to 2026-12-08, by Claude Code 2.1.319 to
  2.1.339, in two repositories and a profile repository, and are
  agent-heavy (many tool calls). The corpus reaches back to 2.1.45
  (February 2026), before the API log (2.1.301) and attachments
  (2.1.145); older lines carry less harness payload, so per-line scaling
  may undercount their text (inferred). The record-based basis is less
  sensitive to this; the three bases agree within 11%.
- **Main sessions only.** Subagent transcripts, about 60% of the corpus's
  transcript identities (research 7141-1 section 8.1), were not sampled;
  a delegate's prompt and report are long texts, so they may lengthen the
  tail (inferred).
- **Shares vary within one order of magnitude across the four large
  sessions** (NL 0.7 to 3.8%, tool output 23.0 to 36.1%), so the order of
  magnitude holds: tens of thousands of vectors, not a million.
- **Vocabulary extrapolation is weak.** 1.5 MB (A) and 16.4 MB (B) are
  extrapolated 37 to 41 times; the fits differ by order, and new projects
  add terms faster than one fit predicts. Read the term ranges as an order
  of magnitude.
- **Bytes / 4 is close for this text**: within 2% of the multilingual
  tokenizer's total and 9% under the English one's.

## 8. Proposed RFC-0012 text

> **Embedding input.** Semantic search shall embed, per record, the
> natural-language text of user and assistant messages and recorded
> thinking text, its role kept as a label. It shall not embed tool-call
> arguments, tool output, base64 payloads or harness context (S6: they are
> 66% of line bytes, 69% with the wire copy of tool arguments;
> natural-language text is 2.8%).
>
> **Chunking.** A text of at most 512 model tokens shall be one input; a
> longer text shall be split into 256-token windows, each a vector keyed by
> record and window. Sizing for the corpus of research 7141-61: about
> 75,000 to 84,000 vectors with granite-embedding-97m-multilingual-r2 and
> 33 to 36 MB of int8 and binary codes (S6, estimate).
>
> **Keyword index.** `record_fts` shall index message text, tool-call
> arguments and tool output; base64-like strings of 256 or more characters
> shall not be indexed (they are 9.4% of line bytes and split into random
> terms, inferred). Sizing: about 0.43 to 0.44 index bytes per text byte,
> 262 to 294 MB for the corpus (S6, estimate).
>
> **Spelling candidates.** Tier T2 shall draw candidates only from terms of
> 4 or more characters that contain no digit (42% of the tool-text
> vocabulary, S6).

## Not run

- `remove_diacritics 2` on corpus B; Heaps fits in more orders than two.
- Subagent transcripts, archive copies, and harnesses other than Claude
  Code.
- Index size with `detail=column` or `detail=none`.
- Embedding itself (spikes S2 to S5).
