# RFC-0015 Review: Agentic development (v1.18)

- Review of: [RFC-0015](../../../../rfcs/0015-agentic-development.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0015)

## REV-0015-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0015-agentic-development.md at c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae (base 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55, #477)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: none
BLOCKING: none
EVIDENCE: rfcs/0015-agentic-development.md, docs/engineering/rfcs/0015-agentic-development-history.md, docs/engineering/rfcs/0015-agentic-development-rollout.md, docs/engineering/rfcs/0015-agentic-development-test-plan.md, docs/engineering/rfc-index.json, docs/engineering/rfc-summary.md, docs/engineering/governance-index.json, docs/engineering/context-profiles.md, tools/repo-check/src/doc-refs.ts, docs/decisions.md at c5c151dc (D1062-001, D7141-015, D7141-050, D7141-086, D7141-092, D7141-151, D40ff-002, D8326-004), check:refs on RFC-0015 and three supplements (0 blocking, 0 warning)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-01-55.md
```

## REV-0015-02: Subagent dispatch and consolidation

- Pinned commit: `c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae`
  (base `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`);
  the worktree was clean at that head throughout the round.
- Scope: a narrow, citation-only amendment (v1.17 to v1.18, `#477`). It
  rewrites the lead paragraph of "Delegation, worktrees, progress and
  handoff" so each superseded ID follows the lineage keyword "supersedes"
  (`REQ-PRC-121` supersedes `REQ-PRC-018`, `REQ-PRC-122` supersedes
  `REQ-PRC-020`, `REQ-PRC-123` supersedes `REQ-PRC-103`), adds the v1.18
  `Versions:` entry, bumps the frontmatter `version` and archives the v1.15
  entry verbatim in the history supplement.
- Dispatch: Pass 0 ran first as an isolated read-only `general-purpose`
  worker and returned localized results (none blocking), so Passes 1 to 4
  ran in parallel as four isolated read-only `general-purpose` workers. Five
  dispatched, five completed, zero retries.
- Raw findings: Pass 0, Pass 2, Pass 3 and Pass 4 returned none. Pass 1
  returned one raw `REC` asking the v1.18 entry to say it is prose-only and
  to name `D1062-001` as the source of the lineage-syntax exemption rather
  than the frozen-ID carve-out.
- Consolidation: the raw `REC` was routed to `doc-reviewer` as changelog
  wording, not kept as a finding. The `D1062-001` row at the pinned SHA
  names both the automatic lineage syntax exemption and the frozen-ID
  extension, so "citation-only cleanup under `D1062-001`, IDs kept, zero
  normative changes" is accurate as written; the raw item asked for a
  different phrasing of accurate non-normative prose (an IESG non-criterion
  under `REQ-GOV-022`). Also routed to `doc-reviewer`: "; and archives" in
  the v1.18 entry reads more smoothly as ", and archives".
- Cross-pass conflicts: none. Pass 3 and Pass 1 agreed that the mission
  label inside the archived v1.15 entry was already tracked at base and
  stays as written under `P25` archive immutability.

## REV-0015-03: Consolidated findings

None.

## REV-0015-04: Disposition Ledger

None (Round 1)

## REV-0015-05: Verification evidence

- Pass 0: the three supersession pairs in the new paragraph and in the
  v1.18 entry match the frozen `Superseded by` rows for `REQ-PRC-018`,
  `REQ-PRC-020` and `REQ-PRC-103`; no `REQ-*` row changed; every `D*` ID in
  the changed and moved text exists in `docs/decisions.md` at the pinned SHA;
  the v1.15 entry removed from the RFC and the one added to the history
  supplement have the same SHA-256 digest; three `Versions:` entries stay
  inline (`REQ-GOV-016`) and all three range pointers read "v1.0 to v1.15".
- Pass 1: no other active prose in RFC-0015 or its rollout and test-plan
  supplements cites one of the nine superseded `REQ-PRC-*` IDs outside
  lineage wording, frozen rows or provenance text; the `S8` reference keeps
  its meaning.
- Pass 2: `tools/repo-check/src/doc-refs.ts` `hasLineageContext` accepts
  each superseded ID after "supersedes" (the line break is covered by
  `\s+`); the `Versions:` section and the `-history.md` archive are exempt
  from superseded-ID checks, and their links resolve. The base wording left
  `020` and `103` as continuations after a non-lineage prefix, which the
  `#477` checker flags; this finding comes from reading the code, with no
  live run on the base text.
- Pass 3: added and moved lines hold no personal emails, local paths or new
  session shorthand; no security or attestation clause changed.
- Pass 4: `rfc-index.json`, `rfc-summary.md`, `governance-index.json` and
  `context-profiles.md` were regenerated in the same change and record
  v1.18; `features.json` and the rollout and test-plan supplements need no
  change.
- Commands (read-only):
  - `git diff <base> <head> -- rfcs/0015-agentic-development.md docs/engineering/rfcs/0015-agentic-development-history.md`
  - `git show <head>:docs/decisions.md` with a grep of the ID column
  - `npm run check:refs -- rfcs/0015-agentic-development.md` and its three
    supplements, which reported 0 blocking and 0 warning
  - `npm run check:review -- <this report>`, run by the orchestrator after
    writing the report
- Write scope: the orchestrator wrote only this report. Before `git add`,
  the calling session compares `git status --porcelain` and `git diff --stat`
  over the whole tree with the assigned report paths.
