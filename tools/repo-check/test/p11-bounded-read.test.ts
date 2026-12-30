// Property and unit tests for shared zero-dependency P11 detector/redactor
// (RFC-0041 REQ-ISS-007, D1062-005) and descriptor-guarded bounded-read helper
// (RFC-0041 REQ-ISS-011, RFC-0042 REQ-HOK-603).
//
// Sensitive test inputs are assembled dynamically at runtime so pre-commit
// corpus-guard and gitleaks never flag this test source file.
// Uses existence-guarded dynamic imports so commit 1 fails strictly by
// AssertionError (REQ-BLD-043).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from './fixture-repo.ts';
import { assertPropSeedContract, createPrng, resolvePropSeed, seedHint } from './prop-seed.ts';

const P11_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'p11.ts');
const BOUNDED_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'bounded-read.ts');

interface P11Finding {
  kind: 'email' | 'home-path' | 'secret' | 'transcript-envelope' | 'control-char' | 'invisible-bidi';
  line: number;
  offset: number;
  sha: string;
  codePoint?: string;
  message: string;
}

interface P11Module {
  DISALLOWED_INVISIBLE_BIDI_CODEPOINTS: readonly number[];
  DISALLOWED_INVISIBLE_BIDI_SET: ReadonlySet<number>;
  scanP11(text: string): P11Finding[];
  hasDisallowedControlOrBidi(text: string): boolean;
  stripAnsiAndT8(text: string): string;
  redactP11(text: string): string;
}

type BoundedReadResult =
  | { ok: true; text: string; bytes: number }
  | { ok: false; kind: 'enoent' | 'device' | 'symlink' | 'non-regular' | 'oversized' | 'invalid-utf8' | 'io'; message: string };

interface BoundedReadModule {
  isWindowsReservedDevicePath(filePath: string): boolean;
  readFileBoundedStrict(filePath: string, maxBytes: number): BoundedReadResult;
  readStdinBoundedStrict(maxBytes: number, stream?: AsyncIterable<Buffer | Uint8Array | string>): Promise<BoundedReadResult>;
}

async function loadP11(): Promise<P11Module> {
  assert.equal(fs.existsSync(P11_PATH), true, `expected ${P11_PATH} to exist`);
  const mod = (await import(pathToFileURL(P11_PATH).href)) as Partial<P11Module>;
  assert.equal(typeof mod.scanP11, 'function', 'p11.ts must export scanP11');
  assert.equal(typeof mod.stripAnsiAndT8, 'function', 'p11.ts must export stripAnsiAndT8');
  assert.equal(typeof mod.redactP11, 'function', 'p11.ts must export redactP11');
  assert.equal(typeof mod.hasDisallowedControlOrBidi, 'function', 'p11.ts must export hasDisallowedControlOrBidi');
  return mod as P11Module;
}

async function loadBoundedRead(): Promise<BoundedReadModule> {
  assert.equal(fs.existsSync(BOUNDED_PATH), true, `expected ${BOUNDED_PATH} to exist`);
  const mod = (await import(pathToFileURL(BOUNDED_PATH).href)) as Partial<BoundedReadModule>;
  assert.equal(typeof mod.isWindowsReservedDevicePath, 'function', 'bounded-read.ts must export isWindowsReservedDevicePath');
  assert.equal(typeof mod.readFileBoundedStrict, 'function', 'bounded-read.ts must export readFileBoundedStrict');
  assert.equal(typeof mod.readStdinBoundedStrict, 'function', 'bounded-read.ts must export readStdinBoundedStrict');
  return mod as BoundedReadModule;
}

const EXPECTED_24_CODEPOINTS: readonly number[] = [
  0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2065,
  0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
];

test('REQ-ISS-007 property: shared P11 scanner permits allowed emails, synthetic paths, viewseshsynthetic, LF and tab while catching emails, home paths, secrets, PEM blocks, envelopes, C0/C1 and all 24 REQ-HRN-108 code points with zero-echo output', async () => {
  const p11 = await loadP11();

  const DEFAULT_SEED = 0x425007;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  // Verify zero-dependency acyclic leaf boundary.
  const src = fs.readFileSync(P11_PATH, 'utf8');
  assert.doesNotMatch(src, /from\s+['"]yaml['"]/, `p11.ts must not import yaml ${hint}`);
  assert.doesNotMatch(src, /agent-hooks/, `p11.ts must not import from tools/agent-hooks ${hint}`);

  // Verify exact 24 RFC-0007 REQ-HRN-108 code points (D1062-005).
  assert.equal(p11.DISALLOWED_INVISIBLE_BIDI_CODEPOINTS.length, 24);
  assert.deepEqual(
    [...p11.DISALLOWED_INVISIBLE_BIDI_CODEPOINTS].sort((a, b) => a - b),
    EXPECTED_24_CODEPOINTS,
  );

  // Permitted text: CRLF normalized to LF, LF, tab, allow-listed emails, RFC 2606 domains, synthetic home paths, viewseshsynthetic token.
  const allowedSamples = [
    'Clean line one.\r\n\tIndented line two.\n',
    `Contact info@nobul.tech or jose@nobul.tech or ${['12345+dev', 'users.noreply.github.com'].join('@')}.`,
    'RFC 2606: a@example.com, b@sub.example.org, c@example.net, d@app.test, e@x.invalid, f@y.example, g@z.localhost.',
    'Synthetic paths: /Users/fixture-user/repo, /Users/<name>/a, /Users/..., /home/$USER/x, C:\\Users\\fixture-user\\x, C:\\Users\\%USERNAME%\\x.',
    `Synthetic token: ${['ghp', '_viewseshsynthetic1234567890'].join('')} and ${['sk-', 'ant-viewseshsynthetic99'].join('')}.`,
    `Marked synthetic record: ${JSON.stringify(
      Object.fromEntries([
        ['session' + 'Id', 's1'],
        ['parent' + 'Uuid', 'p1'],
        ['uu' + 'id', 'u1'],
        ['c' + 'wd', '/synthetic/viewsesh-fixture/proj'],
      ]),
    )}`,
  ];
  for (const okText of allowedSamples) {
    assert.deepEqual(p11.scanP11(okText), [], `expected clean scan for: ${JSON.stringify(okText)}`);
  }

  // Disallowed emails (including inside fences, code spans, HTML comments, and URL-encoded).
  const badEmail = ['al' + 'ice', 'exam' + 'ple.io'].join('@');
  const encodedEmail = ['b' + 'ob', 'corp-priv' + 'ate.io'].join('%40');
  const emailContainers = [
    `Reach ${badEmail} today.`,
    `\`\`\`\n${badEmail}\n\`\`\``,
    `Inline \`${badEmail}\` here.`,
    `<!-- ${badEmail} -->`,
    `mailto:${encodedEmail}`,
  ];
  for (const sample of emailContainers) {
    const hits = p11.scanP11(sample);
    assert.ok(
      hits.some((h) => h.kind === 'email'),
      `expected email finding in: ${JSON.stringify(sample)}`,
    );
    for (const h of hits) {
      assert.equal(h.message.includes(badEmail), false, 'zero-echo: message must not echo email');
      assert.equal(h.message.includes('corp-private.io'), false, 'zero-echo: message must not echo decoded email');
      assert.match(h.sha, /^[0-9a-f]{12}$/);
    }
  }

  // Disallowed home paths across Unix, macOS, Windows, UNC, WSL, VS Code remote, and URL-encoded forms.
  const badUser = 'real' + 'person';
  const homePaths = [
    ['', 'Users', badUser, 'repo'].join('/'),
    ['', 'home', badUser, 'docs'].join('/'),
    ['', 'var', 'home', badUser, 'src'].join('/'),
    ['', 'System', 'Volumes', 'Data', 'Users', badUser, 'x'].join('/'),
    ['C:', 'Users', badUser, 'work'].join('\\'),
    ['C:', 'Users', badUser, 'work'].join('/'),
    ['\\\\host', 'c$', 'Users', badUser, 'work'].join('\\'),
    ['//wsl.localhost', 'Ubuntu', 'home', badUser, 'work'].join('/'),
    ['vscode-remote://wsl+Ubuntu', 'home', badUser, 'work'].join('/'),
    ['%2F', 'Users', '%2F', badUser, '%2Frepo'].join(''),
  ];
  for (const hp of homePaths) {
    const hits = p11.scanP11(`Path is ${hp} inside log.`);
    assert.ok(
      hits.some((h) => h.kind === 'home-path'),
      `expected home-path finding for ${hp}`,
    );
    for (const h of hits) {
      assert.equal(h.message.includes(badUser), false, 'zero-echo: message must not echo username');
    }
  }

  // Disallowed secret-prefix and PEM catalog (constructed dynamically to stay gitleaks-clean).
  const secrets = [
    ['-----BEGIN ', 'RSA PRIVATE KEY-----'].join(''),
    ['-----BEGIN ', 'OPENSSH PRIVATE KEY-----'].join(''),
    ['gh' + 'p_', '0123456789abcdef0123456789'].join(''),
    ['gh' + 'o_', '0123456789abcdef0123456789'].join(''),
    ['gh' + 'u_', '0123456789abcdef0123456789'].join(''),
    ['gh' + 's_', '0123456789abcdef0123456789'].join(''),
    ['gh' + 'r_', '0123456789abcdef0123456789'].join(''),
    ['github_' + 'pat_', '11AAAAAA0123456789_abcdef'].join(''),
    ['sk-' + 'ant-', 'api03-0123456789abcdef'].join(''),
    ['sk-' + 'proj-', '0123456789abcdef0123'].join(''),
    ['AK' + 'IA', '0123456789ABCDEF'].join(''),
    ['AS' + 'IA', 'FEDCBA9876543210'].join(''),
    ['xo' + 'xb-', '1234567890-abcdef'].join(''),
    ['xo' + 'xp-', '1234567890-abcdef'].join(''),
  ];
  for (const secret of secrets) {
    const hits = p11.scanP11(`\`\`\`\n${secret}\n\`\`\``);
    assert.ok(
      hits.some((h) => h.kind === 'secret'),
      `expected secret finding for prefix ${secret.slice(0, 6)}`,
    );
    for (const h of hits) {
      assert.equal(h.message.includes(secret), false, 'zero-echo: message must not echo secret');
    }
  }

  // Unmarked harness transcript envelopes (Claude Code, Codex, Antigravity, Cursor).
  const envelopes = [
    JSON.stringify(
      Object.fromEntries([
        ['session' + 'Id', 's1'],
        ['parent' + 'Uuid', 'p1'],
        ['uu' + 'id', 'u1'],
        ['c' + 'wd', '/tmp/project'],
      ]),
    ),
    JSON.stringify(
      Object.fromEntries([
        ['time' + 'stamp', '2026-12-28T00:00:00Z'],
        ['ty' + 'pe', 'event_msg'],
        ['pay' + 'load', { text: 'hello' }],
      ]),
    ),
    JSON.stringify(
      Object.fromEntries([
        ['step_' + 'index', 1],
        ['sou' + 'rce', 'user'],
        ['ty' + 'pe', 'USER_INPUT'],
      ]),
    ),
    JSON.stringify(
      Object.fromEntries([
        ['ro' + 'le', 'user'],
        ['mess' + 'age', { content: 'hello' }],
      ]),
    ),
  ];
  for (const envJson of envelopes) {
    const hits = p11.scanP11(envJson);
    assert.ok(
      hits.some((h) => h.kind === 'transcript-envelope'),
      'expected transcript-envelope finding for unmarked envelope',
    );
  }

  // Disallowed C0 (including NUL and bare CR after CRLF->LF) and C1 control characters.
  const controlSamples = [0x00, 0x01, 0x07, 0x08, 0x0b, 0x0c, 0x0d, 0x1b, 0x1f, 0x7f, 0x80, 0x85, 0x9b, 0x9f];
  for (const cp of controlSamples) {
    const text = `before${String.fromCodePoint(cp)}after`;
    const hits = p11.scanP11(text);
    assert.ok(
      hits.some((h) => h.kind === 'control-char'),
      `expected control-char finding for U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
    );
    assert.equal(p11.hasDisallowedControlOrBidi(text), true);
  }

  // All 24 RFC-0007 REQ-HRN-108 invisible/directional/line-separator code points.
  for (const cp of EXPECTED_24_CODEPOINTS) {
    const ch = String.fromCodePoint(cp);
    const hex = `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
    const text = `prefix${ch}suffix`;
    const hits = p11.scanP11(text);
    assert.ok(
      hits.some((h) => h.kind === 'invisible-bidi' && h.codePoint === hex),
      `expected invisible-bidi finding for ${hex}; got ${JSON.stringify(hits)}`,
    );
    assert.equal(p11.hasDisallowedControlOrBidi(text), true);
    for (const h of hits) {
      assert.equal(h.message.includes(ch), false, `zero-echo: message must not echo raw ${hex}`);
    }
  }

  // T8 sanitization and P11 redaction helpers.
  const esc = String.fromCharCode(0x1b);
  const bel = String.fromCharCode(0x07);
  const dirty = `${esc}[31mred${esc}[0m ${esc}]0;evil${bel}ok\u202e\u200b\u061c\u2028\ufeff${String.fromCharCode(0x00, 0x85)}end\r\nline2\rbare`;
  const cleaned = p11.stripAnsiAndT8(dirty);
  assert.equal(p11.hasDisallowedControlOrBidi(cleaned), false, `stripAnsiAndT8 left disallowed char in ${JSON.stringify(cleaned)}`);
  assert.equal(cleaned.includes('red'), true);
  assert.equal(cleaned.includes('ok'), true);
  assert.equal(cleaned.includes('evil'), false, 'OSC payload must be stripped');
  assert.equal(cleaned.includes('\r'), false, 'CR must be stripped or normalized to LF');
  assert.equal(cleaned.includes('\n'), true, 'LF must be preserved');

  const redacted = p11.redactP11(`Email ${badEmail} path ${homePaths[0]} token ${secrets[2]}`);
  assert.equal(redacted.includes(badEmail), false, hint);
  assert.equal(redacted.includes(badUser), false, hint);
  assert.equal(redacted.includes(secrets[2]), false, hint);

  // Seeded property sweep (>= 120 generated combinations across clean, boundary, and malformed/planted inputs).
  const nextRand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(nextRand() * arr.length)]!;
  const randLetters = (len: number): string => {
    const alphabet = 'abcdefghjkmnpqrstuvwxyz';
    let s = '';
    for (let k = 0; k < len; k += 1) s += alphabet[Math.floor(nextRand() * alphabet.length)]!;
    return s;
  };
  const wrapContainer = (payload: string, mode: number): string => {
    if (mode === 0) return `Note line: ${payload} end.`;
    if (mode === 1) return `\`\`\`\n${payload}\n\`\`\``;
    if (mode === 2) return `Inline \`${payload}\` token.`;
    return `<!-- ${payload} -->`;
  };

  for (let trial = 0; trial < 120; trial += 1) {
    const category = trial % 7;
    const container = Math.floor(nextRand() * 4);

    if (category === 0) {
      // Clean randomized allowed combinations (RFC 2606 emails, allow-listed contacts, synthetic paths, viewseshsynthetic).
      const cleanToken = pick(allowedSamples);
      const doc = `${wrapContainer(cleanToken, container)}\nLine ${trial}\tclean.\r\n`;
      const hits = p11.scanP11(doc);
      assert.deepEqual(hits, [], `trial=${trial} expected clean scan for allowed sample ${hint}`);
      assert.equal(p11.hasDisallowedControlOrBidi(doc), false, `trial=${trial} clean sample must have no control/bidi ${hint}`);
      continue;
    }

    if (category === 1) {
      const localUser = `u${randLetters(6)}`;
      const domain = `${randLetters(5)}-corp.io`;
      const email = [localUser, domain].join(nextRand() < 0.35 ? '%40' : '@');
      const doc = wrapContainer(`contact ${email}`, container);
      const hits = p11.scanP11(doc);
      assert.ok(
        hits.some((h) => h.kind === 'email'),
        `trial=${trial} expected email finding ${hint}`,
      );
      for (const h of hits) {
        assert.equal(h.message.includes(domain), false, `trial=${trial} zero-echo violated for domain ${hint}`);
        assert.match(h.sha, /^[0-9a-f]{12}$/, `trial=${trial} sha format ${hint}`);
      }
      assert.equal(p11.redactP11(doc).includes(domain), false, `trial=${trial} redactP11 must scrub email ${hint}`);
      continue;
    }

    if (category === 2) {
      const privUser = `p${randLetters(7)}`;
      const hp = pick([
        ['', 'Users', privUser, 'work'].join('/'),
        ['', 'home', privUser, 'src'].join('/'),
        ['C:', 'Users', privUser, 'docs'].join('\\'),
        ['%2F', 'Users', '%2F', privUser, '%2Frepo'].join(''),
      ]);
      const doc = wrapContainer(`path=${hp}`, container);
      const hits = p11.scanP11(doc);
      assert.ok(
        hits.some((h) => h.kind === 'home-path'),
        `trial=${trial} expected home-path finding ${hint}`,
      );
      for (const h of hits) {
        assert.equal(h.message.includes(privUser), false, `trial=${trial} zero-echo violated for home user ${hint}`);
      }
      assert.equal(p11.redactP11(doc).includes(privUser), false, `trial=${trial} redactP11 must scrub home user ${hint}`);
      continue;
    }

    if (category === 3) {
      const plantedSecret = pick(secrets);
      const doc = wrapContainer(`token ${plantedSecret}`, container);
      const hits = p11.scanP11(doc);
      assert.ok(
        hits.some((h) => h.kind === 'secret'),
        `trial=${trial} expected secret finding ${hint}`,
      );
      for (const h of hits) {
        assert.equal(h.message.includes(plantedSecret), false, `trial=${trial} zero-echo violated for secret ${hint}`);
      }
      assert.equal(p11.redactP11(doc).includes(plantedSecret), false, `trial=${trial} redactP11 must scrub secret ${hint}`);
      continue;
    }

    if (category === 4) {
      const envPayload = pick(envelopes);
      const doc = wrapContainer(envPayload, container);
      const hits = p11.scanP11(doc);
      assert.ok(
        hits.some((h) => h.kind === 'transcript-envelope'),
        `trial=${trial} expected transcript-envelope finding ${hint}`,
      );
      continue;
    }

    if (category === 5) {
      const cp = pick(controlSamples);
      const doc = wrapContainer(`before${String.fromCodePoint(cp)}after`, container);
      const hits = p11.scanP11(doc);
      assert.ok(
        hits.some((h) => h.kind === 'control-char'),
        `trial=${trial} expected control-char finding for cp=${cp} ${hint}`,
      );
      assert.equal(p11.hasDisallowedControlOrBidi(doc), true, `trial=${trial} control-char detection ${hint}`);
      assert.equal(p11.hasDisallowedControlOrBidi(p11.stripAnsiAndT8(doc)), false, `trial=${trial} stripAnsiAndT8 must clear cp=${cp} ${hint}`);
      continue;
    }

    const bidiCp = pick(EXPECTED_24_CODEPOINTS);
    const ch = String.fromCodePoint(bidiCp);
    const hex = `U+${bidiCp.toString(16).toUpperCase().padStart(4, '0')}`;
    const doc = wrapContainer(`pre${ch}post`, container);
    const hits = p11.scanP11(doc);
    assert.ok(
      hits.some((h) => h.kind === 'invisible-bidi' && h.codePoint === hex),
      `trial=${trial} expected invisible-bidi ${hex} ${hint}`,
    );
    for (const h of hits) {
      assert.equal(h.message.includes(ch), false, `trial=${trial} zero-echo violated for ${hex} ${hint}`);
    }
    assert.equal(p11.hasDisallowedControlOrBidi(p11.stripAnsiAndT8(doc)), false, `trial=${trial} stripAnsiAndT8 must clear ${hex} ${hint}`);
  }
});

test('REQ-ISS-007: bounded-read enforces descriptor-guarded regular-file checks, size caps, fatal UTF-8, Windows reserved device stems and bounded stdin reading', async (t) => {
  const br = await loadBoundedRead();

  // Verify zero-dependency acyclic leaf boundary.
  const src = fs.readFileSync(BOUNDED_PATH, 'utf8');
  assert.doesNotMatch(src, /from\s+['"]yaml['"]/, 'bounded-read.ts must not import yaml');
  assert.doesNotMatch(src, /agent-hooks/, 'bounded-read.ts must not import from tools/agent-hooks');

  // Extension-agnostic Windows reserved device stems and extended namespaces.
  for (const dev of [
    'CON',
    'con.txt',
    'NUL',
    'nul.md',
    'PRN.',
    'AUX.tar.gz',
    'COM1',
    'com9.log',
    'LPT1',
    'lpt9.txt',
    'nested/dir/NUL.md',
    'C:\\tmp\\con.txt',
    '\\\\?\\C:\\tmp\\file.txt',
    '\\\\.\\NUL',
    '//?/C:/tmp/file.txt',
    '//./CON',
  ]) {
    assert.equal(br.isWindowsReservedDevicePath(dev), true, `expected reserved device rejection for ${dev}`);
    const res = br.readFileBoundedStrict(dev, 1024);
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.kind, 'device', `expected device error kind for ${dev}`);
  }
  for (const safe of ['config.yml', 'console.ts', 'nullable.md', 'com10.txt', 'lpt0.txt', 'dir/auxiliary.md']) {
    assert.equal(br.isWindowsReservedDevicePath(safe), false, `expected safe path ${safe}`);
  }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-bounded-read-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  // Exact cap inclusive and cap + 1 rejection.
  const exactFile = path.join(dir, 'exact.txt');
  fs.writeFileSync(exactFile, 'a'.repeat(64), 'utf8');
  const okRes = br.readFileBoundedStrict(exactFile, 64);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.text, 'a'.repeat(64));
    assert.equal(okRes.bytes, 64);
  }
  const overRes = br.readFileBoundedStrict(exactFile, 63);
  assert.equal(overRes.ok, false);
  if (!overRes.ok) assert.equal(overRes.kind, 'oversized');

  // Fatal UTF-8 decoding.
  const badUtf8File = path.join(dir, 'bad-utf8.bin');
  fs.writeFileSync(badUtf8File, Buffer.from([0x61, 0xff, 0xfe, 0x62]));
  const utf8Res = br.readFileBoundedStrict(badUtf8File, 1024);
  assert.equal(utf8Res.ok, false);
  if (!utf8Res.ok) assert.equal(utf8Res.kind, 'invalid-utf8');

  // Non-regular directory and missing file.
  const dirRes = br.readFileBoundedStrict(dir, 1024);
  assert.equal(dirRes.ok, false);
  if (!dirRes.ok) assert.equal(dirRes.kind, 'non-regular');

  const missingRes = br.readFileBoundedStrict(path.join(dir, 'missing.txt'), 1024);
  assert.equal(missingRes.ok, false);
  if (!missingRes.ok) assert.equal(missingRes.kind, 'enoent');

  // Symlink rejection.
  const linkPath = path.join(dir, 'link.txt');
  fs.symlinkSync(exactFile, linkPath);
  const linkRes = br.readFileBoundedStrict(linkPath, 1024);
  assert.equal(linkRes.ok, false);
  if (!linkRes.ok) assert.equal(linkRes.kind, 'symlink');

  // Bounded stdin stream reader (multi-chunk split multi-byte UTF-8, cap + 1, invalid UTF-8).
  const multiByte = Buffer.from('hello \u2014 world', 'utf8');
  const splitIdx = 7; // splits 3-byte em-dash across two chunks
  const okStdin = await br.readStdinBoundedStrict(multiByte.length, Readable.from([multiByte.subarray(0, splitIdx), multiByte.subarray(splitIdx)]));
  assert.equal(okStdin.ok, true);
  if (okStdin.ok) {
    assert.equal(okStdin.text, 'hello \u2014 world');
    assert.equal(okStdin.bytes, multiByte.length);
  }
  const overStdin = await br.readStdinBoundedStrict(multiByte.length - 1, Readable.from([multiByte.subarray(0, splitIdx), multiByte.subarray(splitIdx)]));
  assert.equal(overStdin.ok, false);
  if (!overStdin.ok) assert.equal(overStdin.kind, 'oversized');

  const badStdin = await br.readStdinBoundedStrict(64, Readable.from([Buffer.from([0xc3, 0x28])]));
  assert.equal(badStdin.ok, false);
  if (!badStdin.ok) assert.equal(badStdin.kind, 'invalid-utf8');
});
