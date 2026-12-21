// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Booth = require('../src/models/Booth');
const User = require('../src/models/User');
const { bookBooth } = require('../src/controllers/boothController');

async function runTests() {
  console.log('Running regression test for admin booth inventory and exhibitor claim...');

  const origBoothCreate = Booth.create;
  const origBoothFind = Booth.find;
  const origBoothFindOne = Booth.findOne;
  const origBoothFindOneAndUpdate = Booth.findOneAndUpdate;
  const origUserFindById = User.findById;

  try {
    // Helper to mock response
    const createMockRes = () => {
      const resObj = {
        statusCode: 200,
        body: null,
        status: function(code) {
          this.statusCode = code;
          return this;
        },
        json: function(data) {
          this.body = data;
          return this;
        }
      };
      return resObj;
    };

    // Test 1: Admin creates booth inventory with explicit boothNumber
    {
      console.log('Test 1: Admin creates booth inventory with explicit boothNumber (no exhibitor, defaults to null)');
      let rawCreatePayload = null;
      let createdBooth = null;

      Booth.findOne = async () => null; // No duplicate booth
      Booth.create = async (boothData) => {
        rawCreatePayload = boothData;
        // Reflect real Mongoose behaviour: applying schema defaults (e.g. exhibitor defaults to null)
        createdBooth = {
          exhibitor: boothData.exhibitor !== undefined ? boothData.exhibitor : null,
          ...boothData
        };
        if (boothData.exhibitor === undefined) {
          createdBooth.exhibitor = null;
        }
        return createdBooth;
      };

      const req = {
        user: { role: 'admin' },
        body: { expoId: 'expo123', boothNumber: '1', companyName: 'Vacant' }
      };
      const res = createMockRes();

      await bookBooth(req, res);

      assert.strictEqual(res.statusCode, 201, 'Status code should be 201');
      assert(createdBooth, 'Booth should have been created');
      assert.strictEqual(rawCreatePayload.exhibitor, undefined, 'Admin payload should not specify an exhibitor');
      assert.strictEqual(createdBooth.exhibitor, null, 'Exhibitor should default to null per Booth schema');
      assert.strictEqual(createdBooth.status, 'available', 'Admin created booth should be available');
    }

    // Test 2: Admin creates booth inventory with auto-assigned boothNumber
    {
      console.log('Test 2: Admin creates booth inventory with auto-assigned boothNumber (no exhibitor, defaults to null)');
      let rawCreatePayload = null;
      let createdBooth = null;

      Booth.find = () => ({
        select: async () => []
      });
      Booth.create = async (boothData) => {
        rawCreatePayload = boothData;
        createdBooth = {
          exhibitor: boothData.exhibitor !== undefined ? boothData.exhibitor : null,
          ...boothData
        };
        if (boothData.exhibitor === undefined) {
          createdBooth.exhibitor = null;
        }
        return createdBooth;
      };

      const req = {
        user: { role: 'admin' },
        body: { expoId: 'expo123', companyName: 'Vacant' }
      };
      const res = createMockRes();

      await bookBooth(req, res);

      assert.strictEqual(res.statusCode, 201, 'Status code should be 201');
      assert(createdBooth, 'Booth should have been created');
      assert.strictEqual(rawCreatePayload.exhibitor, undefined, 'Admin auto-assigned payload should not specify an exhibitor');
      assert.strictEqual(createdBooth.exhibitor, null, 'Exhibitor should default to null per Booth schema');
      assert.strictEqual(createdBooth.boothNumber, 1, 'Booth number should be auto-assigned to 1');
      assert.strictEqual(createdBooth.status, 'available', 'Status should be available');
    }

    // Test 3: Exhibitor claims the available booth (queries exhibitor: null atomically)
    {
      console.log('Test 3: Exhibitor claims available booth matching exhibitor: null');
      let queryUsed = null;
      let updatePayload = null;

      User.findById = async (id) => ({
        _id: id,
        name: 'Tech Corp',
        companyDetails: { logoUrl: 'https://example.com/logo.png' }
      });

      Booth.findOneAndUpdate = async (query, update, options) => {
        queryUsed = query;
        updatePayload = update;
        return {
          _id: 'booth_1',
          ...query,
          ...update
        };
      };

      const req = {
        user: { id: 'exhibitor_user_456', role: 'exhibitor' },
        body: { expoId: 'expo123', boothNumber: '1', companyName: 'Tech Corp' }
      };
      const res = createMockRes();

      await bookBooth(req, res);

      assert.strictEqual(res.statusCode, 200, 'Status code should be 200');
      assert.strictEqual(queryUsed.exhibitor, null, 'Claim query must require exhibitor: null');
      assert.strictEqual(queryUsed.expoId, 'expo123');
      assert.strictEqual(queryUsed.boothNumber, 1);
      assert.strictEqual(updatePayload.exhibitor, 'exhibitor_user_456', 'Claim update must set exhibitor to requesting user id');
      assert.strictEqual(updatePayload.status, 'reserved', 'Status should change to reserved');
    }

    // Test 4: Exhibitor cannot claim if booth is already claimed (findOneAndUpdate returns null)
    {
      console.log('Test 4: Exhibitor cannot claim booth when already occupied (returns 404)');
      User.findById = async (id) => ({
        _id: id,
        name: 'Tech Corp 2',
        companyDetails: { logoUrl: '' }
      });

      Booth.findOneAndUpdate = async () => null;

      const req = {
        user: { id: 'exhibitor_user_789', role: 'exhibitor' },
        body: { expoId: 'expo123', boothNumber: '1' }
      };
      const res = createMockRes();

      await bookBooth(req, res);

      assert.strictEqual(res.statusCode, 404, 'Status code should be 404 when booth cannot be claimed');
    }

    console.log('All admin booth inventory and exhibitor claim tests passed successfully!');
  } finally {
    Booth.create = origBoothCreate;
    Booth.find = origBoothFind;
    Booth.findOne = origBoothFindOne;
    Booth.findOneAndUpdate = origBoothFindOneAndUpdate;
    User.findById = origUserFindById;
  }
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
