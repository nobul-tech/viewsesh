// Four-status docs/features.json schema validator (RFC-0040 REQ-GOV-053).
// Commit 1 typed stub; implementation lands in Commit 2.

import type { RfcStatus } from './frontmatter.ts';

export type FeatureStatus = 'passing' | 'failing' | 'superseded' | 'retired';

export type FeatureEntry = {
  id: string;
  title?: string;
  requirements: string[];
  status: FeatureStatus;
  tests: string[];
  note?: string;
  supersededBy?: string[];
  retiredReason?: string;
};

export type FeatureSchemaDiagnostic = {
  req: 'REQ-GOV-053' | 'REQ-BLD-049';
  featureId?: string;
  field?: string;
  path: string;
  message: string;
  owner: string;
  fix: string;
};

export type FeatureSchemaContext = {
  requirements?: ReadonlyMap<string, { rfcStatus: RfcStatus; superseded: boolean }>;
  decisions?: ReadonlyMap<string, { active: boolean }>;
};

export type FeaturesSchemaResult = {
  ok: boolean;
  entries: FeatureEntry[];
  diagnostics: FeatureSchemaDiagnostic[];
};

export function validateFeaturesSchema(_rawFeatures: readonly unknown[], _ctx?: FeatureSchemaContext): FeaturesSchemaResult {
  return { ok: false, entries: [], diagnostics: [] };
}
