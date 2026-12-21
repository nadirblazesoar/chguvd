// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/inquiryRoutes');
const Inquiry = require('../src/models/Inquiry');

async function runTests() {
  console.log('Running debugInquiriesGuard regression tests...');

  // 1. Verify route configuration
  const routeLayer = router.stack.find(
    (layer) => layer.route && layer.route.path === '/debug/all' && layer.route.methods.get
  );
  assert(routeLayer, 'Route GET /debug/all must be registered in inquiryRoutes');
  assert.strictEqual(
    routeLayer.route.stack.length,
    3,
    'GET /debug/all route stack must have exactly 3 layers: protect, authorize, and debugHandler'
  );

  const authMiddleware = routeLayer.route.stack[1].handle;
  const debugHandler = routeLayer.route.stack[2].handle;
  assert.strictEqual(typeof authMiddleware, 'function', 'authMiddleware must be a function');
  assert.strictEqual(typeof debugHandler, 'function', 'debugHandler must be a function');

  const origInquiryFind = Inquiry.find;

  try {
    // 2. Authenticated attendee is rejected with HTTP 403
    {
      console.log('Test 1: Authenticated attendee receives HTTP 403 and is rejected');
      let resStatus = null;
      let resData = null;
      let nextCalled = false;

      const req = {
        user: { id: 'attendee_123', role: 'attendee' }
      };
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
          return res;
        }
      };

      authMiddleware(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, false, 'next() must NOT be called for attendee role');
      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden for attendee');
      assert(resData && resData.message.includes('not allowed'), 'Response message must indicate access is not allowed');
      console.log('PASS: Attendee correctly rejected with HTTP 403');
    }

    // 3. Authenticated exhibitor is rejected with HTTP 403
    {
      console.log('Test 2: Authenticated exhibitor receives HTTP 403 and is rejected');
      let resStatus = null;
      let resData = null;
      let nextCalled = false;

      const req = {
        user: { id: 'exhibitor_456', role: 'exhibitor' }
      };
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
          return res;
        }
      };

      authMiddleware(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, false, 'next() must NOT be called for exhibitor role');
      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden for exhibitor');
      assert(resData && resData.message.includes('not allowed'), 'Response message must indicate access is not allowed');
      console.log('PASS: Exhibitor correctly rejected with HTTP 403');
    }

    // 4. Authenticated user with undefined/unknown role is rejected with HTTP 403
    {
      console.log('Test 3: Authenticated user with missing or unknown role receives HTTP 403');
      let resStatus = null;
      let nextCalled = false;

      const req = {
        user: { id: 'user_unknown' }
      };
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: () => res
      };

      authMiddleware(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, false, 'next() must NOT be called for undefined role');
      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden for undefined role');
      console.log('PASS: Unknown role correctly rejected with HTTP 403');
    }

    // 5. Authenticated admin is allowed through and debugHandler executes successfully
    {
      console.log('Test 4: Authenticated admin is authorized and debugHandler returns inquiries data');
      let nextCalled = false;

      const req = {
        user: { id: 'admin_789', role: 'admin' }
      };
      const resAuth = {
        status: () => resAuth,
        json: () => resAuth
      };

      authMiddleware(req, resAuth, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, true, 'next() must be called for admin role');

      // Now verify debugHandler returns correct data for admin
      const mockInquiries = [
        {
          _id: 'inq_1',
          sender: { _id: 'user_1', name: 'User 1', email: 'u1@test.com', role: 'attendee' },
          exhibitorId: { _id: 'user_2', name: 'Exhibitor 2', email: 'u2@test.com', role: 'exhibitor' },
          type: 'admin-inquiry',
          message: 'Can I get help with booth registration?'
        },
        {
          _id: 'inq_2',
          sender: { _id: 'user_3', name: 'User 3', email: 'u3@test.com', role: 'attendee' },
          exhibitorId: { _id: 'user_4', name: 'Exhibitor 4', email: 'u4@test.com', role: 'exhibitor' },
          type: 'support',
          message: 'Floor plan navigation issue'
        }
      ];

      Inquiry.find = () => {
        const queryChain = {
          populate: (field, select) => queryChain,
          lean: async () => mockInquiries
        };
        return queryChain;
      };

      let resData = null;
      const resHandler = {
        json: (data) => {
          resData = data;
          return resHandler;
        },
        status: () => resHandler
      };

      await debugHandler(req, resHandler);

      assert(resData, 'Response data must be returned');
      assert.strictEqual(resData.totalInquiries, 2, 'totalInquiries must match array length');
      assert.strictEqual(resData.inquiries.length, 2, 'inquiries array must match mock count');
      assert.strictEqual(resData.inquiries[0]._id, 'inq_1');
      assert.strictEqual(resData.inquiries[0].sender.id, 'user_1');
      assert.strictEqual(resData.inquiries[0].sender.name, 'User 1');
      assert.strictEqual(resData.inquiries[0].exhibitorId.id, 'user_2');
      assert.strictEqual(resData.inquiries[0].exhibitorId.name, 'Exhibitor 2');
      assert.strictEqual(resData.inquiries[0].type, 'admin-inquiry');
      assert.strictEqual(resData.inquiries[0].message, 'Can I get help with booth registration?'.substring(0, 30));
      console.log('PASS: Admin successfully accesses debug handler and receives expected payload');
    }

    // 6. Error handling in debugHandler returns HTTP 500
    {
      console.log('Test 5: Error in debugHandler returns HTTP 500');

      const origConsoleError = console.error;
      console.error = () => {};

      Inquiry.find = () => {
        throw new Error('Database query failure');
      };

      const req = {
        user: { id: 'admin_789', role: 'admin' }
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
          return res;
        }
      };

      try {
        await debugHandler(req, res);
      } finally {
        console.error = origConsoleError;
      }

      assert.strictEqual(resStatus, 500, 'Must return HTTP 500 on database failure');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Database query failure');
      console.log('PASS: Error handling returns HTTP 500 with error message');
    }

    console.log('\nAll debugInquiriesGuard regression tests passed successfully!');
  } finally {
    Inquiry.find = origInquiryFind;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
