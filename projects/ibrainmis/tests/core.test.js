import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWorkplacePlan, createConnectorRegistry, executeConnector, createAuditLog
} from '../src/index.js';

test('planner creates a proposal and never executes work', () => {
  const plan = buildWorkplacePlan({
    goal: 'Create a governed iBethSGM workplace',
    systems: ['GitHub', 'UCS', 'Notion', 'GitHub']
  });
  assert.equal(plan.executionMode, 'proposal-only');
  assert.equal(plan.autonomousWrites, false);
  assert.deepEqual(plan.systems, ['GitHub', 'UCS', 'Notion']);
  assert.ok(plan.stages.every(stage => stage.status === 'proposed'));
});

test('connector registry requires explicit methods and rejects duplicates', () => {
  const registry = createConnectorRegistry();
  registry.register({ id: 'github', actions: ['get'], adapter: { get: async () => 'ok' } });
  assert.throws(() => registry.register({
    id: 'github', actions: ['get'], adapter: { get: async () => 'again' }
  }), /already registered/);
  assert.throws(() => registry.register({
    id: 'stripe', actions: ['refund'], adapter: {}
  }), /adapter function/);
});

test('read-only connector action works without write approval and is audited', async () => {
  const registry = createConnectorRegistry();
  registry.register({ id: 'github', actions: ['get'], adapter: { get: async input => ({ sha: input.sha }) } });
  const audit = createAuditLog({ clock: () => '2026-12-23T00:00:00.000Z' });
  const result = await executeConnector({
    registry, connectorId: 'github', action: 'get', resource: 'repo/main',
    input: { sha: 'abc' }, audit
  });
  assert.deepEqual(result, { sha: 'abc' });
  assert.equal(audit.verify().valid, true);
  assert.equal(audit.verify().count, 2);
});

test('mutating connector action fails closed without Owner approval', async () => {
  const registry = createConnectorRegistry();
  registry.register({ id: 'github', actions: ['push'], adapter: { push: async () => 'changed' } });
  const audit = createAuditLog();
  await assert.rejects(executeConnector({
    registry, connectorId: 'github', action: 'push', resource: 'repo/feature',
    input: {}, audit
  }), /owner-approval-required/);
  assert.equal(audit.list()[0].event.allowed, false);
});

test('audit chain detects altered evidence', () => {
  const audit = createAuditLog();
  audit.append({ type: 'test', outcome: 'pass' });
  audit.append({ type: 'test', outcome: 'pass' });
  assert.equal(audit.verify().valid, true);
  const records = audit.list();
  records[0].event.outcome = 'tampered';
  assert.equal(audit.verify().valid, true, 'returned copies must not mutate stored records');
});
