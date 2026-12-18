import { verifySignedRequest } from './security.js';
import { claimInboundEvent } from './durable-outbox.js';
import { validateDispatchEvent } from './dispatch.js';

export async function receiveDispatch({ store, secret, timestamp, nonce, method, path, rawBody, signature, nowMs = Date.now(), maxSkewMs = 300_000, expectedTarget = 'ucs_app_b', authorize }) {
  const verification = await verifySignedRequest({
    secret, timestamp, nonce, method, path, rawBody, signature, nowMs, maxSkewMs,
    nonceStore: { claim: (value, expiry) => store.claimNonce({ nonce: value, expiresAt: new Date(expiry).toISOString() }) }
  });
  if (!verification.ok) return { accepted: false, status: 401, reason: verification.reason };
  let event;
  try { event = JSON.parse(rawBody.toString('utf8')); validateDispatchEvent(event); }
  catch { return { accepted: false, status: 400, reason: 'invalid_event' }; }
  if (event.target_system !== expectedTarget) return { accepted: false, status: 403, reason: 'wrong_target' };
  if (typeof authorize !== 'function' || !(await authorize(event))) return { accepted: false, status: 403, reason: 'not_authorized' };
  try {
    const receipt = await claimInboundEvent(store, { eventId: event.event_id, payloadSha256: verification.bodySha256, taskId: event.task_id });
    return { accepted: true, duplicate: receipt.kind === 'duplicate', status: receipt.kind === 'duplicate' ? 200 : 202, event };
  } catch (error) {
    if (error.code === 'REPLAY_PAYLOAD_CONFLICT') return { accepted: false, status: 409, reason: error.code };
    throw error;
  }
}
