// free signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/feedbackRoutes');
const Feedback = require('../src/models/Feedback');

// Extract the POST / handler from the router stack
const routeLayer = router.stack.find(
  (layer) => layer.route && layer.route.path === '/' && layer.route.methods.post
);
assert(routeLayer, 'Route POST / must be registered in feedbackRoutes');
const feedbackHandler = routeLayer.route.stack[routeLayer.route.stack.length - 1].handle;
assert.strictEqual(typeof feedbackHandler, 'function', 'feedbackHandler must be a function');

async function runTests() {
  console.log('Running feedbackSpoofGuard regression tests...');

  const origFeedbackCreate = Feedback.create;

  try {
    // 1. Spoofed user in req.body does NOT overwrite authenticated user
    {
      console.log('Test 1: Spoofed user in req.body does NOT overwrite authenticated user attribution');
      let createdPayload = null;

      Feedback.create = async (payload) => {
        createdPayload = payload;
        return {
          _id: 'feedback_123',
          ...payload,
          createdAt: new Date()
        };
      };

      const req = {
        user: { _id: 'authenticated_user_123', id: 'authenticated_user_123' },
        body: {
          user: 'victim_target_user_999',
          subject: 'Security Report',
          message: 'Found an issue with session schedule'
        }
      };

      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
        }
      };

      await feedbackHandler(req, res);

      assert.strictEqual(resStatus, 201, 'Must return HTTP 201');
      assert.strictEqual(
        createdPayload.user,
        'authenticated_user_123',
        'Feedback must be attributed to authenticated user, not spoofed user'
      );
      assert.strictEqual(req.body.user, undefined, 'req.body.user must be explicitly deleted');
      assert.strictEqual(createdPayload.subject, 'Security Report');
      assert.strictEqual(createdPayload.message, 'Found an issue with session schedule');
      console.log('PASS: Spoofed user ID rejected and replaced with authenticated user');
    }

    // 2. Privileged fields (_id, role, isAdmin) stripped from submission
    {
      console.log('Test 2: Privileged fields are stripped from req.body and omitted from creation');
      let createdPayload = null;

      Feedback.create = async (payload) => {
        createdPayload = payload;
        return {
          _id: 'feedback_456',
          ...payload
        };
      };

      const req = {
        user: { _id: 'authenticated_user_123' },
        body: {
          user: 'attacker_target',
          _id: 'custom_injected_id',
          role: 'admin',
          isAdmin: true,
          subject: 'Feature Request',
          message: 'Add dark mode toggle'
        }
      };

      let resStatus = 200;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: () => {}
      };

      await feedbackHandler(req, res);

      assert.strictEqual(resStatus, 201);
      assert.strictEqual(req.body._id, undefined, '_id must be stripped from req.body');
      assert.strictEqual(req.body.role, undefined, 'role must be stripped from req.body');
      assert.strictEqual(req.body.isAdmin, undefined, 'isAdmin must be stripped from req.body');
      assert.strictEqual(createdPayload._id, undefined, '_id must not be in creation payload');
      assert.strictEqual(createdPayload.role, undefined, 'role must not be in creation payload');
      assert.strictEqual(createdPayload.isAdmin, undefined, 'isAdmin must not be in creation payload');
      assert.strictEqual(createdPayload.user, 'authenticated_user_123');
      console.log('PASS: Privileged parameters stripped from payload');
    }

    // 3. Normal feedback submission without spoofing works as expected
    {
      console.log('Test 3: Normal feedback submission succeeds and retains content');
      let createdPayload = null;

      Feedback.create = async (payload) => {
        createdPayload = payload;
        return {
          _id: 'feedback_789',
          ...payload
        };
      };

      const req = {
        user: { _id: 'regular_user_555' },
        body: {
          subject: 'Great Expo',
          message: 'The logistics and booths were well organized!'
        }
      };

      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
        }
      };

      await feedbackHandler(req, res);

      assert.strictEqual(resStatus, 201);
      assert.strictEqual(createdPayload.user, 'regular_user_555');
      assert.strictEqual(createdPayload.subject, 'Great Expo');
      assert.strictEqual(createdPayload.message, 'The logistics and booths were well organized!');
      console.log('PASS: Normal feedback submission creates document properly');
    }

    // 4. Missing required fields returns HTTP 400
    {
      console.log('Test 4: Missing subject and message returns HTTP 400');
      let createCalled = false;

      Feedback.create = async () => {
        createCalled = true;
      };

      const req = {
        user: { _id: 'regular_user_555' },
        body: {}
      };

      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
        }
      };

      await feedbackHandler(req, res);

      assert.strictEqual(resStatus, 400, 'Must return HTTP 400 on empty feedback');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(createCalled, false, 'Feedback.create must not be called when validation fails');
      console.log('PASS: Missing required fields properly rejected with 400');
    }

    console.log('\nAll feedbackSpoofGuard regression tests passed successfully!');
  } finally {
    Feedback.create = origFeedbackCreate;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
