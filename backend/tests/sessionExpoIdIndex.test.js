// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Session = require('../src/models/Session');

async function runTests() {
  console.log('Running session schema validation tests...');

  // 1. Verify expoId is required
  try {
    const session = new Session({
      title: 'Test Session',
      speaker: 'Test Speaker',
      location: 'Room 1',
      startTime: new Date(),
      endTime: new Date()
    });
    // This will throw if validation fails
    await session.validate();
    assert.fail('Session should fail validation without expoId');
  } catch (err) {
    assert(err.errors.expoId, 'Validation error should be about expoId');
    assert.strictEqual(err.errors.expoId.kind, 'required', 'expoId should be required');
  }
  console.log('Test 1: Session requires expoId - Passed');

  // 2. Verify index definition in schema
  const indexes = Session.schema.indexes();
  const indexExists = indexes.some(idx => 
      idx[0].expoId === 1 && idx[0].startTime === 1
  );
  assert(indexExists, 'Index { expoId: 1, startTime: 1 } should be defined in schema');
  console.log('Test 2: Index defined in schema - Passed');

  console.log('All regression tests passed!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
