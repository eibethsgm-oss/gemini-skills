import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(here, '../../../projects/universal-coding-system/schemas/ucs-sync-event-v1.schema.json');

test('UCS Sync Event v1 schema is valid JSON and declares a closed contract', async () => {
  const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.title, 'UCS Sync Event v1');
  assert.equal(schema.type, 'object');
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.schema_version.const, '1.0.0');
  assert.deepEqual(schema.required, [
    'schema_version', 'event_id', 'event_type', 'task_id', 'correlation_id',
    'idempotency_key', 'source_system', 'target_system', 'occurred_at', 'actor',
    'requested_operation', 'capability_scope', 'payload_sha256', 'approval_reference',
    'payload'
  ]);
});

test('UCS Sync Event v1 schema requires replay, approval and integrity identifiers', async () => {
  const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  for (const key of ['event_id', 'task_id', 'correlation_id', 'idempotency_key',
    'payload_sha256', 'approval_reference']) {
    assert.ok(schema.required.includes(key), `missing required field: ${key}`);
  }
  assert.match(schema.properties.payload_sha256.pattern, /^\^\[a-f0-9\]/);
  assert.equal(schema.properties.actor.additionalProperties, false);
});
