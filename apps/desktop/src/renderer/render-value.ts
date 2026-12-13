// Provenance-preserving RenderValue model, transformation registry, claims-discipline guard, and stored-byte decoder (REQ-UI-008, 024..029, 051, 053, 083, 088, 102..104).
import { CONTENT_RENDERER_TRANSFORMATIONS, isMarkedCodePoint, renderStringWithMarkers, TEXT_RENDERER_TRANSFORMATIONS } from '@viewsesh/core/render';
import { createElement, type ReactElement } from 'react';

const BRAND: unique symbol = Symbol('viewsesh.RenderValue');
const UTF8_FATAL = new TextDecoder('utf-8', { fatal: true });

export type FieldClass = 'computed' | 'writer-asserted' | 'observed' | 'operator-asserted';
export type RenderValue =
  | Readonly<{ [BRAND]: true; kind: 'field'; field: string; fieldClass: FieldClass; value: string }>
  | Readonly<{ [BRAND]: true; kind: 'computed'; name: string; fieldClass: 'computed'; value: string }>
  | Readonly<{ [BRAND]: true; kind: 'derived'; methodId: string; fieldClass: 'computed'; value: string }>;
export type DecodedRecordText = Readonly<{
  text: string;
  validUtf8: boolean;
  markedRuns: number;
  byteLength: number;
  appliedTransformations: readonly string[];
}>;

/** Band and gutter class-mark legend explaining writer-asserted values (REQ-UI-053). */
export const CLASS_MARK_LEGEND =
  'Class marks: [writer-asserted] values come from the transcript writer; [observed] from acquisition; [operator-asserted] from the operator; unmarked values are computed by viewsesh.';
/** Band label noting render time comes from the unverified local clock (REQ-UI-088). */
export const LOCAL_CLOCK_LABEL = 'local clock, unverified';
/** Forbidden integrity phrases banned by D7141-038 (REQ-UI-104, UI-6). */
export const FORBIDDEN_INTEGRITY_TERMS: readonly string[] = Object.freeze(['authentic', 'verified evidence', 'admissible', 'forensically sound']);
/** Documented derived-value method IDs from `docs/methodology.md` (REQ-UI-103). */
export const DOCUMENTED_METHOD_IDS: ReadonlySet<string> = new Set(
  'usage-last-of-group id sidecar-id path-id position markdown-export-v1 min-max-parsed-ts search-exact-v1 search-variants-v1 search-spelling-v1 search-near-spelling-v1 search-filter-v1 search-semantic-v1 search-more-like-this-v1 search-fusion-rrf-v1 search-collapse-v1'.split(
    ' ',
  ),
);
/** Single transformation registry exported by the text and content renderers (REQ-UI-028, 102, 103). */
export const RENDERER_TRANSFORMATION_REGISTRY = Object.freeze({
  text: Object.freeze([...TEXT_RENDERER_TRANSFORMATIONS]),
  content: Object.freeze([...CONTENT_RENDERER_TRANSFORMATIONS]),
  all: Object.freeze([...TEXT_RENDERER_TRANSFORMATIONS, ...CONTENT_RENDERER_TRANSFORMATIONS]),
});

/** Tests whether an unknown value is a branded `RenderValue` (REQ-UI-008). @pre `value` is any runtime value. @post Returns `true` iff `value` carries the internal brand. @undefinedBehaviour None. */
export const isRenderValue = (value: unknown): value is RenderValue => typeof value === 'object' && value !== null && BRAND in value;
/** Builds a field-accessor `RenderValue` with its RFC-0002 class and marked text (REQ-UI-008, 053). @pre `field` and `value` are strings. @post Returns a frozen branded `RenderValue`. @undefinedBehaviour None. */
export const fieldValue = (field: string, value: string, fieldClass: FieldClass): RenderValue =>
  Object.freeze({ [BRAND]: true as const, kind: 'field' as const, field, fieldClass, value: renderStringWithMarkers(value) });
/** Builds a computed-identifier `RenderValue` for hashes, roots, locators, and identities (REQ-UI-008). @pre `name` and `value` are strings. @post Returns a frozen computed `RenderValue`. @undefinedBehaviour None. */
export const computedValue = (name: string, value: string): RenderValue =>
  Object.freeze({ [BRAND]: true as const, kind: 'computed' as const, name, fieldClass: 'computed' as const, value: renderStringWithMarkers(value) });
/** Builds a derived `RenderValue` stamped with a methodology-documented method ID (REQ-UI-008, 083, 103). @pre `methodId` is in `DOCUMENTED_METHOD_IDS`. @post Returns a frozen derived `RenderValue`. @undefinedBehaviour Throws `RangeError` if `methodId` is undocumented. */
export function derived(methodId: string, value: string): RenderValue {
  if (!DOCUMENTED_METHOD_IDS.has(methodId))
    throw new RangeError(`REQ-UI-103: undocumented derived method ID "${methodId}". Action: add it to docs/methodology.md.`);
  return Object.freeze({ [BRAND]: true as const, kind: 'derived' as const, methodId, fieldClass: 'computed' as const, value: renderStringWithMarkers(value) });
}
/** Formats an integrity indicator strictly about bytes since ingest (REQ-UI-029, 104, D7141-038, UI-6). @pre `status` is `'match'` or `'mismatch'`. @post Returns claims-disciplined text. @undefinedBehaviour Missing `hashes` prints `unknown`. */
export const formatIntegrityIndicator = (status: 'match' | 'mismatch', hashes?: Readonly<{ storedHash: string; recomputedHash: string }>): string =>
  status === 'match'
    ? 'Stored bytes match the hash recorded at ingest.'
    : `Record hash mismatch since ingest: stored ${hashes?.storedHash ?? 'unknown'}, recomputed ${hashes?.recomputedHash ?? 'unknown'}.`;
/** Verifies text contains zero forbidden admissibility/forensic phrases (REQ-UI-104, D7141-038, UI-6). @pre `text` is a string. @post Returns cleanly when zero banned phrases appear. @undefinedBehaviour Throws `Error` naming the banned term. */
export function assertClaimsDiscipline(text: string): void {
  const low = text.toLowerCase();
  for (const term of FORBIDDEN_INTEGRITY_TERMS)
    if (low.includes(term))
      throw new Error(`REQ-UI-104 (D7141-038): forbidden integrity term "${term}". Action: reword strictly about bytes matching ingest hashes.`);
}

function decodeBytesLinear(bytes: Uint8Array, preserveEsc = false): { text: string; validUtf8: boolean; markedRuns: number; hasCp: boolean } {
  const [out, u, cont] = [[] as string[], (k: number) => (bytes[k] ?? 0) & 0x3f, (k: number) => k < bytes.length && ((bytes[k] ?? 0) & 0xc0) === 0x80];
  let [validUtf8, hasCp, runs, rk, rn, rs, re, i] = [true, false, 0, '', 0, 0, 0, 0];
  const flush = (): void => {
    if (!rn) return;
    out.push(rn === 1 ? `[${rk}]` : `[${rk} x${rn} bytes ${rs}..${re}]`);
    [runs, rk, rn] = [runs + 1, '', 0];
  };
  while (i < bytes.length) {
    const b0 = bytes[i] ?? 0;
    let [cp, len] = [-1, 1];
    if (b0 < 0x80) cp = b0;
    else if (b0 >= 0xc2 && b0 <= 0xdf && cont(i + 1)) [cp, len] = [((b0 & 0x1f) << 6) | u(i + 1), 2];
    else if (b0 >= 0xe0 && b0 <= 0xef && cont(i + 1) && cont(i + 2)) {
      const v = ((b0 & 0x0f) << 12) | (u(i + 1) << 6) | u(i + 2);
      if (v >= 0x800 && (v < 0xd800 || v > 0xdfff)) [cp, len] = [v, 3];
    } else if (b0 >= 0xf0 && b0 <= 0xf4 && cont(i + 1) && cont(i + 2) && cont(i + 3)) {
      const v = ((b0 & 0x07) << 18) | (u(i + 1) << 12) | (u(i + 2) << 6) | u(i + 3);
      if (v >= 0x10000 && v <= 0x10ffff) [cp, len] = [v, 4];
    }
    const step = cp < 0 ? 1 : len;
    const isCpMk = cp >= 0 && isMarkedCodePoint(cp) && !(preserveEsc && cp === 0x1b);
    if (isCpMk) hasCp = true;
    const mk = cp < 0 ? `0x${b0.toString(16).toUpperCase().padStart(2, '0')}` : isCpMk ? `U+${cp.toString(16).toUpperCase().padStart(4, '0')}` : null;
    if (mk !== null && rn > 0 && rk === mk) [rn, re] = [rn + 1, i + step];
    else {
      flush();
      if (mk !== null) [rk, rn, rs, re] = [mk, 1, i, i + step];
      else out.push(String.fromCodePoint(cp));
    }
    [validUtf8, i] = [validUtf8 && cp >= 0, i + step];
  }
  flush();
  return { text: out.join(''), validUtf8, markedRuns: runs, hasCp };
}

function markStringLinear(s: string, preserveEsc: boolean): { text: string; markedRuns: number; hasCp: boolean; hasInvalid: boolean } {
  const out: string[] = [];
  let [runs, hasCp, hasInvalid, rk, rn, rs, re, bp] = [0, false, false, '', 0, 0, 0, 0];
  const flush = (): void => {
    if (!rn) return;
    out.push(rn === 1 ? `[${rk}]` : `[${rk} x${rn} bytes ${rs}..${re}]`);
    [runs, rk, rn, rs, re] = [runs + 1, '', 0, 0, 0];
  };
  for (let i = 0; i < s.length; ) {
    const [cu, lo] = [s.charCodeAt(i), i + 1 < s.length ? s.charCodeAt(i + 1) : 0];
    const isPair = cu >= 0xd800 && cu <= 0xdbff && lo >= 0xdc00 && lo <= 0xdfff;
    const isUnpaired = !isPair && cu >= 0xd800 && cu <= 0xdfff;
    const [cp, step] = isPair ? [0x10000 + ((cu - 0xd800) << 10) + (lo - 0xdc00), 2] : [cu, 1];
    const blen = isPair ? 4 : cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : 3;
    const isCpMk = !isUnpaired && isMarkedCodePoint(cp) && !(preserveEsc && cp === 0x1b);
    const mk = isUnpaired || isCpMk ? `U+${cp.toString(16).toUpperCase().padStart(4, '0')}` : null;
    [hasInvalid, hasCp] = [hasInvalid || isUnpaired, hasCp || isCpMk];
    if (mk !== null && rn > 0 && rk === mk) [rn, re] = [rn + 1, bp + blen];
    else {
      flush();
      if (mk !== null) [rk, rn, rs, re] = [mk, 1, bp, bp + blen];
      else out.push(s.slice(i, i + step));
    }
    [i, bp] = [i + step, bp + blen];
  }
  flush();
  return { text: out.join(''), markedRuns: runs, hasCp, hasInvalid };
}

/** Decodes stored record bytes directly in linear time without emitting U+FFFD (REQ-UI-024, 026, 027, 051, 102). @pre `bytes` is a `Uint8Array`. @post Returns marked text, UTF-8 validity, run count, and applied transformation IDs in `TEXT_RENDERER_TRANSFORMATIONS`. @undefinedBehaviour Non-string JSON when `jsonUnescape` is true falls back to byte decoding. */
export function decodeRecordBytes(bytes: Uint8Array, options?: Readonly<{ jsonUnescape?: boolean; preserveEsc?: boolean }>): DecodedRecordText {
  const [preserveEsc, byteLength] = [options?.preserveEsc === true, bytes.byteLength];
  const base = decodeBytesLinear(bytes, preserveEsc);
  const mk = (text: string, validUtf8: boolean, markedRuns: number, tr: string[]): DecodedRecordText => {
    const appliedTransformations = Object.freeze(tr);
    return { text, validUtf8, markedRuns, byteLength, appliedTransformations };
  };
  if (!base.validUtf8) return mk(base.text, false, base.markedRuns, ['invalid-byte-marker', ...(base.hasCp ? ['code-point-marker'] : [])]);
  if (options?.jsonUnescape === true) {
    try {
      const parsed: unknown = JSON.parse(UTF8_FATAL.decode(bytes));
      if (typeof parsed === 'string') {
        const m = markStringLinear(parsed, preserveEsc);
        const tr = ['json-unescape', ...(m.hasInvalid ? ['invalid-byte-marker'] : []), ...(m.hasCp ? ['code-point-marker'] : [])];
        return mk(m.text, !m.hasInvalid, m.markedRuns, tr);
      }
    } catch {
      // Fall through to raw UTF-8 byte decoding when bytes are not a JSON string literal.
    }
  }
  return mk(base.text, true, base.markedRuns, base.hasCp ? ['code-point-marker'] : []);
}

/** Single React component rendering any `RenderValue` with derived-method and writer-asserted class marks (REQ-UI-008, 053). @pre `props.value` is a branded `RenderValue`. @post Returns a text-only `<span>` carrying provenance attributes and class/derived suffixes. @undefinedBehaviour None. */
export function RenderValueNode({ value, showClassMark = true }: Readonly<{ value: RenderValue; showClassMark?: boolean }>): ReactElement {
  const sfx = value.kind === 'derived' ? ` (derived: ${value.methodId})` : showClassMark && value.fieldClass === 'writer-asserted' ? ' [writer-asserted]' : '';
  const a1 = { className: 'vs-render-value', 'data-rv-kind': value.kind, 'data-field-class': value.fieldClass };
  return createElement('span', { ...a1, 'data-derived-method': value.kind === 'derived' ? value.methodId : undefined }, `${value.value}${sfx}`);
}
