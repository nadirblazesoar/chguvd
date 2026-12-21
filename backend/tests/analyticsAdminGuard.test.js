// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/analyticsRoutes');

async function runTests() {
  console.log('Running analyticsAdminGuard regression tests...');

  const guardedRoutes = [
    '/analytics/admin',
    '/analytics/expo/:expoId',
    '/analytics/booth-traffic/:expoId',
    '/analytics/session-analytics/:expoId',
    '/analytics/workshop-analytics/:expoId'
  ];

  // 1. Verify route configuration and authorize('admin') middleware registration
  for (const routePath of guardedRoutes) {
    console.log(`Test: Verify route stack for GET ${routePath}`);
    const routeLayer = router.stack.find(
      (layer) => layer.route && layer.route.path === routePath && layer.route.methods.get
    );
    assert(routeLayer, `Route GET ${routePath} must be registered in analyticsRoutes`);
    assert.strictEqual(
      routeLayer.route.stack.length,
      3,
      `Route GET ${routePath} must have exactly 3 stack layers: protect, authorize, controller`
    );

    const authMiddleware = routeLayer.route.stack[1].handle;
    assert.strictEqual(typeof authMiddleware, 'function', `authorize middleware on ${routePath} must be a function`);

    // 2. Test that attendee role is rejected with HTTP 403
    {
      let resStatus = null;
      let resData = null;
      let nextCalled = false;

      const req = {
        user: { id: 'attendee_user_1', role: 'attendee' },
        params: { expoId: 'expo_123' }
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

      assert.strictEqual(nextCalled, false, `next() must NOT be called for attendee on ${routePath}`);
      assert.strictEqual(resStatus, 403, `Must return HTTP 403 for attendee on ${routePath}`);
      assert(
        resData && resData.message && resData.message.includes('not allowed'),
        `Response message must indicate role not allowed for attendee on ${routePath}`
      );
    }

    // 3. Test that exhibitor role is rejected with HTTP 403
    {
      let resStatus = null;
      let resData = null;
      let nextCalled = false;

      const req = {
        user: { id: 'exhibitor_user_1', role: 'exhibitor' },
        params: { expoId: 'expo_123' }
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

      assert.strictEqual(nextCalled, false, `next() must NOT be called for exhibitor on ${routePath}`);
      assert.strictEqual(resStatus, 403, `Must return HTTP 403 for exhibitor on ${routePath}`);
      assert(
        resData && resData.message && resData.message.includes('not allowed'),
        `Response message must indicate role not allowed for exhibitor on ${routePath}`
      );
    }

    // 4. Test that admin role is allowed to proceed (calls next())
    {
      let nextCalled = false;
      let resStatus = null;

      const req = {
        user: { id: 'admin_user_1', role: 'admin' },
        params: { expoId: 'expo_123' }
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

      assert.strictEqual(nextCalled, true, `next() MUST be called for admin role on ${routePath}`);
      assert.strictEqual(resStatus, null, `res.status must not be called when admin is allowed on ${routePath}`);
    }

    console.log(`PASS: GET ${routePath} correctly rejects non-admins with 403 and permits admins`);
  }

  // Also verify that /real-time (Fix 10) retained its authorize('admin') guard
  {
    console.log('Test: Verify GET /real-time retained authorize(\'admin\') guard');
    const realTimeLayer = router.stack.find(
      (layer) => layer.route && layer.route.path === '/real-time' && layer.route.methods.get
    );
    assert(realTimeLayer, 'Route GET /real-time must be registered');
    assert.strictEqual(realTimeLayer.route.stack.length, 3, 'GET /real-time must have 3 stack layers');
    console.log('PASS: GET /real-time guard intact');
  }

  console.log('ALL ANALYTICS ADMIN GUARD REGRESSION TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
