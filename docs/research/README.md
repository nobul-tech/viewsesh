# Research notes

Use this index to find each mission’s dated findings, verification results,
corrections and citations. Contributors, reviewers and agents can follow
the links to the original notes and the decisions and RFCs they informed.

v1.36 (2026-12-19, mission 560b-3-specification-governance) updates
citations for pull requests, maintenance, the queue, proof and attestation.
Mission 6105-9-research-index-review also links tool evaluations, harness
records and progress reports. See [version history](#version-history).

## How to read a note

- **Authority.** Read notes as evidence of what a mission found on its
  stated date. Take instructions from the [guides][docs-agents],
  [decision log][decisions] and [RFCs][rfcs]. The docs guide governs
  additions and corrections.
- **Verification.** Check the note’s `Verification` section, where present,
  before relying on a claim. Independent verifiers checked claims against
  their sources without the author’s working notes. The index identifies
  self-checks, independent reviews and their limits.
- **Corrections.** Keep the original wording. Follow a claim that was wrong
  when written with `(Erratum v<n>: ...)` pointing to the verification
  entry or later record. Use `(Since <date>: ...)` for a later decision,
  RFC, mission or file that answered or superseded it. Privacy fixes replace
  the wording and describe the change in a `Since` marker (leak check
  7141-27).
- **Sources.** [RFC-0021’s sources standard][std] defines `## Sources`,
  `S<n>` IDs and required fields (REQ-DOC-001 to 012). Older notes keep
  their original format. Note 65ce-14 first used the proposed standard.
  REQ-DOC-007 covers each file except this index. REQ-DOC-008 covers
  links from tracked files outside this directory. [Feature status][features]
  tracks the pending checks under F-DOC-001 and F-DOC-005.

## Index

Verification counts list confirmed, refuted and unverifiable claims in that
order. “Downgraded” counts the “adopt now” verdicts a verifier lowered.
“Cited by” distinguishes references from planned uses. A citation alone
establishes neither adoption nor implementation.

| Note | Mission | Date | What it is | Verification | Corrections in the text | Cited by |
| ---- | ------- | ---- | ---------- | ------------ | ----------------------- | -------- |
| [7141-1](7141-1-cc-format-claude-code-format.md) | 7141-1-cc-format | 2026-12-08 | Claude Code JSONL transcripts in the seed corpus: record types, field paths, provenance fields, duplication, parser edge cases | 7141-6-verify-1: 17 / 4 / 7 | Errata for V4 (blob hash rule), V7, V8 and V21; `Since` for D7141-010, 013, 014 and 027 and for 7141-41-fixtures' workflow journal keys | [RFC-0002][rfc2], [RFC-0003][rfc3], [guard exceptions](../../.guard-allow) |
| [7141-1 field catalog](7141-1-cc-format-field-catalog.json) | 7141-1-cc-format | 2026-12-08 | Machine-readable companion of 7141-1: every fixed-schema field path with presence, value types and formats | in 7141-1's section (V19 and its privacy check) | none | [RFC-0003][rfc3] |
| [7141-2](7141-2-cursor-db-cursor-agent-store.md) | 7141-2-cursor-db | 2026-12-08 | Cursor agent CLI 1.x chat store (`store.db`): SQLite schema, blob encoding, record graph, per-message metadata, fixture builder | 7141-6-verify-2: 19 / 4 / 2 | Errata for claims 20 to 23 | [RFC-0002][rfc2], [RFC-0003][rfc3] |
| [7141-3](7141-3-other-harness-formats.md) | 7141-3-other-harness | 2026-12-08 | Transcript formats of other harnesses (Antigravity in depth, Codex CLI, Gemini CLI and more) and the adapter ranking | 7141-6-verify-3: 26 / 1 / 6 | Erratum for row 4; `Since` for 7141-17's Antigravity CLI findings, D7141-025 and 026, and the Codex shapes at `openai/codex` 4355728b (7141-41's fixtures, compared by 4305-5-errata-b) | [RFC-0003][rfc3] |
| [7141-4](7141-4-stack-app-stack.md) | 7141-4-stack | 2026-12-08 | Application stack for RFC-0001 (desktop shell, UI framework, storage, test and build tools), with tool evaluations | 7141-6-verify-4: 21 / 1 / 1 | Errata for claims 6 (v1.1 its scope; v1.2 its cause, Electron's install script) and 18; `Since` for D7141-028 and leak check 7141-27 | [RFC-0001][rfc1], [RFC-0002][rfc2], [RFC-0008][rfc8]. Eleven [tool-evaluation records][tools] cite the note, namely [Electron ASAR][electron-asar], [electron-builder][electron-builder], [Electron Forge][electron-forge], [Electron][electron], [Node][node], [Playwright][playwright], [React][react], [TanStack Virtual][tanstack], [TypeScript][typescript], [Vite][vite] and [Vitest][vitest]. |
| [7141-5](7141-5-oss-devops-plan.md) | 7141-5-oss-devops | 2026-12-08 | Plan for repository scaffolding, CI/CD, release, supply chain and the transcript leak guard | 7141-6-verify-5: 25 / 1 / 1 | Errata for V27 and sections 9.1 and 10 (Electron has no install script since 42); `Since` for D7141-031 and 035, RFC-0000, RFC-0007, the RFC template, leak check 7141-27, RFC-0008's 30-day `min-release-age` and `npm@12.2.2`, Dependabot's cooldown and groups (REQ-BLD-068, D7141-094), and CI's zizmor-action v0.8.1 | D7141-035, [RFC-0004][rfc4], [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC-0010][rfc10]. Seventeen [tool-evaluation records][tools] cite the note, namely [actionlint][actionlint], [attest Action][attest-action], [Biome][biome], [CodeQL Action][codeql-action], [electron-builder][electron-builder], [Electron Forge][electron-forge], [GitHub Actions][github-actions], [Gitleaks][gitleaks], [lefthook][lefthook], [npm sbom][npm-sbom], [Playwright][playwright], [React][react], [secretlint][secretlint], [TypeScript][typescript], [Vite][vite], [Vitest][vitest] and [zizmor][zizmor]. |
| [7141-7](7141-7-sweep-vendor-findings.md) | 7141-7-sweep-vendor | 2026-12-08 | Agentic development guidance published by AI coding tool vendors | 7141-11-verify-7: 23 / 0 / 1; 7 downgraded | `Since` for D7141-052, leak check 7141-27, and 7141-71's Codex review heading (V-03) and loaded harness-engineering page (C-24) | [Agentic development][agentic] v1.2, through 7141-12 |
| [7141-8](7141-8-sweep-academic-findings.md) | 7141-8-sweep-academic | 2026-12-08 | 2025-2026 research on agentic software engineering | 7141-11-verify-8: 31 / 2 / 0; 6 downgraded | Errata for V7, V33 and two older sources left unflagged; `Since` for D7141-029 and 033 and the `AGENTS.md` tool rule | [RFC-0004][rfc4]; agentic development v1.2, through 7141-12 |
| [7141-9](7141-9-sweep-practice-findings.md) | 7141-9-sweep-practice | 2026-12-08 | Practitioner and open-source practice for agentic development | 7141-11-verify-9: 30 / 1 / 3; 8 downgraded | Errata for V23 and V31; `Since` for D7141-029, 030, 031, 033 and 052, RFC-0000, RFC-0005, RFC-0007 and leak check 7141-27 | [RFC-0004][rfc4], [RFC-0007][rfc7]; agentic development v1.2, through 7141-12 |
| [7141-10](7141-10-sweep-forensic-findings.md) | 7141-10-sweep-forensic | 2026-12-08 | Forensic and legal fitness: rules of evidence, forensic standards and e-discovery practice; not legal advice | 7141-11-verify-10: 31 / 0 / 0; 4 downgraded | none | D7141-038, [methodology][method], [RFC-0002][rfc2], [RFC-0006][rfc6]; agentic development v1.2, through 7141-12 |
| [7141-12](7141-12-critic-gaps.md) | 7141-12-critic | 2026-12-08 | Critic: merges the verified sweeps 7141-7 to 7141-10 into ranked changes for agentic development v1.2, product gaps and RFIs | none; built from verified findings only, and lists the claims still unverified | `Since` for D7141-029 to 033 and 052, RFC-0005 and RFC-0007 | D7141-029 to 033 (answers to its RFIs), [agentic development][agentic] v1.2, [RFC-0003][rfc3] |
| [7141-13](7141-13-claude-mech-mechanisms.md) | 7141-13-claude-mech | 2026-12-08 | How Claude Code loads instruction files and rules, runs hooks and defines agents, from its docs and local probes | 7141-15-verify-13: 74 / 2 / 3 | Errata for V2, V43, V68, V70 and V78; `Since` for 7141-71's hook-output overflow (section 2) and trust exemptions (section 3) | [RFC-0005][rfc5], [RFC-0007][rfc7], [RFC-0014][rfc14], [harness comparison][parity] |
| [7141-14](7141-14-cursor-mech-mechanisms.md) | 7141-14-cursor-mech | 2026-12-08 | How Cursor loads instructions and rules, runs hooks and defines agents, and how Codex CLI, Gemini CLI and Copilot read `AGENTS.md` | 7141-15-verify-14: 54 / 2 / 2 | Errata for Verification rows 31 and 54; `Since` for 7141-20 section 8 (sections 0, 1 and 5, implications 3 to 5) and for 7141-71's hook trust (section 2) and subagent nesting (section 3) | [RFC-0005][rfc5], [RFC-0007][rfc7], [RFC-0014][rfc14] |
| [7141-17](7141-17-agy-cli-format.md) | 7141-17-agy | 2026-12-08 | Antigravity CLI (`agy`): tool evaluation and on-disk session format from three throwaway sessions (D7141-026) | no independent verifier; the author checked each finding on the recorded sessions; section 7 checks 7141-3 | none | [RFC-0003][rfc3] |
| [7141-20](7141-20-agentcli2-format.md) | 7141-20-agentcli2 | 2026-12-08 | Agent CLI 2.x: tool evaluation and on-disk session format from three throwaway sessions (D7141-042) | no independent verifier; the author checked each finding on the recorded sessions, and v1.1 refutes the storage layout v1.0 took from the bundled docs; section 8 checks 7141-14 | `Since` for 7141-41-fixtures' WAL finding (sections 5.1, 7 and 9) | [RFC-0003][rfc3], [RFC-0005][rfc5], [progress][progress] |
| [7141-32](7141-32-node-perm-spike.md) | 7141-32-node-perm-spike | 2026-12-09 | Spike on Node 26.3.1: Node's permission model for the CLI and parse process, and `node:sqlite`'s FTS5, contentless delete, JSONB and WAL | no independent verifier; every result reproduced from logged runs; doc-reviewed | none | [RFC-0001][rfc1] (REQ-SEC-021, original permission question), [RFC-0002][rfc2] (“SQLite limits”), [RFC-0004][rfc4], [RFC-0008][rfc8], [RFC-0013][rfc13] and the [Electron][electron] and [Node][node] [tool evaluations][tools]. |
| [7141-61](7141-61-search-research.md) | 7141-61-search-research | 2026-12-09 | Local semantic search with open-source embedding models (runtimes, models and licences, vector storage, model delivery, Apple silicon) and forgiving keyword search in `node:sqlite` FTS5, with a recommended design and spikes | d8bc-6-verify: 60 / 2 / 0, on the findings of delegates d8bc-1 to d8bc-5 that the note is built from, not on the note itself | none | [RFC-0005][rfc5] (area rules), [RFC-0011][rfc11], [RFC-0012][rfc12], the [search rule](../../agents/rules/search.md) and its [Claude Code](../../.claude/rules/search.md), [Antigravity](../../.agents/rules/search.md) and [Cursor](../../.cursor/rules/search.mdc) copies. |
| [7141-65 writer lock](7141-65-writer-lock.md) | 7141-65-spikes (4647-1-lock) | 2026-12-09 | Spike: RFC-0002's SQLite writer lock and owner locks on Ubuntu 24.04 and 26.04 and Windows Server 2025 runners beside macOS, under Node and Electron's Node; kill-release latency; what Node and each OS report for local disks and a Windows SMB share | 4647-7-rv-lock: 53 / 4 / 2, the refuted claims corrected in v1.1 | `Since` for D7141-132 (network file systems refused) | [RFC-0002][rfc2] v1.13 (PR #33) |
| [7141-65 drop path](7141-65-drop-path.md) | 7141-65-spikes (4647-2-drop) | 2026-12-09 | Spike: `webUtils.getPathForFile` on a dropped directory in sandboxed Electron 45.6.2, through CDP drops, on macOS locally and on Ubuntu and Windows runners | 4647-8-rv-drop: 43 / 3 / 2, the refuted claims corrected in v1.1 | `Since` for RFC-0001 v1.12's REQ-SEC-401 | [RFC-0001][rfc1] v1.15 (PR #33), [RFC-0008][rfc8] |
| [7141-65 Electron permission](7141-65-electron-permission.md) | 7141-65-spikes (4647-3-perm) | 2026-12-09 | Spike: Electron 45.6.2's main process and `utilityProcess` under Node's permission model, unfused and with release fuses, on macOS, Ubuntu and Windows | 4647-9-rv-perm checked 58 claims. The 50 / 4 / 2 counts exclude two quotations that became outdated after RFC-0001 changed. v1.1 corrected the refuted claims. | none | [RFC-0001][rfc1] v1.15 (PR #33) |
| [7141-65 100k rows](7141-65-100k-rows.md) | 7141-65-spikes (4647-4-rows) | 2026-12-09 | Spike: opening, scrolling and searching a 100,000-record synthetic session on the reference machine (React, TanStack Virtual, script-owned scrolling, `node:sqlite` FTS5) | 4647-10-rv-rows: 68 / 8 / 3, the refuted claims corrected in v1.1 | none | [RFC-0001][rfc1] v1.15 (PR #33) |
| [7141-65 export memory](7141-65-export-memory.md) | 7141-65-spikes (4647-5-pdf) | 2026-12-09 | Spike: PDF export memory per chunk on the reference machine, benign and hostile synthetic content, chunk sizes 1 to 32 Mi rendered code units, one window or a window per chunk | 4647-11-rv-pdf: 91 / 16 / 5, the refuted claims corrected in v1.1; v1.3 adds job 148598447763 (the whole 1 GiB `bad-alt` line) from its log, checked by 8070-15-1-evidence: 105 / 4 / 0, the refuted claims corrected in v1.3 | `Since` (2026-12-10) for that job's 1,691.9 MiB peak (findings 5 and 7, sections 2 and 5) and its run time (sections 6 and 8, Verification) | [RFC-0001][rfc1] v1.15 (PR #33) |
| [7141-65 Vitest in Electron](7141-65-vitest-electron.md) | 7141-65-spikes (4647-6-vitest) | 2026-12-09 | Spike: `vitest run` under Electron 45.6.2's Node with `ELECTRON_RUN_AS_NODE=1` on every runner of RFC-0008's platform matrix (RFI 8097-4-5) | 4647-12-rv-vitest: 47 / 3 / 2, the refuted claims corrected in v1.1 | none | [RFC-0008][rfc8] v1.12 and the [Vitest record][vitest] v1.2 (PR #33) |
| [7141-67 S1 runtime](7141-67-s1-wasm-runtime.md) | 7141-67-search-spikes (43b2-1-s1-wasm) | 2026-12-09 | Spike S1: `onnxruntime-web`'s WebAssembly path with `@huggingface/tokenizers` and three embedding models under `node --permission` on Node 24 and 26 and in Electron 45.6.2's utility process, on macOS and every Ubuntu and Windows runner, with a network audit; also the downloads and harness the later spikes share | 44f6-1-s1-evrev: every number recomputed, fixes applied in v1.1 | none | [RFC-0012][rfc12] |
| [7141-67 S2 throughput](7141-67-s2-throughput.md) | 7141-67-search-spikes (43b2-2-s2-speed) | 2026-12-09 | Spike S2: embedding throughput of three models by length, batch size and thread count on the reference runner, other runners and macOS, and first-build times projected to the corpus, 10 GB, 50 GB and 300 GB | 0cbb-1-evidence: all 401 table values matched the raw logs; 14 issues fixed in v1.2 | none | [RFC-0012][rfc12] v1.17 (PR #42) |
| [7141-67 S3 query path](7141-67-s3-query-path.md) | 7141-67-search-spikes (43b2-3-s3-query) | 2026-12-09 | Spike S3: query embedding, binary scan and int8 rescoring end to end on the reference runner and macOS, from the corpus's vector count to 12 million, and where an approximate index is needed | ade7-1-s3-evidence, two rounds: a caching flaw in the first runs, fixed and re-run; corrections applied in v1.1 and v1.2 | none | [RFC-0012][rfc12] v1.17 (PR #42) |
| [7141-67 S4 retrieval quality](7141-67-s4-code-quality.md) | 7141-67-search-spikes (43b2-4-s4-quality) | 2026-12-09 | Spike S4: retrieval quality of float16, int8 and binary codes with rescoring depths for two granite models on 20,000 synthetic texts and 1,830 queries, with typo, case and language variants | ea19-1-s4-evidence: confirmed with fixes, among them the batch dependence, applied in v1.2 | none | [RFC-0012][rfc12] v1.17 (PR #42) |
| [7141-67 S5 bit-identity](7141-67-s5-bit-identity.md) | 7141-67-search-spikes (43b2-5-s5-bitid) | 2026-12-09 | Spike S5: bit-identity of embeddings and their int8 and binary codes across runners, macOS, thread counts, Electron and batch layouts | becc-1-s5-evrev: confirmed with fixes (an independent Python oracle re-hashed 23,760 vectors), applied in v1.2 | none | [RFC-0012][rfc12] v1.17 (PR #42) |
| [7141-67 S6 corpus counts](7141-67-s6-corpus-counts.md) | 7141-67-search-spikes (43b2-6-s6-corpus) | 2026-12-09 | Spike S6: text shares, token lengths, chunk counts and vocabulary of eight real sessions, counts only (D7141-088), scaled to the corpus | 9c43-1-evidence: counts reproduced by re-running the scripts; 2 material and 7 rounding errors corrected in v1.3 | none | [RFC-0012][rfc12] |
| [7141-67 S8 background indexing](7141-67-s8-background-indexing.md) | 7141-67-search-spikes (43b2-7-s8-bgidx) | 2026-12-09 | Spike S8: keyword and semantic query latency while an embedding job runs and deletes, in a separate low-priority process or in the query process, on the reference runner and macOS | da58-1-s8-evidence: every table recomputed from the logs; fixes applied in v1.1 | none | [RFC-0002][rfc2], [RFC-0012][rfc12] v1.17 (PR #42) |
| [7141-69](7141-69-paths-logging.md) | 7141-69-paths-logging | 2026-12-09 | Where viewsesh keeps its files and how it logs on macOS, Windows and Linux: each OS's guidance; what Electron, Chromium, Node and SQLite write; OS indexers, backups, cloud sync and antivirus; logging practice; how one design stays uniform; and the RFC changes and questions that follow | ccea-6-verify: 68 / 0 / 0, on the findings of delegates ccea-1 to ccea-5 that the note is built from, not on the note itself | `Since` for RFC-0012's `index/` directory (amendment A6) | [RFC-0013][rfc13] |
| [7141-71](7141-71-agent-harness.md) | 7141-71-agent-harness | 2026-12-09 | Keeping coding agents on decisions, principles and requirements per product area; testing and evaluating harness artifacts; enforcing TDD; proposed RFC-0005, RFC-0008 and harness-evaluation RFC changes | 05fc-7-verify: 93 / 7 / 3, the refuted and unsourced claims corrected in v1.1 | none | [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC-0014][rfc14]; [agentic development][agentic] v1.15, [agentic resources][agentic-res] |
| [7141-74](7141-74-runner-spikes.md) | fef5-1-runner-spikes and fef5-10-mapped-drive for 7141-74-files-logging-rfc | 2026-12-09 | Eight spikes on GitHub-hosted runners for RFC-0013: flushes under Node's permission model, where `node:sqlite` puts its temporary files, Windows ACLs, attributes, temporary directories and Windows Search, Time Machine and Spotlight, Linux file systems, the files Electron 45.6.2 writes under the proposed layout, and how Windows and Linux network shares look to the location checks | no independent verifier; the authors checked each value against the job logs of runs 48409986532 and 48423372802, and 7141-74 re-read S3 (b), S4 and S7 in them | none | [RFC-0013][rfc13], [guard exceptions](../../.guard-allow) |
| [7141-78](7141-78-results-arch.md) | 7141-78-results-arch (f899-1-research) | 2026-12-09 | Aggregating and presenting keyword and semantic search results: fusion methods and engine defaults, local re-rankers, presentation patterns, offline evaluation and evidence-work constraints; whether RFC-0012's two-group fusion suits evidence work, what v0.1's architecture needs for v0.2's redesign (D7141-148), and a v0.2 plan | f899-2-verify: 80 / 12 / 5, the refuted claims corrected in v1.1 | Errata for F7, F8, F19, F21, P10, X2, R1, R2, R11, R13, R18 and R20; `Since` for PR #32 putting spike S4 on `main` (sections 3.6 and 5, Sources) | [RFC-0011][rfc11] v1.7, [RFC-0012][rfc12] v1.18 and `docs/engineering/357-artifacts.csv` |
| [7141-79](7141-79-mac-perf.md) | 7141-79-mac-perf (delegates ddbc-1 to ddbc-4) | 2026-12-10 | blink-8M beside granite-97m on the commander's Mac: embedding speed at 1 to 8 threads and workers, load time, first-build projections, quality on S4's labelled set and six real sessions (counts and scores only), a blink-first index that granite replaces; the Mac reference numbers for the semantic and keyword legs at 84,000 to 5,000,000 vectors and records, and RFC-0001's rendering targets at 120 Hz; answers RFI 7141-126 with a proposal | ddbc-5-review: 81 / 14 / 7, 13 refuted claims corrected in v1.1 and one rebutted in its Verification section | none | [RFC-0012][rfc12] v1.17 (PR #42), [decision map](../engineering/357-decisions.csv), [impact map](../engineering/357-impact.csv), [replacement records][replacements] and `docs/engineering/357-artifacts.csv`. Results also went to the missions amending [RFC-0001][rfc1]. |
| [7141-80](7141-80-cursor-context.md) | 7141-80-cursor-context | 2026-12-09 | First live probe of what the Cursor agent CLI holds in context here: guides and rules loaded at start and on reading a file in each directory, the effect of `.cursor/cli.json` and `.cursorignore`, and the always-loaded size against RFC-0014's budget | no independent verifier; figures read from the probe outputs and counted on the files | none | [RFC-0005][rfc5], [RFC-0014][rfc14], [harness comparison][parity] |
| [40ff-1](40ff-1-agy-mech-mechanisms.md) | 40ff-1-agy-mech | 2026-12-10 | How Antigravity (App 2.0 and `agy` CLI 1.5.28) loads rules, includes and skills, runs hooks, defines subagents, enforces permissions and deny rules, exposes attestation signals and runs headless `-p` evaluations, from its docs and local probes | no independent verifier; every live claim checked against the fetched doc pages and probes 1 to 6; doc-reviewed | none | [RFC-0004][rfc4] v1.21, [RFC-0005][rfc5] v1.9, [RFC-0007][rfc7] v1.4, [RFC-0014][rfc14] v1.3, [credential deny rules][cred], [harness comparison][parity] and `docs/engineering/357-artifacts.csv`. The original plan also named [RFC-0008][rfc8]. |
| [717a-5](717a-5-age-gated-dep-updates.md) | 717a-5-age-gated-dep-research (delegates 2435-1 to 2435-3) | 2026-12-12 | Automating and enforcing 30-day age-gated dependency, runtime, CLI binary and GitHub Actions pin updates (REQ-SEC-151, D7141-070, D7141-080, D7141-094 and D7141-117): repository and RFC audit, live Dependabot, npm 12, Renovate, advisory API and upstream feed verification, target architecture and version-targeted RFC amendment proposals | 2435-4-fact-verifier: 50 / 4 / 1, the refuted claims corrected in v1.1 | none | [RFC-0007][rfc7], [RFC-0008][rfc8], [RFC-0014][rfc14]; planned for [RFC-0001][rfc1], [RFC-0004][rfc4], [RFC-0005][rfc5], [RFC-0012][rfc12] and [RFC-0015][rfc15] |
| [65ce-6](65ce-6-hidden-characters.md) | 65ce-6-research-hidden-chars | 2026-12-13 | Strategies for one standard on hidden bidirectional and zero-width code points in tracked files (RFI 65ce-1-2; D65ce-012, recorded by mission 65ce-4): what the repository holds at `e3a9fdb` (one such code point, the UTF-8 BOM of a generated fixture), external practice (Trojan Source, UAX #9, UTR #36, UTS #39, UTS #55, GitHub, Rust, GCC and Biome), the Claude Code Write and Edit tools' decoding of typed escapes, seven strategies and a recommendation, strategy B (RFIs 65ce-6-1 and 65ce-6-2) | no independent verifier; the author re-ran each repository scan and the tool probe; doc-reviewed | none | [Decision log][decisions] (D65ce-014 and 015, RFIs 65ce-6-1 and 65ce-6-2), [progress][progress] and `docs/engineering/357-artifacts.csv`. The original plan named [RFC-0004][rfc4], [RFC-0005][rfc5] and [RFC-0008][rfc8]. |
| [65ce-7](65ce-7-pr-process.md) | 65ce-7-investigate-pr-process (delegates 65ce-7-1 to 65ce-7-3) | 2026-12-13 | Why the descriptions of PRs #139, #140 and #141 failed `pr.yml` (PR #140's timeline, five whys, Swiss cheese layers, comparison with #134, #136 and #138); what governs creating and merging PRs in the repository, the user scope, aitools and the 717a practice, with their contradictions, duplicates and gaps; whether an RFC states the contract (no); options with barrier analysis and a recommended design for every harness (RFIs 65ce-7-1 to 65ce-7-7) | no independent verifier; 65ce-7-2's local check runs confirm the parser findings marked verified, and the author spot-checked the parser rule and three PRs against the code and GitHub; doc-reviewed | none | [RFC-0005][rfc5], [RFC-0007][rfc7], [RFC-0008][rfc8], proposed [RFC-0016][rfc16], [progress][progress] and `docs/engineering/357-artifacts.csv`. The original plan also named [RFC-0015][rfc15]. Mission 65ce-11 recorded the 2026-12-13 replies in [D65ce-019 to 025][decisions]. Df9cf-019 traces the dependency check in RFI 65ce-7-6 to the approval of RFI 65ce-7-4. The reply numbered 7-6 addressed API review (D65ce-024). |
| [65ce-9](65ce-9-maintenance.md) | 65ce-9-maintenance-and-worktrees (delegates 65ce-9-a to 65ce-9-e) | 2026-12-13 | The six mission worktrees left on 2026-12-13, all removed (two merged, one superseded, three spent spikes), and why four sessions kept them (timeline, five whys, Swiss cheese layers); the superpowers skills `using-git-worktrees` and `finishing-a-development-branch` against the repository's rules, with a git probe; what the RFCs and scheduled automations say about worktree, branch and PR maintenance; whether a maintenance agent type is needed (yes, a thin one); a design (M1 to M12), fifteen regular maintenance items, RFIs 65ce-9-1 to 65ce-9-7 and four defects found on the way (F1 to F4) | no independent verifier; the author re-checked each worktree's verdict against git and GitHub before removing it and spot-checked the delegates' claims; doc-reviewed | none | [Design principles][principles] (P16, D65ce-030), [Antigravity](../../.agents/rules/design-principles.md) and [Cursor](../../.cursor/rules/design-principles.mdc) copies, proposed [RFC-0016][rfc16], [65ce plan][plan65], [progress][progress], [source selectors](../engineering/357-endpoints.csv), [replacement records][replacements] and `docs/engineering/357-artifacts.csv`. The original plan also named [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC-0014][rfc14] and [RFC-0015][rfc15]. Mission 65ce-11 recorded the 2026-12-13 replies to RFIs 65ce-9-1 to 65ce-9-5 and 65ce-9-7 in [D65ce-030 to 034 and D65ce-029][decisions], respectively. Df9cf-020 limits scheduled removal under M5. Df9cf-025 extends M1’s local checks for completed work and retains stricter removal criteria. |
| [65ce-14](65ce-14-dx-and-releases.md) | 65ce-14-dx-dev-environment-and-releases (delegates 65ce-14-1 to 65ce-14-3; written by 65ce-14-4-write-note) | 2026-12-13 | What developer experience means for people and coding agents; where Electron projects define their development environment and loop (a how-to beside scripts) and how they keep it reproducible; development builds in Electron and Vite (dev server or `app://`, watch builds, flavours, fuses, separate data); release channels of six major projects, SemVer pre-releases, GitHub's prerelease and latest marks, Electron updaters, release-please's `0.x` trap and desktop beta programs, against viewsesh's signing constraint and D65ce-018; how to store, index and cite sources (RFC 7322, Wikipedia, link rot, link checkers, quoting) with a repository audit; a `dev` script (yes, in v0.1 with Wave 5F-5a), fit with the queued work and RFIs 65ce-14-1 to 65ce-14-8; the first note written to RFC-0021's proposed sources standard (115 sources, 24 ranked as core) | no independent verifier; each web source read by its delegate in a real browser; the author re-ran the repository spot checks and the cited-by audit; doc-reviewed by 65ce-14-6-docrev-note, which checked every `S<n>` citation and quotation and spot-checked sixteen facts | none | [RFC-0021][rfc21] (accepted at v1.1), [progress][progress]. The [template][template] and [Vite record][vite] apply the resulting decisions. |
| [65ce-15](65ce-15-progress-tracking.md) | 65ce-15-progress-tracking-research (delegates c678-1 to c678-3) | 2026-12-13 | How to track progress and to-dos (RFI 65ce-8-1, D65ce-026): where viewsesh keeps done work, next work, plans, handoffs and RFIs at `8a736cd` and what goes wrong; the state of the art (Anthropic, OpenAI, Cursor, Antigravity, spec-kit, Kiro); eight options weighed, among them Linear and Plane, GitHub issues, milestones and Projects, Beads, Backlog.md and git-bug; a recommendation (one queue of GitHub issues with a milestone per target version, T1 to T9), its split between whoever finds a to-do and the `maintainer` (regular maintenance items 16 to 19 for note 65ce-9) and RFIs 65ce-15-1 to 65ce-15-6 | no independent verifier; the author spot-checked five delegate claims in the browser and with `gh` and re-read the repository facts at `8a736cd`; doc-reviewed by c678-4-docrev-note | none | [RFC-0015][rfc15], [65ce plan][plan65], [progress][progress], [D65ce-045 to 050][decisions] and `docs/engineering/357-artifacts.csv`. The original plan for RFIs 65ce-15-1 to 65ce-15-5 also named [RFC-0005][rfc5], [RFC-0008][rfc8] and [RFC-0016][rfc16]. |
| [65ce-16](65ce-16-shipped-broken-harness.md) | 65ce-16-rca-shipped-broken-harness | 2026-12-13 | Why four harness-evaluation defects that failed where they run (the LaunchAgent `PATH` without `/bin`, tests leaking fixture data into the real common git directory, the status writer dropping runs, the live runner that parses no stream) shipped with green test-first gates and passing reviews: timeline from sessions 717a and 65ce and seven PRs, #91 to #152, five whys, Swiss cheese layers, why each gate and reviewer passed, why D717a-007's install went unverified and why fake status went unnoticed; prevention E1 to E11 with barrier analysis and RFIs 65ce-16-1 to 65ce-16-6 | no independent verifier; the author re-read each cited PR, diff, commit, transcript step and log, and re-ran the checks in its section 9; doc-reviewed by 65ce-16-1-docrev-note, which re-checked fifteen cited facts and refined two | none | [RFC-0000](../../rfcs/0000-rfc-process.md) (E2), [RFC-0005][rfc5], [RFC-0008][rfc8], [65ce plan][plan65], [progress][progress], [D65ce-038 to 044][decisions] and `docs/engineering/357-artifacts.csv`. The original plan also named the [template][template], [RFC-0014][rfc14], [RFC-0015][rfc15] and the Definition of Done in [RFC-0016][rfc16]. |
| [65ce-22](65ce-22-attestation-leaks.md) | 65ce-22-attestation-leak-rca | 2026-12-13 | Where the seven unexplained files in the main checkout's `.git/agent-attestation/` came from (six manual `session-context` probes by agents, written into the common git directory every worktree shares, and one orphaned `check-on-stop` state file), their root causes (five whys, Swiss cheese layers), reproductions showing the probe leak still possible at `8a736cd` and the test leak closed, prevention proposals P1 to P5 with barrier analysis, the files' checked removal (RFI 65ce-14), and RFIs 65ce-22-1 and 65ce-22-2 | no independent verifier; the author matched each file's modification time to a transcript, reproduced the probe leak in a temporary repository and re-ran the agent-hooks and harness-eval tests in a throwaway clone; doc-reviewed | none | [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC register](../../rfcs/README.md#reservation-history), [65ce plan][plan65], [progress][progress] and `docs/engineering/357-artifacts.csv`. RFI 65ce-22-1 originally reserved REQ-HRN-300 to 309 in RFC-0005 and REQ-PRC-090 to 094 in [RFC-0015][rfc15]. The plan also named [RFC-0007][rfc7] and [RFC-0016][rfc16]. [D65ce-051][decisions] answers RFI 65ce-22-2. Issue #177 tracks P1 and P2 separately from P3. |
| [2882-8](2882-8-codex-capabilities.md) | 2882-8-capability-research | 2026-12-15 | Codex CLI discovery, compaction and delegation with a synthetic provider, plus a Desktop message exchange | 2882-11 independently reproduced the nine CLI rows. | None | [Codex evaluation][codex], [bootstrap plan][plan2882], [harness comparison][parity], [progress][progress] and [RFC-0023][rfc23] |
| [2882-38](2882-38-codex-rca.md) | 2882-38-rca | 2026-12-15 | Why native artifacts went unassigned in Codex onboarding | Reproduction in a detached checkout. | None | [Bootstrap plan][plan2882], [progress][progress], [RFC-0023][rfc23] and `docs/engineering/357-artifacts.csv` |
| [2882-39](2882-39-codex-native.md) | 2882-39-capabilities | 2026-12-15 | Codex CLI trust, hooks, role delivery and worktree differences on two builds | Controlled trials with both Git object formats. | None | [RFC-0023][rfc23], [Codex evaluation][codex], [bootstrap plan][plan2882] |
| [2882-41](2882-41-deployment.md) | 2882-41 (credited to mission 2882 in the note) | 2026-12-15 | Measured generated files and removed-file controls | Two CLI builds. | None | [Bootstrap plan][plan2882], [progress][progress], [RFC-0023][rfc23], [Codex evaluation][codex], [matrix][matrix] and [Codex definition][definition] |
| [2882-54](2882-54-behaviour.md) | 2882-54-live | 2026-12-15 | Signed-in guide and skill comparisons | Thirty CLI trials in fifteen pairs. | None | [Bootstrap plan][plan2882], [RFC-0023][rfc23] |
| [2882-49](2882-49-codex-desktop.md) | 2882-49-desktop | 2026-12-15 | Desktop child context and CLI replication | Host and receiver checked separately. | None | [Bootstrap plan][plan2882] |
| [2882-52](2882-52-capabilities-and-roles.md) | 2882-52-access | 2026-12-15 | Advisory roles, test conditions and revocation | Exploratory. No permission changes. | None | [Bootstrap plan][plan2882] |
| [2882-90](2882-90-desktop-trials.md) | 2882-90-desktop-trials, 2882-93-desktop-evidence | 2026-12-15 | Desktop root guide effect and skill listing without a body receipt | 2882-93 checked all twelve summaries and both fixture changes. | None | [Matrix][matrix], [Codex definition][definition], [bootstrap plan][plan2882], [RFC-0023][rfc23], [progress][progress] |
| [2882-100](2882-100-reading-recovery.md) | 2882-100-reading-recovery | 2026-12-15 | Reading across compaction and child launch on four harnesses | Installed CLI and local adapter observations. Desktop hook effects pending. | Erratum v1.1 records the web access method for S3 and S5 through S7. | [RFC-0017](../../rfcs/0017-harness-engineering.md), [RFC-0023][rfc23] |
| [2882-107](2882-107-cli-recovery.md) | 2882-107-cli-recovery | 2026-12-16 | CLI recovery and installed hook inventory | Checked commands and marker pairs separately. Reading completion remains open. | None | [Bootstrap plan][plan2882], [progress][progress] |
| [2882-108](2882-108-desktop-recovery.md) | 2882-108-desktop-recovery | 2026-12-16 | Desktop startup, manual reading and compaction attempts | Supplied adapter events and observed Desktop actions differ. Automatic recovery remains unverified. | None | [Bootstrap plan][plan2882], [progress][progress] |

## Review credits

| Notes | Evidence review | Document review |
| --- | --- | --- |
| Original 7141 studies | 7141-6, 7141-11 and 7141-15 | 7141-16 (format only) |
| 7141-65 | 4647-7 to 4647-12 | 4647-13 to 4647-18 (format only) |
| 7141-65 export memory v1.3 | 8070-15-1-evidence | 8070-15-3-docrev-note |
| 7141-67 | 44f6-1, 0cbb-1, ade7-1, ea19-1, becc-1, 9c43-1 and da58-1 | 44f6-2, 0cbb-2, ade7-2, ea19-2, becc-2, 9c43-2 and da58-2 |
| 7141-78 | f899-2-verify | f899-3-docrev-note |
| 7141-79 | ddbc-5-review | ddbc-5-review |
| 40ff-1 | Author | e995-1-docrev-mech |
| 717a-5 | 2435-4-fact-verifier | 2435-5-doc-reviewer-note and 2435-8-doc-reviewer-note |
| 65ce-6 | Author | 10a3-1-docrev-note |
| 65ce-7 | Author and 65ce-7-2 | 65ce-7-4-docrev-note |
| 65ce-9 | Author | 65ce-9-f-docrev-note |
| 65ce-14 | Author | 65ce-14-6-docrev-note |
| 65ce-15 | Author | c678-4-docrev-note |
| 65ce-16 | Author | 65ce-16-1-docrev-note |
| 65ce-22 | Author | 65ce-22-1-docrev-note |

Mission 7141-18 added the first correction markers. Later markers came
with the decisions they cite or from leak check 7141-27, missions 7141-46,
7141-64, 7141-72, 7141-73, 7141-75-spike-amendments and 7141-78-results-arch,
and reviewers 4647-7, 4647-8 and f899-2-verify.

## Version history

v1.35 (2026-12-16, mission 2882-101) indexes the CLI and Desktop
recovery trials. See [history](#version-history).

v1.34 (2026-12-15, mission 2882-100-reading-recovery) indexes the
recovery comparison. See [history](#version-history).

v1.33 (2026-12-15, mission 2882-93) indexes the Desktop guide and skill
trials. See [history](#version-history).

v1.32 (2026-12-15, mission 2882-53) records acceptance of the sources
standard. See [history](#version-history).

v1.31 (2026-12-15), session 2882, indexes the Codex root cause analysis
and project trust experiments. See [history](#version-history).

v1.30 (2026-12-15), session 2882, adds the Codex capability study and
links its tool evaluation and recovery plan. The previous entry moved
to [version history](#version-history).

Earlier entries, newest first, as written.

v1.29 (2026-12-13): row for 65ce-14 (mission
65ce-14-dx-dev-environment-and-releases, written by its delegate
65ce-14-4-write-note from delegates 65ce-14-1 to 65ce-14-3), cited by the
proposed RFC-0021; a "Sources" bullet under "How to read a note" points to
RFC-0021's proposed sources standard. 65ce-14-4-write-note checked every
row's Cited by cell against mission 65ce-14's cited-by script and a search
by note ID on `origin/main` at `41de637`, and added RFC-0008 and eleven
tool-evaluation records to 7141-4; RFC-0005, RFC-0008, RFC-0010 and
seventeen records to 7141-5; RFC-0014 to 7141-13 and 7141-14; RFC-0008,
RFC-0013 and the Electron and Node records to 7141-32; RFC-0005's area
rules, RFC-0011 and the search area rule to 7141-61; RFC-0008 to the 7141-65
drop path; RFC-0002 to 7141-67 S8; agentic resources to 7141-71; RFC-0005 to
7141-80; the credential deny rules to 40ff-1; RFC-0007, RFC-0008 and
RFC-0014 to 717a-5 (no longer "none yet"); the decision log to 65ce-6; and
named the answered RFIs in the 65ce-6, 65ce-7 and 65ce-9 rows. Earlier
version entries moved, as written, to "Version history" at the end, where
mission 65ce-14 also wrote v1.26, the entry mission 65ce-16 asked for, and
renumbered 65ce-15's entry v1.27 and 65ce-22's v1.28 to follow merge order
(#154, #156, #158); it credited c678-4-docrev-note, 65ce-14-6-docrev-note
and 65ce-22-1-docrev-note among those who touched the notes, and added the
design principles to the 65ce-9 row's Cited by cell. Doc review
65ce-14-7-docrev-index added the RFCs, template and record note 65ce-14
plans to its Cited by cell, named the 65ce-16 note's doc reviewer once in
that row's Verification cell, and named the index's checks in "Sources".

v1.28 (2026-12-13): row for 65ce-22 (mission 65ce-22-attestation-leak-rca);
doc review 65ce-22-2-docrev-index added the note's RFIs to the row's summary,
named the author in its Verification cell, as in the other rows, added
RFC-0007 and RFI 65ce-22-2 to its Cited by cell and set each reserved ID range
beside its RFC.
v1.27 (2026-12-13): row for 65ce-15 (mission
65ce-15-progress-tracking-research, delegates c678-1 to c678-3); doc review
c678-5-docrev-index wrote the row's delegates as a range, as in the other rows,
named its split as one between whoever finds a to-do and the `maintainer`,
credited c678-4-docrev-note and the re-read repository facts in its
Verification cell, added RFC-0005 and RFC-0008 to its Cited by cell, as the
note's T4, T5 and T8 plan, and cited only RFIs 65ce-15-1 to 65ce-15-5 there,
as RFI 65ce-15-6 plans no RFC text.
v1.26 (2026-12-13): row for 65ce-16 (mission
65ce-16-rca-shipped-broken-harness); doc review 65ce-16-2-docrev-index named
the timeline's sessions and seven PRs, the reviewers in its summary, the
section 9 re-runs and 65ce-16-1-docrev-note's fact check in its Verification
cell and every RFC section 6 plans for in its Cited by cell.
v1.25 (2026-12-13): row for 65ce-9 (mission 65ce-9-maintenance-and-worktrees,
delegates 65ce-9-a to 65ce-9-e); doc review 65ce-9-g-docrev-index added
65ce-9-f-docrev-note among those who touched the notes, counted the row's
fifteen regular maintenance items apart from its proposals M1 to M12, added
the doc review to its Verification cell and refilled the paragraph on who
touched the notes.
v1.24 (2026-12-13): row for 65ce-7 (mission 65ce-7-investigate-pr-process,
delegates 65ce-7-1 to 65ce-7-3); doc review 65ce-7-5-docrev-index added
65ce-7-4-docrev-note among those who touched the notes, tightened the row's
summary, added 65ce-7-2's check runs and the doc review to its Verification
cell, and added RFC-0007 and RFIs 65ce-7-4 to 65ce-7-6 to its Cited by cell,
as the note's design plans.
v1.23 (2026-12-13): row for 65ce-6 (mission 65ce-6-research-hidden-chars);
doc review 10a3-2-docrev-index added 10a3-1-docrev-note among those who
touched the notes, matched the row's Verification and Cited by cells to the
other rows' and noted that mission 65ce-4 records D65ce-012.
v1.22 (2026-12-12): row for 717a-5 (mission 717a-5-age-gated-dep-research,
verified by 2435-4-fact-verifier, doc-reviewed by 2435-5-doc-reviewer-note and
2435-8-doc-reviewer-note); doc review 2435-9-doc-reviewer-readme added
delegates 2435-1 to 2435-3 and matched the 717a-5 row's ID and punctuation
style to the rest of the table.
v1.21 (2026-12-12): the 7141-78 row is cited by RFC-0011 v1.7 and RFC-0012
v1.18 (missions 7141-78-results-arch and 717a-3-results-rfc); doc review
72a9-6-docrev-rindex added 7141-78's v1.3 `Since` markers and
7141-78-results-arch among those who added markers, updated the 40ff-1 row's
Cited by for RFC-0004 v1.21, RFC-0005 v1.9, RFC-0007 v1.4 and RFC-0014 v1.3,
and refilled this paragraph. v1.20 (2026-12-10): row for 40ff-1 (mission
40ff-1-agy-mech); doc review e995-2-docrev-readme added e995-1-docrev-mech
among those who touched the notes and refilled this paragraph. v1.19
(2026-12-10): the 7141-67 S2, S3, S4, S5 and S8 rows and the 7141-79 row are
cited by RFC-0012 v1.17 (missions 8070-14-rfc12-pr and 8070-17-pr42-mac,
PR #42); doc review 8070-14-7-doc-readme added the pull request to the 7141-67
rows, as in the 7141-65 rows, and 8070-17-pr42-mac gave the 7141-79 row its
Cited by; missions 8070-16-pr42-fix and 8070-17-pr42-mac numbered this entry
after main's. v1.18: row for 7141-79 (mission 7141-79-mac-perf), and
ddbc-5-review among those who touched the notes. v1.17: the 7141-65 export
memory row names the note's v1.3, job 148598447763's result, its evidence check
and its markers (mission 7141-75-spike-amendments, delegate 8070-15-export-v13),
and 8070-15-1-evidence and 8070-15-3-docrev-note join those who touched the
notes; doc review 8070-15-2-docrev-index added 7141-75-spike-amendments among
those who added markers and refilled this paragraph. v1.16 (2026-12-09): row
for 7141-78 (mission 7141-78-results-arch, written by its delegate
f899-1-research, verified by f899-2-verify); doc review f899-4-docrev-index
numbered this entry after main's v1.15, added f899-2-verify and
f899-3-docrev-note among those who touched the notes, made the row's Cited by
cell say that no RFC cites the note yet, and refilled this paragraph. v1.15
(2026-12-09): row for 7141-80's Cursor context probe (mission
7141-80-cursor-context). v1.14 (2026-12-10): rows for the seven 7141-67 search
spike notes; doc review 43b2-8-docrev added their evidence and doc reviewers
among those who touched the notes, gave the S3 and S8 rows the versions their
fixes landed in and named the S4 row for its topic, retrieval quality. v1.13
(2026-12-09): the 7141-74 row covers spikes S7 and S8 of the note's v1.3
(mission 7141-74); doc review fef5-15 refilled this paragraph. v1.12: the six
7141-65 rows name where their text landed (mission 7141-75-spike-amendments,
PR #33). v1.11: row for 7141-74's runner spikes; the 7141-69 row cites RFC-0013
(mission 7141-74); doc review fef5-6 refilled this paragraph, gave the new row a
link text like the other rows', added S3's temporary directories to its summary
and stated the Intent's scope positively (D7141-125). v1.10: rows for the six
7141-65 spike notes; doc review 4647-19 added their reviewers 4647-7 to 4647-12
among those who touched the notes and made the writer lock, drop path and export
memory rows match their notes. v1.9: mission 7141-73's `Since` markers in
7141-7, 7141-13 and 7141-14, from 7141-71; the 7141-71 row cites RFC-0005,
RFC-0008 and RFC-0014, and the 7141-61 row cites RFC-0012; doc review e44a-5e
added agentic development v1.15 to the 7141-71 row and 7141-73 among those who
touched the notes. v1.8: mission 7141-72's `Since` markers in 7141-5 for
`npm@12.2.2` and CI's zizmor-action v0.8.1, and 7141-72 among those who touched
the notes; doc review 7084-4 grouped the 7141-5 row's RFC-0008 markers. v1.7:
rows for 7141-69 and 7141-71. v1.6: mission 7141-64's `Since` markers in 7141-5
and 7141-14. v1.5: row for 7141-61. v1.4: doc review 806b-4: who added the later
markers; the 7141-3 row credits 4305-5-errata-b. v1.3: mission 7141-46's markers
in six notes; an Erratum may point to a later record. v1.2: leak check 7141-27's
markers and the privacy-fix exception. v1.1: row for 7141-32. v1.0 (2026-12-09),
mission 7141-28-research-index, from the notes on `main` at commit 281dd88.

[decisions]: ../decisions.md
[principles]: ../design-principles.md
[rfcs]: ../../rfcs/README.md
[docs-agents]: ../AGENTS.md
[agentic]: ../engineering/agentic-development.md
[agentic-res]: ../engineering/agentic-resources.md
[cred]: ../engineering/credential-deny-rules.md
[tools]: ../engineering/tool-evaluations/README.md
[vite]: ../engineering/tool-evaluations/vite.md
[template]: ../../rfcs/TEMPLATE.md
[method]: ../methodology.md
[rfc1]: ../../rfcs/0001-architecture.md
[rfc2]: ../../rfcs/0002-data-model-provenance-dedup.md
[rfc3]: ../../rfcs/0003-ingest-adapters.md
[rfc4]: ../../rfcs/0004-threat-model.md
[rfc5]: ../../rfcs/0005-agent-harness.md
[rfc6]: ../../rfcs/0006-exports-and-bates-numbering.md
[rfc7]: ../../rfcs/0007-agent-attestation.md
[rfc8]: ../../rfcs/0008-repository-build-release.md
[rfc10]: ../../rfcs/0010-updates.md
[rfc11]: ../../rfcs/0011-user-interface.md
[rfc12]: ../../rfcs/0012-search.md
[rfc13]: ../../rfcs/0013-application-files-and-logging.md
[rfc14]: ../../rfcs/0014-harness-evaluation.md
[rfc15]: ../../rfcs/0015-agentic-development.md
[rfc21]: ../../rfcs/0021-developer-experience-and-releases.md
[features]: ../features.json
[std]: ../../rfcs/0021-developer-experience-and-releases.md#sources-standard
[progress]: ../progress.md
[parity]: ../engineering/harness-parity.md
[rfc16]: ../../rfcs/0016-change-delivery-lifecycle.md
[rfc23]: ../../rfcs/0023-harness-codex.md
[plan65]: ../plans/226-65ce-work-plan.md
[plan2882]: ../plans/216-codex-bootstrap.md
[codex]: ../engineering/tool-evaluations/codex.md
[definition]: ../../agents/harnesses/codex.json
[matrix]: ../engineering/harness-matrix.md
[replacements]: ../engineering/357-replacements.csv
[electron-asar]: ../engineering/tool-evaluations/electron-asar.md
[electron-builder]: ../engineering/tool-evaluations/electron-builder.md
[electron-forge]: ../engineering/tool-evaluations/electron-forge.md
[electron]: ../engineering/tool-evaluations/electron.md
[node]: ../engineering/tool-evaluations/node.md
[playwright]: ../engineering/tool-evaluations/playwright.md
[react]: ../engineering/tool-evaluations/react.md
[tanstack]: ../engineering/tool-evaluations/tanstack-react-virtual.md
[typescript]: ../engineering/tool-evaluations/typescript.md
[vitest]: ../engineering/tool-evaluations/vitest.md
[actionlint]: ../engineering/tool-evaluations/actionlint.md
[attest-action]: ../engineering/tool-evaluations/attest-action.md
[biome]: ../engineering/tool-evaluations/biome.md
[codeql-action]: ../engineering/tool-evaluations/codeql-action.md
[github-actions]: ../engineering/tool-evaluations/github-actions.md
[gitleaks]: ../engineering/tool-evaluations/gitleaks.md
[lefthook]: ../engineering/tool-evaluations/lefthook.md
[npm-sbom]: ../engineering/tool-evaluations/npm-sbom.md
[secretlint]: ../engineering/tool-evaluations/secretlint.md
[zizmor]: ../engineering/tool-evaluations/zizmor.md
