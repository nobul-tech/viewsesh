// Test isolation (RFC-0008 "Test isolation", REQ-BLD-210 to 213; Design, "Test
// isolation and the leak check"; D65ce-043). The test scripts load this module with
// `node --import ./tools/repo-check/src/test-isolation.ts --test ...`, and `node --test`
// passes the flag on to the process it starts for each test file, so the module runs
// in every one of them before the file's first line. It:
//
// 1. removes every variable whose name begins with GIT_, in any case, so a test that
//    runs git in its own temporary repository reads that repository and not the one
//    a git hook (lefthook's pre-push) names in GIT_DIR (note 65ce-16, defect 2);
// 2. creates viewsesh-test-home-<random> under os.tmpdir() and points HOME (and on
//    Windows USERPROFILE, APPDATA and LOCALAPPDATA) at it, so os.homedir(), git's
//    global configuration and every path RFC-0013 derives from the home land there;
// 3. unsets XDG_CONFIG_HOME, XDG_DATA_HOME, XDG_STATE_HOME and XDG_CACHE_HOME, so
//    their defaults follow the temporary home;
// 4. removes the temporary home when the process exits, and if that fails prints the
//    directory, the error and the action on stderr, keeping the exit code (REQ-BLD-212).
//
// Child processes inherit the environment, so they see the same isolation. The OS
// temporary directory stays as it is: tests make their work directories there.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HOME_PREFIX = 'viewsesh-test-home-';
const XDG_HOMES = new Set(['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME']);

/**
 * Steps 1 to 3 on `env` for the temporary home `home`: removes every GIT_* and
 * XDG_*_HOME variable, and points HOME (and on win32 USERPROFILE, APPDATA and
 * LOCALAPPDATA) at the home. The platform and the environment are arguments so the
 * Windows variables are testable on every OS (REQ-BLD-211).
 */
export function applyIsolation(home: string, env: NodeJS.ProcessEnv = process.env, platform: NodeJS.Platform = process.platform): void {
  for (const key of Object.keys(env)) {
    const upper = key.toUpperCase();
    if (/^GIT_/i.test(key) || XDG_HOMES.has(upper) || upper === 'VIEWSESH_HOOK_LOG_DIR' || upper === 'VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT') {
      delete env[key];
    }
  }
  env.HOME = home;
  if (platform === 'win32') {
    env.USERPROFILE = home;
    env.APPDATA = path.win32.join(home, 'AppData', 'Roaming');
    env.LOCALAPPDATA = path.win32.join(home, 'AppData', 'Local');
    env.VIEWSESH_HOOK_LOG_DIR = path.win32.join(home, 'hook-logs');
  } else {
    env.VIEWSESH_HOOK_LOG_DIR = path.posix.join(home, 'hook-logs');
  }
}

const home = fs.mkdtempSync(path.join(os.tmpdir(), HOME_PREFIX));
applyIsolation(home);

process.on('exit', () => {
  try {
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 });
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    const how = process.platform === 'win32' ? `Remove-Item -LiteralPath '${home}' -Recurse -Force` : `chmod -R u+w '${home}' then rm -rf '${home}'`;
    // fs.writeSync, not process.stderr.write: a pipe may be asynchronous, and an exit
    // handler's pending writes are lost.
    fs.writeSync(
      2,
      `test-isolation (REQ-BLD-212): could not remove the temporary home ${home}: ${why}\n` +
        `  Action: remove the directory by hand once no process uses it (${how}).\n`,
    );
  }
});
