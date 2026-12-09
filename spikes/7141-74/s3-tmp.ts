// Spike 7141-74 S3 (c), Windows: start children with TMP and TEMP set by
// this parent and print, in each child, Node's os.tmpdir() and PowerShell's
// [System.IO.Path]::GetTempPath(). Cases: both set to one directory, and
// TMP and TEMP set to two different directories.
// Usage: node s3-tmp.ts <work-dir>
// Prints "@@S3C <json>" lines. Throwaway, never merged.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const work = process.argv[2];
if (work === undefined || work === "--help") {
  process.stdout.write("Usage: node s3-tmp.ts <work-dir>\n");
  process.exit(work === undefined ? 2 : 0);
}
const a = join(resolve(work), "tmp-a");
const b = join(resolve(work), "temp-b");
mkdirSync(a, { recursive: true });
mkdirSync(b, { recursive: true });

const cases: [string, Record<string, string>][] = [
  ["inherited", {}],
  ["TMP=TEMP=a", { TMP: a, TEMP: a }],
  ["TMP=a,TEMP=b", { TMP: a, TEMP: b }],
];
for (const [name, set] of cases) {
  const env = { ...process.env, ...set };
  const node = spawnSync(process.execPath, ["-p", "require('node:os').tmpdir()"], { env, encoding: "utf8" });
  const pwsh = spawnSync("pwsh", ["-NoProfile", "-Command", "[System.IO.Path]::GetTempPath()"], { env, encoding: "utf8" });
  const winps = spawnSync("powershell.exe", ["-NoProfile", "-Command", "[System.IO.Path]::GetTempPath()"], { env, encoding: "utf8" });
  process.stdout.write(
    `@@S3C ${JSON.stringify({
      case: name,
      set,
      nodeOsTmpdir: node.stdout.trim(),
      pwshGetTempPath: pwsh.stdout.trim(),
      pwshVersion: spawnSync("pwsh", ["-NoProfile", "-Command", "$PSVersionTable.PSVersion.ToString()"], { encoding: "utf8" }).stdout.trim(),
      windowsPowerShellGetTempPath: winps.stdout.trim(),
    })}\n`,
  );
}
