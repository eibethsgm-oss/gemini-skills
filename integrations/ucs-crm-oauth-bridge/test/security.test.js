import test from 'node:test';
import assert from 'node:assert/strict';
import { signRequest, verifySignedRequest } from '../src/security.js';

const secret = 'test-only-secret';
const body = Buffer.from('{"task_id":"task-1"}');
const timestamp = String(Date.now());
const nonce = 'nonce-value-0123456789abcdef';
const base = { secret, timestamp, nonce, method: 'POST', path: '/internal/dispatch', rawBody: body };

function nonceStore() {
  const seen = new Set();
  return { async claim(value) { if (seen.has(value)) return false; seen.add(value); return true; } };
}

test('valid signed raw-body request is accepted once', async () => {
  const store = nonceStore();
  const signature = signRequest(base);
  const first = await verifySignedRequest({ ...base, signature, nonceStore: store });
  const second = await verifySignedRequest({ ...base, signature, nonceStore: store });
  assert.equal(first.ok, true);
  assert.equal(second.reason, 'replay_detected');
});

test('body tampering fails signature verification', async () => {
  const signature = signRequest(base);
  const result = await verifySignedRequest({ ...base, rawBody: Buffer.from('tampered'), signature, nonceStore: nonceStore() });
  assert.equal(result.reason, 'bad_signature');
});

test('stale timestamps are rejected before nonce claim', async () => {
  const result = await verifySignedRequest({ ...base, timestamp: '1', signature: 'a'.repeat(64), nonceStore: nonceStore() });
  assert.equal(result.reason, 'timestamp_out_of_window');
});
