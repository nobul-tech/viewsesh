# RFC YAML Frontmatter, Compact Indexes, and ADR/SDLC Integration

- Version: `v1.0` (2026-12-27)
- Mission: `M2ffd-001-rfc-frontmatter-adr-sdlc` (with verified level-2 research
  sub-missions `M2ffe-001-agentic-sdd-frontmatter`,
  `M2ffe-002-rfc-standards-metadata`, and `M2ffe-003-adr-sdlc-integration`)
- Target design scope: `#424` (`RFC-0040` five-entity lifecycle), `#425`
  (`RFC-0041` GitHub issue governance, `RFC-0042` `issue-preflight` hook),
  `RFC-0000`, `RFC-0005` (`REQ-HRN-258`–`260`), `RFC-0036` (`npm run rfc`),
  and five v0.0 development harnesses (`D8efc-004`)
- Verification & retrieval audit: Zero `websearch` calls; zero `webfetch`
  fallbacks. All primary web pages were read on `2026-12-27` in OpenCode's
  real Chromium browser (`tools.rune.browser_*`), all GitHub artifacts were
  inspected via `gh api` at pinned 40-character commit SHAs or release tags
  (`RFC-0021 REQ-DOC-004`), all repository metrics and `markdownlint-cli2`
  probes were executed locally against repository `HEAD`
  `80595d0d4ccb44f249c71266914e878b0e7cde845b30515e7fc0a0e15b70d2eb`, and
  independent spot-checks verified primary claims from each level-2 research
  track (`D2882-013`).

## 1. Executive Summary

1. **Direct answer on YAML frontmatter in RFCs for coding agents:** No major
   standards body or coding harness natively loads YAML frontmatter from
   engineering RFCs the way harnesses load `SKILL.md` (S1, S37, S38). Flagship
   Spec-Driven Development (SDD) tools — `Fission-AI/OpenSpec` (77.9k stars),
   `github/spec-kit` (157.3k stars; specs/plans), AWS Kiro specs, Google
   Conductor, and `spec-workflow-mcp` — keep core specification prose as plain
   Markdown and put machine metadata in sidecar YAML/JSON manifests (S10–S12,
   S18, S19). By contrast, **YAML frontmatter is the universal standard for
   capability/routing packages** (Agent Skills, path-scoped rules, subagents,
   authoring templates, and execution records) and is **actively emerging in
   2026 for machine-checked RFCs and AI-era ADRs** (Ethereum EIPs/ERCs, Ember
   RFCs, MADR 4.0.0 + `adr/madr#216`/`#217`, Decision Guardian, Mneme HQ,
   Backlog.md, BMAD-METHOD, Doorstop) (S1, S13, S14, S24, S31, S39, S44, S46,
   S50).
2. **Direct answer on shrinking `docs/engineering/rfc-summary.md`:** A live
   audit of viewsesh's 39 RFCs shows `docs/engineering/rfc-summary.md` is at
   **34,895 chars** (`34,927` bytes) of its **40,000-char cap** (`REQ-HRN-260`)
   — only **5,105 chars** of headroom before adding `RFC-0039`–`0042`
   (projected **38,474 chars** at 43 RFCs and **89,474 chars** at 100 RFCs)
   (S60). **78.1%** of the file is full multi-sentence `## Summary` paragraphs
   (`16,344` chars, 46.8%) plus 128 inline `## Unresolved questions` bullets
   (`10,904` chars, 31.2%) (S60). Dropping inline question bodies (retaining
   `Q:<n>` counts) and projecting a bounded `<= 140`-character synopsis shrinks
   `rfc-summary.md` by **66%–73%** (to **9.4–11.7 KB** at 39 RFCs,
   **10.4–12.9 KB** at 43 RFCs, and **24.1–30.1 KB** at 100 RFCs), staying
   well beneath `REQ-HRN-260`'s existing cap (`D8326-013`) while freeing ~24 KB
   of `read-in-full` budget across `session-commander`, `mission-commander`,
   `rfc-writer`, and `code-agent (rfcs)` (S60).
3. **Critical 2026 empirical warning on skill-like active triggering vs passive
   indexes:** Do **not** replace `rfc-summary.md` with skill-style active
   descriptions that rely on the model choosing to invoke a lookup. Vercel's
   January 2026 benchmark measured **56% non-invocation** for default Agent
   Skills (53% pass rate = no-docs baseline), whereas a **compressed 8 KB
   passive index** in `AGENTS.md` hit **100%** (S20). Simultaneously, Codex
   CLI `0.176.0` removed skill descriptions from default startup prompts to
   curb false triggers (S7), and Claude Code tightened its skill-listing budget
   to **1% of context** with LRU description eviction (S3). Keep
   `rfc-summary.md` as a **compact passive routing map** backed by
   `npm run rfc` (`RFC-0036`) and a deterministic `docs/engineering/rfc-index.json`.
4. **How mature ecosystems tie RFCs, ADRs, and SDLC together without shadow
   CSVs:** Every actively maintained requirements-as-code tool — StrictDoc,
   Doorstop, and Sphinx-Needs — plus Kubernetes KEP-617 and IETF RFC 7991
   converge on **single-direction canonical edges stored inline** plus a
   **mechanically derived bidirectional graph** (eliminating manual shadow CSVs
   and two-file sync bugs) (S25, S34, S49–S51). Modern ADR/SDLC guardrails
   (Decision Guardian, ADR Guard, Mneme HQ, Thoughtworks Vol. 35, Böckeler,
   OpenAI, Stripe) pair **typed lifecycle enums separated from supersession
   targets** with **deterministic CI/hook sensors** and **strict authority
   separation** (agents propose and check; merge never auto-accepts) (S44–S46,
   S52–S57).
5. **Viewsesh-specific engineering traps verified on disk:**
   - Adding a `title:` key to YAML frontmatter alongside `# RFC-NNNN: Title`
     (`REQ-HRN-259`) **immediately fails `markdownlint` `MD025`** under
     viewsesh's pinned `markdownlint-cli2 v0.24.2` and `.markdownlint-cli2.jsonc`,
     whereas omitting `title:` (Ember RFCs pattern) passes with **exit 0 and
     zero config changes** (verified empirically) (S31, S35, S60).
   - Moving `- Status:` to YAML frontmatter breaks `RFC_STATUS_DIFF_RE` in
     `tools/md-lint/src/pr-review-check.ts:36` (`REQ-GOV-025` mechanical
     exemption guard) unless updated alongside `sync.ts`, `trace.ts`, and
     `rfc-reader.ts` (S60).
   - Never adopt `gray-matter` (`4.0.3` enables raw `eval()` JavaScript
     frontmatter by default and pins EOL `js-yaml` `^3.13.1`, violating `P10`
     and `P13`) (S36). Harden viewsesh's existing zero-dependency TypeScript
     frontmatter parser (`sync.ts`) into a shared strict subset parser
     (Ethereum `eipw-preamble` + YAML 1.2 failsafe discipline) (S28, S35, S60).

---

## 2. Building on Viewsesh's Prior Stored Research

This investigation builds directly on six prior viewsesh research notes rather
than rediscovering their verified conclusions (`D2882-013`):

| Prior viewsesh note | Already established (reused, not duplicated) | Open gap addressed by this mission |
| --- | --- | --- |
| `7141-7`, `7141-9` (2026-12-08) (S61) | `AGENTS.md` as a ~100-line map (OpenAI); progressive context disclosure (Thoughtworks Adopt); Spec Kit layout rejected in favor of RFC-lite + `docs/decisions.md` (`V-26`); frozen spec-first RFCs vs spec-anchored requirement register (`7141-9 #14`); AI-driven doc sprawl (`7141-9 #15`); Beads rejected (`7141-9 #29`). | Exact frontmatter schemas across 2026 SDD tools (OpenSpec, Spec Kit, Kiro, BMAD, Tessl, GSD, Spec Kitty, Conductor) and how they build progressive-disclosure indexes. |
| `7141-8` (2026-12-08) (S61) | Gloaguen et al. (`arXiv:2602.11988`) context files add >20% inference cost without general lift; Nayebi et al. (`arXiv:2611.20195`) explicit obligations cut failures 47.2%; Agarwal et al. (`arXiv:2608.25202`) spec drift checks must run continuously. | Late-2026 staleness/consistency papers (`arXiv:2611.09802`, `arXiv:2611.02383`, INLG 2026 `ADR-Control`, AgentLint 4,533-repo audit) quantifying metadata decay and structured-ADR adherence. |
| `7141-71` & `agentic-resources.md` (2026-12-09) (S61) | Vercel 56% skill non-invocation; Yang et al. (`arXiv:2607.26819`) rare proactive retrieval; Stripe path-scoped rules; YAML frontmatter on viewsesh `agents/rules/*.md` and `agents/profiles/*.md`. | Late-2026 harness shifts: OpenCode (`anomalyco/opencode` `skill-file.ts` & `instruction-discovery.ts`), Codex CLI `0.176.0` dropping default skill descriptions, Claude Code 1% LRU cap, Kiro `inclusion: auto`. |
| `65ce-14` (2026-12-13) (S61) | Noted `kep.yaml`, Nygard ADRs, MADR `More Information`, PEP 12; designed `RFC-0021` `REQ-DOC-001`–`012` sources standard (`## Sources`, `S<n>`, commit-SHA pinning, offline relative link checks). | Deep primary-source audit of *why* Kubernetes migrated to `kep.yaml` (KEP-617 / PR #1545), how Ethereum `eipw` avoids full YAML parsing, how Ember avoids `MD025`, and how `peps.json` compiles 750 PEPs. |
| `65ce-15` (2026-12-13) (S61) | Rejected MADR one-file-per-decision layout in favor of `docs/decisions.md` single table (`§6.6`); noted Backlog.md frontmatter and PEP 0 index; selected GitHub issues + milestones (`D65ce-045`). | Deep inspection of MADR 4.0.0 YAML frontmatter & `madrlint`, Log4brains/Backstage/Structurizr parser limits, 2026 PR/AI ADR guardrails (Decision Guardian, ADR Guard, Mneme HQ), and StrictDoc/Doorstop/Sphinx-Needs single-direction graphs. |
| `8326-21` (2026-12-22) (S61) | Surveyed Oxide RFD 1, Rust RFCs, Google Design Docs, DACI, Henderson ADR repo (`ADR Guard`, fitness functions), and IETF `DISCUSS` criteria for `rfc-reviewer` (`D8326-016`). | Exact viewsesh repo byte/parser impact of RFC YAML frontmatter (`sync.ts`, `rfc-reader.ts`, `trace.ts`, `pr-review-check.ts`, `markdownlint-cli2`) and end-to-end five-entity SDLC integration for `#424`/`#425`. |

---

## 3. Viewsesh Baseline: Exact Measurements and Parser Impact

Direct programmatic inspection of `HEAD` (`80595d0d...`) establishes the exact
engineering baseline before choosing any metadata or summary redesign (S60):

### 3.1 `docs/engineering/rfc-summary.md` Byte Breakdown (39 RFCs)

| Component of `docs/engineering/rfc-summary.md` | Current chars | Share | Notes |
| --- | ---: | ---: | --- |
| Full `## Summary` first paragraphs (39 RFCs) | 16,344 | 46.8% | Averages 419 chars/RFC; RFC-0013 is 879 chars, RFC-0008 is 857 chars |
| Inline `## Unresolved questions` bullets (128 bullets) | 10,904 | 31.2% | Up to 8 bullets × 160 chars/RFC; RFC-0019 questions alone take 1,120 chars |
| Metadata line (`Status; ver; chars; Q; REQ; Out; In`) | 5,797 | 16.6% | `Out:`/`In:` graph = 2,548 chars; `REQ-*` ranges = 1,583 chars |
| `## RFC-NNNN: Title` headings | 1,438 | 4.1% | 39 headings |
| File header + blank separators | 412 | 1.2% | Generated comment + `# RFC summary` + spacing |
| **Total (`REQ-HRN-260` cap = 40,000 chars)** | **34,895** | **100%** | **Only 5,105 chars headroom; 34,927 UTF-8 bytes; avg 895 chars/RFC** |

**Scaling projections (verified locally via `measure-rfcs.mjs`, S60):**

| Format | 39 RFCs (today) | Avg / RFC | 43 RFCs (`+0039`–`0042`) | 100 RFCs | Fits 40 KB cap at 100 RFCs? |
| --- | ---: | ---: | ---: | ---: | --- |
| **Current format** (full Summary + <=8 Q bullets + Out/In) | 34,895 | 895 | 38,474 (96% full) | 89,474 | **No** (2.24× over cap) |
| **Compact card** (no Q bullets, `Q:<n>`, Out/In, `<=140c` 1-sent desc) | 11,734 | 301 | 12,937 (32% full) | 30,087 | **Yes** (~9.9 KB spare) |
| **Skill-style table** (`RFC \| Status \| Ver \| Size \| Q \| Reqs \| <=140c Desc`) | 9,412 | 241 | 10,377 (26% full) | 24,133 | **Yes** (~15.9 KB spare) |
| **Minimal routing table** (`RFC \| Status \| Reqs \| Title + <=140c Desc`) | 8,358 | 214 | 9,215 (23% full) | 21,431 | **Yes** (~18.6 KB spare) |

**Downstream context-profile impact (`docs/engineering/context-profiles.md`, S60):**
Four `read-in-full` profiles load `docs/engineering/rfc-summary.md` on every
run: `session-commander` (360,724 / 405,000 chars; 44.3 KB room),
`mission-commander` (317,335 / 450,000), `rfc-writer` (566,748 / 600,000 on
RFC-0008; only **33.3 KB** room), and `code-agent (rfcs)` (328,991 / 360,000;
only **31.0 KB** room). Compacting `rfc-summary.md` immediately frees
**~23–25 KB** across all four profiles. Simultaneously, `docs/decisions.md`
alone now consumes **224,493 chars** (62% of `session-commander`'s entire read
set) — showing that decision-log progressive disclosure is equally urgent in
`#424` (`RFC-0040`).

### 3.2 Live Repository Header & Linter Audit

- **Current `rfcs/` inventory (39 files, `2,071,125` bytes total; 106 companion
  supplements under `docs/engineering/rfcs/`):** 17 `Accepted`, 22 `Proposed`,
  0 populated `- Supersedes:` / `- Superseded by:`, 31 RFCs with multi-line
  wrapped `- Authors:` continuations, 0 non-standard `Versions:` headings (S60).
- **Three-place metadata duplication today:** RFC `Status` is maintained
  manually in both `rfcs/NNNN-*.md` and `rfcs/README.md` (lines 23–63) and
  re-projected into both `docs/engineering/rfc-summary.md` and
  `docs/traceability.md` (S60).
- **Empirical `markdownlint-cli2 v0.24.2` (`markdownlint v0.42.2`) probes
  against viewsesh's exact `.markdownlint-cli2.jsonc` (S60):**
  - Frontmatter **without `title:`** + `# RFC-0099: ...` H1 -> **exit 0, 0
    issues** (zero `.markdownlint-cli2.jsonc` edits needed!).
  - Frontmatter **with `title:`** + `# RFC-0099: ...` H1 -> **exit 1,
    `MD025/single-title/single-h1` error** (because `MD025` defaults
    `front_matter_title: ^\s*title\s*[:=]`, S35, S60).
  - Frontmatter **with `title:`** and no `# H1` -> exit 0, but loses GitHub
    Markdown H1 page heading and breaks `REQ-HRN-259`.
- **Exact repository parser impact map (every file touching RFC headers, S60):**

| File & lines | Current assumption | Impact if RFCs add YAML frontmatter |
| --- | --- | --- |
| `tools/agent-sync/src/sync.ts:222–333, 871–938, 1130` | Already has zero-dep `parseFrontmatter()` & `stripFrontmatterAndCodeBlocks()`, but `generateRfcSummary()` checks `lines[0]` for `# RFC-NNNN:` and `^- Status:` (also line 1130 for `REQ-HRN-069`). | Low: reuse hardened shared frontmatter parser, find first `# RFC-NNNN:` after frontmatter, emit compact `rfc-summary.md` + `rfc-index.json`. |
| `tools/trace/src/rfc-reader.ts:240–330` | `compactHeader()` expects `lines[0]` `# RFC-NNNN:` followed by `- Status:`, `- Created:`, `- Authors:`; otherwise triggers `REQ-RDR-003` full-file fallback. `summaryOffset()` scans raw lines to `## Summary`. | Medium: update `compactHeader()` & `summaryOffset()` to skip/render YAML frontmatter cleanly; also align `PERMANENT_ID_RE:90` (`TP-` -> `TC-` per `RFC-0000` `REQ-GOV-018`). |
| `tools/trace/src/trace.ts:243–294` | `parseRfcs()` scans raw lines for H1 (`#`) and `^- Status:`; does not skip frontmatter. | Low: ~15 lines to parse `status:` from frontmatter and skip fence before table scanning (automatically covers `tools/features/src/features-check.ts`). |
| `tools/md-lint/src/pr-review-check.ts:36, 403–407` | **High-risk catch:** `RFC_STATUS_DIFF_RE = /^[+-]\s*-\s*Status:/;` guards `REQ-GOV-025` mechanical exemptions. | **Critical:** would silently miss YAML `status:` changes unless updated to check frontmatter `status:` (and normative frontmatter keys) in git diffs. |
| `tools/md-lint/src/dupes.ts:84–91` & `instructions.ts:145–152` | Both **already skip leading `--- ... ---` YAML frontmatter**. | Zero breakage. |
| `tools/repo-check/src/threat-table.ts:99–116` | Scans pipe tables only. | Zero breakage (defensively skip frontmatter). |

---

## 4. Findings: Agentic Development, Skills, and SDD Frontmatter (Track A)

### 4.1 Agent Skills Open Standard and All Five Viewsesh v0.0 Harnesses

The Agent Skills open standard (`agentskills.io`, Linux Foundation Projects)
formalized three-tier progressive disclosure: (1) startup catalog of `name` +
`description` (~50–100 tokens/skill) escaped into `<available_skills>`,
(2) `SKILL.md` body on activation (<500 lines / <5,000 tokens), and
(3) supporting files on demand (S1, S2). `skills-ref/validator.py` strictly
whitelists 6 keys (`name`, `description`, `license`, `compatibility`,
`metadata`, `allowed-tools`), whereas the client guide recommends lenient
runtime recovery for unquoted colons (S1, S2).

However, inspecting all five viewsesh v0.0 harnesses (`D8efc-004`) plus GitHub
Copilot reveals **two critical realities** (S3–S9):

1. **Scoped-rule frontmatter dialects are mutually incompatible:** Claude Code
   reads only `paths:` (silently ignoring all other keys; malformed YAML loads
   unconditionally as always-on) (S3, S4); Cursor `.mdc` uses `globs:` +
   `alwaysApply:` + `description:` (while terminal CLI diverges from Agents
   Window) (S5); Antigravity requires `trigger:` + string `globs:` (crashes on
   YAML sequences; `agy 1.5.28` parsed `trigger: glob` without injecting) (S6);
   GitHub Copilot uses `applyTo:` + `excludeAgent:` (S9); OpenCode and Codex
   use **frontmatter-free `AGENTS.md`** (OpenCode's `instruction-discovery.ts`
   performs lazy downward directory discovery with live unified diff updates,
   while `.opencode/agents/*.md` uses YAML frontmatter and `skill-file.ts`
   derives case-sensitive skill IDs from file paths and pins MCP skills via
   `@sha256:`) (S7, S8). **Implication:** Never design RFC YAML frontmatter to
   be parsed directly by native harness rule loaders.
2. **2026 harnesses are actively shrinking always-loaded descriptions:**
   - **Codex CLI `0.176.0`** stopped injecting skill descriptions by default
     (sending names and locations only; 2% context / 8,000-char fallback) to
     shorten prompts and eliminate false triggers (S7).
   - **Claude Code** caps total skill listings at **1% of context** (LRU
     description eviction), caps `description` + `when_to_use` at **1,536
     chars**, adds `skillOverrides: name-only`, and strips `<`/`>` tags in
     descriptions against XML prompt spoofing (`v2.1.228+`) (S3).

### 4.2 Spec-Driven Development (SDD) & Git-Native Artifact Tools

Direct commit-pinned inspection of 11 prominent SDD tools shows **YAML
frontmatter is NOT standard in core specification prose**, while **structured
frontmatter and sidecar manifests dominate templates, tasks, and indexes**:

| Project (stars) | YAML FM in core specs? | Metadata & index pattern | Standout lesson for viewsesh |
| --- | --- | --- | --- |
| **OpenSpec** (77.9k) (S10) | **No** (plain MD + RFC 2119 + delta headings) | Sidecar `.openspec.yaml` + `schema.yaml` DAG (`requires`/`tracks`); `openspec status` | `openspec schema validate` silently ignores misspelled YAML keys (`instrution`) -> always enforce closed key allowlists. |
| **GitHub Spec Kit** (157.3k) (S11) | **No** (`spec-template.md`, `plan-template.md` use `**Status**:`) | Rich YAML FM in `templates/commands/*.md` (`handoffs`, `scripts`); vestigial `description:` in `tasks-template.md`; `.specify/feature.json` | Separate workflow-command frontmatter from spec prose; avoid half-migrated vestigial keys. |
| **AWS Kiro** (S12) | **No** for specs (EARS MD); **Yes** for steering | `.kiro/steering/*.md` added `inclusion: auto` (`name` + `description`, converging with skills) alongside `always`/`fileMatch`/`manual`; `#[[file:path:start-end]]` live slices; Powers moved to `plugin.json` | Confirms convergence on `name`/`description` for passive/auto routing + line-ranged live pointers (`npm run rfc --range`/`--section`), while keeping specs lean EARS. |
| **BMAD-METHOD** (57.4k) (S13) | **Yes** (PRDs, arch docs, stories, templates) | 20+ template keys incl. **`not_for`** (negative scope!), `extends`, `facilitation_order`, `lint`; **`list_templates.py --brief`** projects compact JSON | **`not_for`** negative-scope metadata prevents agent mis-selection; CLI `--brief` gives bounded discovery views on demand. |
| **Backlog.md** (7.9k) (S14) | **Yes** (tasks, ADRs, docs, milestones) | 23+ task keys; ADRs carry `id`, `title`, `date`, `status`, `superseded_by`, `source_question`; **`parseTaskSummary()` (`bodyDeferred: true`)** | Production parser revealed `gray-matter` 4.x mutable-cache corruption, YAML 1.1 `Date` coercion shifting deadlines, unquoted `@user` crashes, and round-trip AST/key loss. |
| **Tessl** (S15) | **Pivoted away** from `tile.json` `docs:`/`describes:` | `.tessl-plugin/plugin.json` + `SKILL.md` typed JSON Schema **`schemas.inputs`/`schemas.output`** | Market retreat from heavy standalone spec-as-source manifests toward lightweight plugins + fail-fast schema validation. |
| **GSD** (`get-shit-done`, 64.0k) (S16) | **Yes** (`PLAN.md`, `SUMMARY.md`, `VERIFICATION.md`) | `frontmatter.cjs` validates 3 schemas (`wave`, `depends_on`, `files_modified`, `must_haves`); `plan-scan.cjs` reads FM without bodies | Subtle YAML indentation bug parsed `must_haves` to 0 items, silently degrading deterministic checks to LLM guesswork -> fail closed on parse errors! |
| **Spec Kitty** (1.8k) (S17) | **Hybrid** (docs & strict WP prompts have FM; mission specs use `wps.yaml`) | JSON-Schema `wps.yaml` replaced prose-parsed `tasks.md`; CI-generated **`docs-retrieval-index.yaml`** (658 KB, `abstract` + `anchors[]`) regenerated **post-merge by bot PR** | (1) Scraping graphs from Markdown prose broke on minor edits; (2) PR-level regeneration of a central index caused constant merge conflicts -> post-merge bot regen pattern; (3) unconstrained anchor index exploded to 658 KB. |
| **Agent OS** (5.7k) (S18) | **No** (plain MD standards) | Single centralized `agent-os/standards/index.yml` (`folder -> file -> 1-line description`); `/inject-standards` reads index first | Clean alternative when files stay frontmatter-free, but requires manual sync confirmation. |
| **Conductor / `spec-workflow-mcp`** (S18, S19) | **No** (plain MD + `metadata.json` or MCP tools) | Markdown link tree (`conductor/index.md` -> `tracks.md`) or MCP `spec-status` | Pure filesystem/MCP status without frontmatter overhead. |
| **MDA Open Spec** / **Context7** / **`/llms.txt` v2.1** (S19) | MDA: `.mda` source compiled to 4 harness formats; `/llms.txt`: generated from frontmatter | MDA adds `integrity.digest` + signatures; Context7 does 2-step MCP retrieval; `/llms.txt` gives H2 + `[title](url): summary` | `/llms.txt` is widely auto-generated from page frontmatter for passive discovery (adopted by Anthropic, OpenAI, Kiro, Tessl, Agent Skills). |

### 4.3 Empirical Benchmarks on Progressive Disclosure and Staleness (2026)

- **Passive index beats active skill lookup (Vercel, Jan 2026, S20):** On
  Next.js 16 APIs absent from model training data, default Agent Skills went
  uninvoked **56%** of the time (53% pass rate = no docs); explicit prompt
  nudges hit 79% but proved phrasing-fragile; a **compressed 8 KB passive docs
  index** (down from 40 KB) in `AGENTS.md` reached **100%**.
- **Unhelpful overviews cost >20% (ETH Zurich, `arXiv:2602.11988` v3, S21):**
  Broad repository context files increased inference cost by **>20%** without
  improving general task success; targeted non-standard rules worked.
- **Agents obey stale metadata and never fix it (Mehtiyev et al.,
  `arXiv:2611.09802`, Nov 2026, S22):** Across 732 real trajectories, agents
  obeyed stale commands/paths (+33% tool calls on a stale test command) and
  **0%** repaired the stale instruction file.
- **Multi-format drift & silent truncation (Shanto et al., `arXiv:2611.02383`
  v2; AgentLint, S23):** Across 1,000 repos, **42.2%** maintain multiple
  instruction formats, **16.1%** of matched sections diverge, and **40.4%**
  are write-once abandoned. AgentLint found **37 of 4,533** public repos
  silently truncating past Claude Code's 40,000-char limit.

---

## 5. Findings: Machine-Readable RFC Metadata in Standards Ecosystems (Track B)

Inspecting 11 mature RFC and standards ecosystems reveals *why* specific
metadata architectures succeed or collapse at 50–1,700+ proposals:

### 5.1 Comparative Architecture Matrix

| Ecosystem (scale) | Layout & Metadata Encoding | Supersession & Dependency Model | Validation & Index Compilation |
| --- | --- | --- | --- |
| **Kubernetes KEPs** (687 `kep.yaml`) (S24–S27) | Per-KEP dir `keps/<sig>/NNNN-slug/{README.md, kep.yaml}` (**sidecar YAML**) | `replaces` (outgoing list); **`superseded-by` deleted in KEP-617** (never set); `see-also` | Go `yaml.v3` `KnownFields(true)` + `validator/v10` (`stage: stable` iff `implemented`); `kepctl query` on demand |
| **Ethereum EIPs / ERCs** (1,698 files) (S28–S30) | Flat `EIPS/eip-N.md` (**inline `---` flat RFC-822 preamble**, YAML-compatible) | `requires` integer list with **cross-file status monotonicity** (`requires_status.rs`) | Rust `eipw-preamble` (`line.splitn(2, ':')`, **no YAML parser**); bans `:` in `title` (2–44c) & `description` (2–140c); `[[modifiers]]` downgrade frozen `Stagnant`/`Withdrawn` to warnings; Jekyll compiles catalog |
| **Python PEPs** (750 files) (S32, S33) | Flat `peps/pep-NNNN.rst` (**un-fenced RFC-2822 headers**) | `Replaces`, `Superseded-By`, `Requires` (in-dev only); manual editor gating | Python stdlib `email.parser.HeaderParser` + `check-peps.py`; compiles `PEP 0` + **`api/peps.json` (435.7 KB, ~581 B/PEP)** |
| **Ember RFCs** (272 files) (S31) | Flat `text/NNNN-slug.md` (**inline YAML frontmatter omitting `title`**) | Stage-dependent schemas (`stages/*.md` dynamic enums); `prs` map | `@github-docs/frontmatter` + `frontmatter-linter.mjs`; extracts `# H1` title from AST -> CI compiles `rfc-data.json` |
| **Oxide RFDs** (hundreds) (S33) | Per-RFD dir `rfd/NNNN/README.adoc` (**AsciiDoc attributes** `:state:`, `:authors:`, `:discussion:`, `:labels:`) | 6-state machine (`prediscussion`..`committed`/`abandoned`) | Rust `rfd-processor` regex attribute parser + webhook/15-min auto-reconciler; updates `README` table & `.helpers/rfd.csv` |
| **Swift Evolution** (575 proposals) (S33) | Flat `proposals/NNNN-slug.md` (**Markdown bullets** `* Field: value`) | `* Previous Proposal:`, 50-word `## Summary of changes` cap | **12 CommonMark AST extractors + 300+ lines of status regexes** (`StatusExtractor.swift`) -> `evolution.json` (867.2 KB, ~1.5 KB/proposal) |
| **Rust RFCs / OTEPs / Django DEPs** (S33) | Flat MD bullets (Rust: no status/CI), unstructured MD (OTEPs: intent only), or status folders (DEPs: breaks URLs on transition) | External PR tracking (Rust/OTEP) or folder moves (DEP) | Minimal/none; Rust mdBook `SUMMARY.md` built from filenames only |
| **IETF RFC 7991** (9,000+ RFCs) (S34) | Canonical `xml2rfc` v3 XML attributes | Forward `obsoletes` (full) & `updates` (partial); reverse `obsoleted-by`/`updated-by` **derived in index** | `xml2rfc` prep validator; bulk `rfcs-json-only` metadata archive |
| **Astro / Docusaurus / Obsidian** (S35) | Inline YAML frontmatter | Astro Zod 4 `content.config.ts`; Docusaurus central `tags.yml` (`onInlineTags: 'throw'`); Obsidian flat properties only (no nesting) | Build-time typed schema checks; Starlight explicitly warns on YAML `Date` coercion; Obsidian warns to quote `"[[links]]"` |

### 5.2 Four Decisive Lessons from RFC Standards Ecosystems

1. **Why Kubernetes moved to `kep.yaml` — and why viewsesh should NOT:**
   KEP-617 / PR `#1545` (`2020-03-17`, following `kubernetes/community#4000`)
   split `kep.yaml` out of `README.md` *jointly* with moving KEPs into per-KEP
   directories (`keps/<sig>/NNNN-slug/`) to house diagrams, PRR approvals, and
   high-churn Release Team fields (`stage`, `latest-milestone`,
   `feature-gates`, `metrics`), while fixing a broken delimiter splitter
   (`strings.Contains(line, "---")` in `api/proposal.go`) and `grep` noise
   (S24–S26). In viewsesh's flat `rfcs/NNNN-slug.md` layout (where supplements
   already live in `docs/engineering/rfcs/`), sidecar `.yaml` files would
   double top-level file count and invite rename/orphan drift with zero
   directory-encapsulation payoff.
2. **Ethereum `eipw-preamble` + Ember `no-title-duplication` is the optimal
   flat-file Markdown hybrid:**
   - **Zero `MD025` / title drift (Ember, S31, S35):** Omit `title:` from
     frontmatter; keep `# RFC-NNNN: Title` as the single title below `---`.
   - **Zero full-YAML footguns (Ethereum `eipw`, S28–S30):** Keep frontmatter
     valid YAML 1.2 for interoperability, but validate it with a tiny,
     zero-dependency strict parser (anchored `^---\r?\n`, flat keys + simple
     lists, closed key allowlist, duplicate-key rejection, explicit string
     typing for dates/versions, no anchors/aliases/`eval()`).
   - **Cross-file maturity & historical modifiers (`eipw`, S29, S30):** Check
     cross-RFC dependency health in CI and support status-scoped severity
     modifiers so tightening rules on `Proposed`/`Accepted` RFCs never breaks
     frozen `Rejected`/`Superseded` archives.
3. **Markdown bullets carry a steep scraping tax (Swift Evolution, S33):**
   Because `- Field:` bullets encourage inline bolding, links, wrapping at 80
   columns (`MD013`), and parenthetical notes (already visible in viewsesh's
   `- Status: Accepted (2026-12-08, D7141-076)` and 31 multi-line `- Authors:`
   headers, S60), adding richer relations (`decisions`, `requires`,
   `supersedes`) as bullets forces Swift-style AST/regex complexity.
4. **Compiled JSON indexes are the universal machine-discovery layer:** Python
   `peps.json` (~581 B/PEP), Ember `rfc-data.json`, Swift `evolution.json`,
   and IETF `rfcs-json-only` prove that generating a deterministic JSON index
   alongside a compact human/agent Markdown view scales effortlessly to
   hundreds of specs without bloating always-loaded prose (S31–S34).

### 5.3 Verified YAML Frontmatter Failure Modes to Engineer Out

Across Track A and Track B, ten failure modes are documented in real codebases:

1. **YAML 1.1 implicit typing ("The Norway Problem")** — `NO`/`yes`/`off` ->
   boolean, `9.3` -> float, `Null` -> `None`, sexagesimal integers (S36).
2. **Silent ISO-date coercion** — `js-yaml` v3 / `gray-matter` / Astro turn
   unquoted `2026-12-27` into JS `Date` objects, shifting UTC dates (S14, S35).
3. **`gray-matter` 4.0.3 RCE & cache corruption** — raw `eval()` enabled by
   default on `---js` fences (`lib/engines.js:43`), EOL `js-yaml ^3.13.1`, and
   mutable global cache returning shared objects (S14, S36).
4. **Unquoted YAML indicators (`:`, `[`, `{`, `#`, `*`, `@`)** — unquoted
   colon-space sequences in descriptions or `@user` handles / `**/*.ts` globs
   break YAML (S2, S14, S23, S30, S35).
5. **`markdownlint` `MD025` / `MD041` collision** — `title:` in frontmatter
   plus `# H1` immediately fails `MD025` under default config (S35, S60).
6. **Fragile `---` delimiter splitting & CRLF mismatches** — substring matching
   hits horizontal rules (`api/proposal.go`), while LF-only regexes fail on
   Windows CRLF (`eipw-preamble`) (S26, S28).
7. **Silent fail-open parsing** — malformed YAML causes Claude Code rules to
   load unconditionally (S4) and GSD `must_haves` to parse empty (S16).
8. **Metadata-body drift & field rot** — Kubernetes `community#4000` (13/133
   `implemented`, 0 uses of 4 statuses, dead `editor`/`superseded-by` fields)
   (S25, S26) and `arXiv:2611.09802` (agents follow stale metadata, 0% repair)
   (S22).
9. **Historical CI retro-breakage** — adding mandatory keys breaks archived
   proposals unless status modifiers downgrade archived statuses (S30).
10. **Central generated-index merge conflicts** — concurrent multi-agent PRs
    regenerating one shared index collide on every merge (Spec Kitty, S17).

---

## 6. Findings: ADR Ecosystems and End-to-End Agentic SDLC Integration (Track C)

### 6.1 MADR 4.0.0 YAML Frontmatter and ADR Ecosystem Reality Check

- **Why MADR adopted YAML frontmatter (`ADR-0013`, `ADR-0008`, S39, S40):**
  MADR 3.0.0/4.0.0 (`4.0.0` released `2024-09-17`) moved `status`, `date`,
  `decision-makers`, `consulted`, and `informed` out of Markdown bullet lists
  into optional YAML frontmatter to shorten bodies and enable standard YAML
  parsing. MADR's own `ADR-0013` candidly warned that YAML frontmatter creates
  an *illusion of strictness* if values stay free-text (S40).
- **The exact gaps MADR 4.0.0 left open (verified in 2026 issues & `madrlint`,
  S39–S42):** MADR 4.0.0 still overloads `status` with prose
  (`status: "superseded by ADR-0123"`, even shipping an unclosed brace in tag
  `4.0.0`) and leaves inter-ADR links in body prose (`ADR-0009`), prompting
  open 2026 issues `adr/madr#216` (structured YAML `links`), `#217`
  (LLM-friendly frontmatter citing Agent Skills), and `#228` (lowercase vs
  Title Case `status` conflict) (S39, S41). Even the actively maintained
  official linter `adr/madrlint` (Dec 2026, rules `MADR01`–`MADR44`) checks
  YAML syntax (`MADR21`) and numbering uniqueness (`MADR43`), with **zero**
  checks on status enums or supersession targets (S42).
- **Legacy & catalog ADR tools lag behind (S43):** `adr-tools` (stalled 2020;
  baked-in `Superceded` typo, mutates both files), `adr-log` (unmaintained
  since 2022), and **Log4brains** (stalled Dec 2024; verified in
  `MarkdownBody.ts` to scrape MADR 2.x `<ul>` bullets via Cheerio with **zero**
  YAML frontmatter parsing and requiring full `fetch-depth: 0` git history).
  **Backstage ADR** parses MADR 3.x YAML frontmatter via `js-yaml` for
  `status`/`date` only (attaching ADRs via `catalog-info.yaml`
  `backstage.io/adr-location`, zero supersession graph) (S43). **Structurizr**
  (`structurizr/structurizr`, unified 2026 repo) binds `!adrs` to C4 model
  nodes using a line-prefix scanner rather than a real YAML parser (S43).
- **2026 PR-gate & AI-agent ADR tools show what actually works (S44–S48):**
  - **Decision Guardian (`DecispherHQ/decision-guardian`, S44):** Adds `files:`
    globs to MADR YAML frontmatter so CI posts only the decisions governing the
    paths touched in a PR diff.
  - **ADR Guard (`chohan-sarmad-ali/delivery-gates`, S45):** Codifies three
    sharp CI laws in its own ADRs (`0002`–`0004`): (1) block only on
    deterministic checks (keep LLM review advisory); (2) make waivers
    first-class and mandatory-reasoned (`ADR-Exempt: <reason>`, blank fails);
    (3) keep external HTTP link checks out of blocking PR CI and compare ADR
    numbers as integers (`007 == 0007`) to prevent branch-merge duplicates.
  - **Mneme HQ (`MnemeHQ/mneme`, S46):** Defines the three-rung agent ladder
    (*Ignored* -> *In-context advisory* -> *Enforced*) and freezes its MCP
    surface (`ADR-027`) to 6 read/propose tools so agents **never** accept,
    supersede, or activate governance enforcement unilaterally.
  - **Actual AI (`2026-06-23`, S47) & `ADR-Control` (INLG 2026, S48):** Actual
    AI treats path-scoped imperative ADRs (`applies_to`, `## Verify`) as
    canonical sources compiled into harness rules. `ADR-Control` (Pham & Phan,
    ACL Anthology) measured higher violation-detection F1 for structured ADRs
    (`0.746 ± 0.145`) vs raw ADR prose (`0.675 ± 0.194`) on a 5-task single-repo
    pilot — supporting structured metadata while confirming prose/context alone
    leaves ~25% error without deterministic enforcement.

### 6.2 Requirements-as-Code Traceability: Zero Shadow CSVs

Three actively maintained requirements-as-code systems (all updated December
2026) solve multi-entity traceability cleanly without parallel hand-edited
CSVs (S49–S51):

| Tool (Dec 2026) | Canonical format | Link direction & inverse | Drift / CI validation | Agent / machine outputs |
| --- | --- | --- | --- | --- |
| **StrictDoc** (`0.33.1`, S49) | `.sdoc` + 2026 `*.gra.md` Markdown grammar | **One-way `Parent` links** (`Child` discouraged); grammar defines `REVERSE_ROLE` once | `SDocValidator` checks grammar, UIDs, allowed roles, source-file links | HTML traceability matrices, ReqIF, stable `MID` vs human `UID` |
| **Doorstop** (`v3.2`, S50) | YAML or Markdown + YAML FM (`itemformat: markdown`) | **One-way upward `links`** (`child -> parent`); `ItemValidator` computes `CHECK_CHILD_LINKS` | **SHA-256 parent fingerprints** flag **`suspect links`** when upstream text mutates; checks inactive/unknown targets | Tree validation CLI, HTML/MD/CSV publishing |
| **Sphinx-Needs** (Dec 2026, S51) | Inline directives + `ubproject.toml` | **One-way typed `needs_links`** auto-generating `<option>_back` | `allow_dead_links: false`; `needs_warnings` declarative CI predicates | Stdlib-only `ub-needs-exchange` `needs.json` contract, `sphinx-codelinks`, **`sphinx-ai-index`** (`ai_docs_index.json`) |

**Unanimous architectural principle:** Store every cross-entity relationship
in **one canonical direction** inline at the lower-level / referencing source,
derive the bidirectional graph mechanically into a JSON exchange index, and
enforce completeness and active-standing predicates in CI.

### 6.3 2025–2026 Agentic SDLC Convergence

Across OpenAI Harness Engineering (`2026-02-11`, S54), Thoughtworks Radar
Vol. 35 (`2026-11-04`, S53), Birgitta Böckeler (`2026-04-02`, S52), Stripe
Minions (`2026-02-09`/`19`, S56), Anthropic (`2025-09-29`/`11-26`, S55),
Factory (`2026-01-20`/`10-29`, S57), Spotify / AWS / UK Gov DSIT (`2025-11-04`)
/ Aridane Martin (`2026-08-09`) (S58, S59):

- **Clear artifact separation:** Principles (`core-beliefs.md` /
  `design-principles.md`) = enduring invariants; RFCs = proposed architecture &
  testable requirements; ADRs (`docs/decisions.md`) = settled choices +
  rationale + dead ends; Issues/Plans/`features.json` = mutable work & proof
  state; PRs = short-lived verified change units (S54, S55, S58, S59).
- **Guides vs Sensors × Computational vs Inferential (Böckeler, S52; Stripe
  Blueprints, S56):** Pair compact feedforward guides (path-scoped rules synced
  across harnesses) with deterministic feedback sensors whose error messages
  embed remediation instructions (`OpenAI`, `D40ff-008`), plus advisory
  inferential reviews (*Semantic review of AI-edited prose*, Thoughtworks Vol.
  35 Assess, S53) and recurring doc-gardening/pruning (*Feedback flywheel*,
  *Agent instruction bloat* Caution, S53, S54).
- **Avoid overloading git/CI as a high-frequency coordination bus**
  (*An Accidental Blackboard*, martinfowler.com, `2026-09-02`, S52).

---

## 7. Concrete Adapt & Adopt Proposals for Viewsesh (`#424`, `#425`, `RFC-0040`–`0042`)

The recommendations below are structured in **four decoupled, composable
layers** so the commander can adopt them incrementally or together without
breaking existing `v0.0` guarantees (`D8326-003`, `D8326-013`, `D8efc-001`,
`D8efc-003`, `D8efc-004`).

### 7.1 Proposal 1: Compact `rfc-summary.md` + Derived `rfc-index.json`

**Design:**
Keep `docs/engineering/rfc-summary.md` as a **passive routing index** (never an
active skill trigger, per Vercel's 100%-vs-53% evidence, S20), but shrink its
per-RFC entry to the functional equivalent of skill frontmatter plus
dependency/requirement routing:

- **Drop the 128 inline `## Unresolved questions` bullets** (`-10,904` chars,
  31.2% immediately saved), keeping `Q:<n>` count so agents retrieve open
  questions on demand via `npm run --silent rfc -- <N> --section "Unresolved questions"`.
- **Replace full multi-sentence `## Summary` paragraphs** (`16,344` chars,
  46.8%) with a bounded single-sentence **`description` (`<= 140` chars)**
  (Ethereum EIP-1 `2–140` char standard, S30) and optional concise `not_for`
  scope hint where disambiguation prevents cross-RFC confusion (BMAD pattern,
  S13).
- **Emit two derived artifacts from `npm run agents:sync`** (both marked
  `linguist-generated=true` in `.gitattributes`, `REQ-HRN-066`):
  - **`docs/engineering/rfc-summary.md`** (passive human/agent routing table):

    ```markdown
    <!-- Generated from rfcs/ (REQ-HRN-258);
         edit the source and run npm run agents:sync. -->

    # RFC summary

    Query details with `npm run --silent rfc -- <N> --toc|--section|--req|--full`
    or machine index `docs/engineering/rfc-index.json`.

    | RFC | Status | Ver | Size | Q | Requirements | Scope |
    | --- | --- | --- | ---: | ---: | --- | --- |
    | [0000](../../rfcs/0000-rfc-process.md) | Accepted | v1.5 | 40k | 1 | GOV-001..025 | **RFC-lite process** — Propose, accept, amend, review and trace testable requirements. |
    | [0001](../../rfcs/0001-architecture.md) | Accepted | v1.22 | 76k | 5 | CLI, EXP, SEC, STO, UI | **Architecture** — Electron desktop viewer and CLI over one offline TypeScript core. |
    ```

  - **`docs/engineering/rfc-index.json`** (`schemaVersion: 1`, Python
    `peps.json` / Sphinx-Needs `ub-needs-exchange` model, ~550–650 B/RFC ->
    ~25 KB at 43 RFCs, ~60 KB at 100 RFCs): holds full `rfc`, `file`,
    `title`, `status`, `status_date`, `status_decision`, `created`, `version`,
    `chars`, `description`, `not_for`, `req_ranges`, `active_req_count`,
    `superseded_req_count`, `open_questions_count`, `supersedes`,
    `superseded_by`, `requires`, `decisions`, `out_links`, `in_links`,
    `supplements` (`kind`, `file`, `permanentIds`). Extended `npm run rfc`
    (`--list`, `--query --status=Accepted --req-area=HRN`, `--json`) queries
    this index directly without opening 43 files.

**Measured impact (S60):**

- Shrinks `rfc-summary.md` from **34,895 -> ~9,412 chars** today (-73%),
  **~10,377 chars** at 43 RFCs, and **~24,133 chars** at 100 RFCs — keeping
  `REQ-HRN-260`'s 40,000-char cap untouched through ~165 RFCs (`D8326-013`).
- Frees **~25,483 chars** immediately in `session-commander`,
  `mission-commander`, `rfc-writer`, and `code-agent (rfcs)` profiles.
- Eliminates hand-maintenance drift in `rfcs/README.md`'s status table (either
  validate `rfcs/README.md` against frontmatter or auto-generate the index
  table block).

**Drawbacks, risks, and reversal triggers (`D40ff-008`):**

- *Drawback:* Orchestrators scanning `rfc-summary.md` no longer see exact open
  question text inline and must issue one
  `npm run rfc -- <N> --section "Unresolved questions"` call when triaging
  questions, and `Out:`/`In:` links move to `rfc-index.json` (or stay if using
  the 11.7 KB compact-card variant).
- *Risk:* Auto-truncating the first sentence of `## Summary` can produce
  clumsy fragments (as observed in Spec Kitty, S17) unless each RFC supplies a
  deliberate `<= 140`-char `description` (either as frontmatter or a tight 1st
  sentence checked by CI).
- *Reversal trigger:* If harness evaluations (`RFC-0014`) show orchestrator
  agents repeatedly mis-selecting RFCs due to missing `Out:`/`In:` edges or
  1-sentence compression (>10% wrong-RFC retrieval in eval tasks), promote to
  the **11.7 KB compact-card variant** (which keeps `Out:`/`In:` inline while
  still saving 66% and fitting 130 RFCs under 40 KB). If concurrent agent PRs
  collide on generated `rfc-summary.md` / `rfc-index.json` in >20% of RFC PRs,
  adopt Spec Kitty's post-merge bot regeneration (`docs-index-regen.yml`, S17).

### 7.2 Proposal 2: Strict Inline YAML Frontmatter on `rfcs/*.md`

**Architectural choice:** Inline strict-subset YAML frontmatter inside
`rfcs/NNNN-*.md` **wins** over both (a) keeping Markdown bullets (Swift
Evolution's 12-extractor scraping tax as `#424` adds typed graph links, S33)
and (b) Kubernetes `kep.yaml` sidecars (doubles file count in viewsesh's flat
`rfcs/` directory with no directory-encapsulation gain, S25).

**Exact proposed YAML frontmatter schema for `rfcs/NNNN-*.md`:**

```yaml
---
rfc: "0040"
status: Proposed
created: "2026-12-27"
version: "1.0"
target: v0.0
description: "Unifies Decisions, Principles, Requirements, Features, and PRs via inline metadata and a derived index."
not_for: "Product runtime storage schemas or GitHub issue authoring templates (see RFC-0002, RFC-0041)."
authors:
  - "session commander 2ffd (OpenCode) for the maintainer"
decisions:
  - D8efc-001
  - D8326-022
requires:
  - "0000"
  - "0005"
supersedes: []
superseded_by: []
---

# RFC-0040: Unified Governance Lifecycle and Reference Integrity

Versions:

- v1.0 (2026-12-27, mission ...) ...
```

*(When `status` transitions to `Accepted` or `Implemented`, conditionally
require `accepted_date: "YYYY-MM-DD"` and `accepted_by: "D<sid4>-<nnn>"`; when
`status: Superseded`, conditionally require non-empty `superseded_by: ["NNNN"]`,
modeled directly on `eipw`'s `preamble-required-if-eq` rules, S30.)*

**Why every field choice is grounded in verified external + local evidence:**

- **Omits `title:` intentionally (Ember pattern, S31, S35, S60):** Keeps
  `# RFC-NNNN: Title` as sole H1 — zero title duplication (`P17`), zero
  `.markdownlint-cli2.jsonc` edits, empirically verified exit-0 under pinned
  `markdownlint-cli2 v0.24.2` (`MD025`/`MD041`).
- **Quoted `rfc: "0040"`, `version: "1.0"`, `created: "2026-12-27"`:**
  Eliminates octal/float/Date coercion across every YAML tool (`"0040"` never
  parses as octal 32; `"1.0"` never parses as integer `1`; dates stay literal
  ISO strings, S14, S35, S36).
- **Closed `status` enum separate from `supersedes`/`superseded_by`:** Avoids
  MADR 4.0.0's prose-overloaded `status: "superseded by ..."` defect (`adr/madr#216`,
  `#228`, S39, S41).
- **Bounded `description` (`<= 140` chars, single sentence) + optional
  `not_for` (`<= 140` chars):** Combines Ethereum EIP-1's index discipline
  (S30) with BMAD's negative-scope routing guardrail (S13) while `dupes.ts`
  already ignores YAML frontmatter (`tools/md-lint/src/dupes.ts:84`, S60).
- **Strict closed allowlist + zero-dependency shared TypeScript parser:**
  Extract and harden `tools/agent-sync/src/sync.ts`'s existing `parseFrontmatter()`
  into a shared module (e.g., `tools/repo-check/src/frontmatter.ts`) used by
  `agent-sync`, `trace`, `rfc-reader`, `md-lint`, and `repo-check`:
  - Strict byte-0 `^---\r?\n` opening and `^---(?:\r?\n|$)` closing (LF +
    Windows CRLF safe, fixing both Kubernetes `api/proposal.go` and `eipw`'s
    LF-only rejection, S26, S28).
  - Closed key allowlist (`KnownFields`), duplicate-key rejection, zero YAML
    1.1 implicit typing, zero anchors/aliases/nested maps, zero `eval()`
    (rejecting `gray-matter`, S36), and zero new npm dependencies (`P13`).
  - If nested YAML 1.2 structures are ever required later, evaluate
    `eemeli/yaml` (zero-dep, ISC, `schema: 'failsafe'`) through `/tool-eval`
    (S36).
- **Cross-RFC invariants enforced in CI (`eipw` / `check-peps.py` model, S29,
  S30, S32):**
  1. `rfc` matches `rfcs/<rfc>-*.md` filename.
  2. `version` matches first bullet under `Versions:` (`P17` consistency).
  3. Conditional fields enforced by `status` (`accepted_date`/`accepted_by` on
     `Accepted`/`Implemented`; `superseded_by` on `Superseded`).
  4. `requires` status monotonicity (`Accepted`/`Implemented` RFCs fail on
     `requires` pointing to `Rejected`/`Superseded` and warn on `Proposed`).
  5. Status-scoped severity modifiers (`eipw` `[[modifiers]]`, S30) so future
     schema tightenings warn rather than fail on frozen `Rejected`/`Superseded`
     RFCs.
  6. Update `tools/md-lint/src/pr-review-check.ts:36` so `EXEMPT: mechanical`
     disqualifies ANY diff touching normative frontmatter fields (`status`,
     `accepted_date`, `accepted_by`, `target`, `decisions`, `requires`,
     `supersedes`, `superseded_by`) in addition to `| REQ-* |` rows (S60).

**Drawbacks, risks, and reversal triggers (`D40ff-008`):**

- *Drawback:* One-time migration PR touching all 39 existing RFCs plus 4 tool
  files (`sync.ts`, `trace.ts`, `rfc-reader.ts`, `pr-review-check.ts`), plus
  risk of slight conceptual overlap between frontmatter `description:` and
  `## Summary` prose.
- *Mitigation:* Execute migration cleanly via a deterministic TypeScript
  codemod tested on a disposable copy (`TST-7`) with byte-parity tests on every
  RFC body from `## Summary` to EOF; define `description:` as the 1-sentence
  routing abstract and `## Summary` as the 2–4 sentence architecture overview
  (or allow `## Summary` to open with the exact same sentence since `dupes.ts`
  skips frontmatter).
- *Reversal trigger:* If Proposal 1 (compacting `rfc-summary.md` alone) is
  chosen first and `#424` proves that RFC graph metadata is small enough to
  remain in Markdown bullets without adding `requires`/`decisions`/`not_for`
  fields, hold Proposal 2; conversely, if a single-PR migration causes >2
  follow-up parser regressions across harnesses/OSes, keep strict flat-key
  validation and revert optional keys (`not_for`, `requires`) to minimal core
  (`rfc`, `status`, `created`, `version`, `description`, `supersedes`,
  `superseded_by`).

### 7.3 Proposal 3: Five-Entity SDLC Integration (`#424` and `#425`)

Synthesizing StrictDoc, Doorstop, Sphinx-Needs, MADR 4.0, Decision Guardian,
ADR Guard, Mneme HQ, and viewsesh's own `D8efc-001`–`004` yields a clean,
**zero-shadow-CSV** five-entity graph:

```text
  Principles (docs/design-principles.md: P1..P24)
       ^
       |  [canonical upward edge: `principles` column on docs/decisions.md]
  Decisions (docs/decisions.md: D<sid4>-<nnn>, rationale, superseded_by)
       ^
       |  [canonical upward edge: `decisions:` in rfcs/*.md frontmatter]
  RFCs & Requirements (rfcs/NNNN-*.md: REQ-<AREA>-<NNN>, [proof tags])
       ^
       |  [canonical upward edge: `requirements: []` in docs/features.json]
  Features (docs/features.json: F-<AREA>-<NNN>, status, tests: [])
       ^
       |  [canonical edges: test names `REQ-*` + PR body `## Requirements`/`Fixes #<n>`]
  Issues (#<n>, RFC-0041/0042) & Pull Requests (git log + PR metadata)
```

Every canonical edge lives **once** at the lower-level artifact; a single
deterministic generator (`npm run governance:index` / `npm run agents:sync`)
compiles **`docs/engineering/governance-index.json`** (replacing quarantined
`docs/engineering/357-{endpoints,replacements,artifacts}.csv`) containing the
full bidirectional graph (`P* <-> D* <-> RFC/REQ <-> F* <-> Tests <-> PR/Issue`)
and **`tools/repo-check/src/doc-refs.ts` (`npm run check:refs`)** validates it
in `npm run check`:

1. **Informing Principle-to-Decision Citation Direction (`P20` / `REQ-HRN-276`):**
   - *External consensus (StrictDoc, Doorstop, Sphinx-Needs, Backstage, S43,
     S49–S51):* Invert canonical links onto `docs/decisions.md` (add a
     `principles` column listing `P12, P19` on each decision row) and derive
     the reverse `P* -> active D*` index into `governance-index.json` (plus an
     optional non-capped generated view `docs/engineering/principle-decisions.md`).
   - *Concrete viewsesh benefit:* Removes hundreds of raw `D*` ID lists from
     `docs/design-principles.md` (currently tight against `REQ-HRN-276`'s
     24,000-byte `.agents/rules/design-principles.md` cap, `D8326-013`),
     eliminates two-file edits when appending routine decisions while keeping
     `P20` mechanically enforced (`every active D* cites >= 1 P*`), and cleanly
     preserves `D8efc-001` all-or-nothing supersession on one row.
   - *Trade-off to weigh:* Agents reading `docs/design-principles.md` alone
     lose zero-hop inline `D*` citations unless they check the derived index;
     if the commander prefers keeping curated key `D*` citations inline,
     `check:refs` can enforce subset consistency against `decisions.md` instead
     of full inversion.
2. **Bonus — Progressive Disclosure for `docs/decisions.md` (224 KB!):**
   - `docs/decisions.md` is now **224,493 chars** (over 6× larger than
     `rfc-summary.md`!) because every row carries full verbatim session quotes
     in `Source` plus retired superseded rows (S60).
   - Generating a compact **`docs/engineering/active-decisions.md`** (active
     rows only where `superseded_by == ""`, containing
     `ID | Principles | Decision | Rationale` without verbatim
     session-transcript `Source` quotes) cuts the daily read-in-full decision
     footprint by an estimated **50%–65%** while keeping `docs/decisions.md`
     intact as the full audit log (`P2`, `P17`, `D8326-007`)!
3. **Informing `npm run check:refs` Scope (`D8326-022`, `D8326-024`):**
   - **Blocking deterministic rules (local `npm run check` + PR CI):**
     - Existence and uniqueness across `D*`, `P*`, `REQ-*`, `F-*`, `RFC-NNNN`
       (parsed as integers for `RFC` numbers per `delivery-gates`, S45).
     - Closed lowercase/canonical status enums (`adr/madr#228`, S41).
     - Zero citations to superseded/retired `D*`, `REQ-*`, `F-*`, or `RFC-*` in
       active normative files (exempting append-only logs: `*-history.md`,
       `docs/progress*.md`, `docs/research/`, `docs/decisions.md`'s
       `superseded_by`/`Source`, and `Superseded by` rows themselves).
     - Zero `RFI` or session-relative shorthand labels in `rfcs/*.md` and
       tracked specs (`D8326-022`, `D8326-024`), permitting `RFI` strictly in
       `docs/decisions.md` `Source`.
     - `D8efc-001` enforcement: required 1–3 sentence `rationale` on new
       decisions; single all-or-nothing ID in `superseded_by` (no partial
       markers, no dangling/cyclic chains).
     - Offline relative file and anchor link checks only (`delivery-gates
       ADR-0003`, `RFC-0021 REQ-DOC-009`–`010`; external URLs remain scheduled).
     - Every failure emits file, line, ID, owner, and exact fix command
       (`D40ff-008`, OpenAI, S54).
   - **Optional v0.1+ upgrade (Doorstop pattern, S50):** Store SHA-256 content
     fingerprints of upstream `D*` and `REQ-*` rows inside derived
     `governance-index.json` to surface "suspect links" when upstream text
     mutates without touching downstream features/tests.
4. **Informing PR Diff-Derived Lifecycle Transitions (`#424` / `RFC-0040`) &
   Issue Schema (`#425` / `RFC-0041`–`0042`):**
   - **Authority boundary (`Mneme ADR-027`, `delivery-gates ADR-0004`,
     `RFC-0000 REQ-GOV-001`, S45, S46):** Never auto-promote `Proposed ->
     Accepted` or auto-mark `Superseded` from a PR merge. Humans (or delegated
     session commanders under `D7141-071`) make explicit status commits.
   - **Read-only PR diff derivation:** Compute PR-to-entity impact maps
     deterministically from git diffs + PR metadata (`## Requirements`,
     `Fixes #<n>`) into the derived ledger, replacing manual `357-artifacts.csv`
     tracking.
   - **Diff-scoped watch-path & co-change gates with reasoned waivers
     (`Decision Guardian` + `ADR Guard`, S44, S45):** Use area-rule `paths:`
     globs to surface governing decisions/RFCs on touched files and flag
     missing governance co-changes, always providing an audited waiver escape
     hatch (`<Waiver>: <non-empty reason>`) so legitimate refactors never
     encourage gate deletion.
   - **Single-source issue schema (`#425` / `RFC-0041`–`0042`):** Author the
     canonical issue contract once (YAML/JSON schema or Markdown supplement),
     generate `.github/ISSUE_TEMPLATE/*.yml`, validate locally via
     `issue-preflight` (`RFC-0042`) and identically in GitHub Actions
     (`D8efc-003`), keeping author-conditional requirements strict for
     agents/maintainers while welcoming external human bug reports without
     friction (zero silent bypass via GitHub MCP `create_issue`/`update_issue`
     denies).

**Drawbacks, risks, and reversal triggers (`D40ff-008`):**

- *Drawback:* Introducing `governance-index.json` and `active-decisions.md`
  adds two more generated files to `npm run agents:sync` and `.gitattributes`,
  increasing PR touch surface when governance docs change.
- *Risk:* Over-strict `check:refs` orphan checks (e.g., failing CI on every
  `Proposed` RFC requirement lacking a feature) could block incremental RFC
  drafting; and overly noisy watch-path PR gates could induce approval fatigue
  (Thoughtworks *Human-in-the-loop theater*, S53).
- *Mitigation & reversal triggers:* Gate orphan checks strictly to
  `Accepted`/`Implemented` entities (matching `RFC-0000` `trace.ts`), start
  new co-change gates in `observe` mode (`D7141-139`, `RFC-0005 REQ-HRN-082`),
  and if generated governance indexes cause merge conflicts on >20% of
  concurrent PRs, move index regeneration to post-merge bot PRs (Spec Kitty
  pattern, S17).

### 7.4 Five-Harness Compatibility Check (`D8efc-004`)

| Harness | How Proposals 1–3 reach it cleanly | Harness-specific caveat handled |
| --- | --- | --- |
| **Claude Code** | Reads compact `rfc-summary.md` via profile/pointer; runs `npm run rfc` & `check:refs` via CLI; `PreToolUse` hooks enforce `issue-preflight` & `pr-preflight`. | Stays far below 1% skill cap & 40,000-char memory ceiling (S3, S23). |
| **Cursor (agent CLI 2.x)** | Reads compact `rfc-summary.md` & `AGENTS.md` pointers; runs CLI tools; generated `.cursor/` rules stay decoupled from RFC frontmatter. | Avoids `.mdc` vs `.md` frontmatter dialect collision (S5). |
| **Antigravity** | `.agents/rules/design-principles.md` stays well below 24,000-byte hard cap (`REQ-HRN-276`, S6) if principle citations invert to `decisions.md`; CLI runs identically. | Never exposes RFC YAML sequences to Antigravity's rule parser (S6). |
| **Codex** | Plain `AGENTS.md` + compact passive `rfc-summary.md` bypasses Codex `0.176.0`'s omitted skill descriptions (S7); `npm run rfc` works via shell. | Keeps `AGENTS.md` well under Codex's 32 KiB cap (S7, S23). |
| **OpenCode** | Reads `AGENTS.md` (with lazy downward discovery, S8) + compact `rfc-summary.md`; `npm run rfc` and `check:refs` run natively via shell; skills stay in `.agents/skills/` / `.claude/skills/`. | Does not depend on rule frontmatter (OpenCode uses frontmatter-free `AGENTS.md`, S8). |

---

## 8. Recommended Phased Adoption Roadmap

1. **Phase A (Immediate, zero RFC header migration — `RFC-0005` amendment):**
   Compact `docs/engineering/rfc-summary.md` (`sync.ts`) to the ~9.4–11.7 KB
   skill-frontmatter-style passive table/card format and emit
   `docs/engineering/rfc-index.json` + extend `npm run rfc` (`RFC-0036`) to
   query it and accept `TC-` H2 IDs. Immediately solves the 40 KB cap before
   `RFC-0039`–`0042` land.
2. **Phase B (`#424` / `RFC-0040` core):** Adopt strict inline YAML frontmatter
   (Ember `no-title` + `eipw` strict flat-subset parser in shared
   `tools/repo-check/src/frontmatter.ts`) across `rfcs/*.md`, update `sync.ts`,
   `trace.ts`, `rfc-reader.ts`, and `pr-review-check.ts:36`, retire
   `357-*.csv` in favor of derived `docs/engineering/governance-index.json` +
   compact `docs/engineering/active-decisions.md`, ship `npm run check:refs`,
   and apply the commander's rulings on principle-citation direction,
   `check:refs` scope, and read-only PR diff derivation.
3. **Phase C (`#425` / `RFC-0041` & `RFC-0042`):** Ship single-source issue
   schema generating `.github/ISSUE_TEMPLATE/*.yml`, shared local + GitHub
   Actions issue linter, five-harness `issue-writer`, and `issue-preflight`
   hook with GitHub MCP mutation denies.
4. **Phase D (`v0.1+` optional hardening):** Add Doorstop-style SHA-256
   suspect-link staleness detection in `governance-index.json`, advisory
   semantic-diff prose review on `rfcs/` and `docs/decisions.md` PRs, and
   evaluate Spec Kitty's post-merge index regeneration if concurrent PR merge
   conflicts cross the 20% threshold.

---

## Sources

All web sources were read on `2026-12-27` in OpenCode's real Chromium browser
(`tools.rune.browser_*`), and all GitHub files/issues were read via `gh api` at
exact pinned commit SHAs or tags (`RFC-0021 REQ-DOC-001`–`006`, `REQ-DOC-011`).
Zero `websearch` calls and zero `webfetch` fallbacks were used.

### Track A — Agent Skills, Harnesses, SDD Tools, and Empirical Benchmarks

- S1: Agent Skills Specification (`agentskills.io/specification`) and
  `skills-ref` validator/prompt generator; Linux Foundation Projects;
  <https://agentskills.io/specification>,
  <https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/skills-ref/src/skills_ref/validator.py>,
  and
  <https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/skills-ref/src/skills_ref/prompt.py>;
  commit `83021e2be457a9b6679148719c1f6074f0ad975e` (2026-11-04); read
  2026-12-27 in real browser and via `gh api`.
- S2: How to add skills support to your agent & Optimizing skill descriptions;
  Agent Skills (Linux Foundation Projects);
  <https://agentskills.io/client-implementation/adding-skills-support> and
  <https://agentskills.io/skill-creation/optimizing-descriptions>; read
  2026-12-27 in real browser.
- S3: Extend Claude with skills; Anthropic (Claude Code Docs);
  <https://code.claude.com/docs/en/skills>; read 2026-12-27 in real browser.
- S4: How Claude remembers your project; Anthropic (Claude Code Docs);
  <https://code.claude.com/docs/en/memory>; read 2026-12-27 in real browser.
- S5: Rules and Agent skills (Cursor / Grok Build Docs, redirected from
  `cursor.com/docs/context/{rules,skills}`);
  <https://docs.grok.com/build/agents-window/rules> (updated 2026-12-18) and
  <https://docs.grok.com/build/agents-window/skills>; read 2026-12-27 in real
  browser.
- S6: Antigravity mechanisms (`docs/research/40ff-1-agy-mech-mechanisms.md`);
  local repository at commit
  `80595d0d4ccb44f249c71266914e878b0e7cde845b30515e7fc0a0e15b70d2eb`; read
  2026-12-27.
- S7: Build skills (Codex CLI `0.176.0`); OpenAI (redirected from
  `developers.openai.com/codex/skills`);
  <https://learn.chatgpt.com/docs/build-skills>; read 2026-12-27 in real
  browser.
- S8: OpenCode Skills, Instructions, Agents docs & source (`skill-file.ts`,
  `instruction-discovery.ts`); Anomaly; <https://opencode.ai/docs/skills/>,
  <https://opencode.ai/docs/instructions/>, <https://opencode.ai/docs/agents/>,
  <https://github.com/anomalyco/opencode/blob/763300946dbeb93d330d5720fa9a7542d507fd43/packages/core/src/config/plugin/skill-file.ts>,
  and
  <https://github.com/anomalyco/opencode/blob/763300946dbeb93d330d5720fa9a7542d507fd43/packages/core/src/instruction-discovery.ts>;
  commit `763300946dbeb93d330d5720fa9a7542d507fd43` (2026-12-27); read
  2026-12-27 in real browser and via `gh api` (independently spot-checked).
- S9: Adding repository custom instructions for GitHub Copilot; GitHub Docs;
  <https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions>;
  read 2026-12-27 in real browser.
- S10: `Fission-AI/OpenSpec` docs and sample change (`writing-specs.md`,
  `schema-yaml.md`, `.openspec.yaml`, `proposal.md`, `spec.md`);
  <https://github.com/Fission-AI/OpenSpec/blob/148663aed0b3554335c262215d280b2dbbed292d/docs/writing-specs.md>;
  commit `148663aed0b3554335c262215d280b2dbbed292d` (2026-12-27); read
  2026-12-27 via `gh api`.
- S11: `github/spec-kit` templates (`spec-template.md`, `plan-template.md`,
  `tasks-template.md`, `commands/specify.md`); GitHub;
  <https://github.com/github/spec-kit/blob/571736d35db0f0611f2faf90bc0703f2eb632670/templates/spec-template.md>;
  commit `571736d35db0f0611f2faf90bc0703f2eb632670` (2026-12-22); read
  2026-12-27 via `gh api`.
- S12: AWS Kiro Steering, Specs, and Powers Docs; AWS Kiro;
  <https://kiro.dev/docs/steering/> (updated 2026-12-21),
  <https://kiro.dev/docs/specs/> (updated 2026-12-15), and
  <https://kiro.dev/docs/powers/> (updated 2026-11-12); read 2026-12-27 in real
  browser.
- S13: `bmad-code-org/BMAD-METHOD` template docs and `list_templates.py`;
  <https://github.com/bmad-code-org/BMAD-METHOD/blob/2047f07bc848a1f92fa28790237092cf3d260427/skills/core-tools/bmad/scripts/list_templates.py>;
  commit `2047f07bc848a1f92fa28790237092cf3d260427` (2026-12-23); read
  2026-12-27 via `gh api` (independently spot-checked).
- S14: `MrLesk/Backlog.md` frontmatter and Markdown parsers (`frontmatter.ts`,
  `parser.ts`);
  <https://github.com/MrLesk/Backlog.md/blob/8400572c6d381da45ca2c929a25a40ddad38e4bf/src/markdown/frontmatter.ts>;
  commit `8400572c6d381da45ca2c929a25a40ddad38e4bf` (2026-12-27); read
  2026-12-27 via `gh api`.
- S15: Tessl Tile-to-Plugin Migration and Skill Schemas; Tessl Docs;
  <https://docs.tessl.io/guides/use/tile-to-plugin-migration> and
  <https://docs.tessl.io/reference/skill-schemas>; read 2026-12-27 in real
  browser.
- S16: `gsd-build/get-shit-done` (`frontmatter.cjs`);
  <https://github.com/gsd-build/get-shit-done/blob/bdcaab2c752d9a33a1a1ca9acf3a3c81fb991815/get-shit-done/bin/lib/frontmatter.cjs>;
  commit `bdcaab2c752d9a33a1a1ca9acf3a3c81fb991815` (2026-05-31); read
  2026-12-27 via `gh api`.
- S17: `open-kitty/spec-kitty` retrieval index, `wps.yaml` guide, and
  post-merge regen workflow;
  <https://github.com/open-kitty/spec-kitty/blob/f1a7b37b20ef3bf884299c831ca66e88e617578f/.github/workflows/docs-index-regen.yml>
  and
  <https://github.com/open-kitty/spec-kitty/blob/f1a7b37b20ef3bf884299c831ca66e88e617578f/docs/guides/how-to/missions/use-wps-yaml-manifest.md>;
  commit `f1a7b37b20ef3bf884299c831ca66e88e617578f` (2026-12-27); read
  2026-12-27 via `gh api`.
- S18: Builder Methods `agent-os` (`index-standards.md`, `inject-standards.md`)
  and Google `gemini-cli-extensions/conductor`;
  <https://github.com/buildermethods/agent-os/blob/e892e61d322759165e7d9173e92c1010406c9f4d/commands/agent-os/index-standards.md>
  and
  <https://github.com/gemini-cli-extensions/conductor/blob/6e8f9a860bcdd6a2c423473c12e745200688c633/skills/conductor-new-track/SKILL.md>;
  read 2026-12-27 via `gh api`.
- S19: `Pimzino/spec-workflow-mcp`
  (<https://github.com/Pimzino/spec-workflow-mcp/blob/d38e82eaa8a6a2f5480285fa1feb8cf8378c86e0/src/markdown/templates/requirements-template.md>),
  `sno-ai/mda`
  (<https://github.com/sno-ai/mda/blob/03a0f4126bf1ca0f9428618865c9b9dd65fada40/README.md>),
  `upstash/context7`
  (<https://github.com/upstash/context7/blob/3925157a3b3e931f5e8fc8538d2c6ba73568f2b8/README.md>),
  and `/llms.txt` v2.1 (<https://llmstxt.org/>); read 2026-12-27 via `gh api`
  and real browser.
- S20: AGENTS.md outperforms skills in our agent evals; Jude Gao, Vercel;
  <https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals>;
  published 2026-01-27; read 2026-12-27 in real browser.
- S21: Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for
  Coding Agents?; T. Gloaguen et al., ETH Zurich;
  <https://arxiv.org/abs/2602.11988>; v3 revised 2026-09-29; read 2026-12-27
  in real browser.
- S22: When Instruction Files Go Stale: Documentation Debt and Hidden Cost in
  Coding Agents; T. Mehtiyev et al.; <https://arxiv.org/abs/2611.09802>;
  submitted 2026-11-06; read 2026-12-27 in real browser.
- S23: Toward an Evidence-Based Template for Agent Instruction Files; M. H.
  Shanto et al. (<https://arxiv.org/abs/2611.02383>, v2 2026-11-07) and
  AgentLint Error Encyclopedia (<https://www.agentlint.app/errors/>); read
  2026-12-27 in real browser.

### Track B — RFC & Standards Ecosystems and YAML Failure Modes

- S24: Kubernetes KEP Template (`kep.yaml`, `README.md`) and KEP-617;
  `kubernetes/enhancements`;
  <https://github.com/kubernetes/enhancements/blob/f14d7a29aef265cbe175e3fc7108366015163004/keps/NNNN-kep-template/kep.yaml>
  and
  <https://github.com/kubernetes/enhancements/blob/f14d7a29aef265cbe175e3fc7108366015163004/keps/sig-architecture/617-improve-kep-implementation/README.md>;
  commit `f14d7a29aef265cbe175e3fc7108366015163004`; read 2026-12-27 via
  `gh api`.
- S25: Kubernetes KEP-617 PR #1545 (merged 2020-03-17) and `kubernetes/community#4000`
  (2019-08-14); <https://github.com/kubernetes/enhancements/pull/1545> and
  <https://github.com/kubernetes/community/issues/4000>; read 2026-12-27 via
  `gh api` (PR #1545 independently spot-checked).
- S26: Kubernetes KEP validation & parser (`api/proposal.go`,
  `pkg/yaml/yaml.go`, `pkg/repo/validate.go`);
  <https://github.com/kubernetes/enhancements/blob/f14d7a29aef265cbe175e3fc7108366015163004/api/proposal.go>
  and
  <https://github.com/kubernetes/enhancements/blob/f14d7a29aef265cbe175e3fc7108366015163004/pkg/yaml/yaml.go>;
  commit `f14d7a29aef265cbe175e3fc7108366015163004`; read 2026-12-27 via
  `gh api`.
- S27: Kubernetes enhancements `keps/` tree count (687 `kep.yaml` files);
  `kubernetes/enhancements`;
  <https://github.com/kubernetes/enhancements/tree/f14d7a29aef265cbe175e3fc7108366015163004/keps>;
  command `gh api`
  `"repos/kubernetes/enhancements/git/trees/f14d7a29aef265cbe175e3fc7108366015163004?recursive=1"`
  `--jq '[.tree[] | select(.path | startswith("keps/")`
  `and endswith("/kep.yaml"))] | length'`; original 2026-12-27 UTC time
  unknown (not logged in mission scratch), re-verified at
  `2026-12-28T00:51:27Z`.
- S28: Ethereum `EIP-1`, `eip-template.md`, and `ethereum/eipw`
  `eipw-preamble/src/lib.rs`;
  <https://github.com/ethereum/EIPs/blob/7107043e221513e888054c266b6fb0b1b53b7c1d/EIPS/eip-1.md>
  and
  <https://github.com/ethereum/eipw/blob/faeebea45e03b65a96902f69f264bf06adcef12f/eipw-preamble/src/lib.rs>;
  read 2026-12-27 via `gh api` (`eipw-preamble/src/lib.rs` independently
  spot-checked).
- S29: `ethereum/eipw` cross-file `requires_status.rs` validator;
  <https://github.com/ethereum/eipw/blob/faeebea45e03b65a96902f69f264bf06adcef12f/eipw-lint/src/lints/preamble/requires_status.rs>;
  commit `faeebea45e03b65a96902f69f264bf06adcef12f`; read 2026-12-27 via
  `gh api`.
- S30: Ethereum `config/eipw.toml`, `config/.markdownlint.yaml`, and live
  EIPs/ERCs index (<https://eips.ethereum.org/>; 997 EIPs + 701 ERCs);
  <https://github.com/ethereum/EIPs/blob/7107043e221513e888054c266b6fb0b1b53b7c1d/config/eipw.toml>;
  commit `7107043e221513e888054c266b6fb0b1b53b7c1d`; read 2026-12-27 via
  `gh api` and real browser.
- S31: Ember RFCs (`0000-template.md`, `generate-rfc-frontmatter-json.yml`,
  272 RFCs) and `emberjs/rfcs-tooling` (`frontmatter-linter.mjs`,
  `frontmatter.mjs`);
  <https://github.com/emberjs/rfcs/blob/c7841718cbd87f4f28d62cd0690cd0be3609bed0/0000-template.md>
  and
  <https://github.com/emberjs/rfcs-tooling/blob/d22893748a2d816aaab529aaef29111abae7614a/lib/frontmatter-linter.mjs>;
  read 2026-12-27 via `gh api` and real browser (<https://rfcs.emberjs.com/>).
- S32: Python PEPs (`pep-0001.rst`, `pep-0012.rst`, `parser.py`,
  `pep_index_generator.py`, `check-peps.py`) and live JSON API
  (<https://peps.python.org/api/peps.json>, 750 PEPs, 435,659 bytes);
  <https://github.com/python/peps/blob/e003f7d714e00bf9432f4caffe9b7f8e3a69282d/check-peps.py>;
  commit `e003f7d714e00bf9432f4caffe9b7f8e3a69282d`; read 2026-12-27 via
  `gh api` and real browser.
- S33: Oxide RFD 1 (<https://rfd.shared.oxide.computer/rfd/0001>, updated
  2026-12-21) & `oxidecomputer/rfd-api`
  (<https://github.com/oxidecomputer/rfd-api/blob/d66bdca3922137f053eea481330a0f27110d0844/rfd-data/src/content/asciidoc.rs>);
  Swift Evolution
  (<https://github.com/swiftlang/swift-evolution/blob/d0aae69cad105358714847c79c2d4be5f16019fb/process.md>),
  `swift-evolution-metadata-extractor`
  (<https://github.com/swiftlang/swift-evolution-metadata-extractor/blob/89e00ded99b9d26c48f830981b07d1fbb3bf4bf9/Sources/EvolutionMetadataExtraction/Extractors/FieldExtractors/StatusExtractor.swift>),
  and `evolution.json` (867,240 bytes, 575 proposals,
  <https://www.swift.org/swift-evolution/>); `rust-lang/rfcs`
  (<https://github.com/rust-lang/rfcs/blob/8d5464536b47165c6ddc2d51e5667a482b5c164a/0000-template.md>);
  `open-telemetry/opentelemetry-specification`
  (<https://github.com/open-telemetry/opentelemetry-specification/blob/0600e6cfbf0b01174c853d478395bc1a099547fa/oteps/README.md>);
  `django/deps`
  (<https://github.com/django/deps/blob/0dda72eb4e34d3ede2f56a1608fad909e8baee9e/template.md>);
  read 2026-12-27 via `gh api` and real browser.
- S34: IETF RFC 7991 (`xml2rfc` v3) and RFC Editor bulk download
  (`rfcs-json-only`); <https://www.rfc-editor.org/rfc/rfc7991.html> and
  <https://www.rfc-editor.org/series/rfc-download/> (updated 2026-07-29); read
  2026-12-27 in real browser.
- S35: Docs-as-code & markdownlint references: Astro Content Collections
  (<https://docs.astro.build/en/guides/content-collections/>), Starlight
  `schema.ts`
  (<https://github.com/withastro/starlight/blob/4958a7d78099cb9f0e398e575a2843e138c7efdd/packages/starlight/src/schema.ts>),
  Docusaurus frontmatter
  (<https://docusaurus.io/docs/api/plugins/@docusaurus/plugin-content-docs#markdown-front-matter>),
  Obsidian Properties (<https://obsidian.md/help/properties>), and
  `DavidAnson/markdownlint` `MD025`/`MD041`
  (<https://github.com/DavidAnson/markdownlint/blob/92992da11c2da77f8c4261378563098f3dc77f80/doc/md025.md>);
  read 2026-12-27 in real browser and via `gh api`.
- S36: YAML parser security & typing references: `jonschlinkert/gray-matter`
  `4.0.3`
  (<https://github.com/jonschlinkert/gray-matter/blob/310f9349381775d10a221cef903989eb5acc8843/lib/engines.js>),
  YAML 1.2.2 Spec (<https://yaml.org/spec/1.2.2/>), `eemeli/yaml`
  (<https://github.com/eemeli/yaml/blob/528ef30d6ded4bd9f2c3521b670eb2b29d503c5c/src/options.ts>),
  and StrictYAML "The Norway Problem"
  (<https://hitchdev.com/strictyaml/why/implicit-typing-removed/>); read
  2026-12-27 in real browser and via `gh api`.
- S37: Standards-body `AGENTS.md` / `llms.txt` GitHub issue search across 8
  RFC repos + `ethereum/eipw/AGENTS.md`
  (<https://github.com/ethereum/eipw/blob/faeebea45e03b65a96902f69f264bf06adcef12f/AGENTS.md>),
  2026-12-27 via `gh api` (UTC time unknown, not logged in mission scratch).
- S38: Negative `llms.txt` live probes: <https://peps.python.org/llms.txt>
  (404) and <https://eips.ethereum.org/llms.txt> (404); verified 2026-12-27 in
  real browser.

### Track C — ADR Ecosystems, Traceability Tools, and Agentic SDLC

- S39: MADR 4.0.0 templates (`adr-template.md`, `adr-template-minimal.md`,
  `adr-template-bare.md`, `.markdownlint.yml`); ADR GitHub Org;
  <https://github.com/adr/madr/tree/4.0.0/template> and
  <https://adr.github.io/madr/>; release `4.0.0` (2024-09-17); read 2026-12-27
  via `gh api` and real browser (independently spot-checked).
- S40: MADR `ADR-0008`, `ADR-0009`, `ADR-0013` (Use YAML front matter for
  metadata), and `ADR-0018`;
  <https://github.com/adr/madr/blob/0aeec91ad7d208ecc1e8244b4d8b73ee11aeb26d/docs/decisions/0013-use-yaml-front-matter-for-meta-data.md>;
  commit `0aeec91ad7d208ecc1e8244b4d8b73ee11aeb26d` (2026-12-04); read
  2026-12-27 via `gh api`.
- S41: Open 2026 `adr/madr` issues `#216` (links in frontmatter, 2026-04-30),
  `#217` (LLM frontmatter, 2026-05-25), and `#228` (status casing, 2026-07-16);
  <https://github.com/adr/madr/issues/216>,
  <https://github.com/adr/madr/issues/217>,
  <https://github.com/adr/madr/issues/228>; read 2026-12-27 via `gh api`.
- S42: `adr/madrlint` (`README.md`, `RULES.md` `MADR01`–`MADR44`);
  <https://github.com/adr/madrlint/blob/deb2451371fa70d7d8f75e4d6c4dc2f6617f2857/RULES.md>;
  commit `deb2451371fa70d7d8f75e4d6c4dc2f6617f2857` (2026-12-26); read
  2026-12-27 via `gh api`.
- S43: ADR ecosystem parsers & repos: `npryce/adr-tools`
  (<https://github.com/npryce/adr-tools/tree/b3279baf9be2207d1a4f4bbd608fd0b591c72aee>),
  `adr/adr-log`
  (<https://github.com/adr/adr-log/blob/47cb22a953261f6e5f447c87d40e10a88f03b2df/README.md>),
  `thomvaill/log4brains`
  (<https://github.com/thomvaill/log4brains/tree/17e32021a8c5130386f17e921d4efa6da7709a66/packages/core/src/adr>),
  `backstage/community-plugins` ADR plugin
  (<https://github.com/backstage/community-plugins/tree/580eada7755c1d2ce037491bb8dd79bd22e15f72/workspaces/adr/plugins/adr-common/src>),
  `structurizr/structurizr`
  (<https://github.com/structurizr/structurizr/tree/415f4979c5646f4e4bc41c09e27e4b62aa685c3c/structurizr-import/src/main/java/com/structurizr/importer/documentation>),
  and `architecture-decision-record/architecture-decision-record`
  (<https://github.com/architecture-decision-record/architecture-decision-record/tree/0df435f000456d3919d121975f24f4341bc6d1fd>);
  read 2026-12-27 via `gh api` and real browser.
- S44: `DecispherHQ/decision-guardian` (`README.md`);
  <https://github.com/DecispherHQ/decision-guardian/blob/7dd7fbc5045d2a7e5c3135ecfc17bd13f36d4a7d/README.md>;
  commit `7dd7fbc5045d2a7e5c3135ecfc17bd13f36d4a7d` (2026-12-24); read
  2026-12-27 via `gh api`.
- S45: `chohan-sarmad-ali/delivery-gates` (ADR Guard `README.md`, `ADR-0002`,
  `ADR-0003`, `ADR-0004`);
  <https://github.com/chohan-sarmad-ali/delivery-gates/tree/55d932a5037e9c38326a8fd6d15cf94de7aa7452>;
  commit `55d932a5037e9c38326a8fd6d15cf94de7aa7452` (2026-08-10); read
  2026-12-27 via `gh api`.
- S46: Mneme HQ (`README.md`, `ADR-027` Decision MCP authority boundary, and
  insights essay); Theo Valmis / MnemeHQ;
  <https://github.com/MnemeHQ/mneme/tree/40186774e22bf9d292dc2f20b7037a89fc34824f>
  and <https://mnemehq.com/insights/how-ai-coding-agents-use-adrs/> (July
  2026); read 2026-12-27 via `gh api` and real browser (independently
  spot-checked).
- S47: ADRs for Coding Agents: Architectural Context, Optimized; John Kennedy,
  Actual AI; <https://actual.ai/blog/agent-optimized-adrs>; published
  2026-06-23; read 2026-12-27 in real browser.
- S48: ADR-Control: Do LLM Coding Agents Follow Architectural Decisions?; Pham
  The Phong and Phan Duy Hung, INLG 2026 (ACL Anthology, pp. 301–309);
  <https://aclanthology.org/2026.inlg-long.15/>; October 2026; read 2026-12-27
  in real browser.
- S49: `strictdoc-project/strictdoc` (`strictdoc_01_user_guide.sdoc`, Markdown
  grammar);
  <https://github.com/strictdoc-project/strictdoc/blob/cf77ba8a3276e5622023b6c6829e088bdebf6258/docs/strictdoc_01_user_guide.sdoc>;
  commit `cf77ba8a3276e5622023b6c6829e088bdebf6258` (2026-12-27, v0.33.1); read
  2026-12-27 via `gh api`.
- S50: `doorstop-dev/doorstop` (`item.md`, `item_validator.py`);
  <https://github.com/doorstop-dev/doorstop/blob/4d435cb1e4521b1e533bb71c8fb241c3cef05575/doorstop/core/validators/item_validator.py>;
  commit `4d435cb1e4521b1e533bb71c8fb241c3cef05575` (2026-12-07, v3.2); read
  2026-12-27 via `gh api`.
- S51: `useblocks/sphinx-needs` (`configuration.rst`, `sphinx-codelinks`,
  `sphinx-ai-index`, `ub-needs-exchange`);
  <https://github.com/useblocks/sphinx-needs/tree/c50262ae8c131a2d9e6685c6f3bf1cf9bbbc7da3>;
  commit `c50262ae8c131a2d9e6685c6f3bf1cf9bbbc7da3` (2026-12-27); read
  2026-12-27 via `gh api`.
- S52: Birgitta Böckeler, *Harness engineering for coding agent users*
  (<https://martinfowler.com/articles/harness-engineering.html>, 2026-04-02),
  *Context Engineering for Coding Agents*
  (<https://martinfowler.com/articles/exploring-gen-ai/context-engineering-coding-agents.html>,
  2026-02-05), and Giles Edwards-Alexander, *An Accidental Blackboard*
  (<https://martinfowler.com/articles/exploring-gen-ai/an-accidental-blackboard.html>,
  2026-09-02); read 2026-12-27 in real browser.
- S53: Thoughtworks Technology Radar Vol. 35 (`2026-11-04`); Thoughtworks;
  <https://www.thoughtworks.com/radar>; read 2026-12-27 in real browser.
- S54: Harness engineering: leveraging Codex in an agent-first world; Ryan
  Lopopolo, OpenAI; <https://openai.com/index/harness-engineering/>;
  2026-02-11; read 2026-12-27 in real browser.
- S55: Effective context engineering for AI agents (2025-09-29) and Effective
  harnesses for long-running agents (2025-11-26); Anthropic Engineering;
  <https://www.anthropic.com/research/effective-context-engineering-for-ai-agents>
  and
  <https://www.anthropic.com/research/effective-harnesses-for-long-running-agents>;
  read 2026-12-27 in real browser.
- S56: Minions: Stripe's one-shot, end-to-end coding agents (Parts 1 & 2);
  Alistair Gray, Stripe;
  <https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents>
  (2026-02-09) and
  <https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2>
  (2026-02-19); read 2026-12-27 in real browser.
- S57: Factory Research, *Droid 1.0: Building a Frontier Harness*
  (<https://factory.com/news/frontier-harness>, 2026-10-29) and *Introducing
  Agent Readiness* (<https://factory.com/news/agent-readiness>, 2026-01-20);
  read 2026-12-27 in real browser.
- S58: Spotify Engineering (2020-04-14,
  <https://engineering.atspotify.com/2020/04/when-should-i-write-an-architecture-decision-record>),
  AWS Prescriptive Guidance
  (<https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html>),
  and UK Gov DSIT/GDS ADR Framework (2025-11-04,
  <https://www.gov.uk/government/publications/architectural-decision-record-framework/architectural-decision-record-framework>);
  read 2026-12-27 in real browser.
- S59: PRD vs ADR vs RFC: The Documents Every Engineer Should Know; Aridane
  Martin; <https://aridanemartin.dev/blog/prd-adr-rfc-decision-documents/>;
  2026-08-09; read 2026-12-27 in real browser.

### Viewsesh Repository Baseline & Prior Research

- S60: Local viewsesh repository inspection and executed probes at commit
  `80595d0d4ccb44f249c71266914e878b0e7cde845b30515e7fc0a0e15b70d2eb`
  (`docs/engineering/rfc-summary.md`, `docs/engineering/context-profiles.md`,
  `docs/decisions.md`, `docs/design-principles.md`, `docs/features.json`,
  `rfcs/README.md`, `rfcs/TEMPLATE.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/0005-agent-harness.md`, `rfcs/0036-rfc-reader.md`,
  `.markdownlint-cli2.jsonc`, `tools/agent-sync/src/sync.ts`,
  `tools/trace/src/rfc-reader.ts`, `tools/trace/src/trace.ts`,
  `tools/md-lint/src/{lint-md,dupes,instructions,pr-review-check}.ts`,
  `tools/repo-check/src/threat-table.ts`, plus live `markdownlint-cli2 v0.24.2`
  frontmatter probes); executed 2026-12-27 (UTC time unknown, not logged in
  mission scratch).
- S61: Prior viewsesh research notes and catalogs at commit
  `80595d0d4ccb44f249c71266914e878b0e7cde845b30515e7fc0a0e15b70d2eb`:
  `docs/research/README.md`, `docs/engineering/research-summary.md`,
  `docs/engineering/agentic-resources.md`,
  `docs/engineering/agentic-development.md`,
  `docs/research/7141-7-sweep-vendor-findings.md`,
  `docs/research/7141-8-sweep-academic-findings.md`,
  `docs/research/7141-9-sweep-practice-findings.md`,
  `docs/research/7141-71-agent-harness.md`,
  `docs/research/65ce-14-dx-and-releases.md`,
  `docs/research/65ce-15-progress-tracking.md`, and
  `docs/research/8326-21-rfc-reviewer.md`; read 2026-12-27.
