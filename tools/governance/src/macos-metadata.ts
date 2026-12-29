// Canonical macOS metadata predicate for repository tools (RFC-0008 REQ-BLD-235, RFC-0040 REQ-GOV-070; D65ce-036).

/** The `.gitignore` patterns of the metadata files (REQ-BLD-180). */
export const MACOS_METADATA_PATTERNS = ['.DS_Store', '._*'] as const;

/**
 * True when the last segment of `name`, split on `/` and `\`, is
 * `.DS_Store` or starts with `._`.
 */
export function isMacosMetadata(name: string): boolean {
  const base = name.slice(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
  return base === '.DS_Store' || base.startsWith('._');
}
