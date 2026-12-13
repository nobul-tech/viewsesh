import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  type AtomicWriteFsOps,
  type AtomicWriteHandle,
  CACHEDIR_TAG_SIGNATURE,
  detectSyncedFolder,
  hashPath,
  isValidEntryName,
  resetFlushRefusedNoticeForTests,
  resolvePaths,
  writeFileAtomic,
} from '../src/paths/index.ts';

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-paths-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function errno(code: string): NodeJS.ErrnoException {
  return Object.assign(new Error(code), { code });
}

test('REQ-PTH-002, REQ-PTH-003, REQ-PTH-006: resolvePaths post-condition resolves OS roles purely across platforms and flavours', () => {
  const saved = { ...process.env };
  process.env.XDG_DATA_HOME = '/poison/xdg';
  process.env.LOCALAPPDATA = 'C:\\poison\\local';
  process.env.VIEWSESH_HOME = '/poison/home';
  try {
    const mac = resolvePaths({ platform: 'darwin', homedir: '/Users/fixture-user', env: {}, flavour: 'release' });
    assert.equal(mac.data, '/Users/fixture-user/Library/Application Support/viewsesh');
    assert.equal(mac.config, '/Users/fixture-user/Library/Application Support/viewsesh');
    assert.equal(mac.cache, '/Users/fixture-user/Library/Caches/viewsesh');
    assert.equal(mac.state, '/Users/fixture-user/Library/Application Support/viewsesh');
    assert.equal(mac.settingsFile, '/Users/fixture-user/Library/Application Support/viewsesh/settings.json');
    assert.equal(mac.defaultLibrary, '/Users/fixture-user/Library/Application Support/viewsesh/library');

    const win = resolvePaths({
      platform: 'win32',
      homedir: 'C:\\Users\\fixture-user',
      env: { LOCALAPPDATA: 'C:\\Users\\fixture-user\\AppData\\Local' },
      flavour: 'release',
    });
    assert.equal(win.data, 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh');
    assert.equal(win.config, 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh');
    assert.equal(win.cache, 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh\\cache');
    assert.equal(win.state, 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh');

    const lin = resolvePaths({
      platform: 'linux',
      homedir: '/home/fixture-user',
      env: {
        XDG_DATA_HOME: '/srv/data',
        XDG_CONFIG_HOME: '/srv/cfg',
        XDG_CACHE_HOME: '/srv/cache',
        XDG_STATE_HOME: '/srv/state',
      },
      flavour: 'release',
    });
    assert.equal(lin.data, '/srv/data/viewsesh');
    assert.equal(lin.config, '/srv/cfg/viewsesh');
    assert.equal(lin.cache, '/srv/cache/viewsesh');
    assert.equal(lin.state, '/srv/state/viewsesh');

    const macDev = resolvePaths({
      platform: 'darwin',
      homedir: '/Users/fixture-user',
      env: {},
      flavour: 'dev',
      sourceRoot: '/src/vs',
    });
    const winTest = resolvePaths({
      platform: 'win32',
      homedir: 'C:\\Users\\fixture-user',
      env: {},
      flavour: 'test',
      sourceRoot: 'C:\\src\\vs',
    });
    assert.equal(macDev.data, '/Users/fixture-user/Library/Application Support/viewsesh-dev');
    assert.equal(winTest.cache, 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh-dev\\cache');
  } finally {
    process.env = saved;
  }
});

test('REQ-PTH-004, REQ-PTH-005: resolvePaths post-condition falls back when XDG or LOCALAPPDATA are unset, empty, or relative', () => {
  for (const env of [{}, { XDG_DATA_HOME: '', XDG_CONFIG_HOME: 'rel/c', XDG_CACHE_HOME: './ca', XDG_STATE_HOME: 'st' }]) {
    const r = resolvePaths({ platform: 'linux', homedir: '/home/fixture-user', env, flavour: 'release' });
    assert.equal(r.data, '/home/fixture-user/.local/share/viewsesh');
    assert.equal(r.config, '/home/fixture-user/.config/viewsesh');
    assert.equal(r.cache, '/home/fixture-user/.cache/viewsesh');
    assert.equal(r.state, '/home/fixture-user/.local/state/viewsesh');
  }
  for (const env of [{}, { LOCALAPPDATA: '' }, { LOCALAPPDATA: 'relative\\local' }]) {
    const r = resolvePaths({ platform: 'win32', homedir: 'C:\\Users\\fixture-user', env, flavour: 'release' });
    assert.equal(r.data, 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh');
  }
});

test('REQ-STO-001, REQ-STO-003, REQ-STO-054: resolvePaths post-condition enforces 3-tier release precedence and dev/test isolation', () => {
  const envHome = resolvePaths({
    platform: 'linux',
    homedir: '/home/fixture-user',
    env: { VIEWSESH_HOME: '/mnt/env-lib', VIEWSESH_DATA_DIR: '/tmp/ignored' },
    settingsLibraryPath: '/mnt/settings-lib',
    flavour: 'release',
  });
  assert.equal(envHome.defaultLibrary, '/mnt/env-lib');

  const fromSettings = resolvePaths({
    platform: 'linux',
    homedir: '/home/fixture-user',
    env: { VIEWSESH_DATA_DIR: '/tmp/ignored' },
    settingsLibraryPath: '/mnt/settings-lib',
    flavour: 'release',
  });
  assert.equal(fromSettings.defaultLibrary, '/mnt/settings-lib');

  const fallbackDefault = resolvePaths({
    platform: 'linux',
    homedir: '/home/fixture-user',
    env: { VIEWSESH_HOME: 'rel/ignored', VIEWSESH_DATA_DIR: '/tmp/ignored' },
    settingsLibraryPath: 'rel/settings',
    flavour: 'release',
  });
  assert.equal(fallbackDefault.defaultLibrary, '/home/fixture-user/.local/share/viewsesh/library');

  const devDefault = resolvePaths({
    platform: 'darwin',
    homedir: '/Users/fixture-user',
    env: { VIEWSESH_HOME: '/mnt/ignored' },
    settingsLibraryPath: '/mnt/ignored-settings',
    flavour: 'dev',
    sourceRoot: '/Users/fixture-user/repos/viewsesh',
  });
  assert.equal(devDefault.defaultLibrary, '/Users/fixture-user/repos/viewsesh/.viewsesh-dev');

  const devOverride = resolvePaths({
    platform: 'linux',
    homedir: '/home/fixture-user',
    env: { VIEWSESH_DATA_DIR: '/tmp/vs-dev' },
    flavour: 'test',
  });
  assert.equal(devOverride.defaultLibrary, '/tmp/vs-dev');

  assert.throws(() => resolvePaths({ platform: 'linux', homedir: '/home/fixture-user', env: {}, flavour: 'dev' }));
});

test('REQ-PTH-018, REQ-PTH-019: isValidEntryName and writeFileAtomic post-condition enforce RFC-0013 naming rules across OSes', async () => {
  assert.equal(isValidEntryName('settings.json'), true);
  assert.equal(isValidEntryName('0_a.b-c'), true);
  assert.equal(isValidEntryName('a'.repeat(128)), true);
  for (const bad of ['', '.hidden', '-dash', 'Upper.json', 'a/b', 'a b', 'a'.repeat(129)]) {
    assert.equal(isValidEntryName(bad), false, `expected invalid: ${bad}`);
  }
  assert.equal(CACHEDIR_TAG_SIGNATURE, 'Signature: 8a477f597d28d172789f06886806bc55\n');

  const opened: string[] = [];
  const fsOps: AtomicWriteFsOps = {
    mkdir: async () => undefined,
    open: async (p) => {
      opened.push(path.basename(p));
      return { writeFile: async () => undefined, sync: async () => undefined, close: async () => undefined };
    },
    rename: async () => undefined,
    unlink: async () => undefined,
  };
  await writeFileAtomic(`/tmp/${'a'.repeat(128)}`, 'ok', { fsOps });
  assert.equal(opened.length, 1);
  assert.equal(isValidEntryName(opened[0] ?? ''), true);

  const mac = resolvePaths({ platform: 'darwin', homedir: '/Users/fixture-user', env: {}, flavour: 'release' });
  const win = resolvePaths({ platform: 'win32', homedir: 'C:\\Users\\fixture-user', env: {}, flavour: 'release' });
  const lin = resolvePaths({ platform: 'linux', homedir: '/home/fixture-user', env: {}, flavour: 'release' });
  assert.equal(path.posix.basename(mac.settingsFile), 'settings.json');
  assert.equal(path.win32.basename(win.settingsFile), 'settings.json');
  assert.equal(path.posix.basename(lin.settingsFile), 'settings.json');
  assert.equal(path.posix.basename(mac.defaultLibrary), 'library');
  assert.equal(path.win32.basename(win.defaultLibrary), 'library');
  assert.equal(path.posix.basename(lin.defaultLibrary), 'library');
});

test('REQ-PTH-020, REQ-SEC-501: writeFileAtomic post-condition writes sibling temp with 0o600, flushes, closes, and renames', async () => {
  const events: string[] = [];
  let modeSeen = 0;
  let tmpPathSeen = '';
  const target = path.join(path.sep, 'tmp', 'dir', 'settings.json');
  const fsOps: AtomicWriteFsOps = {
    mkdir: async () => {
      events.push('mkdir');
    },
    open: async (p, _flags, mode) => {
      tmpPathSeen = p;
      modeSeen = mode;
      events.push('open');
      return {
        writeFile: async () => {
          events.push('write');
        },
        sync: async () => {
          events.push('sync');
        },
        close: async () => {
          events.push('close');
        },
      };
    },
    rename: async (src, dst) => {
      assert.equal(src, tmpPathSeen);
      assert.equal(dst, target);
      events.push('rename');
    },
    unlink: async () => {
      events.push('unlink');
    },
  };
  await writeFileAtomic(target, '{"v":1}', { fsOps });
  assert.deepEqual(events, ['mkdir', 'open', 'write', 'sync', 'close', 'rename']);
  assert.equal(path.dirname(tmpPathSeen), path.dirname(target));
  assert.equal(modeSeen, 0o600);

  const captureTmp = async (targetPath: string, platform: 'linux' | 'win32'): Promise<string> => {
    let seen = '';
    await writeFileAtomic(targetPath, '{"v":1}', {
      platform,
      fsOps: {
        mkdir: async () => undefined,
        open: async (p) => {
          seen = p;
          return { writeFile: async () => undefined, sync: async () => undefined, close: async () => undefined };
        },
        rename: async () => undefined,
        unlink: async () => undefined,
      },
    });
    return seen;
  };
  assert.equal(path.posix.dirname(await captureTmp('/tmp/dir/settings.json', 'linux')), '/tmp/dir');
  assert.equal(path.win32.dirname(await captureTmp('C:\\tmp\\dir\\settings.json', 'win32')), 'C:\\tmp\\dir');

  await withTempDir(async (dir) => {
    const file = path.join(dir, 'settings.json');
    await writeFileAtomic(file, 'first');
    await writeFileAtomic(file, 'second');
    assert.equal(await fs.readFile(file, 'utf8'), 'second');
    if (process.platform !== 'win32') {
      assert.equal((await fs.stat(file)).mode & 0o777, 0o600);
    }
  });
});

test('REQ-PTH-021: writeFileAtomic post-condition completes unflushed on ERR_ACCESS_DENIED and notifies once per process after rename', async () => {
  resetFlushRefusedNoticeForTests();
  const order: string[] = [];
  const fsOps: AtomicWriteFsOps = {
    mkdir: async () => undefined,
    open: async () => ({
      writeFile: async () => undefined,
      sync: async () => {
        order.push('sync-refused');
        throw errno('ERR_ACCESS_DENIED');
      },
      close: async () => {
        order.push('close');
      },
    }),
    rename: async () => {
      order.push('rename');
    },
    unlink: async () => undefined,
  };
  const notices: string[] = [];
  await writeFileAtomic('/tmp/a.json', '1', {
    fsOps,
    onFlushRefused: (p) => {
      order.push('notify');
      notices.push(p);
    },
  });
  await writeFileAtomic('/tmp/b.json', '2', {
    fsOps,
    onFlushRefused: (p) => {
      order.push('notify-2');
      notices.push(p);
    },
  });
  assert.deepEqual(order.slice(0, 4), ['sync-refused', 'close', 'rename', 'notify']);
  assert.deepEqual(notices, ['/tmp/a.json']);
});

test('REQ-PTH-022: writeFileAtomic undefinedBehaviour preserves target and cleans temp on EIO or EACCES flush error', async () => {
  for (const code of ['EIO', 'EACCES']) {
    let unlinked = false;
    let renamed = false;
    const fsOps: AtomicWriteFsOps = {
      mkdir: async () => undefined,
      open: async () => ({
        writeFile: async () => undefined,
        sync: async () => {
          throw errno(code);
        },
        close: async () => undefined,
      }),
      rename: async () => {
        renamed = true;
      },
      unlink: async () => {
        unlinked = true;
      },
    };
    await assert.rejects(() => writeFileAtomic('/tmp/keep.json', 'new', { fsOps }), { code });
    assert.equal(renamed, false);
    assert.equal(unlinked, true);
  }
});

test('REQ-PTH-023: writeFileAtomic post-condition retries win32 EBUSY/EPERM/EACCES on rename and unlink up to 10 times and skips retries on linux', async () => {
  let renameAttempts = 0;
  let unlinkAttempts = 0;
  const okHandle: AtomicWriteHandle = {
    writeFile: async () => undefined,
    sync: async () => undefined,
    close: async () => undefined,
  };
  await writeFileAtomic('C:\\t\\f.json', 'ok', {
    platform: 'win32',
    retryDelayMs: 0,
    fsOps: {
      mkdir: async () => undefined,
      open: async () => okHandle,
      rename: async () => {
        renameAttempts += 1;
        if (renameAttempts === 1) throw errno('EBUSY');
        if (renameAttempts === 2) throw errno('EPERM');
        if (renameAttempts === 3) throw errno('EACCES');
      },
      unlink: async () => undefined,
    },
  });
  assert.equal(renameAttempts, 4);

  let exhaustRename = 0;
  await assert.rejects(
    () =>
      writeFileAtomic('C:\\t\\f.json', 'fail', {
        platform: 'win32',
        retryDelayMs: 0,
        fsOps: {
          mkdir: async () => undefined,
          open: async () => okHandle,
          rename: async () => {
            exhaustRename += 1;
            throw errno('EBUSY');
          },
          unlink: async () => {
            unlinkAttempts += 1;
            if (unlinkAttempts < 2) throw errno('EPERM');
          },
        },
      }),
    { code: 'EBUSY' },
  );
  assert.equal(exhaustRename, 11);
  assert.equal(unlinkAttempts, 2);

  let linuxAttempts = 0;
  await assert.rejects(
    () =>
      writeFileAtomic('/tmp/f.json', 'fail', {
        platform: 'linux',
        retryDelayMs: 0,
        fsOps: {
          mkdir: async () => undefined,
          open: async () => okHandle,
          rename: async () => {
            linuxAttempts += 1;
            throw errno('EBUSY');
          },
          unlink: async () => undefined,
        },
      }),
    { code: 'EBUSY' },
  );
  assert.equal(linuxAttempts, 1);
});

test('detectSyncedFolder post-condition matches RFC-0013 Location checks table across darwin, win32, and linux', () => {
  const macHome = '/Users/fixture-user';
  assert.equal(
    detectSyncedFolder(`${macHome}/Library/Mobile Documents/com~apple~CloudDocs/lib`, {
      platform: 'darwin',
      homedir: macHome,
    })?.provider,
    'icloud',
  );
  assert.equal(detectSyncedFolder(`${macHome}/Library/CloudStorage/Dropbox/lib`, { platform: 'darwin', homedir: macHome })?.provider, 'cloud-storage');
  assert.equal(detectSyncedFolder(`${macHome}/Desktop/lib`, { platform: 'darwin', homedir: macHome })?.provider, 'icloud-desktop-docs');
  assert.equal(detectSyncedFolder(`${macHome}/Documents/lib`, { platform: 'darwin', homedir: macHome })?.provider, 'icloud-desktop-docs');
  assert.equal(detectSyncedFolder(`${macHome}/DesktopBackup/lib`, { platform: 'darwin', homedir: macHome }), null);
  assert.equal(detectSyncedFolder(`${macHome}/Dropbox/lib`, { platform: 'darwin', homedir: macHome }), null);

  const winEnv = { OneDrive: 'C:\\Users\\fixture-user\\OneDrive - Org', OneDriveConsumer: 'rel\\ignored' };
  assert.equal(
    detectSyncedFolder('c:\\users\\fixture-user\\onedrive - org\\lib', {
      platform: 'win32',
      homedir: 'C:\\Users\\fixture-user',
      env: winEnv,
    })?.provider,
    'onedrive',
  );
  assert.equal(
    detectSyncedFolder('C:\\Users\\fixture-user\\OneDrive - Org2\\lib', {
      platform: 'win32',
      homedir: 'C:\\Users\\fixture-user',
      env: winEnv,
    }),
    null,
  );
  assert.equal(detectSyncedFolder('/home/fixture-user/Dropbox/lib', { platform: 'linux', homedir: '/home/fixture-user' }), null);
});

test('hashPath post-condition returns deterministic 64-lowercase-hex SHA-256 of UTF-8 and raw OS bytes', () => {
  assert.equal(hashPath('/Users/fixture-user/proj/session.jsonl'), '4244ae1a8cd538ba6ed879b54145565e0d61d2a354d894d130c51b9f8e243c00');
  assert.equal(hashPath(new Uint8Array([0x2f, 0x74, 0x6d, 0x70, 0x2f, 0xff, 0xfe])), 'f8b10f7a77592e574de9b8cdafba242d1e32d256ca3218943b110efdeb22cb8f');
});
