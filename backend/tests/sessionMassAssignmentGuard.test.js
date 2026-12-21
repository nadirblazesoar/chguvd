// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Session = require('../src/models/Session');
const Expo = require('../src/models/Expo');
const { updateSession } = require('../src/controllers/sessionController');

async function runTests() {
  console.log('Running sessionMassAssignmentGuard regression tests...');

  const origSessionFindById = Session.findById;
  const origSessionFindByIdAndUpdate = Session.findByIdAndUpdate;
  const origExpoFindById = Expo.findById;

  try {
    // Test 1: expoId in req.body does NOT move the session or pass expoId to findByIdAndUpdate
    {
      console.log('Test 1: expoId in req.body does NOT mutate session expoId');
      let updatePayload = null;
      let targetId = null;

      Session.findById = async (id) => {
        assert.strictEqual(id, 'session_123');
        return {
          _id: 'session_123',
          expoId: 'original_expo_111',
          title: 'Old Title',
          speaker: 'Old Speaker'
        };
      };

      Expo.findById = async (id) => {
        assert.strictEqual(id, 'original_expo_111');
        return {
          _id: 'original_expo_111',
          admin: 'admin_user_999'
        };
      };

      Session.findByIdAndUpdate = async (id, update, opts) => {
        targetId = id;
        updatePayload = update;
        return {
          _id: id,
          expoId: 'original_expo_111',
          ...update
        };
      };

      const req = {
        params: { id: 'session_123' },
        user: { id: 'admin_user_999' },
        body: {
          expoId: 'malicious_expo_666',
          _id: 'hijacked_id_777',
          title: 'New Title',
          speaker: 'New Speaker',
          location: 'Hall B',
          description: 'Updated session description',
          startTime: '2026-11-01T10:00:00Z',
          endTime: '2026-11-01T11:00:00Z',
          capacity: 75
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

      await updateSession(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200');
      assert.strictEqual(targetId, 'session_123');
      assert.strictEqual(updatePayload.expoId, undefined, 'expoId must NOT be present in update payload');
      assert.strictEqual(updatePayload._id, undefined, '_id must NOT be present in update payload');
      assert.strictEqual(updatePayload.title, 'New Title');
      assert.strictEqual(updatePayload.speaker, 'New Speaker');
      assert.strictEqual(updatePayload.location, 'Hall B');
      assert.strictEqual(updatePayload.description, 'Updated session description');
      assert.strictEqual(updatePayload.startTime, '2026-11-01T10:00:00Z');
      assert.strictEqual(updatePayload.endTime, '2026-11-01T11:00:00Z');
      assert.strictEqual(updatePayload.capacity, 75);
      assert.strictEqual(resData.success, true);
      console.log('PASS: expoId and _id were excluded from findByIdAndUpdate');
    }

    // Test 2: Request with ONLY disallowed/privileged fields leaves update payload empty
    {
      console.log('Test 2: Request with only privileged fields strips all fields');
      let updatePayload = null;

      Session.findById = async (id) => ({
        _id: id,
        expoId: 'original_expo_111'
      });

      Expo.findById = async (id) => ({
        _id: id,
        admin: 'admin_user_999'
      });

      Session.findByIdAndUpdate = async (id, update) => {
        updatePayload = update;
        return { _id: id, expoId: 'original_expo_111' };
      };

      const req = {
        params: { id: 'session_123' },
        user: { id: 'admin_user_999' },
        body: {
          expoId: 'target_expo_222',
          randomPrivilege: true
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

      await updateSession(req, res);

      assert.strictEqual(resStatus, 200);
      assert.deepStrictEqual(updatePayload, {}, 'Update payload must be empty when no allowed fields are sent');
      console.log('PASS: Only allowed fields are passed to findByIdAndUpdate');
    }

    // Test 3: Unauthorized admin is rejected with HTTP 403
    {
      console.log('Test 3: Non-owning admin receives HTTP 403');
      Session.findById = async (id) => ({
        _id: id,
        expoId: 'original_expo_111'
      });

      Expo.findById = async (id) => ({
        _id: id,
        admin: 'other_admin_555'
      });

      let findByIdAndUpdateCalled = false;
      Session.findByIdAndUpdate = async () => {
        findByIdAndUpdateCalled = true;
      };

      const req = {
        params: { id: 'session_123' },
        user: { id: 'attacker_admin_999' },
        body: { title: 'Hijacked Title' }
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

      await updateSession(req, res);

      assert.strictEqual(resStatus, 403, 'Must return HTTP 403 for unauthorized admin');
      assert.strictEqual(findByIdAndUpdateCalled, false, 'findByIdAndUpdate must not be called');
      console.log('PASS: Ownership verification correctly returned 403');
    }

    // Test 4: Non-existent session returns HTTP 404
    {
      console.log('Test 4: Non-existent session returns HTTP 404');
      Session.findById = async () => null;

      const req = {
        params: { id: 'missing_id' },
        user: { id: 'admin_user_999' },
        body: { title: 'Title' }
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

      await updateSession(req, res);

      assert.strictEqual(resStatus, 404, 'Must return HTTP 404 for missing session');
      console.log('PASS: Missing session returns 404');
    }

    console.log('\nAll sessionMassAssignmentGuard regression tests passed successfully!');
  } finally {
    Session.findById = origSessionFindById;
    Session.findByIdAndUpdate = origSessionFindByIdAndUpdate;
    Expo.findById = origExpoFindById;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
