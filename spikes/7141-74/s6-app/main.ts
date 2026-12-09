// Spike 7141-74 S6: Electron main script that applies research 7141-69's
// proposed layout before `ready` and reports what it did. Throwaway, never
// merged.
//
// Environment (values, not code):
//   S6_MODE  r1: one hidden BrowserWindow on a data: page, quit after 5 s
//            r2: no window, quit as soon as whenReady resolves (--cli mode)
//            r3: r1, plus webContents.forcefullyCrashRenderer() before quit
// Paths come from HOME (macOS), LOCALAPPDATA (Windows), XDG_CONFIG_HOME and
// XDG_CACHE_HOME (Linux), which the runner points at fresh directories.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { app, BrowserWindow } from "electron";

const mode = process.env.S6_MODE ?? "r1";
function say(what: string, data: Record<string, unknown> = {}): void {
  process.stdout.write(`@@S6E ${JSON.stringify({ mode, what, ...data })}\n`);
}
function need(name: string): string {
  const v = process.env[name];
  if (v === undefined || v === "") throw new Error(`${name} is not set`);
  return v;
}

let userData: string;
let cache: string;
if (process.platform === "darwin") {
  userData = join(need("HOME"), "Library", "Application Support", "viewsesh");
  cache = join(need("HOME"), "Library", "Caches", "viewsesh");
} else if (process.platform === "win32") {
  userData = join(need("LOCALAPPDATA"), "nobul", "viewsesh");
  cache = join(userData, "cache");
} else {
  userData = join(need("XDG_CONFIG_HOME"), "viewsesh");
  cache = join(need("XDG_CACHE_HOME"), "viewsesh");
}
const sessionData = join(cache, "chromium");

app.setName("viewsesh");
mkdirSync(userData, { recursive: true, mode: 0o700 });
mkdirSync(sessionData, { recursive: true, mode: 0o700 });
app.setPath("userData", userData);
app.setPath("sessionData", sessionData);
const lock = app.requestSingleInstanceLock();
say("before-ready", {
  electron: process.versions.electron,
  node: process.versions.node,
  platform: `${process.platform}-${process.arch}`,
  argv: process.argv.slice(1),
  name: app.getName(),
  userData,
  sessionData,
  singleInstanceLock: lock,
});

const safety = setTimeout(() => {
  say("safety-timeout");
  app.exit(9);
}, 30_000);

app.on("render-process-gone", (_e, _wc, details) => say("render-process-gone", { reason: details.reason, exitCode: details.exitCode }));
app.on("child-process-gone", (_e, details) => say("child-process-gone", { type: details.type, reason: details.reason }));
app.on("window-all-closed", () => {
  // keep running until the timer quits the app
});
app.on("will-quit", () => {
  clearTimeout(safety);
  say("will-quit");
});

app.whenReady().then(() => {
  // getPath('logs') and getPath('crashDumps') are not called: the first
  // creates a directory (research 7141-69 section 3.4).
  say("ready", {
    home: app.getPath("home"),
    appData: app.getPath("appData"),
    userData: app.getPath("userData"),
    sessionData: app.getPath("sessionData"),
    temp: app.getPath("temp"),
  });
  if (mode === "r2") {
    app.quit();
    return;
  }
  const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  win.webContents.on("did-finish-load", () => {
    say("did-finish-load");
    if (mode === "r3") {
      setTimeout(() => {
        say("crash-renderer");
        win.webContents.forcefullyCrashRenderer();
      }, 1000);
    }
  });
  win.loadURL("data:text/html,<p>synthetic s6 page</p>").catch((e: unknown) => say("load-error", { error: String(e) }));
  setTimeout(() => app.quit(), 5000);
});
