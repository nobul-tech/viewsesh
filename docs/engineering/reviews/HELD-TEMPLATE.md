# Held Findings Template (`HELD-TEMPLATE`)

Canonical single-source layout for an RFC's held file and its applied record
(`P17`, `D2f16-035`, [RFC-0000](../../../rfcs/0000-rfc-process.md)
`REQ-GOV-035`). Specifications, prompts, skills and checks reference this
file. `tools/repo-check/src/review-reports.ts` (`npm run audit:reviews`)
checks held and applied files against the working-tree copy of this file,
and `tools/md-lint/src/pr-review-check.ts` (`npm run ci:doc-review`) checks
pull requests against the copy at `<mergeBase>` under `--range`, or at
`<head>` when `<mergeBase>` has none. Both read the two `markdown` fences
below, under `## Held file` and `## Applied file`, as the layouts, and exit
`2` when either fence is missing, repeated or unclosed.

## Held file

An RFC's held file lives at `docs/engineering/rfcs/<NNNN>-<slug>-held.md`,
where `rfcs/<NNNN>-<slug>.md` is the RFC. It exists only while it holds 1 to
12 rows, has no H2 headings, and holds exactly this layout:

```markdown
# RFC-<NNNN> Held: <Title>

- Supplement to: [RFC-<NNNN>](../../../rfcs/<NNNN>-<slug>.md)
- Normative status: Non-normative queue of accepted findings not yet applied

| Key | Code | Location | Change |
| --- | --- | --- | --- |
| <key> | <REC, RISK or OBS> | <path>[#<anchor>] | <one-line text edit> |
```

`<Title>` is the RFC's title from its `# RFC-<NNNN>: <Title>` heading.

## Applied file

The amendment that applies the queue moves its rows, unchanged, into
`docs/engineering/reviews/rfcs/<NNNN>-<slug>-held-applied-<YYYY>-<MM>-<DD>.md`,
which holds at least one row and names the RFC without a link, so the
record stays valid after the RFC is renamed or deleted:

```markdown
# RFC-<NNNN> Held applied: <Title>

- Supplement to: RFC-<NNNN>
- Normative status: Non-normative record of findings applied by the change that moved them

| Key | Code | Location | Change |
| --- | --- | --- | --- |
```

The date is the UTC date of the move. When that path already holds a file,
the name adds the UTC time as `-<HH>-<MM>`; when that path holds a file too,
the author waits for the next minute. `<slug>` is the RFC's slug at
`<head>`, or at `<mergeBase>` when the pull request deletes the RFC. The
applied file keeps the RFC's title at the move; the checks validate only
the applied file's H1 grammar and RFC number.

## Row fields

| Field | Rule |
| --- | --- |
| `Key` | `<report stem> <finding ID>`, where the stem is a report file name under `docs/engineering/reviews/rfcs/` without `.md` and the finding ID's code is the row's `Code`; or `<D*> RFC-<NNNN>` with `Code` `REC`, naming the held file's RFC. Unique within the file. When a pull request adds the row, its key resolves as RFC-0000 "Held findings" states |
| `Code` | `REC`, `RISK` or `OBS` |
| `Location` | A path of the RFC's files, `rfcs/<NNNN>-<slug>.md` or `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` with `<kind>` one of `diagrams`, `examples`, `reference`, `rollout`, `history` or `test-plan`, written with forward slashes and optionally followed by `#` and an anchor of lowercase letters, digits and hyphens. The checks compare `<NNNN>` and this form, never the slug |
| `Change` | One line of at most 200 characters stating a text edit in the author's own words, with permanent identifiers only, `P11`-clean, and no Markdown link, image or HTML; a file is named by its path in backticks |

`npm run check:review` and `npm run audit:reviews` check the `Key` grammar
and uniqueness, the `Code`, the `Location` form, and these `Change` rules:
at most 200 characters, the character bounds of RFC-0000 "Hostile-input
bounds", and no Markdown link, image or HTML tag. The author's own words,
permanent identifiers, `P11` cleanliness and backticked paths are duties of
the author and of the reviewer of the pull request that adds the row.

Later changes on `main`, such as a superseded decision, a removed
supplement or a renamed RFC, leave committed rows valid; the amending
author judges each row when applying it. A finding that needs code, tests,
a requirement row or a file outside its RFC goes to an issue and gets no
row. A held `RISK` has the session commander as its owner and the next
amendment of the RFC as its trigger.

## Who adds rows

The calling session of a review, or the author of the decision that queues
an item, adds rows after the round or decision is committed. Reviewers
propose rows inside a finding entry with one line,
`Proposed held row: <Location> | <Change>`, and write no held file. At 12
rows the calling session sends further findings to an issue or applies the
queue by amending the RFC. Queue a one- or two-word wording fix as a row
rather than opening a pull request for it.

## Pull request line

A pull request that adds rows names them under `## RFC review`, one line
per RFC, after the verdict block, exemption line or `N/A`, separated from it
by a blank line; the verdict-block and exemption parsers skip these lines:

```text
Held added: RFC-<NNNN>: <key>; <key>
```

The line is `Held added: RFC-<NNNN>:`, a space, and one or more keys, each
key after the first preceded by `;` and a space. Each key is one entry and
names a row the pull request adds to that RFC's held file.
`npm run ci:doc-review` fails a line outside this grammar and a key the pull
request does not add.

## Applying the queue

When the held file holds rows at `<mergeBase>`, a pull request that
changes, renames or deletes `rfcs/<NNNN>-<slug>.md`, mechanical edits
included, applies every one of them, checking each `Change` against its
cited finding, then moves them into a new applied file. The held file keeps
only the rows the same pull request names on `Held added:`, under the RFC's
slug at `<head>`, and is deleted when it keeps none; a pull request that
deletes the RFC keeps none. The applied file stays as committed, as a
review report does. When the applied rows edit a normative section of the
RFC, the pull request records a verdict block under RFC-0000
`REQ-GOV-025`.
