// Antigravity (agy CLI and Antigravity App 2.0) attestation adapter
// (RFC-0007 v1.4 REQ-HRN-103, REQ-HRN-019, REQ-HRN-024; D40ff-001, D40ff-008).

export type AgySessionData = {
  modelName?: string;
  rootConversationId?: string;
  conversationId?: string;
};

export type AgyAdapterOptions = {
  env: Record<string, string | undefined>;
  /** Path to git common dir (`git rev-parse --git-common-dir`). */
  gitCommonDir?: string;
  /** Injectable file reader (defaults to `fs.readFileSync(filePath, 'utf8')`). */
  readFile?: (filePath: string) => string;
  /** Injectable OS string `<platform>-<arch>` (defaults to `${process.platform}-${process.arch}`). */
  os?: string;
};

export type AgyFields = {
  harness?: string;
  model?: string;
  effort?: string;
  mode?: string;
  env: string;
  os: string;
  role: string;
  agent?: string;
  session?: string;
  self: string[];
};

export type AgyTrailersResult =
  | { ok: true; detected: true; fields: AgyFields; trailers: string[] }
  | { ok: false; detected: true; fields: AgyFields; missing: string[]; error: string }
  | { ok: true; detected: false };

export function isAntigravityEnv(_env: Record<string, string | undefined>): boolean {
  return false;
}

export function sessionFilePath(_gitCommonDir: string, _conversationId: string): string {
  return '';
}

export function readAgyFields(_opts: AgyAdapterOptions): AgyFields | undefined {
  return undefined;
}

export function formatAgyTrailers(_opts: AgyAdapterOptions): AgyTrailersResult {
  return { ok: true, detected: false };
}
