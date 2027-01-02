# RFC-0040 Review: Unified governance lifecycle (v1.15)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0040-governance-lifecycle.md (v1.15, #525) at commit 16dcafd0, delta 1488b3b6..16dcafd0
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 8 (8 resolved, 0 unresolved)
RECOMMENDATIONS: 10 (10 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 REQ-GOV-095 makes every mode exit 3 on a held path failing the REQ-GOV-064 containment or regular-file checks "as REQ-GOV-064 treats any such supplement", which contradicts itself for modes that read no supplement (--list, --query, text --header, --full, --req, --reqs, --range) and disagrees with the six-mode control list and the byte-identity clause of test plan :53; fifth-round ceiling with zero objections, so D2f16-026 applies
EVIDENCE: pinned commit 16dcafd063f9fbbb7674bbe069c449164761f18fac4240f9cd97c9b34e21ced5 on origin/main 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55, delta 1488b3b6..16dcafd0 (ea63fff6 and e726b00f reverted by 453e5d21, excluded); rfcs/0040-governance-lifecycle.md (Versions, REQ-GOV-064, REQ-GOV-095, REQ-GOV-096, Design RFC reader YAML and query contract, Security and privacy, Test plan, Supplements); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md TC-0040-01 :26 :27, TC-0040-02 :53 :61; docs/engineering/rfcs/0040-governance-lifecycle-held.md; docs/engineering/reviews/HELD-TEMPLATE.md; docs/engineering/reviews/RRR-TEMPLATE.md; tools/governance/src/rfc-reader.ts :1198 :1273-1278; rfcs/AGENTS.md; agents/prompts/rfc-writer.md; agents/skills/pr-ship/SKILL.md; docs/plans/525-held-findings.md; issue #525 text as of 2026-12-31T21:19:43Z; Round 4 report and Disposition Ledger; D2f16-023, D2f16-026, D2f16-035, D2f16-036, D2f16-037, D2f16-040, D2f16-041, D2f16-048, D40ff-008 present in git show 16dcafd0:docs/decisions.md; check:refs 0 blocking, audit:reviews exit 0, governance:sync --check exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-01-55.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Scope.** Round 5 of the synchronized two-RFC round over the first pull
  request for `#525`. This report covers RFC-0040 only: the author's
  Disposition Ledger after Round 4, the delta `1488b3b6..16dcafd0` and its
  ripple effects. Within the delta, `ea63fff6` and `e726b00f` (reports and
  closure records written under a ruling the session commander withdrew)
  are reverted by `453e5d21` and form no part of the record; `eb6e4d2f`
  holds the author's Round 4 answers. Out of scope: `#531`, `#558`, `#526`,
  and test code and implementation (the second pull request).
- **Pinned inputs (`D2f16-037`).** Issue `#525` body and its one comment as
  last updated 2026-12-31T21:19:43Z; `main` at `47112b73`; branch pin
  `16dcafd063f9fbbb7674bbe069c449164761f18fac4240f9cd97c9b34e21ced5`
  (`git rev-parse HEAD` in the worktree). No history rewrite since Round 4:
  the delta is a linear series of commits on the Round 4 report commit.
- **Base rules (`REQ-HRN-181`).** The branch edits the `rfc-reviewer`
  prompt and skill, so this run followed their `origin/main` copies
  (prompt v2.8, skill and profile as committed there).
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  returned a localized finding, so Passes 1 to 4 ran concurrently. Each
  pass ran as a general-purpose worker on Opus under read-only
  instructions with its assigned ledger IDs, rubric and the delta.
- **Raw totals:** Pass 0 two met, one `COR`; Pass 1 two met, no finding
  (the same mode-set point as a note); Pass 2 one met, one `COR`; Pass 3
  one met, one partly met, one `COR`; Pass 4 one met, no finding (the
  six-mode list as a note).
- **Merged duplicates:** the `COR` of Pass 0 and the `COR` of Pass 2 name
  the same clause of `REQ-GOV-095` and form `R5-COR-01`; the notes of
  Passes 1 and 4 on that clause join it. The `COR` of Pass 3 (the
  containment-branch control at test plan `:53` asserts only exit 3 and
  the file name, not empty stdout and sanitized stderr) sits on the same
  control line the `R5-COR-01` fix rewrites, so its condition is folded
  into the `R5-COR-01` resolution condition rather than counted apart.
- **Classification.** `R4-COR-01` and `R4-COR-02` close: each Round 4
  resolution condition is met as worded. `R5-COR-01` arises in text the
  `R4-COR-02` fix added ("every mode ... exit `3`"), so it takes a new ID.
- **Round limits (`D2f16-036`).** Round 5 raises only `OBJ` and `COR`. The
  earlier `RISK` and `REC` items are held and count as resolved; the
  non-blocking points below count in no field.
- **Deadlock check (`REQ-GOV-023`).** `openTotal` runs 12 (Round 2), 9
  (Round 3), 2 (Round 4), 1 (Round 5): strictly decreasing, so the
  no-decrease halt does not fire, and no ID is open at origin plus two.
  The review has reached the fifth-round ceiling with one open finding, so
  it halts with `VERDICT: needs-author`. It has zero objections, so
  `D2f16-026` applies: the session commander rules `R5-COR-01`, the author
  applies exactly that ruling, and one verification-only review checks it.
- **Suggested ruling for `R5-COR-01`.** Limit the exit-3 set to the modes
  that list or read the held path: `--held`, the default header view,
  `--toc`, `--section`, and every `--json` mode that prints a supplements
  array. State that text `--header`, `--full`, `--req`, `--reqs` and
  `--range`, and `--list` and `--query`, keep their outcomes and exit `0`.
  In test plan `:53`, make the control list match that set, assert empty
  stdout and `P11`-sanitized stderr naming the file for each, say that
  "malformed" in the byte-identity clause means content failures only, and
  add one control showing text `0099 --full` unchanged with exit `0` on a
  symbolic-link held file. This keeps the reader's present behaviour for
  modes that never touch supplements and needs no new mechanism.
- **Not raised (Round 5), for the author and `doc-reviewer`:**
  - `REQ-GOV-096` (`:170`) credits the 1,048,576-byte bound to
    `REQ-GOV-064`, whose bound is 4 MiB (text before the delta; noted in
    Round 4).
  - Design `:455` still shows `<N> --held [--json]` without `--root`;
    `REQ-GOV-095` settles it.
  - The containment branch no longer names `npm run audit:reviews`; it
    inherits the `REQ-GOV-064` "repair and rerun" direction, which meets
    `D40ff-008`.
  - Test plan `:53`: the unreadable-branch control checks `--held` stderr
    but not the header view's stderr, which `REQ-GOV-095` also requires;
    the code-point controls cover `Cc` and `Cf` but not `Zl` or `Zp`.
  - Test plan `:26`: the environment row runs no `--json` listing mode
    beyond `--section Summary --json`; the unit row `:53` covers
    `0099 --json` and `0099 --reqs --json`.
  - Test plan `:27`: no `check:refs --diff <base>..<head>` run; the Round 4
    resolution condition did not ask for it.
  - Rollout: until `doc-refs.ts` carries the held exemption, a held row
    that names a superseded ID fails `check:refs`, so such rows wait for
    the second pull request. This fails closed.
  - The guides' "or open it directly" carries no interim marker; at the pin
    `npm run --silent rfc -- 40 --held` exits 2, and the alternative gives
    a working path.

## REV-0040-03: Consolidated findings

### Pass 0 and Pass 2

```text
[R5-COR-01] Pass 0, 2 (Pass 3 condition folded in) | rfcs/0040-governance-lifecycle.md:155 (REQ-GOV-095 final clause); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:53 (TC-0040-02 REQ-GOV-095 row) | Authority: REQ-GOV-064; RFC-0000 REQ-GOV-020, REQ-GOV-029; D40ff-008; P5; P8
Finding: [ambiguity] The R4-COR-02 fix says that if the held path fails
the REQ-GOV-064 containment or regular-file checks, "every mode, --held
and the default header view included, shall treat it as REQ-GOV-064
treats any such supplement and exit 3". The two halves disagree for
every mode that reads no supplement. REQ-GOV-064 checks only the files a
mode reads. In tools/governance/src/rfc-reader.ts, --list and --query
return from the index alone (:1273-1274; the same row says "--list and
--query copy index entries"), and supplements load only for --toc,
--section, or --json outside --req (:1277) and for --req --json (:1198);
text --header, --full, --req, --reqs and --range never discover
supplements. For a symbolic-link held file, "as REQ-GOV-064 treats any
such supplement" gives exit 0 in those modes, while "and exit 3" gives
exit 3. "Every mode" also reaches --req <ID> with no RFC argument, which
loads every RFC (:1278), so one symlinked held file of RFC-0099 would
fail a lookup of an unrelated requirement. REQ-GOV-096 makes
governance:sync exit 3 without writing on a symlinked held file, so
--list and --query would read the committed index and exit 0. Test plan
:53 closes the set differently: its control names six modes, and the
same row says the text output of --full, --section and --req "is
byte-identical with and without the held file, also when the held file
is malformed". Two test authors therefore write opposite oracles for
text 0099 --full, 0099 --reqs, 0099 --range, --req <ID> and --list with
a symlinked held file. The containment control at :53 also asserts only
exit 3 and the file name; it does not assert the empty stdout and
P11-sanitized stderr REQ-GOV-064 requires, so a header view that prints
part of the header before exiting 3 would pass it.
Evidence: RFC-0040:155 "and if the held path fails the `REQ-GOV-064`
containment or regular-file checks, every mode, `--held` and the default
header view included, shall treat it as `REQ-GOV-064` treats any such
supplement and exit `3`"; RFC-0040:155 "(`--list` and `--query` copy
index entries)"; RFC-0040:153 "exit 3 I/O/schema/containment) with empty
stdout and `P11`-sanitized stderr guidance"; rfc-reader.ts:1273-1278,
:1198; test plan :53 "every mode (`0099 --held`, the header view `0099`,
`--toc`, `--section Summary --json`, `0099 --json` and
`0099 --reqs --json`) exits 3 naming the file, as for any supplement" and
"the text output of `--full`, `--section` and `--req` is byte-identical
with and without the held file, also when the held file is malformed".
Resolution condition: REQ-GOV-095 names the closed set of modes that exit
3 on a held path failing the REQ-GOV-064 containment or regular-file
checks, and states the outcome of every other mode (text --header,
--full, --req with and without an RFC argument, --reqs, --range; --list;
--query), either exit 0 with output unchanged or exit 3. Test plan :53
uses the same set: its control list matches it one for one and, for
each listed mode and each of the three containment fixtures (symbolic
link, file under a symlinked directory, directory), asserts exit 3,
empty stdout and P11-sanitized stderr naming the file; the byte-identity
clause says whether "malformed" covers those fixtures; and one control
covers a mode outside the set (for example text 0099 --full) with its
stated outcome. The environment row :26 names which of its modes expect
exit 3.
```

## REV-0040-04: Disposition Ledger

`DISPOSITION-LEDGER: complete`: both RFC-0040 entries of the Round 4
ledger use an allowed disposition with `P11`-clean evidence, and each
`Fixed` entry holds on disk at the pin. Round 1 to Round 4 entries closed
earlier, including the five `Held` rows of
`docs/engineering/rfcs/0040-governance-lifecycle-held.md`, stay closed and
are not repeated.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R4-COR-01` | `COR` | `Fixed` (met; closed) | `eb6e4d2f`; test plan `:27`, the `REQ-GOV-096 environment:` row, also runs `npm run check:refs -- <held file>`, `check:refs --staged` and `npm run audit:refs` as real subprocesses in the disposable repositories on macOS, Windows 11 and Ubuntu LTS, with exit `0` for a held row citing a superseded `REQ-*` ID and exit `1` for the same text in `rfcs/0099-sample.md` or a non-held supplement; both subjects of `REQ-GOV-096` (`:170`) now have an environment row. Confirmed by Passes 0, 1, 3 and 4 |
| `R4-COR-02` | `COR` | `Fixed` (met as worded; closed) | `eb6e4d2f`; RFC-0040 `:155` lists the held entry "in every `--json` supplements array the reader prints" and states the containment outcome for the default view under `--json`; test plan `:53` adds `0099 --json` and `0099 --reqs --json` with symbolic-link, symlinked-directory and directory controls. The over-reach of "every mode" is `R5-COR-01` |

The doc-review fixes of `16dcafd0` (test plan header list, the v1.15
`Versions:` wording "both requirements", a rewrap at `:581`, and
`--section Summary --json` in the `REQ-GOV-095 environment:` row) carry
no finding ID and change no requirement; each reads as the ledger states.

`R5-COR-01` is new in this round and has no ledger row yet.

## REV-0040-05: Verification evidence

- `git rev-parse HEAD` in the worktree printed the pinned commit;
  `git rev-parse origin/main` printed `47112b73...`; `git status
  --porcelain` printed nothing before dispatch and after every worker
  returned.
- `git log --oneline 1488b3b6..16dcafd0` listed `eb6e4d2f`, `ea63fff6`,
  `e726b00f`, `011ec5b1`, `453e5d21` and `16dcafd0`; the RFC-0040 files,
  test plan, held file, templates, `rfcs/AGENTS.md` and
  `agents/prompts/rfc-writer.md` were read from
  `git diff 1488b3b6..16dcafd0` over those paths.
- The orchestrator read the `origin/main` copies of the `rfc-reviewer`
  skill, prompt and profile, `RRR-TEMPLATE.md` and `HELD-TEMPLATE.md` at
  the pin, the Round 4 report, the Round 4 Disposition Ledger and the
  `#525` issue text (`npm run --silent issue:view -- 525`).
- The orchestrator confirmed the `R5-COR-01` code evidence with a search
  of `tools/governance/src/rfc-reader.ts` (`:682`, `:1273`, `:1277`,
  `:1278`).
- `git grep` at the pin found `D2f16-023`, `D2f16-026`, `D2f16-035`,
  `D2f16-036`, `D2f16-037`, `D2f16-040`, `D2f16-041` and `D2f16-048` in
  `docs/decisions.md`; Pass 0 confirmed `D2f16-035` and `D40ff-008`, the
  only `D*` IDs cited in `REQ-GOV-095` and `096` (`REQ-GOV-034`).
- Pass workers ran read-only checks at the pin, one at a time:
  `npm run --silent check:refs --` on the held file, the RFC and the test
  plan (0 blocking); `npm run --silent audit:reviews` (exit 0);
  `npm run --silent governance:sync -- --check` (exit 0, size advisory on
  `active-decisions.md` unrelated to this change);
  `npm run --silent rfc -- 40 --toc` (held file not listed, as expected
  before `REQ-GOV-095` ships) and `npm run --silent rfc -- 40 --held`
  (exit 2, unknown option, as expected before the second pull request).
- Pass workers wrote nothing in the repository, ran no git mutation and
  launched no agent; their reports show no truncated read and no
  compaction.
- This report was written at its assigned path, and no other repository
  file was changed. It was then checked with `npm run check:review` on
  this path.
