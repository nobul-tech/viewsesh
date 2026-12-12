// GitHub API client wrapper (via gh CLI) and git remote slug parsing (RFC-0008 REQ-BLD-057, 058).

import { spawnSync } from 'node:child_process';
import type { ApiResponse, GitHubApiClient, HttpMethod } from './types.ts';

const SLUG_SEG_RE = /^[A-Za-z0-9_.-]+$/;
const HTTP_STATUS_RE = /^HTTP\/[0-9.]+\s+(\d{3})\b/;

export const isValidRepoSlug = (repo: string): boolean => {
  const parts = repo.split('/');
  return parts.length === 2 && parts.every((s) => s.length > 0 && s !== '.' && s !== '..' && SLUG_SEG_RE.test(s));
};

export function parseHttpResponse(raw: string): ApiResponse {
  let rest = raw;
  let status = -1;
  while (rest.startsWith('HTTP/')) {
    const crlf = rest.indexOf('\r\n\r\n');
    const lf = rest.indexOf('\n\n');
    const idx = crlf === -1 ? lf : lf === -1 || crlf < lf ? crlf : lf;
    const len = idx === -1 ? 0 : idx === crlf ? 4 : 2;
    const header = idx === -1 ? rest : rest.slice(0, idx);
    const eol = header.indexOf('\n');
    const m = HTTP_STATUS_RE.exec((eol === -1 ? header : header.slice(0, eol)).replace(/\r$/, ''));
    if (m !== null) status = Number(m[1]);
    rest = idx === -1 ? '' : rest.slice(idx + len);
  }
  const trimmed = rest.trim();
  if (!trimmed) return { status, body: null };
  try {
    return { status, body: JSON.parse(trimmed) };
  } catch {
    return { status, body: trimmed };
  }
}

function normalizeSlug(rawPath: string): string | null {
  let s = rawPath;
  while (s.startsWith('/')) s = s.slice(1);
  while (s.endsWith('/')) s = s.slice(0, -1);
  if (s.endsWith('.git')) s = s.slice(0, -4);
  return isValidRepoSlug(s) ? s : null;
}

export function parseGitRemoteRepo(remoteUrl: string): string | null {
  const t = remoteUrl.trim();
  if (!t) return null;
  if (t.startsWith('https://') || t.startsWith('http://') || t.startsWith('ssh://')) {
    try {
      const u = new URL(t);
      return u.hostname.toLowerCase() === 'github.com' ? normalizeSlug(u.pathname) : null;
    } catch {
      return null;
    }
  }
  const at = t.indexOf('@');
  const colon = at > 0 ? t.indexOf(':', at + 1) : -1;
  if (at > 0 && colon > at + 1 && SLUG_SEG_RE.test(t.slice(0, at)) && t.slice(at + 1, colon).toLowerCase() === 'github.com')
    return normalizeSlug(t.slice(colon + 1));
  return null;
}

export function resolveOriginRepo(root: string): string {
  const res = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' });
  if (res.error !== undefined || res.status !== 0) {
    const detail = res.error !== undefined ? res.error.message : (res.stderr || res.stdout || '').trim();
    throw new Error(`Could not resolve origin remote via git (${detail}); pass --repo <owner/name>.`);
  }
  const slug = parseGitRemoteRepo(res.stdout ?? '');
  if (slug === null) throw new Error(`Origin remote "${(res.stdout ?? '').trim()}" is not a GitHub repository; pass --repo <owner/name>.`);
  return slug;
}

export function createGhApiClient(): GitHubApiClient {
  return {
    request(method: HttpMethod, apiPath: string, body?: unknown): ApiResponse {
      const args = ['api', '--include', '--method', method, '-H', 'Accept: application/vnd.github+json', '-H', 'X-GitHub-Api-Version: 2022-11-28'];
      const input = body === undefined ? undefined : JSON.stringify(body);
      if (input !== undefined) args.push('--input', '-');
      args.push(apiPath);
      const res = spawnSync('gh', args, { encoding: 'utf8', input, maxBuffer: 1 << 24 });
      if (res.error !== undefined) throw new Error(`Failed to execute gh CLI (${res.error.message}); install GitHub CLI and run gh auth login.`);
      const stdout = res.stdout ?? '';
      if (stdout.startsWith('HTTP/')) {
        const parsed = parseHttpResponse(stdout);
        if (parsed.status > 0) return parsed;
      }
      throw new Error(
        `gh api ${method} ${apiPath} failed (exit ${String(res.status ?? 1)}): ${(res.stderr || stdout || 'unknown error').trim()}. Check gh auth status.`,
      );
    },
  };
}
