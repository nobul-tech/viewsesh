/** Verbatim RFC-0002 REQ-PRV-027 attestation statement (RED stub). */
export const EXPORT_ATTESTATION_STATEMENT = '';
/** Canonical Markdown export method identifier (RED stub). */
export const MARKDOWN_EXPORT_METHOD = '';
/** Content renderer version identifier (RED stub). */
export const CONTENT_RENDERER_VERSION = '';
/** Closed fence language allow-list (RED stub). */
export const MARKDOWN_ALLOWED_LANGUAGES: ReadonlySet<string> = new Set();
/** Text renderer transformation registry IDs (RED stub). */
export const TEXT_RENDERER_TRANSFORMATIONS: readonly string[] = [];
/** Content renderer transformation registry IDs (RED stub). */
export const CONTENT_RENDERER_TRANSFORMATIONS: readonly string[] = [];
/** Allow-listed HTML elements (RED stub). */
export const HTML_ALLOWLIST_TAGS: ReadonlySet<string> = new Set();
/** Decoded raw bytes result (RED stub). */
export type RenderedBytesResult = Readonly<{ text: string; validUtf8: boolean; markedRuns: number }>;

/** Tests REQ-UI-026 code point (RED stub).
 * @pre `cp` is an integer.
 * @post Returns boolean.
 * @undefinedBehaviour None. */
export const isMarkedCodePoint = (_cp: number): boolean => false;
/** Decodes raw bytes with markers (RED stub).
 * @pre `bytes` is a Uint8Array.
 * @post Returns decoded result.
 * @undefinedBehaviour None. */
export const renderBytesWithMarkers = (_bytes: Uint8Array): RenderedBytesResult => ({ text: '', validUtf8: true, markedRuns: 0 });
/** Replaces REQ-UI-026 code points (RED stub).
 * @pre `text` is a string.
 * @post Returns marked text.
 * @undefinedBehaviour None. */
export const renderStringWithMarkers = (text: string): string => text;
/** Serializes JSON escaping hostile chars (RED stub).
 * @pre `value` is JSON-serializable.
 * @post Returns escaped JSON.
 * @undefinedBehaviour None. */
export const escapeExportJson = (_value: unknown): string => '<';
/** Escapes HTML text (RED stub).
 * @pre `text` is a string.
 * @post Returns escaped HTML.
 * @undefinedBehaviour None. */
export const escapeHtml = (text: string): string => text;
/** Formats padded code span (RED stub).
 * @pre `value` is a string.
 * @post Returns code span.
 * @undefinedBehaviour None. */
export const formatCodeSpan = (value: string): string => value;
/** Formats fenced block (RED stub).
 * @pre `value` is a string.
 * @post Returns fenced block.
 * @undefinedBehaviour None. */
export const formatFencedBlock = (value: string, _rawInfo?: string, _tabWidth?: number): string => value;
/** Escapes Markdown text (RED stub).
 * @pre `text` is a string.
 * @post Returns escaped Markdown.
 * @undefinedBehaviour None. */
export const escapeMarkdownText = (text: string): string => text;
/** Renders Markdown quote (RED stub).
 * @pre `text` is a string.
 * @post Returns block-quoted Markdown.
 * @undefinedBehaviour None. */
export const renderContentToMarkdownQuote = (text: string, _o?: { readonly kind?: string; readonly tabWidth?: number }): string => text;
/** Renders safe HTML (RED stub).
 * @pre `text` is a string.
 * @post Returns safe HTML.
 * @undefinedBehaviour None. */
export const renderContentToSafeHtml = (text: string, _o?: { readonly kind?: string; readonly tabWidth?: number }): string => text;
