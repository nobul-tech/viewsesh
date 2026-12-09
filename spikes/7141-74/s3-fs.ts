// Spike 7141-74 S3 (a) and (b), Windows: create directories and files with
// Node's fs, as the paths module would, for icacls and attrib to inspect.
// Usage: node s3-fs.ts layout          creates %LOCALAPPDATA%\nobul\viewsesh\
//                                      and probe.txt in it
//        node s3-fs.ts children <dir>  creates <dir>\child.txt, <dir>\sub\
//                                      and <dir>\sub\grandchild.txt
// Prints "@@S3 <json>" lines. Throwaway, never merged.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [cmd, arg] = process.argv.slice(2);
function say(data: Record<string, unknown>): void {
  process.stdout.write(`@@S3 ${JSON.stringify(data)}\n`);
}

if (cmd === "layout") {
  const local = process.env.LOCALAPPDATA;
  if (local === undefined) throw new Error("LOCALAPPDATA is not set");
  const nobul = join(local, "nobul");
  const dir = join(nobul, "viewsesh");
  say({ step: "before", nobulExisted: existsSync(nobul), dirExisted: existsSync(dir) });
  const first = mkdirSync(dir, { recursive: true, mode: 0o700 });
  writeFileSync(join(dir, "probe.txt"), "synthetic s3 probe\n", { mode: 0o600 });
  say({ step: "created", firstCreated: first ?? null, dir, file: join(dir, "probe.txt") });
} else if (cmd === "children" && arg !== undefined) {
  writeFileSync(join(arg, "child.txt"), "synthetic s3 child\n");
  mkdirSync(join(arg, "sub"));
  writeFileSync(join(arg, "sub", "grandchild.txt"), "synthetic s3 grandchild\n");
  say({ step: "children", dir: arg });
} else {
  process.stdout.write("Usage: node s3-fs.ts layout | children <dir>\n");
  process.exit(cmd === "--help" ? 0 : 2);
}
