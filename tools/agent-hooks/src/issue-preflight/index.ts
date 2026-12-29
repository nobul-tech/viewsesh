// Barrel exports for the pure TypeScript RFC-0042 issue-preflight core
// (`REQ-HOK-600` to `REQ-HOK-609`).

export { MAX_BODY_FILE_BYTES, type ReadValidatedBodyFileResult, readValidatedBodyFile, redactBodyFilePath } from './body-file.ts';
export {
  DEFAULT_LINT_TIMEOUT_MS,
  evaluateIssuePreflight,
  formatWireResponse,
  type IssuePreflightDecision,
  type IssuePreflightInput,
  type IssuePreflightOptions,
  MAX_STDIN_BYTES,
  runIssuePreflightAdapter,
} from './core.ts';
export { type FlagValidationResult, validateCreateFlags, validateEditFlags } from './flags.ts';
export {
  appendComplianceLog,
  type IssuePreflightLogRecord,
  LOG_RETENTION_DAYS,
  MAX_LOG_DIR_BYTES,
  MAX_LOG_FILE_BYTES,
  resolveLogDir,
} from './log.ts';
export {
  MAX_COMMAND_BYTES,
  normalizeRepoSpec,
  type ParsedGhShellResult,
  parseGhIssueShellCommand,
  type ShellSegment,
  type ShellToken,
  TARGET_REPO,
  type TokenizedCommand,
  tokenizeShellCommand,
} from './parse.ts';
export {
  findDisallowedRawCharCode,
  type IssuePreflightHarness,
  type IssuePreflightOperation,
  type IssuePreflightSurface,
  MAX_COMBINED_OUTPUT_BYTES,
  MAX_CURSOR_USER_MESSAGE_BYTES,
  MAX_WIRE_PAYLOAD_BYTES,
  type PreEmissionCheckInput,
  type PreEmissionValidationResult,
  type ReachEvidenceRecord,
  staticFailOpenWire,
  stripDisallowedStep1Chars,
  validatePreEmission,
  validateReachEvidence,
  type WireResponse,
} from './pre-emission.ts';
