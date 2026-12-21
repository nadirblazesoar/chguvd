// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const logger = require('../src/utils/logger');
const exhibitorRouter = require('../src/routes/exhibitorRoutes');
const authRouter = require('../src/routes/authRoutes');
const { getExhibitors } = require('../src/controllers/exhibitorController');
const { protect, authorize } = require('../src/middleware/authMiddleware');

async function runTests() {
  console.log('Running Exhibitor Directory regression tests (Fix 44)...');

  const testSecret = 'test_jwt_secret_exhibitor_directory_fix44_98765';
  const origSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = testSecret;

  const origUserFind = User.find;
  const origUserFindById = User.findById;
  const origLoggerError = logger.error;

  // Mock response helper
  const createMockRes = () => {
    const res = {
      statusCode: 200,
      body: null,
      status: function (code) {
        this.statusCode = code;
        return this;
      },
      json: function (data) {
        this.body = data;
        return this;
      }
    };
    return res;
  };

  // Mock database records
  const mockUsers = [
    {
      _id: 'exhibitor_alpha_1',
      name: 'Alpha Robotics Rep',
      email: 'alpha@robotics.example.com',
      password: '$2a$10$hashedPasswordAlphaSecret123',
      role: 'exhibitor',
      docStatus: 'verified',
      companyDetails: {
        companyName: 'Alpha Robotics Corp',
        description: 'Advanced autonomous industrial robotics',
        logoUrl: 'https://example.com/alpha-logo.png',
        website: 'https://alpharobotics.example.com',
        contactEmail: 'leak_check_company_contact@alpha.com',
        contactPhone: '+1-555-0199'
      },
      contactInfo: {
        phone: '+1-555-0101',
        website: 'https://alpharobotics.example.com'
      },
      resetPasswordToken: 'leaked_reset_token_secret',
      resetPasswordExpire: new Date(Date.now() + 3600000),
      createdBy: 'admin_user_1',
      createdAt: new Date('2026-01-15T10:00:00Z'),
      updatedAt: new Date('2026-01-16T10:00:00Z')
    },
    {
      _id: 'exhibitor_beta_2',
      name: 'Beta Biotech Rep',
      email: 'beta@biotech.example.com',
      password: '$2a$10$hashedPasswordBetaSecret456',
      role: 'exhibitor',
      docStatus: 'pending',
      companyDetails: {
        companyName: 'Beta Biotech Innovations',
        description: 'Next-generation cellular analysis',
        logoUrl: 'https://example.com/beta-logo.png'
      },
      contactInfo: {
        phone: '+1-555-0102'
      },
      resetPasswordToken: 'another_reset_token',
      resetPasswordExpire: new Date(Date.now() + 3600000),
      createdBy: 'admin_user_1',
      createdAt: new Date('2026-01-20T14:30:00Z'),
      updatedAt: new Date('2026-01-21T14:30:00Z')
    },
    {
      _id: 'attendee_user_1',
      name: 'Regular Attendee',
      email: 'attendee@example.com',
      password: '$2a$10$hashedPasswordAttendee789',
      role: 'attendee',
      docStatus: 'pending',
      contactInfo: { phone: '+1-555-0103' },
      createdAt: new Date('2026-01-22T08:00:00Z')
    },
    {
      _id: 'admin_user_1',
      name: 'System Admin',
      email: 'admin@eventsphere.example.com',
      password: '$2a$10$hashedPasswordAdmin999',
      role: 'admin',
      docStatus: 'verified',
      createdAt: new Date('2026-01-01T00:00:00Z')
    }
  ];

  try {
    // -------------------------------------------------------------------------
    // Setup Mock User.findById for protect middleware
    // -------------------------------------------------------------------------
    User.findById = (id) => ({
      select: async (projection) => {
        const found = mockUsers.find(u => u._id === id);
        if (!found) return null;
        const copy = { ...found };
        if (projection === '-password') {
          delete copy.password;
        }
        return copy;
      }
    });

    // -------------------------------------------------------------------------
    // Test 1: Route Stack Verification
    // -------------------------------------------------------------------------
    console.log('Test 1: Verify exhibitorRoutes has GET / with protect and getExhibitors (no admin restriction)');
    {
      const getLayer = exhibitorRouter.stack.find(
        (l) => l.route && l.route.path === '/' && l.route.methods.get
      );
      assert(getLayer, 'Route GET / must be registered in exhibitorRoutes');
      assert.strictEqual(
        getLayer.route.stack.length,
        2,
        'GET / route stack must contain exactly 2 layers: protect and getExhibitors'
      );
      assert.strictEqual(getLayer.route.stack[0].handle, protect, 'Layer 0 must be protect middleware');
      assert.strictEqual(getLayer.route.stack[1].handle, getExhibitors, 'Layer 1 must be getExhibitors controller');
      console.log('PASS: Route stack configured correctly');
    }

    // -------------------------------------------------------------------------
    // Test 2 (4.a): Exhibitor token gets 200 and only exhibitor-role entries come back
    // -------------------------------------------------------------------------
    console.log('Test 2 (4.a): Exhibitor token gets 200 and returns only exhibitor-role entries');
    {
      let queryFilterPassed = null;
      let selectedFields = null;

      User.find = (filter) => {
        queryFilterPassed = filter;
        return {
          select: (projection) => {
            selectedFields = projection;
            return {
              sort: (sortCriteria) => ({
                lean: async () => {
                  return mockUsers
                    .filter(u => !filter.role || u.role === filter.role)
                    .map(u => ({ ...u }));
                }
              })
            };
          }
        };
      };

      const exhibitorToken = jwt.sign({ id: 'exhibitor_alpha_1' }, testSecret, { algorithm: 'HS256' });
      const req = {
        headers: {
          authorization: `Bearer ${exhibitorToken}`
        }
      };
      const res = createMockRes();

      // Run through protect middleware
      let protectPassed = false;
      await protect(req, res, () => {
        protectPassed = true;
      });

      assert.strictEqual(protectPassed, true, 'protect middleware must call next() for exhibitor');
      assert(req.user, 'req.user must be populated');
      assert.strictEqual(req.user.role, 'exhibitor', 'req.user.role must be exhibitor');

      // Run controller
      await getExhibitors(req, res);

      assert.strictEqual(res.statusCode, 200, 'HTTP status code must be 200');
      assert.strictEqual(res.body.success, true, 'Response body success must be true');
      assert.strictEqual(typeof res.body.count, 'number', 'Response must include count');
      assert.strictEqual(res.body.count, 2, 'Count must reflect only the 2 exhibitor accounts');
      assert(Array.isArray(res.body.data), 'res.body.data must be an array');
      assert.strictEqual(res.body.data.length, 2, 'Data array must contain exactly 2 entries');

      // Verify DB query criteria
      assert.deepStrictEqual(queryFilterPassed, { role: 'exhibitor' }, 'Query filter must strictly filter by role: exhibitor');
      assert(selectedFields.includes('_id'), 'Projection must include _id');
      assert(selectedFields.includes('name'), 'Projection must include name');
      assert(selectedFields.includes('companyDetails'), 'Projection must include companyDetails');
      assert(selectedFields.includes('docStatus'), 'Projection must include docStatus');
      assert(selectedFields.includes('createdAt'), 'Projection must include createdAt');

      // Verify no attendee or admin IDs exist in returned data
      const returnedIds = res.body.data.map(e => e._id);
      assert(returnedIds.includes('exhibitor_alpha_1'), 'Must include exhibitor_alpha_1');
      assert(returnedIds.includes('exhibitor_beta_2'), 'Must include exhibitor_beta_2');
      assert(!returnedIds.includes('attendee_user_1'), 'Must NOT include attendee_user_1');
      assert(!returnedIds.includes('admin_user_1'), 'Must NOT include admin_user_1');

      console.log('PASS: Exhibitor token received 200 with only exhibitor entries');
    }

    // -------------------------------------------------------------------------
    // Test 3 (4.a - Attendee role check): Attendee token also gets 200
    // -------------------------------------------------------------------------
    console.log('Test 3: Attendee token also gets 200 (any role allowed for directory)');
    {
      const attendeeToken = jwt.sign({ id: 'attendee_user_1' }, testSecret, { algorithm: 'HS256' });
      const req = {
        headers: {
          authorization: `Bearer ${attendeeToken}`
        }
      };
      const res = createMockRes();

      let protectPassed = false;
      await protect(req, res, () => {
        protectPassed = true;
      });

      assert.strictEqual(protectPassed, true, 'protect middleware must call next() for attendee');
      assert.strictEqual(req.user.role, 'attendee');

      await getExhibitors(req, res);
      assert.strictEqual(res.statusCode, 200, 'HTTP status code must be 200 for attendee user');
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.length, 2);
      console.log('PASS: Attendee user successfully accessed exhibitor directory');
    }

    // -------------------------------------------------------------------------
    // Test 4 (4.b): Response objects contain NO email, password, or contactInfo fields
    // -------------------------------------------------------------------------
    console.log('Test 4 (4.b): Response objects contain no email, password, or contactInfo fields');
    {
      const exhibitorToken = jwt.sign({ id: 'exhibitor_alpha_1' }, testSecret, { algorithm: 'HS256' });
      const req = {
        headers: { authorization: `Bearer ${exhibitorToken}` }
      };
      const res = createMockRes();

      await protect(req, res, () => {});
      await getExhibitors(req, res);

      for (const item of res.body.data) {
        // Forbidden sensitive user fields
        assert.strictEqual(item.email, undefined, `User ${item._id} must not have email`);
        assert.strictEqual('email' in item, false, `User ${item._id} must not have email key`);

        assert.strictEqual(item.password, undefined, `User ${item._id} must not have password`);
        assert.strictEqual('password' in item, false, `User ${item._id} must not have password key`);

        assert.strictEqual(item.contactInfo, undefined, `User ${item._id} must not have contactInfo`);
        assert.strictEqual('contactInfo' in item, false, `User ${item._id} must not have contactInfo key`);

        assert.strictEqual(item.resetPasswordToken, undefined, `User ${item._id} must not have resetPasswordToken`);
        assert.strictEqual('resetPasswordToken' in item, false, `User ${item._id} must not have resetPasswordToken key`);

        assert.strictEqual(item.resetPasswordExpire, undefined, `User ${item._id} must not have resetPasswordExpire`);
        assert.strictEqual('resetPasswordExpire' in item, false, `User ${item._id} must not have resetPasswordExpire key`);

        assert.strictEqual(item.createdBy, undefined, `User ${item._id} must not have createdBy`);
        assert.strictEqual('createdBy' in item, false, `User ${item._id} must not have createdBy key`);

        assert.strictEqual(item.role, undefined, `User ${item._id} should omit internal role field`);

        // Check companyDetails strict projection
        assert(typeof item.companyDetails === 'object' && item.companyDetails !== null, 'companyDetails must be an object');
        assert.strictEqual('contactEmail' in item.companyDetails, false, 'companyDetails must not contain contactEmail');
        assert.strictEqual('contactPhone' in item.companyDetails, false, 'companyDetails must not contain contactPhone');
        assert.strictEqual('email' in item.companyDetails, false, 'companyDetails must not contain email');

        // Required directory-safe fields
        assert(item._id, 'Directory entry must have _id');
        assert(typeof item.name === 'string', 'Directory entry must have name');
        assert(typeof item.docStatus === 'string', 'Directory entry must have docStatus');
        assert(item.createdAt !== undefined, 'Directory entry must have createdAt');
      }

      console.log('PASS: All response objects strictly omit email, password, contactInfo, and internal tokens');
    }

    // -------------------------------------------------------------------------
    // Test 5 (4.c): Unauthenticated requests get HTTP 401
    // -------------------------------------------------------------------------
    console.log('Test 5 (4.c): Unauthenticated requests get HTTP 401');
    {
      // Sub-test 5a: Missing Authorization header
      {
        const req = { headers: {} };
        const res = createMockRes();
        let nextCalled = false;

        // Suppress expected logger.error
        logger.error = () => {};
        await protect(req, res, () => {
          nextCalled = true;
        });
        logger.error = origLoggerError;

        assert.strictEqual(nextCalled, false, 'next() must NOT be called when no token is provided');
        assert.strictEqual(res.statusCode, 401, 'Status code must be 401 when no token is provided');
        assert(res.body && res.body.message.includes('Not authorized'), 'Response message must indicate unauthorized');
      }

      // Sub-test 5b: Invalid/corrupt token
      {
        const req = { headers: { authorization: 'Bearer this_is_a_completely_invalid_token_123' } };
        const res = createMockRes();
        let nextCalled = false;

        logger.error = () => {};
        await protect(req, res, () => {
          nextCalled = true;
        });
        logger.error = origLoggerError;

        assert.strictEqual(nextCalled, false, 'next() must NOT be called for invalid token');
        assert.strictEqual(res.statusCode, 401, 'Status code must be 401 for invalid token');
        assert(res.body && res.body.message.includes('token failed'), 'Response message must indicate token failed');
      }

      console.log('PASS: Unauthenticated requests successfully rejected with 401');
    }

    // -------------------------------------------------------------------------
    // Test 6 (4.d): GET /api/auth/users?role=exhibitor STILL returns 403 (Fix 9 intact)
    // -------------------------------------------------------------------------
    console.log('Test 6 (4.d): GET /api/auth/users?role=exhibitor with exhibitor token STILL returns 403');
    {
      const usersRouteLayer = authRouter.stack.find(
        (l) => l.route && l.route.path === '/users' && l.route.methods.get
      );
      assert(usersRouteLayer, 'Route GET /users must exist in authRouter');
      assert.strictEqual(
        usersRouteLayer.route.stack.length,
        3,
        'GET /users must have exactly 3 stack layers: protect, authorize, controller'
      );

      const authorizeMiddleware = usersRouteLayer.route.stack[1].handle;
      assert.strictEqual(typeof authorizeMiddleware, 'function', 'authorize middleware must be a function');

      // Test with exhibitor token
      const reqExhibitor = {
        user: { id: 'exhibitor_alpha_1', role: 'exhibitor' },
        query: { role: 'exhibitor' }
      };
      const resExhibitor = createMockRes();
      let nextCalledExhibitor = false;

      authorizeMiddleware(reqExhibitor, resExhibitor, () => {
        nextCalledExhibitor = true;
      });

      assert.strictEqual(nextCalledExhibitor, false, 'next() must NOT be called for exhibitor on GET /api/auth/users');
      assert.strictEqual(resExhibitor.statusCode, 403, 'Must return HTTP 403 Forbidden for exhibitor on GET /api/auth/users');
      assert(
        resExhibitor.body && resExhibitor.body.message && resExhibitor.body.message.includes('Role exhibitor is not allowed'),
        'Must reject exhibitor with role not allowed message'
      );

      // Test with attendee token
      const reqAttendee = {
        user: { id: 'attendee_user_1', role: 'attendee' },
        query: { role: 'exhibitor' }
      };
      const resAttendee = createMockRes();
      let nextCalledAttendee = false;

      authorizeMiddleware(reqAttendee, resAttendee, () => {
        nextCalledAttendee = true;
      });

      assert.strictEqual(nextCalledAttendee, false, 'next() must NOT be called for attendee on GET /api/auth/users');
      assert.strictEqual(resAttendee.statusCode, 403, 'Must return HTTP 403 Forbidden for attendee on GET /api/auth/users');

      // Test with admin token - passes authorize guard
      const reqAdmin = {
        user: { id: 'admin_user_1', role: 'admin' },
        query: { role: 'exhibitor' }
      };
      const resAdmin = createMockRes();
      let nextCalledAdmin = false;

      authorizeMiddleware(reqAdmin, resAdmin, () => {
        nextCalledAdmin = true;
      });

      assert.strictEqual(nextCalledAdmin, true, 'next() MUST be called for admin on GET /api/auth/users');

      console.log('PASS: Fix 9 guard on GET /api/auth/users is completely intact and returns 403 for exhibitors');
    }

    // -------------------------------------------------------------------------
    // Test 7: Error handling returns standardized 500 shape
    // -------------------------------------------------------------------------
    console.log('Test 7: Error handling returns { success: false, message: ... } on unexpected failure');
    {
      User.find = () => {
        throw new Error('Database connection dropped unexpectedly');
      };

      const req = { user: { id: 'exhibitor_alpha_1', role: 'exhibitor' } };
      const res = createMockRes();

      let loggedError = false;
      logger.error = () => { loggedError = true; };

      await getExhibitors(req, res);

      logger.error = origLoggerError;

      assert.strictEqual(res.statusCode, 500, 'Status code must be 500 on database failure');
      assert.strictEqual(res.body.success, false, 'Error response must have success: false');
      assert.strictEqual(res.body.message, 'Failed to fetch exhibitors directory');
      assert.strictEqual(loggedError, true, 'Error must be logged with shared logger');

      console.log('PASS: Standardized error response shape on failure verified');
    }

    console.log('\n==================================================');
    console.log('ALL EXHIBITOR DIRECTORY REGRESSION TESTS PASSED!');
    console.log('==================================================');
  } finally {
    process.env.JWT_SECRET = origSecret;
    User.find = origUserFind;
    User.findById = origUserFindById;
    logger.error = origLoggerError;
  }
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
