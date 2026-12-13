// Stand-in summaries of the bundled documents, shown in an in-app region; the renderer's only HTML assignment (RFC-0001 REQ-UI-111, 112, REQ-SEC-011; ruling 6, decision 717a-D).
import { createElement as el, type ReactElement, useEffect, useId, useRef } from 'react';
import { STRINGS } from './strings.ts';

export type BundledDocId = 'methodology' | 'preserving-agent-sessions';
export type BundledDocRecord = Readonly<{ id: BundledDocId; title: string; appUrl: string; html: string; standIn: true }>;

const doc = (id: BundledDocId, title: string, html: string): BundledDocRecord =>
  Object.freeze({ id, title, appUrl: `app://viewsesh/docs/${id}.html`, html, standIn: true as const });

/** The closed registry of bundled documents: static, attribute-free HTML from `h1 h2 p ul li strong em code` only (REQ-SEC-011). */
export const BUNDLED_DOCUMENTS: Readonly<Record<BundledDocId, BundledDocRecord>> = Object.freeze({
  methodology: doc(
    'methodology',
    STRINGS.docs.methodology,
    '<h1>Methodology</h1><p><strong>Stand-in summary.</strong> The full document ships in a later version.</p>' +
      '<ul><li>viewsesh stores the exact bytes it read and can rebuild every source file byte for byte, checked by a <code>SHA-256</code> match.</li>' +
      '<li>Ingest reads sources and creates, deletes and changes nothing in them.</li>' +
      '<li>Every displayed record names its source file, its locator and its record hash.</li>' +
      '<li>A check, offline, shows whether the stored bytes have changed since ingest, against hashes kept outside the library.</li></ul>',
  ),
  'preserving-agent-sessions': doc(
    'preserving-agent-sessions',
    STRINGS.docs.preserving,
    '<h1>Preserving agent sessions</h1><p><strong>Stand-in summary.</strong> The full document ships in a later version.</p>' +
      '<p>Some agent harnesses delete local transcripts on their own. Claude Code deletes them after 30 days by default through its <code>cleanupPeriodDays</code> setting.</p>' +
      '<h2>Keeping them</h2><ul><li>Change the harness retention setting yourself.</li><li>Add the sessions to a viewsesh library before the harness deletes them.</li></ul>' +
      '<p>viewsesh reads and changes no harness setting.</p>',
  ),
});

/** Looks up a bundled document (REQ-UI-111). @pre None. @post The registry record for `id`. @undefinedBehaviour Throws `Error` for any id outside the registry. */
export function getBundledDocument(id: string): BundledDocRecord {
  if (!Object.hasOwn(BUNDLED_DOCUMENTS, id))
    throw new Error('REQ-SEC-011: unknown bundled document id. Action: open methodology or preserving-agent-sessions.');
  return BUNDLED_DOCUMENTS[id as BundledDocId];
}

/** Puts a bundled document's static HTML into a container, the renderer's single HTML sink (REQ-SEC-011). @pre `container` is an empty element. @post Its content is the registry HTML of `id`. @undefinedBehaviour Throws before assigning for an unknown id. */
export function mountBundledDocHtml(container: { innerHTML: string }, id: string): BundledDocRecord {
  const record = getBundledDocument(id);
  container.innerHTML = record.html;
  return record;
}

/** A bundled document in an in-app region with Back, never a link, window or navigation (REQ-UI-111, 112, 206). @pre `docId` names a registry entry. @post Renders the title, Back, the stand-in label and an empty body filled after mount. @undefinedBehaviour None. */
export function BundledDocumentView(props: Readonly<{ docId: BundledDocId; onBack: () => void }>): ReactElement {
  const titleId = useId();
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (body.current) mountBundledDocHtml(body.current, props.docId);
  }, [props.docId]);
  const record = getBundledDocument(props.docId);
  return el(
    'section',
    { role: 'region', 'aria-labelledby': titleId },
    el('h2', { id: titleId }, record.title),
    el('button', { type: 'button', onClick: props.onBack }, STRINGS.actions.back),
    el('p', null, STRINGS.docs.standIn),
    el('div', { ref: body, className: 'vs-doc-body', 'data-app-url': record.appUrl }),
  );
}
