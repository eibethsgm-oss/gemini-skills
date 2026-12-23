import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeAction, OWNER_ID } from '../src/governance.js';

const now = 1_800_000_000_000;
const approval = { opaque: 'signed-approval-envelope' };
function verifier(overrides = {}) {
  return {
    verify: async () => ({
      verified: true,
      ownerId: OWNER_ID,
      action: 'push',
      resource: 'eibethsgm-oss/gemini-skills:feature/ibrainmis',
      approvalId: 'approval-001',
      nonce: 'nonce-001',
      expiresAt: now + 60_000,
      ...overrides
    }),
    consume: async () => true
  };
}

test('write authorization requires a verified Owner approval with exact scope', async () => {
  const result = await authorizeAction({
    actor: { ownerId: OWNER_ID }, action: 'push',
    resource: 'eibethsgm-oss/gemini-skills:feature/ibrainmis',
    approval, approvalVerifier: verifier(), now
  });
  assert.equal(result.allowed, true);
  assert.equal(result.reason, 'owner-approved');
});

test('wrong owner, action, resource and expired approval are denied', async () => {
  for (const fields of [
    { ownerId: 'OTHER' },
    { action: 'deploy' },
    { resource: 'another/repository:main' },
    { expiresAt: now }
  ]) {
    const result = await authorizeAction({
      actor: { ownerId: OWNER_ID }, action: 'push',
      resource: 'eibethsgm-oss/gemini-skills:feature/ibrainmis',
      approval, approvalVerifier: verifier(fields), now
    });
    assert.equal(result.allowed, false);
  }
});

test('approval replay is denied when the trusted verifier cannot consume the nonce', async () => {
  const replayed = verifier();
  replayed.consume = async () => false;
  const result = await authorizeAction({
    actor: { ownerId: OWNER_ID }, action: 'push',
    resource: 'eibethsgm-oss/gemini-skills:feature/ibrainmis',
    approval, approvalVerifier: replayed, now
  });
  assert.equal(result.allowed, false);
  assert.equal(result.reason, 'approval-replayed-or-not-consumable');
});

test('unreadable or invalid approval verification fails closed', async () => {
  const bad = { verify: async () => { throw new Error('bad signature'); }, consume: async () => true };
  const result = await authorizeAction({
    actor: { ownerId: OWNER_ID }, action: 'rollback',
    resource: 'repo/feature', approval, approvalVerifier: bad, now
  });
  assert.equal(result.allowed, false);
});
