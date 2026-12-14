// `npm run ci:release`: release tag/version, asset naming, checksums, SBOMs, manifest checks, and release notes (RFC-0008, RFC-0004, D40ff-008).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';

export type CheckOutcome = { ok: boolean; errors: string[] };
export type TagValidationOptions = { tag: string; repoRoot: string; ref?: string };
export type TagValidationResult = CheckOutcome & { version: string; workspaces: string[] };
export type AssetCheckResult = CheckOutcome & { invalid: string[] };
export type ChecksumOptions = { dir: string; files?: readonly string[]; outFile?: string };
export type ChecksumResult = { content: string; entries: Record<string, string>; outPath?: string };
export type SbomFormat = 'cyclonedx' | 'spdx';
export type SbomRunner = (argv: string[], cwd: string) => { status: number | null; stdout: string; stderr: string; error?: Error };
type SbomExtra = { workspace?: string; omitDev?: boolean; packageLockOnly?: boolean; outFile?: string; run?: SbomRunner };
export type SbomOptions = SbomExtra & { cwd: string; format: SbomFormat };
export type SbomResult = CheckOutcome & { argv: string[]; json?: Record<string, unknown>; outPath?: string };
export type ReleaseConfig = { macosSigned: boolean; macosTeamId: string };
export type UpdateManifestAsset = { file: string; sha256: string; size?: number };
export type UpdateManifest = { version: string; assets: Record<string, UpdateManifestAsset> };
export type MacosBuildRecord = { appAsarSha256: string; buildIdentity: string; signedBuild: boolean };
type MacosRecords = { stage1Record?: MacosBuildRecord; observedMacos?: MacosBuildRecord };
export type VerifyManifestOptions = MacosRecords & { configPath: string; checksumsPath: string; manifestPath: string };
export type VerifyManifestResult = CheckOutcome & { config?: ReleaseConfig };
export type SmokeStatus = 'CI' | 'manual' | 'not smoke-tested';
export type PlatformSmokeRow = { platform: string; arch: 'arm64' | 'x64'; status: SmokeStatus };
export type ReleaseNotesOptions = { tag: string; macosSigned: boolean; windowsSigned?: boolean; platforms?: readonly PlatformSmokeRow[] };
const PLAT =
  'macOS 27 Golden Gate|arm64|CI;Windows 11 26H2|x64|manual;Windows 11 25H2|x64|not smoke-tested;Windows 11 25H2|arm64|CI;Windows 11 26H2|arm64|manual;Ubuntu 26.04 LTS|x64|CI;Ubuntu 26.04 LTS|arm64|CI;Ubuntu 24.04 LTS|x64|CI;Ubuntu 24.04 LTS|arm64|CI';
const mkPlat = ([platform, arch, status]: string[]): PlatformSmokeRow => ({ platform, arch: arch as 'arm64' | 'x64', status: status as SmokeStatus });
export const SUPPORTED_PLATFORM_DEFAULTS: readonly PlatformSmokeRow[] = PLAT.split(';').map((r) => mkPlat(r.split('|')));
const SV = '(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?';
const [SEMVER_RE, TAG_RE] = [new RegExp(`^${SV}$`), new RegExp(`^v(${SV})$`)];
const [SHA_RE, SUM_RE, TEAM_RE] = [/^[0-9a-f]{64}$/, /^([0-9a-f]{64}) {2}([^\r\n]+)$/, /^[A-Z0-9]{10}$/];
const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const stat = (p: string, k: 'isFile' | 'isDirectory'): boolean => fs.existsSync(p) && fs.statSync(p)[k]();
const sha256 = (p: string): string => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
// macOS metadata files are never release assets (RFC-0008 REQ-BLD-184, D65ce-036).
const listFiles = (dir: string, skip = '') =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isFile() && d.name !== skip && !isMacosMetadata(d.name) ? [d.name] : []));
const writeOut = (p: string, d: string): number => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, d, 'utf8');
  return 0;
};
const USAGE = 'Usage: npm run ci:release -- <validate-tag|check-assets|checksums|verify-checksums|sbom|verify-manifest|release-notes> [opts]\nExit: 0/1/2/3.\n';
class UsageError extends Error {}
function parseJsonObj(raw: string | undefined, errMsg: string, errors: string[]): Record<string, unknown> | undefined {
  try {
    const v: unknown = raw !== undefined ? JSON.parse(raw) : undefined;
    if (isObj(v)) return v;
  } catch {}
  errors.push(errMsg);
  return undefined;
}
const readJsonObj = (f: string, l: string, e: string[]) =>
  parseJsonObj(stat(f, 'isFile') ? fs.readFileSync(f, 'utf8') : undefined, `bad JSON ${l} (${f}); fix or restore valid JSON and rerun.`, e);
function resolveWorkspaces(root: string, patterns: unknown): string[] {
  const found = new Set<string>();
  for (const raw of Array.isArray(patterns) ? patterns : []) {
    if (typeof raw !== 'string' || !raw) continue;
    const norm = raw.replaceAll('\\', '/').replace(/\/+$/, '');
    const p = norm.endsWith('/*') ? norm.slice(0, -2) : '';
    const abs = path.join(root, ...p.split('/'));
    const sub = p && stat(abs, 'isDirectory') ? fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? [`${p}/${d.name}`] : [])) : [];
    for (const d of p ? sub : [norm]) if (stat(path.join(root, ...`${d}/package.json`.split('/')), 'isFile')) found.add(`${d}/package.json`);
  }
  return [...found].sort(cmp);
}
export function validateReleaseTag({ tag, repoRoot, ref }: TagValidationOptions): TagValidationResult {
  const errors: string[] = [];
  const version = TAG_RE.exec(tag)?.[1] ?? '';
  if (!version) errors.push(`invalid tag "${tag}": expected SemVer v<major>.<minor>.<patch>; re-tag or re-dispatch with --ref.`);
  if (ref !== undefined && ref !== `refs/tags/${tag}`) errors.push(`ref mismatch: got "${ref}", want "refs/tags/${tag}"; re-dispatch with --ref ${tag}.`);
  const rootPkg = readJsonObj(path.join(repoRoot, 'package.json'), 'root package.json', errors);
  const rv = typeof rootPkg?.version === 'string' ? rootPkg.version : '';
  if (rootPkg && !SEMVER_RE.test(rv)) errors.push(`root version "${rv}" is not valid SemVer; fix package.json.`);
  else if (rootPkg && version && rv !== version) errors.push(`root version "${rv}" differs from tag "${version}"; align versions.`);
  const workspaces = resolveWorkspaces(repoRoot, rootPkg?.workspaces);
  for (const rel of workspaces) {
    const ws = readJsonObj(path.join(repoRoot, ...rel.split('/')), rel, errors);
    if (ws && rv && ws.version !== rv) errors.push(`workspace ${rel} version "${String(ws.version)}" differs from root "${rv}"; sync versions.`);
  }
  return { ok: !errors.length, version, workspaces, errors };
}
export function checkReleaseAssets(version: string, assetNames: readonly string[]): AssetCheckResult {
  if (!SEMVER_RE.test(version)) return { ok: false, invalid: [...assetNames], errors: [`invalid version "${version}"; pass SemVer without "v".`] };
  if (!assetNames.length) return { ok: false, invalid: [], errors: ['no release assets provided; stage RFC-0008 assets (REQ-BLD-084).'] };
  const v = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pat = `^(?:viewsesh-${v}-(?:darwin-arm64\\.(?:zip|dmg)|win32-(?:x64|arm64)(?:\\.zip|-setup\\.exe|-full\\.nupkg)|linux-(?:x64|arm64)\\.(?:zip|deb)|(?:desktop|cli)-sbom\\.(?:cdx|spdx)\\.json)|viewsesh-${v}\\.tgz|SHA256SUMS|viewsesh-update\\.json(?:\\.sig)?|RELEASES-win32-(?:x64|arm64))$`;
  const invalid = assetNames.filter((n) => n.includes('/') || n.includes('\\') || !new RegExp(pat).test(n));
  return { ok: !invalid.length, invalid, errors: invalid.map((n) => `disallowed asset "${n}" (REQ-BLD-084); rename or remove per RFC-0008.`) };
}
export function generateChecksums({ dir, files, outFile }: ChecksumOptions): ChecksumResult {
  const outPath = outFile ?? path.join(dir, 'SHA256SUMS');
  const skip = path.resolve(path.dirname(outPath)) === path.resolve(dir) ? path.basename(outPath) : '';
  const list = (files ? [...files] : listFiles(dir, skip)).sort(cmp);
  const entries = Object.fromEntries(list.map((n) => [n, sha256(path.join(dir, n))]));
  const content = list.map((n) => `${entries[n]}  ${n}\n`).join('');
  writeOut(outPath, content);
  return { content, entries, outPath };
}
function parseChecksums(file: string, errors: string[]): Map<string, string> {
  const [map, raw] = [new Map<string, string>(), stat(file, 'isFile') ? fs.readFileSync(file, 'utf8') : undefined];
  if (raw === undefined) errors.push(`cannot read checksums ${file}; run ci:release checksums.`);
  for (const [i, line] of (raw ?? '').split(/\r?\n/).entries()) {
    if (!line) continue;
    const m = SUM_RE.exec(line);
    if (!m) errors.push(`malformed checksum line ${i + 1} in ${file}; regenerate SHA256SUMS.`);
    else if (path.isAbsolute(m[2]) || m[2].split(/[\\/]/).includes('..')) errors.push(`unsafe path "${m[2]}" on line ${i + 1}; use flat names.`);
    else map.set(m[2], m[1]);
  }
  if (raw !== undefined && !map.size && !errors.length) errors.push(`checksums file ${file} is empty; regenerate SHA256SUMS.`);
  return map;
}
export function verifyChecksums(dir: string, checksumFile: string): CheckOutcome {
  const errors: string[] = [];
  for (const [file, digest] of parseChecksums(checksumFile, errors)) {
    const full = path.join(dir, file);
    if (!stat(full, 'isFile') || sha256(full) !== digest) errors.push(`checksum failed for "${file}" in ${dir}; rebuild or rerun Stage 1.`);
  }
  return { ok: !errors.length, errors };
}
const defaultSbomRunner: SbomRunner = (argv, cwd) => {
  const [nx, win, o] = [process.env.npm_execpath, process.platform === 'win32', { cwd, encoding: 'utf8' as const, maxBuffer: 64 * 1024 * 1024 }];
  const r =
    nx && stat(nx, 'isFile') ? spawnSync(process.execPath, [nx, ...argv.slice(1)], o) : spawnSync(win ? 'npm.cmd' : 'npm', argv.slice(1), { ...o, shell: win });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', error: r.error };
};
export function generateSbom({ cwd, format, workspace, omitDev, packageLockOnly, outFile, run }: SbomOptions): SbomResult {
  const argv = ['npm', 'sbom', '--sbom-format', format, '--sbom-type', 'application'];
  if (workspace) argv.push('--workspace', workspace);
  if (omitDev) argv.push('--omit', 'dev');
  if (packageLockOnly) argv.push('--package-lock-only');
  const fail = (m: string): SbomResult => ({ ok: false, argv, errors: [m] });
  const res = (run ?? defaultSbomRunner)(argv, cwd);
  if (res.error || res.status !== 0) return fail(`npm sbom failed (${res.error?.message ?? (res.stderr.trim() || res.status)}); run npm ci.`);
  const parsed = parseJsonObj(res.stdout, '', []);
  if (!parsed) return fail('npm sbom emitted invalid JSON; re-run with pinned npm.');
  if (format === 'cyclonedx' && parsed.bomFormat !== 'CycloneDX') return fail('SBOM missing bomFormat "CycloneDX"; rerun with pinned npm.');
  if (format === 'spdx' && (typeof parsed.spdxVersion !== 'string' || !parsed.spdxVersion.startsWith('SPDX-')))
    return fail('SBOM missing SPDX-* spdxVersion; rerun with pinned npm.');
  if (outFile) writeOut(outFile, `${JSON.stringify(parsed, null, 2)}\n`);
  return { ok: true, argv, json: parsed, outPath: outFile, errors: [] };
}
const isCfg = (v: Record<string, unknown> | undefined): v is ReleaseConfig => !!v && typeof v.macosSigned === 'boolean' && typeof v.macosTeamId === 'string';
export function verifyReleaseManifest(o: VerifyManifestOptions): VerifyManifestResult {
  const errors: string[] = [];
  const cfgRaw = readJsonObj(o.configPath, '.github/release-config.json', errors);
  const config = isCfg(cfgRaw) ? { macosSigned: cfgRaw.macosSigned, macosTeamId: cfgRaw.macosTeamId } : undefined;
  if (cfgRaw && !config) errors.push('release-config.json needs boolean macosSigned and string macosTeamId; fix .github/release-config.json.');
  if (config?.macosSigned && !TEAM_RE.test(config.macosTeamId)) errors.push(`invalid macosTeamId "${config.macosTeamId}"; set 10-char Team ID.`);
  const sums = parseChecksums(o.checksumsPath, errors);
  const manifest = readJsonObj(o.manifestPath, 'viewsesh-update.json', errors);
  const assets = isObj(manifest?.assets) ? manifest.assets : undefined;
  if (manifest && (!assets || !Object.keys(assets).length)) errors.push('viewsesh-update.json must define non-empty assets; regenerate the update manifest.');
  for (const [k, e] of Object.entries(assets ?? {})) {
    if (!isObj(e) || typeof e.file !== 'string' || typeof e.sha256 !== 'string' || !SHA_RE.test(e.sha256))
      errors.push(`invalid manifest entry "${k}"; regenerate viewsesh-update.json with file and 64-hex sha256.`);
    else if (sums.get(e.file) !== e.sha256) errors.push(`manifest "${k}" (${e.file}) sha256 mismatch vs SHA256SUMS; rerun Stage 1 or release:sign.`);
  }
  const [s1, obs] = [o.stage1Record, o.observedMacos];
  const s1Ok = !!s1 && SHA_RE.test(s1.appAsarSha256) && !!s1.buildIdentity;
  if (config?.macosSigned && !s1Ok) errors.push('missing Stage 1 macOS build record; rerun Stage 1.');
  else if (config?.macosSigned && !obs) errors.push('missing observed macOS bundle record; run npm run release:sign -- <tag>.');
  else if (config?.macosSigned && s1 && obs) {
    if (!obs.signedBuild) errors.push('observed macOS signedBuild is false while macosSigned is true; rebuild Stage 1.');
    if (obs.appAsarSha256 !== s1.appAsarSha256) errors.push('macOS appAsarSha256 mismatch vs Stage 1; rerun npm run release:sign -- <tag>.');
    if (obs.buildIdentity !== s1.buildIdentity) errors.push('macOS buildIdentity mismatch vs Stage 1; rerun npm run release:sign -- <tag>.');
  } else if (config && !config.macosSigned && obs?.signedBuild)
    errors.push('observed macOS signedBuild is true while macosSigned is false; rebuild unsigned Stage 1 or set macosSigned true.');
  return { ok: !errors.length, config, errors };
}
export function renderReleaseNotes({ tag, macosSigned, windowsSigned, platforms = SUPPORTED_PLATFORM_DEFAULTS }: ReleaseNotesOptions): string {
  const u = 'unsigned (verify against `SHA256SUMS` and GitHub artifact attestations below).';
  const mac = macosSigned ? 'Developer ID signed, notarized, and stapled locally via `npm run release:sign` (D7141-156).' : u;
  const rows = platforms.map((r) => `| ${r.platform} | ${r.arch} | ${r.status} |`).join('\n');
  return `# viewsesh ${tag}\n\n## Supported platforms and smoke testing\n\n| Platform | Architecture | Smoke status |\n|----------|--------------|--------------|\n${rows}\n\n## Signing and verification\n\n- macOS (arm64): ${mac}\n- Windows (x64, arm64): ${windowsSigned ? 'signed.' : u}\n- Linux (x64, arm64): ${u}\n\nVerify unsigned artifacts:\n\n\`\`\`sh\nsha256sum --check --ignore-missing SHA256SUMS\ngh attestation verify <asset> --repo nobul-tech/viewsesh --signer-workflow nobul-tech/viewsesh/.github/workflows/release.yml --deny-self-hosted-runners\n\`\`\`\n`;
}
const opt = <T extends 'string' | 'boolean'>(keys: string, type: T) => keys.split(',').map((k) => [k, { type }] as const);
const CLI_OPTS = Object.fromEntries([
  ...opt('tag,ref,repo,version,dir,out,file,format,workspace,artifact,config,checksums,manifest,stage1-record,observed-macos', 'string'),
  ...opt('omit-dev,package-lock-only', 'boolean'),
  ['help', { type: 'boolean' as const, short: 'h' }],
]);
const emit = (stream: NodeJS.WriteStream, m: string, code: number): number => {
  stream.write(m);
  return code;
};
const report = (o: CheckOutcome, okMsg: string): number => {
  for (const e of o.errors) process.stderr.write(`ci:release: ${e}\n`);
  return o.ok ? emit(process.stdout, `${okMsg}\n`, 0) : 1;
};
const failUsage = (m: string): never => {
  throw new UsageError(m);
};
export function main(argv: string[], cwd: string = process.cwd(), _env: NodeJS.ProcessEnv = process.env): number {
  const [so, se] = [process.stdout, process.stderr];
  try {
    const parsed = parseArgs({ args: argv, options: CLI_OPTS, allowPositionals: true, strict: true });
    const v = parsed.values as Record<string, string | boolean | undefined>;
    if (v.help === true) return emit(so, USAGE, 0);
    if (parsed.positionals.length !== 1) return failUsage('expected one subcommand');
    const [cmd, s] = [parsed.positionals[0], (k: string): string | undefined => (typeof v[k] === 'string' ? v[k] : undefined)];
    const req = (k: string): string => s(k) ?? failUsage(`${cmd} requires --${k}`);
    const res = (k: string) => path.resolve(cwd, req(k));
    const [root, outOpt] = [path.resolve(cwd, s('repo') ?? '.'), s('out') ? res('out') : undefined];
    const verFromTag = (t: string): string => TAG_RE.exec(t)?.[1] ?? failUsage(`invalid --tag "${t}"; expected SemVer v<major>.<minor>.<patch>`);
    if (cmd === 'validate-tag') return report(validateReleaseTag({ tag: req('tag'), repoRoot: root, ref: s('ref') }), 'ci:release: tag ok');
    if (cmd === 'check-assets') {
      const tag = s('tag');
      const ver = s('version') ?? (tag ? verFromTag(tag) : failUsage('check-assets requires --version or --tag'));
      return report(checkReleaseAssets(ver, listFiles(res('dir'))), 'ci:release: assets ok');
    }
    if (cmd === 'checksums') return emit(so, `ci:release: ${Object.keys(generateChecksums({ dir: res('dir'), outFile: outOpt }).entries).length}\n`, 0);
    if (cmd === 'verify-checksums') return report(verifyChecksums(res('dir'), path.resolve(cwd, s('file') ?? path.join(res('dir'), 'SHA256SUMS'))), 'ok');
    if (cmd === 'sbom') {
      const fmt = req('format');
      if (fmt !== 'cyclonedx' && fmt !== 'spdx') return failUsage('sbom requires --format cyclonedx or spdx');
      let sbomOut = outOpt;
      const art = s('artifact');
      if (!sbomOut && art) {
        if (art !== 'desktop' && art !== 'cli') return failUsage('sbom --artifact must be desktop or cli');
        const ver = s('version') ?? verFromTag(req('tag'));
        sbomOut = path.join(res('dir'), `viewsesh-${ver}-${art}-sbom.${fmt === 'cyclonedx' ? 'cdx' : 'spdx'}.json`);
      }
      const f = { workspace: s('workspace'), omitDev: v['omit-dev'] === true, packageLockOnly: v['package-lock-only'] === true, outFile: sbomOut };
      return report(generateSbom({ cwd: root, format: fmt, ...f }), `ci:release: generated ${fmt} SBOM`);
    }
    if (cmd === 'verify-manifest') {
      const rec = (k: string) => (s(k) ? (JSON.parse(fs.readFileSync(res(k), 'utf8')) as MacosBuildRecord) : undefined);
      const a = { configPath: res('config'), checksumsPath: res('checksums'), manifestPath: res('manifest') };
      return report(verifyReleaseManifest({ ...a, stage1Record: rec('stage1-record'), observedMacos: rec('observed-macos') }), 'ci:release: manifest ok');
    }
    if (cmd === 'release-notes') {
      const cfg = JSON.parse(fs.readFileSync(path.resolve(cwd, s('config') ?? '.github/release-config.json'), 'utf8')) as ReleaseConfig;
      const notes = renderReleaseNotes({ tag: req('tag'), macosSigned: cfg.macosSigned });
      return outOpt ? writeOut(outOpt, notes) : emit(so, notes, 0);
    }
    return failUsage(`unknown subcommand "${cmd}"`);
  } catch (e) {
    const isU = e instanceof UsageError || (e as { code?: string }).code?.startsWith('ERR_PARSE_ARGS_');
    if (isU) return emit(se, `ci:release: ${(e as Error).message}\n\n${USAGE}`, 2);
    throw e;
  }
}
if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.exitCode = emit(process.stderr, `ci:release: ${(e as Error).message}\nRemediation: verify paths/permissions, then re-run.\n`, 3);
  }
}
