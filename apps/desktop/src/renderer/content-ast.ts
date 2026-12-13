// Stub for RED-first TDD commit (REQ-BLD-043): replaced in GREEN commit.
export const MAX_MARKDOWN_NESTING_DEPTH = 0;
export const DEFAULT_TAB_WIDTH = 0;
export const ALLOWED_SGR_PARAMS: ReadonlySet<number> = new Set();
export const SGR_TOKEN_CLASSES: Readonly<Record<number, string>> = {};

export type ContentRenderKind = 'message' | 'tool-call' | 'tool-result' | 'command-output' | 'unparsed' | 'other';
export type TableAlign = 'left' | 'center' | 'right' | null;
export type SgrSegment = Readonly<{ text: string; classes: readonly string[] }>;
export type InlineNode =
  | Readonly<{ kind: 'text'; text: string }>
  | Readonly<{ kind: 'em' | 'strong' | 'del'; children: readonly InlineNode[] }>
  | Readonly<{ kind: 'code'; text: string }>
  | Readonly<{ kind: 'br' }>
  | Readonly<{ kind: 'link-inert'; isImage: boolean; label: string; target: string }>;
export type BlockNode =
  | Readonly<{ kind: 'p'; children: readonly InlineNode[] }>
  | Readonly<{ kind: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: readonly InlineNode[] }>
  | Readonly<{ kind: 'blockquote'; children: readonly BlockNode[] }>
  | Readonly<{ kind: 'list'; ordered: boolean; items: readonly Readonly<{ marker: string; children: readonly InlineNode[] }>[] }>
  | Readonly<{ kind: 'code-block'; info?: string; text: string; tabWidth: number; reason?: string; sgrSegments?: readonly SgrSegment[] }>
  | Readonly<{ kind: 'hr' }>
  | Readonly<{ kind: 'table'; align: readonly TableAlign[]; head: readonly (readonly InlineNode[])[]; rows: readonly (readonly (readonly InlineNode[])[])[] }>;
export type SourceRange = Readonly<{ start: number; end: number; kind: 'text' | 'syntax' }>;
export type ContentAst = Readonly<{
  blocks: readonly BlockNode[];
  transformations: readonly string[];
  maxDepthExceeded: boolean;
  sourceMap: readonly SourceRange[];
}>;
export type ToolCallFields = Readonly<{
  toolName?: string;
  argumentsJson?: string;
  commandLine?: string;
  resultText?: string;
  rawJson?: string;
  callLinkMethod?: string;
  callId?: string;
}>;
export type CodeBlockMetrics = Readonly<{ lineCount: number; maxColumns: number; lineColumns: readonly number[] }>;

export function isWideCodePoint(_cp: number): boolean {
  return false;
}
export function computeCodeBlockColumns(_text: string, _tabWidth?: number): CodeBlockMetrics {
  return { lineCount: 0, maxColumns: 0, lineColumns: [] };
}
export function parseCommandOutputSgr(_raw: string): Readonly<{ segments: readonly SgrSegment[]; appliedSgr: boolean; hasMarkers: boolean }> {
  return { segments: [], appliedSgr: false, hasMarkers: false };
}
export function formatPreservingJson(_raw: string): Readonly<{ formatted: string; valid: boolean; appliedIndent: boolean }> {
  return { formatted: '', valid: false, appliedIndent: false };
}
export function parseContentAst(
  _text: string,
  _options?: Readonly<{ kind?: ContentRenderKind; tabWidth?: number; toolCall?: ToolCallFields; rawMode?: boolean; windowedReason?: string }>,
): ContentAst {
  return { blocks: [], transformations: [], maxDepthExceeded: false, sourceMap: [] };
}
