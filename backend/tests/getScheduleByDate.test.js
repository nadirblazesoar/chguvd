const assert = require('assert');
const Session = require('../src/models/Session');
const { getScheduleByDate } = require('../src/controllers/sessionController');

async function runTests() {
  console.log('Running getScheduleByDate parameter mismatch regression tests...');

  // Mock Session.find
  const origSessionFind = Session.find;
  let capturedQuery = null;
  Session.find = (query) => {
    capturedQuery = query;
    return {
      sort: (sort) => Promise.resolve([])
    };
  };

  // Mock res
  let responseStatus = null;
  let responseData = null;
  const res = {
    status: (code) => {
      responseStatus = code;
      return {
        json: (data) => {
          responseData = data;
        }
      };
    }
  };

  // Test 1: expoId in query
  const req1 = {
    params: { date: '2026-10-30' },
    query: { expoId: 'expo123' }
  };
  await getScheduleByDate(req1, res);
  
  assert.strictEqual(capturedQuery.expoId, 'expo123', 'expoId should be read from query');
  assert.strictEqual(responseStatus, 200, 'Status should be 200');

  // Test 2: missing expoId
  const req2 = {
    params: { date: '2026-10-30' },
    query: {}
  };
  await getScheduleByDate(req2, res);
  assert.strictEqual(responseStatus, 400, 'Status should be 400 when expoId is missing');

  console.log('Tests passed!');
  
  // Restore
  Session.find = origSessionFind;
}

runTests().catch(err => {
    console.error(err);
    process.exit(1);
});
