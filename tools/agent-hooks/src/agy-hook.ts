// Shared Antigravity (`--via agy`) hook payload normalization, protojson output
// builders, and error sanitization (RFC-0005 REQ-HRN-273, 274, 039, 044).

export interface AgyToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface NormalizedAgyHookInput {
  harness: 'agy';
  event: string;
  sessionId: string;
  rootSessionId: string;
  cwd: string;
  model: string;
  toolCall: AgyToolCall | null;
  toolName: string;
  toolArgs: Record<string, unknown>;
  filePath: string;
  command: string;
  result: string;
  fullyIdle: boolean;
  continuationActive: boolean;
}

export interface AgyHookResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export function hasViaAgy(_argv: string[]): boolean {
  return false;
}

export function normalizeAgyInput(_stdin: string): NormalizedAgyHookInput {
  return {
    harness: 'agy',
    event: '',
    sessionId: '',
    rootSessionId: '',
    cwd: '',
    model: '',
    toolCall: null,
    toolName: '',
    toolArgs: {},
    filePath: '',
    command: '',
    result: '',
    fullyIdle: false,
    continuationActive: false,
  };
}

export function sanitizeErrorMessage(_err: unknown): string {
  return '';
}

export function agyAllow(): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}

export function agyDeny(_reason: string): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}

export function agyInternalErrorDeny(_hookName: string, _err: unknown): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}

export function agySessionInject(_systemMessage: string): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}

export function agyPostOverwrite(_originalResult: string, _addition: string): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}

export function agyStopContinue(_reason: string): AgyHookResult {
  return { exitCode: 1, stdout: '', stderr: '' };
}
