# Aggregating and presenting keyword and semantic search results

**Intent**: **Purpose**: Answer, from the state of the art, how hybrid
(lexical and dense) search results are fused, presented and evaluated, and
what that means for viewsesh: whether RFC-0012's two-group reciprocal rank
fusion suits evidence work, what v0.1's architecture needs so that v0.2 can
redesign aggregation and presentation without reworking the search legs,
the indexes or the store (D7141-148) (Erratum v1.1: D7141-148 names the
search legs and the store, not the indexes; see Verification R2), and how
v0.2 should plan that work.
**Scope**: fusion methods and engine defaults, re-rankers that could run
locally, presentation patterns, offline evaluation, evidence-work
constraints, and their implications, from sources read on 2026-12-09 and
RFC-0012 as it stands in mission 7141-78-results-arch's worktree. NOT an
RFC or a decision. NOT product code. Nothing was installed or downloaded.
**Audience**: The commander, session commander 7141, and the implementers
of RFC-0012 and RFC-0011.

v1.3 (2026-12-10), mission 7141-78-results-arch: `Since` markers in
sections 3.6 and 5 and Sources, since PR #32 put spike S4 on `main`.
v1.2 (2026-12-10), doc review f899-3-docrev-note: section 5 cites spike S4
in section 3.6's form (cosmetic; no finding changed).
v1.1 (2026-12-09), verifier f899-2-verify: the
[Verification](#verification-f899-2-verify-v10) section (80 confirmed, 12
refuted, 5 unverifiable) and Erratum markers for F7, F8, F19, F21, P10, X2,
R1, R2, R11, R13, R18 and R20; link `[chuklin]` added for P10.
v1.0 (2026-12-09), mission 7141-78-results-arch, written by delegate
f899-1-research from the source notes of its delegates 8a75-1-fusion,
8a75-2-present and 8a75-3-eval. Verification: pending (an independent
verifier, launched by mission 7141-78-results-arch).

Conventions:

- **Labels**: a fact with a source is **verified**: read in that source on
  2026-12-09 through the chrome-devtools browser. **Inferred** marks this
  mission's reasoning from verified facts; **unknown** marks what the
  sources read do not say. A recommendation is this mission's, never a
  decision.
- **Depth**: several papers were read as abstract only (ACM's site showed
  a bot check, which was not bypassed); [Sources](#sources) marks each.
- **Terms**: "leg" is one retrieval method's ranked list (RFC-0012's
  keyword leg and semantic leg); "fusion" turns the legs' lists into one
  ranking; "presentation" is everything the user sees of that ranking.

## 1. Question and answer

The commander asked (2026-12-09, about 23:55Z) (Erratum v1.1: the session
transcript records the prompt at 23:19Z; see Verification R1): "have we
defined how semantic and text search results will be aggregated and
presented to users? that should be something lots of thought and work is
put into in v.2. v.1 should plan for this with proper
architecture/modularity/scaffolding." D7141-148 records the answer: deep
work in v0.2, a modular v0.1.

Answers, each detailed below:

1. **v0.1's two-group RRF is consistent with the evidence for evidence
   work** (section 6.4). Nothing read argues against putting exact matches
   first; lexical search is a robust baseline ([BEIR][beir]), the bundled
   model is not typo-robust (spike S4), and e-discovery tools keep keyword
   and conceptual results separable ([Relativity][rel-concept],
   [Everlaw][everlaw]). Gaps: no requirement read shows the group
   boundary to the user, and REQ-SRC-030 leaves the rank origin and the
   keyword list's depth unstated.
2. **RRF is the safe default, not the best ranker.** It needs no labelled
   data: Qdrant calls it the safe default and Elasticsearch says it needs
   no tuning ([Qdrant][qdrant], [Elasticsearch][es-rrf]); a tuned convex
   combination of normalized scores beats it in and out of domain
   ([Bruch et al.][bruch]), and Weaviate made score fusion its default
   ([Weaviate][weaviate-concepts]). Tuning needs a graded relevance set,
   which viewsesh does not have yet.
3. **v0.1's architecture needs these seams** (section 7): legs that hand
   fusion their in-memory scores as well as ranks, a pure fusion strategy
   registered by versioned method ID with grouping as its own step, a
   re-ranking slot, one typed versioned result model for the UI and
   `search --json`, one replaceable presentation component, and an
   offline relevance harness with a standard-library Python oracle.
4. **Presentation sources favour labels over scores and passages over
   words for semantic snippets, and find that position matters more in a
   blended list than in sections** (section 4). Interleaving is an online
   evaluation method that needs user clicks, out of bounds for viewsesh
   (D7141-024).
5. **v0.2's work starts with the evaluation set** (section 8): without
   graded judgments none of the stronger fusion methods or re-rankers can
   be tuned or shown to help.

## 2. Where v0.1 stands

RFC-0012 as it stands in the worktree (read 2026-12-09):

- **Ranking.** REQ-SRC-030: two groups, records found by T0 (exact) first,
  then every other record; each group ordered by the sum over the keyword
  list and the semantic list of 1/(60 + rank), the rank counted among the
  group's records only; ties by record row hash. Design, "Fusion" gives
  the reasons: ranks only, so BM25's scale (which changed between SQLite
  versions for the same row, research [7141-61](7141-61-search-research.md)
  section 8) never meets the similarity scale, and literal hits lead.
- **No scores.** REQ-SRC-031 and 175: no BM25, similarity or fusion score
  is shown or stored; a result shows its labels and its place.
- **Labels.** REQ-SRC-010 and 141: one label per method, each a
  `RenderValue` with its method ID (`search-exact-v1`,
  `search-variants-v1`, `search-spelling-v1`, `search-near-spelling-v1`,
  `search-semantic-v1`, `search-more-like-this-v1`,
  `search-fusion-rrf-v1`, `search-collapse-v1`, `search-filter-v1`).
  REQ-SRC-153: labels are text, never colour alone.
- **Snippets.** REQ-SRC-011: at most 200 characters around the first
  keyword match or of the best semantic window; REQ-SRC-143 marks matched
  words.
- **Timing.** REQ-SRC-032, 176, 177: the keyword leg never waits;
  semantic results that arrive later are offered as "Results by meaning
  ready" and never reorder shown rows by themselves.
- **Determinism.** REQ-SRC-033: the completed fused list is the same on
  every run for the same query, options, snapshot and index.
- **Collapse.** REQ-SRC-012, 144, 145: records sharing a record hash in a
  session's versions are one result.
- **Semantic leg.** Binary-code candidates rescored by int8 vectors, at
  most 200 records above a floor (REQ-SRC-155 to 157), an exact scan, not
  an approximate index (Design, "Semantic leg") (Erratum v1.1: the exact
  binary scan and the v0.2 approximate index are in Design, "Scale"; see
  Verification R11).
- **CLI.** REQ-SRC-240: `search --json` prints JSON lines with a
  versioned schema, v0.1's programmatic interface (D7141-118).

Research 7141-61 sections 7, 8 and 12 already justify RRF over raw scores
and exact-first ordering (Erratum v1.1: sections 8 and 12 do; section 7
covers vector storage and the repeatable order of exact vector search; see
Verification R13); this note does not repeat them.

## 3. Fusion methods

### 3.1 Reciprocal rank fusion

- **Definition.** Each document scores the sum over rankings of
  1/(k + rank); k = 60 was fixed in a pilot and found "near-optimal, but
  ... not critical": MAP varied from 0.2072 at k = 0 to a plateau of
  0.2138 to 0.2147 between k = 40 and 90 ([Cormack et al.][rrf]).
- **Against other fusions.** RRF beat Condorcet in every TREC test
  collection tried and CombMNZ in all but one, and beat the best single
  run except where that run had a human in the loop; it combines ranks
  without regard to the systems' scores ([Cormack et al.][rrf]).
- **Weaknesses.** RRF ignores the distance between scores, is sensitive
  to k, and a k tuned in domain generalized poorly out of domain
  ([Bruch et al.][bruch]).
- **Rank origin differs.** Cormack et al. and Elasticsearch count the top
  result as rank 1 ([Elasticsearch][es-rrf]); Weaviate's and Qdrant's
  formulas count it as 0 ([Weaviate][weaviate-concepts], [Qdrant][qdrant]).
  REQ-SRC-030 says "place in that list" without fixing the origin
  (inferred: an implementer could pick either, and the test oracle must
  match).
- **Window.** Elasticsearch fuses each child's top `rank_window_size`
  results and pages consistently only while that window is fixed
  ([Elasticsearch][es-rrf]). REQ-SRC-157 caps the semantic list at 200;
  the sections of RFC-0012 read state no depth for the keyword list
  (unknown whether another section does).

### 3.2 Score normalization and convex combination

- **Convex combination.** f = alpha x semantic + (1 - alpha) x lexical,
  each normalized. With theoretical min-max normalization (TM2C2), it
  significantly beat RRF (k = 60) on nDCG on every dataset tried, alpha
  between 0.6 and 0.8 worked consistently, and under 5% of the training
  data was enough to settle alpha ([Bruch et al.][bruch]).
- **Normalization choice matters little** once scores are normalized;
  a convex combination of unnormalized BM25 and semantic scores was
  ineffective and inconsistent, since BM25 is unbounded
  ([Bruch et al.][bruch]) (Erratum v1.1: the paper says often ineffective,
  and adding unnormalized lexical scores, while it degraded in-domain
  ranking, often gave significant gains out of domain; see Verification
  F7). The paper studied two retrievers at collection level, not per
  query ([Bruch et al.][bruch]).
- **Per-query normalization has edge cases.** OpenSearch's min-max, l2
  and z-score each put a different document first on its worked example
  (Erratum v1.1: min-max and l2 put the same document first, in the same
  order; only z-score puts another first; see Verification F8);
  z-score collapses every below-mean document to one value; arithmetic
  mean halves the score of a document only one clause found
  ([OpenSearch normalization][os-norm]).
- **Distribution-based score fusion (DBSF)** maps each list by mean ± 3
  standard deviations; a single outlier can skew a query ([Qdrant][qdrant]).
- **For viewsesh** (inferred): FTS5's `bm25()` has no theoretical bound
  and its scale changed between SQLite versions (research 7141-61
  section 8), so TM2C2 would need per-query min-max or DBSF on the keyword
  side, and any score fusion needs the legs' scores in memory at query
  time. REQ-SRC-031 and 175 forbid showing or storing scores, not using
  them in memory.

### 3.3 CombSUM and CombMNZ

Fox and Shaw defined CombSUM (sum of similarities) and CombMNZ (sum times
the number of runs that retrieved the document); they used one weighting
scheme for all runs so that scores had similar ranges, and listed
normalization as future work ([Fox and Shaw][foxshaw]). CombMNZ rewards a
document found by several methods; RRF does the same through its sum
(inferred).

### 3.4 What engines ship

| Engine | Hybrid fusions offered | Default | RRF k |
|--------|------------------------|---------|-------|
| Elasticsearch 9 | RRF retriever, weighted from 9.2; linear retriever with `minmax` or `l2_norm` | none between the two; RRF "requires no tuning" | 60 |
| OpenSearch | normalization processor (`min_max` default, `l2`, `z_score`); score ranker processor (RRF, 2.19) | none between the two | 60 |
| Vespa | global-phase `normalize_linear`, `reciprocal_rank`, `reciprocal_rank_fusion` | the application's ranking expression | 60 |
| Weaviate | `relativeScoreFusion` (min-max), `rankedFusion` (RRF) | `relativeScoreFusion` since v1.24; alpha 0.75 | 60, rank from 0 |
| Qdrant | RRF (weighted from v1.17), DBSF | RRF, "the safe default" | 2, rank from 0, settable from v1.16 |
| Azure AI Search | RRF, weights on vector queries | RRF whenever two or more queries run | about 60 |

Sources: [Elasticsearch RRF][es-rrf], [RRF retriever][es-rrf-ret],
[linear retriever][es-linear], [OpenSearch hybrid][os-hybrid],
[normalization][os-norm], [score ranker][os-rrf], [Vespa][vespa],
[Weaviate how-to][weaviate-hybrid], [concepts][weaviate-concepts],
[Qdrant][qdrant], [Azure][azure-rrf].

Qdrant's guidance maps the choice to evidence: weighted RRF tuned on an
evaluation set if there is one, DBSF if raw scores are trusted, plain RRF
otherwise; it says hand-tuned weights without measurement are unlikely to
beat the default ([Qdrant][qdrant]). Elasticsearch, Azure and Weaviate
expose the fused score or its parts to developers (`_score`,
`@search.score`, `debug`, `explain_score`) ([Elasticsearch][es-rrf],
[Azure][azure-rrf], [Weaviate how-to][weaviate-hybrid]).

### 3.5 Learned rankers

LambdaMART, the boosted-tree form of LambdaRank, learns a ranking from
graded relevance labels per query ([Burges][burges]). The same report shows
how to find exactly the linear combination of two rankers that maximizes
nDCG, by sweeping its weight ([Burges][burges]), which is the tuning step
of a convex combination (inferred). Every method in it needs labelled
query-document judgments ([Burges][burges]) (Erratum v1.1: RankNet needs
only a set of preferred document pairs per query, not labels; LambdaRank
and LambdaMART use graded labels; see Verification F19); viewsesh has no
clicks to learn from (D7141-024), so a learned ranker could learn only
from synthetic or locally judged data (inferred).

### 3.6 Re-rankers that could run locally

A cross-encoder scores each query-document pair; it is more accurate but
less efficient than an embedding model, so it re-ranks a top-k
([bge-reranker-base][hf-bge-base]). Engines place it after fusion: Vespa's
global phase runs ONNX cross-encoders on the merged top hits ([Vespa][vespa]),
Azure's semantic ranker runs after RRF ([Azure][azure-rrf]), and Qdrant
re-scores dense candidates with a ColBERT late-interaction model
([Qdrant][qdrant]).

From the model cards, all unevaluated for viewsesh (D7141-106, 111; P13):

| Model | Kind | Parameters | Licence | Languages | ONNX in its repository |
|-------|------|-----------|---------|-----------|------------------------|
| [ms-marco-MiniLM-L6-v2][hf-minilm] | cross-encoder | 22.7M | Apache-2.0 | English | yes; int8 files 23.2 MB |
| [answerai-colbert-small-v1][hf-colbert] | late interaction | 33.4M | Apache-2.0 | English | yes |
| [mxbai-rerank-xsmall-v1][hf-mxbai] | cross-encoder | 70.8M | Apache-2.0 | English | yes; quantized 87.2 MB |
| [granite-embedding-reranker-english-r2][hf-granite] | cross-encoder | 149M | Apache-2.0 | English | no |
| [jina-reranker-v2-base-multilingual][hf-jina] | cross-encoder | 278M | CC-BY-NC-4.0 | multilingual | yes |
| [bge-reranker-base][hf-bge-base] | cross-encoder | 0.3B | MIT | Chinese, English | yes; 1.11 GB |
| [bge-reranker-v2-m3][hf-bge-m3] | cross-encoder | 0.6B | Apache-2.0 | multilingual | no; weights 2.27 GB |

- No card states a CPU latency; MiniLM-L6's 1,800 documents per second
  were measured on a V100 GPU ([MiniLM card][hf-minilm]).
- jina's card limits the repository to research and evaluation
  ([jina card][hf-jina]), so it does not fit an MIT product (inferred).
- The granite card says it left out MS MARCO because of that dataset's
  non-commercial licence ([granite card][hf-granite]); MiniLM-L6 is
  trained on MS MARCO ([MiniLM card][hf-minilm]). Whether that affects
  its use is a question for its tool evaluation (unknown).
- The only multilingual candidates are the 0.6B model with no ONNX file
  and the non-commercial one, while v0.1's embedding model is
  multilingual (D7141-109) (inferred: a small re-ranker would serve
  English queries only).
- Spike S4 found that a text's vector depends on the batch it is embedded
  with in viewsesh's runtime (research 7141-67, S4, on the branch of
  pull request #32) (Since 2026-12-09: on `main`, PR #32 merged as
  4572906); a cross-encoder in the same runtime may behave the
  same way, so scoring each pair alone is the deterministic choice
  (inferred, not run).

## 4. Presentation patterns

### 4.1 One list, labels and no scores

- Results are most often a vertical list of surrogates: title, metadata
  and a query-biased summary ([Hearst][hearst]).
- Numeric or graphical relevance scores have fallen out of favour: users
  cannot interpret them, top scores are close together, and studies found
  no preference for score bars ([Hearst][hearst]). v0.1's no-score rule
  (REQ-SRC-031) agrees.
- Relativity shows a concept "Rank" from 0 to 100 and says it is a
  distance, "not percentage of relevancy" ([Relativity][rel-concept]); a
  number shown to reviewers needs that caveat (inferred).

### 4.2 Sections versus blending

- Google once split the results for an ambiguous query into sections
  divided by rules, one per sense; blended results (news, images) were
  reported to do best a few positions down rather than in first place
  ([Hearst][hearst]).
- In a study of 48 participants comparing one blended list with a panel
  per source, result position mattered significantly only in the blended
  design ([Sushmita et al.][sushmita], abstract only).
- Users engage more with the web results when blended image results match
  the query's intended sense ("spill-over"), an effect found for images,
  shopping and video but not news ([Arguello et al.][arguello13], abstract
  only).
- Aggregated search splits the problem into selecting sources and
  presenting each one beside the core results ([Arguello][arguello17],
  abstract only).
- GitHub's results view lets the user switch between result types (code,
  issues, pull requests, repositories) ([GitHub][github]).
- For viewsesh (inferred): REQ-SRC-030's two groups are sections in all
  but name. Nothing in the requirements read shows the boundary, so a
  semantic-only row in group 2 sits directly under the last exact match.

### 4.3 Interleaving

Interleaving merges two rankings into one list so that user clicks show
which ranker is better; it was more sensitive than absolute usage metrics
([Radlinski et al.][radlinski], [Chapelle et al.][chapelle], both abstract
only). It is an online evaluation method built on clicks, not a
presentation design; grouped pages need a grouping-aware variant
([interleaving aggregated search][interleave-agg], abstract only)
(Erratum v1.1: that link serves Chapelle et al.; the source of this point
is [Chuklin et al.][chuklin], CIKM 2013, abstract only; see Verification
P10). viewsesh collects no usage data (D7141-024), so interleaving is out
of bounds for the product (inferred).

### 4.4 "Why this result"

- Google's panel explains a result by plain factors, such as whether the
  page has matching keywords or related terms and its language, not by a
  score ([Google blog][google-blog], 2022; the factors the current panel
  lists are unknown, [Google help][google-help]).
- Engine-level explanations are numeric trees for developers:
  Elasticsearch's explain API ([explain][es-explain]), Weaviate's
  `explain_score` ([Weaviate how-to][weaviate-hybrid]), Azure's `debug`
  subscores ([Azure][azure-rrf]) (Erratum v1.1: only Elasticsearch's is a
  tree; Weaviate's `explain_score` is a text line per contribution, and
  Azure's page does not show the shape of `debug`; see Verification F21).
- Explainable retrieval is an open research area, including how to
  evaluate explanations ([Anand et al.][anand], abstract only).
- For viewsesh (inferred): its method labels already name the factors
  (exact words, word forms, spelling, meaning). A v0.2 panel could add the
  matched terms, the semantic window, each leg's rank and the fusion
  method ID, all without scores.

### 4.5 Snippets and highlighting for semantic matches

- Keyword-in-context (query-biased) summaries are the de facto standard,
  beat leading sentences in a study, and clicks rise when every query term
  appears; term highlighting is repeatedly found useful ([Hearst][hearst]).
- For dense matches the engines select passages, not words:
  Elasticsearch's semantic highlighter returns the chunks most similar to
  the query ([ES highlighting][es-highlight], [semantic_text
  retrieval][es-semantic]); OpenSearch uses a second, sentence-level model
  and highlights sentences that may contain none of the query terms
  ([OpenSearch][os-semhl]); Azure returns extractive captions with
  phrase-level highlights ([Azure semantic][azure-semantic]).
- For viewsesh (inferred): REQ-SRC-011's "best semantic window" matches
  Elasticsearch's choice. Marking words inside a semantic window as
  "matched" (REQ-SRC-143) would be wrong; choosing the best sentence
  inside a 256-token window would need more embeddings or a second model
  at query time, a v0.2 candidate.

### 4.6 Grouping by session

Web results group hits from one site under the top one with a "more from
this site" link, and results can be grouped by a metadata field
([Hearst][hearst]). Elasticsearch's field collapsing keeps the top hit per
key and expands each group with `inner_hits`, one extra query per group
([ES collapse][es-collapse]). For viewsesh the key would be the session
(inferred); v0.1 collapses only identical records across versions
(REQ-SRC-012).

### 4.7 E-discovery review tools

- Relativity's concept search uses latent semantic indexing, sorts by
  rank with a fixed minimum rank of 60 from the viewer, and advises
  against single-word concept queries ([Relativity][rel-concept],
  [conceptual analytics][rel-analytics]); find-similar uses a whole
  document as the query ([find similar][rel-similar]).
- Relativity combines concept and keyword search by using one to narrow
  the other, not by a fused ranking ([Relativity][rel-concept]).
- Everlaw's clustering map hides outlier documents and counts the
  documents not shown; a keyword search filters the map
  ([Everlaw][everlaw]).
- Neither vendor's pages read make a recall or completeness claim for
  conceptual search ([Relativity][rel-concept], [Everlaw][everlaw]).

## 5. Evaluation

- **Graded relevance and nDCG.** Highly relevant documents should be
  ranked first; cumulated gain, its discounted form and its normalized
  form (nDCG) credit them ([Järvelin and Kekäläinen][ndcg], abstract
  only).
- **Measures and names.** Recall@k is the share of a query's relevant
  documents in the top k; "any relevant document in the top k" is
  Success@k by TREC convention; RR is the reciprocal rank of the first
  relevant document ([ir-measures][irm]).
- **Paired comparison.** Randomization, bootstrap and paired t tests gave
  practically the same answers over TREC runs; the Wilcoxon and sign tests
  should not be used for a difference in means ([Smucker et
  al.][smucker], abstract only).
- **Tools.** [trec_eval][trec-eval] is C under NIST's public-service
  notice; [ir-measures][irm-gh] (Apache-2.0) needs pandas and
  pytrec-eval-terrier; [ranx][ranx] (MIT, 13 dependencies) offers paired
  t, Fisher randomization and Tukey tests, 25 fusion methods and
  fusion tuning, and its metrics were tested against trec_eval. None is
  standard-library Python, so none can be the oracle (D7141-058); each
  could cross-check the oracle (inferred).
- **Collections.** BEIR's 18 datasets show BM25 as a robust baseline, and
  re-ranking and late-interaction models best on average at high cost
  ([BEIR][beir], abstract only).
- **Clicks.** None of the measures above needs user clicks; they need
  relevance judgments ([Järvelin and Kekäläinen][ndcg], [ir-measures][irm]).
- **A seed set exists.** Spike S4 built 20,000 synthetic texts and 1,830
  labelled queries: seven English variants per topic (own words,
  paraphrase, question, both with typos, lower and upper case) and 40
  queries in four other languages, each relevant text graded 2 or 1. It
  measured recall@10 and nDCG@10 on them (research 7141-67, S4, on the
  branch of pull request #32) (Since 2026-12-09: on `main`, PR #32 merged
  as 4572906).

## 6. Evidence-work constraints

### 6.1 Exact matches first

Lexical search is a robust baseline out of domain ([BEIR][beir]); the
bundled model kept only 25% to 39% of a clean query's top 10 when about a
third of the words were misspelt (spike S4) (Erratum v1.1: 25% and 28% for
the bundled model; 34% and 39% are the English fallback's; see Verification
R18); e-discovery tools keep keyword results separable from conceptual
ones (section 4.7). Exact-first ordering keeps the literal evidence a
reviewer can verify at the top (inferred).

### 6.2 No claim of completeness

- Exhaustive manual review is not a gold standard; technology-assisted
  review (TAR) may use keyword, conceptual and other searches, judged by
  recall, precision and F1 ([Grossman and Cormack][grossman]).
- Most TAR stopping rules lack valid statistical guarantees; recall is
  certified from random samples ([Lewis et al.][lewis], abstract only)
  (Erratum v1.1: the abstract says this of one-phase TAR workflows, and
  gives sample-based stopping rules without saying the samples are random;
  see Verification X2).
- Even TREC's Total Recall track treats recall "as close as practicable to
  100%" as a target ([TREC Total Recall][trec-tr], first page read).
- For viewsesh (inferred): a viewer that samples nothing has no basis for
  a recall figure. RFC-0012's "no match by <methods>" and coverage
  statements (REQ-SRC-017, 150 to 152) state what ran, not what exists,
  as D7141-038 requires.

### 6.3 Determinism and reproducibility

- Engine scores can differ between runs: Elasticsearch replicas hold
  different statistics, and ties fall back to an internal document order
  ([ES consistent scoring][es-consistent], 8.19 page, no longer updated).
- Approximate (HNSW) search can shift a ranking between requests; exact
  search gives a stable order at higher cost ([Qdrant search][qdrant-search]);
  HNSW recall is a tunable trade-off ([hnswlib][hnswlib]).
- For viewsesh (inferred): v0.1's exact scan, batch-of-one embedding
  (spike S4) (Erratum v1.1: batch-of-one embedding is spike S4's
  recommendation, not yet RFC-0012 text in the worktree; see Verification
  R20) and tie by record row hash meet REQ-SRC-033. An approximate
  index in v0.2, or a re-ranker that depends on batching, would need its
  own rule to keep it.

### 6.4 Is two-group RRF wrong for evidence work?

No source read shows it is. The evidence above supports exact matches
first, ranks without shown scores, and labels per method. Bruch et al.'s
finding is about ranking quality within a list, not evidence safety; it
bears on the order inside group 2, where v0.2 can tune (inferred). Three
points for the RFC amendments:

1. **Show the boundary.** Mark where group 1 ends (for example "Exact
   matches", then "Other matches"), so the list reads as the sections it
   is (sections 4.2, 6.1; inferred).
2. **Fix the rank origin and depths.** State that rank starts at 1, as in
   Cormack et al. and Elasticsearch, and the depth of each leg's list that
   enters fusion (section 3.1).
3. **Keep each leg's set recoverable.** A reviewer can rerun with semantic
   search off (`--no-semantic`, REQ-SRC-092) to get the keyword set alone;
   a `found by` filter in v0.2 would recover any one method's set from
   the fused list, as e-discovery tools keep searches separable (section
   4.7; inferred).

## 7. What v0.1's architecture needs

D7141-148 names three parts: a fusion-strategy interface, a typed result
model between search and the UI, and a relevance evaluation harness. The
evidence suggests this shape (all inferred from sections 3 to 6):

1. **A leg contract richer than ranks.** Each leg returns its ordered list
   with, per record: rank (from 1), its in-memory score oriented higher is
   better, the method ID of the tier or method that found it, the evidence
   (matched terms, or the semantic window's index), and the leg's coverage
   and generation. Scores live only in the query's memory (REQ-SRC-031,
   175). Without them, convex combination, DBSF or CombSUM in v0.2 would
   mean reworking the legs (section 3.2).
2. **Fusion as a pure strategy.** A function from the legs' lists and the
   query options to one ordered list, with no I/O or clock, a total order
   (tie by record row hash), registered by versioned method ID
   (`search-fusion-rrf-v1` today); its parameters (k, rank origin, each
   leg's depth, weights) belong to the version. Property tests cover
   determinism and the group invariant.
3. **Grouping as its own step.** Exact-first partitioning gets its own
   method ID and runs before fusion within each group, so v0.2 can change
   fusion without touching the evidence rule, or the reverse.
4. **A re-ranking slot.** An optional stage after fusion over the top N,
   identity in v0.1, which may never move a record across the group
   boundary; a v0.2 cross-encoder plugs in there (section 3.6).
5. **One typed, versioned result model.** The UI's `RenderValue`s and
   `search --json` (REQ-SRC-240) read the same model: record and session
   references, version, group, position, labels with method IDs, per-leg
   ranks and evidence, the fusion and grouping method IDs, the generation
   and coverage, and flags (query cut, partly embedded). No scores. The
   v0.2 MCP server (D7141-118) can reuse it.
6. **One replaceable presentation component.** List layout (flat,
   sectioned, grouped by session), snippet choice (keyword context,
   semantic window) and the late-results notice live in the presentation
   layer, reading only the result model, so v0.2 can replace them without
   touching search.
7. **An offline relevance harness.** Synthetic graded fixtures under
   `fixtures/synthetic`, judgments in TREC qrels form, runs produced by
   `search --json` so the real pipeline is measured, and a
   standard-library Python oracle computing nDCG@10, Recall@k, Success@k
   and RR and a paired randomization test (section 5). Spike S4's
   labelled set can seed it. It reports metrics and enforces invariants
   (exact first, determinism); the commander's real sessions are used only
   locally, counts and scores only (D7141-088; REQ-SEC-456, 472).

## 8. v0.2 work plan

Proposed order, each step depending on the one before:

1. **Build the evaluation set.** Grow S4's set with transcript-like
   queries by category: exact identifiers (error codes, paths, command
   names), word forms, typos, paraphrase, questions, other languages, and
   queries with no relevant record. Grade 0 to 3. Record v0.1's baseline.
2. **Fusion candidates**, each against the baseline with a paired
   randomization test: RRF with k swept and rank origin fixed; weighted
   RRF; convex combination with per-query min-max on BM25 (TM2C2 where a
   bound exists); DBSF; CombMNZ; feeding T2's corrected query to the
   semantic leg (spike S4's recommendation). Accept only a gain that does
   not reorder group 1.
3. **Re-ranker candidates**, after tool evaluation and Phase 2 approval
   each (P13): MiniLM-L6 int8, mxbai-rerank-xsmall quantized,
   answerai-colbert-small, and granite-embedding-reranker-english-r2 if an
   ONNX export is approved; measure CPU latency on the reference machine
   and determinism per pair.
4. **Presentation studies**, local and without telemetry: sectioned versus
   flat lists, grouping by session with expansion, a "why this result"
   panel, a `found by` filter, and semantic snippet selection; task-based
   sessions with the commander and a few reviewers, recorded by notes and
   screenshots on their own machines, plus WCAG 2.2 AA checks.
5. **Decide and specify.** Each change gets a decision and RFC text with
   its method ID version; the harness keeps the old method runnable for
   comparison.

## 9. Open questions, with suggested answers

1. **Are per-leg ranks a "score" under REQ-SRC-031?** Suggested answer:
   no; a rank is a place in a list, so the result model, `--json` and a
   future "why" panel may carry them; scores stay unshown and unstored.
2. **Should v0.1 show the group boundary?** Suggested answer: yes, a
   heading or divider between exact matches and other matches; it is
   presentation only and makes the evidence rule visible.
3. **Rank origin and leg depth in REQ-SRC-030.** Suggested answer: rank
   from 1 as in Cormack et al.; name the keyword list's depth beside the
   semantic leg's 200.
4. **Keep k = 60 in v0.1?** Suggested answer: yes; with no evaluation set,
   plain RRF is the documented safe default ([Qdrant][qdrant]); tune in
   v0.2 with the harness.
5. **May the fusion interface carry in-memory scores in v0.1?** Suggested
   answer: yes; REQ-SRC-031 and 175 already bound showing and storing, and
   the scores are what v0.2's score fusions need.
6. **Which external tool cross-checks the oracle, if any?** Suggested
   answer: none in CI; trec_eval (C, no dependencies) as an optional local
   cross-check after its tool evaluation.
7. **Re-rankers trained on MS MARCO.** Suggested answer: the tool
   evaluation of each candidate records its training data and licence;
   prefer a candidate whose card states permissive training data when
   quality is close.
8. **The Sedona Conference's commentary.** It was not read: its download
   page requires accepting terms. Suggested answer: leave it unread for
   this note; Grossman and Cormack quote the point it bears on.

## Sources

All read 2026-12-09 through the chrome-devtools browser by delegates
8a75-1-fusion, 8a75-2-present and 8a75-3-eval; none through WebFetch.
f899-1-research re-read the Qdrant hybrid page's k default in the browser.
PDFs were read in the browser page by script or by screenshot, as each
delegate's notes record. "Abstract only" marks a paper whose full text was
not read; ACM Digital Library pages showed a bot check, which was not
passed, so their abstracts came from OpenAlex's API or an author copy.
Repository documents: RFC-0012 and RFC-0011 in mission
7141-78-results-arch's worktree, research 7141-61, research 7141-67 S4
(`docs/research/7141-67-s4-code-quality.md` on branch
`docs/7141-67-search-spikes`) (Since 2026-12-09: on `main`, PR #32 merged
as 4572906, with RFC-0012 v1.16; section 2 describes RFC-0012 v1.14), and
D7141-148 on `origin/main`.

Not read: the Sedona Conference commentary (terms to accept), Google's
current list of "About this result" factors (the help URL now serves
another article), the full text of Radlinski et al. 2008 (no text from the
PDF viewer), Solr grouping, Everlaw's similar-documents article, DISCO.

[rrf]: https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf
[bruch]: https://arxiv.org/html/2210.11934v2
[es-rrf]: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion
[es-rrf-ret]: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/retrievers/rrf-retriever
[es-linear]: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/retrievers/linear-retriever
[os-hybrid]: https://docs.opensearch.org/latest/vector-search/ai-search/hybrid-search/index/
[os-norm]: https://docs.opensearch.org/latest/search-plugins/search-pipelines/normalization-processor/
[os-rrf]: https://docs.opensearch.org/latest/search-plugins/search-pipelines/score-ranker-processor/
[vespa]: https://docs.vespa.ai/en/ranking/phased-ranking.html
[weaviate-hybrid]: https://docs.weaviate.io/weaviate/search/hybrid
[weaviate-concepts]: https://docs.weaviate.io/weaviate/concepts/search/hybrid-search
[qdrant]: https://qdrant.tech/documentation/search/hybrid-queries/
[azure-rrf]: https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking
[foxshaw]: https://trec.nist.gov/pubs/trec2/papers/txt/23.txt
[burges]: https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/MSR-TR-2010-82.pdf
[hf-minilm]: https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2
[hf-bge-base]: https://huggingface.co/BAAI/bge-reranker-base
[hf-bge-m3]: https://huggingface.co/BAAI/bge-reranker-v2-m3
[hf-mxbai]: https://huggingface.co/mixedbread-ai/mxbai-rerank-xsmall-v1
[hf-granite]: https://huggingface.co/ibm-granite/granite-embedding-reranker-english-r2
[hf-jina]: https://huggingface.co/jinaai/jina-reranker-v2-base-multilingual
[hf-colbert]: https://huggingface.co/answerdotai/answerai-colbert-small-v1
[hearst]: http://searchuserinterfaces.com/book/sui_ch5_retrieval_results.html
[arguello17]: https://www.emerald.com/ftinr/article-abstract/10/5/365/1330381/Aggregated-Search
[sushmita]: https://api.openalex.org/works/doi:10.1145/1871437.1871506
[arguello13]: https://api.openalex.org/works/doi:10.1145/2505515.2505693
[radlinski]: https://api.openalex.org/works?search=How%20does%20clickthrough%20data%20reflect%20retrieval%20quality
[chapelle]: https://api.openalex.org/works?search=Large-scale%20validation%20and%20analysis%20of%20interleaved%20search%20evaluation
[interleave-agg]: https://api.openalex.org/works?search=Large-scale%20validation%20and%20analysis%20of%20interleaved%20search%20evaluation
[chuklin]: https://api.openalex.org/works/doi:10.1145/2505515.2505698
[google-blog]: https://blog.google/products-and-platforms/products/search/helping-you-find-and-control-personalized-results-in-search/
[google-help]: https://support.google.com/websearch/answer/11127743?hl=en
[es-highlight]: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/highlighting
[es-semantic]: https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/semantic-text-search-retrieval
[os-semhl]: https://docs.opensearch.org/latest/tutorials/vector-search/semantic-highlighting-tutorial/
[azure-semantic]: https://learn.microsoft.com/en-us/azure/search/semantic-how-to-query-request
[es-collapse]: https://www.elastic.co/docs/reference/elasticsearch/rest-apis/collapse-search-results
[es-explain]: https://www.elastic.co/docs/api/elasticsearch/operation/operation-explain
[anand]: https://arxiv.org/abs/2211.02405
[rel-concept]: https://help.relativity.com/RelativityaiR/Content/Relativity/Analytics/Concept_searching.htm
[rel-analytics]: https://help.relativity.com/RelativityaiR/Content/Relativity/Analytics/Conceptual_analytics.htm
[rel-similar]: https://help.relativity.com/RelativityaiR/Content/Relativity/Analytics/Similar_document_detection.htm
[everlaw]: https://support.everlaw.com/hc/en-us/articles/360053938152-Clustering
[github]: https://docs.github.com/en/search-github/github-code-search/using-github-code-search
[ndcg]: https://dl.acm.org/doi/10.1145/582415.582418
[trec-eval]: https://github.com/usnistgov/trec_eval
[irm]: https://ir-measur.es/en/latest/measures.html
[irm-gh]: https://github.com/terrierteam/ir_measures
[ranx]: https://github.com/AmenRa/ranx
[smucker]: https://maroo.cs.umass.edu/pdf/IR-591.pdf
[beir]: https://arxiv.org/abs/2104.08663
[grossman]: https://scholarship.richmond.edu/jolt/vol17/iss3/5/
[lewis]: https://arxiv.org/abs/2108.12746
[trec-tr]: https://trec.nist.gov/pubs/trec24/papers/Overview-TR.pdf
[es-consistent]: https://www.elastic.co/guide/en/elasticsearch/reference/8.19/consistent-scoring.html
[qdrant-search]: https://qdrant.tech/documentation/search/search/
[hnswlib]: https://github.com/nmslib/hnswlib

## Verification (f899-2-verify, v1.0)

v1.0 (2026-12-09), mission f899-2-verify, delegated by mission
7141-78-results-arch: an independent check of this note's v1.0 against its
sources. The author's working notes were not read. Claims are listed as
they stood in v1.0; v1.1 marks each refuted one in the text with an
Erratum.

### Method

- **Grouping.** One row per claim, or per group of claims resting on one
  source or one set of requirements; an engine's table row in section 3.4
  is one row. Inferred statements were checked only for the facts and IDs
  they cite. Rows F (section 3 and the engine items of 4.4), P (section 4),
  M (section 3.6's models), E (section 5), X (sections 6.2, 6.3 and 9.8)
  and R (repository documents, decisions and the commander's words).
- **Web sources.** Delegates f224-1-fusion (rows F), f224-2-present (rows
  P) and f224-3-models (rows M, E and X) read every source on their own
  page of the chrome-devtools browser on 2026-12-09: page text by script,
  PDFs by screenshot or by decoding their text in the page. No WebFetch,
  nothing downloaded, no bot check passed, no terms accepted. f899-2-verify
  re-read F8, F15 and P10 in the browser; each agreed.
- **Repository claims.** f899-2-verify checked rows R with `grep` and
  `git show` against the worktree's `rfcs/0012-search.md`,
  `docs/decisions.md` and research 7141-61, spike S4 on
  `origin/docs/7141-67-search-spikes`, D7141-148 on `origin/main`, and the
  session commander's transcript for the commander's prompt.
- **Verdicts.** A claim with any part wrong is refuted. A claim whose
  substance holds is confirmed, with any detail the source lacks named in
  the last column, unless that detail carries the claim; then it is
  unverifiable.

Result: confirmed=80 refuted=12 unverifiable=5 (97 claims).

### Claims

| # | Section | Claim checked | Verdict | Source or reason |
|---|---------|---------------|---------|------------------|
| F1 | 3.1 | RRF's formula; k = 60 from a pilot, near-optimal but not critical; MAP 0.2072 at k = 0, 0.2138 to 0.2147 for k = 40 to 90 | confirmed | [rrf] (screenshots): the pilot fixed k = 60; Table 1 gives the MAP values |
| F2 | 3.1 | RRF beat Condorcet everywhere, CombMNZ in all but one collection, the best run except one with a human in the loop; ranks only | confirmed | [rrf] Table 2: CombMNZ wins only on TREC 3; TREC 9's best run had a human in the loop; the discussion states the ranks-only property |
| F3 | 3.1 | RRF ignores score distances, is sensitive to k, a k tuned in domain generalizes poorly out of domain | confirmed | [bruch] abstract, conclusion and Table 3 |
| F4 | 3.1 | Rank origin 1 in Cormack et al. and Elasticsearch, 0 in Weaviate and Qdrant | confirmed | [rrf], [es-rrf]; Qdrant states zero-based ranks; Weaviate's worked example gives its top result 1/60 |
| F5 | 3.1 | Elasticsearch fuses each child's top `rank_window_size` and pages consistently only with that window fixed | confirmed | [es-rrf], pagination |
| F6 | 1, 3.2 | TM2C2 significantly beat RRF (k = 60) on nDCG on every dataset, in and out of domain; alpha 0.6 to 0.8; under 5% of training data | confirmed | [bruch] results and conclusion |
| F7 | 3.2 | Normalization choice matters little; unnormalized convex combination ineffective and inconsistent; two retrievers, collection level | refuted | [bruch]: the first and last parts hold; the paper says unnormalized combination is often ineffective, and adding unnormalized lexical scores degraded in-domain ranking but often gave significant gains out of domain |
| F8 | 3.2 | OpenSearch's min-max, l2 and z-score each put a different document first; z-score's floor; arithmetic mean halves one-clause documents | refuted | [os-norm]: min-max and l2 both rank document 2 first, in the same order; only z-score puts another first, though the page's prose speaks of three different rankings; the other parts hold |
| F9 | 3.2 | DBSF by mean and 3 standard deviations; one outlier skews a query | confirmed | [qdrant] |
| F10 | 3.3 | Fox and Shaw: CombSUM, CombMNZ, one weighting scheme, normalization as future work | confirmed | [foxshaw] Table 6 and future work |
| F11 | 3.4 | Elasticsearch row | confirmed | weights from 9.2, `rank_constant` 60, no tuning needed ([es-rrf], [es-rrf-ret]); [es-linear] also offers `none`; no page names a default between the two retrievers |
| F12 | 3.4 | OpenSearch row | confirmed | `min_max` the default; the score ranker introduced in 2.19; `rank_constant` 60 |
| F13 | 3.4 | Vespa row | confirmed | the three functions listed; `reciprocal_rank`'s k defaults to 60; fusion is what the application writes |
| F14 | 3.4 | Weaviate row | confirmed | `relativeScoreFusion` the default from v1.24; alpha 0.75 on the server, though some clients send their own; rank 0 as in F4 |
| F15 | 3.4 | Qdrant row | confirmed | k defaults to 2, ranks from 0, k settable from v1.16, weights from v1.17, RRF the safe default when there is no evaluation set |
| F16 | 3.4 | Azure row | confirmed | k is a small value such as 60; no exact default is stated, so "about 60" holds |
| F17 | 3.4 | Qdrant maps the fusion choice to evidence; hand-tuned weights unlikely to beat the default | confirmed | [qdrant] decision table and weights guidance |
| F18 | 3.4 | Elasticsearch, Azure and Weaviate expose fused scores or their parts | confirmed | `_score` and explain; `@search.score` and `debug`; `score` and `explain_score` |
| F19 | 3.5 | LambdaMART; the nDCG-maximizing linear combination by a weight sweep; every method needs labelled judgments | refuted | [burges] (text decoded in the page): the first two parts hold (section 7.1); RankNet needs only preferred document pairs per query, not labels |
| F20 | 3.6 | Vespa's global phase runs ONNX cross-encoders; Azure's semantic ranker runs after RRF; Qdrant re-scores with ColBERT | confirmed | each holds; Qdrant says a multi-vector model such as ColBERT, without the words late interaction |
| F21 | 4.4 | Engine explanations are numeric trees: Elasticsearch, Weaviate, Azure | refuted | [es-explain] returns a tree of values and descriptions; Weaviate's `explain_score` is a text line per contribution; [azure-rrf] does not show the shape of `debug` |
| P1 | 4.1 | A vertical list of surrogates: title, metadata, query-biased summary | confirmed | [hearst] 5.1 and 5.2 |
| P2 | 4.1 | Scores out of favour, for the three reasons given | confirmed | [hearst] 5.4 offers the reasons as possible explanations and notes the studies did not use standard result lists |
| P3 | 4.1 | Relativity's concept Rank runs from 0 to 100, is a distance, not a percentage of relevancy | unverifiable | [rel-concept] confirms the distance, the caveat and 100 as the closest distance; it states no lower bound |
| P4 | 4.2 | Google's sections for an ambiguous query; blended results best a few positions down | confirmed | [hearst] Figure 5.1 and the informal reports it cites |
| P5 | 4.2 | 48 participants; position significant only in the blended design | confirmed | [sushmita], OpenAlex abstract |
| P6 | 4.2 | Spill-over for images, shopping and video, not news | confirmed | [arguello13], OpenAlex abstract; the image finding is earlier work it cites |
| P7 | 4.2 | Aggregated search: selecting sources and presenting them beside the core results | confirmed | [arguello17] now shows a bot check; the abstract was read at OpenAlex, DOI 10.1561/1500000052 |
| P8 | 4.2 | GitHub switches between result types | confirmed | [github] |
| P9 | 4.3 | Interleaving merges two rankings; more sensitive than absolute usage metrics | confirmed | OpenAlex abstracts; both links are searches whose top hit is the paper (DOIs 10.1145/1458082.1458092 and 10.1145/2094072.2094078) |
| P10 | 4.3 | Grouped pages need a grouping-aware interleaving variant ([interleave-agg]) | refuted | the link is [chapelle]'s and serves Chapelle et al.; the point holds for Chuklin et al., CIKM 2013 ([chuklin]), re-read by f899-2-verify |
| P11 | 4.4 | Google's panel gave plain factors (2022); today's factors unknown; the help URL serves another article | confirmed | the blog (2022-09-28) names matching keywords, related terms and language; "not by a score" is inference; the help URL serves an article on a page's source |
| P12 | 4.4 | Explainable retrieval is an open area, evaluation included | confirmed | [anand] abstract |
| P13 | 4.5 | KWIC the de facto standard, better than leading sentences, more clicks with every term; highlighting useful | confirmed | [hearst] 5.2 and 5.3 |
| P14 | 4.5 | Elasticsearch's semantic highlighter returns the most similar chunks | confirmed | [es-highlight], [es-semantic]: fragments chosen by semantic similarity to the query |
| P15 | 4.5 | OpenSearch's second, sentence-level model highlights sentences without the query terms | confirmed | [os-semhl] |
| P16 | 4.5 | Azure's extractive captions with phrase-level highlights | confirmed | captions extracted verbatim, highlighting on by default; phrase-level highlights appear in the example output |
| P17 | 4.6 | Site grouping with a "more from this site" link; grouping by metadata | confirmed | [hearst]; the quoted words are the note's, the source describes a link to more hits from the site |
| P18 | 4.6 | Elasticsearch's collapse; `inner_hits` costs a query per group | confirmed | [es-collapse] |
| P19 | 4.7 | Relativity: LSI, fixed minimum rank 60, single-word queries advised against | confirmed | [rel-concept], [rel-analytics] |
| P20 | 4.7 | Find-similar submits the whole document as the query | confirmed | [rel-similar] serves the find-similar page |
| P21 | 4.7 | Relativity narrows one search with the other, not a fused ranking | confirmed | concept search limits keyword or dtSearch results; no fusion is described |
| P22 | 4.7 | Everlaw hides outliers and counts them; a keyword search filters the map | confirmed | [everlaw]; the filter is any query-builder search, not only a keyword search |
| P23a | 4.7 | No recall or completeness claim on the vendor pages read | confirmed | four pages read; Relativity claims accuracy over keyword search, not recall |
| P23b | 1, 6.1 | E-discovery tools keep keyword and conceptual results separable | unverifiable | no vendor page says so; both show conceptual results in a view of their own; the point is this note's inference |
| M1 | 3.6 | A cross-encoder is more accurate, less efficient, and re-ranks a top-k | confirmed | [hf-bge-base] model list and footnote |
| M2 | 3.6 | ms-marco-MiniLM-L6-v2 row | confirmed | 22.7M, Apache-2.0, English; `onnx/` holds four 8-bit files of 23.2 MB |
| M3 | 3.6 | answerai-colbert-small-v1 row | confirmed | 33.4M, Apache-2.0; `onnx/` present |
| M4 | 3.6 | mxbai-rerank-xsmall-v1 row | confirmed | 70.8M; `model_quantized.onnx` 87.2 MB; loaded as a cross-encoder |
| M5 | 3.6 | granite-embedding-reranker-english-r2 row | confirmed | 149M in the card text (the badge rounds to 0.1B); only `model.safetensors` |
| M6 | 3.6 | jina-reranker-v2-base-multilingual row | confirmed | 278M in the card's table; CC-BY-NC-4.0; `onnx/` present |
| M7 | 3.6 | bge-reranker-base row | confirmed | 0.3B, MIT, Chinese and English; `onnx/model.onnx` 1.11 GB |
| M8 | 3.6 | bge-reranker-v2-m3 row | confirmed | 0.6B, Apache-2.0; `model.safetensors` 2.27 GB; no `.onnx` file |
| M9 | 3.6 | No card states a CPU latency; MiniLM-L6's 1,800 documents per second on a V100 | confirmed | the seven cards |
| M10 | 3.6 | jina's card limits it to research and evaluation | confirmed | [hf-jina]; commercial use goes through Jina's APIs or cloud marketplaces |
| M11 | 3.6 | granite left out MS MARCO for its licence; MiniLM-L6 trained on MS MARCO | confirmed | [hf-granite], [hf-minilm] |
| E1 | 5 | Graded relevance; cumulated gain and its discounted and normalized forms | confirmed | [ndcg], OpenAlex abstract; it does not use the name nDCG |
| E2 | 5 | Recall@k, Success@k by TREC convention, RR | confirmed | [irm] |
| E3 | 5 | Randomization, bootstrap and t tests agree; Wilcoxon and sign tests to be dropped | confirmed | [smucker] page 1 (screenshot) |
| E4 | 5 | trec_eval: C, NIST public-service notice | confirmed | [trec-eval] licence and language statistics |
| E5 | 5 | ir-measures: Apache-2.0, needs pandas and pytrec-eval-terrier | confirmed | [irm-gh] `requirements.txt` |
| E6 | 5 | ranx: MIT, 13 dependencies, three tests, 25 fusions, tuning, checked against trec_eval | confirmed | [ranx] README and `requirements.txt` |
| E7 | 1, 5, 6.1 | BEIR: 18 datasets, BM25 robust, re-ranking and late interaction best at high cost | confirmed | [beir] abstract |
| E8 | 5 | The measures need judgments, not clicks | confirmed | both sources define them on judgments and a ranking; neither mentions clicks |
| X1 | 6.2 | Manual review not a gold standard; TAR's search methods; recall, precision, F1 | unverifiable | the abstract supports TAR beating exhaustive manual review on recall, precision and F1; the rest is in the full text, behind a human check that was not passed |
| X2 | 6.2 | Most TAR stopping rules lack guarantees; recall certified from random samples | refuted | [lewis] abstract: one-phase TAR workflows; sample-based rules, randomness not stated |
| X3 | 6.2 | TREC Total Recall's near-100% recall target | confirmed | [trec-tr] page 1 (screenshot) |
| X4 | 6.3 | Replica statistics differ; ties by internal order; the 8.19 page no longer updated | confirmed | [es-consistent] |
| X5 | 6.3 | HNSW can shift a ranking; exact search is stable at higher cost | confirmed | [qdrant-search] |
| X6 | 6.3 | HNSW recall is tunable | confirmed | [hnswlib], `ef` |
| X7 | 9.8 | The Sedona download page asks to accept terms; Grossman and Cormack quote the point | unverifiable | the page shows terms and an agree control (not accepted); the second part needs the full text, behind the human check |
| R1 | 1 | The commander's words, 2026-12-09, about 23:55Z | refuted | the quote matches the session transcript word for word; the transcript records the prompt at 23:19Z |
| R2 | Intent | v0.2 redesigns without reworking the search legs, the indexes or the store (D7141-148) | refuted | D7141-148 names the search legs and the store, not the indexes |
| R3 | 1, 7 | D7141-148 records the answer and names three parts | confirmed | the row names the three parts and records them as the session commander's reading |
| R4 | 2 | REQ-SRC-030; Design, "Fusion" | confirmed | BM25's scale changed between SQLite 3.53.2 and 3.54.1 (research 7141-61 section 8); literal hits lead |
| R5 | 2 | REQ-SRC-031, 175 | confirmed | RFC-0012 |
| R6 | 2 | REQ-SRC-010, 141, 153; the nine method IDs | confirmed | the IDs are in Design, "Keyword leg" and "Fusion" |
| R7 | 2 | REQ-SRC-011, 143 | confirmed | RFC-0012 |
| R8 | 2 | REQ-SRC-032, 176, 177 | confirmed | RFC-0012 |
| R9 | 2 | REQ-SRC-033 | confirmed | RFC-0012 |
| R10 | 2 | REQ-SRC-012, 144, 145 | confirmed | RFC-0012 |
| R11 | 2 | Semantic leg (REQ-SRC-155 to 157), an exact scan (Design, "Semantic leg") | refuted | the requirements hold; the exact binary scan and the v0.2 approximate index are in Design, "Scale" |
| R12 | 2 | REQ-SRC-240; D7141-118 | confirmed | RFC-0012; decision log |
| R13 | 2 | Research 7141-61 sections 7, 8 and 12 justify RRF and exact-first ordering | refuted | sections 8 and 12 do; section 7 covers vector storage and the repeatable order of exact vector search |
| R14 | 3.1, 6.4, 9.3 | REQ-SRC-030 leaves the rank origin open; REQ-SRC-157 caps the semantic list at 200; no keyword-list depth | confirmed | no section of RFC-0012 states a keyword-list depth, which settles section 3.1's open point; `--limit` (REQ-SRC-090) caps the results shown |
| R15 | 3.6 | The re-rankers are unevaluated (D7141-106, 111; P13); the embedding model is multilingual (D7141-109) | confirmed | no tool-evaluation record names them |
| R16 | 3.6 | A vector depends on its batch (S4) | confirmed | S4 section 2 |
| R17 | 5, 7 | S4's 20,000 texts and 1,830 graded queries; recall@10 and nDCG@10 | confirmed | S4 section 3; the 1,830 also hold the 40 English twins of the other-language queries, which the note leaves out |
| R18 | 1, 6.1 | The bundled model kept 25% to 39% of a clean top 10 under typos | refuted | S4 section 6: 25% and 28% for the bundled model; 34% and 39% for the English fallback |
| R19 | 6.2 | REQ-SRC-017, 150 to 152; D7141-038 | confirmed | REQ-SRC-151: never says the text is absent |
| R20 | 6.3 | v0.1 embeds a batch of one (S4) | refuted | S4 section 7 recommends it; RFC-0012 in the worktree does not say it |
| R21 | 6.4 | `--no-semantic`, REQ-SRC-092 | confirmed | the flag is defined in REQ-SRC-090 |
| R22 | 3.5, 4.3 | D7141-024: no usage data | confirmed | decision log |
| R23 | 5, 7 | D7141-058, D7141-088; REQ-SEC-456, 472 | confirmed | the two requirements keep query text out of logs and name a search by counts and durations; "scores" is the note's proposal |
| R24 | 8 | S4 recommends feeding T2's correction into the semantic query | confirmed | S4 summary and section 7 |
| R25 | Sources | The repository documents are where named | confirmed | S4 on `origin/docs/7141-67-search-spikes`; D7141-148 on `origin/main` (commit cc577b6) |
| R26 | Sources | Every source read in the browser, none through WebFetch | unverifiable | the author's process; the working notes were not read |

### Effect on the findings

No correction changes a finding of sections 1, 6.4, 7, 8 or 9:

- R18 lowers the bundled model's typo figure, which strengthens section
  6.1 and answer 1.
- P23b leaves "keep keyword and conceptual results separable" (answer 1,
  sections 6.1 and 6.4 point 3) as this note's inference from the vendor
  pages, not a vendor's statement.
- R14 settles section 3.1's open point: RFC-0012 states no keyword-list
  depth anywhere, as section 6.4 point 2 and question 3 assume.
- F19 adds preference pairs as training data for a learned ranker;
  section 3.5's inference holds, since such pairs are judgments too.

### Observations

- [arguello17] now shows a bot check; [radlinski] and [chapelle] are
  searches, not stable links (P7, P9).
- The Elasticsearch RRF page gives `rank_window_size` a default of `size`,
  the RRF retriever page 10; no claim rests on it.
- An auto-mode permission check refused f224-3-models a second copy of
  Grossman and Cormack's paper; it was not retried, so X1 and X7 stay
  unverifiable.
