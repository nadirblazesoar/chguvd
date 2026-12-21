const assert = require('assert');
const sessionRouter = require('../src/routes/sessionRoutes');
const workshopRouter = require('../src/routes/workshopRoutes');
const validate = require('../src/middleware/validate');
const {
  createSessionSchema,
  updateSessionSchema,
  registerSessionSchema
} = require('../src/schemas/sessionSchema');
const {
  createWorkshopSchema,
  updateWorkshopSchema,
  registerWorkshopSchema
} = require('../src/schemas/workshopSchema');

async function runTests() {
  console.log('Running zodSessionWorkshopValidation regression tests...');

  // Helper to run middleware with mock req/res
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

  // 1. Verify route definitions and validation middleware wiring in sessionRoutes
  {
    console.log('Test 1: Verify sessionRoutes body-accepting routes have validate middleware wired');
    const expectedSessionRoutes = [
      { path: '/', method: 'post' },
      { path: '/:id', method: 'put' },
      { path: '/:id/register', method: 'post' }
    ];

    for (const { path, method } of expectedSessionRoutes) {
      const layer = sessionRouter.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in sessionRoutes`);

      const hasValidation = layer.route.stack.some(s => {
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse');
      });
      assert.strictEqual(hasValidation, true, `Route ${method.toUpperCase()} ${path} must have validate middleware in sessionRoutes`);
    }

    console.log('PASS: sessionRoutes body-accepting routes have validate middleware wired');
  }

  // 2. Verify sessionRoutes GET/DELETE and non-body routes are unaffected
  {
    console.log('Test 2: Verify sessionRoutes GET/DELETE and bookmark routes are unaffected');
    const nonBodySessionRoutes = [
      { path: '/', method: 'get' },
      { path: '/:id', method: 'get' },
      { path: '/:id', method: 'delete' },
      { path: '/date/:date', method: 'get' },
      { path: '/:id/bookmark', method: 'post' },
      { path: '/:id/unbookmark', method: 'post' }
    ];

    for (const { path, method } of nonBodySessionRoutes) {
      const layer = sessionRouter.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in sessionRoutes`);

      const hasValidation = layer.route.stack.some(s => {
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse');
      });
      assert.strictEqual(hasValidation, false, `Route ${method.toUpperCase()} ${path} must NOT include validation middleware`);
    }

    console.log('PASS: sessionRoutes GET, DELETE, and bookmark routes are unaffected');
  }

  // 3. Verify workshopRoutes wiring and unaffected routes
  {
    console.log('Test 3: Verify workshopRoutes body-accepting routes have validate middleware wired');
    const expectedWorkshopRoutes = [
      { path: '/', method: 'post' },
      { path: '/:id', method: 'put' },
      { path: '/:id/register', method: 'post' }
    ];

    for (const { path, method } of expectedWorkshopRoutes) {
      const layer = workshopRouter.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in workshopRoutes`);

      const hasValidation = layer.route.stack.some(s => {
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse');
      });
      assert.strictEqual(hasValidation, true, `Route ${method.toUpperCase()} ${path} must have validate middleware in workshopRoutes`);
    }

    console.log('Test 4: Verify workshopRoutes GET and DELETE routes are unaffected');
    const nonBodyWorkshopRoutes = [
      { path: '/public', method: 'get' },
      { path: '/expo/:expoId', method: 'get' },
      { path: '/user/registered', method: 'get' },
      { path: '/:id/unregister', method: 'post' },
      { path: '/', method: 'get' },
      { path: '/:id', method: 'get' },
      { path: '/:id', method: 'delete' }
    ];

    for (const { path, method } of nonBodyWorkshopRoutes) {
      const layer = workshopRouter.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in workshopRoutes`);

      const hasValidation = layer.route.stack.some(s => {
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse');
      });
      assert.strictEqual(hasValidation, false, `Route ${method.toUpperCase()} ${path} must NOT include validation middleware`);
    }

    console.log('PASS: workshopRoutes GET, DELETE, and unregister routes are unaffected');
  }

  // 4. Test createSessionSchema and updateSessionSchema
  {
    console.log('Test 5: createSessionSchema - real session create payload passes');
    const createSessionMiddleware = validate(createSessionSchema);

    const realSessionCreate = {
      expoId: '65f1234567890abcdef12345',
      title: 'Keynote: The Future of Quantum Computing',
      speaker: 'Dr. Jane Smith',
      location: 'Main Auditorium',
      description: 'An in-depth look into quantum breakthroughs',
      startTime: '2026-11-15T09:00',
      endTime: '2026-11-15T10:30'
    };

    const res1 = runMiddleware(createSessionMiddleware, realSessionCreate);
    assert.strictEqual(res1.nextCalled, true, 'Real session create payload must call next()');
    assert.strictEqual(res1.resStatus, null);

    console.log('Test 6: updateSessionSchema - partial and full update payloads pass');
    const updateSessionMiddleware = validate(updateSessionSchema);

    const partialUpdate = {
      location: 'Hall B - Room 204'
    };
    const resPartial = runMiddleware(updateSessionMiddleware, partialUpdate);
    assert.strictEqual(resPartial.nextCalled, true, 'Partial update payload must call next()');

    // Frontend ScheduleManagementPanel sends full form including expoId
    const frontendFullUpdate = {
      ...realSessionCreate,
      location: 'Hall C'
    };
    const resFull = runMiddleware(updateSessionMiddleware, frontendFullUpdate);
    assert.strictEqual(resFull.nextCalled, true, 'Frontend full update payload must call next()');

    console.log('Test 7: createSessionSchema - missing required field returns 400 { errors }');
    const missingTitle = {
      expoId: '65f1234567890abcdef12345',
      speaker: 'Dr. Jane Smith',
      location: 'Main Auditorium',
      startTime: '2026-11-15T09:00',
      endTime: '2026-11-15T10:30'
    };
    const resMissing = runMiddleware(createSessionMiddleware, missingTitle);
    assert.strictEqual(resMissing.nextCalled, false);
    assert.strictEqual(resMissing.resStatus, 400);
    assert(Array.isArray(resMissing.resData.errors) && resMissing.resData.errors.length > 0);

    console.log('Test 8: createSessionSchema - wrong-typed field and invalid date return 400 { errors }');
    const wrongTypeSpeaker = {
      ...realSessionCreate,
      speaker: 12345
    };
    const resWrongType = runMiddleware(createSessionMiddleware, wrongTypeSpeaker);
    assert.strictEqual(resWrongType.nextCalled, false);
    assert.strictEqual(resWrongType.resStatus, 400);
    assert(Array.isArray(resWrongType.resData.errors));

    const invalidDateSession = {
      ...realSessionCreate,
      startTime: 'not-a-valid-date-string'
    };
    const resInvalidDate = runMiddleware(createSessionMiddleware, invalidDateSession);
    assert.strictEqual(resInvalidDate.nextCalled, false);
    assert.strictEqual(resInvalidDate.resStatus, 400);
    assert(Array.isArray(resInvalidDate.resData.errors));

    console.log('PASS: session schemas validate correctly');
  }

  // 5. Test createWorkshopSchema (capacity only / maxAttendees only / both)
  {
    console.log('Test 9: createWorkshopSchema - capacity only, maxAttendees only, and both pass');
    const createWorkshopMiddleware = validate(createWorkshopSchema);

    const baseWorkshop = {
      expoId: '65f1234567890abcdef12345',
      title: 'Hands-on Cloud Architecture Lab',
      description: 'Build serverless microservices with real-time scaling',
      instructor: 'Alex Rivera',
      location: 'Lab Room 3B',
      startTime: '2026-11-15T14:00',
      endTime: '2026-11-15T16:00',
      category: 'Technical',
      level: 'Intermediate'
    };

    // Capacity only
    const withCapacityOnly = { ...baseWorkshop, capacity: 25 };
    const resCap = runMiddleware(createWorkshopMiddleware, withCapacityOnly);
    assert.strictEqual(resCap.nextCalled, true, 'Workshop with capacity only must call next()');

    // maxAttendees only
    const withMaxAttendeesOnly = { ...baseWorkshop, maxAttendees: 40 };
    const resMax = runMiddleware(createWorkshopMiddleware, withMaxAttendeesOnly);
    assert.strictEqual(resMax.nextCalled, true, 'Workshop with maxAttendees only must call next()');

    // Both capacity and maxAttendees (as sent by WorkshopManagementPanel.jsx)
    const withBoth = { ...baseWorkshop, capacity: 30, maxAttendees: 30 };
    const resBoth = runMiddleware(createWorkshopMiddleware, withBoth);
    assert.strictEqual(resBoth.nextCalled, true, 'Workshop with both capacity and maxAttendees must call next()');

    // Neither (controller/model default 50 applies)
    const withNeither = { ...baseWorkshop };
    const resNeither = runMiddleware(createWorkshopMiddleware, withNeither);
    assert.strictEqual(resNeither.nextCalled, true, 'Workshop with neither capacity nor maxAttendees must call next()');

    console.log('Test 10: updateWorkshopSchema - partial update passes');
    const updateWorkshopMiddleware = validate(updateWorkshopSchema);
    const partialWorkshopUpdate = { maxAttendees: 60, location: 'Lab Room 4A' };
    const resUpdate = runMiddleware(updateWorkshopMiddleware, partialWorkshopUpdate);
    assert.strictEqual(resUpdate.nextCalled, true, 'Partial workshop update must call next()');

    console.log('Test 11: createWorkshopSchema - missing required field returns 400 { errors }');
    const missingInstructor = {
      expoId: '65f1234567890abcdef12345',
      title: 'Hands-on Cloud Architecture Lab',
      description: 'Build serverless microservices',
      location: 'Lab Room 3B',
      startTime: '2026-11-15T14:00',
      endTime: '2026-11-15T16:00'
    };
    const resMissing = runMiddleware(createWorkshopMiddleware, missingInstructor);
    assert.strictEqual(resMissing.nextCalled, false);
    assert.strictEqual(resMissing.resStatus, 400);
    assert(Array.isArray(resMissing.resData.errors) && resMissing.resData.errors.length > 0);

    console.log('Test 12: createWorkshopSchema - wrong-type capacity returns 400 { errors }');
    const badCapacity = {
      ...baseWorkshop,
      capacity: 'not-a-number'
    };
    const resBadCap = runMiddleware(createWorkshopMiddleware, badCapacity);
    assert.strictEqual(resBadCap.nextCalled, false);
    assert.strictEqual(resBadCap.resStatus, 400);
    assert(Array.isArray(resBadCap.resData.errors));

    console.log('PASS: workshop schemas validate correctly');
  }

  // 6. Test registration endpoints with empty body
  {
    console.log('Test 13: registration schemas accept empty body calls');
    const sessionRegMiddleware = validate(registerSessionSchema);
    const workshopRegMiddleware = validate(registerWorkshopSchema);

    // Empty object body (standard fetch/axios post with empty body)
    const resSessionEmpty = runMiddleware(sessionRegMiddleware, {});
    assert.strictEqual(resSessionEmpty.nextCalled, true, 'Empty body must pass session registration validation');
    assert.strictEqual(resSessionEmpty.resStatus, null);

    const resWorkshopEmpty = runMiddleware(workshopRegMiddleware, {});
    assert.strictEqual(resWorkshopEmpty.nextCalled, true, 'Empty body must pass workshop registration validation');
    assert.strictEqual(resWorkshopEmpty.resStatus, null);

    // Undefined body
    const resSessionUndef = runMiddleware(sessionRegMiddleware, undefined);
    assert.strictEqual(resSessionUndef.nextCalled, true, 'Undefined body must pass session registration validation');

    const resWorkshopUndef = runMiddleware(workshopRegMiddleware, undefined);
    assert.strictEqual(resWorkshopUndef.nextCalled, true, 'Undefined body must pass workshop registration validation');

    // Non-object body returns 400
    const resBadBody = runMiddleware(workshopRegMiddleware, 'not-an-object');
    assert.strictEqual(resBadBody.nextCalled, false);
    assert.strictEqual(resBadBody.resStatus, 400);

    console.log('PASS: registration schemas accept empty/near-empty body and reject non-objects');
  }

  // 7. Test unknown extra fields allowed across all schemas
  {
    console.log('Test 14: Unknown extra fields do not crash or fail validation');
    const sessionWithExtras = {
      expoId: '65f1234567890abcdef12345',
      title: 'Session',
      speaker: 'Speaker',
      location: 'Loc',
      startTime: '2026-11-15T09:00',
      endTime: '2026-11-15T10:00',
      extraMetadata: 'allowed',
      _id: 'mongo_123',
      __v: 0
    };
    const resSessionExtra = runMiddleware(validate(createSessionSchema), sessionWithExtras);
    assert.strictEqual(resSessionExtra.nextCalled, true);

    const workshopWithExtras = {
      expoId: '65f1234567890abcdef12345',
      title: 'Workshop',
      description: 'Desc',
      instructor: 'Inst',
      location: 'Loc',
      startTime: '2026-11-15T14:00',
      endTime: '2026-11-15T16:00',
      customTag: 'cloud-native',
      _id: 'mongo_456'
    };
    const resWorkshopExtra = runMiddleware(validate(createWorkshopSchema), workshopWithExtras);
    assert.strictEqual(resWorkshopExtra.nextCalled, true);

    console.log('PASS: Unknown extra fields safely permitted');
  }

  console.log('\nAll zodSessionWorkshopValidation regression tests PASSED successfully!');
}

runTests().catch(err => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
