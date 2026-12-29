// Four-status docs/features.json schema validator (RFC-0040 REQ-GOV-053, RFC-0008 REQ-BLD-049).

import { isPlaceholderText } from './decisions.ts';
import { hasDisallowedCodePoint, type RfcStatus } from './frontmatter.ts';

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

const FILE_PATH = 'docs/features.json';
const OWNER = 'Feature owner';
const VALID_STATUSES: ReadonlySet<string> = new Set<FeatureStatus>(['passing', 'failing', 'superseded', 'retired']);
const ISSUE_REF_RE = /(?<![A-Za-z0-9_])#\d+\b/;
const DECISION_ID_RE = /\bD[0-9a-f]{4}-\d{3}\b/g;
const SAFE_FEATURE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

function safeFeatureIdLabel(rawId: string, fallback: string): string {
  return !hasDisallowedCodePoint(rawId) && SAFE_FEATURE_ID_RE.test(rawId) ? rawId : fallback;
}

function isStringArray(value: unknown, requireNonEmptyItems: boolean): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && (!requireNonEmptyItems || item.trim() !== ''));
}

/** Validates docs/features.json entries against the closed four-status schema (RFC-0040 REQ-GOV-053). */
export function validateFeaturesSchema(rawFeatures: readonly unknown[], ctx?: FeatureSchemaContext): FeaturesSchemaResult {
  const diagnostics: FeatureSchemaDiagnostic[] = [];
  const entries: FeatureEntry[] = [];
  const entryMap = new Map<string, FeatureEntry>();
  const seenIds = new Set<string>();

  const addDiag = (req: 'REQ-GOV-053' | 'REQ-BLD-049', message: string, fix: string, featureId?: string, field?: string): void => {
    const diag: FeatureSchemaDiagnostic = { req, path: FILE_PATH, message, owner: OWNER, fix };
    if (featureId !== undefined) diag.featureId = featureId;
    if (field !== undefined) diag.field = field;
    diagnostics.push(diag);
  };

  for (let i = 0; i < rawFeatures.length; i += 1) {
    const raw = rawFeatures[i];
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      addDiag(
        'REQ-BLD-049',
        `Feature at index ${i} must be a JSON object.`,
        `Replace index ${i} in ${FILE_PATH} with a valid feature object and rerun npm run features:check.`,
      );
      continue;
    }

    const obj = raw as Record<string, unknown>;
    const rawId = obj.id;
    const id = typeof rawId === 'string' && rawId.trim() !== '' ? rawId.trim() : undefined;
    if (id === undefined) {
      addDiag(
        'REQ-BLD-049',
        `Feature at index ${i} is missing a non-empty string "id".`,
        `Add a unique "id" to feature index ${i} in ${FILE_PATH} and rerun npm run features:check.`,
        undefined,
        'id',
      );
      continue;
    }

    const idSafe = !hasDisallowedCodePoint(id) && SAFE_FEATURE_ID_RE.test(id);
    const displayId = idSafe ? id : `feature[${i}]`;
    let structuralValid = idSafe;

    if (!idSafe) {
      addDiag(
        'REQ-BLD-049',
        `Feature at index ${i} has an invalid "id" containing disallowed characters, whitespace, paths, or email-like text.`,
        `Replace "id" on feature index ${i} in ${FILE_PATH} with a clean identifier (letters, digits, '.', '_', '-') and rerun npm run features:check.`,
        displayId,
        'id',
      );
    }

    if (seenIds.has(id)) {
      addDiag(
        'REQ-BLD-049',
        `Duplicate feature ID ${displayId}.`,
        `Remove or rename duplicate feature ${displayId} in ${FILE_PATH} and rerun npm run features:check.`,
        displayId,
        'id',
      );
      continue;
    }
    seenIds.add(id);

    if (!isStringArray(obj.requirements, true)) {
      structuralValid = false;
      addDiag(
        'REQ-BLD-049',
        `Feature ${displayId} "requirements" must be an array of non-empty requirement ID strings.`,
        `Fix "requirements" on ${displayId} in ${FILE_PATH} and rerun npm run features:check.`,
        displayId,
        'requirements',
      );
    }

    if (!isStringArray(obj.tests, false)) {
      structuralValid = false;
      addDiag(
        'REQ-BLD-049',
        `Feature ${displayId} "tests" must be an array of strings.`,
        `Fix "tests" on ${displayId} in ${FILE_PATH} and rerun npm run features:check.`,
        displayId,
        'tests',
      );
    }

    if (obj.title !== undefined && typeof obj.title !== 'string') {
      structuralValid = false;
      addDiag(
        'REQ-BLD-049',
        `Feature ${displayId} "title" must be a string when present.`,
        `Fix "title" on ${displayId} in ${FILE_PATH} and rerun npm run features:check.`,
        displayId,
        'title',
      );
    }

    if (obj.note !== undefined && typeof obj.note !== 'string') {
      structuralValid = false;
      addDiag(
        'REQ-BLD-049',
        `Feature ${displayId} "note" must be a string when present.`,
        `Fix "note" on ${displayId} in ${FILE_PATH} and rerun npm run features:check.`,
        displayId,
        'note',
      );
    }

    if (typeof obj.status !== 'string' || !VALID_STATUSES.has(obj.status)) {
      addDiag(
        'REQ-GOV-053',
        `Feature ${displayId} has invalid status; allowed values are "passing", "failing", "superseded", or "retired".`,
        `Set "status" on ${displayId} in ${FILE_PATH} to one of passing, failing, superseded, or retired and rerun npm run features:check.`,
        displayId,
        'status',
      );
      continue;
    }

    const status = obj.status as FeatureStatus;

    if (status !== 'superseded' && obj.supersededBy !== undefined) {
      addDiag(
        'REQ-GOV-053',
        `Feature ${displayId} sets "supersededBy" while status is "${status}" (permitted only on status "superseded").`,
        `Remove "supersededBy" from ${displayId} in ${FILE_PATH} or set status to "superseded" and rerun npm run features:check.`,
        displayId,
        'supersededBy',
      );
    }

    if (status !== 'retired' && obj.retiredReason !== undefined) {
      addDiag(
        'REQ-GOV-053',
        `Feature ${displayId} sets "retiredReason" while status is "${status}" (permitted only on status "retired").`,
        `Remove "retiredReason" from ${displayId} in ${FILE_PATH} or set status to "retired" and rerun npm run features:check.`,
        displayId,
        'retiredReason',
      );
    }

    if (!structuralValid) continue;

    const entry: FeatureEntry = {
      id,
      requirements: obj.requirements as string[],
      status,
      tests: obj.tests as string[],
    };
    if (typeof obj.title === 'string') entry.title = obj.title;
    if (typeof obj.note === 'string') entry.note = obj.note;
    if (status === 'superseded' && isStringArray(obj.supersededBy, true)) entry.supersededBy = obj.supersededBy;
    if (status === 'retired' && typeof obj.retiredReason === 'string') entry.retiredReason = obj.retiredReason;

    entries.push(entry);
    entryMap.set(id, entry);

    // Check raw field types for status-required fields immediately
    if (status === 'superseded') {
      if (!isStringArray(obj.supersededBy, true) || obj.supersededBy.length === 0) {
        addDiag(
          'REQ-GOV-053',
          `Superseded feature ${id} requires a non-empty "supersededBy" array of feature IDs.`,
          `Set "supersededBy" on ${id} in ${FILE_PATH} to one or more active replacement feature IDs and rerun npm run features:check.`,
          id,
          'supersededBy',
        );
      }
    }

    if (status === 'retired') {
      if (typeof obj.retiredReason !== 'string' || isPlaceholderText(obj.retiredReason)) {
        addDiag(
          'REQ-GOV-053',
          `Retired feature ${id} requires a non-placeholder "retiredReason" citing an adopted D<sid4>-<nnn> decision.`,
          `Set "retiredReason" on ${id} in ${FILE_PATH} (>= 10 non-whitespace chars citing an active D* ID) and rerun npm run features:check.`,
          id,
          'retiredReason',
        );
      } else {
        const nonWsLen = obj.retiredReason.replace(/\s+/g, '').length;
        if (nonWsLen < 10) {
          addDiag(
            'REQ-GOV-053',
            `Retired feature ${id} "retiredReason" has ${nonWsLen} non-whitespace characters (minimum 10).`,
            `Expand "retiredReason" on ${id} in ${FILE_PATH} to at least 10 non-whitespace characters citing an active D* ID and rerun npm run features:check.`,
            id,
            'retiredReason',
          );
        }
        const citedDecisions = [...obj.retiredReason.matchAll(DECISION_ID_RE)].map((m) => m[0]);
        if (citedDecisions.length === 0) {
          addDiag(
            'REQ-GOV-053',
            `Retired feature ${id} "retiredReason" must cite an adopted D<sid4>-<nnn> decision.`,
            `Include the governing active D<sid4>-<nnn> decision ID in "retiredReason" on ${id} in ${FILE_PATH} and rerun npm run features:check.`,
            id,
            'retiredReason',
          );
        } else if (ctx?.decisions !== undefined) {
          const hasActiveDecision = citedDecisions.some((decId) => ctx.decisions?.get(decId)?.active === true);
          if (!hasActiveDecision) {
            addDiag(
              'REQ-GOV-053',
              `Retired feature ${id} "retiredReason" cites no active adopted decision (${citedDecisions.join(', ')}).`,
              `Cite an active adopted D<sid4>-<nnn> decision in "retiredReason" on ${id} in ${FILE_PATH} and rerun npm run features:check.`,
              id,
              'retiredReason',
            );
          }
        }
      }
    }
  }

  const isAcceptedOrImplementedActive = (reqId: string): boolean => {
    const meta = ctx?.requirements?.get(reqId);
    return meta !== undefined && !meta.superseded && (meta.rfcStatus === 'Accepted' || meta.rfcStatus === 'Implemented');
  };

  const isActiveReq = (reqId: string): boolean => {
    const meta = ctx?.requirements?.get(reqId);
    return meta !== undefined && !meta.superseded && meta.rfcStatus !== 'Rejected' && meta.rfcStatus !== 'Superseded';
  };

  // Cross-feature and context-dependent checks
  for (const entry of entries) {
    if (entry.status === 'failing' && ctx?.requirements !== undefined) {
      const hasAcceptedActive = entry.requirements.some((reqId) => isAcceptedOrImplementedActive(reqId));
      if (hasAcceptedActive && (entry.note === undefined || !ISSUE_REF_RE.test(entry.note))) {
        addDiag(
          'REQ-GOV-053',
          `Failing feature ${entry.id} lists active Accepted/Implemented requirements without a #<n> tracking issue in "note".`,
          `Add a #<n> GitHub issue reference to "note" on ${entry.id} in ${FILE_PATH} and rerun npm run features:check.`,
          entry.id,
          'note',
        );
      }
    }

    if (entry.status === 'retired' && ctx?.requirements !== undefined) {
      const activeReqs = entry.requirements.filter((reqId) => isActiveReq(reqId));
      if (activeReqs.length > 0) {
        addDiag(
          'REQ-GOV-053',
          `Retired feature ${entry.id} still lists active requirement(s): ${activeReqs.join(', ')}.`,
          `Move or supersede active requirements (${activeReqs.join(', ')}) before marking ${entry.id} retired in ${FILE_PATH} and rerun npm run features:check.`,
          entry.id,
          'requirements',
        );
      }
    }

    if (entry.status === 'superseded' && entry.supersededBy !== undefined && entry.supersededBy.length > 0) {
      const terminalActiveReqs = new Set<string>();
      let chainOk = true;

      const walk = (targetId: string, pathStack: Set<string>): void => {
        if (targetId === entry.id && pathStack.size === 1) {
          chainOk = false;
          addDiag(
            'REQ-GOV-053',
            `Superseded feature ${entry.id} cannot list itself in "supersededBy".`,
            `Point "supersededBy" on ${entry.id} in ${FILE_PATH} to a distinct active replacement feature and rerun npm run features:check.`,
            entry.id,
            'supersededBy',
          );
          return;
        }
        if (pathStack.has(targetId)) {
          chainOk = false;
          addDiag(
            'REQ-GOV-053',
            `Superseded feature ${entry.id} participates in a "supersededBy" cycle through ${targetId}.`,
            `Break the "supersededBy" cycle involving ${entry.id} in ${FILE_PATH} so it terminates at an active feature and rerun npm run features:check.`,
            entry.id,
            'supersededBy',
          );
          return;
        }
        const target = entryMap.get(targetId);
        if (target === undefined) {
          chainOk = false;
          const safeTarget = safeFeatureIdLabel(targetId, '<invalid-id>');
          addDiag(
            'REQ-GOV-053',
            `Superseded feature ${entry.id} references missing replacement feature ${safeTarget}.`,
            `Replace missing target ${safeTarget} in "supersededBy" on ${entry.id} in ${FILE_PATH} with an existing active feature and rerun npm run features:check.`,
            entry.id,
            'supersededBy',
          );
          return;
        }
        if (target.status === 'passing' || target.status === 'failing') {
          for (const r of target.requirements) terminalActiveReqs.add(r);
          return;
        }
        if (target.status === 'retired') {
          chainOk = false;
          addDiag(
            'REQ-GOV-053',
            `Superseded feature ${entry.id} "supersededBy" chain terminates at retired feature ${target.id} instead of an active passing/failing feature.`,
            `Point "supersededBy" on ${entry.id} in ${FILE_PATH} to an active passing/failing feature (or mark ${entry.id} retired) and rerun npm run features:check.`,
            entry.id,
            'supersededBy',
          );
          return;
        }
        // target.status === 'superseded'
        if (target.supersededBy === undefined || target.supersededBy.length === 0) {
          chainOk = false;
          addDiag(
            'REQ-GOV-053',
            `Superseded feature ${entry.id} "supersededBy" chain hits incomplete superseded feature ${target.id}.`,
            `Ensure every "supersededBy" chain from ${entry.id} terminates at an active passing/failing feature in ${FILE_PATH} and rerun npm run features:check.`,
            entry.id,
            'supersededBy',
          );
          return;
        }
        pathStack.add(target.id);
        for (const nextId of target.supersededBy) walk(nextId, pathStack);
        pathStack.delete(target.id);
      };

      const stack = new Set<string>([entry.id]);
      for (const targetId of entry.supersededBy) walk(targetId, stack);

      if (chainOk && ctx?.requirements !== undefined) {
        const unreplaced = entry.requirements.filter((reqId) => isActiveReq(reqId) && !terminalActiveReqs.has(reqId));
        if (unreplaced.length > 0) {
          addDiag(
            'REQ-GOV-053',
            `Superseded feature ${entry.id} has unreplaced active requirement(s): ${unreplaced.join(', ')}.`,
            `Ensure active replacement feature(s) for ${entry.id} cover ${unreplaced.join(', ')} in ${FILE_PATH} and rerun npm run features:check.`,
            entry.id,
            'requirements',
          );
        }
      }
    }
  }

  return { ok: diagnostics.length === 0, entries, diagnostics };
}
