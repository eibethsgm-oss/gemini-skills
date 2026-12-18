const ALLOWED_AUDIT_FIELDS = new Set(["operation", "endpoint", "http_status", "error_code", "result_count", "page_count"]);

export function sanitizeAuditMetadata(metadata = {}) {
  const safe = {};
  for (const [key, value] of Object.entries(metadata ?? {})) {
    if (!ALLOWED_AUDIT_FIELDS.has(key)) continue;
    if (typeof value === "string") safe[key] = value.slice(0, 160);
    else if (typeof value === "number" && Number.isFinite(value)) safe[key] = value;
  }
  return safe;
}