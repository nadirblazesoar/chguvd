// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const RegistryLog = require('../src/models/RegistryLog');

async function runTests() {
  console.log('Running RegistryLog schema validation tests...');

  // 1. Verify compound index defined in schema
  const indexes = RegistryLog.schema.indexes();
  
  const compoundIndex = indexes.some(idx => 
      idx[0].role === 1 && idx[0].timestamp === -1
  );
  assert(compoundIndex, 'Index { role: 1, timestamp: -1 } should be defined in schema');
  console.log('Test 1: Index { role: 1, timestamp: -1 } defined - Passed');

  console.log('All regression tests passed!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
