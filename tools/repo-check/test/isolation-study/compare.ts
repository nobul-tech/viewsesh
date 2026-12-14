// Compare independent observations of the synthetic #300/#301 fixtures.
import { createHash } from 'node:crypto';
import { type FSWatcher, lstatSync, readdirSync, readFileSync, watch } from 'node:fs';
import { join } from 'node:path';

type Input = {
  root: string;
  git: (...args: string[]) => string;
  act: () => Promise<Array<{ actor: 'test' | 'other'; path: string }>>;
};

type Method = 'porcelain' | 'entries' | 'metadata' | 'contents';

// Walk the whole synthetic working tree including its private .git. Retain empty
// directories. Reject links and special files in these synthetic fixtures.
export function snapshot(method: Method, { root, git }: Pick<Input, 'root' | 'git'>) {
  if (method === 'porcelain') return git('status', '--porcelain=v1', '-z', '--untracked-files=all');
  const rows: string[][] = [];
  function visit(dir: string) {
    const children = readdirSync(join(root, dir), { withFileTypes: true });
    children.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const child of children) {
      const path = join(dir, child.name);
      const full = join(root, path);
      const kind = child.isDirectory() ? 'dir' : child.isFile() ? 'file' : null;
      if (!kind) {
        throw new Error(
          `Unsupported fixture entry ${JSON.stringify(path)}. Links and special files are unsupported. ` +
            'Regenerate the fixture using only regular files and directories.',
        );
      }
      const row = [path, kind];
      if (method === 'metadata') {
        const st = lstatSync(full, { bigint: true });
        row.push(String(st.size), String(st.mtimeNs));
      } else if (method === 'contents' && kind !== 'dir') {
        const data = readFileSync(full);
        row.push(createHash('sha256').update(data).digest('hex'));
      }
      rows.push(row);
      if (kind === 'dir') visit(path);
    }
  }
  visit('');
  return JSON.stringify(rows);
}

function collect(input: Input) {
  return {
    porcelain: snapshot('porcelain', input),
    entries: snapshot('entries', input),
    metadata: snapshot('metadata', input),
    contents: snapshot('contents', input),
  };
}

// Observe until the first event or 250 ms after act completes. Silence means
// only that no event arrived within that window. Watcher errors yield null.
async function watchAction({ root, act }: Input) {
  let handle: FSWatcher | undefined;
  let timeout: NodeJS.Timeout | undefined;
  const event = Promise.withResolvers<boolean | null>();
  try {
    handle = watch(root, { recursive: true }, () => event.resolve(true));
    handle.on('error', () => event.resolve(null));
  } catch {
    event.resolve(null);
  }
  try {
    const receipts = await act();
    timeout = setTimeout(() => event.resolve(false), 250);
    return { receipts, watcher: await event.promise };
  } finally {
    clearTimeout(timeout);
    handle?.close();
  }
}

export async function observe(input: Input) {
  const before = collect(input);
  const { receipts, watcher } = await watchAction(input);
  const after = collect(input);
  return {
    porcelain: before.porcelain !== after.porcelain,
    entries: before.entries !== after.entries,
    metadata: before.metadata !== after.metadata,
    contents: before.contents !== after.contents,
    watcher,
    // Synthetic oracle only. None of the observations reveal a writer.
    attributed: receipts.some(({ actor }) => actor === 'test'),
  };
}
