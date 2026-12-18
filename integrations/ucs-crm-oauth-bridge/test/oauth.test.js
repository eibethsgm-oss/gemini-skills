import test from 'node:test';
import assert from 'node:assert/strict';
import { createPkceMaterial, issueOAuthTransaction, consumeOAuthTransaction } from '../src/oauth.js';

test('PKCE uses S256 and independent high-entropy state', () => {
  const first = createPkceMaterial();
  const second = createPkceMaterial();
  assert.equal(first.challengeMethod, 'S256');
  assert.notEqual(first.state, second.state);
  assert.notEqual(first.verifier, second.verifier);
});

test('OAuth state is consumed once and expires', async () => {
  const records = new Map();
  const store = {
    async put(key, value) { records.set(key, value); },
    async consume(key) { const value = records.get(key); records.delete(key); return value; }
  };
  const tx = await issueOAuthTransaction({ store, nowMs: 1000, ttlMs: 500 });
  assert.equal((await consumeOAuthTransaction({ store, state: tx.state, nowMs: 1100 })).ok, true);
  assert.equal((await consumeOAuthTransaction({ store, state: tx.state, nowMs: 1100 })).reason, 'state_not_found_or_replayed');
  const expired = await issueOAuthTransaction({ store, nowMs: 1000, ttlMs: 5 });
  assert.equal((await consumeOAuthTransaction({ store, state: expired.state, nowMs: 2000 })).reason, 'state_expired');
});
