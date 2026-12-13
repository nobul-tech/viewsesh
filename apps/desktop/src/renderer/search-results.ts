// Search result view model and its one replaceable presentation component, with no score in either (RFC-0011 REQ-UI-240 to 242; RFC-0012 REQ-SRC-010, 017, 018, 031, 153, 154, 337, 338, 339, 343).
import type { SearchSnippet } from '@viewsesh/core/search-query';
import { createElement as el, type ReactElement, type ReactNode } from 'react';
import { decodeRecordBytes } from './render-value.ts';
import { STRINGS } from './strings.ts';

export type SearchOrder = 'relevance' | 'newest-first' | 'most-recently-added';
export type SearchLegStateView = Readonly<{
  leg: 'keyword' | 'semantic';
  methodIds: readonly string[];
  state: 'complete' | 'pending' | 'unavailable' | 'stopped';
  reason?: string;
}>;
export type SearchResultView = Readonly<{
  recordRef: Readonly<{ session: string; version: string; recordId: string; rowHash: string; locator: string }>;
  harness: string;
  nativeSessionId: string | null;
  kind: string;
  role: string;
  time: Readonly<{ raw: string | null; parsedInstant: string | null; precision?: string | null; timeSource?: string | null; zoneSource?: string | null }>;
  group?: 'exact' | 'other';
  place: number;
  labels: readonly string[];
  snippet: SearchSnippet;
}>;
export type SearchResultModelView = Readonly<{
  schemaVersion: 1;
  requestId: string;
  order: SearchOrder;
  totalResults: number;
  offset: number;
  limit: number;
  legs: readonly SearchLegStateView[];
  results: readonly SearchResultView[];
}>;
export type SearchResultsPresentationProps = Readonly<{
  model: SearchResultModelView;
  completed?: SearchResultModelView | null;
  previous?: SearchResultModelView | null;
  onShowCompleted?: () => void;
  onBack?: () => void;
}>;
type PresentationComponent = (p: SearchResultsPresentationProps) => ReactElement;

const ENCODER = new TextEncoder();
/** Transcript-derived text with visible control, bidi and invalid-byte markers (REQ-UI-026, 027). @pre Any string. @post Marked text. @undefinedBehaviour None. */
const marked = (s: string): string => decodeRecordBytes(ENCODER.encode(s)).text;
/** Method IDs of the legs that ran, complete or stopped at their bound (REQ-SRC-017, 018). @pre A result model. @post Comma-separated IDs. @undefinedBehaviour None. */
const ranMethods = (m: SearchResultModelView): string => m.legs.flatMap((l) => (l.state === 'complete' || l.state === 'stopped' ? l.methodIds : [])).join(', ');
const spaced = (parts: readonly ReactNode[]): ReactNode[] => parts.flatMap((p, i) => (i === 0 ? [p] : [' ', p]));

/** Keeps a late result model only when it answers the active search (REQ-SRC-343). @pre `active` is the shown model. @post `incoming` when its request ID equals `active`'s, else `null`. @undefinedBehaviour None. */
export function selectApplicableLateModel(active: SearchResultModelView, incoming: SearchResultModelView | null | undefined): SearchResultModelView | null {
  return incoming && incoming.requestId === active.requestId ? incoming : null;
}

/** One result as an option: its place ("7."), REQ-SRC-010's fields, one text label per method and the snippet in a `lang=""` element (REQ-UI-241, REQ-SRC-153). @pre A result. @post A `role="option"` item holding no score. @undefinedBehaviour None. */
function resultItem(r: SearchResultView): ReactElement {
  const { text, truncatedStart, truncatedEnd } = r.snippet;
  return el(
    'li',
    { key: `${r.place}:${r.recordRef.rowHash}`, role: 'option', 'aria-selected': false, className: 'vs-result' },
    ...spaced([
      el('span', { key: 'p', className: 'vs-result-place' }, `${r.place}.`),
      el('span', { key: 'h', className: 'vs-result-harness' }, r.harness),
      r.nativeSessionId === null
        ? el('span', { key: 's', className: 'vs-result-session' }, STRINGS.search.noSession)
        : el('span', { key: 's', className: 'vs-result-session', lang: '' }, marked(r.nativeSessionId)),
      el('span', { key: 'l', className: 'vs-result-locator' }, r.recordRef.locator),
      el('span', { key: 'k', className: 'vs-result-kind' }, r.kind),
      el('span', { key: 'r', className: 'vs-result-role' }, r.role),
      el('span', { key: 't', className: 'vs-result-time', lang: '' }, marked(r.time.raw ?? '')),
      // REQ-SRC-010, 338: the time's precision, time source and zone source beside the raw time.
      ...[r.time.precision, r.time.timeSource, r.time.zoneSource].flatMap((v, i) =>
        v ? [el('span', { key: `t${i}`, className: 'vs-result-time-field' }, v)] : [],
      ),
      ...r.labels.map((id) => el('span', { key: `m:${id}`, className: 'vs-method-label' }, id)),
      el('span', { key: 'x', className: 'vs-snippet' }, truncatedStart ? '…' : null, el('span', { lang: '' }, marked(text)), truncatedEnd ? '…' : null),
    ]),
  );
}

/** A labelled group headed by its name, for relevance order (REQ-UI-242). @pre Non-empty results. @post A `role="group"` item named by its `h3`. @undefinedBehaviour None. */
const groupItem = (name: string, results: readonly SearchResultView[]): ReactElement =>
  el('li', { key: name, role: 'group', 'aria-label': name }, el('h3', null, name), el('ul', { role: 'presentation' }, results.map(resultItem)));

/** v0.1's layout: status line, late-results and Back buttons, one list box in model order (REQ-UI-240 to 242, REQ-SRC-017, 018, 154). @pre A result model. @post Markup with no score. @undefinedBehaviour None. */
export function DefaultSearchResultsPresentation(props: SearchResultsPresentationProps): ReactElement {
  const { model, completed, previous, onShowCompleted, onBack } = props;
  const methods = ranMethods(model);
  const exact = model.results.filter((r) => r.group === 'exact');
  const other = model.results.filter((r) => r.group !== 'exact');
  const items =
    model.order === 'relevance'
      ? [exact.length > 0 ? groupItem(STRINGS.search.exact, exact) : null, other.length > 0 ? groupItem(STRINGS.search.other, other) : null]
      : model.results.map(resultItem);
  return el(
    'div',
    { className: 'vs-search-results' },
    previous ? el('button', { type: 'button', onClick: () => onBack?.() }, STRINGS.actions.back) : null,
    el('p', { role: 'status' }, model.totalResults > 0 ? STRINGS.search.count(model.totalResults, methods) : STRINGS.search.noMatch(methods)),
    completed ? el('button', { type: 'button', onClick: () => onShowCompleted?.() }, STRINGS.search.lateReady) : null,
    el('ul', { role: 'listbox', 'aria-label': STRINGS.search.results, className: 'vs-search-list' }, ...items),
  );
}

/** Renders the result models only through one presentation component, the v0.1 layout unless another is given (REQ-UI-240). @pre Presentation props. @post Exactly `Presentation`'s output for the same props. @undefinedBehaviour None. */
export function SearchResultsView(props: SearchResultsPresentationProps & Readonly<{ Presentation?: PresentationComponent }>): ReactElement {
  const { Presentation = DefaultSearchResultsPresentation, ...rest } = props;
  return el(Presentation, rest);
}
