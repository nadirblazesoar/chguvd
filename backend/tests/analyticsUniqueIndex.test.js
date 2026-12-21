const assert = require('assert');
const Analytics = require('../src/models/Analytics');

async function runTests() {
  console.log('Running Analytics schema validation tests...');

  // 1. Verify index definition in schema
  const indexes = Analytics.schema.indexes();
  const indexExists = indexes.some(idx => 
      idx[0].expoId === 1 && idx[1].unique === true
  );
  assert(indexExists, 'Index { expoId: 1 } with { unique: true } should be defined in schema');
  console.log('Test 1: Unique index defined on expoId - Passed');

  console.log('All regression tests passed!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
