import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import * as native from '../src/codex-native.ts';

const root = path.resolve(import.meta.dirname, '../../..');

type Hook = { eventName: string; sourcePath: string; command: string; enabled: boolean; trustStatus: string };
type Classifier = {
  codexHookSignals?: (
    hooks: Hook[],
    sourcePath: string,
    declaration: Record<string, unknown>,
  ) => { discovered: boolean; loaded: boolean; reason?: string; actions?: string[] };
};

test('REQ-HCD-020 verifies the full checkout reading policy in the native revision snapshot', () => {
  const file = 'agents/codex-reading.json';
  const { snapshot } = native.nativeSnapshot(root, {
    ok: false,
    evidence: 'synthetic',
    surface: 'cli',
    harnessVersion: 'synthetic',
    model: 'synthetic',
    platform: process.platform,
    usage: null,
    costUsd: null,
    probes: [],
    gaps: [],
  });
  assert.ok(snapshot[file], 'missing reading policy in revision checks');
  assert.equal(snapshot[file], fs.readFileSync(path.join(root, file), 'utf8'));
});

function inventory() {
  const classify = (native as Classifier).codexHookSignals;
  assert.ok(classify, 'missing native hook inventory check');
  const sourcePath = path.join(root, '.codex/hooks.json');
  const declaration = JSON.parse(fs.readFileSync(sourcePath, 'utf8')).hooks;
  const hooks = ['sessionStart', 'subagentStart', 'preToolUse', 'postToolUse', 'preCompact', 'postCompact'].map((eventName) => ({
    eventName,
    sourcePath,
    enabled: true,
    trustStatus: 'untrusted',
    command: declaration[eventName[0].toUpperCase() + eventName.slice(1)]?.[0]?.hooks[0].command,
  }));
  const assess = (items: Hook[]) => classify(items, sourcePath, declaration);
  return { hooks, assess };
}

test('REQ-HCD-020 compares both compact events in native hook inventory to the reviewed checkout', () => {
  const { hooks, assess } = inventory();
  assert.equal(assess(hooks.filter((h) => h.eventName !== 'sessionStart')).discovered, false);
  assert.partialDeepStrictEqual(assess(hooks), { discovered: true, loaded: true });
  for (const event of ['preCompact', 'postCompact']) {
    const controls = hooks.filter((h) => h.eventName !== event);
    assert.equal(assess(controls).discovered, false);
    for (const change of [{ command: 'wrong handler' }, { sourcePath: 'different checkout' }, { enabled: false }])
      assert.equal(assess(hooks.map((h) => (h.eventName === event ? { ...h, ...change } : h))).loaded, false);
  }
});

// REQ-HRN-071 and REQ-HRN-073 govern the independent review of these diagnostics.
test('REQ-HCD-020 rejected compact bindings identify the event, cause and remedy privately', () => {
  const { hooks, assess } = inventory();
  const sentinel = 'private-inventory-value';
  for (const event of ['preCompact', 'postCompact']) {
    const cases: [Partial<Hook> | null, RegExp][] = [
      [null, /absent|missing|not found/i],
      [{ command: sentinel }, /command|handler/i],
      [{ sourcePath: sentinel }, /source|checkout|path/i],
      [{ enabled: false }, /disabled|not enabled/i],
      [{ trustStatus: sentinel }, /trust|approval/i],
    ];
    for (const [change, cause] of cases) {
      const result = assess(hooks.flatMap((h) => (h.eventName !== event ? [h] : change ? [{ ...h, ...change }] : [])));
      assert.equal(result.loaded, false);
      assert.match(result.reason ?? '', new RegExp(event, 'i'));
      assert.match(result.reason ?? '', cause);
      assert.ok(result.actions?.some((action) => action.trim()));
      assert.match(result.actions?.join(' ') ?? '', /restore|repair|regenerate|check|review|enable|rerun|retry|agents:sync/i);
      assert.ok(!JSON.stringify(result).includes(sentinel));
    }
  }
});
