// free signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const ticketRouter = require('../src/routes/ticketRoutes');
const feedbackRouter = require('../src/routes/feedbackRoutes');
const inquiryRouter = require('../src/routes/inquiryRoutes');
const messageRouter = require('../src/routes/messageRoutes');
const documentRouter = require('../src/routes/documentRoutes');

const validate = require('../src/middleware/validate');
const { registerTicketSchema } = require('../src/schemas/ticketSchema');
const { feedbackSchema } = require('../src/schemas/feedbackSchema');
const { sendInquirySchema, updateInquiryStatusSchema } = require('../src/schemas/inquirySchema');
const { sendMessageSchema } = require('../src/schemas/messageSchema');
const { updateDocumentStatusSchema } = require('../src/schemas/documentSchema');

async function runTests() {
  console.log('Running zodRemainingValidation regression tests...');

  // Helper to execute middleware with mock req/res
  function runMiddleware(middleware, reqBody) {
    let resStatus = null;
    let resData = null;
    let nextCalled = false;

    const req = { body: reqBody };
    const res = {
      status(code) {
        resStatus = code;
        return this;
      },
      json(data) {
        resData = data;
        return this;
      }
    };

    middleware(req, res, () => {
      nextCalled = true;
    });

    return { resStatus, resData, nextCalled };
  }

  // 1. Tickets
  {
    console.log('Test 1: Verify ticketRoutes validation wiring and unaffected GET');
    const postRoute = ticketRouter.stack.find(l => l.route && l.route.path === '/register' && l.route.methods.post);
    assert(postRoute, 'POST /register route must exist');
    assert(postRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'POST /register must have validate middleware');

    const getRoute = ticketRouter.stack.find(l => l.route && l.route.path === '/my-tickets' && l.route.methods.get);
    assert(getRoute, 'GET /my-tickets route must exist');
    assert(!getRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'GET /my-tickets must NOT have validate middleware');

    const ticketMiddleware = validate(registerTicketSchema);

    // Real attendee ticket registration payload
    const realTicket = { expoId: '65f1234567890abcdef12345' };
    const resReal = runMiddleware(ticketMiddleware, realTicket);
    assert.strictEqual(resReal.nextCalled, true, 'Real ticket registration payload must call next()');
    assert.strictEqual(resReal.resStatus, null);

    // Ticket with ticketType
    const ticketWithVIP = { expoId: '65f1234567890abcdef12345', ticketType: 'VIP' };
    const resVIP = runMiddleware(ticketMiddleware, ticketWithVIP);
    assert.strictEqual(resVIP.nextCalled, true);

    // Missing expoId
    const resMissingExpo = runMiddleware(ticketMiddleware, { ticketType: 'VIP' });
    assert.strictEqual(resMissingExpo.nextCalled, false);
    assert.strictEqual(resMissingExpo.resStatus, 400);
    assert(Array.isArray(resMissingExpo.resData.errors));

    // Wrong-type expoId
    const resWrongExpo = runMiddleware(ticketMiddleware, { expoId: 12345 });
    assert.strictEqual(resWrongExpo.nextCalled, false);
    assert.strictEqual(resWrongExpo.resStatus, 400);

    // Invalid ticketType
    const resBadType = runMiddleware(ticketMiddleware, { expoId: '65f123', ticketType: 'SuperVIP' });
    assert.strictEqual(resBadType.nextCalled, false);
    assert.strictEqual(resBadType.resStatus, 400);

    console.log('PASS: Tickets validation tests passed');
  }

  // 2. Feedback
  {
    console.log('Test 2: Verify feedbackRoutes validation wiring');
    const postRoute = feedbackRouter.stack.find(l => l.route && l.route.path === '/' && l.route.methods.post);
    assert(postRoute, 'POST / route must exist in feedbackRoutes');
    assert(postRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'POST / must have validate middleware in feedbackRoutes');

    const feedbackMiddleware = validate(feedbackSchema);

    // Real frontend payload with comment (legacy field mapping per Fix 7)
    const frontendCommentPayload = { rating: 5, comment: 'Great exhibition platform, easy to navigate.' };
    const resComment = runMiddleware(feedbackMiddleware, frontendCommentPayload);
    assert.strictEqual(resComment.nextCalled, true, 'Feedback with comment field must pass');
    assert.strictEqual(resComment.resStatus, null);

    // Standard subject + message payload
    const standardPayload = { subject: 'UI Glitch', message: 'The floor plan zoom behaves erratically.' };
    const resStandard = runMiddleware(feedbackMiddleware, standardPayload);
    assert.strictEqual(resStandard.nextCalled, true, 'Feedback with subject and message must pass');

    // Missing both subject and comment
    const resMissing = runMiddleware(feedbackMiddleware, { message: 'Some message without subject' });
    assert.strictEqual(resMissing.nextCalled, false);
    assert.strictEqual(resMissing.resStatus, 400);
    assert(Array.isArray(resMissing.resData.errors));

    // Empty object
    const resEmpty = runMiddleware(feedbackMiddleware, {});
    assert.strictEqual(resEmpty.nextCalled, false);
    assert.strictEqual(resEmpty.resStatus, 400);

    // Wrong type
    const resWrongType = runMiddleware(feedbackMiddleware, { subject: 12345, message: 'Message' });
    assert.strictEqual(resWrongType.nextCalled, false);
    assert.strictEqual(resWrongType.resStatus, 400);

    console.log('PASS: Feedback validation tests passed');
  }

  // 3. Inquiries
  {
    console.log('Test 3: Verify inquiryRoutes validation wiring and unaffected GET/param routes');
    const postRoute = inquiryRouter.stack.find(l => l.route && l.route.path === '/' && l.route.methods.post);
    assert(postRoute, 'POST / must exist in inquiryRoutes');
    assert(postRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')));

    const putRoute = inquiryRouter.stack.find(l => l.route && l.route.path === '/:id' && l.route.methods.put);
    assert(putRoute, 'PUT /:id must exist in inquiryRoutes');
    assert(putRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')));

    // Unaffected GET, delete, and read routes
    const unaffectedInquiryRoutes = [
      { path: '/', method: 'get' },
      { path: '/:id/messages', method: 'get' },
      { path: '/messages/exhibitors', method: 'get' },
      { path: '/:id/read', method: 'put' },
      { path: '/:id', method: 'delete' },
      { path: '/debug/all', method: 'get' }
    ];
    for (const { path, method } of unaffectedInquiryRoutes) {
      const layer = inquiryRouter.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in inquiryRoutes`);
      assert(!layer.route.stack.some(s => s.handle.toString().includes('schema.parse')), `Route ${method.toUpperCase()} ${path} must NOT include validation`);
    }

    const sendInquiryMiddleware = validate(sendInquirySchema);

    // Attendee inquiry with exhibitorId
    const attendeeInquiry = {
      type: 'attendee-inquiry',
      exhibitorId: '65f111111111111111111111',
      message: 'Interested in product catalog'
    };
    const resAttendee = runMiddleware(sendInquiryMiddleware, attendeeInquiry);
    assert.strictEqual(resAttendee.nextCalled, true, 'Attendee inquiry must pass');

    // Attendee inquiry missing exhibitorId returns 400
    const resAttendeeNoExhibitor = runMiddleware(sendInquiryMiddleware, {
      type: 'attendee-inquiry',
      message: 'Hello'
    });
    assert.strictEqual(resAttendeeNoExhibitor.nextCalled, false);
    assert.strictEqual(resAttendeeNoExhibitor.resStatus, 400);

    // Support inquiry WITHOUT exhibitorId passes (Fix 34 requirement)
    const supportInquiry = {
      type: 'support',
      message: 'Help with badge printing'
    };
    const resSupport = runMiddleware(sendInquiryMiddleware, supportInquiry);
    assert.strictEqual(resSupport.nextCalled, true, 'Support inquiry without exhibitorId must pass');

    // Exhibitor reply with inquiryId
    const exhibitorReply = {
      type: 'exhibitor-reply',
      inquiryId: '65f222222222222222222222',
      message: 'We will send the catalog shortly'
    };
    const resReply = runMiddleware(sendInquiryMiddleware, exhibitorReply);
    assert.strictEqual(resReply.nextCalled, true, 'Exhibitor reply with inquiryId must pass');

    // Exhibitor-to-exhibitor message with 'to'
    const exhibitorToExhibitor = {
      type: 'exhibitor-to-exhibitor',
      to: '65f333333333333333333333',
      message: 'Collaboration proposal',
      messageType: 'collaboration'
    };
    const resE2E = runMiddleware(sendInquiryMiddleware, exhibitorToExhibitor);
    assert.strictEqual(resE2E.nextCalled, true, 'Exhibitor-to-exhibitor must pass');

    // Status update
    const updateInquiryMiddleware = validate(updateInquiryStatusSchema);
    const resStatus = runMiddleware(updateInquiryMiddleware, { status: 'resolved' });
    assert.strictEqual(resStatus.nextCalled, true, 'Status update to resolved must pass');

    const resBadStatus = runMiddleware(updateInquiryMiddleware, { status: 'invalid-status' });
    assert.strictEqual(resBadStatus.nextCalled, false);
    assert.strictEqual(resBadStatus.resStatus, 400);

    console.log('PASS: Inquiry validation tests passed');
  }

  // 4. Messages
  {
    console.log('Test 4: Verify messageRoutes validation wiring and unaffected GET');
    const postRoute = messageRouter.stack.find(l => l.route && l.route.path === '/' && l.route.methods.post);
    assert(postRoute, 'POST / route must exist in messageRoutes');
    assert(postRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')));

    const getRoute = messageRouter.stack.find(l => l.route && l.route.path === '/' && l.route.methods.get);
    assert(getRoute, 'GET / route must exist in messageRoutes');
    assert(!getRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')));

    const messageMiddleware = validate(sendMessageSchema);

    // Organizer message with NO receiver (Fix 15 requirement)
    const organizerMsg = {
      content: 'Where can I find the registration desk?',
      subject: 'Inquiry for Organizer'
    };
    const resOrg = runMiddleware(messageMiddleware, organizerMsg);
    assert.strictEqual(resOrg.nextCalled, true, 'Organizer message without receiver must pass');

    // Organizer message with receiverId: null
    const organizerMsgNull = {
      content: 'Where can I find the registration desk?',
      receiverId: null
    };
    const resOrgNull = runMiddleware(messageMiddleware, organizerMsgNull);
    assert.strictEqual(resOrgNull.nextCalled, true, 'Organizer message with receiverId: null must pass');

    // Peer message with receiverId
    const peerMsg = {
      receiverId: '65f444444444444444444444',
      content: 'Meet at the main stage at 2pm',
      subject: 'Meetup'
    };
    const resPeer = runMiddleware(messageMiddleware, peerMsg);
    assert.strictEqual(resPeer.nextCalled, true, 'Peer message with receiverId must pass');

    // Frontend payload sending 'text'
    const textMsg = { text: 'Quick note' };
    const resText = runMiddleware(messageMiddleware, textMsg);
    assert.strictEqual(resText.nextCalled, true, 'Message with text field must pass');

    // Missing content and text
    const resMissing = runMiddleware(messageMiddleware, { receiverId: '65f444' });
    assert.strictEqual(resMissing.nextCalled, false);
    assert.strictEqual(resMissing.resStatus, 400);

    // Wrong-type content
    const resWrongType = runMiddleware(messageMiddleware, { content: 12345 });
    assert.strictEqual(resWrongType.nextCalled, false);
    assert.strictEqual(resWrongType.resStatus, 400);

    console.log('PASS: Message validation tests passed');
  }

  // 5. Documents
  {
    console.log('Test 5: Verify documentRoutes validation wiring and unaffected GET/DELETE routes');
    const putStatusRoute = documentRouter.stack.find(l => l.route && l.route.path === '/:id/status' && l.route.methods.put);
    assert(putStatusRoute, 'PUT /:id/status route must exist in documentRoutes');
    assert(putStatusRoute.route.stack.some(s => s.handle.toString().includes('schema.parse')), 'PUT /:id/status must have validate middleware');

    // Unaffected GET and DELETE routes
    const unaffectedDocRoutes = [
      { path: '/', method: 'get' },
      { path: '/file/:filename', method: 'get' },
      { path: '/:id', method: 'get' },
      { path: '/:id/download', method: 'get' },
      { path: '/:id', method: 'delete' },
      { path: '/admin/all', method: 'get' }
    ];
    for (const { path, method } of unaffectedDocRoutes) {
      const layer = documentRouter.stack.find(l => l.route && l.route.path === path && l.route.methods[method]);
      assert(layer, `Route ${method.toUpperCase()} ${path} must exist in documentRoutes`);
      assert(!layer.route.stack.some(s => s.handle.toString().includes('schema.parse')), `Route ${method.toUpperCase()} ${path} must NOT include validation`);
    }

    const docStatusMiddleware = validate(updateDocumentStatusSchema);

    // Valid admin status update
    const resApproved = runMiddleware(docStatusMiddleware, { status: 'approved' });
    assert.strictEqual(resApproved.nextCalled, true, 'Status approved must pass');

    const resRejected = runMiddleware(docStatusMiddleware, { status: 'rejected', rejectionReason: 'Illegible photo' });
    assert.strictEqual(resRejected.nextCalled, true, 'Status rejected with reason must pass');

    // Invalid status returns 400
    const resInvalidStatus = runMiddleware(docStatusMiddleware, { status: 'destroyed' });
    assert.strictEqual(resInvalidStatus.nextCalled, false);
    assert.strictEqual(resInvalidStatus.resStatus, 400);

    // Missing status returns 400
    const resMissingStatus = runMiddleware(docStatusMiddleware, {});
    assert.strictEqual(resMissingStatus.nextCalled, false);
    assert.strictEqual(resMissingStatus.resStatus, 400);

    console.log('PASS: Document validation tests passed');
  }

  // 6. Unknown extra fields allowed across all schemas
  {
    console.log('Test 6: Verify unknown extra fields are permitted across all schemas');
    const ticketRes = runMiddleware(validate(registerTicketSchema), { expoId: 'expo_1', extraNote: 'VIP seat', _id: '123' });
    assert.strictEqual(ticketRes.nextCalled, true);

    const feedbackRes = runMiddleware(validate(feedbackSchema), { comment: 'Nice', clientVersion: '2.0.1' });
    assert.strictEqual(feedbackRes.nextCalled, true);

    const inquiryRes = runMiddleware(validate(sendInquirySchema), { type: 'support', message: 'Help', device: 'mobile' });
    assert.strictEqual(inquiryRes.nextCalled, true);

    const msgRes = runMiddleware(validate(sendMessageSchema), { content: 'Hi', priority: 'high' });
    assert.strictEqual(msgRes.nextCalled, true);

    const docRes = runMiddleware(validate(updateDocumentStatusSchema), { status: 'verified', adminId: 'admin_1' });
    assert.strictEqual(docRes.nextCalled, true);

    console.log('PASS: Extra fields safely permitted across all schemas');
  }

  console.log('\nAll zodRemainingValidation regression tests PASSED successfully!');
}

runTests().catch(err => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
