export const meta = {
  name: 'doc-review',
  description: 'Run the saved doc-reviewer prompt over Markdown files in parallel, then re-review fixed files until they pass',
  whenToUse: 'After writing or changing Markdown files. args: { repo: "<absolute repo path>", files: ["relative/path.md", ...], preamble?: "<caller delegation duties>", maxRounds?: 2 }',
  phases: [
    { title: 'Review', detail: 'one independent reviewer per file' },
    { title: 'Re-review', detail: 'a fresh reviewer for each file the last round changed' },
  ],
}

// Saved workflow for RFC-0005 (REQ-HRN-015). The prompt lives in
// agents/prompts/doc-reviewer.md; this script only fans it out.

const VERDICT = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['pass', 'fixed', 'needs-author'] },
    file: { type: 'string' },
    linesBefore: { type: 'integer' },
    linesAfter: { type: 'integer' },
    changes: { type: 'array', items: { type: 'string' } },
    duplicatesElsewhere: { type: 'array', items: { type: 'string' } },
    needsAuthor: { type: 'array', items: { type: 'string' } },
  },
  required: ['verdict', 'file', 'changes', 'duplicatesElsewhere', 'needsAuthor'],
}

if (!args || !args.repo || !Array.isArray(args.files) || args.files.length === 0) {
  throw new Error('doc-review needs args { repo, files: [...] }')
}

const repo = args.repo.replace(/\/$/, '')
const maxRounds = args.maxRounds || 3
const preamble = args.preamble || ''

function prompt(file, round) {
  return `${preamble}

# Doc review: ${file} (round ${round})

Read ${repo}/agents/prompts/doc-reviewer.md in full and follow it exactly;
it is your instruction set. Review this file: ${repo}/${file}

You did not write this file and have not seen earlier reviews of it. Edit no
other file. If your instructions name a scratch directory, use a subdirectory
named ${file.replace(/[^A-Za-z0-9]+/g, '-')}-r${round} inside it, because
parallel reviewers share that directory. Return the output block's fields as
structured output.`
}

const results = {}
let pending = args.files.slice()

for (let round = 1; round <= maxRounds && pending.length > 0; round++) {
  phase(round === 1 ? 'Review' : 'Re-review')
  const verdicts = await parallel(pending.map((file) => () =>
    agent(prompt(file, round), {
      label: `doc-review:${file}:r${round}`,
      phase: round === 1 ? 'Review' : 'Re-review',
      schema: VERDICT,
    })))
  const next = []
  verdicts.forEach((v, i) => {
    const file = pending[i]
    if (!v) {
      results[file] = { verdict: 'needs-author', file, changes: [], duplicatesElsewhere: [], needsAuthor: ['reviewer failed'] }
      return
    }
    results[file] = { ...v, round }
    if (v.verdict === 'fixed') next.push(file)
  })
  log(`round ${round}: ${verdicts.filter(Boolean).length}/${pending.length} reviewed, ${next.length} changed`)
  pending = next
}

if (pending.length > 0) log(`still changing after ${maxRounds} rounds: ${pending.join(', ')}`)

return { results, unconverged: pending }
