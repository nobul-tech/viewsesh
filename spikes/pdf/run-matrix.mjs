// Spike 4647-5-pdf (mission 7141-65; throwaway, never merged).
// Runs main.mjs under Electron once per case, one fresh process each, and
// prints every "SPIKE " line plus a summary table ("TABLE " lines) of
// medians and spreads across runs.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `usage: node run-matrix.mjs [options]
  --kinds a,b          content kinds (default benign,bidi-lit,bidi-esc,bad-alt,mix)
  --chunks 1,4,8       chunk sizes in Mi rendered code units (default 1,4,8,16,32)
  --runs N             runs per case (default 5)
  --range-mi N         rendered Mi code units per case (default 64; 0 = all)
  --bytes N            hostile record size in bytes (default 1073741824)
  --records N          benign record count (default 100000)
  --max-s N            start no new chunk after N seconds per case
  --case-timeout-s N   kill a case after N seconds (default 1800)
  --tag TEXT           tag copied into every line
  --fresh              open a new export window (renderer process) per chunk
  --marker-min N       count every marker as at least N code units
  --help               this text
Environment: ELECTRON_BIN overrides the Electron binary (else require('electron')).`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const kinds = opt('kinds', 'benign,bidi-lit,bidi-esc,bad-alt,mix').split(',');
const chunks = opt('chunks', '1,4,8,16,32').split(',').map(Number);
const runs = Number(opt('runs', '5'));
const rangeMi = Number(opt('range-mi', '64'));
const bytes = opt('bytes', String(1024 * 1024 * 1024));
const records = opt('records', '100000');
const maxS = opt('max-s', '');
const caseTimeout = Number(opt('case-timeout-s', '1800'));
const tag = opt('tag', '');
const fresh = args.includes('--fresh');
const markerMin = opt('marker-min', '');

const here = path.dirname(fileURLToPath(import.meta.url));
const electronBin = process.env.ELECTRON_BIN || createRequire(import.meta.url)('electron');
const mainPath = path.join(here, 'main.mjs');

function runCase(kind, chunkMi, run) {
  return new Promise((resolve) => {
    const env = {
      ...process.env,
      SPIKE_KIND: kind,
      SPIKE_CHUNK_MI: String(chunkMi),
      SPIKE_BYTES: bytes,
      SPIKE_RECORDS: records,
      SPIKE_TAG: `${tag}${tag ? ' ' : ''}run${run}`,
    };
    if (rangeMi > 0) env.SPIKE_RANGE_MI = String(rangeMi);
    if (fresh) env.SPIKE_FRESH = '1';
    if (markerMin) env.SPIKE_MARKER_MIN = markerMin;
    if (maxS) env.SPIKE_MAX_S = maxS;
    const t0 = Date.now();
    const child = spawn(electronBin, [mainPath], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    const lines = [];
    let buf = '';
    child.stdout.on('data', (d) => {
      buf += d;
      let i = buf.indexOf('\n');
      while (i >= 0) {
        const ln = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (ln.startsWith('SPIKE ')) {
          console.log(ln);
          try {
            lines.push(JSON.parse(ln.slice(6)));
          } catch {
            /* printed above */
          }
        }
        i = buf.indexOf('\n');
      }
    });
    let errTail = '';
    child.stderr.on('data', (d) => {
      errTail = (errTail + d).slice(-2000);
    });
    const killer = setTimeout(() => {
      console.log(`SPIKE ${JSON.stringify({ tag, kind, chunkMi, run, event: 'case-timeout', seconds: caseTimeout })}`);
      child.kill('SIGKILL');
    }, caseTimeout * 1000);
    child.on('exit', (code, signal) => {
      clearTimeout(killer);
      const wallS = (Date.now() - t0) / 1000;
      console.log(`CASE ${JSON.stringify({ kind, chunkMi, run, code, signal, wallS })}`);
      if (code !== 0) console.log(`STDERR-TAIL ${JSON.stringify(errTail)}`);
      resolve({ kind, chunkMi, run, code, signal, wallS, lines });
    });
  });
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (!n) return null;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const fmt = (xs) => {
  const v = xs.filter((x) => x !== null && x !== undefined && !Number.isNaN(x));
  if (!v.length) return 'n/a';
  const r1 = (x) => Math.round(x * 10) / 10;
  return `${r1(median(v))} [${r1(Math.min(...v))}-${r1(Math.max(...v))}]`;
};

const results = [];
for (const kind of kinds) {
  for (const chunkMi of chunks) {
    for (let run = 1; run <= runs; run++) {
      results.push(await runCase(kind, chunkMi, run));
    }
  }
}

// Per run: max over chunks of each peak; median over chunks of times.
console.log('TABLE | kind | chunk Mi | ok runs | chunks/run | export peak MiB | main peak MiB | all-process peak MiB | export steady MiB | elements/chunk | build s | layout s | print s | pages/chunk | PDF MiB/chunk |');
console.log('TABLE |---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const kind of kinds) {
  for (const chunkMi of chunks) {
    const rs = results.filter((r) => r.kind === kind && r.chunkMi === chunkMi);
    const ok = rs.filter((r) => r.code === 0);
    const per = (f) =>
      ok.map((r) => {
        const cs = r.lines.filter((l) => l.event === 'chunk');
        return cs.length ? f(cs) : null;
      });
    const maxOf = (sel) => per((cs) => Math.max(...cs.map(sel)));
    const medOf = (sel) => per((cs) => median(cs.map(sel)));
    const peak = (k) => (c) => Math.max(c.peakBuildMiB[k], c.peakPrintMiB[k], c.peakClearMiB[k]);
    console.log(
      `TABLE | ${kind} | ${chunkMi} | ${ok.length}/${rs.length} | ${fmt(per((cs) => cs.length))} | ${fmt(maxOf(peak('export')))} | ${fmt(maxOf(peak('main')))} | ${fmt(maxOf(peak('all')))} | ${fmt(maxOf((c) => c.steadyMiB.export))} | ${fmt(maxOf((c) => c.elements))} | ${fmt(medOf((c) => c.buildWallMs / 1000))} | ${fmt(medOf((c) => c.layoutMs / 1000))} | ${fmt(medOf((c) => c.printMs / 1000))} | ${fmt(medOf((c) => c.pdfPages))} | ${fmt(medOf((c) => c.pdfBytes / 1048576))} |`,
    );
  }
}
const failed = results.filter((r) => r.code !== 0);
console.log(`DONE ${JSON.stringify({ cases: results.length, failed: failed.map((r) => ({ kind: r.kind, chunkMi: r.chunkMi, run: r.run, code: r.code, signal: r.signal })) })}`);
