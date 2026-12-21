// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/boothRoutes');
const Booth = require('../src/models/Booth');
const User = require('../src/models/User');
const Expo = require('../src/models/Expo');

// Extract the PUT /assign-booth handler from the router stack
const routeLayer = router.stack.find(
  (layer) => layer.route && layer.route.path === '/assign-booth' && layer.route.methods.put
);
assert(routeLayer, 'Route PUT /assign-booth must be registered in boothRoutes');
const assignBoothHandler = routeLayer.route.stack[routeLayer.route.stack.length - 1].handle;
assert.strictEqual(typeof assignBoothHandler, 'function', 'assignBoothHandler must be a function');

async function runTests() {
  console.log('Running boothAssignOwnership regression tests...');

  const origBoothFindById = Booth.findById;
  const origBoothFindOne = Booth.findOne;
  const origBoothFindOneAndUpdate = Booth.findOneAndUpdate;
  const origUserFindById = User.findById;
  const origUserFindByIdAndUpdate = User.findByIdAndUpdate;
  const origExpoFindById = Expo.findById;

  try {
    // 1. Non-owning admin receives 403 and no assignment occurs
    {
      console.log('Test 1: Admin assigning a booth from another admin expo receives 403 with no assignment');
      let findOneAndUpdateCalled = false;
      let userUpdateCalled = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_expo_other');
        return {
          _id: 'booth_expo_other',
          expoId: 'expo_owned_by_admin_b',
          exhibitor: null,
          status: 'available'
        };
      };

      Expo.findById = async (expoId) => {
        assert.strictEqual(expoId, 'expo_owned_by_admin_b');
        return {
          _id: 'expo_owned_by_admin_b',
          title: 'Admin B Expo',
          admin: 'admin_b_id'
        };
      };

      User.findById = async () => {
        assert.fail('User.findById should not be called if admin expo-ownership check fails');
      };

      Booth.findOneAndUpdate = () => {
        findOneAndUpdateCalled = true;
      };

      User.findByIdAndUpdate = async () => {
        userUpdateCalled = true;
      };

      const req = {
        user: { id: 'admin_attacker_a', role: 'admin' },
        body: {
          boothId: 'booth_expo_other',
          userId: 'user_applicant'
        }
      };

      let resStatus = null;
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

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden for non-owning admin');
      assert.strictEqual(resData.success, false, 'Must indicate failure in JSON response');
      assert(
        resData.message && resData.message.includes('This booth does not belong to your expos'),
        'Must return clear access denied message: ' + resData.message
      );
      assert.strictEqual(findOneAndUpdateCalled, false, 'Booth must NOT be assigned by non-owning admin');
      assert.strictEqual(userUpdateCalled, false, 'User must NOT be updated by non-owning admin');
      console.log('PASS: Non-owning admin correctly rejected with 403 and no assignment');
    }

    // 2. Missing/non-existent expo returns 403
    {
      console.log('Test 2: Booth referencing non-existent expo returns 403');
      let findOneAndUpdateCalled = false;

      Booth.findById = async (id) => ({
        _id: id,
        expoId: 'expo_ghost',
        exhibitor: null,
        status: 'available'
      });

      Expo.findById = async () => null; // Expo does not exist

      Booth.findOneAndUpdate = () => {
        findOneAndUpdateCalled = true;
      };

      const req = {
        user: { id: 'admin_a_id', role: 'admin' },
        body: {
          boothId: 'booth_123',
          userId: 'user_applicant'
        }
      };

      let resStatus = null;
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

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden when expo is not found');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(findOneAndUpdateCalled, false);
      console.log('PASS: Non-existent expo rejected with 403');
    }

    // 3. Owning admin successfully assigns booth
    {
      console.log('Test 3: Owning admin assignment succeeds with HTTP 200 and updates booth and user');
      let findOneAndUpdateCalled = false;
      let userUpdated = false;

      Booth.findById = async (id) => ({
        _id: id,
        expoId: 'expo_owned_by_admin_a',
        exhibitor: null,
        status: 'available'
      });

      Expo.findById = async (expoId) => ({
        _id: expoId,
        title: 'Admin A Expo',
        admin: 'admin_a_id'
      });

      User.findById = async (id) => ({
        _id: id,
        name: 'Tech Corp',
        username: 'techcorp',
        companyDetails: { logoUrl: 'https://example.com/logo.png' }
      });

      Booth.findOne = async () => null; // No other booths owned by user

      Booth.findOneAndUpdate = (filter, update, opts) => {
        findOneAndUpdateCalled = true;
        assert.strictEqual(filter._id, 'booth_123');
        assert.strictEqual(update.exhibitor, 'user_applicant');
        assert.strictEqual(update.companyName, 'Tech Corp');
        assert.strictEqual(update.status, 'approved');
        return {
          populate: () => Promise.resolve({
            _id: 'booth_123',
            exhibitor: { name: 'Tech Corp', email: 'tech@example.com' },
            status: 'approved'
          })
        };
      };

      User.findByIdAndUpdate = async (id, update) => {
        userUpdated = true;
        assert.strictEqual(id, 'user_applicant');
        assert.strictEqual(update.boothId, 'booth_123');
        return Promise.resolve();
      };

      const req = {
        user: { id: 'admin_a_id', role: 'admin' },
        body: {
          boothId: 'booth_123',
          userId: 'user_applicant'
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
          return res;
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200 OK');
      assert.strictEqual(resData.success, true, 'Must indicate success');
      assert.strictEqual(findOneAndUpdateCalled, true, 'Booth must be updated');
      assert.strictEqual(userUpdated, true, 'User must be updated with boothId');
      console.log('PASS: Owning admin assignment succeeded');
    }

    // 4. Fix 4 guard: Owning admin attempting to assign occupied booth still returns 409
    {
      console.log('Test 4: Fix 4 guard intact - Target booth already assigned to another exhibitor returns 409');
      let findOneAndUpdateCalled = false;

      Booth.findById = async (id) => ({
        _id: id,
        expoId: 'expo_owned_by_admin_a',
        exhibitor: 'another_user_888',
        status: 'approved'
      });

      Expo.findById = async (expoId) => ({
        _id: expoId,
        admin: 'admin_a_id'
      });

      User.findById = async (id) => ({
        _id: id,
        name: 'Applicant User'
      });

      Booth.findOneAndUpdate = () => {
        findOneAndUpdateCalled = true;
      };

      const req = {
        user: { id: 'admin_a_id', role: 'admin' },
        body: {
          boothId: 'booth_123',
          userId: 'user_applicant'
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
          return res;
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409 for already assigned target booth');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(findOneAndUpdateCalled, false, 'Occupied booth must not be overwritten');
      console.log('PASS: Fix 4 occupied target guard intact (HTTP 409)');
    }

    // 5. Fix 4 guard: Owning admin assigning to exhibitor who already owns another booth returns 409
    {
      console.log('Test 5: Fix 4 guard intact - Exhibitor owning another booth returns 409');
      let findOneAndUpdateCalled = false;

      Booth.findById = async (id) => ({
        _id: id,
        expoId: 'expo_owned_by_admin_a',
        exhibitor: null,
        status: 'available'
      });

      Expo.findById = async (expoId) => ({
        _id: expoId,
        admin: 'admin_a_id'
      });

      User.findById = async (id) => ({
        _id: id,
        name: 'Applicant User'
      });

      Booth.findOne = async () => ({
        _id: 'booth_existing_other',
        exhibitor: 'user_applicant'
      });

      Booth.findOneAndUpdate = () => {
        findOneAndUpdateCalled = true;
      };

      const req = {
        user: { id: 'admin_a_id', role: 'admin' },
        body: {
          boothId: 'booth_123',
          userId: 'user_applicant'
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
          return res;
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409 when exhibitor already owns another booth');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(findOneAndUpdateCalled, false);
      console.log('PASS: Fix 4 multi-booth exhibitor guard intact (HTTP 409)');
    }

    console.log('\nALL BOOTH ASSIGN OWNERSHIP TESTS PASSED SUCCESSFULLY!');
  } finally {
    Booth.findById = origBoothFindById;
    Booth.findOne = origBoothFindOne;
    Booth.findOneAndUpdate = origBoothFindOneAndUpdate;
    User.findById = origUserFindById;
    User.findByIdAndUpdate = origUserFindByIdAndUpdate;
    Expo.findById = origExpoFindById;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
