// Probe (spike 4647-1-lock): what fs.statfsSync reports for the directories a library
// could sit in. Prints one JSON line per path (by label, never the path itself).
// Usage: <runtime> fs-types.mjs [label=path ...]   (the OS temp dir is always included)
import fs from "node:fs";
import os from "node:os";

const targets = [["tmpdir", os.tmpdir()], ...process.argv.slice(2).map((a) => { const i = a.indexOf("="); return [a.slice(0, i), a.slice(i + 1)]; })];
console.log("runtime " + JSON.stringify({ node: process.versions.node, electron: process.versions.electron || null, platform: process.platform, arch: process.arch, release: os.release() }));
for (const [label, p] of targets) {
  try {
    const s = fs.statfsSync(p);
    const big = fs.statfsSync(p, { bigint: true });
    console.log("statfs " + JSON.stringify({ label, type: s.type, typeHex: "0x" + s.type.toString(16), typeBigint: big.type.toString(), bsize: s.bsize, blocks: s.blocks, bfree: s.bfree, files: s.files }));
  } catch (e) {
    console.log("statfs " + JSON.stringify({ label, error: e.code + " " + e.message }));
  }
}
