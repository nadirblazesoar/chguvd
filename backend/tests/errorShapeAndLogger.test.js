const assert = require('assert');
const logger = require('../src/utils/logger');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Inquiry = require('../src/models/Inquiry');
const sessionRouter = require('../src/routes/sessionRoutes');
const inquiryRouter = require('../src/routes/inquiryRoutes');
const authRouter = require('../src/routes/authRoutes');

async function runTests() {
  console.log('Running errorShapeAndLogger regression tests...');

  const origEnv = process.env.NODE_ENV;
  const origConsoleLog = console.log;
  const origConsoleWarn = console.warn;
  const origConsoleError = console.error;

  try {
    // -------------------------------------------------------------------------
    // Test 1: Logger suppresses info/debug in production, allows warn/error
    // -------------------------------------------------------------------------
    {
      console.log('Test 1: Logger behavior in NODE_ENV=production');
      process.env.NODE_ENV = 'production';

      let logCalled = false;
      let warnCalled = false;
      let errorCalled = false;

      console.log = () => { logCalled = true; };
      console.warn = () => { warnCalled = true; };
      console.error = () => { errorCalled = true; };

      logger.info('Should not be emitted in production');
      assert.strictEqual(logCalled, false, 'logger.info must NOT emit in production');

      logger.debug('Should not be emitted in production');
      assert.strictEqual(logCalled, false, 'logger.debug must NOT emit in production');

      logger.warn('Warning in production');
      assert.strictEqual(warnCalled, true, 'logger.warn MUST emit in production');

      logger.error('Error in production');
      assert.strictEqual(errorCalled, true, 'logger.error MUST emit in production');

      console.log = origConsoleLog;
      console.warn = origConsoleWarn;
      console.error = origConsoleError;
    }

    // -------------------------------------------------------------------------
    // Test 2: Logger emits info/debug/warn/error in development
    // -------------------------------------------------------------------------
    {
      console.log('Test 2: Logger behavior in NODE_ENV=development');
      process.env.NODE_ENV = 'development';

      let logCalls = [];
      let warnCalls = [];
      let errorCalls = [];

      console.log = (...args) => { logCalls.push(args); };
      console.warn = (...args) => { warnCalls.push(args); };
      console.error = (...args) => { errorCalls.push(args); };

      logger.info('Info in dev');
      assert.strictEqual(logCalls.length, 1, 'logger.info must emit in development');

      logger.debug('Debug in dev');
      assert.strictEqual(logCalls.length, 2, 'logger.debug must emit in development');

      logger.warn('Warn in dev');
      assert.strictEqual(warnCalls.length, 1, 'logger.warn must emit in development');

      logger.error('Error in dev');
      assert.strictEqual(errorCalls.length, 1, 'logger.error must emit in development');
    }

    // Restore consoles for test output
    console.log = origConsoleLog;
    console.warn = origConsoleWarn;
    console.error = origConsoleError;

    // Helper to find route handler in router stack
    function getHandler(router, path, method) {
      const layer = router.stack.find(l => l.route && l.route.path === path && l.route.methods[method.toLowerCase()]);
      assert(layer, `Route ${method} ${path} must exist`);
      // Last middleware in stack is the controller handler
      return layer.route.stack[layer.route.stack.length - 1].handle;
    }

    // Helper mock response
    function createMockRes() {
      const res = {
        statusCode: 200,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(data) {
          this.body = data;
          return this;
        }
      };
      return res;
    }

    function invokeHandler(handler, req, res) {
      return new Promise((resolve) => {
        const next = (err) => {
          if (err) res.err = err;
          resolve();
        };
        const origJson = res.json.bind(res);
        res.json = (data) => {
          origJson(data);
          resolve();
        };
        handler(req, res, next);
      });
    }

    // -------------------------------------------------------------------------
    // Test 3: sessionRoutes normalized error responses
    // -------------------------------------------------------------------------
    {
      console.log('Test 3: Normalized error responses in sessionRoutes');
      const bookmarkHandler = getHandler(sessionRouter, '/:id/bookmark', 'post');
      const unbookmarkHandler = getHandler(sessionRouter, '/:id/unbookmark', 'post');
      const registerHandler = getHandler(sessionRouter, '/:id/register', 'post');

      // 3A. Bookmark - Session not found (404)
      {
        User.findById = async () => ({ _id: 'u1', bookmarkedSessions: [] });
        Session.findById = async () => null;

        const req = { user: { _id: 'u1' }, params: { id: 's999' } };
        const res = createMockRes();

        await invokeHandler(bookmarkHandler, req, res);
        assert.strictEqual(res.statusCode, 404);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.message, 'Session not found');
      }

      // 3B. Bookmark - Already bookmarked (400)
      {
        User.findById = async () => ({ _id: 'u1', bookmarkedSessions: ['s1'] });
        Session.findById = async () => ({ _id: 's1' });

        const req = { user: { _id: 'u1' }, params: { id: 's1' } };
        const res = createMockRes();

        await invokeHandler(bookmarkHandler, req, res);
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.message, 'Already bookmarked');
      }

      // 3C. Bookmark - Internal DB Error (500)
      {
        User.findById = async () => { throw new Error('DB connection drop'); };

        const req = { user: { _id: 'u1' }, params: { id: 's1' } };
        const res = createMockRes();

        await invokeHandler(bookmarkHandler, req, res);
        assert.strictEqual(res.statusCode, 500);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.message, 'DB connection drop');
      }

      // 3D. Unbookmark - Session not found (404)
      {
        User.findById = async () => ({ _id: 'u1', bookmarkedSessions: [] });
        Session.findById = async () => null;

        const req = { user: { _id: 'u1' }, params: { id: 's999' } };
        const res = createMockRes();

        await invokeHandler(unbookmarkHandler, req, res);
        assert.strictEqual(res.statusCode, 404);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.message, 'Session not found');
      }

      // 3E. Register session - Already registered (400)
      {
        User.findById = async () => ({ _id: 'u1', registeredSessions: ['s1'] });
        Session.findById = async () => ({ _id: 's1' });

        const req = { user: { _id: 'u1' }, params: { id: 's1' } };
        const res = createMockRes();

        await invokeHandler(registerHandler, req, res);
        assert.strictEqual(res.statusCode, 400);
        assert.strictEqual(res.body.success, false);
        assert.strictEqual(res.body.message, 'Already registered for this session');
      }
    }

    // -------------------------------------------------------------------------
    // Test 4: inquiryRoutes debug/all error normalization
    // -------------------------------------------------------------------------
    {
      console.log('Test 4: Normalized error response in inquiryRoutes GET /debug/all');
      const debugHandler = getHandler(inquiryRouter, '/debug/all', 'get');

      Inquiry.find = () => {
        return {
          populate: () => ({
            populate: () => ({
              lean: async () => { throw new Error('Inquiry DB query failure'); }
            })
          })
        };
      };

      const req = {};
      const res = createMockRes();

      await invokeHandler(debugHandler, req, res);
      assert.strictEqual(res.statusCode, 500);
      assert.strictEqual(res.body.success, false);
      assert.strictEqual(res.body.message, 'Inquiry DB query failure');
    }

    // -------------------------------------------------------------------------
    // Test 5: authRoutes GET /profile error normalization
    // -------------------------------------------------------------------------
    {
      console.log('Test 5: Normalized error response in authRoutes GET /profile');
      const profileHandler = getHandler(authRouter, '/profile', 'get');

      // User not found (404)
      User.findById = () => ({
        select: async () => null
      });

      const req = { user: { id: 'nonexistent-user' } };
      const res = createMockRes();

      await invokeHandler(profileHandler, req, res);
      assert.strictEqual(res.statusCode, 404);
      assert.strictEqual(res.body.success, false);
      assert.strictEqual(res.body.message, 'User not found');
    }

    console.log('ALL ERROR SHAPE AND LOGGER REGRESSION TESTS PASSED!');
  } finally {
    process.env.NODE_ENV = origEnv;
    console.log = origConsoleLog;
    console.warn = origConsoleWarn;
    console.error = origConsoleError;
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
