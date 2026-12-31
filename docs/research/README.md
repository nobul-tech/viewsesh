# Research notes

Use this index to find each mission's dated findings, verification results,
corrections and citations. Contributors, reviewers and agents can follow
the links to the original notes and the decisions and RFCs they informed.

v1.43 (2026-12-31, M2f16-031-rfc-writer-experiment-research) indexes
[2f16-23](2f16-23-rfc-writer-experiment/2f16-23-rfc-writer-experiment.md)
(the RFC writer instruction experiment and its test data, the first note
kept in its own directory) and moves v1.40 to
[version history](README-history.md) (D8326-007). See
[version history](#version-history).

## How to read a note

- **Authority.** Read notes as evidence of what a mission found on its
  stated date. Take instructions from the [guides][docs-agents],
  [decision log][decisions] and [RFCs][rfcs]. The docs guide governs
  additions and corrections.
- **Verification.** Check the note's `Verification` section, where present,
  before relying on a claim. Independent verifiers checked claims against
  their sources without the author's working notes. The index identifies
  self-checks, independent reviews and their limits.
- **Corrections.** Keep the original wording. Follow a claim that was wrong
  when written with `(Erratum v<n>: ...)` pointing to the verification
  entry or later record. Use `(Since <date>: ...)` for a later decision,
  RFC, mission or file that answered or superseded it. Privacy fixes replace
  the wording and describe the change in a `Since` marker (leak check
  7141-27).
- **Sources.** [RFC-0021's sources standard][std] defines `## Sources`,
  `S<n>` IDs and required fields (REQ-DOC-001 to 012). Older notes keep
  their original format. Note 65ce-14 first used the standard. REQ-DOC-007
  covers each file except this index. REQ-DOC-008 covers links from tracked
  files outside this directory. [Feature status][features] tracks the
  pending checks under F-DOC-001 and F-DOC-005.

## Index

Verification counts list confirmed, refuted and unverifiable claims in that
order. "Downgraded" counts the "adopt now" verdicts a verifier lowered.
"Cited by" distinguishes references from planned uses. A citation alone
establishes neither adoption nor implementation.

| Note | Mission | Date | What it is | Verification | Corrections in the text | Cited by |
| ---- | ------- | ---- | ---------- | ------------ | ----------------------- | -------- |
| [7141-1](7141-1-cc-format-claude-code-format.md) | 7141-1-cc-format | 2026-12-08 | Claude Code JSONL transcripts in the seed corpus: record types, field paths, provenance fields, duplication, parser edge cases | 7141-6-verify-1: 17 / 4 / 7 | Errata for V4 (blob hash rule), V7, V8 and V21; `Since` for D7141-010, 013, 014 and 027 and for 7141-41-fixtures' workflow journal keys | [RFC-0002][rfc2], [RFC-0003][rfc3], [guard exceptions](../../.guard-allow) |
| [7141-1 field catalog](7141-1-cc-format-field-catalog.json) | 7141-1-cc-format | 2026-12-08 | Machine-readable companion of 7141-1: every fixed-schema field path with presence, value types and formats | in 7141-1's section (V19 and its privacy check) | none | [RFC-0003][rfc3] |
| [7141-2](7141-2-cursor-db-cursor-agent-store.md) | 7141-2-cursor-db | 2026-12-08 | Cursor agent CLI 1.x chat store (`store.db`): SQLite schema, blob encoding, record graph, per-message metadata, fixture builder | 7141-6-verify-2: 19 / 4 / 2 | Errata for claims 20 to 23 | [RFC-0002][rfc2], [RFC-0003][rfc3] |
| [7141-3](7141-3-other-harness-formats.md) | 7141-3-other-harness | 2026-12-08 | Transcript formats of other harnesses (Antigravity in depth, Codex CLI, Gemini CLI and more) and the adapter ranking | 7141-6-verify-3: 26 / 1 / 6 | Erratum for row 4; `Since` for 7141-17's Antigravity CLI findings, D7141-025 and 026, and the Codex shapes at `openai/codex` 4355728b (7141-41's fixtures, compared by 4305-5-errata-b) | [RFC-0003][rfc3] |
| [7141-4](7141-4-stack-app-stack.md) | 7141-4-stack | 2026-12-08 | Application stack for RFC-0001 (desktop shell, UI framework, storage, test and build tools), with tool evaluations | 7141-6-verify-4: 21 / 1 / 1 | Errata for claims 6 (v1.1 its scope; v1.2 its cause, Electron's install script) and 18; `Since` for D7141-028 and leak check 7141-27 | [RFC-0001][rfc1], [RFC-0002][rfc2], [RFC-0008][rfc8]. Eleven [tool-evaluation records][tools] cite the note, namely [Electron ASAR][electron-asar], [electron-builder][electron-builder], [Electron Forge][electron-forge], [Electron][electron], [Node][node], [Playwright][playwright], [React][react], [TanStack Virtual][tanstack], [TypeScript][typescript], [Vite][vite] and [Vitest][vitest]. |
| [7141-5](7141-5-oss-devops-plan.md) | 7141-5-oss-devops | 2026-12-08 | Plan for repository scaffolding, CI/CD, release, supply chain and the transcript leak guard | 7141-6-verify-5: 25 / 1 / 1 | Errata for V27 and sections 9.1 and 10 (Electron has no install script since 42); `Since` for D7141-031 and 035, RFC-0000, RFC-0007, the RFC template, leak check 7141-27, RFC-0008's 30-day `min-release-age` and `npm@12.2.2`, Dependabot's cooldown and groups (REQ-BLD-129, D7141-094), and CI's zizmor-action v0.8.1 | D7141-035, [RFC-0004][rfc4], [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC-0010][rfc10]. Seventeen [tool-evaluation records][tools] cite the note, namely [actionlint][actionlint], [attest Action][attest-action], [Biome][biome], [CodeQL Action][codeql-action], [electron-builder][electron-builder], [Electron Forge][electron-forge], [GitHub Actions][github-actions], [Gitleaks][gitleaks], [lefthook][lefthook], [npm sbom][npm-sbom], [Playwright][playwright], [React][react], [secretlint][secretlint], [TypeScript][typescript], [Vite][vite], [Vitest][vitest] and [zizmor][zizmor]. |
| [7141-7](7141-7-sweep-vendor-findings.md) | 7141-7-sweep-vendor | 2026-12-08 | Agentic development guidance published by AI coding tool vendors | 7141-11-verify-7: 23 / 0 / 1; 7 downgraded | `Since` for D7141-052, leak check 7141-27, and 7141-71's Codex review heading (V-03) and loaded harness-engineering page (C-24) | [Agentic development][agentic] v1.2, through 7141-12 |
| [7141-8](7141-8-sweep-academic-findings.md) | 7141-8-sweep-academic | 2026-12-08 | 2025-2026 research on agentic software engineering | 7141-11-verify-8: 31 / 2 / 0; 6 downgraded | Errata for V7, V33 and two older sources left unflagged; `Since` for D7141-029 and 033 and the `AGENTS.md` tool rule | [RFC-0004][rfc4]; agentic development v1.2, through 7141-12 |
| [7141-9](7141-9-sweep-practice-findings.md) | 7141-9-sweep-practice | 2026-12-08 | Practitioner and open-source practice for agentic development | 7141-11-verify-9: 30 / 1 / 3; 8 downgraded | Errata for V23 and V31; `Since` for D7141-029, 030, 031, 033 and 052, RFC-0000, RFC-0005, RFC-0007 and leak check 7141-27 | [RFC-0004][rfc4], [RFC-0007][rfc7]; agentic development v1.2, through 7141-12 |
| [7141-10](7141-10-sweep-forensic-findings.md) | 7141-10-sweep-forensic | 2026-12-08 | Forensic and legal fitness: rules of evidence, forensic standards and e-discovery practice; not legal advice | 7141-11-verify-10: 31 / 0 / 0; 4 downgraded | none | D7141-038, [methodology][method], [RFC-0002][rfc2], [RFC-0006][rfc6]; agentic development v1.2, through 7141-12 |
| [7141-12](7141-12-critic-gaps.md) | 7141-12-critic | 2026-12-08 | Critic: merges the verified sweeps 7141-7 to 7141-10 into ranked changes for agentic development v1.2, product gaps and RFIs | none; built from verified findings only, and lists the claims still unverified | `Since` for D7141-029 to 033 and 052, RFC-0005 and RFC-0007 | D7141-029 to 033 (answers to its RFIs), [agentic development][agentic] v1.2, [RFC-0003][rfc3] |
| [7141-13](7141-13-claude-mech-mechanisms.md) | 7141-13-claude-mech | 2026-12-08 | How Claude Code loads instruction files and rules, runs hooks and defines agents, from its docs and local probes | 7141-15-verify-13: 74 / 2 / 3 | Errata for V2, V43, V68, V70 and V78; `Since` for 7141-71's hook-output overflow (section 2) and trust exemptions (section 3) | [RFC-0005][rfc5], [RFC-0007][rfc7], [RFC-0014][rfc14], [harness comparison][parity] |
| [7141-14](7141-14-cursor-mech-mechanisms.md) | 7141-14-cursor-mech | 2026-12-08 | How Cursor loads instructions and rules, runs hooks and defines agents, and how Codex CLI, Gemini CLI and Copilot read `AGENTS.md` | 7141-15-verify-14: 54 / 2 / 2 | Errata for Verification rows 31 and 54; `Since` for 7141-20 section 8 (sections 0, 1 and 5, implications 3 to 5) and for 7141-71's hook trust (section 2) and subagent nesting (section 3) | [RFC-0005][rfc5], [RFC-0007][rfc7], [RFC-0014][rfc14] |
| [7141-17](7141-17-agy-cli-format.md) | 7141-17-agy | 2026-12-08 | Antigravity CLI (`agy`): tool evaluation and on-disk session format from three throwaway sessions (D7141-026) | no independent verifier; the author checked each finding on the recorded sessions; section 7 checks 7141-3 | none | [RFC-0003][rfc3] |
| [7141-20](7141-20-agentcli2-format.md) | 7141-20-agentcli2 | 2026-12-08 | Agent CLI 2.x: tool evaluation and on-disk session format from three throwaway sessions (D7141-042) | no independent verifier; the author checked each finding on the recorded sessions, and v1.1 refutes the storage layout v1.0 took from the bundled docs; section 8 checks 7141-14 | `Since` for 7141-41-fixtures' WAL finding (sections 5.1, 7 and 9) | [RFC-0003][rfc3], [RFC-0005][rfc5], [progress][progress] |
| [7141-32](7141-32-node-perm-spike.md) | 7141-32-node-perm-spike | 2026-12-09 | Spike on Node 26.3.1: Node's permission model for the CLI and parse process, and `node:sqlite`'s FTS5, contentless delete, JSONB and WAL | no independent verifier; every result reproduced from logged runs; doc-reviewed | none | [RFC-0001][rfc1] (REQ-SEC-021, original permission question), [RFC-0002][rfc2] ("SQLite limits"), [RFC-0004][rfc4], [RFC-0008][rfc8], [RFC-0013][rfc13] and the [Electron][electron] and [Node][node] [tool evaluations][tools]. |
| [7141-61](7141-61-search-research.md) | 7141-61-search-research | 2026-12-09 | Local semantic search with open-source embedding models (runtimes, models and licences, vector storage, model delivery, Apple silicon) and forgiving keyword search in `node:sqlite` FTS5, with a recommended design and spikes | d8bc-6-verify: 60 / 2 / 0, on the findings of delegates d8bc-1 to d8bc-5 that the note is built from, not on the note itself | none | [RFC-0005][rfc5] (area rules), [RFC-0011][rfc11], [RFC-0012][rfc12], the [search rule](../../agents/rules/search.md) and its [Claude Code](../../.claude/rules/search.md), [Antigravity](../../.agents/rules/search.md) and [Cursor](../../.cursor/rules/search.mdc) copies. |
| [7141-65 writer lock](7141-65-writer-lock.md) | 7141-65-spikes (4647-1-lock) | 2026-12-09 | Spike: RFC-0002's SQLite writer lock and owner locks on Ubuntu 24.04 and 26.04 and Windows Server 2025 runners beside macOS, under Node and Electron's Node; kill-release latency; what Node and each OS report for local disks and a Windows SMB share | 4647-7-rv-lock: 53 / 4 / 2, the refuted claims corrected in v1.1 | `Since` for D7141-132 (network file systems refused) | [RFC-0002][rfc2] v1.13 (PR #33) |
| [7141-65 drop path](7141-65-drop-path.md) | 7141-65-spikes (4647-2-drop) | 2026-12-09 | Spike: `webUtils.getPathForFile` on a dropped directory in sandboxed Electron 45.6.2, through CDP drops, on macOS locally and on Ubuntu and Windows runners | 4647-8-rv-drop: 43 / 3 / 2, the refuted claims corrected in v1.1 | `Since` for RFC-0001 v1.12's REQ-SEC-401 | [RFC-0001][rfc1] v1.15 (PR #33), [RFC-0008][rfc8] |
| [7141-65 Electron permission](7141-65-electron-permission.md) | 7141-65-spikes (4647-3-perm) | 2026-12-09 | Spike: Electron 45.6.2's main process and `utilityProcess` under Node's permission model, unfused and with release fuses, on macOS, Ubuntu and Windows | 4647-9-rv-perm checked 58 claims. The 50 / 4 / 2 counts exclude two quotations that became outdated after RFC-0001 changed. v1.1 corrected the refuted claims. | none | [RFC-0001][rfc1] v1.15 (PR #33) |
| [7141-65 100k rows](7141-65-100k-rows.md) | 7141-65-spikes (4647-4-rows) | 2026-12-09 | Spike: opening, scrolling and searching a 100,000-record synthetic session on the reference machine (React, TanStack Virtual, script-owned scrolling, `node:sqlite` FTS5) | 4647-10-rv-rows: 68 / 8 / 3, the refuted claims corrected in v1.1 | none | [RFC-0001][rfc1] v1.15 (PR #33) |
| [7141-65 export memory](7141-65-export-memory.md) | 7141-65-spikes (4647-5-pdf) | 2026-12-09 | Spike: PDF export memory per chunk on the reference machine, benign and hostile synthetic content, chunk sizes 1 to 32 Mi rendered code units, one window or a window per chunk | 4647-11-rv-pdf: 91 / 16 / 5, the refuted claims corrected in v1.1; v1.3 adds job 148598447763 (the whole 1 GiB `bad-alt` line) from its log, checked by 8070-15-1-evidence: 105 / 4 / 0, the refuted claims corrected in v1.3 | `Since` (2026-12-10) for that job's 1,691.9 MiB peak (findings 5 and 7, sections 2 and 5) and its run time (sections 6 and 8, Verification) | [RFC-0001][rfc1] v1.15 (PR #33) |
| [7141-65 Vitest in Electron](7141-65-vitest-electron.md) | 7141-65-spikes (4647-6-vitest) | 2026-12-09 | Spike: `vitest run` under Electron 45.6.2's Node with `ELECTRON_RUN_AS_NODE=1` on every runner of RFC-0008's platform matrix | 4647-12-rv-vitest: 47 / 3 / 2, the refuted claims corrected in v1.1 | none | [RFC-0008][rfc8] v1.12 and the [Vitest record][vitest] v1.2 (PR #33) |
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
| [7141-78](7141-78-results-arch.md) | 7141-78-results-arch (f899-1-research) | 2026-12-09 | Aggregating and presenting keyword and semantic search results: fusion methods and engine defaults, local re-rankers, presentation patterns, offline evaluation and evidence-work constraints; whether RFC-0012's two-group fusion suits evidence work, what v0.1's architecture needs for v0.2's redesign (D7141-148), and a v0.2 plan | f899-2-verify: 80 / 12 / 5, the refuted claims corrected in v1.1 | Errata for F7, F8, F19, F21, P10, X2, R1, R2, R11, R13, R18 and R20; `Since` for PR #32 putting spike S4 on `main` (sections 3.6 and 5, Sources) | [RFC-0011][rfc11] v1.7 and [RFC-0012][rfc12] v1.18 |
| [7141-79](7141-79-mac-perf.md) | 7141-79-mac-perf (delegates ddbc-1 to ddbc-4) | 2026-12-10 | blink-8M beside granite-97m on the commander's Mac: embedding speed at 1 to 8 threads and workers, load time, first-build projections, quality on S4's labelled set and six real sessions (counts and scores only), a blink-first index that granite replaces; the Mac reference numbers for the semantic and keyword legs at 84,000 to 5,000,000 vectors and records, and RFC-0001's rendering targets at 120 Hz (D7141-149, D7141-150) | ddbc-5-review: 81 / 14 / 7, 13 refuted claims corrected in v1.1 and one rebutted in its Verification section | none | [RFC-0012][rfc12] v1.17 (PR #42). Results also went to the missions amending [RFC-0001][rfc1]. |
| [7141-80](7141-80-cursor-context.md) | 7141-80-cursor-context | 2026-12-09 | First live probe of what the Cursor agent CLI holds in context here: guides and rules loaded at start and on reading a file in each directory, the effect of `.cursor/cli.json` and `.cursorignore`, and the always-loaded size against RFC-0014's budget | no independent verifier; figures read from the probe outputs and counted on the files | none | [RFC-0005][rfc5], [RFC-0014][rfc14], [harness comparison][parity] |
| [40ff-1](40ff-1-agy-mech-mechanisms.md) | 40ff-1-agy-mech | 2026-12-10 | How Antigravity (App 2.0 and `agy` CLI 1.5.28) loads rules, includes and skills, runs hooks, defines subagents, enforces permissions and deny rules, exposes attestation signals and runs headless `-p` evaluations, from its docs and local probes | no independent verifier; every live claim checked against the fetched doc pages and probes 1 to 6; doc-reviewed | none | [RFC-0004][rfc4] v1.21, [RFC-0005][rfc5] v1.9, [RFC-0007][rfc7] v1.4, [RFC-0014][rfc14] v1.3, [credential deny rules][cred] and [harness comparison][parity]. The original plan also named [RFC-0008][rfc8]. |
| [717a-5](717a-5-age-gated-dep-updates.md) | 717a-5-age-gated-dep-research (delegates 2435-1 to 2435-3) | 2026-12-12 | Automating and enforcing 30-day age-gated dependency, runtime, CLI binary and GitHub Actions pin updates (REQ-SEC-199, D7141-070, D7141-080, D7141-094 and D7141-117): repository and RFC audit, live Dependabot, npm 12, Renovate, advisory API and upstream feed verification, target architecture and version-targeted RFC amendment proposals | 2435-4-fact-verifier: 50 / 4 / 1, the refuted claims corrected in v1.1 | none | [RFC-0007][rfc7], [RFC-0008][rfc8], [RFC-0014][rfc14]; planned for [RFC-0001][rfc1], [RFC-0004][rfc4], [RFC-0005][rfc5], [RFC-0012][rfc12] and [RFC-0015][rfc15] |
| [65ce-6](65ce-6-hidden-characters.md) | 65ce-6-research-hidden-chars | 2026-12-13 | Strategies for one standard on hidden bidirectional and zero-width code points in tracked files (D65ce-014, superseding D65ce-012): what the repository holds at `e3a9fdb` (one such code point, the UTF-8 BOM of a generated fixture), external practice (Trojan Source, UAX #9, UTR #36, UTS #39, UTS #55, GitHub, Rust, GCC and Biome), the Claude Code Write and Edit tools' decoding of typed escapes, seven strategies and a recommendation, strategy B (D65ce-014 and D65ce-015) | no independent verifier; the author re-ran each repository scan and the tool probe; doc-reviewed | none | [Decision log][decisions] (D65ce-014 and 015) and [progress][progress]. The original plan named [RFC-0004][rfc4], [RFC-0005][rfc5] and [RFC-0008][rfc8]. |
| [65ce-7](65ce-7-pr-process.md) | 65ce-7-investigate-pr-process (delegates 65ce-7-1 to 65ce-7-3) | 2026-12-13 | Why the descriptions of PRs #139, #140 and #141 failed `pr.yml` (PR #140's timeline, five whys, Swiss cheese layers, comparison with #134, #136 and #138); what governs creating and merging PRs in the repository, the user scope, aitools and the 717a practice, with their contradictions, duplicates and gaps; whether an RFC states the contract (no); options with barrier analysis and a recommended design for every harness (D65ce-019 to 025) | no independent verifier; 65ce-7-2's local check runs confirm the parser findings marked verified, and the author spot-checked the parser rule and three PRs against the code and GitHub; doc-reviewed | none | [RFC-0005][rfc5], [RFC-0007][rfc7], [RFC-0008][rfc8], [RFC-0016][rfc16] and [progress][progress]. The original plan also named [RFC-0015][rfc15]. Mission 65ce-11 recorded the 2026-12-13 replies in [D65ce-019 to 025][decisions]; Df9cf-019 reconciles dependency-check attribution and D65ce-024 covers API review. |
| [65ce-9](65ce-9-maintenance.md) | 65ce-9-maintenance-and-worktrees (delegates 65ce-9-a to 65ce-9-e) | 2026-12-13 | The six mission worktrees left on 2026-12-13, all removed (two merged, one superseded, three spent spikes), and why four sessions kept them (timeline, five whys, Swiss cheese layers); the superpowers skills `using-git-worktrees` and `finishing-a-development-branch` against the repository's rules, with a git probe; what the RFCs and scheduled automations say about worktree, branch and PR maintenance; whether a maintenance agent type is needed (yes, a thin one); a design (M1 to M12), fifteen regular maintenance items (D65ce-029 to 034) and four defects found on the way (F1 to F4) | no independent verifier; the author re-checked each worktree's verdict against git and GitHub before removing it and spot-checked the delegates' claims; doc-reviewed | none | [Design principles][principles] (P16, D65ce-030), [Antigravity](../../.agents/rules/design-principles.md) and [Cursor](../../.cursor/rules/design-principles.mdc) copies, [RFC-0016][rfc16], [65ce plan][plan65] and [progress][progress]. The original plan also named [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC-0014][rfc14] and [RFC-0015][rfc15]. Mission 65ce-11 recorded the 2026-12-13 rulings in [D65ce-029 to 034][decisions]. Df9cf-020 limits scheduled removal under M5. Df9cf-025 extends M1's local checks for completed work and retains stricter removal criteria. |
| [65ce-14](65ce-14-dx-and-releases.md) | 65ce-14-dx-dev-environment-and-releases (delegates 65ce-14-1 to 65ce-14-3; written by 65ce-14-4-write-note) | 2026-12-13 | What developer experience means for people and coding agents; where Electron projects define their development environment and loop (a how-to beside scripts) and how they keep it reproducible; development builds in Electron and Vite (dev server or `app://`, watch builds, flavours, fuses, separate data); release channels of six major projects, SemVer pre-releases, GitHub's prerelease and latest marks, Electron updaters, release-please's `0.x` trap and desktop beta programs, against viewsesh's signing constraint and D65ce-018; how to store, index and cite sources (RFC 7322, Wikipedia, link rot, link checkers, quoting) with a repository audit; a `dev` script (yes, in v0.1 with Wave 5F-5a), fit with the queued work and RFC-0021 decisions (D65ce-056 to 063); the first note written to RFC-0021's proposed sources standard (115 sources, 24 ranked as core) | no independent verifier; each web source read by its delegate in a real browser; the author re-ran the repository spot checks and the cited-by audit; doc-reviewed by 65ce-14-6-docrev-note, which checked every `S<n>` citation and quotation and spot-checked sixteen facts | none | [RFC-0021][rfc21] (accepted at v1.1), [progress][progress]. The [template][template] and [Vite record][vite] apply the resulting decisions. |
| [65ce-15](65ce-15-progress-tracking.md) | 65ce-15-progress-tracking-research (delegates c678-1 to c678-3) | 2026-12-13 | How to track progress and to-dos (D65ce-026): where viewsesh keeps done work, next work, plans, handoffs and RFIs at `8a736cd` and what goes wrong; the state of the art (Anthropic, OpenAI, Cursor, Antigravity, spec-kit, Kiro); eight options weighed, among them Linear and Plane, GitHub issues, milestones and Projects, Beads, Backlog.md and git-bug; a recommendation (one queue of GitHub issues with a milestone per target version, T1 to T9), its split between whoever finds a to-do and the `maintainer` (regular maintenance items 16 to 19 for note 65ce-9) and tracking decisions (D65ce-045 to 050) | no independent verifier; the author spot-checked five delegate claims in the browser and with `gh` and re-read the repository facts at `8a736cd`; doc-reviewed by c678-4-docrev-note | none | [RFC-0015][rfc15], [65ce plan][plan65], [progress][progress] and [D65ce-045 to 050][decisions]. The original plan also named [RFC-0005][rfc5], [RFC-0008][rfc8] and [RFC-0016][rfc16]. |
| [65ce-16](65ce-16-shipped-broken-harness.md) | 65ce-16-rca-shipped-broken-harness | 2026-12-13 | Why four harness-evaluation defects that failed where they run (the LaunchAgent `PATH` without `/bin`, tests leaking fixture data into the real common git directory, the status writer dropping runs, the live runner that parses no stream) shipped with green test-first gates and passing reviews: timeline from sessions 717a and 65ce and seven PRs, #91 to #152, five whys, Swiss cheese layers, why each gate and reviewer passed, why D717a-007's install went unverified and why fake status went unnoticed; prevention E1 to E11 with barrier analysis (D65ce-038 to 044) | no independent verifier; the author re-read each cited PR, diff, commit, transcript step and log, and re-ran the checks in its section 9; doc-reviewed by 65ce-16-1-docrev-note, which re-checked fifteen cited facts and refined two | none | [RFC-0000](../../rfcs/0000-rfc-process.md) (E2), [RFC-0005][rfc5], [RFC-0008][rfc8], [65ce plan][plan65], [progress][progress] and [D65ce-038 to 044][decisions]. The original plan also named the [template][template], [RFC-0014][rfc14], [RFC-0015][rfc15] and the Definition of Done in [RFC-0016][rfc16]. |
| [65ce-22](65ce-22-attestation-leaks.md) | 65ce-22-attestation-leak-rca | 2026-12-13 | Where the seven unexplained files in the main checkout's `.git/agent-attestation/` came from (six manual `session-context` probes by agents, written into the common git directory every worktree shares, and one orphaned `check-on-stop` state file), their root causes (five whys, Swiss cheese layers), reproductions showing the probe leak still possible at `8a736cd` and the test leak closed, prevention proposals P1 to P5 with barrier analysis, the files' checked removal and follow-up rulings (D65ce-051, #177) | no independent verifier; the author matched each file's modification time to a transcript, reproduced the probe leak in a temporary repository and re-ran the agent-hooks and harness-eval tests in a throwaway clone; doc-reviewed | none | [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC register](../../rfcs/README.md#reservation-history), [65ce plan][plan65], [progress][progress] and [D65ce-051][decisions]. Early planning reserved REQ-HRN-300 to 309 in RFC-0005 and later retired the temporary RFC-0015 reservation; the plan also named [RFC-0007][rfc7] and [RFC-0016][rfc16]. Issue #177 tracks P1 and P2 separately from P3. |
| [65ce-13-3](65ce-13-3-agent-cli-2-probes.md) | 65ce-13-3-cursor2x-probes (committed by 65ce-13-7-rfc-consistency) | 2026-12-14 | Live probes of the Cursor agent CLI 2.x (2.0.15) on the maintainer's Mac: 19 headless sessions and 4 `agent inspect --json` runs covering project loading and folder trust (`GROK_FOLDER_TRUST=0` against `--trust`), `.mdc` rules, `.claude/settings.json` hooks and their input, deny-rule forms and the built-in sensitive-file list, subagents, the SHA-256 hooks gap, the LaunchAgent environment, `stream-json` usage, auto-update suppression and the `agent --version` gate; side effects, recommended evaluation launch, 1.x removal implications and five open questions | no independent verifier; the author checked each finding against the probe outputs and stored sessions; "Verification by 65ce-13-5" adds that mission's three sessions with an empty `HOME` | none | [RFC-0005][rfc5], [RFC-0014][rfc14], proposed [RFC-0019][rfc19], [harness comparison][parity], [RFC register](../../rfcs/README.md#harness-recovery-for-201) and [progress][progress] |
| [2882-8](2882-8-codex-capabilities.md) | 2882-8-capability-research | 2026-12-15 | Codex CLI discovery, compaction and delegation with a synthetic provider, plus a Desktop message exchange | 2882-11 independently reproduced the nine CLI rows. | none | [Codex evaluation][codex], [bootstrap plan][plan2882], [harness comparison][parity], [progress][progress] and [RFC-0023][rfc23] |
| [2882-38](2882-38-codex-rca.md) | 2882-38-rca | 2026-12-15 | Why native artifacts went unassigned in Codex onboarding | Reproduction in a detached checkout. | none | [Bootstrap plan][plan2882], [progress][progress] and [RFC-0023][rfc23] |
| [2882-39](2882-39-codex-native.md) | 2882-39-capabilities | 2026-12-15 | Codex CLI trust, hooks, role delivery and worktree differences on two builds | Controlled trials with both Git object formats. | none | [RFC-0023][rfc23], [Codex evaluation][codex], [bootstrap plan][plan2882] |
| [2882-41](2882-41-deployment.md) | 2882-41 (credited to mission 2882 in the note) | 2026-12-15 | Measured generated files and removed-file controls | Two CLI builds. | none | [Bootstrap plan][plan2882], [progress][progress], [RFC-0023][rfc23], [Codex evaluation][codex], [matrix][matrix] and [Codex definition][definition] |
| [2882-54](2882-54-behaviour.md) | 2882-54-live | 2026-12-15 | Signed-in guide and skill comparisons | Thirty CLI trials in fifteen pairs. | none | [Bootstrap plan][plan2882], [RFC-0023][rfc23] |
| [2882-49](2882-49-codex-desktop.md) | 2882-49-desktop | 2026-12-15 | Desktop child context and CLI replication | Host and receiver checked separately. | none | [Bootstrap plan][plan2882] |
| [2882-52](2882-52-capabilities-and-roles.md) | 2882-52-access | 2026-12-15 | Advisory roles, test conditions and revocation | Exploratory. No permission changes. | none | [Bootstrap plan][plan2882] |
| [2882-90](2882-90-desktop-trials.md) | 2882-90-desktop-trials, 2882-93-desktop-evidence | 2026-12-15 | Desktop root guide effect and skill listing without a body receipt | 2882-93 checked all twelve summaries and both fixture changes. | none | [Matrix][matrix], [Codex definition][definition], [bootstrap plan][plan2882], [RFC-0023][rfc23], [progress][progress] |
| [2882-100](2882-100-reading-recovery.md) | 2882-100-reading-recovery | 2026-12-15 | Reading across compaction and child launch on four harnesses | Installed CLI and local adapter observations. Desktop hook effects pending. | Erratum v1.1 records the web access method for S3 and S5 through S7. | [RFC-0017](../../rfcs/0017-harness-engineering.md), [RFC-0023][rfc23] |
| [2882-107](2882-107-cli-recovery.md) | 2882-107-cli-recovery | 2026-12-16 | CLI recovery and installed hook inventory | Checked commands and marker pairs separately. Reading completion remains open. | none | [Bootstrap plan][plan2882], [progress][progress] |
| [2882-108](2882-108-desktop-recovery.md) | 2882-108-desktop-recovery | 2026-12-16 | Desktop startup, manual reading and compaction attempts | Supplied adapter events and observed Desktop actions differ. Automatic recovery remains unverified. | none | [Bootstrap plan][plan2882], [progress][progress] |
| [8326-21](8326-21-rfc-reviewer.md) | M8326-021, M8326-037 | 2026-12-22 | Contemporary RFC review practice from 20 real-browser sources (`S1`–`S20`), adversarial Keep/Drop/Replace critique of Draft PR `#417`, and subagent-orchestrating `rfc-reviewer` architecture | All 20 web URLs captured in headless Chrome (`playwright@1.65.1`, isolated profile); v2.0 adversarial critique verified against `S1`–`S20` and `P1`–`P24` | v2.0 supersedes v1.0 monolithic 6-pass and 6-code design | [RFC-0000](../../rfcs/0000-rfc-process.md), [RFC-0005][rfc5], [RFC-0015][rfc15], `D8326-016` |
| [2ffd-1](2ffd-1-rfc-frontmatter-adr-sdlc.md) | M2ffd-001-rfc-frontmatter-adr-sdlc (delegates M2ffe-001 to M2ffe-003) | 2026-12-27 | 61-source study of RFC YAML frontmatter, compact passive indexes (`rfc-summary.md` and `rfc-index.json`), MADR 4.0/ADR guardrails, requirements-as-code traceability (StrictDoc, Doorstop, Sphinx-Needs), and five-entity SDLC integration for `#424` and `#425` | Zero `websearch`/`webfetch` fallbacks; primary web pages read in OpenCode Chromium (`tools.rune.browser_*`), GitHub refs pinned via `gh api`, live local `markdownlint-cli2` and byte probes at `80595d0d`, independent level-1 spot-checks across all three tracks | none | [Decision log][decisions] (`D2ffd-001` to `D2ffd-005` adopting the single-arrow zero-CSV model, standalone `design-principles.md`, `<= 250`-char frontmatter `description` omitting `title:`/`decisions:`/`not_for:`, and `tools/governance/`), [plan #424][plan424], [progress][progress], [RFC-0040][rfc40] (with [0041][rfc41] and [0042][rfc42] for `#424`, `#425`) |
| [2f16-22](2f16-22-357-pr-dispositions.md) | Mde66-001-357-pr-dispositions (for M2f16-022-424-followups) | 2026-12-31 | One row per pull request numbered `#358` or `#384` to `#420` (27 pull requests; 11 numbers are issues): changes to governance records, defects, corrections to `#424`'s audit register and each record's disposition on `main` at `8d750e93` | no independent verifier; the author read every fact through `gh` and `git` and logged each command; doc-reviewed by Mde66-005-docrev-research-note, which spot-checked seven rows | none | `#424` (quarantine audit criterion) |
| [2f16-23](2f16-23-rfc-writer-experiment/2f16-23-rfc-writer-experiment.md) | M2f16-023-rfc-writer-improvement (recorded by M2f16-031-rfc-writer-experiment-research) | 2026-12-31 | RFC writer instruction replays: four arms on three round 1 reviews, twelve blind round 2 reviews (the 50 percent bar not met), 633 classified findings from the day's review loops, recommendations for writer, reviewer and process; test data in its `data/` directory | Mf698-001-verify-results recomputed every table cell from `data/` | none | `#475` |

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
| 2f16-22 | Author | Mde66-005-docrev-research-note |
| 2f16-23 | Mf698-001-verify-results | Mf698-002-docrev-note |

Mission 7141-18 added the first correction markers. Later markers came
with the decisions they cite or from leak check 7141-27, missions 7141-46,
7141-64, 7141-72, 7141-73, 7141-75-spike-amendments and 7141-78-results-arch,
and reviewers 4647-7, 4647-8 and f899-2-verify.

## Version history

v1.42 (2026-12-31, Mde66-001-357-pr-dispositions) indexes
[2f16-22](2f16-22-357-pr-dispositions.md) (one disposition per quarantined
`#357` pull request for `#424`) and moves v1.39 to
[version history](README-history.md) (D8326-007). See
[version history](#version-history).

v1.41 (2026-12-29, Mff61-004) removes retired `#357` CSV references and cleans
superseded, undefined and session-relative citations (`#424`, `P25`), moving
v1.38 to [version history](README-history.md) (D8326-007). See
[version history](#version-history).

See [version history](README-history.md) for v1.40 through v1.0.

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
[rfc19]: ../../rfcs/0019-harness-cursor-agent-cli.md
[rfc23]: ../../rfcs/0023-harness-codex.md
[rfc40]: ../../rfcs/0040-governance-lifecycle.md
[rfc41]: ../../rfcs/0041-github-issue-governance.md
[rfc42]: ../../rfcs/0042-hook-issue-preflight.md
[plan65]: ../plans/completed/226-65ce-work-plan.md
[plan2882]: ../plans/216-codex-bootstrap.md
[plan424]: ../plans/424-unified-governance-lifecycle.md
[codex]: ../engineering/tool-evaluations/codex.md
[definition]: ../../agents/harnesses/codex.json
[matrix]: ../engineering/harness-matrix.md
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
