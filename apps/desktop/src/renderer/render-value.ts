// Stub for RED-first TDD commit (REQ-BLD-043): replaced in GREEN commit.
import { createElement, type ReactElement } from 'react';

export type FieldClass = 'computed' | 'writer-asserted' | 'observed' | 'operator-asserted';
declare const RENDER_VALUE_BRAND: unique symbol;
export type RenderValue = Readonly<{
  [RENDER_VALUE_BRAND]: true;
  kind: 'field' | 'computed' | 'derived';
  fieldClass: FieldClass;
  value: string;
  field?: string;
  name?: string;
  methodId?: string;
}>;
export type DecodedRecordText = Readonly<{
  text: string;
  validUtf8: boolean;
  markedRuns: number;
  byteLength: number;
  appliedTransformations: readonly string[];
}>;

export const CLASS_MARK_LEGEND = '';
export const LOCAL_CLOCK_LABEL = '';
export const FORBIDDEN_INTEGRITY_TERMS = [] as readonly string[];
export const DOCUMENTED_METHOD_IDS: ReadonlySet<string> = new Set();
export const RENDERER_TRANSFORMATION_REGISTRY = { text: [] as readonly string[], content: [] as readonly string[], all: [] as readonly string[] };

export function isRenderValue(_value: unknown): _value is RenderValue {
  return false;
}
export function fieldValue(_field: string, _value: string, _fieldClass: FieldClass): RenderValue {
  return { kind: 'field', fieldClass: 'computed', value: '' } as unknown as RenderValue;
}
export function computedValue(_name: string, _value: string): RenderValue {
  return { kind: 'computed', fieldClass: 'computed', value: '' } as unknown as RenderValue;
}
export function derived(_methodId: string, _value: string): RenderValue {
  return { kind: 'derived', fieldClass: 'computed', value: '' } as unknown as RenderValue;
}
export function formatIntegrityIndicator(_status: 'match' | 'mismatch', _hashes?: Readonly<{ storedHash: string; recomputedHash: string }>): string {
  return '';
}
export function assertClaimsDiscipline(_text: string): void {}
export function decodeRecordBytes(_bytes: Uint8Array, _options?: Readonly<{ jsonUnescape?: boolean; preserveEsc?: boolean }>): DecodedRecordText {
  return { text: '', validUtf8: true, markedRuns: 0, byteLength: 0, appliedTransformations: [] };
}
export function RenderValueNode(_props: Readonly<{ value: RenderValue; showClassMark?: boolean }>): ReactElement {
  return createElement('span', null, '');
}
