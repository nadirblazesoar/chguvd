// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const jwt = require('jsonwebtoken');
const { protect } = require('../src/middleware/authMiddleware');
const User = require('../src/models/User');

async function runTests() {
  console.log('Running authJwtAlgorithm regression tests...');

  const testSecret = 'test_jwt_secret_algorithm_pinning_12345';
  const origSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = testSecret;

  // Mock User.findById
  const origFindById = User.findById;
  User.findById = (id) => ({
    select: (projection) => {
      return Promise.resolve({
        _id: id,
        name: 'Test User',
        email: 'test@example.com',
        role: 'attendee'
      });
    }
  });

  // Suppress expected console.error logs during rejection tests
  const origConsoleError = console.error;
  let lastLoggedError = null;
  console.error = (...args) => {
    lastLoggedError = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
  };

  try {
    // 1. Standard token signed with default (HS256) verifies successfully
    {
      console.log('Test 1: Standard HS256 token is accepted by protect middleware');
      const token = jwt.sign({ id: 'user_hs256_1' }, testSecret);
      const req = {
        headers: {
          authorization: `Bearer ${token}`
        }
      };
      let nextCalled = false;
      const res = {
        status: () => res,
        json: () => res
      };

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, true, 'next() must be called for valid HS256 token');
      assert(req.user, 'req.user must be populated');
      assert.strictEqual(req.user._id, 'user_hs256_1');
      console.log('PASS: HS256 token successfully verified');
    }

    // 2. Token explicitly signed with HS256 algorithm verifies successfully
    {
      console.log('Test 2: Explicitly signed HS256 token is accepted by protect middleware');
      const token = jwt.sign({ id: 'user_hs256_2' }, testSecret, { algorithm: 'HS256' });
      const req = {
        headers: {
          authorization: `Bearer ${token}`
        }
      };
      let nextCalled = false;
      const res = {
        status: () => res,
        json: () => res
      };

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, true, 'next() must be called for explicit HS256 token');
      assert.strictEqual(req.user._id, 'user_hs256_2');
      console.log('PASS: Explicit HS256 token successfully verified');
    }

    // 3. Token signed with HS384 algorithm is rejected with HTTP 401
    {
      console.log('Test 3: Token signed with HS384 is rejected with HTTP 401');
      const token = jwt.sign({ id: 'user_hs384' }, testSecret, { algorithm: 'HS384' });
      const req = {
        headers: {
          authorization: `Bearer ${token}`
        }
      };
      let nextCalled = false;
      let statusCode = null;
      let responseBody = null;
      const res = {
        status: (code) => {
          statusCode = code;
          return res;
        },
        json: (data) => {
          responseBody = data;
          return res;
        }
      };

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, false, 'next() must NOT be called for HS384 token');
      assert.strictEqual(statusCode, 401, 'Must return HTTP 401 Unauthorized for non-HS256 token');
      assert.strictEqual(responseBody?.message, 'Not authorized, token failed');
      assert(lastLoggedError && lastLoggedError.includes('invalid algorithm'), 'Console error should log invalid algorithm failure');
      console.log('PASS: HS384 token rejected with HTTP 401');
    }

    // 4. Token signed with HS512 algorithm is rejected with HTTP 401
    {
      console.log('Test 4: Token signed with HS512 is rejected with HTTP 401');
      const token = jwt.sign({ id: 'user_hs512' }, testSecret, { algorithm: 'HS512' });
      const req = {
        headers: {
          authorization: `Bearer ${token}`
        }
      };
      let nextCalled = false;
      let statusCode = null;
      let responseBody = null;
      const res = {
        status: (code) => {
          statusCode = code;
          return res;
        },
        json: (data) => {
          responseBody = data;
          return res;
        }
      };

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, false, 'next() must NOT be called for HS512 token');
      assert.strictEqual(statusCode, 401, 'Must return HTTP 401 Unauthorized for non-HS256 token');
      assert.strictEqual(responseBody?.message, 'Not authorized, token failed');
      console.log('PASS: HS512 token rejected with HTTP 401');
    }

    // 5. Missing token returns 401
    {
      console.log('Test 5: Missing token returns HTTP 401');
      const req = {
        headers: {}
      };
      let nextCalled = false;
      let statusCode = null;
      let responseBody = null;
      const res = {
        status: (code) => {
          statusCode = code;
          return res;
        },
        json: (data) => {
          responseBody = data;
          return res;
        }
      };

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.strictEqual(nextCalled, false, 'next() must NOT be called when no token is present');
      assert.strictEqual(statusCode, 401, 'Must return HTTP 401 Unauthorized');
      assert.strictEqual(responseBody?.message, 'Not authorized, no token');
      console.log('PASS: Missing token rejected with HTTP 401');
    }

    console.log('\nALL AUTH JWT ALGORITHM REGRESSION TESTS PASSED!');
  } finally {
    process.env.JWT_SECRET = origSecret;
    User.findById = origFindById;
    console.error = origConsoleError;
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
