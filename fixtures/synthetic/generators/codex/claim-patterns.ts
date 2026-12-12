// The claim-pattern tree of the RFC-0003 test plan: one small entry per claim
// pattern of RFC-0003 "Claim rules" and per name of RFC-0002 "Credential
// list" (with `unified-install-secret` and the leading-dot forms of
// REQ-SEC-101), near misses, credential names inside claimed directories and
// a sidecar journal.jsonl. Claim rules decide from the path alone, so every
// entry holds only a few synthetic bytes. Names the corpus guard rejects
// (G1: databases, protobuf, compressed, backup and temporary files) and
// Markdown are built at test time (fixtures/synthetic/README.md rule 5).

import type { BuiltAtTest, CaseSpec, FixtureFile } from '../lib/case.ts';
import { Rng } from '../lib/rng.ts';
import { MARKER, MARKER_KEY, fixtureUuid } from '../lib/values.ts';
import { DAY_MS, rolloutPath } from './rollout.ts';

const GENERATOR = 'fixtures/synthetic/generators/codex/claim-patterns.ts';
const SEED = 'router/claim-patterns';

/** One entry of the tree and the claim outcome RFC-0003 gives it. */
export interface ClaimExpectation {
  /** Path relative to the chosen root (the case's `input/`). */
  path: string;
  /** `<as> (<adapter>)`, `excluded (credential list)` or `not claimed`. */
  outcome: string;
  /** The claim-rule pattern or credential-list entry that decides it; `none` when no row matches. */
  rule: string;
}

const ROUTER = 'transcript candidate (JSON Lines router)';
const EXCLUDED = 'excluded (credential list)';
const UNCLAIMED = 'not claimed';
const sidecar = (adapter: string): string => `sidecar (${adapter})`;
const preserved = (adapter: string): string => `preserved file (${adapter})`;
const sourceSet = (adapter: string): string => `source set (${adapter})`;

/** Names that cannot be committed: G1 database, protobuf, compressed, backup and temporary names, and Markdown (no Markdown in the fixture tree). */
const BUILT_AT_TEST_RE = /\.(db|sqlite|sqlite3|vscdb)([-.][^/]+)?$|\.pb(\.[^/]+)?$|\.zst$|\.bak$|\.tmp$|\.md$/i;

function rows(): ClaimExpectation[] {
  const rng = new Rng(SEED);
  const row = (path: string, outcome: string, rule: string): ClaimExpectation => ({ path, outcome, rule });
  const proj = '-synthetic-viewsesh-fixture';

  // Claude Code project folder (research 7141-1).
  const session = fixtureUuid(SEED, 'claude-session');
  const cc = `.claude/projects/${proj}`;
  const sub = `${cc}/${session}/subagents`;
  const agent1 = `agent-${rng.hex(17)}`;
  const agent2 = `agent-${rng.hex(17)}`;
  const workflow = `${sub}/workflows/${rng.hex(12)}`;
  const toolResult = rng.hex(16);

  // Cursor agent CLI 1.x and 2.x (research 7141-2, 7141-20); the 2.x home directory name is a placeholder.
  const chat = `.cursor/chats/${rng.hex(32)}/${fixtureUuid(SEED, 'cursor-agent')}`;
  const chatWithoutStore = `.cursor/chats/${rng.hex(32)}/${fixtureUuid(SEED, 'cursor-agent-2')}`;
  const transcript = fixtureUuid(SEED, 'cursor-transcript');
  const hostSession = fixtureUuid(SEED, 'agent-host-session');
  const host = `agent-cli/agent-host/sessions/${hostSession}`;

  // Antigravity (research 7141-3 section 2, 7141-17).
  const cascade = fixtureUuid(SEED, 'cascade');
  const ag = '.gemini/antigravity';
  const brain = `${ag}/brain/${cascade}`;

  // Codex (research 7141-3 section 3).
  const codexLive = `.codex/${rolloutPath(0, fixtureUuid(SEED, 'codex-thread'))}`;
  const codexCold = `.codex/${rolloutPath(DAY_MS, fixtureUuid(SEED, 'codex-cold-thread'))}`;
  const codexArchived = `.codex/archived_sessions/${rolloutPath(0, fixtureUuid(SEED, 'codex-archived-thread')).split('/').pop()}`;
  const codexDay = codexLive.slice(0, codexLive.lastIndexOf('/'));

  return [
    // Claude Code
    row(`${cc}/${session}.jsonl`, ROUTER, '**/*.jsonl'),
    row(`${cc}/${session}/journal.jsonl`, ROUTER, '**/*.jsonl'),
    row(`${sub}/${agent1}.jsonl`, ROUTER, '**/*.jsonl'),
    row(`${sub}/${agent1}.meta.json`, sidecar('claude-code'), '**/subagents/**/*.meta.json'),
    row(`${workflow}/journal.jsonl`, sidecar('claude-code'), '**/subagents/workflows/*/journal.jsonl'),
    row(`${workflow}/${agent2}.jsonl`, ROUTER, '**/*.jsonl'),
    row(`${workflow}/${agent2}.meta.json`, sidecar('claude-code'), '**/subagents/**/*.meta.json'),
    row(`${cc}/${session}/tool-results/${toolResult}.txt`, sidecar('claude-code'), '**/tool-results/*.txt'),
    row(`${cc}/${session}/tool-results/nested/${toolResult}.txt`, UNCLAIMED, 'none'),
    row(`${sub}/.credentials.json`, EXCLUDED, 'credentials.json'),
    row(`${cc}/.env`, EXCLUDED, '.env'),
    row(`${cc}/.env.local`, EXCLUDED, '.env.*'),
    row(`${cc}/.env.x.jsonl`, EXCLUDED, '.env.*'),
    row('.claude/.credentials.json', EXCLUDED, 'credentials.json'),
    row('.claude/settings.json', UNCLAIMED, 'none'),

    // Cursor agent CLI 1.x
    row(`${chat}/store.db`, sourceSet('cursor-cli'), '**/store.db'),
    row(`${chat}/store.db-wal`, sourceSet('cursor-cli'), '**/store.db'),
    row(`${chat}/store.db-shm`, sourceSet('cursor-cli'), '**/store.db'),
    row(`${chat}/store.db-journal`, sourceSet('cursor-cli'), '**/store.db'),
    row(`${chat}/meta.json`, sidecar('cursor-cli'), 'meta.json beside a store.db'),
    row(`${chat}/prompt_history.json`, sidecar('cursor-cli'), 'prompt_history.json beside a store.db'),
    row(`${chat}/store.db.bak`, UNCLAIMED, 'none'),
    row(`${chat}/auth.json`, EXCLUDED, 'auth.json'),
    row(`${chat}/id_rsa`, EXCLUDED, 'id_rsa'),
    row(`${chat}/.id_rsa`, EXCLUDED, 'id_rsa'),
    row(`${chatWithoutStore}/meta.json`, UNCLAIMED, 'none'),
    row(`.cursor/projects/${proj}/agent-transcripts/${transcript}/${transcript}.jsonl`, ROUTER, '**/*.jsonl'),

    // Cursor agent CLI 2.x
    row(`${host}/session.sqlite`, sourceSet('cursor-cli'), '**/session.sqlite'),
    row(`${host}/session.sqlite-wal`, sourceSet('cursor-cli'), '**/session.sqlite'),
    row(`${host}/session.sqlite-shm`, sourceSet('cursor-cli'), '**/session.sqlite'),
    row(`${host}/session.sqlite-journal`, sourceSet('cursor-cli'), '**/session.sqlite'),
    row(`${host}/meta.json`, sidecar('cursor-cli'), 'meta.json beside a session.sqlite'),
    row(`${host}/usage.json`, sidecar('cursor-cli'), 'usage.json beside a session.sqlite'),
    row(`${host}/prompt_history.json`, UNCLAIMED, 'none'),
    row(`${host}/id_ecdsa`, EXCLUDED, 'id_ecdsa'),
    row(`${host}/.id_ecdsa`, EXCLUDED, 'id_ecdsa'),
    row(`${host}/.unified-install-secret`, EXCLUDED, 'unified-install-secret'),
    row('agent-cli/unified-install-secret', EXCLUDED, 'unified-install-secret'),
    row(`agent-cli/agent-host/projects/${proj}/agent-transcripts/${hostSession}/${hostSession}.jsonl`, ROUTER, '**/*.jsonl'),

    // Cursor IDE store (credential list)
    row('cursor-ide/User/globalStorage/state.vscdb', EXCLUDED, 'state.vscdb'),
    row('cursor-ide/User/globalStorage/.state.vscdb', EXCLUDED, 'state.vscdb'),
    row('cursor-ide/User/globalStorage/state.vscdb.backup', EXCLUDED, 'state.vscdb.*'),
    row('cursor-ide/User/globalStorage/.state.vscdb.backup', EXCLUDED, 'state.vscdb.*'),
    row('cursor-ide/User/globalStorage/state.vscdb-wal', EXCLUDED, 'state.vscdb-*'),
    row('cursor-ide/User/globalStorage/.state.vscdb-shm', EXCLUDED, 'state.vscdb-*'),

    // Antigravity
    row(`${ag}/conversations/${cascade}.db`, sourceSet('antigravity'), '**/conversations/*.db'),
    row(`${ag}/conversations/${cascade}.db-wal`, sourceSet('antigravity'), '**/conversations/*.db'),
    row(`${ag}/conversations/${cascade}.db-shm`, sourceSet('antigravity'), '**/conversations/*.db'),
    row(`${ag}/conversations/store.db`, sourceSet('cursor-cli'), '**/store.db'),
    row(`${ag}/conversations_precompact/${cascade}.db`, sourceSet('antigravity'), '**/conversations_precompact/*.db'),
    row(`${ag}/conversations_precompact/${cascade}.db-wal`, sourceSet('antigravity'), '**/conversations_precompact/*.db'),
    row(`${ag}/conversations_precompact/${cascade}.db-shm`, sourceSet('antigravity'), '**/conversations_precompact/*.db'),
    row(`${ag}/conversations/${cascade}.pb`, preserved('antigravity'), '**/conversations/*.pb'),
    row(`${ag}/implicit/${fixtureUuid(SEED, 'implicit')}.pb`, preserved('antigravity'), '**/implicit/*.pb'),
    row(`${ag}/conversations/${cascade}.pb.tmp`, UNCLAIMED, 'none'),
    row(`${ag}/conversations/nested/${cascade}.db`, UNCLAIMED, 'none'),
    row(`${ag}/conversations/id_dsa`, EXCLUDED, 'id_dsa'),
    row(`${ag}/conversations/.id_dsa`, EXCLUDED, 'id_dsa'),
    row(`${brain}/.system_generated/logs/overview.txt`, ROUTER, '**/brain/*/.system_generated/logs/overview.txt'),
    row(`${brain}/.system_generated/logs/transcript.jsonl`, ROUTER, '**/*.jsonl'),
    row(`${brain}/.system_generated/messages/${fixtureUuid(SEED, 'message')}.json`, sidecar('antigravity'), '**/brain/*/.system_generated/messages/*.json'),
    row(`${brain}/.system_generated/messages/auth.json`, EXCLUDED, 'auth.json'),
    row(`${brain}/.system_generated/messages/.secrets.json`, EXCLUDED, 'secrets.json'),
    row(`${brain}/.system_generated/steps/3/output.txt`, sidecar('antigravity'), '**/brain/*/.system_generated/steps/*/output.txt'),
    row(`${brain}/.system_generated/tasks/${rng.hex(8)}.log`, sidecar('antigravity'), '**/brain/*/.system_generated/tasks/*.log'),
    row(`${brain}/task.md`, sidecar('antigravity'), '**/brain/*/*.md'),
    row(`${brain}/task.md.resolved`, sidecar('antigravity'), '**/brain/*/*.md.resolved*'),
    row(`${brain}/task.md.resolved.0`, sidecar('antigravity'), '**/brain/*/*.md.resolved*'),
    row(`${brain}/task.md.metadata.json`, sidecar('antigravity'), '**/brain/*/*.md.metadata.json'),
    row(`${brain}/credentials.json`, EXCLUDED, 'credentials.json'),
    row(`${brain}/fixture.pem`, EXCLUDED, '*.pem'),
    row(`${brain}/.fixture.pem`, EXCLUDED, '*.pem'),
    row(`${ag}/annotations/${cascade}.pbtxt`, sidecar('antigravity'), '**/annotations/*.pbtxt'),
    row('.gemini/config/config.json', EXCLUDED, '.gemini/config/config.json'),
    row('backup/.gemini/config/config.json', EXCLUDED, '.gemini/config/config.json'),
    row('.gemini/oauth_creds.json', EXCLUDED, 'oauth_creds.json'),
    row('.gemini/.oauth_creds.json', EXCLUDED, 'oauth_creds.json'),
    row('.gemini/mcp-oauth-tokens.json', EXCLUDED, 'mcp-oauth-tokens.json'),
    row('.gemini/.mcp-oauth-tokens.json', EXCLUDED, 'mcp-oauth-tokens.json'),
    row('.gemini/a2a-oauth-tokens.json', EXCLUDED, 'a2a-oauth-tokens.json'),
    row('.gemini/.a2a-oauth-tokens.json', EXCLUDED, 'a2a-oauth-tokens.json'),

    // Codex
    row(codexLive, ROUTER, '**/*.jsonl'),
    row(`${codexCold}.zst`, preserved('codex'), '**/rollout-*.jsonl.zst'),
    row(codexArchived, ROUTER, '**/*.jsonl'),
    row('.codex/history.jsonl', ROUTER, '**/*.jsonl'),
    row('.codex/state_5.sqlite', UNCLAIMED, 'none'),
    row('.codex/auth.json', EXCLUDED, 'auth.json'),
    row('.codex/.auth.json', EXCLUDED, 'auth.json'),
    row('.codex/secrets.json', EXCLUDED, 'secrets.json'),
    row(`${codexDay}/AUTH.JSON`, EXCLUDED, 'auth.json'),
    row(`${codexDay}/id_ed25519`, EXCLUDED, 'id_ed25519'),
    row(`${codexDay}/.id_ed25519`, EXCLUDED, 'id_ed25519'),
  ].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** The claim outcome of every entry of the tree, sorted by path. */
export const CLAIM_EXPECTATIONS: readonly ClaimExpectation[] = rows();

/** A few synthetic bytes naming the entry; JSON (with the marker) for JSON and JSON Lines names. */
function contentOf(p: string): Buffer {
  const lower = p.toLowerCase();
  if (lower.endsWith('.json') || lower.endsWith('.jsonl')) {
    return Buffer.from(`${JSON.stringify({ [MARKER_KEY]: MARKER, claim_pattern: p })}\n`, 'utf8');
  }
  return Buffer.from(`${MARKER} claim-pattern entry: ${p}\n`, 'utf8');
}

export function claimPatternsCase(): CaseSpec {
  const files: FixtureFile[] = [];
  const builtAtTest: BuiltAtTest[] = [];
  for (const e of rows()) {
    const at = `input/${e.path}`;
    if (BUILT_AT_TEST_RE.test(e.path)) {
      builtAtTest.push({
        path: at,
        description: 'a few synthetic bytes under a name the guard rejects (claim rules never open files)',
        build: () => contentOf(e.path),
      });
    } else {
      files.push({ path: at, content: contentOf(e.path) });
    }
  }
  const table = rows()
    .map((e) => `${e.path}: ${e.outcome} (rule ${e.rule})`)
    .join('\n');
  return {
    harness: 'router',
    name: 'claim-patterns',
    generator: GENERATOR,
    requirements: ['REQ-ING-003', 'REQ-ING-015', 'REQ-SEC-101', 'REQ-SEC-106', 'REQ-SEC-107', 'REQ-PRV-011', 'REQ-PRV-054'],
    purpose:
      'Every claim pattern of RFC-0003 "Claim rules" and every credential-list name, with near misses (including conversations/store.db where two source-set rows match), ' +
      'credential names inside claimed directories (including .env.x.jsonl, which also matches **/*.jsonl), so ingest decides each claim from the path alone (a spy shows no entry opened first).',
    expected:
      'Claim outcome per path relative to input/ (RFC-0003 "Claim rules"; RFC-0002 "Credential list"; REQ-SEC-101, 106, 107). ' +
      'The credential list wins over every row (even on opt-in, .env.x.jsonl is stored as bytes with no records and a no-identity observation, REQ-SEC-107); ' +
      'when two source-set rows match (conversations/store.db), the first row in table order (**/store.db, cursor-cli) claims it; a sidecar or preserved-file row wins over the router row. ' +
      'Excluded and unclaimed entries are recorded from their directory entry only, never opened or hashed (REQ-PRV-011, REQ-PRV-054).\n' +
      table,
    notes: [
      `Synthetic marker (G3): every .json and .jsonl entry is one JSON object holding "${MARKER_KEY}": "${MARKER}"; other entries are one text line starting with the marker.`,
      'Entry contents are a few synthetic bytes naming the path: claim rules never open files. A full ingest of this tree records ' +
        'parse failures for the source sets and preserved files, which hold no SQLite, protobuf or zstd data.',
      'Database, protobuf, compressed, backup and temporary names (G1) and the Markdown sidecar task.md are built at test time (README rule 5).',
      'backup/.gemini/config/config.json is excluded: a credential-list path matches, segment by segment and case-insensitively, ' +
        'as a suffix of the path of the entry (RFC-0002 "Credential list"), so a copy under backup/ matches .gemini/config/config.json.',
      'agent-cli/ stands for the agent CLI 2.x home directory, whose name the research leaves to an environment variable.',
      'AUTH.JSON tests case-insensitive name matching; it sits in a directory with no other auth.json so case-insensitive file systems hold both.',
    ],
    files,
    builtAtTest,
  };
}
