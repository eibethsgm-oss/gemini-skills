export const OWNER_ID = 'IB-OWNER-001';
export const OWNER_BRAND = 'iBethSGM';

const READ_ACTIONS = new Set(['get', 'list', 'search', 'inspect', 'status', 'read']);

export function isReadAction(action) {
  return READ_ACTIONS.has(action);
}

export async function authorizeAction({
  actor,
  action,
  resource,
  approval,
  approvalVerifier,
  now = Date.now()
}) {
  if (typeof action !== 'string' || !action || typeof resource !== 'string' || !resource) {
    return { allowed: false, reason: 'invalid-action-or-resource' };
  }

  if (isReadAction(action)) {
    return { allowed: true, reason: 'read-only' };
  }

  if (!actor || actor.ownerId !== OWNER_ID || !approval || !approvalVerifier ||
      typeof approvalVerifier.verify !== 'function' ||
      typeof approvalVerifier.consume !== 'function') {
    return { allowed: false, reason: 'owner-approval-required' };
  }

  let verified;
  try {
    verified = await approvalVerifier.verify(approval);
  } catch {
    return { allowed: false, reason: 'approval-verification-failed' };
  }

  if (!verified || verified.verified !== true ||
      verified.ownerId !== OWNER_ID ||
      verified.action !== action ||
      verified.resource !== resource ||
      typeof verified.approvalId !== 'string' || !verified.approvalId ||
      typeof verified.nonce !== 'string' || !verified.nonce ||
      !Number.isFinite(verified.expiresAt) || verified.expiresAt <= now) {
    return { allowed: false, reason: 'approval-scope-or-validity-mismatch' };
  }

  let consumed = false;
  try {
    consumed = await approvalVerifier.consume({
      approvalId: verified.approvalId,
      nonce: verified.nonce,
      ownerId: OWNER_ID,
      action,
      resource
    });
  } catch {
    consumed = false;
  }

  if (consumed !== true) {
    return { allowed: false, reason: 'approval-replayed-or-not-consumable' };
  }

  return {
    allowed: true,
    reason: 'owner-approved',
    approvalId: verified.approvalId
  };
}
