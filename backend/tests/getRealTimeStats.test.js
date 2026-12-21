const assert = require('assert');
const { getAdminStats } = require('../src/controllers/analyticsController');
const Expo = require('../src/models/Expo');
const Booth = require('../src/models/Booth');
const Session = require('../src/models/Session');

async function runTests() {
  console.log('Running getRealTimeStats regression tests...');

  // Mock DB calls
  Expo.countDocuments = async () => 1;
  Expo.find = () => ({
    select: async () => [{ _id: 'expo123' }]
  });
  Booth.countDocuments = async () => 10;
  
  // Mock aggregation
  let sessionAggregateCalled = false;
  Session.aggregate = async (pipeline) => {
    sessionAggregateCalled = true;
    // Check that pipeline doesn't use 'topic' or 'attendees'
    const groupStage = pipeline.find(stage => stage.$group);
    assert(!groupStage.$group._id || groupStage.$group._id === '$title', 'Grouping should use title, not topic');
    assert(!groupStage.$group.attendees, 'Should not group by attendees');
    return [{ _id: 'Test Title' }];
  };
  Booth.aggregate = async () => []; // Mock booth traffic too

  const req = { user: { id: 'admin123' } };
  const res = {
    status: (code) => {
      return {
        json: (data) => {
          if (code !== 200) console.error('Error data:', data);
          assert.strictEqual(code, 200, `Status should be 200, got ${code}, error: ${data.error}`);
          assert(data.success, 'Should be success');
        }
      };
    }
  };

  await getAdminStats(req, res);
  assert(sessionAggregateCalled, 'Session.aggregate should have been called');

  console.log('Tests passed!');
}

runTests().catch(err => {
    console.error(err);
    process.exit(1);
});
