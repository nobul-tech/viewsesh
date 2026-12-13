// Stub for RED-first TDD commit (REQ-BLD-043): replaced in GREEN commit.
import { createElement, type ReactElement } from 'react';
import type { BandDensity, BandEdge } from '../shared/ipc-contracts.ts';
import type { RenderValue } from './render-value.ts';

export const DEFAULT_BAND_FIELDS: readonly string[] = [];
export type BandConfig = Readonly<{ on: boolean; fields: readonly string[]; edge: BandEdge; density: BandDensity }>;
export const DEFAULT_BAND_CONFIG: BandConfig = { on: false, fields: [], edge: 'top', density: 'regular' };
export type VisibleRowSlice = Readonly<{
  locator: string;
  sourceFileName: string;
  sourceFileHash: string;
  sourcePath: string;
  transcriptId: string;
  fullyVisible: boolean;
  visibleByteStart?: number;
  visibleByteEnd?: number;
  hashMismatch?: boolean;
}>;
export type BandFrameState = Readonly<{
  commitId: number;
  bandCommitId: number;
  harness: string;
  nativeSessionId: string;
  sessionContentRoot: string;
  appVersion: string;
  buildHash: string;
  renderTimeUtc: string;
  visibleRows: readonly VisibleRowSlice[];
  updating?: boolean;
  hashMismatch?: Readonly<{ storedHash: string; recomputedHash: string }>;
}>;
export type BandFieldProvider = Readonly<{
  id: string;
  label: string;
  requiredInDefaultSet: boolean;
  defaultVisible: boolean;
  render: (state: BandFrameState) => RenderValue;
}>;
export const BUILTIN_BAND_PROVIDERS: ReadonlyMap<string, BandFieldProvider> = new Map();

export function registerRuntimeBandProvider(_provider: BandFieldProvider): never {
  return undefined as never;
}
export function formatBandLocatorRange(_state: BandFrameState): string {
  return '';
}
export type ScrollSyncState = Readonly<{ commitId: number; scrollOffsetPx: number; containerScrollTop: 0; containerScrollLeft: 0 }>;
export type ScrollSyncController = Readonly<{
  getState(): ScrollSyncState;
  handleWheel(deltaY: number): ScrollSyncState;
  handleTrackpad(deltaY: number): ScrollSyncState;
  handleKey(key: 'ArrowUp' | 'ArrowDown' | 'PageUp' | 'PageDown' | 'Home' | 'End'): ScrollSyncState;
  handleFocusOffset(targetTop: number): ScrollSyncState;
  handleScrollbarDrag(offsetPx: number): ScrollSyncState;
}>;
export function createScrollSyncController(
  _options: Readonly<{ totalHeight: number; viewportHeight: number; devicePixelRatio?: number; rowHeight?: number }>,
): ScrollSyncController {
  const s: ScrollSyncState = { commitId: -1, scrollOffsetPx: -1, containerScrollTop: 0, containerScrollLeft: 0 };
  return { getState: () => s, handleWheel: () => s, handleTrackpad: () => s, handleKey: () => s, handleFocusOffset: () => s, handleScrollbarDrag: () => s };
}
export function ProvenanceBand(_props: Readonly<{ config?: Partial<BandConfig>; state: BandFrameState }>): ReactElement | null {
  return createElement('aside', null, '');
}
