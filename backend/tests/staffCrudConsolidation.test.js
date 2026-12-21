// free signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const router = require('../src/routes/boothRoutes');
const {
  getBoothStaff,
  addBoothStaff,
  updateBoothStaff,
  deleteBoothStaff
} = require('../src/controllers/boothController');
const Booth = require('../src/models/Booth');
const Expo = require('../src/models/Expo');

async function runTests() {
  console.log('Running staffCrudConsolidation regression tests...');

  // 1. Verify route definitions in boothRoutes
  {
    console.log('Test 1: Verify all staff routes in boothRoutes map to controller functions');
    const myBoothGet = router.stack.find(l => l.route && l.route.path === '/my-booth/staff' && l.route.methods.get);
    assert(myBoothGet, 'GET /my-booth/staff must exist');
    assert.strictEqual(myBoothGet.route.stack[myBoothGet.route.stack.length - 1].handle, getBoothStaff);

    const myBoothPost = router.stack.find(l => l.route && l.route.path === '/my-booth/staff' && l.route.methods.post);
    assert(myBoothPost, 'POST /my-booth/staff must exist');
    assert.strictEqual(myBoothPost.route.stack[myBoothPost.route.stack.length - 1].handle, addBoothStaff);

    const myBoothPut = router.stack.find(l => l.route && l.route.path === '/my-booth/staff/:staffId' && l.route.methods.put);
    assert(myBoothPut, 'PUT /my-booth/staff/:staffId must exist');
    assert.strictEqual(myBoothPut.route.stack[myBoothPut.route.stack.length - 1].handle, updateBoothStaff);

    const myBoothDelete = router.stack.find(l => l.route && l.route.path === '/my-booth/staff/:staffId' && l.route.methods.delete);
    assert(myBoothDelete, 'DELETE /my-booth/staff/:staffId must exist');
    assert.strictEqual(myBoothDelete.route.stack[myBoothDelete.route.stack.length - 1].handle, deleteBoothStaff);

    const boothIdGet = router.stack.find(l => l.route && l.route.path === '/:boothId/staff' && l.route.methods.get);
    assert(boothIdGet, 'GET /:boothId/staff must exist');
    assert.strictEqual(boothIdGet.route.stack[boothIdGet.route.stack.length - 1].handle, getBoothStaff);

    const boothIdPost = router.stack.find(l => l.route && l.route.path === '/:boothId/staff' && l.route.methods.post);
    assert(boothIdPost, 'POST /:boothId/staff must exist');
    assert.strictEqual(boothIdPost.route.stack[boothIdPost.route.stack.length - 1].handle, addBoothStaff);

    const boothIdPut = router.stack.find(l => l.route && l.route.path === '/:boothId/staff/:staffId' && l.route.methods.put);
    assert(boothIdPut, 'PUT /:boothId/staff/:staffId must exist');
    assert.strictEqual(boothIdPut.route.stack[boothIdPut.route.stack.length - 1].handle, updateBoothStaff);

    const boothIdDelete = router.stack.find(l => l.route && l.route.path === '/:boothId/staff/:staffId' && l.route.methods.delete);
    assert(boothIdDelete, 'DELETE /:boothId/staff/:staffId must exist');
    assert.strictEqual(boothIdDelete.route.stack[boothIdDelete.route.stack.length - 1].handle, deleteBoothStaff);
    console.log('PASS: All staff routes successfully wired to single controller functions');
  }

  const origBoothFindById = Booth.findById;
  const origBoothFindOne = Booth.findOne;
  const origExpoFindById = Expo.findById;

  try {
    // 2. list + add via :boothId as the owning exhibitor
    {
      console.log('Test 2: list + add via :boothId as the owning exhibitor');
      const fakeBooth = {
        _id: 'booth_123',
        expoId: 'expo_100',
        exhibitor: 'exhibitor_user_1',
        staffMembers: [
          { _id: 'staff_1', name: 'Alice', email: 'alice@example.com', designation: 'Lead' }
        ],
        save: async function () { return this; }
      };

      Booth.findById = async (id) => (id === 'booth_123' ? fakeBooth : null);

      // List staff
      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      await getBoothStaff({ params: { boothId: 'booth_123' }, user: { id: 'exhibitor_user_1', role: 'exhibitor' } }, res);
      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.success, true);
      assert.strictEqual(Array.isArray(resData.staffMembers), true);
      assert.strictEqual(resData.staffMembers.length, 1);

      // Add staff
      let addStatus = null;
      let addData = null;
      const resAdd = {
        status: (code) => { addStatus = code; return resAdd; },
        json: (data) => { addData = data; return resAdd; }
      };

      await addBoothStaff({
        params: { boothId: 'booth_123' },
        user: { id: 'exhibitor_user_1', role: 'exhibitor' },
        body: { name: 'Bob', email: 'bob@example.com', designation: 'Engineer' }
      }, resAdd);

      assert.strictEqual(addStatus, 201);
      assert.strictEqual(addData.success, true);
      assert.strictEqual(addData.staffMember.name, 'Bob');
      assert.strictEqual(fakeBooth.staffMembers.length, 2);
      console.log('PASS: list + add via :boothId as owning exhibitor succeeded');
    }

    // 3. list via :boothId as the expo-owning admin
    {
      console.log('Test 3: list via :boothId as the expo-owning admin');
      const fakeBooth = {
        _id: 'booth_123',
        expoId: 'expo_100',
        exhibitor: 'exhibitor_user_1',
        staffMembers: [{ _id: 'staff_1', name: 'Alice' }]
      };

      Booth.findById = async (id) => (id === 'booth_123' ? fakeBooth : null);
      Expo.findById = async (id) => (id === 'expo_100' ? { _id: 'expo_100', admin: 'admin_owner_99' } : null);

      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      await getBoothStaff({
        params: { boothId: 'booth_123' },
        user: { id: 'admin_owner_99', role: 'admin' }
      }, res);

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.success, true);
      assert.strictEqual(resData.staffMembers.length, 1);
      console.log('PASS: list via :boothId as expo-owning admin succeeded');
    }

    // 4. 403 for an unrelated user (not exhibitor owner and not expo admin)
    {
      console.log('Test 4: 403 for an unrelated user');
      const fakeBooth = {
        _id: 'booth_123',
        expoId: 'expo_100',
        exhibitor: 'exhibitor_user_1',
        staffMembers: []
      };

      Booth.findById = async () => fakeBooth;
      Expo.findById = async () => ({ _id: 'expo_100', admin: 'admin_owner_99' });

      let resStatus = null;
      let resData = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      // Unrelated user calling :boothId
      await getBoothStaff({
        params: { boothId: 'booth_123' },
        user: { id: 'attacker_user_403', role: 'exhibitor' }
      }, res);

      assert.strictEqual(resStatus, 403);
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Not authorized');

      // Unrelated admin calling :boothId
      resStatus = null;
      await getBoothStaff({
        params: { boothId: 'booth_123' },
        user: { id: 'other_admin_77', role: 'admin' }
      }, res);

      assert.strictEqual(resStatus, 403);
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Not authorized');
      console.log('PASS: 403 for unrelated users enforced correctly');
    }

    // 5. my-booth list + add as exhibitor
    {
      console.log('Test 5: my-booth list + add as exhibitor');
      const fakeBooth = {
        _id: 'booth_mine',
        expoId: 'expo_100',
        exhibitor: 'exhibitor_user_mine',
        staffMembers: [{ _id: 'staff_1', name: 'Charlie', email: 'charlie@example.com', designation: 'Support' }],
        save: async function () { return this; }
      };

      Booth.findOne = async (query) => {
        if (query.exhibitor === 'exhibitor_user_mine') return fakeBooth;
        return null;
      };

      // List my-booth
      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      await getBoothStaff({
        params: {},
        user: { id: 'exhibitor_user_mine', role: 'exhibitor' }
      }, res);

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.success, true);
      assert.strictEqual(resData.staffMembers.length, 1);

      // Add to my-booth
      let addStatus = null;
      let addData = null;
      const resAdd = {
        status: (code) => { addStatus = code; return resAdd; },
        json: (data) => { addData = data; return resAdd; }
      };

      await addBoothStaff({
        params: {},
        user: { id: 'exhibitor_user_mine', role: 'exhibitor' },
        body: { name: 'Dave', email: 'dave@example.com', designation: 'Rep' }
      }, resAdd);

      assert.strictEqual(addStatus, 201);
      assert.strictEqual(addData.success, true);
      assert.strictEqual(addData.staffMember.name, 'Dave');
      assert.strictEqual(fakeBooth.staffMembers.length, 2);
      console.log('PASS: my-booth list + add as exhibitor succeeded');
    }

    // 6. invalid email rejected on both families
    {
      console.log('Test 6: invalid email rejected on both families');
      const fakeBooth = {
        _id: 'booth_123',
        expoId: 'expo_100',
        exhibitor: 'exhibitor_user_1',
        staffMembers: []
      };

      Booth.findById = async () => fakeBooth;
      Booth.findOne = async () => fakeBooth;

      let resStatus = null;
      let resData = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      // Invalid email on :boothId family
      await addBoothStaff({
        params: { boothId: 'booth_123' },
        user: { id: 'exhibitor_user_1', role: 'exhibitor' },
        body: { name: 'Eve', email: 'invalid-email-format', designation: 'Tech' }
      }, res);

      assert.strictEqual(resStatus, 400);
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Invalid email address');

      // Invalid email on my-booth family
      resStatus = null;
      await addBoothStaff({
        params: {},
        user: { id: 'exhibitor_user_1', role: 'exhibitor' },
        body: { name: 'Eve', email: 'invalid-email-format', designation: 'Tech' }
      }, res);

      assert.strictEqual(resStatus, 400);
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Invalid email address');
      console.log('PASS: Invalid email rejected on both families');
    }

    // 7. both families list responses containing success: true and staffMembers
    {
      console.log('Test 7: both families list responses containing success: true and staffMembers');
      const fakeBooth = {
        _id: 'booth_test',
        expoId: 'expo_test',
        exhibitor: 'user_test',
        staffMembers: [{ _id: 's1', name: 'Member 1' }]
      };

      Booth.findById = async () => fakeBooth;
      Booth.findOne = async () => fakeBooth;

      let status1 = 200, data1 = null;
      const res1 = { status: (c) => { status1 = c; return res1; }, json: (d) => { data1 = d; return res1; } };
      await getBoothStaff({ params: { boothId: 'booth_test' }, user: { id: 'user_test', role: 'exhibitor' } }, res1);
      assert.strictEqual(status1, 200);
      assert.strictEqual(data1.success, true);
      assert('staffMembers' in data1);

      let status2 = 200, data2 = null;
      const res2 = { status: (c) => { status2 = c; return res2; }, json: (d) => { data2 = d; return res2; } };
      await getBoothStaff({ params: {}, user: { id: 'user_test', role: 'exhibitor' } }, res2);
      assert.strictEqual(status2, 200);
      assert.strictEqual(data2.success, true);
      assert('staffMembers' in data2);
      console.log('PASS: Both families return success: true and staffMembers');
    }

    console.log('\nALL STAFF CRUD CONSOLIDATION TESTS PASSED!');
  } finally {
    Booth.findById = origBoothFindById;
    Booth.findOne = origBoothFindOne;
    Expo.findById = origExpoFindById;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
