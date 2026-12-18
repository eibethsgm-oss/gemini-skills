const ALLOWED_TYPES = new Set(['company', 'contact', 'deal']);

export function normalizeCompanyPreview(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const domain = typeof input?.domain === 'string' ? input.domain.trim().toLowerCase() : '';
  const website = typeof input?.website === 'string' ? input.website.trim() : '';
  if (!name || name.length > 200) throw new TypeError('Company name is required and must be <= 200 characters');
  if (domain && !/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
    throw new TypeError('Company domain is invalid');
  }
  if (website && !/^https:\/\//i.test(website)) throw new TypeError('Website must use HTTPS');
  return { name, domain: domain || undefined, website: website || undefined };
}

/**
 * Produces a review-only plan. It intentionally has no HubSpot client and cannot write.
 * Contacts and deals remain blocked until legal/commercial facts and Owner approval exist.
 */
export function buildCrmWritePlan({ entityType, input, existingRecord, ownerApproval = false, evidence = [] }) {
  if (!ALLOWED_TYPES.has(entityType)) return { status: 'blocked', reason: 'unsupported_entity_type' };
  if (!Array.isArray(evidence) || evidence.some((item) => typeof item !== 'string')) {
    return { status: 'blocked', reason: 'invalid_evidence_reference' };
  }
  if (entityType === 'contact' || entityType === 'deal') {
    return {
      status: 'held',
      reason: 'legal_and_commercial_verification_required',
      required: ['verified_legal_counterparty', 'authorized_contact', 'opportunity_scope', 'commercial_terms', 'currency', 'forecast_basis', 'owner_approval']
    };
  }
  if (!existingRecord) {
    return { status: 'held', reason: 'company_create_requires_duplicate_review_and_owner_approval' };
  }
  const normalized = normalizeCompanyPreview(input);
  const currentDomain = String(existingRecord.domain ?? '').toLowerCase();
  const changes = {};
  if (existingRecord.name !== normalized.name) changes.name = { from: existingRecord.name ?? null, to: normalized.name };
  if (normalized.domain && currentDomain !== normalized.domain) changes.domain = { from: existingRecord.domain ?? null, to: normalized.domain };
  if (normalized.website && existingRecord.website !== normalized.website) changes.website = { from: existingRecord.website ?? null, to: normalized.website };
  if (Object.keys(changes).length === 0) return { status: 'no_change', entityType, recordId: String(existingRecord.id) };
  if (!ownerApproval) return { status: 'held', reason: 'owner_approval_required', entityType, recordId: String(existingRecord.id), changes };
  return { status: 'review_ready', mode: 'preview_only', entityType, recordId: String(existingRecord.id), changes, evidence };
}
