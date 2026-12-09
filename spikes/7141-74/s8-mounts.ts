// Spike 7141-74 S8, Linux (mission fef5-10-mapped-drive): apply RFC-0013
// "Location checks" to folders on loopback NFS and SMB mounts. The rule:
// take the real path, read /proc/self/mountinfo with fs, decode its octal
// escapes, pick the longest mount point that holds the path, and take the
// file-system type after the " - " separator; fs.statfsSync's type stands in
// where that file cannot be read.
// Usage: node s8-mounts.ts <label>=<path> ...
// Prints "@@S8 <json>" lines. Throwaway, never merged; synthetic data only.
import { readFileSync, realpathSync, statfsSync } from "node:fs";

function say(data: Record<string, unknown>): void {
  process.stdout.write(`@@S8 ${JSON.stringify(data)}\n`);
}

// The RFC's network and unknown lists (Design, "Location checks").
const NETWORK = new Set(["nfs", "nfs4", "cifs", "smb3", "smbfs", "9p", "afs", "ceph", "coda", "ncpfs", "fuse.sshfs", "fuse.rclone", "fuse.gvfsd-fuse"]);
const MAGIC_NETWORK: Record<string, string> = {
  "6969": "NFS",
  "517b": "SMB",
  ff534d42: "CIFS",
  fe534d42: "SMB2",
  "1021997": "9p",
  "5346414f": "AFS",
  "6b414653": "AFS",
  c36400: "Ceph",
  "73757245": "Coda",
  "564c": "NCP",
};

function decode(s: string): string {
  return s.replace(/\\([0-7]{3})/g, (_m, o: string) => String.fromCharCode(parseInt(o, 8)));
}

interface Mount {
  mountPoint: string;
  type: string;
  source: string;
  line: string;
}

function parseMountinfo(text: string): Mount[] {
  const out: Mount[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const sep = line.indexOf(" - ");
    const left = line.slice(0, sep).split(" ");
    const right = line.slice(sep + 3).split(" ");
    out.push({ mountPoint: decode(left[4] ?? ""), type: right[0] ?? "", source: decode(right[1] ?? ""), line });
  }
  return out;
}

function holds(mountPoint: string, path: string): boolean {
  if (mountPoint === "/") return true;
  return path === mountPoint || path.startsWith(`${mountPoint}/`);
}

function classify(type: string): string {
  if (NETWORK.has(type)) return "network";
  if (type.startsWith("fuse.") || type === "fuse") return "unknown";
  return "local";
}

const args = process.argv.slice(2);
if (args.length === 0 || args[0] === "--help") {
  process.stdout.write("Usage: node s8-mounts.ts <label>=<path> ...\n");
  process.exit(args.length === 0 ? 2 : 0);
}

say({ node: process.version, platform: process.platform, arch: process.arch });
const mounts = parseMountinfo(readFileSync("/proc/self/mountinfo", "utf8"));
for (const arg of args) {
  const eq = arg.indexOf("=");
  const label = arg.slice(0, eq);
  const path = arg.slice(eq + 1);
  try {
    const real = realpathSync.native(path);
    let best: Mount | undefined;
    for (const m of mounts) {
      if (holds(m.mountPoint, real) && (best === undefined || m.mountPoint.length >= best.mountPoint.length)) best = m;
    }
    const s = statfsSync(real);
    const hex = s.type.toString(16);
    say({
      label,
      path,
      real,
      mountPoint: best?.mountPoint ?? null,
      mountinfoType: best?.type ?? null,
      mountinfoSource: best?.source ?? null,
      mountinfoLine: best?.line ?? null,
      rfcClass: best === undefined ? null : classify(best.type),
      statfsType: s.type,
      statfsTypeHex: `0x${hex}`,
      statfsNetworkName: MAGIC_NETWORK[hex] ?? null,
      statfs: { bsize: s.bsize, blocks: s.blocks, bfree: s.bfree, bavail: s.bavail, files: s.files, ffree: s.ffree },
    });
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    say({ label, path, error: `${e.code ?? "?"}: ${e.message}` });
  }
}
