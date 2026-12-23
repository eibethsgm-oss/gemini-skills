const STAGES = Object.freeze([
  'inspect',
  'design',
  'implement',
  'dependency-review',
  'test',
  'security-review',
  'sync-plan',
  'push-review',
  'recovery-drill',
  'acceptance'
]);

export function buildWorkplacePlan({ goal, systems = [] } = {}) {
  if (typeof goal !== 'string' || goal.trim().length < 8) {
    throw new TypeError('A clear project goal is required');
  }
  if (!Array.isArray(systems) || systems.some(item => typeof item !== 'string' || !item.trim())) {
    throw new TypeError('Systems must be a list of non-empty names');
  }

  return Object.freeze({
    schemaVersion: 1,
    product: 'iBrainMis',
    owner: 'iBethSGM',
    goal: goal.trim(),
    systems: [...new Set(systems.map(item => item.trim()))],
    executionMode: 'proposal-only',
    autonomousWrites: false,
    stages: STAGES.map((stage, index) => ({
      sequence: index + 1,
      stage,
      status: 'proposed',
      requiresOwnerGate: ['implement', 'sync-plan', 'push-review', 'recovery-drill'].includes(stage)
    }))
  });
}
