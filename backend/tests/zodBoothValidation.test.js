// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/boothRoutes');
const validate = require('../src/middleware/validate');
const {
  bookBoothSchema,
  assignBoothSchema,
  updateBoothStatusSchema,
  addStaffSchema,
  updateStaffSchema
} = require('../src/schemas/boothSchema');

async function runTests() {
  console.log('Running zodBoothValidation regression tests...');

  // Helper to execute middleware with a mock req/res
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

  // 1. Verify route definitions and validation middleware wiring in boothRoutes
  {
    console.log('Test 1: Verify all 7 body-accepting routes have validate middleware wired');
    const expectedRoutes = [
      { path: '/book', method: 'post', schema: bookBoothSchema },
      { path: '/my-booth/staff', method: 'post', schema: addStaffSchema },
      { path: '/my-booth/staff/:staffId', method: 'put', schema: updateStaffSchema },
      { path: '/:boothId/staff', method: 'post', schema: addStaffSchema },
      { path: '/:boothId/staff/:staffId', method: 'put', schema: updateStaffSchema },
      { path: '/:id/status', method: 'put', schema: updateBoothStatusSchema },
      { path: '/assign-booth', method: 'put', schema: assignBoothSchema }
    ];

    for (const { path, method } of expectedRoutes) {
      const layer = router.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in boothRoutes`);

      const hasValidation = layer.route.stack.some(s => {
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse');
      });
      assert.strictEqual(hasValidation, true, `Route ${method.toUpperCase()} ${path} must have validate middleware`);
    }

    console.log('PASS: All 7 body-accepting booth routes have validate middleware wired');
  }

  // 2. Verify GET routes, DELETE routes, and param-only routes are completely unaffected
  {
    console.log('Test 2: Verify GET, DELETE, and approve/reject routes are unaffected by validation middleware');
    const nonBodyRoutes = [
      { path: '/my-booth/staff', method: 'get' },
      { path: '/my-booth/staff/:staffId', method: 'delete' },
      { path: '/:boothId/staff', method: 'get' },
      { path: '/:boothId/staff/:staffId', method: 'delete' },
      { path: '/my-booth', method: 'get' },
      { path: '/', method: 'get' },
      { path: '/admin/pending', method: 'get' },
      { path: '/admin/all', method: 'get' },
      { path: '/analytics', method: 'get' },
      { path: '/expo/:expoId', method: 'get' },
      { path: '/:id/approve', method: 'put' },
      { path: '/:id/reject', method: 'put' }
    ];

    for (const { path, method } of nonBodyRoutes) {
      const layer = router.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist`);

      const hasValidation = layer.route.stack.some(s => {
        const fnStr = s.handle.toString();
        return fnStr.includes('schema.parse');
      });
      assert.strictEqual(hasValidation, false, `Route ${method.toUpperCase()} ${path} must NOT include validation middleware`);
    }

    console.log('PASS: GET, DELETE, and param-only routes are unaffected by validation middleware');
  }

  // 3. Test bookBoothSchema
  {
    console.log('Test 3: bookBoothSchema - real exhibitor claim payload passes');
    const bookMiddleware = validate(bookBoothSchema);

    const exhibitorPayload = {
      expoId: '65f1234567890abcdef12345',
      boothNumber: 12
    };
    const res1 = runMiddleware(bookMiddleware, exhibitorPayload);
    assert.strictEqual(res1.nextCalled, true, 'Real exhibitor claim payload must call next()');
    assert.strictEqual(res1.resStatus, null);

    // Exhibitor with string boothNumber
    const exhibitorStringNum = {
      expoId: '65f1234567890abcdef12345',
      boothNumber: '12'
    };
    const res2 = runMiddleware(bookMiddleware, exhibitorStringNum);
    assert.strictEqual(res2.nextCalled, true, 'Exhibitor with string boothNumber must call next()');

    console.log('Test 4: bookBoothSchema - real admin inventory payload passes');
    const adminAutoAssign = {
      expoId: '65f1234567890abcdef12345'
    };
    const res3 = runMiddleware(bookMiddleware, adminAutoAssign);
    assert.strictEqual(res3.nextCalled, true, 'Admin auto-assign payload must call next()');

    const adminExplicit = {
      expoId: '65f1234567890abcdef12345',
      boothNumber: 5,
      companyName: 'TechCorp Innovations',
      description: 'Corner booth with power hookup'
    };
    const res4 = runMiddleware(bookMiddleware, adminExplicit);
    assert.strictEqual(res4.nextCalled, true, 'Admin explicit inventory payload must call next()');

    console.log('Test 5: bookBoothSchema - missing expoId and wrong-type fields return 400 { errors }');
    const missingExpoId = { boothNumber: 12 };
    const resMissing = runMiddleware(bookMiddleware, missingExpoId);
    assert.strictEqual(resMissing.nextCalled, false);
    assert.strictEqual(resMissing.resStatus, 400);
    assert(Array.isArray(resMissing.resData.errors) && resMissing.resData.errors.length > 0);

    const wrongTypeExpoId = { expoId: 12345, boothNumber: 12 };
    const resWrongType = runMiddleware(bookMiddleware, wrongTypeExpoId);
    assert.strictEqual(resWrongType.nextCalled, false);
    assert.strictEqual(resWrongType.resStatus, 400);
    assert(Array.isArray(resWrongType.resData.errors));

    const wrongTypeBoothNumber = { expoId: '65f123', boothNumber: { invalid: true } };
    const resWrongBoothNum = runMiddleware(bookMiddleware, wrongTypeBoothNumber);
    assert.strictEqual(resWrongBoothNum.nextCalled, false);
    assert.strictEqual(resWrongBoothNum.resStatus, 400);
    assert(Array.isArray(resWrongBoothNum.resData.errors));

    console.log('PASS: bookBoothSchema validation passes valid and rejects invalid payloads');
  }

  // 4. Test assignBoothSchema
  {
    console.log('Test 6: assignBoothSchema - real assign payload passes');
    const assignMiddleware = validate(assignBoothSchema);

    const realAssign = {
      userId: '65f111111111111111111111',
      boothId: '65f222222222222222222222'
    };
    const res1 = runMiddleware(assignMiddleware, realAssign);
    assert.strictEqual(res1.nextCalled, true, 'Real assign payload must call next()');
    assert.strictEqual(res1.resStatus, null);

    console.log('Test 7: assignBoothSchema - missing/wrong-typed fields return 400 { errors }');
    const missingUser = { boothId: '65f222' };
    const resMissingUser = runMiddleware(assignMiddleware, missingUser);
    assert.strictEqual(resMissingUser.nextCalled, false);
    assert.strictEqual(resMissingUser.resStatus, 400);
    assert(Array.isArray(resMissingUser.resData.errors));

    const missingBooth = { userId: '65f111' };
    const resMissingBooth = runMiddleware(assignMiddleware, missingBooth);
    assert.strictEqual(resMissingBooth.nextCalled, false);
    assert.strictEqual(resMissingBooth.resStatus, 400);
    assert(Array.isArray(resMissingBooth.resData.errors));

    const wrongTypeUser = { userId: 99999, boothId: '65f222' };
    const resWrongUser = runMiddleware(assignMiddleware, wrongTypeUser);
    assert.strictEqual(resWrongUser.nextCalled, false);
    assert.strictEqual(resWrongUser.resStatus, 400);
    assert(Array.isArray(resWrongUser.resData.errors));

    console.log('PASS: assignBoothSchema validation passes valid and rejects invalid payloads');
  }

  // 5. Test updateBoothStatusSchema
  {
    console.log('Test 8: updateBoothStatusSchema - valid enum statuses pass');
    const statusMiddleware = validate(updateBoothStatusSchema);

    const validStatuses = ['pending', 'approved', 'rejected', 'available', 'reserved', 'occupied'];
    for (const status of validStatuses) {
      const res = runMiddleware(statusMiddleware, { status });
      assert.strictEqual(res.nextCalled, true, `Status '${status}' must pass schema validation`);
      assert.strictEqual(res.resStatus, null);
    }

    console.log('Test 9: updateBoothStatusSchema - invalid or missing status returns 400 { errors }');
    const invalidStatus = { status: 'destroyed' };
    const resInvalid = runMiddleware(statusMiddleware, invalidStatus);
    assert.strictEqual(resInvalid.nextCalled, false);
    assert.strictEqual(resInvalid.resStatus, 400);
    assert(Array.isArray(resInvalid.resData.errors));

    const missingStatus = {};
    const resMissing = runMiddleware(statusMiddleware, missingStatus);
    assert.strictEqual(resMissing.nextCalled, false);
    assert.strictEqual(resMissing.resStatus, 400);
    assert(Array.isArray(resMissing.resData.errors));

    const wrongTypeStatus = { status: 123 };
    const resWrongType = runMiddleware(statusMiddleware, wrongTypeStatus);
    assert.strictEqual(resWrongType.nextCalled, false);
    assert.strictEqual(resWrongType.resStatus, 400);
    assert(Array.isArray(resWrongType.resData.errors));

    console.log('PASS: updateBoothStatusSchema validation passes valid and rejects invalid statuses');
  }

  // 6. Test addStaffSchema & updateStaffSchema
  {
    console.log('Test 10: addStaffSchema / updateStaffSchema - real staff form payload passes');
    const addStaffMiddleware = validate(addStaffSchema);
    const updateStaffMiddleware = validate(updateStaffSchema);

    const realStaffPayload = {
      name: 'Ali Khan',
      email: 'ali@company.com',
      designation: 'Sales Executive'
    };

    const resAdd = runMiddleware(addStaffMiddleware, realStaffPayload);
    assert.strictEqual(resAdd.nextCalled, true, 'Real staff form payload must pass add validation');
    assert.strictEqual(resAdd.resStatus, null);

    const resUpdate = runMiddleware(updateStaffMiddleware, realStaffPayload);
    assert.strictEqual(resUpdate.nextCalled, true, 'Real staff form payload must pass update validation');
    assert.strictEqual(resUpdate.resStatus, null);

    console.log('Test 11: addStaffSchema - missing fields return 400 { errors }');
    const missingName = { email: 'ali@company.com', designation: 'Sales' };
    const resMissingName = runMiddleware(addStaffMiddleware, missingName);
    assert.strictEqual(resMissingName.nextCalled, false);
    assert.strictEqual(resMissingName.resStatus, 400);
    assert(Array.isArray(resMissingName.resData.errors));

    const missingEmail = { name: 'Ali', designation: 'Sales' };
    const resMissingEmail = runMiddleware(addStaffMiddleware, missingEmail);
    assert.strictEqual(resMissingEmail.nextCalled, false);
    assert.strictEqual(resMissingEmail.resStatus, 400);
    assert(Array.isArray(resMissingEmail.resData.errors));

    const missingDesignation = { name: 'Ali', email: 'ali@company.com' };
    const resMissingDesig = runMiddleware(addStaffMiddleware, missingDesignation);
    assert.strictEqual(resMissingDesig.nextCalled, false);
    assert.strictEqual(resMissingDesig.resStatus, 400);
    assert(Array.isArray(resMissingDesig.resData.errors));

    console.log('Test 12: addStaffSchema - invalid email format returns 400 { errors }');
    const invalidEmail = {
      name: 'Ali Khan',
      email: 'not-a-valid-email-string',
      designation: 'Sales Executive'
    };
    const resInvalidEmail = runMiddleware(addStaffMiddleware, invalidEmail);
    assert.strictEqual(resInvalidEmail.nextCalled, false);
    assert.strictEqual(resInvalidEmail.resStatus, 400);
    assert(Array.isArray(resInvalidEmail.resData.errors));
    assert(resInvalidEmail.resData.errors.some(e => e.includes('Invalid email address')));

    console.log('Test 13: addStaffSchema - wrong-typed field returns 400 { errors }');
    const wrongTypeName = {
      name: 12345,
      email: 'ali@company.com',
      designation: 'Sales Executive'
    };
    const resWrongName = runMiddleware(addStaffMiddleware, wrongTypeName);
    assert.strictEqual(resWrongName.nextCalled, false);
    assert.strictEqual(resWrongName.resStatus, 400);
    assert(Array.isArray(resWrongName.resData.errors));

    console.log('PASS: Staff schemas pass valid and reject invalid payloads');
  }

  // 7. Test unknown extra fields allowed on all schemas
  {
    console.log('Test 14: Unknown extra fields do NOT crash or fail validation on any schema');
    const bookRes = runMiddleware(validate(bookBoothSchema), {
      expoId: 'expo_123',
      boothNumber: 1,
      extraField: 'allowed',
      _id: 'mongo_123'
    });
    assert.strictEqual(bookRes.nextCalled, true, 'bookBoothSchema must allow extra fields');

    const assignRes = runMiddleware(validate(assignBoothSchema), {
      userId: 'user_123',
      boothId: 'booth_123',
      adminNote: 'urgent'
    });
    assert.strictEqual(assignRes.nextCalled, true, 'assignBoothSchema must allow extra fields');

    const statusRes = runMiddleware(validate(updateBoothStatusSchema), {
      status: 'approved',
      reason: 'manual approval'
    });
    assert.strictEqual(statusRes.nextCalled, true, 'updateBoothStatusSchema must allow extra fields');

    const staffRes = runMiddleware(validate(addStaffSchema), {
      name: 'Ali',
      email: 'ali@company.com',
      designation: 'Sales',
      phone: '+1234567890',
      avatarUrl: 'https://example.com/pic.jpg'
    });
    assert.strictEqual(staffRes.nextCalled, true, 'addStaffSchema must allow extra fields');

    console.log('PASS: Unknown extra fields are safely permitted across all schemas');
  }

  console.log('\nAll zodBoothValidation regression tests PASSED successfully!');
}

runTests().catch(err => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
