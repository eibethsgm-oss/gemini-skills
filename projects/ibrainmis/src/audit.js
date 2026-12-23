import { createHash } from 'node:crypto';

const GENESIS = '0'.repeat(64);

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ':' + canonical(value[key])
    ).join(',') + '}';
  }
  return JSON.stringify(value);
}

function digest(value) {
  return createHash('sha256').update(canonical(value), 'utf8').digest('hex');
}

export function createAuditLog({ clock = () => new Date().toISOString() } = {}) {
  const records = [];
  let previousHash = GENESIS;

  return Object.freeze({
    append(event) {
      const body = {
        sequence: records.length + 1,
        timestamp: clock(),
        event: structuredClone(event),
        previousHash
      };
      const hash = digest(body);
      const record = Object.freeze({ ...body, hash });
      records.push(record);
      previousHash = hash;
      return record;
    },
    list() {
      return records.map(record => structuredClone(record));
    },
    verify() {
      let expectedPrevious = GENESIS;
      for (let i = 0; i < records.length; i += 1) {
        const { hash, ...body } = records[i];
        if (body.sequence !== i + 1 || body.previousHash !== expectedPrevious || digest(body) !== hash) {
          return { valid: false, failedSequence: i + 1 };
        }
        expectedPrevious = hash;
      }
      return { valid: true, count: records.length, headHash: expectedPrevious };
    }
  });
}
