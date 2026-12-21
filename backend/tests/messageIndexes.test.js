// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Message = require('../src/models/Message');

async function runTests() {
  console.log('Running Message schema validation tests...');

  // 1. Verify compound indexes defined in schema
  const indexes = Message.schema.indexes();
  
  const senderIndex = indexes.some(idx => 
      idx[0].sender === 1 && idx[0].createdAt === -1
  );
  assert(senderIndex, 'Index { sender: 1, createdAt: -1 } should be defined in schema');
  console.log('Test 1: Index { sender: 1, createdAt: -1 } defined - Passed');

  const receiverIndex = indexes.some(idx => 
      idx[0].receiver === 1 && idx[0].createdAt === -1
  );
  assert(receiverIndex, 'Index { receiver: 1, createdAt: -1 } should be defined in schema');
  console.log('Test 2: Index { receiver: 1, createdAt: -1 } defined - Passed');

  console.log('All regression tests passed!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
