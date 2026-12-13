// Stub for RED-first TDD commit (REQ-BLD-043): replaced in GREEN commit.
import { createElement, type ReactElement } from 'react';
import type { ContentAst, ContentRenderKind, ToolCallFields } from './content-ast.ts';

export const RENDERER_ALLOWLIST_TAGS: ReadonlySet<string> = new Set();
export const RENDERER_ALLOWED_ATTRS: ReadonlySet<string> = new Set();

export type ContentRendererProps = Readonly<{
  bytes: Uint8Array;
  kind?: ContentRenderKind;
  mode?: 'formatted' | 'raw';
  tabWidth?: number;
  jsonUnescape?: boolean;
  toolCall?: ToolCallFields;
  hiddenBytes?: number;
  hiddenLines?: number;
  viewportColumns?: number;
  codeScrollCol?: number;
  windowedReason?: string;
}>;

export function renderContentAst(_ast: ContentAst, _options?: Readonly<{ viewportColumns?: number; codeScrollCol?: number }>): readonly ReactElement[] {
  return [];
}
export function ContentRenderer(_props: ContentRendererProps): ReactElement {
  return createElement('span', null, '');
}
