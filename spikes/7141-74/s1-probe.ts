// Spike 7141-74 S1 (research 7141-69 section 9): flush, rename and statfs
// calls, run with or without Node's permission model. Imports only node:
// built-ins, so it runs under --permission with grants on <dir> alone.
// Usage: node [--permission --allow-fs-read=<dir> --allow-fs-write=<dir>]
//        s1-probe.ts <dir> <label>
// Prints one line per call: "@@S1 <json>". Throwaway, never merged.
import * as fs from "node:fs";
import * as os from "node:os";
import { join } from "node:path";

const dir = process.argv[2];
const label = process.argv[3] ?? "?";
if (dir === undefined || dir === "--help") {
  process.stdout.write("Usage: node s1-probe.ts <dir> <label>\n");
  process.exit(dir === undefined ? 2 : 0);
}

const permission =
  (process as unknown as { permission?: { has: (s: string, r?: string) => boolean } }).permission;
const base = {
  label,
  node: process.version,
  platform: `${process.platform}-${process.arch}`,
  permissionModel: process.execArgv.includes("--permission"),
};

function out(op: string, result: Record<string, unknown>): void {
  process.stdout.write(`@@S1 ${JSON.stringify({ ...base, op, ...result })}\n`);
}

function err(e: unknown): Record<string, unknown> {
  const x = e as { code?: string; permission?: string; syscall?: string; message?: string };
  return { ok: false, code: x.code ?? null, permission: x.permission ?? null, syscall: x.syscall ?? null, message: String(x.message ?? e).split("\n")[0] };
}

function trySync(op: string, f: () => unknown): void {
  try {
    const r = f();
    out(op, { ok: true, result: r === undefined ? null : r });
  } catch (e) {
    out(op, err(e));
  }
}

async function tryAsync(op: string, f: () => Promise<unknown>): Promise<void> {
  try {
    const r = await f();
    out(op, { ok: true, result: r === undefined ? null : r });
  } catch (e) {
    out(op, err(e));
  }
}

function statfsFields(p: string): Record<string, unknown> {
  const s = fs.statfsSync(p);
  return {
    path: p,
    type: s.type,
    typeHex: `0x${s.type.toString(16)}`,
    bsize: s.bsize,
    blocks: s.blocks,
    bfree: s.bfree,
    bavail: s.bavail,
    files: s.files,
    ffree: s.ffree,
  };
}

async function main(): Promise<void> {
  if (permission !== undefined && base.permissionModel) {
    out("permission.has", {
      ok: true,
      result: {
        readDir: permission.has("fs.read", dir),
        writeDir: permission.has("fs.write", dir),
        readTmpdir: permission.has("fs.read", os.tmpdir()),
      },
    });
  }
  const f = join(dir, `s1-${label}.bin`);
  const data = Buffer.from("synthetic s1 line\n", "utf8");

  let fd = -1;
  trySync("fs.openSync(w)", () => {
    fd = fs.openSync(f, "w");
    fs.writeSync(fd, data);
    return { fd: "opened" };
  });
  if (fd >= 0) {
    trySync("fs.fsyncSync", () => fs.fsyncSync(fd));
    trySync("fs.fdatasyncSync", () => fs.fdatasyncSync(fd));
    await tryAsync("fs.fsync(cb)", () => new Promise<void>((ok, no) => fs.fsync(fd, (e) => (e ? no(e) : ok()))));
    await tryAsync("fs.fdatasync(cb)", () => new Promise<void>((ok, no) => fs.fdatasync(fd, (e) => (e ? no(e) : ok()))));
    trySync("fs.closeSync", () => fs.closeSync(fd));
  }
  await tryAsync("FileHandle.sync()", async () => {
    const h = await fs.promises.open(f, "a");
    try {
      await h.write(data);
      await h.sync();
    } finally {
      await h.close();
    }
  });
  await tryAsync("FileHandle.datasync()", async () => {
    const h = await fs.promises.open(f, "a");
    try {
      await h.write(data);
      await h.datasync();
    } finally {
      await h.close();
    }
  });
  trySync("fs.writeFileSync({flush:true})", () => fs.writeFileSync(join(dir, `s1-${label}-wf.txt`), data, { flush: true }));
  trySync("fs.appendFileSync({flush:true})", () => fs.appendFileSync(join(dir, `s1-${label}-wf.txt`), data, { flush: true }));
  await tryAsync("fs.promises.writeFile({flush:true})", () =>
    fs.promises.writeFile(join(dir, `s1-${label}-pwf.txt`), data, { flush: true }),
  );
  await tryAsync("fs.createWriteStream({flush:true})", () =>
    new Promise<void>((ok, no) => {
      const s = fs.createWriteStream(join(dir, `s1-${label}-ws.txt`), { flush: true });
      s.on("error", no);
      s.end(data, () => s.close((e) => (e ? no(e) : ok())));
    }),
  );
  trySync("fs.renameSync", () => {
    fs.renameSync(join(dir, `s1-${label}-wf.txt`), join(dir, `s1-${label}-renamed.txt`));
    return fs.readFileSync(join(dir, `s1-${label}-renamed.txt`), "utf8").length;
  });
  trySync("fs.statfsSync(dir)", () => statfsFields(dir));
  trySync("fs.statfsSync(os.tmpdir())", () => statfsFields(os.tmpdir()));
}

main().catch((e: unknown) => {
  process.stderr.write(`s1-probe FAILED ${String(e)}\n`);
  process.exit(1);
});
