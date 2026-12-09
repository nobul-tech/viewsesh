// Spike 7141-67, S1: minimal Electron app whose main process forks a script
// in a utility process (utilityProcess.fork), relays its output and exits
// with its exit code. No window. Throwaway spike code, never merged.
//
// Environment (values, not code):
//   SPIKE_SMOKE_SCRIPT   absolute path of the script to fork (s1-smoke.ts)
//   SPIKE_SMOKE_ARGS     JSON array of its arguments
//   SPIKE_UTILITY_EXECARGV  optional JSON array of execArgv for the child
//   SPIKE_OUT            optional file that receives the child's output
//   SPIKE_USER_DATA      optional userData directory (Chromium profile)
import { writeFileSync } from "node:fs";
import { app, utilityProcess } from "electron";

const script = process.env.SPIKE_SMOKE_SCRIPT ?? "";
const args = JSON.parse(process.env.SPIKE_SMOKE_ARGS ?? "[]") as string[];
const execArgv = JSON.parse(process.env.SPIKE_UTILITY_EXECARGV ?? "[]") as string[];
const outFile = process.env.SPIKE_OUT;
const chunks: string[] = [];

function say(line: string): void {
  chunks.push(`${line}\n`);
  process.stdout.write(`${line}\n`);
}

function finish(code: number): void {
  if (outFile !== undefined && outFile !== "") writeFileSync(outFile, chunks.join(""));
  app.exit(code);
}

// Keep Chromium's profile out of the user's home directory.
if (process.env.SPIKE_USER_DATA !== undefined && process.env.SPIKE_USER_DATA !== "") {
  app.setPath("userData", process.env.SPIKE_USER_DATA);
}
app.disableHardwareAcceleration();
app.whenReady().then(() => {
  app.dock?.hide();
  say(`electron-main: electron ${process.versions.electron} node ${process.versions.node} ${process.platform}-${process.arch} pid ${process.pid}`);
  say(`electron-main: fork ${script} execArgv ${JSON.stringify(execArgv)}`);
  if (script === "") {
    say("electron-main: SPIKE_SMOKE_SCRIPT is not set");
    finish(3);
    return;
  }
  const child = utilityProcess.fork(script, args, { stdio: "pipe", serviceName: "spike-s1-smoke", execArgv, env: { ...process.env } });
  child.stdout?.on("data", (d: Buffer) => {
    chunks.push(d.toString("utf8"));
    process.stdout.write(d);
  });
  child.stderr?.on("data", (d: Buffer) => {
    chunks.push(d.toString("utf8"));
    process.stderr.write(d);
  });
  child.on("spawn", () => say(`electron-main: utility pid ${child.pid}`));
  const timer = setTimeout(() => {
    say("electron-main: timeout, killing utility process");
    child.kill();
  }, 15 * 60 * 1000);
  child.on("exit", (code: number) => {
    clearTimeout(timer);
    say(`electron-main: utility exit ${code}`);
    // Let the stdout pipe drain before quitting.
    setTimeout(() => finish(code === 0 ? 0 : 1), 500);
  });
});
