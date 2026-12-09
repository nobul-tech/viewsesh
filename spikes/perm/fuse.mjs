// Throwaway, mission 7141-65 delegate 4647-3-perm (never merged).
// Copy the kit's Electron binary and flip REQ-SEC-014's four "off" fuses on
// the copy (never on the installed binary), then read every fuse back.
// The two ASAR fuses stay at Electron's defaults: the probes load loose
// files, which OnlyLoadAppFromAsar would refuse.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { FuseState, FuseV1Options, FuseVersion, flipFuses, getCurrentFuseWire } from '@electron/fuses';

const require = createRequire(import.meta.url);

export function electronPath() {
  return require('electron');
}

function stateName(b) {
  for (const [k, v] of Object.entries(FuseState)) if (v === b) return k;
  return `0x${Number(b).toString(16)}`;
}

export async function readFuses(target) {
  const wire = await getCurrentFuseWire(target);
  const out = { version: String(wire.version) };
  for (const [name, idx] of Object.entries(FuseV1Options)) {
    if (typeof idx === 'number') out[name] = stateName(wire[idx]);
  }
  return out;
}

// Returns { exe, target, fuses, codesign? } for a fused copy under destDir.
export async function makeFusedCopy(destDir) {
  const exe = electronPath();
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });
  let target;
  let copyExe;
  if (process.platform === 'darwin') {
    const bundle = path.resolve(exe, '..', '..', '..');
    target = path.join(destDir, path.basename(bundle));
    const r = spawnSync('cp', ['-R', bundle, target], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`cp -R failed: ${r.stderr}`);
    copyExe = path.join(target, 'Contents', 'MacOS', path.basename(exe));
  } else {
    const dist = path.dirname(exe);
    const copyDist = path.join(destDir, 'dist');
    fs.cpSync(dist, copyDist, { recursive: true, verbatimSymlinks: true });
    copyExe = path.join(copyDist, path.basename(exe));
    target = copyExe;
  }
  await flipFuses(target, {
    version: FuseVersion.V1,
    resetAdHocDarwinSignature: process.platform === 'darwin',
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  });
  const res = { exe: copyExe, target, fuses: await readFuses(target) };
  if (process.platform === 'darwin') {
    const v = spawnSync('codesign', ['--verify', '--deep', target], { encoding: 'utf8' });
    res.codesignVerify = { status: v.status, stderr: (v.stderr || '').trim() };
  }
  return res;
}
