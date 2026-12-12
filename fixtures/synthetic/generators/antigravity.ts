// Antigravity fixtures: conversations/*.db sets as SQL sources, plain
// transcripts, sidecars, and .pb files built at test time (RFC-0003 Design,
// "Adapters", "Claim rules", "Records"; test plan rows for REQ-ING-005, 006,
// 010, 012 and 019). Structure from research 7141-17 sections 5, 6 and 8 and
// 7141-3 section 2; paths inside input/ are relative to the store root
// (~/.gemini/antigravity-cli/ for the CLI cases, ~/.gemini/antigravity/ for
// the App cases). Every value comes from the seed or the reserved values
// (fixtures/synthetic/README.md rules 3 and 4). Mission f498-3-antigravity.

import { conversationSql, FULL_SCRIPT, makeSteps, SHORT_SCRIPT, secondsIso, transcriptLine } from './antigravity/conversation.ts';
import type { CaseSpec } from './lib/case.ts';
import { jsonl } from './lib/jsonl.ts';
import { encode } from './lib/protobuf.ts';
import { Rng } from './lib/rng.ts';
import { EPOCH_MS, fixturePath, fixtureUuid, isoAt, MARKER, MARKER_KEY, sentence, words } from './lib/values.ts';

const GENERATOR = 'fixtures/synthetic/generators/antigravity.ts';
const HARNESS = 'antigravity';

const SQL_NOTES = [
  'The .db is never committed: input/conversations/<cascade_id>.db.sql is its SQL source, built with node:sqlite by materializeCase at test time (README rule 5).',
  'Kept from 7141-17 section 6.1: the DDL of the seven tables and two indexes, page size 32768, WAL journal mode, user_version 1, trajectory_type 4 and source 17. A SQL source cannot reproduce the page layout, free pages or a live -wal/-shm pair.',
  'Protobuf blobs are written by lib/protobuf.ts from the field numbers of 7141-17 section 6.2: metadata 1.{1,2} created_at seconds and nanoseconds, 3 source, 9 usage (2 input, 3 output, 5 cache-read, 7 response id, 9 thinking tokens) on PLANNER_RESPONSE, 12 an execution id; step_payload 1 type, 4 status, 5 the metadata byte for byte.',
  'Inferred or left out: the per-type payloads (step_payload fields 19, 20 and 140) hold one string at inner field 1 as a stand-in, because their inner layout is unknown; metadata fields 6, 7, 8, 20, 26, 32 and 35, the usage constants 9.1 and 9.6, the large executor configuration and the trajectory_metadata_blob strings are unknown in meaning and left out or reduced to one lorem string.',
  'Marker: the SQL source holds no JSON record, so the guard needs none; its header comment names viewsesh-synthetic-fixture. Model ids are synthetic (viewsesh-fixture-model), not the model the research sessions used.',
];

// ---- conversation-db ----

function conversationDb(): CaseSpec {
  const seed = `${HARNESS}/conversation-db`;
  const rng = new Rng(seed);
  const cascadeId = fixtureUuid(seed, 'cascade');
  const steps = makeSteps(rng.fork('steps'), FULL_SCRIPT, rng.range(3600, 7200) * 1000);
  return {
    harness: HARNESS,
    name: 'conversation-db',
    generator: GENERATOR,
    requirements: ['REQ-ING-006', 'REQ-ING-007', 'REQ-ING-009', 'REQ-ING-010', 'REQ-ING-012', 'REQ-ING-025', 'REQ-ING-026', 'REQ-ING-029', 'REQ-ING-030'],
    purpose:
      'A CLI conversations/<cascade_id>.db set of two turns with a failed tool step (GENERIC, status ERROR, error_details), a transient API error (ERROR_MESSAGE, source SYSTEM) and a resumed turn (USER_INPUT then SYSTEM_MESSAGE), as research 7141-17 section 8.6 lists.',
    expected:
      `Identity antigravity:${cascadeId} from trajectory_meta (session native ID ${cascadeId}). One sqlite-row record per row of every table, in table-name byte order, then rowid order. ` +
      `steps rows: kind step, natural key ${cascadeId}:<idx>, role tool for step type 132 (GENERIC), else by metadata field 3 (MODEL assistant, USER_EXPLICIT user, SYSTEM harness); primary timestamp from metadata field 1 with nanosecond precision. ` +
      'Rows of battle_mode_infos (none), executor_metadata (2), gen_metadata (6), parent_references (none), trajectory_meta (1) and trajectory_metadata_blob (1): kind = table name in kebab case, role harness, no timestamp. ' +
      'Unnamed protobuf fields are listed as uninterpreted (REQ-ING-009).',
    notes: SQL_NOTES,
    files: [{ path: `input/conversations/${cascadeId}.db.sql`, content: conversationSql(rng.fork('sql'), seed, cascadeId, steps) }],
  };
}

// ---- missing-required-table ----

const EXTRA_TABLE = 'viewsesh_fixture_extra';

function missingRequiredTable(): CaseSpec {
  const seed = `${HARNESS}/missing-required-table`;
  const rng = new Rng(seed);
  const lackingId = fixtureUuid(seed, 'cascade-without-steps');
  const extraId = fixtureUuid(seed, 'cascade-with-extra-table');
  const emptyMetaId = fixtureUuid(seed, 'cascade-without-meta-row');
  const blankCascadeId = fixtureUuid(seed, 'cascade-with-empty-id');
  const duplicateMetaId = fixtureUuid(seed, 'cascade-with-two-meta-rows');
  const lackingSteps = makeSteps(rng.fork('steps-lacking'), SHORT_SCRIPT, rng.range(3600, 7200) * 1000);
  const extraSteps = makeSteps(rng.fork('steps-extra'), SHORT_SCRIPT, rng.range(3600, 7200) * 1000);
  const emptyMetaSteps = makeSteps(rng.fork('steps-empty-meta'), SHORT_SCRIPT, rng.range(3600, 7200) * 1000);
  const blankSteps = makeSteps(rng.fork('steps-blank-id'), SHORT_SCRIPT, rng.range(3600, 7200) * 1000);
  const dupSteps = makeSteps(rng.fork('steps-dup-meta'), SHORT_SCRIPT, rng.range(3600, 7200) * 1000);
  const extraRows = [0, 1].map((i) => ({
    key: `${words(rng, 1)}-${i}`,
    value: encode([{ no: 1, bytes: words(rng, 3) }]),
  }));
  return {
    harness: HARNESS,
    name: 'missing-required-table',
    generator: GENERATOR,
    requirements: ['REQ-ING-005', 'REQ-ING-006', 'REQ-ING-024', 'REQ-ING-025', 'REQ-ING-026'],
    purpose:
      'Five CLI sets: one without the required steps table (REQ-ING-005), three with missing, empty or duplicate trajectory_meta identity rows (REQ-ING-024), ' +
      'and one complete set with an eighth table that no adapter knows (REQ-ING-006, 025, 026).',
    expected:
      `Sets ${lackingId} (no steps table), ${emptyMetaId} (no trajectory_meta row), ${blankCascadeId} (empty cascade_id) and ${duplicateMetaId} (two trajectory_meta rows): ` +
      'no record; stored with a no-identity observation (REQ-ING-024, REQ-DED-008). ' +
      `Set ${extraId}: identity antigravity:${extraId}; records as in conversation-db, plus one sqlite-row record per row of ${EXTRA_TABLE} (kind viewsesh-fixture-extra, role harness, no timestamp), in table-name byte order.`,
    notes: [
      ...SQL_NOTES,
      `The set without steps keeps trajectory_meta and the five other tables; its gen_metadata and executor_metadata rows still describe a short turn. ` +
        `The three bad-identity sets keep all seven tables with 0, 1 (empty cascade_id) and 2 trajectory_meta rows. The extra table ${EXTRA_TABLE} (key text, value blob) is synthetic; no real store has it.`,
    ],
    files: [
      {
        path: `input/conversations/${lackingId}.db.sql`,
        content: conversationSql(rng.fork('sql-lacking'), seed, lackingId, lackingSteps, { omitSteps: true }),
      },
      {
        path: `input/conversations/${extraId}.db.sql`,
        content: conversationSql(rng.fork('sql-extra'), seed, extraId, extraSteps, { extra: { name: EXTRA_TABLE, rows: extraRows } }),
      },
      {
        path: `input/conversations/${emptyMetaId}.db.sql`,
        content: conversationSql(rng.fork('sql-empty-meta'), `${seed}/empty-meta`, emptyMetaId, emptyMetaSteps, { trajectoryMetaRows: [] }),
      },
      {
        path: `input/conversations/${blankCascadeId}.db.sql`,
        content: conversationSql(rng.fork('sql-blank-id'), `${seed}/blank-id`, blankCascadeId, blankSteps, {
          trajectoryMetaRows: [{ trajectoryId: fixtureUuid(`${seed}/blank-id`, 'trajectory'), cascadeId: '' }],
        }),
      },
      {
        path: `input/conversations/${duplicateMetaId}.db.sql`,
        content: conversationSql(rng.fork('sql-dup-meta'), `${seed}/dup-meta`, duplicateMetaId, dupSteps, {
          trajectoryMetaRows: [
            { trajectoryId: fixtureUuid(`${seed}/dup-meta`, 'trajectory-1'), cascadeId: duplicateMetaId },
            { trajectoryId: fixtureUuid(`${seed}/dup-meta`, 'trajectory-2'), cascadeId: duplicateMetaId },
          ],
        }),
      },
    ],
  };
}

// ---- plain-transcripts ----

function plainTranscripts(): CaseSpec {
  const seed = `${HARNESS}/plain-transcripts`;
  const rng = new Rng(seed);
  const cascadeId = fixtureUuid(seed, 'cascade');
  const steps = makeSteps(rng.fork('steps'), FULL_SCRIPT, rng.range(3600, 7200) * 1000);
  const plain = jsonl(steps.map((s) => transcriptLine(s, false)));
  const full = jsonl(steps.map((s) => transcriptLine(s, true)));
  const logs = `input/brain/${cascadeId}/.system_generated/logs`;
  return {
    harness: HARNESS,
    name: 'plain-transcripts',
    generator: GENERATOR,
    requirements: ['REQ-ING-004', 'REQ-ING-006', 'REQ-ING-008', 'REQ-ING-012', 'REQ-ING-028', 'REQ-ING-031', 'REQ-ING-033'],
    purpose:
      'The CLI plain transcripts of one conversation: transcript.jsonl (tool arguments as strings) and transcript_full.jsonl (arguments with their JSON types), sharing line 1, and their byte-identical chunk copies (7141-17 sections 5 and 6.3).',
    expected:
      'Each of the four files routes to antigravity by its first line and gets one record per line: kind step, role by type and source (GENERIC tool; MODEL assistant; USER_EXPLICIT user; SYSTEM harness), no natural key, primary timestamp created_at (seconds). ' +
      'Identity antigravity:anon:<line hash of line 1> for all four, so transcript.jsonl and transcript_full.jsonl are two divergent versions of one transcript and each chunk copy is another occurrence of its file. ' +
      `Link to a store by path-id: brain/${cascadeId}/ (no store in this case, so the link is reported unresolved). Argument values keep their source types: every argument is a string in transcript.jsonl, while transcript_full.jsonl keeps a boolean and an integer.`,
    notes: [
      `Marker: the top-level key ${MARKER_KEY} = ${MARKER} on every line (the antigravity signature needs only its five keys present).`,
      'Same step script as conversation-db, with its own seed and cascade id: the failed read_file step is status ERROR with an error and no content; the transient ERROR_MESSAGE has an error; the resumed turn has a SYSTEM_MESSAGE.',
      'Keys from 7141-17 section 6.3: step_index, source, type, status, created_at, content, error, tool_calls ({name, args}), and on PLANNER_RESPONSE model, input_tokens, output_tokens and cache_read_tokens. No thinking key (the CLI wrote none). Tool and argument names are the ones 7141-17 lists; their values are synthetic.',
      'Left out: the brain/<id>/scratch/ and .user_uploaded/ directories (empty in 7141-17; git keeps no empty directory).',
    ],
    files: [
      { path: `${logs}/transcript.jsonl`, content: plain },
      { path: `${logs}/transcript_full.jsonl`, content: full },
      { path: `${logs}/chunks/transcript/00000000.jsonl`, content: plain },
      { path: `${logs}/chunks/transcript_full/00000000.jsonl`, content: full },
    ],
  };
}

// ---- overview-txt (App store) ----

function overviewTxt(): CaseSpec {
  const seed = `${HARNESS}/overview-txt`;
  const rng = new Rng(seed);
  const cascadeId = fixtureUuid(seed, 'cascade');
  // Full App step sequence; overview.txt keeps only USER_INPUT and PLANNER_RESPONSE (7141-3 section 2.2).
  const types = [
    'USER_INPUT',
    'PLANNER_RESPONSE',
    'RUN_COMMAND',
    'PLANNER_RESPONSE',
    'VIEW_FILE',
    'PLANNER_RESPONSE',
    'USER_INPUT',
    'LIST_DIRECTORY',
    'PLANNER_RESPONSE',
  ];
  let seconds = Math.floor(EPOCH_MS / 1000) + rng.range(3600, 7200);
  const lines: Record<string, unknown>[] = [];
  types.forEach((type, idx) => {
    seconds += rng.range(1, 60);
    if (type !== 'USER_INPUT' && type !== 'PLANNER_RESPONSE') return;
    const line: Record<string, unknown> = {
      step_index: idx,
      source: type === 'USER_INPUT' ? 'USER_EXPLICIT' : 'MODEL',
      type,
      status: 'DONE',
      created_at: secondsIso(seconds),
    };
    const next = types[idx + 1];
    if (type === 'USER_INPUT') line.content = sentence(rng);
    else if (next === 'RUN_COMMAND') {
      line.tool_calls = [{ name: 'run_command', args: { CommandLine: `echo ${words(rng, 2)}`, toolAction: words(rng, 2), toolSummary: words(rng, 3) } }];
    } else if (next === 'VIEW_FILE') {
      line.tool_calls = [
        { name: 'view_file', args: { AbsolutePath: fixturePath('project', `${words(rng, 1)}.txt`), toolAction: words(rng, 2), toolSummary: words(rng, 3) } },
      ];
    } else if (next === 'LIST_DIRECTORY') {
      line.thinking = sentence(rng);
      line.tool_calls = [{ name: 'list_dir', args: { DirectoryPath: fixturePath('project'), toolAction: words(rng, 2), toolSummary: words(rng, 3) } }];
    } else {
      line.thinking = sentence(rng);
      line.content = sentence(rng, 6, 16);
    }
    line[MARKER_KEY] = MARKER;
    lines.push(line);
  });
  return {
    harness: HARNESS,
    name: 'overview-txt',
    generator: GENERATOR,
    requirements: ['REQ-ING-004', 'REQ-ING-012', 'REQ-ING-031'],
    purpose:
      'An App-store overview.txt (7141-3 section 2.2): JSON Lines in the transcript schema holding only the USER_INPUT and PLANNER_RESPONSE steps, so step_index has gaps.',
    expected:
      'Claimed by the router rule **/brain/*/.system_generated/logs/overview.txt and routed to antigravity by line 1; one record per line: kind step, role user (USER_EXPLICIT) or assistant (MODEL), primary timestamp created_at, identity antigravity:anon:<line hash of line 1>. The step_index gaps are kept as written; no record is invented for them.',
    notes: [
      `Marker: the top-level key ${MARKER_KEY} = ${MARKER} on every line.`,
      'App layout (store root ~/.gemini/antigravity/): the CLI writes no overview.txt (7141-17 section 7, row 19), so this case is separate from plain-transcripts.',
      'App lines carry no model id or token counts, may carry thinking, and every tool argument is a string, with toolAction and toolSummary (7141-3 section 2.5). The App tool names and argument names here are synthetic guesses: 7141-3 names the step types, not the tools.',
    ],
    files: [{ path: `input/brain/${cascadeId}/.system_generated/logs/overview.txt`, content: jsonl(lines) }],
  };
}

// ---- pb-preserved (App store) ----

function pbPreserved(): CaseSpec {
  const seed = `${HARNESS}/pb-preserved`;
  const rng = new Rng(seed);
  const cascadeId = fixtureUuid(seed, 'cascade');
  const implicitId = fixtureUuid(seed, 'implicit');
  // Sizes: an AES-256-GCM file is its plaintext plus 28 bytes (12 nonce, 16 tag; 7141-3 section 2.3).
  const conversationSize = rng.range(1500, 3000) + 28;
  const implicitSize = rng.range(200, 400) + 28;
  return {
    harness: HARNESS,
    name: 'pb-preserved',
    generator: GENERATOR,
    requirements: ['REQ-ING-019', 'REQ-ING-035', 'REQ-DED-009'],
    purpose:
      'Legacy App conversations/<id>.pb and implicit/<id>.pb files as random bytes: the adapter claims and preserves them, holds no key and decrypts nothing (D7141-025).',
    expected:
      'Both files claimed by antigravity as preserved files: stored byte for byte with identity preserved:<file hash>, one byte-range record covering the whole file and a preserved observation (REQ-DED-009), with no key read and no decryption attempted (REQ-ING-035).',
    notes: [
      'Both .pb files are random bytes from Rng, built at test time and never committed (README rule 5; a .pb name is G1 in the corpus guard). No encryption is reproduced: they are not AES-256-GCM output of any plaintext, so no key could open them.',
      'Marker: none; the files are random bytes with no record shape and are never committed.',
      'Left out: a .db beside a .pb of the same id (the fork rule of 7141-3 section 2.7 is not a v0.1 requirement).',
    ],
    files: [],
    builtAtTest: [
      {
        path: `input/conversations/${cascadeId}.pb`,
        description: `${conversationSize} random bytes from Rng('${seed}/conversation-pb'), standing in for an encrypted legacy conversation`,
        build: () => new Rng(seed).fork('conversation-pb').bytes(conversationSize),
      },
      {
        path: `input/implicit/${implicitId}.pb`,
        description: `${implicitSize} random bytes from Rng('${seed}/implicit-pb'), standing in for an encrypted background record`,
        build: () => new Rng(seed).fork('implicit-pb').bytes(implicitSize),
      },
    ],
  };
}

// ---- sidecars (App store) ----

function sidecars(): CaseSpec {
  const seed = `${HARNESS}/sidecars`;
  const rng = new Rng(seed);
  const cascadeId = fixtureUuid(seed, 'cascade');
  const brain = `input/brain/${cascadeId}`;
  const sys = `${brain}/.system_generated`;
  const startMs = rng.range(3600, 7200) * 1000;
  const messageIds = [0, 1].map((i) => fixtureUuid(seed, `message-${i}`));
  const messageFiles = messageIds.map((id, i) => ({
    path: `${sys}/messages/${id}.json`,
    content: `${JSON.stringify(
      {
        id,
        sender: words(rng, 1),
        recipient: words(rng, 1),
        priority: i,
        timestamp: isoAt(startMs + i * 60_000),
        content: sentence(rng),
        hideFromUser: i === 1,
      },
      null,
      2,
    )}\n`,
  }));
  const read: Record<string, boolean> = {};
  messageIds.forEach((id, i) => {
    read[id] = i === 0;
  });
  // A nanosecond epoch above 2^53, written as JSON number text (REQ-ING-008 keeps every digit).
  const lastRead = (BigInt(EPOCH_MS + startMs) * 1_000_000n + BigInt(rng.int(1_000_000))).toString();
  const plan = (n: number): string => {
    const body = [0, 1, 2].slice(0, n).map(() => sentence(rng, 4, 9));
    return `# ${words(rng, 2)}\n\n${body.join('\n\n')}\n`;
  };
  const viewSeconds = Math.floor((EPOCH_MS + startMs) / 1000) + rng.range(60, 600);
  return {
    harness: HARNESS,
    name: 'sidecars',
    generator: GENERATOR,
    requirements: ['REQ-ING-003', 'REQ-ING-008', 'REQ-ING-015', 'REQ-ING-034'],
    purpose:
      'One file for each antigravity sidecar pattern of RFC-0003 "Claim rules": messages, step outputs, task logs, artifacts with resolved versions and metadata, and an annotation.',
    expected:
      'Every file is claimed by antigravity as a sidecar and stored without transcript identity (REQ-DED-008); no record. Derived values may name a sidecar only by its file hash (REQ-ING-015). messages/cursor.json keeps last_read_unix_nano digit for digit.',
    notes: [
      'Marker: none needed; no file has a record shape (the guard reads none as a transcript). The artifact Markdown files are synthetic lorem fixtures, not documents.',
      'Keys from 7141-3 section 2.2: messages (id, sender, recipient, priority, timestamp, content, hideFromUser), read.json (message id to bool), cursor.json (last_read_unix_nano), .md.metadata.json (artifactType, summary, updatedAt, requestFeedback), annotations (last_user_view_time { seconds nanos }). Value types of priority, timestamp and updatedAt are inferred.',
      'Left out: messages renderDetails and sourceMetadata, messages/undelivered/ (an empty directory), uploaded_media_<epoch-ms>.img (no claim rule names it).',
    ],
    files: [
      ...messageFiles,
      { path: `${sys}/messages/read.json`, content: `${JSON.stringify(read)}\n` },
      { path: `${sys}/messages/cursor.json`, content: `{"last_read_unix_nano":${lastRead}}\n` },
      { path: `${sys}/steps/2/output.txt`, content: `${sentence(rng)}\n${words(rng, 5)}\n` },
      { path: `${sys}/steps/4/output.txt`, content: `${sentence(rng)}\n` },
      { path: `${sys}/tasks/task-0.log`, content: `${words(rng, 6)}\n${words(rng, 6)}\n` },
      { path: `${brain}/lorem_plan.md`, content: plan(3) },
      { path: `${brain}/lorem_plan.md.resolved`, content: plan(3) },
      { path: `${brain}/lorem_plan.md.resolved.0`, content: plan(2) },
      {
        path: `${brain}/lorem_plan.md.metadata.json`,
        content: `${JSON.stringify(
          { artifactType: 'ARTIFACT_TYPE_IMPLEMENTATION_PLAN', summary: sentence(rng), updatedAt: isoAt(startMs + 120_000), requestFeedback: false },
          null,
          2,
        )}\n`,
      },
      {
        path: `input/annotations/${cascadeId}.pbtxt`,
        content: `last_user_view_time {\n  seconds: ${viewSeconds}\n  nanos: ${rng.int(1_000_000_000)}\n}\n`,
      },
    ],
  };
}

function unknownRole(): CaseSpec {
  const seed = `${HARNESS}/unknown-role`;
  const rng = new Rng(seed);
  const cascadeId = fixtureUuid(seed, 'cascade');
  const steps = makeSteps(rng.fork('steps'), SHORT_SCRIPT, rng.range(3600, 7200) * 1000);
  // Put an unknown source value on a non-GENERIC step (index 1 is PLANNER_RESPONSE) so role falls back to `none`.
  steps[1] = { ...steps[1], sourceCodeOverride: 99, sourceNameOverride: 'CUSTOM_ROLE' };
  const logs = `input/brain/${cascadeId}/.system_generated/logs`;
  return {
    harness: HARNESS,
    name: 'unknown-role',
    generator: GENERATOR,
    requirements: ['REQ-ING-007', 'REQ-ING-012', 'REQ-ING-031'],
    purpose:
      'A CLI conversation set and plain transcript where a non-GENERIC step carries an unknown source role outside the six canonical roles (RFC-0003 test plan, REQ-ING-007).',
    expected:
      `In conversations/${cascadeId}.db, step 1 (PLANNER_RESPONSE, metadata field 3 = 99) gets role none and keeps its bytes; ` +
      'in transcript.jsonl, line 2 (source "CUSTOM_ROLE") gets role none and keeps the source value in its record bytes; all other steps map as usual.',
    notes: [
      ...SQL_NOTES,
      `Plain transcript marker: top-level key ${MARKER_KEY} = ${MARKER} on every line. Source code 99 and name CUSTOM_ROLE are synthetic unknown-role values.`,
    ],
    files: [
      { path: `input/conversations/${cascadeId}.db.sql`, content: conversationSql(rng.fork('sql'), seed, cascadeId, steps) },
      { path: `${logs}/transcript.jsonl`, content: jsonl(steps.map((s) => transcriptLine(s, true))) },
    ],
  };
}

export const cases: CaseSpec[] = [conversationDb(), missingRequiredTable(), plainTranscripts(), overviewTxt(), pbPreserved(), sidecars(), unknownRole()];
