import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCrmWritePlan, normalizeCompanyPreview } from '../src/crm-policy.js';

test('contacts and deals remain held without exposing a write path', () => {
  for (const entityType of ['contact', 'deal']) {
    const plan = buildCrmWritePlan({ entityType, input: {}, ownerApproval: true });
    assert.equal(plan.status, 'held');
    assert.equal(plan.reason, 'legal_and_commercial_verification_required');
  }
});

test('existing company change is preview-only and requires owner approval', () => {
  const existingRecord = { id: 123, name: 'Serpstat', domain: 'serpstat.com', website: 'https://serpstat.com' };
  const input = { name: 'Serpstat', domain: 'serpstat.com', website: 'https://www.serpstat.com' };
  const held = buildCrmWritePlan({ entityType: 'company', input, existingRecord });
  assert.equal(held.status, 'held');
  assert.equal(held.reason, 'owner_approval_required');
  const approved = buildCrmWritePlan({ entityType: 'company', input, existingRecord, ownerApproval: true, evidence: ['audit://company-check'] });
  assert.equal(approved.status, 'review_ready');
  assert.equal(approved.mode, 'preview_only');
  assert.equal(approved.recordId, '123');
});

test('company input rejects non-HTTPS websites and malformed domains', () => {
  assert.throws(() => normalizeCompanyPreview({ name: 'Example', website: 'http://example.com' }));
  assert.throws(() => normalizeCompanyPreview({ name: 'Example', domain: 'bad_domain' }));
});
