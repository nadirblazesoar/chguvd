const assert = require('assert');
const inventoryRouter = require('../src/routes/inventoryRoutes');
const authRouter = require('../src/routes/authRoutes');

const validate = require('../src/middleware/validate');
const { createInventorySchema, updateInventorySchema } = require('../src/schemas/inventorySchema');
const { forgotPasswordSchema, resetPasswordSchema, updateProfileSchema } = require('../src/schemas/authSchema');

async function runTests() {
  console.log('Running zodCompletionValidation regression tests...');

  // Helper to execute middleware with mock req/res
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

  // 1. Inventory Routes Wiring
  {
    console.log('Test 1: Verify inventoryRoutes validation wiring');
    const postRoute = inventoryRouter.stack.find(l => l.route && l.route.path === '/' && l.route.methods.post);
    assert(postRoute, 'POST / route must exist');
    assert(postRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'POST / must have validate middleware');

    const putRoute = inventoryRouter.stack.find(l => l.route && l.route.path === '/:id' && l.route.methods.put);
    assert(putRoute, 'PUT /:id route must exist');
    assert(putRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'PUT /:id must have validate middleware');

    // GET & DELETE routes should not have validate middleware
    const getMyRoute = inventoryRouter.stack.find(l => l.route && l.route.path === '/my-inventory' && l.route.methods.get);
    assert(getMyRoute, 'GET /my-inventory route must exist');
    assert(!getMyRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'GET /my-inventory must NOT have validate middleware');

    const getBoothRoute = inventoryRouter.stack.find(l => l.route && l.route.path === '/booth/:boothId' && l.route.methods.get);
    assert(getBoothRoute, 'GET /booth/:boothId route must exist');
    assert(!getBoothRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'GET /booth/:boothId must NOT have validate middleware');

    const delRoute = inventoryRouter.stack.find(l => l.route && l.route.path === '/:id' && l.route.methods.delete);
    assert(delRoute, 'DELETE /:id route must exist');
    assert(!delRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'DELETE /:id must NOT have validate middleware');
  }

  // 2. Auth Routes Wiring
  {
    console.log('Test 2: Verify authRoutes validation wiring');
    const forgotRoute = authRouter.stack.find(l => l.route && l.route.path === '/forgotpassword' && l.route.methods.post);
    assert(forgotRoute, 'POST /forgotpassword route must exist');
    assert(forgotRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'POST /forgotpassword must have validate middleware');

    const resetRoute = authRouter.stack.find(l => l.route && l.route.path === '/resetpassword/:token' && l.route.methods.put);
    assert(resetRoute, 'PUT /resetpassword/:token route must exist');
    assert(resetRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'PUT /resetpassword/:token must have validate middleware');

    const putProfileRoute = authRouter.stack.find(l => l.route && l.route.path === '/profile' && l.route.methods.put);
    assert(putProfileRoute, 'PUT /profile route must exist');
    assert(putProfileRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'PUT /profile must have validate middleware');

    const patchProfileRoute = authRouter.stack.find(l => l.route && l.route.path === '/profile' && l.route.methods.patch);
    assert(patchProfileRoute, 'PATCH /profile route must exist');
    assert(patchProfileRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'PATCH /profile must have validate middleware');

    // GET /profile and upload-logo must NOT have schema.parse validate
    const getProfileRoute = authRouter.stack.find(l => l.route && l.route.path === '/profile' && l.route.methods.get);
    assert(getProfileRoute, 'GET /profile route must exist');
    assert(!getProfileRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'GET /profile must NOT have validate middleware');

    const uploadLogoRoute = authRouter.stack.find(l => l.route && l.route.path === '/upload-logo' && l.route.methods.post);
    assert(uploadLogoRoute, 'POST /upload-logo route must exist');
    assert(!uploadLogoRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'POST /upload-logo must NOT have validate middleware');
  }

  // 3. Inventory Validation Behavior
  {
    console.log('Test 3: Inventory schemas validation behavior');
    const createMw = validate(createInventorySchema);
    const updateMw = validate(updateInventorySchema);

    // Valid create equipment payload
    const validCreate = {
      boothId: '65f1234567890abcdef12345',
      equipmentName: 'HD Projector 4K',
      category: 'Electronics',
      quantity: 2,
      powerConsumption: 350,
      status: 'Pending',
      serialNumber: 'PROJ-9988',
      description: 'Main presentation projector'
    };
    const resValidCreate = runMiddleware(createMw, validCreate);
    assert.strictEqual(resValidCreate.nextCalled, true, 'Valid create inventory payload must call next()');
    assert.strictEqual(resValidCreate.resStatus, null);

    // Missing boothId
    const missingBooth = { equipmentName: 'Speaker', category: 'Electronics' };
    const resMissingBooth = runMiddleware(createMw, missingBooth);
    assert.strictEqual(resMissingBooth.nextCalled, false);
    assert.strictEqual(resMissingBooth.resStatus, 400);
    assert(Array.isArray(resMissingBooth.resData.errors), 'Errors must be an array');
    assert(resMissingBooth.resData.errors.some(e => e.includes('Booth ID')), 'Error must mention Booth ID');

    // Missing equipmentName
    const missingName = { boothId: '65f1234567890abcdef12345', category: 'Displays' };
    const resMissingName = runMiddleware(createMw, missingName);
    assert.strictEqual(resMissingName.nextCalled, false);
    assert.strictEqual(resMissingName.resStatus, 400);
    assert(resMissingName.resData.errors.some(e => e.includes('Equipment Name')), 'Error must mention Equipment Name');

    // Invalid category
    const invalidCat = { boothId: '65f1234567890abcdef12345', equipmentName: 'Chair', category: 'InvalidCategory' };
    const resInvalidCat = runMiddleware(createMw, invalidCat);
    assert.strictEqual(resInvalidCat.nextCalled, false);
    assert.strictEqual(resInvalidCat.resStatus, 400);

    // Invalid quantity (< 1)
    const invalidQty = { boothId: '65f1234567890abcdef12345', equipmentName: 'Table', category: 'Furniture', quantity: 0 };
    const resInvalidQty = runMiddleware(createMw, invalidQty);
    assert.strictEqual(resInvalidQty.nextCalled, false);
    assert.strictEqual(resInvalidQty.resStatus, 400);

    // Valid update equipment payload
    const validUpdate = {
      equipmentName: 'Upgraded 4K Projector',
      status: 'In Use',
      quantity: 3
    };
    const resValidUpdate = runMiddleware(updateMw, validUpdate);
    assert.strictEqual(resValidUpdate.nextCalled, true, 'Valid update inventory payload must call next()');
    assert.strictEqual(resValidUpdate.resStatus, null);

    // Invalid update status
    const invalidUpdateStatus = { status: 'Discarded' };
    const resInvalidStatus = runMiddleware(updateMw, invalidUpdateStatus);
    assert.strictEqual(resInvalidStatus.nextCalled, false);
    assert.strictEqual(resInvalidStatus.resStatus, 400);
  }

  // 4. Password-Reset Validation Behavior
  {
    console.log('Test 4: Password-Reset schemas validation behavior');
    const forgotMw = validate(forgotPasswordSchema);
    const resetMw = validate(resetPasswordSchema);

    // Valid forgotpassword payload
    const validForgot = { email: 'exhibitor@example.com' };
    const resValidForgot = runMiddleware(forgotMw, validForgot);
    assert.strictEqual(resValidForgot.nextCalled, true, 'Valid email must call next()');
    assert.strictEqual(resValidForgot.resStatus, null);

    // Missing email in forgotpassword
    const missingEmail = {};
    const resMissingEmail = runMiddleware(forgotMw, missingEmail);
    assert.strictEqual(resMissingEmail.nextCalled, false);
    assert.strictEqual(resMissingEmail.resStatus, 400);
    assert(Array.isArray(resMissingEmail.resData.errors));

    // Malformed email in forgotpassword
    const badEmail = { email: 'not-a-valid-email' };
    const resBadEmail = runMiddleware(forgotMw, badEmail);
    assert.strictEqual(resBadEmail.nextCalled, false);
    assert.strictEqual(resBadEmail.resStatus, 400);
    assert(resBadEmail.resData.errors.some(e => e.toLowerCase().includes('email')));

    // Valid resetpassword payload
    const validReset = { password: 'newSecurePassword123' };
    const resValidReset = runMiddleware(resetMw, validReset);
    assert.strictEqual(resValidReset.nextCalled, true, 'Valid password must call next()');
    assert.strictEqual(resValidReset.resStatus, null);

    // Valid resetpassword with confirmPassword
    const validResetWithConfirm = { password: 'newSecurePassword123', confirmPassword: 'newSecurePassword123' };
    const resValidResetConfirm = runMiddleware(resetMw, validResetWithConfirm);
    assert.strictEqual(resValidResetConfirm.nextCalled, true);

    // Short password (< 6 chars)
    const shortPassword = { password: '123' };
    const resShortPassword = runMiddleware(resetMw, shortPassword);
    assert.strictEqual(resShortPassword.nextCalled, false);
    assert.strictEqual(resShortPassword.resStatus, 400);
    assert(resShortPassword.resData.errors.some(e => e.includes('6')));

    // Missing password
    const missingPassword = {};
    const resMissingPassword = runMiddleware(resetMw, missingPassword);
    assert.strictEqual(resMissingPassword.nextCalled, false);
    assert.strictEqual(resMissingPassword.resStatus, 400);
  }

  // 5. Profile Update Validation Behavior
  {
    console.log('Test 5: Profile update schema validation behavior');
    const profileMw = validate(updateProfileSchema);

    // Flat payload matching ExhibitorProfile.jsx
    const flatProfile = {
      companyName: 'Apex Innovations',
      description: 'Cutting edge electronics provider',
      website: 'https://apex.example.com'
    };
    const resFlatProfile = runMiddleware(profileMw, flatProfile);
    assert.strictEqual(resFlatProfile.nextCalled, true, 'Flat profile payload must call next()');
    assert.strictEqual(resFlatProfile.resStatus, null);

    // Nested payload matching ExhibitorProfileManagement.jsx
    const nestedProfile = {
      name: 'John Doe',
      email: 'john@apex.example.com',
      companyDetails: {
        companyName: 'Apex Innovations',
        description: 'Cutting edge electronics provider',
        logoUrl: '/uploads/logo-123.png',
        website: 'https://apex.example.com',
        address: '123 Tech Blvd'
      },
      contactInfo: {
        phone: '+1-555-0199',
        website: 'https://apex.example.com'
      }
    };
    const resNestedProfile = runMiddleware(profileMw, nestedProfile);
    assert.strictEqual(resNestedProfile.nextCalled, true, 'Nested profile payload must call next()');
    assert.strictEqual(resNestedProfile.resStatus, null);

    // Empty object (partial update / no changes)
    const emptyProfile = {};
    const resEmptyProfile = runMiddleware(profileMw, emptyProfile);
    assert.strictEqual(resEmptyProfile.nextCalled, true, 'Empty profile object must call next()');

    // Extra unknown fields allowed (e.g. role: 'admin' passthrough to controller)
    const extraFields = { name: 'John Doe', role: 'admin', customField: 42 };
    const resExtra = runMiddleware(profileMw, extraFields);
    assert.strictEqual(resExtra.nextCalled, true, 'Extra unknown fields must be passed through');
  }

  console.log('ALL ZOD COMPLETION VALIDATION TESTS PASSED!');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
