// Decision log parser, placeholder detector, and unified linear O(n) sentence counter (RFC-0040 REQ-GOV-051, REQ-GOV-070; D1062-005).
// Commit 1 typed stub; implementation lands in Commit 2.

export type DecisionRow = {
  id: string;
  decision: string;
  date: string;
  by: string;
  source: string;
  rationale: string;
  supersededBy: string;
  line: number;
  rowIndex: number;
};

export type DecisionDiagnostic = {
  file: string;
  line: number;
  otherLine?: number;
  rowId: string;
  code: string;
  message: string;
  owner: string;
  fix: string;
};

export type DecisionsResult = {
  rows: DecisionRow[];
  diagnostics: DecisionDiagnostic[];
  ok: boolean;
};

export function isPlaceholderText(_text: string): boolean {
  return false;
}

export function countSentences(_text: string): number {
  return 0;
}

export function parseDecisions(_content: string, _file = 'docs/decisions.md'): DecisionsResult {
  return { rows: [], diagnostics: [], ok: false };
}
