const assert = require('assert');
const jwt = require('jsonwebtoken');
const Booth = require('../src/models/Booth');
const { searchExhibitors } = require('../src/controllers/searchController');

async function runTests() {
  console.log('Running searchPagination and contact redaction regression tests...');

  const origBoothFind = Booth.find;

  // Generate 25 distinct mock booths with distinct exhibitors
  const mockBooths = Array.from({ length: 25 }, (_, i) => ({
    _id: `booth_${i + 1}`,
    boothNumber: i + 1,
    companyName: `Company ${i + 1}`,
    description: `Description for company ${i + 1}`,
    exhibitor: {
      _id: `exhibitor_${i + 1}`,
      name: `Exhibitor Name ${i + 1}`,
      email: `exhibitor${i + 1}@example.com`,
      companyDetails: {
        companyName: `Company ${i + 1}`,
        category: 'Technology',
        description: `Description ${i + 1}`,
        products: [`Product ${i + 1}`],
        logoUrl: `https://example.com/logo${i + 1}.png`,
        website: `https://company${i + 1}.example.com`,
        contactEmail: `contact${i + 1}@company.com`,
        contactPhone: `+1-555-010${i}`
      }
    }
  }));

  try {
    Booth.find = () => ({
      populate: () => ({
        populate: () => ({
          lean: async () => mockBooths
        })
      })
    });

    // 1. Unauthenticated empty-query call returns default limit (20) and redacts email/phone
    {
      console.log('Test 1: Unauthenticated empty-query call returns at most 20 exhibitors and redacts email/phone');
      const req = {
        query: {}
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
        }
      };

      await searchExhibitors(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200');
      assert.strictEqual(resData.success, true);
      assert.strictEqual(resData.count, 20, 'Default limit must cap at 20 exhibitors');
      assert.strictEqual(resData.data.length, 20);
      assert.strictEqual(resData.total, 25, 'Total matching count reflects all matches');

      for (const item of resData.data) {
        assert.strictEqual(item.email, undefined, 'email must be redacted for unauthenticated caller');
        assert.strictEqual(item.contactEmail, undefined, 'contactEmail must be redacted for unauthenticated caller');
        assert.strictEqual(item.contactPhone, undefined, 'contactPhone must be redacted for unauthenticated caller');
        assert.strictEqual(item.phone, undefined, 'phone must be redacted for unauthenticated caller');
        assert.ok(item._id, 'Exhibitor _id must still be present');
        assert.ok(item.name, 'Exhibitor name must still be present');
        assert.ok(item.companyName, 'Exhibitor companyName must still be present');
      }
      console.log('PASS: Unauthenticated call returned 20 exhibitors with contacts redacted');
    }

    // 2. Authenticated call (via req.user) preserves full contact info
    {
      console.log('Test 2: Authenticated call (via req.user) returns contacts intact');
      const req = {
        user: { id: 'auth_user_1', role: 'attendee' },
        query: {}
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
        }
      };

      await searchExhibitors(req, res);

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.data.length, 20);
      const first = resData.data[0];
      assert.strictEqual(first.email, 'exhibitor1@example.com', 'email must be preserved for authenticated caller');
      assert.strictEqual(first.contactEmail, 'contact1@company.com', 'contactEmail must be preserved for authenticated caller');
      assert.strictEqual(first.contactPhone, '+1-555-0100', 'contactPhone must be preserved for authenticated caller');
      console.log('PASS: Authenticated caller receives contacts intact');
    }

    // 3. Authenticated call (via Bearer JWT in headers) preserves full contact info
    {
      console.log('Test 3: Authenticated call (via Authorization Bearer header) returns contacts intact');
      const testSecret = 'test_jwt_secret_12345';
      const origSecret = process.env.JWT_SECRET;
      process.env.JWT_SECRET = testSecret;

      try {
        const token = jwt.sign({ id: 'attendee_999', role: 'attendee' }, testSecret);
        const req = {
          headers: {
            authorization: `Bearer ${token}`
          },
          query: {}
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
          }
        };

        await searchExhibitors(req, res);

        assert.strictEqual(resStatus, 200);
        const first = resData.data[0];
        assert.strictEqual(first.email, 'exhibitor1@example.com');
        assert.strictEqual(first.contactPhone, '+1-555-0100');
        console.log('PASS: JWT Bearer authenticated caller receives contacts intact');
      } finally {
        process.env.JWT_SECRET = origSecret;
      }
    }

    // 4. Custom pagination: skip and limit query parameters are honoured
    {
      console.log('Test 4: Custom limit and skip query parameters are honoured');
      const req = {
        query: {
          skip: '10',
          limit: '5'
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
        }
      };

      await searchExhibitors(req, res);

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.count, 5);
      assert.strictEqual(resData.data.length, 5);
      assert.strictEqual(resData.data[0]._id, 'exhibitor_11');
      assert.strictEqual(resData.data[4]._id, 'exhibitor_15');
      console.log('PASS: skip=10&limit=5 returned exhibitors 11 through 15');
    }

    // 5. Excessive limit is capped at MAX_LIMIT (100)
    {
      console.log('Test 5: Limit exceeding MAX_LIMIT is capped at 100');
      const req = {
        query: {
          limit: '9999'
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
        }
      };

      await searchExhibitors(req, res);

      assert.strictEqual(resStatus, 200);
      // We had 25 mock exhibitors, so all 25 are returned without exceeding the 100 cap
      assert.strictEqual(resData.count, 25);
      console.log('PASS: Excessive limit handled safely');
    }

    console.log('\nAll searchPagination regression tests passed successfully!');
  } finally {
    Booth.find = origBoothFind;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
