'use strict';
// Throwaway, mission 7141-65 delegate 4647-3-perm (never merged).
// Entry for: a utilityProcess (args: probe|ready-only <exp> <code> <tag>),
// a child_process.fork target (arg: noop), and a standalone run under
// ELECTRON_RUN_AS_NODE (args: standalone <exp> <code> <tag>).
const MODES = ['noop', 'probe', 'ready-only', 'standalone'];
const at = process.argv.findIndex((a) => MODES.includes(a));
const args = at >= 0 ? process.argv.slice(at) : [];
const mode = args[0];

function emit(obj) {
  process.stdout.write(`PERMRESULT ${JSON.stringify(obj)}\n`);
}

if (mode === 'noop') {
  process.exit(0);
} else if (process.parentPort) {
  const port = process.parentPort;
  port.postMessage({ ready: true, at: Date.now() });
  if (mode === 'ready-only') {
    process.exit(0);
  } else {
    const [, exp, code, tag] = args;
    let probesStarted = false;
    port.on('message', async (e) => {
      const m = e.data;
      if (m && typeof m.ping === 'number') {
        port.postMessage({ pong: m.ping });
        if (probesStarted) return;
        probesStarted = true;
        try {
          const { runProbes } = require('./probes.cjs');
          const r = await runProbes(exp, code, tag);
          port.postMessage({ result: r });
        } catch (e2) {
          port.postMessage({ result: { tag, fatal: String(e2 && e2.stack ? e2.stack : e2).slice(0, 600) } });
        }
        setTimeout(() => process.exit(0), 50);
      }
    });
  }
} else if (mode === 'standalone') {
  const [, exp, code, tag] = args;
  (async () => {
    try {
      const { runProbes } = require('./probes.cjs');
      emit(await runProbes(exp, code, tag));
    } catch (e) {
      emit({ tag, fatal: String(e && e.stack ? e.stack : e).slice(0, 600) });
    }
    if (process.type === 'browser') {
      require('electron').app.exit(0);
    } else {
      process.exit(0);
    }
  })();
} else {
  emit({ fatal: `unknown mode ${mode}` });
  process.exit(2);
}
