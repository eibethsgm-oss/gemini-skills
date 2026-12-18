import { createHash, randomBytes } from 'node:crypto';

const b64url = (buffer) => buffer.toString('base64url');

export function createPkceMaterial() {
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  const state = b64url(randomBytes(32));
  const nonce = b64url(randomBytes(32));
  return { verifier, challenge, state, nonce, challengeMethod: 'S256' };
}

export async function issueOAuthTransaction({ store, nowMs = Date.now(), ttlMs = 5 * 60_000 }) {
  if (!store || typeof store.put !== 'function') throw new TypeError('A server-side transaction store is required');
  const material = createPkceMaterial();
  await store.put(material.state, {
    verifier: material.verifier,
    nonce: material.nonce,
    expiresAt: nowMs + ttlMs,
    consumed: false
  }, ttlMs);
  return {
    state: material.state,
    nonce: material.nonce,
    codeChallenge: material.challenge,
    codeChallengeMethod: material.challengeMethod
  };
}

export async function consumeOAuthTransaction({ store, state, nowMs = Date.now() }) {
  if (!store || typeof store.consume !== 'function' || typeof state !== 'string') {
    return { ok: false, reason: 'invalid_state' };
  }
  // consume() must atomically get-and-delete to enforce one-time use across workers.
  const record = await store.consume(state);
  if (!record) return { ok: false, reason: 'state_not_found_or_replayed' };
  if (record.expiresAt < nowMs) return { ok: false, reason: 'state_expired' };
  return { ok: true, verifier: record.verifier, nonce: record.nonce };
}
