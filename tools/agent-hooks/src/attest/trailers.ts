// Git trailer parsing for the attest tool (RFC-0007, "Squash merges").
//
// Stub committed with its failing tests (AGENTS.md "Process for every
// task", step 2): it holds the API the tests call and no logic, so the
// tests fail by assertion (RFC-0008 REQ-BLD-043). The implementation
// replaces the body.

/** One trailer line: its key and value as written, and the whole line. */
export type Trailer = { key: string; value: string; line: string };

/**
 * The trailers of a commit message, read from its last paragraph only, as
 * git reads them; the subject line never holds trailers.
 */
export function parseTrailers(message: string): Trailer[] {
  void message;
  return [];
}
