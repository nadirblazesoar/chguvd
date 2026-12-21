const assert = require('assert');
const { updateBoothStatus } = require('../src/controllers/boothController');
const Booth = require('../src/models/Booth');
const Expo = require('../src/models/Expo');

async function runTests() {
  console.log('Running boothStatusOwnership regression tests...');

  const origBoothFindById = Booth.findById;
  const origBoothFindByIdAndUpdate = Booth.findByIdAndUpdate;
  const origExpoFindById = Expo.findById;

  try {
    // 1. Non-owning admin gets 403 and status is NOT updated
    {
      console.log('Test 1: Non-owning admin receives 403 Forbidden and status is NOT updated');
      let findByIdAndUpdateCalled = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_target');
        return {
          _id: 'booth_target',
          expoId: 'expo_admin_b',
          status: 'pending'
        };
      };

      Expo.findById = async (expoId) => {
        assert.strictEqual(expoId, 'expo_admin_b');
        return {
          _id: 'expo_admin_b',
          title: 'Admin B Expo',
          admin: 'admin_b_id'
        };
      };

      Booth.findByIdAndUpdate = () => {
        findByIdAndUpdateCalled = true;
      };

      const req = {
        params: { id: 'booth_target' },
        user: { id: 'admin_attacker_a', role: 'admin' },
        body: { status: 'approved' }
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

      await updateBoothStatus(req, res);

      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden for non-owning admin');
      assert.strictEqual(resData.success, false);
      assert(
        resData.message && resData.message.includes('This booth does not belong to your expos'),
        'Message must state access denied: ' + resData.message
      );
      assert.strictEqual(findByIdAndUpdateCalled, false, 'Booth status must NOT be updated by non-owning admin');
      console.log('PASS: Non-owning admin status update rejected with 403');
    }

    // 2. Booth referencing a non-existent expo gets 403 and status is NOT updated
    {
      console.log('Test 2: Booth referencing non-existent expo returns 403');
      let findByIdAndUpdateCalled = false;

      Booth.findById = async (id) => ({
        _id: id,
        expoId: 'expo_missing',
        status: 'pending'
      });

      Expo.findById = async () => null;

      Booth.findByIdAndUpdate = () => {
        findByIdAndUpdateCalled = true;
      };

      const req = {
        params: { id: 'booth_target' },
        user: { id: 'admin_a_id', role: 'admin' },
        body: { status: 'approved' }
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

      await updateBoothStatus(req, res);

      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 Forbidden when expo does not exist');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(findByIdAndUpdateCalled, false);
      console.log('PASS: Non-existent expo rejected with 403');
    }

    // 3. Owning admin successfully updates booth status
    {
      console.log('Test 3: Owning admin successfully updates booth status (HTTP 200)');
      let findByIdAndUpdateCalled = false;

      Booth.findById = async (id) => ({
        _id: id,
        expoId: 'expo_admin_a',
        status: 'pending'
      });

      Expo.findById = async (expoId) => ({
        _id: expoId,
        title: 'Admin A Expo',
        admin: 'admin_a_id'
      });

      Booth.findByIdAndUpdate = async (id, update, opts) => {
        findByIdAndUpdateCalled = true;
        assert.strictEqual(id, 'booth_target');
        assert.strictEqual(update.status, 'approved');
        assert.strictEqual(opts.new, true);
        return {
          _id: id,
          expoId: 'expo_admin_a',
          status: 'approved'
        };
      };

      const req = {
        params: { id: 'booth_target' },
        user: { id: 'admin_a_id', role: 'admin' },
        body: { status: 'approved' }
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

      await updateBoothStatus(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200 OK');
      assert.strictEqual(resData.success, true);
      assert.strictEqual(resData.data.status, 'approved');
      assert.strictEqual(findByIdAndUpdateCalled, true, 'Booth status must be updated in DB');
      console.log('PASS: Owning admin status update succeeded');
    }

    // 4. Invalid status returns 400
    {
      console.log('Test 4: Invalid status value returns HTTP 400');
      const req = {
        params: { id: 'booth_target' },
        user: { id: 'admin_a_id', role: 'admin' },
        body: { status: 'unsupported_status' }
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

      await updateBoothStatus(req, res);

      assert.strictEqual(resStatus, 400, 'Must return HTTP 400 for invalid status');
      assert.strictEqual(resData.message, 'Invalid status');
      console.log('PASS: Invalid status rejected with 400');
    }

    // 5. Non-existent booth returns 404
    {
      console.log('Test 5: Non-existent booth returns HTTP 404');
      Booth.findById = async () => null;

      const req = {
        params: { id: 'booth_ghost' },
        user: { id: 'admin_a_id', role: 'admin' },
        body: { status: 'approved' }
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

      await updateBoothStatus(req, res);

      assert.strictEqual(resStatus, 404, 'Must return HTTP 404 for non-existent booth');
      assert.strictEqual(resData.message, 'Booth not found');
      console.log('PASS: Missing booth returns 404');
    }

    console.log('\nALL BOOTH STATUS OWNERSHIP REGRESSION TESTS PASSED!');
  } finally {
    Booth.findById = origBoothFindById;
    Booth.findByIdAndUpdate = origBoothFindByIdAndUpdate;
    Expo.findById = origExpoFindById;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
