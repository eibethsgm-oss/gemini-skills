import { authorizeAction } from './governance.js';

export function createConnectorRegistry() {
  const connectors = new Map();

  return Object.freeze({
    register({ id, actions, adapter }) {
      if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,63}$/.test(id)) {
        throw new TypeError('Invalid connector id');
      }
      if (connectors.has(id)) throw new Error('Connector already registered');
      if (!Array.isArray(actions) || actions.length === 0 ||
          actions.some(action => typeof action !== 'string' || !/^[a-z][a-z0-9_]{1,31}$/.test(action))) {
        throw new TypeError('Connector actions must be explicit');
      }
      if (!adapter || actions.some(action => typeof adapter[action] !== 'function')) {
        throw new TypeError('Every declared action must have an adapter function');
      }
      connectors.set(id, Object.freeze({
        id,
        actions: Object.freeze([...new Set(actions)]),
        adapter
      }));
      return { id, actions: [...new Set(actions)] };
    },
    get(id) {
      return connectors.get(id) ?? null;
    },
    list() {
      return [...connectors.values()].map(({ id, actions }) => ({ id, actions: [...actions] }));
    }
  });
}

export async function executeConnector({
  registry,
  connectorId,
  action,
  resource,
  input,
  actor,
  approval,
  approvalVerifier,
  audit
}) {
  const connector = registry?.get(connectorId);
  if (!connector) throw new Error('Unknown connector');
  if (!connector.actions.includes(action)) throw new Error('Action is not registered for this connector');
  if (!audit || typeof audit.append !== 'function') throw new TypeError('Audit log is required');

  const authorization = await authorizeAction({
    actor, action, resource, approval, approvalVerifier
  });
  audit.append({
    type: 'connector-action',
    connectorId,
    action,
    resource,
    authorization: authorization.reason,
    allowed: authorization.allowed
  });
  if (!authorization.allowed) {
    throw new Error(`Action denied: ${authorization.reason}`);
  }

  try {
    const result = await connector.adapter[action](input);
    audit.append({ type: 'connector-result', connectorId, action, resource, outcome: 'success' });
    return result;
  } catch (error) {
    audit.append({ type: 'connector-result', connectorId, action, resource, outcome: 'error' });
    throw error;
  }
}
