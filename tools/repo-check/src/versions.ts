// Version check: REQ-BLD-059 (RFC-0008, "Versions and releases"): the root
// package.json holds the repository's one Semantic Versioning 2.0.0
// version, and every workspace has that version.

import { SEMVER, discoverWorkspaces, readManifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** Checks that every workspace of the repository at `root` has the root's version. */
export function checkVersions(root: string): CheckResult {
  const req = 'REQ-BLD-059';
  const findings: Finding[] = [];
  const read = readManifest(root, 'package.json');
  const version = typeof read === 'string' ? undefined : read.version;
  if (version === undefined) {
    findings.push({ req, path: 'package.json', message: 'package.json has no version; it holds the repository version' });
  } else if (typeof version !== 'string' || !SEMVER.test(version)) {
    findings.push({ req, path: 'package.json', message: `package.json: version ${JSON.stringify(version)} is not Semantic Versioning 2.0.0` });
  }
  const workspaces = discoverWorkspaces(root);
  for (const ws of workspaces) {
    const own = ws.manifest?.version;
    if (own === undefined) {
      findings.push({ req, path: ws.manifestPath, message: `${ws.dir} has no version; it must be the root version ${String(version)}` });
    } else if (own !== version) {
      findings.push({
        req,
        path: ws.manifestPath,
        message: `${ws.dir}: version ${JSON.stringify(own)} differs from the root version ${JSON.stringify(version)}`,
      });
    }
  }
  return { findings, checked: ['package.json', ...workspaces.map((w) => w.manifestPath)] };
}
