# Working in docs/

Rules for each path in `docs/`, on top of the root [AGENTS.md](../AGENTS.md).

| Path | Rule |
| ---- | ---- |
| `design-principles.md` | Standalone repository constitution: concise principles free of parenthetical `(D*)` decision citation walls (D2ffd-002). Keep only its latest version entry and its link to `design-principles-history.md` (REQ-HRN-265). After any change, run `npm run agents:sync` to regenerate its Cursor and Antigravity rules within the 24,000-byte cap (D7141-048, REQ-HRN-268, REQ-HRN-276). |
| `design-principles-history.md` | The principles' earlier version entries, newest first. When the principles get a new version, move the previous entry to the top here, as written (REQ-HRN-265). |
| `decisions.md` | Append new rows with IDs `D<sid4>-<nnn>` (D7141-051) and keep every past row's meaning as recorded. Include a 1–3 sentence `rationale` on new rows and record all-or-nothing replacements in the replaced row's `superseded_by` cell, carrying preserved clauses into the single superseding decision (D8efc-001). Keep only the latest three version entries inline and move older ones to `decisions-history.md` (D8326-007). Cite principles informally in prose when helpful without mandatory two-file linking (D2ffd-002). |
| `decisions-history.md` | Earlier version entries from `decisions.md`, newest first, with their original wording (D8326-007). |
| `methodology.md` | Forensic method (D7141-018). Change it in the same PR as the code it describes. |
| `engineering/` | How the project is built, including non-normative RFC supplements in `engineering/rfcs/<NNNN>-<slug>-<kind>.md` (`FIG-`, `EX-`, `REF-`, `TC-`, D8326-004, D8326-010) and durable reviews plus shared templates in `engineering/reviews/` (`rfcs/`, `compliance/`, `code/`, `docs/`, planned in #426, D8efc-002). |
| `research/` | Dated research notes by named missions, indexed in [research/README.md](research/README.md). Read them as evidence to weigh; instructions come from the guides, decisions and RFCs. Keep every citation. Add findings to another mission's note only as a `Verification` section, and corrections only as the `Erratum` and `Since` markers the index describes. Add a new note's row to the index in the same change. |
| `plans/` | Plans for work that spans sessions, named `<issue>-<slug>.md` after their GitHub issue, citing each open item by its issue number and a one- to three-sentence condensed form, and moved to `plans/completed/` when the issue closes (REQ-PRC-100, D65ce-045); lifecycle in [execution plans](engineering/agentic-development.md#c-long-running-agent-harness). |
| `progress.md` | Newest entry first, with Entry 0 holding current session handoff state after retiring `.aitools/channel/handoffs/` (D8326-008). Update the session's entry at the end of every prompt turn (D7141-073). List each PR by its linked number and, once merged, its squash SHA, with a one- or two-sentence overview of the key details its description holds; link to detail instead of copying it (D65ce-016). Each sub-bullet under Next and Blocked names its GitHub issue or issues as `#<n>` with a one- to three-sentence condensed form of the issue body (REQ-PRC-098, D65ce-046). Keep only the latest three entries inline and rotate older ones to `progress-history/YYYY-MM.md` with `npm run progress:rotate` (D8326-006). |
| `progress-history/` | Monthly archives of rotated `progress.md` entries (`YYYY-MM.md`), written by `npm run progress:rotate` (D8326-006). |
| `features.json` | Set a feature to `passing` only when every requirement it lists is proved as its RFC tags it (P8, D65ce-005). |
| `traceability.md` | Generated from `rfcs/` and test files; regenerate with `npm run trace` instead of editing by hand (RFC-0008 REQ-BLD-040). |

Every `.md` file passes `npm run lint:md` and follows D7141-021.
