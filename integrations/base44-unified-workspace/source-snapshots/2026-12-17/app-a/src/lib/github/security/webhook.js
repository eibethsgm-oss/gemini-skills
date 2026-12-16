function fromHex(hex) {
  if (!/^[a-f0-9]{64}$/i.test(hex)) return null;
  return Uint8Array.from(hex.match(/.{2}/g), (part) => Number.parseInt(part, 16));
}
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) mismatch |= a[i] ^ b[i];
  return mismatch === 0;
}
export async function verifyGitHubWebhookSignature(rawBody, signatureHeader, secret, cryptoImpl = globalThis.crypto) {
  if (typeof rawBody !== "string" || rawBody.length > 1_000_000) return false;
  if (typeof secret !== "string" || secret.length < 32) return false;
  if (typeof signatureHeader !== "string" || !signatureHeader.startsWith("sha256=")) return false;
  if (!cryptoImpl?.subtle) return false;
  const supplied = fromHex(signatureHeader.slice(7));
  if (!supplied) return false;
  const key = await cryptoImpl.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = new Uint8Array(await cryptoImpl.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody)));
  return constantTimeEqual(expected, supplied);
}
// The backing store must implement an atomic, durable claim operation. Never replace with a module-level Set.
export async function claimWebhookDelivery(deliveryId, durableStore) {
  if (typeof deliveryId !== "string" || !/^[a-f0-9-]{16,100}$/i.test(deliveryId)) throw new Error("Invalid GitHub delivery ID");
  if (typeof durableStore?.claim !== "function") throw new Error("Durable replay protection is required");
  if (!await durableStore.claim(deliveryId)) throw Object.assign(new Error("Webhook delivery has already been processed"), { code: "WEBHOOK_REPLAY" });
  return true;
}