// Claude Code API request log and byte-level fixtures (research 7141-1
// sections 5.7, 9 and 9.1; RFC-0003 REQ-ING-008, 014, 016; RFC-0002
// REQ-PRV-013, 014, 028, REQ-SEC-055, REQ-DED-008). Every value comes from the
// seed of its case (fixtures/synthetic/README.md rules 3 and 4); key order
// follows Claude Code 2.1.33x, learned from local transcripts by key names
// only (D7141-029).

import type { CaseSpec } from '../lib/case.ts';
import { jsonl, RawLine } from '../lib/jsonl.ts';
import type { Rng } from '../lib/rng.ts';
import { sentence, words } from '../lib/values.ts';
import { base64, blobHash, CcSession, GENERATOR_DIR, MODEL, PARSE_LIMIT, textBlock, thinkingBlock, toolResultBlock, toolUseBlock, type Rec } from './common.ts';

const GENERATOR = `${GENERATOR_DIR}/bytes.ts`;
/** U+2019 RIGHT SINGLE QUOTATION MARK: three UTF-8 bytes, e2 80 99. */
const RIGHT_QUOTE = String.fromCodePoint(0x2019);
const MARKER_NOTE =
  'Marker (G3): every user and assistant record carries its own cwd under /synthetic/viewsesh-fixture/projects/demo; the uuid-less API log records hold at most two envelope keys and need none.';

// ------------------------------------------------------------------ builders

/** Seeded usage counts of one response. */
function usage(s: CcSession): Rec {
  return s.usage({
    input: s.rng.range(3, 40),
    output: s.rng.range(10, 400),
    cacheRead: s.rng.range(1000, 30000),
    cacheCreate: s.rng.range(0, 2000),
  });
}

/** A typed prompt: a user record with string content. */
function prompt(s: CcSession, parentUuid: string | null, label: string, text = sentence(s.rng)): Rec {
  return s.user({ parentUuid, content: text, promptId: s.id(`prompt-${label}`) });
}

/** A one-block text reply that ends the turn. */
function reply(s: CcSession, parentUuid: string, o: { text?: string; mid?: Rec; pre?: Rec; post?: Rec } = {}): Rec {
  return s.assistant({
    parentUuid,
    block: textBlock(o.text ?? sentence(s.rng, 6, 16)),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usage(s),
    stopReason: 'end_turn',
    pre: o.pre,
    mid: o.mid,
    post: o.post,
  });
}

/** `n` turns of prompt and reply, chained from `parentUuid`. */
function turns(s: CcSession, parentUuid: string | null, n: number, label: string): Rec[] {
  const out: Rec[] = [];
  let parent = parentUuid;
  for (let i = 1; i <= n; i++) {
    const u = prompt(s, parent, `${label}-${i}`);
    const a = reply(s, u.uuid as string);
    out.push(u, a);
    parent = a.uuid as string;
  }
  return out;
}

function bytesOf(rec: Rec): Buffer {
  return Buffer.from(JSON.stringify(rec), 'utf8');
}

/** The 0-based start offset of each line of a JSON Lines buffer, and its length without the LF. */
function lineSpans(buf: Buffer): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let start = 0;
  while (start < buf.length) {
    let end = buf.indexOf(0x0a, start);
    if (end === -1) end = buf.length;
    out.push({ start, end });
    start = end + 1;
  }
  return out;
}

/**
 * A record serialized with some values written as raw JSON tokens that
 * JSON.stringify cannot write (`1e400`, `0.10`, `-0`, integers past 2^53):
 * each placeholder string value is replaced by its token.
 */
function withRawTokens(rec: Rec, tokens: Map<string, string>): RawLine {
  let text = JSON.stringify(rec);
  for (const [placeholder, token] of tokens) {
    const quoted = JSON.stringify(placeholder);
    if (text.split(quoted).length !== 2) throw new Error(`bytes.ts: placeholder ${placeholder} must occur exactly once`);
    text = text.replace(quoted, token);
  }
  return new RawLine(text);
}

// ------------------------------------------------------------------ API request log

interface ApiLog {
  bytes: Buffer;
  /** 1-based line number of the user blob whose text the tampered copy changes. */
  tamperLine: number;
}

function apiParams(): Rec {
  return {
    model: MODEL,
    betas: [],
    max_tokens: 32000,
    thinking: { type: 'adaptive', display: 'updates' },
    context_management: { edits: [] },
    output_config: { effort: 'high' },
  };
}

function cacheControl(): Rec[] {
  return [{ path: ['messages', 1, 'content', 0], value: { type: 'ephemeral' } }];
}

/**
 * cc-api-log: route, prompt, shape, two blobs, request 1, reply 1 (requestRef),
 * prompt 2, two blobs, request 2 (base = request 1), reply 2 (requestRef).
 */
function buildApiLog(): ApiLog {
  const s = new CcSession({ seed: 'claude-code/api-log' });
  const r: Rng = s.rng.fork('api');
  const blob = (message: Rec): Rec => ({ type: 'api-request-blob', sessionId: s.sessionId, hash: blobHash(message), message });

  const route: Rec = { type: 'api-request-route', provider: 'anthropic', credential: 'login', sessionId: s.sessionId };
  const p1 = sentence(s.rng);
  const u1 = prompt(s, null, '1', p1);
  const shape: Rec = {
    system: [{ type: 'text', text: sentence(r, 8, 16) }],
    tools: [
      {
        name: 'Bash',
        description: sentence(r, 6, 12),
        input_schema: {
          type: 'object',
          properties: { command: { type: 'string', description: sentence(r, 3, 6) } },
          required: ['command'],
          additionalProperties: false,
        },
        eager_input_streaming: true,
      },
    ],
  };
  const shapeRec: Rec = {
    type: 'api-request-shape',
    sessionId: s.sessionId,
    shapeHash: r.hex(64),
    timestamp: s.now(),
    version: s.version,
    shape,
  };
  // String content (hashed after wrapping as one text block), with a newline and a non-ASCII character.
  const system = blob({
    role: 'system',
    content: `${sentence(r)}\n${words(r, 3)}${RIGHT_QUOTE}s ${sentence(r)}`,
    output_config: { effort: 'high' },
  });
  const user1 = blob({ role: 'user', content: [textBlock(p1)] });
  const req1: Rec = {
    type: 'api-request',
    sessionId: s.sessionId,
    id: s.id('api-request-1'),
    timestamp: s.now(),
    version: s.version,
    querySource: 'repl_main_thread',
    shapeHash: shapeRec.shapeHash,
    params: apiParams(),
    keep: 0,
    tail: [system.hash, user1.hash],
    cacheControl: cacheControl(),
    requestDigest: r.hex(64),
  };
  const a1Text = sentence(s.rng, 6, 16);
  const telemetry = (requestRef: unknown) => ({
    pre: { apiBlockIndex: 0 },
    mid: { requestRef, requestedModel: MODEL },
    post: { effort: 'high', perTurnEffort: 'high' },
  });
  const a1 = reply(s, u1.uuid as string, { text: a1Text, ...telemetry(req1.id) });
  const p2 = sentence(s.rng);
  const u2 = prompt(s, a1.uuid as string, '2', p2);
  const asst1 = blob({ role: 'assistant', content: [textBlock(a1Text)] });
  const user2 = blob({ role: 'user', content: [textBlock(p2)] });
  const req2: Rec = {
    type: 'api-request',
    sessionId: s.sessionId,
    id: s.id('api-request-2'),
    timestamp: s.now(),
    version: s.version,
    querySource: 'repl_main_thread',
    shapeHash: shapeRec.shapeHash,
    params: apiParams(),
    base: req1.id,
    keep: 2,
    tail: [asst1.hash, user2.hash],
    cacheControl: cacheControl(),
    requestDigest: r.hex(64),
  };
  const a2 = reply(s, u2.uuid as string, telemetry(req2.id));
  const recs = [route, u1, shapeRec, system, user1, req1, a1, u2, asst1, user2, req2, a2];
  return { bytes: jsonl(recs), tamperLine: recs.indexOf(user1) + 1 };
}

/** The api-log bytes with one ASCII letter of one user blob's text changed: same length, still valid JSON and UTF-8. */
function tamper(log: ApiLog): Buffer {
  const out = Buffer.from(log.bytes);
  const span = lineSpans(out)[log.tamperLine - 1];
  const key = Buffer.from('"text":"', 'utf8');
  const at = out.indexOf(key, span.start);
  if (at === -1 || at >= span.end) throw new Error('bytes.ts: no text value in the blob to tamper with');
  const i = at + key.length;
  const c = out[i];
  const isLetter = (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a);
  if (!isLetter) throw new Error('bytes.ts: the blob text does not start with an ASCII letter');
  out[i] = c === 0x58 || c === 0x78 ? c + 1 : (c & 0x20) | 0x58; // X or x, or Y or y when it already is one
  return out;
}

// ------------------------------------------------------------------ damaged files

/**
 * cc-broken-record: 2 valid lines; a fragment from `{` that loses the third
 * byte of U+2019 (e2 80, then the ASCII text that followed) and ends before its
 * string closes; a fragment that starts mid-value; a complete assistant
 * record; another mid-value fragment; 2 valid lines.
 */
function brokenRecord(): Buffer {
  const s = new CcSession({ seed: 'claude-code/broken-record' });
  const head = turns(s, null, 1, 'head');
  const last = head[head.length - 1].uuid as string;

  const lost = prompt(s, last, 'lost', `${words(s.rng, 3)}${RIGHT_QUOTE}s ${sentence(s.rng, 4, 8)}`);
  const lostBytes = bytesOf(lost);
  const q = lostBytes.indexOf(Buffer.from([0xe2, 0x80, 0x99]));
  const close = lostBytes.indexOf(0x22, q + 3); // the quote that closes the content string
  const fragA = Buffer.concat([lostBytes.subarray(0, q + 2), lostBytes.subarray(q + 3, close)]);

  const midB = reply(s, lost.uuid as string);
  const midBBytes = bytesOf(midB);
  const fragB = midBBytes.subarray(midBBytes.indexOf(Buffer.from('"text":"', 'utf8')) + '"text":"'.length + 1);

  const valid = reply(s, midB.uuid as string);

  const midC = prompt(s, valid.uuid as string, 'mid-c');
  const midCBytes = bytesOf(midC);
  const fragC = midCBytes.subarray(midCBytes.indexOf(Buffer.from('"timestamp":"', 'utf8')) + '"timestamp":"'.length + 5);

  const tail = turns(s, midC.uuid as string, 1, 'tail');
  return jsonl([...head, new RawLine(fragA), new RawLine(fragB), valid, new RawLine(fragC), ...tail]);
}

/** cc-truncated-tail: 3 valid lines, then an assistant record cut inside its usage object, with no final newline. */
function truncatedTail(): Buffer {
  const s = new CcSession({ seed: 'claude-code/truncated-tail' });
  const recs = turns(s, null, 1, 'turn');
  const u = prompt(s, recs[recs.length - 1].uuid as string, 'last');
  const cut = bytesOf(reply(s, u.uuid as string));
  const key = Buffer.from('"usage":{"input_tokens":', 'utf8');
  const at = cut.indexOf(key);
  return jsonl([...recs, u, new RawLine(cut.subarray(0, at + key.length))], { finalNewline: false });
}

/** cc-empty-middle-line: two turns with an empty line between them. */
function emptyMiddleLine(): Buffer {
  const s = new CcSession({ seed: 'claude-code/empty-middle-line' });
  const first = turns(s, null, 1, 'first');
  const second = turns(s, first[first.length - 1].uuid as string, 1, 'second');
  return jsonl([...first, new RawLine(Buffer.alloc(0)), ...second]);
}

/** cc-crlf-bom: two turns, a UTF-8 BOM, CRLF after every line. */
function crlfBom(): Buffer {
  const s = new CcSession({ seed: 'claude-code/crlf-bom' });
  return jsonl(turns(s, null, 2, 'turn'), { eol: '\r\n', bom: true });
}

/**
 * cc-json-numbers: a Bash tool call whose input holds `0.10` and the string
 * "true", and its result whose toolUseResult holds `1e400`, `-0` and 2^63 + 1.
 */
function jsonNumbers(): Buffer {
  const s = new CcSession({ seed: 'claude-code/json-numbers' });
  const u1 = prompt(s, null, '1');
  const callId = s.toolUseId();
  const call = s.assistant({
    parentUuid: u1.uuid as string,
    block: toolUseBlock(callId, 'Bash', {
      command: `echo ${words(s.rng, 2)}`,
      description: sentence(s.rng, 3, 6),
      timeout: 'raw:timeout',
      run_in_background: 'true',
    }),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usage(s),
    stopReason: 'tool_use',
  });
  const result = s.user({
    parentUuid: call.uuid as string,
    content: [toolResultBlock(callId, words(s.rng, 4))],
    promptId: s.id('prompt-1'),
    post: {
      toolUseResult: {
        stdout: words(s.rng, 4),
        stderr: '',
        interrupted: false,
        isImage: false,
        durationMs: 'raw:durationMs',
        totalTokens: 'raw:totalTokens',
        persistedOutputSize: 'raw:persistedOutputSize',
      },
      sourceToolAssistantUUID: call.uuid,
    },
  });
  const done = reply(s, result.uuid as string);
  return jsonl([
    u1,
    withRawTokens(call, new Map([['raw:timeout', '0.10']])),
    withRawTokens(
      result,
      new Map([
        ['raw:durationMs', '1e400'],
        ['raw:totalTokens', '9223372036854775809'],
        ['raw:persistedOutputSize', '-0'],
      ]),
    ),
    done,
  ]);
}

/** cc-huge-line (built at test time): a 3,000,000-character base64 image and a 150,000-character signature. */
function hugeLine(): Buffer {
  const s = new CcSession({ seed: 'claude-code/huge-line' });
  const image = {
    type: 'image',
    source: { type: 'base64', media_type: 'image/png', data: base64(s.rng.fork('image'), 2_250_000) },
  };
  const u = s.user({ parentUuid: null, content: [textBlock(sentence(s.rng)), image], promptId: s.id('prompt-1') });
  const msgId = s.msgId();
  const requestId = s.requestId();
  const u1 = usage(s);
  const think = s.assistant({
    parentUuid: u.uuid as string,
    block: thinkingBlock(base64(s.rng.fork('signature'), 112_500)),
    msgId,
    requestId,
    usage: u1,
  });
  const text = s.assistant({
    parentUuid: think.uuid as string,
    block: textBlock(sentence(s.rng, 6, 16)),
    msgId,
    requestId,
    usage: u1,
    stopReason: 'end_turn',
  });
  return jsonl([u, think, text]);
}

/** A long tool output: numbered lines of 64 seeded sentences, just over `bytes`. */
function longOutput(rng: Rng, bytes: number): string {
  const pool: string[] = [];
  for (let i = 0; i < 64; i++) pool.push(sentence(rng, 8, 16));
  const lines: string[] = [];
  let n = 0;
  for (let i = 0; n <= bytes; i++) {
    const line = `${i + 1}\t${pool[i % pool.length]}`;
    lines.push(line);
    n += line.length + 1;
  }
  return lines.join('\n');
}

/** cc-over-parse-limit (built at test time): one valid tool-result line over 4 MiB among valid lines. */
function overParseLimit(): Buffer {
  const s = new CcSession({ seed: 'claude-code/over-parse-limit' });
  const u1 = prompt(s, null, '1');
  const callId = s.toolUseId();
  const call = s.assistant({
    parentUuid: u1.uuid as string,
    block: toolUseBlock(callId, 'Bash', { command: `cat ${words(s.rng, 1)}.txt`, description: sentence(s.rng, 3, 6) }),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usage(s),
    stopReason: 'tool_use',
  });
  const out = longOutput(s.rng.fork('output'), PARSE_LIMIT + 64 * 1024);
  const result = s.user({
    parentUuid: call.uuid as string,
    content: [toolResultBlock(callId, out)],
    promptId: s.id('prompt-1'),
    post: {
      toolUseResult: { stdout: out, stderr: '', interrupted: false, isImage: false },
      sourceToolAssistantUUID: call.uuid,
    },
  });
  return jsonl([u1, call, result, reply(s, result.uuid as string)]);
}

// ------------------------------------------------------------------ cases

const apiLog = buildApiLog();

function ccCase(c: Omit<CaseSpec, 'harness' | 'generator'>): CaseSpec {
  return { harness: 'claude-code', generator: GENERATOR, ...c };
}

export const cases: CaseSpec[] = [
  ccCase({
    name: 'api-log',
    requirements: ['REQ-ING-016', 'REQ-PRV-028', 'REQ-ING-014'],
    purpose:
      'The 2.1.301+ API request log: a route, a shape, four content-addressed blobs (one with string content), two requests (the second with base) and two replies whose requestRef names them.',
    expected:
      'Two user records (role user, string content) and two assistant records (role assistant, one text block, requestRef resolved to api-request ids), keyed by (sessionId, main, uuid); api-request-route, api-request-shape, four api-request-blob and two api-request records as uuid-less records keyed by ordinal and line hash; every blob hash verifies under the REQ-ING-016 rule (the system blob only after its string content is wrapped as one text block); request 2 links base to request 1; every shapeHash resolves to the shape; each tail hash names a blob of the file.',
    notes: [
      MARKER_NOTE,
      'shapeHash and requestDigest are 64 seeded hex characters: their preimages are unknown (research 7141-1 section 5.7), so they are not recomputed.',
      'params.betas[] and params.context_management.edits[] are empty, and the rare thread and echoWireToolInputs fields are left out: their values are vendor vocabulary not needed here.',
      'cacheControl[].path is a plausible message path; its meaning is not verified.',
      'The system blob holds a newline and U+2019 to exercise the hash rule with ensure_ascii=False.',
    ],
    files: [{ path: 'input/cc-api-log.jsonl', content: apiLog.bytes }],
  }),
  ccCase({
    name: 'api-log-tampered',
    requirements: ['REQ-ING-016', 'REQ-PRV-028'],
    purpose: 'The cc-api-log bytes with one ASCII letter changed inside one blob text, so that blob alone fails its hash check.',
    expected: `The records of cc-api-log, with the blob on line ${apiLog.tamperLine} reported as a hash mismatch and every other blob verified; the file still parses line by line and is not damaged.`,
    notes: [MARKER_NOTE, 'Derived in code from the cc-api-log bytes: same length, exactly one byte differs, the line stays valid JSON and UTF-8.'],
    files: [{ path: 'input/cc-api-log-tampered.jsonl', content: tamper(apiLog) }],
  }),
  ccCase({
    name: 'broken-record',
    requirements: ['REQ-PRV-013', 'REQ-PRV-014', 'REQ-PRV-059'],
    purpose:
      'Research 7141-1 E2: valid lines, a fragment from { cut inside a 3-byte UTF-8 character, mid-value fragments around a complete valid record, then valid lines.',
    expected:
      'Eight records, one per line (REQ-PRV-013): lines 1, 2, 5, 7 and 8 as user and assistant records; lines 3, 4 and 6 of kind unparsed, each keeping its place and line hash (line 3 also fails UTF-8 decoding); the file marked damaged (REQ-PRV-014); the record on line 5 keeps a parentUuid that names a record lost in a fragment.',
    notes: [
      MARKER_NOTE,
      'Line 3 holds only two envelope keys (parentUuid, isSidechain) before its cut, so it needs no marker of its own; lines 4 and 6 are record tails that hold their cwd marker.',
      'The cut drops the third byte of U+2019 (e2 80 99), so e2 80 is followed by the ASCII text that came after the character; the line ends before its string closes. The file is not valid UTF-8 and is written byte for byte.',
    ],
    files: [{ path: 'input/cc-broken-record.jsonl', content: brokenRecord() }],
  }),
  ccCase({
    name: 'truncated-tail',
    requirements: ['REQ-PRV-014', 'REQ-PRV-059'],
    purpose: 'Research 7141-1 E3: the last line is cut mid-JSON and has no final newline, as in a file being written.',
    expected:
      'Four records, one per line: user, assistant, user, then line 4 of kind unparsed keeping its place and line hash; the file marked damaged (REQ-PRV-014) and, having no final newline, treated as possibly still being written (research 7141-1 E3).',
    notes: [MARKER_NOTE, 'The cut line is an assistant record ended inside its usage object; it holds two envelope keys and needs no marker.'],
    files: [{ path: 'input/cc-truncated-tail.jsonl', content: truncatedTail() }],
  }),
  ccCase({
    name: 'empty',
    requirements: ['REQ-DED-008'],
    purpose: 'Research 7141-1 E1: a zero-byte transcript file.',
    expected:
      'No records; the file kept with a no-identity observation and no version, listed in the library manifest unassigned_files (REQ-DED-008); its SHA-256 is the hash of zero bytes; no crash.',
    notes: ['Zero bytes: no marker is possible, and the corpus guard asks none of an empty file (its whole-file check skips empty files).'],
    files: [{ path: 'input/cc-empty.jsonl', content: Buffer.alloc(0) }],
  }),
  ccCase({
    name: 'empty-middle-line',
    requirements: ['REQ-PRV-014', 'REQ-PRV-059'],
    purpose: 'An empty line between valid records, with a final LF.',
    expected:
      'Five records, one per line: user and assistant on lines 1, 2, 4 and 5, and line 3 (empty) of kind unparsed keeping its place and line hash; the file marked damaged (REQ-PRV-014: an empty line does not parse).',
    notes: [MARKER_NOTE],
    files: [{ path: 'input/cc-empty-middle-line.jsonl', content: emptyMiddleLine() }],
  }),
  ccCase({
    name: 'crlf-bom',
    requirements: ['REQ-PRV-013'],
    purpose: 'Research 7141-1 E25: a UTF-8 byte-order mark and CRLF after every line; every line is valid.',
    expected:
      'Four records (user, assistant, user, assistant) parsed with the BOM and each CR removed for parsing only; raw-line hashes and offsets cover the bytes as written (BOM and CR included).',
    notes: [MARKER_NOTE],
    files: [{ path: 'input/cc-crlf-bom.jsonl', content: crlfBom() }],
  }),
  ccCase({
    name: 'json-numbers',
    requirements: ['REQ-ING-008', 'REQ-ING-028'],
    purpose: 'JSON numbers a JavaScript parser would change (1e400, 0.10, -0, 2^63 + 1) and the string "true" where a boolean is usual, all kept as written.',
    expected:
      'Four records (user, assistant tool_use, user tool_result, assistant); the tool input keeps timeout 0.10 and run_in_background "true", and toolUseResult keeps durationMs 1e400, persistedOutputSize -0 and totalTokens 9223372036854775809 exactly as their source bytes, never coerced on ingest.',
    notes: [
      MARKER_NOTE,
      'Lines 2 and 3 are written byte for byte (RawLine): JSON.stringify cannot write these numbers. The field choice is synthetic; the shapes are what a parser must keep.',
    ],
    files: [{ path: 'input/cc-json-numbers.jsonl', content: jsonNumbers() }],
  }),
  ccCase({
    name: 'huge-line',
    requirements: ['REQ-PRV-013'],
    purpose:
      'Research 7141-1 E5: a user record with a 3,000,000-character base64 image and an assistant thinking record with a 150,000-character signature, each line under the 4 MiB parse limit.',
    expected:
      'Three records (user with text and image blocks, assistant thinking with an empty text and its signature, assistant text sharing its message.id and requestId); every field kept whole; nothing over the parse limit.',
    notes: [
      MARKER_NOTE,
      'The image data and signature are seeded random bytes in base64, not a real image or signature.',
      'Built at test time (README rule 5; G6): about 3.2 MB.',
    ],
    files: [],
    builtAtTest: [
      {
        path: 'input/cc-huge-line.jsonl',
        description:
          'A user record with a 3,000,000-character base64 image and an assistant record with a 150,000-character thinking signature, from the seed claude-code/huge-line.',
        build: hugeLine,
      },
    ],
  }),
  ccCase({
    name: 'over-parse-limit',
    requirements: ['REQ-SEC-055', 'REQ-SEC-077', 'REQ-PRV-014', 'REQ-PRV-060', 'REQ-PRV-074', 'REQ-PRV-092'],
    purpose: 'One valid JSON line over the 4 MiB parse limit (a long tool result) among valid lines; the file is not damaged.',
    expected:
      'Four records, one per line: user, assistant tool_use, line 3 of kind unparsed with a parse-limit observation (REQ-SEC-055, REQ-SEC-077, REQ-PRV-074, REQ-PRV-092) keeping its locator, bytes and record hash, then assistant text; the file not marked damaged (REQ-PRV-060).',
    notes: [MARKER_NOTE, 'Line 3 is valid JSON: only its size keeps it from being parsed.', 'Built at test time (README rule 5; G6): about 8.6 MB.'],
    files: [],
    builtAtTest: [
      {
        path: 'input/cc-over-parse-limit.jsonl',
        description: 'A Bash tool round trip whose result line (content and toolUseResult.stdout) is over 4 MiB, from the seed claude-code/over-parse-limit.',
        build: overParseLimit,
      },
    ],
  }),
];
