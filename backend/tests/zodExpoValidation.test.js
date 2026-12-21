// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/expoRoutes');
const validate = require('../src/middleware/validate');
const { createExpoSchema, updateExpoSchema } = require('../src/schemas/expoSchema');

async function runTests() {
  console.log('Running zodExpoValidation regression tests...');

  // 1. Verify route definitions and validation middleware wiring in expoRoutes
  {
    console.log('Test 1: Verify POST / and PUT /:id have validate middleware registered');
    const postRoute = router.stack.find(l => l.route && l.route.path === '/' && l.route.methods.post);
    assert(postRoute, 'POST / route must exist');
    assert.strictEqual(postRoute.route.stack.length, 4, 'POST / must have protect, authorize, validate, createExpo');

    const putRoute = router.stack.find(l => l.route && l.route.path === '/:id' && l.route.methods.put);
    assert(putRoute, 'PUT /:id route must exist');
    assert.strictEqual(putRoute.route.stack.length, 4, 'PUT /:id must have protect, authorize, validate, updateExpo');

    console.log('PASS: Route stack layers for POST / and PUT /:id are properly registered');
  }

  // 2. Verify GET routes and DELETE route are completely unaffected by validation middleware
  {
    console.log('Test 2: Verify GET routes and DELETE route are completely unaffected by validation middleware');
    const nonBodyRoutes = [
      { path: '/public', method: 'get' },
      { path: '/', method: 'get' },
      { path: '/:id', method: 'delete' },
      { path: '/:expoId/schedule', method: 'get' },
      { path: '/:expoId/exhibitors', method: 'get' }
    ];

    for (const { path, method } of nonBodyRoutes) {
      const layer = router.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `${method.toUpperCase()} ${path} must exist`);

      // Ensure no layer in route stack is validation middleware (validate returns an anonymous or named handler that checks req.body)
      const hasValidation = layer.route.stack.some(s => {
        // validate(schema) creates a middleware that parses schema
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse') || fnStr.includes('createExpoSchema') || fnStr.includes('updateExpoSchema');
      });
      assert.strictEqual(hasValidation, false, `${method.toUpperCase()} ${path} must NOT include validation middleware`);
    }

    console.log('PASS: GET and DELETE routes are unaffected by validation middleware');
  }

  // Helper to run middleware
  function runMiddleware(middleware, reqBody) {
    let resStatus = null;
    let resData = null;
    let nextCalled = false;

    const req = { body: reqBody };
    const res = {
      status(code) {
        resStatus = code;
        return this;
      },
      json(data) {
        resData = data;
        return this;
      }
    };

    middleware(req, res, () => {
      nextCalled = true;
    });

    return { resStatus, resData, nextCalled };
  }

  // 3. POST / validation with createExpoSchema
  {
    console.log('Test 3: Valid create payload matching frontend succeeds');
    const createMiddleware = validate(createExpoSchema);

    const validPayload = {
      title: 'Global Tech Expo 2026',
      description: 'The premier annual technology exhibition showcasing AI, robotics, and software innovations.',
      date: '2026-11-15',
      location: 'Silicon Valley Convention Center',
      category: 'Tech',
      theme: 'Innovation'
    };

    const result = runMiddleware(createMiddleware, validPayload);
    assert.strictEqual(result.nextCalled, true, 'next() must be called for valid payload');
    assert.strictEqual(result.resStatus, null, 'res.status must not be called on valid payload');
    assert.strictEqual(result.resData, null, 'res.json must not be called on valid payload');

    console.log('PASS: Valid create payload succeeds');
  }

  {
    console.log('Test 4: Valid create payload with extra fields (from Landing edit form) succeeds without error');
    const createMiddleware = validate(createExpoSchema);

    const payloadWithExtras = {
      title: 'Global Tech Expo 2026',
      description: 'The premier annual technology exhibition',
      date: '2026-11-15T00:00:00.000Z',
      location: 'Silicon Valley Convention Center',
      _id: '65f1234567890abcdef12345',
      admin: '65f1234567890abcdef67890',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      __v: 0
    };

    const result = runMiddleware(createMiddleware, payloadWithExtras);
    assert.strictEqual(result.nextCalled, true, 'next() must be called when extra fields are present');
    assert.strictEqual(result.resStatus, null);

    console.log('PASS: Extra fields do not crash validation');
  }

  {
    console.log('Test 5: Payload missing required field (title) returns 400 with standard error shape');
    const createMiddleware = validate(createExpoSchema);

    const missingTitle = {
      description: 'The premier annual technology exhibition',
      date: '2026-11-15',
      location: 'Silicon Valley Convention Center'
    };

    const result = runMiddleware(createMiddleware, missingTitle);
    assert.strictEqual(result.nextCalled, false, 'next() must NOT be called when title is missing');
    assert.strictEqual(result.resStatus, 400, 'Must return HTTP 400');
    assert(result.resData && Array.isArray(result.resData.errors), 'Response must have errors array');
    assert(result.resData.errors.length > 0, 'errors array must not be empty');

    console.log('PASS: Missing title returns 400 with standard error shape');
  }

  {
    console.log('Test 6: Payload missing required field (date) returns 400 with standard error shape');
    const createMiddleware = validate(createExpoSchema);

    const missingDate = {
      title: 'Global Tech Expo 2026',
      description: 'The premier annual technology exhibition',
      location: 'Silicon Valley Convention Center'
    };

    const result = runMiddleware(createMiddleware, missingDate);
    assert.strictEqual(result.nextCalled, false, 'next() must NOT be called when date is missing');
    assert.strictEqual(result.resStatus, 400, 'Must return HTTP 400');
    assert(result.resData && Array.isArray(result.resData.errors), 'Response must have errors array');

    console.log('PASS: Missing date returns 400 with standard error shape');
  }

  {
    console.log('Test 7: Payload missing required field (location) returns 400 with standard error shape');
    const createMiddleware = validate(createExpoSchema);

    const missingLocation = {
      title: 'Global Tech Expo 2026',
      description: 'The premier annual technology exhibition',
      date: '2026-11-15'
    };

    const result = runMiddleware(createMiddleware, missingLocation);
    assert.strictEqual(result.nextCalled, false, 'next() must NOT be called when location is missing');
    assert.strictEqual(result.resStatus, 400, 'Must return HTTP 400');
    assert(result.resData && Array.isArray(result.resData.errors), 'Response must have errors array');

    console.log('PASS: Missing location returns 400 with standard error shape');
  }

  {
    console.log('Test 8: Payload with wrong-typed field (title as number) returns 400 with standard error shape');
    const createMiddleware = validate(createExpoSchema);

    const wrongTypeTitle = {
      title: 12345,
      description: 'The premier annual technology exhibition',
      date: '2026-11-15',
      location: 'Silicon Valley Convention Center'
    };

    const result = runMiddleware(createMiddleware, wrongTypeTitle);
    assert.strictEqual(result.nextCalled, false, 'next() must NOT be called for wrong-typed title');
    assert.strictEqual(result.resStatus, 400, 'Must return HTTP 400');
    assert(result.resData && Array.isArray(result.resData.errors), 'Response must have errors array');

    console.log('PASS: Wrong-typed title returns 400 with standard error shape');
  }

  {
    console.log('Test 9: Payload with wrong-typed field (date as invalid string) returns 400 with standard error shape');
    const createMiddleware = validate(createExpoSchema);

    const wrongDate = {
      title: 'Global Tech Expo 2026',
      description: 'The premier annual technology exhibition',
      date: 'not-a-valid-date-string',
      location: 'Silicon Valley Convention Center'
    };

    const result = runMiddleware(createMiddleware, wrongDate);
    assert.strictEqual(result.nextCalled, false, 'next() must NOT be called for invalid date string');
    assert.strictEqual(result.resStatus, 400, 'Must return HTTP 400');
    assert(result.resData && Array.isArray(result.resData.errors), 'Response must have errors array');
    assert(result.resData.errors.some(e => e.includes('Invalid date format')), 'Error message should indicate invalid date format');

    console.log('PASS: Invalid date string returns 400 with standard error shape');
  }

  // 4. PUT /:id validation with updateExpoSchema
  {
    console.log('Test 10: Valid update payload (partial update) succeeds');
    const updateMiddleware = validate(updateExpoSchema);

    const partialUpdate = {
      location: 'Updated Hall 9B'
    };

    const result = runMiddleware(updateMiddleware, partialUpdate);
    assert.strictEqual(result.nextCalled, true, 'next() must be called for valid partial update');
    assert.strictEqual(result.resStatus, null);

    console.log('PASS: Valid partial update succeeds');
  }

  {
    console.log('Test 11: Update payload with wrong-typed field (date as invalid string) returns 400');
    const updateMiddleware = validate(updateExpoSchema);

    const invalidDateUpdate = {
      date: 'invalid-date'
    };

    const result = runMiddleware(updateMiddleware, invalidDateUpdate);
    assert.strictEqual(result.nextCalled, false, 'next() must NOT be called for invalid date update');
    assert.strictEqual(result.resStatus, 400, 'Must return HTTP 400');
    assert(result.resData && Array.isArray(result.resData.errors), 'Response must have errors array');

    console.log('PASS: Invalid date in update returns 400 with standard error shape');
  }

  console.log('All zodExpoValidation tests PASSED successfully!');
}

runTests().catch(err => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
