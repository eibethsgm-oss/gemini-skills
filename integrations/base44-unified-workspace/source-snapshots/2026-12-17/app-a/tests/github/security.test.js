import test from "node:test";
import assert from "node:assert/strict";
import { assertAdmin, assertAllowedRepository } from "../../src/lib/github/security/authorization.js";
import { sanitizeAuditMetadata } from "../../src/lib/github/security/audit.js";
import { verifyGitHubWebhookSignature, claimWebhookDelivery } from "../../src/lib/github/security/webhook.js";
import { webcrypto } from "node:crypto";

test("authorization requires admin and repository allowlist", () => {
  assert.equal(assertAdmin({ id: "1", role: "admin" }).role, "admin");
  assert.throws(() => assertAdmin({ id: "2", role: "user" }), (error) => error.status === 403);
  assert.equal(assertAllowedRepository("eibethsgm-oss", "gemini-skills").fullName, "eibethsgm-oss/gemini-skills");
  assert.throws(() => assertAllowedRepository("attacker", "repo"), (error) => error.code === "REPOSITORY_NOT_ALLOWED");
});

test("audit metadata allowlists fields and excludes secrets", () => {
  assert.deepEqual(sanitizeAuditMetadata({ operation: "list_pull_requests", http_status: 200, access_token: "secret", Authorization: "Bearer secret", prompt: "sensitive" }), { operation: "list_pull_requests", http_status: 200 });
});

test("webhook verifier validates HMAC SHA-256", async () => {
  const secret = "s".repeat(40);
  const body = '{"action":"opened"}';
  const key = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = new Uint8Array(await webcrypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  const hex = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  assert.equal(await verifyGitHubWebhookSignature(body, `sha256=${hex}`, secret, webcrypto), true);
  assert.equal(await verifyGitHubWebhookSignature(body, `sha256=${hex}`, "wrong", webcrypto), false);
});

test("webhook replay protection requires durable atomic claim", async () => {
  await assert.rejects(claimWebhookDelivery("12345678-1234-1234-1234-123456789012", new Set()), /Durable replay protection/);
  const seen = new Set();
  const store = { async claim(id) { if (seen.has(id)) return false; seen.add(id); return true; } };
  assert.equal(await claimWebhookDelivery("12345678-1234-1234-1234-123456789012", store), true);
  await assert.rejects(claimWebhookDelivery("12345678-1234-1234-1234-123456789012", store), (error) => error.code === "WEBHOOK_REPLAY");
});