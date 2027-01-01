# Held Findings Template (`HELD-TEMPLATE`)

Canonical single-source layout for an RFC's held file and its applied record
(`P17`, `D2f16-035`, [RFC-0000](../../../rfcs/0000-rfc-process.md)
`REQ-GOV-035`). Specifications, prompts, skills and checks reference this
file. `tools/repo-check/src/review-reports.ts` (`npm run audit:reviews`)
checks held and applied files against it, and
`tools/md-lint/src/pr-review-check.ts` (`npm run ci:doc-review`) checks the
pull request line.

## Held file

An RFC's held file lives at `docs/engineering/rfcs/<NNNN>-<slug>-held.md`,
where `rfcs/<NNNN>-<slug>.md` is the RFC. It exists only while it holds 1 to
12 rows, has no H2 headings and no `## Supplements` entry in its RFC, and
holds exactly this layout:

```markdown
# RFC-<NNNN> Held: <Title>

- Supplement to: [RFC-<NNNN>](../../../rfcs/<NNNN>-<slug>.md)
- Normative status: Non-normative queue of accepted findings not yet applied

| Key | Code | Location | Change |
| --- | --- | --- | --- |
| <key> | <REC, RISK or OBS> | <path>[#<anchor>] | <one-line text edit> |
```

## Row fields

| Field | Rule |
| --- | --- |
| `Key` | `<report stem> <finding ID>` for a finding in a committed report under `docs/engineering/reviews/rfcs/`, where the stem is the report's file name without `.md`, or `<D*> <n>` for the n-th item a `docs/decisions.md` row queued; unique within the file |
| `Code` | `REC`, `RISK` or `OBS`: the code inside a report finding ID, or the code the decision gives its item |
| `Location` | One file of the RFC, `rfcs/<NNNN>-<slug>.md` or `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` other than the held file, with an optional `#<heading anchor>` |
| `Change` | One line of at most 200 characters stating the text edit |

A finding that needs code, tests or a file outside its RFC goes to an issue
and gets no row.

## Who adds rows

The calling session of a review, or the author of the decision that queues
an item, adds rows after the round or decision is committed. Reviewers
propose rows in their findings and write no held file. At 12 rows the
calling session sends further findings to an issue or applies the queue by
amending the RFC.

## Pull request line

A pull request that adds rows names them under `## RFC review`, one line
per RFC, after the verdict block, exemption line or `N/A`, separated from it
by a blank line:

```text
Held added: RFC-<NNNN>: <key>; <key>
```

## Applying the queue

A pull request that changes `rfcs/<NNNN>-<slug>.md` applies every row its
held file holds at `<mergeBase>`, then moves those rows, unchanged and in
the layout above, to
`docs/engineering/reviews/rfcs/<NNNN>-<slug>-held-applied-<YYYY>-<MM>-<DD>.md`,
dated with the UTC date of the move. When that path already holds a file,
the new file adds the UTC time as `-<HH>-<MM>`. The held file keeps only the
rows the same pull request names on `Held added:`, and is deleted when it
keeps none. The applied file stays as committed, as a review report does.
