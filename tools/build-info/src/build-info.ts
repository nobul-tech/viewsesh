// Minimal compilable stub for RED-first TDD (RFC-0008 REQ-BLD-024 to 028, REQ-BLD-120).

export type BuildFlavour = 'release' | 'dev' | 'test';
export type BuildInfoFormat = 'json' | 'ts';
export type BuildInfoOptions = { root?: string; flavour?: BuildFlavour };
export interface BuildInfo {
  readonly version: string;
  readonly build_hash: string;
  readonly build_date: string;
  readonly flavour: BuildFlavour;
}

export function collectBuildInfo(_options: BuildInfoOptions = {}): BuildInfo {
  return { version: '', build_hash: '', build_date: '', flavour: 'dev' };
}

export function resolveSignedBuild(_options: BuildInfoOptions = {}): boolean {
  return false;
}

export function formatBuildInfoJson(_info: BuildInfo): string {
  return '';
}

export function formatBuildInfoTs(_info: BuildInfo, _signedBuild = false): string {
  return '';
}

export function main(_argv: string[], _cwd: string = process.cwd()): number {
  return 0;
}
