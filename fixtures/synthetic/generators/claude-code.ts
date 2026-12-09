// Claude Code and JSON Lines router fixtures (RFC-0003; research 7141-1
// section 9.1). Each module under claude-code/ owns its cases:
//   records.ts  record types and their order (tree, metadata, eras)
//   bytes.ts    the API request log and byte-level damage
//   layouts.ts  directory layouts, copies and identity
//   router.ts   JSON Lines router cases (RFC-0003 REQ-ING-004)

import type { CaseSpec } from './lib/case.ts';
import { cases as bytes } from './claude-code/bytes.ts';
import { cases as layouts } from './claude-code/layouts.ts';
import { cases as records } from './claude-code/records.ts';
import { cases as router } from './claude-code/router.ts';

export const cases: CaseSpec[] = [...records, ...bytes, ...layouts, ...router];
