// Shared PR-body parser (RFC-0016 REQ-DLV-001, 002, 010, 011, 012; D65ce-020).
// RED stub from mission 65ce-12-2-1: the exported API of mission 65ce-12-2's
// shared contract, section 4, with neutral bodies, so each requirement test in
// tools/ci/test/pr-body.test.ts fails by AssertionError. The GREEN step
// replaces every body.

export const REQUIRED_SECTIONS = ['Summary', 'Test changes', 'Review after', 'Evidence', 'Doc review', 'Compliance review'] as const;
export type SectionName = (typeof REQUIRED_SECTIONS)[number];
export type NearMiss = { section: SectionName; line: string };
export type ParsedPrBody = {
  sections: Map<SectionName, string[]>; // untrimmed lines after normalization; key present iff an exact heading occurs
  depends: string[]; // Depends on: values in body order
  sessions: string[]; // Agent-Session: values in body order
  nearMisses: NearMiss[]; // every near match in body order (whether or not the section exists)
};
export type SectionContentDefect = { section: SectionName; defect: string };

export function stripHtmlComments(_text: string): string {
  return '';
}

export function parsePrBody(_body: string): ParsedPrBody {
  return { sections: new Map(), depends: [], sessions: [], nearMisses: [] };
}

export function exactSectionHeading(_line: string): SectionName | undefined {
  return undefined;
}

export function nearMatchMessage(_miss: NearMiss): string {
  return '';
}

export function missingSectionMessage(_parsed: ParsedPrBody, _name: SectionName): string {
  return '';
}

export function sectionContentDefects(_parsed: ParsedPrBody): SectionContentDefect[] {
  return [];
}

export const BODY_FILE_OPTIONS: { readonly 'body-file': { readonly type: 'string' }; readonly 'pr-body-file': { readonly type: 'string' } } = {
  'body-file': { type: 'string' },
  'pr-body-file': { type: 'string' },
};

export function bodyFileFromArgs(_values: Record<string, unknown>): string | undefined {
  return undefined;
}
