// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Ticket = require('../src/models/Ticket');
const Expo = require('../src/models/Expo');
const { registerForExpo } = require('../src/controllers/ticketController');

async function runTests() {
  console.log('Running ticketDuplicateGuard regression tests...');

  const origTicketFindOne = Ticket.findOne;
  const origTicketCreate = Ticket.create;
  const origExpoFindById = Expo.findById;

  try {
    // 0. Verify Ticket model declares the compound unique index on (expo, attendee)
    {
      console.log('Test 0: Ticket schema declares compound unique index on (expo, attendee)');
      const indexes = Ticket.schema.indexes();
      const hasExpoAttendeeUniqueIndex = indexes.some(
        ([fields, options]) => fields.expo === 1 && fields.attendee === 1 && options.unique === true
      );
      assert.strictEqual(
        hasExpoAttendeeUniqueIndex,
        true,
        'Ticket model must declare compound unique index on { expo: 1, attendee: 1 }'
      );
      console.log('PASS: Compound unique index declared on Ticket schema');
    }

    // 1. Non-existent expo returns HTTP 404
    {
      console.log('Test 1: Non-existent expo returns HTTP 404 and prevents ticket creation');
      let ticketCreateCalled = false;

      Expo.findById = async (id) => null;
      Ticket.create = async () => {
        ticketCreateCalled = true;
      };

      const req = {
        user: { id: 'attendee_123' },
        body: { expoId: 'non_existent_expo_999', ticketType: 'General' }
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

      await registerForExpo(req, res);

      assert.strictEqual(resStatus, 404, 'Must return HTTP 404 for non-existent expo');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(ticketCreateCalled, false, 'Ticket.create must not be called when expo does not exist');
      console.log('PASS: Non-existent expo rejected with 404 and no orphaned ticket created');
    }

    // 2. Missing expoId returns HTTP 404
    {
      console.log('Test 2: Missing expoId returns HTTP 404');
      const req = {
        user: { id: 'attendee_123' },
        body: { ticketType: 'General' }
      };

      let resStatus = null;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: () => {}
      };

      await registerForExpo(req, res);

      assert.strictEqual(resStatus, 404, 'Must return HTTP 404 for missing expoId');
      console.log('PASS: Missing expoId rejected with 404');
    }

    // 3. First valid ticket registration succeeds with HTTP 201
    {
      console.log('Test 3: First valid ticket registration succeeds with HTTP 201');
      let createdPayload = null;

      Expo.findById = async (id) => ({
        _id: id,
        title: 'Tech Expo 2026'
      });

      Ticket.findOne = async () => null; // No existing ticket

      Ticket.create = async (payload) => {
        createdPayload = payload;
        return {
          _id: 'ticket_001',
          ...payload,
          createdAt: new Date()
        };
      };

      const req = {
        user: { id: 'attendee_123' },
        body: { expoId: 'valid_expo_100', ticketType: 'VIP' }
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

      await registerForExpo(req, res);

      assert.strictEqual(resStatus, 201, 'Must return HTTP 201 for first valid registration');
      assert.strictEqual(resData.success, true);
      assert.strictEqual(createdPayload.expo, 'valid_expo_100');
      assert.strictEqual(createdPayload.attendee, 'attendee_123');
      assert.strictEqual(createdPayload.ticketType, 'VIP');
      console.log('PASS: First valid ticket created successfully');
    }

    // 4. Second ticket for same expo/attendee returns HTTP 409
    {
      console.log('Test 4: Second ticket registration for the same expo/attendee returns HTTP 409');
      let ticketCreateCalled = false;

      Expo.findById = async (id) => ({
        _id: id,
        title: 'Tech Expo 2026'
      });

      Ticket.findOne = async ({ expo, attendee }) => {
        assert.strictEqual(expo, 'valid_expo_100');
        assert.strictEqual(attendee, 'attendee_123');
        return {
          _id: 'existing_ticket_001',
          expo,
          attendee,
          ticketType: 'General'
        };
      };

      Ticket.create = async () => {
        ticketCreateCalled = true;
      };

      const req = {
        user: { id: 'attendee_123' },
        body: { expoId: 'valid_expo_100', ticketType: 'VIP' }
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

      await registerForExpo(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409 for duplicate ticket');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(ticketCreateCalled, false, 'Ticket.create must not be called when ticket already exists');
      console.log('PASS: Duplicate ticket rejected with 409');
    }

    // 5. Concurrent race condition triggering E11000 duplicate key error returns HTTP 409
    {
      console.log('Test 5: E11000 duplicate key error is handled gracefully as HTTP 409');
      Expo.findById = async (id) => ({ _id: id });
      Ticket.findOne = async () => null;
      Ticket.create = async () => {
        const err = new Error('E11000 duplicate key error collection: tickets');
        err.code = 11000;
        throw err;
      };

      const req = {
        user: { id: 'attendee_123' },
        body: { expoId: 'valid_expo_100', ticketType: 'General' }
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

      await registerForExpo(req, res);

      assert.strictEqual(resStatus, 409, 'Must return HTTP 409 on duplicate key error');
      assert.strictEqual(resData.success, false);
      console.log('PASS: E11000 handled gracefully as 409');
    }

    console.log('\nAll ticketDuplicateGuard regression tests passed successfully!');
  } finally {
    Ticket.findOne = origTicketFindOne;
    Ticket.create = origTicketCreate;
    Expo.findById = origExpoFindById;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
