// `npm run ci:release`: release tag/version validation, asset naming checks,
// deterministic SHA-256 checksums, CycloneDX/SPDX SBOM generation, manifest
// verification, and release-note rendering (RFC-0008 REQ-BLD-059, 064, 066,
// 084, 085, 119, 121, 127; RFC-0004 REQ-SEC-153, 165).

export interface CheckOutcome {
  ok: boolean;
  errors: string[];
}

export interface TagValidationOptions {
  tag: string;
  repoRoot: string;
  ref?: string;
}

export interface TagValidationResult extends CheckOutcome {
  version: string;
  workspaces: string[];
}

export interface AssetCheckResult extends CheckOutcome {
  invalid: string[];
}

export interface ChecksumOptions {
  dir: string;
  files?: readonly string[];
  outFile?: string;
}

export interface ChecksumResult {
  content: string;
  entries: Record<string, string>;
  outPath?: string;
}

export type SbomFormat = 'cyclonedx' | 'spdx';

export type SbomRunner = (argv: string[], cwd: string) => { status: number | null; stdout: string; stderr: string; error?: Error };

export interface SbomOptions {
  cwd: string;
  format: SbomFormat;
  workspace?: string;
  omitDev?: boolean;
  packageLockOnly?: boolean;
  outFile?: string;
  run?: SbomRunner;
}

export interface SbomResult extends CheckOutcome {
  argv: string[];
  json?: Record<string, unknown>;
  outPath?: string;
}

export interface ReleaseConfig {
  macosSigned: boolean;
  macosTeamId: string;
}

export interface UpdateManifestAsset {
  file: string;
  sha256: string;
  size?: number;
}

export interface UpdateManifest {
  version: string;
  assets: Record<string, UpdateManifestAsset>;
}

export interface MacosBuildRecord {
  appAsarSha256: string;
  buildIdentity: string;
  signedBuild: boolean;
}

export interface VerifyManifestOptions {
  configPath: string;
  checksumsPath: string;
  manifestPath: string;
  stage1Record?: MacosBuildRecord;
  observedMacos?: MacosBuildRecord;
}

export interface VerifyManifestResult extends CheckOutcome {
  config?: ReleaseConfig;
}

export type SmokeStatus = 'CI' | 'manual' | 'not smoke-tested';

export interface PlatformSmokeRow {
  platform: string;
  arch: 'arm64' | 'x64';
  status: SmokeStatus;
}

export interface ReleaseNotesOptions {
  tag: string;
  macosSigned: boolean;
  windowsSigned?: boolean;
  platforms?: readonly PlatformSmokeRow[];
}

export const SUPPORTED_PLATFORM_DEFAULTS: readonly PlatformSmokeRow[] = [];

export function validateReleaseTag(_options: TagValidationOptions): TagValidationResult {
  return { ok: false, version: '', workspaces: [], errors: [] };
}

export function checkReleaseAssets(_version: string, _assetNames: readonly string[]): AssetCheckResult {
  return { ok: false, invalid: [], errors: [] };
}

export function generateChecksums(_options: ChecksumOptions): ChecksumResult {
  return { content: '', entries: {} };
}

export function verifyChecksums(_dir: string, _checksumFile: string): CheckOutcome {
  return { ok: false, errors: [] };
}

export function generateSbom(_options: SbomOptions): SbomResult {
  return { ok: false, argv: [], errors: [] };
}

export function verifyReleaseManifest(_options: VerifyManifestOptions): VerifyManifestResult {
  return { ok: false, errors: [] };
}

export function renderReleaseNotes(_options: ReleaseNotesOptions): string {
  return '';
}

export function main(_argv: string[], _cwd: string = process.cwd(), _env: NodeJS.ProcessEnv = process.env): number {
  return 2;
}
