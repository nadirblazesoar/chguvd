const assert = require('assert');
const User = require('../src/models/User');
const { updateProfile } = require('../src/controllers/authController');

async function runTests() {
  console.log('Running updateProfile tests...');

  // 1. Authenticated non-admin sending { role: "admin" } does NOT become admin
  {
    let findByIdCalled = false;
    let findByIdAndUpdateCalled = false;
    const fakeUser = { _id: 'u123', name: 'Alice', role: 'attendee' };

    User.findById = (id) => {
      findByIdCalled = true;
      assert.strictEqual(id, 'u123');
      return {
        select: (fields) => {
          assert.strictEqual(fields, '-password');
          return Promise.resolve(fakeUser);
        }
      };
    };

    User.findByIdAndUpdate = () => {
      findByIdAndUpdateCalled = true;
      return { select: () => Promise.resolve(null) };
    };

    const req = {
      user: { id: 'u123', role: 'attendee' },
      body: { role: 'admin' }
    };
    let resStatus = 200;
    let resData = null;
    const res = {
      status: (code) => { resStatus = code; return res; },
      json: (data) => { resData = data; }
    };

    await updateProfile(req, res);
    assert.strictEqual(findByIdAndUpdateCalled, false, 'Should not call findByIdAndUpdate when only privileged fields are passed');
    assert.strictEqual(findByIdCalled, true, 'Should return existing user unmodified');
    assert.strictEqual(resData.success, true);
    assert.strictEqual(resData.data.role, 'attendee', 'Role must remain attendee');
    assert.strictEqual(req.body.role, undefined, 'role must be deleted from req.body');
  }

  // 2. Updating allowed profile fields with privilege injection attempt
  {
    let updatePayload = null;
    User.findByIdAndUpdate = (id, update, opts) => {
      updatePayload = update;
      return {
        select: (fields) => Promise.resolve({
          _id: id,
          name: update['$set'].name,
          role: 'attendee',
          companyDetails: { companyName: update['$set']['companyDetails.companyName'] }
        })
      };
    };

    const req = {
      user: { id: 'u123', role: 'attendee' },
      body: {
        role: 'admin',
        password: 'newpassword123',
        isAdmin: true,
        _id: 'fakeid',
        name: 'Alice Updated',
        companyName: 'Acme Exhibitors',
        website: 'https://acme.org'
      }
    };
    let resData = null;
    const res = {
      status: () => res,
      json: (data) => { resData = data; }
    };

    await updateProfile(req, res);
    assert.strictEqual(resData.success, true);
    assert.strictEqual(resData.data.role, 'attendee');
    assert.deepStrictEqual(updatePayload, {
      $set: {
        name: 'Alice Updated',
        'companyDetails.companyName': 'Acme Exhibitors',
        'contactInfo.website': 'https://acme.org'
      }
    });
  }

  // 3. Nested companyDetails and contactInfo allowed fields
  {
    let updatePayload = null;
    User.findByIdAndUpdate = (id, update) => {
      updatePayload = update;
      return {
        select: () => Promise.resolve({ _id: id, ...update['$set'] })
      };
    };

    const req = {
      user: { id: 'u123', role: 'exhibitor' },
      body: {
        name: 'Bob',
        email: 'bob@example.com', // non-editable field ignored
        companyDetails: {
          companyName: 'Bob Corp',
          description: 'Top innovator',
          logoUrl: '/uploads/bob.png',
          secretKey: 'attack' // unknown nested field ignored
        },
        contactInfo: {
          phone: '555-1234',
          website: 'https://bob.com'
        }
      }
    };
    let resData = null;
    const res = {
      status: () => res,
      json: (data) => { resData = data; }
    };

    await updateProfile(req, res);
    assert.strictEqual(resData.success, true);
    assert.deepStrictEqual(updatePayload, {
      $set: {
        name: 'Bob',
        'companyDetails.companyName': 'Bob Corp',
        'companyDetails.description': 'Top innovator',
        'companyDetails.logoUrl': '/uploads/bob.png',
        'contactInfo.phone': '555-1234',
        'contactInfo.website': 'https://bob.com'
      }
    });
  }

  // 4. Non-admin attempting to update another user profile is blocked
  {
    const req = {
      user: { id: 'u123', role: 'attendee' },
      params: { userId: 'u999' },
      body: { name: 'Hacked Name' }
    };
    let resStatus = null;
    let resData = null;
    const res = {
      status: (code) => { resStatus = code; return res; },
      json: (data) => { resData = data; }
    };

    await updateProfile(req, res);
    assert.strictEqual(resStatus, 403);
    assert.strictEqual(resData.message, 'Access denied: You can only update your own profile');
  }

  // 5. Admin can update another user profile
  {
    let updateTargetId = null;
    User.findByIdAndUpdate = (id, update) => {
      updateTargetId = id;
      return {
        select: () => Promise.resolve({ _id: id, name: update['$set'].name })
      };
    };

    const req = {
      user: { id: 'admin1', role: 'admin' },
      params: { userId: 'u999' },
      body: { name: 'Admin Updated Name' }
    };
    let resStatus = 200;
    let resData = null;
    const res = {
      status: (code) => { resStatus = code; return res; },
      json: (data) => { resData = data; }
    };

    await updateProfile(req, res);
    assert.strictEqual(resStatus, 200);
    assert.strictEqual(updateTargetId, 'u999');
    assert.strictEqual(resData.data.name, 'Admin Updated Name');
  }

  // 6. Unauthenticated request rejected
  {
    const req = {
      user: null,
      body: { name: 'No Auth' }
    };
    let resStatus = null;
    let resData = null;
    const res = {
      status: (code) => { resStatus = code; return res; },
      json: (data) => { resData = data; }
    };

    await updateProfile(req, res);
    assert.strictEqual(resStatus, 401);
  }

  console.log('All updateProfile tests passed successfully!');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
