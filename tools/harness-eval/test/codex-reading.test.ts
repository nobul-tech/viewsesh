import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import * as native from '../src/codex-native.ts';

const root = path.resolve(import.meta.dirname, '../../..');

type Hook = { eventName: string; sourcePath: string; command: string; enabled: boolean; trustStatus: string };
type Classifier = { codexHookSignals?: (hooks: Hook[], sourcePath: string, declaration: Record<string, unknown>) => { discovered: boolean; loaded: boolean } };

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

test('REQ-HCD-020 compares both compact events in native hook inventory to the reviewed checkout', () => {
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
  assert.partialDeepStrictEqual(assess(hooks), { discovered: true, loaded: true });
  for (const event of ['preCompact', 'postCompact']) {
    const controls = hooks.filter((h) => h.eventName !== event);
    assert.equal(assess(controls).discovered, false);
    for (const change of [{ command: 'wrong handler' }, { sourcePath: 'different checkout' }, { enabled: false }])
      assert.equal(assess(hooks.map((h) => (h.eventName === event ? { ...h, ...change } : h))).loaded, false);
  }
});
