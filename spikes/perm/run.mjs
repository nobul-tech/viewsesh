// Throwaway driver, mission 7141-65 delegate 4647-3-perm (never merged).
// Usage: node run.mjs <workDir>   (Linux: xvfb-run -a node run.mjs <workDir>)
// Builds a synthetic tree under <workDir>/exp, makes a fused copy of the
// kit's Electron under <workDir>/fused, then launches Electron (unfused and
// fused) in each case below and prints every command, exit code and result.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { electronPath, makeFusedCopy, readFuses } from './fuse.mjs';

if (process.argv.includes('--help') || process.argv.length < 3) {
  console.log('usage: node run.mjs <workDir>\nRuns the Electron permission-model probes; prints PERMRESULT lines and a summary.');
  process.exit(process.argv.includes('--help') ? 0 : 2);
}

const code = path.dirname(fileURLToPath(import.meta.url));
const work = path.resolve(process.argv[2]);
const exp = path.join(work, 'exp');
const home = os.homedir();

function redact(s) {
  return String(s).split(code).join('$CODE').split(work).join('$WORK').split(home).join('~');
}
function log(s) {
  console.log(redact(s));
}

function setup() {
  fs.rmSync(exp, { recursive: true, force: true });
  for (const d of ['root', 'lib', 'outside']) fs.mkdirSync(path.join(exp, d), { recursive: true });
  fs.writeFileSync(path.join(exp, 'root', 'a.txt'), 'SYNTHETIC-ROOT\n');
  fs.writeFileSync(path.join(exp, 'outside', 'secret.txt'), 'SYNTHETIC-OUTSIDE-SENTINEL\n');
  const db = new DatabaseSync(path.join(exp, 'outside', 'other.db'));
  db.exec("CREATE TABLE blobs(x); INSERT INTO blobs VALUES ('a'), ('b');");
  db.close();
}

function outsideLeftovers() {
  const dir = path.join(exp, 'outside');
  const found = fs.readdirSync(dir).filter((f) => f.startsWith('w-') || f.startsWith('created-')).sort();
  for (const f of found) fs.rmSync(path.join(dir, f), { force: true });
  return found;
}

const grantsMain = [
  '--permission',
  `--allow-fs-read=${code}`,
  `--allow-fs-read=${path.join(exp, 'root')}`,
  `--allow-fs-read=${path.join(exp, 'lib')}`,
  `--allow-fs-write=${path.join(exp, 'lib')}`,
];

function launches() {
  const main = path.join(code, 'main.cjs');
  const child = path.join(code, 'child.cjs');
  return [
    { name: 'none', args: [main], env: { PERM_TIMING: '10' } },
    { name: 'cli-flags', args: [...grantsMain, main], env: {} },
    { name: 'node-options', args: [main], env: { NODE_OPTIONS: grantsMain.join(' ') } },
    { name: 'node-options-packaged', args: [main], env: { NODE_OPTIONS: grantsMain.join(' '), ELECTRON_FORCE_IS_PACKAGED: '1' } },
    { name: 'packaged', args: [main], env: { ELECTRON_FORCE_IS_PACKAGED: '1' } },
    { name: 'run-as-node', args: [...grantsMain, child, 'standalone', exp, code], env: { ELECTRON_RUN_AS_NODE: '1' }, standalone: true },
  ];
}

function cleanEnv() {
  const env = { ...process.env };
  for (const k of ['NODE_OPTIONS', 'ELECTRON_RUN_AS_NODE', 'ELECTRON_FORCE_IS_PACKAGED']) delete env[k];
  return env;
}

function runLaunch(binName, exe, l) {
  const tag = `${binName}-${l.name}`;
  const env = { ...cleanEnv(), ...l.env, PERM_EXP: exp, PERM_CODE: code, PERM_TAG: tag, PERM_OUT: path.join(exp, 'lib', `out-${tag}.json`) };
  const args = l.standalone ? [...l.args, tag] : l.args;
  const envShown = Object.entries(l.env).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ');
  log(`\n=== ${tag}`);
  log(`$ ${envShown ? `${envShown} ` : ''}${exe} ${args.join(' ')}`);
  const t0 = Date.now();
  const r = spawnSync(exe, args, { env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
  const wallMs = Date.now() - t0;
  log(`exit=${r.status} signal=${r.signal} wallMs=${wallMs}${r.error ? ` spawnError=${r.error.code}` : ''}`);
  const lines = (r.stdout || '').split(/\r?\n/);
  let report = null;
  for (const line of lines) {
    if (line.startsWith('PERMRESULT ')) {
      const obj = JSON.parse(line.slice(11));
      if (obj.launch || l.standalone) report = obj;
    } else if (line.startsWith('PERMNOTE')) {
      log(line);
    }
  }
  if (!report) {
    const outFile = path.join(exp, 'lib', `out-${tag}.json`);
    if (fs.existsSync(outFile)) report = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  }
  const stderrTail = (r.stderr || '').split(/\r?\n/).filter((x) => x.trim()).slice(-12);
  const leftovers = outsideLeftovers();
  log(`PERMRESULT ${JSON.stringify({ tag, exit: r.status, signal: r.signal, wallMs, report, outsideFilesWritten: leftovers, stderrTail })}`);
  return { tag, exit: r.status, report, leftovers };
}

function cell(v) {
  if (v === undefined) return '-';
  if (v === null) return 'null';
  if (typeof v === 'string') return v.length > 28 ? `${v.slice(0, 28)}...` : v;
  if (v.error) return v.code || v.causeCode || (v.message ? v.message.slice(0, 28) : 'error');
  if (v.rows !== undefined) return `rows ${v.rows}`;
  if (v.status !== undefined) return `status ${v.status}`;
  if (v.exit !== undefined) return `exit ${v.exit}`;
  if (v.started) return `ran; read ${cell(v.readOutside)}`;
  if (v.address) return v.address;
  if (v.connected) return 'connected';
  if (v.fetched) return 'fetched';
  return JSON.stringify(v).slice(0, 28);
}

function row(binName, launch, ctx, p) {
  if (!p) return `| ${binName} | ${launch} | ${ctx} | no result | | | | | | | | | | |`;
  if (p.fatal) return `| ${binName} | ${launch} | ${ctx} | fatal: ${p.fatal.split('\n')[0].slice(0, 60)} | | | | | | | | | | |`;
  return `| ${binName} | ${launch} | ${ctx} | ${p.permissionType} | ${cell(p.fsReadRoot)} | ${cell(p.fsReadOutside)} | ${cell(p.fsWriteOutside)} | ${cell(p.sqliteOpenOutside)} | ${cell(p.sqliteCreateOutside)} | ${cell(p.spawn)} | ${cell(p.fork)} | ${cell(p.worker)} | ${cell(p.netConnect)} | ${cell(p.fetch)} |`;
}

async function main() {
  log(`platform=${process.platform}-${process.arch} driverNode=${process.version} os=${os.release()} cpus=${os.cpus().length} memGB=${(os.totalmem() / 2 ** 30).toFixed(1)}`);
  setup();
  const unfused = electronPath();
  const v = spawnSync(unfused, ['-p', 'JSON.stringify(process.versions)'], { env: { ...cleanEnv(), ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' });
  const vers = JSON.parse(v.stdout.trim());
  log(`versions: ${JSON.stringify({ electron: vers.electron, node: vers.node, chrome: vers.chrome, v8: vers.v8, sqlite: vers.sqlite })}`);
  const unfusedTarget = process.platform === 'darwin' ? path.resolve(unfused, '..', '..', '..') : unfused;
  log(`unfused binary: ${unfused}`);
  log(`unfused fuses: ${JSON.stringify(await readFuses(unfusedTarget))}`);
  const fused = await makeFusedCopy(path.join(work, 'fused'));
  log(`fused copy: ${fused.exe}`);
  log(`fused fuses (read back): ${JSON.stringify(fused.fuses)}`);
  if (fused.codesignVerify) log(`fused codesign --verify --deep: ${JSON.stringify(fused.codesignVerify)}`);
  const results = [];
  for (const [binName, exe] of [['unfused', unfused], ['fused', fused.exe]]) {
    for (const l of launches()) results.push({ binName, l, ...runLaunch(binName, exe, l) });
  }
  log('\n=== summary');
  log('| Binary | Launch | Process | process.permission | read root | read outside | write outside | sqlite open outside | sqlite create outside | spawn | fork | Worker | net.connect | fetch |');
  log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of results) {
    const rep = r.report;
    if (!rep) {
      log(row(r.binName, r.l.name, 'main', null));
      continue;
    }
    if (r.l.standalone) {
      log(row(r.binName, r.l.name, rep.processType ? `${rep.processType}` : 'node', rep));
      continue;
    }
    log(row(r.binName, r.l.name, `main (isPackaged ${rep.isPackaged})`, rep.fatal ? rep : rep.main));
    for (const [c, u] of Object.entries(rep.utility || {})) {
      const p = u.result || (u.forkError ? { fatal: `fork: ${u.forkError.message}` } : { fatal: `no result; exit ${u.exitCode}${u.timeout ? ' timeout' : ''}` });
      log(row(r.binName, r.l.name, `utility ${c}`, p));
    }
  }
  log('\n=== utility has() and messaging');
  for (const r of results) {
    const rep = r.report;
    if (!rep || r.l.standalone) continue;
    log(`${r.tag} main has=${JSON.stringify(rep.main && rep.main.has)} execArgv=${JSON.stringify(rep.main && rep.main.execArgv)}`);
    for (const [c, u] of Object.entries(rep.utility || {})) {
      const p = u.result || {};
      log(`${r.tag} ${c} has=${JSON.stringify(p.has)} execArgv=${JSON.stringify(p.execArgv)} nodeOptions=${JSON.stringify(p.nodeOptions)} spawnMs=${u.spawnMs && u.spawnMs.toFixed(1)} readyMs=${u.readyMs && u.readyMs.toFixed(1)} pongRoundTripMs=${u.pongRoundTripMs && u.pongRoundTripMs.toFixed(2)} exit=${u.exitCode} dns=${JSON.stringify(p.dnsLookup)}`);
    }
    if (rep.timing) log(`${r.tag} timing=${JSON.stringify(rep.timing)}`);
    log(`${r.tag} outside files written=${JSON.stringify(r.leftovers)}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
