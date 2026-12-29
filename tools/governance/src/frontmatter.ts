// Strict inline RFC YAML frontmatter parser and disallowed code-point helpers (RFC-0040 REQ-GOV-060, REQ-GOV-061).
// Commit 1 typed stub; implementation lands in Commit 2.

export type RfcStatus = 'Proposed' | 'Accepted' | 'Implemented' | 'Rejected' | 'Superseded';
export type RfcTarget = 'v0.0' | 'v0.1' | 'v0.2';

export type FrontmatterDiagnostic = {
  file: string;
  line: number;
  column: number;
  key?: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
  owner: string;
  fix: string;
};

export type ParsedFrontmatter = {
  rfc: string;
  status: RfcStatus;
  accepted_date?: string;
  accepted_by?: string;
  created: string;
  version: string;
  target: string[];
  description: string;
  authors: string[];
  requires: string[];
  supersedes: string[];
  superseded_by: string[];
  raw: Map<string, string | string[]>;
  keyLines: Map<string, number>;
  endLine: number;
  bodyStartOffset: number;
  newline: '\n' | '\r\n';
};

export type FrontmatterParseOptions = {
  file?: string;
  filenameRfc?: string;
};

export type FrontmatterParseResult =
  | { ok: true; frontmatter: ParsedFrontmatter; warnings: FrontmatterDiagnostic[] }
  | { ok: false; diagnostics: FrontmatterDiagnostic[] };

export function findDisallowedCodePoint(_text: string): { index: number; codePoint: number; hex: string } | undefined {
  return undefined;
}

export function hasDisallowedCodePoint(_text: string): boolean {
  return false;
}

export function stripDisallowedCodePoints(text: string): string {
  return text;
}

export function parseFrontmatter(_input: string | Buffer, _options?: FrontmatterParseOptions): FrontmatterParseResult {
  return { ok: false, diagnostics: [] };
}
