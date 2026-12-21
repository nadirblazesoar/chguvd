// free signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/boothRoutes');
const Booth = require('../src/models/Booth');
const User = require('../src/models/User');

// Extract the PUT /assign-booth handler from the router stack
const routeLayer = router.stack.find(
  (layer) => layer.route && layer.route.path === '/assign-booth' && layer.route.methods.put
);
assert(routeLayer, 'Route PUT /assign-booth must be registered in boothRoutes');
const assignBoothHandler = routeLayer.route.stack[routeLayer.route.stack.length - 1].handle;
assert.strictEqual(typeof assignBoothHandler, 'function', 'assignBoothHandler must be a function');

async function runTests() {
  console.log('Running boothAssignGuard regression tests...');

  const origBoothFindById = Booth.findById;
  const origBoothFindOne = Booth.findOne;
  const origBoothFindOneAndUpdate = Booth.findOneAndUpdate;
  const origUserFindById = User.findById;
  const origUserFindByIdAndUpdate = User.findByIdAndUpdate;

  try {
    // 1. Target booth with a different exhibitor returns 409 and is not overwritten
    {
      console.log('Test 1: Target booth with a different exhibitor returns 409 and is not overwritten');
      let findOneAndUpdateCalled = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_target');
        return {
          _id: 'booth_target',
          exhibitor: 'different_user_999',
          status: 'approved'
        };
      };

      User.findById = async (id) => {
        assert.strictEqual(id, 'user_applicant');
        return {
          _id: 'user_applicant',
          name: 'Applicant Exhibitor'
        };
      };

      Booth.findOne = async () => {
        assert.fail('Booth.findOne should not be called if target booth has different exhibitor');
      };

      Booth.findOneAndUpdate = () => {
        findOneAndUpdateCalled = true;
        return {
          populate: () => Promise.resolve(null)
        };
      };

      const req = {
        body: {
          boothId: 'booth_target',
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
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409');
      assert.strictEqual(resData.success, false, 'Must indicate failure in JSON response');
      assert.strictEqual(findOneAndUpdateCalled, false, 'Target booth must not be overwritten');
      console.log('PASS: Target booth with different exhibitor rejected with 409');
    }

    // 2. Exhibitor who already owns another booth returns 409
    {
      console.log('Test 2: Exhibitor who already owns another booth returns 409');
      let findOneAndUpdateCalled = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_target');
        return {
          _id: 'booth_target',
          exhibitor: null,
          status: 'available'
        };
      };

      User.findById = async (id) => {
        assert.strictEqual(id, 'user_applicant');
        return {
          _id: 'user_applicant',
          name: 'Applicant Exhibitor'
        };
      };

      let queriedFilter = null;
      Booth.findOne = async (filter) => {
        queriedFilter = filter;
        // Return existing booth owned by this exhibitor
        return {
          _id: 'booth_already_owned',
          exhibitor: 'user_applicant',
          status: 'approved'
        };
      };

      Booth.findOneAndUpdate = () => {
        findOneAndUpdateCalled = true;
        return {
          populate: () => Promise.resolve(null)
        };
      };

      const req = {
        body: {
          boothId: 'booth_target',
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
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409');
      assert.strictEqual(resData.success, false, 'Must indicate failure in JSON response');
      assert.strictEqual(findOneAndUpdateCalled, false, 'Target booth must not be assigned if user owns another booth');
      assert.strictEqual(queriedFilter.exhibitor, 'user_applicant');
      assert.deepStrictEqual(queriedFilter._id, { $ne: 'booth_target' });
      console.log('PASS: Exhibitor who owns another booth rejected with 409');
    }

    // 3. Same-booth reassignment is allowed
    {
      console.log('Test 3: Same-booth reassignment is allowed');
      let findOneAndUpdateCalled = false;
      let userUpdated = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_target');
        return {
          _id: 'booth_target',
          exhibitor: 'user_applicant',
          status: 'approved'
        };
      };

      User.findById = async (id) => {
        assert.strictEqual(id, 'user_applicant');
        return {
          _id: 'user_applicant',
          name: 'Applicant Exhibitor'
        };
      };

      Booth.findOne = async (filter) => {
        // Querying for other booths owned by user_applicant (_id: { $ne: 'booth_target' })
        assert.strictEqual(filter.exhibitor, 'user_applicant');
        assert.deepStrictEqual(filter._id, { $ne: 'booth_target' });
        return null; // user does not own any other booth
      };

      Booth.findOneAndUpdate = (filter, update, opts) => {
        findOneAndUpdateCalled = true;
        assert.strictEqual(filter._id, 'booth_target');
        assert.strictEqual(update.exhibitor, 'user_applicant');
        assert.strictEqual(opts.new, true);
        return {
          populate: () => Promise.resolve({
            _id: 'booth_target',
            exhibitor: { _id: 'user_applicant', name: 'Applicant Exhibitor' },
            status: 'approved'
          })
        };
      };

      User.findByIdAndUpdate = async (userId, update) => {
        userUpdated = true;
        assert.strictEqual(userId, 'user_applicant');
        assert.strictEqual(update.boothId, 'booth_target');
        return Promise.resolve();
      };

      const req = {
        body: {
          boothId: 'booth_target',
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
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200');
      assert.strictEqual(resData.success, true, 'Must indicate success');
      assert.strictEqual(findOneAndUpdateCalled, true, 'findOneAndUpdate must be called');
      assert.strictEqual(userUpdated, true, 'User.findByIdAndUpdate must be called');
      assert.strictEqual(resData.data._id, 'booth_target');
      console.log('PASS: Same-booth reassignment allowed and successfully handled');
    }

    // 4. Atomic conditional update guards against concurrent claim
    {
      console.log('Test 4: Atomic conditional update guards against concurrent claim');

      Booth.findById = async (id) => {
        return {
          _id: 'booth_target',
          exhibitor: null,
          status: 'available'
        };
      };

      User.findById = async (id) => {
        return {
          _id: 'user_applicant',
          name: 'Applicant Exhibitor'
        };
      };

      Booth.findOne = async () => null;

      // Simulate concurrent claim: findOneAndUpdate condition did not match because another request claimed it
      Booth.findOneAndUpdate = (filter) => {
        assert.strictEqual(filter._id, 'booth_target');
        // Ensure atomic condition checks that exhibitor is null or current user
        assert(filter.$or, 'Atomic update must contain $or guard condition');
        return {
          populate: () => Promise.resolve(null)
        };
      };

      let userUpdated = false;
      User.findByIdAndUpdate = async () => {
        userUpdated = true;
      };

      const req = {
        body: {
          boothId: 'booth_target',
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
        }
      };

      await assignBoothHandler(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409 when concurrent claim occurs');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(userUpdated, false, 'User must not be updated if concurrent claim prevented booth update');
      console.log('PASS: Atomic conditional update prevents concurrent claim overwrite');
    }

    console.log('\nAll boothAssignGuard regression tests passed successfully!');
  } finally {
    Booth.findById = origBoothFindById;
    Booth.findOne = origBoothFindOne;
    Booth.findOneAndUpdate = origBoothFindOneAndUpdate;
    User.findById = origUserFindById;
    User.findByIdAndUpdate = origUserFindByIdAndUpdate;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
