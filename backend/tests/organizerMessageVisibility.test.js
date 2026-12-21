// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Message = require('../src/models/Message');
const { getMessages } = require('../src/controllers/messageController');

async function runTests() {
  console.log('Running organizerMessageVisibility regression tests...');

  const origMessageFind = Message.find;

  try {
    // 0. Verify Message model schema: receiver is optional (allows null)
    {
      console.log('Test 0: Message schema defines receiver as optional (allows null for organizer messages)');
      const receiverPath = Message.schema.path('receiver');
      assert(receiverPath, 'Message model must declare receiver field');
      assert.strictEqual(
        receiverPath.isRequired,
        undefined,
        'receiver field in Message schema must not be required to support receiver: null for organizer'
      );
      console.log('PASS: Message model schema properly defines optional receiver');
    }

    // 1. Admin getMessages includes { receiver: null } in $or query and returns organizer messages
    {
      console.log('Test 1: Admin getMessages includes receiver: null in query alongside admin own messages');
      let capturedQuery = null;
      let capturedPopulateArgs = null;

      const mockOrganizerMessages = [
        {
          _id: 'msg_1',
          sender: { _id: 'user_attendee_1', name: 'Attendee One', email: 'one@test.com' },
          receiver: null,
          subject: 'Question for Organizer',
          content: 'Where is booth 42?'
        },
        {
          _id: 'msg_2',
          sender: { _id: 'admin_123', name: 'Admin User', email: 'admin@test.com' },
          receiver: { _id: 'user_attendee_2', name: 'Attendee Two', email: 'two@test.com' },
          subject: 'Reply from Organizer',
          content: 'It is near Hall A.'
        }
      ];

      Message.find = (query) => {
        capturedQuery = query;
        return {
          populate: (fields, select) => {
            capturedPopulateArgs = { fields, select };
            return Promise.resolve(mockOrganizerMessages);
          }
        };
      };

      const req = {
        user: {
          id: 'admin_123',
          role: 'admin',
          name: 'Admin User',
          email: 'admin@test.com'
        }
      };

      let jsonResponse = null;
      const res = {
        json: (data) => {
          jsonResponse = data;
        },
        status: (code) => res
      };

      await getMessages(req, res);

      // Verify query includes { receiver: null }
      assert(capturedQuery && Array.isArray(capturedQuery.$or), 'Query must be an $or condition');
      assert.strictEqual(capturedQuery.$or.length, 3, 'Admin query must have 3 $or conditions');

      const hasSenderSelf = capturedQuery.$or.some((c) => c.sender === 'admin_123');
      const hasReceiverSelf = capturedQuery.$or.some((c) => c.receiver === 'admin_123');
      const hasReceiverNull = capturedQuery.$or.some((c) => 'receiver' in c && c.receiver === null);

      assert.strictEqual(hasSenderSelf, true, 'Admin query must match messages sent by admin');
      assert.strictEqual(hasReceiverSelf, true, 'Admin query must match messages received directly by admin');
      assert.strictEqual(hasReceiverNull, true, 'Admin query must include messages where receiver is null (organizer messages)');

      // Verify populate arguments
      assert.strictEqual(capturedPopulateArgs.fields, 'sender receiver');
      assert.strictEqual(capturedPopulateArgs.select, 'name email');

      // Verify response payload
      assert.strictEqual(jsonResponse, mockOrganizerMessages, 'Admin must receive organizer messages');
      console.log('PASS: Admin query successfully includes receiver: null and returns organizer messages');
    }

    // 2. Non-admin (attendee) getMessages does NOT include receiver: null
    {
      console.log('Test 2: Attendee getMessages excludes receiver: null condition');
      let capturedQuery = null;

      const mockAttendeeMessages = [
        {
          _id: 'msg_3',
          sender: { _id: 'attendee_456', name: 'Attendee', email: 'att@test.com' },
          receiver: { _id: 'exhibitor_789', name: 'Exhibitor', email: 'exh@test.com' },
          subject: 'Inquiry',
          content: 'Hello'
        }
      ];

      Message.find = (query) => {
        capturedQuery = query;
        return {
          populate: () => Promise.resolve(mockAttendeeMessages)
        };
      };

      const req = {
        user: {
          id: 'attendee_456',
          role: 'attendee',
          name: 'Attendee User',
          email: 'att@test.com'
        }
      };

      let jsonResponse = null;
      const res = {
        json: (data) => {
          jsonResponse = data;
        },
        status: (code) => res
      };

      await getMessages(req, res);

      // Verify query does NOT include { receiver: null }
      assert(capturedQuery && Array.isArray(capturedQuery.$or), 'Query must be an $or condition');
      assert.strictEqual(capturedQuery.$or.length, 2, 'Non-admin query must have exactly 2 $or conditions');

      const hasReceiverNull = capturedQuery.$or.some((c) => 'receiver' in c && c.receiver === null);
      assert.strictEqual(hasReceiverNull, false, 'Attendee query must NOT include receiver: null');

      const hasSenderSelf = capturedQuery.$or.some((c) => c.sender === 'attendee_456');
      const hasReceiverSelf = capturedQuery.$or.some((c) => c.receiver === 'attendee_456');
      assert.strictEqual(hasSenderSelf, true, 'Attendee query must match messages sent by attendee');
      assert.strictEqual(hasReceiverSelf, true, 'Attendee query must match messages received by attendee');

      console.log('PASS: Attendee query strictly restricted to personal sender/receiver only');
    }

    // 3. Non-admin (exhibitor) getMessages does NOT include receiver: null
    {
      console.log('Test 3: Exhibitor getMessages excludes receiver: null condition');
      let capturedQuery = null;

      Message.find = (query) => {
        capturedQuery = query;
        return {
          populate: () => Promise.resolve([])
        };
      };

      const req = {
        user: {
          id: 'exhibitor_789',
          role: 'exhibitor',
          name: 'Exhibitor User',
          email: 'exh@test.com'
        }
      };

      const res = {
        json: () => {},
        status: (code) => res
      };

      await getMessages(req, res);

      assert.strictEqual(capturedQuery.$or.length, 2, 'Exhibitor query must have exactly 2 $or conditions');
      const hasReceiverNull = capturedQuery.$or.some((c) => 'receiver' in c && c.receiver === null);
      assert.strictEqual(hasReceiverNull, false, 'Exhibitor query must NOT include receiver: null');

      console.log('PASS: Exhibitor query strictly restricted to personal sender/receiver only');
    }

    // 4. Missing or undefined role preserves non-admin behaviour
    {
      console.log('Test 4: Missing or undefined role preserves standard 2-condition query');
      let capturedQuery = null;

      Message.find = (query) => {
        capturedQuery = query;
        return {
          populate: () => Promise.resolve([])
        };
      };

      const req = {
        user: {
          id: 'user_unknown_role'
        }
      };

      const res = {
        json: () => {},
        status: (code) => res
      };

      await getMessages(req, res);

      assert.strictEqual(capturedQuery.$or.length, 2, 'Undefined role must have exactly 2 $or conditions');
      const hasReceiverNull = capturedQuery.$or.some((c) => 'receiver' in c && c.receiver === null);
      assert.strictEqual(hasReceiverNull, false, 'Undefined role must NOT include receiver: null');

      console.log('PASS: Undefined role safely defaults to non-admin query');
    }

    // 5. Error handling returns HTTP 500
    {
      console.log('Test 5: Error fetching messages returns HTTP 500');

      Message.find = () => {
        throw new Error('Database connection lost');
      };

      const req = {
        user: {
          id: 'admin_123',
          role: 'admin'
        }
      };

      let statusCode = 200;
      let jsonResponse = null;
      const res = {
        status: (code) => {
          statusCode = code;
          return res;
        },
        json: (data) => {
          jsonResponse = data;
        }
      };

      await getMessages(req, res);

      assert.strictEqual(statusCode, 500, 'Must return HTTP 500 on database failure');
      assert.strictEqual(jsonResponse.message, 'Error fetching messages');
      console.log('PASS: Error handling returns HTTP 500 with proper error message');
    }

    console.log('\nAll organizerMessageVisibility regression tests passed successfully!');
  } finally {
    Message.find = origMessageFind;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
