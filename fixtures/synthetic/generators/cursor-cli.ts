// Cursor agent CLI fixtures: 1.x store.db and 2.x session.sqlite sets as SQL
// sources built at test time, their sidecars, and plain transcripts
// (RFC-0003 test plan; research 7141-2 and 7141-20). The chat graph is a
// TypeScript port of the research 7141-2 builder (cursor-cli/chat.ts).
// Mission f498-2-cursor-cli. Each case is seeded `cursor-cli/<case>`.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { BuiltAtTest, CaseSpec, FixtureFile } from './lib/case.ts';
import { jsonl } from './lib/jsonl.ts';
import { encode, sqlBlob, sqlText } from './lib/protobuf.ts';
import { Rng } from './lib/rng.ts';
import { epochMs, fixturePath, fixtureUuid, LOREM, MARKER, MARKER_KEY, sentence, words } from './lib/values.ts';
import { Chat, MODEL, type ChatOptions, type Format } from './cursor-cli/chat.ts';
import { md5Hex, pathSlug, pb, session2xSql, store1xSql } from './cursor-cli/store.ts';
import { rfc3339Micros } from './cursor-cli/time.ts';

const HARNESS = 'cursor-cli';
const GENERATOR = 'fixtures/synthetic/generators/cursor-cli.ts';

const MARKER_STORE =
  'Marker: the SQL source header names viewsesh-synthetic-fixture, and every path the set holds (root field 9 workspace URI, read and file-state paths, ' +
  'meta.json cwd or workspacePaths) is under /synthetic/viewsesh-fixture/. The SQL holds no record shape the corpus guard reads (no {role, message} object), ' +
  'so no row needs a marker of its own.';
const MARKER_TRANSCRIPT =
  'Marker: each plain transcript line keeps exactly the keys role and message (the RFC-0003 content signature) and carries viewsesh_fixture inside its message object.';
const SOURCE_1X =
  'Structure: research 7141-2 sections 3 and 4 and the section 7 builder recipe, ported to TypeScript; protobuf field numbers from the CLI descriptors, named as facts (D7141-053). ' +
  'The SQL source becomes store.db only at test time (lib/build.ts materializeCase).';
const LEFT_OUT_1X =
  'Left out: the bytes SQLite keeps but no query returns (freelist pages, superseded WAL frames, deleted rows: RFC-0003 "Not read in v0.1"); ' +
  'pending_tool_calls (root field 4) and most of the ~75 ToolCall members; the Edit and Read JSON toolName and args keys are inferred, not observed.';

function chatOptions(name: string, format: Format, startMs: number, zone = 'Etc/UTC', offsetHours = 0): ChatOptions {
  // One short workspace for every case: its slug appears twice in transcript paths, which must fit a Windows checkout.
  return { format, seed: `${HARNESS}/${name}`, cwd: fixturePath('project'), zone, offsetHours, startMs };
}

/** `chats/<md5(cwd)>/<agentId>/` relative to the 1.x root `~/.cursor/` (7141-2 section 2). */
function chatDir(chat: Chat): string {
  return `input/chats/${md5Hex(chat.o.cwd)}/${chat.id}`;
}

/** `projects/<slug>/agent-transcripts/<id>/<id>.jsonl` (7141-2 section 2 erratum; 7141-20 section 5.1). */
function transcriptPath(prefix: string, cwd: string, id: string): string {
  return `${prefix}projects/${pathSlug(cwd)}/agent-transcripts/${id}/${id}.jsonl`;
}

const compact = (v: unknown): string => JSON.stringify(v);

function storeFiles(
  chat: Chat,
  opts: { meta?: Record<string, unknown> | null; omitMetaRow?: boolean; sidecars?: boolean; extra?: string[] } = {},
): FixtureFile[] {
  const dir = chatDir(chat);
  const files: FixtureFile[] = [
    {
      path: `${dir}/store.db.sql`,
      content: store1xSql(chat.store, {
        generator: GENERATOR,
        meta: opts.meta === undefined ? chat.meta1x() : opts.meta,
        omitMetaRow: opts.omitMetaRow,
        extra: opts.extra,
      }),
    },
  ];
  if (opts.sidecars === true) {
    files.push({ path: `${dir}/meta.json`, content: compact(chat.metaJson1x()) });
    files.push({ path: `${dir}/prompt_history.json`, content: compact(chat.prompts) });
  }
  return files;
}

function spec(
  name: string,
  requirements: string[],
  purpose: string,
  expected: string,
  notes: string[],
  files: FixtureFile[],
  builtAtTest?: BuiltAtTest[],
): CaseSpec {
  return { harness: HARNESS, name, generator: GENERATOR, requirements, purpose, expected, notes, files, ...(builtAtTest === undefined ? {} : { builtAtTest }) };
}

// ---------------------------------------------------------------- 1.x builds

function store202605(): CaseSpec {
  const name = 'store-2026-05';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.store.skipRowid();
  chat.turn({ tools: ['shell-ok'], todo: true, snapshotFile: true });
  return spec(
    name,
    ['REQ-ING-006', 'REQ-ING-007', 'REQ-ING-010', 'REQ-ING-011', 'REQ-ING-012', 'REQ-ING-014', 'REQ-ING-017', 'REQ-ING-025', 'REQ-ING-026', 'REQ-ING-030'],
    'An agent CLI 1.x chat as the 2026-05 build writes it: one turn with thinking, a shell call, assistant text and a todo, a file snapshot and read path, no meta.json.',
    'One sqlite-kv record per blobs row and per meta row, in table-name then rowid order (rowid 4, after the first snapshot, is a gap): ' +
      'kinds message (JSON: system, context user, user, assistant, tool, assistant), state (3 snapshots), user-message, turn (4 rewrites, the highest rowid final), ' +
      'step (thinking, tool, assistant text), todo, raw (the text file snapshot) and meta. Identity cursor-cli:<agentId> from meta row 0. ' +
      'The only primary timestamp is the user message <timestamp> tag (UTC+0, minute precision, time source tag); steps have none. ' +
      'The shell step links to its JSON tool call by ShellArgs.tool_call_id (method id). Every blob verifies (REQ-ING-017).',
    [MARKER_STORE, SOURCE_1X, 'The rowid gap (rowid 4) stands for a row the CLI deleted; the deleted bytes themselves are not simulated.', LEFT_OUT_1X],
    storeFiles(chat),
  );
}

function store202611Chat(name: string): Chat {
  const chat = new Chat(chatOptions(name, '2026-11', 0, 'Etc/GMT+5', -5));
  chat.turn({ tools: ['shell-ok'] });
  return chat;
}

function store202611(): CaseSpec {
  const name = 'store-2026-11';
  const chat = store202611Chat(name);
  return spec(
    name,
    ['REQ-ING-007', 'REQ-ING-010', 'REQ-ING-012', 'REQ-ING-015', 'REQ-ING-017', 'REQ-ING-030', 'REQ-ING-034'],
    'An agent CLI 1.x chat as the 2026-11 build writes it: ms times on the prompt, steps and tool call, git branch and recent message ids in the root, meta.json and prompt_history.json beside store.db.',
    'Records as in store-2026-05, with primary timestamps: UserMessage field 25 (ms), thinking and assistant-text started_at_ms, ToolCall field 59 (ms). ' +
      'The user message also holds a <timestamp> tag at UTC-5 (local date the previous day), time source tag and zone source written, naming the same minute. ' +
      'meta.json and prompt_history.json are sidecars: stored without identity, read only to derive values naming their file hash.',
    [MARKER_STORE, SOURCE_1X, 'No blobEncryptionKey here: the key field is the subject of meta-encryption-key.', LEFT_OUT_1X],
    storeFiles(chat, { sidecars: true }),
  );
}

function storeWalOnly(): CaseSpec {
  const name = 'store-2026-11-wal-only';
  const chat = store202611Chat(name);
  const dir = chatDir(chat);
  const sql = store1xSql(chat.store, { generator: GENERATOR, meta: chat.meta1x() });
  let built: Map<string, Buffer> | undefined;
  /** One build for the three paths: the SQL run in WAL mode with checkpoints off, the files copied while the writer is still open. */
  const walSet = (): Map<string, Buffer> => {
    if (built === undefined) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-wal-only-'));
      try {
        const db = new DatabaseSync(path.join(tmp, 'store.db'));
        try {
          db.exec('PRAGMA wal_autocheckpoint = 0;');
          db.exec(sql);
          built = new Map(['store.db', 'store.db-wal', 'store.db-shm'].map((f) => [f, fs.readFileSync(path.join(tmp, f))]));
        } finally {
          db.close();
        }
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }
    return built;
  };
  const piece = (f: string, description: string): BuiltAtTest => ({ path: `${dir}/${f}`, description, build: () => walSet().get(f) as Buffer });
  return spec(
    name,
    ['REQ-ING-017', 'REQ-PRV-002', 'REQ-PRV-006', 'REQ-PRV-050'],
    'The 2026-11 chat with all of its content in an un-checkpointed WAL: store.db alone is one page with no table (research 7141-2 section 1 item 12 and section 7 step 5).',
    'With the -wal and -shm members in the working copy, the same records as store-2026-11 (own agentId); from store.db alone, no table, so no record. ' +
      'The set is claimed as one source set (store.db with its -wal and -shm).',
    [
      MARKER_STORE,
      SOURCE_1X,
      'store.db, store.db-wal and store.db-shm are built at test time (a .sql source cannot hold a WAL): the SQL of store-2026-11 for this chat, run in WAL mode with wal_autocheckpoint 0, ' +
        'the three files copied while the writing connection is still open. Their content is deterministic; their bytes are not (SQLite writes random WAL salts).',
    ],
    [
      { path: `${dir}/meta.json`, content: compact(chat.metaJson1x()) },
      { path: `${dir}/prompt_history.json`, content: compact(chat.prompts) },
    ],
    [
      piece('store.db', 'Main database file: one page, no table, every row in the WAL (built from the chat SQL in WAL mode, checkpoints off).'),
      piece('store.db-wal', 'Un-checkpointed WAL holding every blobs and meta row.'),
      piece('store.db-shm', 'WAL index of the open writer, copied with the WAL.'),
    ],
  );
}

// ---------------------------------------------------------------- 2.x

function session2x(): CaseSpec {
  const name = 'session-2x';
  const chat = new Chat(chatOptions(name, '2x', 0, 'Etc/GMT-1', 1));
  chat.turn({ tools: ['shell-ok', 'read-failed'] });
  const sid = chat.id;
  const created = epochMs(chat.createdMs);
  const updated = epochMs(chat.nowMs);
  const r = chat.rng.fork('session-2x-sidecars');
  const items: [string, unknown][] = [
    [
      'agentHost:sessionManifest',
      { sessionId: sid, origin: 'host-native', createdAtMs: created, migratedBlobCount: 0, manifestVersion: 1, latestRootBlobIdHex: chat.root },
    ],
    ['agentHost:fileCheckpointsFromFirstTurn', { v: 1 }],
    ['agentHost:owningClientInstanceId', r.hex(8)],
    [
      'agentHost:turnModel',
      {
        modelId: MODEL,
        parameters: [
          { id: 'context', value: '200k' },
          { id: 'reasoning_effort', value: 'high' },
          { id: 'fast', value: 'false' },
        ],
      },
    ],
    ['agentHost:listingProjection', { title: chat.title, updatedAtMs: updated }],
  ];
  const meta = {
    schemaVersion: 1,
    sessionId: sid,
    origin: 'host-native',
    createdAtMs: created,
    updatedAtMs: updated,
    title: chat.title,
    isArchived: false,
    workspacePaths: [chat.o.cwd],
    latestRootBlobIdHex: chat.root,
  };
  const counts = (input: number, output: number): Record<string, number> => ({
    inputTokens: input,
    outputTokens: output,
    cachedReadTokens: input * 2,
    cacheCreationTokens: 0,
    reasoningTokens: Math.floor(output / 2),
    totalTokens: input * 3 + output,
    modelCalls: 2,
  });
  const turn = chat.turns[0];
  const usage = {
    sessionId: sid,
    updatedAt: rfc3339Micros(chat.us(chat.nowMs), 60),
    session: { ...counts(12_000, 400), turnCount: 1, primaryModelId: MODEL, modelUsage: { [MODEL]: counts(12_000, 400) } },
    turns: [
      {
        turnNumber: 1,
        endedAt: rfc3339Micros(chat.us(turn.endMs), 60),
        turnId: fixtureUuid(chat.o.seed, 'usage-turn-0'),
        ...counts(12_000, 400),
        turnCount: 1,
        primaryModelId: MODEL,
        modelUsage: { [MODEL]: counts(12_000, 400) },
      },
    ],
  };
  const dir = `input/agent-host/sessions/${sid}`;
  return spec(
    name,
    [
      'REQ-ING-005',
      'REQ-ING-006',
      'REQ-ING-007',
      'REQ-ING-010',
      'REQ-ING-012',
      'REQ-ING-014',
      'REQ-ING-015',
      'REQ-ING-017',
      'REQ-ING-025',
      'REQ-ING-026',
      'REQ-ING-030',
      'REQ-ING-031',
      'REQ-ING-034',
    ],
    'An agent CLI 2.x session: session.sqlite with ItemTable and cursorDiskKV, one turn with a shell call that succeeded and a read that failed, every instant in ms and in microseconds, meta.json and usage.json sidecars, and its plain transcript.',
    'One sqlite-kv record per ItemTable row (kind item; agentHost:sessionManifest gives the primary timestamp createdAtMs) and per cursorDiskKV row ' +
      '(kinds message, state, user-message, turn, step), in table-name byte order (ItemTable before cursorDiskKV), then rowid. Identity cursor-cli:<sessionId> from the manifest. ' +
      'Primary timestamps from the microsecond fields (UserMessage 1003, step 1000, ToolCall 1005), each one ms-floor from its ms twin. Root field 52 and turn field 1000 ' +
      'stay uninterpreted. Every agentKv:blob key verifies (REQ-ING-017). The plain transcript links to the set by path-id. meta.json and usage.json are sidecars.',
    [
      MARKER_STORE,
      MARKER_TRANSCRIPT,
      'Structure: research 7141-20 sections 5.1, 6.1 and 9 item 8; key order and formatting of meta.json (compact), usage.json (two-space indent, no final newline) and the ItemTable JSON follow the throwaway sessions of D7141-042, read for structure only.',
      'journal_mode is WAL: the SQLite header of the throwaway session.sqlite files says WAL (bytes 18 and 19 are 2), where 7141-20 section 5.1 says delete.',
      'No <timestamp> tag in 2.x user messages: research 7141-20 does not say whether 2.x writes one.',
      'Left out: turn fields 17 (76 bytes) and the 15-entry field 9 list in their observed size, ShellSuccess fields 18 and 19, the checkpoints ItemTable rows, ' +
        'the per-session text files (grok-session-model and the others) and prompt_history.jsonl: their contents are not catalogued.',
    ],
    [
      { path: `${dir}/session.sqlite.sql`, content: session2xSql(chat.store, items, GENERATOR) },
      { path: `${dir}/meta.json`, content: compact(meta) },
      { path: `${dir}/usage.json`, content: JSON.stringify(usage, null, 2) },
      { path: transcriptPath('input/agent-host/', chat.o.cwd, sid), content: jsonl(chat.transcript) },
    ],
  );
}

// ---------------------------------------------------------------- 7141-2 section 7 matrix

function compactedChat(): CaseSpec {
  const name = 'compacted-chat';
  const chat = new Chat(chatOptions(name, '2026-11', 0));
  chat.turn({ tools: ['shell-ok'] });
  chat.turn({ tools: ['shell-ok'] });
  chat.compact();
  chat.turn();
  return spec(
    name,
    ['REQ-ING-007', 'REQ-ING-011'],
    'A compacted chat: the latest root no longer lists the first turn, which earlier snapshots and a ConversationSummaryArchive still hold.',
    'Every snapshot, message and archive is its own record (REQ-ING-011); merging all snapshots in rowid order recovers the first turn messages, ' +
      'which are not in the latest root. Root field 6 names a ConversationSummary, field 11 a ConversationSummaryArchive (field 1 the summarized messages, 4 the summary message), field 17 self_summary_count 1.',
    [
      MARKER_STORE,
      SOURCE_1X,
      'Compaction was not observed in the corpus (7141-2 section 6): the summary message text form and the archive window_tail value (field 3) are invented.',
    ],
    storeFiles(chat),
  );
}

function rejectedShellCall(): CaseSpec {
  const name = 'rejected-shell-call';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.turn({ tools: ['shell-rejected'] });
  return spec(
    name,
    ['REQ-ING-007', 'REQ-ING-014'],
    'A shell call the user rejected, with a reason, in both the protobuf step and the JSON tool result.',
    'The tool step result is ShellResult oneof 4 (rejected) with command, working directory and reason; the JSON tool message has highLevelToolCallResult.output.rejected and isError true. ' +
      'The step links to its tool call by id.',
    [MARKER_STORE, SOURCE_1X],
    storeFiles(chat),
  );
}

function edit(): CaseSpec {
  const name = 'edit';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.turn({ tools: ['edit'] });
  return spec(
    name,
    ['REQ-ING-007', 'REQ-ING-014'],
    'A file edit with its diff and its before and after content, and the after content as a file snapshot.',
    'The tool step is edit_tool_call (12) with EditSuccess path, lines added and removed, diff string, before and after content and a message; ' +
      'the JSON tool message repeats them in highLevelToolCallResult; root field 15 maps the path to a raw text blob equal to the after content (kind raw). ' +
      'EditArgs carries no tool_call_id and the 2026-05 ToolCall has no field 57, so the step links to its tool call by position within the turn (method position).',
    [MARKER_STORE, SOURCE_1X, 'The JSON toolName Edit and its args key path are inferred; 7141-2 does not record them.'],
    storeFiles(chat),
  );
}

function image(): CaseSpec {
  const name = 'image';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.turn({ image: true });
  return spec(
    name,
    ['REQ-ING-007'],
    'A prompt with an image: a raw JPEG blob, named by UserMessage.selected_context.selected_images, and the same bytes inline as hex in the JSON user message.',
    'The JPEG blob is a raw record (binary, starts ff d8 ff); the JSON image part (__type Uint8Array, hex, mimeType image/jpeg) decodes to the bytes whose SHA-256 is that blob id.',
    [MARKER_STORE, SOURCE_1X, 'The JPEG is a one-pixel grey image built segment by segment (cursor-cli/jpeg.ts), not a real image.'],
    storeFiles(chat),
  );
}

function duplicateBlob(): CaseSpec {
  const name = 'duplicate-blob';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  const finalText = 'Lorem ipsum dolor sit amet.';
  chat.turn({ tools: ['shell-ok'], finalText });
  chat.turn({ tools: ['shell-ok'], finalText });
  return spec(
    name,
    ['REQ-ING-006', 'REQ-ING-007'],
    'Identical messages stored once: two turns end with the same assistant message, one blobs row referenced twice by the latest root.',
    'One record for the shared row (one row, one record); the latest root lists it at two positions (occurrences 1 and 2), which the viewer shows as two messages. ' +
      'The identical assistant-text step is likewise one row named by both turns.',
    [MARKER_STORE, SOURCE_1X],
    storeFiles(chat),
  );
}

function metaJsonWithoutStore(): CaseSpec {
  const name = 'meta-json-without-store';
  const chat = new Chat(chatOptions(name, '2026-11', 0));
  const meta = { schemaVersion: 1, createdAtMs: epochMs(chat.createdMs), updatedAtMs: epochMs(chat.createdMs), hasConversation: false, cwd: chat.o.cwd };
  return spec(
    name,
    ['REQ-ING-003', 'REQ-PRV-054'],
    'A chat directory the 2026-11 build created with meta.json only: hasConversation false and no store.db (7141-2 section 2).',
    'No claim: meta.json is a sidecar only beside a store.db, so the entry is recorded from its directory entry only (REQ-PRV-054); no record, no identity.',
    [
      'Marker: meta.json cwd is under /synthetic/viewsesh-fixture/; meta.json is not a record shape the corpus guard reads.',
      'meta.json without a title, as the corpus chat without a conversation had (title is optional, 7141-2 section 2).',
    ],
    [{ path: `${chatDir(chat)}/meta.json`, content: compact(meta) }],
  );
}

function corruptBlob(): CaseSpec {
  const name = 'corrupt-blob';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  const t = chat.turn({ tools: ['shell-ok'] });
  const id = t.toolResults[0];
  const row = chat.store.rows.find((x) => x.id === id)!;
  chat.store.corrupt(
    id,
    Buffer.from(row.data.toString('utf8').replace('"result":"', '"result":"x'), 'utf8'),
    'tool message, Shell result, one byte added after hashing',
  );
  return spec(
    name,
    ['REQ-ING-017'],
    'A corrupt blob: the tool result message row whose data no longer hashes to its id.',
    'Every row is a record; REQ-PRV-028 reports this one blob failed (its id is not the SHA-256 of its data) and every other blob verified. The row is still parsed and linked.',
    [MARKER_STORE, SOURCE_1X],
    storeFiles(chat),
  );
}

function missingBlob(): CaseSpec {
  const name = 'missing-blob';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  const t = chat.turn({ tools: ['shell-ok'] });
  chat.store.drop(t.toolResults[0]);
  return spec(
    name,
    ['REQ-ING-014', 'REQ-ING-033'],
    'A missing blob: the latest root names a tool result message whose row is gone (the "missing blobs" failure 7141-2 section 7 cites).',
    'The reference resolves to nothing: a derived value reports it, the ingest does not fail, and every other row is a record.',
    [MARKER_STORE, SOURCE_1X],
    storeFiles(chat),
  );
}

function unknownFields(): CaseSpec {
  const name = 'unknown-fields';
  const chat = new Chat(chatOptions(name, '2026-11', 0));
  const r = new Rng(`${HARNESS}/${name}`).fork('unknown');
  chat.extraState = [pb.int(9001, 7), pb.msg(9002, [pb.str(1, words(r, 3)), pb.int(2, 3)])];
  chat.store.proto([pb.int(4001, 1), pb.str(4002, words(r, 2))], 'blob of no known type');
  chat.turn({
    tools: ['shell-ok'],
    promptExtra: [pb.str(9003, words(r, 2))],
    finalExtra: { fixtureUnknownKey: words(r, 2) },
  });
  return spec(
    name,
    ['REQ-ING-007', 'REQ-ING-009', 'REQ-ING-029'],
    'Forward compatibility: fields no field map names, in the root (9001, 9002), a UserMessage (9003), a JSON message (fixtureUnknownKey), meta row 0 (fixtureUnknownMetaKey), and a blob of no known type.',
    'Records as usual; each unknown protobuf field listed as uninterpreted by offset and length, each unknown JSON path listed as uninterpreted, and the blob of no known type gets kind raw with role harness.',
    [MARKER_STORE, SOURCE_1X],
    storeFiles(chat, { meta: chat.meta1x({ fixtureUnknownMetaKey: words(r, 2) }) }),
  );
}

// ---------------------------------------------------------------- tables, protobuf, keys

function missingRequiredTable(): CaseSpec {
  const name = 'missing-required-table';
  const c1NoMeta = new Chat(chatOptions(name, '2026-05', 0));
  c1NoMeta.turn();
  const c1NoRow = new Chat(chatOptions(`${name}/1x-no-meta-row`, '2026-05', 0));
  c1NoRow.turn();
  const c1EmptyId = new Chat(chatOptions(`${name}/1x-empty-agent-id`, '2026-05', 0));
  c1EmptyId.turn();

  const c2NoKv = new Chat(chatOptions(`${name}/2x-no-kv`, '2x', 0));
  c2NoKv.turn();
  const c2NoManifest = new Chat(chatOptions(`${name}/2x-no-manifest`, '2x', 0));
  c2NoManifest.turn();
  const c2EmptyId = new Chat(chatOptions(`${name}/2x-empty-session-id`, '2x', 0));
  c2EmptyId.turn();

  const manifestOf = (c: Chat, sessionId: string): [string, unknown][] => [
    [
      'agentHost:sessionManifest',
      {
        sessionId,
        origin: 'host-native',
        createdAtMs: epochMs(c.createdMs),
        migratedBlobCount: 0,
        manifestVersion: 1,
        latestRootBlobIdHex: c.root,
      },
    ],
  ];

  return spec(
    name,
    ['REQ-ING-005', 'REQ-ING-024'],
    'Six claimed agent CLI SQLite sets (1.x store.db and 2.x session.sqlite): each lacks a required table or has a missing or empty identity row.',
    'No record from any of the six sets: 1.x without meta table, 1.x with empty meta table, 1.x with empty agentId in meta row 0, ' +
      '2.x without cursorDiskKV table, 2.x without agentHost:sessionManifest row, and 2.x with empty sessionId in the manifest; ' +
      'each is stored with a no-identity observation (REQ-ING-005, REQ-ING-024, REQ-DED-008).',
    [MARKER_STORE, SOURCE_1X, 'Covers both 1.x store.db and 2.x session.sqlite missing required tables and missing or empty identity rows.'],
    [
      ...storeFiles(c1NoMeta, { meta: null }),
      ...storeFiles(c1NoRow, { meta: null, omitMetaRow: true }),
      ...storeFiles(c1EmptyId, { meta: c1EmptyId.meta1x({ agentId: '' }) }),
      {
        path: `input/agent-host/sessions/${c2NoKv.id}/session.sqlite.sql`,
        content: session2xSql(c2NoKv.store, manifestOf(c2NoKv, c2NoKv.id), GENERATOR, { omitCursorDiskKV: true }),
      },
      {
        path: `input/agent-host/sessions/${c2NoManifest.id}/session.sqlite.sql`,
        content: session2xSql(c2NoManifest.store, [['agentHost:fileCheckpointsFromFirstTurn', { v: 1 }]], GENERATOR),
      },
      {
        path: `input/agent-host/sessions/${c2EmptyId.id}/session.sqlite.sql`,
        content: session2xSql(c2EmptyId.store, manifestOf(c2EmptyId, ''), GENERATOR),
      },
    ],
  );
}

function extraTable(): CaseSpec {
  const name = 'extra-table';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.turn();
  const r = new Rng(`${HARNESS}/${name}`).fork('extra');
  const extra = [
    'CREATE TABLE fixture_extra (k TEXT PRIMARY KEY, v BLOB);',
    'CREATE TABLE fixture_extra_norowid (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;',
    ...['porta', 'nunc'].map((k) => `INSERT INTO fixture_extra (k, v) VALUES (${sqlText(k)}, ${sqlBlob(encode([pb.str(1, words(r, 2))]))});`),
    ...['tempor', 'amet', 'labore'].map((k) => `INSERT INTO fixture_extra_norowid (k, v) VALUES (${sqlText(k)}, ${sqlText(words(r, 2))});`),
  ];
  return spec(
    name,
    ['REQ-ING-006', 'REQ-ING-025', 'REQ-ING-026', 'REQ-ING-027'],
    'A store.db with two tables the adapter does not know, one of them WITHOUT ROWID.',
    'One sqlite-row record per row of fixture_extra (rowid order) and of fixture_extra_norowid (primary-key order: amet, labore, tempor, not insertion order), ' +
      'with kind unknown and role none, beside the usual blobs and meta records; tables in byte order: blobs, fixture_extra, fixture_extra_norowid, meta.',
    [MARKER_STORE, SOURCE_1X, `Extra table values are words from the lorem vocabulary (${LOREM.length} words).`],
    storeFiles(chat, { extra }),
  );
}

function protobufShapes(): CaseSpec {
  const name = 'protobuf-shapes';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  const r = new Rng(`${HARNESS}/${name}`).fork('shapes');
  // "J " is field 9, LEN, 32 bytes: a printable prompt that also parses as a message.
  let tail = '';
  while (tail.length < 32) tail += `${words(r, 1)} `;
  const prompt = `J ${tail.slice(0, 32)}`;
  chat.turn({
    tools: ['shell-ok'],
    prompt,
    promptExtra: [pb.msg(1099, [pb.int(1, 1), pb.str(2, words(r, 1))])],
    thinkingExtra: [pb.int(77, 5)],
    truncateTextStep: true,
  });
  return spec(
    name,
    ['REQ-ING-009', 'REQ-ING-029'],
    'Protobuf shapes a schemaless decoder must not guess at: unnamed fields, a named string and an unnamed field that both parse as messages, and a truncated field.',
    'UserMessage.text (field 1, a string in the field map) parses as a message but is decoded as a string; UserMessage field 1099 (unnamed) parses as a message but is listed as uninterpreted by offset and length, ' +
      'as is ThinkingMessage field 77; the assistant-text step blob ends inside its last field and keeps its bytes with the truncation reported.',
    [
      MARKER_STORE,
      SOURCE_1X,
      'The prompt starts with "J " (0x4a 0x20: field 9, length-delimited, 32 bytes) so that the text is both readable and valid wire format.',
    ],
    storeFiles(chat),
  );
}

function metaEncryptionKey(): CaseSpec {
  const name = 'meta-encryption-key';
  const chat = new Chat(chatOptions(name, '2026-11', 0));
  chat.turn({ tools: ['shell-ok'] });
  // An obvious placeholder with low entropy, so secret scanners do not report the committed fixture (D7141-010).
  const key = 'deadbeef'.repeat(8);
  return spec(
    name,
    ['REQ-SEC-102', 'REQ-SEC-109'],
    'A 2026-11 meta row 0 with blobEncryptionKey (7141-2 section 3.1), whose value must be counted under its field ID and never printed.',
    'The meta record holds the key field; the secret report counts one key field for store.db under its catalog field ID, without the value.',
    [
      MARKER_STORE,
      SOURCE_1X,
      'The blobEncryptionKey value is obviously synthetic: 64 hex characters, "deadbeef" eight times, never a real key; its low entropy keeps secret scanners such as gitleaks from reporting the committed fixture.',
    ],
    storeFiles(chat, { meta: chat.meta1x({ blobEncryptionKey: key }), sidecars: true }),
  );
}

// ---------------------------------------------------------------- plain transcripts

function plainTranscriptBesideStore(): CaseSpec {
  const name = 'plain-transcript-beside-store';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.turn({ tools: ['shell-ok'] });
  chat.turn();
  return spec(
    name,
    ['REQ-ING-004', 'REQ-ING-012', 'REQ-ING-014', 'REQ-ING-031'],
    'A plain transcript agent-transcripts/<id>/<id>.jsonl whose <id> is the agentId of a store.db in the same root.',
    'The transcript routes to cursor-cli (lines with exactly role and message), one message record per line with role from the line and no timestamp, identity cursor-cli:anon:<line hash of line 1>; ' +
      'a path-id link from it to the store transcript cursor-cli:<agentId>. The store gives its own records as in store-2026-05.',
    [
      MARKER_STORE,
      MARKER_TRANSCRIPT,
      SOURCE_1X,
      'Transcript lines hold user text, assistant tool_use and assistant text parts; the 7 of 357 corpus lines with only type and status keys are not reproduced.',
    ],
    [...storeFiles(chat), { path: transcriptPath('input/', chat.o.cwd, chat.id), content: jsonl(chat.transcript) }],
  );
}

function plainTranscript(): CaseSpec {
  const name = 'plain-transcript';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  chat.turn({ tools: ['shell-ok'] });
  chat.turn();
  return spec(
    name,
    ['REQ-ING-004', 'REQ-ING-012', 'REQ-ING-031'],
    'A plain agent CLI transcript alone, with no store beside it.',
    'One message record per line (roles user and assistant, no timestamps), identity cursor-cli:anon:<line hash of line 1>, no link.',
    [MARKER_TRANSCRIPT, 'Lines from the same chat builder as the stores; no store.db is written.'],
    [{ path: transcriptPath('input/', chat.o.cwd, chat.id), content: jsonl(chat.transcript) }],
  );
}

function unknownRole(): CaseSpec {
  const name = 'unknown-role';
  const chat = new Chat(chatOptions(name, '2026-05', 0));
  const r = new Rng(`${HARNESS}/${name}`).fork('unknown-role');
  chat.turn({ finalExtra: { role: 'observer' } });
  const lines = [...chat.transcript, { role: 'developer', message: { content: [{ type: 'text', text: sentence(r) }], [MARKER_KEY]: MARKER } }];
  return spec(
    name,
    ['REQ-ING-007', 'REQ-ING-012', 'REQ-ING-031'],
    'Source roles outside the six canonical roles in both a 1.x store.db JSON message ("observer") and a plain transcript line ("developer"; RFC-0003 test plan, REQ-ING-007).',
    'In store.db, the JSON message with role "observer" gets role none and keeps "observer" in its record bytes; ' +
      'in the plain transcript, the line with role "developer" gets role none and keeps "developer" in its record bytes; standard user and assistant messages map as usual.',
    [MARKER_STORE, MARKER_TRANSCRIPT, SOURCE_1X],
    [...storeFiles(chat), { path: transcriptPath('input/', chat.o.cwd, chat.id), content: jsonl(lines) }],
  );
}

export const cases: CaseSpec[] = [
  store202605(),
  store202611(),
  storeWalOnly(),
  session2x(),
  compactedChat(),
  rejectedShellCall(),
  edit(),
  image(),
  duplicateBlob(),
  metaJsonWithoutStore(),
  corruptBlob(),
  missingBlob(),
  unknownFields(),
  missingRequiredTable(),
  extraTable(),
  protobufShapes(),
  metaEncryptionKey(),
  plainTranscriptBesideStore(),
  plainTranscript(),
  unknownRole(),
];
