import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const HEX_256 = /^[a-f0-9]{64}$/i;

export function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function signRequest({ secret, timestamp, nonce, method, path, rawBody }) {
  if (!secret || !timestamp || !nonce || !method || !path || !Buffer.isBuffer(rawBody)) {
    throw new TypeError('Missing or invalid signing input');
  }
  const bodyHash = sha256Hex(rawBody);
  const canonical = `${timestamp}\n${nonce}\n${method.toUpperCase()}\n${path}\n${bodyHash}`;
  return createHmac('sha256', secret).update(canonical).digest('hex');
}

export async function verifySignedRequest({
  secret, timestamp, nonce, method, path, rawBody, signature,
  nowMs = Date.now(), maxSkewMs = 5 * 60_000, nonceStore
}) {
  if (!secret || !nonceStore || !Buffer.isBuffer(rawBody) || !HEX_256.test(signature ?? '')) {
    return { ok: false, reason: 'invalid_input' };
  }
  const ts = Number(timestamp);
  if (!Number.isSafeInteger(ts) || Math.abs(nowMs - ts) > maxSkewMs) {
    return { ok: false, reason: 'timestamp_out_of_window' };
  }
  if (typeof nonce !== 'string' || nonce.length < 16 || nonce.length > 128) {
    return { ok: false, reason: 'invalid_nonce' };
  }
  const expected = Buffer.from(signRequest({ secret, timestamp: String(ts), nonce, method, path, rawBody }), 'hex');
  const actual = Buffer.from(signature, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return { ok: false, reason: 'bad_signature' };
  }
  // claim() must be an atomic insert-if-absent with a TTL in the durable implementation.
  const claimed = await nonceStore.claim(nonce, ts + maxSkewMs);
  if (!claimed) return { ok: false, reason: 'replay_detected' };
  return { ok: true, bodySha256: sha256Hex(rawBody) };
}
