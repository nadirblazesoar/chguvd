// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const { updateBoothStatus } = require('../src/controllers/boothController');
const Booth = require('../src/models/Booth');
const Expo = require('../src/models/Expo');

async function runTests() {
  console.log('Running boothStatusTransitions regression tests...');

  const origBoothFindById = Booth.findById;
  const origBoothFindByIdAndUpdate = Booth.findByIdAndUpdate;
  const origExpoFindById = Expo.findById;

  try {
    // 1. Valid transition succeeds (e.g. pending -> approved)
    {
      console.log('Test 1: Valid transition (pending -> approved) succeeds with HTTP 200');
      let findByIdAndUpdateCalled = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_1');
        return {
          _id: 'booth_1',
          expoId: 'expo_1',
          status: 'pending'
        };
      };

      Expo.findById = async (expoId) => {
        assert.strictEqual(expoId, 'expo_1');
        return {
          _id: 'expo_1',
          admin: 'admin_1'
        };
      };

      Booth.findByIdAndUpdate = async (id, update, opts) => {
        findByIdAndUpdateCalled = true;
        assert.strictEqual(id, 'booth_1');
        assert.strictEqual(update.status, 'approved');
        assert.strictEqual(opts.new, true);
        return {
          _id: id,
          expoId: 'expo_1',
          status: 'approved'
        };
      };

      const req = {
        params: { id: 'booth_1' },
        user: { id: 'admin_1', role: 'admin' },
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
      console.log('PASS: Valid transition pending -> approved succeeded');
    }

    // 2. Invalid jump (available straight to approved) returns HTTP 400 with booth unchanged
    {
      console.log('Test 2: Invalid jump (available -> approved) returns HTTP 400 with booth unchanged');
      let findByIdAndUpdateCalled = false;

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_2');
        return {
          _id: 'booth_2',
          expoId: 'expo_1',
          status: 'available'
        };
      };

      Expo.findById = async (expoId) => {
        assert.strictEqual(expoId, 'expo_1');
        return {
          _id: 'expo_1',
          admin: 'admin_1'
        };
      };

      Booth.findByIdAndUpdate = () => {
        findByIdAndUpdateCalled = true;
      };

      const req = {
        params: { id: 'booth_2' },
        user: { id: 'admin_1', role: 'admin' },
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

      assert.strictEqual(resStatus, 400, 'Must return HTTP 400 Bad Request');
      assert.strictEqual(resData.success, false);
      assert(
        resData.message && resData.message.includes("Invalid status transition"),
        'Message must indicate invalid transition: ' + resData.message
      );
      assert.strictEqual(findByIdAndUpdateCalled, false, 'Booth must NOT be updated on invalid transition');
      console.log('PASS: Invalid jump available -> approved rejected with 400 and no update');
    }

    // 3. Same-status request succeeds as a no-op
    {
      console.log('Test 3: Same-status request (approved -> approved) succeeds as a no-op');
      let findByIdAndUpdateCalled = false;

      const boothData = {
        _id: 'booth_3',
        expoId: 'expo_1',
        status: 'approved'
      };

      Booth.findById = async (id) => {
        assert.strictEqual(id, 'booth_3');
        return boothData;
      };

      Expo.findById = async (expoId) => {
        assert.strictEqual(expoId, 'expo_1');
        return {
          _id: 'expo_1',
          admin: 'admin_1'
        };
      };

      Booth.findByIdAndUpdate = () => {
        findByIdAndUpdateCalled = true;
      };

      const req = {
        params: { id: 'booth_3' },
        user: { id: 'admin_1', role: 'admin' },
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
      assert.strictEqual(findByIdAndUpdateCalled, false, 'Same-status must not call findByIdAndUpdate (no-op)');
      console.log('PASS: Same-status request succeeded as a no-op');
    }

    // 4. Valid return transition (approved -> available) succeeds
    {
      console.log('Test 4: Valid return transition (approved -> available) succeeds');
      let findByIdAndUpdateCalled = false;

      Booth.findById = async (id) => ({
        _id: 'booth_4',
        expoId: 'expo_1',
        status: 'approved'
      });

      Expo.findById = async () => ({
        _id: 'expo_1',
        admin: 'admin_1'
      });

      Booth.findByIdAndUpdate = async (id, update, opts) => {
        findByIdAndUpdateCalled = true;
        assert.strictEqual(update.status, 'available');
        return {
          _id: id,
          expoId: 'expo_1',
          status: 'available'
        };
      };

      const req = {
        params: { id: 'booth_4' },
        user: { id: 'admin_1', role: 'admin' },
        body: { status: 'available' }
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

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.success, true);
      assert.strictEqual(resData.data.status, 'available');
      assert.strictEqual(findByIdAndUpdateCalled, true);
      console.log('PASS: Valid return transition approved -> available succeeded');
    }

    console.log('\nALL BOOTH STATUS TRANSITIONS REGRESSION TESTS PASSED!');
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
