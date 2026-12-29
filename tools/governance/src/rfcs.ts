// RFC file-level and cross-RFC frontmatter validation (RFC-0040 REQ-GOV-060, REQ-GOV-062).
// Commit 1 typed stub; implementation lands in Commit 2.

import type { FrontmatterDiagnostic, ParsedFrontmatter } from './frontmatter.ts';
import type { ReqDef } from './trace.ts';

export type RfcFileResult =
  | {
      ok: true;
      file: string;
      title: string;
      frontmatter: ParsedFrontmatter;
      reqs: ReqDef[];
      openQuestions: number;
      warnings: FrontmatterDiagnostic[];
    }
  | {
      ok: false;
      file: string;
      diagnostics: FrontmatterDiagnostic[];
      warnings: FrontmatterDiagnostic[];
    };

export type CrossRfcInput = {
  file: string;
  filenameRfc?: string;
  frontmatter: ParsedFrontmatter;
  warnings?: FrontmatterDiagnostic[];
};

export type CrossRfcDiagnostic = {
  file: string;
  rfc: string;
  targetRfc?: string;
  code: string;
  severity: 'error' | 'warning';
  message: string;
  owner: string;
  fix: string;
};

export type CrossRfcValidationResult = {
  ok: boolean;
  diagnostics: CrossRfcDiagnostic[];
  warnings: CrossRfcDiagnostic[];
};

export function validateRfcFile(_input: string | Buffer, file: string): RfcFileResult {
  return { ok: false, file, diagnostics: [], warnings: [] };
}

export function validateCrossRfcs(_rfcs: readonly CrossRfcInput[]): CrossRfcValidationResult {
  return { ok: false, diagnostics: [], warnings: [] };
}
